/* The element set asked for as an OMM first (CHANGES-FROM-LEGACY.md, L97): Space-Track when the server has an account, then
 * CelesTrak's OMM, then the two lines as before. tle.test.ts holds the TLE path itself (OMM_FIRST=0); this holds the order, what is
 * believed, and how Space-Track's one session is kept. */
import { describe, expect, it } from 'vitest';
import { ConfigError, loadConfig } from '../../server/config.js';
import { LOGIN_BACKOFF_MS, cookiesOf } from '../../server/lib/spacetrack.js';
import { ommFrom, ommToTle } from '../../shared/omm.js';
import { CELESTRAK_GP, fakeClock, json, makeApp, text, type Handler } from './helpers/harness.js';
import { ISS, ISS_EPOCH_MS, celestrakText, makeTle, tleToOmm } from './helpers/tle.js';

const T0 = ISS_EPOCH_MS + 3600_000;
const ST = 'https://www.space-track.org';
const LOGIN = ST + '/ajaxauth/login';
const gpUrl = (n: string | number) => ST + '/basicspacedata/query/class/gp/NORAD_CAT_ID/' + n + '/format/json';
const ACCT = { OMM_FIRST: '1', SPACETRACK_USER: 'someone@example.com', SPACETRACK_PASS: 'pa$$ word&=1' };
const ON = { OMM_FIRST: '1' };

const isCtOmm = (u: string) => u.startsWith(CELESTRAK_GP + '?') && u.endsWith('&FORMAT=JSON');
const isCtTle = (u: string) => u.startsWith(CELESTRAK_GP + '?') && u.endsWith('&FORMAT=TLE');
const cookieRes = (body: string, cookies: string[]) => {
  const h = new Headers({ 'content-type': 'application/json' });
  for (const c of cookies) h.append('set-cookie', c);
  return new Response(body, { status: 200, headers: h });
};

/** a Space-Track that takes one account, hands out one cookie, and answers its gp class from `objects` */
function spaceTrack(objects: Record<string, unknown[]>, o: { refuse?: boolean; expireAfter?: number } = {}) {
  let session = 0, queries = 0;
  const handler: Handler = async (url, init) => {
    if (url === LOGIN) {
      const form = new URLSearchParams(String(init?.body ?? ''));
      if (o.refuse || form.get('identity') !== ACCT.SPACETRACK_USER || form.get('password') !== ACCT.SPACETRACK_PASS)
        return cookieRes('{"Login":"Failed"}', []);
      session++;
      return cookieRes('""', ['chocolatechip=s' + session + '; expires=Tue, 01 Jan 2030 00:00:00 GMT; path=/; secure; HttpOnly', 'spacetrack_csrf_cookie=x; path=/']);
    }
    const m = /NORAD_CAT_ID\/(\d+)\/format\/json$/.exec(url);
    if (m) {
      const cookie = new Headers(init?.headers).get('cookie') ?? '';
      queries++;
      if (!cookie.includes('chocolatechip=s' + session) || (o.expireAfter !== undefined && queries > o.expireAfter && session === 1))
        return new Response('{"error":"You must be logged in"}', { status: 401 });
      return json(objects[m[1]!] ?? []);
    }
    return text('nothing for ' + url, 404);
  };
  return handler;
}
const either = (...hs: Handler[]): Handler => async (url, init, n) => {
  for (const h of hs) { const r = await h(url, init, n); if (r.status !== 404 || !/^nothing for/.test(await r.clone().text())) return r; }
  return text('nothing for ' + url, 404);
};
const celestrak = (o: { omm?: unknown; ommStatus?: number; tle?: string }): Handler => (url) => {
  if (isCtOmm(url)) return o.omm === undefined ? text('nothing for ' + url, 404) : typeof o.omm === 'string' ? text(o.omm, o.ommStatus ?? 200) : json(o.omm, o.ommStatus ?? 200);
  if (isCtTle(url) && o.tle) return text(o.tle);
  return text('nothing for ' + url, 404);
};

describe('the order: an OMM first, then the two lines', () => {
  it('takes CelesTrak\'s OMM when there is no account, and writes the lines from it', async () => {
    const { get, calls } = makeApp(celestrak({ omm: [tleToOmm('ISS (ZARYA)', ISS)] }), ON, fakeClock(T0));
    const r = await get('/api/tle/25544');
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ status: 'ok', norad: '25544', src: 'CelesTrak (OMM)', l1: ISS.l1, l2: ISS.l2, epoch: ISS_EPOCH_MS });
    expect(r.body.omm).toEqual(ommFrom(tleToOmm('ISS (ZARYA)', ISS)));
    expect(calls.map(c => c.url)).toEqual([CELESTRAK_GP + '?CATNR=25544&FORMAT=JSON']);
  });

  it('reads CelesTrak\'s "No GP data found" on the OMM as the object gone, and asks nobody else', async () => {
    const { get, calls } = makeApp(celestrak({ omm: 'No GP data found', ommStatus: 404 }), ON, fakeClock(T0));
    expect((await get('/api/tle/25544')).body).toMatchObject({ status: 'gone', src: 'CelesTrak' });
    expect(calls).toHaveLength(1);
  });

  it('goes on to the two lines when the OMM cannot be read, and says so in its source', async () => {
    for (const omm of ['<html>busy</html>', [], [{ ...tleToOmm('X', ISS), NORAD_CAT_ID: 1 }], [{ ...tleToOmm('X', ISS), EPHEMERIS_TYPE: 4 }]]) {
      const { get, calls } = makeApp(celestrak({ omm, tle: celestrakText('ISS', ISS) }), ON, fakeClock(T0));
      const r = await get('/api/tle/25544');
      expect(r.body, JSON.stringify(omm)).toMatchObject({ status: 'ok', src: 'CelesTrak', l1: ISS.l1 });
      expect(r.body.omm).toBeUndefined();
      expect(calls.map(c => c.url.split('&')[1])).toEqual(['FORMAT=JSON', 'FORMAT=TLE']);
    }
  });

  it('names both CelesTrak requests when nothing can be believed', async () => {
    const { get } = makeApp(celestrak({ omm: 'x', ommStatus: 500 }), ON, fakeClock(T0));
    const r = await get('/api/tle/25544');
    expect(r.status).toBe(502);
    expect(r.body.tried).toEqual([
      { src: 'CelesTrak (OMM)', outcome: 'http', status: 500 }, { src: 'CelesTrak', outcome: 'http', status: 404 }, { src: 'TLE API', outcome: 'http', status: 404 }
    ]);
  });

  it('holds an OMM to the forward-only rule: an older one cannot replace the set held', async () => {
    const clock = fakeClock(T0);
    let omm: unknown = [tleToOmm('ISS', makeTle(25544, ISS_EPOCH_MS))];
    const { get } = makeApp(celestrak({ get omm() { return omm; } }), { ...ON, TLE_TTL_S: '60' }, clock);
    expect((await get('/api/tle/25544')).body.epoch).toBe(ISS_EPOCH_MS);
    clock.advance(120_000);
    omm = [tleToOmm('ISS', makeTle(25544, ISS_EPOCH_MS - 86400_000))];
    const r = await get('/api/tle/25544');
    expect(r.status).toBe(502);
    expect(r.body.tried[0]).toEqual({ src: 'CelesTrak (OMM)', outcome: 'older' });
  });

  it('carries a number past 99999, with its lines in the Alpha-5 form', async () => {
    const o = { ...tleToOmm('NEW OBJECT', ISS), NORAD_CAT_ID: 148493 };
    const { get } = makeApp(celestrak({ omm: [o] }), ON, fakeClock(T0));
    const r = await get('/api/tle/148493');
    expect(r.body).toMatchObject({ status: 'ok', norad: '148493', src: 'CelesTrak (OMM)' });
    expect(r.body.l1.substring(2, 7)).toBe('E8493');
    expect({ l1: r.body.l1, l2: r.body.l2 }).toEqual(ommToTle(ommFrom(o)!));
  });

  it('OMM_FIRST=0 asks for the two lines only, as before', async () => {
    const { get, calls } = makeApp(either(spaceTrack({}), celestrak({ omm: [tleToOmm('ISS', ISS)], tle: celestrakText('ISS', ISS) })),
      { ...ACCT, OMM_FIRST: '0' }, fakeClock(T0));
    expect((await get('/api/tle/25544')).body.src).toBe('CelesTrak');
    expect(calls.map(c => c.url)).toEqual([CELESTRAK_GP + '?CATNR=25544&FORMAT=TLE']);
  });
});

describe('Space-Track, with an account', () => {
  const objects = { '25544': [tleToOmm('ISS (ZARYA)', ISS, { strings: true })], '1804': [tleToOmm('X', makeTle(1804, ISS_EPOCH_MS), { strings: true })] };

  it('logs in once, asks its gp class with the session, and reads its strings as numbers', async () => {
    const { get, calls } = makeApp(either(spaceTrack(objects), celestrak({})), ACCT, fakeClock(T0));
    const r = await get('/api/tle/25544');
    expect(r.body).toMatchObject({ status: 'ok', src: 'Space-Track (OMM)', l1: ISS.l1, l2: ISS.l2 });
    expect(typeof r.body.omm.MEAN_MOTION).toBe('number');
    expect((await get('/api/tle/01804')).body.src).toBe('Space-Track (OMM)');
    expect(calls.map(c => c.url)).toEqual([LOGIN, gpUrl(25544), gpUrl(1804)]);
    const login = calls[0]!.init!;
    expect(login.method).toBe('POST');
    expect(login.redirect).toBe('error');
    expect(new Headers(login.headers).get('content-type')).toBe('application/x-www-form-urlencoded');
    expect(new URLSearchParams(String(login.body)).get('password')).toBe(ACCT.SPACETRACK_PASS);
    expect(new Headers(calls[1]!.init!.headers).get('cookie')).toBe('chocolatechip=s1; spacetrack_csrf_cookie=x');
  });

  it('never puts the account anywhere but the login\'s form body', async () => {
    const { get, calls } = makeApp(either(spaceTrack(objects), celestrak({})), ACCT, fakeClock(T0));
    const r = await get('/api/tle/25544');
    expect(JSON.stringify(r.body)).not.toContain('someone');
    for (const c of calls) {
      expect(c.url).not.toContain('someone');
      expect(c.url).not.toContain('pa%24%24');
      expect(JSON.stringify(Object.fromEntries(new Headers(c.init?.headers)))).not.toContain('someone');
    }
    expect(calls.filter(c => String(c.init?.body ?? '').includes('someone')).map(c => c.url)).toEqual([LOGIN]);
  });

  it('logs in again once when a query is refused with 401, and again when the session is old', async () => {
    const clock = fakeClock(T0);
    const { get, calls } = makeApp(either(spaceTrack(objects, { expireAfter: 1 }), celestrak({})), { ...ACCT, TLE_TTL_S: '0' }, clock);
    await get('/api/tle/25544');
    expect((await get('/api/tle/25544')).body.src).toBe('Space-Track (OMM)');
    expect(calls.map(c => c.url)).toEqual([LOGIN, gpUrl(25544), gpUrl(25544), LOGIN, gpUrl(25544)]);
    clock.advance(2 * 3600_000);
    await get('/api/tle/25544');
    expect(calls.slice(5).map(c => c.url)).toEqual([LOGIN, gpUrl(25544)]);
  });

  it('after a refused login asks CelesTrak, and does not try the account again for half an hour (a lockout is the cost)', async () => {
    const clock = fakeClock(T0);
    const { get, calls } = makeApp(either(spaceTrack(objects, { refuse: true }), celestrak({ omm: [tleToOmm('ISS', ISS)] })), { ...ACCT, TLE_TTL_S: '0' }, clock);
    const r = await get('/api/tle/25544');
    expect(r.body.src).toBe('CelesTrak (OMM)');
    await get('/api/tle/25544');
    clock.advance(LOGIN_BACKOFF_MS - 1000);
    await get('/api/tle/25544');
    expect(calls.filter(c => c.url.startsWith(ST)).map(c => c.url)).toEqual([LOGIN]);
    clock.advance(2000);
    await get('/api/tle/25544');
    expect(calls.filter(c => c.url.startsWith(ST)).map(c => c.url)).toEqual([LOGIN, LOGIN]);
  });

  it('keeps every client inside one budget, and skips Space-Track (no request) past it', async () => {
    const clock = fakeClock(T0);
    const { get, calls } = makeApp(either(spaceTrack(objects), celestrak({ omm: [tleToOmm('ISS', ISS)] })),
      { ...ACCT, RATE_SPACETRACK_PER_MIN: '2', TLE_TTL_S: '0' }, clock);
    expect((await get('/api/tle/25544')).body.src).toBe('Space-Track (OMM)');    // the login and one query
    expect((await get('/api/tle/25544')).body.src).toBe('CelesTrak (OMM)');      // the minute's budget is spent
    expect(calls.filter(c => c.url.startsWith(ST))).toHaveLength(2);
    clock.advance(61_000);
    expect((await get('/api/tle/25544')).body.src).toBe('Space-Track (OMM)');
  });

  it('asks CelesTrak when Space-Track has no such object (an empty answer is not a withdrawal)', async () => {
    const { get } = makeApp(either(spaceTrack({}), celestrak({ omm: 'No GP data found', ommStatus: 404 })), ACCT, fakeClock(T0));
    expect((await get('/api/tle/25544')).body).toMatchObject({ status: 'gone', src: 'CelesTrak' });
  });
});

describe('the account in the environment', () => {
  it('is both or neither, printable, and off when absent', () => {
    expect(loadConfig({}).spacetrack).toBeNull();
    expect(loadConfig({}).ommFirst).toBe(true);
    expect(loadConfig({ OMM_FIRST: '0' }).ommFirst).toBe(false);
    expect(loadConfig({ SPACETRACK_USER: 'a', SPACETRACK_PASS: 'b' }).spacetrack).toEqual({ user: 'a', pass: 'b' });
    for (const env of [{ SPACETRACK_USER: 'a' }, { SPACETRACK_PASS: 'b' }, { SPACETRACK_USER: 'a\n', SPACETRACK_PASS: 'b\u0007' }, { SPACETRACK_USER: 'a', SPACETRACK_PASS: 'é' }])
      expect(() => loadConfig(env), JSON.stringify(env)).toThrow(ConfigError);
  });

  it('reads the session out of Set-Cookie, name and value only', () => {
    const h = new Headers();
    h.append('set-cookie', 'chocolatechip=abc; path=/; HttpOnly');
    h.append('set-cookie', 'other=1; expires=Tue, 01 Jan 2030 00:00:00 GMT');
    expect(cookiesOf(h)).toBe('chocolatechip=abc; other=1');
    expect(cookiesOf(new Headers())).toBe('');
  });
});
