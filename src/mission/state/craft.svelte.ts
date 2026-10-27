/* The craft: where it starts (a catalogue spacecraft, an orbit of the reader's own, one designed in the console's planner, a
   lunar orbiter of the Moon pages), and its mass and engine. The starting state is derived from the source and the plan's start;
   the trajectory (state/plan.svelte.ts) is derived from that. */
import * as satellite from 'satellite.js';
import type { Satellite } from '../../lib/types';
import { fromLunarSets, fromOwn, fromTle, type OwnOrbit, type StartState } from '../../lib/mission/sources';
import { PRESETS, type PresetId } from '../../lib/mission/presets';
import type { Craft } from '../../lib/mission/rocket';
import type { KeplerSet } from '../../lib/mission/types';
import { clock } from './clock.svelte';

export type Source =
  | { kind: 'catalogue'; satnum: string; name: string; l1: string; l2: string; live: boolean }
  | { kind: 'own'; orbit: OwnOrbit }
  | { kind: 'designed'; cid: string; name: string; l1: string; l2: string }
  | { kind: 'lunar'; key: string; name: string; sets: KeplerSet[] };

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
  preset = $state<PresetId | 'custom'>('probe');
  mass = $state<Craft>({ ...PRESETS.probe, engine: { ...PRESETS.probe.engine } });

  info = $derived.by((): StartInfo => {
    const s = this.source, t = clock.start;
    if (s.kind === 'own') return { start: fromOwn(s.orbit, t), epoch: null, ageHours: null, beyond: false };
    if (s.kind === 'lunar') {
      const st = fromLunarSets(s.sets, t);
      return st ? { start: { body: st.body, t: st.t, s: st.s }, epoch: null, ageHours: st.ageHours, beyond: st.beyond } : { start: null, epoch: null, ageHours: null, beyond: true };
    }
    return { start: fromTle(s.l1, s.l2, t, SAT), epoch: tleEpoch(s.l1), ageHours: null, beyond: false };
  });

  setPreset(id: PresetId | 'custom'): void {
    this.preset = id;
    if (id !== 'custom') this.mass = { ...PRESETS[id], engine: { ...PRESETS[id].engine } };
  }
  /** a typed figure makes the craft the reader's own */
  setMass(patch: Partial<{ dry: number; fuel: number; isp: number; thrust: number }>): void {
    const m = this.mass;
    this.mass = {
      dry: patch.dry ?? m.dry, fuel: patch.fuel ?? m.fuel,
      engine: { isp: patch.isp ?? m.engine.isp, thrust: patch.thrust ?? m.engine.thrust }
    };
    this.preset = 'custom';
  }
}

export const craft = new CraftStore();
