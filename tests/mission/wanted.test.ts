import { describe, expect, it } from 'vitest';
import {
  GEO_H, bodyFrame, ceiling, dragTo, flyToward, geometry, preset, rbMax, targetOf, toward, transferPath, wantedOf, type Wanted
} from '../../src/lib/mission/wanted';
import { buildTrajectory, type Start } from '../../src/lib/mission/patched';
import { moonAt } from '../../src/lib/mission/ephem';
import { elements, stateFromElements } from '../../src/lib/mission/conic';
import { GM_EARTH, GM_MOON, R_EARTH, R_MOON, SOI_MOON } from '../../src/lib/mission/bodies';
import { lunarPole } from '../../src/lib/mission/target';
import { combinedDv } from '../../src/lib/mission/transfer';
import { Planner } from '../../src/lib/planner/planner';
import { add, cross, dot, norm, scale, sub, unit } from '../../src/lib/mission/vec';
import { DEG, rng } from './helpers';

const T0 = Date.UTC(2026, 10, 1);
const DAY = 86400_000;
const opts = (days = 10) => ({ horizonMs: days * DAY, moon: moonAt });
const leo = (alt = 300, i = 28.5): Start => ({ body: 'earth', t: T0, s: stateFromElements({ rp: R_EARTH + alt, ra: R_EARTH + alt, i: i * DEG, raan: 0, argp: 0, nu: 0 }, GM_EARTH) });
const angle = (a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }) => Math.atan2(norm(cross(a, b)), dot(a, b));

describe('the orbit wanted, and its frame', () => {
  it('goes there and back through the planner\'s frame about the Earth: the same plane, apse line and apsides', () => {
    const R = rng(5);
    for (let k = 0; k < 500; k++) {
      const s = stateFromElements({ rp: R_EARTH + 200 + 5000 * R(), ra: R_EARTH + 6000 + 30000 * R(), i: Math.PI * R(), raan: 6.28 * R(), argp: 6.28 * R(), nu: 6.28 * R() }, GM_EARTH);
      const w = wantedOf(s, 'earth', T0), T = targetOf(w, T0), el = elements(s, GM_EARTH);
      const back = elements(stateFromElements({ rp: T.rp, ra: T.ra, i: T.i, raan: T.raan, argp: T.argp, nu: 0 }, GM_EARTH), GM_EARTH);
      expect(Math.abs(T.rp - el.rp) / el.rp).toBeLessThan(1e-12);
      expect(Math.abs(T.ra - el.ra) / el.ra).toBeLessThan(1e-12);
      expect(angle(back.h, el.h)).toBeLessThan(1e-9);
      expect(angle(back.P, el.P)).toBeLessThan(1e-9);
    }
  });

  it('about the Moon is the Moon\'s: a polar orbit is polar to the lunar equator, an equatorial one lies in it, and LRO reads as the readout reads it', () => {
    const pole = lunarPole(T0);
    const polar = targetOf({ body: 'moon', hp: 100, ha: 100, i: 90 * DEG, raan: 1, argp: 0 }, T0);
    const nP = stateFromElements({ rp: polar.rp, ra: polar.ra, i: polar.i, raan: polar.raan, argp: 0, nu: 0 }, 1);
    expect(Math.abs(dot(unit(cross(nP.r, nP.v)), pole))).toBeLessThan(1e-12);
    const eq = targetOf({ body: 'moon', hp: 100, ha: 100, i: 0, raan: 0, argp: 0 }, T0);
    const nE = stateFromElements({ rp: eq.rp, ra: eq.ra, i: eq.i, raan: eq.raan, argp: 0, nu: 0 }, 1);
    expect(angle(unit(cross(nE.r, nE.v)), pole)).toBeLessThan(1e-12);
    /* an LRO-like state: its wanted inclination is the angle of its orbit's normal to the lunar pole, as OrbitReadout gives it */
    const s = stateFromElements({ rp: R_MOON + 64, ra: R_MOON + 116, i: 1.2, raan: 2.1, argp: 0.4, nu: 1 }, GM_MOON);
    const w = wantedOf(s, 'moon', T0);
    expect(Math.abs(w.i - angle(cross(s.r, s.v), pole))).toBeLessThan(1e-12);
    expect(Math.abs(w.hp - 64)).toBeLessThan(1e-6);
    expect(Math.abs(w.ha - 116)).toBeLessThan(1e-6);
    const F = bodyFrame('moon', T0);
    expect(Math.abs(dot(F.x, F.z)) + Math.abs(dot(F.y, F.z)) + Math.abs(norm(F.x) - 1)).toBeLessThan(1e-15);
    expect(Math.abs(F.x.z)).toBeLessThan(1e-15);                // its x axis is on the Earth's equator
  });
});

describe('the handles', () => {
  const w: Wanted = { body: 'earth', hp: 400, ha: 9000, i: 40 * DEG, raan: 0.7, argp: 1.3 };

  it('sit at the apsides, at the ascending node on the equator, and at the orbit\'s highest point above it', () => {
    const g = geometry(w, T0);
    expect(Math.abs(norm(g.pe) - (R_EARTH + 400))).toBeLessThan(1e-9);
    expect(Math.abs(norm(g.ap) - (R_EARTH + 9000))).toBeLessThan(1e-9);
    expect(angle(g.pe, scale(g.ap, -1))).toBeLessThan(1e-12);
    expect(Math.abs(g.an.z)).toBeLessThan(1e-9);                 // on the equator
    expect(Math.atan2(g.an.y, g.an.x)).toBeCloseTo(0.7, 12);     // at the node's longitude
    expect(Math.abs(g.tilt.z / norm(g.tilt) - Math.sin(40 * DEG))).toBeLessThan(1e-12);
    for (const p of g.points) expect(Math.abs(dot(p, g.normal.pe))).toBeLessThan(1e-9);
    const T = targetOf(w, T0), el = elements(stateFromElements({ rp: T.rp, ra: T.ra, i: T.i, raan: T.raan, argp: T.argp, nu: 0 }, GM_EARTH), GM_EARTH);
    for (const p of g.points.filter((_, k) => k % 16 === 0)) {
      const nu = Math.atan2(dot(p, el.Q), dot(p, el.P));
      expect(Math.abs(norm(p) - el.p / (1 + el.e * Math.cos(nu)))).toBeLessThan(1e-6);
    }
  });

  it('dragged to where they are, change nothing; dragged elsewhere, give the orbit the point says', () => {
    const g = geometry(w, T0);
    for (const h of ['pe', 'ap', 'an', 'tilt'] as const) {
      const at = h === 'pe' ? g.pe : h === 'ap' ? g.ap : h === 'an' ? g.an : g.tilt;
      const d = dragTo(w, h, at, T0);
      for (const k of ['hp', 'ha', 'i', 'raan', 'argp'] as const) expect(Math.abs(d[k] - w[k]), h + ' ' + k).toBeLessThan(1e-9);
    }
    /* Pe to a point of the plane: its distance is the periapsis, its direction the apse line */
    const node = unit(g.an), Wd = cross(unit(g.normal.pe), node);
    const q = scale(sub(scale(node, Math.cos(2.0)), scale(Wd, -Math.sin(2.0))), R_EARTH + 1500);
    const d = dragTo(w, 'pe', q, T0);
    expect(Math.abs(d.hp - 1500)).toBeLessThan(1e-6);
    expect(Math.abs(d.argp - 2.0)).toBeLessThan(1e-9);
    /* a point off the plane counts as its foot in the plane */
    const off = dragTo(w, 'pe', add(q, scale(unit(g.normal.pe), 2500)), T0);
    expect(Math.abs(off.hp - d.hp) + Math.abs(off.argp - d.argp)).toBeLessThan(1e-9);
    expect(dragTo(w, 'pe', scale(g.pe, 3), T0).hp).toBe(9000);   // not past the apoapsis
    expect(dragTo(w, 'pe', scale(g.pe, 0.5), T0).hp).toBe(0);    // not under the surface
    expect(dragTo(w, 'ap', scale(g.ap, 0.1), T0).ha).toBe(400);  // not under the periapsis
    expect(dragTo(w, 'ap', scale(g.ap, 1000), T0).ha).toBe(ceiling('earth'));
    expect(dragTo(w, 'an', { x: 0, y: 7000, z: 300 }, T0).raan).toBeCloseTo(Math.PI / 2, 12);
    /* the tilt: its angle above the equator, round the node line; past 90° retrograde, below the equator held at 0 */
    const m = { x: -Math.sin(0.7), y: Math.cos(0.7), z: 0 };
    const tq = (a: number) => scale({ x: m.x * Math.cos(a), y: m.y * Math.cos(a), z: Math.sin(a) }, 9000);
    expect(dragTo(w, 'tilt', tq(63.4 * DEG), T0).i).toBeCloseTo(63.4 * DEG, 12);
    expect(dragTo(w, 'tilt', tq(120 * DEG), T0).i).toBeCloseTo(120 * DEG, 12);
    expect(dragTo(w, 'tilt', tq(-20 * DEG), T0).i).toBe(0);
  });

  it('on a circle sit apart (Pe 45° on from the node), and its Ap dragged out makes the ellipse there, without a jump', () => {
    const c: Wanted = { body: 'earth', hp: GEO_H, ha: GEO_H, i: 0, raan: 0, argp: 0 };
    const g = geometry(c, T0);
    const pts = [g.pe, g.ap, g.an, g.tilt];
    for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) expect(norm(sub(pts[a]!, pts[b]!))).toBeGreaterThan(10000);
    expect(angle(g.pe, g.an)).toBeCloseTo(Math.PI / 4, 12);
    for (const h of ['pe', 'ap', 'an', 'tilt'] as const) {
      const d = dragTo(c, h, h === 'pe' ? g.pe : h === 'ap' ? g.ap : h === 'an' ? g.an : g.tilt, T0);
      for (const k of ['hp', 'ha', 'i', 'raan'] as const) expect(Math.abs(d[k] - c[k]), h + ' ' + k).toBeLessThan(1e-9);
    }
    const out = dragTo(c, 'ap', scale(g.ap, 1.2), T0);
    expect(out.ha).toBeGreaterThan(GEO_H + 8000);
    expect(angle(geometry(out, T0).ap, g.ap)).toBeLessThan(1e-12);   // the apoapsis is where the handle was taken
  });

  it('with Shift, snap heights to 10 km and angles to 1°', () => {
    const g = geometry(w, T0);
    const d = dragTo(w, 'pe', scale(g.pe, 1.0123), T0, true);
    expect(d.hp % 10).toBe(0);
    expect(Math.abs(d.argp / DEG - Math.round(d.argp / DEG))).toBeLessThan(1e-9);
    const a = dragTo(w, 'an', { x: 3000, y: 7111, z: 0 }, T0, true);
    expect(Math.abs(a.raan / DEG - Math.round(a.raan / DEG))).toBeLessThan(1e-9);
  });
});

describe('the presets', () => {
  const from: Wanted = { body: 'earth', hp: 300, ha: 300, i: 28.5 * DEG, raan: 1.1, argp: 0 };
  it('are the orbits they name, keeping the craft\'s plane where they set none, and only about their own body', () => {
    expect(preset('geo', from)).toEqual({ body: 'earth', hp: GEO_H, ha: GEO_H, i: 0, raan: 0, argp: 0 });
    expect(preset('graveyard', from)!.hp).toBe(GEO_H + 300);
    expect(preset('gto', from)).toEqual({ ...from, ha: GEO_H });
    const mol = preset('molniya', from)!;
    expect([mol.hp, mol.ha, mol.i, mol.argp, mol.raan]).toEqual([540, 39900, 63.4 * DEG, 270 * DEG, 1.1]);
    expect(preset('deorbit', from)).toEqual({ ...from, hp: 50 });
    expect(preset('lunar-polar', from)).toBeNull();
    const moonFrom: Wanted = { body: 'moon', hp: 64, ha: 116, i: 1.4, raan: 0.3, argp: 1 };
    expect(preset('lunar-polar', moonFrom)).toEqual({ body: 'moon', hp: 100, ha: 100, i: 90 * DEG, raan: 0.3, argp: 0 });
    expect(preset('geo', moonFrom)).toBeNull();
  });

  it('sun-synchronous is a circle at the inclination the console\'s planner finds with SGP4\'s node rate', () => {
    const iDeg = Planner.ssoInclination(R_EARTH + 600, 0) as number;
    expect(iDeg).toBeGreaterThan(97.7);
    expect(iDeg).toBeLessThan(97.9);
    const s = preset('sso', from, { h: 600, i: iDeg * DEG })!;
    expect([s.hp, s.ha, s.i, s.raan]).toEqual([600, 600, iDeg * DEG, 1.1]);
    expect(preset('sso', from, null)).toBeNull();
  });
});

describe('the transfer to it, flown', () => {
  it('from the page\'s 300 km at 28.5° to geostationary: the plane change shared between the two burns, as the closed form gives it', () => {
    const st = leo();
    const tr = buildTrajectory(st, [], opts());
    const t = toward(tr, preset('geo', wantedOf(st.s, 'earth', T0))!)!;
    const best = t.candidates.find(x => x.fits)!.c;
    /* the least sum over the split α of the two combined burns (scanned here, apart from the solver's own golden section) */
    const r1 = R_EARTH + 300, r2 = R_EARTH + GEO_H, at = (r1 + r2) / 2, th = 28.5 * DEG;
    const vc1 = Math.sqrt(GM_EARTH / r1), vc2 = Math.sqrt(GM_EARTH / r2);
    const vt1 = Math.sqrt(GM_EARTH * (2 / r1 - 1 / at)), vt2 = Math.sqrt(GM_EARTH * (2 / r2 - 1 / at));
    let least = Infinity;
    for (let k = 0; k <= 20000; k++) { const a = k / 20000; least = Math.min(least, combinedDv(vc1, vt1, a * th) + combinedDv(vt2, vc2, (1 - a) * th)); }
    expect(Math.abs(best.total - least * 1000)).toBeLessThan(0.5);
    expect(best.burns).toHaveLength(2);
    const f = flyToward(st, [], best, t, 'earth', opts());
    expect(f.reached).toBe(true);
  });

  it('GTO from the craft\'s own periapsis is one burn there, and bringing it down reaches its orbit, then re-enters', () => {
    const st = leo();
    const tr = buildTrajectory(st, [], opts());
    const from = wantedOf(st.s, 'earth', T0);
    const gto = toward(tr, preset('gto', from)!)!;
    /* the cheapest is one burn at the craft's periapsis, vis-viva's (the solver may reach it as a Hohmann whose second burn is
       nothing, which it drops) */
    const r = R_EARTH + 300, vc = Math.sqrt(GM_EARTH / r), vp = Math.sqrt(GM_EARTH * (2 / r - 2 / (r + R_EARTH + GEO_H)));
    expect(gto.candidates[0]!.c.burns).toHaveLength(1);
    expect(Math.abs(gto.candidates[0]!.c.total - (vp - vc) * 1000)).toBeLessThan(1e-6);
    /* every way there flown ends there: a burn given at the plan's very start too, which ends an arc of no length there (the
       orbit before it, once mistaken for the one after) */
    const atStart = gto.candidates.filter(x => x.c.burns[0]!.t === st.t);
    expect(atStart.length).toBeGreaterThan(0);
    for (const x of gto.candidates) expect(flyToward(st, [], x.c, gto, 'earth', opts()).reached, x.c.method).toBe(true);
    const down = toward(tr, preset('deorbit', from)!)!;
    const c = down.candidates.find(x => x.fits)!.c;
    expect(c.burns).toHaveLength(1);
    const f = flyToward(st, [], c, down, 'earth', opts());
    expect(f.reached).toBe(true);
    expect(f.ended).toBe('reentry');
  });

  it('draws each leg from one burn to the next, and the burns where the solver gives them', () => {
    const st = leo();
    const sso = { h: 600, i: (Planner.ssoInclination(R_EARTH + 600, 0) as number) * DEG };
    const t = toward(buildTrajectory(st, [], opts()), preset('sso', wantedOf(st.s, 'earth', T0), sso)!)!;
    for (const { c } of t.candidates.filter(x => x.c.burns.length > 1)) {
      const p = transferPath(st.s, T0, GM_EARTH, c);
      expect(p.burns).toHaveLength(c.burns.length);
      expect(p.legs).toHaveLength(c.burns.length - 1);
      p.legs.forEach((leg, k) => {
        expect(norm(sub(leg[0]!, p.burns[k]!)), c.method + ' leg ' + k + ' start').toBeLessThan(1e-6);
        expect(norm(sub(leg[leg.length - 1]!, p.burns[k + 1]!)), c.method + ' leg ' + k + ' end').toBeLessThan(1e-3);
      });
    }
  });

  it('a transfer whose burns fall past the end of the plan does not fit, and is never the one flown', () => {
    const st = leo();
    const sso = { h: 600, i: (Planner.ssoInclination(R_EARTH + 600, 0) as number) * DEG };
    const far = toward(buildTrajectory(st, [], opts(10)), preset('sso', wantedOf(st.s, 'earth', T0), sso)!)!;
    const bi = far.candidates.find(x => x.c.method === 'bielliptic-plane')!;
    expect(bi.fits).toBe(true);                                  // the high turn takes days: inside ten
    const near = toward(buildTrajectory(st, [], opts(1)), preset('sso', wantedOf(st.s, 'earth', T0), sso)!)!;
    expect(near.candidates.find(x => x.c.method === 'bielliptic-plane')!.fits).toBe(false);
    expect(near.candidates.find(x => x.fits)!.c.method).not.toBe('bielliptic-plane');
  });

  it('about the Moon, from a lunar orbit; and a wanted orbit about the other body is no orbit transfer', () => {
    const s = stateFromElements({ rp: R_MOON + 64, ra: R_MOON + 116, i: 1.2, raan: 2.1, argp: 0.4, nu: 1 }, GM_MOON);
    const st: Start = { body: 'moon', t: T0, s };
    const tr = buildTrajectory(st, [], opts());
    const from = wantedOf(s, 'moon', T0);
    const t = toward(tr, preset('lunar-equatorial', from)!)!;
    const c = t.candidates.find(x => x.fits)!.c;
    const f = flyToward(st, [], c, t, 'moon', opts());
    expect(f.reached).toBe(true);
    expect(toward(tr, preset('geo', wantedOf(leo().s, 'earth', T0))!)).toBeNull();
    expect(rbMax('moon')).toBeLessThan(SOI_MOON);
  });
});
