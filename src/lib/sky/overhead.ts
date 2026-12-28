/* Every bright satellite overhead, and the passes of the night that an eye can see (CHANGES-FROM-LEGACY.md, L116).
 *
 * The AR view hands over a list of element sets and a function that opens one: the page's own engine and optical code (SGP4, the
 * observer, the Earth's shadow as a cone, the estimated magnitude), so nothing here is a second opinion about any of them. What is
 * here is only when to ask, since a phone draws sixty frames a second and a hundred and fifty spacecraft are up to be asked about:
 *
 *   between two answers five seconds apart a spacecraft is drawn on the straight line that joins them, which is 25 m off at the most
 *   in a low orbit (its acceleration, 8 m/s2, over eight, times five seconds squared), a hundredth of what a pixel shows;
 *   one well below the horizon is not asked about again for half a minute, which no orbit climbs 12 degrees of elevation in;
 *   an element set is not run more than a fortnight from its epoch: a low spacecraft is then minutes from where it says.
 *
 * The search for the night's passes is a generator: the caller runs it a few milliseconds at a time. Pure. */
import type { V3 } from './frame';

export type Lit = 'sun' | 'penumbra' | 'umbra';
/** a spacecraft at an instant, from the observer: degrees, km; `mag` the estimate, null in the shadow. `lit` may be left null below the
 *  horizon, where nobody asks and the shadow is the dear half of the answer */
export interface SatLook { az: number; el: number; rng: number; lit: Lit | null; mag: number | null }
export interface SatSource { name: string; satnum: string; epochMs: number; at(ms: number): SatLook | null }

export const STEP_MS = 5000, LOW_EL = -12, LOW_MS = 30000;
export const FRESH_MS = 14 * 86400000;
const RAD = Math.PI / 180;

export interface SatNow { s: SatSource; v: V3; az: number; el: number; rng: number; lit: Lit | null; mag: number | null; /** where it is headed, a unit vector a few seconds on */ next: V3 }

const vec = (l: SatLook): V3 => {
  const c = Math.cos(l.el * RAD) * l.rng;
  return [c * Math.sin(l.az * RAD), c * Math.cos(l.az * RAD), Math.sin(l.el * RAD) * l.rng];
};
const unit = (v: V3): V3 => { const n = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / n, v[1] / n, v[2] / n]; };

interface Held { t: number; a: SatLook | null; b: SatLook | null; pa: V3; pb: V3; until: number }

/** The spacecraft of a list as the view asks for them frame by frame. */
export class Overhead {
  private held = new Map<string, Held>();
  constructor(readonly list: readonly SatSource[]) {}

  /** Those above the horizon at `ms`. */
  up(ms: number): SatNow[] {
    const out: SatNow[] = [];
    for (const s of this.list) { const n = this.one(s, ms); if (n && n.el >= 0) out.push(n); }
    return out;
  }

  /** `any` runs a set of any age: the console draws the spacecraft it has on screen whatever its set's, so its card says where that is */
  one(s: SatSource, ms: number, any = false): SatNow | null {
    if (!any && !(Math.abs(ms - s.epochMs) <= FRESH_MS)) return null;
    let h = this.held.get(s.satnum);
    if (!h || ms < h.t || ms > h.until) {
      const a = h && h.b && ms >= h.t + STEP_MS && ms <= h.t + 2 * STEP_MS && h.until === h.t + STEP_MS ? { t: h.t + STEP_MS, l: h.b, p: h.pb } : null;
      const t = a ? a.t : ms, la = a ? a.l : s.at(t), lb = s.at(t + STEP_MS);
      const low = !!la && !!lb && la.el < LOW_EL && lb.el < LOW_EL;
      h = { t, a: la, b: lb, pa: a ? a.p : la ? vec(la) : [0, 0, 0], pb: lb ? vec(lb) : [0, 0, 0], until: t + (low ? LOW_MS : STEP_MS) };
      this.held.set(s.satnum, h);
    }
    if (!h.a || !h.b) return null;
    const k = Math.min(1, (ms - h.t) / STEP_MS), p: V3 = [h.pa[0] + (h.pb[0] - h.pa[0]) * k, h.pa[1] + (h.pb[1] - h.pa[1]) * k, h.pa[2] + (h.pb[2] - h.pa[2]) * k];
    const rng = Math.hypot(p[0], p[1], p[2]) || 1, near = k < 0.5 ? h.a : h.b;
    const v: V3 = [p[0] / rng, p[1] / rng, p[2] / rng];
    const on: V3 = [p[0] + h.pb[0] - h.pa[0], p[1] + h.pb[1] - h.pa[1], p[2] + h.pb[2] - h.pa[2]];
    return { s, v, az: (Math.atan2(v[0], v[1]) / RAD + 360) % 360, el: Math.asin(Math.max(-1, Math.min(1, v[2]))) / RAD, rng, lit: near.lit, mag: near.mag, next: unit(on) };
  }
}

/** A stretch of a pass in which the spacecraft is sunlit, the sky dark and the spacecraft high enough and bright enough to be seen. */
export interface BrightPass {
  s: SatSource;
  from: number; to: number;
  fromAz: number; toAz: number; toEl: number;
  /** the highest it gets in that stretch */
  top: { ms: number; el: number; az: number };
  /** its brightest, estimated */
  mag: number;
  /** how it goes: into the Earth's shadow, down, or into the dawn */
  ends: 'shadow' | 'sets' | 'dawn';
}

/** high enough to clear the houses, the page's own naked-eye limit, and its own civil twilight (analysis/optics.ts) */
export const SEEN_EL = 10, SEEN_MAG = 6, DARK_EL = -6;

/** from, to, and whether it was still dark at the end, where the search stopped and not the night */
export type DarkSpan = readonly [number, number, boolean?];
/** The stretches of [t0, t1] in which the sky is dark, to a second. */
export function darkSpans(sunEl: (ms: number) => number, t0: number, t1: number, stepMs = 600000): DarkSpan[] {
  const out: DarkSpan[] = [];
  const cross = (a: number, b: number): number => { const up = sunEl(b) >= DARK_EL; while (b - a > 1000) { const m = (a + b) / 2; if ((sunEl(m) >= DARK_EL) === up) b = m; else a = m; } return b; };
  let open = sunEl(t0) < DARK_EL ? t0 : null;
  for (let t = t0 + stepMs, p = t0; p < t1; p = t, t += stepMs) {
    const at = Math.min(t, t1), dark = sunEl(at) < DARK_EL;
    if (dark && open === null) open = cross(p, at);
    if (!dark && open !== null) { out.push([open, cross(p, at)]); open = null; }
  }
  if (open !== null) out.push([open, t1, true]);
  return out;
}

/** The night's visible passes, a few steps at a time: each `next()` does about twenty propagations and hands back how far it is, 0 to
 *  1; the passes go into `out` as they are found, and are what it returns, in the order of time. A minute's step finds every stretch over a minute, and the ends are then found to a second. A pass
 *  the end of the search cuts in two is left out: it has its place in the next night's list. */
export function* brightPasses(list: readonly SatSource[], dark: readonly DarkSpan[], out: BrightPass[] = []): Generator<number, BrightPass[]> {
  const STEP = 60000;
  let done = 0, work = 0;
  for (const s of list) {
    for (let k = 0; k < dark.length; k++) {
      const [d0, d1, cut] = dark[k]!;
      const seen = (l: SatLook | null): boolean => !!l && l.el >= SEEN_EL && l.lit === 'sun' && l.mag !== null && l.mag <= SEEN_MAG;
      const at = (ms: number): SatLook | null => (Math.abs(ms - s.epochMs) <= FRESH_MS ? s.at(ms) : null);
      const edge = (a: number, b: number): number => { const v = seen(at(b)); while (b - a > 1000) { const m = (a + b) / 2; if (seen(at(m)) === v) b = m; else a = m; } return b; };
      let from: number | null = seen(at(d0)) ? d0 : null;
      for (let t = d0; t < d1;) {
        const l = at(t);
        /* far below the horizon there is nothing to miss for a while */
        const n = Math.min(d1, t + (l && l.el < -25 ? 3 * STEP : STEP)), on = seen(at(n));
        if (on && from === null) from = edge(t, n);
        if (from !== null && (!on || n === d1)) {
          const to = on ? d1 : edge(t, n);
          const p = on && cut ? null : build(s, from, to, at, on);
          if (p) out.push(p);
          from = null;
        }
        t = n;
        if (++work % 10 === 0) yield (done + (k + (t - d0) / Math.max(1, d1 - d0)) / dark.length) / list.length;
      }
    }
    done++;
  }
  return out.sort((a, b) => a.from - b.from);
}

function build(s: SatSource, from: number, to: number, at: (ms: number) => SatLook | null, dawn: boolean): BrightPass | null {
  if (to - from < 20000) return null;                            // a glimpse nobody would find
  const a = at(from), b = at(to - 1000);
  if (!a || !b) return null;
  let top = { ms: from, el: a.el, az: a.az }, mag = Infinity;
  const n = Math.max(8, Math.ceil((to - from) / 10000));
  for (let i = 0; i <= n; i++) {
    const ms = from + (to - from) * i / n, l = at(ms);
    if (!l) continue;
    if (l.el > top.el) top = { ms, el: l.el, az: l.az };
    if (l.lit === 'sun' && l.mag !== null && l.mag < mag) mag = l.mag;
  }
  const after = at(to + 1000);
  return { s, from, to, fromAz: a.az, toAz: b.az, toEl: b.el, top, mag, ends: dawn ? 'dawn' : after && after.lit !== 'sun' ? 'shadow' : 'sets' };
}

/** How long a spacecraft keeps the light it is in: the next change of lit within `span`, to a second, and what it changes to; null when
 *  there is none or it is set by then. */
export function nextLight(at: (ms: number) => SatLook | null, ms: number, span = 3600000): { ms: number; lit: Lit } | null {
  const now = at(ms);
  if (!now) return null;
  const sun = now.lit === 'sun';
  for (let t = ms + 10000, p = ms; t <= ms + span; p = t, t += 10000) {
    const l = at(t);
    if (!l || l.el < 0 || !l.lit) return null;
    if ((l.lit === 'sun') !== sun) {
      let a = p, b = t;
      while (b - a > 500) { const m = (a + b) / 2, k = at(m); if (k && (k.lit === 'sun') === sun) a = m; else b = m; }
      return { ms: b, lit: at(b)?.lit ?? l.lit! };
    }
  }
  return null;
}
