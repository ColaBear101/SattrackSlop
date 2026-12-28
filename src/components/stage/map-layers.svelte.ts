import type { CatalogueEntry } from '../../lib/catalogue/parse';
import type { Analysis, Sample, Track } from '../../lib/types';
import type { CatTint } from './catcolour';
import { sgp4Track } from '../../lib/core/propagator';
import { CATCOL_FAILED } from '../../lib/text/catcolour';
import { BODY, getEngine, satellite } from '../../state/engine';
import { live } from '../../state/live.svelte';
import type { Border } from '../../lib/data/borders';
import { BORDERS_FAILED } from '../../lib/text/view';

/* The catalogue on the flat map (CHANGES-FROM-LEGACY.md, L86), in the map's chunk: where the catalogue's spacecraft are at an instant,
 * and the colours they are drawn in while the Layers panel colours them by class (L76).
 *
 * The positions are the globe's (orbit3d's updateCloud): each entry flown on the same propagator, and propagated again only when the
 * instant has moved a second or more from the one the dots are for. The colours are asked of the colours' own chunk (catcolour.ts) by
 * the map itself, so they are there whether or not a globe was ever drawn (no WebGL, or the map chosen first); the latest choice wins
 * over a slower earlier one, and one that cannot be had leaves the one colour and says so, as the globe's panel does. */

const DEG = 180 / Math.PI;
/** the one colour: the globe's dot at rest, the swatch its key draws (#17A3CC dimmed to 0.55, catcolour.ts seenAs) */
export const ONE_COLOUR = '#3A93A3';

class MapCatalogue {
  /** the colours by class for the latest choice, or null for the one colour (or while they are on their way) */
  tint = $state.raw<CatTint | null>(null);
  /** the note under the choices: what the colouring found, or that it could not be had */
  note = $state('');

  lat = new Float32Array(0);
  lon = new Float32Array(0);
  ok = new Uint8Array(0);
  private tracks: (Track | null)[] = [];
  private builtFor: readonly CatalogueEntry[] | null = null;
  private atMs = NaN;
  private seq = 0;
  private asked = '';

  /** Colour the dots by `mode` ('one' is the old page's one colour). */
  want(mode: string, cat: readonly CatalogueEntry[]): void {
    const key = mode + '|' + cat.length;
    if (key === this.asked) return;
    this.asked = key;
    const s = ++this.seq;
    if (mode === 'one') { this.tint = null; this.note = ''; return; }
    import('./catcolour').then(c => c.tintFor(cat, mode as 'orbit' | 'type' | 'purpose')).then(t => {
      if (s === this.seq) { this.tint = t; this.note = t.note; }
    }, () => {
      if (s === this.seq) { this.tint = null; this.note = CATCOL_FAILED; this.asked = ''; }
    });
  }

  /** Where each entry of `cat` is at `ms`: lat, lon (degrees) and ok, in the catalogue's order. */
  place(cat: readonly CatalogueEntry[], ms: number): void {
    if (this.builtFor !== cat) {
      this.tracks = cat.map(c => { try { const t = sgp4Track(BODY, live.effective(c), satellite); return t.ok ? t : null; } catch { return null; } });
      this.lat = new Float32Array(cat.length); this.lon = new Float32Array(cat.length); this.ok = new Uint8Array(cat.length);
      this.builtFor = cat; this.atMs = NaN;
    }
    if (Math.abs(ms - this.atMs) < 1000) return;              // also false while atMs is NaN
    this.atMs = ms;
    const th = BODY.spin(new Date(ms));
    for (let i = 0; i < this.tracks.length; i++) {
      const t = this.tracks[i];
      let st = null;
      try { st = t ? t.at(ms) : null; } catch { st = null; }
      if (st && isFinite(st.r.x)) {
        const gd = BODY.toGeodetic(st.r, th);
        let lo = gd.longitude * DEG;
        while (lo > 180) lo -= 360;
        while (lo < -180) lo += 360;
        this.lat[i] = gd.latitude * DEG; this.lon[i] = lo; this.ok[i] = 1;
      } else this.ok[i] = 0;
    }
  }
}

export const mapcat = new MapCatalogue();

/* ---- the spacecraft shown with the one on screen (CHANGES-FROM-LEGACY.md, L104) ------------------------------------------------- *
 * Their list is the store in their own chunk (./also-chunk.ts), which the map asks for the first time there is something of it to draw:
 * the page opened on a link with `also=` in it, or the list changed (its event). Each is drawn as the one on screen is, on the trail the
 * Layers panel chose: a marker where it is, ringed in the in-view orange while it is above the mask, and the track behind it, in its own
 * colour. The samples are the engine's (the sub-point and the look from the observer), over the window and the six hours before it, as
 * the one on screen's trail has them, at a minute apart, or a 2,880th of a longer window, so eight of them cost a few milliseconds when
 * the list or the window changes. */

type AlsoChunk = typeof import('./also-chunk');
type AlsoItem = AlsoChunk['also']['items'][number];

/** One of them, as the map draws it: where it is at the instant shown, and its trail (none, the whole window, or a slice about it). */
export interface MapAlsoSat { name: string; colour: string; cur: Sample | null; trail: readonly Sample[] | null; whole: boolean }

const PAD = 6 * 3_600_000, LEAD = 8 * 60_000;

class MapAlso {
  private m = $state.raw<AlsoChunk | null>(null);
  private asked = false;
  private seqs = new Map<string, { key: string; a: Analysis; track: Track | null; periodMs: number; pts: Sample[] }>();

  /** the list (none until its chunk is here) */
  get items(): readonly AlsoItem[] { return this.m ? this.m.also.items : []; }

  /** Fetch their chunk, once. */
  want(): void {
    if (this.asked) return;
    this.asked = true;
    import('./also-chunk').then(m => { this.m = m; }, () => { this.asked = false; });
  }

  private seqOf(it: AlsoItem, a: Analysis) {
    const key = it.entry.l1 + it.entry.l2, had = this.seqs.get(it.satnum);
    if (had && had.key === key && had.a === a) return had;
    let track: Track | null = had && had.key === key ? had.track : null;
    if (!track) { try { const t = sgp4Track(BODY, it.entry, satellite); track = t.ok ? t : null; } catch { track = null; } }
    const no = (track?.raw as { no?: number } | undefined)?.no;
    const pts: Sample[] = [], eng = getEngine();
    if (track) {
      const s = a.start.getTime(), e = s + a.hours * 3_600_000 + LEAD, st = Math.max(60_000, Math.round(a.hours * 3_600_000 / 2880));
      for (let ms = s - PAD; ms <= e; ms += st) { const p = eng.sampleMs(track, ms); if (p) pts.push(p); }
    }
    const got = { key, a, track, periodMs: no && no > 0 ? 2 * Math.PI / no * 60_000 : 5_400_000, pts };   // satrec.no is radians a minute
    this.seqs.set(it.satnum, got);
    return got;
  }

  /** Each at `ms`, with the trail `key` (globe-state's TrailKey) about it, for the analysis on screen. */
  at(items: readonly AlsoItem[], a: Analysis, key: string, ms: number): MapAlsoSat[] {
    for (const n of [...this.seqs.keys()]) if (!items.some(it => it.satnum === n)) this.seqs.delete(n);
    return items.map(it => {
      const q = this.seqOf(it, a);
      let cur: Sample | null = null;
      try { cur = q.track ? getEngine().sampleMs(q.track, ms) : null; } catch { cur = null; }
      let trail: Sample[] | null = null;
      if (key !== 'off') {
        const s = a.start.getTime(), span = key === 'orbit' ? q.periodMs : +key;
        const [lo, hi] = key === 'all' ? [s, s + a.hours * 3_600_000] : [ms - span, ms + LEAD];
        trail = q.pts.filter(p => { const t = p.t.getTime(); return t >= lo && t <= hi; });
      }
      return { name: it.name, colour: it.colour, cur, trail, whole: key === 'all' };
    });
  }
}

export const mapalso = new MapAlso();

/* ---- the borders between countries (CHANGES-FROM-LEGACY.md, L114) ---------------------------------------------------------------- *
 * The 1:110m ones, which end on the coast the map is drawn with, from the borders' own chunk (./borders-chunk.ts), asked for by the map
 * itself, so they are there with no globe. A file that did not come is asked for again the next time the switch is put on. */
class MapBorders {
  lines = $state.raw<readonly Border[] | null>(null);
  /** the words, from the chunk too: under the switch, and in the map's key */
  note = $state(''); key = '';
  private asked = false;

  want(): void {
    if (this.asked) return;
    this.asked = true; this.note = '';
    import('./borders-chunk').then(async m => {
      const lines = await m.loadBorders.coarse();
      this.key = m.BORDERS_KEY; this.note = m.BORDERS_NOTE; this.lines = lines;
    }).catch(() => { this.asked = false; this.note = BORDERS_FAILED; });
  }
}

export const mapborders = new MapBorders();
