import { describe, expect, it } from 'vitest';
import { aimAtMoon, bPlane, circularize, lunarInsertion, matchPlane, measure, nextPlaneCrossing, refine, setOppositeApse } from '../../src/lib/mission/target';
import { buildTrajectory } from '../../src/lib/mission/patched';
import { porkchop } from '../../src/lib/mission/porkchop';
import { moonAt } from '../../src/lib/mission/ephem';
import { elements, stateFromElements } from '../../src/lib/mission/conic';
import { GM_EARTH, GM_MOON, R_EARTH, R_MOON } from '../../src/lib/mission/bodies';
import { applyDv, dvComponents, nodeFrame } from '../../src/lib/mission/node';
import { propagate } from '../../src/lib/mission/uv';
import { lambertAlong } from '../../src/lib/mission/lambert';
import { cross, sub } from '../../src/lib/mission/vec';
import { DEG, mag } from './helpers';

const T0 = Date.UTC(2026, 10, 1);
const DAY = 86400_000;

describe('quick nodes', () => {
  it('circularize at apoapsis leaves a circle at the apoapsis radius', () => {
    const s = stateFromElements({ rp: R_EARTH + 300, ra: R_EARTH + 3000, i: 0.6, raan: 1, argp: 2, nu: 0.4 }, GM_EARTH);
    const c = circularize(s, T0, GM_EARTH, 'apo')!;
    const el = elements(applyDv(c.s, c.dv), GM_EARTH);
    expect(el.e).toBeLessThan(1e-12);
    expect(Math.abs(el.rp - (R_EARTH + 3000))).toBeLessThan(1e-6);
    expect(c.t).toBeGreaterThan(T0);
    expect(c.dv.p).toBeGreaterThan(0);
    expect(c.dv.n).toBe(0);
  });

  it('setting the opposite apse at periapsis gives exactly the radius asked', () => {
    const s = stateFromElements({ rp: R_EARTH + 400, e: 0.01, i: 0.9, raan: 0.3, argp: 0.2, nu: 2 }, GM_EARTH);
    const c = setOppositeApse(s, T0, GM_EARTH, 'peri', 50000)!;
    const el = elements(applyDv(c.s, c.dv), GM_EARTH);
    expect(Math.abs(el.ra - 50000)).toBeLessThan(1e-6);
  });

  it('matching the equator from 51.6° turns the plane onto it at a node and keeps the shape', () => {
    const s = stateFromElements({ rp: R_EARTH + 420, e: 0.0005, i: 51.6 * DEG, raan: 1.1, argp: 0.5, nu: 1 }, GM_EARTH);
    const before = elements(s, GM_EARTH);
    const c = matchPlane(s, T0, GM_EARTH, { x: 0, y: 0, z: 1 })!;
    expect(Math.abs(c.s.r.z)).toBeLessThan(1e-6);                  // at a node of the equator
    const after = elements(applyDv(c.s, c.dv), GM_EARTH);
    expect(after.i).toBeLessThan(1e-10);
    expect(Math.abs(after.a - before.a)).toBeLessThan(1e-6);
    expect(Math.abs(after.e - before.e)).toBeLessThan(1e-12);
    /* the cost is the textbook 2·v⊥·sin(θ/2), v⊥ the horizontal speed there */
    const r = mag(c.s.r), vh = mag(cross(c.s.r, c.s.v)) / r;
    expect(Math.abs(Math.hypot(c.dv.p, c.dv.n, c.dv.r) - 2 * vh * Math.sin(51.6 * DEG / 2) * 1000)).toBeLessThan(1e-6);
    const asc = nextPlaneCrossing(s, T0, GM_EARTH, { x: 0, y: 0, z: 1 }, 'asc')!;
    expect(asc.s.v.z).toBeGreaterThan(0);
  });
});

describe('to the Moon: porkchop, TLI, refinement, insertion', () => {
  /* a 300 km circle in the plane of the Moon's orbit */
  const m0 = moonAt(T0);
  const hM = cross(m0.r, m0.v), n = { x: hM.x / mag(hM), y: hM.y / mag(hM), z: hM.z / mag(hM) };
  const e1 = { x: m0.r.x / mag(m0.r), y: m0.r.y / mag(m0.r), z: m0.r.z / mag(m0.r) }, e2 = cross(n, e1);
  const r = R_EARTH + 300, v = Math.sqrt(GM_EARTH / r);
  const s = { r: { x: e1.x * r, y: e1.y * r, z: e1.z * r }, v: { x: e2.x * v, y: e2.y * v, z: e2.z * v } };
  const start = { body: 'earth' as const, t: T0, s };
  const craft = (ms: number) => propagate(s, (ms - T0) / 1000, GM_EARTH);

  it('the porkchop\'s cheapest TLI from 300 km is about 3.1 km/s, meets the Moon at under 1.2 km/s, and every cell flies back to the Moon', () => {
    const g = porkchop({ craft, moon: moonAt, depFrom: T0, depTo: T0 + 0.25 * DAY, nDep: 48, tofFrom: 2.5 * 86400, tofTo: 5.5 * 86400, nTof: 24, captureAlt: 100 });
    expect(g.best).not.toBeNull();
    const k = g.best!.i * g.tofs.length + g.best!.j;
    expect(g.dv1[k]!).toBeGreaterThan(3000);
    expect(g.dv1[k]!).toBeLessThan(3250);
    expect(g.vinf[k]!).toBeLessThan(1.2);
    expect(g.capture[k]!).toBeGreaterThan(600);
    expect(g.capture[k]!).toBeLessThan(1100);
    /* spot-check: the best cell's transfer, flown, arrives at the Moon's centre */
    const dep = g.deps[g.best!.i]!, tof = g.tofs[g.best!.j]!;
    const c = craft(dep)!, mA = moonAt(dep + tof * 1000);
    const sol = lambertAlong(c.r, mA.r, tof, GM_EARTH, cross(c.r, c.v))!;
    const end = propagate({ r: c.r, v: sol.v1 }, tof, GM_EARTH)!;
    expect(mag(sub(end.r, mA.r))).toBeLessThan(1e-4);
  });

  it('refinement aims the TLI at a 100 km periselene (to 1 km), then at a polar orbit too, and insertion closes the orbit', () => {
    const g = porkchop({ craft, moon: moonAt, depFrom: T0, depTo: T0 + 0.25 * DAY, nDep: 48, tofFrom: 2.5 * 86400, tofTo: 5.5 * 86400, nTof: 24, captureAlt: 100 });
    const dep = g.deps[g.best!.i]!, tof = g.tofs[g.best!.j]!;
    const c = craft(dep)!, mA = moonAt(dep + tof * 1000);
    const sol = lambertAlong(c.r, mA.r, tof, GM_EARTH, cross(c.r, c.v))!;
    const tli = { t: dep, dv: dvComponents(nodeFrame(c), sub(sol.v1, c.v)) };
    const opts = { horizonMs: 8 * DAY, moon: moonAt };
    const r1 = refine(start, [tli], 0, ['p', 'n', 'r'], [{ kind: 'periselene', value: 100, tol: 1 }], opts);
    expect(r1.converged, 'residuals ' + r1.residuals).toBe(true);
    expect(Math.abs(measure(r1.trajectory, 'periselene') - 100)).toBeLessThanOrEqual(1);
    const r2 = aimAtMoon(start, r1.nodes, 0, 100, 90 * DEG, opts);
    expect(r2.converged, 'residuals ' + r2.residuals).toBe(true);
    /* in the B-plane first: a polar arrival from an equatorial one is a few hundred trajectories, not thousands */
    expect(r2.flights!).toBeLessThan(1500);
    expect(Math.abs(measure(r2.trajectory, 'lunar-inclination') - 90 * DEG)).toBeLessThanOrEqual(0.05 * DEG);
    const loi = lunarInsertion(r2.trajectory)!;
    expect(loi).not.toBeNull();
    expect(loi.dv.p).toBeLessThan(0);                              // a capture is a retrograde burn
    const tr3 = buildTrajectory(start, [...r2.nodes, { t: loi.t, dv: loi.dv }], opts);
    const last = tr3.segments[tr3.segments.length - 1]!;
    expect(last.body).toBe('moon');
    expect(last.el.e).toBeLessThan(1e-9);
    expect(Math.abs(last.el.rp - (R_MOON + 100))).toBeLessThan(1.01);
    expect(Math.abs(Math.hypot(loi.dv.p, loi.dv.n, loi.dv.r))).toBeGreaterThan(600);
    void GM_MOON;
  });

  it('the B-plane: cos i = cos θ · sin δ on the flown arrival, and an inclination the approach cannot give is refused with the range it can', () => {
    const g = porkchop({ craft, moon: moonAt, depFrom: T0, depTo: T0 + 0.25 * DAY, nDep: 48, tofFrom: 2.5 * 86400, tofTo: 5.5 * 86400, nTof: 24, captureAlt: 100 });
    const dep = g.deps[g.best!.i]!, tof = g.tofs[g.best!.j]!;
    const c = craft(dep)!, mA = moonAt(dep + tof * 1000);
    const sol = lambertAlong(c.r, mA.r, tof, GM_EARTH, cross(c.r, c.v))!;
    const tli = { t: dep, dv: dvComponents(nodeFrame(c), sub(sol.v1, c.v)) };
    const opts = { horizonMs: 8 * DAY, moon: moonAt };
    const R = refine(start, [tli], 0, ['p', 'n', 'r'], [{ kind: 'periselene', value: 300, tol: 1 }], opts);
    for (const dn of [-6, -2, 0, 3, 7]) {
      const tr = buildTrajectory(start, [{ t: R.nodes[0]!.t, dv: { ...R.nodes[0]!.dv, n: R.nodes[0]!.dv.n + dn } }], opts);
      const bp = bPlane(tr)!;
      const theta = Math.atan2(bp.br, bp.bt);
      expect(Math.abs(Math.cos(measure(tr, 'lunar-inclination')) - Math.cos(theta) * Math.sin(bp.delta))).toBeLessThan(1e-9);
      /* and |B| is the impact parameter of that periselene at that v∞ */
      const rp = measure(tr, 'periselene') + R_MOON;
      expect(Math.abs(Math.hypot(bp.bt, bp.br) - rp * Math.sqrt(1 + 2 * GM_MOON / (rp * bp.vinf ** 2)))).toBeLessThan(1e-6);
    }
    /* an equatorial lunar orbit straight from this approach: not to be had (it is a plane change after insertion) */
    const eq = aimAtMoon(start, R.nodes, 0, 100, 0, opts);
    expect(eq.unreachable).toBe(true);
    expect(eq.reach![0]).toBeGreaterThan(0);
    expect(eq.reach![1]).toBeLessThan(Math.PI);
  });

  it('plain refinement reaches a far goal only by continuation, and gives up on an impossible one inside its budget', () => {
    const g = porkchop({ craft, moon: moonAt, depFrom: T0, depTo: T0 + 0.25 * DAY, nDep: 48, tofFrom: 2.5 * 86400, tofTo: 5.5 * 86400, nTof: 24, captureAlt: 100 });
    const dep = g.deps[g.best!.i]!, tof = g.tofs[g.best!.j]!;
    const c = craft(dep)!, mA = moonAt(dep + tof * 1000);
    const sol = lambertAlong(c.r, mA.r, tof, GM_EARTH, cross(c.r, c.v))!;
    const tli = { t: dep, dv: dvComponents(nodeFrame(c), sub(sol.v1, c.v)) };
    const opts = { horizonMs: 8 * DAY, moon: moonAt };
    const R = refine(start, [tli], 0, ['p', 'n', 'r'], [{ kind: 'periselene', value: 300, tol: 1 }], opts);
    /* from a near-equatorial arrival to a 120° one with the periselene held: the direct solve stalls on it, continuation does not */
    const far = refine(start, R.nodes, 0, ['p', 'n', 'r'], [{ kind: 'periselene', value: 300, tol: 1 }, { kind: 'lunar-inclination', value: 120 * DEG, tol: 0.05 * DEG }], opts);
    expect(far.converged, 'residuals ' + far.residuals).toBe(true);
    /* an inclination this approach cannot give: the solve stops inside the budget it was handed, in well under a few seconds */
    const t = performance.now();
    const no = refine(start, R.nodes, 0, ['p', 'n', 'r'], [{ kind: 'lunar-inclination', value: 0, tol: 0.05 * DEG }], opts, 40, 300);
    expect(no.converged).toBe(false);
    expect(no.flights!).toBeLessThanOrEqual(320);
    expect(performance.now() - t).toBeLessThan(4000);
    /* the budget counted from outside: every trajectory reads the horizon once, so a getter on it counts them, whatever the
       solver says of itself. A budget of 60 against a goal that needs thousands: about 60 flown, not thousands */
    let flown = 0;
    const counted = { moon: moonAt, get horizonMs() { flown++; return 8 * DAY; } };
    const capped = refine(start, R.nodes, 0, ['p', 'n', 'r'], [{ kind: 'periselene', value: 300, tol: 1 }, { kind: 'lunar-inclination', value: 120 * DEG, tol: 0.05 * DEG }], counted, 40, 60);
    expect(capped.converged).toBe(false);
    expect(flown).toBeLessThanOrEqual(70);
  });
});
