/* Orbit Mean-Elements Messages (OMM, CCSDS 502.0), the form the element sets are asked for first (CHANGES-FROM-LEGACY.md, L97).
 *
 * Space-Track.org and CelesTrak both serve the GP catalogue as OMM in JSON: one object per element set, keyed by the CCSDS names
 * (EPOCH, MEAN_MOTION, ECCENTRICITY, ...). Space-Track writes every value as a string, CelesTrak as numbers; `ommFrom` reads either
 * and hands back one normalised record, or null for anything this page would not run SGP4 on. The browser and the API server both
 * import this file, so "is this an OMM the page will propagate" has one answer, as "is this a TLE" has in tle.ts. Pure TypeScript:
 * no DOM, no Node. The browser asks for it as a chunk of its own, the first time an answer carries an OMM.
 *
 * SGP4 runs from the OMM itself (satellite.js's json2satrec, src/lib/core/propagator.ts). The two lines are still written from it
 * (`ommToTle`), because the rest of the page - the elements panel, the exports, the forward-only test, the cache's own check - reads
 * a TLE's columns, and a reader can be shown, copy and check the lines. A catalogue number past 99999 is written in the Alpha-5 form
 * (A0000 is 100000, Z9999 is 339999, I and O are not used); a number past 339999 cannot be written in a TLE at all, and is refused.
 */

/** An OMM as this page keeps it: every number a number, the epoch as written (UTC, no zone, up to microseconds). */
export interface Omm {
  OBJECT_NAME: string;
  OBJECT_ID: string;
  EPOCH: string;
  MEAN_MOTION: number;
  ECCENTRICITY: number;
  INCLINATION: number;
  RA_OF_ASC_NODE: number;
  ARG_OF_PERICENTER: number;
  MEAN_ANOMALY: number;
  EPHEMERIS_TYPE: number;
  CLASSIFICATION_TYPE: string;
  NORAD_CAT_ID: number;
  ELEMENT_SET_NO: number;
  REV_AT_EPOCH: number;
  BSTAR: number;
  MEAN_MOTION_DOT: number;
  MEAN_MOTION_DDOT: number;
}

/** The highest catalogue number a TLE can carry (Alpha-5's Z9999). */
export const TLE_NORAD_MAX = 339_999;
const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ';

/** A catalogue number as a TLE writes it in columns 3-7: five digits, or Alpha-5 past 99999. Null past Z9999. */
export function alpha5(n: number): string | null {
  if (!Number.isInteger(n) || n < 0 || n > TLE_NORAD_MAX) return null;
  return n <= 99_999 ? String(n).padStart(5, '0') : ALPHA[Math.floor(n / 10_000) - 10] + String(n % 10_000).padStart(4, '0');
}

/** The page's spelling of a catalogue number: five digits, zero-padded, as the catalogue writes it, or the plain number past 99999. */
export function satnumOf(n: number): string {
  return n <= 99_999 ? String(n).padStart(5, '0') : String(n);
}

const NUM = /^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/;
const num = (v: unknown): number => typeof v === 'number' ? v : typeof v === 'string' && NUM.test(v.trim()) ? Number(v.trim()) : NaN;
const EPOCH_RE = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,9}))?Z?$/;
const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const text = (v: unknown, max: number): string => typeof v === 'string' ? v.replace(/[^\x20-\x7E]/g, '').trim().slice(0, max) : '';

interface EpochParts { y: number; mo: number; d: number; h: number; mi: number; s: number; us: number }
function epochParts(e: string): EpochParts | null {
  const m = EPOCH_RE.exec(e);
  if (!m) return null;
  const [y, mo, d, h, mi, s] = [m[1], m[2], m[3], m[4], m[5], m[6]].map(Number) as [number, number, number, number, number, number];
  const us = Math.round(Number('0.' + (m[7] ?? '0')) * 1e6);
  const t = Date.UTC(y, mo - 1, d, h, mi, s);
  const back = new Date(t);
  /* a date that does not exist (February 30th) comes back as another one */
  if (!Number.isFinite(t) || back.getUTCFullYear() !== y || back.getUTCMonth() !== mo - 1 || back.getUTCDate() !== d
    || h > 23 || mi > 59 || s > 59 || y < 1957 || y > 2056) return null;
  return { y, mo, d, h, mi, s, us };
}

const two = (n: number): string => String(n).padStart(2, '0');

/** The epoch in ms since 1970, to the millisecond, rounded (json2satrec reads the epoch through a Date). NaN if it is not one. */
export function ommEpochMs(o: Pick<Omm, 'EPOCH'>): number {
  const p = epochParts(o.EPOCH);
  return p ? Date.UTC(p.y, p.mo - 1, p.d, p.h, p.mi, p.s) + Math.round(p.us / 1000) : NaN;
}

/** One OMM from an answer: an object, or an array of them (both sources answer with an array), the one for `norad` if given (the
 *  latest epoch, should there be several). Null for anything that is not a usable SGP4 element set: a missing or unreadable number,
 *  an orbit out of range, an ephemeris type other than SGP4's 0, a number another than the one asked about, or one past what a TLE
 *  can carry. */
export function ommFrom(x: unknown, norad?: string | number): Omm | null {
  if (Array.isArray(x)) {
    let best: Omm | null = null;
    for (const y of x.slice(0, 50)) {
      const o = ommFrom(y, norad);
      if (o && (!best || ommEpochMs(o) > ommEpochMs(best))) best = o;
    }
    return best;
  }
  if (!isObj(x)) return null;
  const epoch = typeof x.EPOCH === 'string' ? x.EPOCH.trim() : '';
  const p = epochParts(epoch);
  if (!p) return null;
  const id = num(x.NORAD_CAT_ID);
  if (!Number.isInteger(id) || id < 1 || id > TLE_NORAD_MAX) return null;
  if (norad !== undefined && id !== Number(norad)) return null;
  const eph = x.EPHEMERIS_TYPE === undefined ? 0 : num(x.EPHEMERIS_TYPE);
  if (eph !== 0) return null;                           // SGP4's own mean elements only; SGP4-XP's are not these
  const o: Omm = {
    OBJECT_NAME: text(x.OBJECT_NAME, 60),
    OBJECT_ID: text(x.OBJECT_ID, 12),
    EPOCH: p.y + '-' + two(p.mo) + '-' + two(p.d) + 'T' + two(p.h) + ':' + two(p.mi) + ':' + two(p.s) + '.' + String(p.us).padStart(6, '0'),
    MEAN_MOTION: num(x.MEAN_MOTION),
    ECCENTRICITY: num(x.ECCENTRICITY),
    INCLINATION: num(x.INCLINATION),
    RA_OF_ASC_NODE: num(x.RA_OF_ASC_NODE),
    ARG_OF_PERICENTER: num(x.ARG_OF_PERICENTER),
    MEAN_ANOMALY: num(x.MEAN_ANOMALY),
    EPHEMERIS_TYPE: 0,
    CLASSIFICATION_TYPE: /^[UCS]$/.test(text(x.CLASSIFICATION_TYPE, 1)) ? text(x.CLASSIFICATION_TYPE, 1) : 'U',
    NORAD_CAT_ID: id,
    ELEMENT_SET_NO: x.ELEMENT_SET_NO === undefined ? 999 : num(x.ELEMENT_SET_NO),
    REV_AT_EPOCH: x.REV_AT_EPOCH === undefined ? 0 : num(x.REV_AT_EPOCH),
    BSTAR: num(x.BSTAR),
    MEAN_MOTION_DOT: num(x.MEAN_MOTION_DOT),
    MEAN_MOTION_DDOT: num(x.MEAN_MOTION_DDOT)
  };
  const deg = (v: number, max: number) => v >= 0 && v <= max;
  /* what a TLE's columns can hold, which is also what SGP4 can be asked to run */
  if (!(o.MEAN_MOTION > 0 && o.MEAN_MOTION < 100) || !(o.ECCENTRICITY >= 0 && o.ECCENTRICITY < 0.99999995)
    || !deg(o.INCLINATION, 180) || !deg(o.RA_OF_ASC_NODE, 360) || !deg(o.ARG_OF_PERICENTER, 360) || !deg(o.MEAN_ANOMALY, 360)
    || !(Math.abs(o.BSTAR) < 1) || !(Math.abs(o.MEAN_MOTION_DOT) < 1) || !(Math.abs(o.MEAN_MOTION_DDOT) < 1)
    || !Number.isInteger(o.ELEMENT_SET_NO) || o.ELEMENT_SET_NO < 0 || !Number.isInteger(o.REV_AT_EPOCH) || o.REV_AT_EPOCH < 0) return null;
  return o;
}

/* ---- writing the two lines ------------------------------------------------------------------------------- */

/** The TLE's checksum: the digits of the first 68 columns, a minus sign counting one, modulo 10. */
export function tleChecksum(line: string): number {
  let s = 0;
  for (const c of line.substring(0, 68)) { if (c >= '0' && c <= '9') s += c.charCodeAt(0) - 48; else if (c === '-') s += 1; }
  return s % 10;
}

/** " .00001234" / "-.00001234": the first derivative's ten columns */
function dot(x: number): string {
  const f = Math.min(Math.abs(x), 0.99999999).toFixed(8);
  return (x < 0 && Number(f) !== 0 ? '-' : ' ') + f.slice(1);
}

/** " 12345-4": a five-digit mantissa with its decimal point assumed in front, and a one-digit power of ten (BSTAR, the second
 *  derivative). A value under 1e-10 is written as zero, which is what the columns can say. */
function expo(x: number): string {
  const a = Math.abs(x);
  if (!(a >= 1e-10)) return ' 00000-0';
  let e = Math.floor(Math.log10(a)) + 1;
  let m = Math.round(a / Math.pow(10, e) * 1e5);
  if (m >= 100000) { m = 10000; e += 1; }
  if (m < 10000) { m *= 10; e -= 1; }                   // log10's own rounding, at an exact power of ten
  if (e > 0) return ' 99999+0';                         // |x| < 1 is asked of the OMM; the columns go no higher
  return (x < 0 ? '-' : ' ') + String(m).padStart(5, '0') + (e < 0 ? '-' : '+') + String(Math.abs(e));
}

/** "98067A  " from "1998-067A" */
function designator(id: string): string {
  const m = /^(\d{2})(\d{2})-(\d{3})([A-Z]{1,3})$/.exec(id);
  return (m ? m[2]! + m[3]! + m[4]! : '').padEnd(8, ' ');
}

/** The two lines of `o`, as Space-Track and CelesTrak write them, with their checksums; null when the number cannot be written in one. */
export function ommToTle(o: Omm): { l1: string; l2: string } | null {
  const sat = alpha5(o.NORAD_CAT_ID);
  const p = epochParts(o.EPOCH);
  if (sat === null || !p) return null;
  const doy = (Date.UTC(p.y, p.mo - 1, p.d) - Date.UTC(p.y, 0, 1)) / 86_400_000 + 1;
  const frac = (((p.h * 60 + p.mi) * 60 + p.s) * 1e6 + p.us) / 864e8;
  const day = (doy + frac).toFixed(8).padStart(12, '0');
  const ang = (v: number) => v.toFixed(4).padStart(8, ' ');
  const b1 = '1 ' + sat + o.CLASSIFICATION_TYPE + ' ' + designator(o.OBJECT_ID) + ' ' + String(p.y % 100).padStart(2, '0') + day + ' '
    + dot(o.MEAN_MOTION_DOT) + ' ' + expo(o.MEAN_MOTION_DDOT) + ' ' + expo(o.BSTAR) + ' 0 ' + String(o.ELEMENT_SET_NO % 10_000).padStart(4, ' ');
  const b2 = '2 ' + sat + ' ' + ang(o.INCLINATION) + ' ' + ang(o.RA_OF_ASC_NODE) + ' '
    + String(Math.round(o.ECCENTRICITY * 1e7)).padStart(7, '0') + ' ' + ang(o.ARG_OF_PERICENTER) + ' ' + ang(o.MEAN_ANOMALY) + ' '
    + o.MEAN_MOTION.toFixed(8).padStart(11, ' ') + String(o.REV_AT_EPOCH % 100_000).padStart(5, ' ');
  if (b1.length !== 68 || b2.length !== 68) return null;
  return { l1: b1 + tleChecksum(b1), l2: b2 + tleChecksum(b2) };
}

/** What satellite.js's json2satrec is handed: the OMM with its epoch rounded to the millisecond, since it reads the epoch through a
 *  Date, which would otherwise cut the microseconds off rather than round them. */
export function ommForSgp4(o: Omm): Omm {
  const ms = ommEpochMs(o);
  return Number.isFinite(ms) ? { ...o, EPOCH: new Date(ms).toISOString().slice(0, 23) } : o;
}
