"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sanitizeInput = sanitizeInput;
exports.createWorld = createWorld;
exports.rampHeight = rampHeight;
exports.surfacesAt = surfacesAt;
exports.resetCar = resetCar;
exports.stepWorld = stepWorld;
const gadgets_ts_1 = require("./gadgets.js");
const config_ts_1 = require("./config.js");
const math_ts_1 = require("./math.js");
const types_ts_1 = require("./types.js");
const C = config_ts_1.CONFIG.car;
const EPS = config_ts_1.CONFIG.world.contactEpsilon;
function sanitizeInput(input) {
    const axis = (value) => typeof value === 'number' && Number.isFinite(value) ? (0, math_ts_1.clamp)(value, -1, 1) : 0;
    return {
        throttle: axis(input?.throttle), steer: axis(input?.steer),
        drift: input?.drift === true, item: input?.item === true, reset: input?.reset === true,
    };
}
function createWorld(arena, seed = 1, ids = ['spieler-1']) {
    if (ids.length < 1 || ids.length > config_ts_1.CONFIG.match.maxPlayers || new Set(ids).size !== ids.length) {
        throw new Error('Ein bis vier eindeutige Fahrzeug-IDs erforderlich.');
    }
    return {
        arenaId: arena.id, tick: 0, elapsed: 0, seed: seed >>> 0, rngState: seed >>> 0,
        cars: ids.map((id, index) => {
            const spawnIndex = index % arena.spawns.length;
            const spawn = arena.spawns[spawnIndex];
            return {
                id, spawnIndex, health: config_ts_1.CONFIG.match.maxHealth, item: null, ammo: 0, itemHeld: false,
                shieldRemaining: 0, spawnProtection: 0, frostRemaining: 0, frostImmuneRemaining: 0, respawnRemaining: 0, lastEnemyHit: null, gloveRemaining: 0, position: { ...spawn.position, y: spawn.position.y + C.rideHeight },
                velocity: (0, math_ts_1.vec3)(), heading: spawn.heading, grounded: true, groundNormal: (0, math_ts_1.vec3)(0, 1, 0),
                steering: 0, drifting: false, wheelAngle: 0, resetRemaining: 0, resetHeld: false,
                resetAnchor: { ...spawn.position }, stuckAnchor: { ...spawn.position }, stuckTime: 0,
                flipTime: 0, roll: 0, pitch: 0, rollVelocity: 0, resetCount: 0, lastResetReason: null,
            };
        }),
    };
}
function rampHeight(ramp, point) {
    const local = (0, math_ts_1.toLocal)(point, ramp.position, ramp.yaw);
    if (Math.abs(local.x) > ramp.width / 2 || Math.abs(local.z) > ramp.length / 2)
        return undefined;
    return ramp.position.y + (local.z / ramp.length + 0.5) * ramp.rise;
}
function surfacesAt(arena, point) {
    const result = [];
    const groundLocal = (0, math_ts_1.toLocal)(point, arena.ground.position, arena.ground.yaw);
    if (Math.abs(groundLocal.x) <= arena.ground.size.x / 2 && Math.abs(groundLocal.z) <= arena.ground.size.z / 2) {
        result.push({ height: arena.ground.position.y + arena.ground.size.y / 2, normal: (0, math_ts_1.vec3)(0, 1, 0) });
    }
    for (const box of arena.boxes) {
        const local = (0, math_ts_1.toLocal)(point, box.position, box.yaw);
        if (Math.abs(local.x) <= box.size.x / 2 && Math.abs(local.z) <= box.size.z / 2) {
            result.push({ height: box.position.y + box.size.y / 2, normal: (0, math_ts_1.vec3)(0, 1, 0) });
        }
    }
    for (const ramp of arena.ramps) {
        const height = rampHeight(ramp, point);
        if (height === undefined)
            continue;
        const slope = ramp.rise / ramp.length;
        const direction = (0, math_ts_1.forward)(ramp.yaw);
        const inverseLength = 1 / Math.hypot(1, slope);
        result.push({ height, normal: (0, math_ts_1.vec3)(-direction.x * slope * inverseLength, inverseLength, -direction.z * slope * inverseLength) });
    }
    return result;
}
function reflectVelocity(car, normal) {
    const approach = (0, math_ts_1.dot2)(car.velocity, normal);
    if (approach < 0) {
        car.velocity.x -= (1 + C.restitution) * approach * normal.x;
        car.velocity.z -= (1 + C.restitution) * approach * normal.z;
        if (!car.grounded && -approach > C.impactRollThreshold)
            car.rollVelocity += -approach * C.impactRoll;
    }
}
/** Kreis gegen gedrehten Kasten, einschließlich des Falls Mittelpunkt im Kasten. */
function collideRectangle(car, center, width, depth, yaw) {
    const local = (0, math_ts_1.toLocal)(car.position, center, yaw);
    const closest = { x: (0, math_ts_1.clamp)(local.x, -width / 2, width / 2), z: (0, math_ts_1.clamp)(local.z, -depth / 2, depth / 2) };
    const delta = { x: local.x - closest.x, z: local.z - closest.z };
    const distance = (0, math_ts_1.length2)(delta);
    if (distance >= C.radius)
        return;
    let normal;
    let penetration;
    if (distance > EPS) {
        normal = { x: delta.x / distance, z: delta.z / distance };
        penetration = C.radius - distance;
    }
    else {
        const gapX = width / 2 - Math.abs(local.x);
        const gapZ = depth / 2 - Math.abs(local.z);
        normal = gapX < gapZ ? { x: local.x >= 0 ? 1 : -1, z: 0 } : { x: 0, z: local.z >= 0 ? 1 : -1 };
        penetration = C.radius + Math.min(gapX, gapZ);
    }
    normal = (0, math_ts_1.rotate2)(normal, yaw);
    car.position.x += normal.x * (penetration + EPS);
    car.position.z += normal.z * (penetration + EPS);
    reflectVelocity(car, normal);
}
function collideStatic(car, arena, previousFoot) {
    const foot = car.position.y - C.rideHeight;
    const head = car.position.y + C.halfHeight;
    // Die Vorderachse darf den Plattformrand schon überragen, während der Mittelpunkt
    // noch auf der anschließenden Rampe liegt. Hohe Seitenwände bleiben gesperrt.
    const stepHeight = C.maxStepHeight + (car.grounded
        ? C.radius * Math.hypot(car.groundNormal.x, car.groundNormal.z) / car.groundNormal.y : 0);
    for (const box of arena.boxes) {
        const top = box.position.y + box.size.y / 2;
        const bottom = box.position.y - box.size.y / 2;
        const local = (0, math_ts_1.toLocal)(car.position, box.position, box.yaw);
        if (Math.abs(local.x) < box.size.x / 2 && Math.abs(local.z) < box.size.z / 2
            && previousFoot + C.rideHeight + C.halfHeight <= bottom && head > bottom) {
            car.position.y = bottom - C.halfHeight - EPS;
            car.velocity.y = Math.min(0, car.velocity.y);
            continue;
        }
        // Wer von oben auf der Deckfläche landet, wird vertikal statt seitlich aufgelöst.
        if (head <= bottom || foot >= top - EPS || previousFoot >= top - EPS
            || (car.grounded && previousFoot >= top - stepHeight))
            continue;
        collideRectangle(car, box.position, box.size.x, box.size.z, box.yaw);
    }
    for (const ramp of arena.ramps) {
        const local = (0, math_ts_1.toLocal)(car.position, ramp.position, ramp.yaw);
        const top = ramp.position.y + ((0, math_ts_1.clamp)(local.z / ramp.length, -0.5, 0.5) + 0.5) * ramp.rise;
        if (head <= ramp.position.y || previousFoot >= top - C.maxStepHeight || foot >= top - EPS)
            continue;
        collideRectangle(car, ramp.position, ramp.width, ramp.length, ramp.yaw);
    }
    const b = arena.bounds;
    const open = (edge, coordinate) => arena.dropEdges?.some(zone => zone.edge === edge && coordinate > zone.min + C.radius && coordinate < zone.max - C.radius);
    if (!open('minX', car.position.z) && car.position.x < b.minX + C.radius) {
        car.position.x = b.minX + C.radius;
        reflectVelocity(car, { x: 1, z: 0 });
    }
    if (!open('maxX', car.position.z) && car.position.x > b.maxX - C.radius) {
        car.position.x = b.maxX - C.radius;
        reflectVelocity(car, { x: -1, z: 0 });
    }
    if (!open('minZ', car.position.x) && car.position.z < b.minZ + C.radius) {
        car.position.z = b.minZ + C.radius;
        reflectVelocity(car, { x: 0, z: 1 });
    }
    if (!open('maxZ', car.position.x) && car.position.z > b.maxZ - C.radius) {
        car.position.z = b.maxZ - C.radius;
        reflectVelocity(car, { x: 0, z: -1 });
    }
}
function collideCars(a, b, onImpact) {
    if (Math.abs(a.position.y - b.position.y) >= C.halfHeight * 2)
        return;
    const dx = b.position.x - a.position.x;
    const dz = b.position.z - a.position.z;
    const distance = Math.hypot(dx, dz);
    if (distance >= C.radius * 2)
        return;
    const normal = distance > EPS ? { x: dx / distance, z: dz / distance } : { x: 1, z: 0 };
    const push = (C.radius * 2 - distance + EPS) / 2;
    a.position.x -= normal.x * push;
    a.position.z -= normal.z * push;
    b.position.x += normal.x * push;
    b.position.z += normal.z * push;
    const relativeSpeed = (b.velocity.x - a.velocity.x) * normal.x + (b.velocity.z - a.velocity.z) * normal.z;
    if (relativeSpeed < 0) {
        const impulse = -(1 + C.carRestitution) * relativeSpeed / 2;
        onImpact?.(a, b, impulse, Math.max(0, (0, math_ts_1.dot2)(a.velocity, normal)), Math.max(0, -(0, math_ts_1.dot2)(b.velocity, normal)));
        a.velocity.x -= impulse * normal.x;
        a.velocity.z -= impulse * normal.z;
        b.velocity.x += impulse * normal.x;
        b.velocity.z += impulse * normal.z;
    }
}
function settleOnSurface(car, arena, previousFoot, wasGrounded) {
    const foot = car.position.y - C.rideHeight;
    let surface;
    for (const candidate of surfacesAt(arena, car.position)) {
        const separating = car.velocity.x * candidate.normal.x + car.velocity.y * candidate.normal.y + car.velocity.z * candidate.normal.z > C.surfaceDetachSpeed;
        if (separating && !wasGrounded)
            continue;
        const canStep = wasGrounded && Math.abs(previousFoot - candidate.height) <= C.maxStepHeight;
        const crossedFromAbove = previousFoot >= candidate.height - EPS && foot <= candidate.height + EPS;
        if ((canStep || crossedFromAbove) && foot <= candidate.height + C.maxStepHeight && (!surface || candidate.height > surface.height)) {
            surface = candidate;
        }
    }
    car.grounded = !!surface;
    car.groundNormal = surface?.normal ?? (0, math_ts_1.vec3)(0, 1, 0);
    if (surface) {
        car.position.y = surface.height + C.rideHeight;
        // Geschwindigkeit auf der schiefen Ebene wird beim Verlassen zum Sprungimpuls.
        car.velocity.y = -(surface.normal.x * car.velocity.x + surface.normal.z * car.velocity.z) / surface.normal.y;
    }
}
function resetCar(car, arena, cars, reason) {
    let spawnIndex = car.spawnIndex;
    let bestDistance = -1;
    for (let offset = 0; offset < arena.spawns.length; offset++) {
        const index = (car.spawnIndex + offset) % arena.spawns.length;
        const candidate = arena.spawns[index];
        const distance = Math.min(...cars.filter(other => other !== car).map(other => Math.hypot(other.position.x - candidate.position.x, other.position.z - candidate.position.z)));
        if (distance > bestDistance) {
            bestDistance = distance;
            spawnIndex = index;
        }
    }
    const spawn = arena.spawns[spawnIndex];
    car.position = { ...spawn.position, y: spawn.position.y + C.rideHeight };
    car.velocity = (0, math_ts_1.vec3)();
    car.heading = spawn.heading;
    car.grounded = true;
    car.groundNormal = (0, math_ts_1.vec3)(0, 1, 0);
    car.steering = 0;
    car.drifting = false;
    car.resetRemaining = 0;
    car.resetAnchor = { ...car.position };
    car.stuckAnchor = { ...car.position };
    car.stuckTime = 0;
    car.flipTime = 0;
    car.roll = 0;
    car.pitch = 0;
    car.rollVelocity = 0;
    car.resetCount++;
    car.lastResetReason = reason;
}
function stepWorld(world, arena, inputs = {}, hooks = {}) {
    const dt = config_ts_1.CONFIG.simulation.dt;
    for (const car of world.cars) {
        if (car.health <= 0)
            continue;
        const input = sanitizeInput(inputs[car.id] ?? types_ts_1.NEUTRAL_INPUT);
        const bounds = arena.bounds;
        const margin = config_ts_1.CONFIG.world.outOfBoundsMargin;
        if (car.position.y < config_ts_1.CONFIG.world.fallResetY || car.position.x < bounds.minX - margin
            || car.position.x > bounds.maxX + margin || car.position.z < bounds.minZ - margin || car.position.z > bounds.maxZ + margin) {
            if (hooks.onFall) {
                hooks.onFall(car);
                continue;
            }
            resetCar(car, arena, world.cars, 'fall');
        }
        if (input.reset && !car.resetHeld && car.resetRemaining <= 0) {
            car.resetRemaining = C.resetDelay;
            car.resetAnchor = { ...car.position };
        }
        car.resetHeld = input.reset;
        if (car.resetRemaining > 0) {
            if (Math.hypot(car.position.x - car.resetAnchor.x, car.position.y - car.resetAnchor.y, car.position.z - car.resetAnchor.z) > C.resetCancelDistance) {
                car.resetRemaining = 0;
            }
            else {
                car.resetRemaining = Math.max(0, car.resetRemaining - dt);
                if (car.resetRemaining <= EPS) {
                    resetCar(car, arena, world.cars, 'manual');
                    continue;
                }
            }
        }
        car.roll = (0, math_ts_1.wrapAngle)(car.roll + car.rollVelocity * dt);
        car.rollVelocity *= Math.exp(-C.orientationDamping * dt);
        const flipped = Math.abs(car.roll) > C.flipAngle || Math.abs(car.pitch) > C.flipAngle;
        car.flipTime = flipped && car.grounded ? car.flipTime + dt : 0;
        if (car.flipTime >= C.autoRightSeconds) {
            car.roll = 0;
            car.pitch = 0;
            car.rollVelocity = 0;
            car.flipTime = 0;
        }
        else if (!flipped && car.grounded) {
            car.roll *= Math.exp(-C.rightingRate * dt);
            car.pitch *= Math.exp(-C.rightingRate * dt);
        }
        const surface = (0, gadgets_ts_1.surfaceModifier)(arena, car);
        const direction = (0, math_ts_1.forward)(car.heading);
        const speed = (0, math_ts_1.dot2)(car.velocity, direction);
        const steeringPower = (0, math_ts_1.clamp)(Math.abs(speed) / C.steerFullSpeed, 0, 1);
        const speedRatio = (0, math_ts_1.clamp)(Math.abs(speed) / C.maxForwardSpeed, 0, 1);
        const steeringResponse = C.steeringResponse + (C.highSpeedSteeringResponse - C.steeringResponse) * speedRatio;
        car.steering += (input.steer - car.steering) * (1 - Math.exp(-steeringResponse * dt));
        if (Math.abs(car.steering) < EPS)
            car.steering = 0;
        car.drifting = input.drift && car.grounded && Math.abs(speed) > C.steerFullSpeed;
        const turnRate = C.steerRate * (1 + (C.highSpeedSteerMultiplier - 1) * speedRatio);
        car.heading = (0, math_ts_1.wrapAngle)(car.heading + car.steering * turnRate * steeringPower * Math.sign(speed) * dt
            * (car.drifting ? C.driftSteerMultiplier : 1) * (car.grounded ? 1 : C.airSteer));
        const heading = (0, math_ts_1.forward)(car.heading);
        const right = { x: heading.z, z: -heading.x };
        let longitudinal = (0, math_ts_1.dot2)(car.velocity, heading);
        let lateral = (0, math_ts_1.dot2)(car.velocity, right);
        const braking = input.throttle * longitudinal < -EPS;
        const acceleration = (braking ? C.brakeDeceleration : input.throttle < 0 ? C.reverseAcceleration : C.acceleration) * surface.acceleration;
        const frozen = car.frostRemaining > 0;
        longitudinal *= Math.exp(-C.rollingDrag * dt * (car.grounded ? 1 : C.airAcceleration));
        const beforeDrive = longitudinal;
        longitudinal += input.throttle * acceleration * (frozen ? config_ts_1.CONFIG.items.frost.accelerationMultiplier : 1) * dt * (car.grounded ? 1 : C.airAcceleration);
        // Ein Bremstakt endet im Stillstand; erst der folgende Takt fährt rückwärts an.
        if (braking && beforeDrive * longitudinal < 0)
            longitudinal = 0;
        // Der Antrieb begrenzt seine eigene Geschwindigkeit, erhält aber äußere Impulse.
        longitudinal = (0, math_ts_1.clamp)(longitudinal, Math.min(beforeDrive, -C.maxReverseSpeed * (frozen ? config_ts_1.CONFIG.items.frost.speedMultiplier : 1)), Math.max(beforeDrive, C.maxForwardSpeed * surface.maxSpeed * (frozen ? config_ts_1.CONFIG.items.frost.speedMultiplier : 1)));
        // Teer/Pfütze bremsen auch bereits schnelle Karts sanft auf ihr Tempolimit.
        if (surface.maxSpeed < 1 && longitudinal > C.maxForwardSpeed * surface.maxSpeed)
            longitudinal = Math.max(C.maxForwardSpeed * surface.maxSpeed, longitudinal * Math.exp(-3 * dt));
        if (car.grounded)
            lateral *= Math.exp(-(car.drifting ? C.driftGrip : C.grip) * surface.grip * dt);
        if (surface.spin)
            car.heading = (0, math_ts_1.wrapAngle)(car.heading + surface.spin * Math.sign(lateral || 1) * (0, math_ts_1.clamp)(Math.abs(longitudinal) / C.maxForwardSpeed, 0, 1) * dt);
        car.velocity.x = heading.x * longitudinal + right.x * lateral;
        car.velocity.z = heading.z * longitudinal + right.z * lateral;
        car.wheelAngle = (0, math_ts_1.wrapAngle)(car.wheelAngle + longitudinal * dt / config_ts_1.CONFIG.render.wheelRadius);
    }
    // Nur die Bewegung wird unterteilt. Eingaben, Timer und Weltzeit bleiben bei 60 Hz.
    // Maximal 14 cm Weg pro Teilschritt schützt auch 30 cm dünne und gedrehte Wände
    // sowie Rampen- und Deckflächen bei hohen Stoßgeschwindigkeiten.
    const maxSpeed = Math.max(0, ...world.cars.filter(car => car.health > 0)
        .map(car => Math.hypot(car.velocity.x, car.velocity.y, car.velocity.z)));
    const substeps = Math.max(1, Math.ceil((maxSpeed + config_ts_1.CONFIG.world.gravity * dt) * dt / config_ts_1.CONFIG.world.collisionTravel));
    const motionDt = dt / substeps;
    const starts = arena.gadgets?.length ? world.cars.map(car => ({ ...car.position })) : [];
    for (let substep = 0; substep < substeps; substep++) {
        const previous = world.cars.map(car => ({ foot: car.position.y - C.rideHeight, grounded: car.grounded }));
        for (const car of world.cars) {
            if (car.health <= 0)
                continue;
            car.velocity.y -= config_ts_1.CONFIG.world.gravity * (arena.gravityScale ?? 1) * motionDt;
            car.position.x += car.velocity.x * motionDt;
            car.position.y += car.velocity.y * motionDt;
            car.position.z += car.velocity.z * motionDt;
        }
        for (let pass = 0; pass < config_ts_1.CONFIG.world.collisionPasses; pass++) {
            for (let a = 0; a < world.cars.length; a++) {
                for (let b = a + 1; b < world.cars.length; b++) {
                    if (world.cars[a].health > 0 && world.cars[b].health > 0)
                        collideCars(world.cars[a], world.cars[b], hooks.onImpact);
                }
            }
            world.cars.forEach((car, index) => { if (car.health > 0)
                collideStatic(car, arena, previous[index].foot); });
        }
        world.cars.forEach((car, index) => {
            if (car.health > 0)
                settleOnSurface(car, arena, previous[index].foot, previous[index].grounded);
        });
    }
    if (arena.gadgets?.length)
        world.cars.forEach((car, index) => (0, gadgets_ts_1.applyGadgets)(arena, car, world.elapsed, dt, starts[index]));
    world.cars.forEach(car => {
        if (car.health <= 0)
            return;
        if (car.position.y < config_ts_1.CONFIG.world.fallResetY) {
            if (hooks.onFall) {
                hooks.onFall(car);
                return;
            }
            resetCar(car, arena, world.cars, 'fall');
        }
        const input = sanitizeInput(inputs[car.id]);
        if (Math.hypot(car.position.x - car.stuckAnchor.x, car.position.z - car.stuckAnchor.z) > C.stuckDistance) {
            car.stuckAnchor = { ...car.position };
            car.stuckTime = 0;
        }
        else if (car.grounded && Math.abs(input.throttle) >= C.stuckMinThrottle) {
            car.stuckTime += dt;
            if (car.stuckTime >= C.stuckSeconds)
                resetCar(car, arena, world.cars, 'stuck');
        }
        else
            car.stuckTime = 0;
    });
    world.tick++;
    world.elapsed = world.tick * dt;
}
