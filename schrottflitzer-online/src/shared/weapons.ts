/**
 * Zentrale Waffenwerte (Meter, Sekunden, Radiant, Lebenspunkte bei 100 HP).
 * Gilt identisch für lokales Spiel, Bots und Server. Keine Browser-Abhängigkeiten.
 *
 * Bezugsgrößen: Kart-Höchstgeschwindigkeit ca. 13–14 m/s, Arenen ca. 115–135 m Seitenlänge.
 * Lokales Fahrzeug-Koordinatensystem für Mündungen: x = rechts, y = oben, z = vorn,
 * gemessen vom Fahrzeugmittelpunkt (CarState.position). Simulation und 3D-Modell
 * verwenden dieselben Mündungspunkte, damit Geschosse sichtbar aus dem Lauf kommen.
 */
import type { Vec3 } from './math.ts';

export const WEAPON_KINDS = ['rocket', 'mg', 'heavy', 'cannon', 'mine', 'glove', 'frost', 'shield', 'megabomb'] as const;
export type WeaponKind = typeof WEAPON_KINDS[number];
/** Fliegende Objekte. 'bullet' = einzelner MG-Schuss. */
export type ProjectileKind = 'rocket' | 'bullet' | 'heavy' | 'cannon' | 'frost' | 'megabomb';

/**
 * Explosionsschaden in drei Zonen:
 * - direkt: das unmittelbar getroffene Fahrzeug (bei Megabombe/Mine: innerhalb `directRadius`),
 * - nah: Abstand ≤ `nearRadius`,
 * - Rand: Abstand ≤ `radius`, linear abfallend von `outer` auf `outer * outerEdgeScale`.
 * Massive Deckung (arena.boxes/ramps/Boden) zwischen Explosion und Fahrzeug blockt Schaden und Rückstoß.
 */
export interface ExplosionRule {
  direct: number;
  /** Nur für Flächenwaffen ohne Aufschlagziel (Mine, Megabombe): Kernzone zählt als Direkttreffer. */
  directRadius: number;
  near: number;
  nearRadius: number;
  outer: number;
  outerEdgeScale: number;
  radius: number;
  /** Rückstoß (m/s) für den Direkttreffer; andere Zonen skaliert mit Schadensanteil. */
  knockback: number;
}

/** Gemeinsame Felder aller Waffen. */
export interface WeaponRuleCommon {
  /** Nutzungen pro aufgenommenem Gegenstand (MG: Schüsse). */
  readonly ammo: number;
  /** Relatives Kistengewicht (Megabombe selten). */
  readonly weight: number;
  /** Mindestabstand zwischen zwei Nutzungen in Sekunden. */
  readonly fireInterval: number;
  /** true: Gedrückthalten feuert wiederholt (MG). Sonst eine Nutzung pro Tastendruck. */
  readonly automatic: boolean;
  /** Mündungen (lokal); bei mehreren wechseln sich die Schüsse ab. */
  readonly muzzles: readonly Vec3[];
  /** Kurzer Rückstoß des Waffenmodells in Metern (rein optisch). */
  readonly recoil: number;
}

export const WEAPONS = {
  rocket: {
    ammo: 2, weight: 22, fireInterval: 0.45, automatic: false, recoil: 0.18,
    muzzles: [{ x: -0.66, y: 0.5, z: 1.05 }, { x: 0.66, y: 0.5, z: 1.05 }],
    /** ≈2,5× Kart-Höchstgeschwindigkeit; Reichweite ≈ speed × lifetime ≈ 55 m. */
    speed: 34, lifetime: 1.6, hitRadius: 0.32, ownerGrace: 0.25,
    /** Nur leichtes Nachlenken: kleiner Kegel, langsame Drehrate, nur bei freier Sichtlinie. */
    homingCone: Math.PI / 12, homingRate: 0.35, homingRange: 22,
    explosion: { direct: 55, directRadius: 0, near: 34, nearRadius: 2.2, outer: 16, outerEdgeScale: 0.4, radius: 4.5, knockback: 11 } satisfies ExplosionRule,
  },
  mg: {
    ammo: 12, weight: 18, fireInterval: 0.09, automatic: true, recoil: 0.06,
    muzzles: [{ x: -0.62, y: 0.52, z: 1.08 }, { x: 0.62, y: 0.52, z: 1.08 }],
    /** Viele kleine Treffer; ein volles Magazin ≈ 72 Schaden, wenn alles trifft. */
    speed: 62, lifetime: 0.5, hitRadius: 0.14, damage: 6, knockback: 0.7, ownerGrace: 0.1,
    /** Kleine, deterministische Streuung (Radiant) nach festem Muster pro Schuss. */
    spread: 0.035, spreadPattern: [0, 0.8, -0.6, 0.4, -1, 0.2, 1, -0.3] as readonly number[],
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
    explosion: { direct: 52, directRadius: 0, near: 32, nearRadius: 2, outer: 12, outerEdgeScale: 0.4, radius: 4.2, knockback: 12 } satisfies ExplosionRule,
  },
  mine: {
    ammo: 2, weight: 14, fireInterval: 0.5, automatic: false, recoil: 0.12,
    muzzles: [{ x: 0, y: -0.1, z: -1.25 }],
    /** Falle hinter dem Kart. */
    offset: 2.1, armDelay: 1, lifetime: 20, triggerRadius: 2, blinkHz: 4,
    explosion: { direct: 55, directRadius: 1.2, near: 40, nearRadius: 2.4, outer: 15, outerEdgeScale: 0.4, radius: 5, knockback: 13 } satisfies ExplosionRule,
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
    explosion: { direct: 100, directRadius: 3, near: 60, nearRadius: 6, outer: 25, outerEdgeScale: 0.4, radius: 10, knockback: 22 } satisfies ExplosionRule,
  },
} as const;
/** Typprüfung: jede Waffe hat die gemeinsamen Felder. */
export const WEAPON_RULES: Readonly<Record<WeaponKind, WeaponRuleCommon>> = WEAPONS;

/** Allgemeine Grenzen und Kistenwerte. */
export const WEAPON_LIMITS = {
  crateRespawn: 7, pickupRadius: 1.7, pickupHeight: 1.8,
  /** Obergrenzen aktiver Objekte (MG erzeugt viele kurzlebige Geschosse). */
  maxProjectiles: 64, maxMines: 20,
  /** Mindestanteil des Randschadens, bevor er auf 0 fällt (Sicherheitsnetz für Rundungen). */
  minimumDamage: 1,
} as const;

/** Explosionsregel je Waffe, die explodieren kann. */
export type ExplosiveKind = 'rocket' | 'cannon' | 'mine' | 'megabomb';
export const explosionRule = (kind: ExplosiveKind): ExplosionRule => WEAPONS[kind].explosion;

/**
 * Schaden einer Explosion für ein Fahrzeug im Abstand `distance`.
 * `direct` = dieses Fahrzeug wurde unmittelbar getroffen.
 */
export function explosionDamage(rule: ExplosionRule, distance: number, direct: boolean): number {
  if (direct || (rule.directRadius > 0 && distance <= rule.directRadius)) return rule.direct;
  if (distance <= rule.nearRadius) return rule.near;
  if (distance >= rule.radius) return 0;
  const t = (distance - rule.nearRadius) / Math.max(1e-6, rule.radius - rule.nearRadius);
  return Math.max(WEAPON_LIMITS.minimumDamage, rule.outer * (1 - t * (1 - rule.outerEdgeScale)));
}

/** Mündung für den n-ten Schuss (0-basiert); wechselt bei mehreren Läufen ab. */
/** Darstellungsmaßstab der Waffenmodelle am Kart (rein optisch, aus der Verfolgerkamera gut erkennbar).
 * Die Mündungspunkte werden mit demselben Faktor skaliert, damit Geschosse sichtbar aus dem Lauf kommen. */
export const WEAPON_MODEL_SCALE = 1.4;
export function muzzleFor(kind: WeaponKind, shotIndex: number): Vec3 {
  const list = WEAPONS[kind].muzzles;
  const m = list[((shotIndex % list.length) + list.length) % list.length];
  return { x: m.x * WEAPON_MODEL_SCALE, y: m.y * WEAPON_MODEL_SCALE, z: m.z * WEAPON_MODEL_SCALE };
}
export const weaponAmmo = (kind: WeaponKind): number => WEAPONS[kind].ammo;

/** Anzeigenamen und Kurzsymbole für HUD/Menüs. */
export const WEAPON_LABELS: Record<WeaponKind, { name: string; short: string; icon: string }> = {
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
export function weaponLabel(kind: WeaponKind, ammo?: number): string {
  const label = WEAPON_LABELS[kind];
  return `${label.icon} ${label.name}${ammo !== undefined && WEAPONS[kind].ammo > 1 ? ` ×${ammo}` : ''}`;
}
export const isWeaponKind = (value: unknown): value is WeaponKind =>
  typeof value === 'string' && (WEAPON_KINDS as readonly string[]).includes(value);
