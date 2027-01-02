import { afterEach, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { TEST_ARENA } from '../shared/arenas/test.ts';
import { createMatch, giveItem, knockOut } from '../shared/match.ts';
import { WEAPON_KINDS, WEAPONS } from '../shared/weapons.ts';
import { DEFAULT_LOOK, Kart } from '../render/kart.ts';
import { Resources } from '../render/resources.ts';
import { createMatchSnapshot, parseServerMessage, PROTOCOL_VERSION } from './protocol.ts';
import { snapshotToWorldState } from './client.ts';

afterEach(() => vi.restoreAllMocks());

it.each(WEAPON_KINDS)('%s: Server-Snapshot übernimmt item/ammo und baut dasselbe Kart-Modell wie lokal', kind => {
  vi.spyOn(Resources.prototype, 'label').mockImplementation(() => new THREE.Sprite());
  const resources = new Resources();
  const local = new Kart(resources, DEFAULT_LOOK, 1), remote = new Kart(resources, DEFAULT_LOOK, 1);
  const match = createMatch(TEST_ARENA, [
    { id: 'host', name: 'Host', bot: false, team: null },
    { id: 'gast', name: 'Gast', bot: false, team: null },
  ]);
  const car = match.world.cars[0];
  const sync = () => {
    const parsed = parseServerMessage(JSON.stringify({ version: PROTOCOL_VERSION, type: 'snapshot', snapshot: createMatchSnapshot(match, match.events, 1) }));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok || parsed.message.type !== 'snapshot') throw new Error('Snapshot wurde abgelehnt.');
    const received = snapshotToWorldState(parsed.message.snapshot).cars[0];
    expect(received.item).toBe(car.item);expect(received.ammo).toBe(car.ammo);
    local.update(car, car, 1, 0.5);remote.update(received, received, 1, 0.5);
    expect(remote.weaponModelState()).toEqual(local.weaponModelState());
    // Tatsächliche Geometrie, Restmunition und Transformationen stimmen ebenfalls überein.
    const geometry = (kart: Kart) => {
      const meshes: unknown[] = [];
      kart.weapons.root.traverseVisible(object => {
        if (object instanceof THREE.Mesh) meshes.push([object.geometry.type, object.position.toArray(), object.scale.toArray()]);
      });
      return meshes;
    };
    expect(geometry(remote)).toEqual(geometry(local));
    return received;
  };
  try {
    giveItem(car, kind);sync();
    expect(remote.weaponModelState().visible).toBe(true);
    if (WEAPONS[kind].ammo > 1) { car.ammo--;sync(); }
    car.item = null;car.ammo = 0;sync();
    expect(remote.weaponModelState().visible).toBe(false);
    giveItem(car, kind);sync();knockOut(match, car);sync();
    expect(remote.weaponModelState()).toEqual({ kind: null, visible: false, scale: 0 });
  } finally { local.dispose();remote.dispose();resources.dispose(); }
});
