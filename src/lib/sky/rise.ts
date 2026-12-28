/* When something of the sky rises, stands highest and sets (CHANGES-FROM-LEGACY.md, L116). One search for everything that has an
 * elevation: a star, which turns with the Earth, and the Sun, the Moon and the planets, which move while it turns.
 *
 * The elevation at which a thing is said to rise is the almanacs' (Meeus, ch. 15): refraction lifts a point on the horizon by 34
 * arcminutes, and the Sun's upper edge is 16 above its middle. The view draws everything without refraction, so what "rises" at a time
 * said here is drawn half a degree under the drawn horizon at it; the times are what an almanac says and what the eye finds. Pure. */

export const H0 = { point: -0.5667, sun: -0.8333 } as const;
/** The Moon's: the refraction and its own half-width, its parallax being in its place already. */
export const moonH0 = (radiusDeg: number): number => -0.5667 - radiusDeg;

/** `top` is the next culmination, or, for a thing that is up and past its highest, the last: tomorrow's is not what a reader asks about,
 *  and the Moon's is another height. */
export interface Span { rise: number | null; set: number | null; top: { ms: number; el: number } | null; always: 'up' | 'down' | null }

/** The next rise and set, and the culmination, within `hours` of `t0`, by elevations sampled every `stepMin` and halved to a second. `always` when
 *  it neither rises nor sets in that time. */
export function nextSpan(el: (ms: number) => number, t0: number, h0: number, hours = 25, stepMin = 10): Span {
  const step = stepMin * 60000, n = Math.ceil(hours * 60 / stepMin);
  const cross = (a: number, b: number, up: boolean): number => {
    while (b - a > 1000) { const m = (a + b) / 2; if ((el(m) >= h0) === up) b = m; else a = m; }
    return (a + b) / 2;
  };
  /* the top between two instants that hold one: thirds down to a second */
  const peak = (a: number, b: number): { ms: number; el: number } => {
    while (b - a > 1500) { const p = a + (b - a) / 3, q = b - (b - a) / 3; if (el(p) < el(q)) a = p; else b = q; }
    const ms = (a + b) / 2;
    return { ms, el: el(ms) };
  };
  let rise: number | null = null, set: number | null = null, top: { ms: number; el: number } | null = null;
  let e0 = el(t0), prev = -Infinity;
  const started = e0 >= h0;
  for (let i = 1; i <= n; i++) {
    const t = t0 + i * step, e = el(t);
    if (rise === null && e0 < h0 && e >= h0) rise = cross(t - step, t, true);
    if (set === null && e0 >= h0 && e < h0) set = cross(t - step, t, false);
    /* a sample higher than both its neighbours brackets the top */
    if (top === null && e0 > prev && e0 >= e && i > 1) top = peak(t - 2 * step, t);
    prev = e0; e0 = e;
    if (rise !== null && set !== null && top !== null) break;
  }
  if (started && set !== null && (top === null || top.ms > set))
    for (let i = 1, e = el(t0); i <= n; i++) { const p = el(t0 - i * step); if (p < e) { top = peak(t0 - i * step, t0 - (i - 2) * step); break; } e = p; }
  return { rise, set, top, always: rise === null && set === null ? (started ? 'up' : 'down') : null };
}
