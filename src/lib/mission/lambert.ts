/* Lambert's problem: the conic that joins two positions in a given time. Izzo's method, written from the paper:
     D. Izzo, "Revisiting Lambert's problem", Celestial Mechanics and Dynamical Astronomy 121 (2015) 1-15.
   The two positions and the time are turned into λ (from the chord and the semi-perimeter) and a non-dimensional time
   T; one variable x then fixes the conic, T(x) is monotone on each branch, and Householder's fourth-order iteration finds
   x in a few steps from the paper's starting guesses. Near x = 1, where Lagrange's time equation loses its digits,
   Battin's form with the hypergeometric function 2F1(3, 1; 5/2; S) takes over, summed here as its own series (the
   function has no closed form worth the name, and a series this convergent needs no library).

   github.com/influenceth/lambert-orbit is the same method in JavaScript; its code is not used here. It credits a port
   from lamberthub, which is GPL-3.0, and it needs mathjs and a WebAssembly build of cephes, which together would weigh
   many times this file. It was the reference for what to build: multi-revolution solutions, the prograde or retrograde
   sense, and the two branches of a multi-revolution case. The independent check is verification/reference/lambert-uv.js,
   a universal-variable bisection solver, and tests/mission/lambert.test.ts flies each solution back with uv.ts. */
import type { Vec3 } from '../types';
import { cross, dot, norm, scale, sub } from './vec';

export interface LambertOptions {
  /** complete revolutions before arrival (0: the direct transfer) */
  revs?: number;
  /** the sense of motion about +z: true for prograde (counter-clockwise seen from the north), false for retrograde */
  prograde?: boolean;
  /** with revs > 0 there are two solutions; true takes the one Izzo's left guess leads to ("low path") */
  lowPath?: boolean;
  maxIter?: number;
  tol?: number;
}

export interface LambertSolution {
  v1: Vec3;
  v2: Vec3;
  /** the solution's x, and how many Householder steps found it */
  x: number;
  iterations: number;
}

/** 2F1(3, 1; 5/2; z) by its series: term k+1 = term k · (3+k)/(5/2+k) · z. Only reached with |z| small. */
function hyp2f1b(z: number): number {
  if (z >= 1) return Infinity;
  let term = 1, sum = 1;
  for (let k = 0; k < 400; k++) {
    term *= (3 + k) / (2.5 + k) * z;
    sum += term;
    if (Math.abs(term) <= 1e-17 * Math.abs(sum)) break;
  }
  return sum;
}

/** The non-dimensional time of flight T(x) for M revolutions: Battin's form near x = 1, Lagrange's a little further,
 *  Lancaster's otherwise (Izzo §2, eqs. 18 and 20). */
export function tofOfX(x: number, lambda: number, M: number): number {
  const dist = Math.abs(x - 1);
  if (dist < 0.2 && dist > 0.01) {
    /* Lagrange */
    const a = 1 / (1 - x * x);
    if (a > 0) {
      const alfa = 2 * Math.acos(x);
      let beta = 2 * Math.asin(Math.sqrt(lambda * lambda / a));
      if (lambda < 0) beta = -beta;
      return a * Math.sqrt(a) * ((alfa - Math.sin(alfa)) - (beta - Math.sin(beta)) + 2 * Math.PI * M) / 2;
    }
    const alfa = 2 * Math.acosh(x);
    let beta = 2 * Math.asinh(Math.sqrt(-lambda * lambda / a));
    if (lambda < 0) beta = -beta;
    return -a * Math.sqrt(-a) * ((beta - Math.sinh(beta)) - (alfa - Math.sinh(alfa))) / 2;
  }
  const K = lambda * lambda, E = x * x - 1, rho = Math.abs(E), z = Math.sqrt(1 + K * E);
  if (dist <= 0.01) {
    /* Battin, eq. 20 */
    const eta = z - lambda * x;
    const S1 = 0.5 * (1 - lambda - x * eta);
    const Q = 4 / 3 * hyp2f1b(S1);
    return (eta * eta * eta * Q + 4 * lambda * eta) / 2 + M * Math.PI / Math.pow(rho, 1.5);
  }
  /* Lancaster */
  const y = Math.sqrt(rho), g = x * z - lambda * E;
  let d: number;
  if (E < 0) d = M * Math.PI + Math.acos(g);
  else d = Math.log(y * (z - lambda * x) + g);
  return (x - lambda * z - d / y) / E;
}

/** dT/dx and the next two derivatives (Izzo eq. 22). */
function derivs(x: number, T: number, lambda: number): [number, number, number] {
  const l2 = lambda * lambda, l3 = l2 * lambda;
  const umx2 = 1 - x * x;
  const y = Math.sqrt(1 - l2 * umx2), y2 = y * y, y3 = y2 * y;
  const d1 = (3 * T * x - 2 + 2 * l3 * x / y) / umx2;
  const d2 = (3 * T + 5 * x * d1 + 2 * (1 - l2) * l3 / y3) / umx2;
  const d3 = (7 * x * d2 + 8 * d1 - 6 * (1 - l2) * l2 * l3 * x / (y3 * y2)) / umx2;
  return [d1, d2, d3];
}

function householder(T: number, x0: number, lambda: number, M: number, tol: number, maxIter: number): { x: number; it: number } | null {
  let x = x0;
  for (let it = 1; it <= maxIter; it++) {
    const t = tofOfX(x, lambda, M);
    const [d1, d2, d3] = derivs(x, t, lambda);
    const delta = t - T, d1s = d1 * d1;
    const xn = x - delta * (d1s - delta * d2 / 2) / (d1 * (d1s - delta * d2) + d3 * delta * delta / 6);
    if (!isFinite(xn)) return null;
    const err = Math.abs(x - xn);
    x = xn;
    if (err <= tol) return { x, it };
  }
  return { x, it: maxIter };
}

/** The least T a solution with M ≥ 1 revolutions can have: dT/dx = 0, found by Halley's method from x = 0. */
export function tMin(lambda: number, M: number): { x: number; T: number } {
  let x = 0, T = Math.acos(lambda) + lambda * Math.sqrt(1 - lambda * lambda) + M * Math.PI;
  for (let it = 0; it < 30; it++) {
    const [d1, d2, d3] = derivs(x, T, lambda);
    if (d1 === 0) break;
    const xn = x - d1 * d2 / (d2 * d2 - d1 * d3 / 2);
    const err = Math.abs(xn - x);
    x = xn;
    T = tofOfX(x, lambda, M);
    if (err < 1e-13) break;
  }
  return { x, T };
}

/** Solve Lambert's problem from r1 to r2 in `tof` seconds about a body of parameter mu. Null when the geometry is
 *  degenerate (the two positions in line with the centre, which leaves the plane undefined, or equal), when the time is
 *  too short for the revolutions asked, or when the iteration fails. */
export function lambert(r1: Vec3, r2: Vec3, tof: number, mu: number, opts: LambertOptions = {}): LambertSolution | null {
  const M = Math.max(0, Math.floor(opts.revs ?? 0));
  const prograde = opts.prograde ?? true, lowPath = opts.lowPath ?? true;
  const tol = opts.tol ?? 1e-14, maxIter = opts.maxIter ?? 35;
  if (!(tof > 0) || !(mu > 0)) return null;
  const c = norm(sub(r2, r1)), r1n = norm(r1), r2n = norm(r2);
  if (!(c > 0) || !(r1n > 0) || !(r2n > 0)) return null;
  const s = (r1n + r2n + c) / 2;
  const ir1 = scale(r1, 1 / r1n), ir2 = scale(r2, 1 / r2n);
  const hRaw = cross(ir1, ir2), hn = norm(hRaw);
  if (hn < 1e-12) return null;
  const ih = scale(hRaw, 1 / hn);
  let lambda = Math.sqrt(Math.max(0, 1 - c / s));
  let it1: Vec3, it2: Vec3;
  if (ih.z < 0) { lambda = -lambda; it1 = cross(ir1, ih); it2 = cross(ir2, ih); }
  else { it1 = cross(ih, ir1); it2 = cross(ih, ir2); }
  if (!prograde) { lambda = -lambda; it1 = scale(it1, -1); it2 = scale(it2, -1); }
  const T = Math.sqrt(2 * mu / (s * s * s)) * tof;

  const l2 = lambda * lambda, l3 = l2 * lambda;
  let x0: number;
  if (M === 0) {
    const T0 = Math.acos(lambda) + lambda * Math.sqrt(1 - l2), T1 = 2 / 3 * (1 - l3);
    if (T >= T0) x0 = Math.pow(T0 / T, 2 / 3) - 1;
    else if (T < T1) x0 = 5 / 2 * T1 / T * (T1 - T) / (1 - l2 * l3) + 1;
    else x0 = Math.exp(Math.LN2 * Math.log(T / T0) / Math.log(T1 / T0)) - 1;
  } else {
    if (T < tMin(lambda, M).T) return null;
    const a = Math.pow((M * Math.PI + Math.PI) / (8 * T), 2 / 3), x0l = (a - 1) / (a + 1);
    const b = Math.pow(8 * T / (M * Math.PI), 2 / 3), x0r = (b - 1) / (b + 1);
    x0 = lowPath ? Math.max(x0l, x0r) : Math.min(x0l, x0r);
  }
  const sol = householder(T, x0, lambda, M, tol, maxIter);
  if (!sol) return null;
  const x = sol.x;
  const gamma = Math.sqrt(mu * s / 2), rho = (r1n - r2n) / c, sigma = Math.sqrt(1 - rho * rho);
  const y = Math.sqrt(1 - l2 + l2 * x * x);
  const vr1 = gamma * ((lambda * y - x) - rho * (lambda * y + x)) / r1n;
  const vr2 = -gamma * ((lambda * y - x) + rho * (lambda * y + x)) / r2n;
  const vt = gamma * sigma * (y + lambda * x);
  const vt1 = vt / r1n, vt2 = vt / r2n;
  const v1 = { x: vr1 * ir1.x + vt1 * it1.x, y: vr1 * ir1.y + vt1 * it1.y, z: vr1 * ir1.z + vt1 * it1.z };
  const v2 = { x: vr2 * ir2.x + vt2 * it2.x, y: vr2 * ir2.y + vt2 * it2.y, z: vr2 * ir2.z + vt2 * it2.z };
  if (!isFinite(v1.x) || !isFinite(v2.x)) return null;
  return { v1, v2, x, iterations: sol.it };
}

/** The direct (zero-revolution) transfer whose sense of motion agrees with a reference angular momentum `href` (the
 *  orbit being left): of the two transfers through r1 and r2, the one going round the same way. */
export function lambertAlong(r1: Vec3, r2: Vec3, tof: number, mu: number, href: Vec3): LambertSolution | null {
  const n = cross(r1, r2);
  /* the short way's normal is n; going the way href turns means the short way when n·href > 0, else the long way.
     Izzo's switch is about +z, so translate: the transfer's normal is ±n, and prograde means that normal has z > 0.
     A plane through the pole leaves z no say, so the answer is checked, and the other sense taken if it went wrong. */
  const want = dot(n, href) >= 0 ? n : scale(n, -1);
  const turnsWith = (s: LambertSolution | null) => !!s && dot(cross(r1, s.v1), href) > 0;
  const first = lambert(r1, r2, tof, mu, { prograde: want.z >= 0 });
  if (turnsWith(first)) return first;
  const other = lambert(r1, r2, tof, mu, { prograde: !(want.z >= 0) });
  return turnsWith(other) ? other : first ?? other;
}
