import { describe, expect, it } from 'vitest';
import { bisectEntry, buildTrajectory, craftAt, segmentAt, timeToRadius } from '../../src/lib/mission/patched';
import { moonAt, moonPos } from '../../src/lib/mission/ephem';
import type { Vec3 } from '../../src/lib/types';
import { EARTH, GM_EARTH, GM_MOON, MOON, R_EARTH, R_MOON, REENTRY_ALT, SOI_EARTH, SOI_MOON } from '../../src/lib/mission/bodies';
import { elements, stateFromElements } from '../../src/lib/mission/conic';
import { lambertAlong } from '../../src/lib/mission/lambert';
import { dvComponents, nodeFrame } from '../../src/lib/mission/node';
import { propagate } from '../../src/lib/mission/uv';
import { add, cross, scale, sub } from '../../src/lib/mission/vec';
import { dist, mag, rng, worst } from './helpers';

const T0 = Date.UTC(2026, 10, 1, 0, 0, 0);
const DAY = 86400_000;

/** A circular low orbit in the Moon's plane, and a TLI node aimed by Lambert at the Moon's centre `days` later. At T0
 *  the craft is 175° behind the place the Moon will have reached (a transfer of a little under half a revolution, as a
 *  real TLI is); `depOffsetS` departs later, from further along the orbit; `aim`, given the Moon's arrival state and the
 *  orbit's normal, moves the point aimed at off the Moon's centre. */
function tliCase(alt: number, days: number, depOffsetS = 0, aim?: (m: { r: Vec3; v: Vec3 }, n: Vec3) => Vec3) {
  const mArr0 = moonAt(T0 + days * DAY);
  const hM = cross(mArr0.r, mArr0.v);
  const n = { x: hM.x / mag(hM), y: hM.y / mag(hM), z: hM.z / mag(hM) };
  const e1 = { x: mArr0.r.x / mag(mArr0.r), y: mArr0.r.y / mag(mArr0.r), z: mArr0.r.z / mag(mArr0.r) };
  const e2 = cross(n, e1);
  const ang = -175 * Math.PI / 180;
  const rh = { x: Math.cos(ang) * e1.x + Math.sin(ang) * e2.x, y: Math.cos(ang) * e1.y + Math.sin(ang) * e2.y, z: Math.cos(ang) * e1.z + Math.sin(ang) * e2.z };
  const th = cross(n, rh);
  const r = R_EARTH + alt, v = Math.sqrt(GM_EARTH / r);
  const s = { r: { x: rh.x * r, y: rh.y * r, z: rh.z * r }, v: { x: th.x * v, y: th.y * v, z: th.z * v } };
  const tDep = T0 + depOffsetS * 1000;
  const sDep = propagate(s, depOffsetS, GM_EARTH)!;
  const mArr = moonAt(tDep + days * DAY);
  const sol = lambertAlong(sDep.r, aim ? add(mArr.r, aim(mArr, n)) : mArr.r, days * 86400, GM_EARTH, cross(s.r, s.v))!;
  const dv = dvComponents(nodeFrame(sDep), sub(sol.v1, sDep.v));
  return { start: { body: 'earth' as const, t: T0, s }, node: { t: tDep, dv } };
}

describe('patched conics', () => {
  it('a low orbit with no node runs to the horizon and reports its closest approach to the Moon', () => {
    const s = stateFromElements({ rp: R_EARTH + 400, e: 0, i: 0.9, raan: 1, argp: 0, nu: 0 }, GM_EARTH);
    const tr = buildTrajectory({ body: 'earth', t: T0, s }, [], { horizonMs: 3 * DAY, moon: moonAt });
    expect(tr.segments.length).toBe(1);
    expect(tr.ended).toBe('horizon');
    expect(tr.closest).toBeNull();                 // a low orbit is filtered: it cannot come near the Moon
  });

  it('a Lambert TLI aimed at the Moon\'s centre enters its sphere, continuously, and ends on its surface', () => {
    const { start, node } = tliCase(300, 3.2);
    const tr = buildTrajectory(start, [node], { horizonMs: 6 * DAY, moon: moonAt });
    const kinds = tr.segments.map(g => g.end);
    expect(kinds).toEqual(['node', 'soi-in', 'impact']);
    const earthArc = tr.segments[1]!, moonArc = tr.segments[2]!;
    expect(moonArc.body).toBe('moon');
    /* at the entry: the craft is on the sphere (inside by at most a millisecond's travel), and the geocentric state is
       continuous through the change of centre */
    const m = moonAt(earthArc.t1);
    const rel = sub(earthArc.s1.r, m.r);
    expect(mag(rel)).toBeLessThanOrEqual(SOI_MOON);
    expect(SOI_MOON - mag(rel)).toBeLessThan(0.01);
    expect(dist(add(moonArc.s0.r, m.r), earthArc.s1.r)).toBeLessThan(1e-9);
    expect(dist(add(moonArc.s0.v, m.v), earthArc.s1.v)).toBeLessThan(1e-12);
    /* a millisecond before the entry it was still outside */
    const before = propagate(earthArc.s0, (earthArc.t1 - 1 - earthArc.t0) / 1000, GM_EARTH)!;
    expect(mag(sub(before.r, moonAt(earthArc.t1 - 1).r))).toBeGreaterThan(SOI_MOON);
    /* the impact is at the surface */
    expect(Math.abs(mag(moonArc.s1.r) - R_MOON)).toBeLessThan(1e-6);
  });

  it('a near miss leaves the Moon\'s sphere again and goes on about the Earth', () => {
    /* aim a little ahead of the Moon so the craft passes behind it */
    const { start, node } = tliCase(300, 3.2);
    const R = rng(31);
    let seen = 0;
    for (let k = 0; k < 40 && seen < 3; k++) {
      const n2 = { t: node.t, dv: { p: node.dv.p - 2 - 6 * R(), n: node.dv.n + 20 * (R() - 0.5), r: node.dv.r } };
      const tr = buildTrajectory(start, [n2], { horizonMs: 12 * DAY, moon: moonAt });
      const iOut = tr.segments.findIndex(g => g.end === 'soi-out');
      if (iOut < 0) continue;
      seen++;
      const a = tr.segments[iOut]!, b = tr.segments[iOut + 1]!;
      expect(a.body).toBe('moon');
      expect(Math.abs(mag(a.s1.r) - SOI_MOON)).toBeLessThan(1e-6);
      const m = moonAt(a.t1);
      expect(b.body).toBe('earth');
      expect(dist(b.s0.r, add(a.s1.r, m.r))).toBeLessThan(1e-9);
      /* the flyby's hyperbola about the Moon */
      expect(a.el.e).toBeGreaterThan(1);
      expect(a.el.rp).toBeGreaterThan(R_MOON);
    }
    expect(seen).toBeGreaterThan(0);
  });

  it('re-entry, escape and the floor are met exactly where the radius says', () => {
    /* perigee 80 km: the arc ends at the 120 km line */
    const s = stateFromElements({ rp: R_EARTH + 80, ra: R_EARTH + 2000, i: 0.5, raan: 0, argp: 0, nu: Math.PI }, GM_EARTH);
    const tr = buildTrajectory({ body: 'earth', t: T0, s }, [], { horizonMs: DAY, moon: moonAt });
    expect(tr.ended).toBe('reentry');
    expect(Math.abs(mag(tr.segments[0]!.s1.r) - (R_EARTH + REENTRY_ALT))).toBeLessThan(1e-6);
    /* hyperbolic away from the Earth: it ends at the Earth's sphere of influence */
    const h = { r: { x: R_EARTH + 500, y: 0, z: 0 }, v: { x: 0, y: 11.6, z: 0 } };
    const tr2 = buildTrajectory({ body: 'earth', t: T0, s: h }, [], { horizonMs: 60 * DAY, moon: () => ({ r: { x: 0, y: 0, z: 1e7 }, v: { x: 0, y: 0, z: 0 } }) });
    expect(tr2.ended).toBe('escape');
    expect(Math.abs(mag(tr2.segments[0]!.s1.r) - SOI_EARTH)).toBeLessThan(1e-5);
    /* the radius solver on its own: down to and up to a radius, never, already */
    const el = elements(s, GM_EARTH);
    expect(timeToRadius(el, mag(s.r), R_EARTH + 100, 'down')).toBeGreaterThan(0);
    expect(timeToRadius(el, mag(s.r), R_EARTH + 10, 'down')).toBe(Infinity);
    expect(timeToRadius(el, mag(s.r), R_EARTH + 5000, 'up')).toBe(Infinity);
    expect(timeToRadius(el, mag(s.r), mag(s.r) + 1, 'down')).toBe(0);
  });

  it('a lunar orbit with no node stays, and nodes are applied in time order', () => {
    const s = stateFromElements({ rp: R_MOON + 100, e: 0, i: 1.5, raan: 0, argp: 0, nu: 0 }, GM_MOON);
    const tr = buildTrajectory({ body: 'moon', t: T0, s }, [], { horizonMs: 2 * DAY, moon: moonAt });
    expect(tr.segments.map(g => g.end)).toEqual(['horizon']);
    /* two prograde nodes given out of order: applied in time order, and the second one's index is kept */
    const later = { t: T0 + 3_600_000, dv: { p: 10, n: 0, r: 0 } }, sooner = { t: T0 + 600_000, dv: { p: 5, n: 0, r: 0 } };
    const tr2 = buildTrajectory({ body: 'moon', t: T0, s }, [later, sooner], { horizonMs: DAY, moon: moonAt });
    expect(tr2.segments.map(g => g.node)).toEqual([1, 0, null]);
    expect(tr2.nodesApplied).toBe(2);
    /* craftAt follows the segments: geocentric is the Moon's place plus the selenocentric one */
    const c = craftAt(tr2, T0 + 7_200_000, moonAt)!;
    expect(c.body).toBe('moon');
    const m = moonAt(T0 + 7_200_000);
    expect(dist(c.geo.r, add(c.s.r, m.r))).toBeLessThan(1e-9);
    expect(segmentAt(tr2, T0 - 1)).toBeNull();
  });

  it('the Moon search never steps over an encounter: 200 TLIs with random aim all find the entry a fine scan finds', () => {
    const R = rng(32), W = worst();
    let entries = 0;
    for (let k = 0; k < 200; k++) {
      const { start, node } = tliCase(200 + 1000 * R(), 2.5 + 2 * R(), 5400 * R());
      const n2 = { t: node.t, dv: { p: node.dv.p + 40 * (R() - 0.5), n: node.dv.n + 60 * (R() - 0.5), r: node.dv.r + 20 * (R() - 0.5) } };
      const tr = buildTrajectory(start, [n2], { horizonMs: 8 * DAY, moon: moonAt });
      const arc = tr.segments[1]!;
      /* a brute-force scan of the same arc, every 60 s, for the first instant inside the sphere */
      let first: number | null = null;
      for (let t = arc.t0; t <= arc.t1 + 1; t += 60_000) {
        const sc = propagate(arc.s0, (t - arc.t0) / 1000, GM_EARTH)!;
        if (mag(sub(sc.r, moonAt(t).r)) <= SOI_MOON) { first = t; break; }
      }
      if (arc.end === 'soi-in') {
        entries++;
        /* the scan lands within a minute after the exact entry (or finds nothing if the dip is shorter than a minute) */
        if (first !== null) W.see(Math.abs(first - arc.t1) / 1000, 'k ' + k);
      } else {
        expect(first, 'the search missed an entry the scan found, k ' + k).toBeNull();
      }
    }
    expect(entries).toBeGreaterThan(50);
    expect(W.value, W.at).toBeLessThanOrEqual(60);
  });

  it('nor over a graze: 150 TLIs aimed at the edge of the sphere, where a pass inside lasts hours or minutes', () => {
    /* Lambert aims each at a point 0.97 to 1.08 sphere radii off the Moon's centre, across the approach (in the plane of the
       Earth–Moon line and the orbit's normal), so the arc grazes the sphere or just misses it. Its least distance from the
       Moon, found here apart from the planner (the arc's own conic every 10 min, then golden section), says which. Aimed at the
       centre, as above, a pass inside lasts a day or more and a step that overreached would still land in it; a graze is where
       it would not. */
    const R = rng(77);
    let grazes = 0, misses = 0, shallow = Infinity;
    for (let k = 0; k < 150; k++) {
      const days = 2.6 + 1.6 * R(), f = 0.97 + 0.11 * R(), phi = 2 * Math.PI * R();
      const { start, node } = tliCase(300, days, 0, (m, n) => add(scale(m.r, SOI_MOON * f * Math.cos(phi) / mag(m.r)), scale(n, SOI_MOON * f * Math.sin(phi))));
      const tr = buildTrajectory(start, [node], { horizonMs: (days + 1.5) * DAY, moon: moonAt });
      const arc = tr.segments[1]!;
      const dAt = (t: number) => mag(sub(propagate(arc.s0, (t - arc.t0) / 1000, GM_EARTH)!.r, moonPos(t)));
      const t1 = arc.t0 + (days + 1) * DAY;
      let best = Infinity, tb = arc.t0;
      for (let t = arc.t0; t <= t1; t += 600_000) { const d = dAt(t); if (d < best) { best = d; tb = t; } }
      let a = Math.max(arc.t0, tb - 600_000), b = Math.min(t1, tb + 600_000);
      const g = (Math.sqrt(5) - 1) / 2;
      let x1 = b - g * (b - a), x2 = a + g * (b - a), f1 = dAt(x1), f2 = dAt(x2);
      while (b - a > 1000) {
        if (f1 < f2) { b = x2; x2 = x1; f2 = f1; x1 = b - g * (b - a); f1 = dAt(x1); }
        else { a = x1; x1 = x2; f1 = f2; x2 = a + g * (b - a); f2 = dAt(x2); }
      }
      const dmin = Math.min(f1, f2);
      if (dmin < SOI_MOON - 1) {
        grazes++;
        shallow = Math.min(shallow, SOI_MOON - dmin);
        expect(arc.end, `k ${k}: the arc comes ${(SOI_MOON - dmin).toFixed(1)} km inside the sphere`).toBe('soi-in');
      } else if (dmin > SOI_MOON + 1) {
        misses++;
        expect(arc.end, `k ${k}: the arc stays ${(dmin - SOI_MOON).toFixed(1)} km outside`).not.toBe('soi-in');
      }
    }
    expect(grazes).toBeGreaterThan(40);
    expect(misses).toBeGreaterThan(10);
    expect(shallow).toBeLessThan(200);                              // some passes are only a few hours, or less, inside
  });

  it('halves a crossing down to a millisecond from any bracket, ends in fractions of one included', () => {
    /* the first version rounded the midpoint down: from lo on a whole millisecond and a bracket between 1 and 2 ms wide the
       midpoint was lo itself, lo never moved, and the halving never ended (the mutation run found it: a flight that never came
       back). The first case is that bracket. */
    const T = 1_793_518_721_161;
    const cases: [number, number, number][] = [
      [T, T + 1.410888671875, T + 1.2], [1000.2, 1001.3, 1001], [1000.2, 1002.9, 1000.4], [T + 0.3, T + 2.7 * DAY, T + 123_456_789.123], [0, 1, 0.5]
    ];
    for (const [lo, hi, at] of cases) {
      let calls = 0;
      const e = bisectEntry(lo, hi, ms => { if (++calls > 100) throw new Error('the halving does not end'); return ms >= at; });
      expect(e).toBeGreaterThanOrEqual(at);
      expect(e - at).toBeLessThanOrEqual(1);
      /* plain halving: one call per halving of the bracket down to a millisecond, and no more */
      expect(calls, `bracket ${hi - lo} ms`).toBeLessThanOrEqual(Math.max(0, Math.ceil(Math.log2(hi - lo))));
    }
  });

  it('keeps the Earth and the Moon apart in what it reports', () => {
    expect(EARTH.floor).toBe(R_EARTH + REENTRY_ALT);
    expect(MOON.floor).toBe(R_MOON);
  });
});
