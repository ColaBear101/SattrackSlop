/* Nodes the planner can place by itself, as KSP's manoeuvre tools do, and the refinement that aims a node at a target.

   Quick nodes are worked out on the arc they sit on, in closed form: an apse burn is along the velocity (the flight
   path is horizontal there), a plane change is the velocity turned about the radius at a point both planes share.

   Refinement solves for a node's components (and, if asked, its time) so the flown trajectory meets targets (a
   periselene height, an inclination at the Moon, a perigee height on the way back). Each target is measured by flying
   the whole plan through buildTrajectory, so what is aimed at is exactly what is drawn. The solver is Gauss–Newton with
   finite-difference derivatives and Levenberg's damping: a TLI's periselene moves thousands of kilometres for a metre a
   second, so an undamped step overshoots. It stops when every residual is inside its tolerance, or says it could not. */
import type { State, Vec3 } from '../types';
import { BODIES, MOON, R_EARTH, R_MOON, type BodyId } from './bodies';
import { elements, timeBetween, nuOfDirection, stateAt, type Elements } from './conic';
import { propagate } from './uv';
import { nodeFrame, dvComponents, type Dv } from './node';
import { buildTrajectory, type PatchOptions, type PlanNode, type Start, type Trajectory } from './patched';
import { cross, dot, norm, rotate, sub, unit } from './vec';
import { j2000ToModMatrix, rotate3 } from './frames';
import { moonBody } from './ephem';

export interface Placed { t: number; dv: Dv; s: State }

/** The state on an arc `dt` seconds after (s, t). */
const after = (s: State, dt: number, mu: number): State => (dt === 0 ? s : propagate(s, dt, mu)!);

/** The next instant (ms, at or after t) the arc passes periapsis or apoapsis, with the state there. Null for an
 *  apoapsis of an open orbit. */
export function nextApsis(s: State, t: number, mu: number, which: 'peri' | 'apo'): { t: number; s: State } | null {
  const el = elements(s, mu);
  if (which === 'apo' && !(el.e < 1)) return null;
  const nu = which === 'peri' ? 0 : Math.PI;
  const dt = timeBetween(el, el.nu, nu);
  if (!isFinite(dt)) return null;
  return { t: t + dt * 1000, s: after(s, dt, mu) };
}

/** The next crossing (ms) of a reference plane (unit normal n), ascending (going to the side n points to) or
 *  descending. Null when the orbit lies in that plane. */
export function nextPlaneCrossing(s: State, t: number, mu: number, n: Vec3, which: 'asc' | 'desc'): { t: number; s: State } | null {
  const el = elements(s, mu);
  const hh = unit(el.h);
  const line = cross(n, hh);
  if (norm(line) < 1e-9) return null;
  let nu = nuOfDirection(el, line);
  if (which === 'desc') nu = nu + Math.PI;
  const dt = timeBetween(el, el.nu, el.e < 1 ? nu : Math.atan2(Math.sin(nu), Math.cos(nu)));
  if (!isFinite(dt)) return null;
  return { t: t + dt * 1000, s: after(s, dt, mu) };
}

/** Circularize at the next apoapsis or periapsis. */
export function circularize(s: State, t: number, mu: number, at: 'peri' | 'apo'): Placed | null {
  const a = nextApsis(s, t, mu, at);
  if (!a) return null;
  const r = norm(a.s.r), v = norm(a.s.v);
  return { t: a.t, s: a.s, dv: { p: (Math.sqrt(mu / r) - v) * 1000, n: 0, r: 0 } };
}

/** At the next periapsis (or apoapsis), set the opposite apse to `radius` km. */
export function setOppositeApse(s: State, t: number, mu: number, at: 'peri' | 'apo', radius: number): Placed | null {
  const a = nextApsis(s, t, mu, at);
  if (!a || !(radius > 0)) return null;
  const r = norm(a.s.r), v = norm(a.s.v);
  const want = Math.sqrt(mu * (2 / r - 2 / (r + radius)));
  return { t: a.t, s: a.s, dv: { p: (want - v) * 1000, n: 0, r: 0 } };
}

/** Turn the plane onto the plane of unit normal `target` at the next point both planes share (of the two, the one
 *  first reached; `farther` takes the one with the larger radius, where the turn is cheaper). The velocity is turned
 *  about the radius, so the shape of the orbit and the radial speed are kept. */
export function matchPlane(s: State, t: number, mu: number, target: Vec3, farther = false): Placed | null {
  const n = unit(target);
  const el = elements(s, mu);
  const hh = unit(el.h);
  const theta = Math.atan2(norm(cross(hh, n)), dot(hh, n));
  if (theta < 1e-12) return null;
  const a = nextPlaneCrossing(s, t, mu, n, 'asc'), b = nextPlaneCrossing(s, t, mu, n, 'desc');
  const cands = [a, b].filter((c): c is { t: number; s: State } => !!c);
  if (!cands.length) return null;
  cands.sort((x, y) => farther ? norm(y.s.r) - norm(x.s.r) : x.t - y.t);
  const c = cands[0]!;
  const rh = unit(c.s.r);
  /* of the two turns about r̂, the one that lands the angular momentum on the target */
  let best: State | null = null, bestDot = -Infinity;
  for (const sg of [1, -1]) {
    const v2 = rotate(c.s.v, rh, sg * theta);
    const d = dot(unit(cross(c.s.r, v2)), n);
    if (d > bestDot) { bestDot = d; best = { r: c.s.r, v: v2 }; }
  }
  return { t: c.t, s: c.s, dv: dvComponents(nodeFrame(c.s), sub(best!.v, c.s.v)) };
}

/** Lunar orbit insertion at the first Moon arc's periselene: capture into an orbit with that periselene and the
 *  aposelene asked (omitted: circular). Null when the trajectory never reaches the Moon. */
export function lunarInsertion(tr: Trajectory, aposeleneAlt?: number): Placed | null {
  const g = tr.segments.find(x => x.body === 'moon');
  if (!g) return null;
  const el = g.el;
  const dt = el.e < 1 ? timeBetween(el, el.nu, 0) : el.nu < 0 ? timeBetween(el, el.nu, 0) : NaN;
  if (!isFinite(dt)) return null;
  const t = g.t0 + dt * 1000;
  if (t > g.t1 && g.end !== 'impact') return null;
  const s = stateAt(el, 0);
  const rp = el.rp;
  if (!(rp > R_MOON)) return null;
  const ra = aposeleneAlt === undefined ? rp : Math.max(rp, R_MOON + aposeleneAlt);
  const v = norm(s.v), want = Math.sqrt(MOON.mu * (2 / rp - 2 / (rp + ra)));
  return { t, s, dv: { p: (want - v) * 1000, n: 0, r: 0 } };
}

/* ---- measuring a flown plan ------------------------------------------------------------------------------- */

/** The lunar pole (the Moon's spin axis) in the planner's frame at an instant: body.js's IAU orientation, which is
 *  referred to ICRF, precessed to the mean equator of date. */
export function lunarPole(ms: number): Vec3 {
  const o = moonBody().orientation(new Date(ms));
  const p = { x: Math.cos(o.dec) * Math.cos(o.ra), y: Math.cos(o.dec) * Math.sin(o.ra), z: Math.sin(o.dec) };
  return rotate3(j2000ToModMatrix(ms), p);
}

export type MeasureKind = 'periselene' | 'lunar-inclination' | 'return-perigee' | 'apoapsis' | 'periapsis' | 'inclination' | 'bdott' | 'bdotr';

/* ---- the B-plane ------------------------------------------------------------------------------------------------------------
   The plane through the Moon's centre square to the incoming asymptote. Where the asymptote pierces it, B, fixes the flyby: |B| is
   the impact parameter (and so the periselene, for a given v∞) and its direction the plane of the flyby (and so the inclination).
   B moves almost in proportion to the departure burn, where the periselene and the inclination do not (near an equatorial
   arrival the inclination hardly moves at all for a sideways push), so a far goal is aimed at in B first and polished after.
   Ŝ, the asymptote's direction, is (P + √(e² − 1)·Q)/e; T̂ = Ŝ × k̂ / |Ŝ × k̂| with k̂ the lunar pole, R̂ = Ŝ × T̂; B̂ = Ŝ × ĥ
   and |B| = −a·√(e² − 1). With B at angle θ from T̂, the orbit's normal is B̂ × Ŝ, so cos i = cos θ · sin δ, δ the angle between
   Ŝ and the pole: an inclination i is reachable only when |cos i| ≤ sin δ. */
export interface BPlane { S: Vec3; T: Vec3; R: Vec3; bt: number; br: number; b: number; vinf: number; delta: number }

export function bPlane(tr: Trajectory): BPlane | null {
  const g = tr.segments.find(x => x.body === 'moon');
  if (!g || !(g.el.e > 1)) return null;
  const el = g.el, k = Math.sqrt(el.e * el.e - 1);
  const S = unit({ x: el.P.x + k * el.Q.x, y: el.P.y + k * el.Q.y, z: el.P.z + k * el.Q.z });
  const pole = lunarPole(g.t0);
  const Tn = cross(S, pole);
  if (!(norm(Tn) > 1e-9)) return null;
  const T = unit(Tn), R = cross(S, T);
  const hh = unit(el.h), Bh = cross(S, hh), b = -el.a * k;
  return { S, T, R, bt: b * dot(Bh, T), br: b * dot(Bh, R), b, vinf: Math.sqrt(-MOON.mu / el.a), delta: Math.acos(Math.max(-1, Math.min(1, dot(S, pole)))) };
}

/** The B-vector (B·T, B·R) that gives a periselene height and, if asked, an inclination to the lunar equator, for an approach
 *  along `bp`'s asymptote at its v∞; of the two that give the inclination, the one nearer B's present direction. Null when the
 *  inclination cannot be had from this approach. */
export function bTarget(bp: BPlane, periAlt: number, incl?: number): { bt: number; br: number } | null {
  const rp = R_MOON + periAlt, v2 = bp.vinf * bp.vinf;
  const b = rp * Math.sqrt(1 + 2 * MOON.mu / (rp * v2));
  let theta: number;
  if (incl === undefined) theta = Math.atan2(bp.br, bp.bt);
  else {
    const c = Math.cos(incl) / Math.sin(bp.delta);
    if (!(Math.abs(c) <= 1)) return null;
    const t0 = Math.acos(c), now = Math.atan2(bp.br, bp.bt);
    const d = (a: number) => Math.abs(Math.atan2(Math.sin(a - now), Math.cos(a - now)));
    theta = d(t0) <= d(-t0) ? t0 : -t0;
  }
  return { bt: b * Math.cos(theta), br: b * Math.sin(theta) };
}

/** Aim a node (the TLI, usually) at a periselene height and, if asked, an inclination: in the B-plane first, then on the two
 *  goals themselves. */
export function aimAtMoon(start: Start, nodes: readonly PlanNode[], idx: number, periAlt: number, incl: number | undefined, opts: PatchOptions,
  tol = { alt: 1, incl: 0.05 * Math.PI / 180 }): RefineResult & { unreachable?: boolean; reach?: [number, number] } {
  const tr0 = buildTrajectory(start, nodes, opts);
  const vars: Var[] = ['p', 'n', 'r'];
  /* a periselene alone: the plain solve is quicker (its goal is nearly linear in the prograde component) */
  if (incl === undefined) return refine(start, nodes, idx, vars, [{ kind: 'periselene', value: periAlt, tol: tol.alt }], opts);
  let cur = nodes;
  let spent = 0;
  const bp = bPlane(tr0);
  /* the inclinations this approach can give: cos i between ±sin δ */
  const reach: [number, number] | undefined = bp ? [Math.acos(Math.sin(bp.delta)), Math.PI - Math.acos(Math.sin(bp.delta))] : undefined;
  if (bp) {
    const want = bTarget(bp, periAlt, incl);
    if (!want) return { nodes: [...nodes], converged: false, residuals: [], iterations: 0, trajectory: tr0, unreachable: true, reach, flights: 1 };
    const r = refine(start, cur, idx, vars, [{ kind: 'bdott', value: want.bt, tol: 5 }, { kind: 'bdotr', value: want.br, tol: 5 }], opts);
    spent += r.flights ?? 0;
    cur = r.nodes;
  }
  const goals: Goal[] = [{ kind: 'periselene', value: periAlt, tol: tol.alt }, { kind: 'lunar-inclination', value: incl, tol: tol.incl }];
  const fin = refine(start, cur, idx, vars, goals, opts);
  return { ...fin, reach, flights: spent + (fin.flights ?? 0) };
}

export interface Goal {
  kind: MeasureKind;
  /** km for heights, radians for angles */
  value: number;
  /** a residual inside this is met (km or radians) */
  tol: number;
}

/** What a flown trajectory gives for one measure, or NaN when it does not have it (no Moon arc, no return). */
export function measure(tr: Trajectory, kind: MeasureKind): number {
  const segs = tr.segments;
  const moonIdx = segs.findIndex(g => g.body === 'moon');
  if (kind === 'periselene') {
    if (moonIdx < 0) return tr.closest ? tr.closest.d - R_MOON : NaN;
    return segs[moonIdx]!.el.rp - R_MOON;
  }
  if (kind === 'lunar-inclination') {
    if (moonIdx < 0) return NaN;
    const g = segs[moonIdx]!;
    const pole = lunarPole(g.t0), hh = unit(g.el.h);
    return Math.atan2(norm(cross(hh, pole)), dot(hh, pole));
  }
  if (kind === 'return-perigee') {
    const back = segs.find((g, i) => i > moonIdx && moonIdx >= 0 && g.body === 'earth');
    return back ? back.el.rp - R_EARTH : NaN;
  }
  if (kind === 'bdott' || kind === 'bdotr') {
    const bp = bPlane(tr);
    return bp ? (kind === 'bdott' ? bp.bt : bp.br) : NaN;
  }
  const last = segs[segs.length - 1];
  if (!last) return NaN;
  const B = BODIES[last.body];
  const el: Elements = elements(last.s0, B.mu);
  if (kind === 'apoapsis') return el.ra - B.R;
  if (kind === 'periapsis') return el.rp - B.R;
  return el.i;
}

export type Var = 'p' | 'n' | 'r' | 't';

export interface RefineResult {
  nodes: PlanNode[];
  converged: boolean;
  residuals: number[];
  iterations: number;
  trajectory: Trajectory;
  /** how many trajectories the whole solve flew */
  flights?: number;
}

/** Aim node `idx` of the plan at the goals by moving the variables named. Δv variables are m/s, time is ms.
 *  A goal far from where the plan is (turning an arrival from an equatorial to a polar orbit swings the approach round
 *  the Moon) is too far for one solve, so when the direct solve stops short the goals are approached by continuation:
 *  from what the plan measures now towards the goals in steps, each solved from the last, a step halved when it fails. */
export function refine(start: Start, nodes: readonly PlanNode[], idx: number, vars: readonly Var[], goals: readonly Goal[], opts: PatchOptions,
  maxIter = 40, maxFlights = 6000): RefineResult {
  /* every trajectory flown counts against one budget, direct solve and continuation together: a goal that cannot be met costs
     a few seconds at most, never minutes (a page must not freeze on it) */
  const budget = { left: maxFlights };
  const done = (r: RefineResult): RefineResult => ({ ...r, flights: maxFlights - budget.left });
  /* the direct solve gets a few steps: near goals converge in two or three; far ones are not worth more before continuation */
  const direct = refineOnce(start, nodes, idx, vars, goals, opts, Math.min(maxIter, 8), budget);
  if (direct.converged || budget.left <= 0) return done(direct);
  const tr0 = buildTrajectory(start, nodes, opts);
  const m0 = goals.map(g => measure(tr0, g.kind));
  if (m0.some(x => !isFinite(x))) return done(direct);
  let at = 0, step = 0.25, cur: PlanNode[] = nodes.map(n => ({ t: n.t, dv: { ...n.dv } }));
  let last: RefineResult | null = null;
  for (let guard = 0; guard < 60 && at < 1 && budget.left > 0; guard++) {
    const to = Math.min(1, at + step);
    /* the steps on the way need only be near their marks (twenty tolerances); the last is held to the goals' own */
    const mid = goals.map((g, k) => ({ kind: g.kind, value: m0[k]! + (g.value - m0[k]!) * to, tol: to < 1 ? g.tol * 20 : g.tol }));
    const r = refineOnce(start, cur, idx, vars, mid, opts, maxIter, budget);
    if (r.converged) { cur = r.nodes; at = to; last = r; step = Math.min(0.5, step * 2); }
    else { step /= 2; if (step < 1 / 512) break; }
  }
  if (at >= 1 && last) return done(last);
  return done(last && !direct.converged && cost(last, goals) < cost(direct, goals) ? { ...last, converged: false } : direct);
}

const cost = (r: RefineResult, goals: readonly Goal[]) => r.residuals.reduce((a, x, k) => a + (x / goals[k]!.tol) ** 2, 0);

function refineOnce(start: Start, nodes: readonly PlanNode[], idx: number, vars: readonly Var[], goals: readonly Goal[], opts: PatchOptions,
  maxIter: number, budget: { left: number }): RefineResult {
  let cur = nodes.map(n => ({ t: n.t, dv: { ...n.dv } }));
  const fly = (ns: PlanNode[]) => { budget.left--; return buildTrajectory(start, ns, opts); };
  const res = (tr: Trajectory) => goals.map(g => {
    const m = measure(tr, g.kind);
    return isFinite(m) ? m - g.value : NaN;
  });
  const get = (ns: PlanNode[], v: Var) => v === 't' ? ns[idx]!.t : ns[idx]!.dv[v];
  const set = (ns: PlanNode[], v: Var, x: number): PlanNode[] => ns.map((n, i) => i !== idx ? n : v === 't' ? { t: x, dv: { ...n.dv } } : { t: n.t, dv: { ...n.dv, [v]: x } });
  const step = (v: Var) => v === 't' ? 1000 : 0.01;
  let tr = fly(cur), r = res(tr), lam = 1e-3, it = 0;
  const cost = (rr: number[]) => rr.reduce((a, x, k) => a + (x / goals[k]!.tol) ** 2, 0);
  for (; it < maxIter; it++) {
    if (r.every((x, k) => Math.abs(x) <= goals[k]!.tol)) return { nodes: cur, converged: true, residuals: r, iterations: it, trajectory: tr };
    if (r.some(x => !isFinite(x)) || budget.left <= 0) break;
    /* the Jacobian, by central differences, in tolerance units so goals of different kinds weigh alike */
    const J: number[][] = goals.map(() => vars.map(() => 0));
    for (let j = 0; j < vars.length; j++) {
      const v = vars[j]!, h = step(v), x0 = get(cur, v);
      const rp = res(fly(set(cur, v, x0 + h))), rm = res(fly(set(cur, v, x0 - h)));
      for (let k = 0; k < goals.length; k++) J[k]![j] = (rp[k]! - rm[k]!) / (2 * h) / goals[k]!.tol;
    }
    const rs = r.map((x, k) => x / goals[k]!.tol);
    /* (JᵀJ + λ·diag(JᵀJ)) δ = −Jᵀr, for the few variables there are */
    const n = vars.length;
    const A: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
    const g = new Array<number>(n).fill(0);
    for (let a = 0; a < n; a++) {
      for (let b = 0; b < n; b++) for (let k = 0; k < goals.length; k++) A[a]![b]! += J[k]![a]! * J[k]![b]!;
      for (let k = 0; k < goals.length; k++) g[a]! -= J[k]![a]! * rs[k]!;
    }
    let accepted = false;
    for (let tries = 0; tries < 12 && !accepted && budget.left > 0; tries++) {
      const M = A.map((row, a) => row.map((x, b) => a === b ? x * (1 + lam) + 1e-12 : x));
      const delta = solveSmall(M, g);
      if (!delta) { lam *= 10; continue; }
      let trial = cur;
      for (let j = 0; j < n; j++) trial = set(trial, vars[j]!, get(trial, vars[j]!) + delta[j]!);
      const ttr = fly(trial), tr2 = res(ttr);
      if (tr2.every(isFinite) && cost(tr2) < cost(r)) { cur = trial; tr = ttr; r = tr2; lam = Math.max(lam / 10, 1e-9); accepted = true; }
      else lam *= 10;
    }
    if (!accepted) break;
  }
  const ok = r.every((x, k) => Math.abs(x) <= goals[k]!.tol);
  return { nodes: cur, converged: ok, residuals: r, iterations: it, trajectory: tr };
}

/** Gaussian elimination with partial pivoting, for the 1-4 unknowns refinement has. */
function solveSmall(A: number[][], b: number[]): number[] | null {
  const n = b.length, M = A.map((row, i) => [...row, b[i]!]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r]![c]!) > Math.abs(M[p]![c]!)) p = r;
    if (!(Math.abs(M[p]![c]!) > 1e-300)) return null;
    [M[c], M[p]] = [M[p]!, M[c]!];
    for (let r = c + 1; r < n; r++) {
      const f = M[r]![c]! / M[c]![c]!;
      for (let k = c; k <= n; k++) M[r]![k]! -= f * M[c]![k]!;
    }
  }
  const x = new Array<number>(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let s = M[r]![n]!;
    for (let k = r + 1; k < n; k++) s -= M[r]![k]! * x[k]!;
    x[r] = s / M[r]![r]!;
  }
  return x.every(isFinite) ? x : null;
}

export type { BodyId };
