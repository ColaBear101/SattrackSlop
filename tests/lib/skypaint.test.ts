import { describe, expect, it } from 'vitest';
import { airColour, gmstDeg, moonTopo, paintStars, parseStars, starsShow } from '../../src/lib/ar/skypaint';
import { moonState } from '../../src/lib/core/moon';
import { STAR_DATA } from '../../src/scene/sky-data';

/* The drawn sky behind the AR view when there is no camera's picture (L91). */
const enu = (az: number, el: number) => { const A = az * Math.PI / 180, E = el * Math.PI / 180;
  return [Math.cos(E) * Math.sin(A), Math.cos(E) * Math.cos(A), Math.sin(E)]; };
const lum = (c: number[]) => 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;

describe('the drawn sky', () => {
  it('takes sidereal time from the standard expression: 280.46061837 degrees at J2000.0 (2000-01-01 12:00 TT, as UTC here)', () => {
    expect(gmstDeg(Date.UTC(2000, 0, 1, 12))).toBeCloseTo(280.46061837, 6);
    /* one sidereal day later it is back where it was, less the day's 0.9856 degrees */
    expect((gmstDeg(Date.UTC(2000, 0, 2, 12)) - 280.46061837 + 360) % 360).toBeCloseTo(0.98564736629, 5);
  });

  it('unpacks the globe\'s star catalogue: four numbers a star, Sirius the brightest', () => {
    const s = parseStars(STAR_DATA);
    expect(s.length % 4).toBe(0);
    expect(s.length / 4).toBeGreaterThan(2800);
    expect(s[0]).toBeCloseTo(101.29, 2); expect(s[1]).toBeCloseTo(-16.72, 2); expect(s[2]).toBeCloseTo(-1.4, 5);
  });

  it('puts Polaris due north at the observer\'s latitude (it is 0.7 degrees from the pole, so within a degree), at any hour', () => {
    const s = parseStars(STAR_DATA);
    let k = -1;
    for (let i = 0; i < s.length; i += 4) if (s[i + 1]! > 89 && s[i + 2]! < 2.2) { k = i; break; }
    expect(k).toBeGreaterThanOrEqual(0);
    const one = new Float32Array(s.subarray(k, k + 4));
    for (const ms of [Date.UTC(2026, 11, 7, 0), Date.UTC(2026, 11, 7, 7), Date.UTC(2026, 5, 1, 15)]) {
      let seen: number[] | null = null;
      const ctx = { setTransform() {}, drawImage() {}, imageSmoothingEnabled: true, globalAlpha: 1, fillStyle: '', beginPath() {}, arc() {}, fill() {} };
      const n = paintStars(ctx, one, { dpr: 1, lat: 51.5, lon: -0.12, ms, show: 1, W: 100, H: 100,
        project: v => { seen = v; return { x: 50, y: 50, front: true }; } });
      expect(n).toBe(1);
      const v = seen!;
      const el = Math.asin(v[2]!) * 180 / Math.PI, az = ((Math.atan2(v[0]!, v[1]!) * 180 / Math.PI) + 360) % 360;
      expect(Math.abs(el - 51.5)).toBeLessThan(1);
      expect(Math.min(az, 360 - az)).toBeLessThan(1.5);
    }
  });

  it('places the Moon from the observer, parallax in (L92): overhead at 90 degrees, 0.26 degrees in radius; on the geocentric horizon, about 0.95 degrees under it', () => {
    const ms = Date.UTC(2026, 11, 7, 7), lat = 13.75, lon = 100.52, th = (gmstDeg(ms) + lon) * Math.PI / 180, ph = lat * Math.PI / 180;
    const up = [Math.cos(ph) * Math.cos(th), Math.cos(ph) * Math.sin(th), Math.sin(ph)], D = 384400;
    const z = moonTopo(up.map(c => c * D), ms, lat, lon);
    expect(z.el).toBeCloseTo(90, 6);
    expect(z.radiusDeg).toBeCloseTo(Math.asin(1737.4 / (D - 6378.137)) * 180 / Math.PI, 9);
    const east = [-Math.sin(th), Math.cos(th), 0];                 // square to the zenith: the geocentric horizon, due east
    const h = moonTopo(east.map(c => c * D), ms, lat, lon);
    expect(h.el).toBeCloseTo(-Math.asin(6378.137 / D) * 180 / Math.PI, 3);
    expect(Math.atan2(h.v[0]!, h.v[1]!) * 180 / Math.PI).toBeCloseTo(90, 3);
    /* and from the ephemeris itself: a direction and a disc a Moon has */
    const m = moonTopo(moonState(new Date(ms)).eci, ms, lat, lon);
    expect(Math.hypot(...m.v)).toBeCloseTo(1, 12);
    expect(m.radiusDeg).toBeGreaterThan(0.24); expect(m.radiusDeg).toBeLessThan(0.29);
  });

  it('is blue and brightest round the Sun by day, dark at night with the stars out, and the ground below the horizon darker than the sky above it', () => {
    const sun = enu(180, 40);
    const zen = airColour(enu(0, 90), sun, 40), near = airColour(enu(180, 38), sun, 40), hor = airColour(enu(0, 2), sun, 40);
    expect(zen[2]).toBeGreaterThan(zen[0]! + 80);                 // blue overhead
    expect(lum(near)).toBeGreaterThan(lum(zen));                   // brighter by the Sun
    expect(lum(hor)).toBeGreaterThan(lum(zen));                    // paler at the horizon
    expect(lum(airColour(enu(0, -10), sun, 40))).toBeLessThan(lum(hor));
    const night = enu(0, -40);
    expect(lum(airColour(enu(0, 90), night, -40))).toBeLessThan(15);
    expect(starsShow(-40)).toBe(1); expect(starsShow(20)).toBe(0);
    /* twilight: warm on the Sun's side of the horizon, cool on the other */
    const tw = enu(270, -3), warm = airColour(enu(270, 2), tw, -3), cool = airColour(enu(90, 2), tw, -3);
    expect(warm[0]! - warm[2]!).toBeGreaterThan(cool[0]! - cool[2]!);
  });
});
