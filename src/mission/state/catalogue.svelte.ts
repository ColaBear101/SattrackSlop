/* The spacecraft the planner can start from: the console's catalogue (data/catalogue.txt, fetched the first time the search is
   used, as the console fetches it), the current element set of the one picked (the console's own source: the cache API, then
   CelesTrak and its mirror, through the shared tle:<n> cache that the console's "Forget" clears), the orbits designed in the
   console's planner (read from gt.custom, never written) and the lunar orbiters of the Moon pages (public/moon/moondata.js,
   loaded as the classic script it is). */
import catalogueUrl from '../../../data/catalogue.txt?url';
import { parseCatalog, type CatalogueEntry } from '../../lib/catalogue/parse';
import { rank } from '../../lib/catalogue/rank';
import { createApiClient, resolveApiBase } from '../../lib/net/api';
import { createBreaker } from '../../lib/net/breaker';
import { fetchLiveTle, type TleCtx, type TleResult } from '../../lib/net/tle-source';
import type { KeplerSet } from '../../lib/mission/types';

/* the network, wired as the console's state/net.ts wires it */
const breaker = createBreaker(() => Date.now());
const base = resolveApiBase({
  VITE_API: import.meta.env.VITE_API as string | undefined,
  VITE_API_BASE: import.meta.env.VITE_API_BASE as string | undefined,
  origin: typeof location !== 'undefined' ? location.origin : ''
});
const api = base ? createApiClient({ base }) : null;
/* ?tle=embedded, as on the console: the element sets shipped with the page, and no request for a current one, of any kind */
const PINNED = typeof location !== 'undefined' && /(?:^|[?&])tle=embedded(?:&|$)/.test(location.search);
function tleCtx(): TleCtx {
  let storage: Storage | null = null;
  try { storage = window.localStorage; } catch { /* blocked: the code works without it */ }
  return { fetch: (url, init) => window.fetch(url, init), now: () => Date.now(), storage, pinned: PINNED, isCustom: false, api, breaker };
}

export interface LunarCraft { key: string; name: string; sets: KeplerSet[]; revised?: string }

class CatalogueStore {
  list = $state<CatalogueEntry[] | null>(null);
  failed = $state(false);
  #loading: Promise<void> | null = null;
  lunar = $state<LunarCraft[] | null>(null);
  lunarFailed = $state(false);
  #lunarLoading: Promise<void> | null = null;

  ensure(): Promise<void> {
    this.#loading ??= fetch(catalogueUrl).then(r => {
      if (!r.ok) throw new Error('catalogue ' + r.status);
      return r.text();
    }).then(t => { this.list = parseCatalog(t); }, () => { this.failed = true; this.#loading = null; });
    return this.#loading;
  }

  /** the entries a query finds, at most `max` */
  find(q: string, max = 40): CatalogueEntry[] {
    const L = this.list;
    if (!L) return [];
    return rank(L, q).slice(0, max).map(i => L[i]!).filter(Boolean);
  }

  /** the current element set of a catalogue spacecraft, or null (then the shipped one is used) */
  async live(satnum: string): Promise<TleResult> {
    try { return await fetchLiveTle(satnum, tleCtx()); } catch { return null; }
  }

  /** the lunar orbiters the Moon pages track (their baked daily element sets) */
  ensureLunar(): Promise<void> {
    const w = window as unknown as { MoonData?: { tracked: { key: string; name: string; revised?: string; sets: number[][] }[] } };
    this.#lunarLoading ??= new Promise<void>((ok, fail) => {
      if (w.MoonData) { ok(); return; }
      const s = document.createElement('script');
      s.src = 'moon/moondata.js';
      s.onload = () => ok();
      s.onerror = () => fail(new Error('moondata'));
      document.head.appendChild(s);
    }).then(() => {
      const md = w.MoonData;
      if (!md) throw new Error('moondata');
      this.lunar = md.tracked.map(c => ({
        key: c.key, name: c.name, revised: c.revised,
        sets: c.sets.map(x => ({ epoch: x[0]!, a: x[1]!, e: x[2]!, i: x[3]!, raan: x[4]!, argp: x[5]!, M: x[6]! }))
      }));
    }, () => { this.lunarFailed = true; this.#lunarLoading = null; });
    return this.#lunarLoading;
  }
}

export const catalogue = new CatalogueStore();
