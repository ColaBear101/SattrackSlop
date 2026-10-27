/* The two bodies the mission planner flies around, and the constants every one of its numbers comes from.

   One pair of gravitational parameters for the whole page: the DE440 values the lunar ephemeris already carries
   (public/moon/lunar.js, ported as src/lib/core/lunar.ts), so the Moon the planner flies to and the Moon it flies with
   are one model. The repository holds two other Earth values (WGS-84's 398600.4418 in core/body.ts and SGP4's WGS-72
   398600.8 in satellite.js); they are 1e-8 to 1e-6 apart, far below what patched conics can resolve, and an element
   set's starting state is taken from SGP4 as it is. tests/mission/bodies.test.ts holds this pair to lunar.ts's MU. */

/** km³/s², JPL DE440 (as public/moon/lunar.js). */
export const GM_EARTH = 398600.435507;
export const GM_MOON = 4902.800118;
/** km³/s², the IAU 2015 nominal solar mass parameter: only the Earth's sphere of influence uses it. */
export const GM_SUN = 132712440000;
/** km, the IAU 2012 astronomical unit. */
export const AU = 149597870.7;
/** km: the WGS-84 equatorial radius (the console's), and the IAU/NAIF lunar sphere (pck00011, as public/core/body.js). */
export const R_EARTH = 6378.137;
export const R_MOON = 1737.4;
/** km: the Moon's mean distance, which sets the size of its sphere of influence (public/moon.html's MEAN_R). */
export const A_MOON = 384400;
/** km above the surface: below this a trajectory has entered the atmosphere (the console's re-entry line). */
export const REENTRY_ALT = 120;
/** m/s², standard gravity: the g0 of the rocket equation, by definition (CGPM 1901). */
export const G0 = 9.80665;

/* Laplace's sphere of influence, r = a·(m/M)^(2/5): inside it a body's own gravity is the better centre to reckon from.
   For the Moon about the Earth it is about 66,200 km; for the Earth about the Sun about 924,600 km. Patched conics
   switch centre exactly there; the real switch is gradual, which is what the node suite's integration measures. */
export const SOI_MOON = A_MOON * Math.pow(GM_MOON / GM_EARTH, 0.4);
export const SOI_EARTH = AU * Math.pow(GM_EARTH / GM_SUN, 0.4);

export type BodyId = 'earth' | 'moon';

export interface MissionBody {
  id: BodyId;
  name: string;
  mu: number;
  /** surface radius, km */
  R: number;
  /** radius of the sphere of influence, km */
  soi: number;
  /** radius below which a trajectory ends: the re-entry line for the Earth, the surface for the Moon */
  floor: number;
}

export const EARTH: MissionBody = { id: 'earth', name: 'Earth', mu: GM_EARTH, R: R_EARTH, soi: SOI_EARTH, floor: R_EARTH + REENTRY_ALT };
export const MOON: MissionBody = { id: 'moon', name: 'Moon', mu: GM_MOON, R: R_MOON, soi: SOI_MOON, floor: R_MOON };
export const BODIES: Readonly<Record<BodyId, MissionBody>> = { earth: EARTH, moon: MOON };
