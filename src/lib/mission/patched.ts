/* The trajectory as patched conics, the way Kerbal Space Program flies it: a two-body arc about one body at a time,
   handed from a body to one of its children (the Earth to the Moon) where the craft enters the child's sphere of influence
   and back where it leaves, with the impulses of the manoeuvre nodes applied at their instants. The bodies are a sky's
   (sky.ts): the Earth and its Moon, unless the plan names another.

   Each arc runs from its start to the first of: the next node; the floor (the Earth's 120 km re-entry line, the Moon's
   surface); the edge of its body's sphere of influence (leaving the Moon's, or leaving the root's, the Earth's, where the Sun
   would take over and the planner stops); entering a child's sphere (the Moon's, from Earth arcs); the horizon asked for. The
   floor and the edge are where the arc's own radius reaches a value, so they are solved on the conic exactly. Entering a
   child's sphere depends on where the child is, so it is searched: the distance to the sphere, d(t) = |r(t) − rM(t)| − R_SOI,
   can shrink no faster than the craft's top speed on the arc plus the child's, so a step of d/(that bound) can never pass
   over an entry. The step is taken, and the crossing then halved down to a millisecond. With no entry, the closest
   approach to each child along the way is kept, as KSP marks it. */
import type { State } from '../types';
import { A_MOON, type BodyId, type MissionBody } from './bodies';
import { elements, timeBetween, type Elements } from './conic';
import { propagate } from './uv';
import { applyDv, type Dv } from './node';
import type { MoonEphemeris } from './ephem';
import { earthMoonSky, type Sky } from './sky';
import { j2000ToMod, modToJ2000 } from './frames';
import { add, dot, norm, sub, TWO_PI } from './vec';

export interface Start<Id extends string = BodyId> {
  body: Id;
  /** UTC ms */
  t: number;
  /** centred on `body`, planner frame, km and km/s */
  s: State;
}

export interface PlanNode {
  t: number;
  dv: Dv;
}

/** How an arc ends; 'ephemeris': where its sky's ephemeris ends (the planets' decades loaded), short of the horizon. */
export type EndKind = 'node' | 'soi-in' | 'soi-out' | 'impact' | 'reentry' | 'escape' | 'horizon' | 'limit' | 'ephemeris';

export interface Segment<Id extends string = BodyId> {
  body: Id;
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
  /** the body whose sphere the arc ends by entering ('soi-in'), or null */
  to: Id | null;
  /** for an arc about a body in the mean equator of date (its frame 'mod'), the epoch (UTC ms) its axes are held at: the plan's
   *  start, or the instant the craft came in from ICRF; null for an arc in ICRF */
  epoch: number | null;
}

/** The closest a craft comes to a body on the arcs about the body's parent: when (UTC ms), and how far from its centre (km). */
export interface Approach<Id extends string = BodyId> { body: Id; t: number; d: number }

export interface Trajectory<Id extends string = BodyId> {
  segments: Segment<Id>[];
  /** the nearest miss of `approaches`, by the gap to the body's sphere: for the Earth and its Moon, the closest approach to the
   *  Moon of the Earth arcs, when none enters its sphere */
  closest: Approach<Id> | null;
  /** every body the arcs about its parent searched for that no arc of the plan is about, with its closest approach, in the sky's order */
  approaches: Approach<Id>[];
  /** how many of the nodes the trajectory reached (a node after its end is not applied) */
  nodesApplied: number;
  ended: EndKind;
  /** the bodies it was flown among: where a reader of it finds each arc's body */
  sky: Sky<Id>;
}

export type PatchOptions<Id extends string = BodyId> = {
  /** how far past the start to fly, ms */
  horizonMs: number;
  /** at most this many arcs (KSP's "patched conics limit") */
  maxSegments?: number;
} & (
  /** the Earth and its Moon (sky.ts, earthMoonSky), the Moon from this ephemeris */
  | { moon: MoonEphemeris; sky?: undefined }
  /** the bodies the plan is flown among */
  | { sky: Sky<Id>; moon?: undefined }
);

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

/** The closest point of one search: when (UTC ms), and how far from the child's centre (km). */
type Near = { t: number; d: number };

/** Where (if anywhere) an arc about a body from (s, t) first enters a child's sphere before tLimit, and the closest it comes.
 *  `place` is where the child is about the arc's body (its sky's stateOf), and `child.search` holds the bounds the step rests on.
 *
 *  The step is the longest that cannot pass over an entry. D = d − R_SOI is the gap to the sphere. Over a step of t seconds from a
 *  point at radius r0 the craft stays beyond r0/2 if t ≤ r0/(2·vloc), where vloc is its speed at r0/2 (energy: v² = μ(2/r − 1/a))
 *  plus the child's; inside that the gap shrinks no faster than vloc, so t ≥ D/vloc. And D'' = (|v|² − D'²)/d + (the relative
 *  acceleration along the line to the child): the first term is never negative (a straight path's distance from a point only
 *  curves up), so D'' ≥ −A with A = 4μ/r0² (the craft's pull, beyond r0/2) + the child's own acceleration, D stays above
 *  D0 + D'0·t − A·t²/2, and the step may run to that parabola's first root. The larger of the two, within r0/(2·vloc). Near the
 *  Earth the first rules; out near the Moon's distance, where the craft is slow and the gap closes slowly or opens, the second,
 *  which is many times longer: a trajectory that lingers by the sphere for days is a few hundred steps, not a hundred thousand. */
function searchChild(s: State, t: number, tLimit: number, el: Elements, mu: number, child: MissionBody<string>,
  place: (ms: number) => State): { entry: number | null; closest: Near | null } {
  const { nearest, farthest, vmax, acc, minStep, edge } = child.search!;
  const soi = child.soi;
  const rmax = el.e < 1 ? el.ra : Infinity;
  if (rmax < nearest - soi || el.rp > farthest + soi) return { entry: null, closest: null };
  const inv = isFinite(el.a) ? 1 / el.a : 0;
  const stateAt = (ms: number) => (ms === t ? s : propagate(s, (ms - t) / 1000, mu));
  const dAt = (ms: number) => {
    const sc = stateAt(ms);
    if (!sc) return NaN;
    return norm(sub(sc.r, place(ms).r));
  };
  /** the gap, its rate, and the safe step from there, at instant ms */
  const look = (ms: number) => {
    const sc = stateAt(ms);
    if (!sc) return null;
    const m = place(ms);
    const rr = sub(sc.r, m.r), vr = sub(sc.v, m.v);
    const d = norm(rr), D = d - soi, Dd = (rr.x * vr.x + rr.y * vr.y + rr.z * vr.z) / d;
    const r0 = norm(sc.r);
    const vloc = Math.sqrt(Math.max(0, mu * (4 / r0 - inv))) + vmax;
    const A = 4 * mu / (r0 * r0) + acc;
    const t2 = (Dd + Math.sqrt(Dd * Dd + 2 * A * Math.max(0, D))) / A;
    const step = Math.min(r0 / (2 * vloc), Math.max(D / vloc, t2));
    return { d, D, Dd, step: Math.max(step, minStep) };
  };
  let tc = t, at = look(t);
  if (!at) return { entry: null, closest: null };
  let best: Near = { t, d: at.d };
  /* inside the sphere at the start: the arc is the child's at once. Not an arc that starts on the sphere's edge on its way out (the
     one after leaving it, which the rounding of the change of centre can put a hair inside): read as an entry, the craft went in
     and out again in arcs of no length until the planner's limit cut the plan short */
  if (at.D <= 0 && !(at.Dd > 0 && at.D > -edge)) return { entry: t, closest: null };
  let guard = 0;
  while (tc < tLimit && guard++ < 100000) {
    const step = at.step * 1000;
    const tn = Math.min(tc + step, tLimit);
    const next = look(tn);
    if (!next || !isFinite(next.d)) break;
    if (next.d < best.d) best = { t: tn, d: next.d };
    if (next.D <= 0) return { entry: bisectEntry(tc, tn, ms => dAt(ms) <= soi), closest: null };
    tc = tn; at = next;
  }
  /* refine the closest approach around the best sample by golden section (d is smooth and, there, unimodal) */
  if (!(best.d < Infinity)) return { entry: null, closest: null };
  const span = Math.max(minStep * 1000, (look(best.t)?.step ?? minStep) * 1000);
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

/** Where (if anywhere) an arc about B from (s, t) first enters the sphere of one of B's children before tLimit, and its closest
 *  approach to each of the others on the arc as it is then flown.
 *
 *  The children are searched in the sky's order, each only up to the earliest entry found before it, so the earliest entry wins:
 *  each search rests on B's μ and its child's own bounds alone, so it finds that child's first entry (to the millisecond its
 *  crossing is halved to), and the least of those is the arc's. Two entries within that millisecond are a tie, which either may
 *  win. A child searched before an entry cut the arc shorter is searched again to the arc's new end, for its closest approach on
 *  the arc as flown. The Earth's only child is the Moon, so an Earth arc makes the one search it made before the planner had a tree. */
function searchArc<Id extends string>(s: State, t: number, tLimit: number, el: Elements, B: MissionBody<Id>, sky: Sky<Id>):
  { entry: number | null; into: MissionBody<Id> | null; closest: Approach<Id>[] } {
  let t1 = tLimit, into: MissionBody<Id> | null = null;
  const runs: { c: MissionBody<Id>; place: (ms: number) => State; upTo: number; closest: Near | null }[] = [];
  for (const c of sky.children[B.id]) {
    const place = (ms: number) => sky.stateOf(c.id, ms);
    const found = searchChild(s, t, t1, el, B.mu, c, place);
    runs.push({ c, place, upTo: t1, closest: found.closest });
    if (found.entry !== null && found.entry < t1) { t1 = found.entry; into = c; }
  }
  const closest: Approach<Id>[] = [];
  for (const r of runs) {
    if (r.c === into) continue;
    const near = r.upTo === t1 ? r.closest : searchChild(s, t, t1, el, B.mu, r.c, r.place).closest;
    if (near) closest.push({ body: r.c.id, t: near.t, d: near.d });
  }
  return { entry: into ? t1 : null, into, closest };
}

/** Fly the plan. Nodes before the start are ignored; nodes are taken in time order. */
export function buildTrajectory<Id extends string = BodyId>(start: Start<Id>, nodes: readonly PlanNode[], opts: PatchOptions<Id>): Trajectory<Id> {
  const sky = (opts.sky !== undefined ? opts.sky : earthMoonSky(opts.moon)) as unknown as Sky<Id>;
  if (!Object.prototype.hasOwnProperty.call(sky.bodies, start.body)) throw new Error(`plan: the start's body ${start.body} is not in its sky`);
  const order = nodes.map((n, i) => ({ n, i })).filter(o => o.n.t >= start.t && isFinite(o.n.t)).sort((a, b) => a.n.t - b.n.t);
  const maxSeg = opts.maxSegments ?? 12;
  const tAsked = start.t + opts.horizonMs;
  /* a sky whose ephemeris covers a span flies no further than its end, and says so: the plan's store loads more and flies again */
  if (sky.span && !(start.t >= sky.span.from && start.t < sky.span.to)) throw new Error('plan: the start is outside its sky\'s ephemeris');
  const tEnd = sky.span ? Math.min(tAsked, sky.span.to) : tAsked;
  const segments: Segment<Id>[] = [];
  let body: Id = start.body, t = start.t, s = start.s, k = 0;
  /* the epoch the mean equator of date is held at: the plan's start, and then each instant the craft comes into it from ICRF */
  let te = start.t;
  const near = new Map<Id, Approach<Id>>();
  let ended: EndKind = 'horizon';
  for (;;) {
    if (segments.length >= maxSeg) { ended = 'limit'; break; }
    const B = sky.bodies[body];
    const el = elements(s, B.mu);
    const r0 = norm(s.r);
    let t1 = tEnd, end: EndKind = tEnd < tAsked ? 'ephemeris' : 'horizon', node: number | null = null, into: Id | null = null;
    const next = order[k];
    if (next && next.n.t <= t1) { t1 = next.n.t; end = 'node'; node = next.i; }
    const tf = timeToRadius(el, r0, B.floor, 'down');
    if (t + tf * 1000 < t1) { t1 = t + tf * 1000; end = B.floorKind === 'atmosphere' ? 'reentry' : 'impact'; node = null; }
    const tx = timeToRadius(el, r0, B.soi, 'up');
    if (t + tx * 1000 < t1) { t1 = t + tx * 1000; end = B.parent === null ? 'escape' : 'soi-out'; node = null; }
    if (sky.children[body].length) {
      const found = searchArc(s, t, t1, el, B, sky);
      if (found.into) { t1 = found.entry!; end = 'soi-in'; node = null; into = found.into.id; }
      for (const a of found.closest) { const was = near.get(a.body); if (!was || a.d < was.d) near.set(a.body, a); }
    }
    const s1 = t1 === t ? s : propagate(s, (t1 - t) / 1000, B.mu);
    if (!s1) { ended = 'limit'; break; }
    segments.push({ body, t0: t, t1, s0: s, s1, el, end, node, to: into, epoch: B.frame === 'mod' ? te : null });
    ended = end;
    if (end === 'node') { s = applyDv(s1, order[k]!.n.dv); t = t1; k++; continue; }
    if (end === 'soi-in') {
      const m = sky.stateOf(into!, t1);
      s = { r: sub(s1.r, m.r), v: sub(s1.v, m.v) };
      /* from ICRF into the mean equator of date: its axes held from this instant */
      if (sky.bodies[into!].frame !== B.frame) { te = t1; s = j2000ToMod(s, te); }
      body = into!; t = t1; continue;
    }
    if (end === 'soi-out') {
      const m = sky.stateOf(body, t1);
      /* from the mean equator of date out into ICRF: turned by the precession at the epoch its axes were held at, not at this instant,
         as the arcs in it were flown in those axes as fixed ones. Turned at this instant, the departure would be turned by the
         precession since the epoch, about 50″ a year: after half a year in orbit, a 3 km/s departure some 0.3 m/s off, 1,500 to
         34,000 km by the end of a Hohmann transfer to Mars (docs/mission-planner.md, "The frame edge"). */
      const up = B.frame !== sky.bodies[B.parent!].frame ? modToJ2000(s1, te) : s1;
      s = { r: add(up.r, m.r), v: add(up.v, m.v) }; body = B.parent!; t = t1; continue;
    }
    break;
  }
  /* a body the plan flies about has an encounter instead (the Moon after an entry, or a plan that starts about it) */
  const approaches = (Object.keys(sky.bodies) as Id[]).flatMap(id => {
    const a = near.get(id);
    return a && !segments.some(g => g.body === id) ? [a] : [];
  });
  let closest: Approach<Id> | null = null;
  for (const a of approaches) if (!closest || a.d - sky.bodies[a.body].soi < closest.d - sky.bodies[closest.body].soi) closest = a;
  return { segments, closest, approaches, nodesApplied: k, ended, sky };
}

/** The segment flying at an instant (the last one whose span holds it), or null outside the trajectory. */
export function segmentAt<Id extends string = BodyId>(tr: Trajectory<Id>, ms: number): Segment<Id> | null {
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
  const s = ms === g.t0 ? g.s0 : propagate(g.s0, (ms - g.t0) / 1000, g.el.mu);
  if (!s) return null;
  if (g.body === 'earth') return { body: 'earth', s, geo: s };
  const m = moon(ms);
  return { body: 'moon', s, geo: { r: add(s.r, m.r), v: add(s.v, m.v) } };
}

/** The epoch of the mean equator of date nearest an instant: that of the last arc in it starting at or before ms (the axes the craft
 *  left), else of the first after (those it is coming into), else the plan's start. */
function epochNear<Id extends string>(tr: Trajectory<Id>, ms: number): number {
  let before: number | null = null, after: number | null = null;
  for (const g of tr.segments) {
    if (g.epoch === null) continue;
    if (g.t0 <= ms) before = g.epoch;
    else { after = g.epoch; break; }
  }
  return before ?? after ?? tr.segments[0]?.t0 ?? ms;
}

/** The craft at an instant about any body of the sky, in that body's axes (`at`), and about its own arc's body (`s`): up the tree from
 *  its arc's body to where that branch meets `about`'s, and down to `about`, a body's place about its parent added or taken away at
 *  each step, and the state turned at an edge between the mean equator of date and ICRF. The mean equator of date is held at the
 *  epoch of the craft's own arc, when that is in it; else at `te`, by default the epoch nearest the instant (epochNear). For the
 *  Earth and its Moon, about the Earth, it is craftAt's geocentric state, to the bit. */
export function craftIn<Id extends string = BodyId>(tr: Trajectory<Id>, ms: number, sky: Sky<Id>, about: Id, te?: number):
  { body: Id; s: State; at: State } | null {
  if (!Object.prototype.hasOwnProperty.call(sky.bodies, about)) throw new Error(`craftIn: ${about} is not in the sky`);
  const g = segmentAt(tr, ms);
  if (!g) return null;
  const s = ms === g.t0 ? g.s0 : propagate(g.s0, (ms - g.t0) / 1000, sky.bodies[g.body].mu);
  if (!s) return null;
  const epoch = g.epoch ?? te ?? epochNear(tr, ms);
  const line = (id: Id): Id[] => { const out: Id[] = []; for (let b: Id | null = id; b !== null; b = sky.bodies[b].parent) out.push(b); return out; };
  const mine = line(g.body), theirs = line(about);
  const meet = mine.find(b => theirs.includes(b))!;
  let at = s;
  for (const b of mine.slice(0, mine.indexOf(meet))) {
    const m = sky.stateOf(b, ms);
    const x = sky.bodies[b].frame !== sky.bodies[sky.bodies[b].parent!].frame ? modToJ2000(at, epoch) : at;
    at = { r: add(x.r, m.r), v: add(x.v, m.v) };
  }
  for (const b of theirs.slice(0, theirs.indexOf(meet)).reverse()) {
    const m = sky.stateOf(b, ms);
    const x = { r: sub(at.r, m.r), v: sub(at.v, m.v) };
    at = sky.bodies[b].frame !== sky.bodies[sky.bodies[b].parent!].frame ? j2000ToMod(x, epoch) : x;
  }
  return { body: g.body, s, at };
}

/** A visit to a body's sphere from its parent's side (the Moon's, from the Earth's), and the craft's closest approach to the body
 *  on its way in. */
export interface Encounter<Id extends string = BodyId> {
  /** the body visited */
  body: Id;
  /** the first arc about the body, entered from its parent's side, and the last before the craft leaves its sphere, hits or the plan
   *  ends: the arcs between are about the body or, inside its sphere, about a child of its */
  first: number;
  last: number;
  /** the arc the closest approach is on, its instant (UTC ms) and the craft's distance from the body's centre then (km) */
  arc: number;
  t: number;
  d: number;
  /** the way in ends on the surface */
  impact: boolean;
}

/** Every visit to a body's sphere from its parent's side, in the order they begin, each with its closest approach on the way in: the
 *  first periapsis about the body passed, through any nodes before it (a node that turns the craft away from the body ends the way in
 *  at its instant, as an insertion at the periselene does) and through any visit to a child of the body on the way (a visit of its
 *  own), else the surface, else the end of the plan. A plan that starts about a body has no visit to it until it leaves the sphere
 *  and comes back. */
export function encounters<Id extends string = BodyId>(tr: Trajectory<Id>): Encounter<Id>[] {
  const segs = tr.segments, out: Encounter<Id>[] = [];
  for (let i = 1; i < segs.length; i++) {
    if (segs[i - 1]!.end !== 'soi-in') continue;
    /* the visit: every arc inside the sphere, each entry into a child's a level down and each exit one up, to the arc that leaves it;
       the body's own arcs are those at the top level */
    const own: number[] = [];
    let last = i;
    for (let k = i, depth = 1; k < segs.length; k++) {
      if (depth === 1) own.push(k);
      last = k;
      const e = segs[k]!.end;
      if (e === 'soi-in') depth++;
      else if (e === 'soi-out' && --depth === 0) break;
    }
    let at: Omit<Encounter<Id>, 'body' | 'first' | 'last'> | null = null;
    for (const k of own) {
      const g = segs[k]!;
      if (dot(g.s0.r, g.s0.v) >= 0) { at = { arc: k, t: g.t0, d: norm(g.s0.r), impact: false }; break; }
      const tp = g.t0 + timeBetween(g.el, g.el.nu, 0) * 1000;
      if (tp <= g.t1) at = { arc: k, t: tp, d: g.el.rp, impact: false };
      else if (g.end !== 'node' && g.end !== 'soi-in') at = { arc: k, t: g.t1, d: norm(g.s1.r), impact: g.end === 'impact' };
      if (at) break;
    }
    const k = own[own.length - 1]!, g = segs[k]!;
    out.push({ body: segs[i]!.body, first: i, last, ...(at ?? { arc: k, t: g.t1, d: norm(g.s1.r), impact: false }) });
  }
  return out;
}

/** The Moon's mean distance, re-exported for the scene's scale. */
export { A_MOON };
