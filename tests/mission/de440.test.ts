/* The planets as the page carries them (data/de440, baked from JPL's DE440 by verification/tools/bake-de440.js): the files held to
   their record (verification/fixtures/de440.json) byte for byte, and flown by the page's own evaluator (src/lib/mission/de440.ts)
   against JPL's own test points for DE440 (testpo.440, the 2000-2100 points of the bodies the files hold), to JPL's criterion;
   their records meet at every join; and the planets' poles (pck00011, frames.ts) where the IAU puts them. */
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { bodyState, chebState, etOf, type De440Body, type De440Decade } from '../../src/lib/mission/de440';
import { iauPole } from '../../src/lib/mission/frames';
import type { IauPole } from '../../src/lib/mission/bodies';
import type { State } from '../../src/lib/types';
import { DEG, mag } from './helpers';

const ROOT = path.resolve(__dirname, '..', '..');
const record = JSON.parse(fs.readFileSync(path.join(ROOT, 'verification', 'fixtures', 'de440.json'), 'utf8'));
const index = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'de440', 'index.json'), 'utf8'));
const AU: number = index.au, DAY = 86400;
const decades: De440Decade[] = index.decades.map((d: { year: number; et0: number; et1: number; file: string; runs: De440Decade['runs'] }) => {
  const b = fs.readFileSync(path.join(ROOT, 'data', 'de440', d.file));
  const ab = new ArrayBuffer(b.length);
  new Uint8Array(ab).set(b);
  return { year: d.year, et0: d.et0, et1: d.et1, data: new Float64Array(ab), runs: d.runs };
});
const bodies: (De440Body & { name: string; pole?: IauPole })[] = index.bodies;
const body = (n: number) => bodies.find(b => b.target === n)!;
const at = (n: number, et: number): State => bodyState(decades.find(d => et < d.et1) ?? decades[decades.length - 1]!, body(n), et)!;

describe('DE440 as the page carries it', () => {
  it('is what was baked: every file to its record, byte for byte', () => {
    for (const f of record.files) {
      const b = fs.readFileSync(path.join(ROOT, f.file));
      expect(b.length, f.file).toBe(f.bytes);
      expect(crypto.createHash('sha256').update(b).digest('hex'), f.file).toBe(f.sha256);
    }
    expect(record.files.length).toBe(12);
  });

  it('gives JPL\'s own test points for 2000-2100, every one of the bodies it holds, to 1e-13 AU and AU a day', () => {
    /* testpo's numbers: 1-9 the planets (the barycentres of the systems, 3 the Earth, which the files do not hold), 11 the Sun,
       12 the solar system's barycentre, 13 the Earth-Moon barycentre; coordinates 1-3 position, 4-6 velocity */
    const lines = fs.readFileSync(path.join(ROOT, 'verification', 'fixtures', 'testpo-2000-2100.txt'), 'utf8').trim().split('\n');
    const kept = (n: number): State => n === 12 ? { r: { x: 0, y: 0, z: 0 }, v: { x: 0, y: 0, z: 0 } } : at(n === 11 ? 10 : n === 13 ? 3 : n, et);
    let et = 0, worstR = 0, worstV = 0;
    const seen = new Set<number>();
    for (const l of lines) {
      const [, , jed, t, c, x, v] = l.split(/\s+/);
      et = (Number(jed) - 2451545) * DAY;
      const a = kept(Number(t)), b = kept(Number(c)), k = Number(x);
      const q = (s: State) => [s.r.x, s.r.y, s.r.z, s.v.x * DAY, s.v.y * DAY, s.v.z * DAY][k - 1]! / AU;
      const d = Math.abs(q(a) - q(b) - Number(v));
      if (k <= 3) worstR = Math.max(worstR, d); else worstV = Math.max(worstV, d);
      seen.add(Number(t)); seen.add(Number(c));
    }
    expect(lines.length).toBe(record.measured.testpo.held);
    expect([...seen].sort((a, b) => a - b)).toEqual([1, 2, 4, 5, 6, 7, 8, 9, 11, 12, 13]);
    expect(worstR).toBeLessThanOrEqual(record.measured.testpo.worstAu);
    expect(worstV).toBeLessThanOrEqual(record.measured.testpo.worstAuPerDay);
    expect(worstR).toBeLessThan(1e-13);
    expect(worstV).toBeLessThan(1e-13);
  });

  it('meets itself at every join of two records, to the last bits of the distance, and gives nothing outside its decades', () => {
    let worst = 0;
    for (const d of decades) for (const b of bodies) {
      const run = d.runs[b.target]!;
      for (let k = 0; k + 1 < run.n; k++) {
        const et = run.init + (k + 1) * b.intlen;
        const x = chebState(d.data, run.offset + k * b.rsize, b.rsize, et), y = chebState(d.data, run.offset + (k + 1) * b.rsize, b.rsize, et);
        worst = Math.max(worst, Math.hypot(x.r.x - y.r.x, x.r.y - y.r.y, x.r.z - y.r.z) / mag(x.r));
      }
    }
    expect(worst).toBeLessThan(1e-14);
    const d = decades[0]!, run = d.runs[5]!, jup = body(5);
    expect(bodyState(d, jup, run.init - 1)).toBeNull();
    expect(bodyState(d, jup, run.init + run.n * jup.intlen + 1)).toBeNull();
    expect(bodyState(d, jup, run.init + run.n * jup.intlen)).not.toBeNull();
    /* each decade covers its ten years and a day more each side, in ET as the planner's clock gives it */
    for (const x of decades) for (const b of bodies) {
      const r = x.runs[b.target]!;
      expect(r.init).toBeLessThanOrEqual(etOf(Date.UTC(x.year, 0, 1)) - DAY);
      expect(r.init + r.n * b.intlen).toBeGreaterThanOrEqual(etOf(Date.UTC(x.year + 10, 0, 1)) + DAY);
    }
  });

  it('keeps time as the planner does: TDB taken for TT, by lunar.ts\'s ΔT', () => {
    expect(Math.abs(etOf(Date.UTC(2000, 0, 1, 12)) - 63.8)).toBeLessThan(1);
  });

  it('puts the planets\' poles where the IAU does: Mars as the 2009 model put it at J2000, Neptune by its own wobble, Venus and Uranus turned round', () => {
    const J2000 = Date.UTC(2000, 0, 1, 11, 58, 56);
    const radec = (p: { x: number; y: number; z: number }) => [((Math.atan2(p.y, p.x) / DEG) + 360) % 360, Math.asin(p.z) / DEG];
    /* pck00011's Mars (the 2018 model, with its slow terms) at J2000 is where the 2009 model's constant terms put it */
    const [raM, decM] = radec(iauPole(body(4).pole!, J2000));
    expect(Math.abs(raM! - 317.68143)).toBeLessThan(0.002);
    expect(Math.abs(decM! - 52.88650)).toBeLessThan(0.002);
    /* Neptune: 299.36° + 0.70° sin N, 43.46° − 0.51° cos N, N = 357.85° + 52.316° T */
    const T = 0.31, t = J2000 + T * 36525 * 86400e3, N = (357.85 + 52.316 * T) * DEG;
    const [raN, decN] = radec(iauPole(body(8).pole!, t));
    expect(Math.abs(raN! - (299.36 + 0.70 * Math.sin(N)))).toBeLessThan(1e-6);
    expect(Math.abs(decN! - (43.46 - 0.51 * Math.cos(N)))).toBeLessThan(1e-6);
    /* Venus and Uranus turn backwards: their spin poles are the opposite of the IAU's north */
    for (const [n, ra, dec] of [[2, 272.76, 67.16], [7, 257.311, -15.175]] as const) {
      const [a, d] = radec(iauPole(body(n).pole!, J2000));
      expect(body(n).pole!.spin).toBe(-1);
      expect(Math.abs(a! - (ra + 180) % 360)).toBeLessThan(1e-6);
      expect(Math.abs(d! + dec)).toBeLessThan(1e-6);
    }
    expect(body(4).pole!.spin).toBe(1);
  });
});
