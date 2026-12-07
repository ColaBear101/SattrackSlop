/* The catalogue's major moons (src/lib/mission/moons.ts, data/moons.json, baked by verification/tools/bake-moons.js): held to their
   record, flown within their recorded misses of JPL's ephemerides at Horizons's own places every five years 2000-2100, their
   velocity the derivative of their place; and in the sky about the Sun, each a child of its planet, the planet off its barycentre by
   their shares with its own GM (the system's centre of mass DE440's barycentre, the planet's search widened by its swing), a
   porkchop about Saturn priced on Saturn's and Titan's GM, the moons too small to patch drawn but not searched, and a craft about
   Saturn sent at Titan entering its sphere. */
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { moonAtTdb, moonState, type MoonTable } from '../../src/lib/mission/moons';
import { solarSky } from '../../src/lib/mission/solar';
import { earthAloneSky } from '../../src/lib/mission/sky';
import { buildTrajectory } from '../../src/lib/mission/patched';
import type { De440Decade, De440Index } from '../../src/lib/mission/de440';
import { moonAt } from '../../src/lib/mission/ephem';
import { lambertAlong } from '../../src/lib/mission/lambert';
import { porkchop } from '../../src/lib/mission/porkchop';
import { propagate } from '../../src/lib/mission/uv';
import { add, cross, norm, scale, sub, unit } from '../../src/lib/mission/vec';

const ROOT = path.resolve(__dirname, '..', '..');
const read = (f: string) => fs.readFileSync(path.join(ROOT, f));
const TABLE: MoonTable = JSON.parse(read('data/moons.json').toString('utf8'));
const MOONS = TABLE.moons;
const RECORD = JSON.parse(read('verification/fixtures/moons.json').toString('utf8'));
const POINTS = JSON.parse(read('verification/fixtures/moons-horizons.json').toString('utf8')).moons as Record<string, { centre: number; at: number[][] }>;
const index: De440Index = JSON.parse(read('data/de440/index.json').toString('utf8'));
const decade = (year: number): De440Decade => {
  const d = index.decades.find(x => x.year === year)!, b = read('data/de440/' + d.file);
  const ab = new ArrayBuffer(b.length);
  new Uint8Array(ab).set(b);
  return { year, et0: d.et0, et1: d.et1, data: new Float64Array(ab), runs: d.runs };
};
const DECADES = [decade(2020), decade(2030)];
const WITH = solarSky(index, DECADES, moonAt, MOONS), WITHOUT = solarSky(index, DECADES, moonAt);
const DAY = 86400_000, T0 = Date.UTC(2026, 10, 1);
const byId = (id: string) => MOONS.find(m => m.id === id)!;

describe('the catalogue\'s moons', () => {
  it('are the record\'s, file for file, and the nineteen it names', () => {
    for (const f of RECORD.files) expect(crypto.createHash('sha256').update(read(f.file)).digest('hex'), f.file).toBe(f.sha256);
    expect(MOONS.map(m => m.naif)).toEqual(RECORD.moons.map((m: { naif: number }) => m.naif));
    expect(MOONS).toHaveLength(19);
  });

  it('fly within their recorded misses of JPL\'s ephemerides, at Horizons\'s places every five years 2000-2100', () => {
    for (const m of MOONS) {
      let worst = 0;
      for (const [jd, x, y, z] of POINTS[m.naif]!.at) worst = Math.max(worst, norm(sub(moonAtTdb(m, jd! - 2451545).r, { x: x!, y: y!, z: z! })));
      expect(worst, m.name).toBeLessThanOrEqual(m.miss.max + 1);
      /* and the misses are a few per cent of the orbit's size at most: Phobos's the worst, then Tethys's, held by Mimas */
      expect(m.miss.max / m.a, m.name).toBeLessThan(0.05);
    }
  });

  it('move as their places do: the velocity is the derivative of the place', () => {
    for (const m of MOONS) for (const t of [0, 3652.5, 9672.3]) {
      const h = 1 / 86400, a = moonAtTdb(m, t - h).r, b = moonAtTdb(m, t + h).r, v = moonAtTdb(m, t).v;
      expect(norm(sub(v, scale(sub(b, a), 0.5))), m.name).toBeLessThan(1e-6 * norm(v));
    }
  });

  it('keep Laplace\'s resonance: Io\'s, Europa\'s and Ganymede\'s mean motions, n1 − 3 n2 + 2 n3 = 0', () => {
    const [io, eu, ga] = ['io', 'europa', 'ganymede'].map(id => byId(id).lamDot);
    expect(Math.abs(io! - 3 * eu! + 2 * ga!)).toBeLessThan(1e-4);
  });
});

describe('the moons in the sky about the Sun', () => {
  it('make each its planet\'s child, the planet its barycentre less their shares with its own GM', () => {
    for (const m of MOONS) expect(WITH.bodies[m.id]!.parent).toBe(m.parent);
    const sys = WITHOUT.bodies.jupiter!.mu, own = WITH.bodies.jupiter!.mu;
    expect(own).toBe(sys - ['io', 'europa', 'ganymede', 'callisto'].reduce((s, id) => s + byId(id).gm, 0));
    /* Pluto 2,131 km off its barycentre, by Charon's share; Jupiter up to 220 km */
    const off = (id: string) => norm(sub(WITH.stateOf(id, T0).r, WITHOUT.stateOf(id, T0).r));
    const charon = byId('charon');
    expect(Math.abs(off('pluto') - charon.gm / WITHOUT.bodies.pluto!.mu * norm(moonState(charon, T0).r))).toBeLessThan(1e-6);
    expect(off('pluto')).toBeGreaterThan(2000);
    expect(off('pluto')).toBeLessThan(2200);
    expect(off('jupiter')).toBeGreaterThan(50);
    expect(off('jupiter')).toBeLessThan(400);
  });

  it('keep each system\'s centre of mass where DE440 puts its barycentre', () => {
    for (const planet of ['mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto']) {
      const sys = WITHOUT.bodies[planet]!.mu, own = WITH.bodies[planet]!.mu, list = MOONS.filter(m => m.parent === planet);
      expect(list.length, planet).toBeGreaterThan(0);
      for (const t of [T0, T0 + 1234.5 * DAY, T0 + 3000 * DAY]) {
        const P = WITH.stateOf(planet, t), B = WITHOUT.stateOf(planet, t);
        let r = scale(P.r, own / sys), v = scale(P.v, own / sys);
        for (const m of list) {
          const q = WITH.stateOf(m.id, t);
          r = add(r, scale(add(P.r, q.r), m.gm / sys)); v = add(v, scale(add(P.v, q.v), m.gm / sys));
        }
        expect(norm(sub(r, B.r)), planet).toBeLessThan(1e-4);
        expect(norm(sub(v, B.v)), planet).toBeLessThan(1e-10);
      }
    }
  });

  it('widen each planet\'s search by as far and as fast as its centre swings about the barycentre', () => {
    for (const planet of ['jupiter', 'saturn', 'uranus', 'neptune', 'pluto']) {
      const P = WITH.bodies[planet]!.search!, B = WITHOUT.bodies[planet]!.search!;
      let dr = 0, dv = 0;
      for (let t = T0; t < T0 + 90 * DAY; t += DAY / 4) {
        const a = WITH.stateOf(planet, t), b = WITHOUT.stateOf(planet, t);
        dr = Math.max(dr, norm(sub(a.r, b.r))); dv = Math.max(dv, norm(sub(a.v, b.v)));
      }
      expect(dr, planet).toBeGreaterThan(0);
      expect(B.nearest - P.nearest, planet).toBeGreaterThanOrEqual(dr);
      expect(P.farthest - B.farthest, planet).toBeGreaterThanOrEqual(dr);
      expect(P.vmax - B.vmax, planet).toBeGreaterThanOrEqual(dv);
    }
  });

  it('price a trip about Saturn to Titan on Saturn\'s own GM, and its capture at Titan\'s', () => {
    const SAT = WITH.bodies.saturn!, TI = WITH.bodies.titan!, ti = WITH.stateOf('titan', T0);
    const r0 = scale(unit(ti.r), -400000), h = unit(cross(ti.r, ti.v));
    const s0 = { r: r0, v: scale(unit(cross(h, r0)), Math.sqrt(SAT.mu / 400000)) };
    const craft = (ms: number) => propagate(s0, (ms - T0) / 1000, SAT.mu);
    const g = porkchop({ craft, moon: ms => WITH.stateOf('titan', ms), depFrom: T0, depTo: T0 + 2 * DAY, nDep: 5, tofFrom: 3 * 86400, tofTo: 6 * 86400,
      nTof: 4, captureAlt: 500, mu: SAT.mu, body: { mu: TI.mu, R: TI.R } });
    const { i, j } = g.best!, k = i * g.tofs.length + j, c = craft(g.deps[i]!)!, at = WITH.stateOf('titan', g.deps[i]! + g.tofs[j]! * 1000);
    const sol = lambertAlong(c.r, at.r, g.tofs[j]!, SAT.mu, cross(c.r, c.v))!;
    expect(Math.abs(g.dv1[k]! - norm(sub(sol.v1, c.v)) * 1000)).toBeLessThan(1e-9);
    const vi = norm(sub(sol.v2, at.v)), rp = TI.R + 500;
    expect(Math.abs(g.capture[k]! - (Math.sqrt(vi * vi + 2 * TI.mu / rp) - Math.sqrt(TI.mu / rp)) * 1000)).toBeLessThan(1e-9);
  });

  it('draw a moon whose sphere is under twice its radius, and never look for it', () => {
    for (const id of ['phobos', 'deimos', 'enceladus', 'miranda']) {
      const b = WITH.bodies[id]!;
      expect(b.patched, id).toBe(false);
      expect(b.soi, id).toBeLessThan(2 * b.R);
      expect(WITH.children[b.parent!]!.map(c => c.id)).not.toContain(id);
    }
    expect(WITH.children.saturn!.map(c => c.id)).toEqual(['tethys', 'dione', 'rhea', 'titan', 'iapetus']);
    expect(WITH.children.mars).toEqual([]);
  });

  it('search for each moon, and its planet, on bounds that hold them', () => {
    for (const id of Object.keys(WITH.bodies)) {
      const b = WITH.bodies[id]!;
      if (!b.search || b.parent === null || b.id === 'moon' || b.id === 'earth') continue;
      const step = b.parent === 'sun' ? 5 * DAY : 3600e3;
      for (let t = T0; t < T0 + (b.parent === 'sun' ? 3650 : 60) * DAY; t += step) {
        const s = WITH.stateOf(id, t), r = norm(s.r);
        expect(r, id).toBeGreaterThanOrEqual(b.search.nearest);
        expect(r, id).toBeLessThanOrEqual(b.search.farthest);
        expect(norm(s.v), id).toBeLessThanOrEqual(b.search.vmax);
      }
    }
  });

  it('let a craft about Saturn, sent at Titan, enter its sphere', () => {
    const SAT = WITH.bodies.saturn!, t0 = T0, tof = 2 * 86400, tA = t0 + tof * 1000;
    const ti = WITH.stateOf('titan', t0), r0 = scale(unit(ti.r), -800000);
    const sol = lambertAlong(r0, WITH.stateOf('titan', tA).r, tof, SAT.mu, cross(ti.r, ti.v))!;
    const tr = buildTrajectory<string>({ body: 'saturn', t: t0, s: { r: r0, v: sol.v1 } }, [], { horizonMs: 4 * DAY, maxSegments: 24, sky: WITH });
    expect(tr.segments.map(g => g.body)).toContain('titan');
  });
});

describe('the bodies left out, as the page\'s check marks leave them', () => {
  const sky = (...off: string[]) => solarSky(index, DECADES, moonAt, MOONS, [], new Set(off));

  it('take a planet out with its moons, a moon by itself, the Moon; never the Earth', () => {
    const noJupiter = sky('jupiter');
    for (const id of ['jupiter', 'io', 'europa', 'ganymede', 'callisto']) expect(noJupiter.bodies[id], id).toBeUndefined();
    expect(noJupiter.children.sun!.map(c => c.id)).not.toContain('jupiter');
    expect(noJupiter.bodies.titan!.parent).toBe('saturn');
    const noIo = sky('io');
    expect(noIo.bodies.io).toBeUndefined();
    expect(noIo.children.jupiter!.map(c => c.id)).toEqual(['europa', 'ganymede', 'callisto']);
    const noMoon = sky('moon', 'earth');
    expect(noMoon.bodies.moon).toBeUndefined();
    expect(noMoon.children.earth).toEqual([]);
    /* the Earth stays, where it is with the Moon in */
    expect(noMoon.stateOf('earth', T0)).toEqual(WITH.stateOf('earth', T0));
  });

  it('make a planet with none of its moons its system\'s barycentre again, with the system\'s GM; with some, less theirs', () => {
    const bare = sky('io', 'europa', 'ganymede', 'callisto');
    expect(bare.bodies.jupiter!.mu).toBe(WITHOUT.bodies.jupiter!.mu);
    expect(bare.stateOf('jupiter', T0)).toEqual(WITHOUT.stateOf('jupiter', T0));
    const three = sky('io');
    expect(three.bodies.jupiter!.mu).toBe(WITHOUT.bodies.jupiter!.mu - ['europa', 'ganymede', 'callisto'].reduce((x, id) => x + byId(id).gm, 0));
  });

  it('fly the Earth alone as the Earth and Moon\'s sky until the Moon\'s sphere, and on past it', () => {
    /* a transfer from 300 km up, 170° short of where the Moon will be four days on, sent at it by Lambert */
    const tof = 4 * 86400, m = moonAt(T0), at = moonAt(T0 + tof * 1000).r, h = unit(cross(m.r, m.v)), u = unit(at), w = cross(h, u);
    const c = Math.cos(170 * Math.PI / 180), sn = Math.sin(170 * Math.PI / 180);
    const r0 = scale(add(scale(u, c), scale(w, -sn)), 6678);
    const sol = lambertAlong(r0, at, tof, 398600.435507, h)!;
    const start = { body: 'earth' as const, t: T0, s: { r: r0, v: sol.v1 } };
    const both = buildTrajectory(start, [], { horizonMs: 8 * DAY, moon: moonAt });
    const alone = buildTrajectory<string>(start as never, [], { horizonMs: 8 * DAY, sky: earthAloneSky() });
    const into = both.segments.findIndex(g => g.end === 'soi-in');
    expect(into).toBe(0);
    expect(alone.segments[0]!.el).toEqual(both.segments[0]!.el);
    expect(alone.segments[0]!.t1).toBeGreaterThan(both.segments[0]!.t1);
    expect(alone.segments.every(g => g.body === 'earth')).toBe(true);
  });
});
