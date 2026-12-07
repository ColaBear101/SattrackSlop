import { describe, expect, it } from 'vitest';
import { elements, stateAt, stateFromElements, timeBetween, timeFromPeri, nuAfter, sample, radiusAt, nuOfDirection, E_CIRC } from '../../src/lib/mission/conic';
import { propagate } from '../../src/lib/mission/uv';
import { GM_EARTH, GM_MOON } from '../../src/lib/mission/bodies';
import { DEG, dist, mag, rng, worst } from './helpers';

const TWO_PI = 2 * Math.PI;
const angDiff = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

describe('elements from a state', () => {
  it('round-trips through stateAt on ellipses, near-circles, the equator, retrograde planes and hyperbolas', () => {
    const R = rng(11), W = worst();
    for (let k = 0; k < 20000; k++) {
      const mu = k % 4 === 0 ? GM_MOON : GM_EARTH;
      const rp = (mu === GM_MOON ? 1800 : 6600) * (1 + 5 * R());
      const kind = k % 5;
      const e = kind === 0 ? 0 : kind === 1 ? 1e-9 * R() : kind === 2 ? 0.95 * R() : kind === 3 ? 1.0001 + 3 * R() : 0.3 * R();
      const i = k % 7 === 0 ? 0 : k % 11 === 0 ? Math.PI : Math.PI * R();
      const nuLim = e > 1 ? Math.acos(-1 / e) * 0.98 : Math.PI;
      const nu = e > 1 ? (2 * R() - 1) * nuLim : TWO_PI * R();
      const s = stateFromElements({ rp, e, i, raan: TWO_PI * R(), argp: TWO_PI * R(), nu }, mu);
      const el = elements(s, mu);
      const back = stateAt(el, el.nu);
      W.see(dist(back.r, s.r) / mag(s.r) + dist(back.v, s.v) / mag(s.v), `k ${k} e ${e} i ${i}`);
    }
    expect(W.value, W.at).toBeLessThan(1e-12);
  });

  it('recovers the elements a state was made from, away from the singular cases', () => {
    const R = rng(12), W = worst();
    for (let k = 0; k < 10000; k++) {
      const rp = 6600 * (1 + 5 * R()), e = 1e-4 + 0.9 * R(), i = (1 + 178 * R()) * DEG;
      const raan = TWO_PI * R(), argp = TWO_PI * R(), nu = TWO_PI * R();
      const el = elements(stateFromElements({ rp, e, i, raan, argp, nu }, GM_EARTH), GM_EARTH);
      W.see(Math.abs(el.rp - rp) / rp + Math.abs(el.e - e) + angDiff(el.i, i) + angDiff(el.raan, raan) + angDiff(el.argp, argp) + angDiff(el.nu, nu), 'k ' + k);
    }
    expect(W.value, W.at).toBeLessThan(1e-9);
  });

  it('follows the conventions at the singular points: a circle has its periapsis at the node, the equator its node on x', () => {
    const c = elements(stateFromElements({ rp: 7000, e: 0, i: 0.5, raan: 1, argp: 0, nu: 2 }, GM_EARTH), GM_EARTH);
    expect(c.e).toBeLessThan(E_CIRC);
    expect(c.argp).toBe(0);
    expect(angDiff(c.nu, 2)).toBeLessThan(1e-12);          // the true anomaly is then the argument of latitude
    const q = elements(stateFromElements({ rp: 7000, e: 0.1, i: 0, raan: 0, argp: 0.7, nu: 0.3 }, GM_EARTH), GM_EARTH);
    expect(q.raan).toBe(0);
    expect(dist(q.node, { x: 1, y: 0, z: 0 })).toBeLessThan(1e-15);
    expect(angDiff(q.argp, 0.7)).toBeLessThan(1e-12);
    expect(Number.isFinite(q.i)).toBe(true);
  });

  it('gives the period, apsides and energy of the classic cases', () => {
    const s = stateFromElements({ rp: 6678.137, ra: 42164.137, i: 0, raan: 0, argp: 0, nu: 0 }, GM_EARTH);
    const el = elements(s, GM_EARTH);
    expect(Math.abs(el.rp - 6678.137)).toBeLessThan(1e-8);
    expect(Math.abs(el.ra - 42164.137)).toBeLessThan(1e-7);
    expect(Math.abs(el.a - (6678.137 + 42164.137) / 2)).toBeLessThan(1e-7);
    expect(Math.abs(el.period - TWO_PI * Math.sqrt(el.a ** 3 / GM_EARTH))).toBeLessThan(1e-6);
    const hyp = elements({ r: { x: 7000, y: 0, z: 0 }, v: { x: 0, y: 12, z: 0 } }, GM_EARTH);
    expect(hyp.e).toBeGreaterThan(1);
    expect(hyp.a).toBeLessThan(0);
    expect(hyp.ra).toBe(Infinity);
    expect(hyp.period).toBe(Infinity);
  });
});

describe('time along the conic', () => {
  it('timeBetween and nuAfter agree with propagation on ellipses and hyperbolas', () => {
    const R = rng(13), W = worst(), Wn = worst();
    for (let k = 0; k < 6000; k++) {
      const hyper = k % 3 === 0;
      const e = hyper ? 1.01 + 2 * R() : 0.9 * R();
      const rp = 7000 * (1 + 2 * R());
      const lim = hyper ? Math.acos(-1 / e) * 0.95 : Math.PI;
      const nu1 = hyper ? (2 * R() - 1) * lim : TWO_PI * R();
      const nu2 = hyper ? nu1 + (lim - nu1) * R() : TWO_PI * R();
      const s1 = stateFromElements({ rp, e, i: 0.4, raan: 0.2, argp: 1.1, nu: nu1 }, GM_EARTH);
      const el = elements(s1, GM_EARTH);
      const dt = timeBetween(el, nu1, nu2);
      expect(dt >= 0, 'k ' + k).toBe(true);
      const s2 = propagate(s1, dt, GM_EARTH)!;
      const want = stateFromElements({ rp, e, i: 0.4, raan: 0.2, argp: 1.1, nu: nu2 }, GM_EARTH);
      W.see(dist(s2.r, want.r) / mag(want.r), 'k ' + k);
      Wn.see(angDiff(nuAfter(el, nu1, dt), nu2), 'nu k ' + k);
    }
    expect(W.value, W.at).toBeLessThan(1e-9);
    expect(Wn.value, Wn.at).toBeLessThan(1e-10);
  });

  it('a hyperbola does not run backwards or past its asymptote, and a parabola keeps Barker\'s equation', () => {
    const el = elements({ r: { x: 7000, y: 0, z: 0 }, v: { x: 0, y: 12, z: 0 } }, GM_EARTH);
    expect(timeBetween(el, 0.5, 0.2)).toBeNaN();
    expect(timeBetween(el, 0, Math.acos(-1 / el.e) + 0.01)).toBeNaN();
    expect(timeFromPeri(el, -0.4)).toBeLessThan(0);
    /* parabola: escape speed exactly, from periapsis */
    const r0 = 7000, par = elements({ r: { x: r0, y: 0, z: 0 }, v: { x: 0, y: Math.sqrt(2 * GM_EARTH / r0), z: 0 } }, GM_EARTH);
    const t = 20000, nu = nuAfter({ ...par, e: 1 }, 0, t);
    const s = propagate({ r: { x: r0, y: 0, z: 0 }, v: { x: 0, y: Math.sqrt(2 * GM_EARTH / r0), z: 0 } }, t, GM_EARTH)!;
    expect(Math.abs(Math.atan2(s.r.y, s.r.x) - nu)).toBeLessThan(1e-6);
  });
});

describe('drawing and directions', () => {
  it('samples lie on the conic, start and end where asked, and directions give their anomaly', () => {
    const s = stateFromElements({ rp: 7000, e: 0.3, i: 0.9, raan: 2, argp: 0.4, nu: 0 }, GM_EARTH);
    const el = elements(s, GM_EARTH);
    const pts = sample(el, 0.3, 0.3 + TWO_PI, 361);
    expect(pts.length).toBe(361);
    expect(dist(pts[0]!, pts[360]!)).toBeLessThan(1e-8);
    for (let k = 0; k < 361; k += 17) {
      const nu = 0.3 + TWO_PI * k / 360;
      expect(Math.abs(mag(pts[k]!) - radiusAt(el, nu))).toBeLessThan(1e-8);
      expect(angDiff(nuOfDirection(el, pts[k]!), nu)).toBeLessThan(1e-12);
    }
  });
});
