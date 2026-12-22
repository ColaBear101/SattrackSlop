/* Mode B: the orbit the reader wants, the transfers to it from the arc after the plan's last node, and the one chosen, flown with
   the whole plan. Derived, so they follow a handle as it is dragged: the solver takes a few milliseconds
   (src/lib/mission/transfer.ts), the flight of the chosen one about as much again. The orbit wanted is kept as the reader set it
   (heights above its body, angles to that body's own equator, src/lib/mission/wanted.ts). */
import type { Vec3 } from '../../lib/types';
import { R_EARTH } from '../../lib/mission/bodies';
import { afterLastNode } from '../../lib/mission/nodes';
import { missOf, type Candidate } from '../../lib/mission/transfer';
import { dragTo, flyToward, lowest, offered, preset as presetOf, toward, wantedOf, type Around, type Flown, type PresetId, type TargetHandle, type Toward, type Wanted } from '../../lib/mission/wanted';
import type { Segment } from '../../lib/mission/patched';
import { plan } from './plan.svelte';
import { craft } from './craft.svelte';
import { view } from './view.svelte';

const DEG = Math.PI / 180;

class TargetStore {
  /** whether the orbit wanted is shown and worked toward */
  on = $state(false);
  wanted = $state<Wanted | null>(null);
  /** a handle is being dragged */
  dragging = $state(false);
  /** which of the transfers that fit is chosen (0: the cheapest) */
  chosen = $state(0);
  /** counted up when the orbit wanted is put somewhere new as a whole (shown, a preset): the view then frames it */
  framed = $state(0);

  /** the bodies of the sky the plan is flown in */
  sky = $derived.by((): Around | null => (plan.trajectory?.sky as unknown as Around | undefined) ?? null);
  /** the arc the transfers leave from: the first after the plan's last node */
  departure = $derived.by((): Segment | null => {
    const tr = plan.trajectory;
    return tr ? tr.segments[afterLastNode(tr)] ?? null : null;
  });

  result = $derived.by((): Toward | null => {
    const tr = plan.trajectory, w = this.wanted;
    /* a body the sky does not hold (its check mark cleared, or a link naming one there is not) has no orbit in it */
    return this.on && tr && w && this.sky?.bodies[w.body] ? toward(tr, w) : null;
  });
  /** the transfers whose burns all fall inside the arc they leave from, cheapest first, one of each way there (the solver can reach
   *  one twice: at either crossing of the two planes, or as a closed form and as Lambert's answer; of equal ones, the one that
   *  starts first); and those that do not fit */
  usable = $derived.by((): Candidate[] => {
    if (!this.result) return [];
    const key = (c: Candidate) => `${c.burns.length <= 1 ? 'one-burn' : c.method}:${c.burns.length}:${Math.round(c.total)}`;
    const first = (c: Candidate) => c.burns[0]?.t ?? 0;
    const keep = new Map<string, Candidate>();
    for (const { c, fits } of this.result.candidates) {
      if (!fits) continue;
      const k = key(c), o = keep.get(k);
      if (!o || first(c) < first(o)) keep.set(k, c);
    }
    return [...keep.values()].sort((a, b) => a.total - b.total || first(a) - first(b));
  });
  unfit = $derived.by((): Candidate[] => this.result ? this.result.candidates.filter(x => !x.fits).map(x => x.c) : []);
  pick = $derived.by((): Candidate | null => this.usable[Math.min(this.chosen, this.usable.length - 1)] ?? null);

  /** the craft is on the orbit wanted already, after the plan's last node (as the solver holds its candidates) */
  arrived = $derived.by((): boolean => {
    const g = this.departure, r = this.result, B = g ? this.sky?.bodies[g.body] : null;
    if (!g || !r || !B) return false;
    const m = missOf(g.s0, B.mu, r.target);
    return m.rp < 1 && m.ra < 1 && m.plane < 1.75e-4 && m.apse < 1.75e-4;
  });

  /** the chosen transfer, flown with the whole plan (the Moon's sphere, the atmosphere) */
  flown = $derived.by((): Flown | null => {
    const st = craft.info.start, r = this.result, c = this.pick, w = this.wanted;
    return st && r && c && w ? flyToward(st, plan.nodes, c, r, w.body, plan.options) : null;
  });

  /** the body the arc after the plan's last node goes round, when the orbit wanted cannot be about it: the Sun, or an asteroid, whose
   *  equator the planner does not know (wanted.ts, offered) */
  elsewhere = $derived.by((): string | null => {
    const g = this.departure, B = g ? this.sky?.bodies[g.body] : null;
    return g && (!B || !offered(B)) ? g.body : null;
  });

  /** the orbit the craft is on after the plan's last node, as a wanted orbit (where the ghost starts) */
  here(): Wanted | null {
    const g = this.departure, sky = this.sky;
    return g && sky && !this.elsewhere ? wantedOf(g.s0, g.body, g.t0, sky) : null;
  }
  /** the view on the body the orbit wanted is put about, when that is out among the planets: from the Earth it is a dot */
  #look(body: string): void { if (body !== 'earth' && body !== 'moon') view.focus = body; }
  /** show the orbit wanted, starting as the orbit the craft is on after the plan's last node */
  start(): void {
    const w = this.here();
    if (!w) return;
    this.wanted = w;
    this.chosen = 0;
    this.on = true;
    this.#look(w.body);
    this.framed++;
  }
  stop(): void { this.on = false; this.dragging = false; }
  set(patch: Partial<Omit<Wanted, 'body'>>): void {
    if (!this.wanted) return;
    const w = { ...this.wanted, ...patch }, B = this.sky?.bodies[w.body];
    this.wanted = { ...w, hp: Math.max(B ? lowest(B) : 0, w.hp), ha: Math.max(w.hp, w.ha) };
    this.chosen = 0;
  }
  drag(h: TargetHandle, q: Vec3, snap: boolean): void {
    const w = this.wanted, g = this.departure, sky = this.sky;
    if (!w || !g || !sky?.bodies[w.body]) return;
    this.wanted = dragTo(w, h, q, g.t0, snap, sky);
    this.chosen = 0;
  }
  /** a preset, from the orbit the craft is on; false when it has none about that body (or no sun-synchronous orbit is so high) */
  async preset(id: PresetId): Promise<boolean> {
    const from = this.here(), sky = this.sky;
    if (!from || !sky) return false;
    let sso: { h: number; i: number } | null = null;
    if (id === 'sso') {
      /* the console's planner finds the inclination with SGP4's own node rate; it is loaded only for this */
      const { Planner } = await import('../../lib/planner/planner');
      const h = (from.hp + from.ha) / 2, iDeg = Planner.ssoInclination(R_EARTH + h, 0, undefined) as number | null;
      if (iDeg === null) return false;
      sso = { h, i: iDeg * DEG };
    }
    const w = presetOf(id, from, sso, sky);
    if (!w) return false;
    this.wanted = w;
    this.chosen = 0;
    this.on = true;
    this.#look(w.body);
    this.framed++;
    return true;
  }
  /** the chosen transfer's burns, put into the plan as nodes (the first selected); how many */
  use(): number {
    const c = this.pick;
    if (!c) return 0;
    let first: number | null = null;
    for (const b of c.burns) { const id = plan.add(b.t, b.dv); first ??= id; }
    if (first !== null) plan.select(first);
    this.chosen = 0;
    return c.burns.length;
  }
}

export const target = new TargetStore();
