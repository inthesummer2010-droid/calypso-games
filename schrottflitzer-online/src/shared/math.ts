export interface Vec2 { x: number; z: number }
export interface Vec3 extends Vec2 { y: number }

export const vec3 = (x = 0, y = 0, z = 0): Vec3 => ({ x, y, z });
export const clamp = (value: number, min: number, max: number): number => Math.max(min, Math.min(max, value));
export const lerp = (a: number, b: number, alpha: number): number => a + (b - a) * alpha;
export const length2 = (v: Vec2): number => Math.hypot(v.x, v.z);
export const dot2 = (a: Vec2, b: Vec2): number => a.x * b.x + a.z * b.z;
export const add3 = (a: Vec3, b: Vec3): Vec3 => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
export const scale3 = (v: Vec3, scale: number): Vec3 => ({ x: v.x * scale, y: v.y * scale, z: v.z * scale });
export function normalize2(v: Vec2): Vec2 {
  const length = length2(v);
  return length > 0 ? { x: v.x / length, z: v.z / length } : { x: 0, z: 0 };
}
export const forward = (heading: number): Vec2 => ({ x: Math.sin(heading), z: Math.cos(heading) });
export const wrapAngle = (angle: number): number => Math.atan2(Math.sin(angle), Math.cos(angle));
export const lerpAngle = (a: number, b: number, alpha: number): number => a + wrapAngle(b - a) * alpha;

/** Welt → lokales X/Z; positive Drehung entspricht der Fahrzeuglenkung. */
export function toLocal(point: Vec2, center: Vec2, yaw: number): Vec2 {
  const dx = point.x - center.x;
  const dz = point.z - center.z;
  return { x: dx * Math.cos(yaw) - dz * Math.sin(yaw), z: dx * Math.sin(yaw) + dz * Math.cos(yaw) };
}
export function rotate2(v: Vec2, yaw: number): Vec2 {
  return { x: v.x * Math.cos(yaw) + v.z * Math.sin(yaw), z: -v.x * Math.sin(yaw) + v.z * Math.cos(yaw) };
}
