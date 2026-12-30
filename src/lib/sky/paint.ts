/* What the AR view's sky looks like (CHANGES-FROM-LEGACY.md, L115): stars, constellation figures, planets, the Moon and Saturn's rings
 * close up, deep-sky objects, meteor radiants and satellites, each drawn on the 2D context it is handed, at the place it is handed.
 *
 * Nothing here knows the time, the observer or the page: atlas.ts works out where things are and calls these. A drawing is a function
 * of its arguments alone (no clock, no randomness), so a still view is a still picture, which the picture the reader saves relies on. */
import type { V3 } from './frame';

export interface Pt { x: number; y: number; front: boolean }
/** the view: its size in CSS pixels, its focal length in them, and where a unit ENU direction falls */
export interface View { W: number; H: number; F: number; fwd: readonly number[]; project(v: readonly number[]): Pt }
type Ctx = CanvasRenderingContext2D;

const RAD = Math.PI / 180, TAU = 2 * Math.PI;
const clamp = (lo: number, hi: number, v: number): number => Math.max(lo, Math.min(hi, v));
export const smooth = (a: number, b: number, v: number): number => { const t = clamp(0, 1, (v - a) / (b - a)); return t * t * (3 - 2 * t); };
const HALO = 'rgba(5,9,12,.55)';
const within = (q: Pt, w: View, m: number): boolean => q.front && q.x > -m && q.y > -m && q.x < w.W + m && q.y < w.H + m;

/** A star's colour from its B-V, blue-white through white to orange, in twentieths of a magnitude. */
const colours = new Map<number, string>();
export function starColour(bv: number): string {
  const key = Math.round(bv * 20);
  let c = colours.get(key);
  if (!c) {
    const t = clamp(0, 1, (key / 20 + 0.3) / 2), a = [170, 196, 255], b = [255, 250, 240], d = [255, 196, 140];
    const mix = (p: number[], q: number[], k: number) => p.map((x, i) => Math.round(x + (q[i]! - x) * k));
    c = 'rgb(' + (t < 0.5 ? mix(a, b, t * 2) : mix(b, d, t * 2 - 1)).join(',') + ')';
    colours.set(key, c);
  }
  return c;
}
/** How dim the air near the ground makes a star: nothing at the horizon, all of it ten degrees up. */
export const air = (u: number): number => smooth(-1, 10, Math.asin(clamp(-1, 1, u)) / RAD);

/** One star. `gain` is how much the lens has narrowed (1 at the camera's own), which makes the faint ones worth drawing. */
export function star(ctx: Ctx, q: Pt, mag: number, bv: number, alpha: number, gain: number): void {
  const deep = 2.5 * Math.log10(gain);
  const a = clamp(0, 1, (7 + deep - mag) / 4.2) * alpha;
  if (a < 0.04) return;
  const r = clamp(0.65, 4.4, 2.95 - 0.44 * mag + 0.3 * deep);
  ctx.globalAlpha = a; ctx.fillStyle = starColour(bv);
  ctx.beginPath(); ctx.arc(q.x, q.y, r, 0, TAU); ctx.fill();
  if (mag < 1.2) {                                               // the brightest have a little glow, so that they stand out as they do
    ctx.globalAlpha = a * 0.16;
    ctx.beginPath(); ctx.arc(q.x, q.y, r * 2.6, 0, TAU); ctx.fill();
  }
}

/** The fainter stars' file (scripts/bake/bake-stars.py, L100): J2000 unit vectors, magnitude and B-V, five numbers a star, brightest first. */
export function readFaint(buf: ArrayBuffer): Float32Array {
  const dv = new DataView(buf), n = Math.floor(buf.byteLength / 6), out = new Float32Array(n * 5);
  for (let i = 0; i < n; i++) {
    const o = i * 6, ra = dv.getUint16(o, true) / 65536 * TAU, dec = dv.getInt16(o + 2, true) / 32767 * Math.PI / 2, c = Math.cos(dec);
    out.set([c * Math.cos(ra), c * Math.sin(ra), Math.sin(dec), 5.5 + dv.getUint8(o + 4) / 100, dv.getUint8(o + 5) / 80 - 0.5], i * 5);
  }
  return out;
}

/** A figure's lines, each point already an ENU direction: broken behind the view, and cut at the horizon. */
export function figure(ctx: Ctx, w: View, lines: readonly (readonly V3[])[], colour: string, alpha: number): boolean {
  let any = false;
  ctx.beginPath();
  for (const l of lines) for (let i = 1; i < l.length; i++) {
    let a = l[i - 1]!, b = l[i]!;
    if (a[2] < 0 && b[2] < 0) continue;
    if (a[2] < 0 || b[2] < 0) {
      const k = a[2] / (a[2] - b[2]), c: V3 = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, 0];
      if (a[2] < 0) a = c; else b = c;
    }
    const p = w.project(a), q = w.project(b);
    if (!p.front || !q.front) continue;
    if (Math.max(p.x, q.x) < 0 || Math.max(p.y, q.y) < 0 || Math.min(p.x, q.x) > w.W || Math.min(p.y, q.y) > w.H) continue;
    /* a gap at each end, so that the line leads to the star and does not cross it out */
    const dx = q.x - p.x, dy = q.y - p.y, n = Math.hypot(dx, dy), g = n > 16 ? 5 / n : 0;
    ctx.moveTo(p.x + dx * g, p.y + dy * g); ctx.lineTo(q.x - dx * g, q.y - dy * g);
    any = true;
  }
  if (any) { ctx.globalAlpha = alpha; ctx.lineWidth = 1.1; ctx.strokeStyle = colour; ctx.stroke(); ctx.globalAlpha = 1; }
  return any;
}

/** A disc r pixels across its half, lit from the screen angle `towards` (radians, y down), `k` of it lit: the planets, and the Moon when
 *  there is no picture of it to be had. */
export function disc(ctx: Ctx, q: Pt, r: number, k: number, towards: number, colour: string, dark: string): void {
  ctx.save();
  ctx.translate(q.x, q.y); ctx.rotate(towards);
  ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fillStyle = dark; ctx.fill();
  ctx.beginPath(); ctx.arc(0, 0, r, -Math.PI / 2, Math.PI / 2);
  for (let i = 0; i <= 32; i++) { const p = Math.PI / 2 - i / 32 * Math.PI; ctx.lineTo(-(2 * k - 1) * r * Math.cos(p), r * Math.sin(p)); }
  ctx.closePath(); ctx.fillStyle = colour; ctx.fill();
  if (r > 6) {                                                   // a ball is dimmer at its edge than in its middle
    const g = ctx.createRadialGradient(0, 0, r * 0.35, 0, 0, r);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.75, 'rgba(0,0,0,.12)'); g.addColorStop(1, 'rgba(0,0,0,.5)');
    ctx.fillStyle = g; ctx.fill();
  }
  ctx.restore();
}

/** Jupiter's belts or Saturn's rings are square to the pole: `pole` is its screen angle (radians, y down), `open` the sine of how far
 *  the Earth stands above the planet's equator, positive with the north pole towards us. */
export function belts(ctx: Ctx, q: Pt, r: number, pole: number, open: number): void {
  ctx.save();
  ctx.translate(q.x, q.y); ctx.rotate(pole + Math.PI / 2);
  ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.clip();
  ctx.strokeStyle = 'rgba(150,104,70,.55)';
  for (const [lat, w] of [[-17, 0.17], [13, 0.2], [-38, 0.07], [36, 0.07]] as const) {
    const y = -Math.sin(lat * RAD) * r * Math.sqrt(1 - open * open), a = Math.cos(lat * RAD) * r;
    ctx.lineWidth = w * r;
    ctx.beginPath(); ctx.ellipse(0, y, a, Math.max(0.5, a * Math.abs(open)), 0, open >= 0 ? 0 : Math.PI, open >= 0 ? Math.PI : TAU); ctx.stroke();
  }
  ctx.restore();
}
/** Saturn's rings, from 1.24 to 2.27 of its radius, with the Cassini division; `front` is the half this side of the globe. */
export function rings(ctx: Ctx, q: Pt, r: number, pole: number, open: number, front: boolean): void {
  ctx.save();
  ctx.translate(q.x, q.y); ctx.rotate(pole + Math.PI / 2);
  const near = open >= 0 ? front : !front, k = Math.max(0.012, Math.abs(open));
  for (const [a, b, c] of [[1.24, 1.53, 'rgba(168,150,120,.55)'], [1.53, 1.95, 'rgba(232,212,172,.95)'], [2.03, 2.27, 'rgba(202,182,146,.85)']] as const) {
    /* a band as wide as the ring at its ends and foreshortened at its middle: the outline of two half-ellipses */
    ctx.beginPath();
    ctx.ellipse(0, 0, b * r, b * r * k, 0, near ? 0 : Math.PI, near ? Math.PI : TAU);
    ctx.ellipse(0, 0, a * r, a * r * k, 0, near ? Math.PI : TAU, near ? 0 : Math.PI, true);
    ctx.closePath(); ctx.fillStyle = c; ctx.fill();
  }
  ctx.restore();
}

export const PLANET_LOOK: Record<string, { c: string; dark: string }> = {
  mercury: { c: '#D8CDBE', dark: '#3A3632' }, venus: { c: '#FFF6DC', dark: '#4A463A' }, mars: { c: '#FF9C6A', dark: '#4A2A1C' },
  jupiter: { c: '#F6E6C8', dark: '#4A4234' }, saturn: { c: '#F2DDA6', dark: '#463E2C' }, uranus: { c: '#BDEBEE', dark: '#2A4042' },
  neptune: { c: '#9CB8FF', dark: '#24304A' }
};

/** A deep-sky object `r` pixels across its half: its outline where that is large enough to see, and a mark where it is not; dashed, since
 *  none of them has an edge. A galaxy whose lie is known is an ellipse, `flat` its width over its length and `along` the screen angle of
 *  its long axis; anything else is a circle. */
export function deep(ctx: Ctx, q: Pt, r: number, flat: number, along: number | null, alpha: number, colour: string): void {
  const s = Math.max(5, r);
  ctx.globalAlpha = alpha; ctx.lineWidth = 1.2; ctx.strokeStyle = colour;
  ctx.beginPath();
  if (along !== null) ctx.ellipse(q.x, q.y, s, Math.max(2.5, s * flat), along, 0, TAU);
  else ctx.arc(q.x, q.y, s, 0, TAU);
  ctx.setLineDash([2.5, 2.5]); ctx.stroke(); ctx.setLineDash([]);
  ctx.globalAlpha = 1;
}

/** Where a shower's meteors stream from: short strokes away from a centre. */
export function radiant(ctx: Ctx, q: Pt, alpha: number, colour: string): void {
  ctx.globalAlpha = alpha; ctx.lineWidth = 1.4; ctx.strokeStyle = colour;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * TAU + 0.2, c = Math.cos(a), s = Math.sin(a), o = i % 2 ? 13 : 18;
    ctx.moveTo(q.x + c * 7, q.y + s * 7); ctx.lineTo(q.x + c * o, q.y + s * o);
  }
  ctx.stroke(); ctx.globalAlpha = 1;
}

/** A satellite and the way it is going: a dot with a tail behind it while the Sun is on it, an open ring in the Earth's shadow. */
export function sat(ctx: Ctx, q: Pt, on: Pt, lit: boolean, bright: number, alpha: number, colour: string): void {
  const dx = on.x - q.x, dy = on.y - q.y, n = Math.hypot(dx, dy) || 1, ux = dx / n, uy = dy / n;
  ctx.globalAlpha = alpha;
  if (on.front) {
    ctx.beginPath(); ctx.moveTo(q.x - ux * 5, q.y - uy * 5); ctx.lineTo(q.x - ux * 17, q.y - uy * 17);
    ctx.lineWidth = 3.5; ctx.strokeStyle = HALO; ctx.stroke();
    ctx.lineWidth = 1.5; ctx.strokeStyle = colour; ctx.stroke();
  }
  ctx.beginPath(); ctx.arc(q.x, q.y, lit ? bright : 3, 0, TAU);
  if (lit) { ctx.lineWidth = 2.5; ctx.strokeStyle = HALO; ctx.stroke(); ctx.fillStyle = colour; ctx.fill(); }
  else { ctx.lineWidth = 3.5; ctx.strokeStyle = HALO; ctx.stroke(); ctx.lineWidth = 1.4; ctx.strokeStyle = colour; ctx.stroke(); }
  ctx.globalAlpha = 1;
}

/** What is chosen: four corners round it. */
export function chosen(ctx: Ctx, q: Pt, r: number, colour: string): void {
  const s = Math.max(13, r + 7), k = 6;
  ctx.beginPath();
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
    ctx.moveTo(q.x + a * (s - k), q.y + b * s); ctx.lineTo(q.x + a * s, q.y + b * s); ctx.lineTo(q.x + a * s, q.y + b * (s - k));
  }
  ctx.lineWidth = 4.5; ctx.strokeStyle = HALO; ctx.stroke(); ctx.lineWidth = 2; ctx.strokeStyle = colour; ctx.stroke();
}

/* ---- the Moon, close up -------------------------------------------------------------------------------------------------------- */
export interface MoonMap { w: number; h: number; d: Uint8ClampedArray }
/** The Moon as it is turned and lit: NASA's map on a sphere, seen along `v` with the picture's right and up, its pole and prime meridian and
 *  the Sun all unit ENU directions. The regolith's law (Lommel-Seeliger), as the globe draws it. `size` pixels square, straight into `out`. */
export function moonFace(out: Uint8ClampedArray, size: number, map: MoonMap, o: { v: V3; right: V3; up: V3; pole: V3; prime: V3; sun: V3; /** 1 in a daylit sky, in which the dark part is lost */ day: number }): void {
  const { v, right, up, pole, prime, sun, day } = o;
  const east: V3 = [pole[1] * prime[2] - pole[2] * prime[1], pole[2] * prime[0] - pole[0] * prime[2], pole[0] * prime[1] - pole[1] * prime[0]];
  const c = (size - 1) / 2, R = size / 2 - 1;
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const x = (i - c) / R, y = (c - j) / R, rr = x * x + y * y, k = (j * size + i) * 4;
    if (rr > 1) { out[k + 3] = 0; continue; }
    const z = Math.sqrt(1 - rr);
    const nx = right[0] * x + up[0] * y - v[0] * z, ny = right[1] * x + up[1] * y - v[1] * z, nz = right[2] * x + up[2] * y - v[2] * z;
    const lat = Math.asin(clamp(-1, 1, nx * pole[0] + ny * pole[1] + nz * pole[2]));
    const lon = Math.atan2(nx * east[0] + ny * east[1] + nz * east[2], nx * prime[0] + ny * prime[1] + nz * prime[2]);
    const tx = Math.min(map.w - 1, Math.floor((lon / TAU + 0.5) * map.w)), ty = Math.min(map.h - 1, Math.floor((0.5 - lat / Math.PI) * map.h));
    const t = (ty * map.w + tx) * 4, mu0 = nx * sun[0] + ny * sun[1] + nz * sun[2];
    const light = mu0 > 0 ? Math.min(1.15, 2 * mu0 / (mu0 + z + 1e-3)) : 0, e = 0.05 + light;
    out[k] = map.d[t]! * e * 1.25; out[k + 1] = map.d[t + 1]! * e * 1.22; out[k + 2] = map.d[t + 2]! * e * 1.16;
    out[k + 3] = 255 * clamp(0, 1, (1 - Math.sqrt(rr)) * R) * (1 - 0.92 * day * (1 - Math.min(1, light * 3)));
  }
}
