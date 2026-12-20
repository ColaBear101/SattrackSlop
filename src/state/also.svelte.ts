import type { CatalogueEntry } from '../lib/catalogue/parse';
import { ALSO_MAX, alsoColour, readAlso, withAlso } from '../lib/catalogue/also';
import { isCustom } from '../lib/planner/custom';
import { fetchLiveTle } from '../lib/net/tle-source';
import { isNewerSet } from '../../shared/tle';
import { app, PINNED } from './app.svelte';
import { live } from './live.svelte';
import { tleCtx } from './net';

/* The spacecraft shown with the one on screen (CHANGES-FROM-LEGACY.md, L104): up to eight catalogue spacecraft, drawn on the globe and the
 * map beside it, each in a colour of its own. The one on screen is still the one the page analyses (the passes, the readouts, the report,
 * the Doppler panel); the others are only drawn.
 *
 * A chunk of its own (components/stage/also-chunk.ts), with the dialog that changes the list (components/shell/AlsoPanel.svelte) and the
 * globe's part of it (components/stage/AlsoGlobe.svelte); the map draws them from it too: none of it is in the entry. The list is the
 * address's `also=` (lib/catalogue/also.ts), read as this module is first evaluated and written back at each change, so a link opens on
 * the same spacecraft; nothing is stored.
 *
 * Each is flown on its newest element set, as the one on screen is: the embedded catalogue is a snapshot months old, and a set that old
 * puts a low orbit thousands of kilometres from where it is. So each is asked for once as it is added, or as the page opens on a link to
 * it, the way the one on screen is (state/live.svelte.ts: the page's cache API first, then CelesTrak's OMM, then its lines, one request
 * at a time), and a newer set is taken with live.take, where the one on screen would find it too. Never under the assignment snapshot
 * (`?tle=embedded`), which asks nobody for anything. */

/** the event the list's changes are announced by, on the window */
export const ALSO_EVENT = 'gt-also';

export interface AlsoItem {
  satnum: string;
  name: string;
  /** its colour, by its place in the list */
  colour: string;
  /** the entry it is flown on: the catalogue's record with a newer set's lines if one was taken */
  entry: CatalogueEntry;
}

class Also {
  /** the dialog that changes the list is open (components/shell/AlsoPanel.svelte) */
  open = $state(false);
  /** the NORAD numbers, in the order they were added; the colours follow it */
  list = $state.raw<string[]>(readAlso(location.search));

  /** What is drawn: each catalogue spacecraft of the list but the one on screen, with the set it is flown on. */
  items = $derived.by<AlsoItem[]>(() => {
    void app.catalogue; void app.rev;           // the catalogue arriving; another spacecraft on screen
    const on = this.onScreen();
    const out: AlsoItem[] = [];
    this.list.forEach((n, i) => {
      const e = n === on ? undefined : app.embedded(n);
      if (e) out.push({ satnum: n, name: e.name, colour: alsoColour(i), entry: live.effective(e) });
    });
    return out;
  });

  /** the catalogue number on screen, or null (an orbit of the reader's own is nobody's number) */
  onScreen(): string | null {
    const e = app.entry;
    return e && !isCustom(e) ? e.satnum : null;
  }

  has(n: string): boolean { return this.list.includes(n); }
  get full(): boolean { return this.list.length >= ALSO_MAX; }

  add(n: string): void {
    if (this.has(n) || this.full || !app.embedded(n)) return;
    this.set([...this.list, n]);
    void this.fresh();
  }
  drop(n: string): void { if (this.has(n)) this.set(this.list.filter(x => x !== n)); }
  clear(): void { this.set([]); }

  /** Put `n` on screen; the spacecraft that was there takes its place in the list (and its colour). False when SGP4 refuses it here. */
  swap(n: string): boolean {
    const e = app.embedded(n), was = this.onScreen();
    if (!e || !app.select(e)) return false;
    this.set(was && was !== n && !this.list.includes(was) ? this.list.map(x => (x === n ? was : x)) : this.list.filter(x => x !== n));
    return true;
  }

  private set(list: string[]): void {
    this.list = list;
    const q = withAlso(location.search, list);
    const url = location.pathname + (q ? '?' + q : '') + location.hash;
    if (url !== location.pathname + location.search + location.hash) history.replaceState(history.state, '', url);   // the AR view's entry lives in the state
    /* the map asks for this chunk the first time there is something of it to draw (components/stage/MapView.svelte) */
    dispatchEvent(new Event(ALSO_EVENT));
  }

  /* ---- the newest element set of each --------------------------------------------------------------------------------------------- */
  /** when each may be asked again after an answer that gave nothing newer: five minutes, live's own retry (TLE_RETRY) */
  private asked = new Map<string, number>();
  private busy = false;

  /** Ask for a newer set for each one that is due (live's record of it, or a failure five minutes old), one request at a time. */
  async fresh(): Promise<void> {
    if (PINNED || this.busy) return;
    this.busy = true;
    try {
      for (let k = 0; k < this.list.length; k++) {
        const n = this.list[k]!, now = Date.now();
        const due = live.nextOf(n);
        if (n === this.onScreen() || (due !== undefined && now < due) || now < (this.asked.get(n) ?? 0)) continue;   // the one on screen is live's
        this.asked.set(n, now + 5 * 60_000);
        const e = app.embedded(n);
        if (!e) continue;
        const got = await fetchLiveTle(n, tleCtx({ pinned: false, isCustom: false }));
        if (!got || 'gone' in got || !this.has(n) || n === this.onScreen()) continue;
        const held = live.effective(e);
        /* only ever forward, as for the one on screen: a mirror may serve a set older than the one held */
        if (!isNewerSet(got, held)) continue;
        live.take(n, got.omm ? { l1: got.l1, l2: got.l2, src: got.src, at: got.at, omm: got.omm } : { l1: got.l1, l2: got.l2, src: got.src, at: got.at },
          { src: got.src, at: got.at, updated: true }, got.at);
      }
    } finally { this.busy = false; }
  }
}

export const also = new Also();

/* the page opened on a link with others in it: their sets are asked for once the catalogue is in, and checked again as the one on screen
   is (a set is three hours good before it is asked for again) */
void app.ready.then(() => also.fresh());
setInterval(() => { if (also.list.length) void also.fresh(); }, 10 * 60_000);
