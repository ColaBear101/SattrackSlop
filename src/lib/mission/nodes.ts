/* Manoeuvre nodes as the planner's page edits them, worked out apart from the page:
     - KSP's six handles, and how holding one out changes a burn;
     - where on its arc a node may slide, and the instant at a point of an arc;
     - the quick nodes, placed on the first arc after the plan's last node that reaches their point;
     - the tank over the nodes the plan reaches, each burn centred on its node.
   The page's clicks and drags call these; the scene only says where the pointer is. */
import type { Vec3 } from '../types';
import { BODIES, type MissionBody } from './bodies';
import { nuAfter, timeBetween, type Elements } from './conic';
import { dvMag, type Dv } from './node';
import { buildTrajectory, type PatchOptions, type PlanNode, type Segment, type Start, type Trajectory } from './patched';
import { circularize, matchPlane, setOppositeApse, type Placed } from './target';
import { poleOf } from './frames';
import { ledger, type BurnEntry, type Craft } from './rocket';
import { cross, dot, norm, unit, wrapPi } from './vec';
import type { MoonEphemeris } from './ephem';

/* ---- the handles ---------------------------------------------------------------------------------------------------------- */

export type HandleId = 'prograde' | 'retrograde' | 'normal' | 'antinormal' | 'radialOut' | 'radialIn';
export interface Handle { id: HandleId; axis: keyof Dv; sign: 1 | -1 }
export const HANDLES: readonly Handle[] = [
  { id: 'prograde', axis: 'p', sign: 1 }, { id: 'retrograde', axis: 'p', sign: -1 },
  { id: 'normal', axis: 'n', sign: 1 }, { id: 'antinormal', axis: 'n', sign: -1 },
  { id: 'radialOut', axis: 'r', sign: 1 }, { id: 'radialIn', axis: 'r', sign: -1 }
];

/** pixels of pull inside which a handle does nothing: a hand at rest is not perfectly still */
export const DEAD_PX = 4;
/** the pull, beyond the dead zone, at which a handle changes its burn by RATE_AT m/s each second */
export const PULL_PX = 60;
export const RATE_AT = 100;
/** the fastest a handle changes a burn, m/s per second */
export const RATE_MAX = 2000;
/** fine mode's share of every rate */
export const FINE = 0.1;

/** How fast a handle held `px` pixels out along its own direction (negative: pulled back past the node) changes its
 *  component, m/s per second, signed as px is. Nothing inside the dead zone, then the square of the pull beyond it, as KSP's
 *  handles grow: a short pull trims a burn, a long one builds a big one, up to RATE_MAX. Fine mode is a tenth of it. */
export function handleRate(px: number, fine = false): number {
  const a = Math.abs(px) - DEAD_PX;
  if (!(a > 0)) return 0;
  const r = Math.min(RATE_MAX, RATE_AT * (a / PULL_PX) ** 2) * (fine ? FINE : 1);
  return px < 0 ? -r : r;
}

/** The burn after `dt` seconds of holding handle `h` out `px` pixels. */
export function dragStep(dv: Dv, h: Handle, px: number, dt: number, fine = false): Dv {
  return { ...dv, [h.axis]: dv[h.axis] + h.sign * handleRate(px, fine) * dt };
}

/* ---- where a node sits ---------------------------------------------------------------------------------------------------- */

/** The true anomaly of an arc at an instant on it. */
export const nuAt = (g: Segment, t: number): number => nuAfter(g.el, g.el.nu, (t - g.t0) / 1000);

/** The arc a node is burned on: the arc of the plan flown without it that holds its instant. A node dragged slides along this
 *  arc, between its ends (the node or event before it, the node or event after), so it never jumps onto another body's arc or
 *  past another node. Null when the plan without it does not reach that instant. */
export function patchOf(start: Start, nodes: readonly PlanNode[], index: number, opts: PatchOptions): Segment | null {
  const t = nodes[index]!.t;
  const tr = buildTrajectory(start, nodes.filter((_, i) => i !== index), opts);
  return tr.segments.find(g => t >= g.t0 && t <= g.t1) ?? null;
}

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

/** Where a node dragged to the point of true anomaly `nu` goes: on a closed arc, the pass within half a period of where it was,
 *  so a node dragged round and round goes on a revolution at a time; on an open arc, the one pass there is. Held inside the arc. */
export function timeOnPatch(g: Segment, nu: number, near: number): number {
  const el = g.el;
  if (el.e < 1) {
    let d = timeBetween(el, nuAt(g, near), nu);
    if (d > el.period / 2) d -= el.period;
    return clamp(near + d * 1000, g.t0, g.t1);
  }
  const d = timeBetween(el, el.nu, nu);
  if (Number.isFinite(d)) return clamp(g.t0 + d * 1000, g.t0, g.t1);
  return wrapPi(nu) < el.nu ? g.t0 : g.t1;
}

/** The first instant at or after `from` that an arc passes true anomaly `nu`, or null when it does not before its end: where a
 *  click on a drawn orbit puts a node (an orbit drawn once and flown many times is the next pass after the instant on screen). */
export function timeAtAnomaly(g: Segment, nu: number, from: number): number | null {
  const el = g.el, t = Math.max(from, g.t0);
  if (t > g.t1) return null;
  const d = timeBetween(el, nuAt(g, t), nu);
  if (!Number.isFinite(d)) return null;
  const at = t + d * 1000;
  return at <= g.t1 ? at : null;
}

/** The index of the first arc after the plan's last node (0 with no node): where a quick node or a transfer starts from. */
export function afterLastNode(tr: Trajectory): number {
  for (let i = tr.segments.length - 1; i >= 0; i--) if (tr.segments[i]!.end === 'node') return i + 1;
  return 0;
}

/* ---- the quick nodes ------------------------------------------------------------------------------------------------------ */

export type QuickKind = 'circularize-apo' | 'circularize-peri' | 'apo-to' | 'peri-to' | 'equator' | 'moon-plane';
export type QuickRefusal = 'none-ahead' | 'in-plane' | 'bad-height';

/** the normal of the plane a plane-matching quick node turns an arc onto, or null when the kind has none about that body */
function planeOf(kind: QuickKind, g: Segment, B: MissionBody<string>, moon: MoonEphemeris): Vec3 | null {
  if (kind === 'equator') return poleOf(B, g.t0);
  if (kind === 'moon-plane' && g.body === 'earth') { const m = moon(g.t0); return unit(cross(m.r, m.v)); }
  return null;
}

/** A quick node: worked out on the first arc after the plan's last node (on any arc, with no node) that reaches its point
 *  before it ends. The point is the next apoapsis or periapsis, or the next crossing of the plane to match: the body's own
 *  equator (the Earth's, or the Moon's about the Moon), or the Moon's orbit plane, about the Earth only. Heights are above
 *  the arc's body; the Moon's orbit plane is taken at the arc's start (it turns by about 10⁻⁶ rad in an hour). So a craft sent
 *  to the Moon by a burn at perigee is circularized at its periselene: the next perigee is a revolution on, past the Moon. */
export function quickNode(tr: Trajectory, kind: QuickKind, opts: { height?: number; moon: MoonEphemeris }):
  { node: PlanNode; arc: number } | { refused: QuickRefusal } {
  const h = opts.height;
  if ((kind === 'apo-to' || kind === 'peri-to') && !(h !== undefined && Number.isFinite(h) && h >= 0)) return { refused: 'bad-height' };
  const segs = tr.segments, from = afterLastNode(tr);
  for (let i = from; i < segs.length; i++) {
    const g = segs[i]!, B = tr.sky.bodies[g.body];
    let p: Placed | null = null;
    if (kind === 'circularize-apo' || kind === 'circularize-peri') p = circularize(g.s0, g.t0, B.mu, kind === 'circularize-apo' ? 'apo' : 'peri');
    else if (kind === 'apo-to' || kind === 'peri-to') p = setOppositeApse(g.s0, g.t0, B.mu, kind === 'apo-to' ? 'peri' : 'apo', B.R + h!);
    else {
      const n = planeOf(kind, g, B, opts.moon);
      if (!n) continue;
      const hh = unit(g.el.h);
      if (Math.atan2(norm(cross(hh, n)), dot(hh, n)) < 1e-9) return { refused: 'in-plane' };
      p = matchPlane(g.s0, g.t0, B.mu, n);
    }
    /* never at the very instant of the node before it: a burn at periapsis starts the new orbit at its own periapsis (a TLI
       does), and the next pass of that point is a period on */
    if (p && i === from && from > 0 && p.t - g.t0 < 1000 && g.el.e < 1) p = { ...p, t: p.t + g.el.period * 1000 };
    if (p && p.t >= g.t0 && p.t <= g.t1) return { node: { t: p.t, dv: p.dv }, arc: i };
  }
  return { refused: 'none-ahead' };
}

/* ---- the tank over the nodes ---------------------------------------------------------------------------------------------- */

export interface BurnRow {
  /** the node's index in the nodes as given */
  index: number;
  /** whether the plan reaches the node and burns it */
  applied: boolean;
  /** the tank's account of the burn (applied nodes only) */
  entry: BurnEntry | null;
  /** UTC ms the burn starts, centred on the node (applied nodes with an engine that pushes) */
  startT: number | null;
  /** the arc the burn is given on, and the arc it starts */
  before: Segment | null;
  after: Segment | null;
}

/** Every node's account: the tank is drawn on by the nodes the plan reaches, in the order it reaches them; a node before the
 *  plan's start or past its end is burned by nobody. A burn of s seconds starts s/2 before its node, as KSP times one. */
export function burnRows(c: Craft, nodes: readonly PlanNode[], tr: Trajectory | null): BurnRow[] {
  const rows: BurnRow[] = nodes.map((_, i) => ({ index: i, applied: false, entry: null, startT: null, before: null, after: null }));
  if (!tr) return rows;
  const order: number[] = [];
  tr.segments.forEach((g, k) => {
    if (g.end !== 'node' || g.node === null) return;
    const row = rows[g.node]!;
    row.applied = true; row.before = g; row.after = tr.segments[k + 1] ?? null;
    order.push(g.node);
  });
  const book = ledger(c, order.map(i => dvMag(nodes[i]!.dv)));
  order.forEach((i, k) => {
    const e = book[k]!, row = rows[i]!;
    row.entry = e;
    row.startT = Number.isFinite(e.seconds) ? nodes[i]!.t - e.seconds * 500 : null;
  });
  return rows;
}

/** The orbit an arc is on, as the panel reads it: heights above its body (B, the arc's body as its plan's sky has it), the
 *  inclination to that body's own equator (the Moon's about the Moon, as KSP gives it), the period. */
export function orbitSummary(g: Segment, B: MissionBody<string> = BODIES[g.body]): { body: Segment['body']; pe: number; ap: number; inc: number; period: number; open: boolean } {
  const el: Elements = g.el, R = B.R;
  const pole = poleOf(B, g.t0);
  const hh = unit(el.h);
  return {
    body: g.body, pe: el.rp - R, ap: el.e < 1 ? el.ra - R : Infinity,
    inc: Math.atan2(norm(cross(hh, pole)), dot(hh, pole)), period: el.period, open: !(el.e < 1)
  };
}
