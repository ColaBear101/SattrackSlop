/* The frame edge (patched.ts, frames.ts): the Earth's subtree reckoned in its mean equator of date, held at an epoch (the plan's
   start, or the instant the craft came in from ICRF), everything beyond it in ICRF, and the craft turned by the precession at that
   epoch where it crosses between them; and craftIn, the craft about any body of a sky, in that body's axes. On a sky about the Sun
   made up for the purpose: the Sun at its own pull; the Earth on a circle of 1 AU in the ecliptic of J2000, so in ICRF; the planner's
   own Moon about it; and a Mars on a circle of 1.524 AU. The Earth's and the Moon's records (bodies.ts) are their own, the Earth's
   but for its parent and its bounds about the Sun. The planets' real places (DE440) come with the next milestone, not here. */
import { describe, expect, it } from 'vitest';
import { buildTrajectory, craftAt, craftIn, encounters, type PlanNode, type Trajectory } from '../../src/lib/mission/patched';
import { earthMoonSky, makeSky, type Sky } from '../../src/lib/mission/sky';
import { AU, EARTH, GM_SUN, MOON, R_EARTH, R_MOON, type MissionBody } from '../../src/lib/mission/bodies';
import { j2000ToMod, modToJ2000 } from '../../src/lib/mission/frames';
import { moonAt } from '../../src/lib/mission/ephem';
import { stateFromElements } from '../../src/lib/mission/conic';
import { lambertAlong } from '../../src/lib/mission/lambert';
import { dvComponents, nodeFrame } from '../../src/lib/mission/node';
import { add, cross, scale, sub, unit } from '../../src/lib/mission/vec';
import type { State, Vec3 } from '../../src/lib/types';
import { circular, DEG, dist, mag } from './helpers';

const T0 = Date.UTC(2026, 10, 1);
const HOUR = 3600_000, DAY = 86400_000;
/** the ecliptic of J2000 in ICRF: x the equinox, tilted by the obliquity about it */
const EPS = 23.4392811 * DEG;
const ecl = (x: number, y: number): Vec3 => ({ x, y: y * Math.cos(EPS), z: y * Math.sin(EPS) });
const CE = circular(GM_SUN, ecl(AU, 0), ecl(0, 1), T0);
const CM = circular(GM_SUN, ecl(-1.524 * AU * Math.cos(0.7), 1.524 * AU * Math.sin(0.7)), ecl(-Math.sin(0.7), -Math.cos(0.7)), T0);
const MU_MARS = 42828.37;
const SUN: MissionBody<string> = { id: 'sun', name: 'Sun', pole: 'frame', frame: 'icrf', parent: null, mu: GM_SUN, R: 695700, soi: 1e11, floor: 695700, floorKind: 'surface' };
const EARTH_S: MissionBody<string> = { ...EARTH, parent: 'sun', search: CE.search };
const MARS: MissionBody<string> = { id: 'mars', name: 'Mars', pole: 'frame', frame: 'icrf', parent: 'sun', mu: MU_MARS, R: 3389.5,
  soi: CM.a * Math.pow(MU_MARS / GM_SUN, 0.4), floor: 3389.5 + 80, floorKind: 'atmosphere', search: CM.search };
const places: Record<string, (ms: number) => State> = { earth: CE.at, moon: moonAt, mars: CM.at };
const skyOf = (list: MissionBody<string>[]): Sky<string> =>
  makeSky(Object.fromEntries(list.map(b => [b.id, b])), 'sun', (id, ms) => places[id]!(ms));
const SOLAR = skyOf([SUN, EARTH_S, MOON, MARS]);
/** the same without the Moon, for the edge itself: no departure needs aiming clear of it */
const BARE = skyOf([SUN, EARTH_S, MARS]);

const nums = (s: State) => [s.r.x, s.r.y, s.r.z, s.v.x, s.v.y, s.v.z];
/** the same six numbers, to the bit */
const same = (a: State, b: State) => nums(a).every((x, i) => Object.is(x, nums(b)[i]));
const less = (a: State, b: State): State => ({ r: sub(a.r, b.r), v: sub(a.v, b.v) });
const plus = (a: State, b: State): State => ({ r: add(a.r, b.r), v: add(a.v, b.v) });

/** the page's own 300 km circle, and a TLI at the Moon from it: patched.test.ts's, as the gate flies it */
const LEO = stateFromElements({ rp: R_EARTH + 300, e: 0, i: 0.5, raan: 0, argp: 0, nu: 0 }, EARTH.mu);
function tli(days: number): PlanNode {
  const m = moonAt(T0 + days * DAY);
  const sol = lambertAlong(LEO.r, m.r, days * 86400, EARTH.mu, cross(LEO.r, LEO.v))!;
  return { t: T0, dv: dvComponents(nodeFrame(LEO), sub(sol.v1, LEO.v)) };
}

describe('the frame edge', () => {
  it('a plan that never leaves the Earth\'s sphere flies in the Sun\'s sky exactly as in the Earth\'s', () => {
    /* into the Moon; past it (the TLI's prograde taken down until the craft passes over 1,000 km up and leaves its sphere); about the
       Earth alone, with two nodes */
    const into = tli(3.2);
    let past: PlanNode | null = null;
    for (let k = 1; k <= 60 && !past; k++) {
      const n = { t: into.t, dv: { ...into.dv, p: into.dv.p - 0.5 * k } };
      const tr = buildTrajectory({ body: 'earth', t: T0, s: LEO }, [n], { horizonMs: 8 * DAY, moon: moonAt });
      const g = tr.segments.find(x => x.end === 'soi-out');
      if (g && g.el.rp > R_MOON + 1000) past = n;
    }
    expect(past).not.toBeNull();
    const plans: PlanNode[][] = [[into], [past!], [{ t: T0 + HOUR, dv: { p: 30, n: 0, r: 0 } }, { t: T0 + 3 * HOUR, dv: { p: -10, n: 5, r: 0 } }]];
    for (const nodes of plans) {
      const em = buildTrajectory({ body: 'earth', t: T0, s: LEO }, nodes, { horizonMs: 8 * DAY, moon: moonAt });
      const sun = buildTrajectory({ body: 'earth', t: T0, s: LEO }, nodes, { horizonMs: 8 * DAY, sky: SOLAR });
      expect(em.ended).not.toBe('escape');
      expect(JSON.stringify(sun.segments)).toBe(JSON.stringify(em.segments));
      expect(JSON.stringify([sun.closest, sun.approaches, sun.ended, sun.nodesApplied, encounters(sun)]))
        .toBe(JSON.stringify([em.closest, em.approaches, em.ended, em.nodesApplied, encounters(em)]));
      expect(sun.segments.every(g => g.epoch === T0)).toBe(true);
    }
  });

  it('leaving the Earth\'s sphere hands the craft to the Sun, turned into ICRF by the precession at the plan\'s start', () => {
    /* straight out of a low orbit, and out of one kept 120 days first: either way the axes were held at the plan's start, and the
       turn out of them is that epoch's, not the crossing's, which is tens of km away after 120 days */
    const out = { r: { x: R_EARTH + 500, y: 0, z: 0 }, v: { x: 0, y: 11.6, z: 0 } };
    const cases: { s: State; nodes: PlanNode[]; apart: number }[] = [
      { s: out, nodes: [], apart: 0.1 },
      { s: LEO, nodes: [{ t: T0 + 120 * DAY, dv: { p: 4000, n: 0, r: 0 } }], apart: 30 }
    ];
    for (const { s, nodes, apart } of cases) {
      const tr = buildTrajectory({ body: 'earth', t: T0, s }, nodes, { horizonMs: 160 * DAY, sky: BARE });
      const arcs = tr.segments, k = arcs.findIndex(g => g.end === 'soi-out');
      expect(arcs.map(g => g.body)).toEqual([...arcs.slice(0, k + 1).map(() => 'earth'), 'sun']);
      expect(arcs.map(g => g.epoch)).toEqual([...arcs.slice(0, k + 1).map(() => T0), null]);
      const g = arcs[k]!, h = arcs[k + 1]!;
      expect(same(h.s0, plus(modToJ2000(g.s1, T0), CE.at(g.t1)))).toBe(true);
      expect(dist(modToJ2000(g.s1, g.t1).r, modToJ2000(g.s1, T0).r)).toBeGreaterThan(apart);
      /* in the Earth's own sky, where it is the root, the same leaving is an escape */
      const alone = buildTrajectory({ body: 'earth', t: T0, s }, nodes, { horizonMs: 160 * DAY, moon: () => ({ r: { x: 0, y: 0, z: 1e7 }, v: { x: 0, y: 0, z: 0 } }) });
      expect(alone.ended).toBe('escape');
    }
  });

  it('coming in from the Sun holds the Earth\'s axes from that instant, and going out again turns by them', () => {
    /* about the Sun, from the Earth's circle a day and a bit ahead of the Earth (3 million km), aimed by Lambert at a point 60,000 km
       off the Earth's centre two weeks on, out of the ecliptic: the Earth catches the craft up, it falls through the sphere past the
       Earth at some 20,000 km, and goes out again */
    const T1 = T0 + 10 * DAY, tArr = T1 + 14 * DAY;
    const e1 = CE.at(T1), eArr = CE.at(tArr);
    const rS = CE.at(T1 + 3e6 / mag(e1.v) * 1000).r;
    const aim = add(eArr.r, scale(unit(cross(eArr.r, eArr.v)), 60000));
    const sol = lambertAlong(rS, aim, 14 * 86400, GM_SUN, cross(e1.r, e1.v))!;
    const tr = buildTrajectory({ body: 'sun', t: T1, s: { r: rS, v: sol.v1 } }, [], { horizonMs: 40 * DAY, sky: BARE });
    expect(tr.segments.map(g => g.body)).toEqual(['sun', 'earth', 'sun']);
    expect(tr.segments.map(g => g.end)).toEqual(['soi-in', 'soi-out', 'horizon']);
    const [a, b, c] = tr.segments as [typeof tr.segments[0], typeof tr.segments[0], typeof tr.segments[0]];
    expect([a.epoch, b.epoch, c.epoch]).toEqual([null, a.t1, null]);
    expect(b.t0).toBeGreaterThan(T1 + DAY);
    expect(same(b.s0, j2000ToMod(less(a.s1, CE.at(a.t1)), a.t1))).toBe(true);
    expect(same(c.s0, plus(modToJ2000(b.s1, a.t1), CE.at(b.t1)))).toBe(true);
    expect(b.el.rp).toBeGreaterThan(EARTH.floor);
    expect(b.el.e).toBeGreaterThan(1);
  });

  it('into Mars\'s sphere, ICRF into ICRF: nothing turned, and no epoch', () => {
    /* from Mars's circle 4 million km behind Mars, aimed at a point 20,000 km off its centre three weeks on */
    const T1 = T0 + 30 * DAY, tArr = T1 + 21 * DAY;
    const m1 = CM.at(T1), mArr = CM.at(tArr);
    const rS = CM.at(T1 - 4e6 / mag(m1.v) * 1000).r;
    const aim = add(mArr.r, scale(unit(cross(mArr.r, mArr.v)), 20000));
    const sol = lambertAlong(rS, aim, 21 * 86400, GM_SUN, cross(m1.r, m1.v))!;
    const tr = buildTrajectory({ body: 'sun', t: T1, s: { r: rS, v: sol.v1 } }, [], { horizonMs: 40 * DAY, sky: SOLAR });
    expect(tr.segments.map(g => g.body).slice(0, 2)).toEqual(['sun', 'mars']);
    const [a, b] = tr.segments as [typeof tr.segments[0], typeof tr.segments[0]];
    expect([a.epoch, b.epoch]).toEqual([null, null]);
    expect(same(b.s0, less(a.s1, CM.at(a.t1)))).toBe(true);
  });

  it('a sky is checked for a body in ICRF inside one in the mean equator of date', () => {
    expect(() => makeSky({ earth: EARTH, moon: { ...MOON, frame: 'icrf' } }, 'earth', (_id, ms) => moonAt(ms))).toThrow(/ICRF/);
    expect(() => SOLAR).not.toThrow();
  });
});

describe('the craft about any body', () => {
  it('in the Earth\'s own sky, about the Earth, is craftAt\'s geocentric state, to the bit', () => {
    const tr = buildTrajectory({ body: 'earth', t: T0, s: LEO }, [tli(3.2)], { horizonMs: 8 * DAY, moon: moonAt });
    expect(tr.segments.map(g => g.body)).toContain('moon');
    const sky = earthMoonSky(moonAt), t0 = tr.segments[0]!.t0, t1 = tr.segments[tr.segments.length - 1]!.t1;
    for (let k = 0; k <= 64; k++) {
      const t = t0 + (t1 - t0) * k / 64;
      const a = craftAt(tr, t, moonAt)!, b = craftIn(tr, t, sky, 'earth')!;
      expect(b.body).toBe(a.body);
      expect(same(b.s, a.s)).toBe(true);
      expect(same(b.at, a.geo)).toBe(true);
    }
    expect(() => craftIn(tr, t0, sky, 'mars' as 'earth')).toThrow(/not in the sky/);
  });

  /* the trip through the Earth's sphere, as above */
  function through(): Trajectory<string> {
    const T1 = T0 + 10 * DAY, tArr = T1 + 14 * DAY;
    const e1 = CE.at(T1), eArr = CE.at(tArr);
    const rS = CE.at(T1 + 3e6 / mag(e1.v) * 1000).r;
    const sol = lambertAlong(rS, add(eArr.r, scale(unit(cross(eArr.r, eArr.v)), 60000)), 14 * 86400, GM_SUN, cross(e1.r, e1.v))!;
    return buildTrajectory({ body: 'sun', t: T1, s: { r: rS, v: sol.v1 } }, [], { horizonMs: 40 * DAY, sky: BARE });
  }

  it('about the Sun, the craft goes on through the Earth\'s sphere without a jump, in and out', () => {
    const tr = through();
    for (const t of [tr.segments[0]!.t1, tr.segments[1]!.t1]) {
      const x = craftIn(tr, t - 1, BARE, 'sun')!, y = craftIn(tr, t + 1, BARE, 'sun')!;
      expect(x.body).not.toBe(y.body);
      /* 2 ms at the craft's own speed, and a velocity that changes by no more than a pull of a few μm/s² gives in that time */
      expect(Math.abs(dist(x.at.r, y.at.r) - 0.002 * mag(x.at.v))).toBeLessThan(1e-4);
      expect(dist(x.at.v, y.at.v)).toBeLessThan(1e-7);
    }
  });

  it('about the Earth while about the Sun, in the Earth\'s axes held at the visit\'s epoch, or at one given', () => {
    const tr = through(), [a, b, c] = tr.segments as [typeof tr.segments[0], typeof tr.segments[0], typeof tr.segments[0]];
    const helio = (t: number, g: typeof a) => craftIn(tr, t, BARE, 'sun')!.at;
    /* before the visit (the axes it is coming into), and after it (those it left): the visit's epoch, the instant it came in */
    for (const [t, g] of [[a.t0 + DAY, a], [c.t0 + DAY, c]] as const) {
      const e = craftIn(tr, t, BARE, 'earth')!;
      expect(e.body).toBe('sun');
      expect(same(e.at, j2000ToMod(less(helio(t, g), CE.at(t)), b.epoch!))).toBe(true);
      /* and about the Moon, though it was not in the sky this was flown in */
      const m = craftIn(tr, t, SOLAR, 'moon')!;
      expect(same(m.at, less(j2000ToMod(less(helio(t, g), CE.at(t)), b.epoch!), moonAt(t)))).toBe(true);
    }
    /* an epoch given is the one used */
    const te = T0 + 200 * DAY, t = c.t0 + DAY;
    expect(same(craftIn(tr, t, BARE, 'earth', te)!.at, j2000ToMod(less(craftIn(tr, t, BARE, 'sun')!.at, CE.at(t)), te))).toBe(true);
    /* during the visit, about the Sun: out of the Earth's axes at its own epoch */
    const tm = (b.t0 + b.t1) / 2, inside = craftIn(tr, tm, BARE, 'sun')!;
    expect(inside.body).toBe('earth');
    expect(same(inside.at, plus(modToJ2000(inside.s, b.epoch!), CE.at(tm)))).toBe(true);
  });
});
