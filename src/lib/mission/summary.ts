/* The plan at a glance (the panel's summary, src/mission/components/PlanSummary.svelte): what the burns the plan reaches ask of
   the tank, how far short it falls, and how and when the plan ends. Nothing is worked out afresh: the figures are the plan's own
   accounts (nodes.ts's burnRows, rocket.ts's tank) and its trajectory's last arc. Pure. */
import type { BurnRow } from './nodes';
import type { EndKind, Trajectory } from './patched';

export interface PlanAtAGlance {
  /** the nodes the plan reaches and burns, of all of them */
  burns: number;
  nodes: number;
  /** m/s the burns reached ask for; the tank's Δv at the start; m/s of them the tank cannot give (0 when it holds them all) */
  spent: number;
  tank: number;
  short: number;
  /** the share of the tank they ask for (over 1 when it cannot give them) */
  share: number;
  /** how the plan ends, and when (UTC ms); null without a trajectory */
  end: EndKind | null;
  endT: number | null;
}

export function atAGlance(rows: readonly BurnRow[], tank: number, tr: Trajectory | null): PlanAtAGlance {
  let burns = 0, spent = 0, short = 0;
  for (const r of rows) {
    if (!r.applied || !r.entry) continue;
    burns++;
    spent += r.entry.dv;
    short += r.entry.short;
  }
  const last = tr && tr.segments.length ? tr.segments[tr.segments.length - 1]! : null;
  return {
    burns, nodes: rows.length, spent, tank, short,
    share: tank > 0 ? spent / tank : spent > 0 ? Infinity : 0,
    end: tr ? tr.ended : null, endT: last ? last.t1 : null
  };
}
