/* GET /api/horizons/:probe?t=<ms> - a spacecraft's state from JPL Horizons, for the mission planner's starts (shared/probes.ts).
 * JPL asks that its APIs are not called from a web page, and none of them sends CORS headers: the page asks this, which asks
 * Horizons once for each probe and hour, one question at a time, and keeps the answer.
 *
 *   200 {status:'ok', probe, naif, name, t, r:[x,y,z], v:[vx,vy,vz], src, at}   about the Sun's centre, ICRF, km and km/s, at t
 *   200 {status:'none', probe, naif, name, t, why:'no_ephemeris', src, at}     Horizons has no ephemeris of it then: an answer
 *   400 bad_probe   429 rate_limited   502 upstream_unavailable {tried}   504 upstream_timeout
 *
 * `t` (UTC ms, now if absent) is taken to the start of its hour, and must be inside 2000-2100, the planner's ephemeris; the probe
 * must be one of the list. Nothing else a request says goes to Horizons.
 */
import { Elysia, t } from 'elysia';
import { PROBE_FROM, PROBE_TO, hourOf, probeById } from '../../shared/probes.js';
import type { Ctx } from '../ctx.js';
import {
  BadProbeSchema, CACHE_CONTROL, RateLimitedSchema, UpstreamTimeoutSchema, UpstreamUnavailableSchema, failureStatus
} from '../lib/errors.js';

const Vec = t.Tuple([t.Number(), t.Number(), t.Number()]);
export const HorizonsOkSchema = t.Object({
  status: t.Literal('ok'), probe: t.String(), naif: t.Number(), name: t.String(), t: t.Number(), r: Vec, v: Vec, src: t.String(), at: t.Number()
});
export const HorizonsNoneSchema = t.Object({
  status: t.Literal('none'), probe: t.String(), naif: t.Number(), name: t.String(), t: t.Number(), why: t.Literal('no_ephemeris'),
  src: t.String(), at: t.Number()
});

export const horizonsRoutes = (ctx: Ctx) =>
  new Elysia().get('/horizons/:probe', async ({ params, query, request, set, status }) => {
    const probe = probeById(params.probe);
    const asked = query.t === undefined ? ctx.deps.now() : /^\d{1,15}$/.test(query.t) ? Number(query.t) : NaN;
    if (!probe || !(asked >= PROBE_FROM && asked < PROBE_TO)) { set.headers['cache-control'] = CACHE_CONTROL.noStore; return status(400, { error: 'bad_probe' }); }

    const budget = ctx.services.limit('horizons', request);
    if (!budget.ok) {
      set.headers['retry-after'] = String(budget.retryAfterS);
      set.headers['cache-control'] = CACHE_CONTROL.noStore;
      return status(429, { error: 'rate_limited' });
    }

    const at = hourOf(asked);
    const { result, cache } = await ctx.services.horizons(probe, at);
    set.headers['x-gt-cache'] = cache;
    const who = { probe: probe.id, naif: probe.naif, name: probe.name, t: at };
    if (result.kind === 'ok') {
      set.headers['cache-control'] = CACHE_CONTROL.horizons;
      return { status: 'ok' as const, ...who, r: result.r, v: result.v, src: result.src, at: result.at };
    }
    if (result.kind === 'none') {
      set.headers['cache-control'] = CACHE_CONTROL.horizons;
      return { status: 'none' as const, ...who, why: 'no_ephemeris' as const, src: result.src, at: result.at };
    }
    set.headers['cache-control'] = CACHE_CONTROL.noStore;
    return failureStatus(result.tried) === 504
      ? status(504, { error: 'upstream_timeout' })
      : status(502, { error: 'upstream_unavailable', tried: result.tried });
  }, {
    params: t.Object({ probe: t.String({ maxLength: 40 }) }),
    query: t.Object({ t: t.Optional(t.String({ maxLength: 20 })) }),
    response: {
      200: t.Union([HorizonsOkSchema, HorizonsNoneSchema]),
      400: BadProbeSchema, 429: RateLimitedSchema, 502: UpstreamUnavailableSchema, 504: UpstreamTimeoutSchema
    }
  });
