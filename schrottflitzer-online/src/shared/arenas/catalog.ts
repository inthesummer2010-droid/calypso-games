import type { ArenaDecor, ArenaDefinition } from '../types.ts';
import { TEST_ARENA } from './test.ts';
import { decorColliderBoxes } from './decorColliders.ts';
import { GADGET_LAYOUTS, PORTAL_LAYOUTS } from './gadgetLayouts.ts';
import { JUNKYARD_ARENA,JUNKYARD_CRATES,JUNKYARD_DECOR,JUNKYARD_WAYPOINTS } from './junkyard.ts';
import { KIDSROOM_ARENA,KIDSROOM_CRATES,KIDSROOM_DECOR,KIDSROOM_WAYPOINTS } from './kidsroom.ts';
import { WORKSHOP_ARENA,WORKSHOP_CRATES,WORKSHOP_DECOR,WORKSHOP_WAYPOINTS } from './workshop.ts';
import { NEONSTADT_ARENA,NEONSTADT_CRATES,NEONSTADT_DECOR,NEONSTADT_WAYPOINTS } from './neonstadt.ts';
import { VULKAN_ARENA,VULKAN_CRATES,VULKAN_DECOR,VULKAN_WAYPOINTS } from './vulkan.ts';
import { WELTALL_ARENA,WELTALL_CRATES,WELTALL_DECOR,WELTALL_WAYPOINTS } from './weltall.ts';

/** Adapt the separately authored arena data without mutating those source definitions. */
function withCombat(arena: ArenaDefinition,crates: NonNullable<ArenaDefinition['itemSpawns']>,nodes: {id: string;position: {x: number;y: number;z: number};links: string[]}[],decor: ArenaDecor[]): ArenaDefinition {
  const adapted: ArenaDefinition = {...arena,gadgets:[...(arena.gadgets ?? GADGET_LAYOUTS[arena.id] ?? []),...(PORTAL_LAYOUTS[arena.id] ?? [])],boxes:[...arena.boxes,...decorColliderBoxes(decor)],itemSpawns:crates,waypoints:nodes.map(node=>({id:node.id,position:node.position,neighbors:node.links})),decor};
  arena.itemSpawns ??= adapted.itemSpawns;
  arena.waypoints ??= adapted.waypoints;
  arena.decor ??= adapted.decor;
  return adapted;
}
export const COMBAT_ARENAS: readonly ArenaDefinition[] = [
  TEST_ARENA,
  withCombat(JUNKYARD_ARENA,JUNKYARD_CRATES,JUNKYARD_WAYPOINTS,JUNKYARD_DECOR),
  withCombat(KIDSROOM_ARENA,KIDSROOM_CRATES,KIDSROOM_WAYPOINTS,KIDSROOM_DECOR),
  withCombat(WORKSHOP_ARENA,WORKSHOP_CRATES,WORKSHOP_WAYPOINTS,WORKSHOP_DECOR),
  withCombat(NEONSTADT_ARENA,NEONSTADT_CRATES,NEONSTADT_WAYPOINTS,NEONSTADT_DECOR),
  withCombat(VULKAN_ARENA,VULKAN_CRATES,VULKAN_WAYPOINTS,VULKAN_DECOR),
  withCombat(WELTALL_ARENA,WELTALL_CRATES,WELTALL_WAYPOINTS,WELTALL_DECOR),
];
export function getArenaById(id?: string): ArenaDefinition {
  return COMBAT_ARENAS.find(arena => arena.id === id) ?? COMBAT_ARENAS[1];
}
