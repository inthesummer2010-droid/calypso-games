import { CONFIG } from './config.ts';
import { toLocal } from './math.ts';
import type { Vec3 } from './math.ts';
import type { ArenaDefinition } from './types.ts';

/** Segment against convex half-spaces n·p <= d, returns first intersection [0,1]. */
function convex(from: Vec3, to: Vec3, planes: number[][]): number | undefined {
  let enter = 0, exit = 1;
  for (const [nx, ny, nz, d] of planes) {
    const start = nx * from.x + ny * from.y + nz * from.z - d;
    const delta = nx * (to.x - from.x) + ny * (to.y - from.y) + nz * (to.z - from.z);
    if (Math.abs(delta) < CONFIG.world.contactEpsilon) { if (start > 0) return; continue; }
    const t = -start / delta;
    if (delta < 0) enter = Math.max(enter, t); else exit = Math.min(exit, t);
    if (enter > exit) return;
  }
  return enter;
}

/** Static rotated boxes AND solid ramp wedges. No Three.js/browser dependencies. */
export function geometryHit(arena: ArenaDefinition, from: Vec3, to: Vec3, padding = 0): number | undefined {
  let nearest: number | undefined;
  const accept = (t: number | undefined) => { if (t !== undefined && (nearest === undefined || t < nearest)) nearest = t; };
  for (const box of [arena.ground, ...arena.boxes]) {
    const a = { ...toLocal(from, box.position, box.yaw), y: from.y - box.position.y };
    const b = { ...toLocal(to, box.position, box.yaw), y: to.y - box.position.y };
    const x = box.size.x / 2 + padding, y = box.size.y / 2 + padding, z = box.size.z / 2 + padding;
    accept(convex(a,b,[[1,0,0,x],[-1,0,0,x],[0,1,0,y],[0,-1,0,y],[0,0,1,z],[0,0,-1,z]]));
  }
  for (const ramp of arena.ramps) {
    const a = { ...toLocal(from,ramp.position,ramp.yaw), y:from.y-ramp.position.y };
    const b = { ...toLocal(to,ramp.position,ramp.yaw), y:to.y-ramp.position.y };
    accept(convex(a,b,[[1,0,0,ramp.width/2+padding],[-1,0,0,ramp.width/2+padding],
      [0,0,1,ramp.length/2+padding],[0,0,-1,ramp.length/2+padding],[0,-1,0,padding],
      [0,1,-ramp.rise/ramp.length,ramp.rise/2+padding]]));
  }
  return nearest;
}
export const hasLineOfSight = (arena: ArenaDefinition, from: Vec3, to: Vec3): boolean => geometryHit(arena,from,to) === undefined;
export const distance3 = (a: Vec3,b: Vec3): number => Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
export function sphereHit(from: Vec3,to: Vec3,center: Vec3,radius: number): number | undefined {
  const dx=to.x-from.x,dy=to.y-from.y,dz=to.z-from.z;
  const x=from.x-center.x,y=from.y-center.y,z=from.z-center.z;
  const a=dx*dx+dy*dy+dz*dz,c=x*x+y*y+z*z-radius*radius;
  if(c<=0) return 0;
  if(a===0) return;
  const b=x*dx+y*dy+z*dz,disc=b*b-a*c;
  if(disc<0) return;
  const t=(-b-Math.sqrt(disc))/a;
  return t>=0 && t<=1 ? t : undefined;
}

/** Place the contact outside cover by a world-space distance, including t=0. */
export function beforeImpact(from: Vec3, to: Vec3, time: number): Vec3 {
  const length = distance3(from, to);
  if (length <= CONFIG.world.contactEpsilon) return {...from};
  const t = time - CONFIG.combat.projectileClearance / length;
  return {x: from.x + (to.x-from.x)*t, y: from.y + (to.y-from.y)*t, z: from.z + (to.z-from.z)*t};
}
