/* The re-entry forecast on records whose true date is known (L111).
 *
 * Every other test of the forecast is of what it refuses and of the words around it; none asked whether the date is right. These records are
 * made up, so the answer is known to the hour: an object falling through the model's own air, the density changing at a steady rate, with B
 * chosen so that it reaches the floor on the day wanted. They are made in closed form and not with the module's own integrators: along
 * da/dt = -rho(h) B e^(gt) sqrt(mu a), F(h) = the integral of dh / (rho sqrt(mu a)) falls by B (e^(g t2) - e^(g t1)) / g between any two
 * instants, so a height is F turned round at the time wanted. A fit that is right gives the date back; the old one was five to six weeks early at
 * six months out and thirteen to fourteen at nine, on a record without any noise in it.
 */
import { describe, expect, it } from 'vitest';
import { Lifetime as L } from '../../src/lib/planner/lifetime';

const DAY = 86_400, DAYMS = 86_400_000, STEP = 0.01, TOP = 500;
const N = Math.round((TOP - L.FLOOR) / STEP);
/* F, tabled from the floor up: the days it takes, at B = 1 and a steady density, to fall from a height to the floor */
const F = new Float64Array(N + 1);
for (let i = 1; i <= N; i++) {
  const h = L.FLOOR + (i - 0.5) * STEP;
  F[i] = F[i - 1]! + STEP / (L.rho(h) * Math.sqrt(L.MU * (L.RE + h)) * DAY);
}
const daysFrom = (h: number) => { const x = (h - L.FLOOR) / STEP, i = Math.min(N - 1, Math.floor(x)); return F[i]! + (x - i) * (F[i + 1]! - F[i]!); };
const heightAt = (f: number) => {
  let lo = 0, hi = N;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (F[m]! <= f) lo = m; else hi = m; }
  return L.FLOOR + STEP * (lo + (f - F[lo]!) / (F[hi]! - F[lo]!));
};
/** the time a density growing by g a day adds up to, from now to t days on */
const tau = (g: number, t: number) => (g === 0 ? t : (Math.exp(g * t) - 1) / g);

const T0 = Date.UTC(2026, 8, 13);
/** `days` of record up to now, two sets a day, of an object at `h` km now that reaches the floor in `left` days */
function record(h: number, left: number, g: number, days = 220) {
  const B = daysFrom(h) / tau(g, left), P: { t: number; sma: number; ecc: number }[] = [];
  for (let i = days * 2; i >= 0; i--) P.push({ t: T0 - (i / 2) * DAYMS, sma: heightAt(daysFrom(h) - B * tau(g, -i / 2)), ecc: 0.0008 });
  return P;
}

describe('the re-entry date, on records whose true date is known', () => {
  /* heights of about what an object is at with that long to go */
  const AT: [left: number, h: number][] = [[60, 270], [90, 300], [120, 320], [180, 345], [270, 370], [365, 390]];
  for (const g of [0, -0.0012, -0.0024]) {
    it(`gives it back to within two days, with the density changing by ${(g * 100).toFixed(2)} % a day`, () => {
      for (const [left, h] of AT) {
        const r = L.predict(record(h, left, g));
        expect(r.verdict, `${left} days to go`).toBe('decaying');
        expect(Math.abs(r.days - left), `${left} days to go, forecast ${r.days.toFixed(0)}`).toBeLessThan(2);
      }
    });
    it(`...and reads that rate off the record, whose curve it then follows to under 100 m`, () => {
      for (const [left, h] of AT) {
        const r = L.predict(record(h, left, g));
        expect(r.g, `${left} days to go`).toBeCloseTo(g, 6);
        expect(r.rms, `${left} days to go`).toBeLessThan(0.1);
      }
    });
  }
  /* An eighth of a record is an even number of sets as often as an odd one, and records are seldom evenly spaced. The middle height and the
     middle time must be the same set's: with an even number the upper of the two middle ones is the earlier set's height and the later set's
     time, which on a set a week was 116 days at 180. */
  it('a record of one set a week, an even number to the eighth, is read as well', () => {
    for (const [left, h] of AT) {
      const P = record(h, left, 0, 217).filter((_, i) => i % 14 === 0);
      expect(P).toHaveLength(32);
      expect(Math.abs(L.predict(P).days - left), `${left} days to go`).toBeLessThan(2);
    }
  });
  it('...and so is one with a set every day or three, at no steady pace, whatever their number', () => {
    let s = 20261228;
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const eighths = new Set<number>();
    for (let n = 0; n < 12; n++) {
      const all = record(345, 180, -0.0012), P = all.filter((_, i) => i === all.length - 1 || rnd() < 0.25);
      eighths.add(Math.floor(P.length / 8) % 2);
      expect(Math.abs(L.predict(P).days - 180), `${P.length} sets`).toBeLessThan(2);
    }
    expect(eighths.size, 'both an even and an odd number to the eighth were tried').toBe(2);
  });
  it('a record of 150 days, the shortest the trend is fitted to, is read as well', () => {
    const r = L.predict(record(345, 180, -0.0012, 150));
    expect(Math.abs(r.days - 180)).toBeLessThan(2);
  });
});
