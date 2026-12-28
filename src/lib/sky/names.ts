/* The names of the sky (CHANGES-FROM-LEGACY.md, L115): the tables of atlas-data.ts, read into what the view draws and the search finds.
 *
 * A star is its row in the page's own star table (scene/sky-data.ts STAR_DATA), which atlas-data.ts keeps the order of; a figure is
 * d3-celestial's from the same file; a constellation's border is Roman's table of 1987, which is exact and decides which constellation a
 * direction is in. Pure. */
import { CONSTELLATIONS, DEEP_SKY, MILKY_WAY, ROMAN, SHOWERS, STAR_NAMES } from './atlas-data';
import { precession, radecOf, vecOf, type V3 } from './frame';

export interface StarName { name: string; bayer: string; flam: string; con: string; ly: number | null; sp: string }
export interface StarRow extends StarName { i: number; ra: number; dec: number; mag: number; bv: number; v: V3 }
export interface Constellation { abb: string; name: string; genitive: string }
/** `key` is the abbreviation, but for the tail of the Serpent, the one constellation in two parts: 'Ser' is its head and 'Ser2' its tail */
export interface Figure { key: string; abb: string; name: string; at: V3; lines: Float32Array[] }
export interface DeepObject { id: string; ngc: string; name: string; type: string; ra: number; dec: number; mag: number | null; maj: number; min: number; /** the way a galaxy lies, degrees from north through east, where it is known */ pa: number | null; v: V3 }
export interface Shower { code: string; name: string; from: number; to: number; peakLon: number; ra: number; dec: number; zhr: number; kms: number; /** how the radiant moves, degrees of right ascension and declination for each degree of the Sun's longitude, near enough a day */ dra: number; ddec: number }

export const constellations: ReadonlyMap<string, Constellation> = new Map(CONSTELLATIONS.split('|').map(r => {
  const [abb, name, genitive] = r.split(',') as [string, string, string];
  return [abb, { abb, name, genitive }];
}));

/** The star table (scene/sky-data.ts) with its names: four numbers a star in, a row a star out, in the same order. */
export function starRows(data: string): StarRow[] {
  const n = data.split(',').map(Number), names = STAR_NAMES.split('|');
  return names.map((r, i) => {
    const [name, bayer, flam, con, ly, sp] = r.split(',') as [string, string, string, string, string, string];
    const ra = n[i * 4]! / 100, dec = n[i * 4 + 1]! / 100;
    return { i, ra, dec, mag: n[i * 4 + 2]! / 10, bv: n[i * 4 + 3]! / 100, v: vecOf(ra, dec), name, bayer, flam, con, ly: ly ? +ly : null, sp };
  });
}
/** A star's designation in full: "α Canis Majoris", "61 Cygni", or empty when it has neither letter nor number. */
export function designation(s: StarName): string {
  const g = constellations.get(s.con)?.genitive ?? s.con;
  return s.bayer ? s.bayer + ' ' + g : s.flam ? s.flam + ' ' + g : '';
}
/** What a star is called: its own name, else its designation, else where it is. */
export const starTitle = (s: StarName): string => s.name || designation(s) || 'Star in ' + (constellations.get(s.con)?.name ?? s.con);
/** The short form that fits beside a dot: the name, else the letter alone, else the number. */
export const starShort = (s: StarName): string => s.name || s.bayer || s.flam;

/** The constellation figures (scene/sky-data.ts CONST_JSON), as directions: each line a run of J2000 unit vectors. The names are this file's
 *  own table's, so that the sky, the search and the card say the same one ("Corona Australis", where the figures' file has "Austrina"). That
 *  file gives both parts of the Serpent the tail's name and place: here each has its own, the middle of its lines. */
export function figures(json: string): Figure[] {
  const seen = new Set<string>();
  return (JSON.parse(json) as [string, string, number, number, number[][]][]).map(([abb, said, ra, dec, rows]) => {
    const lines = rows.map(l => {
      const out = new Float32Array(l.length / 2 * 3);
      for (let i = 0; i < l.length; i += 2) out.set(vecOf(l[i]!, l[i + 1]!), i / 2 * 3);
      return out;
    });
    const second = seen.has(abb);
    seen.add(abb);
    if (abb !== 'Ser') return { key: abb, abb, name: constellations.get(abb)?.name ?? said, at: vecOf(ra, dec), lines };
    const m: V3 = [0, 0, 0];
    for (const l of lines) for (let i = 0; i < l.length; i++) m[i % 3] = m[i % 3]! + l[i]!;
    const n = Math.hypot(m[0], m[1], m[2]) || 1;
    return { key: second ? 'Ser2' : 'Ser', abb, name: second ? 'Serpens Cauda' : 'Serpens Caput', at: [m[0] / n, m[1] / n, m[2] / n], lines };
  });
}

export const deepSky: readonly DeepObject[] = DEEP_SKY.split('|').map(r => {
  const [id, ngc, name, type, ra, dec, mag, maj, min, pa] = r.split(',') as string[];
  return { id: id!, ngc: ngc!, name: name!, type: type!, ra: +ra!, dec: +dec!, mag: mag ? +mag : null, maj: +maj! || 0, min: +min! || +maj! || 0, pa: pa ? +pa : null, v: vecOf(+ra!, +dec!) };
});
/** "Andromeda Galaxy", "M37", "NGC 869": what an object is called; and the rest of what it is known by, "M31, NGC 224". */
export const deepTitle = (d: DeepObject): string => d.name || d.id;
export const deepAlso = (d: DeepObject): string => [d.name ? d.id : '', d.ngc].filter(Boolean).join(', ');

export const showers: readonly Shower[] = SHOWERS.split('|').map(r => {
  const [code, name, from, to, peakLon, ra, dec, zhr, kms, dra, ddec] = r.split(',') as string[];
  return { code: code!, name: name!, from: +from!, to: +to!, peakLon: +peakLon!, ra: +ra!, dec: +dec!, zhr: +zhr!, kms: +kms!, dra: +dra!, ddec: +ddec! };
});
/** Whether a shower is running on a date (UTC): from and to are month and day as MMDD, and the Quadrantids run over the new year. */
export function showerOn(s: Shower, ms: number): boolean {
  const d = new Date(ms), k = (d.getUTCMonth() + 1) * 100 + d.getUTCDate();
  return s.from <= s.to ? k >= s.from && k <= s.to : k >= s.from || k <= s.to;
}
/** The Sun's longitude at an instant, degrees, from J2000's equinox, to a hundredth. */
function sunLon(ms: number): number {
  const DEG = Math.PI / 180, T = (ms / 86400000 + 2440587.5 - 2451545) / 36525, M = (357.52911 + 35999.05029 * T) * DEG;
  /* from the mean equinox of the date, taken back to J2000's by the general precession */
  return 280.46646 + 36000.76983 * T + 1.914602 * Math.sin(M) + 0.019993 * Math.sin(2 * M) - 0.00569 - 1.396971 * T;
}
/** how far the Sun is short of the shower's peak, degrees, -180 to 180 */
const toPeak = (s: Shower, ms: number): number => ((s.peakLon - sunLon(ms)) % 360 + 540) % 360 - 180;
/** The shower's peak nearest an instant, UTC ms: when the Sun is at the peak's longitude (J2000), to a few minutes. */
export function showerPeak(s: Shower, ms: number): number {
  const YEAR = 365.25636 * 86400000;
  let t = ms;
  for (let i = 0; i < 6; i++) t += toPeak(s, t) / 360 * YEAR;
  return t;
}
/** The point a shower's meteors come from at an instant, J2000: it moves east about a degree a day, since the Earth's own way does. */
export const showerAt = (s: Shower, ms: number): V3 => { const d = -toPeak(s, ms); return vecOf(s.ra + s.dra * d, Math.max(-90, Math.min(90, s.dec + s.ddec * d))); };

/* The borders: Roman's rows hold for the equator and equinox of B1875, in which they are lines of right ascension and declination. */
const B1875 = precession((2405889.25855 - 2451545) / 36525);
const roman = ROMAN.split('|').map(r => { const [a, b, d, c] = r.split(' ') as [string, string, string, string]; return { lo: +a * 15, hi: +b * 15, dec: +d, abb: c }; });
/** The abbreviation of the constellation a J2000 direction is in. */
export function constellationAt(v: readonly number[]): string {
  const P = B1875, w = [0, 1, 2].map(i => P[i * 3]! * v[0]! + P[i * 3 + 1]! * v[1]! + P[i * 3 + 2]! * v[2]!);
  const { ra, dec } = radecOf(w);
  for (const r of roman) if (dec >= r.dec && ra >= r.lo && ra < r.hi) return r.abb;
  return 'Oct';                                                  // the last row reaches the south pole; this is only for the compiler
}

/** The band of the Milky Way, 0 to 1, along a J2000 direction, between the cells of its map. */
const milky = ((): Float32Array => {
  const out = new Float32Array(MILKY_WAY.w * MILKY_WAY.h);
  for (let i = 0; i < out.length; i++) {
    const c = MILKY_WAY.data.charCodeAt(i);
    out[i] = ((c === 126 ? 92 : c === 125 ? 39 : c) - 35) / 63;    // the two characters a quoted string would have to escape
  }
  return out;
})();
export function milkyWay(x: number, y: number, z: number): number {
  const w = MILKY_WAY.w, h = MILKY_WAY.h, r = Math.hypot(x, y, z) || 1;
  const u = ((Math.atan2(y, x) / (2 * Math.PI) + 1) % 1) * w - 0.5, q = (0.5 - Math.asin(Math.max(-1, Math.min(1, z / r))) / Math.PI) * h - 0.5;
  const i0 = Math.floor(u), j0 = Math.max(0, Math.min(h - 1, Math.floor(q))), j1 = Math.min(h - 1, j0 + 1), fu = u - i0, fv = Math.max(0, Math.min(1, q - j0));
  const a = (i0 + w) % w, b = (i0 + 1) % w;
  return (milky[j0 * w + a]! * (1 - fu) + milky[j0 * w + b]! * fu) * (1 - fv) + (milky[j1 * w + a]! * (1 - fu) + milky[j1 * w + b]! * fu) * fv;
}
