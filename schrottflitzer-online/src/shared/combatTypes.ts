import type { Vec3 } from './math.ts';
import type { WorldState } from './types.ts';
import type { ProjectileKind, WeaponKind } from './weapons.ts';

/** Aufnehmbare Gegenstände/Waffen; Werte in src/shared/weapons.ts. */
export type ItemKind = WeaponKind;
export type { ProjectileKind } from './weapons.ts';
export type MatchMode = 'duel' | 'ffa' | 'team';
export interface Participant { id: string; name: string; team: string | null; bot: boolean }
export interface Projectile {
  id: number; kind: ProjectileKind; ownerId: string;
  position: Vec3; velocity: Vec3; heading: number; age: number; remaining: number;
  /** Nur Kanonenkugel: bisherige Abpraller an Boden/Wänden. */
  bounces?: number;
}
export interface Mine { id: number; ownerId: string; position: Vec3; age: number; armed: boolean }
export interface ItemCrate { id: string; position: Vec3; remaining: number }
export type EventKind = 'attack' | 'hit' | 'kill' | 'pickup' | 'explosion' | 'respawn' | 'shieldEnd' | 'start' | 'overtime' | 'finish' | 'arena';
/** Monoton eindeutige IDs innerhalb einer Partie; (match.id,event.id) identifiziert einen Effekt. */
export interface GameEvent {
  id: number; tick: number; type: EventKind; position: Vec3;
  actorId?: string; targetId?: string; item?: ItemKind; damage?: number; radius?: number;
  /** Nur bei type 'arena': durch welche Portalart gewechselt wurde (für den Übergangstitel). */
  portalKind?: PortalKind;
}
export type PortalKind = 'tunnel' | 'tiefgarage' | 'himmelstor';
export interface MatchState {
  id: string; world: WorldState; mode: MatchMode; participants: Participant[];
  phase: 'countdown' | 'playing' | 'overtime' | 'finished';
  remaining: number; countdown: number; scores: Record<string, number>; winner: string | null;
  projectiles: Projectile[]; mines: Mine[]; crates: ItemCrate[];
  events: GameEvent[]; nextEventId: number; nextEntityId: number;
  /** Sekunden seit Betreten der aktuellen Arena (Portale öffnen erst nach GADGET_RULES.portalOpenAfter). */
  arenaTime?: number;
  /** Zuletzt per Portal verlassene Arena (für Anzeige). */
  previousArenaId?: string;
}
export interface MatchResult {
  id: string; mode: MatchMode; arena: string; winner: string | null;
  participants: Participant[];
  results: { id: string; score: number }[];
}
