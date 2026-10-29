/* The sky about the Sun: the Sun, the planets and the Moon, as patched conics fly among them (sky.ts, patched.ts), from JPL's DE440
   as the page carries it (de440.ts, data/de440).

   The Sun is the root; its children are the planets, each the barycentre of its system, with the system's GM, the IAU radius and
   pole, and the bounds of its search measured over 2000-2100 by the bake. Given the catalogue's moons (moons.ts, data/moons.json),
   each is a child of its planet, flown on its fitted ellipse, with JPL's GM and radius and its IAU pole; the planet is then its
   barycentre less its moons' shares (Jupiter's centre swings up to 220 km about its system's barycentre, Pluto's 2,131 km), with
   its own GM, the system's less its moons'. A moon whose sphere is under twice its radius is placed and drawn but not patched.
   Given a small body (small.ts, data/small-bodies.json), the one the page picked, it is a child of the Sun too, flown two-body from
   its elements, with its sphere about the Sun's GM.

   The Earth and the Moon are the planner's own records, unchanged but for the Earth's parent and its bounds about the Sun, so
   a plan that never leaves the Earth's sphere flies here exactly as in the Earth's own sky. The Earth about the Sun is DE440's
   Earth-Moon barycentre less the Moon's share of the planner's own Moon (turned out of the mean equator of date into ICRF), as DE440
   places the Earth: at most 0.331 km from DE440's own Earth over the century (the bake measured it), so no 4-day records ship. Each
   planet's place about the Sun is its barycentre less the Sun's, in ICRF. */
import type { State } from '../types';
import { EARTH, MOON, GM_EARTH, GM_MOON, type MissionBody } from './bodies';
import type { MoonEphemeris } from './ephem';
import { bodyState, etOf, type De440Decade, type De440Index } from './de440';
import { j2000ToModMatrix, rotate3T } from './frames';
import { makeSky, type Sky } from './sky';
import { moonState, type MoonRecord } from './moons';
import { AU, smallId, smallName, smallState, type SmallBody } from './small';
import { scale, sub } from './vec';

/** the planets, by their NAIF numbers, as the page names them, and what an arc down to each ends at: the top of an atmosphere's
 *  entry, km above the surface (Venus, Pioneer Venus's 200 km; Mars, 125 km, where landers reckon their entry), the 1-bar level of a
 *  giant (its IAU radius), or the surface */
const PLANETS: readonly { target: number; id: string; name: string; floor: number | 'surface' }[] = [
  { target: 1, id: 'mercury', name: 'Mercury', floor: 'surface' },
  { target: 2, id: 'venus', name: 'Venus', floor: 200 },
  { target: 4, id: 'mars', name: 'Mars', floor: 125 },
  { target: 5, id: 'jupiter', name: 'Jupiter', floor: 0 },
  { target: 6, id: 'saturn', name: 'Saturn', floor: 0 },
  { target: 7, id: 'uranus', name: 'Uranus', floor: 0 },
  { target: 8, id: 'neptune', name: 'Neptune', floor: 0 },
  { target: 9, id: 'pluto', name: 'Pluto', floor: 'surface' }
];

/** the planets in their order from the Sun, the Earth among them, as the page lists them to check */
export const PLANET_LIST: readonly { id: string; name: string }[] = [
  ...PLANETS.slice(0, 2).map(p => ({ id: p.id, name: p.name })), { id: 'earth', name: 'Earth' }, ...PLANETS.slice(2).map(p => ({ id: p.id, name: p.name }))
];
const NONE: ReadonlySet<string> = new Set();

/** the Moon's share of the Earth–Moon pair, by which the Earth sits off their barycentre (the planner's own pair of GM values) */
const SHARE = GM_MOON / (GM_EARTH + GM_MOON);

/** an arc down to a moon with an atmosphere ends at its entry interface (Titan's, Huygens's 1,270 km); any other at the ground */
const MOON_AIR: Readonly<Record<string, number>> = { titan: 1270 };

/** The sky about the Sun over the decades given (loaded from data/de440, one after another, earliest first), with the Moon from
 *  `moon` (geocentric, in the planner's frame), the catalogue's moons and the small bodies picked if given. Its span is the
 *  decades' ten years each. `off`: the bodies left out, by id (the page's check marks): a planet, its moons with it, a catalogue
 *  moon, the Moon; never the Earth, the craft's home. A planet whose moons are all left out is its system's barycentre, with the
 *  system's GM, as before the catalogue; the Earth's place is its own whether the Moon is in or not. */
export function solarSky(index: De440Index, decades: readonly De440Decade[], moon: MoonEphemeris, moons: readonly MoonRecord[] = [],
  small: readonly SmallBody[] = [], off: ReadonlySet<string> = NONE): Sky<string> {
  if (!decades.length) throw new Error('solar sky: no decade of the ephemeris loaded');
  for (let k = 1; k < decades.length; k++) if (decades[k]!.year !== decades[k - 1]!.year + 10) throw new Error('solar sky: its decades are not one after another');
  const info = (n: number) => { const b = index.bodies.find(x => x.target === n); if (!b) throw new Error('solar sky: no body ' + n + ' in the index'); return b; };
  const sun = info(10), emb = info(3);
  const bodies: Record<string, MissionBody<string>> = {
    sun: { id: 'sun', name: 'Sun', pole: 'ecliptic', frame: 'icrf', parent: null, mu: sun.gm, R: sun.R, soi: Infinity, floor: sun.R, floorKind: 'surface' }
  };
  for (const p of PLANETS.slice(0, 2)) if (!off.has(p.id)) bodies[p.id] = planet(p);
  bodies.earth = { ...EARTH, parent: 'sun', search: emb.search! };
  if (!off.has('moon')) bodies.moon = MOON;
  for (const p of PLANETS.slice(2)) if (!off.has(p.id)) bodies[p.id] = planet(p);
  function planet(p: typeof PLANETS[number]): MissionBody<string> {
    const b = info(p.target);
    return {
      id: p.id, name: p.name, pole: { iau: b.pole! }, frame: 'icrf', parent: 'sun', mu: b.gm, R: b.R,
      soi: b.a! * Math.pow(b.gm / sun.gm, 0.4),
      floor: p.floor === 'surface' ? b.R : b.R + p.floor, floorKind: p.floor === 'surface' ? 'surface' : 'atmosphere', search: b.search!
    };
  }
  /* the catalogue's moons: a planet with any is its own GM, the system's less theirs */
  const moonsOf = new Map<string, MoonRecord[]>();
  moons = moons.filter(m => !off.has(m.id) && !off.has(m.parent));
  for (const m of moons) {
    if (!bodies[m.parent] || m.parent === 'earth') throw new Error(`solar sky: ${m.name}'s planet ${m.parent} is not one of the sky's`);
    moonsOf.set(m.parent, [...(moonsOf.get(m.parent) ?? []), m]);
  }
  /* and the bounds its search rests on, measured for the barycentre, widened by its centre's own motion about it (Pluto's centre
     swings 2,100 km round it every 6.4 days, its pull there fifty times the Sun's) */
  for (const [planet, list] of moonsOf) {
    const P = bodies[planet]!, S = P.search!;
    let dr = 0, dv = 0, da = 0;
    for (const m of list) { const f = m.gm / P.mu, b = boundsOf(m); dr += f * b.ra; dv += f * b.vmax; da += f * b.acc; }
    bodies[planet] = { ...P, mu: P.mu - list.reduce((s, m) => s + m.gm, 0),
      search: { ...S, nearest: S.nearest - dr, farthest: S.farthest + dr, vmax: S.vmax + dv, acc: S.acc + da } };
  }
  for (const m of moons) bodies[m.id] = moonBody(m, bodies[m.parent]!.mu);
  const record = new Map(moons.map(m => [m.id, m]));
  /* the small bodies picked, about the Sun's centre */
  const smalls = new Map(small.map(b => [smallId(b), b]));
  for (const [id, b] of smalls) bodies[id] = smallBody(b, sun.gm);
  const target = Object.fromEntries(PLANETS.map(p => [p.id, info(p.target)]));
  const decadeAt = (et: number) => decades.find(d => et < d.et1) ?? decades[decades.length - 1]!;
  const of = (b: De440Index['bodies'][number], et: number): State => {
    const s = bodyState(decadeAt(et), b, et);
    if (!s) throw new Error(`solar sky: ${b.name} asked for outside the decades loaded`);
    return s;
  };
  const stateOf = (id: string, ms: number): State => {
    if (id === 'moon') return moon(ms);
    const et = etOf(ms), s = of(sun, et);
    if (id === 'earth') {
      const P = j2000ToModMatrix(ms), m = moon(ms), e = of(emb, et);
      return { r: sub(sub(e.r, scale(rotate3T(P, m.r), SHARE)), s.r), v: sub(sub(e.v, scale(rotate3T(P, m.v), SHARE)), s.v) };
    }
    const m = record.get(id);
    if (m) return moonState(m, ms);
    const k = smalls.get(id);
    if (k) return smallState(k, ms, sun.gm);
    const b = target[id];
    if (!b) throw new Error(`solar sky: ${id} has no place about the Sun`);
    const x = of(b, et);
    let r = sub(x.r, s.r), v = sub(x.v, s.v);
    /* a planet with moons: its barycentre less each moon's share of the system (its GM over the system's) */
    for (const k of moonsOf.get(id) ?? []) {
      const q = moonState(k, ms), f = k.gm / b.gm;
      r = sub(r, scale(q.r, f)); v = sub(v, scale(q.v, f));
    }
    return { r, v };
  };
  const first = decades[0]!, last = decades[decades.length - 1]!;
  return makeSky(bodies, 'sun', stateOf, { from: Date.UTC(first.year, 0, 1), to: Date.UTC(last.year + 10, 0, 1) });
}

/** A small body as the sky's: its sphere Laplace's about the Sun, searched for on its ellipse's bounds (between the apses, never
 *  faster than at perihelion, never pulled harder than there), with a least step that crosses a tenth of its sphere (a few hundred km
 *  for a body 17 km across) at its top speed. Its pole is not known for most: orbits about it are read against the ecliptic. */
function smallBody(b: SmallBody, sunMu: number): MissionBody<string> {
  const rp = b.q * AU, a = rp / (1 - b.e), ra = a * (1 + b.e);
  const soi = a * Math.pow(b.gm / sunMu, 0.4), vmax = 1.01 * Math.sqrt(sunMu * (1 + b.e) / rp);
  return {
    id: smallId(b), name: smallName(b), pole: 'ecliptic', frame: 'icrf', parent: 'sun', mu: b.gm, R: b.R, soi, floor: b.R, floorKind: 'surface',
    search: { nearest: rp * (1 - 1e-6), farthest: ra * (1 + 1e-6), vmax, acc: 1.05 * sunMu / (rp * rp), minStep: Math.min(60, 0.1 * soi / vmax), edge: 1e-3 }
  };
}

/** A moon of the catalogue as the sky's body: patched if its sphere (Laplace's, about its planet's own GM) is at least twice its
 *  radius, with the bounds its planet's arcs search for it by (its ellipse, which it never leaves: between the apses, never faster
 *  than at periapsis with the precession added, never pulled harder than there). */
function moonBody(m: MoonRecord, planetMu: number): MissionBody<string> {
  const soi = m.a * Math.pow(m.gm / planetMu, 0.4), b = boundsOf(m);
  const air = MOON_AIR[m.id];
  const body: MissionBody<string> = {
    id: m.id, name: m.name, pole: { iau: m.pole }, frame: 'icrf', parent: m.parent, mu: m.gm, R: m.R, soi,
    floor: air === undefined ? m.R : m.R + air, floorKind: air === undefined ? 'surface' : 'atmosphere'
  };
  if (soi < 2 * m.R) return { ...body, patched: false };
  return {
    ...body,
    search: { nearest: b.rp * (1 - 1e-6), farthest: b.ra * (1 + 1e-6), vmax: b.vmax, acc: b.acc, minStep: 30, edge: 1e-3 }
  };
}

/** what a moon's ellipse never leaves: its apses, a speed (Kepler's at periapsis, with the turning added) and a pull (Kepler's at
 *  periapsis), the last two widened a little */
function boundsOf(m: MoonRecord): { rp: number; ra: number; vmax: number; acc: number } {
  const rp = m.a * (1 - m.e), ra = m.a * (1 + m.e);
  const n = (m.lamDot - m.piDot) * Math.PI / 180 / 86400, turn = (Math.abs(m.piDot - m.nodeDot) + Math.abs(m.nodeDot)) * Math.PI / 180 / 86400;
  return { rp, ra, vmax: 1.01 * (n * m.a * Math.sqrt((1 + m.e) / (1 - m.e)) + turn * ra), acc: 1.05 * n * n * m.a / ((1 - m.e) * (1 - m.e)) };
}
