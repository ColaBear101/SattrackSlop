/* The porkchop plot of a trip to the Moon: for each departure instant along the craft's orbit and each time of flight,
   the Lambert transfer from where the craft is to where the Moon will be, and what it costs: the departure burn, the
   speed at which the craft meets the Moon (v∞), and the burn that would capture it there into a circular orbit at a
   chosen height. Aiming at the Moon's centre is the usual first guess (the craft would hit it); the trip is then aimed at
   a periselene by refinement (target.ts) under patched conics.

   Pure, so the page runs it in a Web Worker; a grid of 120 × 60 is 7,200 Lambert solutions, about 40 ms. */
import type { State, Vec3 } from '../types';
import { GM_EARTH, GM_MOON, R_MOON } from './bodies';
import { lambertAlong } from './lambert';
import type { MoonEphemeris } from './ephem';
import { norm, sub } from './vec';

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
  const rp = R_MOON + p.captureAlt, vc = Math.sqrt(GM_MOON / rp);
  let best: PorkchopGrid['best'] = null;
  for (let i = 0; i < p.nDep; i++) {
    const c = p.craft(deps[i]!);
    if (!c) continue;
    const href = p.href ?? { x: c.r.y * c.v.z - c.r.z * c.v.y, y: c.r.z * c.v.x - c.r.x * c.v.z, z: c.r.x * c.v.y - c.r.y * c.v.x };
    for (let j = 0; j < p.nTof; j++) {
      const tArr = deps[i]! + tofs[j]! * 1000;
      const m = p.moon(tArr);
      const sol = lambertAlong(c.r, m.r, tofs[j]!, GM_EARTH, href);
      if (!sol) continue;
      const k = i * p.nTof + j;
      const d1 = norm(sub(sol.v1, c.v)) * 1000;
      const vi = norm(sub(sol.v2, m.v));
      const cap = (Math.sqrt(vi * vi + 2 * GM_MOON / rp) - vc) * 1000;
      dv1[k] = d1; vinf[k] = vi; capture[k] = cap;
      const total = d1 + cap;
      if (!best || total < best.total) best = { i, j, total };
    }
  }
  return { deps, tofs, dv1, vinf, capture, best };
}
