/* A plan flown again with every body's pull at once: what patched conics leave out (the second plan's F).

   Patched conics, Kerbal Space Program's model, let one body pull at a time. Here the craft is integrated (dopri.ts, Dormand–Prince
   5(4) at 10⁻¹², as the node suite flies its Earth–Moon trips) about the sky's root and in the root's axes, pulled by the root and
   by every other body of the sky as a point mass: each body's own pull on the craft, less its pull on the root (the indirect
   term: the root is no fixed point, it falls towards them too). Among the planets that is the Sun, the planets, the Earth, the
   Moon, the catalogue's moons and a small body picked, ICRF about the Sun; in the Earth's own sky the Earth and the Moon, the
   planner's frame about the Earth (it has no Sun). A body's place comes from its sky, a place given in the mean equator of date
   turned into ICRF by the precession at its own instant.

   Each node's burn is given at its instant, along the orbit the integrated craft is on then: its prograde, normal and radial about
   the body whose sphere it is in, as the craft would give it. The flight ends at the plan's horizon (or where the planets'
   ephemeris does), on meeting a body's floor, or past the root's sphere where it has one. Every closest approach to a patched body
   inside its sphere is kept, located to a millisecond; `checkVisits` holds each visit of the patched plan (trip.ts) against the
   integrated closest approach to the same body nearest in time to it. Pure. */
import type { State, Vec3 } from '../types';
import type { Sky } from './sky';
import { craftIn, type PlanNode, type Start, type Trajectory } from './patched';
import { j2000ToModMatrix, rotate3T } from './frames';
import { dvVector, nodeFrame } from './node';
import { dopri5, dpStep, refine, type Deriv } from './dopri';
import { visits } from './trip';

export type FullEnd = 'horizon' | 'impact' | 'reentry' | 'escape' | 'ephemeris' | 'limit';
/** a closest approach of the integrated craft to a body: when (UTC ms), how far from its centre (km), and whether inside its sphere */
export interface FullPeri<Id extends string = string> { body: Id; t: number; d: number; inside: boolean }
export interface FullFlight<Id extends string = string> {
  /** the bodies whose pull is in it, the root first */
  bodies: Id[];
  /** how and when it ended, and on which body for an impact or a re-entry */
  ended: { kind: FullEnd; t: number; body: Id | null };
  /** every closest approach to a body (not the root) inside its sphere, and to a watched body anywhere, in time order */
  periapses: FullPeri<Id>[];
  /** the craft at the end, about the root in its axes */
  end: State;
  /** the craft at each instant marked, about the body marked (in the root's axes), or null past the flight's end */
  marks: (State | null)[];
  steps: number;
  rejected: number;
}
/** `maxSteps`: the integration's budget, over all its legs; past it the flight ends 'limit' where it got to (ten days in a low
 *  orbit are 76,000 steps, a year's cruise a few hundred). `watch`: bodies whose every closest approach is kept, inside their sphere
 *  or not (the bodies a plan visits: flown with every body's pull, a cruise aimed at Mars can pass it millions of km out) */
export interface FullOptions {
  horizonMs: number; rtol?: number; atol?: number; maxSteps?: number; watch?: readonly string[];
  /** instants (UTC ms) to give the craft's state at, about a body: found within the step that holds each, so the flight is the same */
  marks?: readonly { t: number; about: string }[];
}

const RTOL = 1e-12, ATOL = 1e-9, EVENT_TOL = 1e-3, MAX_STEPS = 400_000;
const vec = (y: ArrayLike<number>, k: number): Vec3 => ({ x: y[k]!, y: y[k + 1]!, z: y[k + 2]! });

/** Fly `start` and its nodes with every body of `sky` pulling. */
export function flyFull<Id extends string>(start: Start<Id>, nodes: readonly PlanNode[], sky: Sky<Id>, o: FullOptions): FullFlight<Id> {
  const root = sky.root, R0 = sky.bodies[root];
  const ids = Object.keys(sky.bodies) as Id[];
  /* parents before children, so each body's place about the root is its parent's and its own */
  const order: Id[] = [];
  const down = (b: Id): void => { order.push(b); for (const c of ids) if (sky.bodies[c].parent === b) down(c); };
  down(root);
  const others = order.filter(b => b !== root);
  const turned = (b: Id) => sky.bodies[sky.bodies[b].parent!].frame === 'mod' && R0.frame === 'icrf';

  /* every body's state about the root at an instant, the last few kept (the stages of a step share none, its end is the next
     step's start) */
  const kept: { ms: number; at: Map<Id, State> }[] = [];
  const placesAt = (ms: number): Map<Id, State> => {
    for (const k of kept) if (k.ms === ms) return k.at;
    const at = new Map<Id, State>();
    at.set(root, { r: { x: 0, y: 0, z: 0 }, v: { x: 0, y: 0, z: 0 } });
    let P: ReturnType<typeof j2000ToModMatrix> | null = null;
    for (const b of others) {
      const up = at.get(sky.bodies[b].parent!)!, s = sky.stateOf(b, ms);
      let r = s.r, v = s.v;
      if (turned(b)) { P ??= j2000ToModMatrix(ms); r = rotate3T(P, r); v = rotate3T(P, v); }
      at.set(b, { r: { x: up.r.x + r.x, y: up.r.y + r.y, z: up.r.z + r.z }, v: { x: up.v.x + v.x, y: up.v.y + v.y, z: up.v.z + v.z } });
    }
    kept.unshift({ ms, at });
    if (kept.length > 3) kept.pop();
    return at;
  };

  const t0 = start.t, muRoot = R0.mu, mus = others.map(b => sky.bodies[b].mu);
  const ms = (tau: number) => t0 + tau * 1000;
  /* a = -mu0 r/|r|^3 - sum_k mu_k ((r - r_k)/|r - r_k|^3 + r_k/|r_k|^3), the reference's Earth-Moon model for any number of bodies */
  const f: Deriv = (tau, y) => {
    const at = placesAt(ms(tau)), x = y[0]!, yy = y[1]!, z = y[2]!;
    const r2 = x * x + yy * yy + z * z, k = -muRoot / (r2 * Math.sqrt(r2));
    let ax = k * x, ay = k * yy, az = k * z;
    for (let i = 0; i < others.length; i++) {
      const m = at.get(others[i]!)!.r, mu = mus[i]!, dx = x - m.x, dy = yy - m.y, dz = z - m.z;
      const d2 = dx * dx + dy * dy + dz * dz, kd = mu / (d2 * Math.sqrt(d2));
      const m2 = m.x * m.x + m.y * m.y + m.z * m.z, km = mu / (m2 * Math.sqrt(m2));
      ax = ax - (kd * dx + km * m.x); ay = ay - (kd * dy + km * m.y); az = az - (kd * dz + km * m.z);
    }
    return [y[3]!, y[4]!, y[5]!, ax, ay, az];
  };

  /* the craft about the root to begin with: a start in the mean equator of date (the Earth's, the Moon's) turned at its epoch */
  const s0 = sky.bodies[start.body].frame === 'mod' && R0.frame === 'icrf'
    ? (() => { const P = j2000ToModMatrix(t0); return { r: rotate3T(P, start.s.r), v: rotate3T(P, start.s.v) }; })() : start.s;
  const b0 = placesAt(t0).get(start.body)!;
  let y: Float64Array = Float64Array.from([s0.r.x + b0.r.x, s0.r.y + b0.r.y, s0.r.z + b0.r.z, s0.v.x + b0.v.x, s0.v.y + b0.v.y, s0.v.z + b0.v.z]);

  /** the body whose sphere a place is in: down from the root through the children each sphere holds */
  const around = (r: Vec3, at: Map<Id, State>): Id => {
    let b = root;
    for (;;) {
      const next = sky.children[b].find(c => { const p = at.get(c.id)!.r; return Math.hypot(r.x - p.x, r.y - p.y, r.z - p.z) < c.soi; });
      if (!next) return b;
      b = next.id;
    }
  };

  const tAsked = t0 + o.horizonMs, tEnd = sky.span ? Math.min(tAsked, sky.span.to) : tAsked;
  const burns = nodes.filter(n => n.t >= t0 && n.t < tEnd && isFinite(n.t)).sort((a, b) => a.t - b.t);
  const watched = order.filter(b => b !== root && sky.children[sky.bodies[b].parent!].some(c => c.id === b));
  const watch = new Set<string>(o.watch ?? []);
  const gap = (b: Id, tau: number, yy: ArrayLike<number>) => {
    const p = placesAt(ms(tau)).get(b)!;
    return { dx: yy[0]! - p.r.x, dy: yy[1]! - p.r.y, dz: yy[2]! - p.r.z, vx: yy[3]! - p.v.x, vy: yy[4]! - p.v.y, vz: yy[5]! - p.v.z };
  };
  /* the events: a closest approach to a watched body (the rate of the gap rising through zero), a body's floor met (the height
     above it falling through zero), and the root's sphere left */
  const closing = watched.map(b => (tau: number, yy: Float64Array) => { const g = gap(b, tau, yy); return g.dx * g.vx + g.dy * g.vy + g.dz * g.vz; });
  const floors = order.map(b => (tau: number, yy: Float64Array) => { const g = gap(b, tau, yy); return Math.hypot(g.dx, g.dy, g.dz) - sky.bodies[b].floor; });
  const outside = isFinite(R0.soi) ? (tau: number, yy: Float64Array) => Math.hypot(yy[0]!, yy[1]!, yy[2]!) - R0.soi : null;

  const periapses: FullPeri<Id>[] = [];
  /* how it ended, once it has: set in the integrator's step callback */
  const out: { ended: FullFlight<Id>['ended'] | null } = { ended: null };
  let steps = 0, rejected = 0;
  const rtol = o.rtol ?? RTOL, atol = o.atol ?? ATOL, hmax = R0.frame === 'icrf' ? 86400 : 3600, budget = o.maxSteps ?? MAX_STEPS;
  const legs = [...burns.map(n => n.t), tEnd];
  /* the marks, in time order: each the craft's state about its body, at its instant */
  const asked = (o.marks ?? []).map((m, i) => ({ tau: (m.t - t0) / 1000, about: m.about as Id, i })).sort((a, b) => a.tau - b.tau);
  const marks: (State | null)[] = asked.map(() => null);
  let nextMark = 0;
  const markAt = (tau: number, yy: ArrayLike<number>) => {
    const m = asked[nextMark++]!, p = placesAt(ms(tau)).get(m.about)!;
    marks[m.i] = { r: { x: yy[0]! - p.r.x, y: yy[1]! - p.r.y, z: yy[2]! - p.r.z }, v: { x: yy[3]! - p.v.x, y: yy[4]! - p.v.y, z: yy[5]! - p.v.z } };
  };
  while (nextMark < asked.length && asked[nextMark]!.tau <= 0) markAt(0, y);
  let tau = 0;
  for (let k = 0; k < legs.length && !out.ended; k++) {
    const tau1 = (legs[k]! - t0) / 1000;
    if (tau1 > tau) {
      let gC = closing.map(g => g(tau, y)), gF = floors.map(g => g(tau, y)), gO = outside ? outside(tau, y) : 0;
      let taken = 0;
      const run = dopri5(f, tau, y, tau1, {
        rtol, atol, hmax, maxSteps: Infinity,
        onStep: (t, yt, k1, h, tN, yN) => {
          const nC = closing.map(g => g(tN, yN)), nF = floors.map(g => g(tN, yN)), nO = outside ? outside(tN, yN) : 0;
          /* the earliest of an impact and the sphere left ends it; the closest approaches before it are kept */
          let stop: { t: number; y: Float64Array; kind: FullEnd; body: Id | null } | null = null;
          for (let i = 0; i < floors.length; i++) {
            if (!(gF[i]! > 0 && nF[i]! <= 0)) continue;
            const hit = refine(f, floors[i]!, t, yt, k1, h, gF[i]!, tN, yN, EVENT_TOL, rtol, atol), b = order[i]!;
            if (!stop || hit.t < stop.t) stop = { ...hit, kind: sky.bodies[b].floorKind === 'atmosphere' ? 'reentry' : 'impact', body: b };
          }
          if (outside && gO < 0 && nO >= 0) {
            const left = refine(f, outside, t, yt, k1, h, gO, tN, yN, EVENT_TOL, rtol, atol);
            if (!stop || left.t < stop.t) stop = { ...left, kind: 'escape', body: null };
          }
          for (let i = 0; i < closing.length; i++) {
            if (!(gC[i]! < 0 && nC[i]! >= 0)) continue;
            const b = watched[i]!, e0 = gap(b, t, yt), e1 = gap(b, tN, yN);
            const d0 = Math.hypot(e0.dx, e0.dy, e0.dz), d1 = Math.hypot(e1.dx, e1.dy, e1.dz);
            const v = Math.max(Math.hypot(e0.vx, e0.vy, e0.vz), Math.hypot(e1.vx, e1.vy, e1.vz));
            /* found only where it can be inside the sphere (no nearer in the step than the nearer end, less the way the relative speed
               covers in it: each moon passes one every few days, far from it), or for a watched body; and not on an orbit about the
               body all but round (e under 1e-4), whose distance the tides ripple by millimetres several times a turn */
            if (!watch.has(b) && Math.min(d0, d1) - v * Math.abs(h) > sky.bodies[b].soi) continue;
            const mu = sky.bodies[b].mu, rv = e1.dx * e1.vx + e1.dy * e1.vy + e1.dz * e1.vz;
            const c = e1.vx * e1.vx + e1.vy * e1.vy + e1.vz * e1.vz - mu / d1;
            const ex = c * e1.dx - rv * e1.vx, ey = c * e1.dy - rv * e1.vy, ez = c * e1.dz - rv * e1.vz;
            if (Math.hypot(ex, ey, ez) < 1e-4 * mu) continue;
            const p = refine(f, closing[i]!, t, yt, k1, h, gC[i]!, tN, yN, EVENT_TOL, rtol, atol);
            if (stop && p.t > stop.t) continue;
            const q = gap(b, p.t, p.y), d = Math.hypot(q.dx, q.dy, q.dz), inside = d < sky.bodies[b].soi;
            if (inside || watch.has(b)) periapses.push({ body: b, t: ms(p.t), d, inside });
          }
          gC = nC; gF = nF; gO = nO;
          /* the marks in the step (before its end, if it ends the flight): one sub-step from its start to each */
          const upTo = stop ? stop.t : tN;
          while (nextMark < asked.length && asked[nextMark]!.tau <= upTo) {
            const tm = asked[nextMark]!.tau;
            markAt(tm, tm === t ? yt : tm === tN ? yN : dpStep(f, t, yt, tm - t, k1, rtol, atol).y);
          }
          if (stop) { out.ended = { kind: stop.kind, t: ms(stop.t), body: stop.body }; return { t: stop.t, y: stop.y }; }
          if (steps + ++taken >= budget) { out.ended = { kind: 'limit', t: ms(tN), body: null }; return { t: tN, y: yN }; }
        }
      });
      steps += run.steps; rejected += run.rejected;
      y = run.y; tau = run.t;
      if (out.ended) break;
    }
    /* a node's burn, along the orbit the craft is on: about the body whose sphere it is in */
    if (k < burns.length) {
      const at = placesAt(legs[k]!), r = vec(y, 0), b = around(r, at), p = at.get(b)!;
      const dv = dvVector(nodeFrame({ r: { x: r.x - p.r.x, y: r.y - p.r.y, z: r.z - p.r.z }, v: { x: y[3]! - p.v.x, y: y[4]! - p.v.y, z: y[5]! - p.v.z } }), burns[k]!.dv);
      y[3] = y[3]! + dv.x; y[4] = y[4]! + dv.y; y[5] = y[5]! + dv.z;
    }
  }
  periapses.sort((a, b) => a.t - b.t);
  return {
    bodies: order, ended: out.ended ?? { kind: tEnd < tAsked ? 'ephemeris' : 'horizon', t: ms(tau), body: null },
    periapses, end: { r: vec(y, 0), v: vec(y, 3) }, marks, steps, rejected
  };
}

/** How a visit of the patched plan comes out with every body's pull: the integrated craft's closest approach to the body nearest in
 *  time to the planned one, within a quarter of the time from the plan's start and at least a day (inside its sphere; or, none there,
 *  the nearest outside it, the body watched), or its impact on the body before any inside, or null: none then. */
export interface VisitCheck<Id extends string = string> {
  body: Id;
  planned: { t: number; alt: number; impact: boolean };
  flown: { t: number; alt: number | null; impact: boolean; inside: boolean } | null;
}
export function checkVisits<Id extends string>(tr: Trajectory<Id>, full: FullFlight<Id>): VisitCheck<Id>[] {
  const t0 = tr.segments[0]?.t0 ?? 0;
  return visits(tr).map(v => {
    const B = tr.sky.bodies[v.body], within = Math.max(86400e3, 0.25 * (v.t - t0));
    /* the approaches in the window: inside the sphere, the one nearest in time; none there, the nearest outside it (an orbit about
       the body's parent passes it once a turn) */
    const near = full.periapses.filter(p => p.body === v.body && Math.abs(p.t - v.t) < within);
    const inside = near.filter(p => p.inside).sort((a, b) => Math.abs(a.t - v.t) - Math.abs(b.t - v.t))[0];
    const best = inside ?? near.sort((a, b) => a.d - b.d)[0] ?? null;
    const planned = { t: v.t, alt: v.alt, impact: v.impact };
    const hit = full.ended.body === v.body && (full.ended.kind === 'impact' || full.ended.kind === 'reentry') && Math.abs(full.ended.t - v.t) < within;
    if (hit && (!inside || full.ended.t <= inside.t)) return { body: v.body, planned, flown: { t: full.ended.t, alt: null, impact: true, inside: true } };
    return { body: v.body, planned, flown: best ? { t: best.t, alt: best.d - B.R, impact: false, inside: best.inside } : null };
  });
}

/** Each time the patched plan leaves a sphere, the speed the craft keeps beyond that body's pull (km/s): patched conics keep its
 *  speed at the sphere's edge, as if the body stopped pulling there; flown with every body's pull it is the excess speed of its
 *  orbit about the body at that instant, √(v² − 2μ/r), the edge's potential (2μ/r_soi) still to climb (null: bound to it). For a
 *  3 km/s departure from the Earth that is some 170 m/s, millions of km at Mars. The marks are flyFull's, at `departures(tr)`. */
export interface DepartureCheck<Id extends string = string> { body: Id; t: number; planned: number; flown: number | null }
export function departures<Id extends string>(tr: Trajectory<Id>): { t: number; about: Id }[] {
  return tr.segments.filter(g => g.end === 'soi-out').map(g => ({ t: g.t1, about: g.body }));
}
export function checkDepartures<Id extends string>(tr: Trajectory<Id>, full: FullFlight<Id>): DepartureCheck<Id>[] {
  return tr.segments.filter(g => g.end === 'soi-out').map((g, k) => {
    const m = full.marks[k] ?? null, mu = tr.sky.bodies[g.body].mu;
    const w = m ? (m.v.x * m.v.x + m.v.y * m.v.y + m.v.z * m.v.z) - 2 * mu / Math.hypot(m.r.x, m.r.y, m.r.z) : NaN;
    return { body: g.body, t: g.t1, planned: Math.hypot(g.s1.v.x, g.s1.v.y, g.s1.v.z), flown: w > 0 ? Math.sqrt(w) : null };
  });
}

/** How far the integrated craft ends from where the patched plan puts it then (km), or null past the patched plan's end. */
export function endMiss<Id extends string>(tr: Trajectory<Id>, full: FullFlight<Id>): number | null {
  const c = craftIn(tr, full.ended.t, tr.sky, tr.sky.root);
  if (!c) return null;
  const a = c.at.r, b = full.end.r;
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}
