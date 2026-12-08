/* The environment, parsed once into a typed config. server/ has no `process`: serve.ts reads
 * process.env and hands it to createApi(env), and a test hands in a plain object. A bad value is a start-up
 * error naming every bad variable, not a silent fallback to a default that nobody chose.
 *
 *   PORT                    3001           listen port (serve.ts)
 *   HOST                    127.0.0.1      listen address (serve.ts)
 *   SERVE_STATIC            off            "1" serves dist/ from serve.ts as well
 *   NODE_ENV                (unset)        "production" turns the dev-only things off, see UPSTREAM_*
 *   GT_CONTACT              repo URL       goes into the User-Agent so CelesTrak can reach whoever runs this
 *   GT_VERSION              0.0.0          the version /api/health reports (serve.ts reads package.json)
 *   TLE_TTL_S               10800 (3 h)    how long an element set is served from memory, from the instant it was fetched
 *   HISTORY_TTL_S           43200 (12 h)   the same for a decay history
 *   TLE_TIMEOUT_MS          8000           per upstream source
 *   HISTORY_TIMEOUT_MS      70000          the whole history request (CelesTrak can take over a minute)
 *   RATE_TLE_PER_MIN        60             per client, per route; 0 turns the limiter off
 *   RATE_HISTORY_PER_MIN    10
 *   HORIZONS_TTL_S          21600 (6 h)    how long a spacecraft's state from JPL Horizons is served from memory
 *   HORIZONS_TIMEOUT_MS     30000          one Horizons request
 *   RATE_HORIZONS_PER_MIN   6              per client
 *   TRUST_PROXY             off            "1": the right-most x-forwarded-for entry is the client; otherwise one shared bucket
 *   CORS_ORIGINS            (none)         comma-separated origins, or "*"; empty sends no CORS headers
 *   UPSTREAM_CELESTRAK      https://celestrak.org            only honoured when NODE_ENV is not "production"
 *   UPSTREAM_MIRROR         https://tle.ivanstanojevic.me    only honoured when NODE_ENV is not "production"
 *   UPSTREAM_HORIZONS       https://ssd.jpl.nasa.gov         only honoured when NODE_ENV is not "production"
 *   OMM_FIRST               1              "0": ask for the two lines only, as before L97 (neither Space-Track nor CelesTrak's OMM)
 *   SPACETRACK_USER         (none)         a Space-Track.org account's user name (its e-mail address); with SPACETRACK_PASS, the
 *   SPACETRACK_PASS         (none)         element sets are asked of Space-Track first, as OMM (L97). Both or neither. Never logged,
 *                                          never sent anywhere but Space-Track's login, never in an answer.
 *   RATE_SPACETRACK_PER_MIN 20             every request to Space-Track, across every client (its own limit is 30 a minute, 300 an
 *   RATE_SPACETRACK_PER_HOUR 250           hour); past either, Space-Track is skipped and CelesTrak asked; 0 turns one off
 *   UPSTREAM_SPACETRACK     https://www.space-track.org     only honoured when NODE_ENV is not "production"
 */

export type Env = Readonly<Record<string, string | undefined>>;

/** The two upstream hosts. Constants: nothing a request says can change them. */
export const CELESTRAK_BASE = 'https://celestrak.org';
export const MIRROR_BASE = 'https://tle.ivanstanojevic.me';
export const HORIZONS_BASE = 'https://ssd.jpl.nasa.gov';
export const SPACETRACK_BASE = 'https://www.space-track.org';
export const REPO_URL = 'https://github.com/ColaBear101/SattrackSlop';

export interface Config {
  port: number;
  host: string;
  serveStatic: boolean;
  nodeEnv: string;
  production: boolean;
  contact: string;
  version: string;
  userAgent: string;
  tleTtlMs: number;
  historyTtlMs: number;
  tleTimeoutMs: number;
  historyTimeoutMs: number;
  rateTlePerMin: number;
  rateHistoryPerMin: number;
  horizonsTtlMs: number;
  horizonsTimeoutMs: number;
  rateHorizonsPerMin: number;
  trustProxy: boolean;
  corsOrigins: readonly string[];
  celestrakBase: string;
  mirrorBase: string;
  horizonsBase: string;
  spacetrackBase: string;
  /** ask for an OMM before the two lines (L97) */
  ommFirst: boolean;
  /** Space-Track's account, or null: without one, Space-Track is not asked at all */
  spacetrack: { readonly user: string; readonly pass: string } | null;
  rateSpacetrackPerMin: number;
  rateSpacetrackPerHour: number;
  /** in-memory LRU sizes */
  tleCacheMax: number;
  historyCacheMax: number;
  horizonsCacheMax: number;
  /** streamed body-size caps, in bytes */
  tleMaxBytes: number;
  historyMaxBytes: number;
  horizonsMaxBytes: number;
}

export class ConfigError extends Error {
  readonly problems: readonly string[];
  constructor(problems: string[]) {
    super('invalid configuration: ' + problems.join('; '));
    this.name = 'ConfigError';
    this.problems = problems;
  }
}

const TRUE = new Set(['1', 'true', 'yes', 'on']);
const FALSE = new Set(['0', 'false', 'no', 'off', '']);

export function loadConfig(env: Env = {}): Config {
  const problems: string[] = [];
  const raw = (k: string): string | undefined => {
    const v = env[k];
    return v === undefined || v.trim() === '' ? undefined : v.trim();
  };
  const int = (k: string, def: number, min: number, max: number): number => {
    const v = raw(k);
    if (v === undefined) return def;
    const n = Number(v);
    if (!/^\d+$/.test(v) || !Number.isSafeInteger(n) || n < min || n > max) {
      problems.push(k + ' must be a whole number from ' + min + ' to ' + max + ', not "' + v + '"');
      return def;
    }
    return n;
  };
  const bool = (k: string): boolean => {
    const v = (env[k] ?? '').trim().toLowerCase();
    if (TRUE.has(v)) return true;
    if (FALSE.has(v)) return false;
    problems.push(k + ' must be 1 or 0, not "' + v + '"');
    return false;
  };
  const origin = (k: string, def: string, allowed: boolean): string => {
    const v = raw(k);
    if (v === undefined || !allowed) return def;          // outside development the constant stands, whatever the environment says
    try {
      const u = new URL(v);
      if (u.protocol !== 'http:' && u.protocol !== 'https:') throw new Error('protocol');
      return u.origin;
    } catch {
      problems.push(k + ' must be an http(s) URL, not "' + v + '"');
      return def;
    }
  };

  const nodeEnv = raw('NODE_ENV') ?? '';
  const production = nodeEnv === 'production';
  const version = (raw('GT_VERSION') ?? '0.0.0').replace(/[^0-9A-Za-z._+-]/g, '').slice(0, 40) || '0.0.0';
  // a header value: printable ASCII only (no CR/LF to smuggle another header in), and not a novel
  const contact = (raw('GT_CONTACT') ?? REPO_URL).replace(/[^\x20-\x7E]/g, '').slice(0, 200).trim() || REPO_URL;

  const corsOrigins: string[] = [];
  for (const o of (raw('CORS_ORIGINS') ?? '').split(',').map(s => s.trim().replace(/\/+$/, '')).filter(Boolean)) {
    if (o === '*') { corsOrigins.push(o); continue; }
    try {
      if (new URL(o).origin !== o) throw new Error('not an origin');
      corsOrigins.push(o);
    } catch {
      problems.push('CORS_ORIGINS has "' + o + '", which is not an origin such as https://example.com');
    }
  }

  /* the account: both or neither, and printable ASCII only (it goes into a form body, never into a URL or a header) */
  const stUser = raw('SPACETRACK_USER'), stPass = env['SPACETRACK_PASS'] ?? '';
  let spacetrack: Config['spacetrack'] = null;
  if (stUser !== undefined || stPass !== '') {
    if (stUser === undefined || stPass === '') problems.push('SPACETRACK_USER and SPACETRACK_PASS go together: set both or neither');
    else if (/[^ -~]/.test(stUser + stPass) || stUser.length > 200 || stPass.length > 200)
      problems.push('SPACETRACK_USER and SPACETRACK_PASS must be printable ASCII of at most 200 characters');
    else spacetrack = Object.freeze({ user: stUser, pass: stPass });
  }

  const cfg: Config = {
    port: int('PORT', 3001, 0, 65535),
    host: raw('HOST') ?? '127.0.0.1',
    serveStatic: bool('SERVE_STATIC'),
    nodeEnv,
    production,
    contact,
    version,
    userAgent: 'sattrackslop-api/' + version + ' (+' + contact + ')',
    tleTtlMs: int('TLE_TTL_S', 3 * 3600, 0, 30 * 86400) * 1000,
    historyTtlMs: int('HISTORY_TTL_S', 12 * 3600, 0, 30 * 86400) * 1000,
    tleTimeoutMs: int('TLE_TIMEOUT_MS', 8000, 1, 120_000),
    historyTimeoutMs: int('HISTORY_TIMEOUT_MS', 70_000, 1, 300_000),
    rateTlePerMin: int('RATE_TLE_PER_MIN', 60, 0, 1_000_000),
    rateHistoryPerMin: int('RATE_HISTORY_PER_MIN', 10, 0, 1_000_000),
    horizonsTtlMs: int('HORIZONS_TTL_S', 6 * 3600, 0, 30 * 86400) * 1000,
    horizonsTimeoutMs: int('HORIZONS_TIMEOUT_MS', 30_000, 1, 120_000),
    rateHorizonsPerMin: int('RATE_HORIZONS_PER_MIN', 6, 0, 1_000_000),
    trustProxy: bool('TRUST_PROXY'),
    corsOrigins,
    celestrakBase: origin('UPSTREAM_CELESTRAK', CELESTRAK_BASE, !production),
    mirrorBase: origin('UPSTREAM_MIRROR', MIRROR_BASE, !production),
    horizonsBase: origin('UPSTREAM_HORIZONS', HORIZONS_BASE, !production),
    spacetrackBase: origin('UPSTREAM_SPACETRACK', SPACETRACK_BASE, !production),
    spacetrack,
    ommFirst: env['OMM_FIRST'] === undefined || env['OMM_FIRST'].trim() === '' ? true : bool('OMM_FIRST'),
    rateSpacetrackPerMin: int('RATE_SPACETRACK_PER_MIN', 20, 0, 30),
    rateSpacetrackPerHour: int('RATE_SPACETRACK_PER_HOUR', 250, 0, 300),
    tleCacheMax: 512,
    historyCacheMax: 48,
    horizonsCacheMax: 256,
    tleMaxBytes: 64 * 1024,
    historyMaxBytes: 2 * 1024 * 1024,
    horizonsMaxBytes: 64 * 1024
  };
  if (problems.length) throw new ConfigError(problems);
  return Object.freeze(cfg);
}
