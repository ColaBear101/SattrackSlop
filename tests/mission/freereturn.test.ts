/* A free return round the Moon (src/lib/mission/freereturn.ts): one burn that passes behind the Moon at the height asked and comes back
   to a perigee in the Earth's air, flown by the planner's own patched conics; in the plane for Simple mode's map; after a burn already
   in the plan; and why there is none, with the nearest height that has one. */
import { describe, expect, it } from 'vitest';
import { FREE_PERIGEE, freeReturn, type FreeReturn } from '../../src/lib/mission/freereturn';
import { alignOwn, HOME_ALT, mapPlane } from '../../src/lib/mission/simple';
import { buildTrajectory, type PatchOptions, type PlanNode, type Start } from '../../src/lib/mission/patched';
import { fromOwn, type OwnOrbit } from '../../src/lib/mission/sources';
import { GM_EARTH, R_EARTH, R_MOON } from '../../src/lib/mission/bodies';
import { visits } from '../../src/lib/mission/trip';
import { moonAt } from '../../src/lib/mission/ephem';
import { lambertAlong } from '../../src/lib/mission/lambert';
import { cross, dot, norm, sub, unit } from '../../src/lib/mission/vec';
import { propagate } from '../../src/lib/mission/uv';
import { quickNode } from '../../src/lib/mission/nodes';

const START = Date.UTC(2026, 10, 1), DAY = 86400e3;
const OPTS: PatchOptions = { horizonMs: 4 * DAY, moon: moonAt }, LONG: PatchOptions = { horizonMs: 20 * DAY, moon: moonAt };
const OWN: OwnOrbit = { body: 'earth', hp: 300, ha: 300, i: 28.5, raan: 0, argp: 0, nu: 0 };
const flat = (t: number, o: Partial<OwnOrbit> = {}): Start => fromOwn(alignOwn({ ...OWN, ...o }, mapPlane(t, null, moonAt).n), t)!;
const got = (r: ReturnType<typeof freeReturn>): FreeReturn => { if ('refused' in r) throw new Error('refused: ' + r.refused + ' ' + r.nearest); return r; };

describe('a free return round the Moon', () => {
  it('flown as any plan is: one burn, one pass at the height asked, and down through the Earth\'s air', () => {
    for (const [t, alt] of [[START, 100], [START, 3000], [Date.UTC(2028, 6, 20), 1500], [Date.UTC(2031, 3, 2, 7), 12000]] as const) {
      const st = flat(t), r = got(freeReturn(st, [], OPTS, { alt, moon: moonAt })), tr = buildTrajectory(st, [r.node], LONG);
      expect(tr.segments.map(g => g.body)).toEqual(['earth', 'earth', 'moon', 'earth']);
      expect(tr.ended).toBe('reentry');
      expect(Math.abs(tr.segments[2]!.el.rp - R_MOON - alt)).toBeLessThan(0.51);
      expect(Math.abs(tr.segments[3]!.el.rp - R_EARTH - FREE_PERIGEE)).toBeLessThan(1.01);
      /* what it says of itself is what is flown */
      const v = visits(tr)[0]!;
      expect(Math.abs(v.t - r.pass)).toBeLessThan(1000);
      expect(Math.abs(tr.segments[3]!.t1 - r.back)).toBeLessThan(1000);
      expect(r.node.t).toBeGreaterThanOrEqual(st.t);
      expect(r.node.t - st.t).toBeLessThanOrEqual(2 * DAY);
    }
  });

  it('goes behind the Moon: against its motion, its nearest point on the side away from the Earth', () => {
    const st = flat(START), r = got(freeReturn(st, [], OPTS, { alt: 1500, moon: moonAt })), g = buildTrajectory(st, [r.node], LONG).segments[2]!;
    const m = moonAt(r.pass), s = propagate(g.s0, (r.pass - g.t0) / 1000, g.el.mu)!;
    expect(dot(g.el.h, cross(m.r, m.v))).toBeLessThan(0);
    expect(dot(unit(s.r), unit(m.r))).toBeGreaterThan(0.9);
  });

  it('comes home going round the Earth the way it left, and costs what a flight to the Moon does', () => {
    const st = flat(START), r = got(freeReturn(st, [], OPTS, { alt: 100, moon: moonAt })), tr = buildTrajectory(st, [r.node], LONG);
    expect(dot(tr.segments[1]!.el.h, tr.segments[3]!.el.h)).toBeGreaterThan(0);
    const dv = Math.hypot(r.node.dv.p, r.node.dv.n, r.node.dv.r);
    expect(dv).toBeGreaterThan(3080);
    expect(dv).toBeLessThan(3180);
    /* Apollo's: near three days out and three back */
    expect((r.pass - r.node.t) / DAY).toBeCloseTo(2.76, 1);
    expect((r.back - r.node.t) / DAY).toBeCloseTo(5.65, 1);
    /* high up, a faster flight comes home to the same perigee the other way round: 2.27 days out from here, against 4.20 */
    const page = fromOwn(OWN, Date.UTC(2026, 10, 8))!, far = got(freeReturn(page, [], OPTS, { alt: 10000, moon: moonAt })), long = buildTrajectory(page, [far.node], LONG);
    expect(dot(long.segments[1]!.el.h, long.segments[3]!.el.h)).toBeGreaterThan(0);
    expect((far.pass - far.node.t) / DAY).toBeCloseTo(4.2, 1);
  });

  it('kept in the plane, its burn has no normal part and it still meets both', () => {
    const st = flat(START), r = got(freeReturn(st, [], OPTS, { alt: 1500, perigee: HOME_ALT, moon: moonAt, inPlane: true }));
    expect(r.node.dv.n).toBe(0);
    expect(Math.abs(r.alt - 1500)).toBeLessThan(0.51);
    expect(Math.abs(r.perigee - HOME_ALT)).toBeLessThan(1.01);
  });

  it('from an orbit tilted to the Moon\'s, and from a long ellipse, at its cheapest departure of the two days', () => {
    const tilted = fromOwn(OWN, START)!, a = got(freeReturn(tilted, [], OPTS, { alt: 1000, moon: moonAt }));
    expect(Math.abs(a.alt - 1000)).toBeLessThan(0.51);
    const long = flat(START, { hp: 250, ha: 35786, argp: 70 }), b = got(freeReturn(long, [], OPTS, { alt: 1000, moon: moonAt }));
    expect(Math.abs(b.alt - 1000)).toBeLessThan(0.51);
    /* the burns of every half minute of the two days, for as long a flight to the Moon's centre: none is much cheaper */
    const tof = (b.pass - b.node.t) / 1000;
    let least = Infinity;
    for (let t = long.t; t < long.t + 2 * DAY; t += 30e3) {
      const s = propagate(long.s, (t - long.t) / 1000, GM_EARTH)!, l = lambertAlong(s.r, moonAt(t + tof * 1000).r, tof, GM_EARTH, cross(s.r, s.v));
      if (l) least = Math.min(least, norm(sub(l.v1, s.v)) * 1000);
    }
    expect(Math.hypot(b.node.dv.p, b.node.dv.n, b.node.dv.r)).toBeLessThan(least + 60);
  });

  it('goes after the plan\'s last burn, never at its instant, and to the perigee asked', () => {
    const st = flat(START), q = quickNode(buildTrajectory(st, [], OPTS), 'apo-to', { height: 2000, moon: moonAt });
    if ('refused' in q) throw new Error(q.refused);
    const plan: PlanNode[] = [q.node], r = got(freeReturn(st, plan, OPTS, { alt: 2000, perigee: 200, moon: moonAt }));
    expect(r.node.t).toBeGreaterThan(q.node.t);
    const tr = buildTrajectory(st, [...plan, r.node], LONG), last = tr.segments.findIndex(g => g.body === 'moon') + 1;
    expect(Math.abs(tr.segments[last]!.el.rp - R_EARTH - 200)).toBeLessThan(1.01);
  });

  it('burns within the two days, from an orbit days long too, and a second after a burn it follows at once', () => {
    /* 200,000 km out and 3.9 days round, past its periapsis, whose next pass would be the cheap place; and 100,000 km out, where now is */
    const at = (o: Partial<OwnOrbit>) => fromOwn(alignOwn({ ...OWN, ...o }, mapPlane(START, null, moonAt).n), START)!;
    const none: PlanNode[] = [{ t: START, dv: { p: 0, n: 0, r: 0 } }];
    const late = got(freeReturn(at({ ha: 200000, argp: 60, nu: 40 }), none, OPTS, { alt: 1500, moon: moonAt }));
    expect(late.node.t).toBeLessThanOrEqual(START + 1000 + 2 * DAY);
    const now = got(freeReturn(at({ ha: 100000, nu: 60 }), none, OPTS, { alt: 5000, moon: moonAt }));
    expect(now.node.t).toBeGreaterThanOrEqual(START + 1000);
    expect(now.node.t).toBeLessThan(START + 1100);
  });

  it('refuses a height too great for one and names the nearest that has one, which has', () => {
    const st = flat(START), r = freeReturn(st, [], OPTS, { alt: 45000, moon: moonAt });
    expect(r).toMatchObject({ refused: 'none' });
    const near = (r as { nearest: number }).nearest;
    expect(near).toBeGreaterThan(20000);
    expect(near).toBeLessThan(45000);
    expect(near % 100).toBe(0);
    expect(Math.abs(got(freeReturn(st, [], OPTS, { alt: near, moon: moonAt })).alt - near)).toBeLessThan(0.51);
    expect(freeReturn(st, [], OPTS, { alt: near + 400, moon: moonAt })).toMatchObject({ refused: 'none' });
  }, 40000);

  it('refuses no height, an orbit about the Moon, and one leaving the Earth', () => {
    const st = flat(START);
    for (const alt of [0, -5, NaN]) expect(freeReturn(st, [], OPTS, { alt, moon: moonAt })).toEqual({ refused: 'bad-height' });
    expect(freeReturn(st, [], OPTS, { alt: 100, perigee: -1, moon: moonAt })).toEqual({ refused: 'bad-height' });
    const lunar = fromOwn({ ...OWN, body: 'moon', hp: 100, ha: 100 }, START)!;
    expect(freeReturn(lunar, [], OPTS, { alt: 100, moon: moonAt })).toEqual({ refused: 'not-earth' });
    expect(freeReturn(st, [{ t: START + 1e6, dv: { p: 4000, n: 0, r: 0 } }], OPTS, { alt: 100, moon: moonAt })).toEqual({ refused: 'open' });
  });
});
