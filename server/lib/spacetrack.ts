/* Space-Track.org, the 18th Space Defense Squadron's catalogue: the first source of an element set when the server has an account
 * (SPACETRACK_USER / SPACETRACK_PASS, config.ts), asked for the object's current GP record as an OMM (CHANGES-FROM-LEGACY.md, L97).
 *
 * Space-Track is asked by this server only, never by the page: it wants a login, it sends no CORS headers, and an account's password
 * cannot be put in a web page. What its terms ask of a client is kept here:
 *   - one session: log in once (POST /ajaxauth/login), keep the cookie, and log in again only when it has expired or a query is
 *     refused with 401. A login is not made for every query;
 *   - a failed login is not retried for half an hour: repeated failures lock the account;
 *   - every request (login and query) counts against a budget shared by every client, under Space-Track's own limits of 30 a minute
 *     and 300 an hour (config.ts); past it, Space-Track is skipped and the next source asked, without a request;
 *   - the class asked is `gp`, the current element set of one object, never a whole-catalogue query; services.ts keeps each answer
 *     three hours, so one object is asked at most every three hours whoever asks for it.
 *
 * The account is never logged, never in an answer, and only ever in the login's form body.
 */
import type { Config } from '../config.js';
import { httpGet, type Deps, type Reply } from './upstream.js';

export type SpaceTrackReply = Reply | { ok: false; outcome: 'skipped' } | { ok: false; outcome: 'login_failed' };

export interface SpaceTrack {
  /** The GP record of `norad` (canonical digits) as Space-Track's JSON, or why there is none. Never throws. */
  gp(norad: string): Promise<SpaceTrackReply>;
}

const MINUTE = 60_000, HOUR = 3_600_000;
/** a session cookie is good for about two hours; it is renewed well before */
export const SESSION_MS = 90 * MINUTE;
/** how long a refused login keeps Space-Track out of the order */
export const LOGIN_BACKOFF_MS = 30 * MINUTE;

/** The cookies a reply set, as one Cookie header (name=value pairs only). */
export function cookiesOf(h: Headers): string {
  const all = typeof h.getSetCookie === 'function' ? h.getSetCookie() : (h.get('set-cookie') ?? '').split(/,(?=\s*[A-Za-z0-9_-]+=)/);
  return all.map(c => c.split(';')[0]!.trim()).filter(c => /^[A-Za-z0-9_-]+=/.test(c)).join('; ');
}

export function createSpaceTrack(cfg: Config, deps: Deps): SpaceTrack | null {
  const acct = cfg.spacetrack;
  if (!acct) return null;
  let cookie = '', since = 0, refusedAt = -Infinity;
  const spent: number[] = [];
  let login: Promise<boolean> | null = null;

  /* one request's worth of the shared budget, or false */
  const take = (): boolean => {
    const now = deps.now();
    while (spent.length && now - spent[0]! >= HOUR) spent.shift();
    const lastMinute = spent.filter(t => now - t < MINUTE).length;
    /* 0 turns a limit off, as RATE_TLE_PER_MIN's does (for tests; Space-Track's own limits still apply) */
    if ((cfg.rateSpacetrackPerMin > 0 && lastMinute >= cfg.rateSpacetrackPerMin)
      || (cfg.rateSpacetrackPerHour > 0 && spent.length >= cfg.rateSpacetrackPerHour)) return false;
    spent.push(now);
    return true;
  };

  const get = (url: string, form?: URLSearchParams): Promise<Reply> => httpGet(deps, url, {
    timeoutMs: cfg.tleTimeoutMs, maxBytes: cfg.tleMaxBytes, accept: 'application/json', userAgent: cfg.userAgent,
    ...(form ? { form } : { cookie })
  });

  /* one login at a time, whoever is waiting for it */
  const logIn = (): Promise<boolean> => (login ??= (async () => {
    try {
      if (!take()) return false;
      const r = await get(cfg.spacetrackBase + '/ajaxauth/login', new URLSearchParams({ identity: acct.user, password: acct.pass }));
      const jar = r.ok ? cookiesOf(r.headers) : '';
      /* a refused login answers 200 with {"Login":"Failed"}, and sets no session cookie */
      if (!r.ok || r.status !== 200 || /Failed/i.test(r.text) || !jar) { refusedAt = deps.now(); cookie = ''; return false; }
      cookie = jar;
      since = deps.now();
      return true;
    } finally { login = null; }
  })());

  return {
    async gp(norad) {
      if (!/^\d{1,6}$/.test(norad)) throw new TypeError('not a NORAD number');
      if (deps.now() - refusedAt < LOGIN_BACKOFF_MS) return { ok: false, outcome: 'login_failed' };
      const url = cfg.spacetrackBase + '/basicspacedata/query/class/gp/NORAD_CAT_ID/' + norad + '/format/json';
      for (let attempt = 0; attempt < 2; attempt++) {
        if (!cookie || deps.now() - since > SESSION_MS) {
          if (!(await logIn())) return deps.now() - refusedAt < LOGIN_BACKOFF_MS ? { ok: false, outcome: 'login_failed' } : { ok: false, outcome: 'skipped' };
        }
        if (!take()) return { ok: false, outcome: 'skipped' };
        const r = await get(url);
        /* the session has ended on Space-Track's side: once more with a new one */
        if (r.ok && r.status === 401 && attempt === 0) { cookie = ''; continue; }
        return r;
      }
      return { ok: false, outcome: 'skipped' };
    }
  };
}
