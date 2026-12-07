import { describe, expect, it } from 'vitest';
import {
  DEAD_PX, FINE, HANDLES, PULL_PX, RATE_AT, RATE_MAX, burnRows, dragStep, handleRate, nuAt, orbitSummary, patchOf, quickNode,
  timeAtAnomaly, timeOnPatch
} from '../../src/lib/mission/nodes';
import { buildTrajectory, type PlanNode, type Start } from '../../src/lib/mission/patched';
import { moonAt } from '../../src/lib/mission/ephem';
import { elements, stateFromElements } from '../../src/lib/mission/conic';
import { GM_EARTH, R_EARTH, R_MOON } from '../../src/lib/mission/bodies';
import { dvMag } from '../../src/lib/mission/node';
import { ledger } from '../../src/lib/mission/rocket';
import { propagate } from '../../src/lib/mission/uv';
import { cross, scale, sub, unit } from '../../src/lib/mission/vec';
import { DEG, mag } from './helpers';

const T0 = Date.UTC(2026, 10, 1);
const DAY = 86400_000;
const opts = (days = 10) => ({ horizonMs: days * DAY, moon: moonAt });
const leo = (alt: number, i = 28.5, ha = alt): Start => ({
  body: 'earth', t: T0, s: stateFromElements({ rp: R_EARTH + alt, ra: R_EARTH + ha, i: i * DEG, raan: 0.4, argp: 0.3, nu: 0.2 }, GM_EARTH)
});
const PROBE = { dry: 600, fuel: 900, engine: { isp: 315, thrust: 440 } };

describe('the handles', () => {
  it('do nothing inside the dead zone, then grow as the square of the pull, to a ceiling; fine mode is a tenth', () => {
    for (const px of [0, 1, -2, DEAD_PX, -DEAD_PX]) expect(handleRate(px)).toBe(0);
    expect(handleRate(DEAD_PX + PULL_PX)).toBeCloseTo(RATE_AT, 12);
    expect(handleRate(DEAD_PX + 2 * PULL_PX)).toBeCloseTo(4 * RATE_AT, 12);
    expect(handleRate(1e6)).toBe(RATE_MAX);
    let last = 0;
    for (let px = 0; px <= 600; px += 3) {
      const r = handleRate(px);
      expect(r).toBeGreaterThanOrEqual(last);                   // never slower for a longer pull
      expect(handleRate(-px)).toBeCloseTo(-r, 12);              // pulled back past the node, the same rate the other way
      expect(handleRate(px, true)).toBeCloseTo(r * FINE, 12);
      last = r;
    }
  });

  it('each changes its own component only, with its own sign: a second held at 64 px is 100 m/s', () => {
    const base = { p: 10, n: -5, r: 2 };
    for (const h of HANDLES) {
      const d = dragStep(base, h, DEAD_PX + PULL_PX, 1);
      for (const k of ['p', 'n', 'r'] as const) expect(d[k]).toBeCloseTo(base[k] + (k === h.axis ? h.sign * RATE_AT : 0), 9);
    }
    expect(new Set(HANDLES.map(h => h.axis + h.sign)).size).toBe(6);
  });
});

describe('where a node sits', () => {
  const st = leo(300, 28.5, 3000);
  const g = buildTrajectory(st, [], opts()).segments[0]!;
  const period = g.el.period * 1000;

  it('a click on an orbit flown many times puts the node at the next pass after the instant on screen', () => {
    for (const [nu, from] of [[1, T0], [4, T0 + 3.3 * period], [0.2, T0 + 50 * period], [6, T0 + 7.9 * period]] as const) {
      const t = timeAtAnomaly(g, nu, from)!;
      expect(t).toBeGreaterThanOrEqual(from);
      expect(t - from).toBeLessThan(period);
      const el = elements(propagate(g.s0, (t - g.t0) / 1000, GM_EARTH)!, GM_EARTH);
      expect(Math.abs(Math.atan2(Math.sin(el.nu - nu), Math.cos(el.nu - nu)))).toBeLessThan(1e-9);
    }
    expect(timeAtAnomaly(g, 1, g.t1 + 1)).toBeNull();
  });

  it('a node dragged round its orbit goes on a revolution at a time, and stays inside its arc', () => {
    let t = T0 + 2.5 * period;
    for (let k = 1; k <= 3 * 72; k++) {
      const next = timeOnPatch(g, nuAt(g, t) + 5 * DEG, t);
      expect(next).toBeGreaterThan(t);                          // five degrees on is always later
      t = next;
    }
    expect(Math.abs((t - (T0 + 2.5 * period)) / period - 3)).toBeLessThan(1e-6);
    for (let k = 0; k < 40; k++) t = timeOnPatch(g, nuAt(g, t) - 60 * DEG, t);
    expect(t).toBe(g.t0);                                        // dragged back past the start: held there
    expect(timeOnPatch(g, nuAt(g, g.t1) + 1, g.t1)).toBe(g.t1);
  });

  it('on an open arc: the one pass, the start for a point behind it, the end for one past it', () => {
    const esc = { body: 'earth' as const, t: T0, s: { r: { x: R_EARTH + 300, y: 0, z: 0 }, v: { x: 0, y: 12, z: 0 } } };
    const h = buildTrajectory(esc, [], opts(2)).segments[0]!;
    expect(h.el.e).toBeGreaterThan(1);
    expect(timeOnPatch(h, h.el.nu - 0.3, T0)).toBe(h.t0);
    expect(timeOnPatch(h, Math.PI * 0.99, T0)).toBe(h.t1);
    const t = timeOnPatch(h, h.el.nu + 0.5, T0);
    expect(Math.abs(nuAt(h, t) - (h.el.nu + 0.5))).toBeLessThan(1e-9);
    expect(timeAtAnomaly(h, h.el.nu - 0.3, T0)).toBeNull();
  });

  it('the arc a node slides on is the plan without it, between its neighbours', () => {
    const nodes: PlanNode[] = [{ t: T0 + 3 * period, dv: { p: 30, n: 0, r: 0 } }, { t: T0 + 6.5 * period, dv: { p: 20, n: 0, r: 0 } }];
    const second = patchOf(st, nodes, 1, opts())!;
    expect(second.t0).toBe(nodes[0]!.t);
    expect(second.t1).toBe(T0 + 10 * DAY);
    const first = patchOf(st, nodes, 0, opts())!;
    expect(first.t0).toBe(T0);
    expect(first.t1).toBe(nodes[1]!.t);                          // it cannot be dragged past the next node
  });
});

describe('the quick nodes, flown', () => {
  const fly = (st: Start, nodes: PlanNode[], days = 10) => buildTrajectory(st, nodes, opts(days));
  const placed = (st: Start, nodes: PlanNode[], kind: Parameters<typeof quickNode>[1], height?: number) => {
    const q = quickNode(fly(st, nodes), kind, { height, moon: moonAt });
    if (!('node' in q)) throw new Error('refused: ' + q.refused);
    return { q, tr: fly(st, [...nodes, q.node]) };
  };
  const after = (tr: ReturnType<typeof fly>, t: number) => tr.segments.find(x => x.t0 === t && x.t1 > t)!;

  it('circularize at Ap leaves a circle at the apoapsis, and Ap to 35,786 km sets it at the next periapsis', () => {
    const st = leo(300, 28.5, 3000);
    const { q, tr } = placed(st, [], 'circularize-apo');
    const el = after(tr, q.node.t).el;
    expect(el.e).toBeLessThan(1e-9);
    expect(Math.abs(el.rp - (R_EARTH + 3000))).toBeLessThan(1e-6);
    const g = placed(st, [], 'apo-to', 35786);
    expect(Math.abs(after(g.tr, g.q.node.t).el.ra - (R_EARTH + 35786))).toBeLessThan(1e-6);
    /* after a node: on the arc the node starts, not the one before it */
    const c = placed(st, [g.q.node], 'circularize-apo');
    expect(c.q.node.t).toBeGreaterThan(g.q.node.t);
    expect(Math.abs(after(c.tr, c.q.node.t).el.rp - (R_EARTH + 35786))).toBeLessThan(1e-5);
  });

  it('match the equator turns a 51.6° orbit onto it; match the Moon\'s plane onto that; an orbit already there is refused', () => {
    const st = leo(420, 51.6);
    const e = placed(st, [], 'equator');
    expect(orbitSummary(after(e.tr, e.q.node.t)).inc).toBeLessThan(1e-9);
    const m = placed(st, [], 'moon-plane');
    const mo = moonAt(T0), hm = unit(cross(mo.r, mo.v));        // the Moon's plane at the arc's start, as the quick node takes it
    const hh = unit(after(m.tr, m.q.node.t).el.h);
    expect(mag(sub(hh, hm))).toBeLessThan(1e-6);
    const flat = quickNode(fly(leo(400, 0), []), 'equator', { moon: moonAt });
    expect(flat).toEqual({ refused: 'in-plane' });
    expect(quickNode(fly(st, []), 'apo-to', { height: -5, moon: moonAt })).toEqual({ refused: 'bad-height' });
    expect(quickNode(fly(st, []), 'peri-to', { height: NaN, moon: moonAt })).toEqual({ refused: 'bad-height' });
  });

  it('is never put at the very instant of the node before it: half a millisecond short of a perigee, the next is a revolution on', () => {
    const st = leo(300, 28.5, 3000);
    const exact = quickNode(fly(st, []), 'circularize-peri', { moon: moonAt });       // the perigee's instant
    if (!('node' in exact)) throw new Error(exact.refused);
    const burn = { t: exact.node.t - 0.5, dv: { p: 150, n: 0, r: 0 } };                // half a millisecond before it
    const q = quickNode(fly(st, [burn]), 'circularize-peri', { moon: moonAt });
    if (!('node' in q)) throw new Error(q.refused);
    const P = fly(st, [burn]).segments[1]!.el.period * 1000;
    expect(q.node.t - burn.t).toBeGreaterThan(0.99 * P);
    expect(q.node.t - burn.t).toBeLessThan(1.01 * P);
  });

  it('a point the plan does not reach is refused: no apoapsis on an escape', () => {
    const esc = { body: 'earth' as const, t: T0, s: { r: { x: R_EARTH + 300, y: 0, z: 0 }, v: { x: 0, y: 12, z: 0 } } };
    expect(quickNode(fly(esc, [], 2), 'circularize-apo', { moon: moonAt })).toEqual({ refused: 'none-ahead' });
  });

  it('sent to the Moon by a burn at perigee, circularize at Pe is the periselene: the next perigee is a revolution on', () => {
    /* a prograde TLI from a 300 km circle in the Moon's plane, timed as a Hohmann transfer: burned opposite where the Moon will be
       half the transfer's period later, to an apogee 10,000 km short of the Moon's centre, so the craft passes in front of it */
    const r = R_EARTH + 300;
    let days = 5;
    for (let k = 0; k < 6; k++) days = Math.PI * Math.sqrt(((r + mag(moonAt(T0 + days * DAY).r) - 10000) / 2) ** 3 / GM_EARTH) / 86400;
    const mArr = moonAt(T0 + days * DAY), n = unit(cross(mArr.r, mArr.v)), rh = scale(unit(mArr.r), -1);
    const st: Start = { body: 'earth', t: T0, s: { r: scale(rh, r), v: scale(unit(cross(n, rh)), Math.sqrt(GM_EARTH / r)) } };
    const ra = mag(mArr.r) - 10000, vp = Math.sqrt(GM_EARTH * (2 / r - 2 / (r + ra)));
    const tli = { t: T0, dv: { p: (vp - Math.sqrt(GM_EARTH / r)) * 1000, n: 0, r: 0 } };
    const tr = fly(st, [tli]);
    expect(tr.segments.some(x => x.body === 'moon')).toBe(true);
    const q = quickNode(tr, 'circularize-peri', { moon: moonAt });
    if (!('node' in q)) throw new Error(q.refused);
    expect(tr.segments[q.arc]!.body).toBe('moon');
    const tr2 = fly(st, [tli, q.node]);
    const g = after(tr2, q.node.t);
    expect(g.body).toBe('moon');
    expect(g.el.e).toBeLessThan(1e-9);
    expect(g.el.rp).toBeGreaterThan(R_MOON);
  });
});

describe('the tank over the nodes', () => {
  const st = leo(300);
  const g = buildTrajectory(st, [], opts()).segments[0]!;
  const P = g.el.period * 1000;

  it('is drawn on in the order the plan reaches the nodes, whatever order they are kept in, and each burn is centred on its node', () => {
    const nodes: PlanNode[] = [{ t: T0 + 3 * P, dv: { p: 400, n: 0, r: 0 } }, { t: T0 + P, dv: { p: 0, n: 300, r: 40 } }];
    const tr = buildTrajectory(st, nodes, opts());
    const rows = burnRows(PROBE, nodes, tr);
    const want = ledger(PROBE, [dvMag(nodes[1]!.dv), dvMag(nodes[0]!.dv)]);
    expect(rows[1]!.entry).toEqual(want[0]);
    expect(rows[0]!.entry).toEqual(want[1]);
    for (const row of rows) {
      expect(row.applied).toBe(true);
      expect(row.startT).toBeCloseTo(nodes[row.index]!.t - row.entry!.seconds * 1000 / 2, 6);
      expect(row.before!.end).toBe('node');
      expect(row.after!.t0).toBe(nodes[row.index]!.t);
    }
  });

  it('a node before the start or past the end is burned by nobody, and a burn the tank cannot give says how short it is', () => {
    const nodes: PlanNode[] = [
      { t: T0 - 60_000, dv: { p: 100, n: 0, r: 0 } },
      { t: T0 + P, dv: { p: -400, n: 0, r: 0 } },                  // down into the atmosphere: the plan ends there
      { t: T0 + 5 * P, dv: { p: 50, n: 0, r: 0 } }
    ];
    const tr = buildTrajectory(st, nodes, opts());
    expect(tr.ended).toBe('reentry');
    const rows = burnRows(PROBE, nodes, tr);
    expect(rows.map(r => r.applied)).toEqual([false, true, false]);
    expect(rows[0]!.entry).toBeNull();
    expect(rows[2]!.startT).toBeNull();
    const big = burnRows(PROBE, [{ t: T0 + P, dv: { p: 5000, n: 0, r: 0 } }], buildTrajectory(st, [{ t: T0 + P, dv: { p: 5000, n: 0, r: 0 } }], opts()))[0]!;
    expect(big.entry!.short).toBeGreaterThan(2000);
    expect(big.entry!.fuelLeft).toBeCloseTo(0, 9);
  });

  it('reads an arc as the panel does: heights above its body, the inclination to its own equator', () => {
    const o = orbitSummary(g);
    expect(Math.abs(o.pe - 300)).toBeLessThan(1e-6);
    expect(Math.abs(o.ap - 300)).toBeLessThan(1e-6);
    expect(Math.abs(o.inc / DEG - 28.5)).toBeLessThan(1e-9);
    expect(o.open).toBe(false);
  });
});
