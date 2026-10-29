/* The major moons as the planner flies them: precessing ellipses fitted to JPL's satellite ephemerides over 2000-2100 (data/moons.json,
   baked by verification/tools/bake-moons.js), each in its frame (its local Laplace plane, or its planet's equator), about its
   planet's centre, in ICRF. Approximate: a moon's largest miss of JPL's ephemeris over the century is its miss.max, from 1 km
   (Charon) to 4.5 % of its orbit's size (Phobos), Tethys's 11,662 km the most in km.

   The ellipse: the mean longitude λ, the longitude of periapsis ϖ and the node Ω each run at a constant rate from the epoch, the
   size, shape and tilt held; M = λ − ϖ, ω = ϖ − Ω, the node measured in the frame from its ascending node on the ICRF equator. The
   velocity is the place's own derivative: Kepler's at the mean anomaly's rate, and the periapsis and the node turning. Pure. */
import type { State, Vec3 } from '../types';
import type { IauPole } from './bodies';
import { etOf } from './de440';

export interface MoonRecord {
  id: string;
  name: string;
  naif: number;
  /** the planet it goes round, by its id in the planner's sky */
  parent: string;
  ephemeris: string;
  /** the frame's pole (degrees, ICRF): the moon's Laplace plane's, or its planet's spin pole at J2000 */
  frame: { kind: 'laplace' | 'equatorial'; ra: number; dec: number };
  /** the epoch, JD TDB */
  epoch: number;
  /** km; degrees, and degrees a day */
  a: number; e: number; i: number;
  lam0: number; lamDot: number; pi0: number; piDot: number; node0: number; nodeDot: number;
  /** GM (km³/s²) and mean radius (km), JPL's; the IAU pole (pck00011) */
  gm: number; R: number; pole: IauPole;
  /** how far the ellipse is from JPL's ephemeris over 2000-2100, km */
  miss: { rms: number; max: number };
}
export interface MoonTable { source: string; moons: MoonRecord[] }

const DEG = Math.PI / 180;
const J2000 = 2451545.0;

/** the frame's axes in ICRF: x the frame's ascending node on the ICRF equator, z its pole */
function axesOf(m: MoonRecord): { x: Vec3; y: Vec3; z: Vec3 } {
  const ra = m.frame.ra * DEG, dec = m.frame.dec * DEG;
  const z = { x: Math.cos(dec) * Math.cos(ra), y: Math.cos(dec) * Math.sin(ra), z: Math.sin(dec) }, x = { x: -Math.sin(ra), y: Math.cos(ra), z: 0 };
  return { x, y: { x: z.y * x.z - z.z * x.y, y: z.z * x.x - z.x * x.z, z: z.x * x.y - z.y * x.x }, z };
}
const axes = new WeakMap<MoonRecord, ReturnType<typeof axesOf>>();

/** The moon about its planet's centre at an instant (UTC ms): km and km/s, ICRF. */
export const moonState = (m: MoonRecord, ms: number): State => moonAtTdb(m, etOf(ms) / 86400);

/** The same at a time in TDB days from J2000 (as JPL's ephemerides give theirs). */
export function moonAtTdb(m: MoonRecord, tdb: number): State {
  const t = tdb - (m.epoch - J2000);
  const lam = (m.lam0 + m.lamDot * t) * DEG, pi = (m.pi0 + m.piDot * t) * DEG, O = (m.node0 + m.nodeDot * t) * DEG, i = m.i * DEG, e = m.e, a = m.a;
  const M = lam - pi, w = pi - O;
  let E = M;
  for (let k = 0; k < 40; k++) { const d = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E)); E -= d; if (Math.abs(d) < 1e-15) break; }
  const cE = Math.cos(E), sE = Math.sin(E), q = Math.sqrt(1 - e * e);
  /* in the orbit's own axes, P to periapsis and Q a quarter turn on: the place, and the velocity at the mean anomaly's rate */
  const Mdot = (m.lamDot - m.piDot) * DEG / 86400, Edot = Mdot / (1 - e * cE);
  const xp = a * (cE - e), yp = a * q * sE, vx = -a * sE * Edot, vy = a * q * cE * Edot;
  const cO = Math.cos(O), sO = Math.sin(O), cw = Math.cos(w), sw = Math.sin(w), ci = Math.cos(i), si = Math.sin(i);
  const P = [cO * cw - sO * sw * ci, sO * cw + cO * sw * ci, sw * si], Q = [-cO * sw - sO * cw * ci, -sO * sw + cO * cw * ci, cw * si];
  const W = [sO * si, -cO * si, ci];
  const r = [xp * P[0]! + yp * Q[0]!, xp * P[1]! + yp * Q[1]!, xp * P[2]! + yp * Q[2]!];
  /* the periapsis turns about the orbit's normal, the node about the frame's pole */
  const wd = (m.piDot - m.nodeDot) * DEG / 86400, Od = m.nodeDot * DEG / 86400;
  const v = [
    vx * P[0]! + vy * Q[0]! + wd * (W[1]! * r[2]! - W[2]! * r[1]!) + Od * -r[1]!,
    vx * P[1]! + vy * Q[1]! + wd * (W[2]! * r[0]! - W[0]! * r[2]!) + Od * r[0]!,
    vx * P[2]! + vy * Q[2]! + wd * (W[0]! * r[1]! - W[1]! * r[0]!)
  ];
  let F = axes.get(m);
  if (!F) { F = axesOf(m); axes.set(m, F); }
  const out = (u: number[]): Vec3 => ({
    x: u[0]! * F.x.x + u[1]! * F.y.x + u[2]! * F.z.x, y: u[0]! * F.x.y + u[1]! * F.y.y + u[2]! * F.z.y, z: u[0]! * F.x.z + u[1]! * F.y.z + u[2]! * F.z.z
  });
  return { r: out(r), v: out(v) };
}
