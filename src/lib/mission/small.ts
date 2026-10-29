/* The small bodies the planner can fly to: a subset of JPL's numbered asteroids and periodic comets (data/small-bodies.json, baked by
   verification/tools/bake-small-bodies.js), each flown two-body about the Sun from its osculating elements at their epoch. The
   elements are heliocentric, in the ecliptic and equinox of J2000 as JPL gives them: q in AU, angles in degrees, the epoch and the
   time of perihelion in JD TDB. The planets' pulls are left out, so a place far from the epoch is approximate: the bake measured how
   far, against JPL's own ephemerides (its record, verification/fixtures/small-bodies.json). A comet's epoch is its last
   apparition's, decades ago for some.

   Only the body picked joins the sky about the Sun (solar.ts), so its arcs never search ten thousand of them. Pure. */
import type { State } from '../types';
import { etOf } from './de440';

export type SmallKind = 'asteroid' | 'nea' | 'comet';
export interface SmallBody {
  /** JPL's designation: an asteroid's number (433), a comet's (1P) */
  id: string;
  /** its name, or an unnamed asteroid's provisional designation */
  name: string;
  kind: SmallKind;
  /** the osculating elements: epoch (JD TDB), perihelion distance (AU), eccentricity, inclination, argument of perihelion and
   *  longitude of the ascending node (degrees, ecliptic of J2000), time of perihelion (JD TDB) */
  epoch: number; q: number; e: number; i: number; w: number; node: number; tp: number;
  /** absolute magnitude (asteroids) */
  H: number | null;
  /** mean radius (km) and GM (km³/s²), and where they come from: JPL's measured diameter and GM ('m'), its diameter with an assumed
   *  density ('d'), the absolute magnitude with an albedo and an assumed density ('h'), or an assumed comet nucleus ('x') */
  R: number; gm: number; size: 'm' | 'd' | 'h' | 'x';
}
export interface SmallTable { source: string; frame: string; fields: string[]; bodies: (string | number | null)[][] }

/** the astronomical unit, km (IAU 2012) */
export const AU = 149597870.7;
const DEG = Math.PI / 180, TWO_PI = 2 * Math.PI, J2000 = 2451545.0;
/** the obliquity of the ecliptic of J2000 JPL's elements are referred to, 84,381.448″ */
const EPS = 84381.448 / 3600 * DEG, cE = Math.cos(EPS), sE = Math.sin(EPS);
const KINDS: Record<string, SmallKind> = { a: 'asteroid', n: 'nea', c: 'comet' };

/** The table's rows as bodies. */
export function smallBodies(t: SmallTable): SmallBody[] {
  const at = (name: string) => { const k = t.fields.indexOf(name); if (k < 0) throw new Error('small bodies: no field ' + name); return k; };
  const f = { id: at('id'), name: at('name'), kind: at('kind'), epoch: at('epoch'), q: at('q'), e: at('e'), i: at('i'), w: at('w'), node: at('node'),
    tp: at('tp'), H: at('H'), R: at('R'), gm: at('gm'), size: at('size') };
  return t.bodies.map(r => ({
    id: String(r[f.id]), name: String(r[f.name]), kind: KINDS[String(r[f.kind])] ?? 'asteroid',
    epoch: r[f.epoch] as number, q: r[f.q] as number, e: r[f.e] as number, i: r[f.i] as number, w: r[f.w] as number, node: r[f.node] as number,
    tp: r[f.tp] as number, H: r[f.H] as number | null, R: r[f.R] as number, gm: r[f.gm] as number, size: r[f.size] as SmallBody['size']
  }));
}

/** the body's id in the sky about the Sun, apart from every planet's and moon's */
export const smallId = (b: SmallBody): string => 'sb-' + b.id;
/** its name as the page writes it: "433 Eros", "1P/Halley" */
export const smallName = (b: SmallBody): string => (b.kind === 'comet' ? b.name : `${b.id} ${b.name}`);

/** The body about the Sun's centre at an instant (UTC ms), about a Sun of GM mu: km and km/s, ICRF. */
export const smallState = (b: SmallBody, ms: number, mu: number): State => smallAt(b, etOf(ms) / 86400, mu);
/** The same at an instant in JD TDB, as Horizons gives them. */
export const smallAtTdb = (b: SmallBody, jd: number, mu: number): State => smallAt(b, jd - J2000, mu);

/** The same at a time in TDB days from J2000: a JD itself holds a time to 40 µs only. */
export function smallAt(b: SmallBody, t: number, mu: number): State {
  const q = b.q * AU, e = b.e, a = q / (1 - e), n = Math.sqrt(mu / (a * a * a));
  /* the mean anomaly, brought within a turn of the perihelion so Kepler's equation starts near its root */
  let M = (n * (t - (b.tp - J2000)) * 86400) % TWO_PI;
  if (M > Math.PI) M -= TWO_PI; else if (M < -Math.PI) M += TWO_PI;
  let E = e < 0.8 ? M : Math.PI * Math.sign(M || 1);
  for (let k = 0; k < 60; k++) { const d = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E)); E -= d; if (Math.abs(d) < 1e-15) break; }
  const cEa = Math.cos(E), sEa = Math.sin(E), s = Math.sqrt(1 - e * e), Ed = n / (1 - e * cEa);
  const xp = a * (cEa - e), yp = a * s * sEa, vx = -a * sEa * Ed, vy = a * s * cEa * Ed;
  const O = b.node * DEG, w = b.w * DEG, i = b.i * DEG;
  const cO = Math.cos(O), sO = Math.sin(O), cw = Math.cos(w), sw = Math.sin(w), ci = Math.cos(i), si = Math.sin(i);
  const P = [cO * cw - sO * sw * ci, sO * cw + cO * sw * ci, sw * si], Q = [-cO * sw - sO * cw * ci, -sO * sw + cO * cw * ci, cw * si];
  /* the ecliptic of J2000 turned about its x, the equinox, into the equator: ICRF to within the frame bias (about 20 mas) */
  const out = (x: number, y: number) => {
    const ex = x * P[0]! + y * Q[0]!, ey = x * P[1]! + y * Q[1]!, ez = x * P[2]! + y * Q[2]!;
    return { x: ex, y: ey * cE - ez * sE, z: ey * sE + ez * cE };
  };
  return { r: out(xp, yp), v: out(vx, vy) };
}

/** The bodies a search box's words name, best first: a designation given whole ("433", "1p"), then names and designations that
 *  start with the words, then those that hold them anywhere. Case and spaces do not matter. */
export function findSmall(list: readonly SmallBody[], words: string, limit = 12): SmallBody[] {
  const w = fold(words);
  if (!w) return [];
  const exact: SmallBody[] = [], starts: SmallBody[] = [], within: SmallBody[] = [];
  for (const b of list) {
    const id = fold(b.id), name = fold(b.name), full = fold(smallName(b));
    if (id === w) exact.push(b);
    else if (name.startsWith(w) || full.startsWith(w) || id.startsWith(w)) starts.push(b);
    else if (name.includes(w) || full.includes(w)) within.push(b);
    if (exact.length >= limit) break;
  }
  return [...exact, ...starts, ...within].slice(0, limit);
}
const fold = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim();
