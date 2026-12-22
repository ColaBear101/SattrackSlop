import { app } from '../../state/app.svelte';
import { clock } from '../../state/clock.svelte';
import { getEngine, MASK, sun } from '../../state/engine';
import { latStr, lonStr } from '../../lib/observer';
import { here, tzAt, tzLabelAt } from '../../lib/places';
import { compass, hhmmss, hms, mmss, whenLocal, whenZ } from '../../lib/text/fmt';
import { globe } from '../stage/globe-state.svelte';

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

export function provider(chunk: Chunk) {
  let failedAt = 0;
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
      zone: (ms: number) => tzLabelAt(app.site, ms),
      tz: (ms: number) => tzAt(app.site, ms),
      hhmmss, mmss, compass, lat: latStr, lon: lonStr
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
    onOpen: () => { globe.cancelPick(); globe.cover(true); },
    onClose: () => globe.cover(false)
  };
}
