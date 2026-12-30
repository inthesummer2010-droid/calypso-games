import type { Vec3 } from './math.ts';
import type { ItemKind } from './combatTypes.ts';
import type { ArenaGadget } from './gadgets.ts';

export interface CarInput {
  /** -1: Bremsen, dann rückwärts; +1: vorwärts. */
  throttle: number;
  steer: number;
  drift: boolean;
  item: boolean;
  reset: boolean;
}
export const NEUTRAL_INPUT: Readonly<CarInput> = Object.freeze({ throttle: 0, steer: 0, drift: false, item: false, reset: false });
export interface SpawnPoint { position: Vec3; heading: number }
export interface ArenaBox {
  id: string;
  position: Vec3;
  size: Vec3;
  yaw: number;
  color: number;
  /** Nur Kollision (passend zu einem sichtbaren Dekor-Objekt); wird nicht als Kasten gezeichnet. */
  collisionOnly?: boolean;
}
/** Geneigter Kasten: steigt entlang der lokalen +Z-Achse an. */
export interface ArenaRamp {
  id: string;
  position: Vec3;
  width: number;
  length: number;
  rise: number;
  thickness: number;
  yaw: number;
  color: number;
}
export interface ArenaWaypoint { id: string; position: Vec3; neighbors: string[] }
export interface ArenaDecor { kind: string; position: Vec3; yaw: number; scale: number }
export interface ArenaDefinition {
  id: string;
  name: string;
  ground: ArenaBox;
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  /** Only these authored openings permit crossing the outer boundary. */
  dropEdges?: { edge: 'minX' | 'maxX' | 'minZ' | 'maxZ'; min: number; max: number }[];
  boxes: ArenaBox[];
  ramps: ArenaRamp[];
  spawns: SpawnPoint[];
  itemSpawns?: Vec3[];
  waypoints?: ArenaWaypoint[];
  decor?: ArenaDecor[];
  /** Spielelemente mit Wirkung (Boost-Pads, Teleporter …), siehe gadgets.ts. */
  gadgets?: ArenaGadget[];
  /** Lichtstimmung/Thema für die Grafik (optional; Standard je nach id). */
  theme?: string;
  /** Schwerkraft-Faktor (Weltall-Arena < 1); Standard 1. */
  gravityScale?: number;
}
export interface CarState {
  id: string;
  position: Vec3;
  velocity: Vec3;
  heading: number;
  grounded: boolean;
  groundNormal: Vec3;
  steering: number;
  drifting: boolean;
  wheelAngle: number;
  resetRemaining: number;
  resetHeld: boolean;
  resetAnchor: Vec3;
  stuckAnchor: Vec3;
  stuckTime: number;
  flipTime: number;
  roll: number;
  pitch: number;
  rollVelocity: number;
  resetCount: number;
  lastResetReason: 'manual' | 'fall' | 'stuck' | 'portal' | null;
  spawnIndex: number;
  health: number;
  item: ItemKind | null;
  /** Verbleibende Nutzungen des gehaltenen Gegenstands (MG: Schüsse); 0 ohne Gegenstand. */
  ammo: number;
  /** Zeit bis zur nächsten möglichen Nutzung (Feuerrate); fehlt = 0. */
  weaponCooldown?: number;
  /** Dauerfeuer (MG) läuft, solange die Taste seit dem auslösenden Druck gehalten wird. */
  burst?: boolean;
  itemHeld: boolean;
  shieldRemaining: number;
  spawnProtection: number;
  frostRemaining: number;
  frostImmuneRemaining: number;
  respawnRemaining: number;
  lastEnemyHit: { id: string; time: number } | null;
  gloveRemaining: number;
  /** Gadget-Sperrzeit (Federplatte, Teleporter, Schanzen, Konfetti); fehlt = 0. */
  gadgetCooldown?: number;
  /** Eigene kurze Sperrzeit für Abpraller (Flipper, Drehbalken, Schiebeblock); fehlt = 0. */
  gadgetBounceCooldown?: number;
  /** Eigene Sperrzeit für Turbo-Ringe; fehlt = 0. */
  gadgetRingCooldown?: number;
  /** Eigene Sperrzeit für Hüpf-Gefahren (Glutgrube, Frost-Geysir); fehlt = 0. */
  gadgetHopCooldown?: number;
  /** Sperrzeit für Schildkuppel; fehlt = 0. */
  gadgetPerkCooldown?: number;
  /** Fährt gerade in ein Arena-Portal (Ziel-Arena-ID); wird von stepMatch ausgewertet und gelöscht. */
  portalRequest?: string;
}
export interface WorldState {
  arenaId: string;
  tick: number;
  elapsed: number;
  seed: number;
  rngState: number;
  cars: CarState[];
}
export type { MatchState } from './combatTypes.ts';
