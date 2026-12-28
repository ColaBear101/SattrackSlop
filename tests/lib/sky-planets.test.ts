import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { azElOf, fromEnu, precession, radecOf, sepDeg, skyFrame, toEnu, vecOf, type V3 } from '../../src/lib/sky/frame';
import { AU_KM, C_KMS, planetsAt, type PlanetNow } from '../../src/lib/sky/planets';
import { helio } from '../../src/lib/sky/orbits';
import { H0, moonH0, nextSpan } from '../../src/lib/sky/rise';
import { jupiterMoons } from '../../src/lib/sky/jupiter';
import { moonState as moonOf, type MoonTable } from '../../src/lib/mission/moons';
import { moonState } from '../../src/lib/core/moon';
import { moonTopo } from '../../src/lib/ar/skypaint';
import { bodyState, type De440Decade } from '../../src/lib/mission/de440';

/* The sky's places, against two things that are not this code: Skyfield (MIT) with JPL's DE421, recorded in tests/fixtures/sky-reference.json
 * by a script (topocentric, apparent, no refraction), and JPL's DE440, which the mission planner carries (data/de440). */
const ROOT = path.resolve(__dirname, '..', '..');
const ref = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests/fixtures/sky-reference.json'), 'utf8'));
const enu = (az: number, el: number): V3 => {
  const a = az * Math.PI / 180, e = el * Math.PI / 180;
  return [Math.cos(e) * Math.sin(a), Math.cos(e) * Math.cos(a), Math.sin(e)];
};
const STARS: Record<string, [number, number]> = {
  Vega: [279.23473479, 38.78368896], Sirius: [101.28715533, -16.71611586], Polaris: [37.95456067, 89.26410897], Canopus: [95.98795783, -52.69566138]
};

describe('the frame', () => {
  it('puts four stars where Skyfield does, to 25 arcseconds: what nutation and UT1 leave', () => {
    let worst = 0;
    for (const r of ref.rows) {
      const f = skyFrame(r.ms, r.lat, r.lon);
      for (const [n, [ra, dec]] of Object.entries(STARS)) worst = Math.max(worst, sepDeg(toEnu(f, vecOf(ra, dec)), enu(r.stars[n].az, r.stars[n].el)) * 3600);
    }
    expect(worst).toBeLessThan(25);
    expect(worst).toBeGreaterThan(1);                            // it is measured, not the same numbers twice
  });
  it('turns back what it turned', () => {
    const f = skyFrame(Date.UTC(2027, 3, 2, 5), -33.9, 151.2);
    for (const [ra, dec] of [[0, 0], [83.8, -5.4], [266.4, -29], [40, 89]] as const) {
      const v = vecOf(ra, dec);
      expect(sepDeg(fromEnu(f, toEnu(f, v)), v)).toBeLessThan(1e-9);
      const e = azElOf(toEnu(f, v));
      expect(sepDeg(toEnu(f, v), enu(e.az, e.el))).toBeLessThan(1e-9);
    }
  });
  it('precesses as Meeus example 21.b does: theta Persei to 2028 November 13.19', () => {
    const p = precession(0.288670500), v = vecOf(41.054063, 49.227750);
    const w = [0, 1, 2].map(i => p[i * 3]! * v[0] + p[i * 3 + 1]! * v[1] + p[i * 3 + 2]! * v[2]);
    const q = radecOf(w);
    expect(q.ra).toBeCloseTo(41.547214, 5);
    expect(q.dec).toBeCloseTo(49.348483, 5);
  });
});

describe('the planets', () => {
  const rows = ref.rows as { site: string; lat: number; lon: number; ms: number; bodies: Record<string, { az: number; el: number; au: number; mag: number; lit: number }> }[];
  it('are where Skyfield has them to two arcminutes, as bright to 0.04 (it takes the barycentre for the Sun), and as much lit', () => {
    const worst: Record<string, number> = {};
    for (const r of rows) {
      const f = skyFrame(r.ms, r.lat, r.lon);
      for (const p of planetsAt(f)) {
        const w = r.bodies[p.id]!;
        worst[p.id] = Math.max(worst[p.id] ?? 0, sepDeg(toEnu(f, p.v), enu(w.az, w.el)) * 3600);
        expect(p.distKm / AU_KM, p.id).toBeCloseTo(w.au, 2);
        expect(Math.abs(p.mag - w.mag), p.id + ' at ' + new Date(r.ms).toISOString()).toBeLessThan(0.04);
        expect(p.lit, p.id).toBeCloseTo(w.lit, 2);
      }
    }
    for (const [id, a] of Object.entries(worst)) expect(a, id).toBeLessThan(id === 'jupiter' || id === 'saturn' || id === 'uranus' ? 120 : 45);
  });

  it('keep to JPL\'s DE440 over 2000-2060 within what their authors give, seen from the Earth', () => {
    const index = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/de440/index.json'), 'utf8'));
    const max = [0, 0, 0, 0, 0, 0, 0, 0, 0];
    for (const d of index.decades.filter((x: { year: number }) => x.year < 2060)) {
      const b = fs.readFileSync(path.join(ROOT, 'data/de440', d.file)), ab = new ArrayBuffer(b.length);
      new Uint8Array(ab).set(b);
      const dec: De440Decade = { year: d.year, et0: d.et0, et1: d.et1, data: new Float64Array(ab), runs: d.runs };
      const at = (t: number, et: number) => { const s = bodyState(dec, index.bodies.find((x: { target: number }) => x.target === t), et)!; return [s.r.x, s.r.y, s.r.z]; };
      for (let et = d.et0 + 86400; et < d.et1 - 86400; et += 86400 * 23) {
        const T = et / 86400 / 36525, sun = at(10, et), emb = at(3, et), e = helio(3, T);
        for (const np of [1, 2, 4, 5, 6, 7, 8]) {
          const h = helio(np, T), s = at(np, et);
          const mine = h.map((x, i) => x - e[i]!), theirs = s.map((x, i) => x - emb[i]!);
          expect(sun.length).toBe(3);
          max[np] = Math.max(max[np]!, sepDeg(mine, theirs) * 3600);
        }
      }
    }
    const limit = [0, 25, 40, 60, 60, 110, 110, 95, 20];
    for (const np of [1, 2, 4, 5, 6, 7, 8]) expect(max[np], 'planet ' + np + ': ' + max.map(x => x.toFixed(0)).join(' ')).toBeLessThan(limit[np]!);
    expect(max[5]!).toBeGreaterThan(5);
  });

  it('open Saturn\'s rings the way they are: edge-on in March 2025, 26.7 degrees north side up in 2017', () => {
    const sat = (ms: number): PlanetNow => planetsAt(skyFrame(ms, 0, 0)).find(p => p.id === 'saturn')!;
    expect(Math.abs(sat(Date.UTC(2025, 2, 23)).tilt)).toBeLessThan(0.5);
    expect(sat(Date.UTC(2017, 9, 16)).tilt).toBeGreaterThan(26.5);
    expect(sat(Date.UTC(2017, 9, 16)).tilt).toBeLessThan(27.2);
  });
});

describe('rising and setting', () => {
  it('is within a minute of Skyfield\'s almanac for the Moon and the planets at Bangkok and London', () => {
    for (const r of ref.riseSet as { lat: number; lon: number; body: string; site: string; t0: number; rise: number | null; set: number | null }[]) {
      if (r.body === 'sun') continue;                             // the Sun is the page's own, not this module's
      const el = r.body === 'moon'
        ? (ms: number) => moonTopo(moonState(new Date(ms)).eci, ms, r.lat, r.lon).el
        : (ms: number) => { const f = skyFrame(ms, r.lat, r.lon); return azElOf(toEnu(f, planetsAt(f).find(p => p.id === r.body)!.v)).el; };
      const h = r.body === 'moon' ? moonH0(moonTopo(moonState(new Date(r.t0)).eci, r.t0, r.lat, r.lon).radiusDeg) : H0.point;
      const s = nextSpan(el, r.t0, h);
      expect(Math.abs(s.rise! - r.rise!) / 1000, r.site + ' ' + r.body + ' rise').toBeLessThan(60);
      expect(Math.abs(s.set! - r.set!) / 1000, r.site + ' ' + r.body + ' set').toBeLessThan(60);
      expect(s.top!.el).toBeGreaterThan(20);
      expect(s.always).toBe(null);
    }
  });
  it('gives the last culmination, and not tomorrow\'s, for what is up and past it', () => {
    /* a body going round once in 24 h 50 min, as the Moon does, highest at t = 6 h: 60 degrees up then, and 5 lower the next time */
    const H = 3600000, turn = 24.84 * H, el = (t: number) => { const n = Math.round((t - 6 * H) / turn), x = (t - 6 * H - n * turn) / turn * 2 * Math.PI; return -30 + (90 - 5 * n) * Math.cos(x); };
    const before = nextSpan(el, 2 * H, -0.5), after = nextSpan(el, 9 * H, -0.5), down = nextSpan(el, 14 * H, -0.5);
    for (const s of [before, after]) { expect(Math.abs(s.top!.ms - 6 * H)).toBeLessThan(2000); expect(s.top!.el).toBeCloseTo(60, 2); }
    expect(Math.abs(down.top!.ms - 6 * H - turn)).toBeLessThan(2000); expect(down.top!.el).toBeCloseTo(55, 2);
    expect(after.set!).toBeGreaterThan(9 * H); expect(after.rise!).toBeGreaterThan(after.set!);
  });
  it('says what never sets and what never rises', () => {
    const star = (ra: number, dec: number, lat: number) => (ms: number) => azElOf(toEnu(skyFrame(ms, lat, 0), vecOf(ra, dec))).el;
    const t = Date.UTC(2026, 11, 28);
    expect(nextSpan(star(37.95, 89.26, 51.5), t, H0.point).always).toBe('up');
    expect(nextSpan(star(95.99, -52.7, 51.5), t, H0.point).always).toBe('down');
  });
});

describe('Jupiter\'s moons beside it', () => {
  it('are where the planner\'s moons, fitted to JPL Horizons, have them from the Earth', () => {
    const table = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'moons.json'), 'utf8')) as MoonTable;
    const worst: Record<string, number> = {};
    for (let ms = Date.UTC(2026, 0, 1); ms < Date.UTC(2031, 0, 1); ms += 37.3 * 86400000) {
      const f = skyFrame(ms, 13.75, 100.5), j = planetsAt(f).find(p => p.id === 'jupiter')!;
      const { v, pole } = j, k = pole[0] * v[0] + pole[1] * v[1] + pole[2] * v[2];
      const n = [0, 1, 2].map(i => pole[i]! - k * v[i]!), nl = Math.hypot(n[0]!, n[1]!, n[2]!), north = n.map(x => x / nl);
      const east = [north[1]! * v[2] - north[2]! * v[1], north[2]! * v[0] - north[0]! * v[2], north[0]! * v[1] - north[1]! * v[0]];
      for (const m of jupiterMoons(f.T, j.tilt)) {
        const r = moonOf(table.moons.find(x => x.name === m.name)!, ms - j.distKm / C_KMS * 1000).r;
        const west = -(r.x * east[0]! + r.y * east[1]! + r.z * east[2]!) / 71492, up = (r.x * north[0]! + r.y * north[1]! + r.z * north[2]!) / 71492;
        const near = -(r.x * v[0] + r.y * v[1] + r.z * v[2]) / 71492;
        worst[m.name] = Math.max(worst[m.name] ?? 0, Math.hypot(m.west - west, m.north - up));
        expect(Math.sign(near) === Math.sign(m.near) || Math.abs(near) < 1.5, m.name).toBe(true);
      }
    }
    expect(worst.Io).toBeLessThan(0.3); expect(worst.Europa).toBeLessThan(0.3); expect(worst.Ganymede).toBeLessThan(0.4); expect(worst.Callisto).toBeLessThan(0.6);
  });
});
