'use strict';
// Independent reference for the mission planner (verification only, never shipped): a
// universal-variable Lambert solver (zero revolutions, bisection on z) and a universal-
// variable two-body propagator. Written from the textbooks below and nothing else, so it
// can cross-check the Izzo-2015 solver with a different algorithm.
//
//   [BMW] Bate, Mueller & White, Fundamentals of Astrodynamics (Dover 1971): ch. 4 (the
//         universal variable, z = x^2/a, the functions C(z) and S(z)) and sec. 5.3, the
//         Gauss (Lambert) problem by universal variables: A, y(z), x = sqrt(y/C),
//         sqrt(mu) t = x^3 S + A sqrt(y), f = 1 - y/r1, g = A sqrt(y/mu), gdot = 1 - y/r2.
//   [V]   Vallado, Fundamentals of Astrodynamics and Applications (4th ed. 2013): LAMBERTU
//         (the same equations, solved by bisection on psi = z, starting from
//         [-4 pi^2, 4 pi^2], the lower bound raised while y < 0) and KEPLER.
//   [B]   Battin, An Introduction to the Mathematics and Methods of Astrodynamics (AIAA,
//         rev. ed. 1999), ch. 4: the universal functions U0..U3, Kepler's equation
//         sqrt(mu) t = r0 U1 + sigma0 U2 + U3, r = r0 U0 + sigma0 U1 + U2, and the
//         Lagrange coefficients written with them.
// Units: km, km/s, s; mu in km^3/s^2. Vectors are {x, y, z}.

const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
const norm = (a) => Math.sqrt(dot(a, a));
const cross = (a, b) => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x });
const lin = (p, a, q, b) => ({ x: p * a.x + q * b.x, y: p * a.y + q * b.y, z: p * a.z + q * b.z }); // p a + q b

// --- Stumpff functions -----------------------------------------------------------------
// c_n(z) = sum_k (-z)^k / (2k+n)!  ([B] ch. 4; [BMW] call c2 = C and c3 = S). With s = sqrt|z|:
//   z > 0:  c0 = cos s,   c1 = sin s / s,   C = (1 - cos s)/z = 2 sin^2(s/2)/z,      S = (s - sin s)/s^3
//   z < 0:  c0 = cosh s,  c1 = sinh s / s,  C = (cosh s - 1)/(-z) = 2 sinh^2(s/2)/(-z), S = (sinh s - s)/s^3
// C takes the half-angle form, which cancels nowhere. S = (s - sin s)/s^3 cancels as z -> 0 and
// still loses two digits at z = 0.1, so the series is used for |z| < 1, where 14 terms reach the
// last bit (the k = 13 term is below 1e-26). c0 and c1 come along for the propagator, and
// c1 = 1 - z S, written without the subtraction.
const SERIES_Z = 1;
function series(z, n) {
  let term = 1, sum = 0;
  for (let i = 2; i <= n; i++) term /= i;                  // 1/n!
  for (let k = 0; k < 14; k++) {
    sum += term;
    term *= -z / ((2 * k + n + 1) * (2 * k + n + 2));
  }
  return sum;
}
function stumpff(z) {
  if (Math.abs(z) < SERIES_Z) return { C: series(z, 2), S: series(z, 3), c0: series(z, 0), c1: series(z, 1) };
  const s = Math.sqrt(Math.abs(z));
  if (z > 0) {
    const h = Math.sin(0.5 * s), sn = Math.sin(s);
    return { C: 2 * h * h / z, S: (s - sn) / (z * s), c0: Math.cos(s), c1: sn / s };
  }
  const h = Math.sinh(0.5 * s), sh = Math.sinh(s);
  return { C: 2 * h * h / -z, S: (sh - s) / (-z * s), c0: Math.cosh(s), c1: sh / s };
}

// --- Lambert's problem, zero revolutions [BMW 5.3; V LAMBERTU] --------------------------
// Transfer angle dnu: cos dnu = r1.r2/(r1 r2). The short way (default) takes dnu in (0, pi) and
// moves along r1 x r2; the long way takes 2 pi - dnu and moves against it.
//   A = sin(dnu) sqrt(r1 r2 / (1 - cos dnu))                (negative on the long way)
//   y(z) = r1 + r2 - A (1 - z S)/sqrt(C),   x = sqrt(y/C),   sqrt(mu) t(z) = x^3 S + A sqrt(y)
// On the single-revolution branch z < 4 pi^2 (z < 0 hyperbolic, 0 parabolic, > 0 elliptic) t(z)
// rises monotonically from 0 to infinity, the property [V]'s bisection rests on: every tof > 0
// has exactly one zero-revolution solution, and a bracketed bisection converges to it.
const TWO_PI_SQ = 4 * Math.PI * Math.PI;
const DEGENERATE = 1e-10;   // |r1 x r2|/(r1 r2) below this: dnu ~ 0 or pi, transfer plane undefined
const Z_FLOOR = -490000;    // sqrt(-z) = 700: sinh/cosh overflow not far below this

// lambertUV(r1, r2, tof, mu, { longWay = false, tofTol = 1e-14, maxIter = 500 })
//   -> { v1, v2, z, iterations }, or null (degenerate geometry, or no convergence).
// tofTol is relative. The usual 1e-9 still leaves metres at the far end of a 10-day transfer
// (1e-9 x 1e6 s x 1 km/s), too coarse for a 1e-6 km shoot-back, so the default bisects to 1e-14,
// or until the z bracket is 1e-15 wide (relative), whichever comes first (~50 bisections).
function lambertUV(r1v, r2v, tof, mu, opts) {
  const o = opts || {};
  const tofTol = o.tofTol ?? 1e-14, maxIter = o.maxIter ?? 500;
  const r1 = norm(r1v), r2 = norm(r2v);
  if (!(r1 > 0 && r2 > 0 && tof > 0 && mu > 0)) return null;
  const sinShort = norm(cross(r1v, r2v)) / (r1 * r2), cosNu = dot(r1v, r2v) / (r1 * r2);
  if (sinShort < DEGENERATE) return null;
  // A = sin(dnu) sqrt(r1 r2/(1 - cos dnu)) [BMW] = tm sqrt(r1 r2 (1 + cos dnu)) [V], tm = +1 short
  // way, -1 long way (dnu -> 2 pi - dnu flips sin dnu and keeps cos dnu). [BMW]'s form for
  // cos dnu < 0: exact near pi, where 1 + cos dnu cancels, because sin dnu = |r1 x r2|/(r1 r2)
  // keeps its relative precision. [V]'s for cos dnu >= 0: exact near 0, where 1 - cos dnu cancels.
  const A = (o.longWay ? -1 : 1) *
    (cosNu < 0 ? sinShort * Math.sqrt(r1 * r2 / (1 - cosNu)) : Math.sqrt(r1 * r2 * (1 + cosNu)));
  const sqmu = Math.sqrt(mu);

  // One trial z. 1 - zS is evaluated as c1 = sin(sqrt z)/sqrt z, which (unlike 1 - zS) does not
  // cancel as z -> 4 pi^2. y <= 0 happens only for A > 0, below the lowest valid z: it reads as
  // t = -Infinity, so the bisection raises the lower bound past it, as [V] does.
  const trial = (z) => {
    const st = stumpff(z);
    const y = r1 + r2 - A * st.c1 / Math.sqrt(st.C);
    if (!(y > 0)) return { z, y, t: -Infinity };
    const x = Math.sqrt(y / st.C);
    return { z, y, t: (x * x * x * st.S + A * Math.sqrt(y)) / sqmu };
  };

  // Bracket [V]: [-4 pi^2, 4 pi^2). The top stays a hair below (2 pi)^2, where C -> 0 and
  // t -> infinity; the bottom doubles downwards for fast hyperbolic transfers (z < -4 pi^2).
  let lo = -TWO_PI_SQ, hi = TWO_PI_SQ * (1 - 1e-12);
  if (!(trial(hi).t > tof)) return null;
  while (trial(lo).t > tof) {
    hi = lo; lo *= 2;
    if (lo < Z_FLOOR) return null;
  }
  let it = 0, cur = null;
  while (++it <= maxIter) {
    cur = trial(0.5 * (lo + hi));
    if (Math.abs(cur.t - tof) <= tofTol * tof) break;
    if (cur.t < tof) lo = cur.z; else hi = cur.z;
    if (hi - lo <= 1e-15 * Math.max(1, Math.abs(cur.z))) break;
  }
  // A collapsed bracket is accepted (the formula's own rounding is the limit), but not a
  // residual that says the root was never inside it.
  if (it > maxIter || !(cur.y > 0) || !(Math.abs(cur.t - tof) <= 1e-8 * tof)) return null;

  const f = 1 - cur.y / r1, g = A * Math.sqrt(cur.y / mu), gdot = 1 - cur.y / r2;
  const v1 = lin(1, r2v, -f, r1v), v2 = lin(gdot, r2v, -1, r1v);   // (r2 - f r1)/g, (gdot r2 - r1)/g
  return {
    v1: { x: v1.x / g, y: v1.y / g, z: v1.z / g },
    v2: { x: v2.x / g, y: v2.y / g, z: v2.z / g },
    z: cur.z, iterations: it,
  };
}

// --- Two-body propagation by universal variables [B ch. 4; BMW ch. 4; V KEPLER] ----------
//   alpha = 1/a = 2/r0 - v0^2/mu,   sigma0 = r0.v0/sqrt(mu),   U_k(chi) = chi^k c_k(alpha chi^2)
//   F(chi) = r0 U1 + sigma0 U2 + U3 - sqrt(mu) dt = 0,   F'(chi) = r = r0 U0 + sigma0 U1 + U2 > 0
//   f = 1 - U2/r0,  g = (r0 U1 + sigma0 U2)/sqrt(mu),  fdot = -sqrt(mu) U1/(r r0),  gdot = 1 - U2/r
// g is Battin's form of dt - U3/sqrt(mu): equal at the root, without subtracting two large
// numbers over many revolutions. F is strictly increasing, so its root is bracketed by doubling
// out from chi = 0 and found by Newton steps, bisecting whenever Newton would leave the bracket.
// propagateUV(r, v, dt, mu) -> { r, v, chi, iterations }, or null if chi cannot be found.
function propagateUV(rv, vv, dt, mu) {
  const r0 = norm(rv), sqmu = Math.sqrt(mu);
  const sigma0 = dot(rv, vv) / sqmu, alpha = 2 / r0 - dot(vv, vv) / mu;
  if (dt === 0) return { r: { ...rv }, v: { ...vv }, chi: 0, iterations: 0 };
  const T = sqmu * dt;
  const kepler = (chi) => {
    const st = stumpff(alpha * chi * chi);
    const U0 = st.c0, U1 = chi * st.c1, U2 = chi * chi * st.C, U3 = chi * chi * chi * st.S;
    return { F: r0 * U1 + sigma0 * U2 + U3 - T, r: r0 * U0 + sigma0 * U1 + U2, U1, U2 };
  };
  // F(0) = -T and F ~ r0 chi for small chi: start the bracket at T/r0 and double.
  let lo = 0, hi = 0, n = 0;
  if (T > 0) {
    hi = T / r0;
    while (!(kepler(hi).F > 0)) { lo = hi; hi *= 2; if (++n > 200) return null; }
  } else {
    lo = T / r0;
    while (!(kepler(lo).F < 0)) { hi = lo; lo *= 2; if (++n > 200) return null; }
  }
  let chi = 0.5 * (lo + hi), it = 0;
  while (++it <= 200) {
    const k = kepler(chi);
    if (k.F === 0) break;
    if (k.F < 0) lo = chi; else hi = chi;
    let next = chi - k.F / k.r;
    if (!(next > lo && next < hi)) next = 0.5 * (lo + hi);
    const done = Math.abs(next - chi) <= 1e-15 * Math.abs(next);
    chi = next;
    if (done) break;
  }
  const k = kepler(chi);
  if (!(Math.abs(k.F) <= 1e-12 * Math.abs(T))) return null;
  const f = 1 - k.U2 / r0, g = (r0 * k.U1 + sigma0 * k.U2) / sqmu;
  const fdot = -sqmu * k.U1 / (k.r * r0), gdot = 1 - k.U2 / k.r;
  return { r: lin(f, rv, g, vv), v: lin(fdot, rv, gdot, vv), chi, iterations: it };
}

module.exports = { lambertUV, propagateUV, stumpff };
