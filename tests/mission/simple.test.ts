/* Simple mode's flat map (src/lib/mission/simple.ts): the plane it lies in, its up, an own orbit turned into it, and how far a plane
   is tilted from it; and the steps worked out there: a round orbit at a height in two burns, down through the air, home from the
   Moon; and the aiming at the Moon in the plane. */
import { describe, expect, it } from 'vitest';
import { alignOwn, comeDown, DOWN_ALT, HOME_ALT, homeFrom, mapPlane, roundOrbit, stepArc, tiltTo, upIn } from '../../src/lib/mission/simple';
import { aimAt, measure } from '../../src/lib/mission/target';
import { lambertAlong } from '../../src/lib/mission/lambert';
import { dvComponents, nodeFrame } from '../../src/lib/mission/node';
import { sub } from '../../src/lib/mission/vec';
import { buildTrajectory, type PlanNode } from '../../src/lib/mission/patched';
import { hohmannDv } from '../../src/lib/mission/transfer';
import { dvMag } from '../../src/lib/mission/node';
import { GM_MOON } from '../../src/lib/mission/bodies';
import { R_EARTH } from '../../src/lib/mission/bodies';
import { fromOwn, type OwnOrbit } from '../../src/lib/mission/sources';
import { moonAt } from '../../src/lib/mission/ephem';
import { propagate } from '../../src/lib/mission/uv';
import { GM_EARTH } from '../../src/lib/mission/bodies';
import { angle, cross, dot, norm, unit } from '../../src/lib/mission/vec';
import { angMom, DEG, rng } from './helpers';

const START = Date.UTC(2026, 10, 1), DAY = 86400e3;
const OWN: OwnOrbit = { body: 'earth', hp: 300, ha: 300, i: 28.5, raan: 0, argp: 0, nu: 0 };

describe('the flat map\'s plane', () => {
  it('is the Moon\'s orbit plane at the plan\'s start when the Moon is in the plan, its up the north pole seen in it', () => {
    for (const t of [START, START + 9.3 * DAY, Date.UTC(2031, 5, 17, 4), Date.UTC(2044, 0, 1)]) {
      const m = moonAt(t), p = mapPlane(t, null, moonAt);
      expect(p.of).toBe('moon');
      expect(Math.abs(dot(p.n, unit(m.r)))).toBeLessThan(1e-15);
      expect(Math.abs(dot(p.n, unit(m.v)))).toBeLessThan(1e-15);
      /* seen from the side the Moon goes round anticlockwise */
      expect(dot(p.n, cross(m.r, m.v))).toBeGreaterThan(0);
      expect(norm(p.n)).toBeCloseTo(1, 15);
      expect(Math.abs(dot(p.up, p.n))).toBeLessThan(1e-15);
      expect(norm(p.up)).toBeCloseTo(1, 15);
      /* the north pole points up the map: its part in the plane is up's */
      expect(angle(p.up, { x: -p.n.z * p.n.x, y: -p.n.z * p.n.y, z: 1 - p.n.z * p.n.z })).toBeLessThan(1e-12);
      /* the Moon's plane is 18 to 29 degrees from the equator, so its up is never the equator's */
      expect(Math.acos(p.n.z) / DEG).toBeGreaterThan(17);
      expect(Math.acos(p.n.z) / DEG).toBeLessThan(30);
    }
  });

  it('with the Moon cleared, is the plane of the craft\'s start, and the equator for a start with none', () => {
    const st = fromOwn({ ...OWN, i: 51.6, raan: 211 }, START)!;
    const p = mapPlane(START, st.s, null);
    expect(p.of).toBe('craft');
    expect(angle(p.n, angMom(st.s))).toBeLessThan(1e-15);
    /* a fall straight down has no plane */
    const fall = { r: { x: 7000, y: 0, z: 0 }, v: { x: -1, y: 0, z: 0 } };
    expect(mapPlane(START, fall, null)).toEqual({ n: { x: 0, y: 0, z: 1 }, up: { x: 0, y: 1, z: 0 }, of: 'equator' });
    expect(mapPlane(START, null, null).of).toBe('equator');
    /* an equatorial start: the plane is the equator's, the equinox to the right, so up is +y */
    const eq = fromOwn({ ...OWN, i: 0 }, START)!;
    const q = mapPlane(START, eq.s, null);
    expect(q.of).toBe('craft');
    expect(q.up).toEqual({ x: 0, y: 1, z: 0 });
    expect(upIn({ x: 0, y: 0, z: -1 })).toEqual({ x: 0, y: 1, z: 0 });
  });

  it('is seen from the side its normal points to: an orbit going round with the Moon goes anticlockwise on it', () => {
    const p = mapPlane(START, null, moonAt);
    const o = alignOwn(OWN, p.n), st = fromOwn(o, START)!;
    /* screen right is up × n (the camera looks down −n, with up at the top) */
    const right = cross(p.up, p.n);
    const at = (dt: number) => { const s = propagate(st.s, dt, GM_EARTH)!; return { x: dot(s.r, right), y: dot(s.r, p.up) }; };
    for (let k = 0; k < 8; k++) {
      const a = at(k * 600), b = at(k * 600 + 60);
      expect(a.x * b.y - a.y * b.x).toBeGreaterThan(0);
    }
  });
});

describe('an own orbit turned into the map\'s plane', () => {
  it('has the plane\'s normal for its own, to 1e-12, its heights, its periapsis\'s direction and the craft\'s place kept', () => {
    const r = rng(20261101);
    const planes = [
      ...[START, START + 13 * DAY, Date.UTC(2035, 2, 3)].map(t => mapPlane(t, null, moonAt).n),
      ...Array.from({ length: 200 }, () => unit({ x: r() * 2 - 1, y: r() * 2 - 1, z: r() * 2 - 1 })),
      /* near the pole either way, and on the equator's own plane */
      unit({ x: 1e-9, y: -2e-9, z: 1 }), unit({ x: 3e-7, y: 1e-7, z: -1 }), { x: 0, y: -1, z: 0 }, { x: 1, y: 0, z: 0 }
    ];
    for (const n of planes) {
      for (const body of ['earth', 'moon'] as const) {
        const o0: OwnOrbit = { body, hp: 120 + 900 * r(), ha: 2000 + 9000 * r(), i: 180 * r(), raan: 360 * r(), argp: 360 * r(), nu: 360 * r() };
        const o = alignOwn(o0, n), st = fromOwn(o, START)!;
        expect(angle(angMom(st.s), n)).toBeLessThan(1e-12);
        expect(o).toMatchObject({ body, hp: o0.hp, ha: o0.ha, argp: o0.argp, nu: o0.nu });
        expect(o.raan).toBeGreaterThanOrEqual(0);
        expect(o.raan).toBeLessThan(360);
        expect(o.i).toBeGreaterThanOrEqual(0);
        expect(o.i).toBeLessThanOrEqual(180);
      }
    }
  });

  it('on the equator\'s own plane keeps its node, which has none, and turned again into the same plane is the same orbit', () => {
    expect(alignOwn({ ...OWN, raan: 42 }, { x: 0, y: 0, z: 1 })).toEqual({ ...OWN, i: 0, raan: 42 });
    expect(alignOwn({ ...OWN, raan: 42 }, { x: 0, y: 0, z: -1 })).toEqual({ ...OWN, i: 180, raan: 42 });
    const n = mapPlane(START, null, moonAt).n, once = alignOwn(OWN, n);
    expect(alignOwn(once, n)).toEqual(once);
  });
});

describe('how far a plane is tilted from the map\'s', () => {
  it('is the angle between the planes, in radians, from 0 to π/2, the same for an orbit going either way round', () => {
    const n = { x: 0, y: 0, z: 1 };
    expect(tiltTo({ x: 0, y: 0, z: 5 }, n)).toBe(0);
    expect(tiltTo({ x: 0, y: 0, z: -5 }, n)).toBe(0);
    expect(tiltTo({ x: 3, y: 0, z: 0 }, n)).toBeCloseTo(Math.PI / 2, 15);
    expect(tiltTo({ x: 0, y: Math.sin(30 * DEG), z: Math.cos(30 * DEG) }, n)).toBeCloseTo(30 * DEG, 15);
    expect(tiltTo({ x: 0, y: Math.sin(150 * DEG), z: Math.cos(150 * DEG) }, n)).toBeCloseTo(30 * DEG, 15);
    /* an own orbit at 28.5 degrees to the equator, and a satellite's, against the Moon's plane */
    const p = mapPlane(START, null, moonAt).n;
    const st = fromOwn(OWN, START)!, flat = fromOwn(alignOwn(OWN, p), START)!;
    expect(tiltTo(angMom(flat.s), p)).toBeLessThan(1e-12);
    expect(tiltTo(angMom(st.s), p)).toBeGreaterThan(1 * DEG);
  });
});

describe('the steps worked out on the flat map', () => {
  const OPTS = { horizonMs: 10 * DAY, moon: moonAt };
  const flat = (o: Partial<OwnOrbit> = {}) => fromOwn(alignOwn({ ...OWN, ...o }, mapPlane(START, null, moonAt).n), START)!;
  /** the plan's orbit after its last burn, as heights above the Earth */
  const after = (st: ReturnType<typeof flat>, nodes: PlanNode[]) => {
    const tr = buildTrajectory(st, nodes, OPTS), g = stepArc(tr)!;
    return { tr, pe: g.el.rp - R_EARTH, ap: g.el.ra - R_EARTH, e: g.el.e };
  };

  it('a round orbit at a height, out from 300 km to 35,786 km: two burns, round there, for what Hohmann\'s two cost', () => {
    const st = flat(), r = roundOrbit(st, [], OPTS, 35786, moonAt);
    if (!('nodes' in r)) throw new Error(r.refused);
    const a = after(st, r.nodes), hm = hohmannDv(GM_EARTH, R_EARTH + 300, R_EARTH + 35786);
    expect(Math.abs(a.pe - 35786)).toBeLessThan(1);
    expect(Math.abs(a.ap - 35786)).toBeLessThan(1);
    expect(Math.abs(dvMag(r.nodes[0].dv) + dvMag(r.nodes[1].dv) - (hm.dv1 + hm.dv2) * 1000)).toBeLessThan(0.1);
    /* in the plane: speed up twice, nothing out of it or out */
    for (const n of r.nodes) expect([n.dv.p > 0, n.dv.n, n.dv.r]).toEqual([true, 0, 0]);
    /* half a transfer apart */
    expect(Math.abs((r.nodes[1].t - r.nodes[0].t) / 1000 - hm.tof)).toBeLessThan(1);
  });

  it('in from 35,786 km to 300 km, and from an ellipse to a height between its points: round there each time', () => {
    const geo = flat({ hp: 35786, ha: 35786 }), down = roundOrbit(geo, [], OPTS, 300, moonAt);
    if (!('nodes' in down)) throw new Error(down.refused);
    const a = after(geo, down.nodes), hm = hohmannDv(GM_EARTH, R_EARTH + 300, R_EARTH + 35786);
    expect([Math.abs(a.pe - 300) < 1, Math.abs(a.ap - 300) < 1]).toEqual([true, true]);
    for (const n of down.nodes) expect(n.dv.p).toBeLessThan(0);
    expect(Math.abs(dvMag(down.nodes[0].dv) + dvMag(down.nodes[1].dv) - (hm.dv1 + hm.dv2) * 1000)).toBeLessThan(0.1);
    const ell = flat({ hp: 300, ha: 20000 });
    for (const h of [2000, 150]) {
      const r = roundOrbit(ell, [], OPTS, h, moonAt);
      if (!('nodes' in r)) throw new Error(r.refused);
      const b = after(ell, r.nodes);
      expect([h, Math.abs(b.pe - h) < 1, Math.abs(b.ap - h) < 1]).toEqual([h, true, true]);
    }
    /* after a burn already in the plan: from the orbit that burn leaves */
    const burn: PlanNode = { t: START + 1800e3, dv: { p: 300, n: 0, r: 0 } }, r = roundOrbit(flat(), [burn], OPTS, 5000, moonAt);
    if (!('nodes' in r)) throw new Error(r.refused);
    expect(r.nodes[0].t).toBeGreaterThan(burn.t);
    const c = after(flat(), [burn, ...r.nodes]);
    expect([Math.abs(c.pe - 5000) < 1, Math.abs(c.ap - 5000) < 1]).toEqual([true, true]);
  });

  it('refuses a height under the surface, and an orbit round at that height already', () => {
    expect(roundOrbit(flat(), [], OPTS, -5, moonAt)).toEqual({ refused: 'bad-height' });
    expect(roundOrbit(flat(), [], OPTS, 300.4, moonAt)).toEqual({ refused: 'there' });
  });

  it('down through the air: the low point put 50 km up at the next high point, and the plan ends coming down', () => {
    expect(DOWN_ALT).toBeLessThan(120);
    for (const o of [{}, { hp: 400, ha: 9000 }, { hp: 35786, ha: 35786 }]) {
      const st = flat(o), d = comeDown(buildTrajectory(st, [], OPTS), moonAt);
      if (!('node' in d)) throw new Error(d.refused);
      const a = after(st, [d.node]);
      expect(Math.abs(a.pe - DOWN_ALT)).toBeLessThan(1);
      expect(d.node.dv.p).toBeLessThan(0);
      expect(a.tr.ended).toBe('reentry');
    }
  });

  it('refuses to come down about the Moon, which has no air, and an orbit that comes down through it already', () => {
    const lunar = fromOwn({ ...OWN, body: 'moon', hp: 100, ha: 100 }, START)!;
    expect(comeDown(buildTrajectory(lunar, [], OPTS), moonAt)).toEqual({ refused: 'no-air' });
    const low = flat({ hp: 80, ha: 900 });
    expect(comeDown(buildTrajectory(low, [], OPTS), moonAt)).toEqual({ refused: 'down-already' });
    /* from the orbit after the plan's last burn, not its first: a burn back of 150 m/s brings the 300 km circle down already */
    const back: PlanNode = { t: START + 1800e3, dv: { p: -150, n: 0, r: 0 } }, tr = buildTrajectory(flat(), [back], OPTS);
    expect(tr.ended).toBe('reentry');
    expect(comeDown(tr, moonAt)).toEqual({ refused: 'down-already' });
  });
});

describe('home from the Moon', () => {
  const OPTS = { horizonMs: 30 * DAY, moon: moonAt };
  const lunar = (t: number, o: Partial<OwnOrbit> = {}, n = mapPlane(t, null, moonAt).n) =>
    fromOwn(alignOwn({ body: 'moon', hp: 100, ha: 100, i: 0, raan: 0, argp: 0, nu: 0, ...o }, n), t)!;
  const period = 2 * Math.PI * Math.sqrt((1737.4 + 100) ** 3 / GM_MOON) * 1000;

  it('from a 100 km orbit in the Moon\'s plane: one burn ahead within a lap, in the plane, back to a 50 km perigee in the Earth\'s air', () => {
    expect(HOME_ALT).toBeLessThan(120);
    for (const t of [START, START + 8.25 * DAY, Date.UTC(2027, 3, 3), Date.UTC(2031, 6, 19, 18)]) {
      for (const nu of [0, 90, 180, 270]) {
        const st = lunar(t, { nu }), r = homeFrom(st, [], OPTS, moonAt);
        if (!('node' in r)) throw new Error(`${new Date(t).toISOString()} ${nu}: ${r.refused}`);
        const tr = buildTrajectory(st, [r.node], OPTS);
        expect([r.node.dv.n, r.node.dv.r]).toEqual([0, 0]);
        /* patched conics' prograde way home from 100 km: about 0.8 km/s (the retrograde one, the craft going round the Earth the
           other way, costs nearer 1 km/s) */
        expect(r.node.dv.p).toBeGreaterThan(700);
        expect(r.node.dv.p).toBeLessThan(900);
        expect(r.node.t).toBeGreaterThanOrEqual(t);
        expect(r.node.t - t).toBeLessThan(period);
        expect(Math.abs(measure(tr, 'return-perigee') - HOME_ALT)).toBeLessThan(1);
        expect(tr.ended).toBe('reentry');
        expect(tr.segments[tr.segments.length - 1]!.body).toBe('earth');
      }
    }
  });

  it('from an orbit going round the Moon the other way, and after a burn already in the plan (never at its instant)', () => {
    const t = START + 3 * DAY, n = mapPlane(t, null, moonAt).n;
    const retro = lunar(t, { nu: 45 }, { x: -n.x, y: -n.y, z: -n.z }), r = homeFrom(retro, [], OPTS, moonAt);
    if (!('node' in r)) throw new Error(r.refused);
    const tr = buildTrajectory(retro, [r.node], OPTS);
    expect([Math.abs(measure(tr, 'return-perigee') - HOME_ALT) < 1, tr.ended]).toEqual([true, 'reentry']);
    /* a burn that raises the orbit's far side first: home from the orbit it leaves */
    const st = lunar(t), raise: PlanNode = { t: t + 600e3, dv: { p: 60, n: 0, r: 0 } }, h = homeFrom(st, [raise], OPTS, moonAt);
    if (!('node' in h)) throw new Error(h.refused);
    expect(h.node.t).toBeGreaterThan(raise.t + 999);
    const tr2 = buildTrajectory(st, [raise, h.node], OPTS);
    expect([Math.abs(measure(tr2, 'return-perigee') - HOME_ALT) < 1, tr2.ended]).toEqual([true, 'reentry']);
  });

  it('refuses from an orbit not about the Moon, from one leaving it, and from one whose plane is square to the Moon\'s motion', () => {
    expect(homeFrom(fromOwn(OWN, START)!, [], OPTS, moonAt)).toEqual({ refused: 'not-moon' });
    const st = lunar(START), away: PlanNode = { t: START + 600e3, dv: { p: 1500, n: 0, r: 0 } };
    expect(homeFrom(st, [away], OPTS, moonAt)).toEqual({ refused: 'open' });
    /* the plane's normal along the Moon's velocity: no way out in it goes against the Moon's motion */
    const m = moonAt(START), square = lunar(START, {}, unit(m.v));
    expect(homeFrom(square, [], OPTS, moonAt)).toEqual({ refused: 'tilted' });
  });
});

describe('the aiming at the Moon in the plane', () => {
  it('moves only the two parts of the burn in the orbit\'s plane, and still passes 100 km above the Moon', () => {
    const OPTS = { horizonMs: 10 * DAY, moon: moonAt };
    const n = mapPlane(START, null, moonAt).n, st = fromOwn(alignOwn(OWN, n), START)!;
    /* the cheapest of a revolution's departures on a 3.2-day Lambert transfer to the Moon's centre, its normal part let go */
    const P = 2 * Math.PI * Math.sqrt((R_EARTH + 300) ** 3 / GM_EARTH) * 1000;
    let best: PlanNode | null = null;
    for (let k = 0; k < 60; k++) {
      const t = START + Math.round(k / 60 * P), c = propagate(st.s, (t - START) / 1000, GM_EARTH)!, tof = 3.2 * 86400;
      const sol = lambertAlong(c.r, moonAt(t + tof * 1000).r, tof, GM_EARTH, cross(c.r, c.v));
      if (!sol) continue;
      const dv = dvComponents(nodeFrame(c), sub(sol.v1, c.v));
      if (!best || dvMag(dv) < dvMag(best.dv)) best = { t, dv: { p: dv.p, n: 0, r: dv.r } };
    }
    const aimed = aimAt(st, [best!], 0, 'moon', 100, undefined, OPTS, undefined, 6000, ['p', 'r']);
    expect(aimed.converged).toBe(true);
    expect(aimed.nodes[0]!.dv.n).toBe(0);
    const tr = buildTrajectory(st, aimed.nodes, OPTS);
    expect(Math.abs(measure(tr, 'periselene') - 100)).toBeLessThan(1);
    /* the whole burn moved, all three parts, as Full mode aims it: the normal part is no longer 0 */
    const full = aimAt(st, [best!], 0, 'moon', 100, undefined, OPTS);
    expect(full.nodes[0]!.dv.n).not.toBe(0);
  });
});
