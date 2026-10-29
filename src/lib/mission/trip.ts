/* The tools for a trip from one body to another, for any pair (the first plan's Moon tools, after Kerbal Space Program's
   manoeuvre planner and its transfer-window planner): the burn that leaves a parking orbit on the hyperbola a porkchop cell asks
   for (porkchop.ts), and what each visit to a body does to the craft. The aiming at the body met and the insertion there are
   target.ts's (aimAt, insertionAt). Pure.

   The departure. A hyperbola that leaves with the excess velocity v∞ along Ŝ has its periapsis ν∞ = arccos(−1/e) behind its
   asymptote, e = 1 + r·v∞²/μ: so the burn point on the parking orbit is where the radius makes the angle ν∞ with Ŝ, and the
   hyperbola's plane is the one through that radius and Ŝ. The burn gives the hyperbola's speed at its periapsis, √(v∞² + 2μ/r),
   square to the radius, in that plane: along the orbit when the parking orbit's plane holds Ŝ, with a turn of the plane when it is
   a little out of it. The cone of points ν∞ from Ŝ meets the parking orbit's plane when Ŝ is within 180° − ν∞ of it (about 30° for
   a 3 km/s departure from 300 km); further out no point will do, and the burn is given along the orbit where the radius comes
   nearest, the asymptote off Ŝ by what is left. Of the passes of that point, the one taken leaves the sphere where the transfer
   asked for is then: a hyperbola outruns a straight line at v∞ from the body's centre, so the burn comes a little after the
   transfer's own departure date (half a day for the Earth, at 3 km/s from 300 km). */
import type { State, Vec3 } from '../types';
import type { Trajectory, Segment } from './patched';
import { encounters } from './patched';
import { elements, stateAt, timeBetween, timeFromPeri } from './conic';
import { applyDv, dvComponents, nodeFrame, type Dv } from './node';
import { lambertAlong } from './lambert';
import { propagate } from './uv';
import { rotate3, rotate3T, type M3 } from './frames';
import { add, angle, cross, dot, norm, scale, sub, unit } from './vec';

export interface Departure {
  /** the burn: when (UTC ms), its components (m/s) and the state it is given at, about the departure body */
  t: number;
  dv: Dv;
  s: State;
  /** whether the hyperbola leaves along the excess velocity asked; when not, how far off its asymptote is (rad) */
  exact: boolean;
  off: number;
}

/** points around the parking orbit the burn point is searched for at, before each crossing is halved down */
const SAMPLES = 720;

/** The burn that leaves a closed parking orbit (state `s` at `t`, about a body of GM `mu` whose sphere is `soi` km, in its axes) on
 *  the hyperbola whose excess velocity is `vinf` (km/s, the same axes), at the pass that best meets a transfer leaving the body's
 *  centre at `dep` (UTC ms). Null for an open orbit or no excess speed. */
export function departure(s: State, t: number, mu: number, soi: number, vinf: Vec3, dep: number): Departure | null {
  const el = elements(s, mu), w = norm(vinf);
  if (!(el.e < 1) || !(w > 0)) return null;
  const S = unit(vinf), hp = unit(el.h);
  const dir = (nu: number): Vec3 => ({ x: Math.cos(nu) * el.P.x + Math.sin(nu) * el.Q.x, y: Math.cos(nu) * el.P.y + Math.sin(nu) * el.Q.y, z: Math.cos(nu) * el.P.z + Math.sin(nu) * el.Q.z });
  const rAt = (nu: number): number => el.p / (1 + el.e * Math.cos(nu));
  /* the burn point's mismatch: the radius's angle to Ŝ less ν∞ there, as cosines */
  const f = (nu: number): number => dot(dir(nu), S) + mu / (mu + rAt(nu) * w * w);
  /* each crossing of the cone about Ŝ round the orbit, halved down; the burn at each, and the cheaper taken */
  let best: { nu: number; dv: Vec3; cost: number } | null = null, nearest = 0, least = Infinity;
  const burnAt = (nu: number, n: Vec3): Vec3 => {
    const r = rAt(nu), rh = dir(nu), vh = scale(unit(cross(n, rh)), Math.sqrt(w * w + 2 * mu / r));
    return sub(vh, stateAt(el, nu).v);
  };
  for (let k = 0; k < SAMPLES; k++) {
    const a = 2 * Math.PI * k / SAMPLES, b = 2 * Math.PI * (k + 1) / SAMPLES, fa = f(a), fb = f(b);
    if (Math.abs(fa) < least) { least = Math.abs(fa); nearest = a; }
    if (!(fa * fb <= 0) || fa === fb) continue;
    let lo = a, hi = b, flo = fa;
    for (let it = 0; it < 60; it++) {
      const mid = (lo + hi) / 2, fm = f(mid);
      if ((fm <= 0) === (flo <= 0)) { lo = mid; flo = fm; } else hi = mid;
    }
    const nu = (lo + hi) / 2, n = unit(cross(dir(nu), S));
    const dv = burnAt(nu, n), cost = norm(dv);
    if (!best || cost < best.cost) best = { nu, dv, cost };
  }
  let nu: number, dv: Vec3, off = 0;
  if (best) ({ nu, dv } = best);
  else {
    /* no point of the orbit is ν∞ from Ŝ: along the orbit where the radius comes nearest, and the asymptote as far off as that */
    nu = nearest;
    dv = burnAt(nu, hp);
    const r = rAt(nu), e = 1 + r * w * w / mu, inf = Math.acos(-1 / e), rh = dir(nu), th = cross(hp, rh);
    off = angle({ x: Math.cos(inf) * rh.x + Math.sin(inf) * th.x, y: Math.cos(inf) * rh.y + Math.sin(inf) * th.y, z: Math.cos(inf) * rh.z + Math.sin(inf) * th.z }, S);
  }
  /* the pass: the hyperbola reaches the sphere t_soi after its periapsis, where a line at v∞ from the centre would take soi/v∞ */
  const sb = stateAt(el, nu), h = elements({ r: sb.r, v: { x: sb.v.x + dv.x, y: sb.v.y + dv.y, z: sb.v.z + dv.z } }, mu);
  const nuSoi = Math.acos(Math.max(-1, Math.min(1, (h.p / soi - 1) / h.e)));
  const want = dep + (soi / w - timeFromPeri(h, nuSoi)) * 1000;
  const first = t + timeBetween(el, el.nu, nu) * 1000, period = el.period * 1000;
  const k = Math.max(0, Math.round((want - first) / period));
  return { t: first + k * period, dv: dvComponents(nodeFrame(sb), dv), s: sb, exact: !!best, off };
}

/** The departure to a point about the parent: the burn on the parking orbit (as `departure`) whose hyperbola, at the edge of the
 *  departure body's sphere, has the velocity a Lambert transfer from there needs to reach `aim` (km, the parent's axes) at `arrive`
 *  (UTC ms). Patched at a sphere of finite size, a hyperbola keeps some of its speed over v∞ there (3.14 km/s at the Earth's
 *  sphere for 3.0 at infinity), and the transfer leaves from the sphere's edge, not the centre, days later: given the transfer's
 *  own v∞, a cruise to Mars misses it by millions of km. So the excess velocity asked of the burn is corrected by what the craft
 *  has at the edge against what the transfer from there needs, until they agree (a few rounds). `body` is the departure body
 *  about the parent (its axes, ICRF), `turn` its axes into the parking orbit's (the mean equator at its epoch for the Earth),
 *  `muP` the parent's GM. */
export function departureTo(s: State, t: number, mu: number, soi: number, body: (ms: number) => State, turn: M3 | null, muP: number,
  aim: Vec3, dep: number, arrive: number, rounds = 10): (Departure & { miss: number }) | null {
  const local = (v: Vec3) => (turn ? rotate3(turn, v) : v), world = (v: Vec3) => (turn ? rotate3T(turn, v) : v);
  const a0 = body(dep), first = lambertAlong(a0.r, aim, (arrive - dep) / 1000, muP, cross(a0.r, a0.v));
  if (!first) return null;
  let vinf = sub(first.v1, a0.v), out: (Departure & { miss: number }) | null = null;
  for (let k = 0; k < rounds; k++) {
    const d = departure(s, t, mu, soi, local(vinf), dep);
    if (!d) return out;
    /* the hyperbola to the sphere's edge, and the craft there about the parent */
    const after = applyDv(d.s, d.dv), h = elements(after, mu), nuSoi = Math.acos(Math.max(-1, Math.min(1, (h.p / soi - 1) / h.e)));
    const ts = timeFromPeri(h, nuSoi), edge = propagate(after, ts, mu);
    if (!edge) return out;
    const tx = d.t + ts * 1000, b = body(tx), got = world(edge.v), at = add(world(edge.r), b.r);
    const need = lambertAlong(at, aim, (arrive - tx) / 1000, muP, cross(b.r, b.v));
    if (!need) return out;
    const fix = sub(sub(need.v1, b.v), got);
    out = { ...d, miss: norm(fix) };
    if (norm(fix) < 1e-7) break;
    vinf = add(vinf, fix);
  }
  return out;
}

/** Where to send a transfer so it meets the arrival body at a periapsis of radius `rp` (km), rather than through its centre: off the
 *  body's centre `at` (its place at arrival, about the parent), in its B-plane, by the impact parameter b = rp·√(1 + 2μ/(rp·v∞²)), on
 *  the side that makes the arrival go round the way the transfer does (B̂ = Ŝ × Ĥ, Ŝ the excess velocity `into` along, Ĥ the
 *  transfer's angular momentum). A transfer aimed through the centre comes in straight down: there the periapsis grows only as
 *  the square of the miss, and an aim solved from it cannot start. */
export function arrivalPoint(at: Vec3, into: Vec3, transferH: Vec3, mu: number, rp: number): Vec3 {
  const w = norm(into), b = rp * Math.sqrt(1 + 2 * mu / (rp * w * w));
  return add(at, scale(unit(cross(unit(into), unit(transferH))), b));
}

/* ---- a visit ---------------------------------------------------------------------------------------------------------------- */

export interface Visit<Id extends string = string> {
  body: Id;
  /** the closest approach on the way in (patched.ts, encounters): when, how high above the body (km), on its ground or not */
  t: number;
  alt: number;
  impact: boolean;
  /** the excess speed coming in, and going out (km/s): null for an arc that does not come from far (or go far): an orbit about the
   *  body, or a plan that ends inside its sphere */
  vinfIn: number | null;
  vinfOut: number | null;
  /** the angle the visit turns the craft's excess velocity through (rad), in to out */
  turn: number | null;
  /** the arc about the parent the craft leaves on, or null */
  after: number | null;
}

/** An arc's excess velocity on its way in (−1) or out (+1): along its asymptote, at √(2ε); null for a closed arc. */
export function excess(g: Pick<Segment<string>, 'el'>, sense: 1 | -1): Vec3 | null {
  const el = g.el;
  if (!(el.e > 1)) return null;
  const s = sense * Math.sqrt(1 - 1 / (el.e * el.e)), c = el.e - 1 / el.e, w = Math.sqrt(-el.mu / el.a);
  return scale(unit({ x: -s * el.P.x + c * el.Q.x, y: -s * el.P.y + c * el.Q.y, z: -s * el.P.z + c * el.Q.z }), w);
}

/** What each visit (patched.ts, encounters) does to the craft: its periapsis, its excess speed in and out, the turn, and the arc it
 *  leaves on. */
export function visits<Id extends string>(tr: Trajectory<Id>): Visit<Id>[] {
  return encounters(tr).map(e => {
    const F = tr.segments[e.first]!, L = tr.segments[e.last]!, B = tr.sky.bodies[e.body];
    const vin = excess(F, -1), vout = L.end === 'soi-out' ? excess(L, 1) : null;
    const speed = (g: Segment<Id>) => Math.sqrt(-g.el.mu / g.el.a);
    return {
      body: e.body, t: e.t, alt: e.d - B.R, impact: e.impact,
      vinfIn: vin ? speed(F) : null, vinfOut: vout ? speed(L) : null,
      turn: vin && vout ? angle(vin, vout) : null,
      after: L.end === 'soi-out' && e.last + 1 < tr.segments.length ? e.last + 1 : null
    };
  });
}
