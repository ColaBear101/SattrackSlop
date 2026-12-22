/* The plan as a link carries it (mission.html#plan=1&…): what the page needs to fly the same plan again, and to show it as it was
   left. It is kept in the address's fragment, which a browser never sends to a server; the page writes it there as the plan is
   edited (src/mission/state/link.svelte.ts), so a bookmark, a reload or a link sent to someone opens the same plan.

   Every number is written as the shortest decimal that reads back as the same double, and −0 as −0, so the plan read back is the
   plan written, bit for bit, and flies the same. A node's instant is written as milliseconds after the plan's start: that
   difference, and the sum that undoes it, are exact for any two instants within a factor of two of each other (Sterbenz's lemma);
   it is checked as it is written, and an instant that would not come back so is written whole, after an @.

   A link is read strictly: a value the page could not fly refuses it, naming the part that was wrong, and the page then starts as it
   always does; the view's own settings (its focus, the Lagrange pair) are dropped one at a time instead. Keys the page does not know
   are passed over. Pure: no DOM, nothing global but URLSearchParams, which every browser and Node have. */
import type { Dv } from './node';
import type { OwnOrbit } from './sources';
import { PRESET_ORDER, type PresetId } from './presets';
import { probeById } from '../../../shared/probes';

export const LINK_VERSION = 1;

/** where the craft starts, as a link names it: an orbit of the reader's own; a catalogue spacecraft, or an orbit designed in the
 *  console's planner, each with the element set the plan was made on (the catalogue's next set, or the designer's browser, is not
 *  that one); a lunar orbiter by its key; a probe by its id */
export type LinkSource =
  | { kind: 'own'; orbit: OwnOrbit }
  | { kind: 'catalogue'; satnum: string; name: string; l1: string; l2: string }
  | { kind: 'designed'; name: string; l1: string; l2: string }
  | { kind: 'lunar'; key: string }
  | { kind: 'probe'; id: string };

export type LinkPreset = PresetId | 'known' | 'custom';
/** the craft's mass and engine: kg, kg, s and N, and the preset they came from */
export interface LinkCraft { preset: LinkPreset; dry: number; fuel: number; isp: number; thrust: number }
/** the orbit wanted as wanted.ts keeps it (km above the body, radians to its own equator), and which of its transfers is chosen */
export interface LinkWanted { body: string; hp: number; ha: number; i: number; raan: number; argp: number; chosen: number }

export interface LinkPlan {
  /** the plan's start, UTC ms */
  start: number;
  source: LinkSource;
  craft: LinkCraft;
  /** in the order the plan keeps them; each instant UTC ms, each burn m/s */
  nodes: { t: number; dv: Dv }[];
  horizonDays: number;
  /** the check marks: the Sun in; the bodies left out (sorted, each once); the asteroid or comet in the sky, by its designation */
  sun: boolean;
  off: string[];
  small: string | null;
  wanted: LinkWanted | null;
  /** the view: what it looks at, the Lagrange pair chosen, whether its points are drawn and whether the view turns with it */
  focus: string;
  pair: string | null;
  lpoints: boolean;
  turning: boolean;
  /** how the plan is seen and edited: in 3D (full) or on Simple mode's flat map */
  mode: 'full' | 'simple';
}

/** the part of a link that could not be read */
export type LinkPart = 'version' | 'start' | 'source' | 'craft' | 'horizon' | 'nodes' | 'bodies' | 'wanted';
export type LinkRead = { ok: true; plan: LinkPlan } | { ok: false; why: 'newer' } | { ok: false; why: 'bad'; part: LinkPart };

/** at most this many nodes: a link with more is not one the page wrote */
export const LINK_MAX_NODES = 100;

/* ---- numbers, instants, element sets ------------------------------------------------------------------------------------------- */

/** a double as the shortest decimal that reads back as it (ECMAScript's Number to String), −0 kept */
const num = (x: number): string => (Object.is(x, -0) ? '-0' : String(x));
const NUM = /^-?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/;
function readNum(s: string | null): number | null {
  if (s === null || !NUM.test(s)) return null;
  const x = Number(s);
  return Number.isFinite(x) ? x : null;
}
/** exactly n numbers, comma-separated */
function readNums(s: string, n: number): number[] | null {
  const parts = s.split(',');
  if (parts.length !== n) return null;
  const out: number[] = [];
  for (const p of parts) { const x = readNum(p); if (x === null) return null; out.push(x); }
  return out;
}

const pad = (n: number, w: number): string => String(n).padStart(w, '0');
/** an instant as the link writes it: 20261030T120000Z for a whole second of the years 1000 to 9999 (the planner's start always is
 *  one), and otherwise its milliseconds */
function writeTime(ms: number): string {
  const d = new Date(ms), y = d.getUTCFullYear();
  if (!Number.isFinite(y) || ms % 1000 !== 0 || y < 1000 || y > 9999) return num(ms);
  return pad(y, 4) + pad(d.getUTCMonth() + 1, 2) + pad(d.getUTCDate(), 2) + 'T' +
    pad(d.getUTCHours(), 2) + pad(d.getUTCMinutes(), 2) + pad(d.getUTCSeconds(), 2) + 'Z';
}
/** the latest instant a Date holds, ms either side of 1970 */
const DATE_MAX = 8.64e15;
function readTime(s: string | null): number | null {
  if (s === null) return null;
  const m = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/.exec(s);
  if (m) {
    const [y, mo, d, h, mi, se] = m.slice(1).map(Number) as [number, number, number, number, number, number];
    const ms = Date.UTC(y, mo - 1, d, h, mi, se);
    /* the 30th of February, a 24th hour and the like do not come back as written */
    return writeTime(ms) === s ? ms : null;
  }
  const x = readNum(s);
  return x !== null && Math.abs(x) <= DATE_MAX ? x : null;
}

/** a node's instant: milliseconds after the plan's start where that comes back exactly, else whole after an @ */
function writeNodeTime(t: number, start: number): string {
  const d = t - start;
  return Object.is(start + d, t) ? num(d) : '@' + num(t);
}

/** a TLE line's checksum: its first 68 characters' digits summed, a minus sign counting as one, modulo ten */
function tleSum(l: string): boolean {
  let s = 0;
  for (let k = 0; k < 68; k++) {
    const c = l.charCodeAt(k);
    if (c >= 48 && c <= 57) s += c - 48;
    else if (c === 45) s += 1;
  }
  return s % 10 === l.charCodeAt(68) - 48;
}
const LINE = /^[\x20-\x7E]{69}$/;
/** two lines of an element set: 69 printable characters each, numbered 1 and 2, of one spacecraft, their checksums right */
function tleOk(l1: string | null, l2: string | null): l1 is string {
  return l1 !== null && l2 !== null && LINE.test(l1) && LINE.test(l2) && l1.startsWith('1 ') && l2.startsWith('2 ') &&
    l1.slice(2, 7) === l2.slice(2, 7) && tleSum(l1) && tleSum(l2);
}

/** a spacecraft's name: up to 200 characters, none of them a control character (the page writes those as spaces, linkName) */
const NAME = /^[^\u0000-\u001F\u007F]{1,200}$/;
/** a name as a link can carry it: its control characters as spaces, cut to 200 characters, never empty */
export const linkName = (s: string): string => s.replace(/[\u0000-\u001F\u007F]/g, ' ').slice(0, 200) || '?';
/** a body's id ('moon', 'mars', 'io'), a probe's, a lunar orbiter's key */
const ID = /^[a-z0-9][a-z0-9_-]{0,39}$/;
/** an asteroid's or a comet's designation (433, 1P) */
const SMALL = /^[0-9A-Za-z][0-9A-Za-z/-]{0,23}$/;
/** what the view looks at: a body, the craft, a small body by its id in the sky ('sb-433') */
const FOCUS = /^[A-Za-z0-9][A-Za-z0-9/-]{0,39}$/;
/** a Lagrange pair, by its two ids */
const PAIR = /^[A-Za-z0-9][A-Za-z0-9-]{0,39}\/[A-Za-z0-9][A-Za-z0-9/-]{0,39}$/;
const PRESETS_LINKED: readonly string[] = [...PRESET_ORDER, 'known', 'custom'];

/* ---- writing ------------------------------------------------------------------------------------------------------------------- */

/* , ; : / and @ are legal as they are in a fragment, and nothing to URLSearchParams's reading: written plain, so a link reads.
   Brackets and quotes stay escaped: a link pasted into Markdown or an attribute is not cut short by a name's "(ZARYA)". */
const SAFE = /%(?:2C|3B|3A|2F|40)/g;

/** The plan as the fragment of a link, without its '#': the same plan always the same text, every value in a fixed order. The
 *  craft, its start, its mass and the horizon are always written; nodes, check marks, the orbit wanted and the view's settings only
 *  when they are not the page's own defaults. */
export function writeLink(p: LinkPlan): string {
  const q: [string, string][] = [['plan', String(LINK_VERSION)], ['t', writeTime(p.start)]];
  const s = p.source;
  if (s.kind === 'own') {
    const o = s.orbit;
    q.push(['src', 'own'], ['orbit', [o.body, ...[o.hp, o.ha, o.i, o.raan, o.argp, o.nu].map(num)].join(',')]);
  } else if (s.kind === 'catalogue') q.push(['src', 'sat'], ['sat', s.satnum], ['name', s.name], ['l1', s.l1], ['l2', s.l2]);
  else if (s.kind === 'designed') q.push(['src', 'designed'], ['name', s.name], ['l1', s.l1], ['l2', s.l2]);
  else if (s.kind === 'lunar') q.push(['src', 'lunar'], ['lunar', s.key]);
  else q.push(['src', 'probe'], ['probe', s.id]);
  const c = p.craft;
  q.push(['craft', c.preset], ['mass', [c.dry, c.fuel, c.isp, c.thrust].map(num).join(',')], ['h', num(p.horizonDays)]);
  if (p.nodes.length) q.push(['nodes', p.nodes.map(n => [writeNodeTime(n.t, p.start), num(n.dv.p), num(n.dv.n), num(n.dv.r)].join(',')).join(';')]);
  if (p.sun) q.push(['sun', '1']);
  if (p.off.length) q.push(['off', [...new Set(p.off)].sort().join(',')]);
  if (p.small !== null) q.push(['small', p.small]);
  if (p.wanted) {
    const w = p.wanted;
    q.push(['want', [w.body, ...[w.hp, w.ha, w.i, w.raan, w.argp, w.chosen].map(num)].join(',')]);
  }
  if (p.focus !== 'earth') q.push(['focus', p.focus]);
  if (p.pair !== null) q.push(['pair', p.pair]);
  if (p.lpoints) q.push(['lp', '1']);
  if (p.turning) q.push(['turn', '1']);
  if (p.mode === 'simple') q.push(['mode', '2d']);
  return new URLSearchParams(q).toString().replace(SAFE, x => decodeURIComponent(x));
}

/* ---- reading ------------------------------------------------------------------------------------------------------------------- */

function readSource(q: URLSearchParams): LinkSource | null {
  const src = q.get('src');
  if (src === 'own') {
    const f = (q.get('orbit') ?? '').split(',');
    const body = f[0], x = f.length === 7 ? readNums(f.slice(1).join(','), 6) : null;
    if ((body !== 'earth' && body !== 'moon') || !x) return null;
    const [hp, ha, i, raan, argp, nu] = x as [number, number, number, number, number, number];
    return { kind: 'own', orbit: { body, hp, ha, i, raan, argp, nu } };
  }
  if (src === 'sat' || src === 'designed') {
    const name = q.get('name'), l1 = q.get('l1'), l2 = q.get('l2');
    if (name === null || !NAME.test(name) || !tleOk(l1, l2)) return null;
    if (src === 'designed') return { kind: 'designed', name, l1, l2: l2! };
    const sat = q.get('sat');
    return sat !== null && sat === l1.slice(2, 7).trim() ? { kind: 'catalogue', satnum: sat, name, l1, l2: l2! } : null;
  }
  if (src === 'lunar') {
    const key = q.get('lunar');
    return key !== null && ID.test(key) ? { kind: 'lunar', key } : null;
  }
  if (src === 'probe') {
    const id = q.get('probe');
    return id !== null && probeById(id) ? { kind: 'probe', id } : null;
  }
  return null;
}

function readCraft(preset: string | null, mass: string | null, source: LinkSource): LinkCraft | null {
  if (preset === null || !PRESETS_LINKED.includes(preset) || mass === null) return null;
  /* GCAT knows catalogue spacecraft and lunar orbiters alone */
  if (preset === 'known' && source.kind !== 'catalogue' && source.kind !== 'lunar') return null;
  const m = readNums(mass, 4);
  if (!m) return null;
  const [dry, fuel, isp, thrust] = m as [number, number, number, number];
  return dry > 0 && fuel >= 0 && isp > 0 && thrust > 0 ? { preset: preset as LinkPreset, dry, fuel, isp, thrust } : null;
}

function readNodes(s: string | null, start: number): { t: number; dv: Dv }[] | null {
  if (s === null) return [];
  const rows = s.split(';');
  if (rows.length > LINK_MAX_NODES) return null;
  const out: { t: number; dv: Dv }[] = [];
  for (const row of rows) {
    const f = row.split(',');
    if (f.length !== 4) return null;
    const whole = f[0]!.startsWith('@'), t0 = readNum(whole ? f[0]!.slice(1) : f[0]!), dv = readNums(f.slice(1).join(','), 3);
    if (t0 === null || !dv) return null;
    const t = whole ? t0 : start + t0;
    if (Math.abs(t) > DATE_MAX) return null;
    out.push({ t, dv: { p: dv[0]!, n: dv[1]!, r: dv[2]! } });
  }
  return out;
}

function readBodies(q: URLSearchParams): { sun: boolean; off: string[]; small: string | null } | null {
  const s = q.get('sun'), o = q.get('off'), sm = q.get('small');
  if (s !== null && s !== '1' && s !== '0') return null;
  const sun = s === '1';
  let off: string[] = [];
  if (o !== null) {
    off = o.split(',');
    /* the Earth is the craft's home and the Sun's mark is `sun`: neither is ever left out by name */
    if (!off.every(id => ID.test(id) && id !== 'earth' && id !== 'sun')) return null;
    off = [...new Set(off)].sort();
  }
  /* an asteroid or a comet is in the Sun's sky alone */
  if (sm !== null && (!SMALL.test(sm) || !sun)) return null;
  return { sun, off, small: sm };
}

/** the orbit wanted; null when the link has none, undefined when the one it has cannot be read */
function readWanted(s: string | null, sun: boolean): LinkWanted | null | undefined {
  if (s === null) return null;
  const f = s.split(','), body = f[0], x = f.length === 7 ? readNums(f.slice(1).join(','), 6) : null;
  /* about the Earth or the Moon; among the planets, about any body there but the Sun */
  if (!x || (body !== 'earth' && body !== 'moon' && !(sun && ID.test(body!) && body !== 'sun'))) return undefined;
  const [hp, ha, i, raan, argp, chosen] = x as [number, number, number, number, number, number];
  /* the orbit the craft is on, shown as the orbit wanted, can dip under the surface: only its apsides' order is the page's rule */
  if (ha < hp || !Number.isInteger(chosen) || chosen < 0 || chosen > 99) return undefined;
  return { body: body!, hp, ha, i, raan, argp, chosen };
}

const bad = (part: LinkPart): LinkRead => ({ ok: false, why: 'bad', part });

/** A fragment (with its '#' or without) as a plan: null when it is not a plan's link (none, '#lagrange', another page's fragment);
 *  refused when it is one the page cannot read, saying why. `horizons` are the horizons the page offers, in days. */
export function readLink(hash: string, o: { horizons: readonly number[] }): LinkRead | null {
  const h = hash.charAt(0) === '#' ? hash.slice(1) : hash;
  if (!h.startsWith('plan=')) return null;
  const q = new URLSearchParams(h);
  const v = q.get('plan') ?? '';
  if (v !== String(LINK_VERSION)) return /^[1-9]\d{0,5}$/.test(v) && Number(v) > LINK_VERSION ? { ok: false, why: 'newer' } : bad('version');
  const start = readTime(q.get('t'));
  if (start === null) return bad('start');
  const source = readSource(q);
  if (!source) return bad('source');
  const craft = readCraft(q.get('craft'), q.get('mass'), source);
  if (!craft) return bad('craft');
  const horizonDays = readNum(q.get('h'));
  if (horizonDays === null || !o.horizons.includes(horizonDays)) return bad('horizon');
  const nodes = readNodes(q.get('nodes'), start);
  if (!nodes) return bad('nodes');
  const bodies = readBodies(q);
  if (!bodies) return bad('bodies');
  const wanted = readWanted(q.get('want'), bodies.sun);
  if (wanted === undefined) return bad('wanted');
  const focus = q.get('focus'), pair = q.get('pair');
  return {
    ok: true,
    plan: {
      start, source, craft, nodes, horizonDays, ...bodies, wanted,
      focus: focus !== null && FOCUS.test(focus) ? focus : 'earth',
      pair: pair !== null && PAIR.test(pair) ? pair : null,
      lpoints: q.get('lp') === '1', turning: q.get('turn') === '1', mode: q.get('mode') === '2d' ? 'simple' : 'full'
    }
  };
}

/* ---- when the address is written ----------------------------------------------------------------------------------------------- */

export interface LinkTimers { now(): number; set(fn: () => void, ms: number): unknown; clear(h: unknown): void }

/** When the page writes the link to the address bar: once the plan has been still for `quiet` ms, and never sooner than `gap` ms
 *  after the last time (Safari refuses a page more than a hundred address changes in thirty seconds, and a held handle changes the
 *  plan every frame). `offer` gives it the link as it is now; `flush` writes what waits at once (a copy of the link asked for);
 *  `settle` says the page already holds this one (as it was opened, or as the reader changed it by hand), so it is not written. */
export function linkWriter(write: (s: string) => void, timers: LinkTimers, quiet = 300, gap = 1000) {
  let wanted: string | null = null, written: string | null = null, timer: unknown = null, last = -Infinity;
  const stop = (): void => { if (timer !== null) { timers.clear(timer); timer = null; } };
  const put = (): void => {
    if (wanted !== null && wanted !== written) { write(wanted); written = wanted; last = timers.now(); }
    wanted = null;
  };
  const fire = (): void => {
    timer = null;
    const wait = last + gap - timers.now();
    if (wait > 0) { timer = timers.set(fire, wait); return; }
    put();
  };
  return {
    offer(s: string): void { wanted = s; stop(); timer = timers.set(fire, quiet); },
    flush(): void { stop(); put(); },
    settle(s: string): void { stop(); wanted = null; written = s; },
    /** the link last written or settled */
    get written(): string | null { return written; }
  };
}
