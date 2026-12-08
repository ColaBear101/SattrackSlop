/* Element sets and decay-history pages made to measure, for tests that need a particular epoch, number or shape. */
import { tleEpochMs } from '../../../shared/tle.js';

/** The TLE mod-10 checksum: the digits of the first 68 columns, a '-' counting 1, anything else 0. */
export function checksum(line: string): number {
  let s = 0;
  for (const c of line.substring(0, 68)) {
    if (c >= '0' && c <= '9') s += Number(c);
    else if (c === '-') s += 1;
  }
  return s % 10;
}
export const withChecksum = (body68: string): string => body68 + checksum(body68);

/* A real set, the ISS from data/catalogue.txt, used as the template: every column is where a real TLE has it. */
const ISS1 = '1 25544U 98067A   26255.20788499  .00004954  00000-0  97729-4 0  9997';
const ISS2 = '2 25544  51.6305 229.4056 0004953 131.3152 228.8264 15.49086570585248';

export const ISS = { l1: ISS1, l2: ISS2 };
export const ISS_EPOCH_MS = tleEpochMs(ISS1);                            // 2026 day 255.20788499

/** The two columns of line 1 that hold the epoch: two-digit year and day of year with 8 decimals (12 characters). */
export function epochField(epochMs: number): string {
  const d = new Date(epochMs);
  const year = d.getUTCFullYear();
  const doy = (epochMs - Date.UTC(year, 0, 1)) / 86400000 + 1;
  return String(year % 100).padStart(2, '0') + doy.toFixed(8).padStart(12, '0');
}

export interface MakeTle { l1: string; l2: string }

/** A valid pair (checksums recomputed) for `norad`, with the epoch at `epochMs`. `meanMotion` replaces the 11-column
 *  mean-motion field when given. The number is written zero-padded to five columns, as a real TLE spells it. */
export function makeTle(norad: number | string, epochMs: number, o: { meanMotion?: number; bstarExp?: string } = {}): MakeTle {
  const id = String(Number(norad)).padStart(5, '0');
  const b1 = ISS1.substring(0, 2) + id + ISS1.substring(7, 18) + epochField(epochMs) + ISS1.substring(32, 68);
  let b2 = ISS2.substring(0, 2) + id + ISS2.substring(7, 68);
  if (o.meanMotion !== undefined) b2 = b2.substring(0, 52) + o.meanMotion.toFixed(8).padStart(11, ' ') + b2.substring(63, 68);
  return { l1: withChecksum(b1), l2: withChecksum(b2) };
}

/** What CelesTrak's gp.php sends: a 24-character name line, then the two lines, CRLF-ended. */
export function celestrakText(name: string, t: MakeTle): string {
  return name.padEnd(24) + '\r\n' + t.l1 + '\r\n' + t.l2 + '\r\n';
}

/** What the TLE mirror sends: JSON with line1 and line2 among other fields. */
export function mirrorJson(name: string, t: MakeTle, id: number | string): string {
  return JSON.stringify({ '@context': 'https://www.w3.org/ns/hydra/context.jsonld', '@type': 'Tle',
    satelliteId: Number(id), name, date: '2026-09-12T04:59:21+00:00', line1: t.l1, line2: t.l2 });
}

/* ---- the same set as an OMM (L97) --------------------------------------------------------------------------- */

/** "-12345-4" -> -0.12345e-4: a TLE's assumed-decimal exponent field. */
const expoField = (s: string): number => {
  const t = s.replace(/\s/g, '');
  const m = /^([+-]?)(\d+)([+-]\d)$/.exec(t);
  return m ? (m[1] === '-' ? -1 : 1) * Number('0.' + m[2]) * Math.pow(10, Number(m[3])) : NaN;
};

/** A TLE read into the OMM that Space-Track and CelesTrak would serve for it (CelesTrak's numbers; `strings` for Space-Track's way
 *  of writing every value as a string). The epoch is written to the microsecond, as both do. */
export function tleToOmm(name: string, t: MakeTle, o: { strings?: boolean } = {}): Record<string, unknown> {
  const { l1, l2 } = t;
  const yy = Number(l1.substring(18, 20)), year = yy < 57 ? 2000 + yy : 1900 + yy;
  const doy = Number(l1.substring(20, 32));
  const day = Math.floor(doy), us = Math.round((doy - day) * 864e8);
  const d = new Date(Date.UTC(year, 0, day) + Math.floor(us / 1000));
  const epoch = d.toISOString().slice(0, 19) + '.' + String(us % 1e6).padStart(6, '0');
  const intl = l1.substring(9, 17).trim();
  const id = /^(\d{2})(\d{3})([A-Z]+)$/.exec(intl);
  const col = l1.substring(2, 7).trim();
  const norad = /^[A-Z]/.test(col) ? ('ABCDEFGHJKLMNPQRSTUVWXYZ'.indexOf(col[0]!) + 10) * 10000 + Number(col.slice(1)) : Number(col);
  const v = (x: number | string) => (o.strings ? String(x) : x);
  return {
    OBJECT_NAME: name,
    OBJECT_ID: id ? (Number(id[1]) < 57 ? '20' : '19') + id[1] + '-' + id[2] + id[3] : '',
    EPOCH: epoch,
    MEAN_MOTION: v(Number(l2.substring(52, 63))),
    ECCENTRICITY: v(Number('0.' + l2.substring(26, 33))),
    INCLINATION: v(Number(l2.substring(8, 16))),
    RA_OF_ASC_NODE: v(Number(l2.substring(17, 25))),
    ARG_OF_PERICENTER: v(Number(l2.substring(34, 42))),
    MEAN_ANOMALY: v(Number(l2.substring(43, 51))),
    EPHEMERIS_TYPE: v(0),
    CLASSIFICATION_TYPE: l1[7],
    NORAD_CAT_ID: v(norad),
    ELEMENT_SET_NO: v(Number(l1.substring(64, 68))),
    REV_AT_EPOCH: v(Number(l2.substring(63, 68))),
    BSTAR: v(expoField(l1.substring(53, 61))),
    MEAN_MOTION_DOT: v(Number(l1.substring(33, 43).replace(' ', ''))),
    MEAN_MOTION_DDOT: v(expoField(l1.substring(44, 52)))
  };
}

/* ---- the decay-history page (the shapes verification/suites/verify-lifetime.js builds) ----------------------- */

const DAY = 86400000;
/** an element set of the page; `inc` and `raan` (deg) are 0 when not given, as every page here had them before L68 */
export interface PlotRowSpec { t: number; sma: number; ecc: number | null; inc?: number | null; raan?: number | null }

/** A falling orbit, one element set a day: `from` km to about `to` km over 220 days, steepening as it goes, which is
 *  the shape of KNACKSAT-2's record. Ending `endAgo` days before `nowMs`. */
export function falling(nowMs: number, ecc: number | null, endAgo: number, from: number, to: number): PlotRowSpec[] {
  const t1 = nowMs - endAgo * DAY, n = 221, rows: PlotRowSpec[] = [];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    rows.push({ t: t1 - (n - 1 - i) * DAY, sma: from - (from - to) * (0.72 * t + 0.28 * t * t), ecc });
  }
  return rows;
}

/** The page CelesTrak serves: one plotData string, header first. */
export function plotPage(rows: PlotRowSpec[]): string {
  return '<html><body><script>var plotData = "Date,RAAN,Inclination,Arg of Perigee,SMA,Eccentricity|' +
    rows.map(r => [new Date(r.t).toISOString().replace('Z', ''), r.raan === null ? '' : r.raan ?? 0, r.inc === null ? '' : r.inc ?? 0, 0, r.sma,
      r.ecc === null ? '' : r.ecc].join(',')).join('|') +
    '";</script></body></html>';
}

/** A history with a header and no rows at all. */
export const EMPTY_PLOT = 'var plotData = "Date,RAAN,Inclination,Arg of Perigee,SMA,Eccentricity"';
