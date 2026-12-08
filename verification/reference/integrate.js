'use strict';
// Independent reference for the mission planner (verification only, never shipped): an
// adaptive Dormand-Prince 5(4) integrator and point-mass force models, to fly a patched-conic
// trajectory through a gravity model and see where it really goes.
//
//   [DP]  J. R. Dormand & P. J. Prince, "A family of embedded Runge-Kutta formulae",
//         J. Comput. Appl. Math. 6 (1980) 19-26: the seven-stage FSAL pair RK5(4)7M.
//   [HNW] E. Hairer, S. P. Norsett & G. Wanner, Solving Ordinary Differential Equations I
//         (2nd ed., Springer 1993): sec. II.4 (error norm, step-size factor, starting step
//         size) and sec. II.5 (the DOPRI5 tableau).
//   [MD]  Murray & Dermott, Solar System Dynamics (CUP 1999), ch. 6: the direct and indirect
//         parts of a third body's pull in a frame centred on the primary.
// States are arrays (plain or Float64Array); km, km/s, s.

// Butcher tableau of RK5(4)7M [DP], as exact rationals. Row i of `a` holds a_ij (j < i). Row 7
// equals b: the 5th-order solution is the input of the last stage, so k7 = f(t + h, y_n+1) is
// the next step's k1 ("first same as last"). e = b - bHat weights the error estimate.
const DOPRI5 = {
  c: [0, 1 / 5, 3 / 10, 4 / 5, 8 / 9, 1, 1],
  a: [
    [],
    [1 / 5],
    [3 / 40, 9 / 40],
    [44 / 45, -56 / 15, 32 / 9],
    [19372 / 6561, -25360 / 2187, 64448 / 6561, -212 / 729],
    [9017 / 3168, -355 / 33, 46732 / 5247, 49 / 176, -5103 / 18656],
    [35 / 384, 0, 500 / 1113, 125 / 192, -2187 / 6784, 11 / 84],
  ],
  b: [35 / 384, 0, 500 / 1113, 125 / 192, -2187 / 6784, 11 / 84, 0],                   // order 5 (kept)
  bHat: [5179 / 57600, 0, 7571 / 16695, 393 / 640, -92097 / 339200, 187 / 2100, 1 / 40], // order 4 (embedded)
  e: [71 / 57600, 0, -71 / 16695, 71 / 1920, -17253 / 339200, 22 / 525, -1 / 40],
};

// One step of size h (signed) from (t, y), k1 = f(t, y) given. Returns the 5th-order solution,
// k7 = f(t + h, y5) and the error norm of [HNW II.4] in its max form:
//   err = max_i |h sum_j e_j k_j,i| / (atol + rtol max(|y_i|, |y5_i|))
function dpStep(f, t, y, h, k1, rtol, atol) {
  const n = y.length, { a, c, e } = DOPRI5, k = [k1];
  let ys = null;
  for (let s = 1; s < 7; s++) {
    const row = a[s];
    ys = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      let acc = 0;
      for (let j = 0; j < s; j++) acc += row[j] * k[j][i];
      ys[i] = y[i] + h * acc;
    }
    k.push(f(t + c[s] * h, ys));
  }
  let err = 0;
  for (let i = 0; i < n; i++) {
    let acc = 0;
    for (let j = 0; j < 7; j++) acc += e[j] * k[j][i];
    err = Math.max(err, Math.abs(h * acc) / (atol + rtol * Math.max(Math.abs(y[i]), Math.abs(ys[i]))));
  }
  return { y: ys, k7: k[6], err };
}

// Starting step size [HNW II.4]: an Euler probe of the solution's scale and its derivative's.
function startStep(f, t, y, k1, dir, rtol, atol) {
  const n = y.length, rms = (g) => { let s = 0; for (let i = 0; i < n; i++) s += g(i) ** 2; return Math.sqrt(s / n); };
  const sc = (i) => atol + rtol * Math.abs(y[i]);
  const d0 = rms((i) => y[i] / sc(i)), d1 = rms((i) => k1[i] / sc(i));
  const h0 = d0 < 1e-5 || d1 < 1e-5 ? 1e-6 : 0.01 * d0 / d1;
  const y1 = new Float64Array(n);
  for (let i = 0; i < n; i++) y1[i] = y[i] + dir * h0 * k1[i];
  const k2 = f(t + dir * h0, y1);
  const d2 = rms((i) => (k2[i] - k1[i]) / sc(i)) / h0, m = Math.max(d1, d2);
  const h1 = m <= 1e-15 ? Math.max(1e-6, h0 * 1e-3) : Math.pow(0.01 / m, 1 / 5);
  return Math.min(100 * h0, h1);
}

// Sign change of the event function across one accepted step (direction +1: rising only,
// -1: falling only, 0: either). A step that starts exactly on zero does not count again.
function crosses(g0, g1, direction) {
  const up = g0 < 0 && g1 >= 0, down = g0 > 0 && g1 <= 0;
  return direction > 0 ? up : direction < 0 ? down : up || down;
}

// Event location by step-halving re-integration: bisection on the sub-step length, each trial a
// fresh single DOPRI5 step from the last accepted point (shorter than the accepted step, so at
// least as accurate). Stops when the bracket is under `tol` seconds and returns its far end,
// the first point past the sign change.
function locate(f, ev, t, y, k1, H, g0, tEnd, yEnd, tol, rtol, atol) {
  let lo = 0, hi = 1, yHi = yEnd;
  while ((hi - lo) * Math.abs(H) > tol) {
    const mid = 0.5 * (lo + hi), ym = dpStep(f, t, y, mid * H, k1, rtol, atol).y;
    const gm = ev(t + mid * H, ym);
    if (gm !== 0 && (gm < 0) === (g0 < 0)) lo = mid;
    else { hi = mid; yHi = ym; }
  }
  return { t: hi === 1 ? tEnd : t + hi * H, y: yHi };
}

// dopri5(f, t0, y0, t1, { rtol = 1e-12, atol = 1e-12, h0, hmax, maxSteps = 5e6,
//                         event, direction = 0, terminal = false, eventTol = 1e-6 })
//   -> { t, y (Float64Array), steps, rejected, events: [{ t, y }], event? }
// Integrates dy/dt = f(t, y) from t0 to t1 (either direction). Step control [HNW II.4]: accept
// when err <= 1; the next step is h * 0.9 err^(-1/5), clamped to [0.2, 5] (and to at most 1
// straight after a rejection). event(t, y) is checked at every accepted step; with `terminal`
// the integration stops at the first located event and returns its time and state. A sign
// change that comes and goes within one step is not seen: bound the step with hmax if needed.
function dopri5(f, t0, y0, t1, opts) {
  const o = opts || {};
  const rtol = o.rtol ?? 1e-12, atol = o.atol ?? 1e-12, maxSteps = o.maxSteps ?? 5e6;
  const dir = t1 >= t0 ? 1 : -1, span = Math.abs(t1 - t0), hmax = Math.abs(o.hmax ?? span);
  const ev = typeof o.event === 'function' ? o.event : null, evTol = o.eventTol ?? 1e-6;
  const events = [];
  let t = t0, y = Float64Array.from(y0), steps = 0, rejected = 0;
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
        const hit = locate(f, ev, t, y, k1, dir * h, g0, tNew, st.y, evTol, rtol, atol);
        events.push(hit);
        if (o.terminal) return { t: hit.t, y: hit.y, steps: steps + 1, rejected, events, event: hit };
      }
      g0 = g1;
    }
    t = tNew; y = st.y; k1 = st.k7; steps++;
    if (last) break;
    const fac = Math.min(afterReject ? 1 : 5, Math.max(0.2, 0.9 * Math.pow(st.err, -0.2)));
    h = Math.min(hmax, h * fac);
    afterReject = false;
  }
  return { t, y, steps, rejected, events };
}

// --- Force models; y = [x, y, z, vx, vy, vz] -----------------------------------------------
// Point-mass central body: a = -mu r/|r|^3.
function twoBody(mu) {
  return function (t, y) {
    const x = y[0], yy = y[1], z = y[2];
    const r2 = x * x + yy * yy + z * z, k = -mu / (r2 * Math.sqrt(r2));
    return [y[3], y[4], y[5], k * x, k * yy, k * z];
  };
}

// Point-mass Earth at the origin of a non-rotating geocentric frame plus a point-mass Moon at
// moonPos(t) -> {x, y, z} (km, t on the integration's own clock):
//   a = -muE r/|r|^3 - muM ( (r - rM)/|r - rM|^3 + rM/|rM|^3 )
// The second Moon term is the indirect term [MD ch. 6]. The frame is not inertial: it rides on
// the Earth, which the Moon accelerates by +muM rM/|rM|^3, so that acceleration is subtracted
// from the spacecraft's own. Near the Earth the two Moon terms nearly cancel and leave the tide,
// ~2 muM r/|rM|^3; without the indirect term a LEO would feel the full muM/|rM|^2, some 30 times
// too much, and a lunar transfer would arrive in the wrong place. With muM = 0 this is twoBody
// operation for operation (k x - 0 is k x), so the two agree to the last bit.
function earthMoon(muE, muM, moonPos) {
  return function (t, y) {
    const x = y[0], yy = y[1], z = y[2];
    const r2 = x * x + yy * yy + z * z, k = -muE / (r2 * Math.sqrt(r2));
    const m = moonPos(t), dx = x - m.x, dy = yy - m.y, dz = z - m.z;
    const d2 = dx * dx + dy * dy + dz * dz, kd = muM / (d2 * Math.sqrt(d2));
    const m2 = m.x * m.x + m.y * m.y + m.z * m.z, km = muM / (m2 * Math.sqrt(m2));
    return [y[3], y[4], y[5],
      k * x - (kd * dx + km * m.x),
      k * yy - (kd * dy + km * m.y),
      k * z - (kd * dz + km * m.z)];
  };
}

// Specific orbital energy v^2/2 - mu/r (km^2/s^2), a constant of twoBody.
function energy(mu, y) {
  return 0.5 * (y[3] * y[3] + y[4] * y[4] + y[5] * y[5]) - mu / Math.hypot(y[0], y[1], y[2]);
}

module.exports = { dopri5, twoBody, earthMoon, energy, DOPRI5 };
