'use strict';
// Self-test of the independent references lambert-uv.js and integrate.js. From the repo root:
//   node verification/reference/reference-selftest.js
// One PASS/FAIL line per check; exit code 1 if any fails. Every expected value is computed
// here or exact by construction (rational order conditions, periodicity, conserved
// integrals, a time fixed by symmetry); no number is copied from a book.
const { lambertUV, propagateUV, stumpff } = require('./lambert-uv.js');
const { dopri5, twoBody, earthMoon, energy, DOPRI5 } = require('./integrate.js');

const MU = 398600.4418;        // km^3/s^2, Earth (the value core.js uses)
const MU_MOON = 4902.800066;   // km^3/s^2, Moon (only the indirect-term check needs it)
const DAY = 86400, DEG = Math.PI / 180;
const started = Date.now();

let failures = 0;
function check(name, ok, detail) {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ': ' + detail : ''}`);
  if (!ok) failures++;
}
const e2 = (x) => x.toExponential(2);

const V = (x, y, z) => ({ x, y, z });
const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
const norm = (a) => Math.sqrt(dot(a, a));
const sub = (a, b) => V(a.x - b.x, a.y - b.y, a.z - b.z);
const scale = (a, s) => V(a.x * s, a.y * s, a.z * s);
const lin = (p, a, q, b) => V(p * a.x + q * b.x, p * a.y + q * b.y, p * a.z + q * b.z);
const cross = (a, b) => V(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x);
const toState = (r, v) => [r.x, r.y, r.z, v.x, v.y, v.z];
const posOf = (y) => V(y[0], y[1], y[2]), velOf = (y) => V(y[3], y[4], y[5]);

// Seeded PRNG (mulberry32): every run sees the same random geometries.
function mulberry32(seed) {
  return function () {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function randUnit(rnd) {
  const z = 2 * rnd() - 1, phi = 2 * Math.PI * rnd(), s = Math.sqrt(1 - z * z);
  return V(s * Math.cos(phi), s * Math.sin(phi), z);
}
function randPerp(rnd, u) {   // a unit vector perpendicular to u (Gram-Schmidt on a random one)
  for (;;) {
    const w = randUnit(rnd), p = sub(w, scale(u, dot(w, u))), n = norm(p);
    if (n > 0.1) return scale(p, 1 / n);
  }
}

// --- 0. Building blocks ----------------------------------------------------------------------
{ // The tableau as typed: row sums c_i, all 17 conditions of order <= 5 on b, the 8 of order
  // <= 4 on bHat (Butcher trees; the right-hand sides are 1/gamma), row 7 = b, e = b - bHat.
  const { a, b, bHat, c, e } = DOPRI5;
  const A = (v) => v.map((_, i) => { let s = 0; for (let j = 0; j < i; j++) s += a[i][j] * v[j]; return s; });
  const mul = (u, v) => u.map((x, i) => x * v[i]);
  const cp = (k) => c.map((x) => x ** k);
  const wsum = (w, v) => w.reduce((s, x, i) => s + x * v[i], 0);
  const Ac = A(c), Ac2 = A(cp(2)), AAc = A(Ac);
  const order4 = [[cp(0), 1], [c, 1 / 2], [cp(2), 1 / 3], [Ac, 1 / 6],
    [cp(3), 1 / 4], [mul(c, Ac), 1 / 8], [Ac2, 1 / 12], [AAc, 1 / 24]];
  const order5 = [[cp(4), 1 / 5], [mul(cp(2), Ac), 1 / 10], [mul(c, Ac2), 1 / 15], [mul(c, AAc), 1 / 30],
    [mul(Ac, Ac), 1 / 20], [A(cp(3)), 1 / 20], [A(mul(c, Ac)), 1 / 40], [A(Ac2), 1 / 60], [A(AAc), 1 / 120]];
  let worst = 0;
  for (let i = 1; i < 7; i++) worst = Math.max(worst, Math.abs(a[i].reduce((s, x) => s + x, 0) - c[i]));
  for (const [v, q] of order4.concat(order5)) worst = Math.max(worst, Math.abs(wsum(b, v) - q));
  for (const [v, q] of order4) worst = Math.max(worst, Math.abs(wsum(bHat, v) - q));
  for (let j = 0; j < 7; j++) {
    worst = Math.max(worst, Math.abs(e[j] - (b[j] - bHat[j])), Math.abs((a[6][j] ?? 0) - b[j]));
  }
  check('DOPRI5 tableau: row sums, 17 order conditions on b, 8 on bHat, FSAL row, e = b - bHat',
    worst < 1e-14, `worst residual ${e2(worst)}`);
}
{ // Stumpff: against the plain closed forms where those are still accurate, the identities
  // c0 = 1 - zC and c1 = 1 - zS, and the first three series terms at |z| = 1e-6.
  const rel = (p, q) => Math.abs(p - q) / Math.abs(q);
  let worst = 0;
  for (const z of [-30, -3, -0.9, -0.5, 0.5, 0.9, 3, 30]) {
    const s = Math.sqrt(Math.abs(z)), st = stumpff(z);
    const C = z > 0 ? (1 - Math.cos(s)) / z : (Math.cosh(s) - 1) / -z;
    const S = z > 0 ? (s - Math.sin(s)) / (s * s * s) : (Math.sinh(s) - s) / (s * s * s);
    worst = Math.max(worst, rel(st.C, C), rel(st.S, S), rel(st.c0, 1 - z * st.C), rel(st.c1, 1 - z * st.S));
  }
  for (const z of [-1e-6, 1e-6]) {
    const st = stumpff(z);
    worst = Math.max(worst, rel(st.C, 1 / 2 - z / 24 + z * z / 720), rel(st.S, 1 / 6 - z / 120 + z * z / 5040));
  }
  const s0 = stumpff(0);
  const exact0 = s0.C === 0.5 && s0.S === 1 / 6 && s0.c0 === 1 && s0.c1 === 1;
  check('stumpff: series (|z| < 1) and closed forms agree; exact at z = 0', worst < 1e-14 && exact0,
    `worst relative difference ${e2(worst)}`);
}

// --- 1. lambertUV over 2,000 random geometries, shot back with propagateUV --------------------
const shots = [];   // a sample kept for the independent dopri5 shoot-back in 5c
{
  const rnd = mulberry32(20261027);
  let worstR = 0, worstV = 0, nulls = 0, wrongWay = 0, hyper = 0, longs = 0, maxIt = 0, worstAt = '';
  for (let i = 0; i < 2000; i++) {
    const r1m = 6600 * Math.pow(400000 / 6600, rnd()), r2m = 6600 * Math.pow(400000 / 6600, rnd());
    let dnu;
    do dnu = (5 + 350 * rnd()) * DEG; while (Math.abs(dnu - Math.PI) <= 2 * DEG);
    const u = randUnit(rnd), w = randPerp(rnd, u);           // transfer plane; motion u -> w
    const r1 = scale(u, r1m), r2 = lin(r2m * Math.cos(dnu), u, r2m * Math.sin(dnu), w);
    const tH = Math.PI * Math.sqrt(((r1m + r2m) / 2) ** 3 / MU);   // Hohmann-like reference time
    const tof = 0.3 * tH * Math.pow(10, rnd());                     // 0.3 .. 3 tH, log-uniform
    const longWay = dnu > Math.PI;
    const sol = lambertUV(r1, r2, tof, MU, { longWay });
    if (!sol) { nulls++; continue; }
    const p = propagateUV(r1, sol.v1, tof, MU);
    const dr = norm(sub(p.r, r2)), dv = norm(sub(p.v, sol.v2));
    if (dot(cross(r1, sol.v1), cross(u, w)) <= 0) wrongWay++;
    if (sol.z < 0) hyper++;
    if (longWay) longs++;
    maxIt = Math.max(maxIt, sol.iterations);
    if (dr > worstR) {
      worstR = dr;
      worstAt = `r1 ${r1m.toFixed(0)} km, r2 ${r2m.toFixed(0)} km, dnu ${(dnu / DEG).toFixed(1)} deg, ` +
        `tof ${(tof / tH).toFixed(2)} tH, z ${sol.z.toFixed(3)}`;
    }
    worstV = Math.max(worstV, dv);
    if (i % 40 === 0) shots.push({ r1, r2, tof, v1: sol.v1, v2: sol.v2 });
  }
  check('lambertUV: all 2,000 random transfers solved (a zero-rev solution always exists)', nulls === 0,
    `${nulls} null, ${longs} long-way, ${hyper} hyperbolic (z < 0), at most ${maxIt} bisections`);
  check('lambertUV: every transfer goes round the requested way', wrongWay === 0, `${wrongWay} wrong`);
  check('lambertUV -> propagateUV: |r(tof) - r2| < 1e-6 km', worstR < 1e-6,
    `worst ${e2(worstR)} km (${worstAt})`);
  check('lambertUV -> propagateUV: |v(tof) - v2| < 1e-9 km/s', worstV < 1e-9, `worst ${e2(worstV)} km/s`);
}

// --- 2. Near-Hohmann: circular 6,678 km to circular 42,164 km, 180 deg minus 1 --------------
{
  const r1m = 6678, r2m = 42164, r1 = V(r1m, 0, 0);
  const tH = Math.PI * Math.sqrt(((r1m + r2m) / 2) ** 3 / MU);       // Hohmann half period
  const vp = Math.sqrt(2 * MU * r2m / (r1m * (r1m + r2m)));          // Hohmann perigee speed
  const depart = (dnuDeg, tof) => {
    const d = dnuDeg * DEG, s = lambertUV(r1, V(r2m * Math.cos(d), r2m * Math.sin(d), 0), tof, MU);
    return { speed: norm(s.v1), fpa: Math.asin(s.v1.x / norm(s.v1)) };   // r1 lies along x
  };
  console.log(`      Hohmann ${r1m} -> ${r2m} km: tH = ${tH.toFixed(3)} s, perigee speed vp = ${vp.toFixed(9)} km/s`);
  const sweep = [0.9, 0.99, 0.999, 0.9999, 1].map((q) => ({ q, ...depart(179, q * tH) }));
  for (const s of sweep) {
    console.log(`      179 deg, tof ${s.q.toFixed(4)} tH: |v1| = ${s.speed.toFixed(9)} km/s, |v1| - vp = ` +
      `${(s.speed - vp).toExponential(3)} km/s, flight-path angle ${(s.fpa / DEG).toFixed(4)} deg`);
  }
  const end = sweep[sweep.length - 1];
  const settles = sweep.every((s, i) => i === 0 ||
    Math.abs(s.speed - end.speed) <= Math.abs(sweep[i - 1].speed - end.speed));
  check('near-Hohmann 179 deg: |v1| settles as tof -> tH, to within 1e-5 of vp', settles &&
    Math.abs(end.speed - vp) < 1e-5 * vp,
    `gap at tof = tH ${(end.speed - vp).toExponential(3)} km/s (${e2(Math.abs(end.speed - vp) / vp)} of vp)`);
  // What is left at tof = tH is the offset eps from 180 deg. To first order the solution is the
  // Hohmann ellipse turned so that it still takes tH (dt/dnu = r^2/h at both apsides): r1 then
  // sits at true anomaly nu1 = eps r2^2/(r2^2 - r1^2), which sets the flight-path angle,
  // tan(fpa) = e sin(nu1)/(1 + e cos(nu1)), while the speed moves only at second order.
  const eH = (r2m - r1m) / (r2m + r1m);
  const rows = [1, 0.1, 0.01, 0.001].map((d) => {
    const s = depart(180 - d, tH), nu1 = d * DEG * r2m ** 2 / (r2m ** 2 - r1m ** 2);
    return { d, gap: Math.abs(s.speed - vp), fpa: s.fpa, pred: Math.atan2(eH * Math.sin(nu1), 1 + eH * Math.cos(nu1)) };
  });
  for (const r of rows) {
    console.log(`      ${(180 - r.d).toFixed(3)} deg, tof tH: gap ${r.gap.toExponential(4)} km/s, flight-path angle ` +
      `${(r.fpa / DEG).toExponential(4)} deg, rotated Hohmann ${(r.pred / DEG).toExponential(4)} (${e2(r.fpa / r.pred - 1)})`);
  }
  const quadratic = rows.slice(1).every((r, i) => rows[i].gap / r.gap > 95 && rows[i].gap / r.gap < 105);
  const firstOrder = rows.slice(0, 3).every((r) => Math.abs(r.fpa / r.pred - 1) < 1e-3 * r.d);
  check('near-Hohmann: gap closes as (180 - dnu)^2, flight-path angle = rotated Hohmann to first order',
    quadratic && firstOrder,
    `gap ratio per decade ${rows.slice(1).map((r, i) => (rows[i].gap / r.gap).toFixed(2)).join(', ')}`);
}

// --- 3. dopri5 on twoBody ---------------------------------------------------------------------
const tight = { rtol: 1e-12, atol: 1e-12 };
{ // a. Circular LEO (400 km, 51.6 deg) for ten periods comes back to its start. 1e-6 km is out of
  //    reach at rtol = atol = 1e-12: this integrator (5th order, check 5d) misses by 3.6e-6 km
  //    there, its energy drifting ~1.1e-12 of itself per orbit so that the along-track miss grows
  //    as N^2. Checked instead: under 1e-5 km at 1e-12, and the miss falling in step with the
  //    tolerance to under 1e-6 km at 1e-13 (a correct integrator's error is proportional to tol).
  const r = 6778, vc = Math.sqrt(MU / r), T = 2 * Math.PI * Math.sqrt(r ** 3 / MU), inc = 51.6 * DEG;
  const y0 = [r, 0, 0, 0, vc * Math.cos(inc), vc * Math.sin(inc)];
  const miss = (tol) => {
    const res = dopri5(twoBody(MU), 0, y0, 10 * T, { rtol: tol, atol: tol });
    return { d: norm(sub(posOf(res.y), posOf(y0))), steps: res.steps, rejected: res.rejected };
  };
  const m12 = miss(1e-12), m13 = miss(1e-13), ratio = m12.d / m13.d;
  check('dopri5: circular LEO, 10 periods at rtol = atol = 1e-12, back to start within 1e-5 km', m12.d < 1e-5,
    `${e2(m12.d)} km in ${m12.steps} steps (${m12.rejected} rejected)`);
  check('dopri5: the same at 1e-13 within 1e-6 km, the miss scaling with the tolerance', m13.d < 1e-6 &&
    ratio > 7 && ratio < 14, `${e2(m13.d)} km in ${m13.steps} steps; 1e-12 / 1e-13 miss ratio ${ratio.toFixed(2)}`);
}
const ecc = (() => {  // e = 0.7, perigee 7,000 km, starting at perigee
  const rp = 7000, e = 0.7, a = rp / (1 - e);
  return { rp, e, a, T: 2 * Math.PI * Math.sqrt(a ** 3 / MU), y0: [rp, 0, 0, 0, Math.sqrt(MU * (1 + e) / rp), 0] };
})();
{ // b. The 0.7-eccentric orbit keeps its energy, sampled every quarter period for ten periods.
  const E0 = energy(MU, ecc.y0);
  let y = ecc.y0, worst = 0, steps = 0;
  for (let q = 1; q <= 40; q++) {
    const res = dopri5(twoBody(MU), (q - 1) * ecc.T / 4, y, q * ecc.T / 4, tight);
    y = res.y; steps += res.steps;
    worst = Math.max(worst, Math.abs(energy(MU, y) - E0) / Math.abs(E0));
  }
  check('dopri5: e = 0.7 orbit, 10 periods, energy conserved to 1e-10 relative', worst < 1e-10,
    `worst ${e2(worst)} in ${steps} steps`);
}
{ // c. Hyperbolic flyby (perigee 7,000 km, v_inf 3 km/s) from a day before perigee to a day after.
  const rp = 7000, vInf = 3, vp = Math.sqrt(vInf * vInf + 2 * MU / rp);
  const start = propagateUV(V(rp, 0, 0), V(0, vp * Math.cos(0.3), vp * Math.sin(0.3)), -DAY, MU);
  const res = dopri5(twoBody(MU), 0, toState(start.r, start.v), 2 * DAY, tight);
  const ref = propagateUV(start.r, start.v, 2 * DAY, MU);
  const dr = norm(sub(posOf(res.y), ref.r)), dv = norm(sub(velOf(res.y), ref.v));
  check('dopri5 vs propagateUV: hyperbolic flyby, 2 days, within 1e-6 km', dr < 1e-6,
    `${e2(dr)} km, ${e2(dv)} km/s, at ${norm(ref.r).toFixed(0)} km, ${res.steps} steps`);
}

// --- 4. earthMoon -----------------------------------------------------------------------------
const moonFixed = () => V(384400, 0, 0);
const transfer = (() => {  // perigee 6,678 km, apogee 300,000 km, apogee towards +x (the Moon's side)
  const rp = 6678, ra = 300000, a = (rp + ra) / 2;
  return [-rp, 0, 0, 0, -Math.sqrt(MU * (2 / rp - 1 / a)), 0];
})();
{ // a. muM = 0: the same arithmetic as twoBody, so the same trajectory.
  const p = dopri5(earthMoon(MU, 0, moonFixed), 0, transfer, 3 * DAY, tight);
  const q = dopri5(twoBody(MU), 0, transfer, 3 * DAY, tight);
  const d = norm(sub(posOf(p.y), posOf(q.y)));
  check('earthMoon with muM = 0 = twoBody over 3 days, within 1e-9 km', d < 1e-9,
    `${e2(d)} km apart after ${p.steps} / ${q.steps} steps`);
}
{ // b. (extra) Fixed Moon, real muM. The field is then static, so
  //   E = v^2/2 - muE/r - muM/|r - rM| + muM r.rM/|rM|^3
  // is conserved; the last term is the potential of the indirect term. A wrong sign or a missing
  // indirect term moves E by ~1e-3 of itself over this arc.
  const rM = moonFixed(), m3 = norm(rM) ** 3;
  const E = (y) => {
    const r = posOf(y);
    return energy(MU, y) - MU_MOON / norm(sub(r, rM)) + MU_MOON * dot(r, rM) / m3;
  };
  const E0 = E(transfer), res = dopri5(earthMoon(MU, MU_MOON, moonFixed), 0, transfer, 3 * DAY, tight);
  const drift = Math.abs(E(res.y) - E0) / Math.abs(E0);
  const indirect = MU_MOON * dot(posOf(res.y), rM) / m3 - MU_MOON * dot(posOf(transfer), rM) / m3;
  check('earthMoon (extra): fixed Moon, energy with the indirect potential conserved to 1e-10', drift < 1e-10,
    `drift ${e2(drift)}; the indirect potential alone changed by ${e2(Math.abs(indirect / E0))} of E`);
}

// --- 5. Extras: event location, and cross-checks that do not share code -------------------------
{ // a. Starting at perigee, the first apogee (r.v falling through zero) comes at T/2 by symmetry.
  const res = dopri5(twoBody(MU), 0, ecc.y0, ecc.T, {
    ...tight, event: (t, y) => y[0] * y[3] + y[1] * y[4] + y[2] * y[5], direction: -1, terminal: true });
  const dt = Math.abs(res.t - ecc.T / 2);
  const dra = Math.abs(norm(posOf(res.y)) - ecc.a * (1 + ecc.e));
  check('dopri5 event (extra): apogee of the e = 0.7 orbit located at T/2 within 1e-5 s', !!res.event && dt < 1e-5,
    `|t - T/2| = ${e2(dt)} s, |r - ra| = ${e2(dra)} km`);
}
{ // b. propagateUV against dopri5 on the elliptic branch (e = 0.7, 1.37 periods).
  const tEnd = 1.37 * ecc.T;
  const res = dopri5(twoBody(MU), 0, ecc.y0, tEnd, tight);
  const p = propagateUV(posOf(ecc.y0), velOf(ecc.y0), tEnd, MU);
  const dr = norm(sub(posOf(res.y), p.r));
  check('propagateUV vs dopri5 (extra): e = 0.7 orbit, 1.37 periods, within 1e-6 km', dr < 1e-6, `${e2(dr)} km`);
}
{ // c. A sample of the Lambert solutions flown by dopri5 instead of propagateUV (no shared Stumpff
  //    code), at rtol = atol = 1e-14 so that the integrator's error (which grows with the arc,
  //    hence a bound relative to |r2|) stays well under the bound: at 1e-12 it reaches 2.6e-10.
  let worst = 0, worstKm = 0;
  for (const s of shots) {
    const res = dopri5(twoBody(MU), 0, toState(s.r1, s.v1), s.tof, { rtol: 1e-14, atol: 1e-14 });
    const d = norm(sub(posOf(res.y), s.r2));
    worst = Math.max(worst, d / norm(s.r2));
    worstKm = Math.max(worstKm, d);
  }
  check(`lambertUV -> dopri5 (extra): ${shots.length} of the transfers at 1e-14, |r(tof) - r2| < 1e-10 |r2|`,
    worst < 1e-10, `worst ${e2(worst)} of |r2|, ${e2(worstKm)} km`);
}
{ // d. dpStep is 5th order: every step accepted at a fixed h (tolerances out of reach), and each
  //    halving of h shrinks the change in the end state by ~2^5. No reference solution needed.
  const tEnd = ecc.T / 4, fixed = (n) => dopri5(twoBody(MU), 0, ecc.y0, tEnd,
    { rtol: 1e300, atol: 1e300, h0: tEnd / n, hmax: tEnd / n * (1 + 1e-12) }).y;
  const ends = [200, 400, 800, 1600].map(fixed);
  const dif = [0, 1, 2].map((i) => norm(sub(posOf(ends[i]), posOf(ends[i + 1]))));
  const orders = [Math.log2(dif[0] / dif[1]), Math.log2(dif[1] / dif[2])];
  check('dopri5 (extra): fixed-step convergence order 5 on the e = 0.7 orbit', orders.every((p) => p > 4.6 && p < 5.6),
    `observed orders ${orders.map((p) => p.toFixed(2)).join(', ')}`);
}

console.log(`${failures ? 'FAILED' : 'ALL PASSED'} (${failures} failing) in ${((Date.now() - started) / 1000).toFixed(1)} s`);
process.exit(failures ? 1 : 0);
