/* Shared helpers for the mission planner's maths tests: a seeded generator (every run draws the same cases, so a failure
   can be replayed) and a few measures. */
import type { State, Vec3 } from '../../src/lib/types';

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
