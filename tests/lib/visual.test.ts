import { describe, expect, it } from 'vitest';
import { fetchGroup, readGroup, VISUAL_KEEP, VISUAL_KEY, VISUAL_URL } from '../../src/lib/net/visual';
import type { FetchLike, Store } from '../../src/lib/net/types';
import { ommToTle, type Omm } from '../../shared/omm';

/* The bright satellites for the AR view (CHANGES-FROM-LEGACY.md, L116): one request for CelesTrak's whole group, kept three hours, and never a
   second in a visit when the first failed. */
const omm = (n: number, name: string): Omm => ({ OBJECT_NAME: name, OBJECT_ID: '1998-067A', EPOCH: '2026-09-12T06:12:33.123456', MEAN_MOTION: 15.49, ECCENTRICITY: 0.0005, INCLINATION: 51.63,
  RA_OF_ASC_NODE: 120.5, ARG_OF_PERICENTER: 80.1, MEAN_ANOMALY: 30.2, EPHEMERIS_TYPE: 0, CLASSIFICATION_TYPE: 'U', NORAD_CAT_ID: n, ELEMENT_SET_NO: 999, REV_AT_EPOCH: 12345,
  BSTAR: 0.0002, MEAN_MOTION_DOT: 0.0001, MEAN_MOTION_DDOT: 0 } as Omm);
const BODY = JSON.stringify([omm(25544, 'ISS (ZARYA)'), omm(20580, 'HST'), omm(25544, 'ISS AGAIN')]);
const NOW = Date.parse('2026-09-12T10:00:00Z'), HOUR = 3600000;

function world(answer: () => { ok: boolean; body: string } | Error, seed: Record<string, string> = {}) {
  const m = new Map(Object.entries(seed)), asked: string[] = [];
  const storage = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, removeItem: (k: string) => { m.delete(k); } } as unknown as Store;
  const fetch = (async (u: string) => { asked.push(String(u)); const a = answer(); if (a instanceof Error) throw a; return { ok: a.ok, status: a.ok ? 200 : 403, text: async () => a.body }; }) as unknown as FetchLike;
  return { m, asked, ctx: (now: number) => ({ fetch, storage, now: () => now }) };
}

describe('the bright satellites', () => {
  it('reads CelesTrak\'s group, each object once, with the lines its record makes', () => {
    const g = readGroup(BODY)!;
    expect(g.map(s => [s.name, s.satnum])).toEqual([['ISS (ZARYA)', '25544'], ['HST', '20580']]);
    const l = ommToTle(omm(25544, ''))!;
    expect([g[0]!.l1, g[0]!.l2]).toEqual([l.l1, l.l2]);
  });
  it('takes nothing that is not a list of element sets', () => {
    for (const t of ['', 'No GP data found', '<html></html>', '{}', '[]', '[1,2]', '[{"NORAD_CAT_ID":25544}]']) expect(readGroup(t), t).toBeNull();
  });
  it('asks once for the whole group, keeps it three hours, and then asks again', async () => {
    const w = world(() => ({ ok: true, body: BODY }));
    const g = (await fetchGroup(w.ctx(NOW)))!;
    expect(g.sets.length).toBe(2); expect(g.at).toBe(NOW);
    expect(w.asked).toEqual([VISUAL_URL]);
    const again = (await fetchGroup(w.ctx(NOW + 2.9 * HOUR)))!;
    expect(w.asked.length).toBe(1);
    expect(again.at).toBe(NOW);
    expect(again.sets.map(s => [s.name, s.satnum, s.l1, s.l2])).toEqual(g.sets.map(s => [s.name, s.satnum, s.l1, s.l2]));
    expect((await fetchGroup(w.ctx(NOW + 3.1 * HOUR)))!.at).toBe(NOW + 3.1 * HOUR);
    expect(w.asked.length).toBe(2);
  });
  it('falls back on the copy it kept when CelesTrak refuses or cannot be reached, for a fortnight, and asks only the once', async () => {
    const good = world(() => ({ ok: true, body: BODY }));
    await fetchGroup(good.ctx(NOW));
    const seed = { [VISUAL_KEY]: good.m.get(VISUAL_KEY)! };
    for (const bad of [() => ({ ok: false, body: 'Forbidden' }), () => new Error('offline'), () => ({ ok: true, body: 'GP data has not updated' })]) {
      const w = world(bad, seed);
      expect((await fetchGroup(w.ctx(NOW + 5 * HOUR)))!.at).toBe(NOW);
      expect(w.asked.length).toBe(1);
      expect(w.m.get(VISUAL_KEY)).toBe(seed[VISUAL_KEY]);
      expect(await fetchGroup(w.ctx(NOW + VISUAL_KEEP + HOUR))).toBeNull();
      expect(await fetchGroup(world(bad).ctx(NOW))).toBeNull();
    }
  });
  it('does not trust a kept copy that is not what it wrote', async () => {
    const line = JSON.parse(await (async () => { const w = world(() => ({ ok: true, body: BODY })); await fetchGroup(w.ctx(NOW)); return w.m.get(VISUAL_KEY)!; })()) as { at: number; s: string[][] };
    for (const v of ['nonsense', '{}', '{"at":"x","s":[]}', JSON.stringify({ at: NOW, s: [['X', '25544', 'not', 'lines']] }), JSON.stringify({ at: NOW, s: [['X', '99999', line.s[0]![2], line.s[0]![3]]] })]) {
      const w = world(() => new Error('offline'), { [VISUAL_KEY]: v });
      expect(await fetchGroup(w.ctx(NOW + HOUR)), v).toBeNull();
      expect(w.asked.length).toBe(1);
    }
  });
  it('works where the browser keeps nothing', async () => {
    const w = world(() => ({ ok: true, body: BODY }));
    expect((await fetchGroup({ ...w.ctx(NOW), storage: null }))!.sets.length).toBe(2);
    const full = { getItem: () => null, setItem: () => { throw new Error('full'); }, removeItem: () => {} } as unknown as Store;
    expect((await fetchGroup({ ...w.ctx(NOW), storage: full }))!.sets.length).toBe(2);
  });
});
