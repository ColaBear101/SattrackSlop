import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import * as satellite from 'satellite.js';
import { parseCatalog } from '../../src/lib/catalogue/parse';
import { TLE_NORAD_MAX, alpha5, ommEpochMs, ommForSgp4, ommFrom, ommToTle, satnumOf, tleChecksum } from '../../shared/omm.js';
import { tleEpochMs, tleOk, tleOkForNorad } from '../../shared/tle.js';
import { ISS, checksum, tleToOmm } from '../server/helpers/tle.js';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const CAT = parseCatalog(fs.readFileSync(path.join(ROOT, 'data', 'catalogue.txt'), 'utf8'));

/* The fields twoline2satrec reads out of the lines: two sets are the same element set when these are equal. */
const FIELDS = ['epochyr', 'epochdays', 'ndot', 'nddot', 'bstar', 'inclo', 'nodeo', 'ecco', 'argpo', 'mo', 'no'] as const;
const fields = (l1: string, l2: string) => {
  const s = satellite.twoline2satrec(l1, l2) as unknown as Record<string, number>;
  return Object.fromEntries(FIELDS.map(k => [k, s[k]]));
};
/* The three columns of line 1 that sources write their own way when the value is zero (" 00000+0" or " 00000-0", "0.00000000" or
   " .00000000"), and the checksum that follows from them. */
const quirkless = (l1: string) => l1.substring(0, 33) + l1.substring(62, 68);

describe('ommFrom - what a usable OMM is', () => {
  it('reads CelesTrak\'s numbers and Space-Track\'s strings into the same record', () => {
    const a = ommFrom(tleToOmm('ISS (ZARYA)', ISS), '25544');
    const b = ommFrom(tleToOmm('ISS (ZARYA)', ISS, { strings: true }), 25544);
    expect(a).not.toBeNull();
    expect(b).toEqual(a);
    expect(a!.NORAD_CAT_ID).toBe(25544);
    expect(a!.OBJECT_ID).toBe('1998-067A');
    expect(a!.EPOCH).toMatch(/^2026-09-12T\d\d:\d\d:\d\d\.\d{6}$/);
  });

  it('takes the one asked about, the latest of several, from an array (both sources answer with one)', () => {
    const one = tleToOmm('ISS', ISS);
    const later = { ...one, EPOCH: '2026-09-13T00:00:00.000000' };
    const other = { ...one, NORAD_CAT_ID: 99 };
    expect(ommFrom([other, one, later], '25544')!.EPOCH).toBe('2026-09-13T00:00:00.000000');
    expect(ommFrom([other], '25544')).toBeNull();
    expect(ommFrom([], '25544')).toBeNull();
  });

  it('refuses what SGP4 would not run or a TLE could not hold', () => {
    const one = tleToOmm('ISS', ISS);
    const bad: Record<string, unknown>[] = [
      { EPOCH: 'yesterday' }, { EPOCH: '2026-02-30T00:00:00' }, { EPOCH: undefined }, { MEAN_MOTION: 'fast' }, { MEAN_MOTION: 0 },
      { ECCENTRICITY: 1 }, { ECCENTRICITY: -0.1 }, { INCLINATION: 181 }, { RA_OF_ASC_NODE: 361 }, { MEAN_ANOMALY: -1 },
      { EPHEMERIS_TYPE: 4 }, { NORAD_CAT_ID: 0 }, { NORAD_CAT_ID: TLE_NORAD_MAX + 1 }, { NORAD_CAT_ID: '25544x' }, { BSTAR: 2 },
      { ELEMENT_SET_NO: 1.5 }, { MEAN_MOTION: '1e' }
    ];
    for (const b of bad) expect(ommFrom({ ...one, ...b }), JSON.stringify(b)).toBeNull();
    expect(ommFrom({ ...one, NORAD_CAT_ID: 25545 }, '25544')).toBeNull();
    for (const x of [null, undefined, 'x', 1, [[]]]) expect(ommFrom(x)).toBeNull();
  });

  it('keeps no control characters or markup-length names', () => {
    const o = ommFrom({ ...tleToOmm('ISS', ISS), OBJECT_NAME: 'ISS\n<b>' + 'x'.repeat(100) })!;
    expect(o.OBJECT_NAME).not.toMatch(/\n/);
    expect(o.OBJECT_NAME.length).toBe(60);
  });
});

describe('ommToTle - the two lines written from an OMM', () => {
  it('gives back every set of the embedded catalogue: line 2 to the character, line 1 to the character but for how a zero is spelled', () => {
    const off: string[] = [];
    for (const e of CAT) {
      const o = ommFrom(tleToOmm(e.name, e), e.satnum);
      const t = o && ommToTle(o);
      expect(t && tleOk(t, e.satnum), e.name).toBe(true);
      expect(fields(t!.l1, t!.l2), e.name).toEqual(fields(e.l1, e.l2));
      if (t!.l2 !== e.l2 || quirkless(t!.l1) !== quirkless(e.l1)) off.push(e.name);
    }
    /* three supplemental sets written by hand, with "+" signs, zero-padded angles and a five-digit set number: the same elements,
       spelled the way no OMM source writes them */
    expect(off).toEqual(['JAMX-0825b', 'Navigator', 'Unknown 3 T17']);
    expect(CAT.length).toBe(2158);
  });

  it('writes a valid checksum and the epoch to the eighth decimal of a day', () => {
    const t = ommToTle(ommFrom(tleToOmm('ISS', ISS))!)!;
    expect(t).toEqual(ISS);
    expect(tleChecksum(t.l1)).toBe(checksum(t.l1));
    expect(tleEpochMs(t.l1)).toBe(tleEpochMs(ISS.l1));
  });

  it('writes a number past 99999 in the Alpha-5 form, which tleOk reads back as that number', () => {
    expect(alpha5(25544)).toBe('25544');
    expect(alpha5(1804)).toBe('01804');
    expect(alpha5(100000)).toBe('A0000');
    expect(alpha5(148493)).toBe('E8493');
    expect(alpha5(TLE_NORAD_MAX)).toBe('Z9999');
    expect(alpha5(TLE_NORAD_MAX + 1)).toBeNull();
    expect(satnumOf(1804)).toBe('01804');
    expect(satnumOf(148493)).toBe('148493');
    const t = ommToTle(ommFrom({ ...tleToOmm('NEW', ISS), NORAD_CAT_ID: 148493 })!)!;
    expect(t.l1.substring(2, 7)).toBe('E8493');
    expect(t.l2.substring(2, 7)).toBe('E8493');
    expect(tleOk(t, '148493')).toBe(true);
    expect(tleOkForNorad(t, '148493')).toBe(true);
    expect(tleOk(t, '48493')).toBe(false);
    expect(tleOk(t, '148494')).toBe(false);
    /* the reader's placeholders are not numbers, and are never read as Alpha-5 */
    expect(tleOk({ l1: t.l1.replace('E8493', 'O0001'), l2: t.l2.replace('E8493', 'O0001') }, 'O0001')).toBe(true);
    expect(tleOk(t, 'E8493')).toBe(true);
  });
});

describe('SGP4 from the OMM', () => {
  it('json2satrec on the OMM and twoline2satrec on its lines agree to the epoch\'s millisecond, across the catalogue', () => {
    let worst = 0;
    for (const e of CAT.filter((_, i) => i % 7 === 0)) {
      const o = ommFrom(tleToOmm(e.name, e), e.satnum)!;
      const a = satellite.json2satrec(ommForSgp4(o) as never), b = satellite.twoline2satrec(e.l1, e.l2);
      if (a.error || b.error) continue;
      const t = new Date(ommEpochMs(o) + 3 * 3600e3);
      const pa = satellite.propagate(a, t), pb = satellite.propagate(b, t);
      if (!pa || !pb || typeof pa.position !== 'object' || typeof pb.position !== 'object') continue;
      const d = Math.hypot(pa.position.x - pb.position.x, pa.position.y - pb.position.y, pa.position.z - pb.position.z);
      worst = Math.max(worst, d);
    }
    /* an epoch is good to 0.864 ms in a TLE and 1 ms through json2satrec: a few metres at 8 km/s, a little more far out */
    expect(worst).toBeLessThan(0.05);
  });

  it('rounds the epoch to the millisecond rather than cutting it', () => {
    const o = ommFrom({ ...tleToOmm('ISS', ISS), EPOCH: '2026-09-12T04:59:21.999700' })!;
    expect(ommForSgp4(o).EPOCH).toBe('2026-09-12T04:59:22.000');
    expect(ommEpochMs(o)).toBe(Date.UTC(2026, 8, 12, 4, 59, 22));
  });
});

describe('the propagator\'s own rounding of the epoch', () => {
  it('is ommForSgp4\'s, for every way the microseconds can fall', async () => {
    const { sgp4Omm } = await import('../../src/lib/core/propagator');
    const base = ommFrom(tleToOmm('ISS', ISS))!;
    for (const f of ['000000', '000499', '000500', '999499', '999500', '999999', '123456']) {
      const o = { ...base, EPOCH: '2026-12-31T23:59:59.' + f };
      expect(sgp4Omm(o), f).toEqual(ommForSgp4(o));
    }
    expect(sgp4Omm(base)).toEqual(ommForSgp4(base));
  });
});
