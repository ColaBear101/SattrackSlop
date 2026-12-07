/* Where a plan's arcs are drawn, about the body the view is centred on (its root): Kerbal Space Program's convention, for any tree
   of bodies (sky.ts). Each arc is drawn about its own body, and the question is only where that body is put:
   - the root's own arcs are drawn as they are;
   - an arc about a body inside the root's tree (the Moon, when the view is about the Earth) has that body where it is: at the
     instant each point is passed (a crossing, drawn as flown), or, for a closed orbit about it that the craft does not leave on
     that arc, at one instant for a whole run of them: now, clamped to the run (so before the craft arrives the run meets the arc
     that brings it in, and after it leaves, the arc that takes it away);
   - an arc about a body outside the root's tree is chained: drawn with the root where it was at the instant the path last left the
     root's tree (or, before it first enters it, where it will be then), so the leg after the Earth's sphere starts where the
     departure drawn about the Earth ends, and a planet met on the way is where it will be when the craft gets there.
   Places are km, in ICRF, the solar sky's axes; an arc about a body reckoned in the mean equator of date (the Earth, the Moon) is
   turned into them by the precession at its own epoch (frames.ts). Pure: the scene asks it, and the tests hold it to the path's
   continuity at every crossing. */
import type { State, Vec3 } from '../types';
import type { Segment, Trajectory } from './patched';
import type { Sky } from './sky';
import { j2000ToModMatrix, rotate3T, type M3 } from './frames';
import { add, sub } from './vec';

/** How one arc is drawn: where its body's centre is (km, about the root, ICRF) when a point of it is passed at instant t, and the
 *  turn of its own axes into ICRF (null: none). `fixed` when that place is one instant's for every point of the arc. */
export interface Placing { at(t: number): Vec3; turn: M3 | null; fixed: boolean }

const ZERO: Vec3 = Object.freeze({ x: 0, y: 0, z: 0 });
const transpose = (m: M3): M3 => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];

/** the bodies from `id` up to the sky's root, `id` first */
export function lineOf<Id extends string>(sky: Sky<Id>, id: Id): Id[] {
  const out: Id[] = [];
  for (let b: Id | null = id; b !== null; b = sky.bodies[b].parent) out.push(b);
  return out;
}

/** A body's centre about an ancestor of it at an instant (km, ICRF): its place about its parent, and its parent's about its own, up
 *  to the ancestor; a place given in the mean equator of date is turned by the precession at `epoch`. */
export function placeAbout<Id extends string>(sky: Sky<Id>, id: Id, ancestor: Id, t: number, epoch: number): Vec3 {
  let p: Vec3 = ZERO;
  for (let b: Id = id; b !== ancestor;) {
    const parent = sky.bodies[b].parent;
    if (parent === null) throw new Error(`drawn: ${ancestor} is not above ${id}`);
    const s = sky.stateOf(b, t).r;
    p = add(p, sky.bodies[parent].frame === 'mod' ? rotate3T(j2000ToModMatrix(epoch), s) : s);
    b = parent;
  }
  return p;
}

/** A body's centre about the root (km, ICRF) at an instant: both about the lowest body above them both, and the difference. */
export function placeOf<Id extends string>(sky: Sky<Id>, id: Id, root: Id, t: number, epoch: number, rootAt = t): Vec3 {
  const mine = lineOf(sky, id), theirs = lineOf(sky, root);
  const meet = mine.find(b => theirs.includes(b))!;
  return sub(placeAbout(sky, id, meet, t, epoch), placeAbout(sky, root, meet, rootAt, epoch));
}

/** an arc about a body other than the root that is a closed orbit the craft does not leave on it (for its parent's sphere, or for a
 *  child's: a transfer out to the Moon is a crossing, drawn as flown, so it meets the arc about the Moon it hands over to) */
const closed = (g: Segment<string>): boolean => g.el.e < 1 && g.end !== 'soi-out' && g.end !== 'soi-in';

/** How each of a plan's arcs is drawn about `root` with the clock at `now` (see the head of this file). */
export function placings<Id extends string>(tr: Trajectory<Id>, root: Id, now: number): Placing[] {
  const sky = tr.sky, segs = tr.segments;
  const inside = (b: Id) => lineOf(sky, b).includes(root);
  /* the runs of closed orbits about one body (joined by nodes), each drawn about that body at one instant */
  const run: ({ t0: number; t1: number } | null)[] = segs.map(() => null);
  for (let i = 0; i < segs.length;) {
    const g = segs[i]!;
    if (g.body === root || !closed(g as Segment<string>)) { i++; continue; }
    let j = i;
    while (j + 1 < segs.length && segs[j + 1]!.body === g.body && closed(segs[j + 1] as Segment<string>)) j++;
    const span = { t0: g.t0, t1: segs[j]!.t1 };
    for (let k = i; k <= j; k++) run[k] = span;
    i = j + 1;
  }
  /* A run of consecutive arcs outside the root's tree is chained as one: drawn as flown about the lowest body above all of them
     and the root, and moved as a whole by the root's place there at one instant: the last the path was in the root's tree before
     the run, else the first it comes in after, else now. So the run is unbroken within (each of its crossings is drawn as flown) and
     meets the root's own arcs at either end. */
  /* a place given in the mean equator of date is turned at the epoch of the arc it is drawn for (its axes'), or, for an arc in ICRF,
     the plan's first */
  const first = segs.find(g => g.epoch !== null)?.epoch ?? segs[0]?.t0 ?? now;
  const chainOf: ({ above: Id; rootAt: Vec3 } | null)[] = segs.map(() => null);
  for (let i = 0; i < segs.length;) {
    if (inside(segs[i]!.body)) { i++; continue; }
    let j = i;
    while (j + 1 < segs.length && !inside(segs[j + 1]!.body)) j++;
    const lines = [root, ...segs.slice(i, j + 1).map(g => g.body)].map(b => lineOf(sky, b));
    const above = lines[0]!.find(b => lines.every(l => l.includes(b)))!;
    /* the root's own arc the run meets, and the instant: the one before it, else the one after, else none and now; the root's place
       there is one for the whole run, turned at that arc's epoch, so the run meets it */
    const edge = i > 0 ? segs[i - 1]! : j + 1 < segs.length ? segs[j + 1]! : null;
    const tau = i > 0 ? segs[i]!.t0 : edge ? edge.t0 : now;
    const rootAt = placeAbout(sky, root, above, tau, edge?.epoch ?? first);
    for (let k = i; k <= j; k++) chainOf[k] = { above, rootAt };
    i = j + 1;
  }
  return segs.map((g, i): Placing => {
    const b = g.body, epoch = g.epoch ?? first;
    const turn = g.epoch !== null && sky.bodies[b].frame === 'mod' ? transpose(j2000ToModMatrix(g.epoch)) : null;
    if (b === root) return { at: () => ZERO, turn, fixed: true };
    const r = run[i], c = chainOf[i];
    /* inside the root's tree, the body about the root at the instant itself; outside, about the run's body above, less the root's
       place for the run */
    const place = (T: number) => c ? sub(placeAbout(sky, b, c.above, T, epoch), c.rootAt) : placeOf(sky, b, root, T, epoch);
    if (r) { const p = place(Math.min(r.t1, Math.max(r.t0, now))); return { at: () => p, turn, fixed: true }; }
    return { at: place, turn, fixed: false };
  });
}

/** Where a point of an arc, at r about its body (its own axes) at instant t, is drawn about the root (km, ICRF). */
export function drawnAt(p: Placing, r: Vec3, t: number): Vec3 {
  const q = p.turn ? { x: p.turn[0] * r.x + p.turn[1] * r.y + p.turn[2] * r.z, y: p.turn[3] * r.x + p.turn[4] * r.y + p.turn[5] * r.z, z: p.turn[6] * r.x + p.turn[7] * r.y + p.turn[8] * r.z } : r;
  return add(p.at(t), q);
}

/** the state of a point of an arc as drawn (its velocity turned as its place is), for the scene's markers */
export function drawnState(p: Placing, s: State, t: number): State {
  const v = p.turn ? { x: p.turn[0] * s.v.x + p.turn[1] * s.v.y + p.turn[2] * s.v.z, y: p.turn[3] * s.v.x + p.turn[4] * s.v.y + p.turn[5] * s.v.z, z: p.turn[6] * s.v.x + p.turn[7] * s.v.y + p.turn[8] * s.v.z } : s.v;
  return { r: drawnAt(p, s.r, t), v };
}
