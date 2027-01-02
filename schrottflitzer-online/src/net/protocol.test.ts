import { describe, expect, it } from 'vitest';
import { createMatch, giveItem, stepMatch } from '../shared/match.ts';
import { TEST_ARENA } from '../shared/arenas/test.ts';
import { getArenaById } from '../shared/arenas/catalog.ts';
import { CONFIG } from '../shared/config.ts';
import { GADGET_RULES, isPortal } from '../shared/gadgets.ts';
import { snapshotToMatchState } from './client.ts';
import { PROTOCOL_VERSION, createMatchSnapshot, parseServerMessage } from './protocol.ts';

function snapshotMessage() {
  const match = createMatch(TEST_ARENA, [
    { id: 'a', name: 'A', bot: false, team: null },
    { id: 'b', name: 'B', bot: true, team: null },
  ]);
  giveItem(match.world.cars[0], 'mg');
  match.world.cars[0].ammo = 7;
  match.projectiles.push({ id: 1, kind: 'cannon', ownerId: 'a', position: { x: 1, y: 2, z: 3 }, velocity: { x: 0, y: 1, z: 20 }, heading: 0, age: 0.1, remaining: 2, bounces: 1 });
  match.projectiles.push({ id: 2, kind: 'bullet', ownerId: 'a', position: { x: 1, y: 2, z: 3 }, velocity: { x: 0, y: 0, z: 60 }, heading: 0, age: 0.1, remaining: 0.3 });
  match.projectiles.push({ id: 3, kind: 'heavy', ownerId: 'b', position: { x: 1, y: 2, z: 3 }, velocity: { x: 0, y: 0, z: 80 }, heading: 0, age: 0.1, remaining: 0.3 });
  return { version: PROTOCOL_VERSION, type: 'snapshot' as const, snapshot: createMatchSnapshot(match, [], 1) };
}

describe('Protokoll: Waffen, Munition und neue Geschossarten', () => {
  it('überträgt item, ammo und neue Projektilarten verlustfrei', () => {
    const parsed = parseServerMessage(JSON.stringify(snapshotMessage()));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok || parsed.message.type !== 'snapshot') return;
    const car = parsed.message.snapshot.cars[0];
    expect(car.item).toBe('mg');
    expect(car.ammo).toBe(7);
    expect(parsed.message.snapshot.cars[1].ammo).toBe(0);
    expect(parsed.message.snapshot.projectiles.map(p => p.kind)).toEqual(['cannon', 'bullet', 'heavy']);
    expect(parsed.message.snapshot.projectiles[0].bounces).toBe(1);
  });
  it('akzeptiert ältere Snapshots ohne ammo, lehnt unbekannte Waffen/Munition ab', () => {
    const old = snapshotMessage();
    delete (old.snapshot.cars[0] as { ammo?: number }).ammo;
    expect(parseServerMessage(JSON.stringify(old)).ok).toBe(true);
    const badItem = snapshotMessage();
    (badItem.snapshot.cars[0] as { item: unknown }).item = 'laser';
    expect(parseServerMessage(JSON.stringify(badItem)).ok).toBe(false);
    const badAmmo = snapshotMessage();
    badAmmo.snapshot.cars[0].ammo = -1;
    expect(parseServerMessage(JSON.stringify(badAmmo)).ok).toBe(false);
    const badKind = snapshotMessage();
    (badKind.snapshot.projectiles[0] as { kind: unknown }).kind = 'laser';
    expect(parseServerMessage(JSON.stringify(badKind)).ok).toBe(false);
  });
});

describe('Protokoll: Arena-Uhr und Portalart', () => {
  it('überträgt den von einem Online-Gast ausgelösten gemeinsamen Wechsel samt Bot', () => {
    const arena = getArenaById('neonstadt');
    const match = createMatch(arena, [
      { id: 'host', name: 'Host', bot: false, team: null },
      { id: 'guest', name: 'Gast', bot: false, team: null },
      { id: 'bot', name: 'Bot', bot: true, team: null },
    ], 'ffa');
    match.phase = 'playing'; match.arenaTime = GADGET_RULES.portalOpenAfter;
    const portal = arena.gadgets!.find(g => isPortal(g.kind) && g.kind === 'tiefgarage')!;
    match.world.cars[1].position = { ...portal.position, y: portal.position.y + CONFIG.car.rideHeight };
    stepMatch(match, arena);
    const parsed = parseServerMessage(JSON.stringify({
      version: PROTOCOL_VERSION, type: 'snapshot', snapshot: createMatchSnapshot(match, match.events, 1),
    }));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok || parsed.message.type !== 'snapshot') throw new Error('Snapshot nicht angenommen');
    const received = snapshotToMatchState(parsed.message.snapshot);
    expect(received.world.arenaId).toBe(portal.link);
    expect(received.world.cars).toHaveLength(3);
    expect(received.arenaTime).toBe(0);
    expect(received.events.at(-1)).toMatchObject({ type: 'arena', actorId: 'guest', portalKind: 'tiefgarage' });
  });

  it.each(['tunnel', 'tiefgarage', 'himmelstor'] as const)('überträgt %s und arenaTime im Roundtrip', portalKind => {
    const message = snapshotMessage();
    message.snapshot.arenaTime = 23.125;
    message.snapshot.events = [{ id: 1, tick: 10, type: 'arena', position: { x: 0, y: 0, z: 0 }, portalKind }];
    const parsed = parseServerMessage(JSON.stringify(message));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok || parsed.message.type !== 'snapshot') throw new Error('Snapshot nicht angenommen');
    expect(parsed.message.snapshot.arenaTime).toBe(23.125);
    expect(parsed.message.snapshot.events[0].portalKind).toBe(portalKind);
  });

  it('akzeptiert ältere Snapshots ohne arenaTime und portalKind', () => {
    const message = snapshotMessage(); delete message.snapshot.arenaTime;
    message.snapshot.events = [{ id: 1, tick: 10, type: 'arena', position: { x: 0, y: 0, z: 0 } }];
    expect(parseServerMessage(JSON.stringify(message)).ok).toBe(true);
  });

  it.each([-1, null, '20', Infinity])('weist ungültiges arenaTime %s zurück', arenaTime => {
    const message = snapshotMessage();
    (message.snapshot as { arenaTime: unknown }).arenaTime = arenaTime;
    expect(parseServerMessage(JSON.stringify(message)).ok).toBe(false);
  });

  it('weist unbekannte Portalarten zurück', () => {
    const message = snapshotMessage();
    message.snapshot.events = [{ id: 1, tick: 10, type: 'arena', position: { x: 0, y: 0, z: 0 } }];
    (message.snapshot.events[0] as { portalKind?: unknown }).portalKind = 'wurmtunnel';
    expect(parseServerMessage(JSON.stringify(message)).ok).toBe(false);
  });
});
