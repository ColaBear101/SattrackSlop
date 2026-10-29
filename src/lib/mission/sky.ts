/* The bodies a plan is flown among, as a tree. Each body but the root sits in its parent's sphere of influence, and the arcs
   about the parent search for its sphere (patched.ts). A craft about a body is handed to a child where it enters the child's
   sphere, and back to the parent where it leaves the body's own; leaving the root's, it escapes. Patched conics need nothing else
   of a sky: who is whose child, where each child is about its parent at an instant, and the bounds its search rests on
   (bodies.ts, ChildSearch).

   The Earth and its Moon are such a tree, rooted at the Earth. It is the sky of a plan that names none, so every plan the planner
   flew before it had a tree flies exactly as it did: the same searches, in the same order, on the same numbers. */
import type { State } from '../types';
import { BODIES, type BodyId, type MissionBody } from './bodies';
import type { MoonEphemeris } from './ephem';

export interface Sky<Id extends string = BodyId> {
  /** every body, by id */
  bodies: Readonly<Record<Id, MissionBody<Id>>>;
  root: Id;
  /** each body's children, in the order of `bodies`: the order the arcs about it search them in */
  children: Readonly<Record<Id, readonly MissionBody<Id>[]>>;
  /** a body's state about its parent, in its parent's axes (km and km/s), at a UTC instant; never asked of the root */
  stateOf(id: Id, ms: number): State;
  /** the UTC instants (ms) stateOf can be asked for, when its ephemeris covers a span only (the planets' decades loaded); none for
   *  the Earth and its Moon, whose series has no end */
  span?: { from: number; to: number };
}

/** Each body's children (the bodies naming it as their parent and patched, so searched for), in the order of `bodies`: a sky's tree
 *  without its ephemeris. */
export function childrenIn<Id extends string>(bodies: Readonly<Record<Id, MissionBody<Id>>>): Record<Id, MissionBody<Id>[]> {
  const ids = Object.keys(bodies) as Id[];
  const children = {} as Record<Id, MissionBody<Id>[]>;
  for (const id of ids) children[id] = [];
  for (const id of ids) { const p = bodies[id].parent; if (p !== null && children[p] && bodies[id].patched !== false) children[p].push(bodies[id]); }
  return children;
}

/** A sky from its bodies, its root and where each body is about its parent. Checked: the root has no parent, every other body's
 *  parent is in the sky and its search bounds are given, no body in ICRF sits inside one in the mean equator of date, and no body
 *  is its own ancestor. */
export function makeSky<Id extends string>(bodies: Readonly<Record<Id, MissionBody<Id>>>, root: Id,
  stateOf: (id: Id, ms: number) => State, span?: { from: number; to: number }): Sky<Id> {
  const ids = Object.keys(bodies) as Id[];
  if (!ids.includes(root)) throw new Error(`sky: the root ${root} is not one of its bodies`);
  for (const id of ids) {
    const b = bodies[id];
    if (b.id !== id) throw new Error(`sky: the body kept as ${id} is ${b.id}`);
    if (id === root) {
      if (b.parent !== null) throw new Error(`sky: the root ${id} has a parent`);
      continue;
    }
    if (b.parent === null || !ids.includes(b.parent)) throw new Error(`sky: ${id}'s parent ${b.parent} is not in the sky`);
    if (!b.search && b.patched !== false) throw new Error(`sky: ${id} has no search bounds, so its parent's arcs cannot look for it`);
    if (b.frame === 'icrf' && bodies[b.parent].frame === 'mod') throw new Error(`sky: ${id}, in ICRF, sits inside ${b.parent}, in the mean equator of date`);
  }
  const children = childrenIn(bodies);
  for (const id of ids) {
    let up: Id | null = id;
    for (let k = 0; up !== null && up !== root; k++) {
      if (k > ids.length) throw new Error(`sky: ${id} is its own ancestor`);
      up = bodies[up].parent;
    }
  }
  if (span && !(span.from < span.to)) throw new Error(`sky: its span ends before it begins`);
  return span ? { bodies, root, children, stateOf, span } : { bodies, root, children, stateOf };
}

/** The Earth alone, its Moon left out (the page's check marks): two-body about the Earth, out to its sphere. */
export function earthAloneSky(): Sky<string> {
  return makeSky<string>({ earth: BODIES.earth as MissionBody<string> }, 'earth', id => { throw new Error(`sky: ${id} is not in the Earth's sky alone`); });
}

/** The Earth and its Moon, the Moon from `moon` (geocentric, in the planner's frame). */
export function earthMoonSky(moon: MoonEphemeris): Sky<BodyId> {
  return makeSky(BODIES, 'earth', (id, ms) => {
    if (id !== 'moon') throw new Error(`sky: ${id} has no parent in the Earth's sky`);
    return moon(ms);
  });
}
