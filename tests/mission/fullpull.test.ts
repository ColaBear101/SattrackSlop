/* The check with every body's pull (src/lib/mission/fullpull.ts, on dopri.ts): the integrator is the node suite's reference
   (verification/reference/integrate.js), to the bit; the Earth's own sky is flown as that reference flies it, burn and all, to the
   bit; with nobody else pulling the flight is Kepler's; a closest approach is where a scan of the flight puts it; a flight ends on a
   body's floor, past the root's sphere, at the horizon, at the end of the ephemeris and at its budget; each burn is given along the
   orbit the craft is on; a visit of the plan is matched to the flown approach by its rules; a departure keeps, beyond the body's
   pull, what the edge's potential leaves it; and the marks leave the flight as it is. */
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { dopri5, type Deriv } from '../../src/lib/mission/dopri';
import { checkDepartures, checkVisits, departures, endMiss, flyFull, type FullFlight } from '../../src/lib/mission/fullpull';
import { buildTrajectory, craftIn } from '../../src/lib/mission/patched';
import { earthMoonSky, makeSky, type Sky } from '../../src/lib/mission/sky';
import { solarSky } from '../../src/lib/mission/solar';
import type { De440Decade, De440Index } from '../../src/lib/mission/de440';
import { EARTH, GM_EARTH, GM_MOON, R_EARTH, R_MOON, SOI_EARTH, type MissionBody } from '../../src/lib/mission/bodies';
import { moonAt } from '../../src/lib/mission/ephem';
import { applyDv, dvVector, nodeFrame } from '../../src/lib/mission/node';
import { lambertAlong } from '../../src/lib/mission/lambert';
import { propagate } from '../../src/lib/mission/uv';
import { visits } from '../../src/lib/mission/trip';
import { add, cross, norm, scale, sub, unit } from '../../src/lib/mission/vec';
import type { State, Vec3 } from '../../src/lib/types';
import { circular } from './helpers';

const require = createRequire(import.meta.url);
const I = require('../../verification/reference/integrate.js') as {
  dopri5: (f: Deriv, t0: number, y0: ArrayLike<number>, t1: number, o?: object) => { t: number; y: Float64Array; steps: number; rejected: number; events: { t: number; y: Float64Array }[] };
  twoBody: (mu: number) => Deriv; earthMoon: (muE: number, muM: number, moonPos: (t: number) => Vec3) => Deriv;
};
const ROOT = path.resolve(__dirname, '..', '..');
const T0 = Date.UTC(2026, 10, 1), DAY = 86400_000;
const same = (a: ArrayLike<number>, b: ArrayLike<number>) => a.length === b.length && Array.from(a).every((x, i) => Object.is(x, b[i]));
const flat = (s: State) => [s.r.x, s.r.y, s.r.z, s.v.x, s.v.y, s.v.z];
const stateOf = (y: ArrayLike<number>): State => ({ r: { x: y[0]!, y: y[1]!, z: y[2]! }, v: { x: y[3]!, y: y[4]!, z: y[5]! } });
/** a circle about the Earth, 300 km up, tilted 20° */
const LEO: State = (() => { const r = R_EARTH + 300, v = Math.sqrt(GM_EARTH / r); return { r: { x: r, y: 0, z: 0 }, v: { x: 0, y: v * Math.cos(0.35), z: v * Math.sin(0.35) } }; })();
const EARTH_SKY = earthMoonSky(moonAt) as unknown as Sky<string>;
const REF = { rtol: 1e-12, atol: 1e-9, hmax: 3600 };

describe('the integrator', () => {
  it('is the reference\'s, to the bit: forward, backward, a first step given, an event located', () => {
    const f = I.twoBody(GM_EARTH), y0 = [7000, 0, 0, 0, 7.5, 1.2];
    for (const [t1, o] of [[86400, REF], [-43200, { rtol: 1e-10, atol: 1e-8 }], [20000, { h0: 5 }]] as const) {
      const a = I.dopri5(f, 0, y0, t1, o), b = dopri5(f, 0, y0, t1, o);
      expect(same(a.y, b.y)).toBe(true);
      expect([b.steps, b.rejected]).toEqual([a.steps, a.rejected]);
    }
    const g = I.earthMoon(GM_EARTH, GM_MOON, t => moonAt(T0 + t * 1000).r);
    const ev = (t: number, y: ArrayLike<number>) => { const m = moonAt(T0 + t * 1000); return (y[0]! - m.r.x) * (y[3]! - m.v.x) + (y[1]! - m.r.y) * (y[4]! - m.v.y) + (y[2]! - m.r.z) * (y[5]! - m.v.z); };
    const o = { ...REF, event: ev, direction: 1, terminal: true, eventTol: 1e-3 };
    const c = I.dopri5(g, 0, flat(LEO), 2 * 86400, o), d = dopri5(g, 0, flat(LEO), 2 * 86400, o);
    expect(c.events.length).toBe(1);
    expect(Object.is(c.t, d.t) && same(c.y, d.y)).toBe(true);
  });
});

describe('a plan flown with every body\'s pull', () => {
  it('in the Earth\'s own sky, is the node suite\'s reference flight, burn and all, to the bit', () => {
    const node = { t: T0 + 1800e3, dv: { p: 3100, n: 20, r: -15 } };
    const full = flyFull({ body: 'earth', t: T0, s: LEO }, [node], EARTH_SKY, { horizonMs: 2 * DAY });
    const f = I.earthMoon(GM_EARTH, GM_MOON, t => moonAt(T0 + t * 1000).r);
    const a = I.dopri5(f, 0, flat(LEO), 1800, REF);
    const b = I.dopri5(f, 1800, flat(applyDv(stateOf(a.y), node.dv)), 2 * 86400, REF);
    expect(full.ended.kind).toBe('horizon');
    expect(same(flat(full.end), b.y)).toBe(true);
    expect(full.steps).toBe(a.steps + b.steps);
    expect(full.bodies).toEqual(['earth', 'moon']);
  });

  it('with nobody but the root pulling, is Kepler\'s flight', () => {
    const P: MissionBody<string> = { id: 'p', name: 'P', pole: 'frame', frame: 'icrf', parent: null, mu: 300000, R: 6000, soi: Infinity, floor: 6100, floorKind: 'atmosphere' };
    const c = circular(300000, { x: 200000, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, T0);
    const M: MissionBody<string> = { id: 'm', name: 'M', pole: 'frame', frame: 'icrf', parent: 'p', mu: 0, R: 100, soi: 0, floor: 100, floorKind: 'surface', search: c.search };
    const sky = makeSky<string>({ p: P, m: M }, 'p', (_id, ms) => c.at(ms));
    const s: State = { r: { x: 9000, y: 0, z: 0 }, v: { x: 0, y: 6.2, z: 1.1 } };
    const full = flyFull({ body: 'p', t: T0, s }, [], sky, { horizonMs: 3 * DAY });
    const k = propagate(s, 3 * 86400, 300000)!;
    expect(norm(sub(full.end.r, k.r))).toBeLessThan(1e-4);
    expect(norm(sub(full.end.v, k.v))).toBeLessThan(1e-7);
  });

  it('finds each closest approach where a scan of the flight puts it', () => {
    /* a planet and a moon on a circle; the craft sent from near the planet to pass 30,000 km from the moon */
    const MU = 300000, c = circular(MU, { x: 200000, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, T0);
    const P: MissionBody<string> = { id: 'p', name: 'P', pole: 'frame', frame: 'icrf', parent: null, mu: MU, R: 6000, soi: Infinity, floor: 6100, floorKind: 'atmosphere' };
    const M: MissionBody<string> = { id: 'm', name: 'M', pole: 'frame', frame: 'icrf', parent: 'p', mu: 5000, R: 1000, soi: 200000 * Math.pow(5000 / MU, 0.4), floor: 1000, floorKind: 'surface', search: c.search };
    const sky = makeSky<string>({ p: P, m: M }, 'p', (_id, ms) => c.at(ms));
    const r0 = { x: 0, y: -9000, z: 0 }, tof = 2.5 * 86400, at = add(c.at(T0 + tof * 1000).r, { x: 0, y: 0, z: 30000 });
    const sol = lambertAlong(r0, at, tof, MU, { x: 0, y: 0, z: 1 })!;
    const start = { body: 'p', t: T0, s: { r: r0, v: sol.v1 } };
    const full = flyFull(start, [], sky, { horizonMs: 4 * DAY });
    const peri = full.periapses.filter(p => p.body === 'm');
    expect(peri).toHaveLength(1);
    /* the flight's distance from the moon every 2 s about it, through its own marks */
    const ts = Array.from({ length: 3601 }, (_, k) => peri[0]!.t - 3600e3 + 2000 * k);
    const scan = flyFull(start, [], sky, { horizonMs: 4 * DAY, marks: ts.map(t => ({ t, about: 'm' })) });
    const d = scan.marks.map(s => norm(s!.r)), k = d.indexOf(Math.min(...d));
    expect(Math.abs(d[k]! - peri[0]!.d)).toBeLessThan(0.05);
    expect(Math.abs(ts[k]! - peri[0]!.t)).toBeLessThan(2000);
    expect(peri[0]!.inside).toBe(true);
  });

  it('ends on a body\'s floor, past the root\'s sphere, at the end of the ephemeris and at its budget', () => {
    /* down into the Earth's atmosphere */
    const down = flyFull({ body: 'earth', t: T0, s: LEO }, [{ t: T0 + 60e3, dv: { p: -150, n: 0, r: 0 } }], EARTH_SKY, { horizonMs: 2 * DAY });
    expect([down.ended.kind, down.ended.body]).toEqual(['reentry', 'earth']);
    expect(norm(down.end.r)).toBeCloseTo(EARTH.floor, 2);
    /* falling onto the Moon from 5,000 km, at rest over it */
    const drop = flyFull({ body: 'moon', t: T0, s: { r: { x: R_MOON + 5000, y: 0, z: 0 }, v: { x: 0, y: 0, z: 0 } } }, [], EARTH_SKY, { horizonMs: DAY });
    expect([drop.ended.kind, drop.ended.body]).toEqual(['impact', 'moon']);
    expect(norm(sub(drop.end.r, moonAt(drop.ended.t).r))).toBeCloseTo(R_MOON, 2);
    /* out of the Earth's sphere, where its own sky has no Sun */
    const out = flyFull({ body: 'earth', t: T0, s: { r: { x: 0, y: 0, z: 800000 }, v: { x: 0, y: 0, z: 2 } } }, [], EARTH_SKY, { horizonMs: 10 * DAY });
    expect(out.ended.kind).toBe('escape');
    expect(norm(out.end.r)).toBeCloseTo(SOI_EARTH, 2);
    /* its budget */
    const short = flyFull({ body: 'earth', t: T0, s: LEO }, [], EARTH_SKY, { horizonMs: 10 * DAY, maxSteps: 50 });
    expect([short.ended.kind, short.steps]).toEqual(['limit', 50]);
  });

  it('among the planets, ends where the ephemeris does, gives each burn along the orbit the craft is on, and keeps beyond a body\'s pull what its sphere\'s edge leaves', () => {
    const index: De440Index = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'de440', 'index.json'), 'utf8'));
    const decade = (year: number): De440Decade => {
      const d = index.decades.find(x => x.year === year)!, b = fs.readFileSync(path.join(ROOT, 'data', 'de440', d.file));
      const ab = new ArrayBuffer(b.length);
      new Uint8Array(ab).set(b);
      return { year, et0: d.et0, et1: d.et1, data: new Float64Array(ab), runs: d.runs };
    };
    const sky = solarSky(index, [decade(2030)], moonAt);
    const late = flyFull({ body: 'sun', t: Date.UTC(2039, 11, 30), s: { r: { x: 2.5e8, y: 0, z: 0 }, v: { x: 0, y: 23, z: 0 } } }, [], sky, { horizonMs: 10 * DAY });
    expect([late.ended.kind, late.ended.t]).toEqual(['ephemeris', Date.UTC(2040, 0, 1)]);
    /* a prograde burn in a low orbit about the Earth: along the craft's velocity about the Earth, whatever its speed about the Sun */
    const t = Date.UTC(2031, 2, 1), tn = t + 1000e3, node = { t: tn, dv: { p: 100, n: 0, r: 0 } };
    /* a start in the Earth's mean equator of date is turned into ICRF at its epoch, as the plan is: an hour on, the craft is where
       the plan puts it about the Earth but for the Moon's and the Sun's tides, metres (unturned, the precession since J2000 puts it
       tens of km off) */
    const tH = t + 3600e3, hour = flyFull({ body: 'earth', t, s: LEO }, [], sky, { horizonMs: 3600e3, marks: [{ t: tH, about: 'earth' }] });
    const trH = buildTrajectory({ body: 'earth', t, s: LEO }, [], { horizonMs: 2 * 3600e3, maxSegments: 24, sky });
    const plannedH = sub(craftIn(trH, tH, sky, 'sun')!.at.r, sky.stateOf('earth', tH).r);
    expect(norm(sub(hour.marks[0]!.r, plannedH))).toBeLessThan(0.05);
    const f = flyFull({ body: 'earth', t, s: LEO }, [node], sky, { horizonMs: 2000e3, marks: [{ t: tn, about: 'earth' }, { t: tn + 1, about: 'earth' }] });
    const [b, a] = f.marks as State[];
    const want = dvVector(nodeFrame(b!), node.dv);
    expect(norm(sub(sub(a!.v, b!.v), want))).toBeLessThan(2e-5);
    /* out of the Earth's sphere at 3.7 km/s over a circle's speed: patched conics keep its speed at the edge; with every body's pull
       the craft keeps what the edge's potential leaves, 2μ/r_soi less of its square */
    const away = { t: tn, dv: { p: 3700, n: 0, r: 0 } }, opts = { horizonMs: 8 * DAY, maxSegments: 24, sky };
    const trAway = buildTrajectory({ body: 'earth', t, s: LEO }, [away], opts);
    const marks = departures(trAway);
    expect(marks.map(m => m.about)).toEqual(['earth']);
    const flown = flyFull({ body: 'earth', t, s: LEO }, [away], sky, { horizonMs: 8 * DAY, marks });
    const [dep] = checkDepartures(trAway, flown);
    expect(dep!.planned - dep!.flown!).toBeGreaterThan(0.1);
    expect(Math.abs(dep!.flown! - Math.sqrt(dep!.planned ** 2 - 2 * GM_EARTH / SOI_EARTH))).toBeLessThan(0.02);
  });
});

describe('what the check says', () => {
  /* a trip to the Moon's far side, 3,000 km off its centre four days on, from the circle: patched conics and every body's pull */
  const start = { body: 'earth', t: T0, s: LEO };
  const tof = 4 * 86400, aim = moonAt(T0 + 1800e3 + tof * 1000);
  const r1 = add(aim.r, scale(unit(cross(aim.r, aim.v)), 3000));
  const s1 = propagate(LEO, 1800, GM_EARTH)!, sol = lambertAlong(s1.r, r1, tof, GM_EARTH, cross(s1.r, s1.v))!;
  const dv = { x: sol.v1.x - s1.v.x, y: sol.v1.y - s1.v.y, z: sol.v1.z - s1.v.z }, F = nodeFrame(s1);
  const node = { t: T0 + 1800e3, dv: { p: (dv.x * F.P.x + dv.y * F.P.y + dv.z * F.P.z) * 1000, n: (dv.x * F.N.x + dv.y * F.N.y + dv.z * F.N.z) * 1000, r: (dv.x * F.R.x + dv.y * F.R.y + dv.z * F.R.z) * 1000 } };
  const tr = buildTrajectory(start, [node], { horizonMs: 6 * DAY, moon: moonAt }) as never;
  const full = flyFull(start, [node], EARTH_SKY, { horizonMs: 6 * DAY, watch: ['moon'] });

  it('holds a visit to how the integrated craft meets the body: here an impact, sooner than the plan\'s', () => {
    /* aimed 3,000 km off the centre, the Moon pulls the plan down onto it; flown with its pull from the start, sooner */
    const v = visits(tr)[0]!, [c] = checkVisits(tr, full);
    expect(v.impact).toBe(true);
    expect(c!.body).toBe('moon');
    expect(c!.planned).toEqual({ t: v.t, alt: v.alt, impact: true });
    expect([full.ended.kind, full.ended.body]).toEqual(['impact', 'moon']);
    expect(c!.flown).toEqual({ t: full.ended.t, alt: null, impact: true, inside: true });
    expect(full.ended.t).toBeLessThan(v.t);
    /* the earlier approaches to the watched Moon, from the parking orbit, are kept and passed over: outside the window */
    expect(full.periapses.some(p => p.body === 'moon' && !p.inside && Math.abs(p.t - v.t) > DAY)).toBe(true);
    expect(endMiss(tr, full)).toBeGreaterThan(0);
  });

  it('by its rules: an impact on the body first, a miss outside the sphere said so, nothing past the window', () => {
    const v = visits(tr)[0]!;
    const fake = (periapses: FullFlight['periapses'], ended: FullFlight['ended']): FullFlight => ({ ...full, periapses, ended });
    const horizon = { kind: 'horizon' as const, t: T0 + 6 * DAY, body: null };
    expect(checkVisits(tr, fake([], { kind: 'impact', t: v.t - 3600e3, body: 'moon' }))[0]!.flown).toEqual({ t: v.t - 3600e3, alt: null, impact: true, inside: true });
    expect(checkVisits(tr, fake([{ body: 'moon', t: v.t + 7200e3, d: 9e5, inside: false }], horizon))[0]!.flown).toEqual({ t: v.t + 7200e3, alt: 9e5 - R_MOON, impact: false, inside: false });
    expect(checkVisits(tr, fake([{ body: 'moon', t: v.t + 3 * DAY, d: R_MOON + 50, inside: true }], horizon))[0]!.flown).toBeNull();
    /* of two approaches, the nearer in time */
    const two = checkVisits(tr, fake([{ body: 'moon', t: v.t - 40 * 60e3, d: R_MOON + 900, inside: true }, { body: 'moon', t: v.t + 10 * 60e3, d: R_MOON + 400, inside: true }], horizon));
    expect(two[0]!.flown!.alt).toBeCloseTo(400, 6);
  });

  it('marks the flight without changing it, each mark the state there', () => {
    const marked = flyFull(start, [node], EARTH_SKY, { horizonMs: 6 * DAY, watch: ['moon'], marks: [{ t: T0 + 2 * DAY, about: 'earth' }, { t: T0 + 3.5 * DAY, about: 'moon' }] });
    expect(same(flat(marked.end), flat(full.end))).toBe(true);
    expect(marked.periapses).toEqual(full.periapses);
    const to = flyFull(start, [node], EARTH_SKY, { horizonMs: 2 * DAY });
    expect(norm(sub(marked.marks[0]!.r, to.end.r))).toBeLessThan(1e-6);
    expect(norm(sub(marked.marks[1]!.r, sub(flyFull(start, [node], EARTH_SKY, { horizonMs: 3.5 * DAY }).end.r, moonAt(T0 + 3.5 * DAY).r)))).toBeLessThan(1e-6);
  });
});
