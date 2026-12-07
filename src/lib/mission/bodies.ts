/* The two bodies the mission planner flies around, the constants every one of its numbers comes from, and the record each body
   of a sky (sky.ts) is.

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

/** How the arcs about a body's parent search for the body's sphere (patched.ts, searchChild): bounds on where the body can be
 *  and how it moves about its parent, each holding at every instant a plan can fly. The search's safe step rests on them, so a
 *  bound too tight lets it step over an entry. */
export interface ChildSearch {
  /** km from the parent's centre: the body is never nearer than `nearest`, nor farther than `farthest` (Infinity: no bound), so an
   *  arc whose radii stay below nearest less the sphere's radius, or above farthest plus it, cannot meet the sphere and is not searched */
  nearest: number;
  farthest: number;
  /** the body's speed about its parent never reaches `vmax`, km/s, nor its acceleration `acc`, km/s² */
  vmax: number;
  acc: number;
  /** s, the search's least step: at most a tenth of the time the sphere's diameter takes to pass at the craft's speed, so nothing
   *  passes through the sphere within one */
  minStep: number;
  /** km: how far inside the sphere a start on its edge on the way out may be put by rounding and still be on its edge */
  edge: number;
}

/** A body's pole as the IAU gives it (NAIF's pck00011, as verification/tools/bake-de440.js reads it): the right ascension and
 *  declination of its north pole in ICRF, degrees, as quadratics in Julian centuries from J2000, plus periodic terms in its
 *  planet system's angles (each a polynomial in the same centuries, degrees): ra + Σ raSin[i]·sin θᵢ, dec + Σ decCos[i]·cos θᵢ.
 *  spin is −1 for a body that turns backwards (its prime meridian's rate negative: Venus, Uranus), whose spin pole is the
 *  opposite of the IAU's north. */
export interface IauPole {
  ra: readonly [number, number, number];
  dec: readonly [number, number, number];
  angles: readonly (readonly number[])[];
  raSin: readonly number[];
  decCos: readonly number[];
  spin: 1 | -1;
}

/** Where a body's pole points (frames.ts, poleOf): the z of the axes its arcs are reckoned in ('frame', the Earth's: the planner's
 *  frame is the Earth's own mean equator of date), the Moon's IAU orientation ('moon'), a planet's IAU pole ({ iau }), or the pole
 *  of the ecliptic of J2000 ('ecliptic', the Sun's: orbits about it are read against the ecliptic, as JPL gives small bodies'
 *  elements). The pole is the one the body spins about by the right hand, so an orbit's inclination to its equator is under 90°
 *  when the orbit goes round the way the body turns. */
export type PoleModel = 'frame' | 'moon' | 'ecliptic' | { iau: IauPole };

/** The axes a body's arcs are reckoned in (and its children's places about it given in). 'mod': the Earth's mean equator and equinox
 *  of date, the frame the planner has always had, held as inertial at an epoch (the plan's start, or the instant the craft came in
 *  from a body in ICRF); the Earth and the Moon. 'icrf': the International Celestial Reference Frame, DE440's; every other body. At
 *  the edge between the two the craft's state is turned by the precession at that epoch (frames.ts, j2000ToMod). A body in ICRF
 *  never sits inside one in 'mod'. */
export type FrameModel = 'mod' | 'icrf';

export interface MissionBody<Id extends string = BodyId> {
  id: Id;
  name: string;
  /** its spin axis: the equator its orbits' inclinations and the orbit wanted's angles are reckoned from */
  pole: PoleModel;
  /** the axes its arcs are reckoned in */
  frame: FrameModel;
  /** the body in whose sphere this one's sits, or null for the root of its sky: an arc leaving the root's sphere escapes */
  parent: Id | null;
  mu: number;
  /** surface radius, km */
  R: number;
  /** radius of the sphere of influence, km */
  soi: number;
  /** radius below which a trajectory ends: the re-entry line for the Earth, the surface for the Moon */
  floor: number;
  /** what the floor is: the top of an atmosphere (an arc down to it re-enters) or the ground (an arc down to it hits) */
  floorKind: 'atmosphere' | 'surface';
  /** how its parent's arcs search for its sphere: every body but its sky's root has one, but one not patched */
  search?: ChildSearch;
  /** false for a body placed and drawn but never patched: its sphere is under twice its radius (Phobos, Deimos, Enceladus,
   *  Miranda), so its pull is nowhere the craft's own; its parent's arcs do not look for it */
  patched?: false;
}

/** the Moon is never nearer than this (its least perigee is about 356,400 km), so an orbit whose apoapsis stays below it
 *  less the sphere's radius cannot meet the sphere and is not searched */
export const MOON_NEAREST = 350000;
/* How the Earth's arcs search for the Moon's sphere: the bounds the search had before the planner had a tree, as they were. No
   farthest bound (the Moon's greatest apogee is about 406,700 km): one would leave unsearched the arcs that stay beyond it, whose
   closest approach to the Moon the planner reports. */
const MOON_SEARCH: ChildSearch = {
  nearest: MOON_NEAREST,
  farthest: Infinity,
  /** the Moon's speed about the Earth never reaches this, km/s, nor its acceleration this, km/s² (μE/356,000²) */
  vmax: 1.2,
  acc: 3.3e-6,
  /** the sphere is 132,000 km across, so nothing passes through it this fast */
  minStep: 30,
  /** a metre: the change of centre and the radius solved on the arc leave under a millimetre */
  edge: 1e-3
};

export const EARTH: MissionBody = { id: 'earth', name: 'Earth', pole: 'frame', frame: 'mod', parent: null, mu: GM_EARTH, R: R_EARTH, soi: SOI_EARTH, floor: R_EARTH + REENTRY_ALT, floorKind: 'atmosphere' };
export const MOON: MissionBody = { id: 'moon', name: 'Moon', pole: 'moon', frame: 'mod', parent: 'earth', mu: GM_MOON, R: R_MOON, soi: SOI_MOON, floor: R_MOON, floorKind: 'surface', search: MOON_SEARCH };
export const BODIES: Readonly<Record<BodyId, MissionBody>> = { earth: EARTH, moon: MOON };
