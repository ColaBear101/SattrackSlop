/* A free return: one burn from an orbit about the Earth that takes the craft round behind the Moon and back to the Earth with no
   other burn, as Apollo's first flights went. The reader names how high it passes above the Moon; the way back comes down to a
   perigee in the Earth's air.

   It passes ahead of the Moon in its orbit and goes round it against the Moon's own motion, so the Moon takes speed from it. For a
   height above the Moon there is one flight, of one length: a slower one is turned back too gently and passes the Earth wide on one
   side, a faster one too sharply and passes wide on the other. So the search is in the time of flight, and what it brings to zero is
   signed: the root of the return's perigee distance, + when the craft comes back going round the Earth the way it left, − when it
   comes back the other way. (The perigee itself has a fold at zero, where the way back points at the Earth's centre, and a solve on
   it stops there.) The signed root runs smoothly through zero and grows with the time of flight, so a bracket and bisection find it.

   For each time of flight tried: the cheapest departure of the orbit (the burn of a Lambert arc to a point ahead of the Moon), and
   then the point aimed at moved until the plan, flown on patched conics as any other is (buildTrajectory), passes the Moon at the
   height asked. What is solved is what is drawn. */
import type { State, Vec3 } from '../types';
import type { MoonEphemeris } from './ephem';
import { timeBetween, timeFromPeri } from './conic';
import { lambertAlong } from './lambert';
import { dvComponents, nodeFrame } from './node';
import { afterLastNode } from './nodes';
import { buildTrajectory, type PatchOptions, type PlanNode, type Segment, type Start, type Trajectory } from './patched';
import { refine, type Goal } from './target';
import { propagate } from './uv';
import { add, cross, dot, norm, scale, sub, unit } from './vec';

const DAY = 86400e3;
/** the perigee it comes home to unless another is asked, km above the Earth: in its air (simple.ts's HOME_ALT) */
export const FREE_PERIGEE = 50;
/** the departures searched, from the start of the orbit the plan is left on (the trip panel's two days), and the times of flight to
 *  the Moon, days */
const WINDOW = 2 * DAY, TOF0 = 2, TOF1 = 5, TOF_STEP = 0.25;
/** how long the whole flight is given: the two days, and out and back */
const GIVEN = 18 * DAY;
/** heights met to this, km */
const TOL = 0.5;

/** why there is none: a height that is not one, an orbit not about the Earth, an open one, or no free return at that height */
export type FreeRefusal = 'bad-height' | 'not-earth' | 'open' | 'none';
export interface FreeReturn {
  node: PlanNode;
  /** when the craft passes the Moon and when it reaches the return's perigee or the air above it (UTC ms) */
  pass: number;
  back: number;
  /** how high it passes the Moon, and the return's perigee, km */
  alt: number;
  perigee: number;
}
export interface FreeAsk {
  /** how high to pass above the Moon, km */
  alt: number;
  perigee?: number;
  moon: MoonEphemeris;
  /** the burn kept in its orbit's plane (Simple mode's flat map) */
  inPlane?: boolean;
}

interface Shot { nodes: PlanNode[]; tof: number; alt: number; y: number; tr: Trajectory; moon: Segment; back: Segment }

/** the arcs after a burn that go about the Moon, against its motion, and then about the Earth */
function found(tr: Trajectory, t: number, moon: MoonEphemeris): { moon: Segment; back: Segment; sign: 1 | -1 } | null {
  const i = tr.segments.findIndex(g => g.body === 'moon' && g.t0 >= t);
  if (i < 1) return null;
  const m = tr.segments[i]!, out = tr.segments[i - 1]!, back = tr.segments[i + 1];
  if (!back || back.body !== 'earth') return null;
  const at = moon(m.t0);
  if (dot(m.el.h, cross(at.r, at.v)) >= 0) return null;
  return { moon: m, back, sign: dot(back.el.h, out.el.h) > 0 ? 1 : -1 };
}

/** The free return from the orbit after the plan's last burn, or why there is none. When there is none at the height asked, `nearest`
 *  is the nearest height that has one, in whole hundreds of km (null when none was found at all). */
export function freeReturn(start: Start, nodes: readonly PlanNode[], opts: PatchOptions, ask: FreeAsk):
  FreeReturn | { refused: FreeRefusal; nearest?: number | null } {
  const perigee = ask.perigee ?? FREE_PERIGEE;
  if (!(Number.isFinite(ask.alt) && ask.alt > 0) || !(Number.isFinite(perigee) && perigee >= 0)) return { refused: 'bad-height' };
  const tr0 = buildTrajectory(start, nodes, opts), at = afterLastNode(tr0), g = tr0.segments[at];
  if (!g || g.body !== 'earth') return { refused: 'not-earth' };
  if (!(g.el.e < 1)) return { refused: 'open' };
  const E = tr0.sky.bodies.earth, M = tr0.sky.bodies.moon;
  if (!M) return { refused: 'none', nearest: null };
  const moon = ask.moon;
  /* never at the very instant of the burn before it, as the quick nodes are not */
  const from = at > 0 ? g.t0 + 1000 : g.t0;
  const fly: PatchOptions = { ...opts, horizonMs: from - start.t + GIVEN } as PatchOptions;
  const want = Math.sqrt(E.R + perigee);

  /* ---- the cheapest departure for a time of flight ---- */
  const el = g.el, P = el.period * 1000, t0peri = g.t0 - timeFromPeri(el, el.nu) * 1000;
  const lambert = (dep: number, tof: number, lead: number): { s: State; dv: Vec3 } | null => {
    const s = propagate(g.s0, (dep - g.t0) / 1000, E.mu);
    if (!s) return null;
    const m = moon(dep + tof * DAY);
    const l = lambertAlong(s.r, add(m.r, scale(unit(m.v), lead)), tof * 86400, E.mu, cross(s.r, s.v));
    return l ? { s, dv: sub(l.v1, s.v) } : null;
  };
  const cost = (dep: number, tof: number, lead: number): number => { const l = lambert(dep, tof, lead); return l ? norm(l.dv) : Infinity; };
  /* tried evenly in eccentric anomaly, so a long orbit's quick pass by the Earth, where the burn is cheap, is not stepped over */
  const N = 48, tOf = (k: number): number => { const x = 2 * Math.PI * k / N; return t0peri + (x - el.e * Math.sin(x)) / (2 * Math.PI) * P; };
  const kOf = (t: number): number => {
    const mean = 2 * Math.PI * (t - t0peri) / P, lap = Math.floor(mean / (2 * Math.PI)), m = mean - lap * 2 * Math.PI;
    let x = el.e > 0.8 ? Math.PI : m;
    for (let i = 0; i < 30; i++) { const d = (x - el.e * Math.sin(x) - m) / (1 - el.e * Math.cos(x)); x -= d; if (Math.abs(d) < 1e-10) break; }
    return (lap + x / (2 * Math.PI)) * N;
  };
  const cheapest = (lo: number, hi: number, tof: number, lead: number): number => {
    let best = lo, c = cost(lo, tof, lead);
    for (let k = Math.ceil(kOf(lo)); k <= kOf(hi); k++) { const t = tOf(k), x = cost(t, tof, lead); if (x < c) { c = x; best = t; } }
    const k0 = kOf(best);
    let a = Math.max(lo, tOf(k0 - 1)), b = Math.min(hi, tOf(k0 + 1));
    for (let i = 0; i < 28; i++) {
      const p = a + 0.381966 * (b - a), q = b - 0.381966 * (b - a);
      if (cost(p, tof, lead) < cost(q, tof, lead)) b = q; else a = p;
    }
    return (a + b) / 2;
  };

  /* ---- a departure flown, and moved to the height asked ---- */
  const shot = (dep: number, tof: number, lead: number): Shot | null => {
    const l = lambert(dep, tof, lead);
    if (!l) return null;
    const all = [...nodes, { t: dep, dv: dvComponents(nodeFrame(l.s), l.dv) }], tr = buildTrajectory(start, all, fly), f = found(tr, dep, moon);
    return f ? { nodes: all, tof, alt: f.moon.el.rp - M.R, y: f.sign * Math.sqrt(f.back.el.rp), tr, moon: f.moon, back: f.back } : null;
  };
  const passing = (dep: number, tof: number, alt: number): Shot | null => {
    let lo = 0, hi = M.soi * 1.2, best: Shot | null = null;
    for (let i = 0; i < 40 && hi - lo > 0.01; i++) {
      const x = (lo + hi) / 2, s = shot(dep, tof, x);
      if (s && s.alt >= alt) { hi = x; best = s; } else if (!s && x > M.soi * 0.7) hi = x; else lo = x;
    }
    return best && Math.abs(best.alt - alt) < 5 ? best : null;
  };

  /* ---- the time of flight ---- */
  const solve = (alt: number): Shot | null => {
    const lead = alt + 7000;
    /* the lap that is cheapest, then the cheapest instant of it for each time of flight, never past the two days: a lap is looked for
       short of their end by half of it (or by half a day, on a long orbit), so that instant can move with the time of flight */
    const lap = cheapest(from, from + WINDOW - Math.min(P / 2, WINDOW / 4), 3, lead);
    const lo = Math.max(from, lap - P / 2), hi = Math.min(from + WINDOW, lo + P);
    const f = (tof: number) => passing(cheapest(lo, hi, tof, lead), tof, alt);
    let a: Shot | null = null, b: Shot | null = null;
    for (let tof = TOF0; tof <= TOF1 && !b; tof += TOF_STEP) {
      const s = f(tof);
      if (s && s.y < want) a = s; else if (s && a) b = s;
    }
    if (!a || !b) return null;
    for (let i = 0; i < 60; i++) {
      const near = Math.abs(a.y - want) < Math.abs(b.y - want) ? a : b;
      if (Math.abs(near.y * near.y - want * want) < TOL && near.y > 0) return near;
      /* the secant's step and bisection by turns: the curve is smooth, and the bracket is kept */
      const t: number = i % 2 ? (a.tof + b.tof) / 2 : a.tof + (want - a.y) * (b.tof - a.tof) / (b.y - a.y), s = f(t);
      if (!s || !(b.tof - a.tof > 1e-10)) return null;
      if (s.y < want) a = s; else b = s;
    }
    return null;
  };

  /* ---- finished on the two goals themselves, by the solver every aiming ends in ---- */
  const finish = (s: Shot, alt: number): FreeReturn | null => {
    const idx = s.nodes.length - 1, seed = s.nodes.map((n, i) => (i === idx && ask.inPlane ? { t: n.t, dv: { ...n.dv, n: 0 } } : n));
    const goals: Goal[] = [{ kind: 'periselene', value: alt, tol: TOL }, { kind: 'return-perigee', value: perigee, tol: 1 }];
    /* the measures are of the plan's first visit to the Moon: a plan that has been there already keeps what the search found */
    const first = s.tr.segments.find(x => x.body === 'moon') === s.moon;
    const r = first ? refine(start, seed, idx, ask.inPlane ? ['p', 'r'] : ['p', 'n', 'r'], goals, fly, 40, 1500) : null;
    if (r && !r.converged) return null;
    const node = r ? r.nodes[idx]! : seed[idx]!, tr = r ? r.trajectory : s.tr, f = found(tr, node.t, moon);
    if (!f || f.sign < 0) return null;
    const toPeri = (x: Segment): number => x.t0 + timeBetween(x.el, x.el.nu, 0) * 1000;
    return { node, pass: toPeri(f.moon), back: Math.min(f.back.t1, toPeri(f.back)), alt: f.moon.el.rp - M.R, perigee: f.back.el.rp - E.R };
  };
  const one = (alt: number): FreeReturn | null => { const s = solve(alt); return s ? finish(s, alt) : null; };

  const got = one(ask.alt);
  if (got) return got;
  /* none there: the nearest height that has one, found between the height asked and one that does */
  const some = [100, 1000, 5000, 10000].sort((x, y) => Math.abs(x - ask.alt) - Math.abs(y - ask.alt)).find(x => one(x));
  if (some === undefined) return { refused: 'none', nearest: null };
  let good: number = some, bad = ask.alt;
  while (Math.abs(bad - good) > 100) { const mid: number = (bad + good) / 2; if (one(mid)) good = mid; else bad = mid; }
  const round = good < ask.alt ? Math.floor(good / 100) * 100 : Math.ceil(good / 100) * 100;
  return { refused: 'none', nearest: round > 0 && one(round) ? round : Math.round(good) };
}
