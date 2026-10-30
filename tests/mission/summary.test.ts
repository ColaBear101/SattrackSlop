/* The plan at a glance (src/lib/mission/summary.ts): the tank's account of the burns the plan reaches, and how and when it ends,
   as the plan's own figures give them. */
import { describe, expect, it } from 'vitest';
import { atAGlance } from '../../src/lib/mission/summary';
import { burnRows } from '../../src/lib/mission/nodes';
import { buildTrajectory, type PlanNode } from '../../src/lib/mission/patched';
import { dvAvailable } from '../../src/lib/mission/rocket';
import { dvMag } from '../../src/lib/mission/node';
import { fromOwn } from '../../src/lib/mission/sources';
import { moonAt } from '../../src/lib/mission/ephem';
import { PRESETS } from '../../src/lib/mission/presets';

const START = Date.UTC(2026, 10, 1), DAY = 86400e3, HORIZON = 10 * DAY;
const craft = { ...PRESETS.probe, engine: { ...PRESETS.probe.engine } };
const st = fromOwn({ body: 'earth', hp: 300, ha: 300, i: 28.5, raan: 0, argp: 0, nu: 0 }, START)!;
const fly = (nodes: PlanNode[]) => {
  const tr = buildTrajectory(st, nodes, { horizonMs: HORIZON, moon: moonAt });
  return { tr, glance: atAGlance(burnRows(craft, nodes, tr), dvAvailable(craft), tr) };
};

describe('the plan at a glance', () => {
  it('with no burns: none asked of the tank, the plan flown to its horizon', () => {
    const { glance } = fly([]);
    expect(glance).toEqual({ burns: 0, nodes: 0, spent: 0, tank: dvAvailable(craft), short: 0, share: 0, end: 'horizon', endT: START + HORIZON });
  });

  it('counts the burns the plan reaches, at the tank\'s own figures, and not a node before it starts', () => {
    const nodes: PlanNode[] = [{ t: START + 3600e3, dv: { p: 400, n: 30, r: -5 } }, { t: START + 7200e3, dv: { p: -120, n: 0, r: 0 } }, { t: START - 60e3, dv: { p: 900, n: 0, r: 0 } }];
    const { glance } = fly(nodes);
    const want = dvMag(nodes[0]!.dv) + dvMag(nodes[1]!.dv);
    expect(glance.burns).toBe(2);
    expect(glance.nodes).toBe(3);
    expect(glance.spent).toBeCloseTo(want, 9);
    expect(glance.short).toBe(0);
    expect(glance.share).toBeCloseTo(want / dvAvailable(craft), 12);
  });

  it('says how far short the tank falls when the burns ask for more than it holds', () => {
    const nodes: PlanNode[] = [{ t: START + 3600e3, dv: { p: 2400, n: 0, r: 0 } }, { t: START + 2 * DAY, dv: { p: 900, n: 0, r: 0 } }];
    const { glance } = fly(nodes);
    expect(glance.burns).toBe(2);
    expect(glance.share).toBeGreaterThan(1);
    expect(glance.short).toBeGreaterThan(0);
    expect(glance.short).toBeCloseTo(glance.spent - glance.tank, 6);
  });

  it('ends as the trajectory\'s last arc does, at its end: a burn that brings the craft down re-enters, well before the horizon', () => {
    const { tr, glance } = fly([{ t: START + 1800e3, dv: { p: -150, n: 0, r: 0 } }]);
    const last = tr.segments[tr.segments.length - 1]!;
    expect(glance.end).toBe('reentry');
    expect(glance.endT).toBe(last.t1);
    expect(glance.endT!).toBeLessThan(START + DAY);
  });

  it('with no trajectory (a start the page cannot fly), has no end to say', () => {
    expect(atAGlance([], 2831, null)).toEqual({ burns: 0, nodes: 0, spent: 0, tank: 2831, short: 0, share: 0, end: null, endT: null });
    expect(atAGlance([], 0, null).share).toBe(0);
  });
});
