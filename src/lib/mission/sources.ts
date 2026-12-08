/* Where a craft starts: the state, in the planner's frame, of
   - a catalogue spacecraft: SGP4 on its element set at the start instant (TEME, rotated to the mean frame of date);
   - a lunar orbiter of the Moon pages (public/moon/moondata.js): its anchored element sets at the start instant
     (Moon-centred, ICRF, precessed to the mean frame of date);
   - an orbit of the reader's own: typed apsides (heights above the surface), plane and place on the orbit.
   From the start on, the craft flies two-body arcs (patched conics); SGP4 and the anchors are only where it begins, so
   a catalogue spacecraft's drawn orbit drifts from the console's by J2 (the ISS's plane turns about 5° a day). */
import type { Satellite, State } from '../types';
import type { BodyId } from './bodies';
import { BODIES } from './bodies';
import { stateFromElements } from './conic';
import { j2000ToMod, temeToMod } from './frames';
import { makeAnchoredTrack, moonBody } from './ephem';
import type { KeplerSet } from './types';

export interface StartState { body: BodyId; t: number; s: State }

/** A catalogue element set's state at `ms`, or null when SGP4 refuses it (decayed, or bad lines). `sat` is satellite.js,
 *  injected as the rest of the repository does. */
export function fromTle(l1: string, l2: string, ms: number, sat: Satellite): StartState | null {
  let rec: ReturnType<Satellite['twoline2satrec']>;
  try { rec = sat.twoline2satrec(l1, l2); } catch { return null; }
  if (!rec || rec.error) return null;
  let pv: ReturnType<Satellite['propagate']> | null = null;
  try { pv = sat.propagate(rec, new Date(ms)); } catch { return null; }
  if (!pv || !pv.position || typeof pv.position === 'boolean' || !isFinite(pv.position.x)) return null;
  const v = pv.velocity as { x: number; y: number; z: number };
  return { body: 'earth', t: ms, s: temeToMod({ r: { ...pv.position }, v: { ...v } }, ms) };
}

/** A lunar orbiter's state at `ms` from its anchored element sets, and how far (hours) that is from the nearest anchor. */
export function fromLunarSets(sets: KeplerSet[], ms: number): (StartState & { ageHours: number; beyond: boolean }) | null {
  const track = makeAnchoredTrack(moonBody(), sets);
  const s = track.at(ms);
  if (!s) return null;
  return { body: 'moon', t: ms, s: j2000ToMod(s, ms), ageHours: track.ageHours(ms) ?? NaN, beyond: track.beyond(ms) };
}

export interface OwnOrbit {
  body: BodyId;
  /** km above the surface */
  hp: number;
  ha: number;
  /** degrees */
  i: number;
  raan: number;
  argp: number;
  nu: number;
}

/** An orbit of the reader's own, at the start instant. Null for a periapsis under the surface or apsides the wrong way
 *  round. */
export function fromOwn(o: OwnOrbit, ms: number): StartState | null {
  const B = BODIES[o.body];
  const rp = B.R + o.hp, ra = B.R + o.ha;
  if (!(o.hp > -B.R) || !(rp > B.R) || !(ra >= rp) || !isFinite(ra)) return null;
  const d = Math.PI / 180;
  return { body: o.body, t: ms, s: stateFromElements({ rp, ra, i: o.i * d, raan: o.raan * d, argp: o.argp * d, nu: o.nu * d }, B.mu) };
}
