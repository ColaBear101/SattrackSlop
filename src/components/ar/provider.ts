import { added } from '../../state/added.svelte';
import { app, PINNED } from '../../state/app.svelte';
import { clock } from '../../state/clock.svelte';
import { BODY, getEngine, getOptics, MASK, satellite, sun } from '../../state/engine';
import { live } from '../../state/live.svelte';
import type { CatalogueEntry } from '../../lib/catalogue/parse';
import type { AliasFinder } from '../../lib/catalogue/alias';
import { rank } from '../../lib/catalogue/rank';
import { loadAliases } from '../../lib/data/aliases';
import { sgp4Track } from '../../lib/core/propagator';
import { isCustom } from '../../lib/planner/custom';
import { fetchGroup, type GroupSet } from '../../lib/net/visual';
import type { SatLook, SatSource } from '../../lib/sky/overhead';
import type { SkyProvider } from '../../lib/ar/atlas';
import type { Track } from '../../lib/types';
import { tleEpochMs } from '../../../shared/tle';
import { latStr, lonStr } from '../../lib/observer';
import { here, tzAt, tzLabelAt } from '../../lib/places';
import { ago, compass, hhmmss, hms, mmss, whenLocal, whenZ } from '../../lib/text/fmt';
import { globe } from '../stage/globe-state.svelte';
import faintUrl from '../../assets/sky/stars-faint.bin?url';
import moonUrl from '../../assets/sky/moon-1024.jpg?url';

/* The AR view's provider and the globals it is built with, from bootAR() in legacy/index.html (main@4eadd7a), moved unchanged out of
 * session.svelte.ts: only the AR chunk uses them, so they travel in it (chunk.ts re-exports them) and not in the entry, which a desktop's
 * first screen pays for. Keep what only the view uses here. */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
type Chunk = typeof import('./chunk');

/** What the old file reached for as globals: the two libraries, and the window's own members, each looked up when it is used (a suite
 *  that replaces one of them before the view opens is heard). */
export function globalFor(chunk: Chunk): Any {
  const w = window as Any;
  return {
    get SkyAR() { return chunk.SkyAR; },
    get WMM() { return chunk.WMM; },
    get isSecureContext() { return w.isSecureContext; },
    get DeviceOrientationEvent() { return w.DeviceOrientationEvent; },
    get orientation() { return w.orientation; },
    get screen() { return w.screen; },
    get innerWidth() { return w.innerWidth; },
    get innerHeight() { return w.innerHeight; },
    get devicePixelRatio() { return w.devicePixelRatio; },
    addEventListener: (...a: [string, EventListenerOrEventListenerObject, (boolean | AddEventListenerOptions)?]) => w.addEventListener(...a),
    removeEventListener: (...a: [string, EventListenerOrEventListenerObject, (boolean | EventListenerOptions)?]) => w.removeEventListener(...a)
  };
}

/** The view's goLive is also its own re-sync, called from its 250 ms readout while the clock has drifted from the present: when the window
 *  cannot be opened at the present (an object SGP4 can no longer propagate), say nothing more for a while rather than fail four times a
 *  second under a flashing note. */
const RETRY_AFTER_MS = 5000;

/* ---- what the sky atlas asks the page for (L115-L116) ----
 * The satellites of the drawn sky are run by the page's own engine and optical code, at the page's own observer, each asked for afresh so that
 * a new observer is heard; nothing about any of them is worked out here. */

/** A spacecraft as the atlas asks for one: where it is, and above the horizon how it is lit and how bright. */
function sourceOf(name: string, satnum: string, l1: string, track: Track): SatSource {
  return {
    name, satnum, epochMs: tleEpochMs(l1) ?? NaN,
    at: (ms: number): SatLook | null => {
      const s = getEngine().stateAt(track, ms);
      if (!s) return null;
      const o = s.el >= 0 ? getOptics().opticalAt(track, ms) : null;
      return { az: s.az, el: s.el, rng: s.rng, lit: o ? o.lit : null, mag: o ? o.mag : null };
    }
  };
}
/** The bright satellites the catalogue has, for ?tle=embedded, where nothing is asked of the network: those of CelesTrak's group with a
 *  published brightness or a place in the catalogue. Their sets are drawn only within two weeks of the clock, as any are. In the search
 *  they come first, in this order: "iss" is the station, before the modules that are named as parts of it. */
const BRIGHT = ['25544', '48274', '20580', '59588', '39766', '27424', '05560', '42758', '03669', '29228', '43641', '46265', '31598', '25994', '57800', '41038'];

/** Names of the three best known that neither the catalogue nor SatNOGS's table of other names has. */
const CALLED: Record<string, string[]> = { '25544': ['International Space Station'], '20580': ['Hubble Space Telescope'], '48274': ['Chinese Space Station'] };

/** `moved`: another spacecraft was put on screen from the view. */
function skyProvider(moved: () => void): SkyProvider {
  const opened = new Map<string, { l1: string; s: SatSource | null }>();
  let alias: AliasFinder | null = null;
  let held: GroupSet[] = [], heldAt = 0, own: { a: unknown; s: ReturnType<SkyProvider['own']> } = { a: null, s: null };
  const open = (e: Pick<CatalogueEntry, 'name' | 'satnum' | 'l1' | 'l2' | 'omm'>): SatSource | null => {
    const have = opened.get(e.satnum);
    if (have && have.l1 === e.l1) return have.s;
    const t = sgp4Track(BODY, e, satellite), s = t.ok ? sourceOf(e.name, e.satnum, e.l1, t) : null;
    opened.set(e.satnum, { l1: e.l1, s });
    return s;
  };
  const known = (satnum: string): boolean => getOptics().stdMagOf({ entry: { satnum } }).known;
  /* what the page has of a spacecraft: its own entry, and the group's set where that is the newer of the two (or the only one) */
  const both = (satnum: string): { c: CatalogueEntry | undefined; g: GroupSet | undefined } => {
    const c = app.embedded(satnum) ?? added.find(satnum), g = held.find(h => h.satnum === satnum);
    return { c, g: g && (!c || (tleEpochMs(g.l1) ?? 0) > (tleEpochMs(live.effective(c).l1) ?? 0)) ? g : undefined };
  };
  const entryOf = (satnum: string): CatalogueEntry | GroupSet | undefined => { const { c, g } = both(satnum); return g ?? (c && live.effective(c)); };
  const seek = (ms: number): number => { if (!app.analysis || app.inWindow(ms)) clock.seek(ms); else app.rollWindow(ms); return clock.now(); };
  return {
    stars: () => import('../../scene/sky-data').then(d => d.STAR_DATA),
    figures: () => import('../../scene/sky-data').then(d => d.CONST_JSON),
    faint: () => fetch(faintUrl).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); }),
    moonMap: moonUrl,
    seek, rate: () => clock.rate,
    setRate: r => { clock.setRate(r); clock.setPlaying(true); },
    group: async () => {
      if (PINNED) return { list: BRIGHT.flatMap(n => { const e = app.embedded(n), s = e && open(e); return s ? [s] : []; }), from: 'the console’s snapshot', at: Infinity };
      let storage: Storage | null = null;
      try { storage = window.localStorage; } catch { /* blocked: asked for once a visit */ }
      const g = await fetchGroup({ fetch: (u, i) => window.fetch(u, i), now: () => Date.now(), storage });
      if (!g) return null;
      held = g.sets; heldAt = g.at;
      return { list: g.sets.flatMap(e => { const s = open(e); return s ? [s] : []; }), from: 'CelesTrak', at: g.at };
    },
    source: satnum => { const e = entryOf(satnum); return e ? open(e) : null; },
    find: q => {
      const all = [...app.catalogue, ...added.list], have = new Set(all.map(e => e.satnum));
      for (const g of held) if (!have.has(g.satnum)) all.push(g);
      const by = rank(all, q), more = alias?.(all, q, by);
      const place = (i: number): number => { const n = all[i]!.satnum, k = BRIGHT.indexOf(n); return k >= 0 ? k : BRIGHT.length + (known(n) ? 0 : 1); };
      return [...by, ...(more?.keys() ?? [])].slice(0, 40).sort((a, b) => place(a) - place(b)).map(i => ({ name: all[i]!.name, satnum: all[i]!.satnum, also: more?.get(i) ?? '' }));
    },
    /* the picker's other names (L61), from the same chunk and the same file of the page's own: the first time something is typed */
    names: async () => {
      if (alias) return;
      const [m, d] = await Promise.all([import('../../lib/catalogue/alias'), loadAliases()]);
      alias = m.aliasFinder({ ...d.a, ...Object.fromEntries(Object.entries(CALLED).map(([n, a]) => [n, [...(d.a[n] ?? []), ...a]])) });
    },
    own: () => {
      const D = app.analysis;
      if (!D) return null;
      if (own.a !== D) own = { a: D, s: { ...sourceOf(D.entry.name, D.entry.satnum, D.entry.l1, D.track), custom: isCustom(D.entry), known: known(D.entry.satnum) } };
      return own.s;
    },
    show: async satnum => {
      const { c, g } = both(satnum);
      /* the page's own ways to another spacecraft (state/addset.ts), with the set the sky was drawn from where that is the newest here: its
         chunk may not come where there is no signal, and the catalogue's own is then what there is */
      const m = g || !c ? await import('../../state/addset').catch(e => { if (c) return null; throw e; }) : null;
      const t = clock.now();
      let r = { ok: false, said: '' };
      if (m) r = g ? m.showHeld(g, heldAt) : await m.lookUp(satnum);
      if (c && !r.ok) r = app.select(c) ? { ok: true, said: '' } : { ok: false, said: app.note };
      /* the clock put back where the sky was */
      if (r.ok) { seek(t); moved(); r.said = (app.analysis?.entry.name ?? 'It') + ' is on screen in the console too.'; }
      return r;
    },
    known
  };
}

export function provider(chunk: Chunk) {
  let failedAt = 0, moved = false;
  const D = () => app.analysis;
  /* The window bar's Now moves the window and leaves the rate alone. Under the real sky the rate has to be real time too, and the window is
     solved again only when the present has left it. */
  const goLive = () => {
    const t = Date.now();
    if (t - failedAt < RETRY_AFTER_MS) return;
    clock.setRate(1);
    clock.setPlaying(true);
    if (D() && app.inWindow(t)) clock.seek(t);
    else if (!app.setWindowStart(t)) failedAt = t;
  };
  return {
    now: () => clock.now(),
    live: () => Math.abs(clock.now() - Date.now()) <= 5000,          // the countdown's own test
    running: () => clock.playing && clock.rate === 1,
    goLive,
    site: () => app.site,
    mask: MASK,
    target: () => { const d = D(); return d ? { name: d.entry.name, reentry: !!d.reentry } : null; },
    at: (ms: number) => { const d = D(); return d ? getEngine().stateAt(d.track, ms) : null; },
    inWindow: (ms: number) => app.inWindow(ms),
    windowEnd: () => { const d = D(); return d ? d.end.getTime() : Infinity; },
    pass: (ms: number) => { const d = D(); return d && app.inWindow(ms) ? (d.passes.find(p => p.t1ms >= ms) ?? app.passAfterWindow()) : null; },
    sun: (ms: number) => { const s = sun.subsolar(new Date(ms)), o = app.site; return chunk.SkyAR.sunAzEl(o.lat, o.lon, s.lat, s.lon); },
    fmt: {
      whenZ: (ms: number) => whenZ(new Date(ms)),
      whenLocal: (ms: number) => whenLocal(new Date(ms), tzAt(app.site, ms), tzLabelAt(app.site, ms)),
      local: (ms: number) => hms(new Date(ms + tzAt(app.site, ms) * 3600000)),
      hm: (ms: number) => hms(new Date(ms + tzAt(app.site, ms) * 3600000)).slice(0, 5),
      /* the day there: "30 Dec" */
      day: (ms: number) => { const d = new Date(ms + tzAt(app.site, ms) * 3600000), m = d.getUTCMonth() * 3; return d.getUTCDate() + ' ' + 'JanFebMarAprMayJunJulAugSepOctNovDec'.slice(m, m + 3); },
      zone: (ms: number) => tzLabelAt(app.site, ms),
      tz: (ms: number) => tzAt(app.site, ms),
      hhmmss, mmss, ago, compass, lat: latStr, lon: lonStr
    },
    /* the page's own path to a new observer: the engine, the analysis and the globe follow, and the place is saved like any other. It
       resolves after the (synchronous) change, so the view's declination and its "you are not there" check see the new site. */
    here: () => here().then(place => {
      if (!app.applySite(place, { persist: true, remember: true, where: place.where })) throw new Error('that location did not make sense');
      return place;
    }),
    /* the star catalogue for the drawn sky (L91): the globe's own sky data, a chunk of its own, asked for the first time the view draws a
       sky dark enough for stars with no camera's picture */
    stars: () => import('../../scene/sky-data').then(d => d.STAR_DATA),
    sky: skyProvider(() => { moved = true; }),                    // the atlas (L115): what it asks of the page, and what it may do to it
    onOpen: () => { globe.cancelPick(); globe.cover(true); },
    onClose: () => {
      globe.cover(false);
      if (!moved) return;
      moved = false;
      /* The view is a step in the browser's history, and the address the page wrote for a spacecraft tracked from it is that step's (L116).
         Leaving it brings back the one under it, which still says the spacecraft before: written again once that has happened. */
      if ((history.state as { ar?: unknown } | null)?.ar) window.addEventListener('popstate', () => app.syncUrl(), { once: true });
      else app.syncUrl();
    }
  };
}
