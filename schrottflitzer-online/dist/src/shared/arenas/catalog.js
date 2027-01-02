"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.COMBAT_ARENAS = void 0;
exports.getArenaById = getArenaById;
const test_ts_1 = require("./test.js");
const decorColliders_ts_1 = require("./decorColliders.js");
const gadgetLayouts_ts_1 = require("./gadgetLayouts.js");
const junkyard_ts_1 = require("./junkyard.js");
const kidsroom_ts_1 = require("./kidsroom.js");
const workshop_ts_1 = require("./workshop.js");
const neonstadt_ts_1 = require("./neonstadt.js");
const vulkan_ts_1 = require("./vulkan.js");
const weltall_ts_1 = require("./weltall.js");
/** Adapt the separately authored arena data without mutating those source definitions. */
function withCombat(arena, crates, nodes, decor) {
    const adapted = { ...arena, gadgets: [...(arena.gadgets ?? gadgetLayouts_ts_1.GADGET_LAYOUTS[arena.id] ?? []), ...(gadgetLayouts_ts_1.PORTAL_LAYOUTS[arena.id] ?? [])], boxes: [...arena.boxes, ...(0, decorColliders_ts_1.decorColliderBoxes)(decor)], itemSpawns: crates, waypoints: nodes.map(node => ({ id: node.id, position: node.position, neighbors: node.links })), decor };
    arena.itemSpawns ??= adapted.itemSpawns;
    arena.waypoints ??= adapted.waypoints;
    arena.decor ??= adapted.decor;
    return adapted;
}
exports.COMBAT_ARENAS = [
    test_ts_1.TEST_ARENA,
    withCombat(junkyard_ts_1.JUNKYARD_ARENA, junkyard_ts_1.JUNKYARD_CRATES, junkyard_ts_1.JUNKYARD_WAYPOINTS, junkyard_ts_1.JUNKYARD_DECOR),
    withCombat(kidsroom_ts_1.KIDSROOM_ARENA, kidsroom_ts_1.KIDSROOM_CRATES, kidsroom_ts_1.KIDSROOM_WAYPOINTS, kidsroom_ts_1.KIDSROOM_DECOR),
    withCombat(workshop_ts_1.WORKSHOP_ARENA, workshop_ts_1.WORKSHOP_CRATES, workshop_ts_1.WORKSHOP_WAYPOINTS, workshop_ts_1.WORKSHOP_DECOR),
    withCombat(neonstadt_ts_1.NEONSTADT_ARENA, neonstadt_ts_1.NEONSTADT_CRATES, neonstadt_ts_1.NEONSTADT_WAYPOINTS, neonstadt_ts_1.NEONSTADT_DECOR),
    withCombat(vulkan_ts_1.VULKAN_ARENA, vulkan_ts_1.VULKAN_CRATES, vulkan_ts_1.VULKAN_WAYPOINTS, vulkan_ts_1.VULKAN_DECOR),
    withCombat(weltall_ts_1.WELTALL_ARENA, weltall_ts_1.WELTALL_CRATES, weltall_ts_1.WELTALL_WAYPOINTS, weltall_ts_1.WELTALL_DECOR),
];
function getArenaById(id) {
    return exports.COMBAT_ARENAS.find(arena => arena.id === id) ?? exports.COMBAT_ARENAS[1];
}
