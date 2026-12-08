/* The cache and the single flight in front of upstream.ts: this is what makes N visitors cost CelesTrak one
 * request. Everything the routes need that has state lives here and is created once per createApi(), so two
 * apps (two tests) never share a cache.
 *
 * Space-Track (L97) is asked through one session for the whole server (spacetrack.ts), so its login and its budget are shared by
 * every client, as the cache is.
 *
 * The rules, each with a test in tests/server:
 *   - a record is served from memory while less than its TTL has passed since the instant its upstream request
 *     was MADE (`at`); after that the next request asks again;
 *   - concurrent requests for one key share one upstream call;
 *   - forward only: the epoch of the record held (even an expired one) is the floor for the next answer, and an
 *     older set is refused by upstream.fetchTle, so it can never replace what is held;
 *   - what is cached is an ANSWER: an element set, a withdrawal ("gone"), a history, or a history that arrived and
 *     is not usable (`none`), a spacecraft's state or Horizons saying it has none then. A failure is never cached;
 *   - Horizons is asked one question at a time, across every probe and every client.
 */
import type { Config } from '../config.js';
import { Flights, Lru, isFresh } from './cache.js';
import { clientKey, createLimiter } from './limit.js';
import { fetchHistory, fetchHorizons, fetchTle, type Deps, type HistoryFetch, type HorizonsFetch, type TleFetch } from './upstream.js';
import type { Probe } from '../../shared/probes.js';
import { createSpaceTrack } from './spacetrack.js';

export type CacheLabel = 'hit' | 'miss' | 'coalesced';
export interface Served<R> { result: R; cache: CacheLabel }

type TleAnswer = Exclude<TleFetch, { kind: 'failed' }>;
type HistoryAnswer = Exclude<HistoryFetch, { kind: 'failed' }>;
type HorizonsAnswer = Exclude<HorizonsFetch, { kind: 'failed' }>;

export interface Services {
  /** `norad` is canonical (digits, no leading zeros) */
  tle(norad: string): Promise<Served<TleFetch>>;
  history(norad: string): Promise<Served<HistoryFetch>>;
  /** a probe's state at `t`, the start of an hour; Horizons is asked one question at a time, whichever probes are asked for */
  horizons(probe: Probe, t: number): Promise<Served<HorizonsFetch>>;
  /** count one request from this client against a route's budget */
  limit(route: 'tle' | 'history' | 'horizons', request: Request): { ok: boolean; retryAfterS: number };
}

export function createServices(cfg: Config, deps: Deps): Services {
  const tleCache = new Lru<TleAnswer>(cfg.tleCacheMax);
  const tleFlights = new Flights<TleFetch>();
  const historyCache = new Lru<HistoryAnswer>(cfg.historyCacheMax);
  const historyFlights = new Flights<HistoryFetch>();
  const horizonsCache = new Lru<HorizonsAnswer>(cfg.horizonsCacheMax);
  const horizonsFlights = new Flights<HorizonsFetch>();
  /* Horizons in single file: each question waits for the one before it to end, however it ends */
  let line: Promise<unknown> = Promise.resolve();
  const inTurn = <T>(f: () => Promise<T>): Promise<T> => { const p = line.then(f, f); line = p.catch(() => {}); return p; };
  const limiter = createLimiter(deps.now);
  /* Space-Track's one session, when the server has an account (L97) */
  const spacetrack = createSpaceTrack(cfg, deps);

  return {
    async tle(norad) {
      const held = tleCache.get(norad);
      if (held && isFresh(held.at, cfg.tleTtlMs, deps.now())) return { result: held, cache: 'hit' };
      const floor = held && held.kind === 'ok' ? held.epoch : null;
      const { promise, shared } = tleFlights.run(norad, async () => {
        const got = await fetchTle(deps, cfg, norad, floor, spacetrack);
        if (got.kind !== 'failed') tleCache.set(norad, got);
        return got;
      });
      return { result: await promise, cache: shared ? 'coalesced' : 'miss' };
    },

    async history(norad) {
      const held = historyCache.get(norad);
      if (held && isFresh(held.at, cfg.historyTtlMs, deps.now())) return { result: held, cache: 'hit' };
      const { promise, shared } = historyFlights.run(norad, async () => {
        const got = await fetchHistory(deps, cfg, norad);
        if (got.kind !== 'failed') historyCache.set(norad, got);
        return got;
      });
      return { result: await promise, cache: shared ? 'coalesced' : 'miss' };
    },

    async horizons(probe, t) {
      const key = probe.id + '@' + t;
      const held = horizonsCache.get(key);
      if (held && isFresh(held.at, cfg.horizonsTtlMs, deps.now())) return { result: held, cache: 'hit' };
      const { promise, shared } = horizonsFlights.run(key, () => inTurn(async () => {
        const got = await fetchHorizons(deps, cfg, probe, t);
        if (got.kind !== 'failed') horizonsCache.set(key, got);
        return got;
      }));
      return { result: await promise, cache: shared ? 'coalesced' : 'miss' };
    },

    limit(route, request) {
      const max = route === 'tle' ? cfg.rateTlePerMin : route === 'history' ? cfg.rateHistoryPerMin : cfg.rateHorizonsPerMin;
      return limiter.take(route, clientKey(request.headers, cfg.trustProxy), max);
    }
  };
}
