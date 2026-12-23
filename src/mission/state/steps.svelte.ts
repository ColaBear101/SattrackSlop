/* Simple mode's steps (StepsPanel.svelte): what the craft does next, each worked out on the orbit after the plan's last burn
   (src/lib/mission/simple.ts, and nodes.ts's quick nodes) and put into the plan as ordinary nodes, the first selected, so the
   Burns tab and Full mode show them like any other. The last step can be undone as one: its nodes taken out.

   The Moon's three: going there is the trip store's own work (state/trip.svelte.ts: the porkchop and the aiming in its worker),
   the departure's normal part let go and the aiming done in the plane; staying is its insertion; coming home is simple.ts's. And
   round it and home with one burn, the trip store's free return (freereturn.ts), kept in the plane. */
import { plan, DAY } from './plan.svelte';
import { craft } from './craft.svelte';
import { view } from './view.svelte';
import { simple } from './simple.svelte';
import { trip } from './trip.svelte';
import { moonAt } from '../../lib/mission/ephem';
import { afterLastNode, quickNode } from '../../lib/mission/nodes';
import { comeDown, FLAT_TILT, HOME_ALT, homeFrom, roundOrbit, stepArc } from '../../lib/mission/simple';
import { HORIZONS } from '../../lib/text/mission/words';
import type { PlanNode, Trajectory } from '../../lib/mission/patched';

export type StepKind = 'apo' | 'peri' | 'round-apo' | 'round-peri' | 'round-at' | 'down' | 'turn' | 'moon-go' | 'moon-stay' | 'home' | 'moon-round';
/** why a step is not offered now: no plan flown, the orbit after the last burn open, the Moon not in the plan, an orbit not about
 *  the Earth (or, to come home, the Moon), one flat on the map already or (to go to the Moon) tilted from it, a body with no air, a
 *  plan that does not reach the Moon, a craft that goes round it already, or one on its way out from it */
export type StepBar = 'none' | 'open' | 'no-moon' | 'not-earth' | 'not-moon' | 'flat' | 'tilted' | 'no-air' | 'no-arrival' | 'in-orbit' | 'leaving';
/** why a step asked for could not be taken: simple.ts's and the trip store's reasons, by name (words.ts, stepWhy) */
type Why = string;

class StepsStore {
  /** the heights the steps that take one are given, km */
  apoH = $state(35786);
  periH = $state(200);
  roundH = $state(2000);
  passH = $state(100);
  /** how high round the Moon and home passes: high enough to clear it when every body pulls too (freereturn.ts's flights come some
   *  600 to 1,100 km lower then) */
  loopH = $state(1500);
  /** the step being worked out (the Moon's, in the trip's worker), while it is */
  busy = $state<StepKind | null>(null);
  /** the last step taken, by the ids of the nodes it put in; or why the last one asked for could not be, and that it was undone, each
   *  with the plan it was said of (said only while the plan is that one) */
  done = $state<{ kind: StepKind; ids: number[] } | null>(null);
  refused = $state.raw<{ kind: StepKind; why: Why; tr: Trajectory; alt?: number; nearest?: number | null } | null>(null);
  undone = $state.raw<Trajectory | null>(null);

  /** the orbit the steps work from, and the body it goes round */
  arc = $derived.by(() => {
    const tr = plan.trajectory, g = tr ? stepArc(tr) : null;
    return tr && g ? { tr, g, name: tr.sky.bodies[g.body].name } : null;
  });

  /** why each step is not offered now (null: it is) */
  bars = $derived.by((): Record<StepKind, StepBar | null> => {
    const a = this.arc;
    const all = (b: StepBar | null): Record<StepKind, StepBar | null> =>
      ({ apo: b, peri: b, 'round-apo': b, 'round-peri': b, 'round-at': b, down: b, turn: b, 'moon-go': b, 'moon-stay': b, home: b, 'moon-round': b });
    if (!a) return all('none');
    const open: StepBar | null = a.g.el.e < 1 ? null : 'open';
    const B = a.tr.sky.bodies[a.g.body], tilted = (simple.tilt ?? 0) >= FLAT_TILT;
    const noMoon = !view.moon || !('moon' in a.tr.sky.bodies);
    const turn: StepBar | null = noMoon ? 'no-moon' : a.g.body !== 'earth' ? 'not-earth' : !tilted ? 'flat' : null;
    const go: StepBar | null = noMoon ? 'no-moon' : a.g.body !== 'earth' ? 'not-earth' : open ?? (tilted ? 'tilted' : null);
    /* the craft comes to the Moon after the last burn: an arc about it entered from outside its sphere (an arc about it after a burn
       there, on the way out, is not an arrival) */
    const at = afterLastNode(a.tr), segs = a.tr.segments;
    const arrives = segs.some((g, k) => k >= at && k > 0 && g.body === 'moon' && segs[k - 1]!.end === 'soi-in');
    const leaving = a.g.body === 'moon' && !!open;
    const stay: StepBar | null = noMoon ? 'no-moon' : a.g.body === 'moon' && !open ? 'in-orbit' : arrives ? null : leaving ? 'leaving' : 'no-arrival';
    const home: StepBar | null = noMoon ? 'no-moon' : a.g.body !== 'moon' ? 'not-moon' : leaving ? 'leaving' : null;
    return { ...all(open), down: B.floorKind !== 'atmosphere' ? 'no-air' : open, turn, 'moon-go': go, 'moon-stay': stay, home, 'moon-round': go };
  });

  /** A step taken: its nodes worked out on the plan as it is and put in, the first selected; or why it could not be. The Moon's
   *  way there is worked out in the trip's worker: the promise settles when it is in the plan. */
  async run(kind: StepKind): Promise<boolean> {
    const tr = plan.trajectory, st = craft.info.start;
    if (this.busy || !tr || !st || this.bars[kind]) return false;
    this.undone = null;
    if (kind === 'moon-go') return this.#go(tr);
    if (kind === 'moon-stay') return this.#stay(tr);
    if (kind === 'moon-round') return this.#round(tr);
    let got: { nodes: PlanNode[] } | { refused: Why };
    if (kind === 'home') {
      /* far enough to get back: the return takes three to five days from the burn, within a lap of the orbit about the Moon */
      const g = stepArc(tr)!, need = (g.t0 - st.t) / DAY + 8, h = HORIZONS.find(x => x.days >= need);
      if (h && h.days > plan.horizonDays) plan.horizonDays = h.days;
      const r = homeFrom(st, plan.nodes, plan.options, moonAt);
      got = 'node' in r ? { nodes: [r.node] } : { refused: r.refused === 'tilted' ? 'square' : r.refused };
    } else got = this.#work(kind, tr, st);
    if ('refused' in got) return this.#refuse(kind, got.refused, tr);
    return this.#took(kind, got.nodes.map(n => plan.add(n.t, n.dv)));
  }

  #work(kind: StepKind, tr: Trajectory, st: NonNullable<typeof craft.info.start>): { nodes: PlanNode[] } | { refused: Why } {
    const one = (q: { node: PlanNode } | { refused: Why }) => 'refused' in q ? q : { nodes: [q.node] };
    switch (kind) {
      case 'apo': return one(quickNode(tr, 'apo-to', { height: this.apoH, moon: moonAt }));
      case 'peri': return one(quickNode(tr, 'peri-to', { height: this.periH, moon: moonAt }));
      case 'round-apo': return one(quickNode(tr, 'circularize-apo', { moon: moonAt }));
      case 'round-peri': return one(quickNode(tr, 'circularize-peri', { moon: moonAt }));
      case 'round-at': return roundOrbit(st, plan.nodes, plan.options, this.roundH, moonAt);
      case 'down': return one(comeDown(tr, moonAt));
      default: return one(quickNode(tr, 'moon-plane', { moon: moonAt }));
    }
  }

  /** To the Moon: the cheapest window of the next two days (the trip's porkchop), its departure put in, its normal part let go, and
   *  the departure aimed in the plane at the height asked. */
  async #go(tr: Trajectory): Promise<boolean> {
    this.busy = 'moon-go';
    try {
      trip.to = 'moon';
      trip.alt = this.passH;
      trip.incl = null;
      await trip.find();
      if (!trip.refusal) trip.use();
      const id = trip.depId, n = id === null ? null : plan.node(id);
      if (trip.refusal || id === null || !n) return this.#refuse('moon-go', trip.refusal ?? 'failed', tr);
      plan.setDv(id, { ...n.dv, n: 0 });
      await trip.aim({ inPlane: true });
      if (trip.refusal || plan.indexOf(id) < 0) return this.#refuse('moon-go', trip.refusal ?? 'failed', tr);
      return this.#took('moon-go', [id]);
    } finally {
      this.busy = null;
    }
  }

  /** Round the Moon and home: the trip's free return, its burn kept in the plane, home to the perigee Come home goes to. */
  async #round(tr: Trajectory): Promise<boolean> {
    this.busy = 'moon-round';
    try {
      trip.to = 'moon';
      trip.alt = this.loopH;
      trip.home = HOME_ALT;
      /* a step goes after the plan's last burn: a trip put in before stays in the plan, its nodes the plan's own */
      trip.forget();
      const ok = await trip.free({ inPlane: true }), f = trip.freed;
      if (ok && trip.depId !== null) return this.#took('moon-round', [trip.depId]);
      if (f && 'refused' in f) {
        this.#refuse('moon-round', f.refused === 'none' ? 'no-free' : f.refused, tr);
        if (this.refused) this.refused = { ...this.refused, alt: f.alt, nearest: f.nearest };
        return false;
      }
      return this.#refuse('moon-round', trip.refusal ?? 'failed', tr);
    } finally {
      this.busy = null;
    }
  }

  /** At the Moon: the trip's insertion, a burn at periselene into a round orbit at that height. */
  #stay(tr: Trajectory): boolean {
    trip.to = 'moon';
    trip.apo = null;
    trip.insert();
    const id = trip.insId;
    if (trip.refusal || id === null) return this.#refuse('moon-stay', trip.refusal ?? 'no-arrival', tr);
    return this.#took('moon-stay', [id]);
  }

  #took(kind: StepKind, ids: number[]): boolean {
    plan.select(ids[0] ?? null);
    this.done = { kind, ids };
    this.refused = null;
    return true;
  }
  #refuse(kind: StepKind, why: Why, tr: Trajectory): boolean {
    this.refused = { kind, why, tr: plan.trajectory ?? tr };
    this.done = null;
    return false;
  }

  /** The last step's nodes taken out (those still in the plan), and the trip's own forgotten where they were its. */
  undo(): void {
    const d = this.done;
    if (!d) return;
    for (const id of d.ids) if (plan.indexOf(id) >= 0) plan.remove(id);
    if (trip.depId !== null && d.ids.includes(trip.depId)) trip.forget();
    if (trip.insId !== null && d.ids.includes(trip.insId)) trip.insId = null;
    this.done = null;
    this.refused = null;
    this.undone = plan.trajectory;
  }
}

export const steps = new StepsStore();
