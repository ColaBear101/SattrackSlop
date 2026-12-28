import { describe, expect, it } from 'vitest';
import { matches, plain, search, things } from '../../src/lib/sky/find';
import { constellationAt, constellations, deepAlso, deepSky, deepTitle, designation, figures, starRows, starShort, starTitle } from '../../src/lib/sky/names';
import { moonFace, starColour } from '../../src/lib/sky/paint';
import type { V3 } from '../../src/lib/sky/frame';
import * as say from '../../src/lib/text/arsky';
import { CONST_JSON, STAR_DATA } from '../../src/scene/sky-data';

/* What the AR view can be asked for by name, and what it says of what it finds (CHANGES-FROM-LEGACY.md, L115). */
const ROWS = starRows(STAR_DATA), ALL = things(ROWS);
const first = (q: string) => search(ALL, q)[0]?.title;

describe('the search', () => {
  it('reads a name as it is typed: accents, apostrophes, Greek letters and case make no difference', () => {
    expect(plain('Boötes')).toBe('bootes');
    expect(plain('β Tauri')).toBe('beta tauri');
    expect(plain("Barnard's Loop")).toBe('barnards loop');
    expect(first('bootes')).toBe('Boötes');
    expect(first('BÖOTES')).toBe('Boötes');
  });
  it('puts the best known thing of a name first', () => {
    for (const [q, want] of [['sun', 'Sun'], ['moon', 'Moon'], ['mars', 'Mars'], ['jup', 'Jupiter'], ['sirius', 'Sirius'], ['orion', 'Orion'], ['vega', 'Vega'], ['perseids', 'Perseids']] as const) expect([q, first(q)]).toEqual([q, want]);
  });
  it('finds a star by its letter or its number as well as by its name', () => {
    expect(first('alpha canis majoris')).toBe('Sirius');
    expect(first('α CMa')).toBe('Sirius');
    expect(first('61 cygni')).toMatch(/61 Cygni/);
  });
  it('knows what a beginner calls things, and says which name it went by', () => {
    for (const [q, want] of [['north star', 'Polaris'], ['big dipper', 'Ursa Major'], ['plough', 'Ursa Major'], ['Southern Cross', 'Crux'], ['seven sisters', 'Pleiades'], ['scorpio', 'Scorpius'], ['orion\'s belt', 'Orion'],
      ['milky way', 'Sagittarius'], ['evening star', 'Venus'], ['corona australis', 'Corona Australis'], ['serpens', 'Serpens']] as const) expect([q, first(q)]).toEqual([q, want]);
    expect(search(ALL, 'north star')[0]!.sub).toMatch(/the North Star$/);
    /* and every name in that list is of something the search has */
    expect(ALL.filter(t => / · the /.test(t.sub)).length).toBeGreaterThanOrEqual(24);
  });
  it('says how well a name answers: the whole of it, its beginning, a word of it, somewhere inside', () => {
    const k = (q: string, title: string) => matches(ALL, q, 200).find(m => m.t.title === title)?.k;
    expect([k('vega', 'Vega'), k('veg', 'Vega'), k('galaxy', 'Andromeda Galaxy'), k('ega', 'Vega')]).toEqual([0, 1, 2, 3]);
    /* what "iss" is in no name's beginning of, so that the station can be put first (atlas.ts) */
    expect(matches(ALL, 'iss', 200).every(m => m.k > 1)).toBe(true);
  });
  it('finds a deep-sky object by any of its names, with a space or without', () => {
    const m31 = search(ALL, 'm31')[0]!;
    expect(m31.key).toBe('d:M31');
    for (const q of ['M 31', 'messier 31', 'andromeda galaxy', 'ngc224', 'NGC 224']) expect([q, search(ALL, q)[0]?.key]).toEqual([q, 'd:M31']);
  });
  it('says nothing for nothing, and never more than it is asked for', () => {
    expect(search(ALL, '')).toEqual([]);
    expect(search(ALL, '  ! ')).toEqual([]);
    expect(search(ALL, 'xyzzy')).toEqual([]);
    expect(search(ALL, 'a').length).toBe(30);
    expect(search(ALL, 'a', 5).length).toBe(5);
  });
  it('gives each thing a key of its own, a title and something to be found by', () => {
    expect(new Set(ALL.map(t => t.key)).size).toBe(ALL.length);
    for (const t of ALL) { expect(t.title.length, t.key).toBeGreaterThan(0); expect(t.words.every(w => w.length > 0), t.key).toBe(true); }
    for (const t of ALL) expect(search(ALL, t.title, 60).some(x => x.key === t.key), t.key + ' ' + t.title).toBe(true);
  });
});

describe('the names', () => {
  it('calls a star by its name, else its letter, else its number, else where it is', () => {
    const s = { name: '', bayer: 'α', flam: '9', con: 'CMa', ly: null, sp: '' };
    expect(starTitle({ ...s, name: 'Sirius' })).toBe('Sirius');
    expect(starTitle(s)).toBe('α Canis Majoris');
    expect(designation({ ...s, bayer: '' })).toBe('9 Canis Majoris');
    expect(starTitle({ ...s, bayer: '', flam: '' })).toBe('Star in Canis Major');
    expect([starShort(s), starShort({ ...s, bayer: '' }), starShort({ ...s, bayer: '', flam: '' })]).toEqual(['α', '9', '']);
  });
  it('gives each figure the constellation\'s own name, and the Serpent\'s two parts one each, in their own places', () => {
    const f = figures(CONST_JSON);
    expect(new Set(f.map(g => g.key)).size).toBe(f.length);
    for (const g of f) if (g.abb !== 'Ser') expect(g.name).toBe(constellations.get(g.abb)!.name);
    const [head, tail] = [f.find(g => g.key === 'Ser')!, f.find(g => g.key === 'Ser2')!];
    expect([head.name, tail.name]).toEqual(['Serpens Caput', 'Serpens Cauda']);
    expect([constellationAt(head.at), constellationAt(tail.at)].filter(c => c === 'Ser').length).toBeGreaterThan(0);
    const ra = (v: V3) => (Math.atan2(v[1], v[0]) * 180 / Math.PI + 360) % 360;
    expect(ra(head.at)).toBeGreaterThan(230); expect(ra(head.at)).toBeLessThan(243);        // west of Ophiuchus
    expect(ra(tail.at)).toBeGreaterThan(262); expect(ra(tail.at)).toBeLessThan(285);        // and east of it
  });
  it('calls a deep-sky object by its name, with its numbers beside it', () => {
    const m31 = deepSky.find(d => d.id === 'M31')!;
    expect(deepTitle(m31)).toBe('Andromeda Galaxy');
    expect(deepAlso(m31)).toContain('M31');
  });
});

describe('the words', () => {
  it('says where a thing is, above the horizon and below it', () => {
    expect(say.whereSaid(45.4, 359.7, 'N')).toBe('45° up · 0° N');
    expect(say.whereSaid(-12.6, 101, 'E')).toBe('13° below the horizon · 101° E');
  });
  it('says when it rises, stands highest and sets, in the order they come', () => {
    const top = { at: '01:00', el: 62.4 };
    expect(say.risesSaid({ always: null, up: true, rise: '09:00', set: '05:00', top })).toBe('highest 01:00, 62° up · sets 05:00');
    expect(say.risesSaid({ always: null, up: false, rise: '19:00', set: '05:00', top })).toBe('rises 19:00 · highest 01:00, 62° up · sets 05:00');
    expect(say.risesSaid({ always: 'up', up: true, rise: null, set: null, top })).toBe('never sets here today · highest 01:00, 62° up');
    expect(say.risesSaid({ always: null, up: true, rise: '09:00', set: '05:00', top: { ...top, past: true } })).toBe('was highest 01:00, 62° up · sets 05:00');
    expect(say.risesSaid({ always: 'down', up: false, rise: null, set: null, top })).toBe('does not rise here today');
  });
  it('writes a minus sign, not a hyphen, and says what a magnitude takes to see', () => {
    expect(say.magSaid(-1.46)).toBe('magnitude −1.5');
    expect(say.magSaid(4)).toBe('magnitude 4.0');
    expect([-1.5, 3, 5.5, 8, 11].map(say.eyeSaid)).toEqual(['among the brightest', 'easy under a dark sky', 'faint, for a dark sky', 'needs binoculars', 'needs a telescope']);
  });
  it('says the Moon\'s phase', () => {
    expect(say.moonPhase(0.01, true)).toBe('new · 1 % lit');
    expect(say.moonPhase(0.3, true)).toBe('waxing crescent · 30 % lit');
    expect(say.moonPhase(0.5, false)).toBe('waning half · 50 % lit');
    expect(say.moonPhase(0.8, false)).toBe('waning gibbous · 80 % lit');
    expect(say.moonPhase(0.99, true)).toBe('full · 99 % lit');
  });
  it('says why a satellite cannot be seen, and until when', () => {
    expect(say.lightSaid('sun', true, { at: '19:12:51', lit: 'umbra' })).toBe('in sunlight until 19:12:51, when it goes into the Earth’s shadow');
    expect(say.lightSaid('sun', false, null)).toBe('in sunlight · but the sky here is not dark');
    expect(say.lightSaid('umbra', true, { at: '19:12:51', lit: 'sun' })).toBe('in the Earth’s shadow, so it cannot be seen until 19:12:51');
  });
  it('says how far the sky was turned to line up, and the tilt that is left over', () => {
    expect(say.alignDone('Vega', -4.26, 0.5)).toBe('Lined up on Vega by turning the sky −4.3°.');
    expect(say.alignDone('Vega', 3, 2.6)).toBe('Lined up on Vega by turning the sky +3.0°. It is still 2.6° too high, which is this phone’s own tilt.');
  });
  it('has no sentence with a dash in it', () => {
    for (const [k, v] of Object.entries(say)) if (typeof v === 'string') expect(v, k).not.toMatch(/[—–]/);
  });
});

describe('what is drawn', () => {
  it('colours a star by its B-V: Rigel is blue, Betelgeuse orange', () => {
    const rgb = (bv: number) => starColour(bv).match(/\d+/g)!.map(Number);
    const blue = rgb(-0.03), red = rgb(1.85);
    expect(blue[2]).toBeGreaterThan(blue[0]!);
    expect(red[0]).toBeGreaterThan(red[2]! + 60);
  });
  it('paints the Moon with the map\'s middle at its middle, its north up and its lit side to the Sun', () => {
    /* a map in four quarters: north-west 40, north-east 80, south-west 120, south-east 160 */
    const w = 64, h = 32, d = new Uint8ClampedArray(w * h * 4);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) d.fill((i < w / 2 ? 40 : 80) + (j < h / 2 ? 0 : 80), (j * w + i) * 4, (j * w + i) * 4 + 3);
    const n = 65, out = new Uint8ClampedArray(n * n * 4), at = (x: number, y: number) => out[(y * n + x) * 4]!;
    /* seen looking north and level: right is east, up is up; its near side faces the observer, so its prime meridian points south */
    const o = { v: [0, 1, 0] as V3, right: [1, 0, 0] as V3, up: [0, 0, 1] as V3, pole: [0, 0, 1] as V3, prime: [0, -1, 0] as V3 };
    moonFace(out, n, { w, h, d }, { ...o, sun: [0, -1, 0] });          // full: the Sun behind the observer
    const [nw, ne, sw, se] = [at(24, 24), at(40, 24), at(24, 40), at(40, 40)];
    expect(ne / nw).toBeCloseTo(2, 0); expect(sw / nw).toBeCloseTo(3, 0); expect(se / nw).toBeCloseTo(4, 0);
    expect(out[3]).toBe(0);                                             // the corner is sky
    moonFace(out, n, { w, h, d }, { ...o, sun: [1, 0, 0] });           // half: the Sun off to the right
    expect(at(48, 40)).toBeGreaterThan(at(16, 40) * 8);
  });
});
