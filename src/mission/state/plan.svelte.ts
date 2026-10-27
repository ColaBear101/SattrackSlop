/* The plan: the manoeuvre nodes, and the trajectory they make from the craft's start, flown as patched conics
   (src/lib/mission/patched.ts) with the Moon of the lunar ephemeris. Derived, so a node dragged or a figure typed is redrawn at
   once; buildTrajectory is cheap (closed-form arcs; the Moon search steps only where an encounter is possible).

   Each node has an id of its own, so the one selected (the one whose handles the map view shows, and the panel opens) stays
   selected when its time is changed and the nodes are taken in a new order. */
import { buildTrajectory, type PlanNode, type Segment, type Trajectory } from '../../lib/mission/patched';
import { moonAt } from '../../lib/mission/ephem';
import type { Dv } from '../../lib/mission/node';
import { dvAvailable } from '../../lib/mission/rocket';
import { burnRows, patchOf, quickNode, type BurnRow, type QuickKind, type QuickRefusal } from '../../lib/mission/nodes';
import { craft } from './craft.svelte';

export const DAY = 86400_000;

export interface EditNode extends PlanNode { id: number }

class PlanStore {
  nodes = $state<EditNode[]>([]);
  /** the node whose handles are shown, by id */
  selected = $state<number | null>(null);
  /** every handle's rate a tenth (Shift held does the same for one drag) */
  fine = $state(false);
  horizonDays = $state(10);
  #next = 1;

  get options() { return { horizonMs: this.horizonDays * DAY, moon: moonAt }; }

  trajectory = $derived.by((): Trajectory | null => {
    const st = craft.info.start;
    if (!st) return null;
    return buildTrajectory(st, this.nodes, this.options);
  });

  /** each node's account of the tank, as the nodes are kept (rows[i] is nodes[i]'s) */
  rows = $derived.by((): BurnRow[] => burnRows(craft.mass, this.nodes, this.trajectory));
  available = $derived(dvAvailable(craft.mass));

  /** the nodes in time order, each with its account and its number on screen */
  ordered = $derived.by(() => this.nodes.map((node, i) => ({ node, row: this.rows[i]! }))
    .sort((a, b) => a.node.t - b.node.t).map((x, k) => ({ ...x, number: k + 1 })));

  /** the end of the plan, UTC ms */
  end = $derived.by(() => {
    const tr = this.trajectory;
    return tr && tr.segments.length ? tr.segments[tr.segments.length - 1]!.t1 : 0;
  });

  indexOf(id: number): number { return this.nodes.findIndex(n => n.id === id); }
  node(id: number | null): EditNode | null { return id === null ? null : this.nodes.find(n => n.id === id) ?? null; }

  /** a node at an instant (no burn yet, unless one is given), selected */
  add(t: number, dv: Dv = { p: 0, n: 0, r: 0 }): number {
    const id = this.#next++;
    this.nodes = [...this.nodes, { id, t, dv: { ...dv } }];
    this.selected = id;
    return id;
  }
  remove(id: number): void {
    this.nodes = this.nodes.filter(n => n.id !== id);
    if (this.selected === id) this.selected = null;
  }
  clear(): void { this.nodes = []; this.selected = null; }
  select(id: number | null): void { this.selected = id; }
  setDv(id: number, dv: Dv): void {
    this.nodes = this.nodes.map(n => n.id === id ? { ...n, dv: { p: dv.p, n: dv.n, r: dv.r } } : n);
  }
  setTime(id: number, t: number): void {
    if (!Number.isFinite(t)) return;
    this.nodes = this.nodes.map(n => n.id === id ? { ...n, t } : n);
  }

  /** the arc a node slides along when it is dragged (the plan flown without it), or null */
  patch(id: number): Segment | null {
    const st = craft.info.start, i = this.indexOf(id);
    return st && i >= 0 ? patchOf(st, this.nodes, i, this.options) : null;
  }

  /** a quick node, added and selected, or why it could not be */
  quick(kind: QuickKind, height?: number): QuickRefusal | null {
    const tr = this.trajectory;
    if (!tr) return 'none-ahead';
    const q = quickNode(tr, kind, { height, moon: moonAt });
    if ('refused' in q) return q.refused;
    this.add(q.node.t, q.node.dv);
    return null;
  }
}

export const plan = new PlanStore();
