import type { StageTab } from './prefs.svelte';

/* The address bar as part of the state: a link carries the spacecraft, the window and the site, so what one
   reader saw is what the next reader opens. `?tle=embedded` (the assignment snapshot) is left exactly as it is.
   Everything here is optional and validated; a hand-edited URL can only ever select among valid states. */

export interface UrlState {
  sat?: string;                          // a NORAD id, as in a TLE
  span?: number;                         // window length in hours
  site?: { lat: number; lon: number };
  tab?: StageTab;
}

export const SPANS = [6, 12, 24, 72, 168] as const;

export function readUrl(search = location.search): UrlState {
  const p = new URLSearchParams(search);
  const out: UrlState = {};
  const sat = p.get('sat');
  /* CHANGED (L97): six digits, written as the catalogue writes a number (five, zero-padded) or plain past 99999 */
  if (sat && /^\d{1,6}$/.test(sat)) out.sat = Number(sat) <= 99999 ? String(Number(sat)).padStart(5, '0') : String(Number(sat));
  const span = Number(p.get('span'));
  if ((SPANS as readonly number[]).includes(span)) out.span = span;
  const m = /^(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)$/.exec(p.get('site') || '');
  if (m) {
    const lat = Number(m[1]), lon = Number(m[2]);
    if (Math.abs(lat) <= 90 && Math.abs(lon) <= 180) out.site = { lat, lon };
  }
  const tab = p.get('tab');
  if (tab === 'globe' || tab === 'map') out.tab = tab;
  return out;
}

/** Update the address bar without adding history entries. Defaults are omitted so the plain URL stays plain. */
export function writeUrl(s: UrlState, defaults: { span: number; atHome: boolean }): void {
  const p = new URLSearchParams(location.search);
  const set = (k: string, v: string | null) => (v === null ? p.delete(k) : p.set(k, v));
  set('sat', s.sat ?? null);
  set('span', s.span !== undefined && s.span !== defaults.span ? String(s.span) : null);
  set('site', s.site && !defaults.atHome ? s.site.lat.toFixed(4) + ',' + s.site.lon.toFixed(4) : null);
  set('tab', s.tab ?? null);
  replace(p);
}

function replace(p: URLSearchParams): void {
  /* the layer list's commas are legal in a query and read plainer than %2C: `layers=earth,catalogue` (the site's stay as they were) */
  const q = p.toString().replace(/(^|&)layers=[^&]*/, m => m.replace(/%2C/g, ','));
  const url = location.pathname + (q ? '?' + q : '') + location.hash;
  if (url !== location.pathname + location.search + location.hash) history.replaceState(history.state, '', url);   // the state is kept: the AR view's own entry lives in it
}

/* The globe's view in the link (CHANGES-FROM-LEGACY.md, L96): the Layers panel's switches, its trail, surface and catalogue colouring, and
   the camera, so a link opens the globe as it was shared. Each is written only when it is not what the page opens with, and read only when
   it is one of the values below; anything else in the address is passed over, as for the spacecraft and the site. The observer's pin is
   `pin` in the list, since `site` is the observer's own parameter. */
export const LINK_LAYERS = ['earth', 'catalogue', 'pin', 'footprint', 'frame', 'elements', 'constellations', 'borders'] as const;   // CHANGED (L114): the borders
export type LinkLayer = (typeof LINK_LAYERS)[number];
export const LINK_TRAILS = ['off', '30m', 'orbit', '6h', '24h'] as const;
export const LINK_CAMS = ['sat', 'free', 'site', 'close', 'onboard', 'pov'] as const;
export const LINK_COLOURS = ['one', 'orbit', 'type', 'purpose'] as const;

export interface ViewLink {
  layers: LinkLayer[];
  trail: (typeof LINK_TRAILS)[number];
  cam: (typeof LINK_CAMS)[number];
  /** a surface's key; the globe takes it only if it is one it offers */
  surface: string;
  colour: (typeof LINK_COLOURS)[number];
}

const pick = <T extends string>(list: readonly T[], v: string | null): T | undefined => list.find(x => x === v);

export function readView(search = location.search): Partial<ViewLink> {
  const p = new URLSearchParams(search);
  const out: Partial<ViewLink> = {};
  const layers = p.get('layers');
  if (layers !== null) out.layers = LINK_LAYERS.filter(k => layers.split(',').includes(k));   // `layers=` alone: every switch off
  const trail = pick(LINK_TRAILS, p.get('trail')); if (trail) out.trail = trail;
  const cam = pick(LINK_CAMS, p.get('cam')); if (cam) out.cam = cam;
  const surface = p.get('surface'); if (surface && /^[a-z]{1,16}$/.test(surface)) out.surface = surface;
  const colour = pick(LINK_COLOURS, p.get('colour')); if (colour) out.colour = colour;
  return out;
}

/** Write the globe's view into the address, beside whatever else is there; a value that is the page's own opening one is left out. */
export function writeView(v: ViewLink, defaults: ViewLink): void {
  const p = new URLSearchParams(location.search);
  const set = (k: string, val: string, d: string) => (val === d ? p.delete(k) : p.set(k, val));
  set('layers', v.layers.join(','), defaults.layers.join(','));
  set('trail', v.trail, defaults.trail);
  set('cam', v.cam, defaults.cam);
  set('surface', v.surface, defaults.surface);
  set('colour', v.colour, defaults.colour);
  replace(p);
}
