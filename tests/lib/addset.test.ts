/* The picker's "Paste a TLE or OMM, or look up a NORAD number" (CHANGES-FROM-LEGACY.md, L97): what a paste is read as, and the words
   for each way of refusing it. */
import { describe, expect, it } from 'vitest';
import { PASTE_MAX, readPaste } from '../../src/lib/catalogue/addset';
import { addRefusal } from '../../src/lib/text/addset';
import { tleSourceText } from '../../src/lib/export/source';
import { liveLine } from '../../src/lib/text/provenance';
import { ommFrom } from '../../shared/omm.js';
import { ISS, makeTle, tleToOmm, withChecksum } from '../server/helpers/tle.js';

describe('readPaste', () => {
  it('reads one to six digits as a number to look up, in the catalogue\'s spelling', () => {
    expect(readPaste(' 25544 ')).toEqual({ kind: 'number', satnum: '25544' });
    expect(readPaste('1804')).toEqual({ kind: 'number', satnum: '01804' });
    expect(readPaste('148493')).toEqual({ kind: 'number', satnum: '148493' });
    expect(readPaste('1234567').kind).toBe('bad');
  });

  it('reads two lines, or three with a name (Space-Track\'s "0 " dropped), with any line endings and margins', () => {
    expect(readPaste(ISS.l1 + '\n' + ISS.l2)).toEqual({ kind: 'set', fmt: 'TLE', name: 'NORAD 25544', satnum: '25544', ...ISS });
    expect(readPaste('  ISS (ZARYA)  \r\n' + ISS.l1 + '  \r\n' + ISS.l2 + '\r\n')).toMatchObject({ name: 'ISS (ZARYA)', l1: ISS.l1, l2: ISS.l2 });
    expect(readPaste('0 ISS (ZARYA)\n' + ISS.l1 + '\n' + ISS.l2)).toMatchObject({ name: 'ISS (ZARYA)' });
    const t = makeTle(1804, Date.UTC(2026, 8, 12));
    expect(readPaste(t.l1 + '\n' + t.l2)).toMatchObject({ satnum: '01804' });
  });

  it('reads the Alpha-5 form as the number it stands for', () => {
    const a1 = withChecksum(ISS.l1.slice(0, 2) + 'E8493' + ISS.l1.slice(7, 68));
    const a2 = withChecksum(ISS.l2.slice(0, 2) + 'E8493' + ISS.l2.slice(7, 68));
    expect(readPaste(a1 + '\n' + a2)).toMatchObject({ kind: 'set', satnum: '148493', name: 'NORAD 148493' });
  });

  it('reads an OMM, an object or an array, Space-Track\'s strings or CelesTrak\'s numbers, and writes its lines', () => {
    for (const o of [tleToOmm('ISS (ZARYA)', ISS), [tleToOmm('ISS (ZARYA)', ISS, { strings: true })]]) {
      const r = readPaste(JSON.stringify(o, null, 2));
      expect(r).toMatchObject({ kind: 'set', fmt: 'OMM', name: 'ISS (ZARYA)', satnum: '25544', l1: ISS.l1, l2: ISS.l2 });
      expect((r as { omm: unknown }).omm).toEqual(ommFrom(tleToOmm('ISS (ZARYA)', ISS)));
    }
  });

  it('refuses what is not one, and says which', () => {
    const why = (s: string) => { const r = readPaste(s); return r.kind === 'bad' ? r.why : r.kind; };
    expect(why('   ')).toBe('empty');
    expect(why('x'.repeat(PASTE_MAX + 1))).toBe('too-long');
    expect(why('{"EPOCH":"x"}')).toBe('omm');
    expect(why('[1, 2')).toBe('omm');
    expect(why('hello')).toBe('no-lines');
    expect(why(ISS.l2 + '\n' + ISS.l1)).toBe('no-lines');
    const wrong = (Number(ISS.l1[68]) + 1) % 10;
    expect(why(ISS.l1.slice(0, 68) + wrong + '\n' + ISS.l2)).toBe('checksum-1');
    expect(why(ISS.l1 + '\n' + ISS.l2.slice(0, 60))).toBe('checksum-2');
    const other = makeTle(25545, Date.UTC(2026, 8, 12));
    expect(why(ISS.l1 + '\n' + other.l2)).toBe('numbers');
    for (const w of ['empty', 'omm', 'no-lines', 'checksum-1', 'checksum-2', 'numbers', 'too-long'] as const) expect(addRefusal(w)).toMatch(/\.$/);
  });
});

describe('a pasted set, as the page says it', () => {
  it('is the reader\'s, not a source\'s, on screen and in the file', () => {
    const at = Date.UTC(2026, 8, 13);
    const [state, line] = liveLine({ custom: false, prov: { pasted: 'OMM', at }, embedded: false, now: at });
    expect(state).toBe('snap');
    expect(JSON.stringify(line)).toContain('an OMM');
    expect(JSON.stringify(line)).not.toMatch(/checked (just now|.* ago)/);
    expect(tleSourceText({ custom: false, prov: { pasted: 'TLE', at }, embedded: false, l1: ISS.l1, l2: ISS.l2, cached: null }))
      .toBe('pasted by the reader as a TLE 2026-09-13T00:00:00.000Z; not checked against a source');
  });
});
