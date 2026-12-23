/* The orbit wanted about the planets and their moons (src/lib/mission/wanted.ts, in the sky about the Sun that the page flies in):
   which bodies it is offered about, the frame its angles are to, its presets, and a transfer to each preset about every one of
   those bodies, flown with the plan and held apart from the solver by the state it ends in. */
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { buildTrajectory, type PatchOptions, type Start } from '../../src/lib/mission/patched';
import { solarSky } from '../../src/lib/mission/solar';
import type { MoonRecord } from '../../src/lib/mission/moons';
import type { De440Decade, De440Index } from '../../src/lib/mission/de440';
import { moonAt } from '../../src/lib/mission/ephem';
import { stateFromElements } from '../../src/lib/mission/conic';
import { propagate } from '../../src/lib/mission/uv';
import { applyDv } from '../../src/lib/mission/node';
import { poleOf } from '../../src/lib/mission/frames';
import {
  bodyFrame, ceiling, downTo, dragTo, flyToward, geometry, lowHeight, lowest, offered, preset, presetsFor, targetOf, toward, wantedOf, type Around, type Wanted
} from '../../src/lib/mission/wanted';
import { cross, dot, norm, scale, sub, unit } from '../../src/lib/mission/vec';
import { otherBody, presetName, presetTitle, wantedFrame, WANTED_NOT_HERE } from '../../src/lib/text/mission/words';
import { DEG } from './helpers';

const ROOT = path.resolve(__dirname, '..', '..');
const json = (...p: string[]) => JSON.parse(fs.readFileSync(path.join(ROOT, 'data', ...p), 'utf8'));
const index: De440Index = json('de440', 'index.json');
const decade = (year: number): De440Decade => {
  const d = index.decades.find(x => x.year === year)!, b = fs.readFileSync(path.join(ROOT, 'data', 'de440', d.file));
  const ab = new ArrayBuffer(b.length);
  new Uint8Array(ab).set(b);
  return { year, et0: d.et0, et1: d.et1, data: new Float64Array(ab), runs: d.runs };
};
const SKY = solarSky(index, [decade(2020)], moonAt, json('moons.json').moons as MoonRecord[]);
const AT = SKY as unknown as Around;
const T0 = Date.UTC(2028, 2, 1), DAY = 86400_000;
const opts = { horizonMs: 20 * DAY, moon: moonAt, sky: SKY } as unknown as PatchOptions;
/** every body a craft can be about there, but the Earth and the Moon, which wanted.test.ts has */
const THERE = Object.values(SKY.bodies).filter(b => b.id !== 'earth' && b.id !== 'moon' && b.patched !== false && offered(b)).map(b => b.id);

/** a craft in an orbit inclined to its body's equator, somewhat over the low one */
const craftAbout = (id: string): Start => {
  const B = SKY.bodies[id]!, h = Math.min(lowHeight(B) * 1.5, 0.6 * ceiling(id, AT));
  return { body: id, t: T0, s: stateFromElements({ rp: B.R + h, ra: B.R + h * 1.2, i: 0.7, raan: 1.3, argp: 0.4, nu: 2 }, B.mu) } as unknown as Start;
};

describe('the orbit wanted among the planets', () => {
  it('is offered about every planet and moon a craft can be about, and not about the Sun', () => {
    expect(THERE).toEqual(expect.arrayContaining(['mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'io', 'europa', 'ganymede', 'callisto', 'titan', 'triton', 'charon']));
    expect(THERE).toHaveLength(8 + 15);
    expect(offered(SKY.bodies.sun!)).toBe(false);
    expect(presetsFor(SKY.bodies.sun!)).toEqual([]);
    expect(WANTED_NOT_HERE('Sun')).toContain('goes round the Sun');
  });

  it('has its angles to the body\'s own equator, and reads back the orbit a craft is on', () => {
    for (const id of THERE) {
      const F = bodyFrame(id, T0, AT), z = poleOf(SKY.bodies[id]!, T0);
      expect(norm(sub(F.z, z)), id).toBeLessThan(1e-15);
      expect(Math.abs(F.x.z), id).toBeLessThan(1e-15);                       // x in the Earth's equator of J2000 too: the node
      const st = craftAbout(id) as unknown as { s: Start['s'] }, w = wantedOf(st.s, id, T0, AT), T = targetOf(w, T0, AT);
      const h = unit(cross(st.s.r, st.s.v));
      expect(Math.abs(Math.cos(w.i) - dot(h, z)), id).toBeLessThan(1e-12);
      const back = stateFromElements({ ...T, nu: 0 }, 1);
      expect(norm(sub(unit(cross(back.r, back.v)), h)), id).toBeLessThan(1e-9);
      expect(T.rp - (SKY.bodies[id]!.R + w.hp), id).toBeCloseTo(0, 6);
    }
  });

  it('has low circles over the poles and the equator, clear of the ground, the air and any moon; coming down only where there is air', () => {
    const heights: Record<string, number> = { mercury: 100, venus: 300, mars: 225, jupiter: 3600, saturn: 3000, uranus: 1300, neptune: 1200, titan: 1370, europa: 100 };
    for (const [id, h] of Object.entries(heights)) expect([id, lowHeight(SKY.bodies[id]!)]).toEqual([id, h]);
    expect(['venus', 'mars', 'jupiter', 'titan'].map(id => downTo(SKY.bodies[id]!))).toEqual([130, 55, -70, 1200]);
    expect(downTo(SKY.bodies.earth!)).toBe(50);
    for (const id of THERE) {
      const B = SKY.bodies[id]!, from = wantedOf((craftAbout(id) as unknown as { s: Start['s'] }).s, id, T0, AT), ids = presetsFor(B);
      expect(ids, id).toEqual(B.floorKind === 'atmosphere' ? ['low-polar', 'low-equatorial', 'deorbit'] : ['low-polar', 'low-equatorial']);
      for (const p of ['geo', 'gto', 'molniya', 'graveyard', 'lunar-polar', 'lunar-equatorial'] as const) expect(preset(p, from, null, AT), id + ' ' + p).toBeNull();
      if (B.floorKind === 'surface') expect(preset('deorbit', from, null, AT), id).toBeNull();
      const polar = preset('low-polar', from, null, AT)!;
      expect(B.R + polar.hp, id).toBeGreaterThan(B.floor);
      expect(polar.ha, id).toBeLessThanOrEqual(ceiling(id, AT));
      expect([polar.i, polar.raan, preset('low-equatorial', from, null, AT)!.i], id).toEqual([90 * DEG, from.raan, 0]);
      for (const p of ids) { expect(presetName(p, B)).toBeTruthy(); expect(presetTitle(p, B)).not.toMatch(/undefined|NaN|-\d/); }
    }
  });

  it('is reached, about every one of them and for every preset, by burns that end the craft on it', () => {
    for (const id of THERE) {
      const st = craftAbout(id), s0 = (st as unknown as { s: Start['s'] }).s, B = SKY.bodies[id]!, tr = buildTrajectory(st, [], opts), from = wantedOf(s0, id, T0, AT);
      for (const p of presetsFor(B)) {
        const what = id + ' ' + p, w = preset(p, from, null, AT)!, t = toward(tr, w)!;
        const c = t.candidates.find(x => x.fits)!.c, f = flyToward(st, [], c, t, id, opts);
        expect(f.reached, what).toBe(true);
        expect(f.ended, what).toBe(p === 'deorbit' ? 'reentry' : 'horizon');
        expect(f.about, what).toBe(id);
        /* the burns given to the craft here, two-body: its apsides and its inclination to the body's pole are the ones asked for */
        let s = s0, at = T0;
        for (const b of c.burns) { s = applyDv(propagate(s, (b.t - at) / 1000, B.mu)!, b.dv); at = b.t; }
        const got = wantedOf(s, id, T0, AT);
        expect(Math.abs(got.hp - w.hp), what).toBeLessThan(1);
        expect(Math.abs(got.ha - w.ha), what).toBeLessThan(1);
        expect(Math.abs(got.i - w.i), what).toBeLessThan(2e-4);
      }
    }
  });

  it('is dragged about Mars as about the Earth: Ap to the ceiling and no farther, Pe to the ground, under a giant\'s level into its air', () => {
    const w: Wanted = { body: 'mars', hp: 400, ha: 9000, i: 40 * DEG, raan: 1, argp: 2 }, g = geometry(w, T0, 256, AT);
    expect(Math.abs(norm(g.pe) - SKY.bodies.mars!.R - 400)).toBeLessThan(1e-6);
    for (const h of ['pe', 'ap', 'an', 'tilt'] as const) {
      const d = dragTo(w, h, g[h], T0, false, AT);
      for (const k of ['hp', 'ha', 'i', 'raan', 'argp'] as const) expect(Math.abs(d[k] - w[k]), h + ' ' + k).toBeLessThan(1e-6);
    }
    expect(dragTo(w, 'ap', scale(g.ap, 1e4), T0, false, AT).ha).toBe(ceiling('mars', AT));
    expect(dragTo(w, 'pe', scale(g.pe, 0.01), T0, false, AT).hp).toBe(0);
    const j: Wanted = { ...w, body: 'jupiter', hp: 5000, ha: 9000 };
    expect(dragTo(j, 'pe', scale(geometry(j, T0, 256, AT).pe, 0.01), T0, false, AT).hp).toBe(lowest(SKY.bodies.jupiter!));
    expect(lowest(SKY.bodies.jupiter!)).toBe(-70);
  });

  it('says what its heights and angles are from, and why there is no transfer from another body', () => {
    expect(wantedFrame('mars', SKY.bodies.mars)).toMatch(/above the surface; angles are to Mars’s equator/);
    expect(wantedFrame('jupiter', SKY.bodies.jupiter)).toMatch(/1 bar.*Jupiter’s equator/);
    expect(otherBody('Mars', 'Sun')).toBe('An orbit transfer is about one body. The orbit you want is about Mars, and after the plan’s last node the craft goes round the Sun.');
    expect(otherBody(undefined, 'Earth')).toContain('not in the plan');
    expect(otherBody('Moon', 'Earth')).toContain('a trip between the Earth and the Moon is not one');
  });
});
