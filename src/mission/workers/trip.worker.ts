/* The trip tools' heavy work, off the page's thread: a porkchop (thousands of Lambert solutions) and an aiming (tens or hundreds of
   flights of the whole plan). Everything comes as data, the planets' decades of DE440 among them: the worker builds the same sky
   about the Sun on them that the page flies plans in, so a burn it aims flies on the page as it did here. And the check of a plan
   with every body's pull (fullpull.ts), seconds of integration. Each ask is answered with its id. */
import { porkchop, transferPorkchop } from '../../lib/mission/porkchop';
import { aimAt } from '../../lib/mission/target';
import { freeReturn, type FreeReturn, type FreeRefusal } from '../../lib/mission/freereturn';
import { propagate } from '../../lib/mission/uv';
import { moonAt } from '../../lib/mission/ephem';
import { solarSky } from '../../lib/mission/solar';
import { earthAloneSky, earthMoonSky } from '../../lib/mission/sky';
import { flyFull, type FullFlight } from '../../lib/mission/fullpull';
import type { MoonEphemeris } from '../../lib/mission/ephem';
import type { De440Decade, De440Index } from '../../lib/mission/de440';
import type { MoonRecord } from '../../lib/mission/moons';
import type { SmallBody } from '../../lib/mission/small';
import type { Sky } from '../../lib/mission/sky';
import type { PatchOptions, PlanNode, Start } from '../../lib/mission/patched';
import type { State } from '../../lib/types';

/** the planets' decades a sky is built on, the catalogue's moons, the small body picked, and a key naming them (the worker keeps the
 *  last sky it built) */
export interface SkyData { key: string; index: De440Index; decades: De440Decade[]; moons: MoonRecord[]; small: SmallBody[]; off: string[] }
interface Window { depFrom: number; depTo: number; nDep: number; tofFrom: number; tofTo: number; nTof: number }

export type TripAsk =
  /** from the craft's own orbit (state s at t, about a body of GM mu) to a child of that body: the Moon, or in the sky the decades
   *  build, any of its children */
  | ({ id: number; kind: 'child'; s: State; t: number; mu: number; captureAlt: number; child: string; sky: SkyData | null } & Window)
  /** from one body to another that goes round the same parent, in the sky the decades build */
  | ({ id: number; kind: 'planets'; sky: SkyData; from: string; to: string; park: { r: number; mu: number }; capture: { r: number; mu: number } } & Window)
  /** a node of the plan aimed at a periapsis (and an inclination) at a body */
  | { id: number; kind: 'aim'; sky: SkyData | null; start: Start<string>; nodes: PlanNode[]; idx: number; body: string; periAlt: number;
      incl: number | null; horizonMs: number; maxSegments: number; maxFlights: number;
      /** the parts of the burn the aiming moves: all three, or the two in the orbit's plane (Simple mode) */
      vars?: ('p' | 'n' | 'r')[] }
  /** a free return from the orbit after the last of these nodes (freereturn.ts): how high it passes the Moon, and its perigee home */
  | { id: number; kind: 'free'; sky: SkyData | null; start: Start<string>; nodes: PlanNode[]; alt: number; perigee: number; inPlane: boolean;
      horizonMs: number; maxSegments: number }
  /** the plan flown again with every body's pull (fullpull.ts), the bodies its visits are about watched, within a budget of steps */
  | { id: number; kind: 'full'; sky: SkyData | null; alone: boolean; start: Start<string>; nodes: PlanNode[]; horizonMs: number; watch: string[];
      maxSteps: number; marks: { t: number; about: string }[] };

export interface TripGrid {
  deps: number[];
  tofs: number[];
  /** the cell's figures, row-major (departure × time of flight): C3 km²/s² (planets only), the departure burn m/s, the arrival's
   *  excess speed km/s, the capture m/s */
  c3: Float64Array | null;
  dv1: Float64Array;
  vinf: Float64Array;
  capture: Float64Array;
}
export type TripAnswer =
  | { id: number; grid: TripGrid }
  | { id: number; aim: { nodes: PlanNode[]; converged: boolean; flights: number; unreachable: boolean; reach: [number, number] | null } }
  | { id: number; free: FreeReturn | { refused: FreeRefusal; nearest?: number | null } }
  | { id: number; full: FullFlight<string> }
  | { id: number; error: string };

const ctx = self as unknown as { onmessage: ((e: MessageEvent<TripAsk>) => void) | null; postMessage(m: TripAnswer, transfer?: Transferable[]): void };
let built: { key: string; sky: Sky<string> } | null = null;
const skyOf = (d: SkyData): Sky<string> => {
  if (built?.key !== d.key) built = { key: d.key, sky: solarSky(d.index, d.decades, moonAt, d.moons, d.small, new Set(d.off)) };
  return built.sky;
};
/* the same skies for the check with every body's pull, on a Moon that keeps its last answer: the Earth's place and the Moon's ask
   for it at the same instant, at every stage of every step */
const kept = (m: MoonEphemeris): MoonEphemeris => { let at = NaN, s: ReturnType<MoonEphemeris> | null = null; return ms => (ms === at ? s! : (at = ms, s = m(ms))); };
let builtFull: { key: string; sky: Sky<string> } | null = null;
const fullSkyOf = (d: SkyData | null, alone: boolean): Sky<string> => {
  const key = d ? d.key : alone ? 'earth' : 'earth-moon';
  if (builtFull?.key !== key) builtFull = { key, sky: d ? solarSky(d.index, d.decades, kept(moonAt), d.moons, d.small, new Set(d.off))
    : alone ? earthAloneSky() : earthMoonSky(kept(moonAt)) as unknown as Sky<string> };
  return builtFull.sky;
};

ctx.onmessage = e => {
  const a = e.data;
  try {
    if (a.kind === 'child') {
      const sky = a.sky ? skyOf(a.sky) : null, C = sky?.bodies[a.child];
      const g = porkchop({ craft: ms => propagate(a.s, (ms - a.t) / 1000, a.mu), moon: sky ? ms => sky.stateOf(a.child, ms) : moonAt, depFrom: a.depFrom, depTo: a.depTo, nDep: a.nDep,
        tofFrom: a.tofFrom, tofTo: a.tofTo, nTof: a.nTof, captureAlt: a.captureAlt, mu: a.mu, body: C ? { mu: C.mu, R: C.R } : undefined });
      ctx.postMessage({ id: a.id, grid: { deps: g.deps, tofs: g.tofs, c3: null, dv1: g.dv1, vinf: g.vinf, capture: g.capture } },
        [g.dv1.buffer, g.vinf.buffer, g.capture.buffer]);
    } else if (a.kind === 'planets') {
      const sky = skyOf(a.sky), parent = sky.bodies[a.from]!.parent!;
      const g = transferPorkchop({ from: ms => sky.stateOf(a.from, ms), to: ms => sky.stateOf(a.to, ms), mu: sky.bodies[parent]!.mu,
        depFrom: a.depFrom, depTo: a.depTo, nDep: a.nDep, tofFrom: a.tofFrom, tofTo: a.tofTo, nTof: a.nTof, park: a.park, capture: a.capture });
      ctx.postMessage({ id: a.id, grid: { deps: g.deps, tofs: g.tofs, c3: g.c3, dv1: g.dv1, vinf: g.vinf, capture: g.capture } },
        [g.c3.buffer, g.dv1.buffer, g.vinf.buffer, g.capture.buffer]);
    } else if (a.kind === 'full') {
      const full = flyFull(a.start, a.nodes, fullSkyOf(a.sky, a.alone), { horizonMs: a.horizonMs, watch: a.watch, maxSteps: a.maxSteps, marks: a.marks });
      ctx.postMessage({ id: a.id, full });
    } else if (a.kind === 'free') {
      const opts = (a.sky ? { horizonMs: a.horizonMs, maxSegments: a.maxSegments, sky: skyOf(a.sky) }
        : { horizonMs: a.horizonMs, maxSegments: a.maxSegments, moon: moonAt }) as PatchOptions;
      ctx.postMessage({ id: a.id, free: freeReturn(a.start as unknown as Start, a.nodes, opts, { alt: a.alt, perigee: a.perigee, moon: moonAt, inPlane: a.inPlane }) });
    } else {
      const opts = (a.sky ? { horizonMs: a.horizonMs, maxSegments: a.maxSegments, sky: skyOf(a.sky) }
        : { horizonMs: a.horizonMs, maxSegments: a.maxSegments, moon: moonAt }) as PatchOptions<string>;
      const r = aimAt(a.start, a.nodes, a.idx, a.body, a.periAlt, a.incl ?? undefined, opts, undefined, a.maxFlights, a.vars);
      ctx.postMessage({ id: a.id, aim: { nodes: r.nodes, converged: r.converged, flights: r.flights ?? 0, unreachable: !!r.unreachable, reach: r.reach ?? null } });
    }
  } catch (err) {
    ctx.postMessage({ id: a.id, error: err instanceof Error ? err.message : String(err) });
  }
};
