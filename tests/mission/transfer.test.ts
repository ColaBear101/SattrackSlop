import { describe, expect, it } from 'vitest';
import { biellipticDv, combinedDv, hohmannDv, lambertTransfer, planTransfer, RATIO_ANY, RATIO_BIPARABOLIC, splitPlane } from '../../src/lib/mission/transfer';
import { stateFromElements, elements } from '../../src/lib/mission/conic';
import { GM_EARTH, R_EARTH, SOI_EARTH } from '../../src/lib/mission/bodies';
import { DEG, rng, worst } from './helpers';

const T0 = Date.UTC(2026, 10, 1);
const circle = (alt: number, i = 0, raan = 0, nu = 0) => stateFromElements({ rp: R_EARTH + alt, e: 0, i, raan, argp: 0, nu }, GM_EARTH);

describe('closed forms', () => {
  it('the bi-elliptic thresholds are the roots of their cubics, and the bisection of the Δv curves finds the same', () => {
    const f1 = (x: number) => x ** 3 - (7 + 4 * Math.SQRT2) * x ** 2 + (3 + 4 * Math.SQRT2) * x - 1;
    const f2 = (x: number) => x ** 3 - 15 * x ** 2 - 9 * x - 1;
    expect(Math.abs(f1(RATIO_BIPARABOLIC))).toBeLessThan(1e-10);
    expect(Math.abs(f2(RATIO_ANY))).toBeLessThan(1e-10);
    expect(RATIO_BIPARABOLIC).toBeGreaterThan(11.9);
    expect(RATIO_BIPARABOLIC).toBeLessThan(12);
    expect(RATIO_ANY).toBeGreaterThan(15.5);
    expect(RATIO_ANY).toBeLessThan(15.6);
    /* independently: where Hohmann's Δv equals the bi-parabolic limit (rb → ∞) */
    const r1 = 7000, mu = GM_EARTH, v1 = Math.sqrt(mu / r1);
    const hoh = (R: number) => { const h = hohmannDv(mu, r1, R * r1); return h.dv1 + h.dv2; };
    const bipar = (R: number) => (Math.SQRT2 - 1) * v1 * (1 + 1 / Math.sqrt(R));
    let lo = 5, hi = 20;
    for (let k = 0; k < 200; k++) { const m = (lo + hi) / 2; if (hoh(m) < bipar(m)) lo = m; else hi = m; }
    expect(Math.abs((lo + hi) / 2 - RATIO_BIPARABOLIC)).toBeLessThan(1e-9);
    /* and below RATIO_BIPARABOLIC no bi-elliptic beats Hohmann; above RATIO_ANY every one does */
    for (const rb of [1.5, 3, 10, 100, 1e4]) {
      const R = 11, b = biellipticDv(mu, r1, R * r1, Math.max(R, rb) * r1).dv;
      expect(b).toBeGreaterThanOrEqual(hoh(R) - 1e-12);
      const R2 = 16, b2 = biellipticDv(mu, r1, R2 * r1, (R2 + rb) * r1).dv;
      expect(b2).toBeLessThan(hoh(R2));
    }
  });

  it('the combined burn keeps its digits at small angles, and the plane split is the least of the sum', () => {
    expect(Math.abs(combinedDv(7.5, 7.5, 1e-8) - 7.5 * 1e-8)).toBeLessThan(1e-20);
    expect(combinedDv(3, 4, 0)).toBe(1);
    const R = rng(51);
    for (let k = 0; k < 2000; k++) {
      const vA = 7 + R(), vtA = vA + 3 * R(), vtB = 1 + R(), vB = 3 + R(), th = Math.PI * R();
      const a = splitPlane(vA, vtA, vtB, vB, th);
      const f = (x: number) => combinedDv(vA, vtA, x * th) + combinedDv(vtB, vB, (1 - x) * th);
      for (let j = 0; j <= 400; j++) expect(f(a)).toBeLessThanOrEqual(f(j / 400) + 1e-12);
    }
    /* between two burns at one radius the whole turn goes to one of them */
    const a = splitPlane(7.6, 7.6, 7.6, 7.6, 0.5);
    expect(a < 1e-9 || a > 1 - 1e-9).toBe(true);
  });
});

describe('the transfer solver (mode B)', () => {
  it('300 km to geostationary, in plane: Hohmann, about 3.89 km/s in two burns about 5.3 h apart, landing on the target', () => {
    const s = circle(300);
    const T = { rp: 42164.137, ra: 42164.137, i: 0, raan: 0, argp: 0 };
    const res = planTransfer(s, T0, GM_EARTH, T, 0.9 * SOI_EARTH);
    expect(res.best).not.toBeNull();
    const b = res.best!;
    expect(b.method).toBe('hohmann');
    const h = hohmannDv(GM_EARTH, R_EARTH + 300, 42164.137);
    expect(Math.abs(b.total - (h.dv1 + h.dv2) * 1000)).toBeLessThan(1e-6);
    expect(b.total).toBeGreaterThan(3880);
    expect(b.total).toBeLessThan(3900);
    expect(Math.abs(b.duration / 1000 - h.tof)).toBeLessThan(1e-3);
    expect(b.miss.rp).toBeLessThan(1e-6);
    expect(b.miss.ra).toBeLessThan(1e-6);
    /* the Lambert search, on its own, never beats the optimal two-impulse transfer and comes within 0.1 % of it */
    const lam = lambertTransfer(s, T0, GM_EARTH, T)!;
    expect(lam.total).toBeGreaterThanOrEqual(b.total - 1e-6);
    expect(lam.total / b.total - 1).toBeLessThan(1e-3);
  });

  it('a plane change of 28.5° with the climb to GEO is cheaper merged than as a burn of its own', () => {
    const s = circle(300, 28.5 * DEG, 0.7);
    const T = { rp: 42164.137, ra: 42164.137, i: 0, raan: 0, argp: 0 };
    const res = planTransfer(s, T0, GM_EARTH, T, 0.9 * SOI_EARTH);
    const b = res.best!;
    expect(['plane-merged', 'lambert', 'bielliptic-plane']).toContain(b.method);
    const h = hohmannDv(GM_EARTH, R_EARTH + 300, 42164.137);
    const separate = (h.dv1 + h.dv2 + 2 * Math.sqrt(GM_EARTH / 42164.137) * Math.sin(28.5 * DEG / 2)) * 1000;
    expect(b.total).toBeLessThan(separate);
    expect(b.miss.plane).toBeLessThan(1e-6);
    expect(b.miss.rp).toBeLessThan(1e-3);
  });

  it('a large plane change in low orbit goes high to turn: the bi-elliptic turn beats turning at 7.7 km/s', () => {
    const s = circle(400, 0);
    const T = { rp: R_EARTH + 400, ra: R_EARTH + 400, i: 60 * DEG, raan: 0, argp: 0 };
    const res = planTransfer(s, T0, GM_EARTH, T, 0.9 * SOI_EARTH);
    const direct = 2 * Math.sqrt(GM_EARTH / (R_EARTH + 400)) * Math.sin(30 * DEG) * 1000;
    expect(res.best!.total).toBeLessThan(direct);
    expect(res.best!.method).toBe('bielliptic-plane');
  });

  it('an eccentric target with an apse line of its own (Molniya-like) is reached by the Lambert transfer', () => {
    const s = circle(500, 63.4 * DEG, 1.2);
    const T = { rp: R_EARTH + 1000, ra: R_EARTH + 39700, i: 63.4 * DEG, raan: 1.2, argp: 270 * DEG };
    const res = planTransfer(s, T0, GM_EARTH, T, 0.9 * SOI_EARTH);
    expect(res.best).not.toBeNull();
    expect(res.best!.miss.apse).toBeLessThan(1e-5);
    expect(res.best!.miss.rp).toBeLessThan(0.01);
  });

  it('finds an answer that lands for 300 random targets, and the answer flown is the target', () => {
    const R = rng(52), W = worst();
    let found = 0;
    for (let k = 0; k < 300; k++) {
      const s = stateFromElements({ rp: R_EARTH + 300 + 2000 * R(), e: 0.2 * R(), i: Math.PI * R(), raan: 2 * Math.PI * R(), argp: 2 * Math.PI * R(), nu: 2 * Math.PI * R() }, GM_EARTH);
      const rp = R_EARTH + 300 + 30000 * R(), ra = rp + 30000 * R();
      const T = { rp, ra, i: Math.PI * R(), raan: 2 * Math.PI * R(), argp: 2 * Math.PI * R() };
      const res = planTransfer(s, T0, GM_EARTH, T, 0.9 * SOI_EARTH);
      if (!res.best) continue;
      found++;
      W.see(res.best.miss.rp + res.best.miss.ra, 'k ' + k);
      for (const b of res.best.burns) expect(b.t).toBeGreaterThanOrEqual(T0);
    }
    expect(found).toBeGreaterThan(280);
    expect(W.value, W.at).toBeLessThan(1);
    void elements;
  });
});
