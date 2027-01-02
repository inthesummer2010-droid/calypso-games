"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isWeaponKind = exports.WEAPON_LABELS = exports.weaponAmmo = exports.WEAPON_MODEL_SCALE = exports.explosionRule = exports.WEAPON_LIMITS = exports.WEAPON_RULES = exports.WEAPONS = exports.WEAPON_KINDS = void 0;
exports.explosionDamage = explosionDamage;
exports.muzzleFor = muzzleFor;
exports.weaponLabel = weaponLabel;
exports.WEAPON_KINDS = ['rocket', 'mg', 'heavy', 'cannon', 'mine', 'glove', 'frost', 'shield', 'megabomb'];
exports.WEAPONS = {
    rocket: {
        ammo: 2, weight: 22, fireInterval: 0.45, automatic: false, recoil: 0.18,
        muzzles: [{ x: -0.66, y: 0.5, z: 1.05 }, { x: 0.66, y: 0.5, z: 1.05 }],
        /** ≈2,5× Kart-Höchstgeschwindigkeit; Reichweite ≈ speed × lifetime ≈ 55 m. */
        speed: 34, lifetime: 1.6, hitRadius: 0.32, ownerGrace: 0.25,
        /** Nur leichtes Nachlenken: kleiner Kegel, langsame Drehrate, nur bei freier Sichtlinie. */
        homingCone: Math.PI / 12, homingRate: 0.35, homingRange: 22,
        explosion: { direct: 55, directRadius: 0, near: 34, nearRadius: 2.2, outer: 16, outerEdgeScale: 0.4, radius: 4.5, knockback: 11 },
    },
    mg: {
        ammo: 12, weight: 18, fireInterval: 0.09, automatic: true, recoil: 0.06,
        muzzles: [{ x: -0.62, y: 0.52, z: 1.08 }, { x: 0.62, y: 0.52, z: 1.08 }],
        /** Viele kleine Treffer; ein volles Magazin ≈ 72 Schaden, wenn alles trifft. */
        speed: 62, lifetime: 0.5, hitRadius: 0.14, damage: 6, knockback: 0.7, ownerGrace: 0.1,
        /** Kleine, deterministische Streuung (Radiant) nach festem Muster pro Schuss. */
        spread: 0.035, spreadPattern: [0, 0.8, -0.6, 0.4, -1, 0.2, 1, -0.3],
    },
    heavy: {
        ammo: 2, weight: 12, fireInterval: 0.7, automatic: false, recoil: 0.32,
        muzzles: [{ x: 0.64, y: 0.56, z: 1.62 }],
        /** Präzise, kleine Trefferfläche, lange Reichweite (≈ 70 m), sehr schnell. Zwei Treffer = KO. */
        speed: 80, lifetime: 0.9, hitRadius: 0.1, damage: 50, knockback: 9, ownerGrace: 0.1,
    },
    cannon: {
        ammo: 2, weight: 14, fireInterval: 0.6, automatic: false, recoil: 0.26,
        muzzles: [{ x: 0.64, y: 0.86, z: 0.78 }],
        /** Ballistisch: Abschuss leicht nach oben, eigene Schwerkraft, begrenztes Abprallen. */
        speed: 23, launchPitch: 0.3, gravity: 16, lifetime: 3, hitRadius: 0.32, ownerGrace: 0.3,
        /** Höchstens so viele Abpraller an Boden/Wänden; der nächste Aufschlag explodiert. */
        maxBounces: 2, restitution: 0.55, bounceFriction: 0.8, ballRadius: 0.3,
        explosion: { direct: 52, directRadius: 0, near: 32, nearRadius: 2, outer: 12, outerEdgeScale: 0.4, radius: 4.2, knockback: 12 },
    },
    mine: {
        ammo: 2, weight: 14, fireInterval: 0.5, automatic: false, recoil: 0.12,
        muzzles: [{ x: 0, y: -0.1, z: -1.25 }],
        /** Falle hinter dem Kart. */
        offset: 2.1, armDelay: 1, lifetime: 20, triggerRadius: 2, blinkHz: 4,
        explosion: { direct: 55, directRadius: 1.2, near: 40, nearRadius: 2.4, outer: 15, outerEdgeScale: 0.4, radius: 5, knockback: 13 },
    },
    glove: {
        ammo: 3, weight: 14, fireInterval: 0.45, automatic: false, recoil: 0,
        muzzles: [{ x: 0, y: 0.62, z: 1.3 }],
        /** Kurzer Nahkampf mit starkem Stoß. */
        range: 3.7, cone: Math.PI / 3, damage: 22, knockback: 24, lift: 5, duration: 0.24,
    },
    frost: {
        ammo: 2, weight: 12, fireInterval: 0.5, automatic: false, recoil: 0.14,
        muzzles: [{ x: -0.64, y: 0.55, z: 1.2 }],
        /** Gerades Geschoss, kurze Verlangsamung. Verlangsamungsfaktoren selbst: CONFIG.items.frost (Physik). */
        speed: 40, lifetime: 1.2, hitRadius: 0.35, damage: 10, duration: 2, immunity: 1.5, ownerGrace: 0.1,
    },
    shield: {
        ammo: 1, weight: 10, fireInterval: 0, automatic: false, recoil: 0,
        muzzles: [{ x: 0, y: 0.5, z: 0 }],
        duration: 5,
    },
    megabomb: {
        ammo: 1, weight: 2, fireInterval: 0, automatic: false, recoil: 0.3,
        muzzles: [{ x: 0, y: 0.95, z: 1.25 }],
        /** Selten und stark: rollt vorwärts, deutlicher Countdown, Kernzone schaltet ungeschützte Karts aus. */
        speed: 13, launchPitch: 0.35, countdown: 3.5, drag: 1.1,
        explosion: { direct: 100, directRadius: 3, near: 60, nearRadius: 6, outer: 25, outerEdgeScale: 0.4, radius: 10, knockback: 22 },
    },
};
/** Typprüfung: jede Waffe hat die gemeinsamen Felder. */
exports.WEAPON_RULES = exports.WEAPONS;
/** Allgemeine Grenzen und Kistenwerte. */
exports.WEAPON_LIMITS = {
    crateRespawn: 7, pickupRadius: 1.7, pickupHeight: 1.8,
    /** Obergrenzen aktiver Objekte (MG erzeugt viele kurzlebige Geschosse). */
    maxProjectiles: 64, maxMines: 20,
    /** Mindestanteil des Randschadens, bevor er auf 0 fällt (Sicherheitsnetz für Rundungen). */
    minimumDamage: 1,
};
const explosionRule = (kind) => exports.WEAPONS[kind].explosion;
exports.explosionRule = explosionRule;
/**
 * Schaden einer Explosion für ein Fahrzeug im Abstand `distance`.
 * `direct` = dieses Fahrzeug wurde unmittelbar getroffen.
 */
function explosionDamage(rule, distance, direct) {
    if (direct || (rule.directRadius > 0 && distance <= rule.directRadius))
        return rule.direct;
    if (distance <= rule.nearRadius)
        return rule.near;
    if (distance >= rule.radius)
        return 0;
    const t = (distance - rule.nearRadius) / Math.max(1e-6, rule.radius - rule.nearRadius);
    return Math.max(exports.WEAPON_LIMITS.minimumDamage, rule.outer * (1 - t * (1 - rule.outerEdgeScale)));
}
/** Mündung für den n-ten Schuss (0-basiert); wechselt bei mehreren Läufen ab. */
/** Darstellungsmaßstab der Waffenmodelle am Kart (rein optisch, aus der Verfolgerkamera gut erkennbar).
 * Die Mündungspunkte werden mit demselben Faktor skaliert, damit Geschosse sichtbar aus dem Lauf kommen. */
exports.WEAPON_MODEL_SCALE = 1.4;
function muzzleFor(kind, shotIndex) {
    const list = exports.WEAPONS[kind].muzzles;
    const m = list[((shotIndex % list.length) + list.length) % list.length];
    return { x: m.x * exports.WEAPON_MODEL_SCALE, y: m.y * exports.WEAPON_MODEL_SCALE, z: m.z * exports.WEAPON_MODEL_SCALE };
}
const weaponAmmo = (kind) => exports.WEAPONS[kind].ammo;
exports.weaponAmmo = weaponAmmo;
/** Anzeigenamen und Kurzsymbole für HUD/Menüs. */
exports.WEAPON_LABELS = {
    rocket: { name: 'Rakete', short: 'Rakete', icon: '↗' },
    mg: { name: 'Maschinengewehr', short: 'MG', icon: '⁞' },
    heavy: { name: 'Schweres Geschoss', short: 'Schwer', icon: '➤' },
    cannon: { name: 'Kanonenkugel', short: 'Kanone', icon: '◕' },
    mine: { name: 'Mine', short: 'Mine', icon: '●' },
    glove: { name: 'Boxhandschuh', short: 'Box', icon: '✊' },
    frost: { name: 'Frostgeschoss', short: 'Frost', icon: '❄' },
    shield: { name: 'Schutzschild', short: 'Schild', icon: '◉' },
    megabomb: { name: 'Megabombe', short: 'Mega', icon: '☢' },
};
/** z. B. „↗ Rakete“; mit Munition „↗ Rakete ×2“. */
function weaponLabel(kind, ammo) {
    const label = exports.WEAPON_LABELS[kind];
    return `${label.icon} ${label.name}${ammo !== undefined && exports.WEAPONS[kind].ammo > 1 ? ` ×${ammo}` : ''}`;
}
const isWeaponKind = (value) => typeof value === 'string' && exports.WEAPON_KINDS.includes(value);
exports.isWeaponKind = isWeaponKind;
