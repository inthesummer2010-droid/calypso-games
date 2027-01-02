import { CONFIG } from '../shared/config.ts';
import { clamp, lerp, lerpAngle, vec3 } from '../shared/math.ts';
import { sanitizeInput } from '../shared/physics.ts';
import { WEAPONS } from '../shared/weapons.ts';
import type { CarInput, CarState, WorldState } from '../shared/types.ts';
import type { GameEvent, MatchMode, MatchState } from '../shared/combatTypes.ts';
import { EventCursor } from './events.ts';
import {
  PROTOCOL_VERSION,
  parseServerMessage,
} from './protocol.ts';
import type {
  ClientErrorCode,
  ClientMessage,
  HostSettingsPatch,
  JoinedRoomMessage,
  KartLookIds,
  LobbyState,
  MatchEndedMessage,
  MatchSnapshot,
  MatchStartedMessage,
  RematchAction,
  RematchStateMessage,
  SnapshotCar,
} from './protocol.ts';

export const INTERPOLATION_DELAY_MS = 100;
export const INPUT_THROTTLE_HZ = 30;
export const MIN_INPUT_INTERVAL_MS = 1000 / INPUT_THROTTLE_HZ;
export const INPUT_KEEPALIVE_MS = 100;
export const MAX_SNAPSHOT_BUFFER = 32;
export const CONNECT_TIMEOUT_MS = 10_000;

export const ERROR_MESSAGES_DE: Readonly<Record<ClientErrorCode, string>> = {
  SERVER_UNREACHABLE: 'Server nicht erreichbar',
  ROOM_NOT_FOUND: 'Ungültiger Raumcode',
  ROOM_FULL: 'Der Raum ist voll',
  MATCH_RUNNING: 'Die Partie läuft bereits',
  CONNECTION_LOST: 'Verbindung unterbrochen',
  HOST_LEFT: 'Der Raumersteller hat den Raum verlassen',
  NOT_HOST: 'Nur der Raumersteller darf diese Einstellung ändern',
  INVALID: 'Ungültige Anfrage',
  RATE_LIMIT: 'Zu viele Nachrichten gesendet',
};

export function getGermanErrorMessage(code: ClientErrorCode): string {
  return ERROR_MESSAGES_DE[code] ?? ERROR_MESSAGES_DE.INVALID;
}

export interface TimedSnapshot {
  readonly receivedAt: number;
  readonly snapshot: MatchSnapshot;
}

export type SnapshotBuffer = readonly TimedSnapshot[];

export interface InterpolatedSnapshotSample {
  readonly snapshot: MatchSnapshot;
  readonly previous: MatchSnapshot;
  readonly next: MatchSnapshot;
  readonly alpha: number;
}

/** Pure helper: append a newly received snapshot into the interpolation buffer. */
export function pushSnapshot(
  buffer: SnapshotBuffer,
  snapshot: MatchSnapshot,
  receivedAt: number,
  maxSize = MAX_SNAPSHOT_BUFFER
): SnapshotBuffer {
  const sameMatch = buffer.length > 0 && buffer[buffer.length - 1].snapshot.matchId === snapshot.matchId
    && buffer[buffer.length - 1].snapshot.arenaId === snapshot.arenaId;
  const base = sameMatch ? buffer.filter(entry => entry.snapshot.tick < snapshot.tick) : [];
  const next = [...base, { receivedAt, snapshot }];
  if (next.length > maxSize) {
    return next.slice(next.length - maxSize);
  }
  return next;
}

/** Pure helper: interpolate a single car's pose and velocity between two snapshots. */
export function interpolateCar(a: SnapshotCar, b: SnapshotCar, rawAlpha: number): SnapshotCar {
  const alpha = clamp(rawAlpha, 0, 1);
  const dx = b.position.x - a.position.x;
  const dy = b.position.y - a.position.y;
  const dz = b.position.z - a.position.z;
  const teleported = Math.hypot(dx, dy, dz) > CONFIG.render.cameraTeleportDistance;
  const position = teleported
    ? { ...b.position }
    : {
        x: lerp(a.position.x, b.position.x, alpha),
        y: lerp(a.position.y, b.position.y, alpha),
        z: lerp(a.position.z, b.position.z, alpha),
      };
  const velocity = {
    x: lerp(a.velocity.x, b.velocity.x, alpha),
    y: lerp(a.velocity.y, b.velocity.y, alpha),
    z: lerp(a.velocity.z, b.velocity.z, alpha),
  };

  return {
    ...b,
    position,
    velocity,
    heading: teleported ? b.heading : lerpAngle(a.heading, b.heading, alpha),
    roll: teleported ? b.roll : lerpAngle(a.roll, b.roll, alpha),
    pitch: teleported ? b.pitch : lerpAngle(a.pitch, b.pitch, alpha),
    steering: lerp(a.steering, b.steering, alpha),
    // Radwinkel nicht interpolieren: bei hoher Geschwindigkeit dreht er sich zwischen zwei Snapshots
    // um mehr als eine halbe Umdrehung, lerpAngle würde dann rückwärts drehen.
    wheelAngle: b.wheelAngle,
  };
}

/** Pure helper: interpolate two MatchSnapshots at alpha in [0, 1]. */
export function interpolateSnapshots(a: MatchSnapshot, b: MatchSnapshot, rawAlpha: number): MatchSnapshot {
  const alpha = clamp(rawAlpha, 0, 1);
  if (a.matchId !== b.matchId || a.arenaId !== b.arenaId || alpha >= 1) return b;
  if (alpha <= 0) return a;

  const prevCars = new Map(a.cars.map(c => [c.id, c]));
  const cars = b.cars.map(carB => {
    const carA = prevCars.get(carB.id);
    return carA ? interpolateCar(carA, carB, alpha) : carB;
  });

  const prevProj = new Map(a.projectiles.map(p => [p.id, p]));
  const projectiles = b.projectiles.map(projB => {
    const projA = prevProj.get(projB.id);
    if (!projA) return projB;
    return {
      ...projB,
      position: {
        x: lerp(projA.position.x, projB.position.x, alpha),
        y: lerp(projA.position.y, projB.position.y, alpha),
        z: lerp(projA.position.z, projB.position.z, alpha),
      },
      heading: lerpAngle(projA.heading, projB.heading, alpha),
    };
  });

  return {
    ...b,
    // Ältere Server senden keine Arena-Uhr: undefined erhält den lokalen Render-Fallback.
    arenaTime: a.arenaTime !== undefined && b.arenaTime !== undefined
      ? lerp(a.arenaTime, b.arenaTime, alpha) : b.arenaTime,
    remaining: lerp(a.remaining, b.remaining, alpha),
    countdown: lerp(a.countdown, b.countdown, alpha),
    cars,
    projectiles,
  };
}

/** Pure helper: sample the snapshot buffer ~100 ms behind renderTimeMs. */
export function sampleSnapshotBuffer(
  buffer: SnapshotBuffer,
  renderTimeMs: number,
  delayMs = INTERPOLATION_DELAY_MS
): InterpolatedSnapshotSample | null {
  if (buffer.length === 0) return null;
  const targetTime = renderTimeMs - delayMs;
  if (buffer.length === 1 || targetTime <= buffer[0].receivedAt) {
    const first = buffer[0].snapshot;
    return { snapshot: first, previous: first, next: first, alpha: 0 };
  }
  const lastEntry = buffer[buffer.length - 1];
  if (targetTime >= lastEntry.receivedAt) {
    const last = lastEntry.snapshot;
    return { snapshot: last, previous: last, next: last, alpha: 1 };
  }
  for (let i = 0; i < buffer.length - 1; i++) {
    const older = buffer[i];
    const newer = buffer[i + 1];
    if (targetTime >= older.receivedAt && targetTime <= newer.receivedAt) {
      const span = newer.receivedAt - older.receivedAt;
      const alpha = span > 0 ? clamp((targetTime - older.receivedAt) / span, 0, 1) : 1;
      return {
        snapshot: interpolateSnapshots(older.snapshot, newer.snapshot, alpha),
        previous: older.snapshot,
        next: newer.snapshot,
        alpha,
      };
    }
  }
  const fallback = lastEntry.snapshot;
  return { snapshot: fallback, previous: fallback, next: fallback, alpha: 1 };
}

/** Pure helper: convert a compact MatchSnapshot to a full WorldState for rendering/HUD. */
export function snapshotToWorldState(snapshot: MatchSnapshot): WorldState {
  const cars: CarState[] = snapshot.cars.map((car, index) => ({
    id: car.id,
    spawnIndex: index,
    position: { ...car.position },
    velocity: { ...car.velocity },
    heading: car.heading,
    grounded: car.grounded,
    groundNormal: vec3(0, 1, 0),
    steering: car.steering,
    drifting: car.drifting,
    wheelAngle: car.wheelAngle,
    resetRemaining: car.resetRemaining,
    resetHeld: false,
    resetAnchor: { ...car.position },
    stuckAnchor: { ...car.position },
    stuckTime: 0,
    flipTime: 0,
    roll: car.roll,
    pitch: car.pitch,
    rollVelocity: 0,
    resetCount: 0,
    lastResetReason: null,
    health: car.health,
    item: car.item,
    ammo: car.ammo ?? (car.item ? WEAPONS[car.item].ammo : 0),
    itemHeld: false,
    shieldRemaining: car.shieldRemaining,
    spawnProtection: car.spawnProtection,
    frostRemaining: car.frostRemaining,
    frostImmuneRemaining: car.frostImmuneRemaining ?? 0,
    respawnRemaining: car.respawnRemaining,
    lastEnemyHit: null,
    gloveRemaining: car.gloveRemaining,
  }));

  return {
    arenaId: snapshot.arenaId,
    tick: snapshot.tick,
    elapsed: snapshot.tick * CONFIG.simulation.dt,
    seed: 1,
    rngState: 1,
    cars,
  };
}

/** Pure helper: convert a compact MatchSnapshot to a MatchState for rendering/HUD. */
export function snapshotToMatchState(snapshot: MatchSnapshot): MatchState {
  const world = snapshotToWorldState(snapshot);
  return {
    id: snapshot.matchId,
    world,
    mode: snapshot.mode,
    participants: snapshot.participants.map(p => ({ ...p })),
    phase: snapshot.phase,
    arenaTime: snapshot.arenaTime,
    remaining: snapshot.remaining,
    countdown: snapshot.countdown,
    scores: { ...snapshot.scores },
    winner: snapshot.winner,
    projectiles: snapshot.projectiles.map(p => ({ ...p, position: { ...p.position }, velocity: { ...p.velocity } })),
    mines: snapshot.mines.map(m => ({ ...m, position: { ...m.position } })),
    crates: snapshot.crates.map(c => ({ ...c, position: { ...c.position } })),
    events: snapshot.events.map(e => ({ ...e, position: { ...e.position } })),
    nextEventId: (snapshot.events[snapshot.events.length - 1]?.id ?? 0) + 1,
    nextEntityId: 1,
  };
}

export interface NetClientCallbacks {
  onOpen?: () => void;
  onClose?: (reason: string) => void;
  onJoinedRoom?: (msg: JoinedRoomMessage) => void;
  onLobby?: (lobby: LobbyState) => void;
  onMatchStarted?: (msg: MatchStartedMessage) => void;
  onSnapshot?: (snapshot: MatchSnapshot, freshEvents: GameEvent[]) => void;
  onMatchEnded?: (msg: MatchEndedMessage) => void;
  onRematchState?: (msg: RematchStateMessage) => void;
  onError?: (code: ClientErrorCode, germanMessage: string, rawMessage?: string) => void;
  onPong?: (rttMs: number) => void;
}

interface InputTrackState {
  lastSentAt: number;
  lastInput: CarInput;
  /** Kurze Tastendrücke (Gegenstand/Zurücksetzen), die während der Drosselung gemerkt werden. */
  pendingItem: boolean;
  pendingReset: boolean;
}

function inputsEqual(a: CarInput, b: CarInput): boolean {
  return (
    Math.abs(a.throttle - b.throttle) <= 1e-4 &&
    Math.abs(a.steer - b.steer) <= 1e-4 &&
    a.drift === b.drift &&
    a.item === b.item &&
    a.reset === b.reset
  );
}

export class NetClient {
  callbacks: NetClientCallbacks;
  private ws: WebSocket | null = null;
  private intentionalClose = false;
  private hostLeftReceived = false;
  private inputStates = new Map<string, InputTrackState>();
  private inputSeq = 0;
  private eventCursor = new EventCursor();
  private buffer: SnapshotBuffer = [];

  roomCode: string | null = null;
  deviceId: string | null = null;
  participantIds: string[] = [];
  isHost = false;
  lobby: LobbyState | null = null;

  constructor(callbacks: NetClientCallbacks = {}) {
    this.callbacks = { ...callbacks };
  }

  get connected(): boolean {
    return this.ws !== null && this.ws.readyState === WebSocket.OPEN;
  }

  get snapshotBuffer(): SnapshotBuffer {
    return this.buffer;
  }

  async connect(url: string): Promise<void> {
    this.close();
    this.intentionalClose = false;
    this.hostLeftReceived = false;

    const WS = globalThis.WebSocket;
    if (!WS) {
      const msg = getGermanErrorMessage('SERVER_UNREACHABLE');
      this.callbacks.onError?.('SERVER_UNREACHABLE', msg);
      throw new Error(msg);
    }

    return new Promise<void>((resolve, reject) => {
      let opened = false;
      let settled = false;
      let socket: WebSocket;
      try {
        socket = new WS(url);
      } catch (err) {
        const msg = getGermanErrorMessage('SERVER_UNREACHABLE');
        this.callbacks.onError?.('SERVER_UNREACHABLE', msg, err instanceof Error ? err.message : undefined);
        reject(new Error(msg));
        return;
      }

      this.ws = socket;

      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        if (this.ws === socket) this.ws = null;
        try { socket.close(); } catch { /* The connection may already be closing. */ }
        const msg = getGermanErrorMessage('SERVER_UNREACHABLE');
        this.callbacks.onError?.('SERVER_UNREACHABLE', msg);
        reject(new Error(msg));
      }, CONNECT_TIMEOUT_MS);

      socket.addEventListener('open', () => {
        clearTimeout(timer);
        if (settled) return;
        opened = true;
        settled = true;
        this.callbacks.onOpen?.();
        resolve();
      });

      socket.addEventListener('message', (event: MessageEvent) => {
        this.handleRawMessage(event.data);
      });

      socket.addEventListener('error', () => {
        clearTimeout(timer);
        if (!opened && !settled) {
          settled = true;
          const msg = getGermanErrorMessage('SERVER_UNREACHABLE');
          this.callbacks.onError?.('SERVER_UNREACHABLE', msg);
          reject(new Error(msg));
        }
      });

      socket.addEventListener('close', (event: CloseEvent) => {
        clearTimeout(timer);
        if (this.ws === socket) {
          this.ws = null;
        }
        if (!opened) {
          if (!settled) {
            settled = true;
            const msg = getGermanErrorMessage('SERVER_UNREACHABLE');
            this.callbacks.onError?.('SERVER_UNREACHABLE', msg);
            reject(new Error(msg));
          }
          return;
        }
        if (!this.intentionalClose && !this.hostLeftReceived) {
          const msg = getGermanErrorMessage('CONNECTION_LOST');
          this.callbacks.onError?.('CONNECTION_LOST', msg, event.reason || undefined);
        }
        this.callbacks.onClose?.(event.reason || 'closed');
      });
    });
  }

  private handleRawMessage(data: unknown): void {
    if (typeof data !== 'string' && !(data instanceof ArrayBuffer) && !(data instanceof Uint8Array)) {
      return;
    }
    const parsed = parseServerMessage(data);
    if (!parsed.ok) return;
    const msg = parsed.message;

    switch (msg.type) {
      case 'joinedRoom': {
        this.roomCode = msg.code;
        this.deviceId = msg.deviceId;
        this.participantIds = [...msg.participantIds];
        this.isHost = msg.isHost;
        this.lobby = msg.lobby;
        this.callbacks.onJoinedRoom?.(msg);
        break;
      }
      case 'lobby': {
        this.lobby = msg.lobby;
        if (this.deviceId) {
          this.isHost = msg.lobby.hostDeviceId === this.deviceId;
          this.participantIds = msg.lobby.slots
            .filter(s => !s.isBot && s.deviceId === this.deviceId)
            .map(s => s.id);
        }
        this.callbacks.onLobby?.(msg.lobby);
        break;
      }
      case 'matchStarted': {
        this.buffer = pushSnapshot([], msg.snapshot, performance.now());
        this.eventCursor.take(msg.matchId, msg.snapshot.events);
        this.inputStates.clear();
        this.callbacks.onMatchStarted?.(msg);
        break;
      }
      case 'snapshot': {
        this.buffer = pushSnapshot(this.buffer, msg.snapshot, performance.now());
        const freshEvents = this.eventCursor.take(msg.snapshot.matchId, msg.snapshot.events);
        this.callbacks.onSnapshot?.(msg.snapshot, freshEvents);
        break;
      }
      case 'matchEnded': {
        this.callbacks.onMatchEnded?.(msg);
        break;
      }
      case 'rematchState': {
        this.callbacks.onRematchState?.(msg);
        break;
      }
      case 'error': {
        if (msg.code === 'HOST_LEFT') {
          this.hostLeftReceived = true;
          this.roomCode = null;
          this.lobby = null;
        }
        const german = getGermanErrorMessage(msg.code);
        this.callbacks.onError?.(msg.code, german, msg.message);
        break;
      }
      case 'pong': {
        const rtt = Math.max(0, performance.now() - msg.clientTime);
        this.callbacks.onPong?.(rtt);
        break;
      }
    }
  }

  send(message: ClientMessage): boolean {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return false;
    this.ws.send(JSON.stringify(message));
    return true;
  }

  createRoom(
    optionsOrHumans:
      | { localHumans?: 1 | 2; names: [string] | [string, string]; looks?: [KartLookIds] | [KartLookIds, KartLookIds]; mode?: MatchMode; arenaId?: string }
      | 1
      | 2,
    names?: [string] | [string, string],
    mode?: MatchMode,
    arenaId?: string
  ): boolean {
    if (typeof optionsOrHumans === 'object') {
      const localHumans = optionsOrHumans.localHumans ?? (optionsOrHumans.names.length === 2 ? 2 : 1);
      return this.send({
        version: PROTOCOL_VERSION,
        type: 'createRoom',
        localHumans,
        names: optionsOrHumans.names,
        ...(optionsOrHumans.looks !== undefined ? { looks: optionsOrHumans.looks } : {}),
        ...(optionsOrHumans.mode ? { mode: optionsOrHumans.mode } : {}),
        ...(optionsOrHumans.arenaId ? { arenaId: optionsOrHumans.arenaId } : {}),
      });
    }
    const tuple = names ?? ['Spieler 1'];
    return this.send({
      version: PROTOCOL_VERSION,
      type: 'createRoom',
      localHumans: optionsOrHumans,
      names: tuple,
      ...(mode ? { mode } : {}),
      ...(arenaId ? { arenaId } : {}),
    });
  }

  joinRoom(
    optionsOrCode:
      | { code: string; localHumans?: 1 | 2; names: [string] | [string, string]; looks?: [KartLookIds] | [KartLookIds, KartLookIds] }
      | string,
    localHumans: 1 | 2 = 1,
    names: [string] | [string, string] = ['Spieler 1']
  ): boolean {
    if (typeof optionsOrCode === 'object') {
      const humans = optionsOrCode.localHumans ?? (optionsOrCode.names.length === 2 ? 2 : 1);
      return this.send({
        version: PROTOCOL_VERSION,
        type: 'joinRoom',
        code: optionsOrCode.code,
        localHumans: humans,
        names: optionsOrCode.names,
        ...(optionsOrCode.looks !== undefined ? { looks: optionsOrCode.looks } : {}),
      });
    }
    return this.send({
      version: PROTOCOL_VERSION,
      type: 'joinRoom',
      code: optionsOrCode,
      localHumans,
      names,
    });
  }

  setReady(ready: boolean, participantId?: string): boolean {
    return this.send({
      version: PROTOCOL_VERSION,
      type: 'setReady',
      ready,
      ...(participantId !== undefined ? { participantId } : {}),
    });
  }

  hostSettings(patch: HostSettingsPatch): boolean {
    return this.send({
      version: PROTOCOL_VERSION,
      type: 'hostSettings',
      ...patch,
    });
  }

  startMatch(): boolean {
    return this.send({
      version: PROTOCOL_VERSION,
      type: 'startMatch',
    });
  }

  /**
   * Throttled to 30 Hz per participant; sends only when input changed or at least 100 ms elapsed.
   */
  sendInput(participantId: string, input: Partial<CarInput>, nowMs = performance.now()): boolean {
    const raw = sanitizeInput(input);
    const prev = this.inputStates.get(participantId);
    // Kurze Drücke auf Gegenstand/Zurücksetzen werden gemerkt, bis sie tatsächlich gesendet wurden.
    const clean: CarInput = prev
      ? { ...raw, item: raw.item || prev.pendingItem, reset: raw.reset || prev.pendingReset }
      : raw;
    if (prev) {
      const elapsed = nowMs - prev.lastSentAt;
      const changed = !inputsEqual(prev.lastInput, clean);
      if (elapsed < MIN_INPUT_INTERVAL_MS || (!changed && elapsed < INPUT_KEEPALIVE_MS)) {
        prev.pendingItem = prev.pendingItem || raw.item;
        prev.pendingReset = prev.pendingReset || raw.reset;
        return false;
      }
    }
    const ok = this.send({
      version: PROTOCOL_VERSION,
      type: 'input',
      participantId,
      seq: ++this.inputSeq,
      input: clean,
    });
    if (ok) {
      this.inputStates.set(participantId, {
        lastSentAt: nowMs,
        lastInput: clean,
        pendingItem: false,
        pendingReset: false,
      });
    } else if (prev) {
      prev.pendingItem = clean.item;
      prev.pendingReset = clean.reset;
    }
    return ok;
  }

  rematch(action: RematchAction = 'rematch', participantId?: string): boolean {
    return this.send({
      version: PROTOCOL_VERSION,
      type: 'rematchVote',
      action,
      ...(participantId !== undefined ? { participantId } : {}),
    });
  }

  voteRematch(participantId?: string): boolean {
    return this.rematch('rematch', participantId);
  }

  backToLobby(): boolean {
    return this.rematch('backToLobby');
  }

  ping(clientTime = performance.now()): boolean {
    return this.send({
      version: PROTOCOL_VERSION,
      type: 'ping',
      clientTime,
    });
  }

  sampleInterpolation(renderTimeMs = performance.now(), delayMs = INTERPOLATION_DELAY_MS): InterpolatedSnapshotSample | null {
    return sampleSnapshotBuffer(this.buffer, renderTimeMs, delayMs);
  }

  leave(): void {
    this.intentionalClose = true;
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.send({ version: PROTOCOL_VERSION, type: 'leaveRoom' });
    }
    this.close();
  }

  close(): void {
    this.intentionalClose = true;
    this.roomCode = null;
    this.deviceId = null;
    this.participantIds = [];
    this.isHost = false;
    this.lobby = null;
    this.inputStates.clear();
    this.buffer = [];
    if (this.ws) {
      const socket = this.ws;
      this.ws = null;
      try {
        socket.close();
      } catch {
        // ignore
      }
    }
  }
}
