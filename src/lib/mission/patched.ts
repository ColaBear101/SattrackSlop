/* The trajectory as patched conics, the way Kerbal Space Program flies it: a two-body arc about one body at a time,
   handed from the Earth to the Moon where the craft enters the Moon's sphere of influence and back where it leaves,
   with the impulses of the manoeuvre nodes applied at their instants.

   Each arc runs from its start to the first of: the next node; the floor (the Earth's 120 km re-entry line, the Moon's
   surface); the edge of its body's sphere of influence (leaving the Moon's, or leaving the Earth's, where the Sun would
   take over and the planner stops); entering the Moon's sphere (Earth arcs only); the horizon asked for. The floor and
   the edge are where the arc's own radius reaches a value, so they are solved on the conic exactly. Entering the Moon's
   sphere depends on where the Moon is, so it is searched: the distance to the sphere, d(t) = |r(t) − rM(t)| − R_SOI, can
   shrink no faster than the craft's top speed on the arc plus the Moon's, so a step of d/(that bound) can never pass
   over an entry. The step is taken, and the crossing then halved down to a millisecond. With no entry, the closest
   approach to the Moon along the way is kept, as KSP marks it. */
import type { State } from '../types';
import { A_MOON, BODIES, SOI_MOON, type BodyId } from './bodies';
import { elements, timeBetween, type Elements } from './conic';
import { propagate } from './uv';
import { applyDv, type Dv } from './node';
import type { MoonEphemeris } from './ephem';
import { add, dot, norm, sub, TWO_PI } from './vec';

export interface Start {
  body: BodyId;
  /** UTC ms */
  t: number;
  /** centred on `body`, planner frame, km and km/s */
  s: State;
}

export interface PlanNode {
  t: number;
  dv: Dv;
}

export type EndKind = 'node' | 'soi-in' | 'soi-out' | 'impact' | 'reentry' | 'escape' | 'horizon' | 'limit';

export interface Segment {
  body: BodyId;
  t0: number;
  t1: number;
  /** centred on the segment's body, at t0 (after any impulse) and at t1 (before the next) */
  s0: State;
  s1: State;
  /** the conic at t0 */
  el: Elements;
  end: EndKind;
  /** the node that ends this arc (an index into the nodes as given), or null */
  node: number | null;
}

export interface Approach { t: number; d: number }

export interface Trajectory {
  segments: Segment[];
  /** the closest approach to the Moon of the Earth arcs, when none enters its sphere */
  closest: Approach | null;
  /** how many of the nodes the trajectory reached (a node after its end is not applied) */
  nodesApplied: number;
  ended: EndKind;
}

export interface PatchOptions {
  /** how far past the start to fly, ms */
  horizonMs: number;
  /** at most this many arcs (KSP's "patched conics limit") */
  maxSegments?: number;
  moon: MoonEphemeris;
}

/** the Moon is never nearer than this (its least perigee is about 356,400 km), so an orbit whose apoapsis stays below it
 *  less the sphere's radius cannot meet the sphere and is not searched */
export const MOON_NEAREST = 350000;
/** the Moon's speed about the Earth never reaches this, km/s, nor its acceleration this, km/s² (μE/356,000²) */
const MOON_VMAX = 1.2;
const MOON_ACC = 3.3e-6;
/** the least step of the search, s: the sphere is 132,000 km across, so nothing passes through it this fast */
const MIN_STEP = 30;
/** how far inside the sphere, km, a start on its edge on the way out may be put by rounding and still be on its edge (a metre:
 *  the change of centre and the radius solved on the arc leave under a millimetre) */
const EDGE = 1e-3;

/** Seconds from the state until the arc's radius crosses R going down (r falling to R) or up (r rising to R): 0 when
 *  it is already past R, Infinity when the conic never gets there. */
export function timeToRadius(el: Elements, r0: number, R: number, dir: 'down' | 'up'): number {
  if (dir === 'down') {
    if (r0 <= R) return 0;
    if (el.rp >= R) return Infinity;
  } else {
    if (r0 >= R) return 0;
    if (el.e < 1 && el.ra <= R) return Infinity;
  }
  if (!(el.e > 0)) return dir === 'down' ? 0 : Infinity;     // a circle exactly at R: the caller's check said it is not
  const c = Math.max(-1, Math.min(1, (el.p / R - 1) / el.e));
  const ns = Math.acos(c);                                    // r = R at ±ns
  if (dir === 'down') {
    if (el.e < 1) return timeBetween(el, el.nu, TWO_PI - ns);
    if (el.nu >= 0) return Infinity;                          // past periapsis on an open orbit: only going away
    return el.nu < -ns ? timeBetween(el, el.nu, -ns) : 0;
  }
  return timeBetween(el, el.nu, ns);
}

/** A crossing halved down to a millisecond: `inside` is false at lo and true at hi (UTC ms); the inside end is returned. The
 *  midpoint is taken as it falls, never rounded: the step's instants carry fractions of a millisecond, and a midpoint rounded
 *  down could land on lo itself, which then never moved and the halving never ended (a 1.41 ms bracket from a whole
 *  millisecond did, under a fault the mutation run put in). The count is a second stop: a bracket of 100 years is 42 halvings. */
export function bisectEntry(lo: number, hi: number, inside: (ms: number) => boolean): number {
  for (let k = 0; k < 64 && hi - lo > 1; k++) {
    const mid = (lo + hi) / 2;
    if (inside(mid)) hi = mid; else lo = mid;
  }
  return hi;
}

/** Where (if anywhere) an Earth arc from (s, t) first enters the Moon's sphere before tLimit, and the closest it comes.
 *
 *  The step is the longest that cannot pass over an entry. D = d − R_SOI is the gap to the sphere. Over a step of t seconds from a
 *  point at radius r0 the craft stays beyond r0/2 if t ≤ r0/(2·vloc), where vloc is its speed at r0/2 (energy: v² = μ(2/r − 1/a))
 *  plus the Moon's; inside that the gap shrinks no faster than vloc, so t ≥ D/vloc. And D'' = (|v|² − D'²)/d + (the relative
 *  acceleration along the line to the Moon): the first term is never negative (a straight path's distance from a point only
 *  curves up), so D'' ≥ −A with A = 4μ/r0² (the craft's pull, beyond r0/2) + the Moon's own acceleration, D stays above
 *  D0 + D'0·t − A·t²/2, and the step may run to that parabola's first root. The larger of the two, within r0/(2·vloc). Near the
 *  Earth the first rules; out near the Moon's distance, where the craft is slow and the gap closes slowly or opens, the second,
 *  which is many times longer: a trajectory that lingers by the sphere for days is a few hundred steps, not a hundred thousand. */
function searchMoon(s: State, t: number, tLimit: number, el: Elements, mu: number, moon: MoonEphemeris): { entry: number | null; closest: Approach | null } {
  const rmax = el.e < 1 ? el.ra : Infinity;
  if (rmax < MOON_NEAREST - SOI_MOON) return { entry: null, closest: null };
  const inv = isFinite(el.a) ? 1 / el.a : 0;
  const stateAt = (ms: number) => (ms === t ? s : propagate(s, (ms - t) / 1000, mu));
  const dAt = (ms: number) => {
    const sc = stateAt(ms);
    if (!sc) return NaN;
    return norm(sub(sc.r, moon(ms).r));
  };
  /** the gap, its rate, and the safe step from there, at instant ms */
  const look = (ms: number) => {
    const sc = stateAt(ms);
    if (!sc) return null;
    const m = moon(ms);
    const rr = sub(sc.r, m.r), vr = sub(sc.v, m.v);
    const d = norm(rr), D = d - SOI_MOON, Dd = (rr.x * vr.x + rr.y * vr.y + rr.z * vr.z) / d;
    const r0 = norm(sc.r);
    const vloc = Math.sqrt(Math.max(0, mu * (4 / r0 - inv))) + MOON_VMAX;
    const A = 4 * mu / (r0 * r0) + MOON_ACC;
    const t2 = (Dd + Math.sqrt(Dd * Dd + 2 * A * Math.max(0, D))) / A;
    const step = Math.min(r0 / (2 * vloc), Math.max(D / vloc, t2));
    return { d, D, Dd, step: Math.max(step, MIN_STEP) };
  };
  let tc = t, at = look(t);
  if (!at) return { entry: null, closest: null };
  let best: Approach = { t, d: at.d };
  /* inside the sphere at the start: the arc is the Moon's at once. Not an arc that starts on the sphere's edge on its way out (the
     one after leaving it, which the rounding of the change of centre can put a hair inside): read as an entry, the craft went in
     and out again in arcs of no length until the planner's limit cut the plan short */
  if (at.D <= 0 && !(at.Dd > 0 && at.D > -EDGE)) return { entry: t, closest: null };
  let guard = 0;
  while (tc < tLimit && guard++ < 100000) {
    const step = at.step * 1000;
    const tn = Math.min(tc + step, tLimit);
    const next = look(tn);
    if (!next || !isFinite(next.d)) break;
    if (next.d < best.d) best = { t: tn, d: next.d };
    if (next.D <= 0) return { entry: bisectEntry(tc, tn, ms => dAt(ms) <= SOI_MOON), closest: null };
    tc = tn; at = next;
  }
  /* refine the closest approach around the best sample by golden section (d is smooth and, there, unimodal) */
  if (!(best.d < Infinity)) return { entry: null, closest: null };
  const span = Math.max(MIN_STEP * 1000, (look(best.t)?.step ?? MIN_STEP) * 1000);
  let a = Math.max(t, best.t - span), b = Math.min(tLimit, best.t + span);
  const g = (Math.sqrt(5) - 1) / 2;
  let x1 = b - g * (b - a), x2 = a + g * (b - a), f1 = dAt(x1), f2 = dAt(x2);
  for (let k = 0; k < 80 && b - a > 1; k++) {
    if (f1 < f2) { b = x2; x2 = x1; f2 = f1; x1 = b - g * (b - a); f1 = dAt(x1); }
    else { a = x1; x1 = x2; f1 = f2; x2 = a + g * (b - a); f2 = dAt(x2); }
  }
  const tm = (a + b) / 2, dm = dAt(tm);
  return { entry: null, closest: dm < best.d ? { t: tm, d: dm } : best };
}

/** Fly the plan. Nodes before the start are ignored; nodes are taken in time order. */
export function buildTrajectory(start: Start, nodes: readonly PlanNode[], opts: PatchOptions): Trajectory {
  const order = nodes.map((n, i) => ({ n, i })).filter(o => o.n.t >= start.t && isFinite(o.n.t)).sort((a, b) => a.n.t - b.n.t);
  const maxSeg = opts.maxSegments ?? 12;
  const tEnd = start.t + opts.horizonMs;
  const segments: Segment[] = [];
  let body: BodyId = start.body, t = start.t, s = start.s, k = 0;
  let closest: Approach | null = null;
  let ended: EndKind = 'horizon';
  for (;;) {
    if (segments.length >= maxSeg) { ended = 'limit'; break; }
    const B = BODIES[body];
    const el = elements(s, B.mu);
    const r0 = norm(s.r);
    let t1 = tEnd, end: EndKind = 'horizon', node: number | null = null;
    const next = order[k];
    if (next && next.n.t <= t1) { t1 = next.n.t; end = 'node'; node = next.i; }
    const tf = timeToRadius(el, r0, B.floor, 'down');
    if (t + tf * 1000 < t1) { t1 = t + tf * 1000; end = body === 'earth' ? 'reentry' : 'impact'; node = null; }
    const tx = timeToRadius(el, r0, B.soi, 'up');
    if (t + tx * 1000 < t1) { t1 = t + tx * 1000; end = body === 'earth' ? 'escape' : 'soi-out'; node = null; }
    if (body === 'earth') {
      const found = searchMoon(s, t, t1, el, B.mu, opts.moon);
      if (found.entry !== null && found.entry < t1) { t1 = found.entry; end = 'soi-in'; node = null; }
      else if (found.closest && (!closest || found.closest.d < closest.d)) closest = found.closest;
    }
    const s1 = t1 === t ? s : propagate(s, (t1 - t) / 1000, B.mu);
    if (!s1) { ended = 'limit'; break; }
    segments.push({ body, t0: t, t1, s0: s, s1, el, end, node });
    ended = end;
    if (end === 'node') { s = applyDv(s1, order[k]!.n.dv); t = t1; k++; continue; }
    if (end === 'soi-in') { const m = opts.moon(t1); s = { r: sub(s1.r, m.r), v: sub(s1.v, m.v) }; body = 'moon'; t = t1; continue; }
    if (end === 'soi-out') { const m = opts.moon(t1); s = { r: add(s1.r, m.r), v: add(s1.v, m.v) }; body = 'earth'; t = t1; continue; }
    break;
  }
  if (segments.some(g => g.body === 'moon')) closest = null;
  return { segments, closest, nodesApplied: k, ended };
}

/** The segment flying at an instant (the last one whose span holds it), or null outside the trajectory. */
export function segmentAt(tr: Trajectory, ms: number): Segment | null {
  for (let i = tr.segments.length - 1; i >= 0; i--) {
    const g = tr.segments[i]!;
    if (ms >= g.t0 && ms <= g.t1) return g;
  }
  return null;
}

/** The craft at an instant: centred on the body of its arc, and geocentric. */
export function craftAt(tr: Trajectory, ms: number, moon: MoonEphemeris): { body: BodyId; s: State; geo: State } | null {
  const g = segmentAt(tr, ms);
  if (!g) return null;
  const s = ms === g.t0 ? g.s0 : propagate(g.s0, (ms - g.t0) / 1000, BODIES[g.body].mu);
  if (!s) return null;
  if (g.body === 'earth') return { body: 'earth', s, geo: s };
  const m = moon(ms);
  return { body: 'moon', s, geo: { r: add(s.r, m.r), v: add(s.v, m.v) } };
}

/** A visit to the Moon's sphere from the Earth's side, and the craft's closest approach to the Moon on its way in. */
export interface Encounter {
  /** the first arc about the Moon, entered from the Earth's side, and the last before the craft leaves, hits or the plan ends */
  first: number;
  last: number;
  /** the arc the closest approach is on, its instant (UTC ms) and the craft's distance from the Moon's centre then (km) */
  arc: number;
  t: number;
  d: number;
  /** the way in ends on the surface */
  impact: boolean;
}

/** Every visit to the Moon's sphere from the Earth's side, in order, each with its closest approach on the way in: the first
 *  periselene passed, through any nodes before it (a node that turns the craft away from the Moon ends the way in at its instant,
 *  as an insertion at the periselene does), else the surface, else the end of the plan. A plan that starts about the Moon has no
 *  visit until it leaves the sphere and comes back. */
export function encounters(tr: Trajectory): Encounter[] {
  const segs = tr.segments, out: Encounter[] = [];
  for (let i = 1; i < segs.length; i++) {
    if (segs[i]!.body !== 'moon' || segs[i - 1]!.end !== 'soi-in') continue;
    let last = i;
    while (last + 1 < segs.length && segs[last + 1]!.body === 'moon') last++;
    let at: Omit<Encounter, 'first' | 'last'> | null = null;
    for (let k = i; k <= last && !at; k++) {
      const g = segs[k]!;
      if (dot(g.s0.r, g.s0.v) >= 0) { at = { arc: k, t: g.t0, d: norm(g.s0.r), impact: false }; break; }
      const tp = g.t0 + timeBetween(g.el, g.el.nu, 0) * 1000;
      if (tp <= g.t1) at = { arc: k, t: tp, d: g.el.rp, impact: false };
      else if (g.end !== 'node') at = { arc: k, t: g.t1, d: norm(g.s1.r), impact: g.end === 'impact' };
    }
    const g = segs[last]!;
    out.push({ first: i, last, ...(at ?? { arc: last, t: g.t1, d: norm(g.s1.r), impact: false }) });
    i = last;
  }
  return out;
}

/** The Moon's mean distance, re-exported for the scene's scale. */
export { A_MOON };
