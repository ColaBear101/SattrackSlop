/* What the reader typed or pasted into the picker's "Paste a TLE or OMM, or a NORAD number" (CHANGES-FROM-LEGACY.md, L97), read:
 *
 *   a number      one to six digits: looked up, as the page looks up a newer set (state/addset.ts)
 *   a TLE         two lines starting "1 " and "2 ", with a name line before them or not (a "0 " in front of the name, as Space-Track's
 *                 three-line form writes it, is dropped); both checksums must hold, and both lines must carry one number, in five
 *                 digits or the Alpha-5 form
 *   an OMM        JSON, an object or an array of them, as Space-Track and CelesTrak serve it (shared/omm.ts reads it); its lines are
 *                 written from it
 *
 * Pure: no DOM, no state. Whether SGP4 can run it is not decided here: that is the analysis's, when it is put on screen. */
import { alpha5, ommFrom, ommToTle, satnumOf, tleChecksum, type Omm } from '../../../shared/omm';
import { tleFromText, tleOkForNorad } from '../../../shared/tle';

export type AddWhy = 'empty' | 'omm' | 'no-lines' | 'checksum-1' | 'checksum-2' | 'numbers' | 'too-long';

export type Pasted =
  | { kind: 'number'; satnum: string }
  | { kind: 'set'; fmt: 'TLE' | 'OMM'; name: string; satnum: string; l1: string; l2: string; omm?: Omm }
  | { kind: 'bad'; why: AddWhy; line?: 1 | 2 };

/** what a paste may be at most: a few sets' worth, never a catalogue */
export const PASTE_MAX = 20_000;

/** columns 3-7 as a number: five digits, or Alpha-5 (A0000 is 100000; I and O are not used) */
function numberOf(cols: string): number | null {
  const c = cols.trim();
  if (/^\d{1,5}$/.test(c)) return Number(c);
  const m = /^([A-HJ-NP-Z])(\d{4})$/.exec(c);
  return m ? ('ABCDEFGHJKLMNPQRSTUVWXYZ'.indexOf(m[1]!) + 10) * 10_000 + Number(m[2]) : null;
}

export function readPaste(raw: string): Pasted {
  const text = raw.trim();
  if (!text) return { kind: 'bad', why: 'empty' };
  if (text.length > PASTE_MAX) return { kind: 'bad', why: 'too-long' };
  if (/^\d{1,6}$/.test(text)) return { kind: 'number', satnum: satnumOf(Number(text)) };

  if (text[0] === '{' || text[0] === '[') {
    let j: unknown;
    try { j = JSON.parse(text); } catch { return { kind: 'bad', why: 'omm' }; }
    const omm = ommFrom(j), lines = omm && ommToTle(omm);
    if (!omm || !lines) return { kind: 'bad', why: 'omm' };
    const satnum = satnumOf(omm.NORAD_CAT_ID);
    return { kind: 'set', fmt: 'OMM', name: omm.OBJECT_NAME || 'NORAD ' + omm.NORAD_CAT_ID, satnum, ...lines, omm };
  }

  const pair = tleFromText(text.split(/\r?\n/).map(s => s.trim()).join('\n'));
  if (!pair) return { kind: 'bad', why: 'no-lines' };
  const { l1, l2 } = pair;
  if (l1.length < 69 || tleChecksum(l1) !== Number(l1[68])) return { kind: 'bad', why: 'checksum-1', line: 1 };
  if (l2.length < 69 || tleChecksum(l2) !== Number(l2[68])) return { kind: 'bad', why: 'checksum-2', line: 2 };
  const n = numberOf(l1.substring(2, 7));
  if (n === null || n !== numberOf(l2.substring(2, 7)) || alpha5(n) === null) return { kind: 'bad', why: 'numbers' };
  const satnum = satnumOf(n);
  const rec = { l1: l1.slice(0, 69), l2: l2.slice(0, 69) };
  if (!tleOkForNorad(rec, String(n))) return { kind: 'bad', why: 'numbers' };
  /* the line before the pair, if it is a name: Space-Track's three-line form puts "0 " in front of it */
  const lines = text.split(/\r?\n/).map(s => s.trim());
  const k = lines.indexOf(l1.trim());
  const before = k > 0 ? lines[k - 1]!.replace(/^0 /, '').replace(/[^\x20-\x7E]/g, '').trim().slice(0, 60) : '';
  return { kind: 'set', fmt: 'TLE', name: before || 'NORAD ' + n, satnum, ...rec };
}
