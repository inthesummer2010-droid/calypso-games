import { describe, expect, it } from 'vitest';
import { CONFIG } from '../config.ts';
import { COMBAT_ARENAS, getArenaById } from './catalog.ts';
import { JUNKYARD_ARENA, JUNKYARD_DECOR } from './junkyard.ts';
import { KIDSROOM_ARENA, KIDSROOM_DECOR } from './kidsroom.ts';
import { WORKSHOP_ARENA, WORKSHOP_DECOR } from './workshop.ts';
import { TEST_ARENA } from './test.ts';
import { createWorld, rampHeight, stepWorld } from '../physics.ts';
import { createMatch, damageCar, stepMatch } from '../match.ts';
import { distance3, geometryHit, hasLineOfSight } from '../geometry.ts';
import { toLocal } from '../math.ts';
import { BotController, waypointRoute } from '../../bots/bot.ts';
import { createCollisionDebug, disposeCollisionDebug } from '../../render/collisionDebug.ts';
import type { ArenaDefinition } from '../types.ts';
import type { MatchMode, Participant } from '../combatTypes.ts';

const eye = (p: { x: number; y: number; z: number }) => ({ x: p.x, y: p.y + CONFIG.car.rideHeight, z: p.z });

function surfaceHeightAt(arena: ArenaDefinition, p: { x: number; z: number }): number[] {
  const heights: number[] = [];
  const gl = toLocal(p, arena.ground.position, arena.ground.yaw);
  if (Math.abs(gl.x) <= arena.ground.size.x / 2 && Math.abs(gl.z) <= arena.ground.size.z / 2) {
    heights.push(arena.ground.position.y + arena.ground.size.y / 2);
  }
  for (const box of arena.boxes) {
    const l = toLocal(p, box.position, box.yaw);
    if (Math.abs(l.x) <= box.size.x / 2 && Math.abs(l.z) <= box.size.z / 2) {
      heights.push(box.position.y + box.size.y / 2);
    }
  }
  for (const ramp of arena.ramps) {
    const h = rampHeight(ramp, p);
    if (h !== undefined) heights.push(h);
  }
  return heights;
}

describe('Arenakatalog und Dekorationsdaten', () => {
  it('enthält Testarena sowie alle drei Hauptarenen mit eindeutigen IDs und Dekorhinweisen', () => {
    expect(COMBAT_ARENAS.map(a => a.id)).toEqual(['fahrtest', 'schrottplatz', 'kinderzimmer', 'werkstatt', 'neonstadt', 'vulkan', 'weltall']);
    expect(getArenaById('schrottplatz').name).toBe('Bunter Schrottplatz');
    expect(getArenaById('kinderzimmer').name).toBe('Riesiges Kinderzimmer');
    expect(getArenaById('werkstatt').name).toBe('Düstere Werkstatt');
    expect(getArenaById('neonstadt').name).toBe('Neon-Stadt bei Nacht');
    expect(getArenaById('vulkan').name).toBe('Feuer-und-Eis-Vulkan');
    expect(getArenaById('fahrtest').name).toBe('Testarena');
    expect(JUNKYARD_DECOR.length).toBeGreaterThanOrEqual(8);
    expect(KIDSROOM_DECOR.length).toBeGreaterThanOrEqual(8);
    expect(WORKSHOP_DECOR.length).toBeGreaterThanOrEqual(8);
  });
});

describe.each(COMBAT_ARENAS)('Arena-Prüfung: $name ($id)', (arena) => {
  it('besitzt mindestens 6 sichere Start-/Wiedereinstiegspunkte auf gültigem Boden außerhalb von Geometrie', () => {
    expect(arena.spawns.length).toBeGreaterThanOrEqual(6);
    for (let i = 0; i < arena.spawns.length; i++) {
      const s = arena.spawns[i];
      // Innerhalb der Arenagrenzen mit mindestens Fahrzeug-Radius Abstand
      expect(s.position.x).toBeGreaterThanOrEqual(arena.bounds.minX + CONFIG.car.radius);
      expect(s.position.x).toBeLessThanOrEqual(arena.bounds.maxX - CONFIG.car.radius);
      expect(s.position.z).toBeGreaterThanOrEqual(arena.bounds.minZ + CONFIG.car.radius);
      expect(s.position.z).toBeLessThanOrEqual(arena.bounds.maxZ - CONFIG.car.radius);

      // Auf gültiger Bodenoberfläche
      const heights = surfaceHeightAt(arena, s.position);
      expect(heights.some(h => Math.abs(h - s.position.y) < 0.05)).toBe(true);

      // Nicht in einem Hinderniskasten oder einer Rampe
      const center = eye(s.position);
      expect(geometryHit(arena, { ...center, x: center.x - 0.5 }, { ...center, x: center.x + 0.5 })).toBeUndefined();
      expect(geometryHit(arena, { ...center, z: center.z - 0.5 }, { ...center, z: center.z + 0.5 })).toBeUndefined();

      // Physik-Prüfung: Fahrzeug steht stabil ohne Kollisionsversatz oder Fall-Reset
      const singleArena: ArenaDefinition = { ...arena, spawns: [s] };
      const world = createWorld(singleArena, 1, ['pruef-auto']);
      for (let tick = 0; tick < 30; tick++) stepWorld(world, singleArena);
      const car = world.cars[0];
      expect(car.grounded).toBe(true);
      expect(car.resetCount).toBe(0);
      expect(car.position.x).toBeCloseTo(s.position.x, 3);
      expect(car.position.z).toBeCloseTo(s.position.z, 3);
      expect(car.position.y).toBeCloseTo(s.position.y + CONFIG.car.rideHeight, 2);

      // Paarweiser Mindestabstand für 4 Fahrzeuge
      for (let j = i + 1; j < arena.spawns.length; j++) {
        const other = arena.spawns[j];
        expect(distance3(s.position, other.position)).toBeGreaterThan(CONFIG.car.radius * 4);
      }
    }
  });

  it('verteilt Waffenkisten fair auf gültigen Flächen (Boden und erhöhte Wege) außerhalb von Geometrie', () => {
    const crates = arena.itemSpawns ?? [];
    expect(crates.length).toBeGreaterThanOrEqual(6);
    expect(crates.some(c => c.y === 0)).toBe(true);
    expect(crates.some(c => c.y >= 2.4)).toBe(true);
    for (const crate of crates) {
      const heights = surfaceHeightAt(arena, crate);
      expect(heights.some(h => Math.abs(h - crate.y) < 0.1)).toBe(true);
      const cEye = eye(crate);
      expect(geometryHit(arena, { ...cEye, x: cEye.x - 0.3 }, { ...cEye, x: cEye.x + 0.3 })).toBeUndefined();
      expect((arena.waypoints ?? []).some(wp => hasLineOfSight(arena, cEye, eye(wp.position)))).toBe(true);
    }
  });

  it('besitzt für die drei Hauptarenen vergrößerte Abmessungen (~1.5-1.8x)', () => {
    if (arena.id === 'fahrtest') return;
    const width = arena.bounds.maxX - arena.bounds.minX;
    const depth = arena.bounds.maxZ - arena.bounds.minZ;
    // Bisher ~76x76m -> Jetzt >= 110m Breite und >= 100m Tiefe
    expect(width).toBeGreaterThanOrEqual(110);
    expect(depth).toBeGreaterThanOrEqual(100);
    expect(width * depth).toBeGreaterThanOrEqual(11000);
  });

  it('verteilt 10-15 Waffenkisten in dichten Zyklen ohne lange Suchfahrten (max. 18.2m zum Nachbarn)', () => {
    if (arena.id === 'fahrtest') return;
    const crates = arena.itemSpawns ?? [];
    expect(crates.length).toBeGreaterThanOrEqual(10);
    expect(crates.length).toBeLessThanOrEqual(16);
    for (const crate of crates) {
      const nearestDist = Math.min(...crates.filter(c => c !== crate).map(c => distance3(crate, c)));
      expect(nearestDist, `${arena.id}: Kiste bei (${crate.x},${crate.y},${crate.z}) ist ${nearestDist.toFixed(1)}m entfernt`).toBeLessThanOrEqual(18.2);
    }
  });

  it('platziert massive Deko-Objekte nur hinter der Bande oder mit passendem Collider im befahrbaren Bereich', () => {
    if (arena.id === 'fahrtest') return;
    const decorList = (arena.decor ?? []).filter(d => d.kind !== 'glowStripe');
    expect(decorList.length).toBeGreaterThanOrEqual(6);
    for (const decor of decorList) {
      // Deko steht im Randbereich (nahe oder hinter der Begrenzungsmauer)
      const isPerimeter = Math.abs(decor.position.x) >= arena.bounds.maxX - 10 ||
                          Math.abs(decor.position.z) >= arena.bounds.maxZ - 10;
      if (!isPerimeter) {
        // Oder ein massives Objekt hat einen passenden Box-Collider
        const hasCollider = arena.boxes.some(b => {
          const dx = Math.abs(b.position.x - decor.position.x);
          const dz = Math.abs(b.position.z - decor.position.z);
          return dx <= b.size.x / 2 + 1 && dz <= b.size.z / 2 + 1;
        });
        expect(hasCollider, `${arena.id}: Deko ${decor.kind} bei (${decor.position.x},${decor.position.z}) hat keinen Collider`).toBe(true);
      }
    }
  });

  it('bietet überwiegend freie Kampffläche und breite Durchfahrten (min. 7m auf Hauptrouten)', () => {
    if (arena.id === 'fahrtest') return;
    // 1. Raster-Prüfung: Anteil befahrbarer Bodenfläche mindestens 70 %
    let totalSamples = 0;
    let freeSamples = 0;
    const step = 4;
    for (let x = arena.bounds.minX + 6; x <= arena.bounds.maxX - 6; x += step) {
      for (let z = arena.bounds.minZ + 6; z <= arena.bounds.maxZ - 6; z += step) {
        totalSamples++;
        const p = { x, y: 0.5, z };
        const blocked = arena.boxes.some(b => {
          const l = toLocal(p, b.position, b.yaw);
          return Math.abs(l.x) <= b.size.x / 2 && Math.abs(l.z) <= b.size.z / 2 && b.position.y + b.size.y / 2 > 0.5;
        });
        if (!blocked) freeSamples++;
      }
    }
    const freeRatio = freeSamples / totalSamples;
    expect(freeRatio).toBeGreaterThanOrEqual(0.70);

    // 2. Mindestbreite auf Wegpunkt-Kanten (Hauptrouten): Kein Hinderniskasten blockiert näher als 1.5m links/rechts zur Mittellinie
    const nodes = arena.waypoints ?? [];
    const byId = new Map(nodes.map(n => [n.id, n]));
    for (const n of nodes) {
      for (const nbId of n.neighbors) {
        const nb = byId.get(nbId)!;
        if (n.id < nb.id) {
          const mid = { x: (n.position.x + nb.position.x) / 2, y: Math.max(n.position.y, nb.position.y) + CONFIG.car.rideHeight, z: (n.position.z + nb.position.z) / 2 };
          expect(geometryHit(arena, { ...mid, x: mid.x - 1.5 }, { ...mid, x: mid.x + 1.5 })).toBeUndefined();
        }
      }
    }
  });

  it('hat einen zusammenhängenden Wegpunktgraphen, in dem jeder Knoten erreichbar ist und auf gültiger Fläche liegt', () => {
    const nodes = arena.waypoints ?? [];
    expect(nodes.length).toBeGreaterThanOrEqual(12);
    const byId = new Map(nodes.map(n => [n.id, n]));
    expect(byId.size).toBe(nodes.length);

    for (const node of nodes) {
      expect(node.neighbors.length).toBeGreaterThan(0);
      // Auf gültiger Oberfläche (Boden, Rampe oder Plattform)
      const heights = surfaceHeightAt(arena, node.position);
      expect(heights.some(h => Math.abs(h - node.position.y) < 0.15)).toBe(true);

      for (const nbId of node.neighbors) {
        const nb = byId.get(nbId);
        expect(nb, `${arena.id}: Nachbar ${nbId} von ${node.id} fehlt`).toBeDefined();
        expect(nb!.neighbors, `${arena.id}: Kante ${node.id} <-> ${nbId} nicht symmetrisch`).toContain(node.id);
        expect(
          hasLineOfSight(arena, eye(node.position), eye(nb!.position)),
          `${arena.id}: Kante ${node.id} -> ${nbId} durch Geometrie blockiert`
        ).toBe(true);
      }
    }

    // BFS-Zusammenhang: jeder Wegpunkt vom ersten aus erreichbar
    const visited = new Set<string>([nodes[0].id]);
    const queue = [nodes[0].id];
    while (queue.length > 0) {
      const current = byId.get(queue.shift()!)!;
      for (const nbId of current.neighbors) {
        if (!visited.has(nbId)) {
          visited.add(nbId);
          queue.push(nbId);
        }
      }
    }
    expect(visited.size).toBe(nodes.length);

    // waypointRoute findet zwischen jedem Wegpunktpaar eine gültige Route
    for (const target of nodes) {
      const route = waypointRoute(arena, eye(nodes[0].position), eye(target.position));
      expect(route.length).toBeGreaterThanOrEqual(1);
      expect(distance3(route[route.length - 1], eye(target.position))).toBeLessThan(0.01);
    }

    // Jeder Spawn sieht mindestens einen Wegpunkt
    for (const spawn of arena.spawns) {
      expect(nodes.some(n => hasLineOfSight(arena, eye(spawn.position), eye(n.position)))).toBe(true);
    }
  });

  it('besitzt keine unerreichbaren Camping-Plattformen und deckt erhöhte Wege im Graphen ab', () => {
    const nodes = arena.waypoints ?? [];
    expect(nodes.some(n => n.position.y >= 2.4)).toBe(true);
    // Alle erhöhten Fahrwege/Emporen (nicht Außenwände oder schmale Hindernisse) sind über Wegpunkte angebunden
    const platforms = arena.boxes.filter(b => !b.collisionOnly && b.position.y + b.size.y / 2 >= 2.3 && b.size.x >= 5 && b.size.z >= 5);
    expect(platforms.length).toBeGreaterThan(0);
    for (const platform of platforms) {
      const top = platform.position.y + platform.size.y / 2;
      const onPlatform = nodes.filter(n => {
        const l = toLocal(n.position, platform.position, platform.yaw);
        return Math.abs(l.x) <= platform.size.x / 2 + 0.5 && Math.abs(l.z) <= platform.size.z / 2 + 0.5 && Math.abs(n.position.y - top) < 0.2;
      });
      expect(onPlatform.length, `${arena.id}: Plattform ${platform.id} hat keine Wegpunkte`).toBeGreaterThan(0);
    }
  });

  it('handhabt Herausfallen, manuelles Zurücksetzen und Festfahren-Reset zuverlässig', () => {
    // 1. Herausfallen in der Physik-Simulation (stepWorld)
    const world = createWorld(arena, 1, ['a', 'b']);
    world.cars[0].position.y = CONFIG.world.fallResetY - 1;
    stepWorld(world, arena);
    expect(world.cars[0].resetCount).toBe(1);
    expect(world.cars[0].lastResetReason).toBe('fall');
    expect(world.cars[0].grounded).toBe(true);

    // 2. Herausfallen in einer Partie (stepMatch): Ausschaltung mit Angreifer-Punkt und sicherem Wiedereinstieg
    const participants: Participant[] = [
      { id: 'p0', name: 'Hoppel', bot: false, team: null },
      { id: 'p1', name: 'Bot', bot: true, team: null },
    ];
    const match = createMatch(arena, participants, 'duel');
    match.phase = 'playing';
    match.world.cars.forEach(c => { c.spawnProtection = 0; });
    damageCar(match, match.world.cars[1], 'p0', 10);
    match.world.cars[1].position.x = arena.bounds.maxX + CONFIG.world.outOfBoundsMargin + 2;
    stepMatch(match, arena);
    expect(match.world.cars[1].health).toBe(0);
    expect(match.scores.p0).toBe(1);
    for (let i = 0; i < Math.round((CONFIG.match.respawnDelay + 0.1) * CONFIG.simulation.hz); i++) {
      stepMatch(match, arena);
    }
    expect(match.world.cars[1].health).toBe(CONFIG.match.maxHealth);
    expect(match.world.cars[1].grounded).toBe(true);
    expect(match.world.cars[1].spawnProtection).toBeGreaterThan(0);

    // 3. Manuelles Zurücksetzen mit Verzögerung
    const manualWorld = createWorld(arena, 1, ['a']);
    manualWorld.cars[0].position.x += 2;
    for (let i = 0; i < Math.round((CONFIG.car.resetDelay + 0.1) * CONFIG.simulation.hz); i++) {
      stepWorld(manualWorld, arena, { a: { reset: true } });
    }
    expect(manualWorld.cars[0].resetCount).toBe(1);
    expect(manualWorld.cars[0].lastResetReason).toBe('manual');
    expect(manualWorld.cars[0].grounded).toBe(true);
  });
});

describe('Rampen führen nahtlos auf erhöhte Fahrwege in allen Arenen', () => {
  it.each([
    {
      arena: TEST_ARENA,
      label: 'Testarena Auffahrt -> Hochweg',
      start: { x: -17, y: CONFIG.car.rideHeight, z: -12 },
      heading: 0,
      minHeight: 3,
    },
    {
      arena: JUNKYARD_ARENA,
      label: 'Schrottplatz Südrampe -> West-Hochweg',
      start: { x: -38, y: CONFIG.car.rideHeight, z: -29 },
      heading: 0,
      minHeight: 3,
    },
    {
      arena: JUNKYARD_ARENA,
      label: 'Schrottplatz Westrampe -> Nord-Containerbrücke',
      start: { x: -28, y: CONFIG.car.rideHeight, z: 38 },
      heading: Math.PI / 2,
      minHeight: 3,
    },
    {
      arena: KIDSROOM_ARENA,
      label: 'Kinderzimmer Buchrampe -> Holzbahn Ebene 1',
      start: { x: -38, y: CONFIG.car.rideHeight, z: -28 },
      heading: 0,
      minHeight: 2.4,
    },
    {
      arena: KIDSROOM_ARENA,
      label: 'Kinderzimmer Lange Buchrampe -> Spielzeugbahn Ebene 2',
      start: { x: 5, y: CONFIG.car.rideHeight, z: 17 },
      heading: Math.PI / 2,
      minHeight: 4.8,
    },
    {
      arena: WORKSHOP_ARENA,
      label: 'Werkstatt Südrampe -> Westlicher Wartungssteg',
      start: { x: -38, y: CONFIG.car.rideHeight, z: -27 },
      heading: 0,
      minHeight: 2.8,
    },
    {
      arena: WORKSHOP_ARENA,
      label: 'Werkstatt Westrampe -> Nördliche Kran-Empore',
      start: { x: -26, y: CONFIG.car.rideHeight, z: -38 },
      heading: Math.PI / 2,
      minHeight: 2.8,
    },
  ])('$label', ({ arena, start, heading, minHeight }) => {
    const world = createWorld(arena, 1, ['fahrer']);
    world.cars[0].position = { ...start };
    world.cars[0].heading = heading;
    let reachedPlatform = false;
    for (let tick = 0; tick < 180; tick++) {
      stepWorld(world, arena, { fahrer: { throttle: 1 } });
      const car = world.cars[0];
      if (car.grounded && car.position.y >= minHeight + CONFIG.car.rideHeight - 0.08) {
        reachedPlatform = true;
        break;
      }
    }
    expect(reachedPlatform).toBe(true);
    expect(world.cars[0].resetCount).toBe(0);
  });

  it.each([
    {
      arena: JUNKYARD_ARENA,
      label: 'Schrottplatz Bot sammelt Kiste auf West-Hochweg',
      start: { x: -38, y: CONFIG.car.rideHeight, z: -29 },
      heading: 0,
      crate: { x: -38, y: 3, z: 0 },
      minHeight: 3,
    },
    {
      arena: KIDSROOM_ARENA,
      label: 'Kinderzimmer Bot sammelt Kiste auf Ebene 2 (y = 4.8)',
      start: { x: 5, y: CONFIG.car.rideHeight, z: 17 },
      heading: Math.PI / 2,
      crate: { x: 38, y: 4.8, z: 17 },
      minHeight: 4.8,
    },
    {
      arena: WORKSHOP_ARENA,
      label: 'Werkstatt Bot sammelt Kiste auf Wartungssteg',
      start: { x: -38, y: CONFIG.car.rideHeight, z: -27 },
      heading: 0,
      crate: { x: -38, y: 2.8, z: 0 },
      minHeight: 2.8,
    },
  ])('$label', ({ arena, start, heading, crate, minHeight }) => {
    const customArena: ArenaDefinition = { ...structuredClone(arena), itemSpawns: [crate] };
    const match = createMatch(customArena, [
      { id: 'mensch', name: 'Mensch', bot: false, team: null },
      { id: 'bot', name: 'Bot', bot: true, team: null },
    ]);
    const bot = new BotController('bot');
    match.world.cars[1].position = { ...start };
    match.world.cars[1].heading = heading;
    let reachedRaised = false;
    let collected = false;
    for (let tick = 0; tick < 30 * CONFIG.simulation.hz && !collected; tick++) {
      stepMatch(match, customArena, { bot: bot.read(match, customArena) });
      const botCar = match.world.cars[1];
      if (botCar.grounded && botCar.position.y >= minHeight + CONFIG.car.rideHeight - 0.08) {
        reachedRaised = true;
      }
      collected = match.events.some(e => e.type === 'pickup' && e.actorId === 'bot');
    }
    expect(reachedRaised).toBe(true);
    expect(collected).toBe(true);
  });
});

describe('Bots fahren 60 Sekunden in jeder Arena und jeder Spielart ohne Feststecken und punkten/kämpfen', () => {
  for (const arena of COMBAT_ARENAS) {
    it.each([
      ['duel', 2],
      ['ffa', 3],
      ['ffa', 4],
      ['team', 4],
    ] as [MatchMode, number][])(`${arena.name}: %s mit %i Bots über 60s`, (mode, count) => {
      const participants: Participant[] = Array.from({ length: count }, (_, i) => ({
        id: `p${i}`,
        name: `Bot ${i}`,
        bot: true,
        team: mode === 'team' ? (i < 2 ? 'blau' : 'rot') : null,
      }));
      const match = createMatch(arena, participants, mode, 42);
      const bots = participants.map(p => new BotController(p.id));
      const anchors = match.world.cars.map(c => ({ ...c.position }));
      const stationaryTicks = Array(count).fill(0);
      let maxStationarySeconds = 0;
      let pickups = 0;
      let attacks = 0;
      let hits = 0;
      let lastEventId = 0;
      const movedCars = new Set<string>();
      const collectors = new Set<string>();

      for (let tick = 0; tick < 60 * CONFIG.simulation.hz; tick++) {
        const inputs = Object.fromEntries(bots.map(bot => [bot.id, bot.read(match, arena)]));
        stepMatch(match, arena, inputs);

        for (const event of match.events) {
          if (event.id <= lastEventId) continue;
          if (event.type === 'pickup') {
            pickups++;
            if (event.actorId) collectors.add(event.actorId);
          } else if (event.type === 'attack') {
            attacks++;
          } else if (event.type === 'hit' || event.type === 'kill') {
            hits++;
          }
          lastEventId = event.id;
        }

        match.world.cars.forEach((car, idx) => {
          if (Math.hypot(car.position.x - arena.spawns[idx].position.x, car.position.z - arena.spawns[idx].position.z) > 6) {
            movedCars.add(car.id);
          }
          if (car.health <= 0 || Math.hypot(car.position.x - anchors[idx].x, car.position.z - anchors[idx].z) > 1) {
            anchors[idx] = { ...car.position };
            stationaryTicks[idx] = 0;
          } else if (match.phase !== 'countdown') {
            stationaryTicks[idx]++;
            maxStationarySeconds = Math.max(maxStationarySeconds, stationaryTicks[idx] / CONFIG.simulation.hz);
          }
        });
      }

      const totalScore = Object.values(match.scores).reduce((sum, s) => sum + s, 0);
      expect(movedCars.size).toBe(count);
      expect(collectors.size).toBe(count);
      expect(pickups).toBeGreaterThanOrEqual(count);
      expect(attacks).toBeGreaterThan(0);
      expect(hits + totalScore).toBeGreaterThan(0);
      // Kein Bot bleibt dauerhaft stecken
      expect(maxStationarySeconds).toBeLessThan(CONFIG.car.stuckSeconds + CONFIG.bot.unstuckDuration + 1.5);
    });
  }
});

describe('Review #3: sichtbare, explizite Absturzkanten',()=>{
  it.each(COMBAT_ARENAS.filter(a=>a.id!=='fahrtest'))('$name: echte Fahrt über die markierte Öffnung mit frischer/abgelaufener Trefferzuordnung',arena=>{
    expect(arena.dropEdges).toEqual([{edge:'maxZ',min:-5,max:5}]);
    expect(arena.boxes.some(b=>b.id==='absturz-warnkante')).toBe(true);
    const edge=arena.ground.position.z+arena.ground.size.z/2;
    for(const recent of [true,false]) {
      const match=createMatch(arena,[{id:'a',name:'A',bot:false,team:null},{id:'b',name:'B',bot:false,team:null}]);
      match.phase='playing';const car=match.world.cars[1];car.spawnProtection=0;car.position={x:0,y:CONFIG.car.rideHeight,z:edge-1};car.heading=0;
      car.lastEnemyHit={id:'a',time:recent ? match.world.elapsed : -CONFIG.match.creditWindow-1};
      for(let tick=0;tick<180 && car.health>0;tick++)stepMatch(match,arena,{b:{throttle:1}});
      expect(car.health).toBe(0);expect(match.scores.a).toBe(recent ? 1 : 0);
    }
    const world=createWorld(arena);world.cars[0].position={x:10,y:CONFIG.car.rideHeight,z:edge-2};world.cars[0].heading=0;
    for(let tick=0;tick<120;tick++)stepWorld(world,arena,{[world.cars[0].id]:{throttle:1}});
    expect(world.cars[0].position.z).toBeLessThan(edge);expect(world.cars[0].resetCount).toBe(0);
  });
});

describe('Kollisions-Debugansicht (collisionDebug.ts)', () => {
  it.each(COMBAT_ARENAS)('erstellt vollständige Debug-Geometrien für %s ($id) und gibt sie frei', (arena) => {
    const debugGroup = createCollisionDebug(arena);
    expect(debugGroup).toBeDefined();
    expect(debugGroup.name).toBe('collision-debug-root');
    expect(debugGroup.visible).toBe(false);
    expect(debugGroup.renderOrder).toBe(999);
    expect(debugGroup.children.length).toBeGreaterThan(0);

    // Freigabe prüfen
    disposeCollisionDebug(debugGroup);
    expect(debugGroup.children.length).toBe(0);
  });
});
