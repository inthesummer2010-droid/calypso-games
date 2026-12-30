"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.distance3 = exports.hasLineOfSight = void 0;
exports.geometryHit = geometryHit;
exports.sphereHit = sphereHit;
exports.beforeImpact = beforeImpact;
const config_ts_1 = require("./config.js");
const math_ts_1 = require("./math.js");
/** Segment against convex half-spaces n·p <= d, returns first intersection [0,1]. */
function convex(from, to, planes) {
    let enter = 0, exit = 1;
    for (const [nx, ny, nz, d] of planes) {
        const start = nx * from.x + ny * from.y + nz * from.z - d;
        const delta = nx * (to.x - from.x) + ny * (to.y - from.y) + nz * (to.z - from.z);
        if (Math.abs(delta) < config_ts_1.CONFIG.world.contactEpsilon) {
            if (start > 0)
                return;
            continue;
        }
        const t = -start / delta;
        if (delta < 0)
            enter = Math.max(enter, t);
        else
            exit = Math.min(exit, t);
        if (enter > exit)
            return;
    }
    return enter;
}
/** Static rotated boxes AND solid ramp wedges. No Three.js/browser dependencies. */
function geometryHit(arena, from, to, padding = 0) {
    let nearest;
    const accept = (t) => { if (t !== undefined && (nearest === undefined || t < nearest))
        nearest = t; };
    for (const box of [arena.ground, ...arena.boxes]) {
        const a = { ...(0, math_ts_1.toLocal)(from, box.position, box.yaw), y: from.y - box.position.y };
        const b = { ...(0, math_ts_1.toLocal)(to, box.position, box.yaw), y: to.y - box.position.y };
        const x = box.size.x / 2 + padding, y = box.size.y / 2 + padding, z = box.size.z / 2 + padding;
        accept(convex(a, b, [[1, 0, 0, x], [-1, 0, 0, x], [0, 1, 0, y], [0, -1, 0, y], [0, 0, 1, z], [0, 0, -1, z]]));
    }
    for (const ramp of arena.ramps) {
        const a = { ...(0, math_ts_1.toLocal)(from, ramp.position, ramp.yaw), y: from.y - ramp.position.y };
        const b = { ...(0, math_ts_1.toLocal)(to, ramp.position, ramp.yaw), y: to.y - ramp.position.y };
        accept(convex(a, b, [[1, 0, 0, ramp.width / 2 + padding], [-1, 0, 0, ramp.width / 2 + padding],
            [0, 0, 1, ramp.length / 2 + padding], [0, 0, -1, ramp.length / 2 + padding], [0, -1, 0, padding],
            [0, 1, -ramp.rise / ramp.length, ramp.rise / 2 + padding]]));
    }
    return nearest;
}
const hasLineOfSight = (arena, from, to) => geometryHit(arena, from, to) === undefined;
exports.hasLineOfSight = hasLineOfSight;
const distance3 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
exports.distance3 = distance3;
function sphereHit(from, to, center, radius) {
    const dx = to.x - from.x, dy = to.y - from.y, dz = to.z - from.z;
    const x = from.x - center.x, y = from.y - center.y, z = from.z - center.z;
    const a = dx * dx + dy * dy + dz * dz, c = x * x + y * y + z * z - radius * radius;
    if (c <= 0)
        return 0;
    if (a === 0)
        return;
    const b = x * dx + y * dy + z * dz, disc = b * b - a * c;
    if (disc < 0)
        return;
    const t = (-b - Math.sqrt(disc)) / a;
    return t >= 0 && t <= 1 ? t : undefined;
}
/** Place the contact outside cover by a world-space distance, including t=0. */
function beforeImpact(from, to, time) {
    const length = (0, exports.distance3)(from, to);
    if (length <= config_ts_1.CONFIG.world.contactEpsilon)
        return { ...from };
    const t = time - config_ts_1.CONFIG.combat.projectileClearance / length;
    return { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t, z: from.z + (to.z - from.z) * t };
}
