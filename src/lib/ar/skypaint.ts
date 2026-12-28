/* The drawn sky (CHANGES-FROM-LEGACY.md, L91): what the AR view paints behind its lines when there is no camera's picture - the camera
 * declined, none on the back, in use, only a front one, no camera for pages, or the desktop's mouse-look sky (L90) - in place of black.
 *
 * It is a picture of the sky at the observer and the instant the view shows, not a measurement: the colour of the air from the Sun's
 * height (day blue, deepest overhead, pale at the horizon and bright round the Sun; the orange and the violet of twilight, warm on the
 * Sun's side; night), the ground below the horizon lit to match, and at night the page's own star catalogue (the sky data the globe
 * draws, HYG to V 5.5), placed by sidereal time and faded into the twilight and the murk at the horizon. Its positions are J2000's,
 * drawn without precession (a third of a degree in 2026, under a star's dot at the view's lens), and nothing here moves a number the
 * page computes.
 *
 * Pure: no DOM and no globals. It draws on the 2D context it is handed, with a small canvas of the caller's for the air, which is painted
 * a cell at a time and stretched over the view (the air has no edges for the stretch to blur).
 */

type V3 = [number, number, number];
export interface Cam { fwd: number[]; right: number[]; up: number[] }
export interface SkyCtx {
  setTransform(a: number, b: number, c: number, d: number, e: number, f: number): void;
  drawImage(img: unknown, x: number, y: number, w: number, h: number): void;
  imageSmoothingEnabled: boolean;
  globalAlpha: number;
  fillStyle: string | CanvasGradient | CanvasPattern;
  beginPath(): void;
  arc(x: number, y: number, r: number, a0: number, a1: number): void;
  fill(): void;
}
/** the caller's small canvas for the air, and its 2D context */
export interface AirBuffer { cv: { width: number; height: number }; ctx: { createImageData(w: number, h: number): ImageData; putImageData(d: ImageData, x: number, y: number): void } }

const RAD = Math.PI / 180;
const clamp = (lo: number, hi: number, v: number) => Math.max(lo, Math.min(hi, v));
const smooth = (a: number, b: number, v: number) => { const t = clamp(0, 1, (v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const add = (a: V3, b: V3, k: number): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];

/* The palettes, in 0-255 sRGB: overhead, at the horizon away from the Sun, at the horizon under the Sun, and the ground. */
const DAY = { zen: [44, 104, 196] as V3, hor: [168, 204, 236] as V3, sunHor: [236, 238, 240] as V3, ground: [62, 70, 58] as V3 };
const TWI = { zen: [28, 40, 92] as V3, hor: [96, 84, 132] as V3, sunHor: [246, 148, 74] as V3, ground: [26, 26, 32] as V3 };
const NIGHT = { zen: [4, 7, 14] as V3, hor: [12, 18, 32] as V3, sunHor: [16, 22, 38] as V3, ground: [5, 7, 9] as V3 };
const GLOW: V3 = [255, 246, 220];

/** How much of each palette: the day from a Sun 4 degrees below the horizon to 8 above, twilight round the Sun a few degrees down, and
 *  night once it is 16 degrees down. */
function weights(sunEl: number): [number, number, number] {
  const day = smooth(-4, 8, sunEl);
  const night = 1 - smooth(-16, -6, sunEl);
  const twi = Math.max(0, 1 - day - night);
  return [day, twi, night];
}

/** The colour of the air looking along the unit ENU vector v, with the Sun along s at elevation sunEl. */
export function airColour(v: number[], s: number[], sunEl: number): V3 {
  const [wd, wt, wn] = weights(sunEl);
  const el = Math.asin(clamp(-1, 1, v[2]!)) / RAD;
  const cosG = v[0]! * s[0]! + v[1]! * s[1]! + v[2]! * s[2]!;
  if (el < 0) {
    const c = add(add(scale3(DAY.ground, wd), TWI.ground, wt), NIGHT.ground, wn);
    return mix(c, scale3(c, 0.7), smooth(0, 30, -el));          // a little darker looking down, away from the skyline
  }
  /* how far towards the horizon (1 there, 0 overhead), and how near the Sun's side of the horizon (by azimuth) */
  const h = Math.pow(1 - el / 90, 3);
  const hs = Math.hypot(s[0]!, s[1]!) || 1, hv = Math.hypot(v[0]!, v[1]!) || 1;
  const azNear = clamp(-1, 1, (v[0]! * s[0]! + v[1]! * s[1]!) / (hs * hv)) * 0.5 + 0.5;
  const pal = (p: typeof DAY): V3 => mix(p.zen, mix(p.hor, p.sunHor, Math.pow(azNear, 3)), h);
  let c = add(add(scale3(pal(DAY), wd), pal(TWI), wt), pal(NIGHT), wn);
  /* the bright air round the Sun, by day and in the twilight's first degrees */
  if (sunEl > -6) {
    const g = Math.exp((cosG - 1) / 0.02) * 0.55 + Math.exp((cosG - 1) / 0.25) * 0.18;
    c = mix(c, GLOW, clamp(0, 1, g * smooth(-6, 2, sunEl)));
  }
  return c;
}
function scale3(a: V3, k: number): V3 { return [a[0] * k, a[1] * k, a[2] * k]; }

/** Paints the air and the ground over the whole view: each cell of the small canvas is the colour along the direction through its middle. */
export function paintAir(ctx: SkyCtx, buf: AirBuffer, o: { W: number; H: number; dpr: number; cam: Cam; F: number; cx: number; cy: number; sun: V3; sunEl: number;
  unproject: (cam: Cam, x: number, y: number, F: number, cx: number, cy: number) => number[];
  /** the Milky Way's brightness along a direction, 0 to 1, where there is one to draw (L115) */
  extra?: ((v: number[]) => number) | null }): void {
  /* 96 cells across, and no cell smaller than 8 px: on a phone held upright that is a quarter of the work, for air that is smooth anyway */
  const gw = Math.max(40, Math.min(96, Math.round(o.W / 8))), gh = Math.max(24, Math.round(gw * o.H / Math.max(1, o.W)));
  if (buf.cv.width !== gw || buf.cv.height !== gh) { buf.cv.width = gw; buf.cv.height = gh; }
  const img = buf.ctx.createImageData(gw, gh), d = img.data;
  for (let j = 0; j < gh; j++) {
    const y = (j + 0.5) / gh * o.H;
    for (let i = 0; i < gw; i++) {
      const x = (i + 0.5) / gw * o.W;
      const v = o.unproject(o.cam, x, y, o.F, o.cx, o.cy), c = airColour(v, o.sun, o.sunEl);
      const k = (j * gw + i) * 4;
      if (o.extra) { const m = v[2]! > 0 ? o.extra(v) : 0; if (m > 0) { c[0] += 62 * m; c[1] += 64 * m; c[2] += 72 * m; } }
      d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2]; d[k + 3] = 255;
    }
  }
  buf.ctx.putImageData(img, 0, 0);
  ctx.setTransform(o.dpr, 0, 0, o.dpr, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(buf.cv, 0, 0, o.W, o.H);
}

/** The star catalogue (sky-data.ts STAR_DATA), unpacked: right ascension and declination in degrees, V magnitude, B-V. */
export function parseStars(s: string): Float32Array {
  const n = s.split(',');
  const out = new Float32Array(n.length - (n.length % 4));
  for (let i = 0; i + 3 < n.length; i += 4) {
    out[i] = +n[i]! / 100; out[i + 1] = +n[i + 1]! / 100; out[i + 2] = +n[i + 2]! / 10; out[i + 3] = +n[i + 3]! / 100;
  }
  return out;
}

/** How much the stars show with the Sun at sunEl: none in the day, coming out through the twilight. */
export const starsShow = (sunEl: number): number => 1 - smooth(-12, -4, sunEl);

/** A star's colour from its B-V: blue-white to orange, as the eye has them. */
function starRGB(bv: number): string {
  const t = clamp(0, 1, (bv + 0.3) / 2.0);
  const c = mix(mix([170, 196, 255], [255, 250, 240], clamp(0, 1, t * 2)), [255, 196, 140], clamp(0, 1, t * 2 - 1));
  return 'rgb(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ')';
}
const rgbCache = new Map<number, string>();

/** Greenwich mean sidereal time in degrees at ms (UTC). */
export function gmstDeg(ms: number): number {
  const jd = ms / 86400000 + 2440587.5;
  return (((280.46061837 + 360.98564736629 * (jd - 2451545)) % 360) + 360) % 360;
}

/* ---- the Moon (L92) ---------------------------------------------------------------------------------------------------------------
 * From lib/core/moon (the Moon pages' ephemeris: geocentric, equatorial, mean equator and equinox of date, km), seen from the observer:
 * the observer's place on a round Earth turned by the mean sidereal time, which is measured from the same equinox, taken off the Moon's,
 * so the parallax (up to a degree at the horizon) is in. The phase is the ephemeris's lit share, and the lit side faces the Sun as the
 * screen shows it. */
const RE_KM = 6378.137, MOON_KM = 1737.4;

/** The Moon from the observer: a unit ENU vector, its elevation in degrees and its angular radius in degrees. */
export function moonTopo(eci: number[], ms: number, lat: number, lon: number): { v: number[]; el: number; radiusDeg: number } {
  const th = (gmstDeg(ms) + lon) * RAD, ph = lat * RAD;
  const ct = Math.cos(th), st = Math.sin(th), cp = Math.cos(ph), sp = Math.sin(ph);
  const x = eci[0]! - RE_KM * cp * ct, y = eci[1]! - RE_KM * cp * st, z = eci[2]! - RE_KM * sp;
  const e = -st * x + ct * y, n = -sp * ct * x - sp * st * y + cp * z, u = cp * ct * x + cp * st * y + sp * z;
  const d = Math.hypot(e, n, u) || 1;
  return { v: [e / d, n / d, u / d], el: Math.asin(clamp(-1, 1, u / d)) / RAD, radiusDeg: Math.asin(Math.min(1, MOON_KM / d)) / RAD };
}

export interface MoonCtx extends SkyCtx {
  save(): void; restore(): void; translate(x: number, y: number): void; rotate(a: number): void;
  moveTo(x: number, y: number): void; lineTo(x: number, y: number): void; closePath(): void;
  strokeStyle: string | CanvasGradient | CanvasPattern; lineWidth: number; stroke(): void;
}

/** Draws the Moon's disc at (x, y), radius r px, lit share k (0 new, 1 full), its lit side towards the screen angle `towards` (radians,
 *  from +x, y down): the unlit part faint, as earthshine and the air show it, the lit part the regolith's grey-white. */
export function paintMoon(ctx: MoonCtx, o: { dpr: number; x: number; y: number; r: number; k: number; towards: number; day: number }): void {
  const r = o.r, k = clamp(0, 1, o.k);
  ctx.setTransform(o.dpr, 0, 0, o.dpr, 0, 0);
  ctx.save();
  ctx.translate(o.x, o.y); ctx.rotate(o.towards);
  ctx.globalAlpha = 1 - 0.75 * o.day;                         // the dark part is lost in a daylit sky
  ctx.beginPath(); ctx.arc(0, 0, r, 0, 2 * Math.PI); ctx.fillStyle = 'rgba(40,46,56,0.55)'; ctx.fill();
  ctx.globalAlpha = 1;
  /* the lit part: the limb's half towards the Sun, and back along the terminator, a half-ellipse whose half-width is r(2k - 1) */
  ctx.beginPath();
  ctx.arc(0, 0, r, -Math.PI / 2, Math.PI / 2);
  for (let i = 0; i <= 24; i++) {
    const p = Math.PI / 2 - i / 24 * Math.PI;
    ctx.lineTo(-(2 * k - 1) * r * Math.cos(p), r * Math.sin(p));
  }
  ctx.closePath();
  ctx.fillStyle = '#ECE8DC'; ctx.fill();
  ctx.beginPath(); ctx.arc(0, 0, r, 0, 2 * Math.PI); ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(5,9,12,.45)'; ctx.stroke();
  ctx.restore();
}

/** Draws the stars that are up, each a dot sized and brightened by its magnitude; returns how many were drawn on screen. */
export function paintStars(ctx: SkyCtx, stars: Float32Array, o: { dpr: number; lat: number; lon: number; ms: number; show: number; W: number; H: number;
  project: (v: number[]) => { x: number; y: number; front: boolean } }): number {
  if (o.show <= 0.01) return 0;
  ctx.setTransform(o.dpr, 0, 0, o.dpr, 0, 0);
  const lst = gmstDeg(o.ms) + o.lon, sp = Math.sin(o.lat * RAD), cp = Math.cos(o.lat * RAD);
  let n = 0;
  for (let i = 0; i < stars.length; i += 4) {
    const ra = stars[i]!, dec = stars[i + 1]! * RAD, mag = stars[i + 2]!, bv = stars[i + 3]!;
    const H = (lst - ra) * RAD, sd = Math.sin(dec), cd = Math.cos(dec), cH = Math.cos(H);
    const u = sd * sp + cd * cH * cp;
    if (u < -0.02) continue;                                     // below the horizon
    const v = [-cd * Math.sin(H), sd * cp - cd * cH * sp, u];
    const q = o.project(v);
    if (!q.front || q.x < -4 || q.y < -4 || q.x > o.W + 4 || q.y > o.H + 4) continue;
    const el = Math.asin(clamp(-1, 1, u)) / RAD;
    const a = clamp(0, 1, (6.2 - mag) / 5) * o.show * smooth(-1, 10, el);
    if (a < 0.03) continue;
    const r = clamp(0.55, 2.6, 2.1 - 0.32 * mag);
    const key = Math.round(bv * 20);
    let col = rgbCache.get(key);
    if (!col) { col = starRGB(key / 20); rgbCache.set(key, col); }
    ctx.globalAlpha = a; ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(q.x, q.y, r, 0, 2 * Math.PI); ctx.fill();
    n++;
  }
  ctx.globalAlpha = 1;
  return n;
}
