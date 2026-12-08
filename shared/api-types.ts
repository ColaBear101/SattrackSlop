/* The wire contract of the data-cache API (server/) as plain TypeScript types, for the code on either side
 * that has no business importing the Elysia app: the client's replies are checked against these, and
 * tests/server/types.test.ts pins them to the route schemas so the two cannot drift apart. Pure types and a
 * few constants; no runtime dependencies.
 *
 *   GET /api/health            -> 200 Health
 *   GET /api/tle/:norad        -> 200 TleOk | TleGone                 (a content answer is a 200, so it caches; an OMM first, L97)
 *   GET /api/history/:norad    -> 200 HistoryOk | HistoryNone
 *   GET /api/horizons/:probe?t -> 200 HorizonsOk | HorizonsNone       (a spacecraft of shared/probes.ts, at the hour t falls in)
 *   any of them                -> 400 BadNorad (BadProbe for horizons) | 429 RateLimited | 502 UpstreamUnavailable | 504 UpstreamTimeout | 500 Internal
 *
 * `at` is always the instant the upstream was ASKED (ms since 1970), never the instant this API answered, so
 * a cache in front of the API cannot make an element set look younger than it is.
 */

import type { Omm } from './omm.js';

/** Every response of the API carries this header (value "1"): how a client tells the API from a 404 page. */
export const API_HEADER = 'x-gt-api';
/** hit | miss | coalesced, where it means something. */
export const CACHE_HEADER = 'x-gt-cache';

/** The names the page has always shown for where an element set came from. */
export const SRC_CELESTRAK = 'CelesTrak';
export const SRC_MIRROR = 'TLE API';
/** An element set that came as an OMM is said to have (L97): the source, and the form. */
export const SRC_SPACETRACK_OMM = 'Space-Track (OMM)';
export const SRC_CELESTRAK_OMM = 'CelesTrak (OMM)';
/** where a spacecraft's state came from (the mission planner) */
export const SRC_HORIZONS = 'JPL Horizons';

/** How one upstream attempt ended, when it did not produce an answer. The first five are the names the decay
 *  page has always used for "why there is no history" (verification/suites/verify-lifetime.js):
 *    unreachable  the request itself failed: offline, refused, a redirect (refused on purpose), TLS
 *    timeout      no answer inside the deadline
 *    http         an error status (in `status`)
 *    unreadable   an answer that is not what this reads: no element set in it, or no plotData
 *    too_large    a body past the size cap
 *    older        a valid element set older than the one already held (forward only) */
export type Outcome = 'unreachable' | 'timeout' | 'http' | 'unreadable' | 'too_large' | 'older';
export interface Tried { src: string; outcome: Outcome; status?: number }

export interface Health { ok: true; version: string; now: number }

/** `omm` (L97): the set as the OMM it came as, when it came as one; `l1` and `l2` are then written from it (shared/omm.ts). */
export interface TleOk { status: 'ok'; norad: string; l1: string; l2: string; src: string; at: number; epoch: number; omm?: Omm }
export interface TleGone { status: 'gone'; norad: string; src: string; at: number }
export type TleAnswer = TleOk | TleGone;

/** One element set of the run; `ecc` is null where the row carried none (JSON has no NaN), and so are `inc` and `raan`
 *  (CHANGES-FROM-LEGACY.md, L68), which an API that predates them does not send. */
export interface HistoryRow { t: number; sma: number; ecc: number | null; inc?: number | null; raan?: number | null }
export interface HistoryOk { status: 'ok'; norad: string; P: HistoryRow[]; rows: number; src: string; at: number }
/** A history that arrived and is not usable: `empty` (no rows) or `outside` (rows, all outside the bounds). */
export interface HistoryNone { status: 'none'; norad: string; why: 'empty' | 'outside'; rows: number; src: string; at: number }
export type HistoryAnswer = HistoryOk | HistoryNone;

/** A spacecraft's state from JPL Horizons at `t` (UTC ms, the start of the hour asked about): about the Sun's centre, ICRF, km and
 *  km/s. `at` is when Horizons was asked. */
export interface HorizonsOk {
  status: 'ok'; probe: string; naif: number; name: string; t: number;
  r: [number, number, number]; v: [number, number, number]; src: string; at: number;
}
/** Horizons has no ephemeris of it at `t`: before its launch, or past its predicts. An answer, so it is cached too. */
export interface HorizonsNone { status: 'none'; probe: string; naif: number; name: string; t: number; why: 'no_ephemeris'; src: string; at: number }
export type HorizonsAnswer = HorizonsOk | HorizonsNone;

export interface BadNorad { error: 'bad_norad' }
/** not a spacecraft of shared/probes.ts, or an instant outside 2000-2100 */
export interface BadProbe { error: 'bad_probe' }
export interface RateLimited { error: 'rate_limited' }
export interface UpstreamUnavailable { error: 'upstream_unavailable'; tried: Tried[] }
export interface UpstreamTimeout { error: 'upstream_timeout' }
export interface Internal { error: 'internal' }
export interface NotFound { error: 'not_found' }
export interface MethodNotAllowed { error: 'method_not_allowed' }
export type ApiError = BadNorad | BadProbe | RateLimited | UpstreamUnavailable | UpstreamTimeout | Internal | NotFound | MethodNotAllowed;
