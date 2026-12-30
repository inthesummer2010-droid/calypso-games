import { describe, expect, it } from 'vitest';
import { CONFIG } from './config.ts';
import { COMBAT_ARENAS } from './arenas/catalog.ts';
import { createWorld, stepWorld } from './physics.ts';
import { geometryHit } from './geometry.ts';
import type { ArenaBox, ArenaDefinition } from './types.ts';

/** Lokale Lage eines Punktes in einer gedrehten Box (gleiche Drehkonvention wie die Physik). */
function local(b: ArenaBox, x: number, z: number) {
  const dx = x - b.position.x, dz = z - b.position.z, c = Math.cos(b.yaw), s = Math.sin(b.yaw);
  return { x: dx * c - dz * s, z: dx * s + dz * c };
}
function insideDeep(b: ArenaBox, x: number, z: number, inset: number): boolean {
  const l = local(b, x, z);
  return Math.abs(l.x) < b.size.x / 2 - inset && Math.abs(l.z) < b.size.z / 2 - inset;
}

const MAIN = (COMBAT_ARENAS as ArenaDefinition[]).filter(a => a.id !== 'fahrtest');

describe('Systematischer Durchfahrtest: Karts mit 35 m/s gegen jedes massive Hindernis aus 8 Richtungen', () => {
  for (const arena of MAIN) {
    it(`${arena.name}: kein Kart landet im Inneren einer Box (kein Tunneling, kein Durchrutschen an Kanten)`, () => {
      let shots = 0;
      const failures: string[] = [];
      for (const box of arena.boxes) {
        const top = box.position.y + box.size.y / 2;
        if (top < CONFIG.car.maxStepHeight + 0.2) continue; // flache Markierungen sind überfahrbar
        if (box.position.y - box.size.y / 2 > 1.6) continue; // hochliegende Stege: Unterfahrt ist gewollt
        const inset = Math.min(0.35, Math.min(box.size.x, box.size.z) / 2 - 0.05);
        for (let k = 0; k < 8; k++) {
          const ang = (k / 8) * Math.PI * 2;
          const dist = Math.max(box.size.x, box.size.z) / 2 + 7;
          const sx = box.position.x + Math.sin(ang) * dist, sz = box.position.z + Math.cos(ang) * dist;
          if (sx < arena.bounds.minX + 2 || sx > arena.bounds.maxX - 2 || sz < arena.bounds.minZ + 2 || sz > arena.bounds.maxZ - 2) continue;
          const start = { x: sx, y: CONFIG.car.rideHeight, z: sz };
          // Startpunkt muss frei sein und auf Bodenhöhe
          if (arena.boxes.some(b => insideDeep(b, sx, sz, -CONFIG.car.radius - 0.2) && b.position.y + b.size.y / 2 > 0.3)) continue;
          if (arena.ramps.some(r => Math.hypot(r.position.x - sx, r.position.z - sz) < r.length)) continue;
          if (geometryHit(arena, { x: sx - 0.5, y: 0.7, z: sz }, { x: sx + 0.5, y: 0.7, z: sz }) !== undefined) continue;
          const heading = Math.atan2(box.position.x - sx, box.position.z - sz);
          const world = createWorld(arena, 7, ['test']);
          const car = world.cars[0];
          car.position = { ...start };
          car.heading = heading;
          car.velocity = { x: Math.sin(heading) * 35, y: 0, z: Math.cos(heading) * 35 };
          car.grounded = true;
          shots++;
          for (let t = 0; t < 45; t++) {
            stepWorld(world, arena, { test: { throttle: 1 } });
            const p = world.cars[0].position;
            if (p.y < top - 0.3 && insideDeep(box, p.x, p.z, inset)) {
              failures.push(`${box.id} aus Richtung ${k}: Kart bei (${p.x.toFixed(2)}, ${p.y.toFixed(2)}, ${p.z.toFixed(2)}) im Inneren`);
              break;
            }
          }
        }
      }
      expect(shots).toBeGreaterThan(40);
      expect(failures, failures.slice(0, 8).join('\n')).toEqual([]);
    });
  }
});
