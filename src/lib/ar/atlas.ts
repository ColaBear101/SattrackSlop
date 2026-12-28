/* The sky atlas of the AR view (CHANGES-FROM-LEGACY.md, L115-L117): the stars with their names, the constellations, the planets, the Milky
 * Way, every bright satellite, and what a reader does with them: tap one, look one up, line the phone up on one, move the time, turn the
 * screen red.
 *
 * arview.ts (the old page's controller, moved verbatim) owns the pose, the camera, the frame and the readout, and is left owning them. It
 * asks for this file, a chunk of its own, when the view opens, hands it a host (below), and calls it at the marked places: `begin` before the
 * sky is painted, `under` once it is and before the horizon and the pass, `over` after the spacecraft, `tap` when a finger comes up where it
 * went down, `layout` when it measures, `tick` with the readout, `escape`. Should the chunk not come, the view is the view it was.
 *
 * What it draws is a function of the pose, the clock, the observer and the reader's choices, never of the time of day on the wall, so that
 * a still phone shows a still sky. Its choices are kept in one record (`gt.arsky`), written when the reader makes one and not before.
 *
 * No DOM at load, no globals: the markup is ArRoot.svelte's, found by id when it is made. */
import { azElOf, fromEnu, sepDeg, skyFrame, toEnu, type SkyFrame, type V3 } from '../sky/frame';
import { constellationAt, constellations, deepAlso, deepSky, deepTitle, designation, figures, milkyWay, showerAt, showerOn, showerPeak, showers, starRows, starShort, starTitle,
  type Figure, type StarRow } from '../sky/names';
import { AU_KM, C_KMS, planetsAt, type PlanetNow } from '../sky/planets';
import { jupiterMoons } from '../sky/jupiter';
import { H0, moonH0, nextSpan, type Span } from '../sky/rise';
import { matches, plain, things, type Kind, type Thing } from '../sky/find';
import { brightPasses, darkSpans, FRESH_MS, nextLight, Overhead, type BrightPass, type Lit, type SatNow, type SatSource } from '../sky/overhead';
import * as draw from '../sky/paint';
import type { MoonState } from '../core/moon';
import { moonState } from '../core/moon';
import type { moonTopo as MoonTopo, paintMoon as PaintMoon, starsShow as StarsShow } from './skypaint';
import * as say from '../text/arsky';

type Label = (text: string, x: number, y: number, o?: Record<string, unknown>) => void;
interface Pt { x: number; y: number; front: boolean }
interface Rect { x: number; y: number; w: number; h: number }
interface AzEl { az: number; el: number }

/** What the page gives the atlas (components/ar/provider.ts `sky`). */
export interface SkyProvider {
  stars(): Promise<string>;
  figures(): Promise<string>;
  faint(): Promise<ArrayBuffer>;
  moonMap: string;
  /** the clock: to an instant, as near as the page can run (it returns where it is), and how fast */
  seek(ms: number): number;
  rate(): number;
  setRate(r: number): void;
  /** the bright satellites, opened, and when their sets were had; null when they could not be */
  group(): Promise<{ list: SatSource[]; from: string; at: number } | null>;
  /** any spacecraft the page knows, by its number, and by a name typed */
  source(satnum: string): SatSource | null;
  find(q: string): { name: string; satnum: string; /** the other name it was found by, said */ also: string }[];
  /** fetch those other names */
  names(): Promise<void>;
  /** the spacecraft on screen in the console */
  own(): (SatSource & { custom: boolean; known: boolean }) | null;
  /** put another on screen there, keeping the time */
  show(satnum: string): Promise<{ ok: boolean; said: string }>;
  known(satnum: string): boolean;
}
export interface Host {
  /** skypaint.ts's, handed over: it is in the view's own chunk, and an import of it from here would cut that in two */
  moonTopo: typeof MoonTopo; paintMoon: typeof PaintMoon; starsShow: typeof StarsShow;
  root: HTMLElement;
  P: { now(): number; live(): boolean; site(): { lat: number; lon: number; name: string }; sun(ms: number): AzEl | null; at(ms: number): (AzEl & { rng: number }) | null;
    target(): { name: string } | null; pass(ms: number): { t0ms: number; t1ms: number } | null; sky: SkyProvider;
    fmt: { hm(ms: number): string; local(ms: number): string; day(ms: number): string; tz(ms: number): number; zone(ms: number): string; mmss(s: number): string; compass(az: number): string; whenZ(ms: number): string; hhmmss(ms: number): string; ago(ms: number): string } };
  S: { enu(az: number, el: number): V3; azEl(v: readonly number[]): AzEl; wrap180(a: number): number };
  readonly cam: { fwd: number[]; right: number[]; up: number[] } | null;
  readonly view: AzEl | null;
  readonly W: number; readonly H: number; readonly F: number;
  /** the focal length the camera's own lens would have: F over this is how far the view is zoomed in */
  readonly F1: number;
  readonly dpr: number;
  readonly safe: { left: number; right: number; top: number; bottom: number };
  readonly pal: Record<string, string>;
  readonly state: string;
  /** turned by hand on a desktop; the camera's picture is what is seen; a camera there is to show or hide */
  readonly look: boolean; readonly picture: boolean; readonly hasCamera: boolean;
  readonly finding: boolean;
  project(v: readonly number[]): Pt;
  inSafe(q: Pt): boolean;
  keepOut(r: Rect): void;
  turn(deg: number): void;
  zoomTo(z: number): void;
  readonly zoom: number;
  /** hold the view on a direction, whatever the phone does; null lets it go */
  hold(v: AzEl | null): void;
  /** move there from the pose the view has now, rather than jump */
  swing(): void;
  readonly held: boolean;
  showCamera(on: boolean): void;
  unfollow(): void;
  readout(): void;
  repaint(): void;
  shutAlign(): void;
  point(v: V3, name: string, lines: string[], colour: string, label: Label): void;
}
type Ctx = CanvasRenderingContext2D;

export const SKY_KEY = 'gt.arsky';
const LAYERS = ['stars', 'lines', 'milky', 'deep', 'meteors', 'sats', 'grid', 'day'] as const;
type Layer = typeof LAYERS[number];
const DEFAULT: Record<Layer, boolean> = { stars: true, lines: true, milky: true, deep: true, meteors: true, sats: true, grid: true, day: false };
const RAD = Math.PI / 180, DEG = 180 / Math.PI, DAY = 86400000;
/** a group of element sets is asked for again when it is three hours old, and never within ten minutes of the last time */
const SATS_OLD = 3 * 3600000, SATS_REST = 600000;
/** a picture or a table that did not come is asked for again after half a minute */
const AGAIN = 30000;
const clamp = (lo: number, hi: number, v: number): number => Math.max(lo, Math.min(hi, v));
const PICK = '#FFFFFF';
/** the figures' lines, their names, the deep sky, the meteors and the satellites: by the night's red glass (ArRoot.svelte) only what has red in
 *  it is seen */
const DAYTONE = { line: '#8FB0DC', con: '157,184,222', deep: '#8FD8C6', meteor: '#D9C2FF', sat: '#CFF3DE' };
const NIGHTTONE: typeof DAYTONE = { line: '#FFC9BC', con: '255,208,196', deep: '#FFCDB4', meteor: '#FFC4D0', sat: '#FFE6DA' };
const TAP_PX = 30;
/** zoomed in this far the Milky Way has faded out: the view is inside one patch of it */
const MILKY_ENDS = 16.8;

interface Sel { key: string; kind: Kind; title: string; pass?: BrightPass }

export function makeAtlas(h: Host) {
  const { P, S, root, moonTopo, paintMoon, starsShow } = h, K = P.sky;
  const $ = <T extends HTMLElement = HTMLElement>(id: string): T => {
    const e = root.querySelector<T>('#ar-' + id);
    if (!e) throw new Error('no #ar-' + id);
    return e;
  };
  const E = {
    rail: $('rail'), find: $('find'), time: $('time'), layers: $('layers'), night: $('night'), cam: $('cam'),
    findbox: $('findbox'), q: $<HTMLInputElement>('q'), findclose: $('findclose'), findlist: $('findlist'),
    card: $('card'), name: $('cardname'), kind: $('cardkind'), rows: $('cardrows'), note: $('cardnote'),
    go: $('cardgo'), zoom: $('cardzoom'), track: $<HTMLButtonElement>('cardtrack'), when: $('cardwhen'), close: $('cardclose'),
    timebox: $('timebox'), timesaid: $('timesaid'), slide: $<HTMLInputElement>('timeslide'), speed: $('speed'),
    layerbox: $('layerbox'), satsaid: $('satsaid'), red: $('red')
  };
  const text = (e: Element, t: string): void => { if (e.textContent !== t) e.textContent = t; };
  const show = (e: HTMLElement, on: boolean): void => { if (e.hidden === on) e.hidden = !on; };

  /* ---- the tables, as they come ---- */
  let rows: StarRow[] = [], figs: Figure[] = [], all: Thing[] = [], faint: Float32Array | null = null, faintAsked = -Infinity, tablesAsked = false;
  const byName: StarRow[] = [];
  function tables(): void {
    if (tablesAsked) return;
    tablesAsked = true;
    K.stars().then(s => {
      rows = starRows(s); all = things(rows);
      byName.push(...rows.filter(r => starShort(r)).sort((a, b) => a.mag - b.mag));
      if (panel === 'find') list();
    }, () => { tablesAsked = false; });
    K.figures().then(s => { figs = figures(s); }, () => { /* no figures: the stars alone */ });
  }
  /** the bright satellites, one request for them all, the first time there is a dark sky to see them in or the reader asks about them */
  function askSats(): void {
    if (satsState !== 'no') return;
    satsState = 'asked';
    K.group().then(g => {
      if (g) { sats = new Overhead(g.list); satsFrom = g.from; satsAt = g.at; }
      satsState = sats ? 'in' : 'none'; answered = Date.now();            // no answer to a later request: those here are kept
      if (panel === 'find') list();
    }, () => { satsState = sats ? 'in' : 'none'; answered = Date.now(); });
  }
  /** those here are old, or there was no answer: asked for again when they are next wanted, but not at once */
  function rearm(): void {
    if ((satsState === 'none' || satsState === 'in' && Date.now() - satsAt > SATS_OLD) && Date.now() - answered > SATS_REST) satsState = 'no';
  }
  /* the Moon's face, for a view zoomed in on it */
  let face: { map: draw.MoonMap; cv: HTMLCanvasElement; ctx: CanvasRenderingContext2D; img: ImageData; /** what it was last drawn for */ of: number[] } | null = null, faceAsked = -Infinity;
  function moonPicture(): void {
    if (Date.now() - faceAsked < AGAIN) return;
    faceAsked = Date.now();
    const im = new Image();
    im.onload = () => {
      try {
        const doc = root.ownerDocument, src = doc.createElement('canvas');
        src.width = im.naturalWidth; src.height = im.naturalHeight;
        const g = src.getContext('2d', { willReadFrequently: true })!;
        g.drawImage(im, 0, 0);
        const cv = doc.createElement('canvas'); cv.width = cv.height = 256;
        const ctx = cv.getContext('2d')!;
        face = { map: { w: src.width, h: src.height, d: g.getImageData(0, 0, src.width, src.height).data }, cv, ctx, img: ctx.createImageData(256, 256), of: [] };
      } catch { /* the plain disc */ }
    };
    im.src = K.moonMap;
  }

  /* ---- the reader's choices ---- */
  const on: Record<Layer, boolean> = { ...DEFAULT };
  let night = false, tone = DAYTONE;
  try {
    const r = JSON.parse(localStorage.getItem(SKY_KEY) ?? '{}') as Record<string, unknown>;
    for (const k of LAYERS) if (typeof r[k] === 'boolean') on[k] = r[k] as boolean;
    night = r.night === true;
  } catch { /* nothing kept, or not ours to read */ }
  function keep(): void {
    const r: Record<string, boolean> = {};
    for (const k of LAYERS) if (on[k] !== DEFAULT[k]) r[k] = on[k];
    if (night) r.night = true;
    try { if (Object.keys(r).length) localStorage.setItem(SKY_KEY, JSON.stringify(r)); else localStorage.removeItem(SKY_KEY); } catch { /* for this visit */ }
  }
  function paintNight(): void {
    tone = night ? NIGHTTONE : DAYTONE;
    root.toggleAttribute('data-night', night);
    show(E.red, night);
    E.night.setAttribute('aria-pressed', String(night));
    h.repaint();
  }

  /* ---- the sky at this instant ---- */
  let f: SkyFrame = skyFrame(P.now(), P.site().lat, P.site().lon), ms = f.ms;
  let sun: AzEl | null = null, sunV: V3 = [0, 0, -1], shown = 0, dark = 0, gain = 1;
  let planets: PlanetNow[] = [], planetsMs = NaN;
  let moon: MoonState | null = null, moonMs = NaN, moonAt: { v: number[]; el: number; radiusDeg: number } | null = null;
  let sats: Overhead | null = null, satsFrom = '', satsState: 'no' | 'asked' | 'in' | 'none' = 'no', answered = 0, satsAt = 0, up: SatNow[] = [];
  let last = { stars: 0, figures: 0, sats: 0, planets: [] as { id: string; x: number; y: number }[], moon: null as null | { x: number; y: number; r: number }, sel: null as null | { x: number; y: number; on: boolean } };

  /** The instant's own arithmetic, before anything is painted. */
  function begin(): void {
    ms = P.now();
    const o = P.site();
    f = skyFrame(ms, o.lat, o.lon);
    sun = P.sun(ms);
    sunV = sun ? S.enu(sun.az, sun.el) : [0, 0, -1];
    const el = sun ? sun.el : -90;
    gain = Math.max(1, h.F / h.F1);
    /* by day there is no starlight to draw, until the reader asks for it ("By day too") */
    shown = on.day ? 1 : starsShow(el);
    dark = on.day ? 1 : 1 - draw.smooth(-6, 0, el);
    if (place !== o.lat + ',' + o.lon) {                          // another observer: everything seen from the old one goes
      place = o.lat + ',' + o.lon; planetsMs = NaN; facts = null; path.key = ''; marked.p = null; passRun = null; passFor = ''; passes = [];
      if (sel?.pass) sel = { ...sel, pass: undefined };
      if (sats) sats = new Overhead(sats.list);
      single = new Overhead([]);
    }
    if (!(Math.abs(planetsMs - ms) < 60000)) { planets = planetsAt(f); planetsMs = ms; }
    if (!(Math.abs(moonMs - ms) < 1000)) { moon = moonState(new Date(ms)); moonMs = ms; }
    moonAt = moon && moonTopo(moon.eci, ms, o.lat, o.lon);
    if (on.sats && dark > 0.05) askSats();
    const own = K.own();
    up = sats && (on.sats || sel?.kind === 'satellite') ? sats.up(ms).filter(n => !own || n.s.satnum !== own.satnum) : [];
    if (gain > 2.2 && !faint && shown > 0.05 && Date.now() - faintAsked > AGAIN) { faintAsked = Date.now(); K.faint().then(b => { faint = draw.readFaint(b); }, () => { /* the bright ones alone */ }); }
    if (passRun) search24();
    if (h.held || (h.look && centred)) follow();
  }
  let place = '';
  /** what the Milky Way adds to the air along an ENU direction, 0 to 1 (skypaint.ts paintAir asks for each of its cells) */
  function milky(v: readonly number[]): number {
    const j = fromEnu(f, v);
    return milkyWay(j[0], j[1], j[2]) * shown * draw.air(v[2]!) * clamp(0, 1, (MILKY_ENDS - gain) / 12);
  }
  const milkyOn = (): boolean => on.milky && !on.day && shown > 0.02 && gain < MILKY_ENDS;

  /* ---- where a thing is ---- */
  const planet = (key: string): PlanetNow | undefined => planets.find(p => 'p:' + p.id === key);
  const starOf = (key: string): StarRow | undefined => rows[+key.slice(2)];
  const deepOf = (key: string) => deepSky.find(d => 'd:' + d.id === key);
  const showerOf = (key: string) => showers.find(s => 'm:' + s.code === key);
  const conOf = (key: string) => figs.find(g => 'c:' + g.key === key);
  const srcOf = (key: string): SatSource | null => (key === 'own' ? K.own() : sats?.list.find(s => 'k:' + s.satnum === key) ?? K.source(key.slice(2)));
  let single = new Overhead([]);
  /** the console's own is where the console draws it, however old its set */
  function satNow(key: string): SatNow | null { const s = srcOf(key); return s && single.one(s, ms, key === 'own'); }
  /** a thing's direction now, a unit ENU vector */
  function dirOf(s: Sel): V3 | null {
    switch (s.kind) {
      case 'sun': return sunV;
      case 'moon': return moonAt ? moonAt.v as V3 : null;
      case 'planet': { const p = planet(s.key); return p ? toEnu(f, p.v) : null; }
      case 'star': { const r = starOf(s.key); return r ? toEnu(f, r.v) : null; }
      case 'constellation': { const c = conOf(s.key); return c ? toEnu(f, c.at) : null; }
      case 'deep': { const d = deepOf(s.key); return d ? toEnu(f, d.v) : null; }
      case 'shower': { const d = showerOf(s.key); return d ? toEnu(f, showerAt(d, ms)) : null; }
      case 'satellite': return satNow(s.key)?.v ?? null;
    }
  }
  /** its height at another time */
  function heightOf(s: Sel): ((t: number) => number) | null {
    const o = P.site();
    if (s.kind === 'sun') return t => P.sun(t)?.el ?? -90;
    if (s.kind === 'moon') return t => moonTopo(moonState(new Date(t)).eci, t, o.lat, o.lon).el;
    if (s.kind === 'satellite') { const src = srcOf(s.key); return src && (t => src.at(t)?.el ?? -90); }
    let v: V3 | undefined;
    if (s.kind === 'planet') {
      /* the planet moves among the stars while the sky turns: its place now and in a day, and the line between */
      const a = planet(s.key), b = planetsAt(skyFrame(ms + DAY, o.lat, o.lon)).find(p => p.id === a?.id);
      if (!a || !b) return null;
      const t0 = ms;
      return t => { const k = (t - t0) / DAY; return azElOf(toEnu(skyFrame(t, o.lat, o.lon), [a.v[0] + (b.v[0] - a.v[0]) * k, a.v[1] + (b.v[1] - a.v[1]) * k, a.v[2] + (b.v[2] - a.v[2]) * k])).el; };
    }
    if (s.kind === 'star') v = starOf(s.key)?.v;
    if (s.kind === 'constellation') v = conOf(s.key)?.at;
    if (s.kind === 'deep') v = deepOf(s.key)?.v;
    if (s.kind === 'shower') { const d = showerOf(s.key); v = d && showerAt(d, ms); }
    const at = v;
    return at ? t => azElOf(toEnu(skyFrame(t, o.lat, o.lon), at)).el : null;
  }

  /* ---- drawing: under the horizon, the pass and the spacecraft ---- */
  const viewNow = (): draw.View => ({ W: h.W, H: h.H, F: h.F, fwd: h.cam!.fwd, project: h.project });
  const seen = (q: Pt, m = 0): boolean => q.front && q.x > -m && q.y > -m && q.x < h.W + m && q.y < h.H + m;
  function under(ctx: Ctx, label: Label): void {
    const w = viewNow(), fwd = h.cam!.fwd;
    last = { stars: 0, figures: 0, sats: 0, planets: [], moon: null, sel: null };
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const lineShow = shown * clamp(0, 1, 1.25 - gain / 14);
    if (on.lines && lineShow > 0.05) for (const g of figs) {
      const at = toEnu(f, g.at), off = sepDeg(at, fwd);
      if (off > 78) continue;
      const near = draw.smooth(62, 14, off), chosen = sel?.key === 'c:' + g.key;
      const pts = g.lines.map(l => { const o: V3[] = []; for (let i = 0; i < l.length; i += 3) o.push(toEnu(f, [l[i]!, l[i + 1]!, l[i + 2]!])); return o; });
      if (draw.figure(ctx, w, pts, chosen ? PICK : tone.line, lineShow * (chosen ? 0.9 : 0.2 + 0.42 * near))) last.figures++;
      if (at[2] > 0.02 && gain < 3.5) {
        const q = h.project(at), a = lineShow * (0.35 + 0.65 * near);
        if (h.inSafe(q) && a > 0.5) label(g.name, q.x, q.y, { pri: 14 + off / 90, color: 'rgba(' + tone.con + ',' + a.toFixed(2) + ')', align: 'center' });
      }
    }
    if (on.stars && shown > 0.02) stars(ctx, w, label);
    if (on.deep && shown > 0.4) for (const d of deepSky) {
      const lim = 5.2 + 2.6 * Math.log10(gain) + (sel?.key === 'd:' + d.id ? 99 : 0);
      if ((d.mag ?? 8) > lim) continue;
      const v = toEnu(f, d.v);
      if (v[2] < 0.03) continue;
      const q = h.project(v);
      if (!seen(q, 20)) continue;
      const r = Math.min(h.H, h.F * Math.tan(d.maj / 120 * RAD));
      /* its long axis, `pa` from the pole towards the east: east is to the left of north on the sky, seen from under it */
      const along = d.pa === null ? null : towards(v, toEnu(f, axis(d.v, d.pa)));
      draw.deep(ctx, q, r, d.min / d.maj, along, 0.75 * shown * draw.air(v[2]), tone.deep);
      if (h.inSafe(q) && sel?.key !== 'd:' + d.id && (gain > 1.6 || (d.mag ?? 8) < 4.6)) label(deepTitle(d), q.x + Math.min(r, 40), q.y, { pri: 17 + (d.mag ?? 8) / 10, color: tone.deep });
    }
    if (on.meteors && shown > 0.4) for (const s of showers) if (showerOn(s, ms)) {
      const v = toEnu(f, showerAt(s, ms)), q = h.project(v);
      if (v[2] < 0 || !seen(q, 20)) continue;
      draw.radiant(ctx, q, 0.85 * shown, tone.meteor);
      if (h.inSafe(q) && sel?.key !== 'm:' + s.code) label(s.name, q.x + 10, q.y, { pri: 13, color: tone.meteor });
    }
    drawPlanets(ctx, label);
    drawMoon(ctx, label);
    ctx.restore();
    ctx.globalAlpha = 1;
  }
  function stars(ctx: Ctx, w: draw.View, label: Label): void {
    const m = f.m, b = f.b;
    let n = 0;
    /* most of them are not on the glass: the cosine of the way from its middle to a corner, and a little over, puts them by first */
    const j = fromEnu(f, w.fwd), edge = Math.cos(Math.atan((Math.hypot(h.W, h.H) / 2 + 8) / h.F) + 2e-4);
    const one = (x: number, y: number, z: number, mag: number, bv: number): Pt | null => {
      if (x * j[0] + y * j[1] + z * j[2] < edge) return null;
      const U = m[6]! * x + m[7]! * y + m[8]! * z + b[2];
      if (U < -0.01) return null;
      const v = [m[0]! * x + m[1]! * y + m[2]! * z + b[0], m[3]! * x + m[4]! * y + m[5]! * z + b[1], U];
      const q = h.project(v);
      if (!seen(q, 4)) return null;
      draw.star(ctx, q, mag, bv, shown * draw.air(U), gain);
      n++;
      return q;
    };
    for (const r of rows) one(r.v[0], r.v[1], r.v[2], r.mag, r.bv);
    if (faint && gain > 2) for (let i = 0; i < faint.length; i += 5) {
      if (faint[i + 3]! > 5.6 + 2.5 * Math.log10(gain / 1.6)) break;     // brightest first
      one(faint[i]!, faint[i + 1]!, faint[i + 2]!, faint[i + 3]!, faint[i + 4]!);
    }
    ctx.globalAlpha = 1;
    last.stars = n;
    /* the names: the brightest there is room for, more as the lens narrows */
    const lim = 2.15 + 4 * Math.log10(gain), room = gain > 2 ? 22 : 14;
    let k = 0;
    for (const r of byName) {
      if (r.mag > lim || k >= room) break;
      if ((!r.name && gain < 1.8) || sel?.key === 's:' + r.i) continue;       // the chosen one has its name from `selection`
      const v = toEnu(f, r.v);
      if (v[2] < 0.03) continue;
      const q = h.project(v);
      if (!h.inSafe(q)) continue;
      label(starShort(r), q.x, q.y, { pri: 12 + r.mag / 10, color: h.pal.ink2, gap: 7 }); k++;
    }
  }
  /** a direction a little way from `v` at the position angle `pa` */
  function axis(v: V3, pa: number): V3 {
    const n = Math.hypot(v[0], v[1]) || 1, e: V3 = [-v[1] / n, v[0] / n, 0], no: V3 = [-v[2] * v[0] / n, -v[2] * v[1] / n, n], c = Math.cos(pa * RAD) * 0.01, s = Math.sin(pa * RAD) * 0.01;
    const o: V3 = [v[0] + no[0] * c + e[0] * s, v[1] + no[1] * c + e[1] * s, v[2] + no[2] * c + e[2] * s], k = Math.hypot(o[0], o[1], o[2]);
    return [o[0] / k, o[1] / k, o[2] / k];
  }
  /** the way on the screen from a direction towards another, radians, y down */
  function towards(v: readonly number[], to: readonly number[]): number {
    const c = v[0]! * to[0]! + v[1]! * to[1]! + v[2]! * to[2]!;
    const t = [to[0]! - c * v[0]!, to[1]! - c * v[1]!, to[2]! - c * v[2]!], n = Math.hypot(t[0]!, t[1]!, t[2]!) || 1, e = 1e-4 / n;
    const a = h.project(v), b = h.project([v[0]! + t[0]! * e, v[1]! + t[1]! * e, v[2]! + t[2]! * e]);
    return Math.atan2(b.y - a.y, b.x - a.x);
  }
  function drawPlanets(ctx: Ctx, label: Label): void {
    for (const p of [...planets].sort((a, b) => b.mag - a.mag)) {
      const chosen = sel?.key === 'p:' + p.id;
      if (!chosen && (shown < 0.1 || (p.mag > 6 && gain < 2))) continue;
      const v = toEnu(f, p.v);
      if (v[2] < -0.005 && !chosen) continue;
      const q = h.project(v);
      if (!seen(q, 60)) continue;
      const r = h.F * Math.tan(p.arcsec / 7200 * RAD), look = draw.PLANET_LOOK[p.id]!;
      ctx.globalAlpha = 1;
      if (r > 3) {
        const pole = towards(v, turn(p.pole)), open = Math.sin(p.tilt * RAD);
        if (p.id === 'saturn') draw.rings(ctx, q, r, pole, open, false);
        draw.disc(ctx, q, r, p.lit, towards(v, sunV), look.c, look.dark);
        if (p.id === 'jupiter') {
          draw.belts(ctx, q, r, pole, open);
          for (const m of jupiterMoons(f.T, p.tilt)) {
            if (m.near < 0 && Math.hypot(m.west, m.north) < 1) continue;         // behind it
            /* north is along the pole, and west is a quarter turn from it, clockwise as the sky is seen from inside */
            const x = q.x + r * (m.north * Math.cos(pole) + m.west * Math.cos(pole + Math.PI / 2)), y = q.y + r * (m.north * Math.sin(pole) + m.west * Math.sin(pole + Math.PI / 2));
            ctx.beginPath(); ctx.arc(x, y, Math.max(1.6, r * 0.035), 0, 2 * Math.PI); ctx.fillStyle = '#FFF6E4'; ctx.fill();
            if (r > 9 && h.inSafe({ x, y, front: true })) label(m.name, x, y, { pri: 15, color: h.pal.ink2, gap: 7 });
          }
        }
        if (p.id === 'saturn') draw.rings(ctx, q, r, pole, open, true);
      } else {
        const s = clamp(2.4, 5, 3.6 - 0.5 * p.mag);
        ctx.beginPath(); ctx.arc(q.x, q.y, s + 1.6, 0, 2 * Math.PI); ctx.fillStyle = 'rgba(5,9,12,.55)'; ctx.fill();
        ctx.beginPath(); ctx.arc(q.x, q.y, s, 0, 2 * Math.PI); ctx.fillStyle = look.c; ctx.fill();
      }
      last.planets.push({ id: p.id, x: q.x, y: q.y });
      if (h.inSafe(q)) label(p.name, q.x + (p.id === 'saturn' ? 2.2 : 1) * r, q.y, { pri: 10, color: night ? h.pal.ink2 : look.c, w: 600 });
    }
  }
  const turn = (v: V3): V3 => { const e = toEnu(f, v); return [e[0] - f.b[0], e[1] - f.b[1], e[2] - f.b[2]]; };
  function drawMoon(ctx: Ctx, label: Label): void {
    if (!moon || !moonAt || moonAt.el < -1) return;
    const v = moonAt.v as V3, q = h.project(v), r = h.F * Math.tan(moonAt.radiusDeg * RAD);
    if (!seen(q, r + 40)) return;
    last.moon = { x: q.x, y: q.y, r: Math.max(6, r) };
    if (r > 15) {
      moonPicture();
      if (face) {
        const d = f.d, enu = (p: readonly number[]): V3 => [d[0]! * p[0]! + d[1]! * p[1]! + d[2]! * p[2]!, d[3]! * p[0]! + d[4]! * p[1]! + d[5]! * p[2]!, d[6]! * p[0]! + d[7]! * p[1]! + d[8]! * p[2]!];
        const c = h.cam!, sq = (a: readonly number[]): V3 => { const k = a[0]! * v[0] + a[1]! * v[1] + a[2]! * v[2], t: V3 = [a[0]! - k * v[0], a[1]! - k * v[1], a[2]! - k * v[2]], n = Math.hypot(...t) || 1; return [t[0] / n, t[1] / n, t[2] / n]; };
        const upv = sq(c.up), right: V3 = [v[1] * upv[2] - v[2] * upv[1], v[2] * upv[0] - v[0] * upv[2], v[0] * upv[1] - v[1] * upv[0]];
        /* its size on the glass, at the glass's own pixels, up to the picture's: no work is done that cannot be seen */
        const n = Math.round(clamp(48, 256, 2 * r * h.dpr));
        if (face.img.width !== n) { face.cv.width = face.cv.height = n; face.img = face.ctx.createImageData(n, n); face.of = []; }
        /* drawn again only when it would look different: turned on the glass or by the clock by more than a five hundredth of its radius */
        const pole = enu(moon.poleEci), prime = enu(moon.primeEci), of = [n, dark, ...v, ...right, ...upv, ...pole, ...prime, ...sunV];
        if (of.length !== face.of.length || of.some((x, i) => Math.abs(x - face!.of[i]!) > (i ? 0.002 : 0))) {
          face.of = of;
          draw.moonFace(face.img.data, n, face.map, { v, right, up: upv, pole, prime, sun: sunV, day: 1 - dark });
          face.ctx.putImageData(face.img, 0, 0);
        }
        ctx.save(); ctx.beginPath(); ctx.arc(q.x, q.y, r, 0, 2 * Math.PI); ctx.fillStyle = '#06080B'; ctx.globalAlpha = 1 - 0.92 * (1 - dark); ctx.fill(); ctx.globalAlpha = 1;
        ctx.imageSmoothingEnabled = true; ctx.drawImage(face.cv, q.x - r, q.y - r, 2 * r, 2 * r); ctx.restore();
        if (h.inSafe(q)) label('Moon', q.x, q.y + r + 10, { pri: 10, color: h.pal.ink2, align: 'center' });
        return;
      }
    }
    if (h.picture) {
      paintMoon(ctx as never, { dpr: h.dpr, x: q.x, y: q.y, r: Math.max(6, r), k: moon.illuminated, towards: towards(v, sunV), day: 1 - dark });
      if (h.inSafe(q)) label('Moon', q.x + Math.max(6, r) + 2, q.y, { pri: 10, color: h.pal.ink2 });
    }
  }

  /* ---- drawing: over the spacecraft ---- */
  function over(ctx: Ctx, label: Label): void {
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (on.sats && dark > 0.05) {
      let named = 0;
      const order = up.map(n => ({ n, q: h.project(n.v) })).filter(x => seen(x.q, 10))
        .sort((a, b) => (a.n.lit === 'sun' ? 0 : 1) - (b.n.lit === 'sun' ? 0 : 1) || (a.n.mag ?? 9) - (b.n.mag ?? 9));
      for (const { n, q } of order) {
        if (sel?.key === 'k:' + n.s.satnum) continue;
        const lit = n.lit === 'sun', a = dark * (lit ? 1 : 0.45) * (0.4 + 0.6 * draw.smooth(0, 12, n.el));
        draw.sat(ctx, q, h.project(n.next), lit, clamp(2.2, 4, 3.8 - 0.3 * (n.mag ?? 6)), a, lit ? tone.sat : h.pal.ink2!);
        last.sats++;
        if (lit && n.el > 8 && named < 7 && h.inSafe(q)) { label(short(n.s.name), q.x, q.y, { pri: 11, color: tone.sat, gap: 8 }); named++; }
      }
    }
    const own = K.own(), p = P.pass(ms);
    if (own && p) marks(ctx, own, p, label);
    if (sel) selection(ctx, sel, label);
    if (lining) cross(ctx);
    ctx.restore();
    ctx.globalAlpha = 1;
  }
  const short = (n: string): string => n.replace(/\s*\(.*\)$/, '');
  /** where the spacecraft on screen in the console goes into the Earth's shadow on its pass, or comes out of it, while the sky is dark */
  let marked: { p: unknown; at: { ms: number; lit: Lit | null; v: V3 }[] } = { p: null, at: [] };
  function marks(ctx: Ctx, own: SatSource, p: { t0ms: number; t1ms: number }, label: Label): void {
    if (marked.p !== p) {
      marked = { p, at: [] };
      /* a pass of hours is a high spacecraft's, all but always in the sunlight, and a whole day to look through */
      for (let t = p.t0ms, k = 0; k < 6 && p.t1ms - p.t0ms < 7200000; k++) {
        const n = nextLight(own.at, t, p.t1ms - t);
        if (!n) break;
        const l = own.at(n.ms);
        if (l && (P.sun(n.ms)?.el ?? 0) < -6) marked.at.push({ ms: n.ms, lit: n.lit, v: S.enu(l.az, l.el) });
        t = n.ms + 1000;
      }
    }
    for (const m of marked.at) {
      const q = h.project(m.v);
      if (!seen(q)) continue;
      const lit = m.lit === 'sun';
      ctx.beginPath(); ctx.arc(q.x, q.y, 5.5, 0, 2 * Math.PI);
      ctx.fillStyle = lit ? h.pal.sun! : h.pal.halo!; ctx.fill(); ctx.lineWidth = 1.8; ctx.strokeStyle = h.pal.ink!; ctx.stroke();
      if (h.inSafe(q)) label(lit ? say.lightMark(P.fmt.hm(m.ms)) : say.shadowMark(P.fmt.hm(m.ms)), q.x, q.y, { pri: 3.5, color: h.pal.ink });
    }
  }
  function cross(ctx: Ctx): void {
    const x = h.W / 2, y = h.H / 2;
    ctx.beginPath(); ctx.arc(x, y, 26, 0, 2 * Math.PI);
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { ctx.moveTo(x + a * 6, y + b * 6); ctx.lineTo(x + a * 38, y + b * 38); }
    ctx.lineWidth = 4.5; ctx.strokeStyle = 'rgba(5,9,12,.6)'; ctx.stroke(); ctx.lineWidth = 2; ctx.strokeStyle = PICK; ctx.stroke();
  }
  /** the path of the satellite chosen: where it has been and is going, solid in the sunlight and dotted in the shadow */
  let path: { key: string; at: number; pts: { v: V3; lit: boolean }[] } = { key: '', at: 0, pts: [] };
  function trail(ctx: Ctx, s: Sel, src: SatSource): void {
    const slot = s.pass && ms < s.pass.from ? s.pass.from : ms;
    if (path.key !== s.key || Math.abs(path.at - slot) > 20000) {
      const pts: { v: V3; lit: boolean }[] = [];
      const add = (t: number): boolean => { const l = src.at(t); if (!l || l.el < 0) return false; pts.push({ v: S.enu(l.az, l.el), lit: l.lit === 'sun' }); return true; };
      for (let k = 1; k <= 40 && add(slot - k * 15000); k++);
      pts.reverse();
      for (let k = 0; k <= 60 && add(slot + k * 15000); k++);
      path = { key: s.key, at: slot, pts };
    }
    for (const lit of [true, false]) {
      ctx.beginPath();
      for (let i = 1; i < path.pts.length; i++) {
        const a = path.pts[i - 1]!, b = path.pts[i]!;
        if (b.lit !== lit) continue;
        const p = h.project(a.v), q = h.project(b.v);
        if (p.front && q.front) { ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); }
      }
      ctx.setLineDash(lit ? [] : [1.5, 6]); ctx.lineWidth = 1.8; ctx.strokeStyle = tone.sat; ctx.globalAlpha = 0.85; ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
    }
  }
  function selection(ctx: Ctx, s: Sel, label: Label): void {
    let v = dirOf(s), name = s.title, lines: string[] = [];
    if (s.kind === 'satellite' && s.key !== 'own') {
      const src = srcOf(s.key), n = satNow(s.key);
      if (src) trail(ctx, s, src);
      if (s.pass && ms < s.pass.from) {                            // still to come: point at where it will be first seen
        const l = s.pass.s.at(s.pass.from);
        if (l) { v = S.enu(l.az, l.el); lines = ['appears here at ' + P.fmt.hm(s.pass.from) + ', in ' + P.fmt.hhmmss(s.pass.from - ms)]; }
      } else if (n && n.el >= 0) {
        const q = h.project(n.v);
        if (seen(q, 10)) draw.sat(ctx, q, h.project(n.next), n.lit === 'sun', 4, 1, tone.sat);
      }
    }
    if (!v) return;
    const q = h.project(v), inside = seen(q);
    last.sel = { x: q.x, y: q.y, on: inside };
    if (inside && s.kind !== 'constellation') {
      const r = s.kind === 'moon' ? h.F * Math.tan((moonAt?.radiusDeg ?? 0.26) * RAD) : s.kind === 'sun' ? h.F * Math.tan(0.267 * RAD)
        : s.kind === 'planet' ? h.F * Math.tan((planet(s.key)?.arcsec ?? 0) / 7200 * RAD) * (s.key === 'p:saturn' ? 2.3 : 1) : 0;
      if (r < Math.min(h.W, h.H) * 0.4) draw.chosen(ctx, q, r, PICK);
      if (['star', 'satellite', 'deep', 'shower'].includes(s.kind) && h.inSafe(q) || lines.length)
        label(name, q.x, q.y, { pri: 2, w: 600, color: PICK, gap: 16, lines });
    } else if (!h.finding && !h.inSafe(q) && !h.held) {
      const e = azElOf(v);
      if (e.el < -0.6) name = say.guideSaid(name, true);
      h.point(v, name, lines, PICK, label);
    }
  }

  /* ---- a tap ---- */
  let sel: Sel | null = null, lining = false, centred = false, noted = '';
  /** What is under a finger at (x, y): the nearest of what is drawn, a bright thing counting as nearer than a faint one; between them all,
   *  the constellation that part of the sky is in. */
  function pick(x: number, y: number): Sel | null {
    let best: Sel | null = null, score = TAP_PX;
    const consider = (s: Sel, v: readonly number[], bonus: number, r = 0): void => {
      const q = h.project(v);
      if (!q.front) return;
      const d = Math.max(0, Math.hypot(q.x - x, q.y - y) - r);
      if (d <= TAP_PX && d - bonus < score) { score = d - bonus; best = s; }
    };
    const own = K.own(), st = own && P.at(ms);
    if (st) consider({ key: 'own', kind: 'satellite', title: own.name }, S.enu(st.az, st.el), 14);
    if (sun && sun.el > -1) consider({ key: 'sun', kind: 'sun', title: 'Sun' }, sunV, 8, 8);
    if (moonAt && moonAt.el > -1) consider({ key: 'moon', kind: 'moon', title: 'Moon' }, moonAt.v, 10, Math.max(6, h.F * Math.tan(moonAt.radiusDeg * RAD)));
    if (shown > 0.1) for (const p of planets) { const v = toEnu(f, p.v); if (v[2] > -0.01 && (p.mag < 6 || gain > 2)) consider({ key: 'p:' + p.id, kind: 'planet', title: p.name }, v, 10, h.F * Math.tan(p.arcsec / 7200 * RAD)); }
    if (on.sats && dark > 0.05) for (const n of up) consider({ key: 'k:' + n.s.satnum, kind: 'satellite', title: n.s.name }, n.v, n.lit === 'sun' ? 12 : 4);
    if (shown > 0.1) {
      if (on.stars) for (const r of rows) { const v = toEnu(f, r.v); if (v[2] > 0) consider({ key: 's:' + r.i, kind: 'star', title: starTitle(r) }, v, clamp(-14, 9, (2.6 - r.mag) * 4 + 4 * Math.log10(gain))); }
      if (on.deep) for (const d of deepSky) if ((d.mag ?? 8) <= 5.2 + 2.6 * Math.log10(gain)) { const v = toEnu(f, d.v); if (v[2] > 0.03) consider({ key: 'd:' + d.id, kind: 'deep', title: deepTitle(d) }, v, 2, Math.min(24, h.F * Math.tan(d.maj / 120 * RAD) / 2)); }
      if (on.meteors) for (const s of showers) if (showerOn(s, ms)) { const v = toEnu(f, showerAt(s, ms)); if (v[2] > 0) consider({ key: 'm:' + s.code, kind: 'shower', title: s.name }, v, 5); }
      if (!best && (on.lines || on.stars)) {
        const c = h.cam!, v = [0, 1, 2].map(i => c.fwd[i]! + (x - h.W / 2) / h.F * c.right[i]! - (y - h.H / 2) / h.F * c.up[i]!), n = Math.hypot(v[0]!, v[1]!, v[2]!);
        if (v[2]! / n > 0.03) {
          /* the Serpent is in two parts, and the nearer is meant */
          const j = fromEnu(f, v.map(a => a / n)), abb = constellationAt(j), g = figs.filter(x => x.abb === abb).sort((a, b) => sepDeg(a.at, j) - sepDeg(b.at, j))[0];
          if (g) best = { key: 'c:' + g.key, kind: 'constellation', title: g.name };
        }
      }
    }
    return best;
  }
  let used = false;
  function tap(x: number, y: number): void {
    used = true;
    if (!h.cam || h.finding) return;
    if (panel === 'find') open('');
    const s = pick(x, y);
    if (s && s.key !== sel?.key) choose(s); else if (sel) choose(null);
  }
  /** close up on what is chosen */
  const zoomed = (): boolean => h.held || (h.look && centred && h.zoom > 3);
  function choose(s: Sel | null, focus = false): void {
    if (lining) { lining = false; }
    noted = '';
    if (s?.kind === 'satellite' && s.key.slice(2) === K.own()?.satnum) s = { ...s, key: 'own' };
    if (h.held && s?.key !== sel?.key) letGo();
    /* on a desktop the view stays where it was, but not zoomed in on nothing: the button to come back goes with the card */
    if (zoomed() && !h.held) { const v = s && dirOf(s); if (!v || !seen(h.project(v))) h.zoomTo(1); }
    centred = false;
    sel = s; facts = null;
    if (s) { open('card'); card(); if (focus) E.name.focus(); } else if (panel === 'card') open('');
  }

  /* ---- the card ---- */
  interface Facts { ms: number; key: string; span: Span | null; set: number | null; rise: number | null; /** when it is clear of the drawn horizon */ clear: number | null; light: { ms: number; lit: Lit } | null; next: number; /** how long it holds */ keep: number }
  let facts: Facts | null = null;
  /** what takes a search to know, worked out once and again when it has passed */
  function factsOf(s: Sel): Facts {
    if (facts && facts.key === s.key && Math.abs(ms - facts.ms) < facts.keep && ms < facts.next && ms >= facts.ms) return facts;
    const hgt = heightOf(s), o: Facts = { ms, key: s.key, span: null, set: null, rise: null, clear: null, light: null, next: Infinity, keep: 600000 };
    if (s.kind === 'satellite') {
      const src = srcOf(s.key);
      if (src && hgt && (s.key === 'own' || Math.abs(ms - src.epochMs) <= FRESH_MS)) {
        const isUp = hgt(ms) >= 0, step = (src.at(ms)?.rng ?? 0) > 10000 ? 60000 : 20000;      // a high one is a long time crossing the sky
        for (let t = ms; t < ms + DAY; t += step) if ((hgt(t) >= 0) !== isUp) {
          let a = t - step, b = t;
          while (b - a > 500) { const m = (a + b) / 2; if ((hgt(m) >= 0) === isUp) a = m; else b = m; }
          if (isUp) o.set = b; else o.rise = b;
          break;
        }
        if (isUp) o.light = nextLight(src.at, ms);
        if (o.set === null && o.rise === null) o.keep = 3600000;                 // it stays where it is: a day looked through is not soon out of date
        o.next = Math.min(o.set ?? Infinity, o.rise ?? Infinity, o.light?.ms ?? Infinity);
      }
    } else if (hgt) {
      const h0 = s.kind === 'sun' ? H0.sun : s.kind === 'moon' ? moonH0(moonAt?.radiusDeg ?? 0.26) : H0.point;
      o.span = nextSpan(hgt, ms, h0);
      o.next = Math.min(o.span.rise ?? Infinity, o.span.set ?? Infinity, o.span.top && o.span.top.ms > ms ? o.span.top.ms : Infinity);
    }
    /* the almanac's rise is half a degree and more under the drawn horizon, and far north a thing takes a while to climb out of that */
    const up = o.rise ?? o.span?.rise ?? null, step = s.kind === 'satellite' ? 5000 : 60000;
    if (up !== null && hgt) { o.clear = up + 5 * step; for (let i = 0; i < 180; i++) if (hgt(up + i * step) > 0.6) { o.clear = up + i * step; break; } }
    return (facts = o);
  }
  const hm = (t: number): string => P.fmt.hm(t);
  /** and which day's, by the observer's calendar, when it is not the one it is there */
  const dayNo = (t: number): number => Math.floor((t + P.fmt.tz(t) * 3600000) / DAY);
  const hmd = (t: number): string => say.dayed(hm(t), dayNo(t) - dayNo(ms));
  /** how well a thing of a brightness can be seen where it is: not at all beside the Sun, the less bright the further from it */
  const eye = (mag: number, v: V3): string => (sun && sepDeg(v, sunV) < (mag < -3 ? 6 : mag < 0 ? 10 : 15) ? say.nearSun : say.eyeSaid(mag));
  const time = (t: number): string => P.fmt.local(t);
  function rowsOf(s: Sel): { kind: string; rows: [string, string][] } {
    const v = s.kind === 'satellite' ? null : dirOf(s), at = v && azElOf(v), k = factsOf(s), out: [string, string][] = [];
    const where = (a: AzEl): string => say.whereSaid(a.el, a.az, P.fmt.compass(a.az));
    const rises = (): void => { const p = k.span; if (p && at) out.push(['Times', say.risesSaid({ always: p.always, up: at.el >= 0, rise: p.rise ? hmd(p.rise) : null, set: p.set ? hmd(p.set) : null, top: p.top && { at: hmd(p.top.ms), el: p.top.el, past: p.top.ms < ms } })]); };
    const within = (j: readonly number[]): void => { out.push(['In', constellations.get(constellationAt(j))?.name ?? '']); };
    if (at) out.push(['Now', where(at)]);
    switch (s.kind) {
      case 'sun': {
        rises();
        const d = darkSpans(t => (P.sun(t)?.el ?? 0) + 6, ms, ms + DAY)[0];     // stars out: the Sun 12 degrees down
        out.push(['Stars', say.darkSaid(d ? hmd(d[0]) : null, d ? hmd(d[1]) : null)]);
        return { kind: say.kindSaid.sun, rows: out };
      }
      case 'moon':
        rises();
        if (moon) { out.push(['Phase', say.moonPhase(moon.illuminated, moon.brightLimbAngle > 180)], ['Distance', say.kmSaid(moon.distanceKm)]); within(fromEnu(f, moonAt!.v)); }
        return { kind: say.kindSaid.moon, rows: out };
      case 'planet': {
        const p = planet(s.key)!;
        rises();
        out.push(['Bright', say.magSaid(p.mag) + ' · ' + eye(p.mag, v!)], ['Distance', say.planetFar(p.distKm / AU_KM, p.distKm / C_KMS / 60)], ['Disc', say.discSaid(p.arcsec, p.lit)]);
        if (p.id === 'saturn') out.push(['Rings', say.ringsSaid(p.tilt)]);
        within(p.v);
        return { kind: say.kindSaid.planet, rows: out };
      }
      case 'star': {
        const r = starOf(s.key)!, d = designation(r);
        rises();
        out.push(['Bright', say.magSaid(r.mag) + ' · ' + eye(r.mag, v!)]);
        if (r.ly) out.push(['Distance', say.starFar(r.ly)]);
        out.push(['In', constellations.get(r.con)?.name ?? r.con]);
        return { kind: say.starKind(d === s.title ? '' : d, r.sp), rows: out };
      }
      case 'constellation': {
        const abb = conOf(s.key)?.abb ?? s.key.slice(2), st = byName.filter(r => r.con === abb && r.name).slice(0, 4).map(r => r.name), dp = deepSky.filter(d => constellationAt(d.v) === abb).slice(0, 4).map(d => (d.name ? d.name + ' (' + d.id + ')' : d.id));
        rises();
        if (st.length) out.push(['Stars', say.inside(st)]);
        if (dp.length) out.push(['Deep sky', say.inside(dp)]);
        return { kind: say.kindSaid.constellation, rows: out };
      }
      case 'deep': {
        const d = deepOf(s.key)!;
        rises();
        if (d.mag !== null) out.push(['Bright', say.magSaid(d.mag) + ' · ' + eye(d.mag, v!)]);
        if (d.maj) out.push(['Size', say.sizeSaid(d.maj, d.min)]);
        within(d.v);
        return { kind: say.deepKind(d.type, deepAlso(d)), rows: out };
      }
      case 'shower': {
        const d = showerOf(s.key)!;
        rises();
        out.push(['Rate', say.showerSaid(d.zhr, d.kms)], ['When', say.showerWhen(P.fmt.day(showerPeak(d, ms)), showerOn(d, ms))], ['Radiant', say.radiantSaid]);
        return { kind: say.kindSaid.shower, rows: out };
      }
      case 'satellite': {
        const src = srcOf(s.key), n = satNow(s.key), num = src ? src.satnum : s.key.slice(2);
        const kind = src && s.key === 'own' && K.own()?.custom ? say.ownKind : say.satKind(num);
        if (!src) return { kind, rows: out };
        const days = Math.abs(ms - src.epochMs) / DAY;
        if (!n) { out.push(['Now', days > 14 ? say.setOld(days, Math.abs(Date.now() - src.epochMs) > FRESH_MS) : say.noPlace]); return { kind, rows: out }; }
        out.push(['Now', where(n) + (n.el >= 0 ? ' · ' + say.kmSaid(n.rng) : '')]);
        if (n.el >= 0) {
          out.push(['Light', say.lightSaid(n.lit, (sun?.el ?? 0) < -6, k.light && { at: time(k.light.ms), lit: k.light.lit })]);
          if (n.lit === 'sun' && n.mag !== null) out.push(['Bright', say.satMag(n.mag, K.known(num))]);
          if (k.set) out.push(['Sets', time(k.set)]);
        } else if (k.rise) out.push(['Rises', time(k.rise) + ' · in ' + P.fmt.hhmmss(k.rise - ms)]);
        else out.push(['Rises', say.noRise]);
        const q = s.pass;
        if (q && ms < q.to) out.push(['Pass', hmd(q.from) + ' to ' + hm(q.to) + ' · ' + say.passSaid(q.mag, q.top.el, P.fmt.compass(q.fromAz), P.fmt.compass(q.toAz), q.ends, (q.to - q.from) / 60000)]);
        out.push(['Orbit', say.ageSaid(P.fmt.ago(Math.abs(ms - src.epochMs)), s.key === 'own' ? say.fromConsole : sats?.list.includes(src) ? satsFrom : say.fromConsole) + (days > 14 ? ': ' + say.setFar : '')]);
        return { kind, rows: out };
      }
    }
  }
  /** when what is chosen comes into sight, if it has yet to: a pass's start, else its next rise */
  function comes(): number | null {
    if (!sel || lining) return null;
    if (sel.pass && ms < sel.pass.to) return ms < sel.pass.from - 30000 ? sel.pass.from - 5000 : null;
    const v = dirOf(sel), t = facts && facts.key === sel.key ? facts.clear : null;
    return v && azElOf(v).el < 0 && t !== null && t > ms ? t : null;
  }
  /** what the phone can be lined up on: something its camera can show, over the picture it is to be matched with */
  const showy = (s: Sel): boolean => s.kind === 'sun' || s.kind === 'moon' || s.kind === 'planet' && (planet(s.key)?.mag ?? 9) < 2.5 || s.kind === 'star' && (starOf(s.key)?.mag ?? 9) < 2.5;
  const canLine = (s: Sel, el: number): boolean => !h.look && !h.held && h.picture && h.state === 'running' && el > 0 && el < 75 && showy(s);
  function card(): void {
    if (!sel) return;
    const d = rowsOf(sel), v = dirOf(sel), el = v ? azElOf(v).el : -90, had = root.ownerDocument.activeElement as HTMLButtonElement | null;
    text(E.name, sel.title); text(E.kind, d.kind);
    while (E.rows.children.length > d.rows.length) E.rows.lastElementChild!.remove();
    d.rows.forEach(([a, b], i) => {
      let r = E.rows.children[i];
      if (!r) { r = root.ownerDocument.createElement('div'); r.append(root.ownerDocument.createElement('dt'), root.ownerDocument.createElement('dd')); E.rows.append(r); }
      text(r.firstElementChild!, a); text(r.lastElementChild!, b);
    });
    text(E.note, noted);
    const line = canLine(sel, el);
    if (lining && !line) { lining = false; noted = ''; }
    text(E.go, lining ? say.alignSet : h.look ? say.centreBtn : say.alignBtn);
    show(E.go, lining || (h.look ? !!v && !centred && el > -1 : line));
    show(E.zoom, !lining && (zoomed() || ['moon', 'planet', 'deep', 'sun'].includes(sel.kind) && el > -1));       // the way back out stays, though it has set
    text(E.zoom, zoomed() ? say.zoomOut : say.zoomIn);
    const other = sel.kind === 'satellite' && sel.key !== 'own';
    show(E.track, other && !lining); E.track.disabled = tracking;
    show(E.when, comes() !== null);
    text(E.when, sel.pass ? say.whenPass : say.whenRise);
    text(E.close, lining ? say.alignCancel : say.closeBtn);
    /* a button that has done its work and gone takes the keyboard's place on the page with it */
    if (had && E.card.contains(had) && (had.hidden || had.disabled)) E.name.focus({ preventScroll: true });
  }
  /* the phone turned about the vertical until what is drawn is where the reader says it is */
  function lineUp(): void {
    if (!sel || !h.view) return;
    const v = dirOf(sel);
    if (!v) return;
    if (!lining) { lining = true; noted = say.alignStart(sel.title); card(); return; }
    const at = azElOf(v), by = S.wrap180(at.az - h.view.az);
    h.turn(by);
    lining = false;
    noted = say.alignDone(sel.title, by, at.el - h.view.el);
    card();
  }
  function letGo(): void { h.hold(null); h.zoomTo(1); }
  /** the view kept on what is chosen: on a desktop until it is dragged off, on a phone while it is zoomed in on it */
  function follow(): void {
    const v = sel && dirOf(sel);
    if (v) h.hold(azElOf(v)); else if (h.held) letGo();
  }
  function zoomIn(): void {
    if (!sel) return;
    if (zoomed()) { if (h.held) letGo(); else h.zoomTo(1); card(); return; }
    const half = Math.min(h.W, h.H), p = planet(sel.key), d = deepOf(sel.key);
    const [r, px] = sel.kind === 'moon' ? [moonAt!.radiusDeg, 0.33 * half] : sel.kind === 'sun' ? [0.2665, 0.25 * half]
      : p ? [p.arcsec / 7200, (p.id === 'saturn' ? 0.13 : p.id === 'jupiter' ? 0.045 : 0.2) * half] : [clamp(0.12, 3, (d?.maj ?? 30) / 120), 0.2 * half];
    centred = true; follow();
    h.zoomTo(px / Math.tan(r * RAD) / h.F1);
    card();
  }
  let tracking = false;
  function track(): void {
    if (!sel || tracking) return;
    const s = sel;
    tracking = true; noted = say.trackAsk; card();
    K.show(s.key.slice(2)).then(r => {
      tracking = false; noted = r.said;
      if (r.ok && sel === s) { sel = { key: 'own', kind: 'satellite', title: K.own()?.name ?? s.title }; facts = null; }
      if (sel) card();
      h.readout();
    }, () => { tracking = false; noted = say.trackFail; card(); });
  }

  /* ---- the panels ---- */
  type Panel = '' | 'card' | 'find' | 'time' | 'layers';
  let panel: Panel = '';
  const btnOf: Partial<Record<Panel, HTMLElement>> = { find: E.find, time: E.time, layers: E.layers };
  const boxOf: Partial<Record<Panel, HTMLElement>> = { card: E.card, find: E.findbox, time: E.timebox, layers: E.layerbox };
  function open(p: Panel): void {
    const was = panel, back = was && was !== p && boxOf[was]!.contains(root.ownerDocument.activeElement);
    if (p) h.shutAlign();
    panel = p;
    for (const k of ['card', 'find', 'time', 'layers'] as const) { show(boxOf[k]!, k === p); btnOf[k]?.setAttribute('aria-expanded', String(k === p)); }
    if (p && p !== 'find') root.dataset.panel = p; else delete root.dataset.panel;
    if (back && (!p || p === 'card')) { show(E.rail, true); (btnOf[was] ?? E.find).focus(); }      // the search had hidden the rail, and a hidden button takes no focus
    if (was === 'find' && p !== 'find') window.visualViewport?.removeEventListener('resize', fit);
    if (p === 'find') { window.visualViewport?.addEventListener('resize', fit); fit(); list(); E.q.focus(); }
    if (p === 'time') saidTime();
    if (p === 'layers') chips();
  }
  /** Escape: what is open is shut, and the view only when nothing is */
  function escape(): boolean {
    if (!panel) return false;
    if (panel === 'card') choose(null);
    else if (sel && panel !== 'find') open('card');
    else { open(''); if (sel) open('card'); }
    return true;
  }
  const toggle = (p: Panel): void => { if (panel === p) { open(''); if (sel) open('card'); } else open(p); };
  /** on a phone the keyboard takes the lower half: the list ends where it begins */
  function fit(): void { const v = window.visualViewport; E.findbox.style.maxHeight = v ? Math.max(160, v.height - E.findbox.offsetTop - 8) + 'px' : ''; }

  /* ---- the search ---- */
  /* the passes last found, listed until a new search is done: rows that came and went under a finger would take the press with them */
  let passes: BrightPass[] = [];
  let passRun: Generator<number, BrightPass[]> | null = null, passShare = 0, passFor = '', passMs = 0, passEnd = 0, passDone = false;
  function search24(): void {
    const t0 = performance.now();
    while (performance.now() - t0 < 5) {
      const r = passRun!.next();
      if (r.done) { passRun = null; passDone = true; passEnd = Date.now(); passes = r.value; if (panel === 'find' && !E.q.value) list(); return; }
      passShare = r.value;
    }
  }
  function wantPasses(): void {
    askSats();
    /* looked for again when the day ahead has moved on by half an hour, though not at every turn of a clock run fast */
    const key = place + '|' + satsAt, off = Math.abs(ms - passMs);
    if (!sats || passRun || passFor === key && (off < 1800000 || off < DAY / 4 && Date.now() - passEnd < 10000)) return;
    passFor = key; passMs = ms; passDone = false; passShare = 0;
    passRun = brightPasses([...sats.list].sort((a, b) => Number(K.known(b.satnum)) - Number(K.known(a.satnum))), darkSpans(t => P.sun(t)?.el ?? 0, ms, ms + DAY));
  }
  /* A row of the list: something to choose, a heading or a note. The rows are kept by what they are of and only their words change, so that a
     press, the focus and a screen reader's place all outlast the four refreshes a second. */
  interface Row { key: string; is: 'item' | 'head' | 'note'; title: string; sub?: string; pick?: () => void }
  const made = new Map<string, { el: HTMLElement; row: Row }>();
  function setRows(rows: readonly Row[]): void {
    const doc = root.ownerDocument, keep = new Set(rows.map(r => r.key));
    for (const [k, m] of made) if (!keep.has(k)) { if (m.el === doc.activeElement) E.q.focus(); m.el.remove(); made.delete(k); }
    let at = E.findlist.firstElementChild;
    for (const row of rows) {
      let m = made.get(row.key);
      if (!m) {
        const el = doc.createElement(row.is === 'item' ? 'button' : row.is === 'head' ? 'h3' : 'p');
        el.className = row.is === 'item' ? 'ar-item' : row.is === 'head' ? 'ar-listhead' : 'ar-listnote';
        const mine = m = { el, row };
        made.set(row.key, mine);
        if (row.is === 'item') {
          (el as HTMLButtonElement).type = 'button';
          const a = doc.createElement('span'), c = doc.createElement('span');
          a.className = 'ar-itemname'; c.className = 'ar-itemsub';
          el.append(a, c); el.addEventListener('click', () => mine.row.pick?.());
        }
      }
      m.row = row;
      if (row.is === 'item') { text(m.el.firstElementChild!, row.title); text(m.el.lastElementChild!, row.sub ?? ''); } else text(m.el, row.title);
      if (m.el === at) at = at.nextElementSibling; else E.findlist.insertBefore(m.el, at);
    }
  }
  const heightNow = (s: Sel): string => { const v = dirOf(s); if (!v) return ''; const e = azElOf(v); return e.el >= 0 ? say.whereSaid(e.el, e.az, P.fmt.compass(e.az)) : say.notUp; };
  const asSel = (t: Thing): Sel => ({ key: t.key, kind: t.kind, title: t.title });
  const entry = (s: Sel, sub: string, title = s.title, key = s.key): Row => ({ key, is: 'item', title, sub, pick: () => choose(s, true) });
  const stale = (): boolean => !!sats && !sats.list.some(s => Math.abs(ms - s.epochMs) <= FRESH_MS);
  let namesAsked = false;
  function list(): void {
    if (panel !== 'find') return;
    const q = E.q.value.trim(), out: Row[] = [], note = (key: string, title: string): void => { out.push({ key, is: 'note', title }); }, head = (key: string, title: string): void => { out.push({ key, is: 'head', title }); };
    wantPasses();
    if (q) {
      if (!namesAsked) { namesAsked = true; K.names().then(() => { if (E.q.value.trim()) list(); }, () => { namesAsked = false; }); }
      const got = matches(all, q), w = plain(q), sky = (lo: number, hi: number): Row[] => got.filter(g => g.k >= lo && g.k <= hi).map(({ t }) => entry(asSel(t), [t.sub, heightNow(asSel(t))].filter(Boolean).join(' · ')));
      /* the page gives the best known first: the station before what is docked to it */
      const craft = K.find(q).slice(0, 12).map(c => ({ c, is: (' ' + plain(c.name)).includes(' ' + w) || !!c.also }));
      const row = ({ c }: { c: { name: string; satnum: string; also: string } }): Row => entry({ key: 'k:' + c.satnum, kind: 'satellite', title: c.name }, 'satellite · NORAD ' + Number(c.satnum) + (c.also ? ' · ' + c.also : ''));
      /* A number is a spacecraft's. Else what begins with what was typed, then the spacecraft with a word that does ("iss" is the station's
         and not Meissa's), and last whatever only holds it. */
      out.push(...(/^\d+$/.test(q) ? [...craft.map(row), ...sky(0, 9)] : [...sky(0, 1), ...craft.filter(c => c.is).map(row), ...sky(2, 9), ...craft.filter(c => !c.is).map(row)]));
      if (!out.length) note('none', say.findNone(q));
    } else {
      const site = P.site().name;
      head('h-passes', say.passHead(site, P.fmt.zone(ms)));
      if (!sats) note('sats', satsState === 'none' ? say.satsNone : say.satsAsk);
      else if (stale()) note('sats', say.satsStale);
      else {
        const best = passes.filter(p => p.to > ms && p.from < ms + DAY).sort((a, b) => a.mag - b.mag).slice(0, 10).sort((a, b) => a.from - b.from);
        for (const p of best) out.push(entry({ key: 'k:' + p.s.satnum, kind: 'satellite', title: p.s.name, pass: p },
          say.passSaid(p.mag, p.top.el, P.fmt.compass(p.fromAz), P.fmt.compass(p.toAz), p.ends, (p.to - p.from) / 60000), say.passTitle(short(p.s.name), hmd(p.from)), 'q:' + p.s.satnum + ':' + Math.round(p.from / 60000)));
        if (passRun && !best.length) note('passes', say.passSearching(passShare)); else if (passDone && !best.length) note('passes', say.passNone(site));
      }
      head('h-up', say.findHead.up);
      const now: { s: Sel; m: number }[] = [{ s: { key: 'sun', kind: 'sun', title: 'Sun' }, m: -27 }, { s: { key: 'moon', kind: 'moon', title: 'Moon' }, m: -12 },
        ...planets.filter(p => p.mag < 6).map(p => ({ s: { key: 'p:' + p.id, kind: 'planet' as Kind, title: p.name }, m: p.mag - 8 })),
        ...byName.filter(r => r.name).slice(0, 40).map(r => ({ s: { key: 's:' + r.i, kind: 'star' as Kind, title: r.name }, m: r.mag }))];
      let k = 0;
      for (const { s } of now.sort((a, b) => a.m - b.m)) { const v = dirOf(s); if (v && v[2] > 0.02 && k++ < 14) out.push(entry(s, say.kindSaid[s.kind].toLowerCase() + ' · ' + heightNow(s))); }
      const run = showers.filter(s => showerOn(s, ms));
      if (run.length) { head('h-showers', say.findHead.showers); for (const s of run) out.push(entry({ key: 'm:' + s.code, kind: 'shower', title: s.name }, say.showerWhen(P.fmt.day(showerPeak(s, ms)), true))); }
    }
    setRows(out);
  }

  /* ---- time ---- */
  let base = 0, sliding = false;
  function seek(t: number): void { h.unfollow(); K.seek(t); facts = null; saidTime(); h.readout(); if (sel && panel === 'card') card(); }
  /* the slider is twelve hours either side of where the clock stood when it was last more than that away, however it got there; a minute over
     lets a slide to its very end stay there */
  function saidTime(): void {
    const t = P.now(), d = t - Date.now(), far = P.fmt.ago(Math.abs(d));
    text(E.timesaid, say.timeSaid((dayNo(t) === dayNo(Date.now()) ? '' : P.fmt.day(t) + ', ') + hm(t), P.fmt.zone(t), P.live() ? say.timeNow : d > 0 ? say.ahead(far) : say.behind(far)));
    if (!sliding && !(Math.abs(t - base) <= DAY / 2 + 60000)) base = t;
    const v = String(Math.round(clamp(-720, 720, (t - base) / 60000)));
    if (!sliding && E.slide.value !== v) E.slide.value = v;
    E.slide.setAttribute('aria-valuetext', E.timesaid.textContent!);
    text(E.speed, say.speedSaid(K.rate()));
  }

  /* ---- the layers ---- */
  const chipOf = (k: Layer): HTMLElement => E.layerbox.querySelector<HTMLElement>('[data-layer="' + k + '"]')!;
  function chips(): void {
    for (const k of LAYERS) chipOf(k).setAttribute('aria-pressed', String(on[k]));
    const t = shown < 0.05 && dark < 0.05 ? say.byDay : !sats && satsState === 'none' ? say.satsNone : !sats && satsState === 'asked' ? say.satsAsk : stale() ? say.satsStale : '';
    text(E.satsaid, t);
  }

  /* ---- where the rail stands ---- */
  let railUp = 0, railCss = '', railBox: Rect | null = null, panelBox: Rect | null = null;
  function layout(read: DOMRect, beside: boolean, barsBottom: number): void {
    const camera = h.hasCamera && !h.look;
    show(E.cam, camera);
    E.cam.setAttribute('aria-pressed', String(h.picture));
    const ok = !!h.cam && h.state !== 'failed' && h.state !== 'closed' && panel !== 'find';
    railBox = panelBox = null;
    if (!ok) { show(E.rail, false); return; }
    show(E.rail, true);
    /* its foot is the readout's top, held steady as the radar's is (arview.ts layoutRadar), and it takes a second column rather than climb
       over the bars */
    const n = camera ? 5 : 4, want = beside ? 12 : Math.round(h.H - read.top + 8);
    const fit = (foot: number): number => Math.min(n, Math.floor((h.H - foot - barsBottom + 4) / 50));
    let u = beside ? want : railUp - want > 40 ? want : Math.max(want, railUp);
    if (fit(u) < n) u = want;
    railUp = beside ? 0 : u;
    const k = fit(u);
    if (k < 1) { show(E.rail, false); return; }
    const left = beside ? Math.round(read.right + 8) + 'px' : '', css = left + ' ' + u + ' ' + k;
    if (css !== railCss) { railCss = css; E.rail.style.left = left; root.style.setProperty('--ar-foot', u + 'px'); root.style.setProperty('--ar-rows', String(k)); }
    const r = E.rail.getBoundingClientRect();
    railBox = { x: r.left, y: r.top, w: r.width, h: r.height };
    h.keepOut(railBox);
    const box = panel && boxOf[panel];
    /* a panel that stands on the sky rather than in the readout keeps the labels off it too */
    if (box) { const b = box.getBoundingClientRect(); if (b.left > read.right - 1 || b.bottom <= read.top + 1) h.keepOut(panelBox = { x: b.left, y: b.top, w: b.width, h: b.height }); }
  }

  /* ---- four times a second ---- */
  function tick(): void {
    rearm();
    if (panel === 'card') card();
    if (panel === 'time') saidTime();
    if (panel === 'layers') chips();
    if (panel === 'find' && !E.q.value) list();
  }

  /* ---- the buttons ---- */
  E.find.addEventListener('click', () => toggle('find'));
  E.time.addEventListener('click', () => toggle('time'));
  E.layers.addEventListener('click', () => toggle('layers'));
  E.night.addEventListener('click', () => { night = !night; keep(); paintNight(); });
  E.cam.addEventListener('click', () => h.showCamera(!h.picture));
  E.findclose.addEventListener('click', () => { open(''); if (sel) open('card'); });
  E.q.addEventListener('input', list);
  E.q.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); if (E.q.value.trim()) E.findlist.querySelector<HTMLElement>('.ar-item')?.click(); } });
  E.go.addEventListener('click', () => { if (h.look) { h.swing(); centred = true; follow(); card(); } else lineUp(); });
  E.zoom.addEventListener('click', zoomIn);
  E.track.addEventListener('click', track);
  E.when.addEventListener('click', () => { const t = comes(); if (t !== null) seek(t); });
  E.close.addEventListener('click', () => { if (lining) { lining = false; noted = ''; card(); } else choose(null); });
  E.slide.addEventListener('input', () => seek(base + +E.slide.value * 60000));
  E.slide.addEventListener('pointerdown', () => { sliding = true; });
  for (const t of ['pointerup', 'pointercancel', 'change', 'blur']) E.slide.addEventListener(t, () => { sliding = false; });
  for (const b of E.timebox.querySelectorAll<HTMLElement>('[data-step]')) b.addEventListener('click', () => seek(P.now() + +b.dataset.step! * 60000));
  E.speed.addEventListener('click', () => { h.unfollow(); const r = K.rate(); K.setRate(r < 60 ? 60 : r < 600 ? 600 : 1); saidTime(); h.readout(); });
  for (const k of LAYERS) chipOf(k).addEventListener('click', () => { on[k] = !on[k]; keep(); chips(); });
  $('alignbtn').addEventListener('click', () => { if (panel && !$('align').hidden) { if (panel === 'card') choose(null); else open(''); } });

  return {
    begin, under, over, tap, tick, layout, escape, milky,
    get milkyOn() { return milkyOn(); },
    get grid(): boolean { return on.grid; },
    get stars(): number { return last.stars; },
    get ready(): boolean { return rows.length > 0; },
    /** close up the Moon has its face, and the plain disc under it is not drawn */
    get moonDrawn(): boolean { return !!face && !!moonAt && h.F * Math.tan(moonAt.radiusDeg * RAD) > 15; },
    /** where the buttons are, and a panel that stands on the sky, which the pointers keep off */
    get box(): Rect | null { return railBox; },
    get panelBox(): Rect | null { return panelBox; },
    /** a panel is up: held sideways it is where the radar would be */
    get panel(): string { return panel; },
    /** the reader has chosen something, which is what the pointer is then for */
    get chosen(): boolean { return !!sel; },
    /** what to tell a reader who has not tapped anything yet */
    get hint(): string { return used ? '' : shown > 0.1 ? say.tapHint : say.dayHint; },
    /** over a sky full of figures the rings and the meridians step back */
    get gridAlpha(): number { return 1 - 0.45 * shown; },
    /** the reader's hand has moved the view off what it was kept on */
    dragged(): void { if (h.held && !h.look) letGo(); centred = false; if (panel === 'card') card(); },
    opened(): void {
      tables(); paintNight(); rearm();
    },
    closed(): void {
      choose(null); open(''); E.q.value = ''; show(E.rail, false); railUp = 0; passRun = null; passFor = ''; centred = false;
      root.removeAttribute('data-night'); show(E.red, false);
    },
    get probe() {
      return { ready: rows.length > 0, figures: figs.length, shown, dark, gain, night, on: { ...on }, panel, sel: sel && { key: sel.key, kind: sel.kind, title: sel.title }, lining, centred,
        draw: last, sats: { state: satsState, n: sats?.list.length ?? 0, up: up.length }, passes: { n: passes.length, done: passDone, share: passShare }, faint: faint ? faint.length / 5 : 0, face: !!face, rail: railBox && { ...railBox } };
    }
  };
}
export type Atlas = ReturnType<typeof makeAtlas>;
