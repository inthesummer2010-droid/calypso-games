import { afterEach, describe, expect, it, vi } from 'vitest';
import { REASONS, validateSetup } from '../shared/lobbyRules.ts';
import { WebSocket as WsClient } from 'ws';
import { CONFIG } from '../shared/config.ts';
import type { MatchState } from '../shared/combatTypes.ts';
import { startServer } from '../../server/index.ts';
import type { RunningServer, StartServerOptions } from '../../server/index.ts';
import {
  MAX_MESSAGE_BYTES,
  PROTOCOL_VERSION,
  ROOM_CODE_ALPHABET,
  ROOM_CODE_LENGTH,
  generateRoomCode,
  isValidClientMessage,
  isValidRoomCode,
  parseClientMessage,
  parseServerMessage,
} from './protocol.ts';
import type {
  ErrorMessage,
  JoinedRoomMessage,
  KartLookIds,
  LobbyMessage,
  MatchEndedMessage,
  MatchSnapshot,
  MatchStartedMessage,
  RematchStateMessage,
  ServerMessage,
  SnapshotMessage,
} from './protocol.ts';
import {
  ERROR_MESSAGES_DE,
  INTERPOLATION_DELAY_MS,
  NetClient,
  interpolateCar,
  pushSnapshot,
  sampleSnapshotBuffer,
  snapshotToMatchState,
} from './client.ts';

const LOOK_A: KartLookIds = { driver: 'fuchs', body: 'kart-buggy', paint: 'paint-gletscherblau' };
const LOOK_B: KartLookIds = { driver: 'frosch', body: 'kart-kiste', paint: 'paint-apfelgruen' };
const LOOK_C: KartLookIds = { driver: 'hase', body: 'kart-classic', paint: 'paint-koralle' };
const INVALID_LOOKS: unknown[] = [
  [{ ...LOOK_A, driver: 'unbekannt' }],
  [{ ...LOOK_A, body: 'unbekannt' }],
  [{ ...LOOK_A, paint: 'unbekannt' }],
  [{ ...LOOK_A, driver: LOOK_A.body }],
  [{ ...LOOK_A, body: LOOK_A.paint }],
  [{ ...LOOK_A, paint: LOOK_A.driver }],
  [{ ...LOOK_A, speed: 99 }],
  [{ driver: LOOK_A.driver, body: LOOK_A.body }],
  [{ ...LOOK_A, paint: 12 }],
  [null],
  [],
  [LOOK_A, LOOK_B],
  [LOOK_A, LOOK_B, LOOK_C],
  null,
  LOOK_A,
];

class TestPeer {
  readonly ws: WsClient;
  readonly messages: ServerMessage[] = [];
  private waiters: Array<{
    predicate: (msg: ServerMessage) => boolean;
    resolve: (msg: ServerMessage) => void;
    reject: (err: Error) => void;
    timer: ReturnType<typeof setTimeout>;
  }> = [];

  private constructor(ws: WsClient) {
    this.ws = ws;
    ws.on('message', data => {
      const text = typeof data === 'string' ? data : data.toString('utf8');
      const parsed = JSON.parse(text) as ServerMessage;
      for (let i = 0; i < this.waiters.length; i++) {
        const w = this.waiters[i];
        if (w.predicate(parsed)) {
          clearTimeout(w.timer);
          this.waiters.splice(i, 1);
          w.resolve(parsed);
          return;
        }
      }
      this.messages.push(parsed);
    });
  }

  static async connect(port: number): Promise<TestPeer> {
    const ws = new WsClient(`ws://127.0.0.1:${port}`);
    const peer = new TestPeer(ws);
    await new Promise<void>((resolve, reject) => {
      ws.once('open', () => resolve());
      ws.once('error', err => reject(err));
    });
    return peer;
  }

  sendRaw(payload: string | Uint8Array): void {
    this.ws.send(payload);
  }

  send(msg: Record<string, unknown>): void {
    this.ws.send(JSON.stringify({ version: PROTOCOL_VERSION, ...msg }));
  }

  waitFor<T extends ServerMessage = ServerMessage>(
    predicate: (msg: ServerMessage) => msg is T,
    timeoutMs?: number
  ): Promise<T>;
  waitFor(predicate: (msg: ServerMessage) => boolean, timeoutMs?: number): Promise<ServerMessage>;
  waitFor(predicate: (msg: ServerMessage) => boolean, timeoutMs = 2500): Promise<ServerMessage> {
    const existingIndex = this.messages.findIndex(predicate);
    if (existingIndex !== -1) {
      const [found] = this.messages.splice(existingIndex, 1);
      return Promise.resolve(found);
    }
    return new Promise<ServerMessage>((resolve, reject) => {
      const timer = setTimeout(() => {
        const idx = this.waiters.findIndex(w => w.timer === timer);
        if (idx !== -1) this.waiters.splice(idx, 1);
        reject(new Error(`Timeout nach ${timeoutMs} ms beim Warten auf Servernachricht.`));
      }, timeoutMs);
      this.waiters.push({ predicate, resolve, reject, timer });
    });
  }

  waitForType<K extends ServerMessage['type']>(
    type: K,
    timeoutMs = 2500
  ): Promise<Extract<ServerMessage, { type: K }>> {
    return this.waitFor(
      (msg): msg is Extract<ServerMessage, { type: K }> => msg.type === type,
      timeoutMs
    );
  }

  close(): Promise<void> {
    if (this.ws.readyState === WsClient.CLOSED) return Promise.resolve();
    return new Promise<void>(resolve => {
      this.ws.once('close', () => resolve());
      this.ws.close();
    });
  }
}

describe('Online-Protokoll, Server und NetClient', () => {
  let server: RunningServer | null = null;
  const peers: TestPeer[] = [];
  const clients: NetClient[] = [];

  async function bootServer(opts: StartServerOptions = {}): Promise<RunningServer> {
    server = await startServer({
      port: 0,
      host: '127.0.0.1',
      countdownDuration: 0,
      matchDuration: 0.25,
      ...opts,
    });
    return server;
  }

  async function connectPeer(port: number): Promise<TestPeer> {
    const peer = await TestPeer.connect(port);
    peers.push(peer);
    return peer;
  }

  afterEach(async () => {
    vi.restoreAllMocks();
    for (const c of clients.splice(0)) {
      c.close();
    }
    await Promise.all(peers.splice(0).map(p => p.close()));
    if (server) {
      await server.close();
      server = null;
    }
  });

  it('prüft Raumcode-Alphabet ohne mehrdeutige Zeichen, Größenlimit (4 KB) und strikte Nachrichtenform', () => {
    expect(ROOM_CODE_ALPHABET).not.toMatch(/[0O1I]/);
    for (let i = 0; i < 50; i++) {
      const code = generateRoomCode();
      expect(code).toHaveLength(ROOM_CODE_LENGTH);
      expect(isValidRoomCode(code)).toBe(true);
    }
    expect(isValidRoomCode('AB01I')).toBe(false);
    expect(isValidRoomCode('ABCD')).toBe(false);

    expect(
      isValidClientMessage({
        version: PROTOCOL_VERSION,
        type: 'createRoom',
        localHumans: 1,
        names: ['Hoppel'],
      })
    ).toBe(true);

    expect(
      isValidClientMessage({
        version: PROTOCOL_VERSION,
        type: 'createRoom',
        localHumans: 1,
        names: ['Hoppel'],
        extraField: true,
      })
    ).toBe(false);

    expect(
      isValidClientMessage({
        version: 999,
        type: 'createRoom',
        localHumans: 1,
        names: ['Hoppel'],
      })
    ).toBe(false);

    expect(
      isValidClientMessage({
        version: PROTOCOL_VERSION,
        type: 'createRoom',
        localHumans: 1,
        names: ['X'.repeat(40)],
      })
    ).toBe(false);

    const huge = JSON.stringify({
      version: PROTOCOL_VERSION,
      type: 'createRoom',
      localHumans: 1,
      names: ['A'.repeat(MAX_MESSAGE_BYTES + 100)],
    });
    expect(parseClientMessage(huge).ok).toBe(false);
  });

  it.each(['createRoom', 'joinRoom'])('validiert optionale Looks strikt bei %s', type => {
    const message = { version: PROTOCOL_VERSION, type, ...(type === 'joinRoom' ? { code: 'ABCDE' } : {}), localHumans: 1, names: ['Hoppel'] };
    expect(parseClientMessage(JSON.stringify(message)).ok).toBe(true);
    expect(parseClientMessage(JSON.stringify({ ...message, looks: [LOOK_A] })).ok).toBe(true);
    expect(parseClientMessage(JSON.stringify({ ...message, localHumans: 2, names: ['Hoppel', 'Gast'], looks: [LOOK_A, LOOK_B] })).ok).toBe(true);
    expect(parseClientMessage(JSON.stringify({ ...message, localHumans: 2, names: ['Hoppel', 'Gast'], looks: [LOOK_A] })).ok).toBe(false);
    for (const looks of INVALID_LOOKS) {
      expect(parseClientMessage(JSON.stringify({ ...message, looks })).ok, JSON.stringify(looks)).toBe(false);
    }
  });

  it('weist ungültige Looks vor Raumänderungen ab und akzeptiert danach alte Clients ohne Looks', async () => {
    const srv = await bootServer();
    const host = await connectPeer(srv.port);
    const guest = await connectPeer(srv.port);
    host.send({ type: 'createRoom', localHumans: 1, names: ['Host'], mode: 'ffa' });
    const created = await host.waitForType('joinedRoom');
    expect(created.lobby.slots[0]).not.toHaveProperty('look');
    host.send({ type: 'hostSettings', botCount: 3 });
    await host.waitFor(m => m.type === 'lobby' && m.lobby.slots.length === 4);

    for (const type of ['createRoom', 'joinRoom']) {
      for (const looks of INVALID_LOOKS) {
        guest.send({ type, ...(type === 'joinRoom' ? { code: created.code } : {}), localHumans: 1, names: ['Gast'], looks });
        expect((await guest.waitForType('error')).code).toBe('INVALID');
        expect(srv.getRoomCount()).toBe(1);
      }
    }
    guest.send({ type: 'joinRoom', code: created.code, localHumans: 2, names: ['Gast 1', 'Gast 2'], looks: [LOOK_A] });
    expect((await guest.waitForType('error')).code).toBe('INVALID');
    host.messages.length = 0;
    host.send({ type: 'setReady', ready: true });
    expect((await host.waitForType('lobby')).lobby.slots.filter(s => s.isBot)).toHaveLength(3);
    guest.send({ type: 'joinRoom', code: created.code, localHumans: 1, names: ['Gast'] });
    const joined = await guest.waitForType('joinedRoom');
    expect(joined.lobby.slots.every(slot => !('look' in slot))).toBe(true);
    expect(parseServerMessage(JSON.stringify(joined)).ok).toBe(true);
  });

  it('überträgt menschliche Looks an andere Clients, erhält sie bei Revanche und entfernt sie beim Austritt', async () => {
    let match!: MatchState;
    const srv = await bootServer({ onMatchCreated: state => {
      match = state;
      state.scores[state.participants[0].id] = 1;
    } });
    const host = await connectPeer(srv.port);
    const guest = await connectPeer(srv.port);
    host.send({ type: 'createRoom', localHumans: 2, names: ['Host', 'Gast lokal'], looks: [LOOK_A, LOOK_B], mode: 'ffa' });
    const created = await host.waitForType('joinedRoom');
    expect(created.lobby.slots.map(slot => slot.look)).toEqual([LOOK_A, LOOK_B]);
    host.send({ type: 'hostSettings', addBot: true });
    await host.waitFor(m => m.type === 'lobby' && m.lobby.slots.some(slot => slot.isBot));
    guest.send({ type: 'joinRoom', code: created.code, localHumans: 1, names: ['Gast online'], looks: [LOOK_C] });
    const joined = await guest.waitForType('joinedRoom');
    const expectedLooks = [LOOK_A, LOOK_B, undefined, LOOK_C];
    expect(joined.lobby.slots.map(slot => slot.look)).toEqual(expectedLooks);
    const lobby = await host.waitFor(m => m.type === 'lobby' && m.lobby.slots.length === 4) as LobbyMessage;
    expect(lobby.lobby.slots.map(slot => slot.look)).toEqual(expectedLooks);
    host.send({ type: 'setReady', ready: true });
    guest.send({ type: 'setReady', ready: true });
    await host.waitFor(m => m.type === 'lobby' && m.lobby.slots.every(slot => slot.ready));
    host.send({ type: 'startMatch' });
    const started = await guest.waitForType('matchStarted');
    const snapshot = await guest.waitForType('snapshot');
    const ended = await guest.waitForType('matchEnded');
    for (const participants of [started.participants, started.snapshot.participants, snapshot.snapshot.participants, ended.result.participants]) {
      expect(participants.map(p => p.look)).toEqual(expectedLooks);
      expect(participants.find(p => p.bot)).not.toHaveProperty('look');
    }
    expect(match.participants.every(p => !('look' in p))).toBe(true);
    expect(snapshotToMatchState(snapshot.snapshot).participants).toEqual(snapshot.snapshot.participants);
    const buffer = pushSnapshot([], snapshot.snapshot, 1000);
    expect(sampleSnapshotBuffer(buffer, 1100)!.snapshot.participants).toEqual(snapshot.snapshot.participants);
    for (const message of [created, joined, lobby, started, snapshot, ended]) {
      const parsed = parseServerMessage(JSON.stringify(message));
      expect(parsed.ok).toBe(true);
      if (parsed.ok) expect(parsed.message).toEqual(message);
    }

    host.send({ type: 'rematchVote', action: 'rematch' });
    guest.send({ type: 'rematchVote', action: 'rematch' });
    const rematch = await guest.waitForType('matchStarted');
    expect(rematch.matchId).not.toBe(started.matchId);
    expect(rematch.participants.map(p => p.look)).toEqual(expectedLooks);
    expect(rematch.snapshot.participants.map(p => p.look)).toEqual(expectedLooks);
    await guest.waitForType('matchEnded');
    host.messages.length = 0;
    await guest.close();
    const afterLeave = await host.waitFor(m => m.type === 'lobby' && m.lobby.slots.length === 3) as LobbyMessage;
    expect(afterLeave.lobby.slots.some(slot => slot.id === joined.participantIds[0])).toBe(false);
    const legacy = await connectPeer(srv.port);
    legacy.send({ type: 'joinRoom', code: created.code, localHumans: 1, names: ['Ohne Look'] });
    const legacyJoined = await legacy.waitForType('joinedRoom');
    expect(legacyJoined.lobby.slots.find(slot => slot.id === legacyJoined.participantIds[0])).not.toHaveProperty('look');
    expect(legacyJoined.lobby.slots.filter(slot => !slot.isBot).map(slot => slot.look)).toEqual([LOOK_A, LOOK_B, undefined]);
  });

  it('prüft optionale Looks auch in Server-Teilnehmerlisten', () => {
    const human = { id: 'spieler-1', name: 'Hoppel', bot: false };
    const containers = [
      (participant: object) => ({ type: 'lobby', lobby: { slots: [{ ...participant, isBot: false }] } }),
      (participant: object) => ({ type: 'joinedRoom', code: 'ABCDE', deviceId: 'geraet-1', participantIds: ['spieler-1'], isHost: true, lobby: { slots: [{ ...participant, isBot: false }] } }),
      (participant: object) => ({ type: 'matchStarted', matchId: 'partie-1', seed: 1, mode: 'duel', arenaId: 'schrottplatz', participants: [participant], snapshot: { participants: [human] } }),
      (participant: object) => ({ type: 'matchStarted', matchId: 'partie-1', seed: 1, mode: 'duel', arenaId: 'schrottplatz', participants: [human], snapshot: { participants: [participant] } }),
      (participant: object) => ({ type: 'snapshot', snapshot: { participants: [participant] } }),
      (participant: object) => ({ type: 'matchEnded', reason: 'completed', result: { participants: [participant] } }),
    ];
    for (const wrap of containers) {
      const parse = (participant: object) => parseServerMessage(JSON.stringify({ version: PROTOCOL_VERSION, ...wrap(participant) })).ok;
      expect(parse(human)).toBe(true);
      expect(parse({ ...human, look: LOOK_A })).toBe(true);
      expect(parse({ ...human, look: { ...LOOK_A, driver: 'unbekannt' } })).toBe(false);
      expect(parse({ ...human, look: { ...LOOK_A, body: LOOK_A.paint } })).toBe(false);
      expect(parse({ ...human, look: { ...LOOK_A, extra: true } })).toBe(false);
    }
    expect(parseServerMessage(JSON.stringify({ version: PROTOCOL_VERSION, type: 'snapshot', snapshot: { participants: [{ ...human, bot: true, look: LOOK_A }] } })).ok).toBe(false);
    expect(parseServerMessage(JSON.stringify({ version: PROTOCOL_VERSION, type: 'lobby', lobby: { slots: [{ isBot: true, look: LOOK_A }] } })).ok).toBe(false);
  });

  it('weist ungültige Raumcodes (ROOM_NOT_FOUND) und volle Räume (ROOM_FULL) korrekt ab', async () => {
    const srv = await bootServer();
    const host = await connectPeer(srv.port);
    const joiner = await connectPeer(srv.port);

    joiner.send({ type: 'joinRoom', code: 'ZZZZZ', localHumans: 1, names: ['Gast'] });
    const err1 = await joiner.waitForType('error');
    expect(err1.code).toBe('ROOM_NOT_FOUND');

    joiner.send({ type: 'joinRoom', code: '0O1I2', localHumans: 1, names: ['Gast'] });
    const err2 = await joiner.waitForType('error');
    expect(err2.code).toBe('ROOM_NOT_FOUND');

    host.send({ type: 'createRoom', localHumans: 2, names: ['Hase 1', 'Hase 2'], mode: 'ffa' });
    const created = (await host.waitForType('joinedRoom')) as JoinedRoomMessage;
    expect(created.participantIds).toEqual(['spieler-1', 'spieler-2']);

    joiner.send({ type: 'joinRoom', code: created.code, localHumans: 2, names: ['Fuchs 1', 'Fuchs 2'] });
    const joined = await joiner.waitForType('joinedRoom');
    expect(joined.lobby.slots).toHaveLength(4);
    expect(joined.lobby.freeSlots).toBe(0);

    const extra = await connectPeer(srv.port);
    extra.send({ type: 'joinRoom', code: created.code, localHumans: 1, names: ['Dachs'] });
    const fullErr = await extra.waitForType('error');
    expect(fullErr.code).toBe('ROOM_FULL');
  });

  it('unterstützt 2, 3 und 4 Teilnehmer sowie 2 Menschen an einem Gerät gegen 2 an einem anderen', async () => {
    const srv = await bootServer({ matchDuration: 5 });

    // 2 humans on device 1 vs 2 humans on device 2
    const dev1 = await connectPeer(srv.port);
    const dev2 = await connectPeer(srv.port);

    dev1.send({ type: 'createRoom', localHumans: 2, names: ['Anna', 'Ben'], mode: 'team', arenaId: 'schrottplatz' });
    const j1 = await dev1.waitForType('joinedRoom');
    expect(j1.participantIds).toHaveLength(2);

    dev2.send({ type: 'joinRoom', code: j1.code, localHumans: 2, names: ['Clara', 'David'] });
    const j2 = await dev2.waitForType('joinedRoom');
    expect(j2.participantIds).toHaveLength(2);
    expect(j2.lobby.slots).toHaveLength(4);

    dev1.send({ type: 'setReady', ready: true, participantId: j1.participantIds[0] });
    dev1.send({ type: 'setReady', ready: true, participantId: j1.participantIds[1] });
    dev2.send({ type: 'setReady', ready: true });

    await dev1.waitFor(m => m.type === 'lobby' && m.lobby.slots.every(s => s.ready));
    dev1.send({ type: 'startMatch' });
    const started4 = await dev1.waitForType('matchStarted');
    expect(started4.participants).toHaveLength(4);
    expect(started4.mode).toBe('team');

    // 2 participants (duel)
    const duelHost = await connectPeer(srv.port);
    const duelGuest = await connectPeer(srv.port);
    duelHost.send({ type: 'createRoom', localHumans: 1, names: ['Solo 1'], mode: 'duel' });
    const duelRoom = await duelHost.waitForType('joinedRoom');
    duelGuest.send({ type: 'joinRoom', code: duelRoom.code, localHumans: 1, names: ['Solo 2'] });
    await duelGuest.waitForType('joinedRoom');
    duelHost.send({ type: 'setReady', ready: true });
    duelGuest.send({ type: 'setReady', ready: true });
    await duelHost.waitFor(m => m.type === 'lobby' && m.lobby.slots.length === 2 && m.lobby.slots.every(s => s.ready));
    duelHost.send({ type: 'startMatch' });
    const started2 = await duelHost.waitForType('matchStarted');
    expect(started2.participants).toHaveLength(2);

    // 3 participants (ffa)
    const ffa1 = await connectPeer(srv.port);
    const ffa2 = await connectPeer(srv.port);
    const ffa3 = await connectPeer(srv.port);
    ffa1.send({ type: 'createRoom', localHumans: 1, names: ['P1'], mode: 'ffa' });
    const ffaRoom = await ffa1.waitForType('joinedRoom');
    ffa2.send({ type: 'joinRoom', code: ffaRoom.code, localHumans: 1, names: ['P2'] });
    await ffa2.waitForType('joinedRoom');
    ffa3.send({ type: 'joinRoom', code: ffaRoom.code, localHumans: 1, names: ['P3'] });
    await ffa3.waitForType('joinedRoom');
    ffa1.send({ type: 'setReady', ready: true });
    ffa2.send({ type: 'setReady', ready: true });
    ffa3.send({ type: 'setReady', ready: true });
    await ffa1.waitFor(m => m.type === 'lobby' && m.lobby.slots.length === 3 && m.lobby.slots.every(s => s.ready));
    ffa1.send({ type: 'startMatch' });
    const started3 = await ffa1.waitForType('matchStarted');
    expect(started3.participants).toHaveLength(3);
  });

  it('unterstützt gemischte Menschen+Bots und entfernt Bots automatisch zugunsten beitretender Menschen', async () => {
    const srv = await bootServer({ matchDuration: 5 });
    const host = await connectPeer(srv.port);
    const guest = await connectPeer(srv.port);

    host.send({ type: 'createRoom', localHumans: 1, names: ['Host'], mode: 'ffa' });
    const created = await host.waitForType('joinedRoom');

    host.send({ type: 'hostSettings', botCount: 3 });
    const withBots = (await host.waitFor(
      m => m.type === 'lobby' && m.lobby.slots.length === 4
    )) as LobbyMessage;
    expect(withBots.lobby.slots.filter(s => s.isBot)).toHaveLength(3);
    expect(withBots.lobby.freeSlots).toBe(0);

    guest.send({ type: 'joinRoom', code: created.code, localHumans: 2, names: ['Gast A', 'Gast B'] });
    const guestJoined = await guest.waitForType('joinedRoom');
    expect(guestJoined.lobby.slots).toHaveLength(4);
    expect(guestJoined.lobby.slots.filter(s => !s.isBot)).toHaveLength(3);
    expect(guestJoined.lobby.slots.filter(s => s.isBot)).toHaveLength(1);

    host.send({ type: 'setReady', ready: true });
    guest.send({ type: 'setReady', ready: true });
    await host.waitFor(m => m.type === 'lobby' && m.lobby.slots.every(s => s.ready));
    host.send({ type: 'startMatch' });

    const started = await host.waitForType('matchStarted');
    expect(started.participants.filter(p => p.bot)).toHaveLength(1);
    const snap = (await host.waitForType('snapshot')) as SnapshotMessage;
    expect(snap.snapshot.cars).toHaveLength(4);
  });

  it('prüft Team-Balance (2v2), Bereitschaft aller Menschen (Ready-Gating) und Start nur durch Host (NOT_HOST)', async () => {
    const srv = await bootServer({ matchDuration: 5 });
    const host = await connectPeer(srv.port);
    const guest = await connectPeer(srv.port);

    host.send({ type: 'createRoom', localHumans: 2, names: ['H1', 'H2'], mode: 'team' });
    const created = await host.waitForType('joinedRoom');
    guest.send({ type: 'joinRoom', code: created.code, localHumans: 1, names: ['G1'] });
    const guestJoin = await guest.waitForType('joinedRoom');

    host.send({ type: 'hostSettings', addBot: true });
    const lobby4 = (await host.waitFor(m => m.type === 'lobby' && m.lobby.slots.length === 4)) as LobbyMessage;
    const allIds = lobby4.lobby.slots.map(s => s.id);

    guest.send({ type: 'hostSettings', arenaId: 'werkstatt' });
    const notHost1 = await guest.waitForType('error');
    expect(notHost1.code).toBe('NOT_HOST');

    guest.send({ type: 'startMatch' });
    const notHost2 = await guest.waitForType('error');
    expect(notHost2.code).toBe('NOT_HOST');

    host.send({ type: 'setReady', ready: true, participantId: created.participantIds[0] });
    guest.send({ type: 'setReady', ready: true, participantId: guestJoin.participantIds[0] });
    await host.waitFor(
      m => m.type === 'lobby' && m.lobby.slots.find(s => s.id === created.participantIds[0])?.ready === true
    );
    host.send({ type: 'startMatch' });
    const notReadyErr = await host.waitForType('error');
    expect(notReadyErr.code).toBe('INVALID');

    host.send({ type: 'setReady', ready: true, participantId: created.participantIds[1] });
    host.send({
      type: 'hostSettings',
      teams: {
        [allIds[0]]: 'blau',
        [allIds[1]]: 'blau',
        [allIds[2]]: 'blau',
        [allIds[3]]: 'koralle',
      },
    });
    await host.waitFor(
      m => m.type === 'lobby' && m.lobby.slots.filter(s => s.team === 'blau').length === 3
    );
    host.send({ type: 'startMatch' });
    const unbalancedErr = await host.waitForType('error');
    expect(unbalancedErr.code).toBe('INVALID');

    host.send({
      type: 'hostSettings',
      teams: {
        [allIds[2]]: 'koralle',
      },
    });
    await host.waitFor(
      m => m.type === 'lobby' && m.lobby.slots.find(s=>s.id===allIds[2])?.team==='koralle' && m.lobby.slots.find(s=>s.id===allIds[1])?.team==='blau'
    );
    host.messages.length=0;
    host.send({ type: 'setReady', ready: true });
    guest.send({ type: 'setReady', ready: true });
    await host.waitFor(m=>m.type==='lobby' && m.lobby.slots.find(s=>s.id===allIds[1])?.team==='blau' && m.lobby.slots.every(s=>s.ready));
    host.send({ type: 'startMatch' });
    const started = await host.waitForType('matchStarted');
    expect(started.mode).toBe('team');
  });

  it('verbietet den Beitritt während einer laufenden Partie (MATCH_RUNNING) und ignoriert Eingaben für fremde Teilnehmer', async () => {
    const srv = await bootServer({ matchDuration: 5 });
    const host = await connectPeer(srv.port);
    const guest = await connectPeer(srv.port);

    host.send({ type: 'createRoom', localHumans: 1, names: ['Host'], mode: 'ffa' });
    const created = await host.waitForType('joinedRoom');
    const hostId = created.participantIds[0];

    guest.send({ type: 'joinRoom', code: created.code, localHumans: 1, names: ['Gast'] });
    const joined = await guest.waitForType('joinedRoom');
    const guestId = joined.participantIds[0];

    host.send({ type: 'setReady', ready: true });
    guest.send({ type: 'setReady', ready: true });
    await host.waitFor(m => m.type === 'lobby' && m.lobby.slots.every(s => s.ready));
    host.send({ type: 'startMatch' });
    const started = await host.waitForType('matchStarted');
    const initialHostPos = started.snapshot.cars.find(c => c.id === hostId)!.position;

    const lateJoiner = await connectPeer(srv.port);
    lateJoiner.send({ type: 'joinRoom', code: created.code, localHumans: 1, names: ['ZuSpaet'] });
    const runningErr = await lateJoiner.waitForType('error');
    expect(runningErr.code).toBe('MATCH_RUNNING');

    for (let i = 0; i < 6; i++) {
      guest.send({
        type: 'input',
        participantId: hostId,
        input: { throttle: 1, steer: 1 },
      });
      guest.send({
        type: 'input',
        participantId: guestId,
        input: { throttle: 1, steer: 0 },
      });
      await new Promise(r => setTimeout(r, 25));
    }

    const latestSnap = (await host.waitFor(
      m => m.type === 'snapshot' && m.snapshot.tick >= 10
    )) as SnapshotMessage;
    const hostCar = latestSnap.snapshot.cars.find(c => c.id === hostId)!;
    const guestCar = latestSnap.snapshot.cars.find(c => c.id === guestId)!;

    expect(Math.hypot(hostCar.position.x - initialHostPos.x, hostCar.position.z - initialHostPos.z)).toBeLessThan(0.05);
    expect(Math.hypot(guestCar.velocity.x, guestCar.velocity.z)).toBeGreaterThan(0.5);
  });

  it('ignoriert übergroße (> 4 KB) und kaputte Nachrichten ohne Absturz und begrenzt die Nachrichtenrate (RATE_LIMIT)', async () => {
    const srv = await bootServer({ rateLimitPerSecond: 15 });
    const peer = await connectPeer(srv.port);

    peer.sendRaw('{{{kein-json');
    const garbageErr = await peer.waitForType('error');
    expect(garbageErr.code).toBe('INVALID');

    const oversized = await connectPeer(srv.port);
    const closed = new Promise<number>(resolve=>oversized.ws.once('close',code=>resolve(code)));
    oversized.sendRaw('A'.repeat(MAX_MESSAGE_BYTES + 500));
    expect(await closed).toBe(1009);

    peer.send({ type: 'createRoom', localHumans: 1, names: ['Robust'] });
    const joined = await peer.waitForType('joinedRoom');
    expect(joined.code).toHaveLength(5);

    for (let i = 0; i < 25; i++) {
      peer.send({ type: 'ping', clientTime: i });
    }
    const rateErr = (await peer.waitFor(
      m => m.type === 'error' && m.code === 'RATE_LIMIT'
    )) as ErrorMessage;
    expect(rateErr.code).toBe('RATE_LIMIT');
  });

  it('entfernt beim Verbindungsabbruch alle Teilnehmer des Geräts und bricht eine unspielbare Partie (auch bei leerem Team) ohne Gewinner ab', async () => {
    const srv = await bootServer({ matchDuration: 10 });
    const dev1 = await connectPeer(srv.port);
    const dev2 = await connectPeer(srv.port);

    // 2 humans on dev1 (team 'blau') vs 2 humans on dev2 (team 'koralle')
    dev1.send({ type: 'createRoom', localHumans: 2, names: ['Blau 1', 'Blau 2'], mode: 'team' });
    const r1 = await dev1.waitForType('joinedRoom');
    dev2.send({ type: 'joinRoom', code: r1.code, localHumans: 2, names: ['Koralle 1', 'Koralle 2'] });
    const r2 = await dev2.waitForType('joinedRoom');

    dev1.send({
      type: 'hostSettings',
      teams: {
        [r1.participantIds[0]]: 'blau',
        [r1.participantIds[1]]: 'blau',
        [r2.participantIds[0]]: 'koralle',
        [r2.participantIds[1]]: 'koralle',
      },
    });
    dev1.send({ type: 'setReady', ready: true });
    dev2.send({ type: 'setReady', ready: true });
    await dev1.waitFor(m => m.type === 'lobby' && m.lobby.slots.every(s => s.ready));
    dev1.send({ type: 'startMatch' });
    await dev1.waitForType('matchStarted');

    // dev2 disconnects -> both 'koralle' participants removed -> team 'koralle' empty -> aborted with no winner
    await dev2.close();

    const ended = (await dev1.waitForType('matchEnded')) as MatchEndedMessage;
    expect(ended.reason).toBe('aborted');
    expect(ended.result.winner).toBeNull();

    const updatedLobby = (await dev1.waitFor(
      m => m.type === 'lobby' && m.lobby.slots.length === 2
    )) as LobbyMessage;
    expect(updatedLobby.lobby.slots.map(s => s.id)).toEqual(r1.participantIds);
  });

  it('meldet HOST_LEFT und räumt leere Räume zuverlässig auf', async () => {
    const srv = await bootServer({ matchDuration: 10 });
    const host = await connectPeer(srv.port);
    const guest = await connectPeer(srv.port);

    host.send({ type: 'createRoom', localHumans: 1, names: ['Host'] });
    const created = await host.waitForType('joinedRoom');
    guest.send({ type: 'joinRoom', code: created.code, localHumans: 1, names: ['Gast'] });
    await guest.waitForType('joinedRoom');
    expect(srv.getRoomCount()).toBe(1);

    await host.close();
    const err = await guest.waitForType('error');
    expect(err.code).toBe('HOST_LEFT');
    expect(srv.getRoomCount()).toBe(0);

    // Also verify room cleanup when last human leaves via leaveRoom
    const solo = await connectPeer(srv.port);
    solo.send({ type: 'createRoom', localHumans: 1, names: ['Solo'] });
    await solo.waitForType('joinedRoom');
    expect(srv.getRoomCount()).toBe(1);
    solo.send({ type: 'leaveRoom' });
    await new Promise(r => setTimeout(r, 30));
    expect(srv.getRoomCount()).toBe(0);
  });

  it('startet eine Revanche erst nach Zustimmung aller verbliebenen Menschen und mit frischem Zustand (neue ID, neuer Seed, volle Energie)', async () => {
    const srv = await bootServer({
      matchDuration: 0.05,
      countdownDuration: 0,
      onMatchCreated: match => {
        match.scores[match.participants[0].id] = 1;
        match.world.cars[1].health = 40;
      },
    });
    const host = await connectPeer(srv.port);
    const guest = await connectPeer(srv.port);

    host.send({ type: 'createRoom', localHumans: 1, names: ['Host'], mode: 'duel' });
    const created = await host.waitForType('joinedRoom');
    guest.send({ type: 'joinRoom', code: created.code, localHumans: 1, names: ['Gast'] });
    await guest.waitForType('joinedRoom');

    host.send({ type: 'setReady', ready: true });
    guest.send({ type: 'setReady', ready: true });
    await host.waitFor(m => m.type === 'lobby' && m.lobby.slots.every(s => s.ready));
    host.send({ type: 'startMatch' });

    const firstStart = (await host.waitForType('matchStarted')) as MatchStartedMessage;
    const ended = (await host.waitForType('matchEnded')) as MatchEndedMessage;
    expect(ended.reason).toBe('completed');
    expect(ended.result.winner).toBe('spieler-1');

    // Only host votes for rematch -> match must NOT start yet
    host.send({ type: 'rematchVote', action: 'rematch' });
    const remState = (await host.waitForType('rematchState')) as RematchStateMessage;
    expect(remState.votes).toEqual(['spieler-1']);
    expect(remState.required).toEqual(['spieler-1', 'spieler-2']);

    await new Promise(r => setTimeout(r, 60));
    expect(host.messages.some(m => m.type === 'matchStarted')).toBe(false);

    // Guest now votes for rematch -> fresh match starts immediately!
    guest.send({ type: 'rematchVote', action: 'rematch' });
    const secondStart = (await host.waitForType('matchStarted')) as MatchStartedMessage;
    expect(secondStart.matchId).not.toBe(firstStart.matchId);
    expect(secondStart.seed).not.toBe(firstStart.seed);
    expect(secondStart.snapshot.tick).toBe(0);
    expect(secondStart.snapshot.cars[0].health).toBe(100);

    // Wait for second match to end, then test backToLobby
    await host.waitForType('matchEnded');
    guest.send({ type: 'rematchVote', action: 'backToLobby' });
    const lobbyBack = (await host.waitFor(
      m => m.type === 'lobby' && !m.lobby.running && m.lobby.rematchVotes.length === 0
    )) as LobbyMessage;
    expect(lobbyBack.lobby.slots.every(s => s.isBot || !s.ready)).toBe(true);
  });

  it('unterstützt Bot-Hinzufügen/Entfernen, ALLOWED_ORIGINS-Prüfung, Heartbeat und Host-Austritt während laufender Partie', async () => {
    const srv = await bootServer({
      matchDuration: 10,
      allowedOrigins: 'http://localhost:5173',
      heartbeatIntervalMs: 80,
    });

    // Disallowed origin is rejected
    const badWs = new WsClient(`ws://127.0.0.1:${srv.port}`, {
      origin: 'http://evil.example.com',
    });
    await expect(
      new Promise<void>((resolve, reject) => {
        badWs.once('open', () => resolve());
        badWs.once('error', err => reject(err));
      })
    ).rejects.toThrow();

    // Allowed origin connects
    const host = await connectPeer(srv.port);
    const guest = await connectPeer(srv.port);
    host.send({ type: 'createRoom', localHumans: 1, names: ['Host'], mode: 'ffa' });
    const created = await host.waitForType('joinedRoom');
    guest.send({ type: 'joinRoom', code: created.code, localHumans: 1, names: ['Gast'] });
    await guest.waitForType('joinedRoom');

    // Add and remove bot via hostSettings
    host.send({ type: 'hostSettings', addBot: { name: 'Blechbot' } });
    const withBot = (await host.waitFor(
      m => m.type === 'lobby' && m.lobby.slots.some(s => s.isBot && s.name === 'Blechbot')
    )) as LobbyMessage;
    const botId = withBot.lobby.slots.find(s => s.isBot)!.id;

    host.send({ type: 'hostSettings', removeBotId: botId });
    await host.waitFor(m => m.type === 'lobby' && m.lobby.slots.every(s => !s.isBot));

    // Start match and have host leave mid-match -> guest gets matchEnded(aborted) + HOST_LEFT, room deleted
    host.send({ type: 'setReady', ready: true });
    guest.send({ type: 'setReady', ready: true });
    await host.waitFor(m => m.type === 'lobby' && m.lobby.slots.every(s => s.ready));
    host.send({ type: 'startMatch' });
    await guest.waitForType('matchStarted');

    await host.close();
    const aborted = await guest.waitForType('matchEnded');
    expect(aborted.reason).toBe('aborted');
    expect(aborted.result.winner).toBeNull();
    const hostLeftErr = await guest.waitFor(
      m => m.type === 'error' && m.code === 'HOST_LEFT'
    );
    expect((hostLeftErr as ErrorMessage).code).toBe('HOST_LEFT');
    expect(srv.getRoomCount()).toBe(0);
  });

  it('prüft NetClient: deutsche Fehlermeldungen, Eingabe-Drosselung (30 Hz / 100 ms) und Snapshot-Interpolationspuffer (~100 ms)', async () => {
    expect(ERROR_MESSAGES_DE.SERVER_UNREACHABLE).toBe('Server nicht erreichbar');
    expect(ERROR_MESSAGES_DE.ROOM_NOT_FOUND).toBeTruthy();
    expect(ERROR_MESSAGES_DE.ROOM_FULL).toBeTruthy();
    expect(ERROR_MESSAGES_DE.MATCH_RUNNING).toBeTruthy();
    expect(ERROR_MESSAGES_DE.CONNECTION_LOST).toBeTruthy();
    expect(ERROR_MESSAGES_DE.HOST_LEFT).toBeTruthy();

    // Unreachable server triggers SERVER_UNREACHABLE ('Server nicht erreichbar')
    const errors: Array<{ code: string; msg: string }> = [];
    const unreachableClient = new NetClient({
      onError: (code, msg) => errors.push({ code, msg }),
    });
    await expect(unreachableClient.connect('ws://127.0.0.1:1')).rejects.toThrow('Server nicht erreichbar');
    expect(errors[0]).toEqual({ code: 'SERVER_UNREACHABLE', msg: 'Server nicht erreichbar' });

    // Connect NetClient to real server and test input throttling
    const srv = await bootServer({ matchDuration: 10 });
    const c1 = new NetClient();
    const c2 = new NetClient();
    clients.push(c1, c2);

    await c1.connect(`ws://127.0.0.1:${srv.port}`);
    await c2.connect(`ws://127.0.0.1:${srv.port}`);

    const joinedPromise = new Promise<JoinedRoomMessage>(resolve => {
      c1.callbacks.onJoinedRoom = resolve;
    });
    c1.createRoom({ localHumans: 1, names: ['Hoppel'], looks: [LOOK_A] });
    const roomInfo = await joinedPromise;
    expect(roomInfo.lobby.slots[0].look).toEqual(LOOK_A);

    const guestJoinedPromise = new Promise<JoinedRoomMessage>(resolve => {
      c2.callbacks.onJoinedRoom = resolve;
    });
    c2.joinRoom({ code: roomInfo.code, localHumans: 1, names: ['Klopfer'], looks: [LOOK_B] });
    const guestRoomInfo = await guestJoinedPromise;
    expect(guestRoomInfo.lobby.slots.map(slot => slot.look)).toEqual([LOOK_A, LOOK_B]);

    // Input throttling: 30 Hz max (~33.33 ms), unchanged only every 100 ms
    const pId = roomInfo.participantIds[0];
    expect(c1.sendInput(pId, { throttle: 1, steer: 0 }, 1000)).toBe(true);
    // 10 ms later (faster than 30 Hz): throttled even if changed
    expect(c1.sendInput(pId, { throttle: 1, steer: 0.5 }, 1010)).toBe(false);
    // 40 ms later with changed input: sent!
    expect(c1.sendInput(pId, { throttle: 1, steer: 0.5 }, 1040)).toBe(true);
    // 50 ms after 1040 (1090) with identical input: suppressed (< 100 ms keepalive)
    expect(c1.sendInput(pId, { throttle: 1, steer: 0.5 }, 1090)).toBe(false);
    // 105 ms after 1040 (1145) with identical input: sent as 100 ms keepalive!
    expect(c1.sendInput(pId, { throttle: 1, steer: 0.5 }, 1145)).toBe(true);

    // Pure interpolation buffer helper (~100 ms behind)
    const baseSnap = (tick: number, x: number, heading: number): MatchSnapshot => ({
      matchId: 'm-1',
      arenaId: 'schrottplatz',
      mode: 'duel',
      tick,
      serverTime: tick * 50,
      phase: 'playing',
      remaining: 180,
      countdown: 0,
      scores: { 'spieler-1': 0, 'spieler-2': 0 },
      winner: null,
      participants: [{ id: 'spieler-1', name: 'Hoppel', team: null, bot: false }],
      cars: [
        {
          id: 'spieler-1',
          position: { x, y: 0.58, z: 0 },
          velocity: { x: 10, y: 0, z: 0 },
          heading,
          roll: 0,
          pitch: 0,
          steering: 0,
          wheelAngle: 0,
          grounded: true,
          drifting: false,
          health: 100,
          item: null,
          shieldRemaining: 0,
          spawnProtection: 0,
          frostRemaining: 0,
          gloveRemaining: 0,
          respawnRemaining: 0,
          resetRemaining: 0,
        },
      ],
      projectiles: [],
      mines: [],
      crates: [],
      events: [],
    });

    let buf = pushSnapshot([], baseSnap(1, 0, 0), 1000);
    buf = pushSnapshot(buf, baseSnap(2, 10, 1), 1100);
    const sample = sampleSnapshotBuffer(buf, 1150, INTERPOLATION_DELAY_MS);
    expect(sample).not.toBeNull();
    // renderTime 1150 - 100 ms delay = 1050 ms -> halfway between 1000 and 1100 (alpha = 0.5)
    expect(sample!.alpha).toBeCloseTo(0.5, 5);
    expect(sample!.snapshot.cars[0].position.x).toBeCloseTo(5, 5);
    expect(sample!.snapshot.cars[0].heading).toBeCloseTo(0.5, 5);

    // Angle wrap-around interpolation across +/- PI
    const carA = baseSnap(1, 0, Math.PI - 0.1).cars[0];
    const carB = baseSnap(2, 0, -Math.PI + 0.1).cars[0];
    const midCar = interpolateCar(carA, carB, 0.5);
    expect(Math.abs(midCar.heading)).toBeCloseTo(Math.PI, 3);
  });
  async function createBotMatch(peer: TestPeer, mode='duel') {
    peer.send({type:'createRoom',localHumans:1,names:['Host'],mode});
    const joined=await peer.waitForType('joinedRoom');
    peer.send({type:'hostSettings',botCount:mode==='team' ? 3 : 1});
    await peer.waitFor(m=>m.type==='lobby' && m.lobby.slots.length===(mode==='team' ? 4 : 2));
    peer.send({type:'setReady',ready:true});
    await peer.waitFor(m=>m.type==='lobby' && m.lobby.slots.every(s=>s.ready));
    peer.send({type:'startMatch'});
    return {joined,started:await peer.waitForType('matchStarted')};
  }

  it('#7: Revanche-Stimmen können weder die erste Lobby noch die Rückkehr zur Lobby starten',async()=>{
    const srv=await bootServer({onMatchCreated:m=>{m.scores[m.participants[0].id]=1;}}),host=await connectPeer(srv.port);
    host.send({type:'createRoom',localHumans:1,names:['Host']});await host.waitForType('joinedRoom');
    host.send({type:'hostSettings',addBot:true});await host.waitFor(m=>m.type==='lobby' && m.lobby.slots.length===2);
    host.send({type:'rematchVote',action:'rematch'});expect((await host.waitForType('error')).code).toBe('INVALID');
    host.send({type:'setReady',ready:true});host.send({type:'startMatch'});await host.waitForType('matchStarted');
    // Grant a lead so the short round completes instead of entering overtime.
    await host.waitForType('matchEnded');
    host.send({type:'rematchVote',action:'backToLobby'});await host.waitForType('rematchState');
    host.send({type:'rematchVote',action:'rematch'});expect((await host.waitForType('error')).code).toBe('INVALID');
  });

  it('#9: 2v1 nach Gastabbruch endet ohne Sieger und entfernt alle verwaisten Waffen',async()=>{
    let match!: MatchState;
    const srv=await bootServer({matchDuration:10,onMatchCreated:m=>{match=m;}}),host=await connectPeer(srv.port),guest=await connectPeer(srv.port);
    host.send({type:'createRoom',localHumans:1,names:['Host'],mode:'team'});const joined=await host.waitForType('joinedRoom');
    guest.send({type:'joinRoom',code:joined.code,localHumans:1,names:['Gast']});const guestJoined=await guest.waitForType('joinedRoom');
    host.send({type:'hostSettings',botCount:2});await host.waitFor(m=>m.type==='lobby' && m.lobby.slots.length===4);
    host.messages.length=0;host.send({type:'setReady',ready:true});guest.send({type:'setReady',ready:true});
    await host.waitFor(m=>m.type==='lobby' && m.lobby.slots.every(s=>s.ready));host.send({type:'startMatch'});await host.waitForType('matchStarted');
    const ownerId=guestJoined.participantIds[0],position={x:30,y:4,z:0};
    match.projectiles.push({id:100,kind:'megabomb',ownerId,position:{...position},velocity:{x:0,y:0,z:0},heading:0,age:0,remaining:3});
    match.mines.push({id:101,ownerId,position:{...position},age:0,armed:false});
    await guest.close();const ended=await host.waitForType('matchEnded');
    expect(ended.reason).toBe('aborted');expect(ended.result.winner).toBeNull();expect(match.participants).toHaveLength(3);
    expect(match.projectiles.some(p=>p.ownerId===ownerId)).toBe(false);expect(match.mines.some(m=>m.ownerId===ownerId)).toBe(false);
  });

  it.each([20,120])('#20: Echtzeit-Rundendauer bleibt bei %s Timeraufrufen pro Sekunde gleich',async simulationHz=>{
    const srv=await bootServer({simulationHz,matchDuration:0.4,onMatchCreated:m=>{m.scores[m.participants[0].id]=1;}});
    const host=await connectPeer(srv.port);const start=performance.now();await createBotMatch(host);
    const ended=await host.waitForType('matchEnded');const elapsed=performance.now()-start;
    expect(ended.reason).toBe('completed');expect(elapsed).toBeGreaterThanOrEqual(350);expect(elapsed).toBeLessThan(1000);
  });

  it('#21: fehlerhafte Hostnachrichten mutieren weder Arena, Spielart, Bots noch Bereitschaft teilweise',async()=>{
    const srv=await bootServer(),host=await connectPeer(srv.port);
    host.send({type:'createRoom',localHumans:1,names:['Host']});const joined=await host.waitForType('joinedRoom');
    host.send({type:'setReady',ready:true});await host.waitFor(m=>m.type==='lobby' && m.lobby.slots[0].ready);
    host.send({type:'hostSettings',arenaId:'werkstatt',mode:'team',botCount:2,teams:{fremd:'blau'}});
    expect((await host.waitForType('error')).code).toBe('INVALID');
    host.messages.length=0;host.send({type:'setReady',ready:true});const lobby=(await host.waitForType('lobby')).lobby;
    expect(lobby.arenaId).toBe(joined.lobby.arenaId);expect(lobby.mode).toBe(joined.lobby.mode);expect(lobby.slots).toHaveLength(1);expect(lobby.slots[0].ready).toBe(true);
    host.send({type:'hostSettings',arenaId:'werkstatt'});
    const changed=(await host.waitFor(m=>m.type==='lobby' && m.lobby.arenaId==='werkstatt')) as LobbyMessage;
    expect(changed.lobby.slots[0].ready).toBe(false);
  });

  it('#21: ungültige Beitrittsnamen entfernen keine Bots aus einer vollen Lobby',async()=>{
    const srv=await bootServer(),host=await connectPeer(srv.port),guest=await connectPeer(srv.port);
    host.send({type:'createRoom',localHumans:1,names:['Host'],mode:'ffa'});const joined=await host.waitForType('joinedRoom');
    host.send({type:'hostSettings',botCount:3});await host.waitFor(m=>m.type==='lobby' && m.lobby.slots.length===4);
    guest.send({type:'joinRoom',code:joined.code,localHumans:2,names:['Gast','  ']});expect((await guest.waitForType('error')).code).toBe('INVALID');
    host.messages.length=0;host.send({type:'setReady',ready:true});const lobby=(await host.waitForType('lobby')).lobby;
    expect(lobby.slots.filter(s=>s.isBot)).toHaveLength(3);
  });

  it('#7/#21: geänderte Einstellungen und neue Gäste löschen alte Revanche-Stimmen',async()=>{
    const srv=await bootServer({onMatchCreated:m=>{m.scores[m.participants[0].id]=1;}});
    const host=await connectPeer(srv.port),guest=await connectPeer(srv.port);
    host.send({type:'createRoom',localHumans:1,names:['Host'],mode:'ffa'});const joined=await host.waitForType('joinedRoom');
    guest.send({type:'joinRoom',code:joined.code,localHumans:1,names:['Gast']});await guest.waitForType('joinedRoom');
    host.messages.length=0;host.send({type:'setReady',ready:true});guest.send({type:'setReady',ready:true});
    await host.waitFor(m=>m.type==='lobby' && m.lobby.slots.every(s=>s.ready));host.send({type:'startMatch'});await host.waitForType('matchStarted');await host.waitForType('matchEnded');
    host.send({type:'rematchVote',action:'rematch'});await host.waitForType('rematchState');
    const newcomer=await connectPeer(srv.port);
    newcomer.send({type:'joinRoom',code:joined.code,localHumans:1,names:['Neu']});
    const newLobby=(await newcomer.waitForType('joinedRoom')).lobby;
    expect(newLobby.rematchVotes).toEqual([]);expect(newLobby.slots.some(s=>!s.isBot && s.ready)).toBe(false);
    guest.send({type:'rematchVote',action:'rematch'});expect((await guest.waitForType('error')).code).toBe('INVALID');
    host.messages.length=0;host.send({type:'setReady',ready:true});guest.send({type:'setReady',ready:true});newcomer.send({type:'setReady',ready:true});
    await host.waitFor(m=>m.type==='lobby' && m.lobby.slots.length===3 && m.lobby.slots.every(s=>s.ready));
    host.send({type:'startMatch'});await host.waitForType('matchStarted');await host.waitForType('matchEnded');
    host.send({type:'rematchVote',action:'rematch'});await host.waitForType('rematchState');
    host.send({type:'hostSettings',arenaId:'werkstatt'});
    const lobby=(await host.waitFor(m=>m.type==='lobby' && m.lobby.arenaId==='werkstatt')) as LobbyMessage;
    expect(lobby.lobby.rematchVotes).toEqual([]);
    guest.send({type:'rematchVote',action:'rematch'});expect((await guest.waitForType('error')).code).toBe('INVALID');
  });

  it('#24: erschöpfte Raumcodes liefern einen Fehler und der Server bleibt nutzbar',async()=>{
    const srv=await bootServer({roomCodeGenerator:()=> 'ABCDE'}),a=await connectPeer(srv.port),b=await connectPeer(srv.port);
    a.send({type:'createRoom',localHumans:1,names:['A']});await a.waitForType('joinedRoom');
    b.send({type:'createRoom',localHumans:1,names:['B']});expect((await b.waitForType('error')).code).toBe('INVALID');
    b.send({type:'ping',clientTime:42});expect((await b.waitForType('pong')).clientTime).toBe(42);expect(srv.getRoomCount()).toBe(1);
  });

  it('#24: Raum- und Verbindungslimits sowie Timeout für raumlose, pongende Verbindungen',async()=>{
    const srv=await bootServer({maxRooms:1,maxConnections:2,heartbeatIntervalMs:20,lobbyIdleMs:160});
    const a=await connectPeer(srv.port),b=await connectPeer(srv.port);
    a.send({type:'createRoom',localHumans:1,names:['A']});await a.waitForType('joinedRoom');
    b.send({type:'createRoom',localHumans:1,names:['B']});expect((await b.waitForType('error')).code).toBe('INVALID');
    const extra=await connectPeer(srv.port);
    const rejected=extra.ws.readyState===WsClient.CLOSED ? 1013 : await new Promise<number>(resolve=>extra.ws.once('close',code=>resolve(code)));
    expect(rejected).toBe(1013);
    if(b.ws.readyState!==WsClient.CLOSED) await new Promise<void>(resolve=>b.ws.once('close',()=>resolve()));
    expect(b.ws.readyState).toBe(WsClient.CLOSED);expect(a.ws.readyState).toBe(WsClient.OPEN);
  });

  it('#25: fahrtest ist online gesperrt, Zero-Countdown sendet genau ein Start-Event und Frost-Immunität wird übertragen',async()=>{
    let match!: MatchState;
    const srv=await bootServer({matchDuration:10,onMatchCreated:m=>{match=m;m.world.cars[0].frostImmuneRemaining=2;}}),host=await connectPeer(srv.port);
    host.send({type:'createRoom',localHumans:1,names:['Host'],arenaId:'fahrtest'});expect((await host.waitForType('error')).code).toBe('INVALID');
    const {started}=await createBotMatch(host);
    expect(started.arenaId).toBe('schrottplatz');expect(started.snapshot.events.filter(e=>e.type==='start')).toHaveLength(1);
    expect((started.snapshot.cars[0] as unknown as {frostImmuneRemaining:number}).frostImmuneRemaining).toBe(2);
    const snapshot=await host.waitForType('snapshot');expect(snapshot.snapshot.events.filter(e=>e.type==='start')).toHaveLength(0);
    expect(match.events.filter(e=>e.type==='start')).toHaveLength(1);expect(MAX_MESSAGE_BYTES).toBe(CONFIG.network.maxPayload);
  });

  it('#20: lange Timerpausen holen höchstens das gemeinsame Schrittlmit nach',async()=>{
    const time=vi.spyOn(performance,'now').mockReturnValue(0);
    let match!: MatchState;
    const srv=await bootServer({simulationHz:20,snapshotHz:60,matchDuration:10,onMatchCreated:m=>{match=m;}}),host=await connectPeer(srv.port);
    await createBotMatch(host);time.mockReturnValue(1000);
    await host.waitFor(m=>m.type==='snapshot' && m.snapshot.tick===CONFIG.simulation.maxCatchUpSteps);
    expect(match.world.tick).toBe(CONFIG.simulation.maxCatchUpSteps);
    time.mockReturnValue(1000+CONFIG.simulation.dt*1000);
    await host.waitFor(m=>m.type==='snapshot' && m.snapshot.tick===CONFIG.simulation.maxCatchUpSteps+1);
    expect(match.world.elapsed).toBeCloseTo((CONFIG.simulation.maxCatchUpSteps+1)*CONFIG.simulation.dt);
  });


  it('C2: lehnt ungültige Zusammenstellungen mit deutscher Begründung ab (allein, Duell zu dritt, Teams zu dritt, unbekanntes Team)',async()=>{
    const srv=await bootServer(),host=await connectPeer(srv.port),guest=await connectPeer(srv.port);
    host.send({type:'createRoom',localHumans:1,names:['Host']});const joined=await host.waitForType('joinedRoom');
    expect(joined.lobby.mode).toBe('ffa');
    host.send({type:'setReady',ready:true});await host.waitFor(m=>m.type==='lobby' && m.lobby.slots[0].ready);
    // Allein (Training) gibt es online nicht.
    host.send({type:'startMatch'});let error=await host.waitForType('error');
    expect(error.code).toBe('INVALID');expect(error.message).toBe(REASONS.onlineAlone);
    guest.send({type:'joinRoom',code:joined.code,localHumans:1,names:['Gast']});await guest.waitForType('joinedRoom');
    host.send({type:'hostSettings',botCount:1,mode:'duel'});await host.waitFor(m=>m.type==='lobby' && m.lobby.slots.length===3);
    host.messages.length=0;host.send({type:'setReady',ready:true});guest.send({type:'setReady',ready:true});
    await host.waitFor(m=>m.type==='lobby' && m.lobby.slots.every(s=>s.ready));
    host.send({type:'startMatch'});error=await host.waitForType('error');expect(error.message).toBe(REASONS.duel);
    host.send({type:'hostSettings',mode:'team'});await host.waitFor(m=>m.type==='lobby' && m.lobby.mode==='team');
    host.messages.length=0;host.send({type:'setReady',ready:true});guest.send({type:'setReady',ready:true});
    await host.waitFor(m=>m.type==='lobby' && m.lobby.slots.every(s=>s.ready));
    host.send({type:'startMatch'});error=await host.waitForType('error');expect(error.message).toBe(REASONS.teamThree);
    host.send({type:'hostSettings',teams:{[joined.participantIds[0]]:'lila'}});error=await host.waitForType('error');
    expect(error.message).toMatch(/Unbekanntes Team/);
    expect(host.messages.some(m=>m.type==='matchStarted')).toBe(false);
  });

  it('C2: füllt nie automatisch mit Bots auf – Bots nur auf ausdrücklichen Wunsch des Hosts',async()=>{
    const srv=await bootServer(),host=await connectPeer(srv.port),guest=await connectPeer(srv.port);
    host.send({type:'createRoom',localHumans:1,names:['Host'],mode:'team'});const joined=await host.waitForType('joinedRoom');
    expect(joined.lobby.slots.filter(s=>s.isBot)).toHaveLength(0);
    guest.send({type:'joinRoom',code:joined.code,localHumans:1,names:['Gast']});const guestJoined=await guest.waitForType('joinedRoom');
    expect(guestJoined.lobby.slots.map(s=>s.isBot)).toEqual([false,false]);
    host.send({type:'hostSettings',arenaId:'werkstatt'});
    const lobby=(await host.waitFor(m=>m.type==='lobby' && m.lobby.arenaId==='werkstatt')) as LobbyMessage;
    expect(lobby.lobby.slots.filter(s=>s.isBot)).toHaveLength(0);
    // Teams 1 gegen 1 ohne Bots starten.
    host.messages.length=0;host.send({type:'setReady',ready:true});guest.send({type:'setReady',ready:true});
    await host.waitFor(m=>m.type==='lobby' && m.lobby.slots.every(s=>s.ready));
    host.send({type:'startMatch'});const started=await host.waitForType('matchStarted');
    expect(started.mode).toBe('team');expect(started.participants.every(p=>!p.bot)).toBe(true);
    expect(new Set(started.participants.map(p=>p.team)).size).toBe(2);
  });

  it('C2: zwei Menschen an einem Computer spielen als Team gegen zwei an anderen Geräten (automatisch nach Gerät, Host kann umstellen)',async()=>{
    const srv=await bootServer({matchDuration:5}),pair=await connectPeer(srv.port),guestA=await connectPeer(srv.port),guestB=await connectPeer(srv.port);
    pair.send({type:'createRoom',localHumans:2,names:['Anna','Ben'],mode:'team'});const room=await pair.waitForType('joinedRoom');
    guestA.send({type:'joinRoom',code:room.code,localHumans:1,names:['Clara']});const a=await guestA.waitForType('joinedRoom');
    guestB.send({type:'joinRoom',code:room.code,localHumans:1,names:['David']});const b=await guestB.waitForType('joinedRoom');
    const full=(await pair.waitFor(m=>m.type==='lobby' && m.lobby.slots.length===4)) as LobbyMessage;
    const team=(id: string)=>full.lobby.slots.find(s=>s.id===id)!.team;
    expect(full.lobby.autoTeams).toBe(true);
    expect(team(room.participantIds[0])).toBe(team(room.participantIds[1]));
    expect(team(a.participantIds[0])).toBe(team(b.participantIds[0]));
    expect(team(a.participantIds[0])).not.toBe(team(room.participantIds[0]));
    // Host teilt um (Anna ↔ Clara) und stellt dann wieder automatisch nach Gerät.
    pair.send({type:'hostSettings',teams:{[room.participantIds[0]]:team(a.participantIds[0])!,[a.participantIds[0]]:team(room.participantIds[0])!}});
    const manual=(await pair.waitFor(m=>m.type==='lobby' && m.lobby.autoTeams===false)) as LobbyMessage;
    expect(manual.lobby.slots.find(s=>s.id===room.participantIds[0])!.team).not.toBe(manual.lobby.slots.find(s=>s.id===room.participantIds[1])!.team);
    pair.messages.length=0;pair.send({type:'hostSettings',autoTeams:true});
    const auto=(await pair.waitFor(m=>m.type==='lobby' && m.lobby.autoTeams===true)) as LobbyMessage;
    const autoTeam=(id: string)=>auto.lobby.slots.find(s=>s.id===id)!.team;
    expect(autoTeam(room.participantIds[0])).toBe(autoTeam(room.participantIds[1]));
    pair.messages.length=0;
    pair.send({type:'setReady',ready:true});guestA.send({type:'setReady',ready:true});guestB.send({type:'setReady',ready:true});
    await pair.waitFor(m=>m.type==='lobby' && m.lobby.slots.every(s=>s.ready));
    pair.send({type:'startMatch'});const started=await pair.waitForType('matchStarted');
    expect(started.mode).toBe('team');
    const byId=new Map(started.participants.map(p=>[p.id,p.team]));
    expect(byId.get(room.participantIds[0])).toBe(byId.get(room.participantIds[1]));
    expect(byId.get(a.participantIds[0])).toBe(byId.get(b.participantIds[0]));
  });

  it('C2: Teams werden beim Austritt im Lobby-Zustand nachgeführt; Training (1 Teilnehmer) bleibt gesperrt',async()=>{
    const srv=await bootServer(),host=await connectPeer(srv.port),guest=await connectPeer(srv.port);
    host.send({type:'createRoom',localHumans:1,names:['Host'],mode:'team'});const joined=await host.waitForType('joinedRoom');
    guest.send({type:'joinRoom',code:joined.code,localHumans:1,names:['Gast']});await guest.waitForType('joinedRoom');
    host.send({type:'hostSettings',botCount:2});
    const four=(await host.waitFor(m=>m.type==='lobby' && m.lobby.slots.length===4)) as LobbyMessage;
    expect(validateSetup({mode:'team',participants:four.lobby.slots.map(s=>({bot:s.isBot,team:s.team,deviceId:s.deviceId}))},'online').ok).toBe(true);
    host.send({type:'hostSettings',botCount:1});
    const three=(await host.waitFor(m=>m.type==='lobby' && m.lobby.slots.length===3)) as LobbyMessage;
    expect(three.lobby.slots.every(s=>s.team==='blau' || s.team==='koralle')).toBe(true);
    await guest.close();
    const two=(await host.waitFor(m=>m.type==='lobby' && m.lobby.slots.length===2)) as LobbyMessage;
    expect(new Set(two.lobby.slots.map(s=>s.team)).size).toBe(2);
    host.send({type:'hostSettings',botCount:0});
    await host.waitFor(m=>m.type==='lobby' && m.lobby.slots.length===1);
    host.messages.length=0;host.send({type:'setReady',ready:true});await host.waitFor(m=>m.type==='lobby' && m.lobby.slots[0].ready);
    host.send({type:'startMatch'});expect((await host.waitForType('error')).message).toBe(REASONS.onlineAlone);
  });

});
