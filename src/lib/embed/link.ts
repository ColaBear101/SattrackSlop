/* The embed's address (CHANGES-FROM-LEGACY.md, L102): one spacecraft on the globe or the flat map, for another page's <iframe>, and what
   the page that embeds it chooses to show around the picture.

   It is the console's own link (the spacecraft, the window, the site and the tab; the globe's layers, trail, camera, surface and colouring,
   L96), read by the embed page with the console's own readers, and words of its own:

     ui=      what is shown around the picture and what the reader may choose, a list in this order: name (the spacecraft's name),
              clock (UTC and the observer's time), key, readouts (the position and the look from the observer); then the reader's own
              choices, each on its own: views (the globe's camera row; with it the wheel zooms the globe and a dot can be pressed to load
              it), layers (the Layers panel, on the globe and the map), tabs (Globe and Map, both offered), full (the full-screen button),
              zoom (+ and − buttons on the globe; the wheel stays the page's unless the view is offered too).
              Absent: name, clock and key. `ui=` alone: the picture alone, over the slim bar that links to the whole console, which is
              always there. The builder starts with full screen and zoom as well (EMBED_UI_START), so an embed made now offers both unless
              its author takes them out; an address without them is read as it always was.
              card (the close-up's card: its spin rates, how it flies, the view reset; without it the card is the model's name and
              credit alone, which a model's licence may ask for).
     theme=   light or dark; absent, the reader's system says
     speed=   how many times real time the clock runs, 1 to 3600; absent, real time
     place=   the observer's name (24 characters at most), with `site` (the console names a linked position "Linked site"); zone= its
              time zone, an IANA name

   The console's `also=` (L104), the spacecraft drawn with the one on screen, one word each, is the console's own word, read by the embed
   with the console's own store and kept in the link to the whole console; the builder writes it here.

   and how the spacecraft's model flies in the close-up and the onboard camera (lib/models/attitude.ts, L77), which the close-up's card
   and its "How it flies" panel set on the console, and which a reader of an embed without the card cannot:

     point=   sun or stars; absent, along the track
     face=    the face led with or turned to the Sun: back, top, bottom, left or right; absent, the front
     turn=    yaw, pitch and roll from the pointing, degrees, -180 to 180 each; absent, none
     spin=    the rates about the model's own X, Y and Z, degrees a second, -90 to 90 each; absent, the model's own (spin=0,0,0: none)

   Each is written only when it is not what the embed opens with, and read only when it is one of the values above; anything else in the
   address is passed over, as the console passes it over. Pure: no DOM, no store, so the builder, the embed page and the tests share it. */

/* types only: the close-up's arithmetic is its chunks', and a module the builder imported from there would be split into a chunk of its
   own, which the entry would then name */
import type { Attitude, Axis, Pointing, V3 } from '../models/attitude';

/** what is shown around the picture */
export const EMBED_UI_SHOWN = ['name', 'clock', 'key', 'readouts', 'logos'] as const;
/** what the reader may choose in the embed, each offered on its own */
export const EMBED_UI_READER = ['views', 'card', 'layers', 'tabs', 'full', 'zoom'] as const;
export const EMBED_UI = [...EMBED_UI_SHOWN, ...EMBED_UI_READER] as const;
export type EmbedUi = (typeof EMBED_UI)[number];
/** what is shown when the address says nothing */
export const EMBED_UI_OPEN: readonly EmbedUi[] = ['name', 'clock', 'key', 'logos'];
/** what the builder starts with: what the embed opens with, and the reader's full screen and zoom */
export const EMBED_UI_START: readonly EmbedUi[] = [...EMBED_UI_OPEN, 'full', 'zoom'];
/** the one spacecraft the globe carries its makers' logos for, KMUTNB's and INSTED's (components/stage/Globe.svelte, KNACKSAT2): `logos` is
 *  offered for it alone; the tests hold the two equal */
export const LOGOS_SAT = '67683';

/* the console's link words (src/state/url.ts, L96), the same lists: tests/lib/embed-link.test.ts holds them equal */
export const EMBED_LAYERS = ['earth', 'catalogue', 'pin', 'footprint', 'frame', 'elements', 'constellations', 'borders'] as const;
export const EMBED_TRAILS = ['off', '30m', 'orbit', '6h', '24h'] as const;
export const EMBED_CAMS = ['sat', 'free', 'site', 'close', 'onboard', 'pov'] as const;
export const EMBED_COLOURS = ['one', 'orbit', 'type', 'purpose'] as const;
export const EMBED_SPANS = [6, 12, 24, 72, 168] as const;
export const EMBED_SPEEDS = [1, 10, 60, 600, 3600] as const;
export const MAX_SPEED = 3600;
export const PLACE_MAX = 24;               // the console keeps a site's name to 24 characters (lib/observer.ts)

/* The console never writes a position this device gave into an address (state/app.svelte.ts, syncUrl); the builder says so when that is
   the observer. lib/places.ts's DEVICE_SITE, which the builder's chunk must not import (it is the entry's): the tests hold them equal. */
export const DEVICE_NAME = 'My location';
/* the observer a link without `site` opens on: the body's own (lib/core), Bangkok; the tests hold it equal */
export const HOME_NAME = 'Bangkok';

/* The spacecraft shown with the one on screen (L104): lib/catalogue/also.ts's limit, colours and reader, carried here as the link's lists
   are, since that module is the console's chunk's (the builder importing it would split it into a chunk of its own, which the entry would
   name); the tests hold the two equal. */
export const ALSO_MOST = 8;
export const ALSO_HUES = ['#8F6FE8', '#3FA34D', '#C99A1E', '#4A73D9', '#A8734A', '#84A83A', '#B260C9', '#6F8594'] as const;
/** The NORAD numbers in `also=` words (a list with commas read too): five digits, each once, at most ALSO_MOST, in their order. */
export function alsoNums(words: readonly string[]): string[] {
  const out: string[] = [];
  for (const w of words) for (const s of w.split(',')) {
    const t = s.trim(), n = /^\d{1,5}$/.test(t) ? Number(t) : 0;
    const k = n > 0 ? String(n).padStart(5, '0') : '';
    if (k && !out.includes(k) && out.length < ALSO_MOST) out.push(k);
  }
  return out;
}

export type EmbedLayer = (typeof EMBED_LAYERS)[number];
export type EmbedTheme = 'auto' | 'light' | 'dark';

/* How the model flies (lib/models/attitude.ts, L77): its pointings, faces and limits are the close-up's own, carried here as the link's
   lists are, since lib/models is the close-up's chunks' (the builder importing it would split it into a chunk of its own, which the entry
   would name); the tests hold them equal. The faces are written as words in the address, since a `+` in a query is read as a space. */
export const POINTINGS: readonly Pointing[] = ['track', 'sun', 'stars'];
export const AXES: readonly Axis[] = ['+X', '-X', '+Y', '-Y', '+Z', '-Z'];
export const EMBED_FACE_WORDS: Readonly<Record<Axis, string>> =
  { '+Z': 'front', '-Z': 'back', '+Y': 'top', '-Y': 'bottom', '+X': 'left', '-X': 'right' };
/** the fastest rate about each axis, either way, degrees a second (attitude.ts MAX_SPIN), and the largest turn, degrees */
export const MAX_SPIN = 90;
export const MAX_TURN = 180;

/** The page's own models (lib/models/registry.ts): the numbers that wear each and the spin it has of its own, as rates about its own X, Y
 *  and Z (attitude.ts spinFrom); the tests hold them equal to the registry. A spacecraft that is not here has no model to fly. */
export const EMBED_MODELS: readonly { id: string; sats: readonly string[]; spin: V3 }[] = [
  { id: 'knacksat2', sats: ['67683'], spin: [0, 0, 2] },
  { id: 'iss', sats: ['25544', '49044', '36086'], spin: [0, 0, 0] },
  { id: 'css', sats: ['48274', '53239', '54216'], spin: [0, 0, 0] }
];
export const embedModel = (sat: string) => EMBED_MODELS.find(m => m.sats.includes(sat)) ?? null;

/** How the model flies in the close-up: `spin` null is the model's own spin, whatever it is (lib/models/registry.ts). */
export interface EmbedFlight { point: Pointing; face: Axis; turn: V3; spin: V3 | null }
export const FLY_OWN: EmbedFlight = { point: 'track', face: '+Z', turn: [0, 0, 0], spin: null };

/** Everything an embed is made of. `sat` is a catalogue number (an orbit of the reader's own has none, and is not embedded). */
export interface EmbedChoice {
  sat: string;
  tab: 'globe' | 'map';
  layers: EmbedLayer[];
  trail: (typeof EMBED_TRAILS)[number];
  cam: (typeof EMBED_CAMS)[number];
  /** a surface's key, as the globe's Layers panel lists them */
  surface: string;
  colour: (typeof EMBED_COLOURS)[number];
  span: number;
  /** the observer; null is the page's own (Bangkok) */
  site: { lat: number; lon: number; name?: string; zone?: string | null } | null;
  ui: EmbedUi[];
  theme: EmbedTheme;
  speed: number;
  /** how the model flies; null, or FLY_OWN, is its own */
  flight?: EmbedFlight | null;
  /** the catalogue numbers drawn with it (L104), in their order; none when absent */
  also?: readonly string[];
}

/** What the console and the embed open with: a value equal to it is left out of the address. */
export const EMBED_OPEN: Omit<EmbedChoice, 'sat' | 'site'> = {
  tab: 'globe', layers: ['earth'], trail: 'off', cam: 'sat', surface: 'real', colour: 'one', span: 24,
  ui: [...EMBED_UI_OPEN], theme: 'auto', speed: 1
};

/** The embed's own words, read from an address. `flight` is null when the address says nothing of how the model flies. */
export interface EmbedOwn { ui: EmbedUi[]; theme: EmbedTheme; speed: number; place: string | null; zone: string | null; flight: EmbedFlight | null }

/* A number of the address: a plain decimal, nothing else (Number('') is 0, and Number(' 1e3') is a thousand) */
const NUM = /^-?\d{1,4}(?:\.\d{1,6})?$/;
const tenth = (x: number): number => Math.round(x * 10) / 10 || 0;              // to a tenth, as the close-up says it; no -0
/** Three numbers, each held to ±lim and to a tenth; null when it is not three plain numbers. */
function three(s: string | null, lim: number): V3 | null {
  const p = s === null ? [] : s.split(',');
  if (p.length !== 3 || !p.every(x => NUM.test(x))) return null;
  const v = p.map(x => tenth(Math.max(-lim, Math.min(lim, Number(x)))));
  return [v[0]!, v[1]!, v[2]!];
}
const nums = (v: V3): string => v.map(x => String(tenth(x))).join(',');
const none = (v: V3): boolean => !v[0] && !v[1] && !v[2];

/** How the model flies, as the address says it; null when it says nothing of it. */
export function readFlight(p: URLSearchParams): EmbedFlight | null {
  const point = p.get('point'), face = p.get('face');
  const f: EmbedFlight = {
    point: point === 'sun' || point === 'stars' ? point : 'track',
    face: (Object.keys(EMBED_FACE_WORDS) as Axis[]).find(a => EMBED_FACE_WORDS[a] === face) ?? '+Z',
    turn: three(p.get('turn'), MAX_TURN) ?? [0, 0, 0],
    spin: three(p.get('spin'), MAX_SPIN)
  };
  return sameFlight(f, FLY_OWN) ? null : f;
}

export const sameFlight = (a: EmbedFlight, b: EmbedFlight): boolean =>
  a.point === b.point && a.face === b.face && a.turn.every((x, i) => x === b.turn[i])
  && (a.spin === null || b.spin === null ? a.spin === b.spin : a.spin.every((x, i) => x === b.spin![i]));

/** The model's attitude (lib/models/attitude.ts) for a flight, given the model's own; the close-up flies it as the reader's setting. */
export function flightAttitude(f: EmbedFlight, own: Attitude): Attitude {
  return { pointing: f.point, face: f.face, ypr: [f.turn[0], f.turn[1], f.turn[2]], spin: f.spin === null ? own.spin : none(f.spin) ? null : { rate: f.spin } };
}

/* The reader's setting for a model, as the console keeps it in gt.attitude: lib/models/attitude-record.ts's readAttitudes, for one id,
   carried here for the builder (which opens on how the model flies on the page) for the reason above; the tests hold the two equal. */
/** where the console keeps it (attitude-record.ts ATTITUDE_KEY) */
export const KEPT_FLIGHT_KEY = 'gt.attitude';
const OWN_ID = /^own:(?:\d{1,5}|custom:c[1-9]\d{0,3})@[\dA-Za-z:.+-]{0,40}$/;
const isId = (id: string): boolean => EMBED_MODELS.some(m => m.id === id) || OWN_ID.test(id);
const obj = (x: unknown): Record<string, unknown> | null => (x && typeof x === 'object' && !Array.isArray(x) ? x as Record<string, unknown> : null);
function wrap(x: unknown): number {
  if (typeof x !== 'number' || !Number.isFinite(x)) return 0;
  if (x >= -180 && x <= 180) return x;
  const w = ((x + 180) % 360 + 360) % 360 - 180;
  return w === -180 && x > 0 ? 180 : w;
}
const rate = (x: unknown): number => (typeof x === 'number' && Number.isFinite(x) ? Math.max(-MAX_SPIN, Math.min(MAX_SPIN, x)) : 0);
function spinOf(x: unknown): Attitude['spin'] {
  const o = obj(x);
  if (!o) return null;
  if (Array.isArray(o.rate)) {
    const r: V3 = [rate(o.rate[0]), rate(o.rate[1]), rate(o.rate[2])];
    return r[0] || r[1] || r[2] ? { rate: r } : null;
  }
  if (!AXES.includes(o.axis as Axis) || typeof o.degPerSec !== 'number' || !Number.isFinite(o.degPerSec)) return null;
  const d = rate(o.degPerSec), a = o.axis as string, k = a[0] === '-' ? -1 : 1, i = 'XYZ'.indexOf(a[1]!);
  return d ? { rate: [i === 0 ? k * d || 0 : 0, i === 1 ? k * d || 0 : 0, i === 2 ? k * d || 0 : 0] } : null;
}
function readOne(x: unknown): Attitude | null {
  const o = obj(x);
  if (!o || !POINTINGS.includes(o.pointing as Pointing)) return null;
  const y = Array.isArray(o.ypr) ? o.ypr as unknown[] : [];
  return { pointing: o.pointing as Pointing, face: AXES.includes(o.face as Axis) ? o.face as Axis : '+Z', ypr: [wrap(y[0]), wrap(y[1]), wrap(y[2])], spin: spinOf(o.spin) };
}
/** The reader's setting for model `id` in the record `raw` (gt.attitude), or null for the model's own. */
export function keptAttitude(raw: string | null, id: string): Attitude | null {
  let j: unknown;
  try { j = JSON.parse(raw || 'null'); } catch { return null; }
  const rec = obj(j), items = rec && rec.v === 1 ? obj(rec.items) : null;
  if (!items) return null;
  let n = 0;
  for (const k of Object.keys(items)) {
    if (n >= 32) break;                                    // attitude-record.ts ATTITUDE_MAX
    if (!isId(k)) continue;
    const a = readOne(items[k]);
    if (!a) continue;
    if (k === id) return a;
    n++;
  }
  return null;
}

const ZONE = /^[A-Za-z][A-Za-z0-9_+-]*(?:\/[A-Za-z0-9_+-]+){0,2}$/;

/** The observer's name as a link may carry it: printable, trimmed, at most PLACE_MAX characters; anything else is no name. */
export function cleanPlace(s: string | null | undefined): string | null {
  if (!s) return null;
  const t = s.replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim();
  return t ? t.slice(0, PLACE_MAX) : null;
}

export function readEmbed(search: string): EmbedOwn {
  const p = new URLSearchParams(search);
  const ui = p.get('ui');
  const theme = p.get('theme');
  const speed = Number(p.get('speed'));
  const zone = p.get('zone');
  return {
    ui: ui === null ? [...EMBED_UI_OPEN] : EMBED_UI.filter(k => ui.split(',').includes(k)),
    theme: theme === 'light' || theme === 'dark' ? theme : 'auto',
    speed: p.has('speed') && Number.isFinite(speed) && speed >= 1 ? Math.min(MAX_SPEED, speed) : 1,
    place: p.has('site') ? cleanPlace(p.get('place')) : null,
    zone: p.has('site') && zone && zone.length <= 64 && ZONE.test(zone) ? zone : null,
    flight: readFlight(p)
  };
}

const sameList = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((x, i) => x === b[i]);

/** The embed's query, in a fixed order, with what it opens with left out (so the code stays as short as the choice). */
export function embedQuery(c: EmbedChoice): string {
  const q: [string, string][] = [['sat', c.sat]];
  for (const n of alsoNums(c.also ?? [])) if (n !== c.sat) q.push(['also', n]);
  const O = EMBED_OPEN;
  if (c.span !== O.span && (EMBED_SPANS as readonly number[]).includes(c.span)) q.push(['span', String(c.span)]);
  if (c.site) {
    q.push(['site', c.site.lat.toFixed(4) + ',' + c.site.lon.toFixed(4)]);
    const name = cleanPlace(c.site.name);
    if (name) q.push(['place', name]);
    if (c.site.zone && ZONE.test(c.site.zone)) q.push(['zone', c.site.zone]);
  }
  if (c.tab !== O.tab) q.push(['tab', c.tab]);
  const layers = EMBED_LAYERS.filter(l => c.layers.includes(l));
  if (!sameList(layers, O.layers)) q.push(['layers', layers.join(',')]);
  if (c.trail !== O.trail) q.push(['trail', c.trail]);
  if (c.cam !== O.cam) q.push(['cam', c.cam]);
  if (c.surface !== O.surface && /^[a-z]{1,16}$/.test(c.surface)) q.push(['surface', c.surface]);
  if (c.colour !== O.colour) q.push(['colour', c.colour]);
  const f = c.flight;
  if (f && !sameFlight(f, FLY_OWN)) {
    if (f.point !== 'track') q.push(['point', f.point]);
    if (f.face !== '+Z') q.push(['face', EMBED_FACE_WORDS[f.face]]);
    if (!none(f.turn)) q.push(['turn', nums(f.turn)]);
    if (f.spin) q.push(['spin', nums(f.spin)]);
  }
  const ui = EMBED_UI.filter(k => c.ui.includes(k));
  if (!sameList(ui, O.ui)) q.push(['ui', ui.join(',')]);
  if (c.theme !== O.theme) q.push(['theme', c.theme]);
  const speed = Math.max(1, Math.min(MAX_SPEED, Math.round(c.speed)));
  if (speed !== O.speed) q.push(['speed', String(speed)]);
  /* commas in a list read plainer than %2C and are legal in a query, as the console writes its layers */
  return q.map(([k, v]) => k + '=' + encodeURIComponent(v).replace(/%2C/g, ',')).join('&');
}

/** The embed page's address on `origin` (the console's own origin, where embed.html is served beside index.html). */
export function embedUrl(origin: string, c: EmbedChoice): string {
  return origin.replace(/\/+$/, '') + '/embed.html?' + embedQuery(c);
}

export type EmbedSize = { fit: true; ratio: '16/9' | '4/3' | '1/1' | '2/1' } | { fit: false; width: number; height: number };

const attr = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** The <iframe> another page pastes: its address, a title for screen readers, a size (fixed, or the width of its column at a ratio), no
 *  border, loaded when it comes near, and full screen allowed (the globe's own button asks for it). */
export function iframeCode(url: string, title: string, size: EmbedSize): string {
  const dims = size.fit
    ? ' style="width:100%;aspect-ratio:' + size.ratio + ';border:0"'
    : ' width="' + Math.round(size.width) + '" height="' + Math.round(size.height) + '" style="border:0;max-width:100%"';
  return '<iframe src="' + attr(url) + '" title="' + attr(title) + '"' + dims + ' loading="lazy" allow="fullscreen" allowfullscreen></iframe>';
}

/** The whole console on the same spacecraft, site and view: the embed's address less the embed's own words. */
export function consoleUrl(origin: string, search: string): string {
  const p = new URLSearchParams(search);
  for (const k of ['ui', 'theme', 'speed', 'place', 'zone', 'point', 'face', 'turn', 'spin']) p.delete(k);
  const q = p.toString().replace(/%2C/g, ',');
  return origin.replace(/\/+$/, '') + '/' + (q ? '?' + q : '');
}
