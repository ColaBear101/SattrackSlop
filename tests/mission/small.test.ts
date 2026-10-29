/* The small bodies (src/lib/mission/small.ts, data/small-bodies.json, baked by verification/tools/bake-small-bodies.js): held to
   their record and its rule; flown two-body within their recorded misses of JPL's ephemeris at Horizons's places, their velocity
   the derivative of their place and their energy their orbit's; found by the search box's words. And one picked, in the sky about
   the Sun: the Sun's child where its elements put it, the planets unmoved by it, searched for on bounds that hold it, and met by a
   transfer from the Earth sent at it. */
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { findSmall, smallAt, smallAtTdb, smallBodies, smallId, smallName, smallState, AU, type SmallTable } from '../../src/lib/mission/small';
import { solarSky } from '../../src/lib/mission/solar';
import { buildTrajectory } from '../../src/lib/mission/patched';
import type { De440Decade, De440Index } from '../../src/lib/mission/de440';
import { moonAt } from '../../src/lib/mission/ephem';
import { lambertAlong } from '../../src/lib/mission/lambert';
import { add, cross, norm, scale, sub, unit } from '../../src/lib/mission/vec';

const ROOT = path.resolve(__dirname, '..', '..');
const read = (f: string) => fs.readFileSync(path.join(ROOT, f));
const TABLE: SmallTable = JSON.parse(read('data/small-bodies.json').toString('utf8'));
const BODIES = smallBodies(TABLE);
const RECORD = JSON.parse(read('verification/fixtures/small-bodies.json').toString('utf8'));
const POINTS = JSON.parse(read('verification/fixtures/small-bodies-horizons.json').toString('utf8')).bodies as Record<string, number[][]>;
const index: De440Index = JSON.parse(read('data/de440/index.json').toString('utf8'));
const MU = index.bodies.find(b => b.target === 10)!.gm;
const decade = (year: number): De440Decade => {
  const d = index.decades.find(x => x.year === year)!, b = read('data/de440/' + d.file);
  const ab = new ArrayBuffer(b.length);
  new Uint8Array(ab).set(b);
  return { year, et0: d.et0, et1: d.et1, data: new Float64Array(ab), runs: d.runs };
};
const DECADES = [decade(2020), decade(2030)];
const DAY = 86400_000, T0 = Date.UTC(2026, 10, 1);
const byId = (id: string) => BODIES.find(b => b.id === id)!;

describe('the small bodies', () => {
  it('are the record\'s, file for file, by its rule and in its counts', () => {
    for (const f of RECORD.files) expect(crypto.createHash('sha256').update(read(f.file)).digest('hex'), f.file).toBe(f.sha256);
    const n = { asteroids: 0, nea: 0, comets: 0 };
    for (const b of BODIES) {
      if (b.kind === 'comet') {
        n.comets++;
        expect(b.id, b.name).toMatch(/^\d+P$/);
        expect(b.name, b.name).not.toMatch(/-[A-Z]{1,2}$/);
      } else {
        n[b.kind === 'nea' ? 'nea' : 'asteroids']++;
        expect(b.H! <= 11 || (b.q <= 1.3 && b.H! <= 18), b.name).toBe(true);
        expect(b.kind === 'nea', b.name).toBe(b.q <= 1.3);
      }
      expect(b.e, b.name).toBeLessThan(1);
      expect(b.R, b.name).toBeGreaterThan(0);
      expect(b.gm, b.name).toBeGreaterThan(0);
    }
    expect({ ...n, total: BODIES.length }).toEqual(RECORD.counts);
    expect(new Set(BODIES.map(b => b.id)).size).toBe(BODIES.length);
    /* Pluto is the sky's own, from DE440 */
    expect(BODIES.some(b => b.id === '134340')).toBe(false);
  });

  it('fly two-body within their recorded misses of JPL\'s ephemeris, which has every planet\'s pull', () => {
    for (const c of RECORD.checks) {
      const b = byId(c.id), at = POINTS[c.id]!;
      expect(at.length, c.id).toBe(c.misses.length);
      at.forEach(([jd, x, y, z], k) => {
        expect(norm(sub(smallAtTdb(b, jd!, MU).r, { x: x!, y: y!, z: z! })), `${c.name} ${c.misses[k].days} d`).toBeLessThanOrEqual(c.misses[k].km + 0.1);
      });
      /* at the epoch the elements are JPL's own state, to the digits they are printed with */
      expect(c.misses[0].km, c.name).toBeLessThan(100);
    }
  });

  it('move as their places do, and keep the energy of their orbit', () => {
    for (const id of ['1', '433', '3200', '1P', '2P', '67P']) {
      const b = byId(id), a = b.q * AU / (1 - b.e);
      for (const jd of [b.epoch, b.tp, b.tp + 0.5, 2461345.5, 2470000.5]) {
        const t = jd - 2451545, h = 1 / 86400, p = smallAt(b, t - h, MU).r, q = smallAt(b, t + h, MU).r, s = smallAt(b, t, MU);
        expect(norm(sub(s.v, scale(sub(q, p), 0.5))), b.name).toBeLessThan(1e-6 * norm(s.v));
        const energy = norm(s.v) ** 2 / 2 - MU / norm(s.r);
        expect(Math.abs(energy + MU / (2 * a)), b.name).toBeLessThan(1e-9 * MU / a);
      }
      /* at perihelion, at q */
      expect(Math.abs(norm(smallAtTdb(b, b.tp, MU).r) - b.q * AU), b.name).toBeLessThan(1e-6 * b.q * AU);
    }
  });

  it('are found by a name or a designation, the designation given whole first', () => {
    expect(findSmall(BODIES, 'eros')[0]!.id).toBe('433');
    expect(findSmall(BODIES, '433')[0]!.id).toBe('433');
    expect(findSmall(BODIES, 'ceres')[0]!.id).toBe('1');
    expect(findSmall(BODIES, '1p')[0]!.id).toBe('1P');
    expect(findSmall(BODIES, 'Halley')[0]!.id).toBe('1P');
    expect(findSmall(BODIES, '  CHURYUMOV  ')[0]!.id).toBe('67P');
    expect(findSmall(BODIES, 'phaethon')[0]!.id).toBe('3200');
    expect(smallName(byId('433'))).toBe('433 Eros');
    expect(smallName(byId('1P'))).toBe('1P/Halley');
    /* the order is the rule's, not the table's: a designation given whole before a name that starts with it, and a name that starts
       with the words before one that holds them, wherever each is in the list */
    const fake = (id: string, name: string) => ({ ...byId('433'), id, name });
    const L = [fake('7', 'Monteros'), fake('8', '433 Hopeful'), fake('433', 'Eros')];
    expect(findSmall(L, '433').map(b => b.id)).toEqual(['433', '8']);
    expect(findSmall(L, 'eros').map(b => b.id)).toEqual(['433', '7']);
    expect(findSmall(BODIES, '')).toEqual([]);
    expect(findSmall(BODIES, 'no such body anywhere')).toEqual([]);
    expect(findSmall(BODIES, 'a', 5)).toHaveLength(5);
  });
});

describe('a small body picked, in the sky about the Sun', () => {
  const EROS = byId('433'), WITH = solarSky(index, DECADES, moonAt, [], [EROS]), WITHOUT = solarSky(index, DECADES, moonAt);
  const id = smallId(EROS), B = WITH.bodies[id]!;

  it('is a child of the Sun, where its elements put it, and moves no planet', () => {
    expect(B.parent).toBe('sun');
    expect(WITH.children.sun!.map(c => c.id)).toContain(id);
    expect(B.R).toBe(EROS.R);
    expect(B.mu).toBe(EROS.gm);
    for (const t of [T0, T0 + 400 * DAY]) {
      expect(WITH.stateOf(id, t)).toEqual(smallState(EROS, t, MU));
      for (const p of ['earth', 'mars', 'jupiter']) expect(WITH.stateOf(p, t)).toEqual(WITHOUT.stateOf(p, t));
    }
    /* Laplace's sphere, a few hundred km for a body 17 km across */
    expect(B.soi).toBeGreaterThan(100);
    expect(B.soi).toBeLessThan(1000);
  });

  it('is searched for on bounds that hold it, its sphere never stepped over', () => {
    const S = B.search!;
    for (let t = T0; t < T0 + 3 * 365 * DAY; t += 2 * DAY) {
      const s = WITH.stateOf(id, t), r = norm(s.r);
      expect(r).toBeGreaterThanOrEqual(S.nearest);
      expect(r).toBeLessThanOrEqual(S.farthest);
      expect(norm(s.v)).toBeLessThanOrEqual(S.vmax);
    }
    /* the search's least step crosses a tenth of its sphere at its top speed */
    expect(S.minStep * S.vmax).toBeLessThanOrEqual(0.1 * B.soi + 1e-9);
  });

  it('is met by a transfer from just outside the Earth\'s sphere sent at it', () => {
    const t0 = Date.UTC(2027, 0, 15), tof = 200 * 86400, t1 = t0 + tof * 1000;
    const E = WITH.stateOf('earth', t0), r0 = add(E.r, scale(unit(cross(E.r, { x: 0, y: 0, z: 1 })), 1.2e6));
    const sol = lambertAlong(r0, WITH.stateOf(id, t1).r, tof, MU, cross(E.r, E.v))!;
    const tr = buildTrajectory<string>({ body: 'sun', t: t0, s: { r: r0, v: sol.v1 } }, [], { horizonMs: tof * 1000 + 30 * DAY, maxSegments: 24, sky: WITH });
    expect(tr.segments.map(g => g.body)).toContain(id);
    const into = tr.segments.findIndex(g => g.body === id);
    /* it enters the sphere the time a sphere a few hundred km across takes at the speed it comes in, before the instant aimed at */
    expect(t1 - tr.segments[into]!.t0).toBeGreaterThan(0);
    expect(t1 - tr.segments[into]!.t0).toBeLessThan(600e3);
  });
});
