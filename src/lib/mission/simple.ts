/* Simple mode's flat map, worked out apart from the page (src/mission/state/simple.svelte.ts shows it):
     - the plane the map lies in: the Moon's orbit about the Earth at the plan's start when the Moon is in the plan, so the craft and
       the Moon share one flat sheet; else the start orbit's own plane; else the Earth's equator. Its up on screen is the north pole
       as seen in that plane, and it is seen from the side its normal points to, so an orbit going round with the Moon goes
       anticlockwise;
     - an orbit of the reader's own turned into that plane: its inclination and node from the plane's normal, its size, shape and
       place on it kept;
     - how far an orbit's plane is tilted from the map's;
     - two of the Steps tab's steps, each after the plan's last burn as the quick nodes are: a round orbit at a height, in two burns
       (out or in to it, then round there), and down through the air, the low point put 50 km up.
   The map is a way of seeing the plan, not other physics: the Moon is the real one, and a plan flies the same seen either way. */
import type { State, Vec3 } from '../types';
import type { OwnOrbit } from './sources';
import type { MoonEphemeris } from './ephem';
import { buildTrajectory, type PatchOptions, type PlanNode, type Start, type Trajectory } from './patched';
import { afterLastNode, quickNode, type QuickRefusal } from './nodes';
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

/** an orbit tilted less than this from the map's plane is flat on it, radians (one degree): the steps to the Moon are offered from it,
 *  the turn into the plane is not */
export const FLAT_TILT = Math.PI / 180;

/** How far a plane (its angular momentum h, any length) is tilted from the map's (unit normal n), radians, 0 to π/2: an orbit in the
 *  map's plane going either way round is flat on it. */
export function tiltTo(h: Vec3, n: Vec3): number {
  return Math.atan2(norm(cross(h, n)), Math.abs(dot(h, n)));
}

/* ---- steps ------------------------------------------------------------------------------------------------------------------- */

/** why a step cannot be taken: a quick node's reasons, the orbit round at that height already, no air to come down through about
 *  the body the orbit goes round, the orbit coming down through it already */
export type StepRefusal = QuickRefusal | 'there' | 'no-air' | 'down-already';

/** The plan's orbit after its last burn (or its first, with none): the arc the steps work from, or null when the plan has none. */
export const stepArc = (tr: Trajectory): Trajectory['segments'][number] | null => tr.segments[afterLastNode(tr)] ?? null;

/** A round orbit `h` km above the body the plan's orbit after its last burn goes round, in two burns: when h is at or above the
 *  orbit's low point, at the next low point the high point is put at h, then at that high point the orbit is made round; below it,
 *  at the next high point the low point is put at h, then at that low point round. Each is a quick node, the second on the plan flown
 *  with the first. Refused when the orbit is round at h already (within a kilometre). */
export function roundOrbit(start: Start, nodes: readonly PlanNode[], opts: PatchOptions, h: number, moon: MoonEphemeris):
  { nodes: [PlanNode, PlanNode] } | { refused: StepRefusal } {
  if (!(Number.isFinite(h) && h >= 0)) return { refused: 'bad-height' };
  const tr = buildTrajectory(start, nodes, opts), g = stepArc(tr);
  if (!g) return { refused: 'none-ahead' };
  const R = tr.sky.bodies[g.body].R, hp = g.el.rp - R;
  if (g.el.e < 1 && Math.abs(hp - h) < 1 && Math.abs(g.el.ra - R - h) < 1) return { refused: 'there' };
  const up = h >= hp;
  const first = quickNode(tr, up ? 'apo-to' : 'peri-to', { height: h, moon });
  if ('refused' in first) return first;
  const second = quickNode(buildTrajectory(start, [...nodes, first.node], opts), up ? 'circularize-apo' : 'circularize-peri', { moon });
  if ('refused' in second) return second;
  return { nodes: [first.node, second.node] };
}

/** the low point a craft is sent down to, km: under the top of the Earth's air (120 km), so the plan ends coming down through it */
export const DOWN_ALT = 50;

/** Down through the air: at the next high point of the plan's orbit after its last burn, the low point put DOWN_ALT km above a body
 *  that has air (the Earth). Refused about a body with none, and for an orbit that comes down through it already. */
export function comeDown(tr: Trajectory, moon: MoonEphemeris): { node: PlanNode } | { refused: StepRefusal } {
  const g = stepArc(tr);
  if (!g) return { refused: 'none-ahead' };
  const B = tr.sky.bodies[g.body];
  if (B.floorKind !== 'atmosphere') return { refused: 'no-air' };
  if (g.el.rp < B.floor) return { refused: 'down-already' };
  const q = quickNode(tr, 'peri-to', { height: DOWN_ALT, moon });
  return 'refused' in q ? q : { node: q.node };
}
