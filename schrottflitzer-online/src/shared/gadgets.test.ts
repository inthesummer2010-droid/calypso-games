import { describe, expect, it } from 'vitest';
import { CONFIG } from './config.ts';
import { createWorld, stepWorld } from './physics.ts';
import { createMatch, giveItem, stepMatch, switchMatchArena } from './match.ts';
import { COMBAT_ARENAS, getArenaById } from './arenas/catalog.ts';
import { GADGET_INFO, GADGET_RULES, applyGadgets, gadgetFootprintRadius, insideGadget, isPortal, ringCrossing, type ArenaGadget, type GadgetKind } from './gadgets.ts';
import { WEAPONS } from './weapons.ts';
import type { ArenaDefinition, CarInput, WorldState } from './types.ts';
import type { Participant } from './combatTypes.ts';

function flat(gadgets: ArenaGadget[], extra: Partial<ArenaDefinition> = {}): ArenaDefinition {
  return { id: 'gadget-test', name: 'Gadget-Test', ground: { id: 'boden', position: { x: 0, y: -0.5, z: 0 }, size: { x: 200, y: 1, z: 200 }, yaw: 0, color: 0 },
    bounds: { minX: -100, maxX: 100, minZ: -100, maxZ: 100 }, boxes: [], ramps: [], spawns: [{ position: { x: 0, y: 0, z: 0 }, heading: 0 }, { position: { x: 40, y: 0, z: 40 }, heading: 0 }], gadgets, ...extra };
}
const gadget = (kind: GadgetKind, extra: Partial<ArenaGadget> = {}): ArenaGadget => ({ id: `t-${kind}`, kind, position: { x: 0, y: 0, z: 5 }, yaw: 0, size: { x: 4, z: 4 }, ...extra });
function run(world: WorldState, arena: ArenaDefinition, seconds: number, input: Partial<CarInput> = {}): void {
  for (let i = 0; i < Math.round(seconds * CONFIG.simulation.hz); i++) stepWorld(world, arena, { [world.cars[0].id]: input });
}
const place = (world: WorldState, x: number, z: number) => { const c = world.cars[0]; c.position = { x, y: CONFIG.car.rideHeight, z }; c.stuckAnchor = { ...c.position }; };

describe('Arena-Gadgets: Katalog und Platzierung', () => {
  const arenas = COMBAT_ARENAS.filter(a => a.id !== 'fahrtest');
  it('mindestens 20 verschiedene Gadget-Arten mit Spielwirkung sind in den Arenen verteilt', () => {
    const kinds = new Set(arenas.flatMap(a => (a.gadgets ?? []).map(g => g.kind)).filter(k => !GADGET_INFO[k].visualOnly && !isPortal(k)));
    expect(kinds.size, [...kinds].join(', ')).toBeGreaterThanOrEqual(20);
  });
  it('mindestens fünf Kampfarenen, jede mit mindestens 8 Gadgets', () => {
    expect(arenas.length).toBeGreaterThanOrEqual(5);
    for (const a of arenas) expect((a.gadgets ?? []).length, a.id).toBeGreaterThanOrEqual(8);
  });
  describe.each(arenas)('$name: Gadgets frei platziert', arena => {
    const gadgets = arena.gadgets ?? [];
    it('Gadget-IDs eindeutig, Teleporter-Paare gültig und weit genug auseinander', () => {
      expect(new Set(gadgets.map(g => g.id)).size).toBe(gadgets.length);
      for (const g of gadgets.filter(g => g.kind === 'teleporter')) {
        const partner = gadgets.find(o => o.id === g.link);
        expect(partner, g.id).toBeDefined();
        expect(partner!.link).toBe(g.id);
        expect(Math.hypot(partner!.position.x - g.position.x, partner!.position.z - g.position.z)).toBeGreaterThan(CONFIG.render.cameraTeleportDistance);
      }
    });
    it('kein Gadget liegt in Spawn-Nähe oder auf einer Waffenkiste', () => {
      for (const g of gadgets) {
        const r = gadgetFootprintRadius(g);
        if (r === 0) continue;
        for (const s of arena.spawns) expect(Math.hypot(s.position.x - g.position.x, s.position.z - g.position.z), `${g.id} zu nah an Spawn`).toBeGreaterThan(Math.min(r, 6) + 1.2);
        for (const c of arena.itemSpawns ?? []) if (Math.abs(c.y - g.position.y) < 2) expect(Math.hypot(c.x - g.position.x, c.z - g.position.z), `${g.id} auf Kiste`).toBeGreaterThan(Math.min(r, 5) * 0.5 + 1);
      }
    });
    it('Portale führen in existierende Arenen mit Rückweg-Portal und freier Ankunftsfläche', () => {
      for (const p of gadgets.filter(g => isPortal(g.kind))) {
        const target = getArenaById(p.link);
        expect(target.id, `${p.id} → ${p.link}`).toBe(p.link);
        const back = (target.gadgets ?? []).find(g => isPortal(g.kind) && g.link === arena.id);
        expect(back, `Rückweg in ${target.id} nach ${arena.id}`).toBeDefined();
        expect(p.text, 'Beschilderung').toBeTruthy();
      }
    });
  });
});

describe('Arena-Gadgets: Spielwirkung', () => {
  it('Drehbalken bleibt während der Abprall-Sperrzeit fest und addiert keinen zweiten Schub', () => {
    const a = flat([gadget('drehbalken', { radius: 5, position: { x: 0, y: 0, z: 0 } })]);
    const car = createWorld(a).cars[0];
    car.position.x = 0.1; car.position.z = 3;
    car.velocity.x = -2; car.gadgetBounceCooldown = 0.3;
    applyGadgets(a, car, 0, CONFIG.simulation.dt);
    expect(car.position.x).toBeCloseTo(GADGET_RULES.spinnerWidth + CONFIG.car.radius);
    expect(car.velocity.x).toBe(0);
    expect(car.velocity.z).toBe(0);
    expect(car.gadgetBounceCooldown).toBeCloseTo(0.3 - CONFIG.simulation.dt);
  });

  it('Teleporter-Sperrzeit blockiert weder Ring-Bonus noch Flipper-Kollision', () => {
    const ring = gadget('turboring', { position: { x: 0, y: 1.4, z: 0 }, radius: 2.4 });
    const a = flat([ring]), car = createWorld(a).cars[0];
    car.gadgetCooldown = 2; car.position.z = 0.1; car.velocity.z = 10;
    applyGadgets(a, car, 0, CONFIG.simulation.dt, { ...car.position, z: -0.1 });
    expect(car.velocity.z).toBeGreaterThan(15);
    expect(car.gadgetRingCooldown).toBe(GADGET_RULES.ringCooldown);
    a.gadgets = [gadget('flipper', { position: { x: 0, y: 0, z: 0 }, radius: 1.4 })];
    car.position.x = 0.1; car.position.z = 0;
    applyGadgets(a, car, 0, CONFIG.simulation.dt);
    expect(car.position.x).toBeCloseTo(1.4 + CONFIG.car.radius);
    expect(car.velocity.x).toBe(GADGET_RULES.bumperPush);
  });

  it('Turbo-Ring zählt gedrehte Durchfahrten in beiden Richtungen, keine Streifer oder Teleports', () => {
    const ring = gadget('turboring', { position: { x: 0, y: 1.4, z: 0 }, radius: 2.4, yaw: Math.PI / 2 });
    const from = { x: -0.1, y: 1.4, z: 0 }, to = { x: 0.1, y: 1.4, z: 0 };
    expect(ringCrossing(ring, from, to)).toBe(1);
    expect(ringCrossing(ring, to, from)).toBe(-1);
    expect(ringCrossing(ring, from, from)).toBe(0);
    expect(ringCrossing(ring, { ...from, z: -1 }, { ...to, z: 1 })).toBe(0);
    expect(ringCrossing(ring, { ...from, y: 4 }, { ...to, y: 4 })).toBe(0);
    expect(ringCrossing(ring, { ...from, x: -10 }, { ...to, x: 10 })).toBe(0);
  });
  it('Boost-Pad beschleunigt über das normale Höchsttempo', () => {
    const a = flat([gadget('boost', { size: { x: 4, z: 8 } })]); const w = createWorld(a); place(w, 0, 2);
    run(w, a, 0.5, { throttle: 1 });
    expect(Math.hypot(w.cars[0].velocity.x, w.cars[0].velocity.z)).toBeGreaterThan(CONFIG.car.maxForwardSpeed + 1);
  });
  it('Federplatte und Sprungschanze katapultieren nach oben', () => {
    for (const kind of ['sprungfeder', 'katapult'] as const) {
      const a = flat([gadget(kind)]); const w = createWorld(a); place(w, 0, 5);
      let maxY = 0; for (let i = 0; i < 60; i++) { stepWorld(w, a, {}); maxY = Math.max(maxY, w.cars[0].position.y); }
      expect(maxY, kind).toBeGreaterThan(CONFIG.car.rideHeight + 1.5);
    }
  });
  it('Teleporter beamt zum Partner und zeigt in dessen Richtung', () => {
    const a = flat([gadget('teleporter', { id: 'A', link: 'B', radius: 2 }), gadget('teleporter', { id: 'B', link: 'A', radius: 2, position: { x: 40, y: 0, z: -30 }, yaw: Math.PI / 2 })]);
    const w = createWorld(a); place(w, 0, 5); stepWorld(w, a, {});
    expect(w.cars[0].position.x).toBeGreaterThan(40); expect(Math.abs(w.cars[0].position.z + 30)).toBeLessThan(1);
    run(w, a, 1); expect(w.cars[0].position.x).toBeGreaterThan(40); // kein sofortiges Zurückbeamen
  });
  it('Eis und Ölfleck lassen das Kart rutschen, Teer bremst', () => {
    const slide = (kind?: GadgetKind) => { const a = flat(kind ? [gadget(kind, { radius: 30, position: { x: 0, y: 0, z: 0 } })] : []); const w = createWorld(a); const c = w.cars[0]; c.velocity = { x: 8, y: 0, z: 0 }; run(w, a, 0.4); return Math.abs(c.velocity.x); };
    expect(slide('eis')).toBeGreaterThan(slide() * 2);
    expect(slide('oel')).toBeGreaterThan(slide() * 2);
    const top = (kind?: GadgetKind) => { const a = flat(kind ? [gadget(kind, { radius: 60, position: { x: 0, y: 0, z: 0 } })] : []); const w = createWorld(a); run(w, a, 3, { throttle: 1 }); return Math.hypot(w.cars[0].velocity.x, w.cars[0].velocity.z); };
    expect(top('teer')).toBeLessThan(top() * 0.6);
    expect(top('pfuetze')).toBeLessThan(top() * 0.9);
  });
  it('Magnetfeld zieht, Ventilator und Konfetti-Kanone schieben, Flipper prallt ab', () => {
    let a = flat([gadget('magnet', { radius: 8, position: { x: 0, y: 0, z: 0 } })]); let w = createWorld(a); place(w, 5, 0); run(w, a, 0.5);
    expect(w.cars[0].velocity.x).toBeLessThan(-0.5);
    a = flat([gadget('ventilator', { size: { x: 6, z: 10 }, position: { x: 0, y: 0, z: 0 }, yaw: Math.PI / 2 })]); w = createWorld(a); run(w, a, 0.5);
    expect(w.cars[0].velocity.x).toBeGreaterThan(1.5);
    a = flat([gadget('konfetti', { size: { x: 6, z: 6 }, position: { x: 0, y: 0, z: 0 } })]); w = createWorld(a); stepWorld(w, a, {});
    expect(w.cars[0].velocity.z).toBeGreaterThan(5);
    a = flat([gadget('flipper', { radius: 1.4, position: { x: 1, y: 0, z: 0 } })]); w = createWorld(a); stepWorld(w, a, {});
    expect(w.cars[0].velocity.x).toBeLessThan(-GADGET_RULES.bumperPush * 0.9);
  });
  it('Ladestation repariert nur in der aktiven Phase, Schildkuppel gibt Schild mit Abklingzeit', () => {
    let a = flat([gadget('ladestation', { position: { x: 0, y: 0, z: 0 } })]); let w = createWorld(a); w.cars[0].health = 50; run(w, a, 2);
    expect(w.cars[0].health).toBeGreaterThan(60); expect(w.cars[0].health).toBeLessThanOrEqual(CONFIG.match.maxHealth);
    a = flat([gadget('schildkuppel', { radius: 3, position: { x: 0, y: 0, z: 0 } })]); w = createWorld(a); stepWorld(w, a, {});
    expect(w.cars[0].shieldRemaining).toBeGreaterThan(2); expect(w.cars[0].gadgetPerkCooldown).toBeGreaterThan(10);
  });
  it('Frost-Geysir friert beim Ausbruch ein, Drehscheibe dreht mit, Antigrav hebt an, Turbo-Ring beschleunigt', () => {
    let a = flat([gadget('frostgeysir', { radius: 3, position: { x: 0, y: 0, z: 0 } })]); let w = createWorld(a); stepWorld(w, a, {});
    expect(w.cars[0].frostRemaining).toBeGreaterThan(0.5);
    a = flat([gadget('drehscheibe', { radius: 6, position: { x: 0, y: 0, z: 0 } })]); w = createWorld(a); place(w, 3, 0); const h = w.cars[0].heading; run(w, a, 1);
    expect(Math.abs(w.cars[0].heading - h)).toBeGreaterThan(0.5);
    a = flat([gadget('antigrav', { radius: 3, position: { x: 0, y: 0, z: 0 } })]); w = createWorld(a); let maxY = 0; for (let i = 0; i < 90; i++) { stepWorld(w, a, {}); maxY = Math.max(maxY, w.cars[0].position.y); }
    expect(maxY).toBeGreaterThan(CONFIG.car.rideHeight + 1);
    a = flat([gadget('turboring', { radius: 2.4, position: { x: 0, y: 1.4, z: 0 } })]); w = createWorld(a); w.cars[0].velocity = { x: 0, y: 0, z: 10 }; stepWorld(w, a, {});
    expect(w.cars[0].velocity.z).toBeGreaterThan(15);
  });
  it('Drehbalken und Schiebeblock schubsen Karts', () => {
    let a = flat([gadget('drehbalken', { radius: 5, position: { x: 0, y: 0, z: 0 } })]); let w = createWorld(a); place(w, 0, 3); stepWorld(w, a, {});
    expect(Math.hypot(w.cars[0].velocity.x, w.cars[0].velocity.z)).toBeGreaterThan(3);
    a = flat([gadget('schieber', { size: { x: 2.4, z: 2.4 }, position: { x: 0, y: 0, z: 0 } })]); w = createWorld(a); place(w, 0.3, 0); run(w, a, 0.3);
    expect(Math.abs(w.cars[0].velocity.x)).toBeGreaterThan(1);
  });
  it('Lava lässt hüpfen und bremst; Schwerkraft-Faktor der Weltall-Arena verlängert Sprünge', () => {
    const a = flat([gadget('lava', { radius: 30, position: { x: 0, y: 0, z: 0 } })]); const w = createWorld(a); let maxY = 0; for (let i = 0; i < 60; i++) { stepWorld(w, a, {}); maxY = Math.max(maxY, w.cars[0].position.y); }
    expect(maxY).toBeGreaterThan(CONFIG.car.rideHeight + 0.1);
    const air = (scale: number) => { const b = flat([], { gravityScale: scale }); const v = createWorld(b); v.cars[0].velocity.y = 8; v.cars[0].grounded = false; let t = 0; for (let i = 0; i < 600 && (t === 0 || !v.cars[0].grounded); i++) { stepWorld(v, b, {}); t++; } return t; };
    expect(air(0.72)).toBeGreaterThan(air(1) * 1.2);
  });
});

describe('Arenen-Verbund: Tunnel, Tiefgarage, Himmelsschanze', () => {
  const players: Participant[] = [{ id: 'a', name: 'A', bot: false, team: 'blau' }, { id: 'b', name: 'B', bot: false, team: 'rot' }];
  it('Training ohne Gegner öffnet Portale und wechselt deterministisch mit der richtigen Portalart', () => {
    for (const from of COMBAT_ARENAS) for (const portal of (from.gadgets ?? []).filter(g => isPortal(g.kind))) {
      const m = createMatch(from, [players[0]], 'ffa'), copy = structuredClone(m);
      for (const match of [m, copy]) {
        match.phase = 'playing'; match.arenaTime = GADGET_RULES.portalOpenAfter;
        match.world.cars[0].position = { ...portal.position, y: portal.position.y + CONFIG.car.rideHeight };
        stepMatch(match, from, {});
        expect(match.world.arenaId, portal.id).toBe(portal.link);
        expect(match.events.at(-1)?.portalKind).toBe(portal.kind);
        expect(match.remaining).toBe(CONFIG.match.duration);
        expect(match.winner).toBeNull();
      }
      const to = getArenaById(portal.link);
      for (let i = 0; i < 120; i++) {
        const inputs = { a: { throttle: 1, steer: i % 30 < 15 ? 0.4 : -0.4 } };
        stepMatch(m, to, inputs); stepMatch(copy, to, inputs);
      }
      expect(m).toEqual(copy);
    }
  });

  it.each(['mine', 'megabomb'] as const)('erstattet verschwindende %s-Ladungen einmalig und lässt andere Waffen bestehen', kind => {
    const from = getArenaById('schrottplatz'), to = getArenaById('neonstadt');
    for (const held of [null, kind, 'rocket', 'dead'] as const) {
      const m = createMatch(from, players); const car = m.world.cars[0];
      if (held === 'dead') car.health = 0;
      else if (held) { giveItem(car, held); car.ammo = 1; }
      if (kind === 'mine') m.mines.push({ id: 1, ownerId: car.id, position: { ...car.position }, age: 1, armed: true });
      else m.projectiles.push({ id: 1, ownerId: car.id, kind, position: { ...car.position }, velocity: { x: 0, y: 0, z: 0 }, age: 1, remaining: 2, heading: 0 });
      switchMatchArena(m, from, to);
      expect(m.mines).toHaveLength(0); expect(m.projectiles).toHaveLength(0);
      const expectedItem = held === 'dead' ? null : held ?? kind;
      const expectedAmmo = held === 'dead' ? 0 : held === kind ? Math.min(2, WEAPONS[kind].ammo) : 1;
      expect(car.item).toBe(expectedItem); expect(car.ammo).toBe(expectedAmmo);
      switchMatchArena(m, to, from);
      expect(car.item).toBe(expectedItem); expect(car.ammo).toBe(expectedAmmo);
    }
  });
  it('Portal wechselt erst nach der Sperrzeit, alle Karts fahren gemeinsam, Punkte bleiben', () => {
    let arena = getArenaById('schrottplatz');
    const m = createMatch(arena, players, 'team'); m.phase = 'playing';
    m.scores.blau = 3;
    const portal = arena.gadgets!.find(g => isPortal(g.kind))!;
    const drive = () => { const c = m.world.cars[0]; c.position = { x: portal.position.x, y: CONFIG.car.rideHeight, z: portal.position.z }; c.velocity = { x: 0, y: 0, z: 0 }; c.grounded = true; stepMatch(m, arena, {}); };
    drive();
    expect(m.world.arenaId).toBe('schrottplatz');
    m.arenaTime = GADGET_RULES.portalOpenAfter + 1;
    drive();
    expect(m.world.arenaId).toBe(portal.link);
    expect(m.scores.blau).toBe(3);
    expect(m.events.some(e => e.type === 'arena' && e.targetId === portal.link)).toBe(true);
    arena = getArenaById(m.world.arenaId);
    const exit = arena.gadgets!.find(g => isPortal(g.kind) && g.link === 'schrottplatz')!;
    for (const car of m.world.cars) expect(Math.hypot(car.position.x - exit.position.x, car.position.z - exit.position.z)).toBeLessThan(16);
    // Weiterfahren in der neuen Arena: kein sofortiger Rückwechsel, keine Fehler.
    for (let i = 0; i < 120; i++) stepMatch(m, arena, { a: { throttle: 1 }, b: { throttle: 1 } });
    expect(m.world.arenaId).toBe(arena.id);
  });

  it('jede Portalverbindung: 4 Karts kommen frei an, nicht im Rückweg-Tor, fahren selbstständig weiter, Teams/Waffen bleiben', () => {
    const four: Participant[] = [
      { id: 'a', name: 'A', bot: false, team: 'blau' }, { id: 'b', name: 'B', bot: false, team: 'blau' },
      { id: 'c', name: 'C', bot: true, team: 'rot' }, { id: 'd', name: 'D', bot: true, team: 'rot' },
    ];
    let checked = 0;
    for (const from of COMBAT_ARENAS) for (const portal of (from.gadgets ?? []).filter(g => isPortal(g.kind))) {
      const to = getArenaById(portal.link!);
      const m = createMatch(from, four, 'team'); m.phase = 'playing';
      m.world.cars[0].item = 'rocket'; m.world.cars[0].ammo = 2;
      switchMatchArena(m, from, to, 'a');
      expect(m.world.arenaId).toBe(to.id);
      expect(m.world.cars[0].item).toBe('rocket');
      expect(m.participants.map(p => p.team)).toEqual(['blau', 'blau', 'rot', 'rot']);
      const exit = to.gadgets!.find(g => isPortal(g.kind) && g.link === from.id)!;
      for (const car of m.world.cars) {
        expect(insideGadget(exit, car.position), `${from.id}→${to.id}: ${car.id} im Rückweg-Tor`).toBe(false);
        expect(car.position.x).toBeGreaterThan(to.bounds.minX); expect(car.position.x).toBeLessThan(to.bounds.maxX);
        expect(car.position.z).toBeGreaterThan(to.bounds.minZ); expect(car.position.z).toBeLessThan(to.bounds.maxZ);
      }
      const start = m.world.cars.map(c => ({ ...c.position }));
      const inputs = Object.fromEntries(four.filter(p => !p.bot).map(p => [p.id, { throttle: 1 }]));
      for (let i = 0; i < 90; i++) stepMatch(m, to, inputs);
      expect(m.world.arenaId, `${from.id}→${to.id}: kein Ping-Pong`).toBe(to.id);
      for (const [i, car] of m.world.cars.slice(0, 2).entries()) {
        expect(Number.isFinite(car.position.x) && Number.isFinite(car.position.z)).toBe(true);
        expect(Math.hypot(car.position.x - start[i].x, car.position.z - start[i].z), `${from.id}→${to.id}: ${car.id} kommt weg`).toBeGreaterThan(3);
      }
      checked++;
    }
    expect(checked).toBeGreaterThanOrEqual(12);
  });

  it('Bots lösen keinen Arenawechsel aus', () => {
    const arena = getArenaById('schrottplatz');
    const m = createMatch(arena, [{ id: 'a', name: 'A', bot: false, team: null }, { id: 'b', name: 'B', bot: true, team: null }], 'duel'); m.phase = 'playing';
    m.arenaTime = GADGET_RULES.portalOpenAfter + 1;
    const portal = arena.gadgets!.find(g => isPortal(g.kind))!;
    const bot = m.world.cars[1]; bot.position = { x: portal.position.x, y: CONFIG.car.rideHeight, z: portal.position.z }; bot.velocity = { x: 0, y: 0, z: 0 }; bot.grounded = true;
    stepMatch(m, arena, {});
    expect(m.world.arenaId).toBe('schrottplatz');
  });
  it('Arenawechsel markiert den Reset als Portal (keine „Wieder startklar“-Meldung)', () => {
    const arena = getArenaById('schrottplatz');
    const m = createMatch(arena, [{ id: 'a', name: 'A', bot: false, team: null }, { id: 'b', name: 'B', bot: true, team: null }], 'duel'); m.phase = 'playing';
    m.arenaTime = GADGET_RULES.portalOpenAfter + 1;
    const portal = arena.gadgets!.find(g => isPortal(g.kind))!;
    const car = m.world.cars[0]; car.position = { x: portal.position.x, y: CONFIG.car.rideHeight, z: portal.position.z }; car.velocity = { x: 0, y: 0, z: 0 }; car.grounded = true;
    stepMatch(m, arena, {});
    expect(m.world.arenaId).not.toBe('schrottplatz');
    expect(m.world.cars.every(c => c.lastResetReason === 'portal')).toBe(true);
  });
});

