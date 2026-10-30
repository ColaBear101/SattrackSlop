/* The craft: where it starts (a catalogue spacecraft, an orbit of the reader's own, one designed in the console's planner, a
   lunar orbiter of the Moon pages, a probe's state from JPL Horizons), and its mass and engine. The starting state is derived from
   the source and the plan's start; the trajectory (state/plan.svelte.ts) is derived from that. */
import * as satellite from 'satellite.js';
import type { Satellite } from '../../lib/types';
import { fromLunarSets, fromOwn, fromTle, type OwnOrbit, type StartState } from '../../lib/mission/sources';
import { PRESETS, type PresetId } from '../../lib/mission/presets';
import type { Craft } from '../../lib/mission/rocket';
import type { KeplerSet } from '../../lib/mission/types';
import type { BodyId } from '../../lib/mission/bodies';
import type { Vec3 } from '../../lib/types';
import { knownCraft, type Known, type KnownTable } from '../../lib/mission/known';
import knownUrl from '../../../data/known-craft.json?url';
import { clock } from './clock.svelte';

/** what GCAT says of the craft picked: being looked up, its figures filled in (and which of the engine's were kept), none, or the
 *  table not loaded */
export type KnownState =
  | { status: 'loading'; name: string }
  | { status: 'ok'; satnum: string; known: Known; kept: { isp: number; thrust: number } }
  | { status: 'none'; name: string }
  | { status: 'failed' };

/* GCAT's masses and engines (data/known-craft.json, baked by verification/tools/fetch-gcat.js), fetched from the
   page's own server the first time a catalogue craft or a lunar orbiter is picked; a failed fetch is tried again next time */
let table: Promise<KnownTable> | null = null;
function knownTable(): Promise<KnownTable> {
  table ??= fetch(knownUrl).then(r => { if (!r.ok) throw new Error('known ' + r.status); return r.json() as Promise<KnownTable>; });
  table.catch(() => { table = null; });
  return table;
}

/** a probe's state from Horizons, as asked for the hour a plan starts in (UTC ms, its first): coming, here (about the Sun's centre,
 *  ICRF), none then (before its launch, past its predicts), or not to be had (no server of the page's own, Horizons out of reach,
 *  asked too often) */
export type ProbeAt = { hour: number } & (
  | { status: 'loading' }
  | { status: 'ok'; r: Vec3; v: Vec3 }
  | { status: 'none' }
  | { status: 'failed'; why: 'server' | 'upstream' | 'busy' });

export type Source =
  | { kind: 'catalogue'; satnum: string; name: string; l1: string; l2: string; live: boolean; linked?: boolean }
  | { kind: 'own'; orbit: OwnOrbit }
  | { kind: 'designed'; cid: string; name: string; l1: string; l2: string }
  | { kind: 'lunar'; key: string; name: string; sets: KeplerSet[] }
  | { kind: 'probe'; id: string; name: string; at: ProbeAt };

export const SAT = satellite as unknown as Satellite;

export const DEFAULT_OWN: OwnOrbit = { body: 'earth', hp: 300, ha: 300, i: 28.5, raan: 0, argp: 0, nu: 0 };

export interface StartInfo {
  start: StartState | null;
  /** UTC ms of the element set's epoch (catalogue and designed sources) */
  epoch: number | null;
  /** hours from the nearest anchor, and whether the start is outside the anchors (lunar orbiters) */
  ageHours: number | null;
  beyond: boolean;
}

/** the epoch of a TLE's first line, UTC ms */
export function tleEpoch(l1: string): number {
  const yy = parseInt(l1.substring(18, 20), 10), day = parseFloat(l1.substring(20, 32));
  const year = yy < 57 ? 2000 + yy : 1900 + yy;
  return Date.UTC(year, 0, 1) + (day - 1) * 86400_000;
}

class CraftStore {
  source = $state<Source>({ kind: 'own', orbit: { ...DEFAULT_OWN } });
  preset = $state<PresetId | 'known' | 'custom'>('probe');
  mass = $state<Craft>({ ...PRESETS.probe, engine: { ...PRESETS.probe.engine } });
  known = $state<KnownState | null>(null);
  /** GCAT's figures for the craft picked, to go back to after a class preset */
  #lastKnown = $state<{ satnum: string; known: Known } | null>(null);
  /** the engine last chosen (a class preset) or typed: what a craft whose engine GCAT has no figures for is given */
  #baseEngine: Craft['engine'] = { ...PRESETS.probe.engine };

  info = $derived.by((): StartInfo => {
    const s = this.source, t = clock.start;
    if (s.kind === 'own') return { start: fromOwn(s.orbit, t), epoch: null, ageHours: null, beyond: false };
    if (s.kind === 'lunar') {
      const st = fromLunarSets(s.sets, t);
      return st ? { start: { body: st.body, t: st.t, s: st.s }, epoch: null, ageHours: st.ageHours, beyond: st.beyond } : { start: null, epoch: null, ageHours: null, beyond: true };
    }
    /* a probe starts at the hour Horizons was asked about, about the Sun: a plan the Sun's sky flies (one inside a planet's sphere is
       handed to the planet at once). The planner keeps every start as one of its own bodies' ids, as it keeps its trajectories */
    if (s.kind === 'probe') {
      const a = s.at;
      return a.status === 'ok' ? { start: { body: 'sun' as BodyId, t: a.hour, s: { r: a.r, v: a.v } }, epoch: a.hour, ageHours: null, beyond: false }
        : { start: null, epoch: null, ageHours: null, beyond: a.status === 'none' };
    }
    return { start: fromTle(s.l1, s.l2, t, SAT), epoch: tleEpoch(s.l1), ageHours: null, beyond: false };
  });

  setPreset(id: PresetId | 'known' | 'custom'): void {
    if (id === 'known') { if (this.#lastKnown) this.#fill(this.#lastKnown.satnum, this.#lastKnown.known); return; }
    this.preset = id;
    this.known = null;
    if (id !== 'custom') { this.mass = { ...PRESETS[id], engine: { ...PRESETS[id].engine } }; this.#baseEngine = { ...PRESETS[id].engine }; }
  }
  /** a typed figure makes the craft the reader's own */
  setMass(patch: Partial<{ dry: number; fuel: number; isp: number; thrust: number }>): void {
    const m = this.mass;
    this.mass = {
      dry: patch.dry ?? m.dry, fuel: patch.fuel ?? m.fuel,
      engine: { isp: patch.isp ?? m.engine.isp, thrust: patch.thrust ?? m.engine.thrust }
    };
    this.preset = 'custom';
    this.known = null;
    if (patch.isp !== undefined || patch.thrust !== undefined) this.#baseEngine = { ...this.mass.engine };
  }

  /** a craft's figures as a link carries them, exactly: under the class preset it names when they are that preset's, else the
   *  reader's own (whose engine a craft GCAT has no engine for is then given) */
  restoreMass(preset: PresetId | 'known' | 'custom', m: { dry: number; fuel: number; isp: number; thrust: number }): void {
    this.forgetKnown();
    const p = preset === 'known' || preset === 'custom' ? null : PRESETS[preset];
    if (p && p.dry === m.dry && p.fuel === m.fuel && p.engine.isp === m.isp && p.engine.thrust === m.thrust) this.setPreset(preset as PresetId);
    else this.setMass(m);
  }

  /** whether GCAT has figures to go back to for the craft picked */
  get hasKnown(): boolean { return this.#lastKnown !== null; }
  /** the craft picked, as the table names it: a catalogue number, or a lunar orbiter's key */
  #picked(): string | null {
    const s = this.source;
    return s.kind === 'catalogue' ? 'n' + s.satnum : s.kind === 'lunar' ? 'l' + s.key : null;
  }
  /** GCAT's mass and engine for the craft just picked (a catalogue number, or a lunar orbiter by its key), filled in where GCAT has
   *  them; the figures shown are kept where it has none. A pick made while the table loads wins over this one. */
  async useKnown(pick: { satnum: string } | { lunar: string }, name: string): Promise<void> {
    const id = 'satnum' in pick ? 'n' + pick.satnum : 'l' + pick.lunar;
    this.#lastKnown = null;
    this.known = { status: 'loading', name };
    let t: KnownTable;
    try { t = await knownTable(); } catch { if (this.#picked() === id) this.known = { status: 'failed' }; return; }
    if (this.#picked() !== id) return;
    const satnum = 'satnum' in pick ? pick.satnum : t.lunar[pick.lunar];
    const k = satnum ? knownCraft(t, satnum) : null;
    if (!satnum || !k) { this.known = { status: 'none', name }; return; }
    this.#lastKnown = { satnum, known: k };
    this.#fill(satnum, k);
  }
  #fill(satnum: string, k: Known): void {
    const e = k.engine, was = this.#baseEngine;
    this.mass = { dry: k.dry, fuel: k.fuel ?? 0, engine: { isp: e?.isp ?? was.isp, thrust: e?.thrust ?? was.thrust } };
    this.preset = 'known';
    this.known = { status: 'ok', satnum, known: k, kept: { ...was } };
  }
  /** a craft GCAT cannot know (the reader's own orbit, a designed one): nothing to say of it */
  forgetKnown(): void { this.#lastKnown = null; this.known = null; if (this.preset === 'known') this.preset = 'custom'; }
}

export const craft = new CraftStore();
