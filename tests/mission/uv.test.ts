import { describe, expect, it } from 'vitest';
import { propagate, stumpff } from '../../src/lib/mission/uv';
import { stateFrom } from '../../src/lib/core/kepler-track';
import { elements, nuAfter, stateAt } from '../../src/lib/mission/conic';
import { GM_EARTH, GM_MOON } from '../../src/lib/mission/bodies';
import { angMom, dist, energy, mag, rng, worst } from './helpers';

describe('Stumpff functions', () => {
  it('series and closed forms meet at the switch, and C(0) = 1/2, S(0) = 1/6', () => {
    expect(stumpff(0)).toEqual({ C: 0.5, S: 1 / 6 });
    for (const z of [0.1, -0.1]) {
      const inside = stumpff(z * (1 - 1e-12)), outside = stumpff(z * (1 + 1e-12));
      expect(Math.abs(inside.S - outside.S) / inside.S).toBeLessThan(1e-12);
      expect(Math.abs(inside.C - outside.C) / inside.C).toBeLessThan(1e-12);
    }
    /* the defining identities at a few points away from zero */
    for (const z of [4, 25, 1e-3, -1e-3, -9, -100]) {
      const { C, S } = stumpff(z);
      const s = Math.sqrt(Math.abs(z));
      const Cw = z > 0 ? (1 - Math.cos(s)) / z : (1 - Math.cosh(s)) / z;
      const Sw = z > 0 ? (s - Math.sin(s)) / (s * s * s) : (Math.sinh(s) - s) / (s * s * s);
      expect(Math.abs(C - Cw) / Math.abs(Cw)).toBeLessThan(Math.abs(z) < 0.01 ? 1e-9 : 1e-13);
      expect(Math.abs(S - Sw) / Math.abs(Sw)).toBeLessThan(Math.abs(z) < 0.01 ? 1e-6 : 1e-13);
    }
  });
});

describe('universal-variable propagation', () => {
  /* The independent reference: the Moon pages' own elliptic Kepler code (public/core/propagator.js, moved verbatim as
     src/lib/core/kepler-track.ts), which solves Kepler's equation in E and shares nothing with uv.ts. */
  it('agrees with Kepler\'s equation on 10,000 elliptic orbits, out to ten periods', () => {
    const R = rng(1), W = worst();
    for (let k = 0; k < 10000; k++) {
      const mu = k % 5 === 0 ? GM_MOON : GM_EARTH;
      const rmin = mu === GM_MOON ? 1800 : 6600;
      const rp = rmin * (1 + 4 * R()), e = k % 10 === 0 ? 1e-9 * R() : 0.97 * R() ** 2;
      const a = rp / (1 - e);
      const el = { a, e, i: 180 * R(), raan: 360 * R(), argp: 360 * R(), M: 360 * R(), epoch: 0 };
      const P = 2 * Math.PI * Math.sqrt(a * a * a / mu);
      const dt = (R() * 20 - 10) * P;
      const s0 = stateFrom(el, mu, 0)!, s1 = stateFrom(el, mu, dt * 1000)!;
      const out = propagate(s0, dt, mu)!;
      W.see(dist(out.r, s1.r) / mag(s1.r), `k ${k} e ${e} dt/P ${dt / P}`);
    }
    expect(W.value, W.at).toBeLessThan(2e-11);
  });

  it('keeps energy and angular momentum on hyperbolic and near-parabolic arcs, forwards and back', () => {
    const R = rng(2), We = worst(), Wh = worst(), Wb = worst();
    for (let k = 0; k < 4000; k++) {
      const mu = k % 3 === 0 ? GM_MOON : GM_EARTH;
      const r0 = (mu === GM_MOON ? 1800 : 6600) * (1 + 3 * R());
      const vEsc = Math.sqrt(2 * mu / r0);
      const v = vEsc * (k % 4 === 0 ? 1 + 1e-7 * (R() - 0.5) : 1 + 2 * R());   // a quarter straddle the parabola
      const dir = Math.PI * R();                                                // flight-path direction in the plane
      const s0 = { r: { x: r0, y: 0, z: 0 }, v: { x: v * Math.cos(dir) * 0.6, y: v * Math.sin(dir), z: v * Math.cos(dir) * 0.8 } };
      const dt = 86400 * 5 * R();
      const out = propagate(s0, dt, mu)!;
      const E0 = energy(s0, mu), E1 = energy(out, mu);
      We.see(Math.abs(E1 - E0) / (mu / r0), 'energy ' + k);
      const h0 = angMom(s0), h1 = angMom(out);
      Wh.see(dist(h0, h1) / mag(h0), 'h ' + k);
      const back = propagate(out, -dt, mu)!;
      Wb.see(dist(back.r, s0.r) / r0, 'back ' + k);
    }
    expect(We.value, We.at).toBeLessThan(1e-11);
    expect(Wh.value, Wh.at).toBeLessThan(1e-11);
    expect(Wb.value, Wb.at).toBeLessThan(1e-9);
  });

  it('composes: two steps land where one does, on all three kinds of conic', () => {
    const R = rng(3), W = worst();
    for (let k = 0; k < 3000; k++) {
      const r0 = 7000 + 30000 * R(), vc = Math.sqrt(GM_EARTH / r0);
      const v = vc * (0.4 + 1.4 * R());
      const s0 = { r: { x: r0, y: 100 * R(), z: -50 * R() }, v: { x: 0.2 * v * (R() - 0.5), y: v, z: 0.3 * v * (R() - 0.5) } };
      const t1 = 40000 * R(), t2 = 40000 * R();
      const one = propagate(s0, t1 + t2, GM_EARTH)!;
      const two = propagate(propagate(s0, t1, GM_EARTH)!, t2, GM_EARTH)!;
      W.see(dist(one.r, two.r) / Math.max(mag(one.r), 1), 'k ' + k);
    }
    expect(W.value, W.at).toBeLessThan(1e-10);
  });

  it('agrees with the conic\'s own anomaly on hyperbolas (Kepler\'s hyperbolic equation, solved apart)', () => {
    const R = rng(4), W = worst();
    for (let k = 0; k < 3000; k++) {
      const r0 = 2000 + 20000 * R(), vEsc = Math.sqrt(2 * GM_MOON / r0);
      const s0 = { r: { x: r0 * 0.6, y: r0 * 0.8, z: 0 }, v: { x: -vEsc * 0.3, y: vEsc * (1.05 + R()) * 0.7, z: vEsc * 0.4 * R() } };
      const el = elements(s0, GM_MOON);
      if (el.e <= 1.0001) continue;
      const dt = 3600 * 24 * R();
      const nu1 = nuAfter(el, el.nu, dt);
      const want = stateAt(el, nu1);
      const got = propagate(s0, dt, GM_MOON)!;
      W.see(dist(want.r, got.r) / mag(want.r), 'k ' + k);
    }
    expect(W.value, W.at).toBeLessThan(1e-10);
  });

  it('refuses what cannot be propagated, and returns the state unchanged for no time', () => {
    expect(propagate({ r: { x: 0, y: 0, z: 0 }, v: { x: 1, y: 0, z: 0 } }, 10, GM_EARTH)).toBeNull();
    expect(propagate({ r: { x: 7000, y: 0, z: 0 }, v: { x: 0, y: NaN, z: 0 } }, 10, GM_EARTH)).toBeNull();
    const s = { r: { x: 7000, y: 1, z: 2 }, v: { x: 0, y: 7.5, z: 0.1 } };
    const same = propagate(s, 0, GM_EARTH)!;
    expect(same.r).toEqual(s.r);
    expect(same.v).toEqual(s.v);
  });
});
