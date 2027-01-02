import { CONFIG } from '../shared/config.ts';
import { getCosmeticById } from '../progress/cosmetics.ts';
import { COMBAT_ARENAS } from '../shared/arenas/catalog.ts';
import type { GameEvent, ItemCrate, ItemKind, MatchMode, MatchResult, MatchState, Mine, Participant, Projectile } from '../shared/combatTypes.ts';
import type { Vec3 } from '../shared/math.ts';
import type { CarInput } from '../shared/types.ts';
import { WEAPONS, isWeaponKind } from '../shared/weapons.ts';
import { PORTAL_KINDS } from '../shared/gadgets.ts';

export const PROTOCOL_VERSION = 1 as const;
export const MAX_MESSAGE_BYTES = 4096;
/** Server->Client-Nachrichten (Snapshots mit Ereignissen) dürfen größer sein als Client-Eingaben. */
export const MAX_SERVER_MESSAGE_BYTES = 512 * 1024;
export const MAX_NAME_LENGTH = 24;
export const MAX_ID_LENGTH = 48;
export const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const ROOM_CODE_LENGTH = 5;
export const MAX_ROOM_SLOTS = 4 as const;
export const DEFAULT_ARENA_ID = 'schrottplatz';
export const DEFAULT_TEAMS = ['blau', 'koralle'] as const;
export const VALID_MODES: readonly MatchMode[] = ['duel', 'ffa', 'team'];
/** Online nur die drei fertigen Arenen; die interne Fahrtest-Arena bleibt lokal. */
export const VALID_ARENA_IDS: readonly string[] = COMBAT_ARENAS.filter(a => a.id !== 'fahrtest').map(a => a.id);

export type ServerErrorCode =
  | 'ROOM_NOT_FOUND'
  | 'ROOM_FULL'
  | 'MATCH_RUNNING'
  | 'NOT_HOST'
  | 'INVALID'
  | 'HOST_LEFT'
  | 'RATE_LIMIT';

export type ClientErrorCode =
  | ServerErrorCode
  | 'SERVER_UNREACHABLE'
  | 'CONNECTION_LOST';

export interface KartLookIds {
  driver: string;
  body: string;
  paint: string;
}

/** Ausschließlich Darstellungsdaten; kein Bestandteil der Spielregeln. */
export interface OnlineParticipant extends Participant {
  look?: KartLookIds;
}

export interface LobbySlot {
  id: string;
  name: string;
  isBot: boolean;
  team: string | null;
  ready: boolean;
  deviceId: string | null;
  look?: KartLookIds;
}

export interface LobbyState {
  code: string;
  hostDeviceId: string;
  mode: MatchMode;
  arenaId: string;
  slots: LobbySlot[];
  max: typeof MAX_ROOM_SLOTS;
  freeSlots: number;
  running: boolean;
  rematchVotes: string[];
  /** Teams: true = automatisch nach Gerät, false = vom Host eingeteilt (optional für ältere Server). */
  autoTeams?: boolean;
}

export interface SnapshotCar {
  id: string;
  position: Vec3;
  velocity: Vec3;
  heading: number;
  roll: number;
  pitch: number;
  steering: number;
  wheelAngle: number;
  grounded: boolean;
  drifting: boolean;
  health: number;
  item: ItemKind | null;
  /** Verbleibende Nutzungen des Gegenstands. Optional für Rückwärtskompatibilität (fehlt = volle Munition bzw. 0). */
  ammo?: number;
  shieldRemaining: number;
  spawnProtection: number;
  frostRemaining: number;
  /** Optional für Rückwärtskompatibilität mit älteren Servern. */
  frostImmuneRemaining?: number;
  gloveRemaining: number;
  respawnRemaining: number;
  resetRemaining: number;
}

export interface MatchSnapshot {
  matchId: string;
  arenaId: string;
  mode: MatchMode;
  tick: number;
  serverTime: number;
  phase: MatchState['phase'];
  remaining: number;
  countdown: number;
  /** Sekunden seit Betreten der aktuellen Arena (Portal-Sperrzeit, autoritativ vom Server). Optional für ältere Server. */
  arenaTime?: number;
  scores: Record<string, number>;
  winner: string | null;
  participants: OnlineParticipant[];
  cars: SnapshotCar[];
  projectiles: Projectile[];
  mines: Mine[];
  crates: ItemCrate[];
  events: GameEvent[];
}

export interface CreateRoomMessage {
  version: typeof PROTOCOL_VERSION;
  type: 'createRoom';
  localHumans: 1 | 2;
  names: [string] | [string, string];
  looks?: [KartLookIds] | [KartLookIds, KartLookIds];
  mode?: MatchMode;
  arenaId?: string;
}

export interface JoinRoomMessage {
  version: typeof PROTOCOL_VERSION;
  type: 'joinRoom';
  code: string;
  localHumans: 1 | 2;
  names: [string] | [string, string];
  looks?: [KartLookIds] | [KartLookIds, KartLookIds];
}

export interface SetReadyMessage {
  version: typeof PROTOCOL_VERSION;
  type: 'setReady';
  ready: boolean;
  participantId?: string;
}

export interface BotAddSpec {
  name?: string;
  team?: string | null;
}

export interface HostSettingsPatch {
  mode?: MatchMode;
  arenaId?: string;
  addBot?: boolean | BotAddSpec;
  removeBot?: boolean | string;
  removeBotId?: string;
  botCount?: 0 | 1 | 2 | 3;
  teams?: Record<string, string | null>;
  /** true: Teams automatisch nach Gerät einteilen (Menschen am selben Gerät zusammen). */
  autoTeams?: boolean;
}

export interface HostSettingsMessage extends HostSettingsPatch {
  version: typeof PROTOCOL_VERSION;
  type: 'hostSettings';
}

export interface StartMatchMessage {
  version: typeof PROTOCOL_VERSION;
  type: 'startMatch';
}

export interface InputMessage {
  version: typeof PROTOCOL_VERSION;
  type: 'input';
  participantId: string;
  seq?: number;
  input: Partial<CarInput>;
}

export type RematchAction = 'rematch' | 'backToLobby';

export interface RematchVoteMessage {
  version: typeof PROTOCOL_VERSION;
  type: 'rematchVote';
  action: RematchAction;
  participantId?: string;
}

export interface LeaveRoomMessage {
  version: typeof PROTOCOL_VERSION;
  type: 'leaveRoom';
}

export interface PingMessage {
  version: typeof PROTOCOL_VERSION;
  type: 'ping';
  clientTime: number;
}

export type ClientMessage =
  | CreateRoomMessage
  | JoinRoomMessage
  | SetReadyMessage
  | HostSettingsMessage
  | StartMatchMessage
  | InputMessage
  | RematchVoteMessage
  | LeaveRoomMessage
  | PingMessage;

export interface JoinedRoomMessage {
  version: typeof PROTOCOL_VERSION;
  type: 'joinedRoom';
  code: string;
  deviceId: string;
  participantIds: string[];
  isHost: boolean;
  lobby: LobbyState;
}

export interface LobbyMessage {
  version: typeof PROTOCOL_VERSION;
  type: 'lobby';
  lobby: LobbyState;
}

export interface MatchStartedMessage {
  version: typeof PROTOCOL_VERSION;
  type: 'matchStarted';
  matchId: string;
  seed: number;
  mode: MatchMode;
  arenaId: string;
  participants: OnlineParticipant[];
  snapshot: MatchSnapshot;
}

export interface SnapshotMessage {
  version: typeof PROTOCOL_VERSION;
  type: 'snapshot';
  snapshot: MatchSnapshot;
}

export type MatchEndReason = 'completed' | 'aborted';

export interface MatchEndedMessage {
  version: typeof PROTOCOL_VERSION;
  type: 'matchEnded';
  reason: MatchEndReason;
  result: Omit<MatchResult, 'participants'> & { participants: OnlineParticipant[] };
}

export interface RematchStateMessage {
  version: typeof PROTOCOL_VERSION;
  type: 'rematchState';
  votes: string[];
  required: string[];
}

export interface ErrorMessage {
  version: typeof PROTOCOL_VERSION;
  type: 'error';
  code: ServerErrorCode;
  message: string;
}

export interface PongMessage {
  version: typeof PROTOCOL_VERSION;
  type: 'pong';
  clientTime: number;
  serverTime: number;
}

export type ServerMessage =
  | JoinedRoomMessage
  | LobbyMessage
  | MatchStartedMessage
  | SnapshotMessage
  | MatchEndedMessage
  | RematchStateMessage
  | ErrorMessage
  | PongMessage;

const encoder = new TextEncoder();
const decoder = new TextDecoder('utf-8', { fatal: true });

export function normalizeRoomCode(code: string): string {
  return code.trim().toUpperCase();
}

export function isValidRoomCode(code: unknown): code is string {
  if (typeof code !== 'string' || code.length !== ROOM_CODE_LENGTH) return false;
  for (let i = 0; i < code.length; i++) {
    if (!ROOM_CODE_ALPHABET.includes(code[i])) return false;
  }
  return true;
}

export function generateRoomCode(random: () => number = Math.random): string {
  let code = '';
  for (let i = 0; i < ROOM_CODE_LENGTH; i++) {
    const index = Math.floor(random() * ROOM_CODE_ALPHABET.length) % ROOM_CODE_ALPHABET.length;
    code += ROOM_CODE_ALPHABET[Math.max(0, index)];
  }
  return code;
}

export function sanitizePlayerName(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  if (value.length > MAX_NAME_LENGTH) return null;
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code < 32 || code === 127) return null;
  }
  const trimmed = value.trim();
  if (trimmed.length < 1 || trimmed.length > MAX_NAME_LENGTH) return null;
  return trimmed;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function hasOnlyKeys(obj: Record<string, unknown>, allowed: readonly string[]): boolean {
  return Object.keys(obj).every(key => allowed.includes(key));
}

function isValidId(value: unknown, maxLength = MAX_ID_LENGTH): value is string {
  if (typeof value !== 'string' || value.length < 1 || value.length > maxLength) return false;
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code < 32 || code === 127) return false;
  }
  return value.trim().length > 0;
}

function isValidMode(value: unknown): value is MatchMode {
  return value === 'duel' || value === 'ffa' || value === 'team';
}

function isValidNamesTuple(names: unknown, localHumans: 1 | 2): names is [string] | [string, string] {
  if (!Array.isArray(names) || names.length !== localHumans) return false;
  return names.every(name => sanitizePlayerName(name) !== null);
}

function isValidKartLook(value: unknown): value is KartLookIds {
  if (!isPlainObject(value) || Object.keys(value).length !== 3) return false;
  return (['driver', 'body', 'paint'] as const).every(kind =>
    typeof value[kind] === 'string' && getCosmeticById(value[kind])?.kind === kind
  );
}

function isValidLooksTuple(value: unknown, localHumans: 1 | 2): boolean {
  return Array.isArray(value) && value.length === localHumans && Array.from(value).every(isValidKartLook);
}

function hasValidParticipantLooks(value: unknown, botKey: 'bot' | 'isBot'): boolean {
  return Array.isArray(value) && value.every(participant =>
    isPlainObject(participant) &&
    (!('look' in participant) || (participant[botKey] === false && isValidKartLook(participant.look)))
  );
}

function hasValidLobbyLooks(value: unknown): boolean {
  return isPlainObject(value) && hasValidParticipantLooks(value.slots, 'isBot');
}

function hasValidMatchLooks(value: unknown): boolean {
  return isPlainObject(value) && hasValidParticipantLooks(value.participants, 'bot');
}

const PROJECTILE_KINDS: readonly string[] = ['rocket', 'bullet', 'heavy', 'cannon', 'frost', 'megabomb'];
const MAX_AMMO = Math.max(...Object.values(WEAPONS).map(w => w.ammo));

/** Waffenzustand im Snapshot: bekannte Gegenstände, plausible Munition, bekannte Geschossarten. */
function hasValidCombatSnapshot(value: unknown): boolean {
  if (!isPlainObject(value)) return false;
  if (value.cars !== undefined) {
    if (!Array.isArray(value.cars)) return false;
    for (const car of value.cars) {
      if (!isPlainObject(car)) return false;
      if (car.item !== undefined && car.item !== null && !isWeaponKind(car.item)) return false;
      if (car.ammo !== undefined && (typeof car.ammo !== 'number' || !Number.isInteger(car.ammo) || car.ammo < 0 || car.ammo > MAX_AMMO)) return false;
    }
  }
  if (value.arenaTime !== undefined && (typeof value.arenaTime !== 'number' || !Number.isFinite(value.arenaTime) || value.arenaTime < 0)) return false;
  if (value.events !== undefined) {
    if (!Array.isArray(value.events)) return false;
    for (const e of value.events) {
      if (!isPlainObject(e)) return false;
      if (e.portalKind !== undefined && (typeof e.portalKind !== 'string' || !(PORTAL_KINDS as readonly string[]).includes(e.portalKind))) return false;
    }
  }
  if (value.projectiles !== undefined) {
    if (!Array.isArray(value.projectiles)) return false;
    for (const p of value.projectiles) {
      if (!isPlainObject(p) || typeof p.kind !== 'string' || !PROJECTILE_KINDS.includes(p.kind)) return false;
      if (p.bounces !== undefined && (typeof p.bounces !== 'number' || !Number.isInteger(p.bounces) || p.bounces < 0 || p.bounces > 16)) return false;
    }
  }
  return true;
}

function isValidCarInputShape(value: unknown): value is Partial<CarInput> {
  if (!isPlainObject(value)) return false;
  if (!hasOnlyKeys(value, ['throttle', 'steer', 'drift', 'item', 'reset'])) return false;
  if (value.throttle !== undefined && (typeof value.throttle !== 'number' || !Number.isFinite(value.throttle))) return false;
  if (value.steer !== undefined && (typeof value.steer !== 'number' || !Number.isFinite(value.steer))) return false;
  if (value.drift !== undefined && typeof value.drift !== 'boolean') return false;
  if (value.item !== undefined && typeof value.item !== 'boolean') return false;
  if (value.reset !== undefined && typeof value.reset !== 'boolean') return false;
  return true;
}

export function isValidClientMessage(value: unknown): value is ClientMessage {
  if (!isPlainObject(value)) return false;
  if (value.version !== PROTOCOL_VERSION) return false;
  if (typeof value.type !== 'string') return false;

  switch (value.type) {
    case 'createRoom': {
      if (!hasOnlyKeys(value, ['version', 'type', 'localHumans', 'names', 'looks', 'mode', 'arenaId'])) return false;
      if (value.localHumans !== 1 && value.localHumans !== 2) return false;
      if (!isValidNamesTuple(value.names, value.localHumans)) return false;
      if ('looks' in value && !isValidLooksTuple(value.looks, value.localHumans)) return false;
      if (value.mode !== undefined && !isValidMode(value.mode)) return false;
      if (value.arenaId !== undefined && !isValidId(value.arenaId)) return false;
      return true;
    }
    case 'joinRoom': {
      if (!hasOnlyKeys(value, ['version', 'type', 'code', 'localHumans', 'names', 'looks'])) return false;
      if (typeof value.code !== 'string' || value.code.trim().length < 1 || value.code.length > 16) return false;
      if (value.localHumans !== 1 && value.localHumans !== 2) return false;
      if (!isValidNamesTuple(value.names, value.localHumans)) return false;
      if ('looks' in value && !isValidLooksTuple(value.looks, value.localHumans)) return false;
      return true;
    }
    case 'setReady': {
      if (!hasOnlyKeys(value, ['version', 'type', 'ready', 'participantId'])) return false;
      if (typeof value.ready !== 'boolean') return false;
      if (value.participantId !== undefined && !isValidId(value.participantId)) return false;
      return true;
    }
    case 'hostSettings': {
      if (!hasOnlyKeys(value, ['version', 'type', 'mode', 'arenaId', 'addBot', 'removeBot', 'removeBotId', 'botCount', 'teams', 'autoTeams'])) return false;
      if (value.autoTeams !== undefined && typeof value.autoTeams !== 'boolean') return false;
      if (value.mode !== undefined && !isValidMode(value.mode)) return false;
      if (value.arenaId !== undefined && !isValidId(value.arenaId)) return false;
      if (value.addBot !== undefined) {
        if (typeof value.addBot === 'boolean') {
          // valid
        } else if (isPlainObject(value.addBot)) {
          if (!hasOnlyKeys(value.addBot, ['name', 'team'])) return false;
          if (value.addBot.name !== undefined && sanitizePlayerName(value.addBot.name) === null) return false;
          if (value.addBot.team !== undefined && value.addBot.team !== null && !isValidId(value.addBot.team, MAX_NAME_LENGTH)) return false;
        } else {
          return false;
        }
      }
      if (value.removeBot !== undefined && typeof value.removeBot !== 'boolean' && !isValidId(value.removeBot)) return false;
      if (value.removeBotId !== undefined && !isValidId(value.removeBotId)) return false;
      if (value.botCount !== undefined && value.botCount !== 0 && value.botCount !== 1 && value.botCount !== 2 && value.botCount !== 3) return false;
      if (value.teams !== undefined) {
        if (!isPlainObject(value.teams)) return false;
        const entries = Object.entries(value.teams);
        if (entries.length > MAX_ROOM_SLOTS) return false;
        for (const [id, team] of entries) {
          if (!isValidId(id)) return false;
          if (team !== null && !isValidId(team, MAX_NAME_LENGTH)) return false;
        }
      }
      return true;
    }
    case 'startMatch': {
      return hasOnlyKeys(value, ['version', 'type']);
    }
    case 'input': {
      if (!hasOnlyKeys(value, ['version', 'type', 'participantId', 'seq', 'input'])) return false;
      if (!isValidId(value.participantId)) return false;
      if (value.seq !== undefined && (typeof value.seq !== 'number' || !Number.isInteger(value.seq) || value.seq < 0)) return false;
      if (!isValidCarInputShape(value.input)) return false;
      return true;
    }
    case 'rematchVote': {
      if (!hasOnlyKeys(value, ['version', 'type', 'action', 'participantId'])) return false;
      if (value.action !== 'rematch' && value.action !== 'backToLobby') return false;
      if (value.participantId !== undefined && !isValidId(value.participantId)) return false;
      return true;
    }
    case 'leaveRoom': {
      return hasOnlyKeys(value, ['version', 'type']);
    }
    case 'ping': {
      if (!hasOnlyKeys(value, ['version', 'type', 'clientTime'])) return false;
      return typeof value.clientTime === 'number' && Number.isFinite(value.clientTime);
    }
    default:
      return false;
  }
}

export function isValidServerMessage(value: unknown): value is ServerMessage {
  if (!isPlainObject(value)) return false;
  if (value.version !== PROTOCOL_VERSION) return false;
  if (typeof value.type !== 'string') return false;

  switch (value.type) {
    case 'joinedRoom':
      return (
        hasOnlyKeys(value, ['version', 'type', 'code', 'deviceId', 'participantIds', 'isHost', 'lobby']) &&
        isValidRoomCode(value.code) &&
        isValidId(value.deviceId) &&
        Array.isArray(value.participantIds) &&
        value.participantIds.every(id => isValidId(id)) &&
        typeof value.isHost === 'boolean' &&
        hasValidLobbyLooks(value.lobby)
      );
    case 'lobby':
      return hasOnlyKeys(value, ['version', 'type', 'lobby']) && hasValidLobbyLooks(value.lobby);
    case 'matchStarted':
      return (
        hasOnlyKeys(value, ['version', 'type', 'matchId', 'seed', 'mode', 'arenaId', 'participants', 'snapshot']) &&
        isValidId(value.matchId, 96) &&
        typeof value.seed === 'number' &&
        isValidMode(value.mode) &&
        isValidId(value.arenaId) &&
        hasValidParticipantLooks(value.participants, 'bot') &&
        hasValidMatchLooks(value.snapshot) &&
        hasValidCombatSnapshot(value.snapshot)
      );
    case 'snapshot':
      return hasOnlyKeys(value, ['version', 'type', 'snapshot']) && hasValidMatchLooks(value.snapshot) && hasValidCombatSnapshot(value.snapshot);
    case 'matchEnded':
      return (
        hasOnlyKeys(value, ['version', 'type', 'reason', 'result']) &&
        (value.reason === 'completed' || value.reason === 'aborted') &&
        hasValidMatchLooks(value.result)
      );
    case 'rematchState':
      return (
        hasOnlyKeys(value, ['version', 'type', 'votes', 'required']) &&
        Array.isArray(value.votes) &&
        Array.isArray(value.required)
      );
    case 'error':
      return (
        hasOnlyKeys(value, ['version', 'type', 'code', 'message']) &&
        typeof value.code === 'string' &&
        typeof value.message === 'string' &&
        value.message.length <= 256
      );
    case 'pong':
      return (
        hasOnlyKeys(value, ['version', 'type', 'clientTime', 'serverTime']) &&
        typeof value.clientTime === 'number' &&
        typeof value.serverTime === 'number'
      );
    default:
      return false;
  }
}

function decodeRawMessage(raw: string | Uint8Array | ArrayBuffer, limit = MAX_MESSAGE_BYTES): { ok: true; text: string } | { ok: false; error: string } {
  if (typeof raw === 'string') {
    if (raw.length > limit || encoder.encode(raw).byteLength > limit) {
      return { ok: false, error: `Nachricht überschreitet das Limit von ${Math.round(limit / 1024)} KB.` };
    }
    return { ok: true, text: raw };
  }
  const bytes = raw instanceof Uint8Array ? raw : new Uint8Array(raw);
  if (bytes.byteLength > limit) {
    return { ok: false, error: `Nachricht überschreitet das Limit von ${Math.round(limit / 1024)} KB.` };
  }
  try {
    return { ok: true, text: decoder.decode(bytes) };
  } catch {
    return { ok: false, error: 'Ungültige UTF-8-Kodierung.' };
  }
}

export function parseClientMessage(raw: string | Uint8Array | ArrayBuffer): { ok: true; message: ClientMessage } | { ok: false; error: string } {
  const decoded = decodeRawMessage(raw);
  if (!decoded.ok) return decoded;
  let parsed: unknown;
  try {
    parsed = JSON.parse(decoded.text);
  } catch {
    return { ok: false, error: 'Ungültiges JSON-Format.' };
  }
  if (!isValidClientMessage(parsed)) {
    return { ok: false, error: 'Ungültiges Nachrichtenformat oder falsche Protokollversion.' };
  }
  return { ok: true, message: parsed };
}

export function parseServerMessage(raw: string | Uint8Array | ArrayBuffer): { ok: true; message: ServerMessage } | { ok: false; error: string } {
  const decoded = decodeRawMessage(raw, MAX_SERVER_MESSAGE_BYTES);
  if (!decoded.ok) return decoded;
  let parsed: unknown;
  try {
    parsed = JSON.parse(decoded.text);
  } catch {
    return { ok: false, error: 'Ungültiges JSON-Format.' };
  }
  if (!isValidServerMessage(parsed)) {
    return { ok: false, error: 'Ungültige Servernachricht.' };
  }
  return { ok: true, message: parsed };
}

function roundNumber(n: number): number {
  return Math.round(n * 1000) / 1000;
}

function cloneVec3(v: Vec3): Vec3 {
  return { x: roundNumber(v.x), y: roundNumber(v.y), z: roundNumber(v.z) };
}

export function createMatchSnapshot(match: MatchState, events: readonly GameEvent[], serverTime = Date.now()): MatchSnapshot {
  return {
    matchId: match.id,
    arenaId: match.world.arenaId,
    mode: match.mode,
    tick: match.world.tick,
    serverTime,
    phase: match.phase,
    remaining: roundNumber(match.remaining),
    countdown: roundNumber(match.countdown),
    arenaTime: roundNumber(match.arenaTime ?? 0),
    scores: { ...match.scores },
    winner: match.winner,
    participants: match.participants.map(p => ({ ...p })),
    cars: match.world.cars.map(car => ({
      id: car.id,
      position: cloneVec3(car.position),
      velocity: cloneVec3(car.velocity),
      heading: roundNumber(car.heading),
      roll: roundNumber(car.roll),
      pitch: roundNumber(car.pitch),
      steering: roundNumber(car.steering),
      wheelAngle: roundNumber(car.wheelAngle),
      grounded: car.grounded,
      drifting: car.drifting,
      health: roundNumber(car.health),
      item: car.item,
      ammo: car.item ? Math.max(0, Math.round(car.ammo ?? 0)) : 0,
      shieldRemaining: roundNumber(car.shieldRemaining),
      spawnProtection: roundNumber(car.spawnProtection),
      frostRemaining: roundNumber(car.frostRemaining),
      frostImmuneRemaining: roundNumber(car.frostImmuneRemaining),
      gloveRemaining: roundNumber(car.gloveRemaining),
      respawnRemaining: roundNumber(car.respawnRemaining),
      resetRemaining: roundNumber(car.resetRemaining),
    })),
    projectiles: match.projectiles.map(p => ({
      id: p.id,
      kind: p.kind,
      ownerId: p.ownerId,
      position: cloneVec3(p.position),
      velocity: cloneVec3(p.velocity),
      heading: roundNumber(p.heading),
      age: roundNumber(p.age),
      remaining: roundNumber(p.remaining),
      ...(p.bounces !== undefined ? { bounces: p.bounces } : {}),
    })),
    mines: match.mines.map(m => ({
      id: m.id,
      ownerId: m.ownerId,
      position: cloneVec3(m.position),
      age: roundNumber(m.age),
      armed: m.armed,
    })),
    crates: match.crates.map(c => ({
      id: c.id,
      position: cloneVec3(c.position),
      remaining: roundNumber(c.remaining),
    })),
    events: events.slice(-CONFIG.combat.maxEvents).map(e => ({
      ...e,
      position: cloneVec3(e.position),
    })),
  };
}
