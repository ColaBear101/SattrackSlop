import { describe, expect, it } from 'vitest';
import { brightPasses, darkSpans, FRESH_MS, nextLight, Overhead, SEEN_EL, SEEN_MAG, type SatLook, type SatSource } from '../../src/lib/sky/overhead';
import type { Track } from '../../src/lib/types';
import { sepDeg } from '../../src/lib/sky/frame';
import { BANGKOK, byName, world } from './helpers';

/* Every bright satellite overhead, and the night's visible passes (CHANGES-FROM-LEGACY.md, L116): what the view draws between two
   answers against the answer itself, and the passes found against a search a second at a time. */
// further north than the page's own Bangkok: a low orbit is lit there for more of a September night, so there is more to find
const { eng, optics } = world({ ...BANGKOK, name: 'Prague', lat: 50.08, lon: 14.43 });
const T0 = Date.parse('2026-09-12T10:00:00Z');
let asked = 0;
const source = (name: string): SatSource => {
  const entry = byName(name), track = (eng.compute(entry, T0, 24) as { track: Track }).track;
  return {
    name, satnum: entry.satnum, epochMs: eng.elements(entry.l1, entry.l2).epoch.getTime(),
    at: ms => {
      asked++;
      const s = eng.stateAt(track, ms), o = s && optics.opticalAt(track, ms);
      return s && o ? { az: s.az, el: s.el, rng: s.rng, lit: o.lit, mag: o.mag } : null;
    }
  };
};
const RAD = Math.PI / 180;
const unit = (l: SatLook) => [Math.cos(l.el * RAD) * Math.sin(l.az * RAD), Math.cos(l.el * RAD) * Math.cos(l.az * RAD), Math.sin(l.el * RAD)];
const ISS = source('ISS (ZARYA)'), HST = source('HST');
const MORE = ['CSS (TIANHE-1)', 'AQUA', 'TERRA', 'LANDSAT 8', 'NOAA 19'].map(source);
const sunEl = (ms: number) => optics.opticalAt((eng.compute(byName('HST'), T0, 1) as { track: Track }).track, ms)!.sunEl;

describe('Overhead', () => {
  it('draws a spacecraft within a hundredth of a degree of where SGP4 has it, at every instant of a day', () => {
    const o = new Overhead([ISS]);
    let worst = 0, up = 0;
    for (let ms = T0; ms < T0 + 86400000; ms += 1700) {
      const n = o.one(ISS, ms), l = ISS.at(ms)!;
      if (l.el < 0) { if (n) expect(n.el).toBeLessThan(0); continue; }
      up++;
      worst = Math.max(worst, sepDeg(n!.v, unit(l)));
      expect(Math.abs(n!.rng - l.rng)).toBeLessThan(0.1);
    }
    expect(up).toBeGreaterThan(500);
    expect(worst).toBeLessThan(0.01);
  });

  it('asks for far less than a position a frame, and not for one far below the horizon', () => {
    const o = new Overhead([ISS]);
    asked = 0;
    for (let ms = T0; ms < T0 + 600000; ms += 16.7) o.up(ms);
    expect(asked).toBeLessThan(2 * 600 / 5 + 4);
  });

  it('follows a clock that is dragged back and forth', () => {
    const o = new Overhead([ISS]);
    for (const d of [0, 7200000, -3600000, 86000000, 86001000, 85999000]) {
      const n = o.one(ISS, T0 + d), l = ISS.at(T0 + d)!;
      expect(sepDeg(n!.v, unit(l))).toBeLessThan(0.01);
    }
  });

  it('gives nothing for an element set more than a fortnight from its epoch', () => {
    const o = new Overhead([ISS]);
    expect(o.one(ISS, ISS.epochMs + FRESH_MS + 1000)).toBeNull();
    expect(o.one(ISS, ISS.epochMs - FRESH_MS - 1000)).toBeNull();
    /* but where the console draws the spacecraft it has on screen, its card says so */
    expect(o.one(ISS, ISS.epochMs + FRESH_MS + 1000, true)).not.toBeNull();
  });
});

describe('the night\'s visible passes', () => {
  const DAYS = 2 * 86400000, dark = darkSpans(sunEl, T0, T0 + DAYS);
  const run = (list: SatSource[]) => { const g = brightPasses(list, dark); let r = g.next(); let last = -1; while (!r.done) { expect(r.value).toBeGreaterThanOrEqual(last); last = r.value; r = g.next(); } return r.value; };

  it('leaves out a pass the end of the search cuts in two, and not one the dawn does', () => {
    /* the same nights, searched only as far as the middle of a pass: that pass is in the next list, whole, and not half of it in this one */
    const all = run([ISS, HST, ...MORE]).filter(p => p.ends !== 'dawn' && p.to - p.from > 120000), p = all[0]!, mid = (p.from + p.to) / 2;
    const cut = darkSpans(sunEl, T0, mid);
    expect(cut.at(-1)!.slice(1)).toEqual([mid, true]);
    expect(dark.slice(0, -1).every(d => !d[2])).toBe(true);
    const g = brightPasses([p.s], cut); let r = g.next(); while (!r.done) r = g.next();
    expect(r.value.filter(q => q.to >= mid - 1000)).toEqual([]);
    expect(r.value.length).toBe(all.filter(q => q.s === p.s && q.to < mid).length);
  });

  it('finds the dark hours', () => {
    expect(dark.length).toBeGreaterThan(0);
    for (const [a, b] of dark) {
      expect(sunEl((a + b) / 2)).toBeLessThan(-6);
      if (a > T0) expect(Math.abs(sunEl(a) + 6)).toBeLessThan(0.02);
      if (b < T0 + DAYS) expect(Math.abs(sunEl(b) + 6)).toBeLessThan(0.02);
    }
  });

  it('are the same stretches a search a second at a time finds, with their ends to a second and why they end', () => {
    let found = 0;
    const ends = new Set<string>();
    for (const s of [ISS, HST, ...MORE]) {
      const got = run([s]);
      found += got.length; got.forEach(p => ends.add(p.ends));
      /* the slow way */
      const want: [number, number][] = [];
      for (const [d0, d1] of dark) {
        let from: number | null = null;
        for (let ms = d0; ms <= d1; ms += 1000) {
          const l = s.at(ms), on = !!l && l.el >= SEEN_EL && l.lit === 'sun' && l.mag !== null && l.mag <= SEEN_MAG;
          if (on && from === null) from = ms;
          if (!on && from !== null) { if (ms - from >= 60000) want.push([from, ms]); from = null; }
        }
        if (from !== null) want.push([from, d1]);
      }
      const long = got.filter(p => p.to - p.from >= 62000);
      expect(long.length).toBeGreaterThanOrEqual(want.filter(w => w[1] - w[0] >= 64000).length);
      for (const p of long) {
        const w = want.find(w => Math.abs(w[0] - p.from) < 2500);
        expect(w, new Date(p.from).toISOString()).toBeDefined();
        expect(Math.abs(w![1] - p.to)).toBeLessThan(2500);
        const after = s.at(p.to + 2000)!;
        expect(p.ends).toBe(dark.some(d => d[1] === p.to) ? 'dawn' : after.lit !== 'sun' ? 'shadow' : 'sets');
        expect(p.top.el).toBeGreaterThanOrEqual(Math.max(s.at(p.from)!.el, s.at(p.to - 1000)!.el) - 0.01);
        expect(p.mag).toBeLessThanOrEqual(SEEN_MAG);
      }
    }
    expect(found).toBeGreaterThan(3);
    expect(ends.has('shadow') && ends.has('sets')).toBe(true);
  });
});

describe('nextLight', () => {
  it('is the second a spacecraft goes into the shadow, or comes out of it, while it is up', () => {
    let into = 0;
    for (const s of [ISS, HST, ...MORE]) for (let ms = T0; ms < T0 + 86400000; ms += 60000) {
      const l = s.at(ms)!;
      if (l.el < 0) continue;
      const n = nextLight(s.at, ms);
      if (!n) continue;
      const a = s.at(n.ms - 1000)!, b = s.at(n.ms + 1)!;
      expect(a.lit === 'sun').toBe(l.lit === 'sun');
      expect(b.lit === 'sun').toBe(l.lit !== 'sun');
      into++;
    }
    expect(into).toBeGreaterThan(0);
  });
});
