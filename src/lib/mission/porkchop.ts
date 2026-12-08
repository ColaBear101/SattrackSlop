/* The porkchop plot of a trip to the Moon: for each departure instant along the craft's orbit and each time of flight,
   the Lambert transfer from where the craft is to where the Moon will be, and what it costs: the departure burn, the
   speed at which the craft meets the Moon (v∞), and the burn that would capture it there into a circular orbit at a
   chosen height. Aiming at the Moon's centre is the usual first guess (the craft would hit it); the trip is then aimed at
   a periselene by refinement (target.ts) under patched conics.

   Below it, the same for a trip between two bodies that go round one parent, the Earth to Mars about the Sun (transferPorkchop).

   Pure, so the page runs it in a Web Worker; a grid of 120 × 60 is 7,200 Lambert solutions, about 40 ms. */
import type { State, Vec3 } from '../types';
import { GM_EARTH, GM_MOON, R_MOON } from './bodies';
import { lambertAlong } from './lambert';
import type { MoonEphemeris } from './ephem';
import { cross, norm, sub } from './vec';

export interface PorkchopInput {
  /** the craft's geocentric state at an instant (its orbit before any burn) */
  craft: (ms: number) => State | null;
  moon: MoonEphemeris;
  /** departure window, UTC ms, and how many departures */
  depFrom: number;
  depTo: number;
  nDep: number;
  /** time of flight window, s, and how many */
  tofFrom: number;
  tofTo: number;
  nTof: number;
  /** periselene height for the capture figure, km */
  captureAlt: number;
  /** the sense of motion to keep (the craft's angular momentum); omitted, the craft's own at each departure */
  href?: Vec3;
  /** the GM of the body the craft goes round (the Earth's unless given), and the GM and radius of the child it goes to (the Moon's
   *  unless given: `moon` is then that child's place about the body) */
  mu?: number;
  body?: { mu: number; R: number };
}

export interface PorkchopGrid {
  deps: number[];
  tofs: number[];
  /** row-major, departure × time of flight: m/s, km/s, m/s; NaN where Lambert has no solution */
  dv1: Float64Array;
  vinf: Float64Array;
  capture: Float64Array;
  /** the cheapest cell by departure burn plus capture */
  best: { i: number; j: number; total: number } | null;
}

export function porkchop(p: PorkchopInput): PorkchopGrid {
  const deps: number[] = [], tofs: number[] = [];
  for (let i = 0; i < p.nDep; i++) deps.push(p.depFrom + (p.depTo - p.depFrom) * (p.nDep === 1 ? 0 : i / (p.nDep - 1)));
  for (let j = 0; j < p.nTof; j++) tofs.push(p.tofFrom + (p.tofTo - p.tofFrom) * (p.nTof === 1 ? 0 : j / (p.nTof - 1)));
  const N = p.nDep * p.nTof;
  const dv1 = new Float64Array(N).fill(NaN), vinf = new Float64Array(N).fill(NaN), capture = new Float64Array(N).fill(NaN);
  const T = p.body ?? { mu: GM_MOON, R: R_MOON }, mu = p.mu ?? GM_EARTH;
  const rp = T.R + p.captureAlt, vc = Math.sqrt(T.mu / rp);
  let best: PorkchopGrid['best'] = null;
  for (let i = 0; i < p.nDep; i++) {
    const c = p.craft(deps[i]!);
    if (!c) continue;
    const href = p.href ?? { x: c.r.y * c.v.z - c.r.z * c.v.y, y: c.r.z * c.v.x - c.r.x * c.v.z, z: c.r.x * c.v.y - c.r.y * c.v.x };
    for (let j = 0; j < p.nTof; j++) {
      const tArr = deps[i]! + tofs[j]! * 1000;
      const m = p.moon(tArr);
      const sol = lambertAlong(c.r, m.r, tofs[j]!, mu, href);
      if (!sol) continue;
      const k = i * p.nTof + j;
      const d1 = norm(sub(sol.v1, c.v)) * 1000;
      const vi = norm(sub(sol.v2, m.v));
      const cap = (Math.sqrt(vi * vi + 2 * T.mu / rp) - vc) * 1000;
      dv1[k] = d1; vinf[k] = vi; capture[k] = cap;
      const total = d1 + cap;
      if (!best || total < best.total) best = { i, j, total };
    }
  }
  return { deps, tofs, dv1, vinf, capture, best };
}

/* ---- between two bodies that go round one parent (the Earth and Mars, about the Sun) ------------------------------------------
   For each departure date and time of flight, the Lambert transfer about the parent from where the one body is to where the other
   will be, and what it costs: C3, the square of the excess speed the departure must give over the departure body's escape; the
   burn that gives it from a circular parking orbit there, √(v∞² + 2μ/r) − √(μ/r); the excess speed at which the craft meets the
   arrival body; and the burn that captures it there into a circular orbit, by the same formula. The departure date is when the
   transfer leaves the departure body's centre: the craft leaves its sphere a few days after the burn, and the aiming at the
   arrival body (target.ts, aimAt) takes up the difference. */

export interface TransferInput {
  /** the departure and the arrival body about their common parent at an instant (km, km/s, the parent's axes) */
  from: (ms: number) => State;
  to: (ms: number) => State;
  /** the parent's GM, km³/s² */
  mu: number;
  depFrom: number;
  depTo: number;
  nDep: number;
  /** time of flight window, s, and how many */
  tofFrom: number;
  tofTo: number;
  nTof: number;
  /** the circular parking orbit about the departure body and the capture orbit about the arrival body: radius, km, and the body's GM */
  park: { r: number; mu: number };
  capture: { r: number; mu: number };
  /** the sense of motion to keep: the departure body's own about the parent, unless given */
  href?: Vec3;
}

export interface TransferGrid {
  deps: number[];
  tofs: number[];
  /** row-major, departure × time of flight: km²/s², km/s, m/s, m/s; NaN where Lambert has no solution */
  c3: Float64Array;
  vinf: Float64Array;
  dv1: Float64Array;
  capture: Float64Array;
  /** the cheapest cell by departure burn plus capture, and the least C3 */
  best: { i: number; j: number; total: number } | null;
  leastC3: { i: number; j: number; c3: number } | null;
}

/** One transfer of the grid: the Lambert solution about the parent, and the excess velocities at the two ends (km/s, the parent's
 *  axes), the departure's out of the departure body and the arrival's into the arrival body. */
export function transferAt(from: (ms: number) => State, to: (ms: number) => State, mu: number, dep: number, tof: number, href?: Vec3):
  { v1: Vec3; v2: Vec3; out: Vec3; into: Vec3 } | null {
  const a = from(dep), b = to(dep + tof * 1000);
  const sol = lambertAlong(a.r, b.r, tof, mu, href ?? cross(a.r, a.v));
  return sol ? { v1: sol.v1, v2: sol.v2, out: sub(sol.v1, a.v), into: sub(sol.v2, b.v) } : null;
}

export function transferPorkchop(p: TransferInput): TransferGrid {
  const deps: number[] = [], tofs: number[] = [];
  for (let i = 0; i < p.nDep; i++) deps.push(p.depFrom + (p.depTo - p.depFrom) * (p.nDep === 1 ? 0 : i / (p.nDep - 1)));
  for (let j = 0; j < p.nTof; j++) tofs.push(p.tofFrom + (p.tofTo - p.tofFrom) * (p.nTof === 1 ? 0 : j / (p.nTof - 1)));
  const N = p.nDep * p.nTof;
  const c3 = new Float64Array(N).fill(NaN), vinf = new Float64Array(N).fill(NaN), dv1 = new Float64Array(N).fill(NaN), capture = new Float64Array(N).fill(NaN);
  const vPark = Math.sqrt(p.park.mu / p.park.r), vCap = Math.sqrt(p.capture.mu / p.capture.r);
  let best: TransferGrid['best'] = null, leastC3: TransferGrid['leastC3'] = null;
  for (let i = 0; i < p.nDep; i++) {
    const a = p.from(deps[i]!), href = p.href ?? cross(a.r, a.v);
    for (let j = 0; j < p.nTof; j++) {
      const b = p.to(deps[i]! + tofs[j]! * 1000);
      const sol = lambertAlong(a.r, b.r, tofs[j]!, p.mu, href);
      if (!sol) continue;
      const k = i * p.nTof + j, w1 = norm(sub(sol.v1, a.v)), w2 = norm(sub(sol.v2, b.v));
      c3[k] = w1 * w1;
      vinf[k] = w2;
      dv1[k] = (Math.sqrt(w1 * w1 + 2 * p.park.mu / p.park.r) - vPark) * 1000;
      capture[k] = (Math.sqrt(w2 * w2 + 2 * p.capture.mu / p.capture.r) - vCap) * 1000;
      const total = dv1[k]! + capture[k]!;
      if (!best || total < best.total) best = { i, j, total };
      if (!leastC3 || c3[k]! < leastC3.c3) leastC3 = { i, j, c3: c3[k]! };
    }
  }
  return { deps, tofs, c3, vinf, dv1, capture, best, leastC3 };
}
