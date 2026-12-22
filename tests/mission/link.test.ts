/* The plan in a link (src/lib/mission/link.ts): written as the same text every time and read back bit for bit, so it flies the same;
   short and readable, with nothing a fragment chokes on; refused, part by part, where it holds what the page could not fly, and never
   taken for a plan when it is another fragment; and written to the address no more often than Safari allows. */
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { LINK_MAX_NODES, linkName, linkWriter, readLink, writeLink, type LinkPlan, type LinkRead, type LinkSource } from '../../src/lib/mission/link';
import { parseCatalog } from '../../src/lib/catalogue/parse';
import { buildTrajectory } from '../../src/lib/mission/patched';
import { fromOwn } from '../../src/lib/mission/sources';
import { moonAt } from '../../src/lib/mission/ephem';
import { PRESET_ORDER } from '../../src/lib/mission/presets';
import { PROBES } from '../../shared/probes';
import { HORIZONS } from '../../src/lib/text/mission/words';
import { rng } from './helpers';

const ROOT = path.resolve(__dirname, '..', '..');
const SETS = parseCatalog(fs.readFileSync(path.join(ROOT, 'data', 'catalogue.txt'), 'utf8'));
const ISS = SETS.find(e => e.satnum === '25544')!;
const DAYS = HORIZONS.map(h => h.days);
const read = (s: string): LinkRead | null => readLink(s, { horizons: DAYS });
const START = Date.UTC(2026, 9, 30, 12, 0, 0);

/** the same values, numbers compared as Object.is does (so −0 is not 0) */
function same(a: unknown, b: unknown): boolean {
  if (typeof a === 'number' || typeof b === 'number') return Object.is(a, b);
  if (Array.isArray(a) || Array.isArray(b)) return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((x, k) => same(x, b[k]));
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    const ka = Object.keys(a).sort(), kb = Object.keys(b).sort();
    return same(ka, kb) && ka.every(k => same((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]));
  }
  return a === b;
}

/** any finite double, its bits drawn at random, with the awkward ones among them */
function doubles(r: () => number): () => number {
  const odd = [0, -0, 1, -1, 0.1, 1 / 3, 5e-324, -5e-324, 2.2250738585072014e-308, 1.7976931348623157e308, -1e21, 1e21, 123456789012345680];
  const dv = new DataView(new ArrayBuffer(8));
  return () => {
    if (r() < 0.2) return odd[Math.floor(r() * odd.length)]!;
    for (;;) {
      dv.setUint32(0, Math.floor(r() * 2 ** 32)); dv.setUint32(4, Math.floor(r() * 2 ** 32));
      const x = dv.getFloat64(0);
      if (Number.isFinite(x)) return x;
    }
  };
}
const pick = <T>(r: () => number, xs: readonly T[]): T => xs[Math.floor(r() * xs.length)]!;

function randomPlan(r: () => number): LinkPlan {
  const any = doubles(r), pos = () => Math.abs(any()) || 1;
  const start = Date.UTC(2000 + Math.floor(r() * 100), Math.floor(r() * 12), 1 + Math.floor(r() * 28), Math.floor(r() * 24), Math.floor(r() * 60), Math.floor(r() * 60));
  const set = pick(r, SETS);
  const sources: LinkSource[] = [
    { kind: 'own', orbit: { body: pick(r, ['earth', 'moon'] as const), hp: any(), ha: any(), i: any(), raan: any(), argp: any(), nu: any() } },
    { kind: 'catalogue', satnum: set.satnum, name: set.name, l1: set.l1, l2: set.l2 },
    { kind: 'designed', name: 'My orbit, ' + Math.floor(r() * 100), l1: set.l1, l2: set.l2 },
    { kind: 'lunar', key: pick(r, ['lro', 'ch2', 'kplo']) },
    { kind: 'probe', id: pick(r, PROBES).id }
  ];
  const source = pick(r, sources);
  const known = source.kind === 'catalogue' || source.kind === 'lunar';
  const nodes = Array.from({ length: Math.floor(r() * 8) }, () => ({
    /* within the plan, to the fraction of a millisecond, or anywhere at all */
    t: r() < 0.8 ? start + r() * 3e10 : any() % 8e15,
    dv: { p: any(), n: any(), r: any() }
  }));
  const sun = r() < 0.5;
  const w = r() < 0.3 ? (() => { const hp = pos(), ha = Math.min(Number.MAX_VALUE, hp + pos()); return { body: pick(r, ['earth', 'moon'] as const), hp, ha, i: any(), raan: any(), argp: any(), chosen: Math.floor(r() * 5) }; })() : null;
  return {
    start, source,
    craft: { preset: pick(r, [...PRESET_ORDER, 'custom', ...(known ? ['known' as const] : [])]), dry: pos(), fuel: r() < 0.2 ? 0 : pos(), isp: pos(), thrust: pos() },
    nodes, horizonDays: pick(r, DAYS),
    sun, off: r() < 0.5 ? [] : [...new Set(['moon', 'io', 'mars', 'titan'].filter(() => r() < 0.5))].sort(),
    small: sun && r() < 0.3 ? pick(r, ['433', '1P', '2P', '99942']) : null,
    wanted: w,
    focus: pick(r, ['earth', 'moon', 'craft', 'mars', 'sb-433']), pair: r() < 0.5 ? null : pick(r, ['earth/moon', 'sun/earth', 'pluto/charon']),
    lpoints: r() < 0.5, turning: r() < 0.3, mode: r() < 0.5 ? 'simple' : 'full'
  };
}

const PLAIN: LinkPlan = {
  start: START, source: { kind: 'own', orbit: { body: 'earth', hp: 300, ha: 300, i: 28.5, raan: 0, argp: 0, nu: 0 } },
  craft: { preset: 'probe', dry: 600, fuel: 900, isp: 315, thrust: 440 }, nodes: [], horizonDays: 10,
  sun: false, off: [], small: null, wanted: null, focus: 'earth', pair: null, lpoints: false, turning: false, mode: 'full'
};
const PLAIN_LINK = 'plan=1&t=20261030T120000Z&src=own&orbit=earth,300,300,28.5,0,0,0&craft=probe&mass=600,900,315,440&h=10';

describe('the plan in a link', () => {
  it('is read back as the plan written, bit for bit (−0 and every other double), from the same text every time', () => {
    const r = rng(20261030);
    for (let k = 0; k < 3000; k++) {
      const p = randomPlan(r), s = writeLink(p), back = read('#' + s);
      if (!back || !back.ok) throw new Error(`plan ${k} refused: ${JSON.stringify(back)}\n${s}`);
      if (!same(back.plan, p)) throw new Error(`plan ${k} came back otherwise:\n${s}\n${JSON.stringify(p)}\n${JSON.stringify(back.plan)}`);
      expect(writeLink(back.plan)).toBe(s);
    }
  });

  it('writes only what is not the page\'s own default: a plain plan is a short line anyone can read', () => {
    expect(writeLink(PLAIN)).toBe(PLAIN_LINK);
    const p: LinkPlan = { ...PLAIN, nodes: [{ t: START + 3600e3, dv: { p: 100, n: 0, r: -0 } }], sun: true, off: ['moon'], focus: 'mars', pair: 'sun/earth', lpoints: true, turning: true, mode: 'simple' };
    expect(writeLink(p)).toBe(PLAIN_LINK + '&nodes=3600000,100,0,-0&sun=1&off=moon&focus=mars&pair=sun/earth&lp=1&turn=1&mode=2d');
  });

  it('carries a catalogue spacecraft with the element set the plan was made on, in a link with nothing a fragment or a Markdown link chokes on', () => {
    const p: LinkPlan = { ...PLAIN, source: { kind: 'catalogue', satnum: ISS.satnum, name: ISS.name, l1: ISS.l1, l2: ISS.l2 }, craft: { preset: 'known', dry: 19323, fuel: 0, isp: 315, thrust: 440 } };
    const twelve = { ...p, nodes: Array.from({ length: 12 }, (_, k) => ({ t: START + k * 5432.123456789e3, dv: { p: 1234.567890123 / (k + 1), n: -0.000123456789 * k, r: Math.PI * k } })) };
    const s = writeLink(twelve);
    expect(s).toMatch(/^plan=1&t=20261030T120000Z&src=sat&sat=25544&name=ISS\+%28ZARYA%29&l1=1\+25544U\+98067A\+\+\+26255\.20788499/);
    expect(s).not.toMatch(/[#\s()'"<>[\]{}|\\^`]/);
    expect(s.length).toBeLessThan(1500);
    const back = read(s);
    expect(back && back.ok && same(back.plan, twelve)).toBe(true);
    /* every spacecraft of the catalogue, by its own element set and name */
    for (const e of SETS) {
      const q: LinkPlan = { ...PLAIN, source: { kind: 'catalogue', satnum: e.satnum, name: e.name, l1: e.l1, l2: e.l2 } };
      const b = read(writeLink(q));
      if (!b || !b.ok || !same(b.plan, q)) throw new Error(`${e.satnum} ${e.name}: ${JSON.stringify(b)}`);
    }
    /* and a name no link could carry as it is, as the page writes it */
    const odd = linkName('A\tname\nof ' + 'x'.repeat(300));
    expect(odd).toHaveLength(200);
    const b = read(writeLink({ ...PLAIN, source: { kind: 'designed', name: odd, l1: ISS.l1, l2: ISS.l2 } }));
    expect(b && b.ok && b.plan.source).toEqual({ kind: 'designed', name: odd, l1: ISS.l1, l2: ISS.l2 });
    /* the orbit the craft is on, shown as the orbit wanted, under the surface */
    const sub = read(PLAIN_LINK + '&want=earth,-120.5,400,0.5,1,2,0');
    expect(sub && sub.ok && sub.plan.wanted).toEqual({ body: 'earth', hp: -120.5, ha: 400, i: 0.5, raan: 1, argp: 2, chosen: 0 });
    /* among the planets, about a body there; the Earth's sky holds the Moon alone beside it */
    const mars = { body: 'mars', hp: 225, ha: 225, i: 1.5, raan: 2, argp: 0, chosen: 1 };
    const m = read(PLAIN_LINK + '&sun=1&want=mars,225,225,1.5,2,0,1');
    expect(m && m.ok && m.plan.wanted).toEqual(mars);
    if (!m || !m.ok) throw new Error('not read');
    expect(read(writeLink(m.plan))).toEqual(m);
  });

  it('flies the same: a plan read back from its link makes the trajectory the plan made', () => {
    const r = rng(7);
    for (let k = 0; k < 6; k++) {
      const orbit = { body: 'earth' as const, hp: 200 + r() * 800, ha: 1000 + r() * 40000, i: r() * 90, raan: r() * 360, argp: r() * 360, nu: r() * 360 };
      const nodes = [{ t: START + r() * 3e7, dv: { p: 500 + r() * 2600, n: r() * 50 - 25, r: r() * 10 - 5 } }, { t: START + 3e7 + r() * 2e8, dv: { p: r() * 900 - 450, n: 0, r: 0 } }];
      const p: LinkPlan = { ...PLAIN, source: { kind: 'own', orbit }, nodes };
      const back = read(writeLink(p));
      if (!back || !back.ok || back.plan.source.kind !== 'own') throw new Error('refused');
      const fly = (q: LinkPlan) => {
        const o = q.source.kind === 'own' ? q.source.orbit : orbit, st = fromOwn(o, q.start)!;
        return buildTrajectory(st, q.nodes, { horizonMs: q.horizonDays * 86400e3, moon: moonAt });
      };
      const a = fly(p), b = fly(back.plan);
      expect(same(JSON.parse(JSON.stringify(b.segments)), JSON.parse(JSON.stringify(a.segments)))).toBe(true);
      expect(b.segments.length).toBeGreaterThan(1);
    }
  });

  it('keeps a node\'s instant exact as milliseconds after the start, and whole after an @ where that would not come back', () => {
    const r = rng(11);
    let whole = 0;
    for (let k = 0; k < 20000; k++) {
      const start = Math.floor(r() * 4e9) * 1000, t = r() < 0.5 ? start + r() * 1e11 : (r() - 0.5) * 1.6e16;
      const s = writeLink({ ...PLAIN, start, nodes: [{ t, dv: { p: 1, n: 0, r: 0 } }] });
      const field = /&nodes=([^,]+),/.exec(s)![1]!;
      if (field.startsWith('@')) whole++;
      else expect(start + Number(field)).toBe(t);
      const back = read(s);
      expect(back && back.ok && Object.is(back.plan.nodes[0]!.t, t)).toBe(true);
    }
    /* an instant a lifetime before the start is no exact offset from it, and neither is −0 */
    expect(writeLink({ ...PLAIN, start: 4e12, nodes: [{ t: 0.1, dv: { p: 1, n: 0, r: 0 } }] })).toContain('&nodes=@0.1,');
    expect(writeLink({ ...PLAIN, start: 4e12, nodes: [{ t: -0, dv: { p: 1, n: 0, r: 0 } }] })).toContain('&nodes=@-0,');
    expect(whole).toBeGreaterThan(0);
  });

  it('is no plan\'s link when it is none, the Moon page\'s #lagrange, or another page\'s fragment', () => {
    for (const h of ['', '#', '#lagrange', '#sec-terms', '#t=20261030T120000Z', '#planet=1', 'lagrange']) expect(read(h)).toBeNull();
  });

  it('refuses what the page could not fly, saying which part, and a link from a newer planner as such', () => {
    const iss = PLAIN_LINK.replace('src=own&orbit=earth,300,300,28.5,0,0,0', writeLink({ ...PLAIN, source: { kind: 'catalogue', satnum: ISS.satnum, name: ISS.name, l1: ISS.l1, l2: ISS.l2 } }).split('&').slice(2, 7).join('&'));
    expect(read(iss)?.ok).toBe(true);
    const enc = (x: string) => encodeURIComponent(x).replace(/%20/g, '+');
    const l2 = ISS.l2, bumped = l2.slice(0, 10) + (l2[10] === '9' ? '8' : '9') + l2.slice(11);
    const cases: [string, string][] = [
      [PLAIN_LINK.replace('plan=1', 'plan=0'), 'version'], [PLAIN_LINK.replace('plan=1', 'plan=x'), 'version'],
      [PLAIN_LINK.replace('&t=20261030T120000Z', ''), 'start'], [PLAIN_LINK.replace('20261030T', '20260230T'), 'start'],
      [PLAIN_LINK.replace('20261030T120000Z', '2026-10-30'), 'start'], [PLAIN_LINK.replace('T120000Z', 'T240000Z'), 'start'],
      [PLAIN_LINK.replace('src=own', 'src=mars'), 'source'], [PLAIN_LINK.replace('earth,300,300', 'mars,300,300'), 'source'],
      [PLAIN_LINK.replace(',28.5,0,0,0', ',28.5,0,0'), 'source'], [PLAIN_LINK.replace(',28.5,', ',NaN,'), 'source'],
      [PLAIN_LINK.replace(',28.5,', ',Infinity,'), 'source'], [PLAIN_LINK.replace(',28.5,', ',0x1c,'), 'source'],
      [iss.replace(enc(l2), enc(bumped)), 'source'], [iss.replace('&sat=25544', '&sat=25545'), 'source'],
      [iss.replace(enc(l2), enc(l2.slice(0, 68))), 'source'], [iss.replace('name=ISS+%28ZARYA%29', 'name='), 'source'],
      [PLAIN_LINK.replace('src=own&orbit=earth,300,300,28.5,0,0,0', 'src=probe&probe=voyager-1'), 'source'],
      [PLAIN_LINK.replace('src=own&orbit=earth,300,300,28.5,0,0,0', 'src=lunar&lunar=LRO%20'), 'source'],
      [PLAIN_LINK.replace('craft=probe', 'craft=rocket'), 'craft'], [PLAIN_LINK.replace('craft=probe', 'craft=known'), 'craft'],
      [PLAIN_LINK.replace('mass=600,', 'mass=0,'), 'craft'], [PLAIN_LINK.replace('mass=600,900', 'mass=600,-1'), 'craft'],
      [PLAIN_LINK.replace(',315,440', ',315'), 'craft'], [PLAIN_LINK.replace(',440', ',0'), 'craft'],
      [PLAIN_LINK.replace('&h=10', '&h=7'), 'horizon'], [PLAIN_LINK.replace('&h=10', ''), 'horizon'],
      [PLAIN_LINK + '&nodes=', 'nodes'], [PLAIN_LINK + '&nodes=0,1,2', 'nodes'], [PLAIN_LINK + '&nodes=0,1,2,Infinity', 'nodes'],
      [PLAIN_LINK + '&nodes=0,1,2,3;', 'nodes'], [PLAIN_LINK + '&nodes=@9e15,1,2,3', 'nodes'],
      [PLAIN_LINK + '&nodes=' + Array.from({ length: LINK_MAX_NODES + 1 }, (_, k) => k + ',1,0,0').join(';'), 'nodes'],
      [PLAIN_LINK + '&sun=2', 'bodies'], [PLAIN_LINK + '&off=earth', 'bodies'], [PLAIN_LINK + '&sun=1&off=sun', 'bodies'],
      [PLAIN_LINK + '&off=Moon', 'bodies'], [PLAIN_LINK + '&small=433', 'bodies'], [PLAIN_LINK + '&sun=1&small=433%20Eros', 'bodies'],
      [PLAIN_LINK + '&want=earth,500,400,0,0,0,0', 'wanted'], [PLAIN_LINK + '&want=mars,500,500,0,0,0,0', 'wanted'],
      [PLAIN_LINK + '&want=earth,500,500,0,0,0,1.5', 'wanted'], [PLAIN_LINK + '&want=earth,500,500,0,0,0,-1', 'wanted'],
      [PLAIN_LINK + '&want=earth,500,500,0,0,0', 'wanted'], [PLAIN_LINK + '&sun=1&want=sun,500,500,0,0,0,0', 'wanted'],
      [PLAIN_LINK + '&sun=1&want=Mars,500,500,0,0,0,0', 'wanted']
    ];
    for (const [s, part] of cases) expect([s, read(s)]).toEqual([s, { ok: false, why: 'bad', part }]);
    expect(read(PLAIN_LINK.replace('plan=1', 'plan=2'))).toEqual({ ok: false, why: 'newer' });
    expect(read(PLAIN_LINK.replace('plan=1', 'plan=17'))).toEqual({ ok: false, why: 'newer' });
  });

  it('drops a setting of the view it cannot read, one at a time, and keeps the plan; passes over keys it does not know', () => {
    const r = read(PLAIN_LINK + '&focus=%3Cb%3E&pair=earth&lp=yes&turn=1&colour=red&v2thing=1&mode=3d');
    expect(r && r.ok && r.plan).toMatchObject({ focus: 'earth', pair: null, lpoints: false, turning: true, horizonDays: 10, mode: 'full' });
    const r1 = read(PLAIN_LINK + '&mode=2d');
    expect(r1 && r1.ok && r1.plan.mode).toBe('simple');
    const r2 = read(PLAIN_LINK + '&off=moon,io,moon&sun=1');
    expect(r2 && r2.ok && r2.plan.off).toEqual(['io', 'moon']);
  });
});

describe('when the address is written', () => {
  /** a clock and timers of the test's own, moved on by hand */
  function fake() {
    let now = 0, seq = 0;
    const due = new Map<number, { at: number; fn: () => void }>();
    const timers = { now: () => now, set: (fn: () => void, ms: number) => { const id = ++seq; due.set(id, { at: now + ms, fn }); return id; }, clear: (h: unknown) => { due.delete(h as number); } };
    const run = (ms: number) => {
      const end = now + ms;
      for (;;) {
        const next = [...due.entries()].filter(([, d]) => d.at <= end).sort((a, b) => a[1].at - b[1].at || a[0] - b[0])[0];
        if (!next) break;
        due.delete(next[0]); now = next[1].at; next[1].fn();
      }
      now = end;
    };
    return { timers, run, get now() { return now; } };
  }

  it('once the plan is still, never more than once a second, the last link offered; not at all for the one the page holds', () => {
    const f = fake(), wrote: { at: number; s: string }[] = [];
    const w = linkWriter(s => wrote.push({ at: f.now, s }), f.timers);
    w.settle('#a');
    w.offer('#a'); f.run(2000);
    expect(wrote).toEqual([]);
    /* a handle held for two seconds, the plan changed every frame: written once, 300 ms after the last */
    let last = 0;
    for (let k = 0; k < 120; k++) { w.offer('#drag' + k); last = f.now; f.run(16); }
    f.run(1000);
    expect(wrote).toEqual([{ at: last + 300, s: '#drag119' }]);
    /* figures typed every 400 ms for ten seconds: a write each second at most, and the last one at the end */
    wrote.length = 0;
    for (let k = 0; k < 25; k++) { w.offer('#typed' + k); f.run(400); }
    f.run(2000);
    expect(wrote.length).toBeLessThanOrEqual(11);
    for (let k = 1; k < wrote.length; k++) expect(wrote[k]!.at - wrote[k - 1]!.at).toBeGreaterThanOrEqual(1000);
    expect(wrote[wrote.length - 1]!.s).toBe('#typed24');
    /* a change taken back before it is written writes nothing */
    wrote.length = 0;
    w.offer('#other'); f.run(100); w.offer('#typed24'); f.run(3000);
    expect(wrote).toEqual([]);
    /* a copy asked for writes what waits at once */
    w.offer('#copy'); w.flush();
    expect(wrote.map(x => x.s)).toEqual(['#copy']);
    expect(w.written).toBe('#copy');
  });
});
