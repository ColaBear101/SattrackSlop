import { describe, expect, it } from 'vitest';
import path from 'node:path';
import { createRequire } from 'node:module';
import { lambert, lambertAlong, tMin, tofOfX } from '../../src/lib/mission/lambert';
import { propagate } from '../../src/lib/mission/uv';
import { GM_EARTH, GM_MOON } from '../../src/lib/mission/bodies';
import { cross, dot, norm } from '../../src/lib/mission/vec';
import { DEG, dist, mag, rng, worst } from './helpers';
import type { Vec3 } from '../../src/lib/types';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(import.meta.dirname, '..', '..');

/* A random pair of positions: radii from 6,600 to 400,000 km, the transfer angle anywhere but within 1° of 0 or 180°
   (there the plane of the transfer is undefined and every solver refuses or wanders). */
function geometry(R: () => number) {
  const r1n = 6600 * Math.pow(60, R()), r2n = 6600 * Math.pow(60, R());
  let ang: number;
  do { ang = (1 + 358 * R()) * DEG; } while (Math.abs(ang - Math.PI) < DEG);
  const tilt = (R() - 0.5) * Math.PI, spin = 2 * Math.PI * R();
  /* r1 on a tilted great circle at angle 0, r2 at `ang` along it */
  const ex = { x: Math.cos(spin), y: Math.sin(spin), z: 0 };
  const ey = { x: -Math.sin(spin) * Math.cos(tilt), y: Math.cos(spin) * Math.cos(tilt), z: Math.sin(tilt) };
  const r1: Vec3 = { x: r1n * ex.x, y: r1n * ex.y, z: r1n * ex.z };
  const r2: Vec3 = { x: r2n * (Math.cos(ang) * ex.x + Math.sin(ang) * ey.x), y: r2n * (Math.cos(ang) * ex.y + Math.sin(ang) * ey.y), z: r2n * (Math.cos(ang) * ex.z + Math.sin(ang) * ey.z) };
  /* a reference time: the half period of the ellipse whose apsides are the two radii */
  const a = (r1n + r2n) / 2;
  return { r1, r2, ang, tH: Math.PI * Math.sqrt(a * a * a / GM_EARTH) };
}

describe('Izzo\'s Lambert solver', () => {
  it('flies back: 20,000 direct transfers, both senses, land on r2 at the time asked with the velocity it gives', () => {
    const R = rng(21), Wr = worst(), Wv = worst();
    let solved = 0;
    for (let k = 0; k < 20000; k++) {
      const g = geometry(R);
      const tof = g.tH * (0.05 + 3 * R());
      const prograde = R() < 0.5;
      const sol = lambert(g.r1, g.r2, tof, GM_EARTH, { prograde });
      if (!sol) continue;
      solved++;
      const end = propagate({ r: g.r1, v: sol.v1 }, tof, GM_EARTH)!;
      Wr.see(dist(end.r, g.r2) / mag(g.r2), `k ${k} ang ${g.ang / DEG} tof/tH ${tof / g.tH}`);
      Wv.see(dist(end.v, sol.v2) / mag(sol.v2), `k ${k}`);
      /* the sense asked for: the transfer's angular momentum has the sign of z it should */
      const hz = cross(g.r1, sol.v1).z;
      expect(prograde ? hz >= -1e-9 * mag(g.r1) * mag(sol.v1) : hz <= 1e-9 * mag(g.r1) * mag(sol.v1), 'sense k ' + k).toBe(true);
    }
    expect(solved).toBe(20000);
    expect(Wr.value, Wr.at).toBeLessThan(1e-10);
    expect(Wv.value, Wv.at).toBeLessThan(1e-9);
  });

  it('solves multi-revolution transfers on both branches above the least time, and refuses below it', () => {
    const R = rng(22), W = worst();
    let solved = 0, refused = 0;
    for (let k = 0; k < 4000; k++) {
      const g = geometry(R);
      const M = 1 + (k % 3);
      const tof = g.tH * (2 * M + 0.5 + 6 * R());
      for (const lowPath of [true, false]) {
        const sol = lambert(g.r1, g.r2, tof, GM_EARTH, { revs: M, lowPath, prograde: true });
        if (!sol) { refused++; continue; }
        solved++;
        const end = propagate({ r: g.r1, v: sol.v1 }, tof, GM_EARTH)!;
        W.see(dist(end.r, g.r2) / mag(g.r2), `k ${k} M ${M} low ${lowPath}`);
      }
    }
    expect(solved).toBeGreaterThan(6000);
    expect(W.value, W.at).toBeLessThan(1e-9);
    /* below the least time of M revolutions there is no M-revolution solution */
    const g = geometry(rng(23));
    const c = norm({ x: g.r2.x - g.r1.x, y: g.r2.y - g.r1.y, z: g.r2.z - g.r1.z }), s = (mag(g.r1) + mag(g.r2) + c) / 2;
    const lambda = Math.sqrt(1 - c / s) * (cross(g.r1, g.r2).z < 0 ? -1 : 1);
    const tm = tMin(lambda, 2);
    const tofMin = tm.T / Math.sqrt(2 * GM_EARTH / (s * s * s));
    expect(lambert(g.r1, g.r2, tofMin * 0.999, GM_EARTH, { revs: 2 })).toBeNull();
    expect(lambert(g.r1, g.r2, tofMin * 1.01, GM_EARTH, { revs: 2 })).not.toBeNull();
    /* at the least time, dT/dx is zero: the time a little either side of x is higher */
    expect(tofOfX(tm.x + 1e-4, lambda, 2)).toBeGreaterThan(tm.T);
    expect(tofOfX(tm.x - 1e-4, lambda, 2)).toBeGreaterThan(tm.T);
    expect(refused).toBeGreaterThanOrEqual(0);
  });

  it('is its own reverse: the way back in the same time, flown the other sense, is the velocities negated and swapped', () => {
    const R = rng(24), W = worst();
    for (let k = 0; k < 3000; k++) {
      const g = geometry(R);
      const tof = g.tH * (0.2 + 2 * R());
      const a = lambert(g.r1, g.r2, tof, GM_EARTH, { prograde: true })!;
      const b = lambert(g.r2, g.r1, tof, GM_EARTH, { prograde: false })!;
      W.see(dist(b.v1, { x: -a.v2.x, y: -a.v2.y, z: -a.v2.z }) / mag(a.v2) + dist(b.v2, { x: -a.v1.x, y: -a.v1.y, z: -a.v1.z }) / mag(a.v1), 'k ' + k);
    }
    expect(W.value, W.at).toBeLessThan(1e-10);
  });

  it('approaches the Hohmann transfer as the angle approaches 180° and the time the Hohmann half period', () => {
    const r1 = 6678.137, r2 = 42164.137;
    const vH = Math.sqrt(2 * GM_EARTH * r2 / (r1 * (r1 + r2)));
    const tH = Math.PI * Math.sqrt(((r1 + r2) / 2) ** 3 / GM_EARTH);
    let last = Infinity;
    for (const off of [10, 3, 1, 0.3, 0.1]) {
      const ang = (180 - off) * DEG;
      const sol = lambert({ x: r1, y: 0, z: 0 }, { x: r2 * Math.cos(ang), y: r2 * Math.sin(ang), z: 0 }, tH, GM_EARTH)!;
      const gap = Math.abs(mag(sol.v1) - vH);
      expect(gap).toBeLessThan(last);
      last = gap;
    }
    expect(last / vH).toBeLessThan(1e-3);
  });

  it('refuses the degenerate cases: positions in line with the centre, equal positions, no time', () => {
    expect(lambert({ x: 7000, y: 0, z: 0 }, { x: -8000, y: 0, z: 0 }, 3000, GM_EARTH)).toBeNull();
    expect(lambert({ x: 7000, y: 0, z: 0 }, { x: 14000, y: 0, z: 0 }, 3000, GM_EARTH)).toBeNull();
    expect(lambert({ x: 7000, y: 1, z: 0 }, { x: 7000, y: 1, z: 0 }, 3000, GM_EARTH)).toBeNull();
    expect(lambert({ x: 7000, y: 0, z: 0 }, { x: 0, y: 8000, z: 0 }, 0, GM_EARTH)).toBeNull();
  });

  it('lambertAlong goes round the way the orbit being left does, also in a plane through the pole', () => {
    const R = rng(25);
    for (let k = 0; k < 2000; k++) {
      const g = geometry(R);
      const href = k % 2 ? cross(g.r1, g.r2) : { x: -cross(g.r1, g.r2).x, y: -cross(g.r1, g.r2).y, z: -cross(g.r1, g.r2).z };
      const sol = lambertAlong(g.r1, g.r2, g.tH * (0.3 + R()), GM_EARTH, href)!;
      expect(dot(cross(g.r1, sol.v1), href)).toBeGreaterThan(0);
    }
    /* a polar plane: r1 and r2 both in the x-z plane, so the transfer normal has no z */
    const r1 = { x: 7000, y: 0, z: 0 }, r2 = { x: 0, y: 0, z: 9000 };
    for (const sign of [1, -1]) {
      const href = { x: 0, y: -sign, z: 0 };
      const sol = lambertAlong(r1, r2, 3000, GM_EARTH, href)!;
      expect(dot(cross(r1, sol.v1), href)).toBeGreaterThan(0);
    }
  });
});

describe('Izzo against an independent solver (verification/reference/lambert-uv.js, universal variables by bisection)', () => {
  it('agrees on 10,000 direct transfers, short way and long way, about the Earth and the Moon', () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const ref: any = require(path.join(ROOT, 'verification', 'reference', 'lambert-uv.js'));
    const R = rng(26), W = worst();
    let compared = 0;
    for (let k = 0; k < 10000; k++) {
      const g = geometry(R);
      const mu = k % 5 === 0 ? GM_MOON : GM_EARTH;
      const tof = g.tH * Math.sqrt(GM_EARTH / mu) * (0.2 + 2.5 * R());
      const n = cross(g.r1, g.r2);
      /* the reference speaks of the short and the long way; Izzo of the sense about z: the short way's sense is n.z's */
      const longWay = R() < 0.5;
      const prograde = longWay ? n.z < 0 : n.z >= 0;
      const a = lambert(g.r1, g.r2, tof, mu, { prograde });
      const b = ref.lambertUV(g.r1, g.r2, tof, mu, { longWay });
      if (!a || !b) continue;
      compared++;
      W.see(dist(a.v1, b.v1) / mag(a.v1) + dist(a.v2, b.v2) / mag(a.v2), `k ${k} long ${longWay}`);
    }
    expect(compared).toBeGreaterThan(9000);
    expect(W.value, W.at).toBeLessThan(1e-8);
  });
});
