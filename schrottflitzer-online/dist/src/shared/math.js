"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.lerpAngle = exports.wrapAngle = exports.forward = exports.scale3 = exports.add3 = exports.dot2 = exports.length2 = exports.lerp = exports.clamp = exports.vec3 = void 0;
exports.normalize2 = normalize2;
exports.toLocal = toLocal;
exports.rotate2 = rotate2;
const vec3 = (x = 0, y = 0, z = 0) => ({ x, y, z });
exports.vec3 = vec3;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
exports.clamp = clamp;
const lerp = (a, b, alpha) => a + (b - a) * alpha;
exports.lerp = lerp;
const length2 = (v) => Math.hypot(v.x, v.z);
exports.length2 = length2;
const dot2 = (a, b) => a.x * b.x + a.z * b.z;
exports.dot2 = dot2;
const add3 = (a, b) => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
exports.add3 = add3;
const scale3 = (v, scale) => ({ x: v.x * scale, y: v.y * scale, z: v.z * scale });
exports.scale3 = scale3;
function normalize2(v) {
    const length = (0, exports.length2)(v);
    return length > 0 ? { x: v.x / length, z: v.z / length } : { x: 0, z: 0 };
}
const forward = (heading) => ({ x: Math.sin(heading), z: Math.cos(heading) });
exports.forward = forward;
const wrapAngle = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle));
exports.wrapAngle = wrapAngle;
const lerpAngle = (a, b, alpha) => a + (0, exports.wrapAngle)(b - a) * alpha;
exports.lerpAngle = lerpAngle;
/** Welt → lokales X/Z; positive Drehung entspricht der Fahrzeuglenkung. */
function toLocal(point, center, yaw) {
    const dx = point.x - center.x;
    const dz = point.z - center.z;
    return { x: dx * Math.cos(yaw) - dz * Math.sin(yaw), z: dx * Math.sin(yaw) + dz * Math.cos(yaw) };
}
function rotate2(v, yaw) {
    return { x: v.x * Math.cos(yaw) + v.z * Math.sin(yaw), z: -v.x * Math.sin(yaw) + v.z * Math.cos(yaw) };
}
