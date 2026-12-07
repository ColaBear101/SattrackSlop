/* The plan in the address (src/lib/mission/link.ts): read when the page opens, and when the reader changes the fragment by hand;
   written as the plan is edited, with history.replaceState, so the history gains no entry and Back leaves the page as it always
   did. It is written once the plan has been still for a moment and never more than once a second (linkWriter), and never for the
   plan the address holds already: a page opened plain stays plain until the reader changes something, and a link opened stays as
   it was. What a link names that comes later (the asteroids and comets, GCAT's table) holds the address as it is till it is here. */
import { untrack } from 'svelte';
import { linkName, linkWriter, readLink, writeLink, type LinkPart, type LinkPlan, type LinkSource } from '../../lib/mission/link';
import { HORIZONS } from '../../lib/text/mission/words';
import { hourOf, probeById } from '../../../shared/probes';
import { craft } from './craft.svelte';
import { plan } from './plan.svelte';
import { clock } from './clock.svelte';
import { MODE_TABS, view } from './view.svelte';
import { target } from './target.svelte';
import { solar } from './sky.svelte';
import { catalogue } from './catalogue.svelte';
import { trip } from './trip.svelte';
import { probes } from './probes.svelte';

/** what the page says of the link it was opened with (or the one the reader typed): made by a newer page; a part that could not be
 *  read; the asteroid or comet, or the lunar orbiter, it names not to be had */
export type LinkNote =
  | { kind: 'newer'; typed: boolean }
  | { kind: 'bad'; part: LinkPart; typed: boolean }
  | { kind: 'small'; id: string; failed: boolean }
  | { kind: 'lunar'; key: string };

const HORIZON_DAYS = HORIZONS.map(h => h.days);

/** the plan as the stores hold it */
function snapshot(): LinkPlan {
  const s = craft.source, m = craft.mass;
  const source: LinkSource = s.kind === 'own' ? { kind: 'own', orbit: { ...s.orbit } }
    : s.kind === 'catalogue' ? { kind: 'catalogue', satnum: s.satnum, name: linkName(s.name), l1: s.l1, l2: s.l2 }
    : s.kind === 'designed' ? { kind: 'designed', name: linkName(s.name), l1: s.l1, l2: s.l2 }
    : s.kind === 'lunar' ? { kind: 'lunar', key: s.key } : { kind: 'probe', id: s.id };
  const w = target.on ? target.wanted : null;
  return {
    start: clock.start, source,
    craft: { preset: craft.preset, dry: m.dry, fuel: m.fuel, isp: m.engine.isp, thrust: m.engine.thrust },
    nodes: plan.nodes.map(n => ({ t: n.t, dv: n.dv })), horizonDays: plan.horizonDays,
    sun: view.sun, off: [...view.off], small: solar.picked?.id ?? null,
    wanted: w ? { body: w.body, hp: w.hp, ha: w.ha, i: w.i, raan: w.raan, argp: w.argp, chosen: target.chosen } : null,
    focus: view.focus, pair: view.pair, lpoints: view.lpoints, turning: view.turning, mode: view.mode
  };
}

class LinkStore {
  /** what the page says of the link, until the reader dismisses it */
  note = $state<LinkNote | null>(null);
  /** the parts the link named that are still coming: while any is, the address is left as it is */
  #waiting = $state(0);
  #watching = false;
  #writer = linkWriter(s => this.#put(s), {
    now: () => performance.now(),
    set: (fn, ms) => setTimeout(fn, ms),
    clear: h => clearTimeout(h as ReturnType<typeof setTimeout>)
  });

  /** the plan as a fragment, as it is now */
  #now = (): string => '#' + writeLink(untrack(snapshot));

  #put(s: string): void {
    try { history.replaceState(history.state, '', location.pathname + location.search + s); } catch { /* refused, too many too soon: the next change writes it */ }
  }

  /** A fragment applied: a plan's link restores its plan, the Moon page's #lagrange shows the Lagrange points, any other is left
   *  alone. A link the page cannot read leaves the page as it is, and says why; `typed`: given in the address bar, the page up. */
  open(hash: string, typed = false): void {
    if (hash === '#lagrange') { view.setMode('full'); view.lpoints = true; view.tab = 'lagrange'; return; }
    const r = readLink(hash, { horizons: HORIZON_DAYS });
    if (r === null) return;
    if (!r.ok) { this.note = r.why === 'newer' ? { kind: 'newer', typed } : { kind: 'bad', part: r.part, typed }; return; }
    this.note = null;
    this.#apply(r.plan);
  }

  dismiss(): void { this.note = null; }

  #apply(p: LinkPlan): void {
    clock.pause();
    clock.setStart(p.start);
    /* the bodies first: the sky the plan is flown in */
    view.sun = p.sun;
    view.off = new Set(p.off);
    if (solar.picked) solar.unpick();
    this.#source(p.source, p.start);
    /* the link's figures at once, and GCAT's note on them once its table is here */
    craft.restoreMass(p.craft.preset === 'known' ? 'custom' : p.craft.preset, p.craft);
    if (p.craft.preset === 'known') this.#known(p);
    plan.load(p.nodes);
    plan.horizonDays = p.horizonDays;
    trip.forget();
    if (p.wanted) {
      const { chosen, ...w } = p.wanted;
      target.wanted = w;
      target.on = true;
      target.chosen = chosen;
      target.framed++;
    } else {
      target.stop();
      target.wanted = null;
    }
    view.focus = p.focus;
    view.pair = p.pair;
    view.lpoints = p.lpoints;
    view.turning = p.turning;
    /* the panel opens on what the link is about: Simple mode's first tab; the Lagrange points shown, the orbit wanted, else the
       burns */
    view.mode = p.mode;
    view.tab = p.mode === 'simple' ? MODE_TABS.simple[0]! : p.lpoints ? 'lagrange' : p.wanted ? 'target' : 'burns';
    if (p.small) this.#small(p.small);
  }

  #source(s: LinkSource, start: number): void {
    if (s.kind === 'own') craft.source = { kind: 'own', orbit: { ...s.orbit } };
    else if (s.kind === 'catalogue') craft.source = { kind: 'catalogue', satnum: s.satnum, name: s.name, l1: s.l1, l2: s.l2, live: false, linked: true };
    /* an orbit designed where the link was made: no entry of this browser's planner (cid '') */
    else if (s.kind === 'designed') craft.source = { kind: 'designed', cid: '', name: s.name, l1: s.l1, l2: s.l2 };
    else if (s.kind === 'probe') {
      const p = probeById(s.id)!;
      craft.source = { kind: 'probe', id: p.id, name: p.name, at: { hour: hourOf(start), status: 'loading' } };
      probes.check();
    } else {
      /* a lunar orbiter's element sets come with the lunar track console's file: by its key until they are here */
      const key = s.key;
      craft.source = { kind: 'lunar', key, name: key, sets: [] };
      void catalogue.ensureLunar().then(() => {
        const c = catalogue.lunar?.find(x => x.key === key), now = craft.source;
        if (now.kind !== 'lunar' || now.key !== key) return;
        if (c) craft.source = { kind: 'lunar', key, name: c.name, sets: c.sets };
        else if (catalogue.lunar) this.note = { kind: 'lunar', key };
      });
    }
  }

  /** GCAT's figures for a catalogue spacecraft or a lunar orbiter the link says they came from. The craft is the link's meanwhile,
   *  and stays so if GCAT's are not the link's (its table baked again since). */
  #known(p: LinkPlan): void {
    const s = p.source, m = p.craft;
    if (s.kind !== 'catalogue' && s.kind !== 'lunar') return;
    const still = (): boolean => {
      const c = craft.source;
      return s.kind === 'catalogue' ? c.kind === 'catalogue' && c.satnum === s.satnum : c.kind === 'lunar' && c.key === s.key;
    };
    this.#waiting++;
    void craft.useKnown(s.kind === 'catalogue' ? { satnum: s.satnum } : { lunar: s.key }, s.kind === 'catalogue' ? s.name : s.key).finally(() => {
      const c = craft.mass;
      if (still() && !(c.dry === m.dry && c.fuel === m.fuel && c.engine.isp === m.isp && c.engine.thrust === m.thrust)) craft.setMass(m);
      this.#done();
    });
  }

  /** the asteroid or comet the link names, put in the sky once the list is here (unless the reader has picked one meanwhile) */
  #small(id: string): void {
    this.#waiting++;
    void solar.loadSmall().then(list => {
      if (solar.picked) return;
      const b = list?.find(x => x.id === id);
      if (b) return solar.pick(b);
      this.note = { kind: 'small', id, failed: list === null };
    }).finally(() => this.#done());
  }

  #done(): void {
    this.#waiting--;
    if (this.#waiting === 0 && this.#watching) this.#writer.settle(this.#now());
  }

  /** From now on the address follows the plan (Mission.svelte, once the page is up), and a fragment the reader types is opened.
   *  Not for the plan the address holds already. */
  watch(): () => void {
    this.#watching = true;
    if (this.#waiting === 0) this.#writer.settle(this.#now());
    const stop = $effect.root(() => {
      $effect(() => {
        const s = '#' + writeLink(snapshot());
        if (this.#waiting === 0) this.#writer.offer(s);
      });
    });
    const typed = (): void => {
      const h = location.hash;
      if (h === this.#writer.written) return;
      /* nothing the plan was about to write is written over the reader's fragment */
      this.#writer.settle(h);
      this.open(h, true);
      if (this.#waiting === 0) this.#writer.settle(this.#now());
    };
    addEventListener('hashchange', typed);
    return () => { stop(); removeEventListener('hashchange', typed); this.#watching = false; };
  }

  /** The link to the plan as it is now, written to the address and copied: whether the clipboard took it. While a part the link
   *  named is still coming, the link as it was opened. */
  async copy(): Promise<boolean> {
    if (this.#waiting === 0) {
      const s = this.#now();
      this.#put(s);
      this.#writer.settle(s);
    }
    try { await navigator.clipboard.writeText(location.href); return true; } catch { return false; }
  }
}

export const link = new LinkStore();
