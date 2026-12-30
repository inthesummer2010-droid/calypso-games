"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createMatch = createMatch;
exports.isTrainingMatch = isTrainingMatch;
exports.areEnemies = areEnemies;
exports.giveItem = giveItem;
exports.rollItem = rollItem;
exports.knockOut = knockOut;
exports.damageCar = damageCar;
exports.explode = explode;
exports.muzzleWorld = muzzleWorld;
exports.beginMatch = beginMatch;
exports.stepMatch = stepMatch;
exports.portalsOpen = portalsOpen;
exports.switchMatchArena = switchMatchArena;
exports.matchResult = matchResult;
const config_ts_1 = require("./config.js");
const physics_ts_1 = require("./physics.js");
const gadgets_ts_1 = require("./gadgets.js");
const catalog_ts_1 = require("./arenas/catalog.js");
const rng_ts_1 = require("./rng.js");
const math_ts_1 = require("./math.js");
const geometry_ts_1 = require("./geometry.js");
const lobbyRules_ts_1 = require("./lobbyRules.js");
const weapons_ts_1 = require("./weapons.js");
const DT = config_ts_1.CONFIG.simulation.dt;
const EPS = config_ts_1.CONFIG.world.contactEpsilon;
/**
 * Neue Partie. Zulässige Zusammenstellungen regelt `lobbyRules.ts` (1–4 Teilnehmer,
 * Duell = 2, Teams = 1 gegen 1 oder 2 gegen 2). Ein einzelner Teilnehmer ist ein Training.
 */
function createMatch(arena, participants, mode = 'duel', seed = 42, id = `${arena.id}-${seed}`) {
    if (participants.some(p => !p.id || !p.name) || new Set(participants.map(p => p.id)).size !== participants.length)
        throw new Error('Ungültige Teilnehmerliste.');
    const valid = (0, lobbyRules_ts_1.validateSetup)({ mode, participants }, 'match');
    if (!valid.ok)
        throw new Error(valid.reason);
    const scores = Object.create(null);
    participants.forEach(p => { scores[mode === 'team' ? p.team : p.id] = 0; });
    const world = (0, physics_ts_1.createWorld)(arena, seed, participants.map(p => p.id));
    world.cars.forEach(car => { car.spawnProtection = config_ts_1.CONFIG.match.spawnProtection; clearItem(car); });
    return {
        id, world, mode, participants: participants.map(p => ({ ...p })), phase: 'countdown', remaining: config_ts_1.CONFIG.match.duration,
        countdown: config_ts_1.CONFIG.match.countdown, scores, winner: null, projectiles: [], mines: [],
        crates: (arena.itemSpawns ?? arena.spawns.map(s => s.position)).map((p, i) => ({ id: `kiste-${i}`, position: { ...p, y: p.y + config_ts_1.CONFIG.car.rideHeight }, remaining: 0 })),
        events: [], nextEventId: 1, nextEntityId: 1,
    };
}
/** Training/freie Fahrt: nur ein Teilnehmer – kein Zeitlimit, kein Sieger, keine Punkte. */
function isTrainingMatch(match) { return (0, lobbyRules_ts_1.isTraining)(match.participants); }
function areEnemies(match, aId, bId) {
    if (aId === bId)
        return false;
    const a = match.participants.find(p => p.id === aId), b = match.participants.find(p => p.id === bId);
    return !!a && !!b && (match.mode !== 'team' || a.team !== b.team);
}
function canHit(match, owner, target) { return owner === target || areEnemies(match, owner, target); }
function emit(match, event) {
    match.events.push({ ...event, position: { ...event.position }, id: match.nextEventId++, tick: match.world.tick });
    if (match.events.length > config_ts_1.CONFIG.combat.maxEvents)
        match.events.splice(0, match.events.length - config_ts_1.CONFIG.combat.maxEvents);
}
function clearItem(car) { car.item = null; car.ammo = 0; car.weaponCooldown = 0; car.burst = false; }
/** Legt einen Gegenstand mit voller Munition in den Platz (überschreibt). */
function giveItem(car, kind) {
    car.item = kind;
    car.ammo = weapons_ts_1.WEAPONS[kind].ammo;
    car.weaponCooldown = 0;
    car.burst = false;
}
function rollItem(match) {
    const rng = new rng_ts_1.SeededRng(match.world.rngState);
    let value = rng.next() * weapons_ts_1.WEAPON_KINDS.reduce((sum, kind) => sum + weapons_ts_1.WEAPONS[kind].weight, 0);
    match.world.rngState = rng.state;
    for (const kind of weapons_ts_1.WEAPON_KINDS) {
        value -= weapons_ts_1.WEAPONS[kind].weight;
        if (value < 0)
            return kind;
    }
    return 'rocket';
}
function knockOut(match, car, attackerId) {
    if (car.health <= 0)
        return;
    car.health = 0;
    car.respawnRemaining = config_ts_1.CONFIG.match.respawnDelay;
    clearItem(car);
    car.velocity = (0, math_ts_1.vec3)();
    car.shieldRemaining = 0;
    car.spawnProtection = 0;
    car.frostRemaining = 0;
    car.gloveRemaining = 0;
    car.resetRemaining = 0;
    const credited = attackerId && areEnemies(match, attackerId, car.id) ? match.participants.find(p => p.id === attackerId) : undefined;
    if (credited)
        match.scores[match.mode === 'team' ? credited.team : credited.id] += config_ts_1.CONFIG.match.pointsPerKill;
    emit(match, { type: 'kill', position: car.position, actorId: credited?.id, targetId: car.id });
}
function fall(match, car) {
    const last = car.lastEnemyHit;
    knockOut(match, car, last && match.world.elapsed - last.time <= config_ts_1.CONFIG.match.creditWindow ? last.id : undefined);
}
function damageCar(match, car, ownerId, amount, impulse = (0, math_ts_1.vec3)(), frost = false) {
    if (car.health <= 0 || !canHit(match, ownerId, car.id) || car.shieldRemaining > 0 || car.spawnProtection > 0)
        return false;
    const lethal = amount >= car.health;
    if (!lethal)
        car.health = Math.max(0, car.health - amount);
    car.velocity.x += impulse.x;
    car.velocity.y += impulse.y;
    car.velocity.z += impulse.z;
    if (impulse.y > 0)
        car.grounded = false;
    if (ownerId === car.id)
        car.lastEnemyHit = null;
    if (frost && car.frostImmuneRemaining <= 0) {
        car.frostRemaining = weapons_ts_1.WEAPONS.frost.duration;
        car.frostImmuneRemaining = weapons_ts_1.WEAPONS.frost.duration + weapons_ts_1.WEAPONS.frost.immunity;
    }
    if (areEnemies(match, ownerId, car.id))
        car.lastEnemyHit = { id: ownerId, time: match.world.elapsed };
    emit(match, { type: 'hit', position: car.position, actorId: ownerId, targetId: car.id, damage: amount });
    if (lethal)
        knockOut(match, car, ownerId);
    return true;
}
/**
 * Explosion mit drei Schadenszonen (direkt / nah / Rand, siehe weapons.ts).
 * 3D-Abstand zählt; massive Deckung (Boxen, Rampen, Boden) blockt Schaden und Rückstoß.
 * `directId`: unmittelbar getroffenes Fahrzeug (voller Direktschaden, ohne Deckungsprüfung –
 * der Aufschlag-Sweep hat die Sichtlinie bereits geprüft).
 */
function explode(match, arena, position, ownerId, item, directId) {
    const rule = (0, weapons_ts_1.explosionRule)(item);
    emit(match, { type: 'explosion', position, actorId: ownerId, item, radius: rule.radius });
    for (const car of match.world.cars) {
        if (car.health <= 0)
            continue;
        const direct = car.id === directId;
        const distance = (0, geometry_ts_1.distance3)(position, car.position);
        if (!direct && (distance >= rule.radius || !(0, geometry_ts_1.hasLineOfSight)(arena, position, car.position)))
            continue;
        const damage = (0, weapons_ts_1.explosionDamage)(rule, distance, direct);
        if (damage <= 0)
            continue;
        const factor = damage / rule.direct;
        const dx = car.position.x - position.x, dz = car.position.z - position.z, horizontal = Math.hypot(dx, dz);
        const fallback = (0, math_ts_1.forward)(car.heading);
        const direction = { x: horizontal > EPS ? dx / horizontal : -fallback.x, y: config_ts_1.CONFIG.combat.verticalKnockback, z: horizontal > EPS ? dz / horizontal : -fallback.z };
        damageCar(match, car, ownerId, damage, { x: direction.x * rule.knockback * factor, y: direction.y * rule.knockback * factor, z: direction.z * rule.knockback * factor });
    }
}
/** Lokale Mündung (x rechts, y oben, z vorn) → Weltposition; Neigung des Untergrunds wird berücksichtigt. */
function muzzleWorld(car, local, slope = groundSlope(car)) {
    const c = Math.cos(car.heading), s = Math.sin(car.heading);
    return { x: car.position.x + local.x * c + local.z * s, y: car.position.y + local.y + slope * local.z, z: car.position.z - local.x * s + local.z * c };
}
function groundSlope(car, heading = car.heading) {
    if (!car.grounded)
        return 0;
    const direction = (0, math_ts_1.forward)(heading);
    return -(car.groundNormal.x * direction.x + car.groundNormal.z * direction.z) / car.groundNormal.y;
}
/** Geschoss an der Mündung erzeugen; ist die Mündung hinter einer Wand, startet es knapp davor. */
function launch(match, arena, car, kind, muzzle, speed, remaining, yawOffset = 0, pitchOffset = 0) {
    const heading = (0, math_ts_1.wrapAngle)(car.heading + yawOffset);
    const slope = groundSlope(car, heading);
    const pitch = Math.atan(slope) + pitchOffset;
    const direction = (0, math_ts_1.forward)(heading);
    const velocity = { x: direction.x * Math.cos(pitch) * speed, y: Math.sin(pitch) * speed, z: direction.z * Math.cos(pitch) * speed };
    const end = muzzleWorld(car, muzzle, groundSlope(car));
    const t = (0, geometry_ts_1.geometryHit)(arena, car.position, end);
    const position = t === undefined ? end : (0, geometry_ts_1.beforeImpact)(car.position, end, t);
    if (match.projectiles.length >= weapons_ts_1.WEAPON_LIMITS.maxProjectiles)
        match.projectiles.shift();
    match.projectiles.push({ id: match.nextEntityId++, kind, ownerId: car.id, position, velocity, heading, age: 0, remaining, ...(kind === 'cannon' ? { bounces: 0 } : {}) });
}
function placeMine(match, arena, car) {
    const direction = (0, math_ts_1.forward)(car.heading), slope = groundSlope(car), offset = weapons_ts_1.WEAPONS.mine.offset;
    const position = { x: car.position.x - direction.x * offset, y: car.position.y - slope * offset, z: car.position.z - direction.z * offset };
    const surface = (0, physics_ts_1.surfacesAt)(arena, position).filter(s => s.height <= position.y).sort((a, b) => b.height - a.height)[0];
    if (!surface)
        return; // Keine schwebenden Minen hinter einer Absturzkante.
    position.y = surface.height + config_ts_1.CONFIG.car.rideHeight;
    // Erst auf die Fahrbahn projizieren, dann Deckung prüfen; bergab bleibt die Mine hinter dem Auto.
    if (!(0, geometry_ts_1.hasLineOfSight)(arena, car.position, position))
        Object.assign(position, car.position);
    const fallback = (0, physics_ts_1.surfacesAt)(arena, position).filter(s => s.height <= position.y).sort((a, b) => b.height - a.height)[0];
    if (!fallback)
        return;
    position.y = fallback.height + config_ts_1.CONFIG.car.rideHeight;
    if (match.mines.length >= weapons_ts_1.WEAPON_LIMITS.maxMines)
        match.mines.shift();
    match.mines.push({ id: match.nextEntityId++, ownerId: car.id, position, age: 0, armed: false });
}
/** Eine Nutzung des gehaltenen Gegenstands; senkt die Munition und leert den Platz bei 0. */
function useItem(match, arena, car) {
    const kind = car.item;
    if (!kind || (car.weaponCooldown ?? 0) > EPS)
        return false;
    const rule = weapons_ts_1.WEAPONS[kind];
    const ammo = car.ammo > 0 ? car.ammo : rule.ammo; // Fallback für Zustände ohne Munitionsfeld.
    const shot = Math.max(0, rule.ammo - ammo);
    car.ammo = ammo - 1;
    car.weaponCooldown = rule.fireInterval;
    if (car.ammo <= 0)
        clearItem(car);
    if (kind !== 'shield')
        car.spawnProtection = 0;
    const muzzle = (0, weapons_ts_1.muzzleFor)(kind, shot);
    emit(match, { type: 'attack', position: muzzleWorld(car, muzzle, groundSlope(car)), actorId: car.id, item: kind });
    switch (kind) {
        case 'shield':
            car.shieldRemaining = weapons_ts_1.WEAPONS.shield.duration;
            car.frostRemaining = 0;
            break;
        case 'glove': {
            const g = weapons_ts_1.WEAPONS.glove, direction = (0, math_ts_1.forward)(car.heading);
            car.gloveRemaining = g.duration;
            for (const target of match.world.cars) {
                const distance = (0, geometry_ts_1.distance3)(car.position, target.position);
                const angle = (0, math_ts_1.wrapAngle)(Math.atan2(target.position.x - car.position.x, target.position.z - car.position.z) - car.heading);
                if (target.id !== car.id && distance <= g.range && Math.abs(angle) <= g.cone && (0, geometry_ts_1.hasLineOfSight)(arena, car.position, target.position)) {
                    damageCar(match, target, car.id, g.damage, { x: direction.x * g.knockback, y: g.lift, z: direction.z * g.knockback });
                }
            }
            break;
        }
        case 'mine':
            placeMine(match, arena, car);
            break;
        case 'mg': {
            const pattern = weapons_ts_1.WEAPONS.mg.spreadPattern;
            launch(match, arena, car, 'bullet', muzzle, weapons_ts_1.WEAPONS.mg.speed, weapons_ts_1.WEAPONS.mg.lifetime, pattern[shot % pattern.length] * weapons_ts_1.WEAPONS.mg.spread);
            break;
        }
        case 'heavy':
            launch(match, arena, car, 'heavy', muzzle, weapons_ts_1.WEAPONS.heavy.speed, weapons_ts_1.WEAPONS.heavy.lifetime);
            break;
        case 'cannon':
            launch(match, arena, car, 'cannon', muzzle, weapons_ts_1.WEAPONS.cannon.speed, weapons_ts_1.WEAPONS.cannon.lifetime, 0, weapons_ts_1.WEAPONS.cannon.launchPitch);
            break;
        case 'rocket':
            launch(match, arena, car, 'rocket', muzzle, weapons_ts_1.WEAPONS.rocket.speed, weapons_ts_1.WEAPONS.rocket.lifetime);
            break;
        case 'frost':
            launch(match, arena, car, 'frost', muzzle, weapons_ts_1.WEAPONS.frost.speed, weapons_ts_1.WEAPONS.frost.lifetime);
            break;
        case 'megabomb':
            launch(match, arena, car, 'megabomb', muzzle, weapons_ts_1.WEAPONS.megabomb.speed, weapons_ts_1.WEAPONS.megabomb.countdown, 0, weapons_ts_1.WEAPONS.megabomb.launchPitch);
            break;
    }
    return true;
}
/** Leichtes Nachlenken: nur Gegner im kleinen vorderen Kegel, in Reichweite und mit freier Sichtlinie. */
function homeRocket(match, arena, p) {
    const R = weapons_ts_1.WEAPONS.rocket;
    let best;
    let bestDistance = R.homingRange;
    const pitch = Math.atan2(p.velocity.y, Math.hypot(p.velocity.x, p.velocity.z));
    for (const car of match.world.cars) {
        if (car.health <= 0 || !areEnemies(match, p.ownerId, car.id))
            continue;
        const distance = (0, geometry_ts_1.distance3)(car.position, p.position);
        const angle = (0, math_ts_1.wrapAngle)(Math.atan2(car.position.x - p.position.x, car.position.z - p.position.z) - p.heading);
        const elevation = Math.atan2(car.position.y - p.position.y, Math.hypot(car.position.x - p.position.x, car.position.z - p.position.z));
        if (distance < bestDistance && Math.abs(elevation - pitch) < R.homingCone && Math.abs(angle) < R.homingCone && (0, geometry_ts_1.hasLineOfSight)(arena, p.position, car.position)) {
            best = car;
            bestDistance = distance;
        }
    }
    if (!best)
        return;
    const turn = (0, math_ts_1.wrapAngle)(Math.atan2(best.position.x - p.position.x, best.position.z - p.position.z) - p.heading);
    p.heading = (0, math_ts_1.wrapAngle)(p.heading + (0, math_ts_1.clamp)(turn, -R.homingRate * DT, R.homingRate * DT));
    const elevation = Math.atan2(best.position.y - p.position.y, Math.hypot(best.position.x - p.position.x, best.position.z - p.position.z));
    const nextPitch = pitch + (0, math_ts_1.clamp)(elevation - pitch, -R.homingRate * DT, R.homingRate * DT);
    const direction = (0, math_ts_1.forward)(p.heading);
    p.velocity.x = direction.x * Math.cos(nextPitch) * R.speed;
    p.velocity.z = direction.z * Math.cos(nextPitch) * R.speed;
    p.velocity.y = Math.sin(nextPitch) * R.speed;
}
const PROBES = Array.from({ length: 16 }, (_, i) => ({ x: Math.sin(i * Math.PI / 8), z: Math.cos(i * Math.PI / 8) }));
/**
 * Abprall der Kanonenkugel. Boden/Decke: vertikale Spiegelung. Wand: Normale aus kurzen
 * Sondenstrahlen rund um den Kontaktpunkt (funktioniert auch mit gedrehten Boxen).
 */
function bounce(arena, p, contact) {
    const C = weapons_ts_1.WEAPONS.cannon, pad = C.ballRadius;
    const probeY = Math.sign(p.velocity.y) * Math.max(Math.abs(p.velocity.y * DT), 0.15);
    const vertical = probeY !== 0 && (0, geometry_ts_1.geometryHit)(arena, contact, { ...contact, y: contact.y + probeY }, pad) !== undefined;
    if (vertical) {
        p.velocity.y = -p.velocity.y * C.restitution;
        p.velocity.x *= C.bounceFriction;
        p.velocity.z *= C.bounceFriction;
        return;
    }
    let nx = 0, nz = 0;
    for (const probe of PROBES) {
        if ((0, geometry_ts_1.geometryHit)(arena, contact, { x: contact.x + probe.x * 0.2, y: contact.y, z: contact.z + probe.z * 0.2 }, pad) !== undefined) {
            nx -= probe.x;
            nz -= probe.z;
        }
    }
    let length = Math.hypot(nx, nz);
    if (length < EPS) {
        nx = -p.velocity.x;
        nz = -p.velocity.z;
        length = Math.hypot(nx, nz) || 1;
    }
    nx /= length;
    nz /= length;
    const into = p.velocity.x * nx + p.velocity.z * nz;
    if (into < 0) {
        p.velocity.x -= (1 + C.restitution) * into * nx;
        p.velocity.z -= (1 + C.restitution) * into * nz;
    }
    p.velocity.y *= C.bounceFriction;
    p.heading = Math.atan2(p.velocity.x, p.velocity.z);
}
const HIT_RADIUS = {
    rocket: weapons_ts_1.WEAPONS.rocket.hitRadius, bullet: weapons_ts_1.WEAPONS.mg.hitRadius, heavy: weapons_ts_1.WEAPONS.heavy.hitRadius, cannon: weapons_ts_1.WEAPONS.cannon.hitRadius, frost: weapons_ts_1.WEAPONS.frost.hitRadius,
};
/** Darf das Geschoss den eigenen Schützen treffen (nach kurzer Schonzeit)? Nur Explosivgeschosse. */
function ownerHittable(p) {
    if (p.kind === 'rocket')
        return p.age >= weapons_ts_1.WEAPONS.rocket.ownerGrace;
    if (p.kind === 'cannon')
        return p.age >= weapons_ts_1.WEAPONS.cannon.ownerGrace;
    return false;
}
/** Pro Tick: Segment-Sweep gegen Geometrie und Fahrzeuge – kein Durchtunneln dünner Boxen. */
function stepProjectiles(match, arena) {
    match.projectiles = match.projectiles.filter(p => {
        p.age += DT;
        p.remaining = Math.max(0, p.remaining - DT);
        if (p.kind === 'rocket')
            homeRocket(match, arena, p);
        if (p.kind === 'megabomb')
            p.velocity.y -= config_ts_1.CONFIG.world.gravity * DT;
        if (p.kind === 'cannon')
            p.velocity.y -= weapons_ts_1.WEAPONS.cannon.gravity * DT;
        const next = { x: p.position.x + p.velocity.x * DT, y: p.position.y + p.velocity.y * DT, z: p.position.z + p.velocity.z * DT };
        if (p.kind === 'megabomb' && p.velocity.y <= 0) {
            const surface = (0, physics_ts_1.surfacesAt)(arena, next).filter(s => s.height < p.position.y && next.y <= s.height + config_ts_1.CONFIG.car.rideHeight).sort((a, b) => b.height - a.height)[0];
            if (surface) {
                next.y = surface.height + config_ts_1.CONFIG.car.rideHeight;
                p.velocity.y = 0;
            }
        }
        // Kanonenkugel: Mittelpunkt läuft um den Kugelradius über dem Boden; Sweep gegen aufgeblähte Geometrie.
        const wall = (0, geometry_ts_1.geometryHit)(arena, p.position, next, p.kind === 'cannon' ? weapons_ts_1.WEAPONS.cannon.ballRadius : 0);
        let hit, hitTime = wall ?? Infinity;
        if (p.kind !== 'megabomb')
            for (const car of match.world.cars) {
                if (car.health <= 0 || !canHit(match, p.ownerId, car.id) || (car.id === p.ownerId && !ownerHittable(p)) || !(0, geometry_ts_1.hasLineOfSight)(arena, p.position, car.position))
                    continue;
                const t = (0, geometry_ts_1.sphereHit)(p.position, next, car.position, config_ts_1.CONFIG.car.radius + HIT_RADIUS[p.kind]);
                if (t !== undefined && t < hitTime) {
                    hit = car;
                    hitTime = t;
                }
            }
        if (hitTime !== Infinity) {
            const contact = (0, geometry_ts_1.beforeImpact)(p.position, next, hitTime);
            if (p.kind === 'megabomb') {
                p.position = contact;
                p.velocity = (0, math_ts_1.vec3)();
            }
            else if (p.kind === 'cannon' && !hit && (p.bounces ?? 0) < weapons_ts_1.WEAPONS.cannon.maxBounces) {
                p.position = contact;
                p.bounces = (p.bounces ?? 0) + 1;
                bounce(arena, p, contact);
            }
            else {
                p.position = contact;
                if (p.kind === 'rocket' || p.kind === 'cannon')
                    explode(match, arena, contact, p.ownerId, p.kind, hit?.id);
                else if (hit) {
                    const speed = Math.hypot(p.velocity.x, p.velocity.z) || 1;
                    if (p.kind === 'frost')
                        damageCar(match, hit, p.ownerId, weapons_ts_1.WEAPONS.frost.damage, (0, math_ts_1.vec3)(), true);
                    else {
                        const rule = p.kind === 'heavy' ? weapons_ts_1.WEAPONS.heavy : weapons_ts_1.WEAPONS.mg;
                        damageCar(match, hit, p.ownerId, rule.damage, { x: p.velocity.x / speed * rule.knockback, y: 0, z: p.velocity.z / speed * rule.knockback });
                    }
                }
                return false;
            }
        }
        else
            p.position = next;
        if (p.kind === 'megabomb') {
            const damping = Math.exp(-weapons_ts_1.WEAPONS.megabomb.drag * DT);
            p.velocity.x *= damping;
            p.velocity.z *= damping;
        }
        if (p.remaining <= EPS) {
            if (p.kind === 'rocket' || p.kind === 'cannon' || p.kind === 'megabomb')
                explode(match, arena, p.position, p.ownerId, p.kind);
            return false;
        }
        return true;
    });
}
function respawn(match, arena, car) {
    let best = car.spawnIndex, bestDistance = -1, bestClearance = -1;
    const living = match.world.cars.filter(other => other !== car && other.health > 0);
    const enemies = living.filter(other => areEnemies(match, car.id, other.id));
    for (let offset = 0; offset < arena.spawns.length; offset++) {
        const index = (car.spawnIndex + offset) % arena.spawns.length, spawn = arena.spawns[index];
        const center = { ...spawn.position, y: spawn.position.y + config_ts_1.CONFIG.car.rideHeight };
        const clearance = Math.min(...living.map(other => (0, geometry_ts_1.distance3)(center, other.position)));
        const distance = Math.min(...(enemies.length ? enemies : living).map(other => (0, geometry_ts_1.distance3)(spawn.position, other.position)));
        const free = clearance >= config_ts_1.CONFIG.car.radius * config_ts_1.CONFIG.car.spawnClearance;
        const bestFree = bestClearance >= config_ts_1.CONFIG.car.radius * config_ts_1.CONFIG.car.spawnClearance;
        if ((free && !bestFree) || (free === bestFree && (free ? distance > bestDistance : clearance > bestClearance))) {
            best = index;
            bestDistance = distance;
            bestClearance = clearance;
        }
    }
    const spawn = arena.spawns[best];
    const fresh = (0, physics_ts_1.createWorld)(arena, match.world.seed, [car.id]).cars[0];
    Object.assign(car, fresh, { spawnIndex: best, position: { ...spawn.position, y: spawn.position.y + config_ts_1.CONFIG.car.rideHeight }, heading: spawn.heading, spawnProtection: config_ts_1.CONFIG.match.spawnProtection });
    clearItem(car);
    emit(match, { type: 'respawn', position: car.position, targetId: car.id });
}
function checkFinish(match) {
    if (isTrainingMatch(match))
        return; // Training endet nur über das Menü.
    const sorted = Object.entries(match.scores).sort((a, b) => b[1] - a[1]);
    const uniqueLead = sorted.length > 1 && sorted[0][1] > sorted[1][1];
    if ((match.phase === 'playing' && match.remaining <= EPS) || match.phase === 'overtime') {
        if (uniqueLead) {
            match.phase = 'finished';
            match.remaining = 0;
            match.winner = sorted[0][0];
            emit(match, { type: 'finish', position: (0, math_ts_1.vec3)() });
        }
        else if (match.phase !== 'overtime') {
            match.phase = 'overtime';
            match.remaining = 0;
            emit(match, { type: 'overtime', position: (0, math_ts_1.vec3)() });
        }
    }
}
/** Shared start transition also used by server rooms with a zero countdown. */
function beginMatch(match) {
    if (match.phase !== 'countdown')
        return;
    match.countdown = 0;
    match.phase = 'playing';
    emit(match, { type: 'start', position: (0, math_ts_1.vec3)() });
}
/** The only match advancement entry point, called at fixed CONFIG.simulation.dt on client/server. */
function stepMatch(match, arena, inputs = {}) {
    if (match.phase === 'finished')
        return;
    if (match.phase === 'countdown') {
        match.world.tick++;
        match.world.elapsed = match.world.tick * DT;
        match.countdown = Math.max(0, match.countdown - DT);
        if (match.countdown <= EPS) {
            beginMatch(match);
        }
        return;
    }
    for (const car of match.world.cars) {
        if (car.health <= 0) {
            car.respawnRemaining = Math.max(0, car.respawnRemaining - DT);
            if (car.respawnRemaining <= EPS)
                respawn(match, arena, car);
            continue;
        }
        const shield = car.shieldRemaining;
        car.shieldRemaining = Math.max(0, shield - DT);
        car.spawnProtection = Math.max(0, car.spawnProtection - DT);
        car.frostRemaining = Math.max(0, car.frostRemaining - DT);
        car.frostImmuneRemaining = Math.max(0, car.frostImmuneRemaining - DT);
        car.gloveRemaining = Math.max(0, car.gloveRemaining - DT);
        car.weaponCooldown = Math.max(0, (car.weaponCooldown ?? 0) - DT);
        if (shield > 0 && car.shieldRemaining === 0)
            emit(match, { type: 'shieldEnd', position: car.position, targetId: car.id });
    }
    for (const car of match.world.cars) {
        if (car.health <= 0)
            continue;
        const input = (0, physics_ts_1.sanitizeInput)(inputs[car.id]);
        // Ein Druck = eine Nutzung. Dauerfeuer (MG) nur, solange die auslösende Taste gehalten wird;
        // ein später gefüllter Platz feuert bei gehaltener Taste nie automatisch.
        if (!input.item)
            car.burst = false;
        else if (!car.itemHeld) {
            const kind = car.item;
            if (useItem(match, arena, car) && kind && weapons_ts_1.WEAPONS[kind].automatic && car.item === kind)
                car.burst = true;
        }
        else if (car.burst && car.item && weapons_ts_1.WEAPONS[car.item].automatic)
            useItem(match, arena, car);
        else
            car.burst = false;
        car.itemHeld = input.item;
    }
    (0, physics_ts_1.stepWorld)(match.world, arena, inputs, { onFall: car => fall(match, car), onImpact: (a, b, impulse, approachA, approachB) => {
            if (impulse < config_ts_1.CONFIG.car.ramCreditImpulse || !areEnemies(match, a.id, b.id))
                return;
            if (approachA >= config_ts_1.CONFIG.car.ramCreditImpulse)
                b.lastEnemyHit = { id: a.id, time: match.world.elapsed };
            if (approachB >= config_ts_1.CONFIG.car.ramCreditImpulse)
                a.lastEnemyHit = { id: b.id, time: match.world.elapsed };
        } });
    if (handlePortals(match, arena))
        return;
    stepProjectiles(match, arena);
    const M = weapons_ts_1.WEAPONS.mine;
    match.mines = match.mines.filter(mine => {
        mine.age += DT;
        mine.armed = mine.age >= M.armDelay;
        if (mine.age >= M.lifetime)
            return false;
        if (!mine.armed)
            return true;
        const trigger = match.world.cars.filter(car => car.health > 0 && car.spawnProtection <= 0 && car.shieldRemaining <= 0 && canHit(match, mine.ownerId, car.id)
            && (0, geometry_ts_1.distance3)(mine.position, car.position) <= M.triggerRadius && (0, geometry_ts_1.hasLineOfSight)(arena, mine.position, car.position))
            .sort((a, b) => (0, geometry_ts_1.distance3)(mine.position, a.position) - (0, geometry_ts_1.distance3)(mine.position, b.position))[0];
        if (trigger) {
            explode(match, arena, mine.position, mine.ownerId, 'mine', trigger.id);
            return false;
        }
        return true;
    });
    for (const crate of match.crates) {
        crate.remaining = Math.max(0, crate.remaining - DT);
        if (crate.remaining > 0)
            continue;
        const car = match.world.cars.find(car => car.health > 0 && !car.item && Math.abs(car.position.y - crate.position.y) <= weapons_ts_1.WEAPON_LIMITS.pickupHeight
            && (0, geometry_ts_1.distance3)(car.position, crate.position) <= weapons_ts_1.WEAPON_LIMITS.pickupRadius && (0, geometry_ts_1.hasLineOfSight)(arena, car.position, crate.position));
        if (car) {
            giveItem(car, rollItem(match));
            crate.remaining = weapons_ts_1.WEAPON_LIMITS.crateRespawn;
            emit(match, { type: 'pickup', position: crate.position, actorId: car.id, item: car.item });
        }
    }
    if (match.phase === 'playing' && !isTrainingMatch(match))
        match.remaining = Math.max(0, match.remaining - DT);
    checkFinish(match);
}
/** Sind die Arena-Portale schon offen (nach portalOpenAfter Sekunden in dieser Arena)? */
function portalsOpen(match) {
    return (match.phase === 'playing' || match.phase === 'overtime') && (match.arenaTime ?? 0) >= gadgets_ts_1.GADGET_RULES.portalOpenAfter;
}
/**
 * Fährt ein Kart in einen Tunnel/eine Tiefgarage/eine Himmelsschanze, wechseln ALLE Teilnehmer gemeinsam
 * in die Ziel-Arena (Punkte, Lebenspunkte und Gegenstände bleiben). So funktioniert es gleich für
 * Splitscreen, Teams, Bots und Online. Gibt true zurück, wenn gewechselt wurde.
 */
function handlePortals(match, arena) {
    match.arenaTime = (match.arenaTime ?? 0) + DT;
    let target, actor;
    for (const car of match.world.cars) {
        // Nur Menschen lösen den gemeinsamen Wechsel aus: ein Bot, der ins Tor gedrängt wird, reißt niemanden aus dem Kampf.
        const bot = match.participants.find(p => p.id === car.id)?.bot ?? false;
        if (car.portalRequest && !target && car.health > 0 && !bot) {
            target = car.portalRequest;
            actor = car;
        }
        delete car.portalRequest;
    }
    if (!target || !actor || !portalsOpen(match) || target === arena.id)
        return false;
    const next = (0, catalog_ts_1.getArenaById)(target);
    if (next.id !== target)
        return false;
    const kind = (arena.gadgets ?? []).find(g => (0, gadgets_ts_1.isPortal)(g.kind) && g.link === target)?.kind;
    switchMatchArena(match, arena, next, actor.id, kind && (0, gadgets_ts_1.isPortal)(kind) ? kind : undefined);
    return true;
}
/**
 * Laufende Megabomben und liegende Minen verschwinden beim Wechsel. Fair: die verbrauchte Ladung
 * geht an den Besitzer zurück (gleicher Gegenstand → +1 Munition, leerer Platz → Gegenstand mit dieser Munition).
 */
function refundVanishingWeapons(match) {
    const refunds = new Map();
    const add = (owner, kind) => { const m = refunds.get(owner) ?? new Map(); m.set(kind, (m.get(kind) ?? 0) + 1); refunds.set(owner, m); };
    for (const p of match.projectiles)
        if (p.kind === 'megabomb')
            add(p.ownerId, 'megabomb');
    for (const mine of match.mines)
        add(mine.ownerId, 'mine');
    for (const car of match.world.cars) {
        const owed = refunds.get(car.id);
        if (!owed || car.health <= 0)
            continue;
        for (const kind of ['megabomb', 'mine']) {
            const count = owed.get(kind) ?? 0;
            if (count <= 0)
                continue;
            if (car.item === kind)
                car.ammo = Math.min(weapons_ts_1.WEAPONS[kind].ammo, car.ammo + count);
            else if (!car.item) {
                giveItem(car, kind);
                car.ammo = Math.min(weapons_ts_1.WEAPONS[kind].ammo, count);
            }
        }
    }
}
/** Wechselt die laufende Partie in eine andere Arena; Karts erscheinen gestaffelt vor dem Rückweg-Portal. */
function switchMatchArena(match, from, to, actorId, portalKind) {
    const world = match.world;
    world.arenaId = to.id;
    match.previousArenaId = from.id;
    match.arenaTime = 0;
    refundVanishingWeapons(match);
    match.projectiles = [];
    match.mines = [];
    match.crates = (to.itemSpawns ?? to.spawns.map(s => s.position)).map((p, i) => ({ id: `kiste-${i}`, position: { ...p, y: p.y + config_ts_1.CONFIG.car.rideHeight }, remaining: 0 }));
    const exit = (to.gadgets ?? []).find(g => (0, gadgets_ts_1.isPortal)(g.kind) && g.link === from.id);
    world.cars.forEach((car, index) => {
        (0, physics_ts_1.resetCar)(car, to, world.cars, 'portal');
        if (exit) {
            const fx = Math.sin(exit.yaw), fz = Math.cos(exit.yaw), rx = Math.cos(exit.yaw), rz = -Math.sin(exit.yaw);
            const lane = (index % 4) - 1.5, row = Math.floor(index / 4);
            car.position = { x: exit.position.x + fx * (gadgets_ts_1.GADGET_RULES.teleportExit + 4 + row * 4) + rx * lane * 2.6, y: exit.position.y + config_ts_1.CONFIG.car.rideHeight, z: exit.position.z + fz * (gadgets_ts_1.GADGET_RULES.teleportExit + 4 + row * 4) + rz * lane * 2.6 };
            car.heading = exit.yaw;
            car.velocity = { x: fx * 6, y: 0, z: fz * 6 };
            car.resetAnchor = { ...car.position };
            car.stuckAnchor = { ...car.position };
        }
        car.portalRequest = undefined;
        car.gadgetCooldown = 1.5;
        car.gadgetBounceCooldown = 0;
        car.gadgetRingCooldown = 0;
        car.gadgetHopCooldown = 0;
        if (car.health > 0)
            car.spawnProtection = Math.max(car.spawnProtection, config_ts_1.CONFIG.match.spawnProtection);
    });
    emit(match, { type: 'arena', position: exit?.position ?? to.spawns[0].position, actorId, targetId: to.id, ...(portalKind ? { portalKind } : {}) });
}
function matchResult(match) {
    return { id: match.id, mode: match.mode, arena: match.world.arenaId, winner: match.winner, participants: match.participants.map(p => ({ ...p })), results: Object.entries(match.scores).map(([id, score]) => ({ id, score })) };
}
