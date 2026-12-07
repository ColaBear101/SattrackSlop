/* The conic a two-body state is on: its elements, its apsides, its anomalies, the time between two points of it, and
   points along it for drawing. Every angle is taken with atan2 from vector components (as the console's osculating
   card does, src/lib/analysis/elements-report.ts), so nothing goes soft near e = 0, i = 0 or i = 180°, where acos
   would. The singular cases get the usual conventions: an equatorial orbit's node is the x axis, a circular orbit's
   periapsis is its node. */
import type { State, Vec3 } from '../types';
import { cross, dot, norm, wrap2pi, wrapPi, TWO_PI } from './vec';

export interface Elements {
  mu: number;
  /** semi-major axis, km: negative on a hyperbola, Infinity on a parabola */
  a: number;
  e: number;
  /** radians */
  i: number;
  raan: number;
  argp: number;
  /** true anomaly at the state, radians: [0, 2π) on an ellipse, (−π, π] on a hyperbola */
  nu: number;
  /** semi-latus rectum, km */
  p: number;
  /** periapsis and apoapsis radius, km (apoapsis Infinity when e ≥ 1) */
  rp: number;
  ra: number;
  /** specific orbital energy, km²/s² */
  energy: number;
  /** angular momentum vector, km²/s */
  h: Vec3;
  /** the in-plane basis: P̂ to periapsis, Q̂ 90° ahead of it */
  P: Vec3;
  Q: Vec3;
  /** the ascending node direction (the x axis for an equatorial orbit) */
  node: Vec3;
  /** period, s (Infinity unless the orbit is closed) */
  period: number;
}

/** below this the orbit is treated as circular: e is reported as 0 and the periapsis is put at the node. Round-off
 *  leaves an exactly circular state with e near 1e-16, so the switch only has to sit above that. */
export const E_CIRC = 1e-13;
/** below this sin(i) the orbit is treated as equatorial: the node is reported as 0, measured from the x axis laid
 *  into the orbit's own plane (so the in-plane basis stays exactly orthonormal however small the tilt) */
export const I_EQ = 1e-12;

export function elements(s: State, mu: number): Elements {
  const r = s.r, v = s.v;
  const rm = norm(r), v2 = dot(v, v);
  const h = cross(r, v), hm = norm(h);
  const energy = v2 / 2 - mu / rm;
  const rv = dot(r, v);
  const ev: Vec3 = {
    x: ((v2 - mu / rm) * r.x - rv * v.x) / mu,
    y: ((v2 - mu / rm) * r.y - rv * v.y) / mu,
    z: ((v2 - mu / rm) * r.z - rv * v.z) / mu
  };
  const eRaw = norm(ev);
  const e = eRaw > E_CIRC ? eRaw : 0;
  const p = hm * hm / mu;
  const nxy = Math.hypot(h.x, h.y);
  const i = Math.atan2(nxy, h.z);
  const hh = { x: h.x / hm, y: h.y / hm, z: h.z / hm };
  /* the node: ẑ × h, or, when the plane is the equator, the x axis laid into the plane */
  const equatorial = !(nxy > I_EQ * hm);
  let node: Vec3;
  if (!equatorial) node = { x: -h.y / nxy, y: h.x / nxy, z: 0 };
  else {
    const px = 1 - hh.x * hh.x, py = -hh.x * hh.y, pz = -hh.x * hh.z, pn = Math.hypot(px, py, pz);
    node = { x: px / pn, y: py / pn, z: pz / pn };
  }
  const raan = equatorial ? 0 : wrap2pi(Math.atan2(node.y, node.x));
  const W = cross(hh, node);                         // in the plane, 90° ahead of the node
  const u = Math.atan2(dot(r, W), dot(r, node));      // argument of latitude
  const argp = e > 0 ? wrap2pi(Math.atan2(dot(ev, W), dot(ev, node))) : 0;
  const cw = Math.cos(argp), sw = Math.sin(argp);
  const P = { x: node.x * cw + W.x * sw, y: node.y * cw + W.y * sw, z: node.z * cw + W.z * sw };
  const Q = cross(hh, P);
  const nuRaw = u - argp;
  const nu = e < 1 ? wrap2pi(nuRaw) : wrapPi(nuRaw);
  const a = Math.abs(energy) > 1e-14 * mu / rm ? -mu / (2 * energy) : Infinity;
  const rp = p / (1 + e), ra = e < 1 ? p / (1 - e) : Infinity;
  const period = e < 1 && a > 0 ? TWO_PI * Math.sqrt(a * a * a / mu) : Infinity;
  return { mu, a, e, i, raan, argp, nu, p, rp, ra, energy, h, P, Q, node, period };
}

/** The state at true anomaly `nu` on the conic described by `el`. */
export function stateAt(el: Elements, nu: number): State {
  const c = Math.cos(nu), s = Math.sin(nu);
  const r = el.p / (1 + el.e * c);
  const k = Math.sqrt(el.mu / el.p);
  return {
    r: { x: r * (c * el.P.x + s * el.Q.x), y: r * (c * el.P.y + s * el.Q.y), z: r * (c * el.P.z + s * el.Q.z) },
    v: { x: k * (-s * el.P.x + (el.e + c) * el.Q.x), y: k * (-s * el.P.y + (el.e + c) * el.Q.y), z: k * (-s * el.P.z + (el.e + c) * el.Q.z) }
  };
}

export interface ElementsIn {
  /** periapsis and apoapsis radius, km (ra ignored when e is given) */
  rp: number;
  ra?: number;
  e?: number;
  /** radians */
  i: number;
  raan: number;
  argp: number;
  nu: number;
}

/** A state from elements: the shape from the periapsis and either the apoapsis or the eccentricity. */
export function stateFromElements(el: ElementsIn, mu: number): State {
  const e = el.e !== undefined ? el.e : (el.ra! - el.rp) / (el.ra! + el.rp);
  const p = el.rp * (1 + e);
  const cO = Math.cos(el.raan), sO = Math.sin(el.raan), ci = Math.cos(el.i), si = Math.sin(el.i);
  const cw = Math.cos(el.argp), sw = Math.sin(el.argp);
  const node = { x: cO, y: sO, z: 0 };
  const W = { x: -sO * ci, y: cO * ci, z: si };
  const P = { x: node.x * cw + W.x * sw, y: node.y * cw + W.y * sw, z: node.z * cw + W.z * sw };
  const hh = { x: sO * si, y: -cO * si, z: ci };
  const Q = cross(hh, P);
  const proto = { mu, a: 0, e, i: el.i, raan: el.raan, argp: el.argp, nu: el.nu, p, rp: el.rp, ra: 0, energy: 0, h: hh, P, Q, node, period: 0 };
  return stateAt(proto, el.nu);
}

/** Radius at true anomaly nu. */
export const radiusAt = (el: Elements, nu: number): number => el.p / (1 + el.e * Math.cos(nu));

/** The largest |ν| a hyperbola reaches (its asymptote), or π for a closed orbit. */
export const nuMax = (el: Elements): number => el.e > 1 ? Math.acos(-1 / el.e) : Math.PI;

/** Time from periapsis to true anomaly nu, seconds (negative before periapsis on a hyperbola; on an ellipse 0..period). */
export function timeFromPeri(el: Elements, nu: number): number {
  const e = el.e, mu = el.mu;
  if (e < 1) {
    const a = el.a, n = Math.sqrt(mu / (a * a * a));
    const E = 2 * Math.atan2(Math.sqrt(1 - e) * Math.sin(nu / 2), Math.sqrt(1 + e) * Math.cos(nu / 2));
    const M = wrap2pi(E - e * Math.sin(E));
    return M / n;
  }
  if (e > 1) {
    const a = -el.a, n = Math.sqrt(mu / (a * a * a));
    const H = 2 * Math.atanh(Math.sqrt((e - 1) / (e + 1)) * Math.tan(nu / 2));
    return (e * Math.sinh(H) - H) / n;
  }
  /* parabola, Barker's equation */
  const D = Math.tan(nu / 2), q = el.p / 2;
  return Math.sqrt(2 * q * q * q / mu) * (D + D * D * D / 3);
}

/** Time to go forward from true anomaly nu1 to nu2 on the conic (an ellipse wraps; a hyperbola only moves forward, so
 *  a point behind is NaN, as is one beyond the asymptote). */
export function timeBetween(el: Elements, nu1: number, nu2: number): number {
  if (el.e < 1) {
    const d = timeFromPeri(el, nu2) - timeFromPeri(el, nu1);
    return d < 0 ? d + el.period : d;
  }
  const lim = nuMax(el);
  const a1 = wrapPi(nu1), a2 = wrapPi(nu2);
  if (Math.abs(a2) >= lim || Math.abs(a1) >= lim) return NaN;
  const d = timeFromPeri(el, a2) - timeFromPeri(el, a1);
  return d >= 0 ? d : NaN;
}

/** True anomaly after `dt` seconds from nu0 (closed orbits by Kepler's equation; open ones by their own). */
export function nuAfter(el: Elements, nu0: number, dt: number): number {
  const e = el.e, mu = el.mu;
  const t = timeFromPeri(el, nu0) + dt;
  if (e < 1) {
    const a = el.a, n = Math.sqrt(mu / (a * a * a));
    const M = wrap2pi(n * t);
    let E = e < 0.8 ? M : Math.PI;
    for (let k = 0; k < 60; k++) { const d = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E)); E -= d; if (Math.abs(d) < 1e-15) break; }
    return wrap2pi(2 * Math.atan2(Math.sqrt(1 + e) * Math.sin(E / 2), Math.sqrt(1 - e) * Math.cos(E / 2)));
  }
  if (e > 1) {
    const a = -el.a, n = Math.sqrt(mu / (a * a * a));
    const M = n * t;
    let H = Math.asinh(M / e);
    for (let k = 0; k < 80; k++) { const d = (e * Math.sinh(H) - H - M) / (e * Math.cosh(H) - 1); H -= d; if (Math.abs(d) < 1e-15 * Math.max(1, Math.abs(H))) break; }
    return 2 * Math.atan(Math.sqrt((e + 1) / (e - 1)) * Math.tanh(H / 2));
  }
  const q = el.p / 2, B = 3 * Math.sqrt(mu / (2 * q * q * q)) * t;
  const w = Math.cbrt(B / 2 + Math.sqrt(B * B / 4 + 1));
  return 2 * Math.atan(w - 1 / w);
}

/** `n` points along the conic from nu1 forward to nu2 (radians), for drawing. A closed orbit asked for the whole
 *  revolution passes nu2 = nu1 + 2π. */
export function sample(el: Elements, nu1: number, nu2: number, n: number): Vec3[] {
  const out: Vec3[] = [];
  const span = nu2 - nu1;
  for (let k = 0; k < n; k++) {
    const nu = nu1 + span * k / (n - 1);
    const c = Math.cos(nu), s = Math.sin(nu), r = el.p / (1 + el.e * c);
    out.push({ x: r * (c * el.P.x + s * el.Q.x), y: r * (c * el.P.y + s * el.Q.y), z: r * (c * el.P.z + s * el.Q.z) });
  }
  return out;
}

/** The true anomaly, measured on this orbit, of a direction lying in its plane (an apse, a node, a plane crossing). */
export const nuOfDirection = (el: Elements, d: Vec3): number => {
  const a = Math.atan2(dot(d, el.Q), dot(d, el.P));
  return el.e < 1 ? wrap2pi(a) : a;
};
