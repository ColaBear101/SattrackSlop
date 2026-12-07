/* Spacecraft from JPL Horizons, as starts: their state about the Sun at the hour a plan starts in, through the page's own server
   (GET /api/horizons/:probe, server/routes/horizons.ts). JPL asks that its APIs are not called from a web page, and none of them
   sends CORS headers, so the page never asks Horizons itself: its server asks, once an hour for each probe, one question at a
   time, and keeps the answer. Without that server (a static deploy, the suites' offline profile) there is no probe to start from,
   and the craft panel says why. */
import { API_HEADER, type HorizonsAnswer } from '../../../shared/api-types';
import { PROBES, hourOf, type Probe } from '../../../shared/probes';

/** where the page's own server is: the page's origin, or the build's VITE_API_BASE, or none (VITE_API=off, or a page from a file) */
function apiBase(): string | null {
  const env = import.meta.env as Record<string, string | undefined>;
  if ((env.VITE_API ?? '').trim().toLowerCase() === 'off') return null;
  const base = (env.VITE_API_BASE ?? '').trim() || location.origin;
  return /^https?:\/\//i.test(base) ? base.replace(/\/+$/, '') : null;
}

/** what came back: Horizons's answer (a state, or no ephemeris then), or why there is none: no server of the page's own here, the
 *  server unable to reach Horizons, or asked too often */
export type ProbeAnswer = HorizonsAnswer | { status: 'failed'; why: 'server' | 'upstream' | 'busy' };

const isVec = (x: unknown): x is [number, number, number] => Array.isArray(x) && x.length === 3 && x.every(Number.isFinite);

class ProbeStore {
  /** whether the page's own server is here: not asked yet, being asked, here, or not */
  server = $state<'unknown' | 'asking' | 'here' | 'absent'>('unknown');
  readonly list: readonly Probe[] = PROBES;

  /** Ask once whether the server is here: its /api/health, answered with the API's own header (a static deploy answers with a
   *  page of its own, or nothing) */
  check(): void {
    if (this.server !== 'unknown') return;
    const base = apiBase();
    if (!base) { this.server = 'absent'; return; }
    this.server = 'asking';
    fetch(base + '/api/health').then(
      r => { this.server = r.ok && r.headers.get(API_HEADER) === '1' ? 'here' : 'absent'; },
      () => { this.server = 'absent'; }
    );
  }

  /** The probe's state at the start of the hour `ms` falls in. */
  async state(p: Probe, ms: number): Promise<ProbeAnswer> {
    const base = apiBase();
    if (!base) return { status: 'failed', why: 'server' };
    try {
      const r = await fetch(`${base}/api/horizons/${encodeURIComponent(p.id)}?t=${hourOf(ms)}`);
      if (r.headers.get(API_HEADER) !== '1') { this.server = 'absent'; return { status: 'failed', why: 'server' }; }
      if (r.status === 429) return { status: 'failed', why: 'busy' };
      if (!r.ok) return { status: 'failed', why: 'upstream' };
      const j = await r.json() as HorizonsAnswer;
      if (j.status === 'ok' && isVec(j.r) && isVec(j.v) && Number.isFinite(j.t)) return j;
      if (j.status === 'none') return j;
      return { status: 'failed', why: 'upstream' };
    } catch {
      return { status: 'failed', why: 'server' };
    }
  }
}

export const probes = new ProbeStore();
