/* JPL's planetary ephemeris DE440 for the Sun and the planets, as the mission planner carries it: the Chebyshev records of
   de440s.bsp for the Sun and the barycentres of the nine planetary systems, ten years a file (data/de440/de440-YYYY.bin), with
   their layout in data/de440/index.json; baked once by verification/tools/bake-de440.js and held to its record,
   verification/fixtures/de440.json, by tests/mission/de440.test.ts. Each record is evaluated as the SPK type 2 it was: the
   position by Clenshaw's recurrence on its Chebyshev series in τ = (t − MID)/RADIUS, the velocity by the same on the derivative's
   series, over RADIUS. States are km and km/s about the solar system's barycentre, in ICRF, at ephemeris time: TDB seconds from
   J2000, taken equal to TT (they differ by at most 1.7 ms), which the planner's clock gives through lunar.ts's ΔT (etOf), so the
   planets and the Moon keep one clock. */
import type { State } from '../types';
import type { ChildSearch, IauPole } from './bodies';
import { jdeOf } from './ephem';

/** ET (TDB seconds from J2000, TT taken for TDB) of a UTC instant, by lunar.ts's ΔT */
export const etOf = (ms: number): number => (jdeOf(ms) - 2451545) * 86400;

/** The state at ET `et` of the Chebyshev record at `off` in `data`, `rsize` doubles long: MID and RADIUS (s), then the same number
 *  of coefficients each for x, y and z (km). */
export function chebState(data: Float64Array, off: number, rsize: number, et: number): State {
  const mid = data[off]!, radius = data[off + 1]!, n = (rsize - 2) / 3;
  const tau = (et - mid) / radius, t2 = 2 * tau;
  const p = [0, 0, 0], v = [0, 0, 0];
  for (let c = 0; c < 3; c++) {
    const at = off + 2 + c * n;
    /* Σ cₖ Tₖ(τ): bₖ = cₖ + 2τ·bₖ₊₁ − bₖ₊₂ from k = n − 1 down to 1, and the sum c₀ + τ·b₁ − b₂ */
    let b1 = 0, b2 = 0;
    for (let k = n - 1; k >= 1; k--) { const b0 = data[at + k]! + t2 * b1 - b2; b2 = b1; b1 = b0; }
    p[c] = data[at]! + tau * b1 - b2;
    /* its derivative, Σ k·cₖ Uₖ₋₁(τ): the same recurrence on dⱼ = (j + 1)·cⱼ₊₁, whose sum is its last b₀ */
    let u1 = 0, u2 = 0;
    for (let j = n - 2; j >= 0; j--) { const u0 = (j + 1) * data[at + j + 1]! + t2 * u1 - u2; u2 = u1; u1 = u0; }
    v[c] = u1 / radius;
  }
  return { r: { x: p[0]!, y: p[1]!, z: p[2]! }, v: { x: v[0]!, y: v[1]!, z: v[2]! } };
}

/** A body as the index gives it: its NAIF number (10 the Sun, 1 to 9 the planets' barycentres, 3 the Earth and the Moon's), the
 *  length of its records (s) and their size (doubles). */
export interface De440Body { target: number; intlen: number; rsize: number }

/** data/de440/index.json, as the bake writes it: each body's records and constants (GM, km³/s², the system's for a barycentre;
 *  radius, km; IAU pole; and, but for the Sun, the bounds its search rests on about the Sun and its mean distance, km), and each
 *  decade's file, size, SHA-256, ET span and runs. */
export interface De440Index {
  au: number;
  bodies: (De440Body & { name: string; gm: number; R: number; pole?: IauPole; search?: ChildSearch; a?: number })[];
  decades: { year: number; file: string; bytes: number; sha256: string; et0: number; et1: number; runs: Record<string, De440Run> }[];
}
/** Where a body's records are in one decade's file: the ET its first record starts at, how many, and how far in (doubles). */
export interface De440Run { init: number; n: number; offset: number }
/** One decade: the ET span its records cover, the file's numbers, and each body's run in it, by NAIF number. */
export interface De440Decade { year: number; et0: number; et1: number; data: Float64Array; runs: Readonly<Record<string, De440Run>> }

/** A body's state about the solar system's barycentre at ET `et`, from a decade's records, or null outside them. The record is the
 *  one whose span holds et (its start included; the last also its end), as SPICE picks one. */
export function bodyState(d: De440Decade, b: De440Body, et: number): State | null {
  const run = d.runs[b.target];
  if (!run || !(et >= run.init) || !(et <= run.init + run.n * b.intlen)) return null;
  const k = Math.min(run.n - 1, Math.floor((et - run.init) / b.intlen));
  return chebState(d.data, run.offset + k * b.rsize, b.rsize, et);
}
