/* Small 3-vector helpers for the mission planner's maths. Plain objects, never mutated: every function returns a new
   vector, so a state handed to a caller can be kept as it is. */
import type { Vec3 } from '../types';

export const v3 = (x: number, y: number, z: number): Vec3 => ({ x, y, z });
export const add = (a: Vec3, b: Vec3): Vec3 => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
export const sub = (a: Vec3, b: Vec3): Vec3 => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
export const scale = (a: Vec3, s: number): Vec3 => ({ x: a.x * s, y: a.y * s, z: a.z * s });
/** a + s·b */
export const axpy = (a: Vec3, s: number, b: Vec3): Vec3 => ({ x: a.x + s * b.x, y: a.y + s * b.y, z: a.z + s * b.z });
export const dot = (a: Vec3, b: Vec3): number => a.x * b.x + a.y * b.y + a.z * b.z;
export const cross = (a: Vec3, b: Vec3): Vec3 => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x });
export const norm = (a: Vec3): number => Math.hypot(a.x, a.y, a.z);
/** The unit vector; the zero vector stays zero (a caller that needs a direction checks the norm first). */
export const unit = (a: Vec3): Vec3 => { const n = norm(a); return n > 0 ? { x: a.x / n, y: a.y / n, z: a.z / n } : { x: 0, y: 0, z: 0 }; };
/** The angle between two vectors, 0..π, by atan2 so it stays accurate near 0 and π (acos loses half its digits there). */
export const angle = (a: Vec3, b: Vec3): number => Math.atan2(norm(cross(a, b)), dot(a, b));
/** Rotate `a` about the unit axis `k` by `t` radians (Rodrigues). */
export function rotate(a: Vec3, k: Vec3, t: number): Vec3 {
  const c = Math.cos(t), s = Math.sin(t), kd = dot(k, a), kx = cross(k, a);
  return { x: a.x * c + kx.x * s + k.x * kd * (1 - c), y: a.y * c + kx.y * s + k.y * kd * (1 - c), z: a.z * c + kx.z * s + k.z * kd * (1 - c) };
}
export const TWO_PI = 2 * Math.PI;
/** Wrap to [0, 2π). */
export const wrap2pi = (x: number): number => { const y = x % TWO_PI; return y < 0 ? y + TWO_PI : y; };
/** Wrap to (−π, π]. */
export const wrapPi = (x: number): number => { const y = wrap2pi(x); return y > Math.PI ? y - TWO_PI : y; };
