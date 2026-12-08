/* Where a plan's arcs are drawn about the body the view is centred on (src/lib/mission/drawn.ts), on the sky about the Sun the
   page ships (data/de440): the path drawn unbroken at every crossing between two bodies' spheres, about the Earth, the Sun or Mars;
   the root's own arcs as they are; a body's place about another the tree's sum of places. */
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { buildTrajectory, type Trajectory } from '../../src/lib/mission/patched';
import { solarSky } from '../../src/lib/mission/solar';
import { drawnAt, placeOf, placings } from '../../src/lib/mission/drawn';
import type { De440Decade, De440Index } from '../../src/lib/mission/de440';
import { GM_EARTH, R_EARTH, R_MOON } from '../../src/lib/mission/bodies';
import { j2000ToModMatrix, rotate3T } from '../../src/lib/mission/frames';
import { moonAt } from '../../src/lib/mission/ephem';
import { lambertAlong } from '../../src/lib/mission/lambert';
import { dvComponents, nodeFrame } from '../../src/lib/mission/node';
import { lunarInsertion } from '../../src/lib/mission/target';
import { add, cross, scale, sub, unit } from '../../src/lib/mission/vec';
import { dist, mag } from './helpers';

const ROOT = path.resolve(__dirname, '..', '..');
const index: De440Index = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'de440', 'index.json'), 'utf8'));
const decade = (year: number): De440Decade => {
  const d = index.decades.find(x => x.year === year)!, b = fs.readFileSync(path.join(ROOT, 'data', 'de440', d.file));
  const ab = new ArrayBuffer(b.length);
  new Uint8Array(ab).set(b);
  return { year, et0: d.et0, et1: d.et1, data: new Float64Array(ab), runs: d.runs };
};
const SKY = solarSky(index, [decade(2020), decade(2030)], moonAt);
const DAY = 86400_000, T0 = Date.UTC(2026, 10, 1);

/** the trip's crossings and burns drawn about `root` with the clock at `now`: how far apart the two arcs' ends are drawn at each */
function gaps(tr: Trajectory<string>, root: string, now: number): { at: string; km: number }[] {
  const ps = placings(tr, root, now), out: { at: string; km: number }[] = [];
  for (let i = 0; i + 1 < tr.segments.length; i++) {
    const g = tr.segments[i]!, h = tr.segments[i + 1]!;
    out.push({ at: `${g.body}→${h.body}`, km: dist(drawnAt(ps[i]!, g.s1.r, g.t1), drawnAt(ps[i + 1]!, h.s0.r, h.t0)) });
  }
  return out;
}

/* out of the Earth's sphere at once, 500 km up at 11.6 km/s */
const escape = buildTrajectory<string>({ body: 'earth', t: T0, s: { r: { x: R_EARTH + 500, y: 0, z: 0 }, v: { x: 0, y: 11.6, z: 0 } } }, [], { horizonMs: 60 * DAY, sky: SKY });
/* about the Sun from 1.5 million km ahead of the Earth, to 40,000 km off Mars 210 days on (solar-sky.test.ts's) */
const toMars = (() => {
  const t0 = Date.UTC(2028, 11, 1), days = 210, e = SKY.stateOf('earth', t0), m = SKY.stateOf('mars', t0 + days * DAY);
  const r0 = add(e.r, scale(unit(e.v), 1.5e6)), aim = add(m.r, scale(unit(cross(m.r, m.v)), 40000));
  const sol = lambertAlong(r0, aim, days * 86400, SKY.bodies.sun!.mu, cross(e.r, e.v))!;
  return buildTrajectory<string>({ body: 'sun', t: t0, s: { r: r0, v: sol.v1 } }, [], { horizonMs: (days + 30) * DAY, sky: SKY });
})();
/* about the Sun, from 3 million km ahead of the Earth, through its sphere past it 60,000 km off, and out again */
const through = (() => {
  const t0 = T0 + 10 * DAY, tArr = t0 + 14 * DAY, e1 = SKY.stateOf('earth', t0), eArr = SKY.stateOf('earth', tArr);
  const ahead = SKY.stateOf('earth', t0 + 3e6 / mag(e1.v) * 1000).r;
  const sol = lambertAlong(ahead, add(eArr.r, scale(unit(cross(eArr.r, eArr.v)), 60000)), 14 * 86400, SKY.bodies.sun!.mu, cross(e1.r, e1.v))!;
  return buildTrajectory<string>({ body: 'sun', t: t0, s: { r: ahead, v: sol.v1 } }, [], { horizonMs: 40 * DAY, sky: SKY });
})();
/* into orbit about the Moon: from a 300 km circle in the Moon's plane, 175° behind where the Moon will be 3.2 days on, a TLI aimed
   by Lambert at the Moon's centre and eased until it passes over 1,000 km up (patched.test.ts's flyby), then an insertion at the
   periselene into a closed lunar orbit */
const lunar = (() => {
  const mArr = SKY.stateOf('moon', T0 + 3.2 * DAY), n = unit(cross(mArr.r, mArr.v)), e1 = unit(mArr.r), e2 = cross(n, e1);
  const ang = -175 * Math.PI / 180, rh = add(scale(e1, Math.cos(ang)), scale(e2, Math.sin(ang))), r = R_EARTH + 300;
  const s = { r: scale(rh, r), v: scale(cross(n, rh), Math.sqrt(GM_EARTH / r)) };
  const sol = lambertAlong(s.r, mArr.r, 3.2 * 86400, GM_EARTH, cross(s.r, s.v))!;
  const start = { body: 'earth', t: T0, s }, aimed = dvComponents(nodeFrame(s), sub(sol.v1, s.v)), opts = { horizonMs: 5 * DAY, sky: SKY };
  for (let k = 1; k <= 60; k++) {
    const tli = { t: T0, dv: { ...aimed, p: aimed.p - 0.5 * k } }, tr = buildTrajectory<string>(start, [tli], opts);
    const g = tr.segments.find(x => x.end === 'soi-out');
    if (!g || g.el.rp < R_MOON + 1000) continue;
    const loi = lunarInsertion(tr as unknown as Trajectory)!;
    return buildTrajectory<string>(start, [tli, { t: loi.t, dv: loi.dv }], opts);
  }
  throw new Error('no flyby found');
})();

describe('a plan drawn about the body in view', () => {
  it('is drawn unbroken at every crossing, about the Earth, the Sun or Mars, with the clock before them', () => {
    expect(escape.segments.map(g => g.body)).toEqual(['earth', 'sun']);
    expect(toMars.segments.slice(0, 2).map(g => g.body)).toEqual(['sun', 'mars']);
    expect(through.segments.map(g => g.body)).toEqual(['sun', 'earth', 'sun']);
    let crossings = 0;
    for (const tr of [escape, toMars, through]) for (const root of ['earth', 'sun', 'mars', 'moon']) {
      for (const g of gaps(tr, root, tr.segments[0]!.t0)) {
        crossings++;
        expect(g.km, `${root}: ${g.at}`).toBeLessThan(1e-4);
      }
    }
    expect(crossings).toBe(4 * (1 + 2 + 2));
  });

  it('draws the root\'s own arcs as they are, turned into ICRF, and chains a leg outside its tree at the crossing', () => {
    const ps = placings(escape, 'earth', T0), g = escape.segments[0]!, h = escape.segments[1]!;
    /* the Earth's own: about the Earth's centre, its axes (the mean equator at the plan's start) turned into ICRF */
    expect(ps[0]!.fixed).toBe(true);
    expect(dist(drawnAt(ps[0]!, g.s0.r, g.t0), rotate3T(j2000ToModMatrix(T0), g.s0.r))).toBeLessThan(1e-9);
    /* the Sun's leg, outside the Earth's tree: drawn with the Earth where it was as the craft left (the Sun at −E(t1)) */
    const e1 = SKY.stateOf('earth', g.t1).r;
    expect(dist(ps[1]!.at(h.t0 + 20 * DAY), scale(e1, -1))).toBeLessThan(1e-6);
    /* about the Sun, the same leg is drawn as flown, and the Earth's arc with the Earth where it is at each point */
    const qs = placings(escape, 'sun', T0);
    expect(dist(drawnAt(qs[1]!, h.s0.r, h.t0), h.s0.r)).toBe(0);
    expect(qs[0]!.fixed).toBe(false);
    expect(dist(qs[0]!.at(g.t1), e1)).toBeLessThan(1e-6);
  });

  it('draws a trip into orbit about the Moon unbroken, the lunar orbit about the Moon as the craft arrives until the clock is there', () => {
    expect(lunar.segments.map(g => `${g.body}:${g.end}`)).toEqual(['earth:node', 'earth:soi-in', 'moon:node', 'moon:horizon']);
    /* with the clock before the trip, about the Earth, the Sun or the Moon: every crossing and burn meets (about the Sun, the way out
       is a crossing drawn as flown, not a closed orbit about the Earth drawn at one instant) */
    for (const root of ['earth', 'sun', 'moon']) for (const g of gaps(lunar, root, T0)) expect(g.km, `${root}: ${g.at}`).toBeLessThan(1e-4);
    /* the lunar orbit about the Moon where it is at the insertion, until the clock gets there; then about the Moon now */
    const loi = lunar.segments[3]!.t0, later = loi + DAY, P = j2000ToModMatrix(T0);
    const before = placings(lunar, 'earth', T0)[3]!, during = placings(lunar, 'earth', later)[3]!;
    expect(before.fixed && during.fixed).toBe(true);
    expect(dist(before.at(later), rotate3T(P, SKY.stateOf('moon', loi).r))).toBeLessThan(1e-6);
    expect(dist(during.at(loi), rotate3T(P, SKY.stateOf('moon', later).r))).toBeLessThan(1e-6);
  });

  it('puts a planet met on the way where it will be when the craft gets there, until the clock passes it', () => {
    const a = toMars.segments[0]!, b = toMars.segments[1]!;
    /* about the Sun, Mars's flyby is drawn as flown: Mars where it is at each point, whenever the clock is */
    const before = placings(toMars, 'sun', a.t0)[1]!, during = placings(toMars, 'sun', b.t0 + 0.4 * (b.t1 - b.t0))[1]!;
    expect(before.fixed).toBe(false);
    expect(dist(before.at(b.t0), during.at(b.t0))).toBe(0);
    expect(dist(before.at(b.t0), SKY.stateOf('mars', b.t0).r)).toBe(0);
    /* about the Earth, which the trip never visits, the whole of it is drawn about where the Earth is now: it moves with the clock */
    const e0 = placings(toMars, 'earth', a.t0)[0]!, e1 = placings(toMars, 'earth', a.t0 + 30 * DAY)[0]!;
    expect(dist(e0.at(a.t0), scale(SKY.stateOf('earth', a.t0).r, -1))).toBeLessThan(1e-6);
    expect(dist(e1.at(a.t0), scale(SKY.stateOf('earth', a.t0 + 30 * DAY).r, -1))).toBeLessThan(1e-6);
    /* about the Sun, Mars's own place: the planet's place about the Sun */
    expect(dist(placeOf(SKY, 'mars', 'sun', b.t0, b.t0), SKY.stateOf('mars', b.t0).r)).toBe(0);
    /* about Mars, the Sun at the planet's place less, and the Moon through the Earth, turned out of the mean equator */
    expect(dist(placeOf(SKY, 'sun', 'mars', b.t0, b.t0), scale(SKY.stateOf('mars', b.t0).r, -1))).toBe(0);
    const t = b.t0, moon = placeOf(SKY, 'moon', 'sun', t, T0);
    expect(dist(moon, add(SKY.stateOf('earth', t).r, rotate3T(j2000ToModMatrix(T0), moonAt(t).r)))).toBeLessThan(1e-6);
    expect(dist(sub(placeOf(SKY, 'moon', 'mars', t, T0), moon), scale(SKY.stateOf('mars', t).r, -1))).toBeLessThan(1e-6);
  });
});
