/* The plan: the manoeuvre nodes, and the trajectory they make from the craft's start, flown as patched conics
   (src/lib/mission/patched.ts) with the Moon of the lunar ephemeris. Derived, so a node dragged or a figure typed is redrawn at
   once; buildTrajectory is cheap (closed-form arcs; the Moon search steps only where an encounter is possible). */
import { buildTrajectory, type PlanNode, type Trajectory } from '../../lib/mission/patched';
import { moonAt } from '../../lib/mission/ephem';
import { dvMag } from '../../lib/mission/node';
import { ledger, dvAvailable, type BurnEntry } from '../../lib/mission/rocket';
import { craft } from './craft.svelte';

export const DAY = 86400_000;

class PlanStore {
  nodes = $state<PlanNode[]>([]);
  horizonDays = $state(10);

  trajectory = $derived.by((): Trajectory | null => {
    const st = craft.info.start;
    if (!st) return null;
    return buildTrajectory(st, this.nodes, { horizonMs: this.horizonDays * DAY, moon: moonAt });
  });

  /** the tank over the nodes, in time order */
  book = $derived.by((): BurnEntry[] => ledger(craft.mass, [...this.nodes].sort((a, b) => a.t - b.t).map(n => dvMag(n.dv))));
  available = $derived(dvAvailable(craft.mass));

  /** the end of the plan, UTC ms */
  end = $derived.by(() => {
    const tr = this.trajectory;
    return tr && tr.segments.length ? tr.segments[tr.segments.length - 1]!.t1 : 0;
  });
}

export const plan = new PlanStore();
