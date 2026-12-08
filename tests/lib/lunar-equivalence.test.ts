import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { Lunar } from '../../src/lib/core/lunar';
import { Moon, moonOrientation } from '../../src/lib/core/moon-body';
import { keplerTrack, anchoredTrack, stateFrom, solveKepler } from '../../src/lib/core/kepler-track';

const ROOT = path.resolve(import.meta.dirname, '..', '..');

/* The mission planner runs TypeScript ports of three classic scripts the Moon pages loaded: the lunar ephemeris (the
   Earth–Moon page's, kept as it was in verification/reference/lunar.js since that page was folded into the planner), the
   Moon half of public/core/body.js and the two-body half of public/core/propagator.js.
   Two copies of one idea drift, so this test is permanent, as core-equivalence.test.ts is for the Earth halves: it
   runs the classic scripts in a bare vm context, as a browser would load them, beside the ports, and demands the
   same bits on every member, over grids that reach every branch (each piece of the dT model, every Kepler start,
   the anchored track's ends). */
const CLASSIC = {
  lunar: path.join(ROOT, 'verification', 'reference', 'lunar.js'),
  body: path.join(ROOT, 'public', 'core', 'body.js'),
  propagator: path.join(ROOT, 'public', 'core', 'propagator.js'),
  moondata: path.join(ROOT, 'public', 'moon', 'moondata.js')
};
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const classic: any = vm.createContext({ Date });
for (const f of Object.values(CLASSIC)) vm.runInContext(fs.readFileSync(f, 'utf8'), classic, { filename: path.basename(f) });
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const C: any = classic.Lunar;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const T: any = Lunar;

function same(a: unknown, b: unknown, where: string): string | null {
  if (typeof a === 'number' || typeof b === 'number') return Object.is(a, b) ? null : `${where}: ${a} vs ${b}`;
  if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object') return a === b ? null : `${where}: ${String(a)} vs ${String(b)}`;
  const ka = Object.keys(a as object).filter(k => typeof (a as Record<string, unknown>)[k] !== 'function');
  const kb = Object.keys(b as object).filter(k => typeof (b as Record<string, unknown>)[k] !== 'function');
  if (ka.join() !== kb.join()) return `${where}: keys ${ka.join()} vs ${kb.join()}`;
  for (const k of ka) {
    const r = same((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k], where + '.' + k);
    if (r) return r;
  }
  return null;
}
const agree = (a: unknown, b: unknown, where: string) => { const r = same(a, b, where); if (r) throw new Error(r); };

/* UTC instants from 1650 to 2045: every branch of deltaT (the parabola before 1800, the five polynomials, the table,
   the held tail after 2026) is reached many times. */
const INSTANTS: number[] = [];
for (let k = 0; k < 1500; k++) INSTANTS.push(Date.UTC(1650, 0, 1) + k * 8_310_137_000 + (k % 7) * 3_600_000);
const RECENT: number[] = [];
for (let k = 0; k < 800; k++) RECENT.push(Date.UTC(2026, 0, 1) + k * 4_321_000_00 + (k % 11) * 61_000);

describe('lunar ephemeris: classic verification/reference/lunar.js vs src/lib/core/lunar.ts', () => {
  it('exports the same members and the same constants', () => {
    expect(Object.keys(T)).toEqual(Object.keys(C));
    for (const k of Object.keys(C)) if (typeof C[k] !== 'function') expect(Object.is(T[k], C[k]), k).toBe(true);
  });

  it('dT, the time conversions and the century count agree over 1500-2050, and jdFrom takes a Date, ms and a string alike', () => {
    for (let y = 1500; y <= 2050; y += 0.0625) agree(T.deltaT(y), C.deltaT(y), 'deltaT ' + y);
    for (const ms of INSTANTS) {
      agree(T.jdFrom(new Date(ms)), C.jdFrom(new Date(ms)), 'jdFrom(Date)');
      agree(T.jdFrom(ms), C.jdFrom(ms), 'jdFrom(ms)');
      const s = new Date(ms).toISOString();
      agree(T.jdFrom(s), C.jdFrom(s), 'jdFrom(string)');
      const jd = T.jdFrom(ms);
      agree(T.toJDE(jd), C.toJDE(jd), 'toJDE');
      agree(T.centuries(T.toJDE(jd)), C.centuries(C.toJDE(jd)), 'centuries');
    }
  });

  it('the Moon, the Sun, the apparent Moon and the Lagrange points agree at 2,300 instants', () => {
    let n = 0;
    for (const ms of INSTANTS.concat(RECENT)) {
      const d = new Date(ms);
      agree(T.moon(d), C.moon(new Date(ms)), 'moon @' + ms);
      agree(T.sun(d), C.sun(new Date(ms)), 'sun @' + ms);
      agree(T.moonApparent(d), C.moonApparent(new Date(ms)), 'moonApparent @' + ms);
      agree(T.lagrange(d), C.lagrange(new Date(ms)), 'lagrange @' + ms);
      n++;
    }
    expect(n).toBe(2300);
  });

  it('the series, nutation, obliquity, frame change, librations and the state vector agree', () => {
    for (let k = 0; k < 2000; k++) {
      const Tc = -3.5 + k * 0.0021;                        // centuries: 1650 to 2070
      agree(T.moonEcliptic(Tc), C.moonEcliptic(Tc), 'moonEcliptic ' + Tc);
      agree(T.sunEcliptic(Tc), C.sunEcliptic(Tc), 'sunEcliptic ' + Tc);
      agree(T.nutation(Tc), C.nutation(Tc), 'nutation ' + Tc);
      agree(T.meanObliquity(Tc), C.meanObliquity(Tc), 'meanObliquity ' + Tc);
      const lon = (k * 37.7) % 360, lat = ((k * 13.1) % 10) - 5, eps = 23 + (k % 9) * 0.1;
      agree(T.eclToEq(lon, lat, 384400 + k, eps), C.eclToEq(lon, lat, 384400 + k, eps), 'eclToEq');
      agree(T.selenographic(lon, lat, (k * 7.3) % 360, (k * 11.9) % 360), C.selenographic(lon, lat, (k * 7.3) % 360, (k * 11.9) % 360), 'selenographic');
      const jde = 2451545 + Tc * 36525;
      agree(T.moonState(jde), C.moonState(jde), 'moonState ' + jde);
    }
  });

  it('the collinear roots, the axis function and the potential gradient agree for several mass ratios', () => {
    for (const mu of [undefined, 0.0121505839, 0.001, 0.01, 0.0385, 1e-6]) {
      agree(T.collinear(mu), C.collinear(mu), 'collinear ' + mu);
      const m = mu ?? T.MU;
      for (let k = 0; k < 200; k++) {
        const x = -2.5 + k * 0.0251, y = ((k * 0.37) % 2) - 1, z = ((k * 0.11) % 0.4) - 0.2;
        agree(T.fAxis(x, m), C.fAxis(x, m), 'fAxis');
        agree(T.dfAxis(x, m), C.dfAxis(x, m), 'dfAxis');
        agree(T.gradOmega(x, y, z, mu), C.gradOmega(x, y, z, mu), 'gradOmega');
      }
      agree(T.solveAxis(-m + 1e-12, 1 - m - 1e-12, m), C.solveAxis(-m + 1e-12, 1 - m - 1e-12, m), 'solveAxis');
      agree(T.solveAxis(0.2, 0.3, m), C.solveAxis(0.2, 0.3, m), 'solveAxis lost bracket');
    }
  });

  /* An absolute check the classic file never had: Meeus, "Astronomical Algorithms" 2nd ed., Example 47.a, the Moon at
     1992 April 12, 0h TD (JDE 2448724.5). The example prints the five fundamental arguments and the geometric place to
     six decimals of a degree and a tenth of a kilometre; the series here is the one the example works through. */
  it('reproduces Meeus Example 47.a to the printed digits', () => {
    const m = T.moonEcliptic((2448724.5 - 2451545) / 36525);
    const within = (v: number, want: number, half: number) => expect(Math.abs(v - want), `${v} vs ${want}`).toBeLessThanOrEqual(half);
    within(m.Lp, 134.290182, 5e-7);
    within(m.D, 113.842304, 5e-7);
    within(m.M, 97.643514, 5e-7);
    within(m.Mp, 5.150833, 5e-7);
    within(m.F, 219.889721, 5e-7);
    within(m.lon, 133.162655, 5e-7);
    within(m.lat, -3.229126, 5e-7);
    within(m.dist, 368409.7, 0.05);
  });
});

describe('Moon body: classic public/core/body.js (Moon half) vs src/lib/core/moon-body.ts', () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const cMoon: any = classic.Body.Moon(), tMoon: any = Moon();

  it('has the same constants and members', () => {
    expect(Object.keys(tMoon)).toEqual(Object.keys(cMoon));
    for (const k of Object.keys(cMoon)) if (typeof cMoon[k] !== 'function') agree(tMoon[k], cMoon[k], k);
  });

  it('orientation, the body-fixed frame, look angles and sites agree over 2000-2045', () => {
    const sites = [cMoon.defaultSite, { lat: 0.67416, lon: 23.47314, altKm: 0 }, { lat: -89.9, lon: 0, altKm: 0.2 }, { lat: 60, lon: -150, altKm: 3 }];
    for (let k = 0; k < 1200; k++) {
      const ms = Date.UTC(2000, 0, 1) + k * 1_187_000_000;
      const oc = cMoon.spin(new Date(ms)), ot = tMoon.spin(new Date(ms));
      agree(ot, oc, 'spin');
      agree(moonOrientation(new Date(ms)), cMoon.orientation(new Date(ms)), 'orientation');
      const r = { x: 1800 * Math.cos(k * 0.7), y: 1900 * Math.sin(k * 0.3), z: 1700 * Math.sin(k * 1.1) };
      agree(tMoon.toFixed(r, ot), cMoon.toFixed(r, oc), 'toFixed');
      agree(tMoon.toGeodetic(r, ot), cMoon.toGeodetic(r, oc), 'toGeodetic');
      const rf = tMoon.toFixed(r, ot);
      for (const s of sites) {
        agree(tMoon.lookAngles(s, rf), cMoon.lookAngles(s, rf), 'lookAngles');
        agree(tMoon.siteFixed(s), cMoon.siteFixed(s), 'siteFixed');
      }
    }
  });
});

describe('two-body track: classic public/core/propagator.js vs src/lib/core/kepler-track.ts', () => {
  const P = classic.Propagator;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const cMoon: any = classic.Body.Moon(), tMoon: any = Moon();

  it('Kepler\'s equation agrees for every start (e below and above 0.8) and any M', () => {
    for (let ie = 0; ie <= 99; ie++) {
      const e = ie / 100;
      for (let k = 0; k < 120; k++) {
        const M = -20 + k * 0.3451;
        expect(Object.is(solveKepler(M, e), P.solveKepler(M, e)), `M ${M} e ${e}`).toBe(true);
      }
    }
  });

  it('states from elements agree, including the refusals (e >= 1, a <= 0, NaN)', () => {
    const T0 = Date.UTC(2026, 9, 1);
    for (let k = 0; k < 3000; k++) {
      const el = { a: k % 97 === 0 ? -1 : 1800 + (k % 50) * 400, e: k % 89 === 0 ? 1.2 : (k % 95) / 100, i: (k * 7.1) % 180,
        raan: (k * 13.3) % 360, argp: (k * 29.9) % 360, M: (k * 41.7) % 360, epoch: T0 + k * 1000 };
      const ms = T0 + k * 93_000;
      agree(stateFrom(el, 4902.800066, ms), P.stateFrom(el, 4902.800066, ms), 'stateFrom ' + k);
    }
  });

  it('the Kepler track and the anchored tracks of every baked lunar orbiter agree, inside and beyond coverage', () => {
    const tracked = classic.MoonData.tracked as { key: string; sets: number[][] }[];
    expect(tracked.length).toBeGreaterThan(0);
    let n = 0;
    for (const craft of tracked) {
      const sets = craft.sets.map(s => ({ epoch: s[0]!, a: s[1]!, e: s[2]!, i: s[3]!, raan: s[4]!, argp: s[5]!, M: s[6]! }));
      const ta = anchoredTrack(tMoon, sets, { key: craft.key }), ca = P.anchoredTrack(cMoon, sets, { key: craft.key });
      agree(ta.span, ca.span, 'span');
      const kt = keplerTrack(tMoon, sets[0], { key: craft.key }), kc = P.keplerTrack(cMoon, sets[0], { key: craft.key });
      const from = sets[0]!.epoch - 2 * 86400_000, to = sets[sets.length - 1]!.epoch + 2 * 86400_000;
      for (let ms = from; ms <= to; ms += 3_917_000) {
        agree(ta.at(ms), ca.at(ms), `${craft.key} anchored @${ms}`);
        agree(ta.ageHours(ms), ca.ageHours(ms), 'ageHours');
        expect(ta.beyond(ms)).toBe(ca.beyond(ms));
        agree(ta.anchorAt(ms), ca.anchorAt(ms), 'anchorAt');
        agree(kt.at(ms), kc.at(ms), `${craft.key} kepler @${ms}`);
        n++;
      }
    }
    expect(n).toBeGreaterThan(1000);
  });
});
