import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CONNECT_TIMEOUT_MS, NetClient, interpolateSnapshots, pushSnapshot, snapshotToMatchState } from './client.ts';
import { createMatch } from '../shared/match.ts';
import { TEST_ARENA } from '../shared/arenas/test.ts';
import { createMatchSnapshot } from './protocol.ts';

describe('Arenawechsel und optionale Arena-Uhr', () => {
  const snapshot = () => createMatchSnapshot(createMatch(TEST_ARENA, [
    { id: 'a', name: 'A', bot: false, team: null },
  ], 'ffa'), [], 0);

  it('erhält den lokalen Uhr-Fallback bei älteren Servern auch zwischen Snapshots', () => {
    const a = snapshot(), b = snapshot();
    delete a.arenaTime; delete b.arenaTime;
    for (const alpha of [0, 0.25, 0.5, 1]) {
      expect(snapshotToMatchState(interpolateSnapshots(a, b, alpha)).arenaTime).toBeUndefined();
    }
  });

  it('interpoliert autoritative Zeiten, erfindet aber keine Zeit für ein fehlendes Feld', () => {
    const a = snapshot(), b = snapshot();
    a.arenaTime = 20; b.arenaTime = 22;
    expect(snapshotToMatchState(interpolateSnapshots(a, b, 0.5)).arenaTime).toBe(21);
    delete a.arenaTime;
    expect(interpolateSnapshots(a, b, 0.5).arenaTime).toBe(22);
    delete b.arenaTime; a.arenaTime = 20;
    expect(interpolateSnapshots(a, b, 0.5).arenaTime).toBeUndefined();
  });

  it('trennt den Puffer am Arenawechsel und übernimmt auch nahe Ankunftspositionen sofort', () => {
    const a = snapshot(), b = snapshot();
    b.arenaId = 'kinderzimmer'; b.tick = a.tick + 1; b.arenaTime = 0;
    b.cars[0].position.x += 2;
    const buffer = pushSnapshot(pushSnapshot([], a, 0), b, 50);
    expect(buffer).toHaveLength(1);
    expect(buffer[0].snapshot).toBe(b);
    expect(interpolateSnapshots(a, b, 0.5)).toBe(b);
  });
});

class FakeWebSocket extends EventTarget {
  static OPEN = 1;
  static latest: FakeWebSocket;
  readyState = 0;
  constructor(_url: string) {
    super();
    FakeWebSocket.latest = this;
  }
  close = vi.fn(() => {
    this.readyState = 3;
    this.dispatchEvent(new Event('close'));
  });
}

describe('NetClient-Verbindungszeitlimit', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('WebSocket', FakeWebSocket);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('bricht nach zehn Sekunden einmalig mit deutscher Meldung ab und ignoriert spätes open', async () => {
    const onError = vi.fn(), onOpen = vi.fn();
    const client = new NetClient({ onError, onOpen });
    const connection = client.connect('ws://example.invalid');
    const rejected = expect(connection).rejects.toThrow('Server nicht erreichbar');
    await vi.advanceTimersByTimeAsync(CONNECT_TIMEOUT_MS - 1);
    expect(onError).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    await rejected;
    expect(FakeWebSocket.latest.close).toHaveBeenCalledOnce();
    expect(client.connected).toBe(false);
    expect(onError).toHaveBeenCalledExactlyOnceWith('SERVER_UNREACHABLE', 'Server nicht erreichbar');
    FakeWebSocket.latest.dispatchEvent(new Event('open'));
    FakeWebSocket.latest.dispatchEvent(new Event('error'));
    expect(onOpen).not.toHaveBeenCalled();
    expect(onError).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('entfernt das Zeitlimit beim Öffnen', async () => {
    const onError = vi.fn(), onOpen = vi.fn();
    const client = new NetClient({ onError, onOpen });
    const connection = client.connect('ws://example.invalid');
    FakeWebSocket.latest.readyState = FakeWebSocket.OPEN;
    FakeWebSocket.latest.dispatchEvent(new Event('open'));
    await connection;
    expect(onOpen).toHaveBeenCalledOnce();
    expect(vi.getTimerCount()).toBe(0);
    await vi.advanceTimersByTimeAsync(CONNECT_TIMEOUT_MS);
    expect(client.connected).toBe(true);
    expect(onError).not.toHaveBeenCalled();
    client.close();
  });

  it.each(['error', 'close'])('entfernt das Zeitlimit bei %s vor dem Öffnen', async event => {
    const onError = vi.fn();
    const client = new NetClient({ onError });
    const connection = client.connect('ws://example.invalid');
    const rejected = expect(connection).rejects.toThrow('Server nicht erreichbar');
    FakeWebSocket.latest.dispatchEvent(new Event(event));
    await rejected;
    expect(vi.getTimerCount()).toBe(0);
    await vi.advanceTimersByTimeAsync(CONNECT_TIMEOUT_MS);
    expect(onError).toHaveBeenCalledTimes(1);
    client.close();
  });
});
