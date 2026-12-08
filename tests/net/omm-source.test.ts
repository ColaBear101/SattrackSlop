/* The element set as an OMM on the page's side (CHANGES-FROM-LEGACY.md, L97): what the API sends is read again, the lines written
   from it here; CelesTrak's OMM is the first direct source; a stored OMM is held to the same test as one just fetched. */
import { describe, expect, it } from 'vitest';
import { fetchLiveTle } from '../../src/lib/net/tle-source';
import { ommFrom } from '../../shared/omm.js';
import { tleEpochMs } from '../../shared/tle.js';
import { celestrakText, makeTle, tleToOmm } from '../server/helpers/tle.js';
import { fakeClock, text } from '../server/helpers/harness.js';
import { API_BASE, makeWorld, memoryStore, realApi, tleCtx } from './helpers';

const T0 = Date.UTC(2026, 8, 13, 0, 0, 0);
const HOUR = 3_600_000;
const isOmm = (url: string) => /FORMAT=json$/i.test(url);
const omm = (id: string | number, t = T0 - HOUR, name = 'SAT') => tleToOmm(name, makeTle(id, t));
const apiJson = (body: unknown): Response => new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json', 'x-gt-api': '1' } });

describe('an OMM through the API', () => {
  it('end to end: the server asks CelesTrak\'s OMM first, and the page keeps the OMM with lines written from it', async () => {
    const clock = fakeClock(T0);
    const real = realApi({ gp: (id, _i, url) => isOmm(url) ? new Response(JSON.stringify([omm(id)])) : text('x', 500) }, { OMM_FIRST: '1' }, clock);
    const w = makeWorld({ api: real.handler, clock });
    const got = await fetchLiveTle('25544', tleCtx(w)) as { l1: string; l2: string; src: string; omm: unknown };
    const t = makeTle(25544, T0 - HOUR);
    expect(got).toMatchObject({ l1: t.l1, l2: t.l2, src: 'CelesTrak (OMM)', at: T0 });
    expect(got.omm).toEqual(ommFrom(omm(25544)));
    expect(w.directCalls()).toEqual([]);
    expect(JSON.parse(w.store.data.get('tle:25544')!)).toEqual(got);
  });

  it('writes the lines from the OMM, whatever lines came with it, and drops an OMM it cannot read', async () => {
    const t = makeTle(25544, T0 - HOUR), stale = makeTle(25544, T0 - 30 * HOUR);
    const answer = (o: unknown) => () => apiJson({
      status: 'ok', norad: '25544', l1: stale.l1, l2: stale.l2, src: 'Space-Track (OMM)', at: T0, epoch: tleEpochMs(stale.l1), omm: o
    });
    const w = makeWorld({ api: answer(ommFrom(omm(25544))), clock: fakeClock(T0) });
    expect(await fetchLiveTle('25544', tleCtx(w))).toMatchObject({ l1: t.l1, l2: t.l2, src: 'Space-Track (OMM)' });
    const junk = makeWorld({ api: answer({ ...ommFrom(omm(25544))!, NORAD_CAT_ID: 99 }), clock: fakeClock(T0) });
    const got = await fetchLiveTle('25544', tleCtx(junk)) as unknown as Record<string, unknown>;
    expect(got).toMatchObject({ l1: stale.l1, l2: stale.l2 });
    expect(got.omm).toBeUndefined();
  });

  it('carries a number past 99999 end to end', async () => {
    const clock = fakeClock(T0);
    const real = realApi({
      gp: (id, _i, url) => isOmm(url) ? new Response(JSON.stringify([{ ...omm(25544), NORAD_CAT_ID: Number(id) }])) : text('x', 404)
    }, { OMM_FIRST: '1' }, clock);
    const w = makeWorld({ api: real.handler, clock });
    const got = await fetchLiveTle('148493', tleCtx(w)) as { l1: string };
    expect(w.apiCalls()).toEqual([API_BASE + '/api/tle/148493']);
    expect(got.l1.substring(2, 7)).toBe('E8493');
  });
});

describe('an OMM straight from CelesTrak', () => {
  it('is the first thing asked, and the lines are not asked for once it has answered', async () => {
    const w = makeWorld({
      upstream: { gp: (id, _i, url) => isOmm(url) ? new Response(JSON.stringify([omm(id)])) : text(celestrakText('SAT', makeTle(id, T0))) },
      clock: fakeClock(T0)
    });
    const got = await fetchLiveTle('25544', tleCtx(w));
    expect(got).toMatchObject({ src: 'CelesTrak (OMM)', omm: { NORAD_CAT_ID: 25544 } });
    expect(w.directCalls()).toHaveLength(1);
  });
});

describe('a stored OMM', () => {
  it('is read again: a good one is used, one that does not read is dropped and asked for again', async () => {
    const t = makeTle(25544, T0 - HOUR);
    const good = { l1: t.l1, l2: t.l2, src: 'CelesTrak (OMM)', at: T0 - 60_000, omm: ommFrom(omm(25544)) };
    const w = makeWorld({ store: memoryStore({ 'tle:25544': JSON.stringify(good) }), clock: fakeClock(T0) });
    expect(await fetchLiveTle('25544', tleCtx(w))).toEqual(good);
    expect(w.calls).toEqual([]);
    const bad = { ...good, omm: { ...good.omm, ECCENTRICITY: 3 } };
    const v = makeWorld({ store: memoryStore({ 'tle:25544': JSON.stringify(bad) }), upstream: { gp: () => text('x', 500) }, clock: fakeClock(T0) });
    await fetchLiveTle('25544', tleCtx(v));
    expect(v.store.removes).toEqual(['tle:25544']);
  });
});
