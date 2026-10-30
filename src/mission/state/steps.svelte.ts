/* Simple mode's steps (StepsPanel.svelte): what the craft does next, each worked out on the orbit after the plan's last burn
   (src/lib/mission/simple.ts, and nodes.ts's quick nodes) and put into the plan as ordinary nodes, the first selected, so the
   Burns tab and Full mode show them like any other. The last step can be undone as one: its nodes taken out. */
import { plan } from './plan.svelte';
import { craft } from './craft.svelte';
import { view } from './view.svelte';
import { simple } from './simple.svelte';
import { moonAt } from '../../lib/mission/ephem';
import { quickNode } from '../../lib/mission/nodes';
import { comeDown, FLAT_TILT, roundOrbit, stepArc, type StepRefusal } from '../../lib/mission/simple';
import type { PlanNode, Trajectory } from '../../lib/mission/patched';

export type StepKind = 'apo' | 'peri' | 'round-apo' | 'round-peri' | 'round-at' | 'down' | 'turn';
/** why a step is not offered now: no plan flown, the orbit after the last burn open, the Moon not in the plan, an orbit not about
 *  the Earth, one flat on the map already, a body with no air */
export type StepBar = 'none' | 'open' | 'no-moon' | 'not-earth' | 'flat' | 'no-air';

class StepsStore {
  /** the heights the steps that take one are given, km */
  apoH = $state(35786);
  periH = $state(200);
  roundH = $state(2000);
  /** the last step taken, by the ids of the nodes it put in; or why the last one asked for could not be, and that it was undone, each
   *  with the plan it was said of (said only while the plan is that one) */
  done = $state<{ kind: StepKind; ids: number[] } | null>(null);
  refused = $state.raw<{ kind: StepKind; why: StepRefusal; tr: Trajectory } | null>(null);
  undone = $state.raw<Trajectory | null>(null);

  /** the orbit the steps work from, and the body it goes round */
  arc = $derived.by(() => {
    const tr = plan.trajectory, g = tr ? stepArc(tr) : null;
    return tr && g ? { tr, g, name: tr.sky.bodies[g.body].name } : null;
  });

  /** why each step is not offered now (null: it is) */
  bars = $derived.by((): Record<StepKind, StepBar | null> => {
    const a = this.arc, all = (b: StepBar | null) => ({ apo: b, peri: b, 'round-apo': b, 'round-peri': b, 'round-at': b, down: b, turn: b });
    if (!a) return all('none');
    const open: StepBar | null = a.g.el.e < 1 ? null : 'open';
    const B = a.tr.sky.bodies[a.g.body];
    const turn: StepBar | null = !view.moon ? 'no-moon' : a.g.body !== 'earth' ? 'not-earth' : (simple.tilt ?? 0) < FLAT_TILT ? 'flat' : null;
    return { ...all(open), down: B.floorKind !== 'atmosphere' ? 'no-air' : open, turn };
  });

  /** A step taken: its nodes worked out on the plan as it is and put in, the first selected; or why it could not be. */
  run(kind: StepKind): boolean {
    const tr = plan.trajectory, st = craft.info.start;
    this.undone = null;
    if (!tr || !st || this.bars[kind]) return false;
    const got = this.#work(kind, tr, st);
    if ('refused' in got) { this.refused = { kind, why: got.refused, tr }; this.done = null; return false; }
    const ids = got.nodes.map(n => plan.add(n.t, n.dv));
    plan.select(ids[0] ?? null);
    this.done = { kind, ids };
    this.refused = null;
    return true;
  }

  #work(kind: StepKind, tr: NonNullable<typeof plan.trajectory>, st: NonNullable<typeof craft.info.start>): { nodes: PlanNode[] } | { refused: StepRefusal } {
    const one = (q: { node: PlanNode } | { refused: StepRefusal }) => 'refused' in q ? q : { nodes: [q.node] };
    switch (kind) {
      case 'apo': return one(quickNode(tr, 'apo-to', { height: this.apoH, moon: moonAt }));
      case 'peri': return one(quickNode(tr, 'peri-to', { height: this.periH, moon: moonAt }));
      case 'round-apo': return one(quickNode(tr, 'circularize-apo', { moon: moonAt }));
      case 'round-peri': return one(quickNode(tr, 'circularize-peri', { moon: moonAt }));
      case 'round-at': return roundOrbit(st, plan.nodes, plan.options, this.roundH, moonAt);
      case 'down': return one(comeDown(tr, moonAt));
      case 'turn': return one(quickNode(tr, 'moon-plane', { moon: moonAt }));
    }
  }

  /** The last step's nodes taken out (those still in the plan). */
  undo(): void {
    const d = this.done;
    if (!d) return;
    for (const id of d.ids) if (plan.indexOf(id) >= 0) plan.remove(id);
    this.done = null;
    this.refused = null;
    this.undone = plan.trajectory;
  }
}

export const steps = new StepsStore();
