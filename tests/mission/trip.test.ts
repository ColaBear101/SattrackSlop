/* The tools for a trip from one body to another (src/lib/mission/trip.ts, porkchop.ts, target.ts): the burn that leaves a parking
   orbit along the excess velocity asked, exactly, wherever the orbit's plane allows it; the same corrected at the sphere's edge, so a
   cruise to Mars on JPL's DE440 meets it; the porkchop between two planets, whose least C3 on circles is Hohmann's; and at Mars, the
   aiming in its B-plane, the insertion, and what a visit does to the craft. */
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { buildTrajectory, type Trajectory } from '../../src/lib/mission/patched';
import { solarSky } from '../../src/lib/mission/solar';
import type { De440Decade, De440Index } from '../../src/lib/mission/de440';
import { AU, EARTH, GM_EARTH, GM_SUN, R_EARTH } from '../../src/lib/mission/bodies';
import { elements, stateFromElements, timeBetween, timeFromPeri } from '../../src/lib/mission/conic';
import { j2000ToModMatrix, rotate3 } from '../../src/lib/mission/frames';
import { moonAt } from '../../src/lib/mission/ephem';
import { applyDv } from '../../src/lib/mission/node';
import { transferAt, transferPorkchop } from '../../src/lib/mission/porkchop';
import { aimAt, bPlane, insertionAt, measure } from '../../src/lib/mission/target';
import { arrivalPoint, departure, departureTo, excess, visits } from '../../src/lib/mission/trip';
import { angle, cross, dot, norm, scale } from '../../src/lib/mission/vec';
import type { State, Vec3 } from '../../src/lib/types';
import { circular, DEG, rng } from './helpers';

const ROOT = path.resolve(__dirname, '..', '..');
const index: De440Index = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'de440', 'index.json'), 'utf8'));
const decade = (year: number): De440Decade => {
  const d = index.decades.find(x => x.year === year)!, b = fs.readFileSync(path.join(ROOT, 'data', 'de440', d.file));
  const ab = new ArrayBuffer(b.length);
  new Uint8Array(ab).set(b);
  return { year, et0: d.et0, et1: d.et1, data: new Float64Array(ab), runs: d.runs };
};
const SKY = solarSky(index, [decade(2020), decade(2030)], moonAt);
const DAY = 86400_000, T0 = Date.UTC(2028, 8, 1);
const MU = GM_EARTH, R0 = R_EARTH + 300;
/** a 300 km circle in the x-y plane, moving toward +y at +x */
const CIRCLE: State = { r: { x: R0, y: 0, z: 0 }, v: { x: 0, y: Math.sqrt(MU / R0), z: 0 } };
const dirOf = (ra: number, dec: number): Vec3 => ({ x: Math.cos(dec) * Math.cos(ra), y: Math.cos(dec) * Math.sin(ra), z: Math.sin(dec) });

/** the Earth to Mars in the 2028-29 window: the porkchop's least C3, and a 300 km, 28.5° parking orbit at T0 */
const earth = (t: number) => SKY.stateOf('earth', t), mars = (t: number) => SKY.stateOf('mars', t);
const MARS = SKY.bodies.mars!, SUN_MU = SKY.bodies.sun!.mu;
const window2028 = transferPorkchop({
  from: earth, to: mars, mu: SUN_MU, depFrom: T0, depTo: T0 + 240 * DAY, nDep: 120, tofFrom: 120 * 86400, tofTo: 360 * 86400, nTof: 60,
  park: { r: R0, mu: MU }, capture: { r: MARS.R + 300, mu: MARS.mu }
});
const DEP = window2028.deps[window2028.leastC3!.i]!, TOF = window2028.tofs[window2028.leastC3!.j]!, ARRIVE = DEP + TOF * 1000;
const PARK = stateFromElements({ rp: R0, e: 0, i: 28.5 * DEG, raan: 0.6, argp: 0, nu: 0 }, MU);
const START = { body: 'earth', t: T0, s: PARK };
const OPTS = { horizonMs: ARRIVE - T0 + 60 * DAY, maxSegments: 24, sky: SKY };
const TO_MARS = departureTo(PARK, T0, MU, EARTH.soi, earth, j2000ToModMatrix(T0), SUN_MU, mars(ARRIVE).r, DEP, ARRIVE)!;
const NODES = [{ t: TO_MARS.t, dv: TO_MARS.dv }];

describe('the departure from a parking orbit', () => {
  it('leaves exactly along the excess velocity asked, from a point of the orbit, wherever its plane can give it', () => {
    const rand = rng(41);
    for (let k = 0; k < 200; k++) {
      const w = 2 + 3 * rand(), e = 1 + R0 * w * w / MU, reach = Math.PI - Math.acos(-1 / e);
      const vinf = scale(dirOf(2 * Math.PI * rand(), (2 * rand() - 1) * (reach - 2 * DEG)), w);
      const d = departure(CIRCLE, T0, MU, EARTH.soi, vinf, T0)!;
      expect(d.exact).toBe(true);
      /* on the parking orbit, and the hyperbola it starts leaves along v∞, at its speed */
      expect(Math.abs(norm(d.s.r) - R0)).toBeLessThan(1e-9);
      expect(Math.abs(d.s.r.z)).toBeLessThan(1e-9);
      const out = excess({ el: elements(applyDv(d.s, d.dv), MU) }, 1)!;
      expect(angle(out, vinf)).toBeLessThan(1e-9);
      expect(Math.abs(norm(out) / w - 1)).toBeLessThan(1e-9);
    }
  });

  it('is a burn along the orbit of √(v∞² + 2μ/r) − √(μ/r) when the orbit\'s plane holds the asymptote', () => {
    for (const ra of [0.3, 2.1, 4.4]) {
      const w = 3.1, d = departure(CIRCLE, T0, MU, EARTH.soi, scale(dirOf(ra, 0), w), T0)!;
      expect(Math.abs(d.dv.n) + Math.abs(d.dv.r)).toBeLessThan(1e-6);
      expect(Math.abs(d.dv.p - (Math.sqrt(w * w + 2 * MU / R0) - Math.sqrt(MU / R0)) * 1000)).toBeLessThan(1e-6);
    }
  });

  it('out of the plane\'s reach, burns along the orbit and says how far off the asymptote is', () => {
    const d = departure(CIRCLE, T0, MU, EARTH.soi, { x: 0, y: 0, z: 3 }, T0)!;
    expect(d.exact).toBe(false);
    expect(Math.abs(d.off - 90 * DEG)).toBeLessThan(1e-9);
    expect(Math.abs(d.dv.n) + Math.abs(d.dv.r)).toBeLessThan(1e-6);
  });

  it('is given at a pass of the burn point, the later the later the transfer leaves', () => {
    const vinf = scale(dirOf(1.2, 0.1), 3), el = elements(CIRCLE, MU), P = el.period * 1000;
    const a = departure(CIRCLE, T0, MU, EARTH.soi, vinf, T0 + 10 * DAY)!, b = departure(CIRCLE, T0, MU, EARTH.soi, vinf, T0 + 10 * DAY + 3 * P)!;
    expect(a.t).toBeGreaterThan(T0);
    /* the burn point is reached at its passes: the first after T0 and whole revolutions on */
    const first = T0 + timeBetween(el, el.nu, Math.atan2(a.s.r.y, a.s.r.x)) * 1000;
    expect(Math.abs(((a.t - first) / P) - Math.round((a.t - first) / P))).toBeLessThan(1e-6);
    expect(Math.abs(b.t - a.t - 3 * P)).toBeLessThan(1);
    /* the pass whose hyperbola reaches the sphere's edge when a line at v∞ from the centre would, leaving with the transfer: within
       half a revolution (half a day after it, here: the hyperbola outruns the line) */
    const h = elements(applyDv(a.s, a.dv), MU), ts = timeFromPeri(h, Math.acos((h.p / EARTH.soi - 1) / h.e));
    expect(Math.abs(a.t + ts * 1000 - (T0 + 10 * DAY + EARTH.soi / 3 * 1000))).toBeLessThanOrEqual(P / 2 + 1);
  });

  it('corrected at the sphere\'s edge, sends a cruise in the 2028-29 window to Mars, which a burn for the transfer\'s own v∞ misses', () => {
    expect(TO_MARS.miss).toBeLessThan(1e-7);
    const tr = buildTrajectory(START, NODES, OPTS);
    expect(tr.segments.map(g => g.body)).toContain('mars');
    /* the transfer's own v∞, given as it is: the cruise passes millions of km off */
    const x = transferAt(earth, mars, SUN_MU, DEP, TOF)!;
    const raw = departure(PARK, T0, MU, EARTH.soi, rotate3(j2000ToModMatrix(T0), x.out), DEP)!;
    const off = buildTrajectory(START, [{ t: raw.t, dv: raw.dv }], OPTS);
    expect(off.segments.map(g => g.body)).not.toContain('mars');
    expect(off.approaches.find(a => a.body === 'mars')!.d).toBeGreaterThan(1e6);
  });
});

describe('the arrival point', () => {
  it('sent off Mars\'s centre by the impact parameter, a cruise meets it near the periapsis asked, and is aimed in at once', () => {
    const x = transferAt(earth, mars, SUN_MU, DEP, TOF)!;
    for (const alt of [300, 1000, 5000]) {
      const point = arrivalPoint(mars(ARRIVE).r, x.into, cross(earth(DEP).r, x.v1), MARS.mu, MARS.R + alt);
      const d = departureTo(PARK, T0, MU, EARTH.soi, earth, j2000ToModMatrix(T0), SUN_MU, point, DEP, ARRIVE)!;
      const nodes = [{ t: d.t, dv: d.dv }], tr = buildTrajectory(START, nodes, OPTS);
      /* measured 70 to 102 km high: the hyperbola about Mars is entered at the sphere's edge, not met at its asymptote */
      expect(Math.abs(measure(tr, 'periselene', 'mars') - alt)).toBeLessThan(125);
      /* and it goes round Mars the way the transfer goes round the Sun */
      expect(dot(tr.segments.find(g => g.body === 'mars')!.el.h, cross(earth(DEP).r, x.v1))).toBeGreaterThan(0);
      const aimed = aimAt(START, nodes, 0, 'mars', alt, undefined, OPTS, { alt: 1, incl: 1e-3 }, 1500);
      expect(aimed.converged).toBe(true);
      expect(aimed.flights).toBeLessThanOrEqual(12);
    }
  });
});

describe('the porkchop between two planets', () => {
  it('on circles in one plane, its least C3 is Hohmann\'s transfer, at Hohmann\'s time of flight', () => {
    const EPS = 23.4392811 * DEG, ecl = (x: number, y: number): Vec3 => ({ x, y: y * Math.cos(EPS), z: y * Math.sin(EPS) });
    const r1 = AU, r2 = 1.524 * AU, CE = circular(GM_SUN, ecl(r1, 0), ecl(0, 1), T0), CM = circular(GM_SUN, ecl(0, r2), ecl(-1, 0), T0);
    const a = (r1 + r2) / 2, tH = Math.PI * Math.sqrt(a ** 3 / GM_SUN), wH = Math.sqrt(GM_SUN / r1) * (Math.sqrt(2 * r2 / (r1 + r2)) - 1);
    const g = transferPorkchop({
      from: CE.at, to: CM.at, mu: GM_SUN, depFrom: T0, depTo: T0 + 800 * DAY, nDep: 401, tofFrom: tH - 30 * 86400, tofTo: tH + 30 * 86400, nTof: 61,
      park: { r: R0, mu: MU }, capture: { r: 3389.5 + 300, mu: 42828.37 }
    });
    const k = g.leastC3!.i * g.tofs.length + g.leastC3!.j;
    expect(g.leastC3!.c3).toBeGreaterThanOrEqual(wH * wH * (1 - 1e-9));
    expect(g.leastC3!.c3 / (wH * wH)).toBeLessThan(1.002);
    expect(Math.abs(g.tofs[g.leastC3!.j]! - tH)).toBeLessThan(1.5 * 86400);
    /* and its burns are the formulas' on its own numbers */
    expect(Math.abs(g.dv1[k]! - (Math.sqrt(g.c3[k]! + 2 * MU / R0) - Math.sqrt(MU / R0)) * 1000)).toBeLessThan(1e-9);
  });
});

describe('at Mars', () => {
  const aimed = aimAt(START, NODES, 0, 'mars', 300, undefined, OPTS, { alt: 1, incl: 1e-3 }, 1500);
  const polar = aimAt(START, NODES, 0, 'mars', 300, 90 * DEG, OPTS, { alt: 1, incl: 1e-3 }, 1500);

  it('aims the departure at a periapsis, and a polar one, in Mars\'s B-plane: cos i = cos θ · sin δ', () => {
    expect(aimed.converged).toBe(true);
    expect(Math.abs(measure(aimed.trajectory, 'periselene', 'mars') - 300)).toBeLessThan(1);
    expect(polar.converged).toBe(true);
    expect(Math.abs(measure(polar.trajectory, 'lunar-inclination', 'mars') - 90 * DEG)).toBeLessThan(1e-3);
    for (const dn of [-0.4, 0, 0.3]) {
      const tr = buildTrajectory(START, [{ t: polar.nodes[0]!.t, dv: { ...polar.nodes[0]!.dv, n: polar.nodes[0]!.dv.n + dn } }], OPTS);
      const bp = bPlane(tr, 'mars')!, theta = Math.atan2(bp.br, bp.bt);
      expect(Math.abs(Math.cos(measure(tr, 'lunar-inclination', 'mars')) - Math.cos(theta) * Math.sin(bp.delta))).toBeLessThan(1e-9);
    }
  });

  it('inserts into orbit at the periapsis: a circle, or the apoapsis asked', () => {
    for (const apo of [undefined, 2000]) {
      const ins = insertionAt(aimed.trajectory, 'mars', apo)!;
      const tr = buildTrajectory(START, [...aimed.nodes, { t: ins.t, dv: ins.dv }], OPTS);
      const g = tr.segments[tr.segments.length - 1]!;
      expect(g.body).toBe('mars');
      expect(Math.abs(g.el.rp - MARS.R - 300)).toBeLessThan(1);
      expect(Math.abs(g.el.ra - MARS.R - (apo ?? measure(aimed.trajectory, 'periselene', 'mars')))).toBeLessThan(1e-6);
    }
  });

  it('says what a visit does: the excess speed in and out of a flyby one, turned by 2 asin(1/e), and the arc it leaves on', () => {
    const tr = aimed.trajectory, v = visits(tr).find(x => x.body === 'mars')!;
    const g = tr.segments.find(x => x.body === 'mars')!;
    expect(v.vinfIn).toBe(v.vinfOut);
    expect(Math.abs(v.turn! - 2 * Math.asin(1 / g.el.e))).toBeLessThan(1e-12);
    expect(Math.abs(v.alt - 300)).toBeLessThan(1);
    expect(tr.segments[v.after!]!.body).toBe('sun');
    /* captured, it goes nowhere: no excess speed out, no turn, no arc after */
    const ins = insertionAt(tr, 'mars')!, kept = visits(buildTrajectory(START, [...aimed.nodes, { t: ins.t, dv: ins.dv }], OPTS)).find(x => x.body === 'mars')!;
    expect([kept.vinfOut, kept.turn, kept.after]).toEqual([null, null, null]);
  });

  it('measures a miss by the closest approach, so a cruise that passes outside the sphere is aimed in', () => {
    const far = buildTrajectory(START, [{ t: TO_MARS.t, dv: { ...TO_MARS.dv, p: TO_MARS.dv.p + 3 } }], OPTS) as Trajectory<string>;
    const a = far.approaches.find(x => x.body === 'mars');
    if (a) expect(measure(far, 'periselene', 'mars')).toBe(a.d - MARS.R);
    else expect(far.segments.map(g => g.body)).toContain('mars');
  });
});
