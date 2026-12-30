"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GADGET_RULES = exports.GADGET_INFO = exports.isPortal = exports.PORTAL_KINDS = void 0;
exports.gadgetCycle = gadgetCycle;
exports.chargerActive = chargerActive;
exports.confettiFiring = confettiFiring;
exports.geyserErupting = geyserErupting;
exports.geyserWarning = geyserWarning;
exports.confettiWarning = confettiWarning;
exports.spinnerAngle = spinnerAngle;
exports.pusherOffset = pusherOffset;
exports.gadgetLocal = gadgetLocal;
exports.insideGadget = insideGadget;
exports.surfaceModifier = surfaceModifier;
exports.applyGadgets = applyGadgets;
exports.ringCrossing = ringCrossing;
exports.gadgetFootprintRadius = gadgetFootprintRadius;
const config_ts_1 = require("./config.js");
const math_ts_1 = require("./math.js");
/** Gadgets, die in eine andere Arena führen (link = Ziel-Arena-ID). */
exports.PORTAL_KINDS = ['tunnel', 'tiefgarage', 'himmelstor'];
const isPortal = (kind) => exports.PORTAL_KINDS.includes(kind);
exports.isPortal = isPortal;
/** Spielerklärung für Anleitung, LIESMICH und Tests. */
exports.GADGET_INFO = {
    boost: { name: 'Boost-Pad', effect: 'schießt dich in Pfeilrichtung nach vorn' },
    sprungfeder: { name: 'Federplatte', effect: 'katapultiert dich in die Luft' },
    teleporter: { name: 'Teleporter', effect: 'beamt dich zum Partner-Tor' },
    eis: { name: 'Eisfläche', effect: 'kaum Grip – schlittern!' },
    teer: { name: 'Teergrube', effect: 'bremst stark ab' },
    lava: { name: 'Glutgrube', effect: 'heißer Boden: bremst und lässt dich hüpfen' },
    magnet: { name: 'Magnetfeld', effect: 'zieht Karts zur Mitte' },
    ventilator: { name: 'Neon-Ventilator', effect: 'Windstoß schiebt dich zur Seite' },
    drehbalken: { name: 'Drehbalken', effect: 'rotierender Arm schubst Karts weg' },
    schieber: { name: 'Schiebeblock', effect: 'fährt hin und her und schiebt' },
    ladestation: { name: 'Ladestation', effect: 'repariert langsam, wenn sie leuchtet' },
    konfetti: { name: 'Konfetti-Kanone', effect: 'feuert alle paar Sekunden einen Luftstoß' },
    turboring: { name: 'Turbo-Ring', effect: 'Durchspringen gibt Extra-Tempo' },
    flipper: { name: 'Flipper-Pilz', effect: 'prallt dich wie im Flipper ab' },
    schildkuppel: { name: 'Schildkuppel', effect: 'kurzer Schutzschild (lädt sich wieder auf)' },
    frostgeysir: { name: 'Frost-Geysir', effect: 'bricht aus und friert kurz ein' },
    drehscheibe: { name: 'Drehscheibe', effect: 'dreht dich mit' },
    oel: { name: 'Ölfleck', effect: 'rutschig, dreht das Heck weg' },
    pfuetze: { name: 'Pfütze', effect: 'spritzt und bremst leicht' },
    antigrav: { name: 'Antigrav-Säule', effect: 'fast schwerelos, lange Sprünge' },
    holoschild: { name: 'Holo-Schild', effect: 'zeigt den Weg (nur Anzeige)', visualOnly: true },
    katapult: { name: 'Sprungschanze', effect: 'schleudert dich nach oben auf höhere Plattformen' },
    tunnel: { name: 'Arena-Tunnel', effect: 'fährt alle zusammen in die nächste Arena' },
    tiefgarage: { name: 'Tiefgaragen-Einfahrt', effect: 'Rampe nach unten in die nächste Arena' },
    himmelstor: { name: 'Himmelsschanze', effect: 'Sprung durchs Sternentor in die Weltall-Arena' },
};
exports.GADGET_RULES = {
    boostSpeed: 21,
    springUp: 9.5,
    springCooldown: 0.8,
    teleportCooldown: 2.2,
    teleportExit: 3,
    magnetPull: 13,
    fanPush: 24,
    spinnerOmega: 1.1,
    spinnerPush: 9,
    spinnerWidth: 0.9,
    pusherAmplitude: 3,
    pusherOmega: 0.9,
    pusherSpeed: 8,
    chargerPeriod: 16,
    chargerActive: 10,
    chargerRate: 9,
    confettiPeriod: 6,
    confettiWindow: 0.35,
    confettiPush: 10,
    ringBoost: 7,
    ringMaxSpeed: 23,
    /** Kurz genug, dass zwei nahe Ringe hintereinander zählen (Durchfahrt wird zusätzlich geprüft). */
    ringCooldown: 0.6,
    bumperPush: 12,
    bumperCooldown: 0.25,
    spinnerCooldown: 0.35,
    pusherCooldown: 0.25,
    /** Magnet: fester Sockel in der Mitte (Kart bleibt außerhalb), Zug flacht davor ab. */
    magnetCore: 0.75,
    magnetSoftZone: 1.2,
    /** Glutgrube: kleiner Hüpfer mit langer Pause, damit man herauslenken kann. */
    lavaHop: 2.4,
    lavaCooldown: 1.1,
    geyserHop: 5,
    geyserHopCooldown: 0.8,
    /** Vorwarnung (nur Anzeige) vor Frost-Geysir und Konfetti-Kanone. */
    warnLead: 1,
    /** Himmelsschanze: echter Sprung über die Rampe. */
    skyJumpUp: 9.5,
    skyJumpForward: 9,
    shieldDuration: 2.5,
    shieldCooldown: 18,
    geyserPeriod: 7,
    geyserWindow: 1,
    geyserFrost: 1.2,
    turntableOmega: 0.8,
    antigravLift: 0.72,
    heightTolerance: 1.4,
    catapultForward: 15,
    catapultUp: 11,
    /** Portale öffnen erst, wenn alle so lange in der Arena waren (kein Hin-und-her). */
    portalOpenAfter: 20,
};
const NONE = { grip: 1, acceleration: 1, maxSpeed: 1, spin: 0 };
function gadgetCycle(gadget, elapsed, period) {
    const t = (elapsed + (gadget.phase ?? 0)) % period;
    return t < 0 ? t + period : t;
}
function chargerActive(g, elapsed) { return gadgetCycle(g, elapsed, exports.GADGET_RULES.chargerPeriod) < exports.GADGET_RULES.chargerActive; }
function confettiFiring(g, elapsed) { return gadgetCycle(g, elapsed, exports.GADGET_RULES.confettiPeriod) < exports.GADGET_RULES.confettiWindow; }
function geyserErupting(g, elapsed) { return gadgetCycle(g, elapsed, exports.GADGET_RULES.geyserPeriod) < exports.GADGET_RULES.geyserWindow; }
/** 0..1 in der Sekunde vor dem nächsten Ausbruch/Schuss (nur für die Vorwarnung in der Optik), sonst 0. */
function geyserWarning(g, elapsed) {
    const t = gadgetCycle(g, elapsed, exports.GADGET_RULES.geyserPeriod) - (exports.GADGET_RULES.geyserPeriod - exports.GADGET_RULES.warnLead);
    return t > 0 ? t / exports.GADGET_RULES.warnLead : 0;
}
function confettiWarning(g, elapsed) {
    const t = gadgetCycle(g, elapsed, exports.GADGET_RULES.confettiPeriod) - (exports.GADGET_RULES.confettiPeriod - exports.GADGET_RULES.warnLead);
    return t > 0 ? t / exports.GADGET_RULES.warnLead : 0;
}
function spinnerAngle(g, elapsed) { return g.yaw + (elapsed + (g.phase ?? 0)) * exports.GADGET_RULES.spinnerOmega; }
function pusherOffset(g, elapsed) { return Math.sin((elapsed + (g.phase ?? 0)) * exports.GADGET_RULES.pusherOmega) * exports.GADGET_RULES.pusherAmplitude; }
/** Lokale Koordinaten (x quer, z in Blickrichtung des Gadgets). */
function gadgetLocal(g, p) {
    const dx = p.x - g.position.x, dz = p.z - g.position.z;
    const c = Math.cos(g.yaw), s = Math.sin(g.yaw);
    return { x: dx * c - dz * s, z: dx * s + dz * c };
}
const dirOf = (yaw) => ({ x: Math.sin(yaw), z: Math.cos(yaw) });
/** Liegt der Punkt (Kart-Mittelpunkt) in der Wirkfläche? Höhe wird separat geprüft. */
function insideGadget(g, p, pad = 0) {
    if (g.radius !== undefined)
        return Math.hypot(p.x - g.position.x, p.z - g.position.z) <= g.radius + pad;
    const size = g.size ?? { x: 4, z: 4 };
    const l = gadgetLocal(g, p);
    return Math.abs(l.x) <= size.x / 2 + pad && Math.abs(l.z) <= size.z / 2 + pad;
}
function atHeight(g, car, tolerance = exports.GADGET_RULES.heightTolerance) {
    return Math.abs(car.position.y - config_ts_1.CONFIG.car.rideHeight - g.position.y) <= tolerance;
}
/** Wirkung auf Grip/Antrieb (vor dem Fahrschritt). */
function surfaceModifier(arena, car) {
    const gadgets = arena.gadgets;
    if (!gadgets || !car.grounded)
        return NONE;
    let m = null;
    for (const g of gadgets) {
        if (g.kind !== 'eis' && g.kind !== 'oel' && g.kind !== 'teer' && g.kind !== 'pfuetze' && g.kind !== 'lava')
            continue;
        if (!insideGadget(g, car.position) || !atHeight(g, car, 0.6))
            continue;
        m ??= { ...NONE };
        if (g.kind === 'eis') {
            m.grip *= 0.16;
            m.acceleration *= 0.7;
        }
        else if (g.kind === 'oel') {
            m.grip *= 0.1;
            m.spin += 1.4;
        }
        else if (g.kind === 'teer') {
            m.maxSpeed *= 0.5;
            m.acceleration *= 0.6;
        }
        else if (g.kind === 'pfuetze') {
            m.maxSpeed *= 0.8;
        }
        else if (g.kind === 'lava') {
            m.maxSpeed *= 0.8;
        }
    }
    return m ?? NONE;
}
/** Impulse, Teleport und Spezialwirkungen (nach dem Bewegungsschritt). */
/**
 * `from` ist die Position vor dem Bewegungsschritt dieses Takts (für echte Durchfahrten, z. B. Turbo-Ring);
 * fehlt sie, wird sie aus der Geschwindigkeit zurückgerechnet.
 */
function applyGadgets(arena, car, elapsed, dt, from) {
    const gadgets = arena.gadgets;
    if (!gadgets || car.health <= 0)
        return;
    const R = exports.GADGET_RULES;
    car.gadgetCooldown = Math.max(0, (car.gadgetCooldown ?? 0) - dt);
    car.gadgetPerkCooldown = Math.max(0, (car.gadgetPerkCooldown ?? 0) - dt);
    car.gadgetBounceCooldown = Math.max(0, (car.gadgetBounceCooldown ?? 0) - dt);
    car.gadgetRingCooldown = Math.max(0, (car.gadgetRingCooldown ?? 0) - dt);
    car.gadgetHopCooldown = Math.max(0, (car.gadgetHopCooldown ?? 0) - dt);
    const start = from ?? { x: car.position.x - car.velocity.x * dt, y: car.position.y - car.velocity.y * dt, z: car.position.z - car.velocity.z * dt };
    for (const g of gadgets) {
        switch (g.kind) {
            case 'boost': {
                if (!car.grounded || !insideGadget(g, car.position) || !atHeight(g, car, 0.6))
                    break;
                const d = dirOf(g.yaw);
                const along = car.velocity.x * d.x + car.velocity.z * d.z;
                if (along < R.boostSpeed) {
                    const add = Math.min(R.boostSpeed - along, 40 * dt);
                    car.velocity.x += d.x * add;
                    car.velocity.z += d.z * add;
                }
                break;
            }
            case 'sprungfeder': {
                if (!car.grounded || (car.gadgetCooldown ?? 0) > 0 || !insideGadget(g, car.position) || !atHeight(g, car, 0.6))
                    break;
                car.velocity.y = R.springUp;
                car.grounded = false;
                car.gadgetCooldown = R.springCooldown;
                break;
            }
            case 'teleporter': {
                if ((car.gadgetCooldown ?? 0) > 0 || !insideGadget(g, car.position) || !atHeight(g, car))
                    break;
                const target = gadgets.find(o => o.id === g.link && o.kind === 'teleporter');
                if (!target)
                    break;
                const speed = Math.max(6, Math.hypot(car.velocity.x, car.velocity.z));
                const d = dirOf(target.yaw);
                car.position.x = target.position.x + d.x * R.teleportExit;
                car.position.z = target.position.z + d.z * R.teleportExit;
                car.position.y = target.position.y + config_ts_1.CONFIG.car.rideHeight + 0.05;
                car.velocity.x = d.x * speed;
                car.velocity.z = d.z * speed;
                car.velocity.y = 0;
                car.heading = target.yaw;
                car.stuckAnchor = { ...car.position };
                car.stuckTime = 0;
                car.resetAnchor = { ...car.position };
                car.resetRemaining = 0;
                car.gadgetCooldown = R.teleportCooldown;
                return; // nach dem Beamen keine weiteren Gadgets in diesem Takt
            }
            case 'magnet': {
                if (!insideGadget(g, car.position) || !atHeight(g, car, 2.5))
                    break;
                const dx = g.position.x - car.position.x, dz = g.position.z - car.position.z, dist = Math.hypot(dx, dz);
                const core = R.magnetCore + config_ts_1.CONFIG.car.radius;
                const nx = dist > 0.01 ? dx / dist : 0, nz = dist > 0.01 ? dz / dist : 1;
                if (dist < core) {
                    // Fester Sockel mit Hufeisenmagnet: Kart an den Rand schieben, Bewegung nach innen aufheben.
                    car.position.x = g.position.x - nx * core;
                    car.position.z = g.position.z - nz * core;
                    const inward = car.velocity.x * nx + car.velocity.z * nz;
                    if (inward > 0) {
                        car.velocity.x -= nx * inward;
                        car.velocity.z -= nz * inward;
                    }
                    break;
                }
                const soft = Math.min(1, (dist - core) / R.magnetSoftZone);
                const strength = (R.magnetPull * (1 - dist / ((g.radius ?? 6) + 0.01)) + 1.5) * soft;
                car.velocity.x += nx * strength * dt;
                car.velocity.z += nz * strength * dt;
                break;
            }
            case 'ventilator': {
                if (!insideGadget(g, car.position) || !atHeight(g, car, 3))
                    break;
                const d = dirOf(g.yaw);
                car.velocity.x += d.x * R.fanPush * dt;
                car.velocity.z += d.z * R.fanPush * dt;
                break;
            }
            case 'drehbalken': {
                const len = g.radius ?? 5;
                if (!atHeight(g, car) || Math.hypot(car.position.x - g.position.x, car.position.z - g.position.z) > len + config_ts_1.CONFIG.car.radius)
                    break;
                const a = spinnerAngle(g, elapsed);
                // Zwei gegenüberliegende Arme = ein Balken durch die Mitte.
                const ax = Math.sin(a), az = Math.cos(a);
                const px = car.position.x - g.position.x, pz = car.position.z - g.position.z;
                const t = Math.max(-len, Math.min(len, px * ax + pz * az));
                const nx = px - ax * t, nz = pz - az * t, dist = Math.hypot(nx, nz);
                const clearance = R.spinnerWidth + config_ts_1.CONFIG.car.radius;
                if (dist > clearance)
                    break;
                // Der Balken bleibt auch während der Schub-Sperrzeit fest.
                const normalX = dist > 0.01 ? nx / dist : az;
                const normalZ = dist > 0.01 ? nz / dist : -ax;
                car.position.x += normalX * (clearance - dist);
                car.position.z += normalZ * (clearance - dist);
                if ((car.gadgetBounceCooldown ?? 0) > 0) {
                    const inward = car.velocity.x * normalX + car.velocity.z * normalZ;
                    if (inward < 0) {
                        car.velocity.x -= normalX * inward;
                        car.velocity.z -= normalZ * inward;
                    }
                    break;
                }
                // Tangentiale Schubrichtung des Arms an dieser Stelle.
                const side = Math.sign(t) || 1;
                const tx = az * side, tz = -ax * side;
                const push = R.spinnerPush * (0.5 + Math.abs(t) / len * 0.5);
                car.velocity.x = tx * push + car.velocity.x * 0.3;
                car.velocity.z = tz * push + car.velocity.z * 0.3;
                if (car.grounded) {
                    car.velocity.y = 2.5;
                    car.grounded = false;
                }
                car.gadgetBounceCooldown = R.spinnerCooldown;
                break;
            }
            case 'schieber': {
                if (!atHeight(g, car))
                    break;
                const off = pusherOffset(g, elapsed);
                const shifted = { ...g, position: { x: g.position.x + Math.cos(g.yaw) * off, y: g.position.y, z: g.position.z - Math.sin(g.yaw) * off } };
                const pad = config_ts_1.CONFIG.car.radius * 0.6;
                if (!insideGadget(shifted, car.position, pad))
                    break;
                const size = g.size ?? { x: 4, z: 4 };
                const l = gadgetLocal(shifted, car.position);
                const halfX = size.x / 2 + pad, halfZ = size.z / 2 + pad;
                // Lokale Achsen in Weltkoordinaten (x = Schieberichtung).
                const ax = { x: Math.cos(g.yaw), z: -Math.sin(g.yaw) }, az = dirOf(g.yaw);
                if (halfX - Math.abs(l.x) <= halfZ - Math.abs(l.z)) {
                    // Stirnseite: aus dem Block drücken und einmalig gedeckelt anschubsen (kein Aufsummieren pro Takt).
                    const vel = Math.cos((elapsed + (g.phase ?? 0)) * R.pusherOmega) >= 0 ? 1 : -1;
                    const sx = Math.abs(l.x) > 0.2 ? Math.sign(l.x) : vel;
                    const move = sx * halfX - l.x;
                    car.position.x += ax.x * move;
                    car.position.z += ax.z * move;
                    const along = car.velocity.x * ax.x + car.velocity.z * ax.z;
                    if ((car.gadgetBounceCooldown ?? 0) <= 0 && along * sx < R.pusherSpeed) {
                        const add = sx * R.pusherSpeed - along;
                        car.velocity.x += ax.x * add;
                        car.velocity.z += ax.z * add;
                        car.gadgetBounceCooldown = R.pusherCooldown;
                    }
                    else if (along * sx < 0) {
                        car.velocity.x -= ax.x * along;
                        car.velocity.z -= ax.z * along;
                    }
                }
                else {
                    // Längsseite: wie eine Wand, nur hinausschieben.
                    const sz = Math.sign(l.z) || 1;
                    const move = sz * halfZ - l.z;
                    car.position.x += az.x * move;
                    car.position.z += az.z * move;
                    const along = car.velocity.x * az.x + car.velocity.z * az.z;
                    if (along * sz < 0) {
                        car.velocity.x -= az.x * along;
                        car.velocity.z -= az.z * along;
                    }
                }
                break;
            }
            case 'ladestation': {
                if (!chargerActive(g, elapsed) || !insideGadget(g, car.position) || !atHeight(g, car))
                    break;
                car.health = Math.min(config_ts_1.CONFIG.match.maxHealth, car.health + R.chargerRate * dt);
                break;
            }
            case 'konfetti': {
                if (!confettiFiring(g, elapsed) || (car.gadgetCooldown ?? 0) > 0 || !insideGadget(g, car.position) || !atHeight(g, car, 2))
                    break;
                const d = dirOf(g.yaw);
                car.velocity.x += d.x * R.confettiPush;
                car.velocity.z += d.z * R.confettiPush;
                car.velocity.y = Math.max(car.velocity.y, 4);
                car.grounded = false;
                car.gadgetCooldown = 1;
                break;
            }
            case 'turboring': {
                if ((car.gadgetRingCooldown ?? 0) > 0)
                    break;
                const crossing = ringCrossing(g, start, car.position);
                if (crossing === 0)
                    break;
                // Schub durch den Ring in Durchfahrtsrichtung (Ringebene = lokale x/y-Ebene, Normale = yaw).
                const n = dirOf(g.yaw);
                car.velocity.x += n.x * crossing * R.ringBoost;
                car.velocity.z += n.z * crossing * R.ringBoost;
                const horizontal = Math.hypot(car.velocity.x, car.velocity.z);
                if (horizontal > R.ringMaxSpeed) {
                    car.velocity.x *= R.ringMaxSpeed / horizontal;
                    car.velocity.z *= R.ringMaxSpeed / horizontal;
                }
                car.gadgetRingCooldown = R.ringCooldown;
                break;
            }
            case 'flipper': {
                const r = (g.radius ?? 1.4) + config_ts_1.CONFIG.car.radius;
                const dx = car.position.x - g.position.x, dz = car.position.z - g.position.z, dist = Math.hypot(dx, dz);
                if (dist > r || !atHeight(g, car))
                    break;
                const nx = dist > 0.01 ? dx / dist : 1, nz = dist > 0.01 ? dz / dist : 0;
                // Der Pilz ist immer fest (auch direkt nach Teleporter/Ring); nur der Abprall-Schub hat eine Sperrzeit.
                car.position.x = g.position.x + nx * r;
                car.position.z = g.position.z + nz * r;
                if ((car.gadgetBounceCooldown ?? 0) > 0) {
                    const inward = car.velocity.x * nx + car.velocity.z * nz;
                    if (inward < 0) {
                        car.velocity.x -= nx * inward;
                        car.velocity.z -= nz * inward;
                    }
                    break;
                }
                car.velocity.x = nx * R.bumperPush;
                car.velocity.z = nz * R.bumperPush;
                car.gadgetBounceCooldown = R.bumperCooldown;
                break;
            }
            case 'schildkuppel': {
                if ((car.gadgetPerkCooldown ?? 0) > 0 || !insideGadget(g, car.position) || !atHeight(g, car))
                    break;
                car.shieldRemaining = Math.max(car.shieldRemaining, R.shieldDuration);
                car.gadgetPerkCooldown = R.shieldCooldown;
                break;
            }
            case 'frostgeysir': {
                if (!geyserErupting(g, elapsed) || !insideGadget(g, car.position) || !atHeight(g, car))
                    break;
                if (car.frostImmuneRemaining <= 0 && car.shieldRemaining <= 0) {
                    car.frostRemaining = Math.max(car.frostRemaining, R.geyserFrost);
                    car.frostImmuneRemaining = R.geyserFrost + 2;
                }
                // Schutzschild schützt auch vor dem Hochwerfen; danach kurze Pause statt Dauer-Hüpfen.
                if (car.grounded && car.shieldRemaining <= 0 && (car.gadgetHopCooldown ?? 0) <= 0) {
                    car.velocity.y = R.geyserHop;
                    car.grounded = false;
                    car.gadgetHopCooldown = R.geyserHopCooldown;
                }
                break;
            }
            case 'drehscheibe': {
                if (!car.grounded || !insideGadget(g, car.position) || !atHeight(g, car, 0.6))
                    break;
                const w = R.turntableOmega * dt;
                const px = car.position.x - g.position.x, pz = car.position.z - g.position.z;
                const c = Math.cos(w), s = Math.sin(w);
                car.position.x = g.position.x + px * c + pz * s;
                car.position.z = g.position.z - px * s + pz * c;
                car.heading = Math.atan2(Math.sin(car.heading + w), Math.cos(car.heading + w));
                break;
            }
            case 'antigrav': {
                if (!insideGadget(g, car.position) || car.position.y - g.position.y > 12)
                    break;
                // Unten hebt die Säule sanft an, weiter oben schwebt man nur noch langsam (kein endloses Steigen).
                const height = car.position.y - config_ts_1.CONFIG.car.rideHeight - g.position.y;
                car.velocity.y += config_ts_1.CONFIG.world.gravity * (arena.gravityScale ?? 1) * (height < 4 ? 1.15 : R.antigravLift) * dt;
                if (car.grounded && car.velocity.y < 3) {
                    car.velocity.y = 3;
                    car.grounded = false;
                }
                break;
            }
            case 'katapult': {
                if (!car.grounded || (car.gadgetCooldown ?? 0) > 0 || !insideGadget(g, car.position) || !atHeight(g, car, 0.6))
                    break;
                const d = dirOf(g.yaw), p = g.power ?? 1;
                const signed = car.velocity.x * d.x + car.velocity.z * d.z;
                // Nur wer in Schanzenrichtung auffährt (oder steht), wird geschleudert – nicht beim seitlichen/rückwärtigen Streifen.
                if (signed < -1)
                    break;
                const along = Math.max(0, signed);
                const forwardSpeed = Math.max(along, R.catapultForward * p);
                car.velocity.x = d.x * forwardSpeed;
                car.velocity.z = d.z * forwardSpeed;
                car.velocity.y = R.catapultUp * p;
                // Blickrichtung weich angleichen statt hart umzuschnappen.
                car.heading = (0, math_ts_1.wrapAngle)((0, math_ts_1.lerpAngle)(car.heading, g.yaw, 0.5));
                car.grounded = false;
                car.gadgetCooldown = 1;
                break;
            }
            case 'tunnel':
            case 'tiefgarage':
            case 'himmelstor': {
                if (!g.link || !insideGadget(g, car.position) || !atHeight(g, car, g.kind === 'himmelstor' ? 4 : 1.4))
                    break;
                car.portalRequest = g.link;
                if (g.kind === 'himmelstor' && car.grounded && (car.gadgetCooldown ?? 0) <= 0) {
                    // Die Rampe steigt zum Sternentor hin an (lokal −z): auf der oberen Hälfte abheben.
                    const inward = { x: -Math.sin(g.yaw), z: -Math.cos(g.yaw) };
                    const speedIn = car.velocity.x * inward.x + car.velocity.z * inward.z;
                    if (speedIn > 1 && gadgetLocal(g, car.position).z < 0.4) {
                        const add = Math.max(0, R.skyJumpForward - speedIn);
                        car.velocity.x += inward.x * add;
                        car.velocity.z += inward.z * add;
                        car.velocity.y = R.skyJumpUp;
                        car.grounded = false;
                        car.gadgetCooldown = 1;
                    }
                }
                break;
            }
            case 'lava': {
                if (!car.grounded || !insideGadget(g, car.position) || !atHeight(g, car, 0.6) || (car.gadgetHopCooldown ?? 0) > 0)
                    break;
                car.velocity.y = R.lavaHop;
                car.grounded = false;
                car.gadgetHopCooldown = R.lavaCooldown;
                break;
            }
            default: break;
        }
    }
}
/**
 * Turbo-Ring: Hat die Bewegung von `from` nach `to` die Ringebene innerhalb der runden Öffnung durchstoßen?
 * +1/−1 = Durchfahrt in bzw. gegen die Ring-Normale, 0 = vorbei, nur daneben oder Sprung (Teleport/Wechsel).
 */
function ringCrossing(g, from, to) {
    const r = g.radius ?? 2.4;
    if (Math.hypot(to.x - from.x, to.z - from.z) > 3)
        return 0;
    const a = gadgetLocal(g, from), b = gadgetLocal(g, to);
    // Mindestens 45° zur Ringebene: seitliches Streifen zählt nicht als Durchfahrt.
    if (Math.abs(b.z - a.z) < Math.abs(b.x - a.x))
        return 0;
    if ((a.z > 0) === (b.z > 0) || a.z === b.z)
        return 0;
    const t = a.z / (a.z - b.z);
    const x = a.x + (b.x - a.x) * t;
    const y = from.y + (to.y - from.y) * t - g.position.y;
    if (Math.hypot(x, y) > r)
        return 0;
    return b.z > a.z ? 1 : -1;
}
/** Prüfhilfe: Fläche, die ein Gadget auf dem Boden belegt (für Abstandstests). */
function gadgetFootprintRadius(g) {
    if (g.kind === 'turboring')
        return 0;
    if (g.radius !== undefined)
        return g.kind === 'drehbalken' ? g.radius + exports.GADGET_RULES.spinnerWidth : g.radius;
    const size = g.size ?? { x: 4, z: 4 };
    const extra = g.kind === 'schieber' ? exports.GADGET_RULES.pusherAmplitude : 0;
    return Math.hypot(size.x / 2 + extra, size.z / 2);
}
