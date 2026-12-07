/* Two-body propagation in universal variables: one formulation for the ellipse, the parabola and the hyperbola, which
   is what a trajectory that leaves a low orbit, crosses to the Moon and swings past it needs (the Moon pages' Kepler
   solver, src/lib/core/kepler-track.ts, is elliptic only).

   The universal Kepler equation (Bate, Mueller & White §4.4; Vallado, algorithm KEPLER):
       F(χ) = (r0·v0/√μ)·χ²·C(z) + (1 − α·r0)·χ³·S(z) + r0·χ − √μ·Δt = 0,   z = α·χ²,  α = 2/r0 − v0²/μ
   F'(χ) is the radius at χ, which is positive, so F is strictly increasing and the root is unique. That is what makes
   the solve safe: Newton's step is taken when it stays inside a bracket that always holds the root, and the bracket is
   halved when it does not. No case can wander off, which a bare Newton iteration can on a long hyperbolic arc. */
import type { State, Vec3 } from '../types';
import { dot, norm } from './vec';

/** Stumpff's functions C(z) = (1 − cos√z)/z and S(z) = (√z − sin√z)/√z³, continued to z ≤ 0 through cosh and sinh.
 *  C is taken through the half-angle form 2·sin²(√z/2)/z, which loses nothing near zero; S by its series inside
 *  |z| < 0.1, where the closed form would cancel. */
export function stumpff(z: number): { C: number; S: number } {
  let C: number, S: number;
  if (z > 0) {
    const s = Math.sqrt(z), h = Math.sin(s / 2);
    C = 2 * h * h / z;
  } else if (z < 0) {
    const s = Math.sqrt(-z), h = Math.sinh(s / 2);
    C = -2 * h * h / z;
  } else C = 0.5;
  if (Math.abs(z) < 0.1) {
    /* S = Σ (−z)^k / (2k+3)!, k = 0..: at |z| = 0.1 the twelfth term is below 1e-40 of the first */
    let term = 1 / 6, sum = term;
    for (let k = 1; k < 12; k++) { term *= -z / ((2 * k + 2) * (2 * k + 3)); sum += term; }
    S = sum;
  } else if (z > 0) {
    const s = Math.sqrt(z);
    S = (s - Math.sin(s)) / (s * s * s);
  } else {
    const s = Math.sqrt(-z);
    S = (Math.sinh(s) - s) / (s * s * s);
  }
  return { C, S };
}

export interface UvResult extends State {
  /** the universal anomaly χ, km^½ */
  chi: number;
  iterations: number;
}

/** Propagate a two-body state by `dt` seconds (either sign). Returns null only when the solve cannot proceed (a state
 *  at the centre, or non-finite input). */
export function propagate(s: State, dt: number, mu: number): UvResult | null {
  const r0v = s.r, v0v = s.v;
  const r0 = norm(r0v), v0 = norm(v0v);
  if (!(r0 > 0) || !isFinite(v0) || !isFinite(dt) || !(mu > 0)) return null;
  if (dt === 0) return { r: { ...r0v }, v: { ...v0v }, chi: 0, iterations: 0 };
  const sq = Math.sqrt(mu);
  const sigma0 = dot(r0v, v0v) / sq;                      // r0·v0/√μ
  const alpha = 2 / r0 - v0 * v0 / mu;                    // 1/a: > 0 ellipse, 0 parabola, < 0 hyperbola
  /* An ellipse is periodic: fold the time into one period first, so χ stays near the size of one orbit however long
     the propagation (a ten-day coast in low orbit is 160 revolutions). */
  let t = dt;
  if (alpha > 0) {
    const P = 2 * Math.PI / (sq * Math.pow(alpha, 1.5));
    if (Math.abs(t) > P) t -= P * Math.trunc(t / P);
  }
  const target = sq * t;
  const F = (x: number) => {
    const z = alpha * x * x, { C, S } = stumpff(z);
    const x2 = x * x;
    return {
      f: sigma0 * x2 * C + (1 - alpha * r0) * x2 * x * S + r0 * x - target,
      r: x2 * C + sigma0 * x * (1 - z * S) + r0 * (1 - z * C),    // dF/dχ: the radius at χ
      C, S, z
    };
  };
  /* A bracket around the root. F(0) = −√μ·t, so the root has the sign of t; the far end is pushed out until F
     changes sign (F grows at least as fast as the smallest radius on the arc, so this ends). */
  let lo: number, hi: number;
  let guess = alpha > 0 ? sq * t * alpha : t > 0 ? Math.sqrt(Math.abs(t) * sq / r0) : -Math.sqrt(Math.abs(t) * sq / r0);
  if (!isFinite(guess) || guess === 0) guess = t > 0 ? 1 : -1;
  if (t > 0) {
    lo = 0; hi = Math.max(guess, 1e-6);
    for (let k = 0; F(hi).f < 0 && k < 200; k++) { lo = hi; hi *= 2; }
  } else {
    hi = 0; lo = Math.min(guess, -1e-6);
    for (let k = 0; F(lo).f > 0 && k < 200; k++) { hi = lo; lo *= 2; }
  }
  let x = Math.min(Math.max(guess, lo), hi), ev = F(x), it = 0;
  for (; it < 200; it++) {
    if (ev.f === 0) break;
    if (ev.f < 0) lo = x; else hi = x;
    let nx = x - ev.f / ev.r;
    if (!(nx > lo && nx < hi)) nx = 0.5 * (lo + hi);       // outside the bracket: bisect instead
    const step = Math.abs(nx - x);
    x = nx;
    ev = F(x);
    if (step <= 1e-15 * Math.max(1, Math.abs(x)) || hi - lo <= 1e-15 * Math.max(1, Math.abs(x))) break;
  }
  const { C, S, z } = ev;
  const x2 = x * x;
  const r = ev.r;
  const f = 1 - x2 * C / r0;
  const g = t - x2 * x * S / sq;
  const gd = 1 - x2 * C / r;
  const fd = sq * x * (z * S - 1) / (r * r0);
  const rv: Vec3 = { x: f * r0v.x + g * v0v.x, y: f * r0v.y + g * v0v.y, z: f * r0v.z + g * v0v.z };
  const vv: Vec3 = { x: fd * r0v.x + gd * v0v.x, y: fd * r0v.y + gd * v0v.y, z: fd * r0v.z + gd * v0v.z };
  if (!isFinite(rv.x) || !isFinite(vv.x)) return null;
  return { r: rv, v: vv, chi: x, iterations: it };
}
