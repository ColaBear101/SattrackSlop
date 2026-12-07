/* Dormand–Prince 5(4), with its step control and event location: verification/reference/integrate.js's dopri5, moved into the
   planner's maths for the check with every body's pull (fullpull.ts), operation for operation, so that tests/mission/fullpull.test.ts
   can hold the two to the bit. The reference stays where it is, apart from the planner, as the node suite's yardstick.

     [DP]  J. R. Dormand & P. J. Prince, "A family of embedded Runge-Kutta formulae", J. Comput. Appl. Math. 6 (1980) 19-26: the
           seven-stage FSAL pair RK5(4)7M.
     [HNW] E. Hairer, S. P. Norsett & G. Wanner, Solving Ordinary Differential Equations I (2nd ed., Springer 1993): sec. II.4
           (error norm, step-size factor, starting step size) and sec. II.5 (the DOPRI5 tableau).

   One addition, `onStep`: called after each accepted step with where it began and ended, it can end the integration at a point of
   its own (fullpull.ts finds a periapsis or an impact in the step with `refine`, as the reference locates its one event). Without it
   this is the reference. Pure. */

export type Deriv = (t: number, y: Float64Array) => ArrayLike<number>;

/* the Butcher tableau of RK5(4)7M [DP], as exact rationals; row 7 of `a` equals b (first same as last), e = b - bHat */
const C = [0, 1 / 5, 3 / 10, 4 / 5, 8 / 9, 1, 1];
const A: number[][] = [
  [],
  [1 / 5],
  [3 / 40, 9 / 40],
  [44 / 45, -56 / 15, 32 / 9],
  [19372 / 6561, -25360 / 2187, 64448 / 6561, -212 / 729],
  [9017 / 3168, -355 / 33, 46732 / 5247, 49 / 176, -5103 / 18656],
  [35 / 384, 0, 500 / 1113, 125 / 192, -2187 / 6784, 11 / 84]
];
const E = [71 / 57600, 0, -71 / 16695, 71 / 1920, -17253 / 339200, 22 / 525, -1 / 40];

/** One step of size h (signed) from (t, y), k1 = f(t, y) given: the 5th-order solution, k7 = f(t + h, y5) and the error norm of
 *  [HNW II.4] in its max form. */
export function dpStep(f: Deriv, t: number, y: ArrayLike<number>, h: number, k1: ArrayLike<number>, rtol: number, atol: number):
  { y: Float64Array; k7: ArrayLike<number>; err: number } {
  const n = y.length, k: ArrayLike<number>[] = [k1];
  let ys: Float64Array = new Float64Array(n);
  for (let s = 1; s < 7; s++) {
    const row = A[s]!;
    ys = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      let acc = 0;
      for (let j = 0; j < s; j++) acc += row[j]! * k[j]![i]!;
      ys[i] = y[i]! + h * acc;
    }
    k.push(f(t + C[s]! * h, ys));
  }
  let err = 0;
  for (let i = 0; i < n; i++) {
    let acc = 0;
    for (let j = 0; j < 7; j++) acc += E[j]! * k[j]![i]!;
    err = Math.max(err, Math.abs(h * acc) / (atol + rtol * Math.max(Math.abs(y[i]!), Math.abs(ys[i]!))));
  }
  return { y: ys, k7: k[6]!, err };
}

/* the starting step size [HNW II.4]: an Euler probe of the solution's scale and its derivative's */
function startStep(f: Deriv, t: number, y: Float64Array, k1: ArrayLike<number>, dir: number, rtol: number, atol: number): number {
  const n = y.length, rms = (g: (i: number) => number) => { let s = 0; for (let i = 0; i < n; i++) s += g(i) ** 2; return Math.sqrt(s / n); };
  const sc = (i: number) => atol + rtol * Math.abs(y[i]!);
  const d0 = rms(i => y[i]! / sc(i)), d1 = rms(i => k1[i]! / sc(i));
  const h0 = d0 < 1e-5 || d1 < 1e-5 ? 1e-6 : 0.01 * d0 / d1;
  const y1 = new Float64Array(n);
  for (let i = 0; i < n; i++) y1[i] = y[i]! + dir * h0 * k1[i]!;
  const k2 = f(t + dir * h0, y1);
  const d2 = rms(i => (k2[i]! - k1[i]!) / sc(i)) / h0, m = Math.max(d1, d2);
  const h1 = m <= 1e-15 ? Math.max(1e-6, h0 * 1e-3) : Math.pow(0.01 / m, 1 / 5);
  return Math.min(100 * h0, h1);
}

/* a sign change of the event function across one accepted step (+1: rising only, -1: falling only, 0: either); a step that starts
   exactly on zero does not count again */
function crosses(g0: number, g1: number, direction: number): boolean {
  const up = g0 < 0 && g1 >= 0, down = g0 > 0 && g1 <= 0;
  return direction > 0 ? up : direction < 0 ? down : up || down;
}

/** Where in one accepted step (from (t, y), k1 given, of signed size H) the sign of g first changes from g0's: bisection on the
 *  sub-step's length, each trial a fresh single step from the step's start (shorter than the accepted step, so at least as
 *  accurate), to `tol` seconds. The far end of the bracket: the first point past the change. */
export function refine(f: Deriv, g: (t: number, y: Float64Array) => number, t: number, y: ArrayLike<number>, k1: ArrayLike<number>, H: number,
  g0: number, tEnd: number, yEnd: Float64Array, tol: number, rtol: number, atol: number): { t: number; y: Float64Array } {
  let lo = 0, hi = 1, yHi = yEnd;
  while ((hi - lo) * Math.abs(H) > tol) {
    const mid = 0.5 * (lo + hi), ym = dpStep(f, t, y, mid * H, k1, rtol, atol).y;
    const gm = g(t + mid * H, ym);
    if (gm !== 0 && (gm < 0) === (g0 < 0)) lo = mid;
    else { hi = mid; yHi = ym; }
  }
  return { t: hi === 1 ? tEnd : t + hi * H, y: yHi };
}

export interface DopriOptions {
  rtol?: number; atol?: number; h0?: number; hmax?: number; maxSteps?: number;
  event?: (t: number, y: Float64Array) => number; direction?: number; terminal?: boolean; eventTol?: number;
  /** after each accepted step, from (t, y) with k1 = f(t, y), of signed size h, to (tNew, yNew): a point returned ends the
   *  integration there */
  onStep?: (t: number, y: Float64Array, k1: ArrayLike<number>, h: number, tNew: number, yNew: Float64Array) => { t: number; y: Float64Array } | void;
}
export interface DopriResult { t: number; y: Float64Array; steps: number; rejected: number; events: { t: number; y: Float64Array }[]; event?: { t: number; y: Float64Array }; stopped?: boolean }

/** dy/dt = f(t, y) from t0 to t1 (either way). Step control [HNW II.4]: accept when err <= 1; the next step is h * 0.9 err^(-1/5),
 *  clamped to [0.2, 5] (and to at most 1 straight after a rejection). `event` is checked at every accepted step; with `terminal` the
 *  integration stops at the first located event. A sign change that comes and goes within one step is not seen: bound the step
 *  with hmax if needed. */
export function dopri5(f: Deriv, t0: number, y0: ArrayLike<number>, t1: number, opts: DopriOptions = {}): DopriResult {
  const o = opts;
  const rtol = o.rtol ?? 1e-12, atol = o.atol ?? 1e-12, maxSteps = o.maxSteps ?? 5e6;
  const dir = t1 >= t0 ? 1 : -1, span = Math.abs(t1 - t0), hmax = Math.abs(o.hmax ?? span);
  const ev = typeof o.event === 'function' ? o.event : null, evTol = o.eventTol ?? 1e-6;
  const events: { t: number; y: Float64Array }[] = [];
  let t = t0, y: Float64Array = Float64Array.from(y0), steps = 0, rejected = 0;
  if (span === 0) return { t, y, steps, rejected, events };
  let k1 = f(t, y);
  let h = Math.min(o.h0 != null ? Math.abs(o.h0) : startStep(f, t, y, k1, dir, rtol, atol), hmax, span);
  let g0 = ev ? ev(t, y) : 0, afterReject = false;
  for (;;) {
    if (steps + rejected >= maxSteps) throw new Error(`dopri5: maxSteps (${maxSteps}) reached at t = ${t}`);
    const rest = Math.abs(t1 - t), last = h >= rest;
    if (last) h = rest;
    const st = dpStep(f, t, y, dir * h, k1, rtol, atol);
    if (Number.isNaN(st.err)) throw new Error(`dopri5: non-finite derivative near t = ${t}`);
    if (st.err > 1) {
      rejected++; afterReject = true;
      h *= Math.max(0.2, 0.9 * Math.pow(st.err, -0.2));
      if (h <= 1e-14 * Math.max(Math.abs(t), span)) throw new Error(`dopri5: step size underflow at t = ${t}`);
      continue;
    }
    const tNew = last ? t1 : t + dir * h;
    if (ev) {
      const g1 = ev(tNew, st.y);
      if (crosses(g0, g1, o.direction || 0)) {
        const hit = refine(f, ev, t, y, k1, dir * h, g0, tNew, st.y, evTol, rtol, atol);
        events.push(hit);
        if (o.terminal) return { t: hit.t, y: hit.y, steps: steps + 1, rejected, events, event: hit };
      }
      g0 = g1;
    }
    if (o.onStep) {
      const stop = o.onStep(t, y, k1, dir * h, tNew, st.y);
      if (stop) return { t: stop.t, y: stop.y, steps: steps + 1, rejected, events, stopped: true };
    }
    t = tNew; y = st.y; k1 = st.k7; steps++;
    if (last) break;
    const fac = Math.min(afterReject ? 1 : 5, Math.max(0.2, 0.9 * Math.pow(st.err, -0.2)));
    h = Math.min(hmax, h * fac);
    afterReject = false;
  }
  return { t, y, steps, rejected, events };
}
