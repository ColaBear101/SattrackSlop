/* The sky about the Sun: the Sun, the planets and the Moon, as patched conics fly among them (sky.ts, patched.ts), from JPL's DE440
   as the page carries it (de440.ts, data/de440).

   The Sun is the root; its children are the planets, each the barycentre of its system (its moons are not yet patched: they come
   with the catalogue), with the system's GM, the IAU radius and pole, and the bounds of its search measured over 2000-2100 by the
   bake. The Earth and the Moon are the planner's own records, unchanged but for the Earth's parent and its bounds about the Sun, so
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

/** the Moon's share of the Earth–Moon pair, by which the Earth sits off their barycentre (the planner's own pair of GM values) */
const SHARE = GM_MOON / (GM_EARTH + GM_MOON);

/** The sky about the Sun over the decades given (loaded from data/de440, one after another, earliest first), with the Moon from
 *  `moon` (geocentric, in the planner's frame). Its span is the decades' ten years each. */
export function solarSky(index: De440Index, decades: readonly De440Decade[], moon: MoonEphemeris): Sky<string> {
  if (!decades.length) throw new Error('solar sky: no decade of the ephemeris loaded');
  for (let k = 1; k < decades.length; k++) if (decades[k]!.year !== decades[k - 1]!.year + 10) throw new Error('solar sky: its decades are not one after another');
  const info = (n: number) => { const b = index.bodies.find(x => x.target === n); if (!b) throw new Error('solar sky: no body ' + n + ' in the index'); return b; };
  const sun = info(10), emb = info(3);
  const bodies: Record<string, MissionBody<string>> = {
    sun: { id: 'sun', name: 'Sun', pole: { iau: sun.pole! }, frame: 'icrf', parent: null, mu: sun.gm, R: sun.R, soi: Infinity, floor: sun.R, floorKind: 'surface' }
  };
  for (const p of PLANETS.slice(0, 2)) bodies[p.id] = planet(p);
  bodies.earth = { ...EARTH, parent: 'sun', search: emb.search! };
  bodies.moon = MOON;
  for (const p of PLANETS.slice(2)) bodies[p.id] = planet(p);
  function planet(p: typeof PLANETS[number]): MissionBody<string> {
    const b = info(p.target);
    return {
      id: p.id, name: p.name, pole: { iau: b.pole! }, frame: 'icrf', parent: 'sun', mu: b.gm, R: b.R,
      soi: b.a! * Math.pow(b.gm / sun.gm, 0.4),
      floor: p.floor === 'surface' ? b.R : b.R + p.floor, floorKind: p.floor === 'surface' ? 'surface' : 'atmosphere', search: b.search!
    };
  }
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
    const b = target[id];
    if (!b) throw new Error(`solar sky: ${id} has no place about the Sun`);
    const x = of(b, et);
    return { r: sub(x.r, s.r), v: sub(x.v, s.v) };
  };
  const first = decades[0]!, last = decades[decades.length - 1]!;
  return makeSky(bodies, 'sun', stateOf, { from: Date.UTC(first.year, 0, 1), to: Date.UTC(last.year + 10, 0, 1) });
}
