import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { PROBES, hourOf, jdUtOf } from '../../shared/probes.js';
import { fakeClock, hang, json, makeApp, text } from './helpers/harness.js';
import type { Handler } from './helpers/harness.js';

/* GET /api/horizons/:probe: a spacecraft's state from JPL Horizons, for the mission planner's starts (shared/probes.ts). The
   upstream here is Horizons's own answers, recorded once (tests/server/fixtures, 2026-10-29: Juno at 09:00 UT that day, and Juno
   in 2050, past its predicts), served by a script: nothing here touches the network. */

const FIX = (f: string) => fs.readFileSync(path.join(import.meta.dirname, 'fixtures', f), 'utf8');
const JUNO = FIX('horizons-juno.json'), JUNO_NONE = FIX('horizons-juno-none.json');
/** the instant the recorded answer is of */
const T = Date.UTC(2026, 9, 29, 9);
const HORIZONS = 'https://ssd.jpl.nasa.gov/api/horizons.api?';
const ENV = { RATE_HORIZONS_PER_MIN: '0' };
const asJson = (body: string, status = 200) => text(body, status, { 'content-type': 'application/json' });
/** Horizons answering with the recorded state for the hour it is asked about, as the real one answers for any hour */
const answering = (body = JUNO): Handler => url => {
  if (!url.startsWith(HORIZONS)) return text('nothing for ' + url, 404);
  const jd = Number(new URL(url).searchParams.get('TLIST')!.replace(/'/g, ''));
  return asJson(body.replace('2461342.875000000', jd.toFixed(9)));
};
const asked = (url: string) => new URL(url).searchParams;
const STATE = { r: [-5.44786249788065e8, 5.27680878035621e8, 2.334519957038457e8], v: [-9.477984491535118, -8.579433130666134, -2.88895227179131] };

describe('GET /api/horizons/:probe', () => {
  it('asks Horizons for the probe\'s state about the Sun at the start of the hour asked, and answers with it', async () => {
    const clock = fakeClock(T + 1_234_000);
    const { get, calls } = makeApp(answering(), ENV, clock);
    const r = await get('/api/horizons/juno?t=' + (T + 25 * 60_000));
    expect(r.status).toBe(200);
    expect(r.body).toEqual({ status: 'ok', probe: 'juno', naif: -61, name: 'Juno', t: T, ...STATE, src: 'JPL Horizons', at: T + 1_234_000 });
    expect(calls).toHaveLength(1);
    const q = asked(calls[0]!.url);
    expect([q.get('COMMAND'), q.get('CENTER'), q.get('REF_SYSTEM'), q.get('REF_PLANE'), q.get('OUT_UNITS'), q.get('TIME_TYPE'), q.get('TLIST')])
      .toEqual(["'-61'", "'500@10'", "'ICRF'", "'FRAME'", "'KM-S'", "'UT'", "'2461342.875000000'"]);
    expect((calls[0]!.init?.headers as Record<string, string>)['user-agent']).toMatch(/^sattrackslop-api\/9\.9\.9-test \(\+/);
    expect([r.headers.get('cache-control'), r.headers.get('x-gt-cache'), r.headers.get('x-gt-api')]).toEqual(['public, s-maxage=86400', 'miss', '1']);
  });

  it('asks about the hour it is now when no instant is given', async () => {
    const clock = fakeClock(T + 59 * 60_000);
    const { get, calls } = makeApp(answering(), ENV, clock);
    expect((await get('/api/horizons/juno')).body).toMatchObject({ status: 'ok', t: T });
    expect(asked(calls[0]!.url).get('TLIST')).toBe(`'${jdUtOf(T).toFixed(9)}'`);
  });

  it('keeps what it got: the same probe in the same hour again asks nobody, another hour asks again', async () => {
    const clock = fakeClock(T);
    const { get, calls } = makeApp(answering(), ENV, clock);
    await get('/api/horizons/juno?t=' + T);
    const again = await get('/api/horizons/juno?t=' + (T + 3_599_999));
    expect([again.status, again.headers.get('x-gt-cache'), again.body.at]).toEqual([200, 'hit', T]);
    expect(calls).toHaveLength(1);
    const next = await get('/api/horizons/juno?t=' + (T + 3_600_000));
    expect([next.headers.get('x-gt-cache'), next.body.t]).toEqual(['miss', T + 3_600_000]);
    expect(calls).toHaveLength(2);
    /* past its time in memory it is asked for again */
    clock.advance(6 * 3_600_000 + 1);
    expect((await get('/api/horizons/juno?t=' + T)).headers.get('x-gt-cache')).toBe('miss');
    expect(calls).toHaveLength(3);
  });

  it('asks Horizons one question at a time: two probes asked together wait their turn, and two asks of one share a question', async () => {
    let open = 0, most = 0;
    const releases: (() => void)[] = [];
    const slow: Handler = async (url, init, n) => {
      open++; most = Math.max(most, open);
      await new Promise<void>(r => releases.push(r));
      open--;
      return answering()(url, init, n);
    };
    const { get, calls } = makeApp(slow, ENV, fakeClock(T));
    const a = get('/api/horizons/juno?t=' + T), b = get('/api/horizons/psyche?t=' + T), c = get('/api/horizons/juno?t=' + (T + 10));
    await new Promise(r => setTimeout(r, 20));
    expect(calls).toHaveLength(1);                     // psyche waits for juno's question to end
    releases.shift()!();
    await new Promise(r => setTimeout(r, 20));
    expect(calls).toHaveLength(2);
    releases.shift()!();
    const [ra, rb, rc] = await Promise.all([a, b, c]);
    expect([ra.body.probe, rb.body.probe, rc.body.probe]).toEqual(['juno', 'psyche', 'juno']);
    expect(rc.headers.get('x-gt-cache')).toBe('coalesced');
    expect(asked(calls[1]!.url).get('COMMAND')).toBe("'-255'");
    expect(most).toBe(1);
  });

  it('says when Horizons has no ephemeris of the craft then (its 200 with an error): an answer, and kept as one', async () => {
    const { get, calls } = makeApp(() => asJson(JUNO_NONE), ENV, fakeClock(T));
    const t = Date.UTC(2050, 0, 1);
    const r = await get('/api/horizons/juno?t=' + t);
    expect(r.status).toBe(200);
    expect(r.body).toEqual({ status: 'none', probe: 'juno', naif: -61, name: 'Juno', t, why: 'no_ephemeris', src: 'JPL Horizons', at: T });
    expect((await get('/api/horizons/juno?t=' + t)).headers.get('x-gt-cache')).toBe('hit');
    expect(calls).toHaveLength(1);
  });

  it('refuses a probe not on its list, and an instant that is not a number or is outside 2000-2100, asking nobody', async () => {
    const { get, calls } = makeApp(answering(), ENV, fakeClock(T));
    for (const q of ['voyager-1', 'JUNO', '-61', 'juno?t=abc', 'juno?t=1.5e12', 'juno?t=' + (Date.UTC(2000, 0, 1) - 1), 'juno?t=' + Date.UTC(2100, 0, 1)]) {
      const r = await get('/api/horizons/' + q);
      expect([q, r.status, r.body, r.headers.get('cache-control')]).toEqual([q, 400, { error: 'bad_probe' }, 'no-store']);
    }
    expect(calls).toHaveLength(0);
    /* the list's ends are inside */
    expect((await get('/api/horizons/juno?t=' + Date.UTC(2000, 0, 1))).status).toBe(200);
    expect(PROBES.every(p => Number.isInteger(p.naif) && p.naif < 0)).toBe(true);
  });

  it('tells an outage from an answer: an error status is a 502, no answer in time a 504, and neither is kept', async () => {
    const down = makeApp(() => json({ error: 'internal' }, 503), ENV, fakeClock(T));
    const r = await down.get('/api/horizons/juno?t=' + T);
    expect([r.status, r.body]).toEqual([502, { error: 'upstream_unavailable', tried: [{ src: 'JPL Horizons', outcome: 'http', status: 503 }] }]);
    await down.get('/api/horizons/juno?t=' + T);
    expect(down.calls).toHaveLength(2);
    const slow = makeApp((_u, init) => hang(init), { ...ENV, HORIZONS_TIMEOUT_MS: '30' }, fakeClock(T));
    const s = await slow.get('/api/horizons/juno?t=' + T);
    expect([s.status, s.body, s.headers.get('cache-control')]).toEqual([504, { error: 'upstream_timeout' }, 'no-store']);
  });

  it('reads an answer it does not understand as unreadable, not as a state: no rows, a row of another instant, a page', async () => {
    const at = (body: string) => makeApp(() => asJson(body), ENV, fakeClock(T)).get('/api/horizons/juno?t=' + T);
    const noRows = JSON.stringify({ result: 'Horizons, but no $$SOE in sight', signature: {} });
    const otherHour = JUNO;                                  // the recorded 09:00 row, asked about 10:00
    for (const [body, t] of [[noRows, T], [otherHour, T + 3_600_000], ['<html>a portal</html>', T]] as const) {
      const r = await makeApp(() => asJson(body), ENV, fakeClock(T)).get('/api/horizons/juno?t=' + t);
      expect(r.status).toBe(502);
      expect(r.body.tried).toEqual([{ src: 'JPL Horizons', outcome: 'unreadable' }]);
    }
    expect((await at(JUNO)).status).toBe(200);
  });

  it('counts each client\'s requests against the route\'s own budget', async () => {
    const { get } = makeApp(answering(), { RATE_HORIZONS_PER_MIN: '2' }, fakeClock(T));
    expect((await get('/api/horizons/juno?t=' + T)).status).toBe(200);
    expect((await get('/api/horizons/psyche?t=' + T)).status).toBe(200);
    const r = await get('/api/horizons/lucy?t=' + T);
    expect([r.status, r.body]).toEqual([429, { error: 'rate_limited' }]);
    expect(Number(r.headers.get('retry-after'))).toBeGreaterThan(0);
  });

  it('starts each hour at its first millisecond', () => {
    expect(hourOf(T + 3_599_999)).toBe(T);
    expect(hourOf(T)).toBe(T);
    expect(jdUtOf(T)).toBe(2461342.875);
  });
});
