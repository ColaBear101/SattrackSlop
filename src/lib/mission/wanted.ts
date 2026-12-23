/* Mode B, the orbit the reader wants, worked out apart from the page:
     - the orbit wanted is kept as heights above its body and angles to that body's own equator (the Earth's, or the Moon's about
       the Moon: a "polar" lunar orbit is polar to the Moon, as the readout's inclination is), and turned into the solver's
       TargetOrbit (radii, and angles in the planner's frame). The body is any planet or moon of the plan's sky (offered): each
       function takes the sky's bodies last, the Earth and the Moon's own unless it is given;
     - where its handles are, and the orbit a handle dragged to a point gives (the scene finds the point, where the pointer's ray
       meets that handle's plane);
     - the presets;
     - the transfers to it from the arc after the plan's last node, those whose burns all fall inside that arc, and the one
       chosen flown with the whole plan (the Moon's sphere, the atmosphere), to say whether it really ends there. */
import type { State, Vec3 } from '../types';
import { BODIES, type BodyId, type MissionBody } from './bodies';
import { elements, sample } from './conic';
import { propagate } from './uv';
import { applyDv } from './node';
import { buildTrajectory, type EndKind, type PatchOptions, type PlanNode, type Start, type Trajectory } from './patched';
import { afterLastNode } from './nodes';
import { poleOf } from './frames';
import { childrenIn } from './sky';
import { missOf, planTransfer, type Candidate, type TargetOrbit } from './transfer';
import { add, cross, dot, norm, scale, sub, unit, wrap2pi } from './vec';

const DEG = Math.PI / 180;

/** the bodies an orbit can be wanted about, and whose children are whose: a sky (sky.ts) is one */
export interface Around {
  bodies: Readonly<Record<string, MissionBody<string>>>;
  children: Readonly<Record<string, readonly MissionBody<string>[]>>;
}
const HOME: Around = { bodies: BODIES, children: childrenIn(BODIES) };
/** An orbit wanted is offered about a body whose equator is known: the planets and the moons. Not about the Sun or an asteroid, whose
 *  orbits are read against the ecliptic. */
export const offered = (B: Pick<MissionBody<string>, 'pole'>): boolean => B.pole !== 'ecliptic';

export interface Wanted {
  body: string;
  /** heights above the body, km (ha ≥ hp) */
  hp: number;
  ha: number;
  /** radians, to the body's own equator: the inclination, the ascending node, the argument of periapsis */
  i: number;
  raan: number;
  argp: number;
}

/* ---- the body's own frame --------------------------------------------------------------------------------------------- */

export interface Frame { x: Vec3; y: Vec3; z: Vec3 }
/** the planner's own axes */
const AXES: Frame = { x: { x: 1, y: 0, z: 0 }, y: { x: 0, y: 1, z: 0 }, z: { x: 0, y: 0, z: 1 } };

/** A body's own equatorial frame, as axes in the planner's frame. A body whose pole is the frame's z has the planner's axes (the
 *  Earth: the frame is its own mean equator of date); any other has its pole as z (poleOf: for the Moon, the IAU orientation at that
 *  instant) and, as x, the node of its equator on the Earth's (for a body whose arcs are in ICRF, the Earth's of J2000). */
export function bodyFrame(body: string, t: number, sky: Around = HOME): Frame {
  const B = sky.bodies[body]!;
  if (B.pole === 'frame') return AXES;
  const z = poleOf(B, t), x = unit(cross({ x: 0, y: 0, z: 1 }, z));
  return { x, y: cross(z, x), z };
}
const out = (F: Frame, v: Vec3): Vec3 => add(add(scale(F.x, v.x), scale(F.y, v.y)), scale(F.z, v.z));
const into = (F: Frame, v: Vec3): Vec3 => ({ x: dot(v, F.x), y: dot(v, F.y), z: dot(v, F.z) });

/** The highest an orbit wanted about a body may reach above it, km: inside nine tenths of the body's sphere, and short of where any
 *  of its children's spheres can come (each child's least distance less its sphere's radius), so a transfer there meets none. */
export function ceilingOf(B: MissionBody<string>, children: readonly MissionBody<string>[]): number {
  return Math.min(0.9 * B.soi, ...children.map(c => c.search!.nearest - c.soi)) - B.R;
}
/** About the Earth, short of where the Moon's sphere can come (the Moon is never nearer than 350,000 km, its sphere 66,183 km across
 *  that), so a transfer there meets no Moon; about the Moon, which has no child, inside nine tenths of its sphere. */
export const ceiling = (body: string, sky: Around = HOME): number => ceilingOf(sky.bodies[body]!, sky.children[body] ?? []);
/** the same bound, as the radius the solver may take a bi-elliptic apoapsis to */
export const rbMax = (body: string, sky: Around = HOME): number => sky.bodies[body]!.R + ceiling(body, sky);

/** how far under the top of a body's air a craft is brought down to, km: at the Earth, 50 km up */
const UNDER = 70;
/** The periapsis height "Bring it down" asks for, km: under the top of the air (120 km at the Earth, so 50 km up). About a giant,
 *  whose air is reckoned from the level its heights are counted from, it is under that level. */
export const downTo = (B: MissionBody<string>): number => Math.round(B.floor - B.R - UNDER);
/** the least height an orbit wanted's periapsis can be set to: the level heights are counted from, or under it about a giant */
export const lowest = (B: MissionBody<string>): number => B.floorKind === 'atmosphere' ? Math.min(0, downTo(B)) : 0;
/** The height of a low orbit about a body, km: 100 above the ground or the top of its air; about a giant, a twentieth of its radius,
 *  to the hundred. */
export const lowHeight = (B: MissionBody<string>): number => B.R > 20000 ? Math.round(B.R / 2000) * 100 : Math.round(B.floor - B.R) + 100;

/** the orbit in its body's frame: its size and shape, its normal, node and periapsis directions, the radius at a true anomaly */
function shape(w: Wanted, sky: Around) {
  const B = sky.bodies[w.body]!, rp = B.R + w.hp, ra = B.R + Math.max(w.hp, w.ha);
  const e = (ra - rp) / (ra + rp), p = rp * (1 + e);
  const ci = Math.cos(w.i), si = Math.sin(w.i), cO = Math.cos(w.raan), sO = Math.sin(w.raan);
  const node = { x: cO, y: sO, z: 0 };
  const h = { x: sO * si, y: -cO * si, z: ci };
  const W = cross(h, node);                                     // in the plane, 90° on from the node
  const cw = Math.cos(w.argp), sw = Math.sin(w.argp);
  const P = add(scale(node, cw), scale(W, sw)), Q = cross(h, P);
  return { rp, ra, e, p, node, h, W, P, Q, r: (nu: number) => p / (1 + e * Math.cos(nu)) };
}

/** The solver's target: the radii, and the angles in the planner's frame (for the Moon, turned out of its own frame). */
export function targetOf(w: Wanted, t: number, sky: Around = HOME): TargetOrbit {
  const s = shape(w, sky), F = bodyFrame(w.body, t, sky);
  const el = elements({ r: out(F, scale(s.P, s.rp)), v: out(F, scale(s.Q, Math.sqrt((1 + s.e) / s.rp))) }, 1);
  return { rp: s.rp, ra: s.ra, i: el.i, raan: el.raan, argp: el.argp };
}

/** The orbit a state is on, as a wanted orbit about its body (an open one as the circle at its periapsis): where the ghost starts. */
export function wantedOf(s: State, body: string, t: number, sky: Around = HOME): Wanted {
  const B = sky.bodies[body]!, F = bodyFrame(body, t, sky);
  const el = elements({ r: into(F, s.r), v: into(F, s.v) }, B.mu);
  const hp = el.rp - B.R;
  return { body, hp, ha: el.e < 1 ? el.ra - B.R : hp, i: el.i, raan: el.raan, argp: el.e < 1 ? el.argp : 0 };
}

/* ---- the handles --------------------------------------------------------------------------------------------------------- */

export type TargetHandle = 'pe' | 'ap' | 'an' | 'tilt';

export interface TargetGeometry {
  /** where the handles are: km from the body's centre, planner frame */
  pe: Vec3; ap: Vec3; an: Vec3; tilt: Vec3;
  /** the plane each handle moves in, by its normal (all through the body's centre): Pe and Ap in the orbit's plane, the node in
   *  the body's equator, the tilt point round the node line */
  normal: Record<TargetHandle, Vec3>;
  /** the ellipse, for drawing */
  points: Vec3[];
}

/** Where the handles are: Pe and Ap at the apsides, the ascending node on the body's equator, the tilt point at the orbit's highest
 *  above that equator (90° on from the node, where the inclination shows as height). A circle has no apsides: its Pe and Ap
 *  handles are drawn 45° on from the node and opposite, so they lie apart from the node's and the tilt's (the convention that puts a
 *  circle's periapsis at its node would lay Pe on the node's ring); the first drag of Pe gives the circle the apse line it is
 *  dragged to. */
export function geometry(w: Wanted, t: number, n = 256, sky: Around = HOME): TargetGeometry {
  const s = shape(w, sky), F = bodyFrame(w.body, t, sky);
  const at = (nu: number): Vec3 => scale(add(scale(s.P, Math.cos(nu)), scale(s.Q, Math.sin(nu))), s.r(nu));
  const points: Vec3[] = [];
  for (let k = 0; k < n; k++) points.push(out(F, at(2 * Math.PI * k / n)));
  const orbit = out(F, s.h);
  const apse = s.e > 0 ? 0 : Math.PI / 4;
  return {
    pe: out(F, at(apse)), ap: out(F, at(apse + Math.PI)), an: out(F, at(-w.argp)), tilt: out(F, at(Math.PI / 2 - w.argp)),
    normal: { pe: orbit, ap: orbit, an: F.z, tilt: out(F, s.node) },
    points
  };
}

/** The wanted orbit with one handle dragged to the point q (km from the body's centre, planner frame; the scene puts q where the
 *  pointer's ray meets that handle's plane).
 *  - Pe: anywhere in the orbit's plane. Its distance is the periapsis (held between the surface and the apoapsis), its direction
 *    the apse line.
 *  - Ap: along the apse line, held between the periapsis and the ceiling.
 *  - The node: round the body's equator.
 *  - The tilt point: round the node line; its angle above the equator is the inclination (retrograde past 90°).
 *  `snap` rounds heights to 10 km and angles to 1°. */
export function dragTo(w: Wanted, h: TargetHandle, q: Vec3, t: number, snap = false, sky: Around = HOME): Wanted {
  const s = shape(w, sky), qb = into(bodyFrame(w.body, t, sky), q), B = sky.bodies[w.body]!, R = B.R;
  const H = (x: number) => snap ? Math.round(x / 10) * 10 : x, A = (x: number) => snap ? Math.round(x / DEG) * DEG : x;
  if (h === 'pe') {
    const qp = sub(qb, scale(s.h, dot(qb, s.h)));
    return { ...w, hp: Math.min(w.ha, Math.max(lowest(B), H(norm(qp) - R))), argp: wrap2pi(A(Math.atan2(dot(qp, s.W), dot(qp, s.node)))) };
  }
  if (h === 'ap') {
    /* a circle's Ap is drawn 45° on from the opposite of its node (geometry): dragged out, the ellipse takes its apse line there */
    const circle = !(s.e > 0), P = circle ? unit(add(scale(s.P, Math.SQRT1_2), scale(s.Q, Math.SQRT1_2))) : s.P;
    const ha = Math.max(w.hp, Math.min(ceiling(w.body, sky), H(-dot(qb, P) - R)));
    return { ...w, ha, argp: circle && ha > w.hp ? wrap2pi(w.argp + Math.PI / 4) : w.argp };
  }
  if (h === 'an') return { ...w, raan: wrap2pi(A(Math.atan2(qb.y, qb.x))) };
  const m = { x: -s.node.y, y: s.node.x, z: 0 };                // the pole crossed with the node: in the equator, 90° on
  return { ...w, i: Math.min(Math.PI, Math.max(0, A(Math.atan2(qb.z, dot(qb, m))))) };
}

/* ---- presets --------------------------------------------------------------------------------------------------------------- */

export type PresetId = 'geo' | 'gto' | 'molniya' | 'sso' | 'deorbit' | 'graveyard' | 'lunar-polar' | 'lunar-equatorial' | 'low-polar' | 'low-equatorial';
/** about a body: a sky's Earth and Moon have their own; any other a low circle over its poles and one over its equator, and coming
 *  down through its air where it has some. None is stationary: the planner holds no body's turning but the Earth's. */
export const presetsFor = (B: MissionBody<string>): readonly PresetId[] =>
  B.id === 'earth' || B.id === 'moon' ? PRESETS_FOR[B.id] : !offered(B) ? [] : B.floorKind === 'atmosphere' ? ['low-polar', 'low-equatorial', 'deorbit'] : ['low-polar', 'low-equatorial'];
export const PRESETS_FOR: Record<BodyId, readonly PresetId[]> = {
  earth: ['geo', 'gto', 'molniya', 'sso', 'deorbit', 'graveyard'],
  moon: ['lunar-polar', 'lunar-equatorial']
};
/** geostationary height, km, and the graveyard's height 300 km above it */
export const GEO_H = 35786, GRAVEYARD_H = GEO_H + 300;

/** A preset, from the orbit the craft is on (`from`), whose plane it keeps where the preset does not set one; null when the preset
 *  is not about from's body.
 *  - GEO is 35,786 km over the equator, and the graveyard 300 km above it.
 *  - GTO keeps the craft's periapsis and lifts the apoapsis to GEO's height in the craft's plane: one burn at periapsis.
 *  - Molniya is 540 × 39,900 km at the critical 63.4°, its apoapsis over the north (ω 270°).
 *  - A sun-synchronous circle is at the craft's mean height, at the inclination given (`sso`, which the console's planner finds
 *    with SGP4's own node rate).
 *  - "Bring it down" lowers the periapsis under the craft's apoapsis to 50 km (downTo, about another body with air): a de-orbit.
 *  - About the Moon: 100 km circles, polar and equatorial to the lunar equator; about any other body, low ones (lowHeight). */
export function preset(id: PresetId, from: Wanted, sso?: { h: number; i: number } | null, sky: Around = HOME): Wanted | null {
  const earth = from.body === 'earth', moon = from.body === 'moon', B = sky.bodies[from.body]!;
  const low = (i: number, raan: number): Wanted => { const h = Math.min(lowHeight(B), ceiling(from.body, sky)); return { body: from.body, hp: h, ha: h, i, raan, argp: 0 }; };
  switch (id) {
    case 'geo': return earth ? { body: 'earth', hp: GEO_H, ha: GEO_H, i: 0, raan: 0, argp: 0 } : null;
    case 'graveyard': return earth ? { body: 'earth', hp: GRAVEYARD_H, ha: GRAVEYARD_H, i: 0, raan: 0, argp: 0 } : null;
    case 'gto': return earth && from.hp < GEO_H ? { ...from, ha: GEO_H } : null;
    case 'molniya': return earth ? { body: 'earth', hp: 540, ha: 39900, i: 63.4 * DEG, raan: from.raan, argp: 270 * DEG } : null;
    case 'sso': return earth && sso ? { body: 'earth', hp: sso.h, ha: sso.h, i: sso.i, raan: from.raan, argp: 0 } : null;
    case 'deorbit': return B.floorKind === 'atmosphere' && from.ha > downTo(B) ? { ...from, hp: downTo(B) } : null;
    case 'low-polar': return earth || moon || !offered(B) ? null : low(90 * DEG, from.raan);
    case 'low-equatorial': return earth || moon || !offered(B) ? null : low(0, 0);
    case 'lunar-polar': return moon ? { body: 'moon', hp: 100, ha: 100, i: 90 * DEG, raan: from.raan, argp: 0 } : null;
    case 'lunar-equatorial': return moon ? { body: 'moon', hp: 100, ha: 100, i: 0, raan: 0, argp: 0 } : null;
  }
}

/* ---- the transfer to it ------------------------------------------------------------------------------------------------------ */

export interface Toward {
  /** the arc the transfer leaves from: the first after the plan's last node */
  arc: number;
  t0: number;
  t1: number;
  target: TargetOrbit;
  /** every candidate that arrives (flown two-body by the solver), cheapest first, with whether its burns all fall inside the arc it
   *  leaves from (a burn past the arc's end, a re-entry or the end of the plan, is never given) */
  candidates: { c: Candidate; fits: boolean }[];
}

/** The transfers from the arc after the plan's last node to the wanted orbit. Null when the plan has no arc there, or that arc is
 *  about another body: a trip between the Earth and the Moon is not an orbit transfer about one body. */
export function toward(tr: Trajectory, w: Wanted): Toward | null {
  const arc = afterLastNode(tr), g = tr.segments[arc];
  if (!g || g.body !== w.body) return null;
  const sky = tr.sky as unknown as Around, target = targetOf(w, g.t0, sky);
  const res = planTransfer(g.s0, g.t0, sky.bodies[g.body]!.mu, target, rbMax(g.body, sky));
  return {
    arc, t0: g.t0, t1: g.t1, target,
    candidates: res.candidates.map(c => ({ c, fits: c.burns.every(b => b.t >= g.t0 && b.t <= g.t1) }))
  };
}

/** The transfer's own path, for drawing: each leg from one burn to the next, flown two-body as the solver flies its candidates (km
 *  from the body's centre, `n` points a leg, evenly in true anomaly, so a long ellipse is as smooth at its periapsis as at its
 *  apoapsis), and where each burn is given. A transfer of one burn has no leg: the orbit wanted is its whole result. */
export function transferPath(s0: State, t0: number, mu: number, c: Candidate, n = 160): { legs: Vec3[][]; burns: Vec3[] } {
  const legs: Vec3[][] = [], burns: Vec3[] = [];
  let s = s0, t = t0;
  for (let k = 0; k < c.burns.length; k++) {
    const b = c.burns[k]!;
    s = propagate(s, (b.t - t) / 1000, mu)!;
    t = b.t;
    burns.push({ ...s.r });
    s = applyDv(s, b.dv);
    const next = c.burns[k + 1];
    if (!next) continue;
    const el = elements(s, mu), at = elements(propagate(s, (next.t - t) / 1000, mu)!, mu);
    let nu1 = at.nu;
    if (el.e < 1) while (nu1 < el.nu) nu1 += 2 * Math.PI;
    legs.push(sample(el, el.nu, nu1, n));
  }
  return { legs, burns };
}

export interface Flown {
  /** every burn was given, and the arc after the last is on the wanted orbit */
  reached: boolean;
  /** every one of the candidate's burns was given (none fell past the plan's end) */
  allBurned: boolean;
  /** how the plan ends after it: an orbit reached and then a re-entry is a de-orbit */
  ended: EndKind;
  /** the body the plan's last arc is about: where it ends so */
  about: string;
  miss: Candidate['miss'] | null;
}

/** The plan with a candidate's burns added, flown as patched conics (the Moon's sphere, the atmosphere): whether the arc after its
 *  last burn is about the target's body and on the wanted orbit, held as the solver holds its own candidates (within 1 km in the
 *  apsides and a hundredth of a degree in the plane and apse line). What the plan does after that is `ended`'s to say. */
export function flyToward(start: Start, nodes: readonly PlanNode[], c: Candidate, t: Toward, body: string, opts: PatchOptions): Flown {
  const tr = buildTrajectory(start, [...nodes, ...c.burns.map(b => ({ t: b.t, dv: { ...b.dv } }))], opts);
  const burned = new Set(tr.segments.filter(g => g.end === 'node' && g.node !== null).map(g => g.node!));
  const allBurned = c.burns.every((_, k) => burned.has(nodes.length + k));
  /* the arc after the one the last burn ends, not the first arc that starts at its instant: a burn at the plan's start ends an arc
     of no length there, which starts at that instant too and is the orbit before the burn */
  const ends = tr.segments.findIndex(g => g.end === 'node' && g.node === nodes.length + c.burns.length - 1);
  const last = c.burns.length ? (ends >= 0 ? tr.segments[ends + 1] : undefined) : tr.segments[t.arc];
  const about = tr.segments[tr.segments.length - 1]?.body ?? start.body;
  if (!last || last.body !== body) return { reached: false, allBurned, ended: tr.ended, about, miss: null };
  const miss = missOf(last.s0, tr.sky.bodies[last.body].mu, t.target);
  const on = miss.rp < 1 && miss.ra < 1 && miss.plane < 1.75e-4 && miss.apse < 1.75e-4;
  return { reached: allBurned && on, allBurned, ended: tr.ended, about, miss };
}
