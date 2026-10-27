/* Mode B: the reader drags the orbit they want, and this works out the burns that get there from the orbit the craft
   is on, about the same body. The target is an orbit, not a place on it (any arrival point will do: an orbit transfer,
   not a rendezvous).

   Several candidates are worked out and the cheapest kept, the others shown beside it:
   - apse to apse (the Hohmann family): one burn at an apse of the present orbit sets the opposite apse; a second, there,
     sets the other. All four pairings of the present orbit's apses with the target's are tried; a shared apse makes it
     one burn. Only when the two orbits share a plane and an apse line (or one is circular).
   - bi-elliptic: out to a far apoapsis rb and back down, cheaper than Hohmann between circles whose radii differ by more
     than 11.94 times (for an rb at infinity; 15.58 for any rb), at the price of time. The two ratios are the roots of
     cubics (Hohmann's own analysis, see e.g. Vallado §6.3) and are computed below, never typed.
   - a plane change merged into the burns: for circles, the transfer's apse line is laid on the line where the planes
     cross, and the turn is shared between the two burns in the proportion that makes their sum least (the burn at the
     larger radius, where the craft is slower, takes most of it).
   - bi-elliptic with the turn at the far apoapsis: for a large plane change, going high to turn slowly can beat turning
     where the craft is fast.
   - a Lambert-optimised two-impulse transfer: from any point of the present orbit, in any time, to any point of the
     target, the least Δv1 + Δv2 found by a grid of Lambert solutions refined by Nelder–Mead. It covers what the closed
     forms cannot (an eccentric target with its own apse line, a tilted ellipse).
   Every candidate is returned as nodes (instants and P/N/R components) and checked by flying it: the final orbit's
   elements against the target's. */
import type { State, Vec3 } from '../types';
import { elements, stateAt, stateFromElements, timeBetween, nuOfDirection, type Elements } from './conic';
import { propagate } from './uv';
import { dvComponents, nodeFrame, applyDv, dvMag, type Dv } from './node';
import { lambertAlong } from './lambert';
import { cross, dot, norm, rotate, sub, unit, wrap2pi, TWO_PI } from './vec';

export interface TargetOrbit {
  /** km from the body's centre */
  rp: number;
  ra: number;
  /** radians */
  i: number;
  raan: number;
  argp: number;
}

export interface Burn { t: number; dv: Dv }

export type Method = 'one-burn' | 'hohmann' | 'bielliptic' | 'plane-merged' | 'bielliptic-plane' | 'lambert';

export interface Candidate {
  method: Method;
  burns: Burn[];
  /** m/s */
  total: number;
  /** ms from the first burn to the last */
  duration: number;
  /** how far the flown result is from the target: km in the apsides, radians in the plane and apse line */
  miss: { rp: number; ra: number; plane: number; apse: number };
}

export interface TransferResult {
  best: Candidate | null;
  candidates: Candidate[];
}

/* ---- the bi-elliptic thresholds, computed (never typed) ---------------------------------------------------- */
/** the real root above 1 of a monic cubic x³ + b x² + c x + d, by bisection then Newton */
function cubicRoot(b: number, c: number, d: number, lo: number, hi: number): number {
  const f = (x: number) => ((x + b) * x + c) * x + d;
  for (let k = 0; k < 200; k++) { const m = (lo + hi) / 2; if (f(lo) * f(m) <= 0) hi = m; else lo = m; }
  let x = (lo + hi) / 2;
  for (let k = 0; k < 5; k++) x -= f(x) / ((3 * x + 2 * b) * x + c);
  return x;
}
/** Above this ratio of radii a bi-elliptic transfer through an infinitely far apoapsis beats Hohmann:
 *  the root of x³ − (7 + 4√2)x² + (3 + 4√2)x − 1. About 11.94. */
export const RATIO_BIPARABOLIC = cubicRoot(-(7 + 4 * Math.SQRT2), 3 + 4 * Math.SQRT2, -1, 2, 30);
/** Above this ratio a bi-elliptic transfer through any apoapsis beyond the target beats Hohmann:
 *  the root of x³ − 15x² − 9x − 1. About 15.58. */
export const RATIO_ANY = cubicRoot(-15, -9, -1, 2, 30);

/* ---- closed forms ---------------------------------------------------------------------------------------- */
const vv = (mu: number, r: number, a: number) => Math.sqrt(mu * (2 / r - 1 / a));
/** Δv (km/s) of a two-burn Hohmann transfer between circles */
export function hohmannDv(mu: number, r1: number, r2: number): { dv1: number; dv2: number; tof: number } {
  const at = (r1 + r2) / 2;
  return { dv1: Math.abs(vv(mu, r1, at) - Math.sqrt(mu / r1)), dv2: Math.abs(Math.sqrt(mu / r2) - vv(mu, r2, at)), tof: Math.PI * Math.sqrt(at ** 3 / mu) };
}
/** Δv (km/s) of a bi-elliptic transfer between circles through apoapsis rb */
export function biellipticDv(mu: number, r1: number, r2: number, rb: number): { dv: number; tof: number } {
  const a1 = (r1 + rb) / 2, a2 = (r2 + rb) / 2;
  const d1 = Math.abs(vv(mu, r1, a1) - Math.sqrt(mu / r1));
  const d2 = Math.abs(vv(mu, rb, a2) - vv(mu, rb, a1));
  const d3 = Math.abs(vv(mu, r2, a2) - Math.sqrt(mu / r2));
  return { dv: d1 + d2 + d3, tof: Math.PI * (Math.sqrt(a1 ** 3 / mu) + Math.sqrt(a2 ** 3 / mu)) };
}
/** √(v1² + v2² − 2v1v2·cos θ), written so it keeps its digits as θ → 0 */
export const combinedDv = (v1: number, v2: number, theta: number): number => {
  const s = Math.sin(theta / 2);
  return Math.sqrt((v1 - v2) ** 2 + 4 * v1 * v2 * s * s);
};
/** The share α of a plane change θ given at the first of two burns (the rest at the second) that makes the sum least.
 *  The sum is not always convex in α (between two burns at one radius it is concave, and the whole turn belongs to one
 *  burn), so it is scanned at 1/200 steps, the ends included, and the best sample refined by golden section. */
export function splitPlane(vA: number, vtA: number, vtB: number, vB: number, theta: number): number {
  const f = (a: number) => combinedDv(vA, vtA, a * theta) + combinedDv(vtB, vB, (1 - a) * theta);
  let bi = 0, bf = f(0);
  for (let k = 1; k <= 200; k++) { const v = f(k / 200); if (v < bf) { bf = v; bi = k; } }
  let a = Math.max(0, (bi - 1) / 200), b = Math.min(1, (bi + 1) / 200);
  const g = (Math.sqrt(5) - 1) / 2;
  let x1 = b - g * (b - a), x2 = a + g * (b - a), f1 = f(x1), f2 = f(x2);
  for (let k = 0; k < 100 && b - a > 1e-14; k++) {
    if (f1 < f2) { b = x2; x2 = x1; f2 = f1; x1 = b - g * (b - a); f1 = f(x1); }
    else { a = x1; x1 = x2; f1 = f2; x2 = a + g * (b - a); f2 = f(x2); }
  }
  const m = (a + b) / 2;
  /* an end of [0, 1] can be the minimum: keep whichever of the ends and the refined point is least */
  return [0, 1, m].reduce((p, q) => f(q) < f(p) ? q : p, m);
}

/* ---- flying and checking a candidate ----------------------------------------------------------------------- */
function flyBurns(s0: State, t0: number, mu: number, burns: Burn[]): State {
  let s = s0, t = t0;
  for (const b of burns) {
    s = propagate(s, (b.t - t) / 1000, mu)!;
    s = applyDv(s, b.dv);
    t = b.t;
  }
  return s;
}
function targetNormal(T: TargetOrbit): Vec3 {
  return { x: Math.sin(T.raan) * Math.sin(T.i), y: -Math.cos(T.raan) * Math.sin(T.i), z: Math.cos(T.i) };
}
function targetPeri(T: TargetOrbit): Vec3 {
  const st = stateFromElements({ rp: T.rp, ra: T.ra, i: T.i, raan: T.raan, argp: T.argp, nu: 0 }, 1);
  return unit(st.r);
}
/** how far an orbit (a state on it, about a body of parameter mu) is from the target: km in the apsides, radians in the plane and
 *  the apse line (none for a circle) */
export function missOf(final: State, mu: number, T: TargetOrbit) {
  const el = elements(final, mu);
  const n = targetNormal(T), h = unit(el.h);
  const plane = Math.atan2(norm(cross(h, n)), dot(h, n));
  const circular = Math.abs(T.ra - T.rp) < 1e-9 * T.ra;
  const apse = circular || el.e === 0 ? 0 : Math.atan2(norm(cross(el.P, targetPeri(T))), dot(el.P, targetPeri(T)));
  return { rp: Math.abs(el.rp - T.rp), ra: Math.abs(el.ra - T.ra), plane, apse };
}
function finish(method: Method, s0: State, t0: number, mu: number, T: TargetOrbit, all: Burn[]): Candidate {
  /* a burn of under a micrometre a second is no burn (a turn shared with nothing, a Hohmann between equal circles) */
  const burns = all.filter(b => dvMag(b.dv) > 1e-6);
  const final = flyBurns(s0, t0, mu, all);
  const total = burns.reduce((a, b) => a + dvMag(b.dv), 0);
  return { method, burns, total, duration: burns.length ? burns[burns.length - 1]!.t - burns[0]!.t : 0, miss: missOf(final, mu, T) };
}
/** a burn that turns the velocity at state `s` into `vNew` */
const burnTo = (s: State, t: number, vNew: Vec3): Burn => ({ t, dv: dvComponents(nodeFrame(s), sub(vNew, s.v)) });

/* ---- candidates -------------------------------------------------------------------------------------------- */

/** Apse-to-apse transfers, when the planes agree and the apse lines line up (or a circle is involved). */
function apseToApse(s0: State, t0: number, el: Elements, mu: number, T: TargetOrbit): Candidate[] {
  const out: Candidate[] = [];
  const circT = Math.abs(T.ra - T.rp) < 1e-9 * T.ra;
  const pT = targetPeri(T);
  for (const at of ['peri', 'apo'] as const) {
    if (at === 'apo' && !(el.e < 1)) continue;
    const nuA = at === 'peri' ? 0 : Math.PI;
    const dt = timeBetween(el, el.nu, nuA);
    if (!isFinite(dt)) continue;
    const tA = t0 + dt * 1000;
    const sA = propagate(s0, dt, mu)!;
    const rA = norm(sA.r);
    const dirA = unit(sA.r);
    /* the target's apse that lies along dirA (its periapsis direction, or the opposite), and the far one */
    for (const near of ['rp', 'ra'] as const) {
      const rNear = T[near], rFar = near === 'rp' ? T.ra : T.rp;
      const nearDir = near === 'rp' ? pT : { x: -pT.x, y: -pT.y, z: -pT.z };
      /* the final orbit has its `near` apse at the point opposite A (two burns) or at A itself (one burn) */
      const aligned = circT || norm(sub(nearDir, { x: -dirA.x, y: -dirA.y, z: -dirA.z })) < 1e-6;
      const alignedHere = circT || norm(sub(nearDir, dirA)) < 1e-6;
      if (Math.abs(rA - rNear) < 1e-6 && alignedHere) {
        /* one burn at A: A is already the target's `near` apse; set the opposite apse to rFar */
        const v = Math.sqrt(mu * (2 / rA - 2 / (rA + rFar)));
        out.push(finish('one-burn', s0, t0, mu, T, [{ t: tA, dv: { p: (v - norm(sA.v)) * 1000, n: 0, r: 0 } }]));
        continue;
      }
      if (!aligned) continue;
      /* two burns: at A set the opposite apse to rNear; there, set the other apse to rFar */
      const v1 = Math.sqrt(mu * (2 / rA - 2 / (rA + rNear)));
      const b1: Burn = { t: tA, dv: { p: (v1 - norm(sA.v)) * 1000, n: 0, r: 0 } };
      const half = Math.PI * Math.sqrt(((rA + rNear) / 2) ** 3 / mu);
      const sB = propagate(applyDv(sA, b1.dv), half, mu)!;
      const rB = norm(sB.r);
      const v2 = Math.sqrt(mu * (2 / rB - 2 / (rB + rFar)));
      const b2: Burn = { t: tA + half * 1000, dv: { p: (v2 - norm(sB.v)) * 1000, n: 0, r: 0 } };
      out.push(finish('hohmann', s0, t0, mu, T, [b1, b2]));
    }
  }
  return out;
}

/** For circles about a common centre: Hohmann with the plane change merged (split optimally), and bi-elliptic, with or
 *  without the turn at the far apoapsis. */
function circleCandidates(s0: State, t0: number, el: Elements, mu: number, T: TargetOrbit, rbMax: number): Candidate[] {
  const out: Candidate[] = [];
  if (!(el.e < 1e-6) || Math.abs(T.ra - T.rp) > 1e-9 * T.ra) return out;
  const r1 = el.p, r2 = T.rp;
  const n2 = targetNormal(T), h1 = unit(el.h);
  const theta = Math.atan2(norm(cross(h1, n2)), dot(h1, n2));
  /* where to start: where the planes cross; if they are one plane, here and now */
  const crossing = norm(cross(h1, n2)) > 1e-12;
  const line = crossing ? unit(cross(n2, h1)) : unit(s0.r);
  for (const sign of [1, -1]) {
    const dir = { x: line.x * sign, y: line.y * sign, z: line.z * sign };
    const dt = crossing ? timeBetween(el, el.nu, nuOfDirection(el, dir)) : 0;
    const tA = t0 + dt * 1000;
    const sA = propagate(s0, dt, mu)!;
    /* Hohmann with the plane change shared between its two burns */
    const at = (r1 + r2) / 2, vt1 = vv(mu, r1, at), vt2 = vv(mu, r2, at), vc1 = Math.sqrt(mu / r1), vc2 = Math.sqrt(mu / r2);
    const alpha = theta > 1e-12 ? splitPlane(vc1, vt1, vt2, vc2, theta) : 0;
    {
      const rh = unit(sA.r);
      /* burn 1: speed to vt1, plane turned by alpha·θ towards the target, about the radius */
      const turn1 = turnToward(sA, rh, alpha * theta, n2);
      const v1 = { x: turn1.x * vt1, y: turn1.y * vt1, z: turn1.z * vt1 };
      const b1 = burnTo(sA, tA, v1);
      const half = Math.PI * Math.sqrt(at ** 3 / mu);
      const sB = propagate({ r: sA.r, v: v1 }, half, mu)!;
      const turn2 = turnToward(sB, unit(sB.r), (1 - alpha) * theta, n2);
      const b2 = burnTo(sB, tA + half * 1000, { x: turn2.x * vc2, y: turn2.y * vc2, z: turn2.z * vc2 });
      out.push(finish(theta > 1e-9 ? 'plane-merged' : 'hohmann', s0, t0, mu, T, [b1, b2]));
    }
    /* bi-elliptic through rb, the plane change made at rb (where the craft is slowest), rb chosen by golden section */
    const lo = Math.max(r1, r2) * 1.0001, hi = Math.max(lo * 1.0001, rbMax);
    if (hi > lo) {
      const cost = (rb: number) => {
        const a1 = (r1 + rb) / 2, a2 = (r2 + rb) / 2;
        return Math.abs(vv(mu, r1, a1) - vc1) + combinedDv(vv(mu, rb, a1), vv(mu, rb, a2), theta) + Math.abs(vv(mu, r2, a2) - vc2);
      };
      const g = (Math.sqrt(5) - 1) / 2;
      let a = lo, b = hi, x1 = b - g * (b - a), x2 = a + g * (b - a), f1 = cost(x1), f2 = cost(x2);
      for (let k = 0; k < 200 && b - a > 1e-6 * b; k++) {
        if (f1 < f2) { b = x2; x2 = x1; f2 = f1; x1 = b - g * (b - a); f1 = cost(x1); }
        else { a = x1; x1 = x2; f1 = f2; x2 = a + g * (b - a); f2 = cost(x2); }
      }
      const rb = (a + b) / 2;
      const a1 = (r1 + rb) / 2, a2 = (r2 + rb) / 2;
      const b1 = { t: tA, dv: { p: (vv(mu, r1, a1) - norm(sA.v)) * 1000, n: 0, r: 0 } };
      const half1 = Math.PI * Math.sqrt(a1 ** 3 / mu);
      const sB = propagate(applyDv(sA, b1.dv), half1, mu)!;
      const turnB = turnToward(sB, unit(sB.r), theta, n2);
      const vB = vv(mu, rb, a2);
      const b2 = burnTo(sB, tA + half1 * 1000, { x: turnB.x * vB, y: turnB.y * vB, z: turnB.z * vB });
      const half2 = Math.PI * Math.sqrt(a2 ** 3 / mu);
      const sC = propagate({ r: sB.r, v: { x: turnB.x * vB, y: turnB.y * vB, z: turnB.z * vB } }, half2, mu)!;
      const b3 = { t: b2.t + half2 * 1000, dv: { p: (vc2 - norm(sC.v)) * 1000, n: 0, r: 0 } };
      out.push(finish(theta > 1e-9 ? 'bielliptic-plane' : 'bielliptic', s0, t0, mu, T, [b1, b2, b3]));
    }
    if (theta <= 1e-12) break;                // one plane: both directions are the same point
  }
  return out;
}

/** The unit velocity direction at state s, turned about axis k by the angle that moves the plane `t` radians toward the
 *  plane of normal n (of the two senses, the one that brings the angular momentum nearer n). */
function turnToward(s: State, k: Vec3, t: number, n: Vec3): Vec3 {
  const vh = unit(s.v);
  if (t === 0) return vh;
  const a = rotate(vh, k, t), b = rotate(vh, k, -t);
  const da = dot(unit(cross(s.r, a)), n), db = dot(unit(cross(s.r, b)), n);
  return da >= db ? a : b;
}

/** The least two-impulse transfer by Lambert: departure over one period of the present orbit (or `window` ms of an open
 *  one), arrival anywhere on the target, time of flight from a tenth of to one and a half times the mean period. */
export function lambertTransfer(s0: State, t0: number, mu: number, T: TargetOrbit, window?: number): Candidate | null {
  const el = elements(s0, mu);
  const P1 = el.e < 1 ? el.period : (window ?? 86400e3) / 1000;
  const aT = (T.rp + T.ra) / 2;
  const aMean = el.e < 1 ? (el.a + aT) / 2 : aT;
  const Pm = TWO_PI * Math.sqrt(aMean ** 3 / mu);
  const tgt: Elements = elements(stateFromElements({ rp: T.rp, ra: T.ra, i: T.i, raan: T.raan, argp: T.argp, nu: 0 }, mu), mu);
  const h1 = el.h;
  /* x = [departure, fraction of P1; arrival anomaly, fraction of 2π; time of flight, fraction of Pm] */
  const cost = (x: number[]): number => {
    const f1 = x[0]!, f2 = x[1]!, f3 = x[2]!;
    if (f1 < 0 || f1 > 1 || f3 < 0.05 || f3 > 1.6) return Infinity;
    const dt1 = f1 * P1, tof = f3 * Pm;
    const sA = propagate(s0, dt1, mu);
    if (!sA) return Infinity;
    const sT = stateAt(tgt, wrap2pi(f2 * TWO_PI));
    const sol = lambertAlong(sA.r, sT.r, tof, mu, h1);
    if (!sol) return Infinity;
    return norm(sub(sol.v1, sA.v)) + norm(sub(sT.v, sol.v2));
  };
  /* a grid, then Nelder–Mead from the best few */
  const pts: { x: number[]; f: number }[] = [];
  for (let a = 0; a < 12; a++) for (let b = 0; b < 12; b++) for (let c = 0; c < 6; c++) {
    const x = [(a + 0.5) / 12, (b + 0.5) / 12, 0.1 + 1.45 * (c + 0.5) / 6];
    pts.push({ x, f: cost(x) });
  }
  pts.sort((p, q) => p.f - q.f);
  let best: { x: number[]; f: number } | null = null;
  for (const p of pts.slice(0, 6)) {
    if (!isFinite(p.f)) continue;
    const r = nelderMead(cost, p.x, [0.04, 0.04, 0.08], 400);
    if (!best || r.f < best.f) best = r;
  }
  if (!best || !isFinite(best.f)) return null;
  const [f1, f2, f3] = best.x as [number, number, number];
  const tA = t0 + f1 * P1 * 1000, tof = f3 * Pm;
  const sA = propagate(s0, f1 * P1, mu)!;
  const sT = stateAt(tgt, wrap2pi(f2 * TWO_PI));
  const sol = lambertAlong(sA.r, sT.r, tof, mu, h1)!;
  const b1 = burnTo(sA, tA, sol.v1);
  const sB = { r: sT.r, v: sol.v2 };
  const b2 = burnTo(sB, tA + tof * 1000, sT.v);
  return finish('lambert', s0, t0, mu, T, [b1, b2]);
}

/** Nelder–Mead downhill simplex (the standard coefficients 1, 2, ½, ½). */
function nelderMead(f: (x: number[]) => number, x0: number[], step: number[], maxEval: number): { x: number[]; f: number } {
  const n = x0.length;
  let S = [x0, ...x0.map((_, i) => x0.map((v, j) => j === i ? v + step[i]! : v))].map(x => ({ x, f: f(x) }));
  let evals = n + 1;
  while (evals < maxEval) {
    S.sort((a, b) => a.f - b.f);
    const best = S[0]!, worst = S[n]!, second = S[n - 1]!;
    if (Math.abs(worst.f - best.f) <= 1e-12 * (Math.abs(best.f) + 1e-12)) break;
    const c = x0.map((_, j) => S.slice(0, n).reduce((a, p) => a + p.x[j]!, 0) / n);
    const at = (t: number) => c.map((v, j) => v + t * (worst.x[j]! - v));
    const xr = at(-1), fr = f(xr); evals++;
    if (fr < best.f) {
      const xe = at(-2), fe = f(xe); evals++;
      S[n] = fe < fr ? { x: xe, f: fe } : { x: xr, f: fr };
    } else if (fr < second.f) S[n] = { x: xr, f: fr };
    else {
      const xc = fr < worst.f ? at(-0.5) : at(0.5), fc = f(xc); evals++;
      if (fc < Math.min(fr, worst.f)) S[n] = { x: xc, f: fc };
      else { S = S.map((p, i) => i === 0 ? p : (() => { const x = p.x.map((v, j) => best.x[j]! + 0.5 * (v - best.x[j]!)); return { x, f: f(x) }; })()); evals += n; }
    }
  }
  S.sort((a, b) => a.f - b.f);
  return S[0]!;
}

/** Every candidate from the craft's state (s0 at t0, about a body of parameter mu) to the target, cheapest first.
 *  `rbMax` bounds a bi-elliptic apoapsis (inside the body's sphere of influence). */
export function planTransfer(s0: State, t0: number, mu: number, T: TargetOrbit, rbMax: number): TransferResult {
  const el = elements(s0, mu);
  const n2 = targetNormal(T), h1 = unit(el.h);
  const coplanar = Math.atan2(norm(cross(h1, n2)), dot(h1, n2)) < 1e-9;
  const cands: Candidate[] = [];
  if (coplanar) cands.push(...apseToApse(s0, t0, el, mu, T));
  cands.push(...circleCandidates(s0, t0, el, mu, T, rbMax));
  const lam = lambertTransfer(s0, t0, mu, T);
  if (lam) cands.push(lam);
  /* keep only what actually arrives: within 1 km in the apsides and a hundredth of a degree in the plane and apse line */
  const ok = cands.filter(c => c.miss.rp < 1 && c.miss.ra < 1 && c.miss.plane < 1.75e-4 && c.miss.apse < 1.75e-4);
  ok.sort((a, b) => a.total - b.total);
  return { best: ok[0] ?? null, candidates: ok };
}
