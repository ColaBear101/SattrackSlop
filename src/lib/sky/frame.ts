/* Where a fixed point of the sky is, seen from the ground (CHANGES-FROM-LEGACY.md, L115): the turn from J2000's axes, which the star
 * catalogue, the constellation figures and JPL's planets are given in, to the observer's own east, north and up at an instant.
 *
 *   J2000 -> the mean equator and equinox of the date   IAU 1976 precession (Lieske 1977), the polynomials lib/core/moon.ts turns the
 *                                                       Moon's axes by, so the stars and the Moon move together; 0.38 degrees in 2027
 *   the date's equator -> the ground                    the mean sidereal time the drawn sky already used (skypaint.ts gmstDeg)
 *   annual aberration                                   up to 20.5 arcsec, along the Earth's velocity, taken from the Sun's longitude
 *
 * Left out, and said on the page: nutation (17 arcsec at most, and with it the equation of the equinoxes, which would have to go into
 * the sidereal time as well), UT1 less UTC (under 0.9 s, 13 arcsec), and refraction, which lifts a star by half a degree at the horizon
 * and a tenth of one ten degrees up. Refraction is left out because nothing else this view draws has it: the horizon, the spacecraft,
 * its pass and the Sun are all where geometry puts them, and stars lifted past them would be out of step with every one.
 *
 * Pure: no DOM, no globals. Angles in degrees, vectors unit ENU (skyar.ts's) or unit J2000. */
import { Lunar } from '../core/moon';
import { gmstDeg } from '../ar/skypaint';

export type V3 = [number, number, number];
const RAD = Math.PI / 180, DEG = 180 / Math.PI;
const wrap = (x: number): number => ((x % 360) + 360) % 360;

/** The sky's axes at an instant and a place. `m` takes a J2000 vector to east, north, up (row by row); `d` takes one of the date's mean
 *  equator and equinox there (the Moon's frame); `b` is the aberration, in ENU, added to a unit vector turned by `m`. */
export interface SkyFrame { ms: number; lat: number; lon: number; T: number; m: Float64Array; d: Float64Array; b: V3 }

/** Julian centuries of TT from J2000 at a UTC instant. */
export const centuriesTT = (ms: number): number => (Lunar.toJDE(Lunar.jdFrom(ms)) - 2451545) / 36525;

/** The precession matrix from J2000 to the mean equator and equinox of the date, row by row. */
export function precession(T: number): Float64Array {
  const as = RAD / 3600;
  const zeta = (2306.2181 * T + 0.30188 * T * T + 0.017998 * T * T * T) * as;
  const z = (2306.2181 * T + 1.09468 * T * T + 0.018203 * T * T * T) * as;
  const theta = (2004.3109 * T - 0.42665 * T * T - 0.041833 * T * T * T) * as;
  const c1 = Math.cos(zeta), s1 = Math.sin(zeta), c2 = Math.cos(theta), s2 = Math.sin(theta), c3 = Math.cos(z), s3 = Math.sin(z);
  return Float64Array.of(
    c3 * c2 * c1 - s3 * s1, -c3 * c2 * s1 - s3 * c1, -c3 * s2,
    s3 * c2 * c1 + c3 * s1, -s3 * c2 * s1 + c3 * c1, -s3 * s2,
    s2 * c1, -s2 * s1, c2);
}

export function skyFrame(ms: number, lat: number, lon: number): SkyFrame {
  const T = centuriesTT(ms), P = precession(T);
  const th = (gmstDeg(ms) + lon) * RAD, ph = lat * RAD;
  const ct = Math.cos(th), st = Math.sin(th), cp = Math.cos(ph), sp = Math.sin(ph);
  const d = Float64Array.of(-st, ct, 0, -sp * ct, -sp * st, cp, cp * ct, cp * st, sp);
  const m = new Float64Array(9);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) m[r * 3 + c] = d[r * 3]! * P[c]! + d[r * 3 + 1]! * P[3 + c]! + d[r * 3 + 2]! * P[6 + c]!;
  /* aberration: 20.4955 arcsec along the Earth's velocity, which is square to the direction of the Sun in the ecliptic. The Sun's
     longitude to a hundredth of a degree (its mean longitude and the equation of the centre) is more than this needs. */
  const M = (357.52911 + 35999.05029 * T) * RAD;
  const L = (280.46646 + 36000.76983 * T + 1.914602 * Math.sin(M) + 0.019993 * Math.sin(2 * M)) * RAD;
  const k = 20.4955 / 3600 * RAD, e = 23.4393 * RAD;
  const vx = k * Math.sin(L), vy = -k * Math.cos(L) * Math.cos(e), vz = -k * Math.cos(L) * Math.sin(e);
  return { ms, lat, lon, T, m, d, b: turn(d, vx, vy, vz) };
}
const turn = (m: Float64Array, x: number, y: number, z: number): V3 =>
  [m[0]! * x + m[1]! * y + m[2]! * z, m[3]! * x + m[4]! * y + m[5]! * z, m[6]! * x + m[7]! * y + m[8]! * z];

/** A J2000 direction seen from the ground: east, north, up, a unit vector to 1e-8 (the aberration is added, not turned in). */
export function toEnu(f: SkyFrame, v: readonly number[]): V3 {
  const e = turn(f.m, v[0]!, v[1]!, v[2]!);
  return [e[0] + f.b[0], e[1] + f.b[1], e[2] + f.b[2]];
}
/** A direction from the ground, east, north and up, as a J2000 direction. */
export function fromEnu(f: SkyFrame, e: readonly number[]): V3 {
  const x = e[0]! - f.b[0], y = e[1]! - f.b[1], z = e[2]! - f.b[2], m = f.m;
  return [m[0]! * x + m[3]! * y + m[6]! * z, m[1]! * x + m[4]! * y + m[7]! * z, m[2]! * x + m[5]! * y + m[8]! * z];
}

/** The unit vector at a right ascension and declination, degrees. */
export function vecOf(ra: number, dec: number): V3 {
  const a = ra * RAD, d = dec * RAD, c = Math.cos(d);
  return [c * Math.cos(a), c * Math.sin(a), Math.sin(d)];
}
/** The right ascension and declination of a direction, degrees. */
export function radecOf(v: readonly number[]): { ra: number; dec: number } {
  return { ra: wrap(Math.atan2(v[1]!, v[0]!) * DEG), dec: Math.atan2(v[2]!, Math.hypot(v[0]!, v[1]!)) * DEG };
}
/** The azimuth (clockwise from north) and elevation of an ENU direction, degrees. */
export function azElOf(e: readonly number[]): { az: number; el: number } {
  return { az: wrap(Math.atan2(e[0]!, e[1]!) * DEG), el: Math.atan2(e[2]!, Math.hypot(e[0]!, e[1]!)) * DEG };
}
/** The angle between two directions, degrees; good at every separation (acos is not, under a few arcminutes). */
export function sepDeg(a: readonly number[], b: readonly number[]): number {
  const x = a[1]! * b[2]! - a[2]! * b[1]!, y = a[2]! * b[0]! - a[0]! * b[2]!, z = a[0]! * b[1]! - a[1]! * b[0]!;
  return Math.atan2(Math.hypot(x, y, z), a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!) * DEG;
}
