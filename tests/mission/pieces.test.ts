import { describe, expect, it } from 'vitest';
import { applyDv, dvComponents, dvVector, nodeFrame } from '../../src/lib/mission/node';
import { burnSeconds, dvAvailable, exhaust, ledger, massAfter } from '../../src/lib/mission/rocket';
import { bodyFixedToModMatrix, j2000ToModMatrix, rotate3, rotate3T, rotateState, rotateStateT, temeToModMatrix, centuriesTT } from '../../src/lib/mission/frames';
import { lunar, moonAt, moonBody, moonPos } from '../../src/lib/mission/ephem';
import { A_MOON, G0, GM_EARTH, GM_MOON, REENTRY_ALT, SOI_EARTH, SOI_MOON } from '../../src/lib/mission/bodies';
import { Earth } from '../../src/lib/core/body';
import * as satellite from 'satellite.js';
import { cross, dot } from '../../src/lib/mission/vec';
import { DEG, dist, mag, rng, worst } from './helpers';

describe('the planner\'s constants', () => {
  it('are lunar.ts\'s DE440 pair, bit for bit, and give the spheres of influence their usual size', () => {
    expect(Object.is(lunar.MU, GM_MOON / (GM_EARTH + GM_MOON))).toBe(true);
    expect(Object.is(lunar.GM_TOT, GM_EARTH + GM_MOON)).toBe(true);
    expect(G0).toBe(9.80665);
    expect(SOI_MOON).toBeGreaterThan(66000);
    expect(SOI_MOON).toBeLessThan(66300);
    expect(SOI_EARTH).toBeGreaterThan(920000);
    expect(SOI_EARTH).toBeLessThan(930000);
    expect(A_MOON).toBe(384400);
  });

  it('the re-entry line is the console\'s own (core/body.ts), and the Moon by milliseconds is lunar.ts\'s Moon by date, ΔT included', () => {
    expect(REENTRY_ALT).toBe(Earth(satellite as never).reentryAltKm);
    for (let k = 0; k < 50; k++) {
      const ms = Date.UTC(2026, 0, 1) + k * 7_777_777_000;
      const want = lunar.moon(new Date(ms));
      expect(dist(moonAt(ms).r, want)).toBeLessThan(1e-6);
      expect(dist(moonPos(ms), want)).toBeLessThan(1e-6);
    }
  });
});

describe('the node frame', () => {
  it('is orthonormal and right-handed, its radial points away for a circle, and its two directions undo each other', () => {
    const R = rng(41), W = worst();
    for (let k = 0; k < 5000; k++) {
      const s = { r: { x: 7000 * (R() - 0.5), y: 7000 * (R() - 0.5), z: 7000 * (R() - 0.5) }, v: { x: 8 * (R() - 0.5), y: 8 * (R() - 0.5), z: 8 * (R() - 0.5) } };
      const f = nodeFrame(s);
      W.see(Math.abs(dot(f.P, f.N)) + Math.abs(dot(f.P, f.R)) + Math.abs(dot(f.N, f.R)) + Math.abs(mag(f.P) - 1) + Math.abs(mag(f.N) - 1) + Math.abs(mag(f.R) - 1)
        + dist(cross(f.P, f.N), f.R), 'k ' + k);
      const dv = { p: 1000 * (R() - 0.5), n: 1000 * (R() - 0.5), r: 1000 * (R() - 0.5) };
      const back = dvComponents(f, dvVector(f, dv));
      W.see(Math.abs(back.p - dv.p) / 1000 + Math.abs(back.n - dv.n) / 1000 + Math.abs(back.r - dv.r) / 1000, 'round ' + k);
    }
    expect(W.value, W.at).toBeLessThan(1e-13);
    const c = { r: { x: 7000, y: 0, z: 0 }, v: { x: 0, y: 7.5, z: 0 } };
    const f = nodeFrame(c);
    expect(f.R.x).toBeCloseTo(1, 15);
    expect(f.N.z).toBeCloseTo(1, 15);
    /* 100 m/s prograde adds 0.1 km/s to the speed; normal and radial burns turn the velocity instead */
    expect(mag(applyDv(c, { p: 100, n: 0, r: 0 }).v)).toBeCloseTo(7.6, 12);
    /* no plane (falling straight down): a frame is still made */
    const fall = nodeFrame({ r: { x: 7000, y: 0, z: 0 }, v: { x: -1, y: 0, z: 0 } });
    expect(Math.abs(dot(fall.P, fall.N))).toBeLessThan(1e-15);
  });
});

describe('the rocket equation and the tank', () => {
  it('composes: two burns cost what one burn of their sum does, and Δv = c·ln 2 halves the mass', () => {
    const isp = 312, c = exhaust(isp);
    expect(c).toBe(312 * 9.80665);
    expect(massAfter(1000, c * Math.LN2, isp)).toBeCloseTo(500, 9);
    const one = ledger({ dry: 500, fuel: 1500, engine: { isp, thrust: 400 } }, [1700]);
    const two = ledger({ dry: 500, fuel: 1500, engine: { isp, thrust: 400 } }, [600, 1100]);
    expect(Math.abs(one[0]!.massAfter - two[1]!.massAfter)).toBeLessThan(1e-9);
    expect(Math.abs(one[0]!.seconds - (two[0]!.seconds + two[1]!.seconds))).toBeLessThan(1e-7);
    /* the full tank's Δv, and what is left adds back up */
    const craft = { dry: 500, fuel: 1500, engine: { isp, thrust: 400 } };
    expect(dvAvailable(craft)).toBeCloseTo(c * Math.log(4), 9);
    expect(Math.abs(two[1]!.dvLeft - (dvAvailable(craft) - 1700))).toBeLessThan(1e-9);
  });

  it('says when the tank runs short, and how much was missing', () => {
    const craft = { dry: 100, fuel: 10, engine: { isp: 220, thrust: 20 } };
    const all = dvAvailable(craft);
    const L = ledger(craft, [all * 0.6, all * 0.6]);
    expect(L[0]!.short).toBe(0);
    expect(L[1]!.short).toBeCloseTo(all * 0.2, 9);
    expect(L[1]!.massAfter).toBe(100);
    expect(L[1]!.fuelLeft).toBe(0);
    expect(L[1]!.dvLeft).toBe(0);
  });

  it('a burn takes (m0 − m1)·Isp·g0/F seconds, which tends to m0·Δv/F as the exhaust gets fast', () => {
    expect(burnSeconds(1000, 100, { isp: 300, thrust: 1000 })).toBeCloseTo((1000 - massAfter(1000, 100, 300)) * exhaust(300) / 1000, 9);
    expect(Math.abs(burnSeconds(1000, 100, { isp: 1e9, thrust: 1000 }) - 100)).toBeLessThan(1e-4);
    expect(burnSeconds(1000, 100, { isp: 300, thrust: 0 })).toBe(Infinity);
  });
});

describe('frames', () => {
  const T = Date.UTC(2026, 9, 27);
  const ortho = (m: readonly number[]) => {
    let e = 0;
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
      let s = 0;
      for (let k = 0; k < 3; k++) s += m[3 * k + i]! * m[3 * k + j]!;
      e = Math.max(e, Math.abs(s - (i === j ? 1 : 0)));
    }
    return e;
  };
  it('the two rotations are orthonormal and undo exactly', () => {
    for (let k = 0; k < 200; k++) {
      const ms = Date.UTC(1990, 0, 1) + k * 300 * 86400_000;
      /* a product of four (or three) rotations: a few units in the last place */
      expect(ortho(temeToModMatrix(ms))).toBeLessThan(1e-15);
      expect(ortho(j2000ToModMatrix(ms))).toBeLessThan(1e-15);
    }
    const s = { r: { x: 7000, y: -1200, z: 3000 }, v: { x: 1.1, y: 7.2, z: -0.3 } };
    const m = j2000ToModMatrix(T);
    const back = rotateStateT(m, rotateState(m, s));
    expect(dist(back.r, s.r)).toBeLessThan(1e-11);
  });

  it('precession moves the equinox and the pole by the IAU 1976 angles: to first order, ζ + z in right ascension and θ toward it', () => {
    const t = centuriesTT(T);
    const m = j2000ToModMatrix(T);
    /* where the J2000 pole points in the frame of date: tilted by θ */
    const pole = { x: m[2], y: m[5], z: m[8] };
    const theta = (2004.3109 * t - 0.42665 * t * t - 0.041833 * t ** 3) * Math.PI / 180 / 3600;
    expect(Math.abs(Math.acos(pole.z) - theta)).toBeLessThan(1e-12);
    /* and the way it tilts: the J2000 pole lies towards −x of the frame of date (the pole of date moves towards 0h) */
    expect(pole.x).toBeLessThan(0);
    expect(Math.abs(pole.x + Math.sin(theta) * Math.cos((2306.2181 * t + 1.09468 * t * t) * Math.PI / 180 / 3600))).toBeLessThan(1e-9);
    /* at J2000 the rotation is the identity */
    const m0 = j2000ToModMatrix(Date.UTC(2000, 0, 1, 11, 58, 55, 816));
    expect(Math.abs(m0[0] - 1) + Math.abs(m0[4] - 1) + Math.abs(m0[8] - 1)).toBeLessThan(1e-12);
    /* about 50.3″ a year of general precession: the J2000 equinox, seen in 2026, has moved by about 0.36° */
    const x = { x: m[0], y: m[3], z: m[6] };
    const moved = Math.acos(x.x) * 180 / Math.PI;
    expect(moved).toBeGreaterThan(0.33);
    expect(moved).toBeLessThan(0.39);
  });

  it('TEME differs from the mean frame by the nutation: the true pole sits √((Δψ sin ε)² + Δε²) from the mean one', () => {
    for (let k = 0; k < 100; k++) {
      const ms = Date.UTC(2020, 0, 1) + k * 37 * 86400_000;
      const m = temeToModMatrix(ms);
      const truePoleInMod = { x: m[2], y: m[5], z: m[8] };
      const t = centuriesTT(ms);
      const nut = lunar.nutation(t), eps = lunar.meanObliquity(t) * Math.PI / 180;
      const want = Math.hypot(nut.dpsi * Math.sin(eps), nut.deps) * Math.PI / 180;
      expect(Math.abs(Math.acos(truePoleInMod.z) - want) / want).toBeLessThan(2e-3);
      /* TEME's x axis is the mean equinox laid on the true equator. Seen in the mean frame, along the equator it is the mean
         equinox again (the equation of the equinoxes, Δψ·cos ε, undoes the nutation in longitude there, to the second order),
         and out of it it lies on the true equator, tilted by −Δψ·sin ε (Vallado §3.7, to first order) */
      const xTeme = { x: m[0], y: m[3], z: m[6] };
      const dpsi = nut.dpsi * Math.PI / 180;
      expect(Math.abs(xTeme.y)).toBeLessThan(1e-8);
      expect(Math.abs(xTeme.z + dpsi * Math.sin(eps))).toBeLessThan(1e-8);
    }
  });

  it('turns the Moon\'s own frame into the planner\'s as moon-body.ts\'s toFixed undoes, and keeps its near side to the Earth within the librations', () => {
    const body = moonBody(), R = rng(11), DAY = 86400_000;
    let back = 0, lonMax = 0, latMax = 0;
    for (let k = 0; k < 400; k++) {
      const ms = T + k * 0.913 * DAY;                     // a year, in steps that do not keep time with the month
      const o = body.orientation(new Date(ms));
      const M = bodyFixedToModMatrix(o, ms);
      expect(ortho(M)).toBeLessThan(1e-15);
      /* a body-fixed vector, into the planner's frame, back to ICRF and through the classic toFixed: itself again */
      const b = { x: R() - 0.5, y: R() - 0.5, z: R() - 0.5 };
      back = Math.max(back, dist(body.toFixed(rotate3T(j2000ToModMatrix(ms), rotate3(M, b)), o), b) / mag(b));
      /* the Earth from the Moon in the Moon's own axes, which is minus the Moon from the Earth: the sub-Earth point */
      const m = rotate3T(M, moonPos(ms));
      lonMax = Math.max(lonMax, Math.abs(Math.atan2(-m.y, -m.x)));
      latMax = Math.max(latMax, Math.abs(Math.asin(-m.z / mag(m))));
    }
    expect(back).toBeLessThan(1e-14);
    /* the optical librations, about ±7.9° in longitude and ±6.9° in latitude; a face fixed on the Earth would show neither,
       and a wrong spin, pole or prime meridian far more */
    expect(lonMax / DEG).toBeLessThan(8.5);
    expect(lonMax / DEG).toBeGreaterThan(6);
    expect(latMax / DEG).toBeLessThan(7.5);
    expect(latMax / DEG).toBeGreaterThan(5.5);
  });
});
