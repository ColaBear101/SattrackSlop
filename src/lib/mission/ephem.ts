/* The Moon the planner flies to: lunar.ts's series, handed out by UTC milliseconds as a geocentric state in the
   planner's frame (mean equator and equinox of date, km and km/s). The velocity is lunar.ts's own central difference
   on the series (good to about 1e-8 km/s). */
import type { State, Vec3 } from '../types';
import { Lunar } from '../core/lunar';
import { Moon } from '../core/moon-body';
import { anchoredTrack } from '../core/kepler-track';
import type { AnchoredTrack, KeplerSet, LunarApi, MoonBody } from './types';

export const lunar = Lunar as unknown as LunarApi;
export const moonBody = Moon as unknown as () => MoonBody;
export const makeAnchoredTrack = anchoredTrack as unknown as (body: MoonBody, sets: KeplerSet[], meta?: object) => AnchoredTrack;

/** JDE (TT) of a UTC instant, by lunar.ts's ΔT model. */
export const jdeOf = (ms: number): number => lunar.toJDE(lunar.jdFrom(ms));

/** The Moon's geocentric state at a UTC instant. */
export const moonAt = (ms: number): State => lunar.moonState(jdeOf(ms));

/** The Moon's geocentric position alone: the same arithmetic as moonState's position (one evaluation of the series, not
 *  three), for callers that want it many times (an integrator calls it at every stage). */
export function moonPos(ms: number): Vec3 {
  const jde = jdeOf(ms), T = lunar.centuries(jde);
  const m = lunar.moonEcliptic(T);
  return lunar.eclToEq(m.lon, m.lat, m.dist, lunar.meanObliquity(T));
}

export type MoonEphemeris = (ms: number) => State;
