/* A trip from the orbit the craft is on to another body: the porkchop of departure dates and times of flight, worked out in a Web
   Worker (src/mission/workers/trip.worker.ts); the cell chosen; the departure burn put into the plan from it; the aiming at the body,
   in the worker too; the insertion into orbit there; and what each visit of the plan does to the craft. The trip's own nodes (its
   departure and its insertion) are the plan's nodes like any other, to drag and type; the trip keeps their ids, so a second departure
   or insertion replaces the first, and the porkchop is always worked out from the orbit the plan is on without them.

   Two kinds of trip: to a child of the body the craft goes round (the Moon, from the Earth), the porkchop from the craft's own orbit
   (porkchop.ts, porkchop); and to a body that goes round the same parent (a planet, from the Earth, in the Sun's sky), the porkchop
   between the two bodies (transferPorkchop), and the departure from the parking orbit worked out for its cell (trip.ts). */
import { plan, DAY } from './plan.svelte';
import { craft } from './craft.svelte';
import { solar, LAST } from './sky.svelte';
import { buildTrajectory, type Segment, type Start, type Trajectory } from '../../lib/mission/patched';
import { afterLastNode } from '../../lib/mission/nodes';
import { transferAt } from '../../lib/mission/porkchop';
import { arrivalPoint, departureTo, excess, visits, type Visit } from '../../lib/mission/trip';
import { insertionAt } from '../../lib/mission/target';
import { FREE_PERIGEE, type FreeRefusal, type FreeReturn } from '../../lib/mission/freereturn';
import { lambertAlong } from '../../lib/mission/lambert';
import { applyDv, dvComponents, nodeFrame, type Dv } from '../../lib/mission/node';
import { propagate } from '../../lib/mission/uv';
import { elements } from '../../lib/mission/conic';
import { j2000ToModMatrix } from '../../lib/mission/frames';
import { moonAt } from '../../lib/mission/ephem';
import { cross, dot, sub, unit } from '../../lib/mission/vec';
import type { Sky } from '../../lib/mission/sky';
import { HORIZONS } from '../../lib/text/mission/words';
import type { TripAnswer, TripAsk, TripGrid } from '../workers/trip.worker';
import { departures, type FullFlight } from '../../lib/mission/fullpull';

/** the check's budget of integration steps: ten days in a low orbit are 76,000 (a few seconds), a year's cruise a few hundred */
const FULL_STEPS = 150_000;

const DEG = Math.PI / 180;
export type TripKind = 'child' | 'sibling';
export interface TripTarget { id: string; name: string; kind: TripKind }
/** what the porkchop is coloured by: the departure's energy (between planets), or the departure burn and the capture together */
export type Colour = 'c3' | 'total';
/** why a tool could not do what was asked */
export type TripRefusal = 'no-orbit' | 'no-cell' | 'no-departure' | 'no-arrival' | 'beyond' | 'failed';

/** a porkchop worked out, with what it was worked out for */
export interface Chop extends TripGrid {
  to: TripTarget;
  kind: TripKind;
  /** the sky it was worked out on (the Sun's, for a planet) and the parking orbit's arc */
  sky: Sky<string> | null;
  from: Segment<string>;
  /** the cheapest cell, and a few more windows, each a local least at least a tenth of the departures apart */
  best: { i: number; j: number } | null;
  windows: { i: number; j: number }[];
  /** to a planet: the departure burn each window would really take from the craft's own orbit (m/s), by cell */
  real: Map<number, number>;
}
/** a cell's departure, from the orbit the trip leaves: the transfer's dates, the burn (when and its components), whether it leaves
 *  along the way out (and how far off it if not), how far the way out leaves the orbit's plane, and the plane of the orbit's own
 *  inclination whose ascending node (radians, the body's own axes) holds it, or, when no such plane does, the least inclination that can */
export interface Departed {
  dep: number; tof: number; arrive: number; t: number; dv: Dv; exact: boolean; off: number; outOfPlane: number;
  /** the porkchop's own burn for the cell, from a parking orbit in the way out's plane (m/s) */
  inPlane: number;
  hold: { i: number; node: number | null; dec: number } | null;
}
/** the last free return's outcome: the flight, or why there is none at the height asked (and the nearest height that has one) */
export type Freed = FreeReturn | { refused: FreeRefusal; nearest?: number | null; alt: number };
/** the last aiming's outcome */
export interface Aimed { converged: boolean; unreachable: boolean; reach: [number, number] | null; flights: number; periAlt: number }

class TripStore {
  /** the body to go to, and the periapsis height (km) and inclination to its equator (degrees, null: any) to arrive at */
  to = $state('moon');
  alt = $state(100);
  incl = $state<number | null>(null);
  /** the apoapsis height of the orbit to insert into (km; null: a circle at the periapsis) */
  apo = $state<number | null>(null);
  colour = $state<Colour>('total');
  chop = $state.raw<Chop | null>(null);
  cell = $state<{ i: number; j: number } | null>(null);
  /** the perigee a free return comes home to, km above the Earth */
  home = $state(FREE_PERIGEE);
  busy = $state<'porkchop' | 'aim' | 'free' | 'full' | null>(null);
  refusal = $state<TripRefusal | null>(null);
  departed = $state.raw<Departed | null>(null);
  aimed = $state.raw<Aimed | null>(null);
  /** the last free return asked for: what it does, or why there is none */
  freed = $state.raw<Freed | null>(null);
  /** the plan flown with every body's pull, and the trajectory it was flown for (the panel says when the plan has changed since) */
  full = $state.raw<{ flight: FullFlight<string>; tr: Trajectory<string> } | null>(null);
  fullFailed = $state(false);
  /** the trip's own nodes in the plan */
  depId = $state<number | null>(null);
  insId = $state<number | null>(null);

  #worker: Worker | null = null;
  #next = 1;
  #waiting = new Map<number, (a: TripAnswer) => void>();

  /** the plan flown without the trip's own nodes, and the arc after its last node: the orbit the trip leaves from */
  from = $derived.by((): { tr: Trajectory<string>; g: Segment<string> } | null => {
    const st = craft.info.start, all = plan.trajectory;
    if (!st || !all) return null;
    const nodes = plan.nodes.filter(n => n.id !== this.depId && n.id !== this.insId);
    const tr = (nodes.length === plan.nodes.length ? all : buildTrajectory(st, nodes, plan.options)) as unknown as Trajectory<string>;
    const g = tr.segments[afterLastNode(tr as unknown as Trajectory)];
    return g && g.el.e < 1 ? { tr, g } : null;
  });

  /** where the trip can go from there: the children of the body the orbit goes round, and the bodies that go round its parent */
  targets = $derived.by((): TripTarget[] => {
    const f = this.from;
    if (!f) return [];
    const sky = f.tr.sky, B = sky.bodies[f.g.body]!;
    const kids = sky.children[B.id].map(c => ({ id: c.id, name: c.name, kind: 'child' as const }));
    const sibs = B.parent ? sky.children[B.parent].filter(c => c.id !== B.id).map(c => ({ id: c.id, name: c.name, kind: 'sibling' as const })) : [];
    return [...kids, ...sibs];
  });
  target = $derived(this.targets.find(t => t.id === this.to) ?? this.targets[0] ?? null);

  /** what each visit of the plan does to the craft */
  visits = $derived.by((): Visit<string>[] => {
    const tr = plan.trajectory as unknown as Trajectory<string> | null;
    return tr ? visits(tr) : [];
  });

  /* ---- the check with every body's pull ---- */
  /** Fly the plan again with every body of its sky pulling at once (fullpull.ts, in the worker): the Earth and the Moon in their
   *  own sky, the Sun, the planets and the moons among them. The bodies its visits are about are watched, so a cruise that misses
   *  one says how far off it passes. */
  async flyFull(): Promise<void> {
    const st = craft.info.start, tr = plan.trajectory as unknown as Trajectory<string> | null;
    if (!st || !tr || this.busy) return;
    const data = solar.dataOf(tr.sky as unknown as Sky<string>);
    this.busy = 'full';
    this.fullFailed = false;
    const watch = [...new Set(visits(tr).map(v => v.body))];
    const a = await this.#ask({ id: 0, kind: 'full', sky: data, alone: !data && !('moon' in tr.sky.bodies), start: st as unknown as Start<string>, nodes: plan.nodes.map(n => ({ t: n.t, dv: { ...n.dv } })),
      horizonMs: (plan.options as { horizonMs: number }).horizonMs, watch, maxSteps: FULL_STEPS, marks: departures(tr) });
    this.busy = null;
    if ('full' in a) this.full = { flight: a.full, tr };
    else this.fullFailed = true;
  }

  /* ---- the porkchop ---- */
  async find(): Promise<void> {
    const f = this.from, T = this.target;
    this.refusal = null;
    if (!f || !T) { this.refusal = 'no-orbit'; return; }
    const g = f.g, B = f.tr.sky.bodies[g.body]!, park = { r: elements(g.s0, B.mu).rp, mu: B.mu };
    let ask: TripAsk, sky: Sky<string> | null = null;
    if (T.kind === 'child') {
      /* to the Moon: two days of departures and 2.5 to 5.5 days of flight; to another moon, a revolution of it and a fifth of
         departures, and from a fifth to two-thirds of its period in flight */
      const C = f.tr.sky.bodies[T.id]!, data = solar.dataOf(f.tr.sky);
      const Tc = T.id === 'moon' ? null : 2 * Math.PI * Math.sqrt(elements(f.tr.sky.stateOf(C.id, g.t0), B.mu + C.mu).a ** 3 / (B.mu + C.mu));
      sky = data ? f.tr.sky : null;
      ask = { id: 0, kind: 'child', s: g.s0, t: g.t0, mu: B.mu, captureAlt: this.alt, child: T.id, sky: data, depFrom: g.t0, depTo: g.t0 + (Tc ? 1.2 * Tc * 1000 : 2 * DAY), nDep: 96,
        tofFrom: Tc ? 0.2 * Tc : 2.5 * 86400, tofTo: Tc ? 0.66 * Tc : 5.5 * 86400, nTof: 31 };
    } else {
      /* a synodic period of departures and a fifth more (so the next window is whole in it), and from half to one and a half of
         Hohmann's time of flight, within the ephemeris */
      const P = f.tr.sky.bodies[B.parent!]!, C = f.tr.sky.bodies[T.id]!;
      const e1 = elements(f.tr.sky.stateOf(B.id, g.t0), P.mu), e2 = elements(f.tr.sky.stateOf(C.id, g.t0), P.mu);
      const syn = 1 / Math.abs(1 / e1.period - 1 / e2.period), tH = Math.PI * Math.sqrt(((e1.a + e2.a) / 2) ** 3 / P.mu);
      const depTo = g.t0 + Math.min(1.2 * syn, 3 * 365.25 * 86400) * 1000;
      const tofTo = Math.min(1.5 * tH, (LAST - depTo) / 1000);
      if (!(tofTo > 0.5 * tH)) { this.refusal = 'beyond'; return; }
      this.busy = 'porkchop';
      try { sky = await solar.ensure(g.t0, depTo + tofTo * 1000); } catch { this.busy = null; this.refusal = 'failed'; return; }
      const data = solar.dataOf(sky);
      if (!data) { this.busy = null; this.refusal = 'failed'; return; }
      ask = { id: 0, kind: 'planets', sky: data, from: B.id, to: C.id, depFrom: g.t0, depTo, nDep: 120, tofFrom: 0.5 * tH, tofTo, nTof: 60,
        park, capture: { r: C.R + this.alt, mu: C.mu } };
    }
    this.busy = 'porkchop';
    const a = await this.#ask(ask);
    this.busy = null;
    if ('error' in a || !('grid' in a)) { this.refusal = 'failed'; return; }
    const chop: Chop = { ...a.grid, to: T, kind: T.kind, sky, from: g, best: null, windows: [], real: new Map() };
    this.colour = T.kind === 'sibling' ? 'c3' : 'total';
    this.#rank(chop);
    this.chop = chop;
    this.cell = chop.best;
  }

  /** the value a cell is coloured and ranked by */
  value(c: Chop, k: number): number {
    return this.colour === 'c3' && c.c3 ? c.c3[k]! : c.dv1[k]! + c.capture[k]!;
  }
  setColour(c: Colour): void {
    this.colour = c;
    if (this.chop) { const x = { ...this.chop }; this.#rank(x); this.chop = x; }
  }
  /** the cheapest cell, and up to five windows: the cheapest cell of each run of departures a tenth of the window long */
  #rank(c: Chop): void {
    const nT = c.tofs.length, nD = c.deps.length, per: { i: number; j: number; v: number }[] = [];
    for (let i = 0; i < nD; i++) {
      let best = -1;
      for (let j = 0; j < nT; j++) { const v = this.value(c, i * nT + j); if (Number.isFinite(v) && (best < 0 || v < this.value(c, i * nT + best))) best = j; }
      if (best >= 0) per.push({ i, j: best, v: this.value(c, i * nT + best) });
    }
    per.sort((a, b) => a.v - b.v);
    const apart = Math.max(1, Math.round(nD / 10)), out: { i: number; j: number }[] = [];
    for (const p of per) if (out.length < 8 && out.every(o => Math.abs(o.i - p.i) >= apart)) out.push({ i: p.i, j: p.j });
    /* to a planet, the porkchop's departure is from a parking orbit in the way out's plane; the craft's own orbit is where it is, and
       a way out far from its plane costs a turn of it too: so the windows are listed, and the first chosen, by the burn each would
       really take from it, with the capture */
    c.real = new Map();
    if (c.kind === 'sibling') {
      for (const w of out) { const d = this.#departFor(c, w); if (d) c.real.set(w.i * nT + w.j, Math.hypot(d.dv.p, d.dv.n, d.dv.r)); }
      const cost = (w: { i: number; j: number }) => (c.real.get(w.i * nT + w.j) ?? Infinity) + c.capture[w.i * nT + w.j]!;
      out.sort((a, b) => cost(a) - cost(b));
    }
    c.windows = out.slice(0, 5);
    c.best = c.windows[0] ?? null;
  }

  /* ---- the departure ---- */
  /** The departure for a cell, from the orbit the trip leaves: to the Moon, the Lambert transfer's burn from the craft's own orbit;
   *  to a planet, the burn on the parking orbit corrected at the sphere's edge (trip.ts, departureTo), sent at the arrival point for
   *  the periapsis asked, with how far the way out leaves the orbit's plane, and the plane of the same inclination that holds it. */
  #departFor(c: Chop, cell: { i: number; j: number }): Departed | null {
    const g = c.from, dep = c.deps[cell.i]!, tof = c.tofs[cell.j]!, arrive = dep + tof * 1000;
    if (c.kind === 'child') {
      /* to the Moon's centre, as the planner's first trips are: the aiming takes it off to the periselene asked */
      const cs = propagate(g.s0, (dep - g.t0) / 1000, g.el.mu), m = c.sky ? c.sky.stateOf(c.to.id, arrive) : moonAt(arrive);
      const sol = cs ? lambertAlong(cs.r, m.r, tof, g.el.mu, cross(cs.r, cs.v)) : null;
      if (!cs || !sol) return null;
      const dv = dvComponents(nodeFrame(cs), sub(sol.v1, cs.v));
      return { dep, tof, arrive, t: dep, dv, exact: true, off: 0, outOfPlane: 0, inPlane: Math.hypot(dv.p, dv.n, dv.r), hold: null };
    }
    if (!c.sky) return null;
    const sky = c.sky, B = sky.bodies[g.body]!, C = sky.bodies[c.to.id]!, P = sky.bodies[B.parent!]!;
    const at = (ms: number) => sky.stateOf(B.id, ms), x = transferAt(at, ms => sky.stateOf(C.id, ms), P.mu, dep, tof);
    if (!x) return null;
    const point = arrivalPoint(sky.stateOf(C.id, arrive).r, x.into, cross(at(dep).r, x.v1), C.mu, C.R + this.alt);
    const turn = B.frame === 'mod' ? j2000ToModMatrix(g.epoch ?? g.t0) : null;
    const d = departureTo(g.s0, g.t0, B.mu, B.soi, at, turn, P.mu, point, dep, arrive);
    if (!d) return null;
    /* how far the way out leaves the parking orbit's plane (what the burn's normal part pays for), and the node of the plane of the
       orbit's own inclination that holds it, where there is one (sin(α − Ω) = tan δ / tan i, δ the way out's declination) */
    const out = excess({ el: elements(applyDv(d.s, d.dv), B.mu) }, 1);
    const S = out ? unit(out) : null, i = g.el.i;
    const outOfPlane = S ? Math.asin(Math.max(-1, Math.min(1, dot(S, unit(g.el.h))))) : 0;
    let hold: Departed['hold'] = null;
    if (S) {
      const dec = Math.asin(Math.max(-1, Math.min(1, S.z))), ra = Math.atan2(S.y, S.x), q = Math.tan(dec) / Math.tan(i);
      hold = Math.abs(q) <= 1 ? { i, node: (((ra - Math.asin(q)) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI), dec } : { i: Math.abs(dec), node: null, dec };
    }
    return { dep, tof, arrive, t: d.t, dv: d.dv, exact: d.exact, off: d.off, outOfPlane, inPlane: c.dv1[cell.i * c.tofs.length + cell.j]!, hold };
  }

  /** Put the chosen cell's departure into the plan (in place of the trip's last), and fly the plan far enough to arrive. */
  use(): void {
    const c = this.chop, cell = this.cell;
    this.refusal = null;
    if (!c || !cell) { this.refusal = 'no-cell'; return; }
    const d = this.#departFor(c, cell);
    if (!d) { this.refusal = 'no-departure'; return; }
    const { arrive } = d;
    for (const id of [this.depId, this.insId]) if (id !== null) plan.remove(id);
    this.insId = null;
    this.depId = plan.add(d.t, d.dv);
    this.departed = d;
    this.aimed = null;
    this.freed = null;
    /* far enough to arrive and go round once or more: a month past the arrival at a planet, two days at the Moon */
    const need = (arrive - plan.trajectory!.segments[0]!.t0) / DAY + (c.kind === 'sibling' ? 30 : 2);
    const h = HORIZONS.find(x => x.days >= need);
    if (h && h.days > plan.horizonDays) plan.horizonDays = h.days;
  }

  /* ---- the aiming ---- */
  /** Aim the trip's departure at the periapsis height (and inclination) asked at the body, in the worker; the trip's insertion goes,
   *  as the arrival it was worked out for does. In the plane: the burn's two parts in its orbit's plane moved, its normal part left
   *  as it is (Simple mode's flat map). */
  async aim(o: { inPlane?: boolean } = {}): Promise<void> {
    this.refusal = null;
    const st = craft.info.start, tr = plan.trajectory;
    if (!st || !tr || this.depId === null || plan.indexOf(this.depId) < 0) { this.refusal = 'no-departure'; return; }
    if (this.insId !== null) { plan.remove(this.insId); this.insId = null; }
    const nodes = plan.nodes, idx = plan.indexOf(this.depId), opts = plan.options;
    const data = solar.dataOf(tr.sky as unknown as Sky<string>), id = this.depId;
    this.busy = 'aim';
    const a = await this.#ask({ id: 0, kind: 'aim', sky: data, start: st as unknown as Start<string>, nodes: nodes.map(n => ({ t: n.t, dv: { ...n.dv } })), idx,
      body: this.to, periAlt: this.alt, incl: this.incl === null ? null : this.incl * DEG, horizonMs: opts.horizonMs,
      maxSegments: opts.maxSegments ?? 12, maxFlights: data ? 1500 : 6000, vars: o.inPlane ? ['p', 'r'] : undefined });
    this.busy = null;
    if (!('aim' in a)) { this.refusal = 'failed'; return; }
    if (plan.indexOf(id) >= 0) plan.setDv(id, a.aim.nodes[idx]!.dv);
    this.aimed = { converged: a.aim.converged, unreachable: a.aim.unreachable, reach: a.aim.reach, flights: a.aim.flights, periAlt: this.alt };
  }

  /* ---- the free return ---- */
  /** One burn round behind the Moon and home (freereturn.ts), worked out in the worker from the orbit the trip leaves, passing the
   *  Moon at the height asked and coming down to the perigee asked: put into the plan in place of the trip's own nodes, and the plan
   *  flown far enough to come home. True when it is in the plan. */
  async free(o: { inPlane?: boolean } = {}): Promise<boolean> {
    this.refusal = null;
    this.freed = null;
    const st = craft.info.start, f = this.from;
    if (!st || !f) { this.refusal = 'no-orbit'; return false; }
    const opts = plan.options, data = solar.dataOf(f.tr.sky), alt = this.alt;
    const nodes = plan.nodes.filter(n => n.id !== this.depId && n.id !== this.insId).map(n => ({ t: n.t, dv: { ...n.dv } }));
    this.busy = 'free';
    const a = await this.#ask({ id: 0, kind: 'free', sky: data, start: st as unknown as Start<string>, nodes, alt, perigee: this.home, inPlane: !!o.inPlane,
      horizonMs: opts.horizonMs, maxSegments: opts.maxSegments ?? 12 });
    this.busy = null;
    if (!('free' in a)) { this.refusal = 'failed'; return false; }
    if ('refused' in a.free) { this.freed = { ...a.free, alt }; return false; }
    for (const id of [this.depId, this.insId]) if (id !== null) plan.remove(id);
    this.insId = null;
    this.departed = null;
    this.aimed = null;
    const need = (a.free.back - st.t) / DAY + 1, h = HORIZONS.find(x => x.days >= need);
    if (h && h.days > plan.horizonDays) plan.horizonDays = h.days;
    this.depId = plan.add(a.free.node.t, a.free.node.dv);
    this.freed = a.free;
    return true;
  }

  /* ---- the insertion ---- */
  /** Put in the burn at the body's periapsis that captures the craft there (in place of the trip's last insertion). */
  insert(): void {
    this.refusal = null;
    const tr = plan.trajectory as unknown as Trajectory<string> | null;
    if (this.insId !== null) { plan.remove(this.insId); this.insId = null; }
    const ins = tr ? insertionAt(tr, this.to, this.apo ?? undefined) : null;
    if (!ins) { this.refusal = 'no-arrival'; return; }
    this.insId = plan.add(ins.t, ins.dv);
  }

  /** the trip's own nodes forgotten (the reader deleted them, or all the nodes) */
  forget(): void { this.depId = null; this.insId = null; this.departed = null; this.aimed = null; this.freed = null; }

  #ask(a: TripAsk): Promise<TripAnswer> {
    if (!this.#worker) {
      this.#worker = new Worker(new URL('../workers/trip.worker.ts', import.meta.url), { type: 'module' });
      this.#worker.onmessage = (e: MessageEvent<TripAnswer>) => { const f = this.#waiting.get(e.data.id); this.#waiting.delete(e.data.id); f?.(e.data); };
      this.#worker.onerror = () => { for (const [id, f] of this.#waiting) f({ id, error: 'the worker stopped' }); this.#waiting.clear(); };
    }
    const id = this.#next++;
    return new Promise(res => { this.#waiting.set(id, res); this.#worker!.postMessage({ ...a, id }); });
  }
}

export const trip = new TripStore();
