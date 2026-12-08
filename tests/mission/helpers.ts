/* Shared helpers for the mission planner's maths tests: a seeded generator (every run draws the same cases, so a failure
   can be replayed), a few measures, and a body on a circle (for skies made up for a test, where each body is exactly). */
import type { State, Vec3 } from '../../src/lib/types';
import type { ChildSearch } from '../../src/lib/mission/bodies';
import { dot, scale, sub, unit } from '../../src/lib/mission/vec';

export type Circle = { a: number; at: (ms: number) => State; search: ChildSearch };

/** A body on a circular orbit about a parent of pull μ: through p at tp, moving toward q's side of p. Where it is is exact to the last
 *  bits, and so are the bounds its parent's arcs search for it with. Built from the mirror images of p and q (y negated), it is the
 *  mirror image of this one, to the bit. */
export function circular(mu: number, p: Vec3, q: Vec3, tp: number): Circle {
  const a = mag(p), u = scale(p, 1 / a), w = unit(sub(q, scale(u, dot(q, u)))), n = Math.sqrt(mu / (a * a * a));
  const at = (ms: number): State => {
    const th = n * (ms - tp) / 1000, c = Math.cos(th), sn = Math.sin(th), an = a * n;
    return {
      r: { x: a * (c * u.x + sn * w.x), y: a * (c * u.y + sn * w.y), z: a * (c * u.z + sn * w.z) },
      v: { x: an * (c * w.x - sn * u.x), y: an * (c * w.y - sn * u.y), z: an * (c * w.z - sn * u.z) }
    };
  };
  return { a, at, search: { nearest: 0.999 * a, farthest: 1.001 * a, vmax: 1.001 * a * n, acc: 1.001 * a * n * n, minStep: 30, edge: 1e-3 } };
}

/** mulberry32: small, fast and seedable; good enough to spread test cases, never used for anything else */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const dist = (a: Vec3, b: Vec3): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
export const mag = (a: Vec3): number => Math.hypot(a.x, a.y, a.z);
export const energy = (s: State, mu: number): number => (s.v.x ** 2 + s.v.y ** 2 + s.v.z ** 2) / 2 - mu / mag(s.r);
export const angMom = (s: State): Vec3 => ({
  x: s.r.y * s.v.z - s.r.z * s.v.y, y: s.r.z * s.v.x - s.r.x * s.v.z, z: s.r.x * s.v.y - s.r.y * s.v.x
});
/** a worst-value tracker that says where its worst came from */
export function worst() {
  let v = 0, at = '';
  return { see(x: number, where: string) { if (!(x <= v)) { v = x; at = where; } }, get value() { return v; }, get at() { return at; } };
}
export const DEG = Math.PI / 180;
