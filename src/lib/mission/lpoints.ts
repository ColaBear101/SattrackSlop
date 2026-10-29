/* The five Lagrange points of a pair of bodies, a body and one that goes round it: the points where, in the frame turning with the
   pair, the two pulls and the frame's own turning cancel, so a craft left there at rest stays (for a while). They are the circular
   restricted three-body problem's, set at the pair's separation and in its orbit's plane at an instant, as the Moon page set the
   Earth and Moon's (lunar.ts, lagrange(), which this is for any pair: for those two it gives the same numbers to the bit, which
   tests/mission/lpoints.test.ts holds). The three on the line through the pair are lunar.ts's own roots (Lunar.collinear: bisection
   to adjacent doubles, then Newton's polish), on the pair's mass ratio; L4 and L5 make equilateral triangles with the pair, L4 ahead.

   A real orbit is not a circle and a real pair is not alone, so the points breathe with the separation (the Moon's L1 moves 42,600 km
   in a month) and the Sun spoils the Moon's L4 and L5: the first approximation, not the truth, as the Moon page always said.

   Also here: how each point holds a craft (the linearised problem's growth rate), the pairs a sky holds, and the plan as seen in the
   frame turning with one of them. Pure. */
import type { State, Vec3 } from '../types';
import { craftIn, type Trajectory } from './patched';
import type { Sky } from './sky';
import { lunar } from './ephem';
import { j2000ToModMatrix, rotate3T } from './frames';
import { elements, timeBetween, timeFromPeri, type Elements } from './conic';
import { add, cross, dot, scale, unit, wrap2pi, TWO_PI } from './vec';

export const L_NAMES = ['L1', 'L2', 'L3', 'L4', 'L5'] as const;
export type LName = typeof L_NAMES[number];

/** Routh's limit on the mass ratio: below it the two triangular points hold a craft (in the linearised problem, the pair alone) */
export const ROUTH = (1 - Math.sqrt(23 / 27)) / 2;

/** The frame turning with a pair at an instant, from the secondary's state about the primary: er toward the secondary, h along the
 *  pair's angular momentum, et = h × er along the secondary's motion, so +et is ahead of it (lunar.ts's). */
export interface PairFrame { er: Vec3; et: Vec3; h: Vec3 }
export function frameOf(s: State): PairFrame {
  const er = unit(s.r), h = unit(cross(s.r, s.v));
  return { er, et: cross(h, er), h };
}

export interface LPoints extends PairFrame {
  /** the mass ratio, the secondary's GM over the pair's */
  mu: number;
  /** the separation, km */
  R: number;
  /** the pair's mean motion at that separation, rad/s: the frame's turning rate in the circular problem */
  n: number;
  /** each point about the primary's centre, km, in the primary's axes */
  at: Record<LName, Vec3>;
  /** the secondary and the barycentre, the same way */
  second: Vec3;
  bary: Vec3;
  /** km from the primary's centre, and from the secondary's */
  d: Record<LName, number>;
  fromSecond: Record<LName, number>;
  /** each point's place along the line through the pair, in separations from the barycentre (L4 and L5: their foot on it) */
  xi: Record<LName, number>;
}

/** The five points of a pair whose secondary is at state s about the primary (km and km/s, in the primary's axes), from the two GMs. */
export function lagrangeOf(s: State, gm1: number, gm2: number): LPoints {
  const gm = gm1 + gm2, mu = gm2 / gm;
  const R = Math.hypot(s.r.x, s.r.y, s.r.z);
  const { er, et, h } = frameOf(s);
  const rt = lunar.collinear(mu);
  /* barycentre units into signed distances from the primary's centre, which sits at −μ */
  const dL1 = (rt.L1 + mu) * R, dL2 = (rt.L2 + mu) * R, dL3 = (rt.L3 + mu) * R;
  const S3 = Math.sqrt(3) / 2;
  return {
    mu, R, n: Math.sqrt(gm / (R * R * R)),
    at: {
      L1: scale(er, dL1), L2: scale(er, dL2), L3: scale(er, dL3),
      L4: add(scale(er, 0.5 * R), scale(et, S3 * R)), L5: add(scale(er, 0.5 * R), scale(et, -S3 * R))
    },
    second: { x: s.r.x, y: s.r.y, z: s.r.z }, bary: scale(er, mu * R),
    d: { L1: Math.abs(dL1), L2: Math.abs(dL2), L3: Math.abs(dL3), L4: R, L5: R },
    fromSecond: { L1: R - dL1, L2: dL2 - R, L3: R - dL3, L4: R, L5: R },
    xi: { L1: rt.L1, L2: rt.L2, L3: rt.L3, L4: 0.5 - mu, L5: 0.5 - mu },
    er, et, h
  };
}

/** How a point holds a craft left at rest there, in the linearised problem. The three on the line are saddles, from which a small
 *  offset grows by e in `efold` seconds at the pair's mean motion now (λ⁴ + (2 − c)λ² + (1 + c − 2c²) = 0, c the pulls' gradient
 *  there); the two triangular ones hold it below Routh's limit and lose it above, at the growing root of λ⁴ + λ² + 27μ(1 − μ)/4 = 0. */
export function stabilityOf(lp: LPoints, k: LName): { kind: 'saddle' | 'stable' | 'unstable'; efold: number } {
  const mu = lp.mu;
  if (k === 'L4' || k === 'L5') {
    const q = 27 * mu * (1 - mu);
    if (q <= 1) return { kind: 'stable', efold: Infinity };
    /* λ² = (−1 ± i√(q − 1))/2, so the growing root's real part is √(√q − 1)/2 */
    return { kind: 'unstable', efold: 1 / (Math.sqrt(Math.sqrt(q) - 1) / 2 * lp.n) };
  }
  const x = lp.xi[k], a = Math.abs(x + mu), b = Math.abs(x - 1 + mu);
  const c = (1 - mu) / (a * a * a) + mu / (b * b * b);
  const lam = Math.sqrt((c - 2 + Math.sqrt(9 * c * c - 8 * c)) / 2);
  return { kind: 'saddle', efold: 1 / (lam * lp.n) };
}

/** A pair of bodies: one, and a body of the sky that goes round it. */
export interface Pair { primary: string; secondary: string }
export const pairKey = (p: Pair): string => p.primary + '/' + p.secondary;

/** The pairs a sky holds: each body but the root with the one it goes round, in the sky's order (a body of no known mass has none). */
export function pairsIn(sky: Sky<string>): Pair[] {
  return Object.values(sky.bodies).filter(b => b.parent !== null && b.mu > 0).map(b => ({ primary: b.parent!, secondary: b.id }));
}

const ZERO: Vec3 = Object.freeze({ x: 0, y: 0, z: 0 });

/** The pair at an instant, as the circular problem takes it: the secondary with whatever goes round it (the Earth and its Moon about
 *  the Sun, Jupiter and its moons) as one body at their barycentre with their GM, about the primary's centre (km and km/s, in the
 *  primary's axes); the primary alone, with its own GM. */
export function pairState(sky: Sky<string>, p: Pair, ms: number): { s: State; gm1: number; gm2: number } {
  const B = sky.bodies[p.secondary]!, s = sky.stateOf(p.secondary, ms);
  const kids = Object.values(sky.bodies).filter(b => b.parent === p.secondary);
  if (!kids.length) return { s, gm1: sky.bodies[p.primary]!.mu, gm2: B.mu };
  /* their places about the secondary are in its axes: the Earth's Moon's in the mean equator of date, turned into ICRF as the solar
     sky turns it to place the Earth (solar.ts) */
  const turn = B.frame === 'mod' && sky.bodies[p.primary]!.frame !== 'mod' ? j2000ToModMatrix(ms) : null;
  let mr = ZERO, mv = ZERO, gm = 0;
  for (const k of kids) {
    const q = sky.stateOf(k.id, ms);
    mr = add(mr, scale(turn ? rotate3T(turn, q.r) : q.r, k.mu));
    mv = add(mv, scale(turn ? rotate3T(turn, q.v) : q.v, k.mu));
    gm += k.mu;
  }
  const gm2 = B.mu + gm;
  return { s: { r: add(s.r, scale(mr, 1 / gm2)), v: add(s.v, scale(mv, 1 / gm2)) }, gm1: sky.bodies[p.primary]!.mu, gm2 };
}

/** points a turn of a closed orbit is followed by, the fewest an arc is drawn with, and the most the frame turns between two points
 *  (radians) */
const PER_TURN = 120, LEAST = 16, FRAME_STEP = 2 * Math.PI / 180;

/** an ellipse's mean anomaly at true anomaly nu, unwrapped: as many turns on as nu is, so a time taken from it never jumps a period */
function meanOf(el: Elements, nu: number): number {
  const w = Math.floor(nu / TWO_PI), f = nu - TWO_PI * w, e = el.e;
  const E = 2 * Math.atan2(Math.sqrt(1 - e) * Math.sin(f / 2), Math.sqrt(1 + e) * Math.cos(f / 2));
  return E - e * Math.sin(E) + TWO_PI * w;
}

/** The plan as seen in the frame turning with a pair: the craft about the primary at each instant, turned into the pair's axes then
 *  (km along er, et and h: toward the secondary, ahead of it, above the pair's plane). The instants are spread along each arc by its
 *  true anomaly, as the arcs are drawn, so a close pass is drawn as finely as its arc; and by time, two degrees of the frame's own
 *  turn apart at most, since the frame turns under the craft where the anomaly hardly moves (the way out to the Moon spends most of
 *  its days in its last few degrees, while the frame turns 13° a day). A closed orbit flown for many turns is followed through each;
 *  `budget` caps the points of the whole plan, shared out among its arcs. Each point carries its instant and the arc it is on (its
 *  index in the plan's). */
export function turningPath(tr: Trajectory<string>, p: Pair, budget = 4000): { t: number; r: Vec3; arc: number }[] {
  const segs = tr.segments;
  /* how far round each arc goes, its true anomaly at the end unwrapped by the whole turns it makes (the time it takes to its end's
     anomaly the first time, and as many periods more as its time holds), and so in turns: its points are shared out by that */
  const span = segs.map(g => {
    const D = (g.t1 - g.t0) / 1000, el = g.el;
    if (!(D > 0)) return { turns: 0, nu1: el.nu };
    const end = elements(g.s1, el.mu).nu;
    if (el.e < 1) {
      const part = wrap2pi(end - el.nu), whole = Math.max(0, Math.round((D - timeBetween(el, el.nu, end)) / el.period));
      return { turns: whole + part / TWO_PI, nu1: el.nu + TWO_PI * whole + part };
    }
    return { turns: Math.abs(end - el.nu) / TWO_PI, nu1: end };
  });
  /* the frame's turning rate: the pair's mean motion at the plan's start, and the time it takes to turn a step */
  const p0 = segs.length ? pairState(tr.sky, p, segs[0]!.t0) : null;
  const R0 = p0 ? Math.hypot(p0.s.r.x, p0.s.r.y, p0.s.r.z) : 1, step = p0 ? FRAME_STEP / Math.sqrt((p0.gm1 + p0.gm2) / (R0 * R0 * R0)) : Infinity;
  const want = span.map(x => Math.max(LEAST, Math.ceil(x.turns * PER_TURN)));
  const wantT = segs.map(g => Math.ceil((g.t1 - g.t0) / 1000 / step));
  const all = want.reduce((a, b) => a + b, 0) + wantT.reduce((a, b) => a + b, 0), cut = all > budget ? budget / all : 1;
  const counts = want.map(n => Math.max(LEAST, Math.floor(n * cut))), countsT = wantT.map(n => Math.floor(n * cut));
  /* the sky's places asked for twice at one instant (the craft's walk up the tree, then the pair's frame) are worked out once */
  const memo = new Map<string, State>();
  let memoAt = NaN;
  const sky: Sky<string> = { ...tr.sky, stateOf: (id, ms) => {
    if (ms !== memoAt) { memo.clear(); memoAt = ms; }
    let s = memo.get(id);
    if (!s) { s = tr.sky.stateOf(id, ms); memo.set(id, s); }
    return s;
  } };
  const out: { t: number; r: Vec3; arc: number }[] = [];
  const at = (t: number, arc: number) => {
    const c = craftIn(tr, t, sky, p.primary);
    if (!c) return;
    const ps = pairState(sky, p, t), f = frameOf(ps.s), r = c.at.r;
    out.push({ t, r: { x: dot(r, f.er), y: dot(r, f.et), z: dot(r, f.h) }, arc });
  };
  segs.forEach((g, i) => {
    const el = g.el, n = counts[i]!, m = countsT[i]!, nu0 = el.nu, nu1 = span[i]!.nu1, D = (g.t1 - g.t0) / 1000;
    if (!(D > 0)) return;
    const ts: number[] = [];
    /* by anomaly, up to the arc's end (not the end itself: the next arc's start, or the plan's end, below) */
    for (let k = 0; k < n - 1; k++) {
      const nu = nu0 + (nu1 - nu0) * k / (n - 1);
      const dt = el.e < 1 ? (meanOf(el, nu) - meanOf(el, nu0)) / Math.sqrt(el.mu / (el.a * el.a * el.a))
        : timeFromPeri(el, nu) - timeFromPeri(el, nu0);
      ts.push(g.t0 + Math.min(D, Math.max(0, dt)) * 1000);
    }
    /* and by time */
    for (let k = 1; k < m; k++) ts.push(g.t0 + D * 1000 * k / m);
    ts.sort((a, b) => a - b);
    ts.forEach((t, k) => { if (k === 0 || t > ts[k - 1]!) at(t, i); });
    if (i === segs.length - 1) at(g.t1, i);
  });
  return out;
}
