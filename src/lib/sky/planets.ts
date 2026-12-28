/* The planets as the eye has them (CHANGES-FROM-LEGACY.md, L115): where each is from the observer, how bright, how big, how much of its
 * disc is lit, and how Saturn's rings are tilted.
 *
 * The places are orbits.ts's, good to an arcminute and a half: the Earth from its barycentre with the Moon less the Moon's share, the
 * planet where it was a light time ago, and the observer's place on the ground (up to half an arcminute for Venus at its nearest).
 * Aberration is not in the direction: frame.ts adds it to every direction it turns.
 *
 * The magnitudes are Mallama & Hilton's (2018, Astronomy and Computing 25, 10; the Astronomical Almanac's), without the terms for which
 * side of Mars is showing (0.06 at most). Pure. */
import { Lunar, moonState } from '../core/moon';
import { helio } from './orbits';
import { radecOf, sepDeg, type SkyFrame, type V3 } from './frame';

export type PlanetId = 'mercury' | 'venus' | 'mars' | 'jupiter' | 'saturn' | 'uranus' | 'neptune';
export const AU_KM = 149597870.7, C_KMS = 299792.458;
const RAD = Math.PI / 180, DEG = 180 / Math.PI;

/** Each one's row in orbits.ts, its equatorial radius (km) and flattening, and its north pole's right ascension and declination at J2000
 *  (degrees; IAU 2015, NAIF's pck00011, whose drift over a century is under a tenth of a degree). */
export const PLANETS: readonly { id: PlanetId; name: string; np: number; R: number; f: number; ra: number; dec: number }[] = [
  { id: 'mercury', name: 'Mercury', np: 1, R: 2440.5, f: 0, ra: 281.0103, dec: 61.4155 },
  { id: 'venus', name: 'Venus', np: 2, R: 6051.8, f: 0, ra: 272.76, dec: 67.16 },
  { id: 'mars', name: 'Mars', np: 4, R: 3396.2, f: 0.0059, ra: 317.6872, dec: 52.8865 },
  { id: 'jupiter', name: 'Jupiter', np: 5, R: 71492, f: 0.0649, ra: 268.0566, dec: 64.4953 },
  { id: 'saturn', name: 'Saturn', np: 6, R: 60268, f: 0.098, ra: 40.589, dec: 83.537 },
  { id: 'uranus', name: 'Uranus', np: 7, R: 25559, f: 0.0229, ra: 257.311, dec: -15.175 },
  { id: 'neptune', name: 'Neptune', np: 8, R: 24764, f: 0.0171, ra: 299.36, dec: 43.46 }
];

export interface PlanetNow {
  id: PlanetId; name: string;
  /** the direction from the observer, J2000, a unit vector; and the same as right ascension and declination, degrees */
  v: V3; ra: number; dec: number;
  /** from the observer and from the Sun, km */
  distKm: number; sunKm: number;
  /** the angle Sun-planet-Earth, degrees, and the lit share of the disc */
  phase: number; lit: number;
  mag: number;
  /** the disc's angular diameter across its equator, arcsec */
  arcsec: number;
  /** its north pole, J2000 */
  pole: V3;
  /** how far north of its equator the Earth stands, degrees: what opens Saturn's rings */
  tilt: number;
  /** the angle from the Sun across the sky, degrees */
  elong: number;
}

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const len = (a: V3): number => Math.hypot(a[0], a[1], a[2]);
const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const dirOf = (raDeg: number, decDeg: number): V3 => {
  const c = Math.cos(decDeg * RAD);
  return [c * Math.cos(raDeg * RAD), c * Math.sin(raDeg * RAD), Math.sin(decDeg * RAD)];
};

/** The Moon's share of the Earth's place, km: orbits.ts gives the two's barycentre. The Moon is moon.ts's, of the date, taken back to J2000. */
function earthOffset(ms: number, f: SkyFrame): V3 {
  const [x, y, z] = moonState(new Date(ms)).eci, d = f.d, m = f.m, k = -Lunar.MU;
  const e = d[0]! * x + d[1]! * y + d[2]! * z, n = d[3]! * x + d[4]! * y + d[5]! * z, u = d[6]! * x + d[7]! * y + d[8]! * z;
  return [k * (m[0]! * e + m[3]! * n + m[6]! * u), k * (m[1]! * e + m[4]! * n + m[7]! * u), k * (m[2]! * e + m[5]! * n + m[8]! * u)];
}

/** The seven planets from the observer whose frame this is, at its instant. */
export function planetsAt(f: SkyFrame): PlanetNow[] {
  const emb = helio(3, f.T), off = earthOffset(f.ms, f);
  /* the observer on the ground, along their own vertical (the round Earth the Moon's place is seen from too), from the Sun, km */
  const obs = [0, 1, 2].map(i => emb[i]! * AU_KM + off[i]! + f.m[6 + i]! * 6378.137) as V3;
  const toSun: V3 = [-obs[0], -obs[1], -obs[2]];
  return PLANETS.map(p => {
    const at = (T: number): V3 => helio(p.np, T).map(x => x * AU_KM) as V3;
    /* where it was when the light left it: the light time from where it is now, which is out by under a second */
    const pos = at(f.T - len(sub(at(f.T), obs)) / C_KMS / 86400 / 36525);
    const d = sub(pos, obs), distKm = len(d), sunKm = len(pos);
    const v: V3 = [d[0] / distKm, d[1] / distKm, d[2] / distKm];
    const phase = sepDeg(d, pos);                               // observer to planet against Sun to planet: the angle at the planet
    const pole = dirOf(p.ra, p.dec);
    const lat = (x: number): number => Math.asin(Math.max(-1, Math.min(1, x))) * DEG;
    const tilt = lat(-dot(pole, v)), sunLat = lat(-dot(pole, pos) / sunKm);
    return {
      id: p.id, name: p.name, v, ...radecOf(v), distKm, sunKm, phase, lit: (1 + Math.cos(phase * RAD)) / 2,
      mag: magnitude(p.id, sunKm / AU_KM, distKm / AU_KM, phase, tilt, sunLat, 2000 + f.T * 100),
      arcsec: 2 * Math.asin(p.R / distKm) * DEG * 3600, pole, tilt, elong: sepDeg(v, toSun)
    };
  });
}

/** A planet's V magnitude: r and delta its distances from the Sun and the observer (au), a the phase angle (degrees), and the
 *  latitudes on it over which the Earth and the Sun stand (degrees). */
export function magnitude(id: PlanetId, r: number, delta: number, a: number, earthLat: number, sunLat: number, year: number): number {
  const d = 5 * Math.log10(r * delta);
  switch (id) {
    case 'mercury': return -0.613 + d + a * (6.3280e-2 + a * (-1.6336e-3 + a * (3.3644e-5 + a * (-3.4265e-7 + a * (1.6893e-9 - 3.0334e-12 * a)))));
    case 'venus': return a < 163.7 ? -4.384 + d + a * (-1.044e-3 + a * (3.687e-4 + a * (-2.814e-6 + 8.938e-9 * a)))
      : 236.05828 + d + a * (-2.81914 + 8.39034e-3 * a);
    case 'mars': return a <= 50 ? -1.601 + d + a * (2.267e-2 - 1.302e-4 * a) : -0.367 + d + a * (-0.02573 + 3.445e-4 * a);
    case 'jupiter': return -9.395 + d + a * (-3.7e-4 + 6.16e-4 * a);          // never past 12 degrees of phase from the Earth
    case 'saturn': {
      const b = earthLat * sunLat > 0 ? Math.sqrt(earthLat * sunLat) : 0, s = Math.sin(b * RAD);
      return -8.914 - 1.825 * s + 0.026 * a - 0.378 * s * Math.exp(-2.25 * a) + d;
    }
    case 'uranus': return -7.110 - 8.4e-4 * (Math.abs(earthLat) + Math.abs(sunLat)) / 2 + d + (a > 3.1 ? a * (6.587e-3 + 1.045e-4 * a) : 0);
    case 'neptune': return Math.max(-7, Math.min(-6.89, -6.89 - 0.0054 * (year - 1980))) + d + (a > 1.9 ? a * (7.944e-3 + 9.617e-5 * a) : 0);
  }
}
