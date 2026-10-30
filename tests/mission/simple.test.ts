/* Simple mode's flat map (src/lib/mission/simple.ts): the plane it lies in, its up, an own orbit turned into it, and how far a plane
   is tilted from it. */
import { describe, expect, it } from 'vitest';
import { alignOwn, mapPlane, tiltTo, upIn } from '../../src/lib/mission/simple';
import { fromOwn, type OwnOrbit } from '../../src/lib/mission/sources';
import { moonAt } from '../../src/lib/mission/ephem';
import { propagate } from '../../src/lib/mission/uv';
import { GM_EARTH } from '../../src/lib/mission/bodies';
import { angle, cross, dot, norm, unit } from '../../src/lib/mission/vec';
import { angMom, DEG, rng } from './helpers';

const START = Date.UTC(2026, 10, 1), DAY = 86400e3;
const OWN: OwnOrbit = { body: 'earth', hp: 300, ha: 300, i: 28.5, raan: 0, argp: 0, nu: 0 };

describe('the flat map\'s plane', () => {
  it('is the Moon\'s orbit plane at the plan\'s start when the Moon is in the plan, its up the north pole seen in it', () => {
    for (const t of [START, START + 9.3 * DAY, Date.UTC(2031, 5, 17, 4), Date.UTC(2044, 0, 1)]) {
      const m = moonAt(t), p = mapPlane(t, null, moonAt);
      expect(p.of).toBe('moon');
      expect(Math.abs(dot(p.n, unit(m.r)))).toBeLessThan(1e-15);
      expect(Math.abs(dot(p.n, unit(m.v)))).toBeLessThan(1e-15);
      /* seen from the side the Moon goes round anticlockwise */
      expect(dot(p.n, cross(m.r, m.v))).toBeGreaterThan(0);
      expect(norm(p.n)).toBeCloseTo(1, 15);
      expect(Math.abs(dot(p.up, p.n))).toBeLessThan(1e-15);
      expect(norm(p.up)).toBeCloseTo(1, 15);
      /* the north pole points up the map: its part in the plane is up's */
      expect(angle(p.up, { x: -p.n.z * p.n.x, y: -p.n.z * p.n.y, z: 1 - p.n.z * p.n.z })).toBeLessThan(1e-12);
      /* the Moon's plane is 18 to 29 degrees from the equator, so its up is never the equator's */
      expect(Math.acos(p.n.z) / DEG).toBeGreaterThan(17);
      expect(Math.acos(p.n.z) / DEG).toBeLessThan(30);
    }
  });

  it('with the Moon cleared, is the plane of the craft\'s start, and the equator for a start with none', () => {
    const st = fromOwn({ ...OWN, i: 51.6, raan: 211 }, START)!;
    const p = mapPlane(START, st.s, null);
    expect(p.of).toBe('craft');
    expect(angle(p.n, angMom(st.s))).toBeLessThan(1e-15);
    /* a fall straight down has no plane */
    const fall = { r: { x: 7000, y: 0, z: 0 }, v: { x: -1, y: 0, z: 0 } };
    expect(mapPlane(START, fall, null)).toEqual({ n: { x: 0, y: 0, z: 1 }, up: { x: 0, y: 1, z: 0 }, of: 'equator' });
    expect(mapPlane(START, null, null).of).toBe('equator');
    /* an equatorial start: the plane is the equator's, the equinox to the right, so up is +y */
    const eq = fromOwn({ ...OWN, i: 0 }, START)!;
    const q = mapPlane(START, eq.s, null);
    expect(q.of).toBe('craft');
    expect(q.up).toEqual({ x: 0, y: 1, z: 0 });
    expect(upIn({ x: 0, y: 0, z: -1 })).toEqual({ x: 0, y: 1, z: 0 });
  });

  it('is seen from the side its normal points to: an orbit going round with the Moon goes anticlockwise on it', () => {
    const p = mapPlane(START, null, moonAt);
    const o = alignOwn(OWN, p.n), st = fromOwn(o, START)!;
    /* screen right is up × n (the camera looks down −n, with up at the top) */
    const right = cross(p.up, p.n);
    const at = (dt: number) => { const s = propagate(st.s, dt, GM_EARTH)!; return { x: dot(s.r, right), y: dot(s.r, p.up) }; };
    for (let k = 0; k < 8; k++) {
      const a = at(k * 600), b = at(k * 600 + 60);
      expect(a.x * b.y - a.y * b.x).toBeGreaterThan(0);
    }
  });
});

describe('an own orbit turned into the map\'s plane', () => {
  it('has the plane\'s normal for its own, to 1e-12, its heights, its periapsis\'s direction and the craft\'s place kept', () => {
    const r = rng(20261101);
    const planes = [
      ...[START, START + 13 * DAY, Date.UTC(2035, 2, 3)].map(t => mapPlane(t, null, moonAt).n),
      ...Array.from({ length: 200 }, () => unit({ x: r() * 2 - 1, y: r() * 2 - 1, z: r() * 2 - 1 })),
      /* near the pole either way, and on the equator's own plane */
      unit({ x: 1e-9, y: -2e-9, z: 1 }), unit({ x: 3e-7, y: 1e-7, z: -1 }), { x: 0, y: -1, z: 0 }, { x: 1, y: 0, z: 0 }
    ];
    for (const n of planes) {
      for (const body of ['earth', 'moon'] as const) {
        const o0: OwnOrbit = { body, hp: 120 + 900 * r(), ha: 2000 + 9000 * r(), i: 180 * r(), raan: 360 * r(), argp: 360 * r(), nu: 360 * r() };
        const o = alignOwn(o0, n), st = fromOwn(o, START)!;
        expect(angle(angMom(st.s), n)).toBeLessThan(1e-12);
        expect(o).toMatchObject({ body, hp: o0.hp, ha: o0.ha, argp: o0.argp, nu: o0.nu });
        expect(o.raan).toBeGreaterThanOrEqual(0);
        expect(o.raan).toBeLessThan(360);
        expect(o.i).toBeGreaterThanOrEqual(0);
        expect(o.i).toBeLessThanOrEqual(180);
      }
    }
  });

  it('on the equator\'s own plane keeps its node, which has none, and turned again into the same plane is the same orbit', () => {
    expect(alignOwn({ ...OWN, raan: 42 }, { x: 0, y: 0, z: 1 })).toEqual({ ...OWN, i: 0, raan: 42 });
    expect(alignOwn({ ...OWN, raan: 42 }, { x: 0, y: 0, z: -1 })).toEqual({ ...OWN, i: 180, raan: 42 });
    const n = mapPlane(START, null, moonAt).n, once = alignOwn(OWN, n);
    expect(alignOwn(once, n)).toEqual(once);
  });
});

describe('how far a plane is tilted from the map\'s', () => {
  it('is the angle between the planes, in radians, from 0 to π/2, the same for an orbit going either way round', () => {
    const n = { x: 0, y: 0, z: 1 };
    expect(tiltTo({ x: 0, y: 0, z: 5 }, n)).toBe(0);
    expect(tiltTo({ x: 0, y: 0, z: -5 }, n)).toBe(0);
    expect(tiltTo({ x: 3, y: 0, z: 0 }, n)).toBeCloseTo(Math.PI / 2, 15);
    expect(tiltTo({ x: 0, y: Math.sin(30 * DEG), z: Math.cos(30 * DEG) }, n)).toBeCloseTo(30 * DEG, 15);
    expect(tiltTo({ x: 0, y: Math.sin(150 * DEG), z: Math.cos(150 * DEG) }, n)).toBeCloseTo(30 * DEG, 15);
    /* an own orbit at 28.5 degrees to the equator, and a satellite's, against the Moon's plane */
    const p = mapPlane(START, null, moonAt).n;
    const st = fromOwn(OWN, START)!, flat = fromOwn(alignOwn(OWN, p), START)!;
    expect(tiltTo(angMom(flat.s), p)).toBeLessThan(1e-12);
    expect(tiltTo(angMom(st.s), p)).toBeGreaterThan(1 * DEG);
  });
});
