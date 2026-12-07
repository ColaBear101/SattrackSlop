/* The sky about the Sun on JPL's DE440 (src/lib/mission/solar.ts, on the files the page ships, data/de440): its bodies and how they
   sit; the Earth as the barycentre less the Moon's share; plans inside the Earth's sphere flown exactly as in the Earth's own sky,
   the families the planner's gate holds among them, up to where they leave it; a departure handed to the real Sun; a transfer that
   meets Mars; and a plan flown past the decades loaded, which ends there and says so. */
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { buildTrajectory, type Segment, type Trajectory } from '../../src/lib/mission/patched';
import { elements } from '../../src/lib/mission/conic';
import { orbitSummary } from '../../src/lib/mission/nodes';
import { solarSky } from '../../src/lib/mission/solar';
import { bodyState, etOf, type De440Decade, type De440Index } from '../../src/lib/mission/de440';
import { EARTH, GM_EARTH, GM_MOON, MOON, R_EARTH, SOI_EARTH } from '../../src/lib/mission/bodies';
import { j2000ToModMatrix, modToJ2000, rotate3T } from '../../src/lib/mission/frames';
import { moonAt } from '../../src/lib/mission/ephem';
import { lambertAlong } from '../../src/lib/mission/lambert';
import { dvComponents, nodeFrame } from '../../src/lib/mission/node';
import { propagate } from '../../src/lib/mission/uv';
import { add, cross, dot, scale, sub, unit } from '../../src/lib/mission/vec';
import { ENDS, incName } from '../../src/lib/text/mission/words';
import type { State, Vec3 } from '../../src/lib/types';
import { DEG, mag, rng } from './helpers';

const ROOT = path.resolve(__dirname, '..', '..');
const index: De440Index = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'de440', 'index.json'), 'utf8'));
const decade = (year: number): De440Decade => {
  const d = index.decades.find(x => x.year === year)!, b = fs.readFileSync(path.join(ROOT, 'data', 'de440', d.file));
  const ab = new ArrayBuffer(b.length);
  new Uint8Array(ab).set(b);
  return { year, et0: d.et0, et1: d.et1, data: new Float64Array(ab), runs: d.runs };
};
const SUN_SKY = solarSky(index, [decade(2020), decade(2030)], moonAt);
const info = (n: number) => index.bodies.find(b => b.target === n)!;
const T0 = Date.UTC(2026, 10, 1), DAY = 86400_000;
const nums = (s: State) => [s.r.x, s.r.y, s.r.z, s.v.x, s.v.y, s.v.z];
const same = (a: State, b: State) => nums(a).every((x, i) => Object.is(x, nums(b)[i]));

/** patched.test.ts's TLI: a circle in the Moon's plane, and a node aimed by Lambert at the Moon `days` on (plus `aim`) */
function tliCase(alt: number, days: number, depOffsetS = 0, aim?: (m: State, n: Vec3) => Vec3) {
  const mArr0 = moonAt(T0 + days * DAY);
  const n = unit(cross(mArr0.r, mArr0.v)), e1 = unit(mArr0.r), e2 = cross(n, e1), ang = -175 * DEG;
  const rh = add(scale(e1, Math.cos(ang)), scale(e2, Math.sin(ang))), th = cross(n, rh);
  const r = R_EARTH + alt, v = Math.sqrt(GM_EARTH / r);
  const s = { r: scale(rh, r), v: scale(th, v) };
  const tDep = T0 + depOffsetS * 1000, sDep = propagate(s, depOffsetS, GM_EARTH)!;
  const mArr = moonAt(tDep + days * DAY);
  const sol = lambertAlong(sDep.r, aim ? add(mArr.r, aim(mArr, n)) : mArr.r, days * 86400, GM_EARTH, cross(s.r, s.v))!;
  return { start: { body: 'earth' as const, t: T0, s }, node: { t: tDep, dv: dvComponents(nodeFrame(sDep), sub(sol.v1, sDep.v)) } };
}

/** the two flights agree to the bit up to the arc that leaves the Earth's sphere, which differs only in how it ends: an escape in
 *  the Earth's own sky, a hand-over to the Sun in the Sun's */
function sameUpToTheEdge(em: Trajectory, sun: Trajectory<string>, what: string) {
  const k = em.segments.findIndex(g => g.end === 'escape');
  if (k < 0) {
    expect(JSON.stringify(sun.segments), what).toBe(JSON.stringify(em.segments));
    expect([sun.ended, sun.nodesApplied, JSON.stringify(sun.approaches)], what).toEqual([em.ended, em.nodesApplied, JSON.stringify(em.approaches)]);
    return false;
  }
  expect(JSON.stringify(sun.segments.slice(0, k)), what).toBe(JSON.stringify(em.segments.slice(0, k)));
  expect(sun.segments[k]!.end, what).toBe('soi-out');
  expect(JSON.stringify({ ...sun.segments[k]!, end: 'escape' }), what).toBe(JSON.stringify(em.segments[k]));
  expect(sun.segments[k + 1]?.body, what).toBe('sun');
  return true;
}

describe('the sky about the Sun, on DE440', () => {
  it('has the Sun at its root, the planets about it in order, and the Earth and the Moon as the planner has them', () => {
    expect(SUN_SKY.root).toBe('sun');
    expect(SUN_SKY.children.sun.map(b => b.id)).toEqual(['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto']);
    expect(SUN_SKY.children.earth.map(b => b.id)).toEqual(['moon']);
    expect(SUN_SKY.bodies.moon).toBe(MOON);
    const { parent, search, ...earth } = SUN_SKY.bodies.earth!, { parent: p0, search: s0, ...mine } = EARTH;
    expect(earth).toEqual(mine);
    expect([parent, p0, s0]).toEqual(['sun', null, undefined]);
    expect(search).toEqual(info(3).search);
    expect(SUN_SKY.bodies.earth!.soi).toBe(SOI_EARTH);
    expect(SUN_SKY.span).toEqual({ from: Date.UTC(2020, 0, 1), to: Date.UTC(2040, 0, 1) });
    /* Laplace's spheres from the systems' GM values and mean distances: Mars's about 577,000 km, Jupiter's about 48 million */
    expect(SUN_SKY.bodies.mars!.soi).toBeGreaterThan(5.7e5);
    expect(SUN_SKY.bodies.mars!.soi).toBeLessThan(5.8e5);
    expect(SUN_SKY.bodies.jupiter!.soi).toBeGreaterThan(4.7e7);
    expect(SUN_SKY.bodies.jupiter!.soi).toBeLessThan(4.9e7);
    for (const b of SUN_SKY.children.sun) expect(b.frame, b.id).toBe(b.id === 'earth' ? 'mod' : 'icrf');
  });

  it('puts each planet about the Sun as its barycentre less the Sun\'s, inside the bounds its search rests on', () => {
    for (const p of SUN_SKY.children.sun) {
      /* 40 instants across the two decades the sky has */
      for (let k = 0; k < 40; k++) {
        const t = Date.UTC(2020, 0, 1) + (k + 0.5) * (Date.UTC(2040, 0, 1) - Date.UTC(2020, 0, 1)) / 40, s = SUN_SKY.stateOf(p.id, t), r = mag(s.r);
        expect(r, `${p.id} ${k}`).toBeGreaterThanOrEqual(p.search!.nearest);
        expect(r, `${p.id} ${k}`).toBeLessThanOrEqual(p.search!.farthest);
        expect(mag(s.v), `${p.id} ${k}`).toBeLessThanOrEqual(p.search!.vmax);
        if (p.id === 'earth') continue;
        const target = { mercury: 1, venus: 2, mars: 4, jupiter: 5, saturn: 6, uranus: 7, neptune: 8, pluto: 9 }[p.id]!;
        const et = etOf(t), d = decade(t < Date.UTC(2030, 0, 1) ? 2020 : 2030), x = bodyState(d, info(target), et)!, sun = bodyState(d, info(10), et)!;
        expect(same(s, { r: sub(x.r, sun.r), v: sub(x.v, sun.v) }), `${p.id} ${k}`).toBe(true);
      }
    }
  });

  it('puts the Earth off the Earth-Moon barycentre by the Moon\'s share of the Moon, on the far side from it', () => {
    const share = GM_MOON / (GM_EARTH + GM_MOON);
    for (let k = 0; k < 40; k++) {
      const t = T0 + k * 2.3 * DAY, et = etOf(t), d = decade(2020);
      const emb = sub(bodyState(d, info(3), et)!.r, bodyState(d, info(10), et)!.r);
      const off = sub(SUN_SKY.stateOf('earth', t).r, emb), moonJ = rotate3T(j2000ToModMatrix(t), moonAt(t).r);
      expect(mag(off)).toBeGreaterThan(4300);
      expect(mag(off)).toBeLessThan(5100);
      expect(dot(off, moonJ) / (mag(off) * mag(moonJ))).toBeLessThan(-0.999999);
      expect(mag(sub(off, scale(moonJ, -share)))).toBeLessThan(1e-6);
    }
  });
});

describe('a plan in the Sun\'s sky', () => {
  it('flies inside the Earth\'s sphere exactly as in the Earth\'s own sky: the families the gate holds, up to where they leave it', () => {
    /* patched.test.ts's random TLIs (rng 32), its grazes (rng 77) and its flybys out of the Moon's sphere (rng 7) */
    let flown = 0, left = 0;
    const both = (start: ReturnType<typeof tliCase>['start'], nodes: ReturnType<typeof tliCase>['node'][], horizonMs: number, what: string) => {
      const em = buildTrajectory(start, nodes, { horizonMs, moon: moonAt });
      const sun = buildTrajectory<string>(start, nodes, { horizonMs, sky: SUN_SKY });
      if (sameUpToTheEdge(em, sun, what)) left++;
      flown++;
    };
    let R = rng(32);
    for (let k = 0; k < 40; k++) {
      const { start, node } = tliCase(200 + 1000 * R(), 2.5 + 2 * R(), 5400 * R());
      both(start, [{ t: node.t, dv: { p: node.dv.p + 40 * (R() - 0.5), n: node.dv.n + 60 * (R() - 0.5), r: node.dv.r + 20 * (R() - 0.5) } }], 8 * DAY, 'rng 32 ' + k);
    }
    R = rng(77);
    for (let k = 0; k < 30; k++) {
      const days = 2.6 + 1.6 * R(), f = 0.97 + 0.11 * R(), phi = 2 * Math.PI * R();
      const soi = MOON.soi;
      const { start, node } = tliCase(300, days, 0, (m, n) => add(scale(m.r, soi * f * Math.cos(phi) / mag(m.r)), scale(n, soi * f * Math.sin(phi))));
      both(start, [node], (days + 1.5) * DAY, 'rng 77 ' + k);
    }
    const { start, node } = tliCase(300, 3.2);
    R = rng(7);
    for (let k = 0; k < 30; k++) {
      both(start, [{ t: node.t, dv: { p: node.dv.p - 2 - 30 * R(), n: node.dv.n + 40 * (R() - 0.5), r: node.dv.r + 20 * (R() - 0.5) } }], 12 * DAY, 'rng 7 ' + k);
    }
    /* and the gate's escape, which leaves at once */
    both({ body: 'earth', t: T0, s: { r: { x: R_EARTH + 500, y: 0, z: 0 }, v: { x: 0, y: 11.6, z: 0 } } }, [], 60 * DAY, 'escape');
    expect(flown).toBe(101);
    expect(left).toBeGreaterThanOrEqual(1);
  });

  it('leaving the Earth\'s sphere is handed to the Sun, turned into ICRF at the plan\'s start, with the Earth where DE440 puts it', () => {
    const tr = buildTrajectory<string>({ body: 'earth', t: T0, s: { r: { x: R_EARTH + 500, y: 0, z: 0 }, v: { x: 0, y: 11.6, z: 0 } } }, [], { horizonMs: 60 * DAY, sky: SUN_SKY });
    const k = tr.segments.findIndex(g => g.end === 'soi-out'), g = tr.segments[k]!, h = tr.segments[k + 1]!;
    expect(h.body).toBe('sun');
    expect([g.epoch, h.epoch]).toEqual([T0, null]);
    const e = SUN_SKY.stateOf('earth', g.t1), x = modToJ2000(g.s1, T0);
    expect(same(h.s0, { r: add(x.r, e.r), v: add(x.v, e.v) })).toBe(true);
  });

  it('a transfer in the 2028-29 window, from just outside the Earth\'s sphere, meets Mars where it was aimed', () => {
    /* about the Sun from 1.5 million km ahead of the Earth on 2028-12-01, aimed by Lambert at a point 40,000 km off Mars's centre
       210 days on, out of its orbit's plane */
    const t0 = Date.UTC(2028, 11, 1), days = 210, tArr = t0 + days * DAY;
    const e = SUN_SKY.stateOf('earth', t0), m = SUN_SKY.stateOf('mars', tArr);
    const r0 = add(e.r, scale(unit(e.v), 1.5e6));
    const aim = add(m.r, scale(unit(cross(m.r, m.v)), 40000));
    const sol = lambertAlong(r0, aim, days * 86400, SUN_SKY.bodies.sun!.mu, cross(e.r, e.v))!;
    const tr = buildTrajectory<string>({ body: 'sun', t: t0, s: { r: r0, v: sol.v1 } }, [], { horizonMs: (days + 30) * DAY, sky: SUN_SKY });
    const a = tr.segments[0]!, b = tr.segments[1]!;
    expect(a.end).toBe('soi-in');
    expect(b.body).toBe('mars');
    expect(Math.abs(a.t1 - tArr)).toBeLessThan(5 * DAY);
    expect(mag(b.s0.r)).toBeLessThan(SUN_SKY.bodies.mars!.soi * 1.0000001);
    expect(b.el.e).toBeGreaterThan(1);
    expect(same(b.s0, { r: sub(a.s1.r, SUN_SKY.stateOf('mars', a.t1).r), v: sub(a.s1.v, SUN_SKY.stateOf('mars', a.t1).v) })).toBe(true);
    expect([a.epoch, b.epoch]).toEqual([null, null]);
  });

  it('flown past the decades loaded, ends where they end and says so; with the next loaded, flies on', () => {
    const one = solarSky(index, [decade(2020)], moonAt), t0 = Date.UTC(2029, 5, 1);
    const s = { r: add(one.stateOf('earth', t0).r, { x: 3e6, y: 0, z: 0 }), v: one.stateOf('earth', t0).v };
    const short = buildTrajectory<string>({ body: 'sun', t: t0, s }, [], { horizonMs: 730 * DAY, sky: one });
    expect(short.ended).toBe('ephemeris');
    expect(short.segments[short.segments.length - 1]!.t1).toBe(Date.UTC(2030, 0, 1));
    const long = buildTrajectory<string>({ body: 'sun', t: t0, s }, [], { horizonMs: 730 * DAY, sky: SUN_SKY });
    expect(long.ended).not.toBe('ephemeris');
    expect(long.segments[long.segments.length - 1]!.t1).toBe(t0 + 730 * DAY);
    expect(() => buildTrajectory<string>({ body: 'sun', t: Date.UTC(2019, 0, 1), s }, [], { horizonMs: DAY, sky: one })).toThrow(/ephemeris/);
    expect(() => solarSky(index, [decade(2020), decade(2040)], moonAt)).toThrow(/one after another/);
  });

  it('says how a plan ends there of the planets as of the Earth', () => {
    expect(ENDS('reentry', SUN_SKY.bodies.mars!)).toBe('enters the atmosphere (125 km)');
    expect(ENDS('reentry', SUN_SKY.bodies.jupiter!)).toBe('enters the atmosphere');
    expect(ENDS('reentry', SUN_SKY.bodies.earth!)).toBe('enters the atmosphere (120 km)');
    expect(ENDS('impact', SUN_SKY.bodies.mercury!)).toBe('hits Mercury');
    expect(ENDS('soi-in', SUN_SKY.bodies.sun!, SUN_SKY.bodies.mars!)).toBe('enters Mars’s sphere of influence');
    expect(ENDS('ephemeris', SUN_SKY.bodies.sun!)).toBe('flown as far as the planets’ ephemeris goes');
  });

  it('reads an inclination about the Sun to the ecliptic of J2000: the Earth\'s own path lies in it, Mars\'s is 1.85° out of it', () => {
    /* JPL gives Mars 1.8497° at J2000, less 0.008° a century; the Earth's own path wobbles about the barycentre's by 0.002° */
    const sun = SUN_SKY.bodies.sun!, inc = (id: string) =>
      orbitSummary({ body: 'sun', t0: T0, el: elements(SUN_SKY.stateOf(id, T0), sun.mu) } as unknown as Segment, sun).inc / DEG;
    expect(inc('earth')).toBeLessThan(0.02);
    expect(Math.abs(inc('mars') - 1.848)).toBeLessThan(0.01);
    expect(incName(sun)).toBe('Inclination to the ecliptic');
  });
});
