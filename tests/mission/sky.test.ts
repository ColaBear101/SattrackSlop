/* The body tree (sky.ts) and the search over a body's children (patched.ts, searchArc), on skies made up for the purpose: a planet
   P with three quarters of the Earth's pull and small moons on circular orbits, so where each is at any instant is exact. The Earth
   and its Moon are one such tree, and their numbers are held bit for bit by the planner's gate (npm run gate:mission); these tests
   are for what the Earth's one child cannot show: which of two spheres is entered, each search on its own child's bounds, an entry
   from beyond a child's orbit, a moon's own moon, the checks a sky must pass; and what is said of any body: its pole, its frame,
   the ceiling of an orbit wanted about it, its visits, and the words for how a plan ends there. */
import { describe, expect, it } from 'vitest';
import { buildTrajectory, encounters, timeToRadius, type Start, type Trajectory } from '../../src/lib/mission/patched';
import { childrenIn, earthMoonSky, makeSky, type Sky } from '../../src/lib/mission/sky';
import { BODIES, EARTH, MOON, R_EARTH, R_MOON, SOI_MOON, type ChildSearch, type MissionBody } from '../../src/lib/mission/bodies';
import { lunarPole, poleOf } from '../../src/lib/mission/frames';
import { bodyFrame, ceiling, ceilingOf } from '../../src/lib/mission/wanted';
import { ENDS } from '../../src/lib/text/mission/words';
import { moonAt } from '../../src/lib/mission/ephem';
import { stateFromElements, timeBetween } from '../../src/lib/mission/conic';
import { lambertAlong } from '../../src/lib/mission/lambert';
import { dvComponents, nodeFrame } from '../../src/lib/mission/node';
import { propagate } from '../../src/lib/mission/uv';
import { add, cross, dot, scale, sub, unit } from '../../src/lib/mission/vec';
import type { State, Vec3 } from '../../src/lib/types';
import { DEG, dist, mag, rng } from './helpers';

const T0 = Date.UTC(2026, 10, 1);
const HOUR = 3600_000, DAY = 86400_000;
/** the planet: three quarters of the Earth's μ, a surface at 6,000 km and an atmosphere 100 km deep */
const MU_P = 300000, R_P = 6000;
const P: MissionBody<string> = { id: 'p', name: 'P', pole: 'frame', parent: null, mu: MU_P, R: R_P, soi: 2e6, floor: R_P + 100, floorKind: 'atmosphere' };

type Circle = { a: number; at: (ms: number) => State; search: ChildSearch };

/** A body on a circular orbit about a parent of pull μ: through p at tp, moving toward q's side of p. Where it is is exact to the last
 *  bits, and so are the bounds its parent's arcs search for it with. Built from the mirror images of p and q (y negated), it is the
 *  mirror image of this one, to the bit. */
function circular(mu: number, p: Vec3, q: Vec3, tp: number): Circle {
  const a = mag(p), u = scale(p, 1 / a), w = unit(sub(q, scale(u, dot(q, u)))), n = Math.sqrt(mu / (a * a * a));
  const at = (ms: number): State => {
    const th = n * (ms - tp) / 1000, c = Math.cos(th), sn = Math.sin(th), an = a * n;
    return {
      r: { x: a * (c * u.x + sn * w.x), y: a * (c * u.y + sn * w.y), z: a * (c * u.z + sn * w.z) },
      v: { x: an * (c * w.x - sn * u.x), y: an * (c * w.y - sn * u.y), z: an * (c * w.z - sn * u.z) }
    };
  };
  return { a, at, search: { nearest: 0.999 * a, farthest: 1.001 * a, vmax: 1.001 * a * n, acc: 1.001 * a * n * n, minStep: 30, edge: 1e-3 } };
}

/** a moon of pull mu on the circle c about `parent` (of pull muParent), its sphere Laplace's */
function moonOn(id: string, parent: string, mu: number, R: number, c: Circle, muParent = MU_P): MissionBody<string> {
  return { id, name: id.toUpperCase(), pole: 'frame', parent, mu, R, soi: c.a * Math.pow(mu / muParent, 0.4), floor: R, floorKind: 'surface', search: c.search };
}

/** a sky of these bodies, rooted at the first, each child where its circle puts it; `calls` counts each body's places asked for */
function skyOf(list: MissionBody<string>[], places: Record<string, (ms: number) => State>, calls?: Record<string, number>): Sky<string> {
  return makeSky(Object.fromEntries(list.map(b => [b.id, b])), list[0]!.id, (id, ms) => {
    if (calls) calls[id] = (calls[id] ?? 0) + 1;
    return places[id]!(ms);
  });
}

/** The least of f over [t0, t1], found apart from the planner: f every ten minutes, then golden section about the least to a second. */
function least(f: (t: number) => number, t0: number, t1: number): number {
  let best = Infinity, tb = t0;
  for (let t = t0; t <= t1; t += 600_000) { const d = f(t); if (d < best) { best = d; tb = t; } }
  let a = Math.max(t0, tb - 600_000), b = Math.min(t1, tb + 600_000);
  const g = (Math.sqrt(5) - 1) / 2;
  let x1 = b - g * (b - a), x2 = a + g * (b - a), f1 = f(x1), f2 = f(x2);
  while (b - a > 1000) {
    if (f1 < f2) { b = x2; x2 = x1; f2 = f1; x1 = b - g * (b - a); f1 = f(x1); }
    else { a = x1; x1 = x2; f1 = f2; x2 = a + g * (b - a); f2 = f(x2); }
  }
  return Math.min(best, f1, f2, f(t1));
}

/** The first instant d(t) ≤ R, found apart from the planner: d each minute from t0, then halved to a hundredth of a millisecond. */
function firstInside(d: (t: number) => number, R: number, t0: number, t1: number): number | null {
  let lo = t0;
  for (let t = t0; t <= t1; t += 60_000) {
    if (d(t) <= R) {
      let hi = t;
      while (hi - lo > 0.01) { const mid = (lo + hi) / 2; if (d(mid) <= R) hi = mid; else lo = mid; }
      return hi;
    }
    lo = t;
  }
  return null;
}

/** The state about the root of a craft about `body`: its place plus each ancestor's about its parent. */
function aboutRoot(sky: Sky<string>, body: string, s: State, t: number): State {
  let r = s.r, v = s.v, b = body;
  while (b !== sky.root) { const m = sky.stateOf(b, t); r = add(r, m.r); v = add(v, m.v); b = sky.bodies[b]!.parent!; }
  return { r, v };
}

/** every change of centre keeps the craft where it was, about the root */
function expectContinuous(sky: Sky<string>, tr: Trajectory<string>) {
  for (let i = 0; i + 1 < tr.segments.length; i++) {
    const g = tr.segments[i]!, h = tr.segments[i + 1]!;
    if (g.body === h.body) continue;
    const x = aboutRoot(sky, g.body, g.s1, g.t1), y = aboutRoot(sky, h.body, h.s0, h.t0);
    expect(h.t0).toBe(g.t1);
    expect(dist(x.r, y.r), `arc ${i} to ${i + 1}`).toBeLessThan(1e-9);
    expect(dist(x.v, y.v), `arc ${i} to ${i + 1}`).toBeLessThan(1e-12);
  }
}

/* Two moons a long way apart: A at 300,000 km in P's equator, B at 450,000 km in a plane tilted 25°, on the far side. */
const CA = circular(MU_P, { x: 300000, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, T0);
const CB = circular(MU_P, { x: -450000, y: 0, z: 0 }, { x: 0, y: -Math.cos(25 * DEG), z: Math.sin(25 * DEG) }, T0);
const A = moonOn('a', 'p', 30, 800, CA);
const B = moonOn('b', 'p', 15, 600, CB);
const SKY = skyOf([P, A, B], { a: CA.at, b: CB.at });

/** a transfer from 300 km above P to where the circle c is `days` later (plus `aim`, from its place and its orbit's normal), from
 *  175° behind that place, on the way round the circle goes, as patched.test.ts's TLI */
function transfer(c: Circle, days: number, aim?: (m: State, n: Vec3) => Vec3): Start<string> {
  const m = c.at(T0 + days * DAY);
  const n = unit(cross(m.r, m.v)), e1 = unit(m.r), e2 = cross(n, e1), ang = -175 * DEG;
  const r1 = scale(add(scale(e1, Math.cos(ang)), scale(e2, Math.sin(ang))), R_P + 300);
  const sol = lambertAlong(r1, aim ? add(m.r, aim(m, n)) : m.r, days * 86400, MU_P, n)!;
  return { body: 'p', t: T0, s: { r: r1, v: sol.v1 } };
}

const MOONS = [{ c: CA, b: A, days: 2.6, more: 1.6, seed: 101 }, { c: CB, b: B, days: 4.5, more: 2, seed: 202 }];

describe('a sky of bodies', () => {
  it('the Earth and its Moon are one: rooted at the Earth, the Moon its one child; a plan flown in it is the plan flown with the Moon alone', () => {
    const sky = earthMoonSky(moonAt);
    expect(sky.root).toBe('earth');
    expect(sky.children.earth.map(b => b.id)).toEqual(['moon']);
    expect(sky.children.moon).toEqual([]);
    expect(EARTH.parent).toBeNull();
    expect(MOON.parent).toBe('earth');
    expect(() => sky.stateOf('earth', T0)).toThrow();
    /* a TLI at the Moon, and a high orbit that is searched but can never reach the sphere (its apogee 290,000 km, the Moon never
       nearer than 356,400), flown both ways: every number the same, and the high orbit's closest approach is the Moon's */
    const s = stateFromElements({ rp: 6678, e: 0, i: 0.5, raan: 0, argp: 0, nu: 0 }, EARTH.mu);
    const m = moonAt(T0 + 3.2 * DAY);
    const sol = lambertAlong(s.r, m.r, 3.2 * 86400, EARTH.mu, cross(s.r, s.v))!;
    const tli = { t: T0, dv: dvComponents(nodeFrame(s), sub(sol.v1, s.v)) };
    const high = stateFromElements({ rp: 6678, ra: 290000, i: 0.5, raan: 2, argp: 1, nu: 0 }, EARTH.mu);
    for (const [st, nodes] of [[s, [tli]], [high, []]] as const) {
      const one = buildTrajectory({ body: 'earth', t: T0, s: st }, nodes, { horizonMs: 8 * DAY, moon: moonAt });
      const two = buildTrajectory({ body: 'earth', t: T0, s: st }, nodes, { horizonMs: 8 * DAY, sky });
      expect(JSON.stringify(two)).toBe(JSON.stringify(one));
    }
    const miss = buildTrajectory({ body: 'earth', t: T0, s: high }, [], { horizonMs: 8 * DAY, moon: moonAt });
    expect(miss.segments.every(g => g.body === 'earth')).toBe(true);
    expect(miss.approaches.map(a => a.body)).toEqual(['moon']);
    expect(miss.closest).toBe(miss.approaches[0]);
    expect(Math.abs(mag(sub(propagate(high, (miss.closest!.t - T0) / 1000, EARTH.mu)!.r, moonAt(miss.closest!.t).r)) - miss.closest!.d)).toBeLessThan(1e-6);
  });

  it('a sky is checked: one root without a parent, every other body\'s parent in it with its search bounds, no body its own ancestor', () => {
    const at = () => CA.at(T0);
    expect(() => skyOf([P, A, B], { a: at, b: at })).not.toThrow();
    expect(() => skyOf([P, { ...A, search: undefined }], { a: at })).toThrow(/search bounds/);
    expect(() => skyOf([P, { ...A, parent: 'q' }], { a: at })).toThrow(/parent/);
    expect(() => skyOf([{ ...P, parent: 'a' }, A], { a: at })).toThrow(/root/);
    expect(() => skyOf([P, { ...A, parent: 'b' }, { ...B, parent: 'a' }], { a: at, b: at })).toThrow(/own ancestor/);
    expect(() => makeSky({ p: P }, 'q', at)).toThrow(/root/);
    expect(() => makeSky({ p: P, a: { ...A, id: 'b' } }, 'p', at)).toThrow(/kept as a/);
  });

  it('ends on its own floor and edge: the atmosphere\'s top is a re-entry, a surface an impact, the root\'s edge an escape', () => {
    const low = stateFromElements({ rp: R_P - 200, ra: R_P + 3000, i: 0.3, raan: 0, argp: 0, nu: Math.PI }, MU_P);
    expect(buildTrajectory({ body: 'p', t: T0, s: low }, [], { horizonMs: DAY, sky: SKY }).ended).toBe('reentry');
    const bare = skyOf([{ ...P, floor: R_P, floorKind: 'surface' }, A, B], { a: CA.at, b: CB.at });
    const tr = buildTrajectory({ body: 'p', t: T0, s: low }, [], { horizonMs: DAY, sky: bare });
    expect(tr.ended).toBe('impact');
    expect(Math.abs(mag(tr.segments[0]!.s1.r) - R_P)).toBeLessThan(1e-6);
    const out = { r: { x: 0, y: 0, z: R_P + 500 }, v: { x: 0, y: 11, z: 0 } };     // out of P's poles, far from either moon
    const away = buildTrajectory({ body: 'p', t: T0, s: out }, [], { horizonMs: 60 * DAY, sky: SKY });
    expect(away.ended).toBe('escape');
    expect(Math.abs(mag(away.segments[0]!.s1.r) - P.soi)).toBeLessThan(1e-5);
  });
});

describe('the search for a child, on its own bounds', () => {
  it('never steps over a graze: 80 arcs at each moon, aimed at the edge of its sphere, enter exactly when the arc comes inside', () => {
    /* as patched.test.ts's graze test, for each of two moons of different sizes, speeds and planes: Lambert aims each arc at a point
       0.97 to 1.08 sphere radii off the moon's centre, across the approach, and the arc's least distance from the moon, found apart
       from the planner, says which it should be */
    for (const { c, b, days: d0, more, seed } of MOONS) {
      const R = rng(seed);
      let grazes = 0, misses = 0, shallow = Infinity;
      for (let k = 0; k < 80; k++) {
        const days = d0 + more * R(), f = 0.97 + 0.11 * R(), phi = 2 * Math.PI * R();
        const start = transfer(c, days, (m, n) => add(scale(unit(m.r), b.soi * f * Math.cos(phi)), scale(n, b.soi * f * Math.sin(phi))));
        const tr = buildTrajectory(start, [], { horizonMs: (days + 1.5) * DAY, sky: SKY });
        const arc = tr.segments[0]!;
        const dmin = least(t => mag(sub(propagate(arc.s0, (t - arc.t0) / 1000, MU_P)!.r, c.at(t).r)), arc.t0, arc.t0 + (days + 1) * DAY);
        if (dmin < b.soi - 1) {
          grazes++;
          shallow = Math.min(shallow, b.soi - dmin);
          expect(arc.end, `${b.id} ${k}: the arc comes ${(b.soi - dmin).toFixed(1)} km inside the sphere`).toBe('soi-in');
          expect(tr.segments[1]!.body).toBe(b.id);
        } else if (dmin > b.soi + 1) {
          misses++;
          expect(arc.end, `${b.id} ${k}: the arc stays ${(dmin - b.soi).toFixed(1)} km outside`).not.toBe('soi-in');
        }
      }
      expect(grazes, b.id).toBeGreaterThan(20);
      expect(misses, b.id).toBeGreaterThan(5);
      expect(shallow, b.id).toBeLessThan(0.05 * b.soi);
    }
  });

  it('nor over an entry: 40 arcs at each moon, aimed anywhere within 1.5 spheres of its centre, enter where a scan each minute does', () => {
    for (const { c, b, days: d0, more, seed } of MOONS) {
      const R = rng(seed + 1);
      let entries = 0;
      for (let k = 0; k < 40; k++) {
        const days = d0 + more * R(), f = 1.5 * Math.sqrt(R()), phi = 2 * Math.PI * R();
        const start = transfer(c, days, (m, n) => add(scale(unit(m.r), b.soi * f * Math.cos(phi)), scale(n, b.soi * f * Math.sin(phi))));
        const tr = buildTrajectory(start, [], { horizonMs: (days + 1.5) * DAY, sky: SKY });
        const arc = tr.segments[0]!;
        let first: number | null = null;
        for (let t = arc.t0; t <= arc.t1 + 1; t += 60_000) {
          if (mag(sub(propagate(arc.s0, (t - arc.t0) / 1000, MU_P)!.r, c.at(t).r)) <= b.soi) { first = t; break; }
        }
        if (arc.end === 'soi-in') {
          entries++;
          expect(tr.segments[1]!.body).toBe(b.id);
          if (first !== null) expect(Math.abs(first - arc.t1), `${b.id} ${k}`).toBeLessThanOrEqual(60_000);
        } else {
          expect(first, `${b.id} ${k}: the search missed an entry the scan found`).toBeNull();
        }
      }
      expect(entries, b.id).toBeGreaterThan(12);
    }
  });

  it('searches no child an arc cannot reach, on either side of its orbit, and finds one entered from beyond it', () => {
    const calls: Record<string, number> = {};
    const sky = skyOf([P, A, B], { a: CA.at, b: CB.at }, calls);
    const circle = (r: number) => stateFromElements({ rp: r, e: 0, i: 0.2, raan: 0, argp: 0, nu: 0 }, MU_P);
    /* inside both orbits, and between them: neither moon is looked for */
    for (const r of [20000, 370000]) {
      buildTrajectory({ body: 'p', t: T0, s: circle(r) }, [], { horizonMs: 5 * DAY, sky });
      expect(calls, `${r} km`).toEqual({});
    }
    /* a periapsis 2,000 km beyond B's orbit, where B is then: the craft comes down into B's sphere from outside its orbit. A is
       never looked for (the arc stays beyond its farthest), B is */
    const tp = T0 + 2 * DAY, b = CB.at(tp);
    const r = scale(unit(b.r), CB.a + 2000);
    const atPeri = { r, v: scale(unit(b.v), 1.15 * Math.sqrt(MU_P / mag(r))) };
    const start = { body: 'p', t: T0, s: propagate(atPeri, -2 * 86400, MU_P)! };
    const tr = buildTrajectory(start, [], { horizonMs: 4 * DAY, sky });
    expect(tr.segments[0]!.end).toBe('soi-in');
    expect(tr.segments[1]!.body).toBe('b');
    expect(tr.segments[0]!.t1).toBeLessThan(tp);
    expect(tr.segments[0]!.el.rp).toBeGreaterThan(B.search!.farthest);
    expect(calls.a).toBeUndefined();
    expect(calls.b).toBeGreaterThan(0);
  });
});

describe('two spheres on one arc', () => {
  /* A fast arc about P, and two small moons put on it, one 18 hours in and the other three hours after, each a little to the side,
     so that the arc passes through both spheres (1 % of their distances from P, about 1,300 km): each search on its own steps
     hours at a time out there, past the other's entry. A2 is wide enough for the arc to hit it, so the plan ends there and B2's
     closest approach is the first arc's alone. */
  const s0: State = { r: { x: 60000, y: 0, z: 0 }, v: { x: 0.3, y: 2.9, z: 0.4 } };
  const onArc = (t: number) => propagate(s0, (t - T0) / 1000, MU_P)!;
  const tA = T0 + 18 * HOUR, tB = tA + 3 * HOUR;
  const beside = (t: number) => { const c = onArc(t); return add(c.r, scale(unit(cross(c.r, c.v)), 0.004 * mag(c.r))); };
  const C2A = circular(MU_P, beside(tA), { x: 0, y: 0, z: 1 }, tA), C2B = circular(MU_P, beside(tB), { x: 0, y: 0, z: 1 }, tB);
  const A2 = moonOn('a2', 'p', 3, 700, C2A), B2 = moonOn('b2', 'p', 3, 100, C2B);
  const places = { a2: C2A.at, b2: C2B.at };
  const start = { body: 'p', t: T0, s: s0 };

  it('the earlier is entered, whichever is searched first, and the other\'s closest approach is on the arc as flown', () => {
    const later = buildTrajectory(start, [], { horizonMs: 2 * DAY, sky: skyOf([P, B2], places) });
    expect(later.segments[0]!.end).toBe('soi-in');
    const tEntryB = later.segments[0]!.t1;
    const crossing = firstInside(t => mag(sub(onArc(t).r, C2A.at(t).r)), A2.soi, T0, tA)!;
    expect(tEntryB - crossing).toBeGreaterThan(HOUR);
    const entries: number[] = [];
    for (const order of [[P, A2, B2], [P, B2, A2]]) {
      const sky = skyOf(order, places);
      const tr = buildTrajectory(start, [], { horizonMs: 2 * DAY, sky });
      const arc = tr.segments[0]!;
      expect(tr.segments.map(g => g.end)).toEqual(['soi-in', 'impact']);
      expect(tr.segments[1]!.body, order.map(b => b.id).join()).toBe('a2');
      expect(arc.t1 - crossing).toBeGreaterThanOrEqual(-0.01);
      expect(arc.t1 - crossing).toBeLessThanOrEqual(1);
      entries.push(arc.t1);
      /* B2, not entered on that arc, has its closest approach on it, the arc as flown (to A2's entry), not on the longer one its own
         search ran over when it was searched first */
      const b = tr.approaches.find(x => x.body === 'b2')!;
      expect(b, order.map(x => x.id).join()).toBeDefined();
      const dB = (t: number) => mag(sub(onArc(t).r, C2B.at(t).r));
      expect(b.t).toBeLessThanOrEqual(arc.t1);
      expect(Math.abs(dB(b.t) - b.d)).toBeLessThan(1e-6);
      expect(Math.abs(b.d - least(dB, T0, arc.t1))).toBeLessThan(0.01);
      expect(b.d).toBeGreaterThan(B2.soi);
      expectContinuous(sky, tr);
    }
    expect(Math.abs(entries[0]! - entries[1]!)).toBeLessThanOrEqual(1);
  });

  it('a tie, two mirror-image moons met at one instant, goes to one of them at that instant, whichever is searched first', () => {
    /* the arc in the plane y = 0, and two moons there 0.6 sphere radii to either side of it, moving across it, each the other's
       mirror image: the craft is as far from one as from the other, to the bit, so both spheres are entered at one instant */
    const m0: State = { r: { x: 60000, y: 0, z: 5000 }, v: { x: 0.4, y: 0, z: 2.9 } };
    const on = (t: number) => propagate(m0, (t - T0) / 1000, MU_P)!;
    const c = on(tA), off = 0.006 * mag(c.r);
    const q = cross(c.v, { x: 0, y: 1, z: 0 });
    const CA3 = circular(MU_P, { x: c.r.x, y: off, z: c.r.z }, q, tA), CB3 = circular(MU_P, { x: c.r.x, y: -off, z: c.r.z }, { x: q.x, y: -q.y, z: q.z }, tA);
    const A3 = moonOn('a3', 'p', 3, 100, CA3), B3 = moonOn('b3', 'p', 3, 100, CB3);
    for (const t of [T0, tA - HOUR, tA]) expect(mag(sub(on(t).r, CA3.at(t).r))).toBe(mag(sub(on(t).r, CB3.at(t).r)));
    const crossing = firstInside(t => mag(sub(on(t).r, CA3.at(t).r)), A3.soi, T0, tA)!;
    const entries: number[] = [];
    for (const order of [[P, A3, B3], [P, B3, A3]]) {
      const sky = skyOf(order, { a3: CA3.at, b3: CB3.at });
      const tr = buildTrajectory({ body: 'p', t: T0, s: m0 }, [], { horizonMs: 2 * DAY, sky });
      expect(tr.segments[0]!.end).toBe('soi-in');
      expect(['a3', 'b3']).toContain(tr.segments[1]!.body);
      expect(tr.ended, order.map(b => b.id).join()).not.toBe('limit');
      expect(tr.segments[0]!.t1 - crossing).toBeGreaterThanOrEqual(-0.01);
      expect(tr.segments[0]!.t1 - crossing).toBeLessThanOrEqual(1);
      entries.push(tr.segments[0]!.t1);
      expectContinuous(sky, tr);
    }
    expect(Math.abs(entries[0]! - entries[1]!)).toBeLessThanOrEqual(1);
  });
});

describe('a moon of a moon', () => {
  it('a craft leaving a moon\'s moon is handed back to the moon, and leaving the moon to the planet', () => {
    /* about A, outward on a hyperbola, and A's own small moon A1 put on that arc two hours in, a third of its sphere to the side */
    const s0: State = { r: { x: 3000, y: 0, z: 0 }, v: { x: 0, y: 0.25, z: 0.05 } };
    const onA = (t: number) => propagate(s0, (t - T0) / 1000, A.mu)!;
    const t1 = T0 + 2 * HOUR, c = onA(t1);
    const rough = 0.0631 * mag(c.r);          // (0.03 / 30)^0.4 of its distance
    const C1 = circular(A.mu, add(c.r, scale(unit(cross(c.r, c.v)), 0.3 * rough)), { x: 0, y: 0, z: 1 }, t1);
    const A1 = moonOn('a1', 'a', 0.03, 20, C1, A.mu);
    const sky = skyOf([P, A, B, A1], { a: CA.at, b: CB.at, a1: C1.at });
    const tr = buildTrajectory({ body: 'a', t: T0, s: s0 }, [], { horizonMs: 2 * DAY, sky });
    expect(sky.children.a.map(b => b.id)).toEqual(['a1']);
    expect(tr.segments.map(g => g.body)).toEqual(['a', 'a1', 'a', 'p']);
    expect(tr.segments.map(g => g.end)).toEqual(['soi-in', 'soi-out', 'soi-out', 'horizon']);
    expect(Math.abs(mag(tr.segments[1]!.s1.r) - A1.soi)).toBeLessThan(1e-6);
    expect(Math.abs(mag(tr.segments[2]!.s1.r) - A.soi)).toBeLessThan(1e-6);
    expectContinuous(sky, tr);
    /* A and A1, both flown about, have an encounter instead of a closest approach */
    expect(tr.approaches.filter(a => a.body === 'a' || a.body === 'a1')).toEqual([]);
  });

  it('a visit to a moon\'s moon on the way in is a visit of its own, and the moon\'s closest approach is the periapsis after it', () => {
    /* a flyby of A designed about A (periapsis 2,000 km, 0.3 km/s at infinity), started a day out about P and flown; then A's own
       small moon A1 put on the way in, where the arc about A is 4,000 km from A, a third of A1's sphere to the side */
    const tE = T0 + 3 * DAY;
    const hyp = stateFromElements({ rp: 2000, e: 7, i: 0.4, raan: 0.3, argp: 0.6, nu: -1.3 }, A.mu);
    const sP = { r: add(hyp.r, CA.at(tE).r), v: add(hyp.v, CA.at(tE).v) };
    const start = { body: 'p', t: tE - DAY, s: propagate(sP, -86400, MU_P)! };
    const plain = buildTrajectory(start, [], { horizonMs: 3 * DAY, sky: skyOf([P, A], { a: CA.at }) });
    expect(plain.segments.map(g => g.body)).toEqual(['p', 'a', 'p']);
    const g = plain.segments[1]!;
    const tq = g.t0 + timeToRadius(g.el, mag(g.s0.r), 4000, 'down') * 1000, q = propagate(g.s0, (tq - g.t0) / 1000, A.mu)!;
    const C1 = circular(A.mu, add(q.r, scale(unit(cross(q.r, q.v)), 0.3 * 0.0631 * mag(q.r))), { x: 0, y: 0, z: 1 }, tq);
    const A1 = moonOn('a1', 'a', 0.03, 20, C1, A.mu);
    const sky = skyOf([P, A, A1], { a: CA.at, a1: C1.at });
    const tr = buildTrajectory(start, [], { horizonMs: 3 * DAY, sky });
    expect(tr.segments.map(x => x.body)).toEqual(['p', 'a', 'a1', 'a', 'p']);
    expect(tr.segments.map(x => x.to)).toEqual(['a', 'a1', null, null, null]);
    expectContinuous(sky, tr);
    /* A's visit runs from its entry to its exit, A1's inside it; A's way in goes on through A1's to the periapsis about A after it */
    const e = encounters(tr);
    expect(e.map(x => [x.body, x.first, x.last, x.arc])).toEqual([['a', 1, 3, 3], ['a1', 2, 2, 2]]);
    const h = tr.segments[3]!, k = tr.segments[2]!;
    expect(e[0]!.t).toBe(h.t0 + timeBetween(h.el, h.el.nu, 0) * 1000);
    expect(e[0]!.d).toBe(h.el.rp);
    expect(e[0]!.d).toBeGreaterThan(A.R);
    expect(e[0]!.d).toBeLessThan(mag(tr.segments[1]!.s1.r));
    expect(e[1]!.t).toBe(k.t0 + timeBetween(k.el, k.el.nu, 0) * 1000);
    expect(e[1]!.d).toBe(k.el.rp);
    expect(e.every(x => !x.impact)).toBe(true);
  });
});

describe('what is said of any body', () => {
  it('the Earth\'s pole is the frame\'s own z and its frame the planner\'s axes; the Moon\'s are its IAU pole and the node of its equator', () => {
    for (const t of [T0, T0 + 9.3 * DAY, Date.UTC(2031, 5, 1)]) {
      expect(poleOf(EARTH, t)).toEqual({ x: 0, y: 0, z: 1 });
      expect(poleOf(MOON, t)).toEqual(lunarPole(t));
      expect(bodyFrame('earth', t)).toEqual({ x: { x: 1, y: 0, z: 0 }, y: { x: 0, y: 1, z: 0 }, z: { x: 0, y: 0, z: 1 } });
      const F = bodyFrame('moon', t);
      expect(F.z).toEqual(lunarPole(t));
      expect(Math.abs(F.x.z)).toBe(0);
      expect(Math.abs(dot(F.x, F.z))).toBeLessThan(1e-15);
      expect(Math.abs(mag(F.y) - 1)).toBeLessThan(1e-15);
    }
  });

  it('an orbit wanted stays inside nine tenths of its body\'s sphere and short of every child\'s: for the Earth and the Moon as before', () => {
    expect(ceiling('earth')).toBe(350000 - SOI_MOON - R_EARTH);
    expect(ceiling('moon')).toBe(0.9 * SOI_MOON - R_MOON);
    const kids = childrenIn(SKY.bodies);
    expect(kids.p.map(b => b.id)).toEqual(['a', 'b']);
    /* A, the nearer of P's two moons, bounds it; a moon with none has nine tenths of its own sphere; a planet whose moons are all far
       out has nine tenths of its own */
    expect(ceilingOf(P, kids.p)).toBe(A.search!.nearest - A.soi - R_P);
    expect(ceilingOf(A, kids.a)).toBe(0.9 * A.soi - A.R);
    expect(ceilingOf({ ...P, soi: 200000 }, kids.p)).toBe(0.9 * 200000 - R_P);
  });

  it('each visit names its body, and each entry the sphere it enters', () => {
    /* the two moons on one arc again, the first small enough to fly past: the craft goes through both spheres */
    const s0: State = { r: { x: 60000, y: 0, z: 0 }, v: { x: 0.3, y: 2.9, z: 0.4 } };
    const onArc = (t: number) => propagate(s0, (t - T0) / 1000, MU_P)!;
    const tA = T0 + 18 * HOUR, tB = tA + 3 * HOUR;
    const beside = (t: number) => { const c = onArc(t); return add(c.r, scale(unit(cross(c.r, c.v)), 0.004 * mag(c.r))); };
    const CX = circular(MU_P, beside(tA), { x: 0, y: 0, z: 1 }, tA), CY = circular(MU_P, beside(tB), { x: 0, y: 0, z: 1 }, tB);
    const X = moonOn('x', 'p', 3, 100, CX), Y = moonOn('y', 'p', 3, 100, CY);
    const tr = buildTrajectory({ body: 'p', t: T0, s: s0 }, [], { horizonMs: 2 * DAY, sky: skyOf([P, X, Y], { x: CX.at, y: CY.at }) });
    expect(tr.segments.map(g => g.body)).toEqual(['p', 'x', 'p', 'y', 'p']);
    expect(tr.segments.map(g => g.to)).toEqual(['x', null, 'y', null, null]);
    const e = encounters(tr);
    expect(e.map(x => [x.body, x.first, x.last, x.arc])).toEqual([['x', 1, 1, 1], ['y', 3, 3, 3]]);
    for (const x of e) expect(x.d).toBe(tr.segments[x.arc]!.el.rp);
  });

  it('the words for how a plan ends are what they were for the Earth and the Moon, word for word, and name any other body', () => {
    const E = BODIES.earth, M = BODIES.moon;
    expect(ENDS('horizon', E)).toBe('flown to the end of the plan');
    expect(ENDS('reentry', E)).toBe('enters the atmosphere (120 km)');
    expect(ENDS('impact', M)).toBe('hits the Moon');
    expect(ENDS('escape', E)).toBe('leaves the Earth’s sphere of influence; the Sun is not modelled');
    expect(ENDS('limit', M)).toBe('the planner stops after 12 arcs');
    expect(ENDS('soi-in', E, M)).toBe('enters the Moon’s sphere of influence');
    expect(ENDS('soi-out', M)).toBe('leaves the Moon’s sphere of influence');
    expect(ENDS('node', E)).toBe('a manoeuvre');
    const mars = { name: 'Mars', R: 3389.5, floor: 3389.5 + 80 }, io = { name: 'Io', R: 1821.6, floor: 1821.6 };
    expect(ENDS('impact', io)).toBe('hits Io');
    expect(ENDS('soi-in', mars, io)).toBe('enters Io’s sphere of influence');
    expect(ENDS('soi-out', io)).toBe('leaves Io’s sphere of influence');
    expect(ENDS('reentry', mars)).toBe('enters the atmosphere (80 km)');
    expect(ENDS('escape', mars)).toBe('leaves Mars’s sphere of influence; the Sun is not modelled');
    expect(ENDS('escape', { name: 'Sun', R: 695700, floor: 695700 })).toBe('leaves the Sun’s sphere of influence');
  });
});
