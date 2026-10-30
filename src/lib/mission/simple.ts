/* Simple mode's flat map, worked out apart from the page (src/mission/state/simple.svelte.ts shows it):
     - the plane the map lies in: the Moon's orbit about the Earth at the plan's start when the Moon is in the plan, so the craft and
       the Moon share one flat sheet; else the start orbit's own plane; else the Earth's equator. Its up on screen is the north pole
       as seen in that plane, and it is seen from the side its normal points to, so an orbit going round with the Moon goes
       anticlockwise;
     - an orbit of the reader's own turned into that plane: its inclination and node from the plane's normal, its size, shape and
       place on it kept;
     - how far an orbit's plane is tilted from the map's.
   The map is a way of seeing the plan, not other physics: the Moon is the real one, and a plan flies the same seen either way. */
import type { State, Vec3 } from '../types';
import type { OwnOrbit } from './sources';
import type { MoonEphemeris } from './ephem';
import { cross, dot, norm, scale, sub, unit } from './vec';

export interface MapPlane {
  /** the map's normal (unit, the planner's frame): the side it is seen from */
  n: Vec3;
  /** the map's up on screen (unit, in the plane) */
  up: Vec3;
  /** what the plane is: the Moon's orbit, the craft's own orbit at the start, or the Earth's equator */
  of: 'moon' | 'craft' | 'equator';
}

const Z: Vec3 = { x: 0, y: 0, z: 1 }, Y: Vec3 = { x: 0, y: 1, z: 0 };
const DEG = 180 / Math.PI;

/** The north pole as seen in a plane of unit normal n: the pole's part in the plane; in the equator's plane, which holds none of it,
 *  the frame's +y (so the equinox is to the right). */
export function upIn(n: Vec3): Vec3 {
  const p = sub(Z, scale(n, dot(Z, n)));
  return norm(p) > 1e-9 ? unit(p) : unit(sub(Y, scale(n, dot(Y, n))));
}

/** The plane the map lies in at instant t (UTC ms): the Moon's orbit plane then (its r × v), when `moon` is given (the Moon is in the
 *  plan); else the plane of the craft's start (`start`, about whichever body it starts at); else, for a start with no plane (a fall
 *  straight down) or none at all, the equator. */
export function mapPlane(t: number, start: State | null, moon: MoonEphemeris | null): MapPlane {
  if (moon) {
    const m = moon(t), n = unit(cross(m.r, m.v));
    return { n, up: upIn(n), of: 'moon' };
  }
  if (start) {
    const h = cross(start.r, start.v);
    if (norm(h) > 1e-12 * norm(start.r) * norm(start.v)) { const n = unit(h); return { n, up: upIn(n), of: 'craft' }; }
  }
  return { n: Z, up: upIn(Z), of: 'equator' };
}

/** An orbit of the reader's own turned into the plane of unit normal n: the inclination and the ascending node that give an orbit
 *  that normal (h = (sin Ω sin i, −cos Ω sin i, cos i), as stateFromElements builds it), in degrees, the node in [0, 360); its
 *  heights, its argument of periapsis and where the craft is on it kept. A plane with no node (the equator's) keeps the orbit's own. */
export function alignOwn(o: OwnOrbit, n: Vec3): OwnOrbit {
  const s = Math.hypot(n.x, n.y);
  const i = Math.atan2(s, n.z) * DEG;
  if (!(s > 1e-12)) return { ...o, i };
  let raan = Math.atan2(n.x, -n.y) * DEG;
  if (raan < 0) raan += 360;
  if (raan >= 360) raan -= 360;
  return { ...o, i, raan };
}

/** How far a plane (its angular momentum h, any length) is tilted from the map's (unit normal n), radians, 0 to π/2: an orbit in the
 *  map's plane going either way round is flat on it. */
export function tiltTo(h: Vec3, n: Vec3): number {
  return Math.atan2(norm(cross(h, n)), Math.abs(dot(h, n)));
}
