/* The Lagrange points of any pair of bodies (src/lib/mission/lpoints.ts): for the Earth and the Moon, lunar.ts's lagrange() to the
   bit, as the Moon page drew them; the classic numbers at the mean separation, the Moon page's and the README's; each point where the
   pulls and the frame's turning cancel, in the pair's own frame; how each holds a craft, against the roots of the linearised problem
   worked out afresh from the potential's own gradient; the pairs a sky holds, each secondary with what goes round it as one body at
   their barycentre; and the plan seen in the frame turning with a pair. */
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { frameOf, L_NAMES, lagrangeOf, pairKey, pairState, pairsIn, ROUTH, stabilityOf, turningPath, type LPoints } from '../../src/lib/mission/lpoints';
import { buildTrajectory, craftAt, encounters } from '../../src/lib/mission/patched';
import { earthAloneSky, earthMoonSky } from '../../src/lib/mission/sky';
import { solarSky } from '../../src/lib/mission/solar';
import { bodyState, etOf, type De440Decade, type De440Index } from '../../src/lib/mission/de440';
import type { MoonTable } from '../../src/lib/mission/moons';
import { AU, GM_EARTH, GM_MOON, GM_SUN, R_EARTH } from '../../src/lib/mission/bodies';
import { lunar, moonAt } from '../../src/lib/mission/ephem';
import { lambertAlong } from '../../src/lib/mission/lambert';
import { dvComponents, nodeFrame } from '../../src/lib/mission/node';
import { propagate } from '../../src/lib/mission/uv';
import { add, cross, dot, scale, sub, unit } from '../../src/lib/mission/vec';
import { elements } from '../../src/lib/mission/conic';
import type { State, Vec3 } from '../../src/lib/types';
import { DEG, dist, mag, rng } from './helpers';

const ROOT = path.resolve(__dirname, '..', '..');
const index: De440Index = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'de440', 'index.json'), 'utf8'));
const decade = (year: number): De440Decade => {
  const d = index.decades.find(x => x.year === year)!, b = fs.readFileSync(path.join(ROOT, 'data', 'de440', d.file));
  const ab = new ArrayBuffer(b.length);
  new Uint8Array(ab).set(b);
  return { year, et0: d.et0, et1: d.et1, data: new Float64Array(ab), runs: d.runs };
};
const MOONS = (JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'moons.json'), 'utf8')) as MoonTable).moons;
const DECADES = [decade(2020), decade(2030)];
const info = (n: number) => index.bodies.find(b => b.target === n)!;
const T0 = Date.UTC(2026, 10, 1), DAY = 86400_000;
const Y2000 = Date.UTC(2000, 0, 1), Y2100 = Date.UTC(2100, 0, 1);
const vec = (v: Vec3) => [v.x, v.y, v.z];
const bits = (a: number[], b: number[]) => a.length === b.length && a.every((x, i) => Object.is(x, b[i]));

/** a pair on a circle at separation R: the secondary on +x, moving along +y */
const onCircle = (R: number, gm: number): State => ({ r: { x: R, y: 0, z: 0 }, v: { x: 0, y: Math.sqrt(gm / R), z: 0 } });

describe('the Earth and the Moon, as the Moon page drew them', () => {
  it('is lunar.ts\'s lagrange() to the bit at every instant asked, 2000-2100', () => {
    const r = rng(69);
    for (let k = 0; k < 64; k++) {
      const ms = Y2000 + r() * (Y2100 - Y2000);
      const a = lagrangeOf(moonAt(ms), GM_EARTH, GM_MOON), b = lunar.lagrange(ms);
      const what = new Date(ms).toISOString();
      expect([a.mu, a.R, a.n], what).toEqual([b.mu, b.R, b.n]);
      expect(bits([a.mu, a.R, a.n], [b.mu, b.R, b.n]), what).toBe(true);
      for (const n of L_NAMES) {
        expect(bits(vec(a.at[n]), vec(b[n])), what + ' ' + n).toBe(true);
        expect(bits([a.d[n], a.fromSecond[n], a.xi[n]], [b.d[n], b.fromMoon[n], b.xi[n]]), what + ' ' + n).toBe(true);
      }
      expect(bits([...vec(a.bary), ...vec(a.second), ...vec(a.er), ...vec(a.et), ...vec(a.h)],
        [...vec(b.bary), ...vec(b.moon), ...vec(b.erHat), ...vec(b.etHat), ...vec(b.hHat)]), what).toBe(true);
    }
  });

  /* μ from the two GMs, as lunar.ts takes it. The Moon page's text and the README once quoted L1 at 58,024 km from the Moon and
     L2 at 64,521: the roots of the μ worked out from kilogrammes, 0.0253 % high, which lunar.ts's own note says it gave up; its
     roots on the GMs' are these (an independent solver in 40 digits agrees to the metre) */
  it('gives the classic numbers at the mean separation, 384,400 km, on the GMs\' mass ratio', () => {
    const lp = lagrangeOf(onCircle(384400, GM_EARTH + GM_MOON), GM_EARTH, GM_MOON);
    const km = (x: number) => Math.round(x);
    expect([km(lp.d.L1), km(lp.fromSecond.L1)]).toEqual([326381, 58019]);
    expect([km(lp.d.L2), km(lp.fromSecond.L2)]).toEqual([448915, 64515]);
    expect([km(lp.d.L3), km(lp.fromSecond.L3)]).toEqual([381675, 766075]);
    expect([km(lp.d.L4), km(lp.d.L5), km(lp.fromSecond.L4)]).toEqual([384400, 384400, 384400]);
    expect(km(mag(lp.bary))).toBe(4671);
    /* the e-folding times the Moon page quotes, and its README: twelve times quicker than the Sun and Earth's 23 days */
    const days = (k: 'L1' | 'L2' | 'L3') => stabilityOf(lp, k).efold / 86400;
    expect([days('L1').toFixed(2), days('L2').toFixed(2), days('L3').toFixed(1)]).toEqual(['1.48', '2.01', '24.4']);
    expect(['L1', 'L2', 'L3'].map(k => stabilityOf(lp, k as 'L1').kind)).toEqual(['saddle', 'saddle', 'saddle']);
    expect(['L4', 'L5'].map(k => stabilityOf(lp, k as 'L4'))).toEqual([{ kind: 'stable', efold: Infinity }, { kind: 'stable', efold: Infinity }]);
  });
});

describe('any pair', () => {
  /* the pairs the planner's skies hold, each with its GMs: the Earth and Moon, the Sun and the Earth-Moon pair, Sun-Jupiter (Lucy's
     Trojans), Pluto-Charon (over Routh's limit), and one either side of the limit */
  const charon = MOONS.find(m => m.id === 'charon')!.gm, pluto = info(9).gm - charon;
  const CASES: [string, number, number, number][] = [
    ['Earth-Moon', GM_EARTH, GM_MOON, 384400],
    ['Sun-Earth', GM_SUN, GM_EARTH + GM_MOON, AU],
    ['Sun-Jupiter', GM_SUN, info(5).gm, 5.2 * AU],
    ['Pluto-Charon', pluto, charon, 19596],
    ['under Routh', 1 - ROUTH * (1 - 1e-6), ROUTH * (1 - 1e-6), 1],
    ['over Routh', 1 - ROUTH * (1 + 1e-3), ROUTH * (1 + 1e-3), 1]
  ];

  /** a point's place in the pair's own frame, in separations from the barycentre (the frame gradOmega is written in) */
  const own = (lp: LPoints, p: Vec3): Vec3 => { const q = sub(p, lp.bary); return { x: dot(q, lp.er) / lp.R, y: dot(q, lp.et) / lp.R, z: dot(q, lp.h) / lp.R }; };

  it('puts each point where the two pulls and the frame\'s turning cancel, L4 ahead of the secondary', () => {
    const r = rng(7);
    for (const [what, gm1, gm2, R] of CASES) {
      /* an orbit not quite circular, in a tilted plane: the frame comes from its state, wherever that points */
      const k = unit({ x: r() - 0.5, y: r() - 0.5, z: r() - 0.5 }), e1 = unit(cross(k, { x: 0, y: 0, z: 1 })), e2 = cross(k, e1);
      const s = { r: scale(e1, R), v: add(scale(e2, Math.sqrt((gm1 + gm2) / R) * 1.03), scale(e1, Math.sqrt((gm1 + gm2) / R) * 0.04)) };
      const lp = lagrangeOf(s, gm1, gm2);
      expect(dist(own(lp, lp.second), { x: 1 - lp.mu, y: 0, z: 0 }), what).toBeLessThan(1e-12);
      for (const n of L_NAMES) {
        const q = own(lp, lp.at[n]), g = lunar.gradOmega(q.x, q.y, q.z, lp.mu);
        expect(mag(g), `${what} ${n}`).toBeLessThan(1e-11);
        expect(Math.abs(q.z), `${what} ${n}`).toBeLessThan(1e-14);
      }
      expect(dot(lp.at.L4, lp.et), what).toBeGreaterThan(0);
      expect(dot(lp.et, s.v), what).toBeGreaterThan(0);
      expect(dot(lp.h, cross(s.r, s.v)), what).toBeGreaterThan(0);
    }
  });

  it('says how each point holds a craft as the linearised problem, worked out afresh from the potential\'s gradient, does', () => {
    for (const [what, gm1, gm2, R] of CASES) {
      const lp = lagrangeOf(onCircle(R, gm1 + gm2), gm1, gm2);
      for (const n of L_NAMES) {
        const q = own(lp, lp.at[n]), h = 1e-6, mu = lp.mu;
        /* the potential's second derivatives by central differences of its gradient, in the plane */
        const gx = (x: number, y: number) => lunar.gradOmega(x, y, 0, mu);
        const xx = (gx(q.x + h, q.y).x - gx(q.x - h, q.y).x) / (2 * h), yy = (gx(q.x, q.y + h).y - gx(q.x, q.y - h).y) / (2 * h);
        const xy = (gx(q.x, q.y + h).x - gx(q.x, q.y - h).x) / (2 * h);
        /* ẍ − 2ẏ = Ωxx x + Ωxy y, ÿ + 2ẋ = Ωxy x + Ωyy y: λ⁴ + (4 − Ωxx − Ωyy)λ² + (ΩxxΩyy − Ωxy²) = 0, λ² by the quadratic (complex
           when its discriminant is negative), the growth rate the largest real part of the four λ */
        const A = 4 - xx - yy, B = xx * yy - xy * xy, disc = A * A - 4 * B;
        const roots: [number, number][] = disc >= 0 ? [[(-A + Math.sqrt(disc)) / 2, 0], [(-A - Math.sqrt(disc)) / 2, 0]]
          : [[-A / 2, Math.sqrt(-disc) / 2], [-A / 2, -Math.sqrt(-disc) / 2]];
        const re = Math.max(...roots.map(([a, b]) => Math.sqrt((Math.hypot(a, b) + a) / 2)));
        const st = stabilityOf(lp, n);
        if (st.kind === 'stable') expect(re, `${what} ${n}`).toBeLessThan(2e-4);
        else expect(Math.abs(1 / (re * lp.n) / st.efold - 1), `${what} ${n}`).toBeLessThan(1e-5);
      }
    }
  });

  it('holds the triangular points below Routh\'s limit and loses them above it, Pluto and Charon among those lost', () => {
    const at = (gm1: number, gm2: number, R: number) => lagrangeOf(onCircle(R, gm1 + gm2), gm1, gm2);
    for (const [what, gm1, gm2, R] of CASES) {
      const lp = at(gm1, gm2, R);
      expect(stabilityOf(lp, 'L4'), what).toEqual(stabilityOf(lp, 'L5'));
      expect(stabilityOf(lp, 'L4').kind, what).toBe(lp.mu < ROUTH ? 'stable' : 'unstable');
    }
    expect(ROUTH.toFixed(5)).toBe('0.03852');
    const pc = at(pluto, charon, 19596);
    expect(pc.mu.toFixed(4)).toBe('0.1088');
    expect((stabilityOf(pc, 'L4').efold / 86400).toFixed(1)).toBe('2.6');
  });

  it('gives the Sun and Earth\'s, about 1.5 million km out, e-folding in 23.0 and 23.4 days', () => {
    const lp = lagrangeOf(onCircle(AU, GM_SUN + GM_EARTH + GM_MOON), GM_SUN, GM_EARTH + GM_MOON);
    expect([(lp.fromSecond.L1 / 1e6).toFixed(2), (lp.fromSecond.L2 / 1e6).toFixed(2)]).toEqual(['1.50', '1.51']);
    expect([(stabilityOf(lp, 'L1').efold / 86400).toFixed(1), (stabilityOf(lp, 'L2').efold / 86400).toFixed(1)]).toEqual(['23.0', '23.4']);
  });
});

describe('the pairs a sky holds', () => {
  const EM = earthMoonSky(moonAt) as unknown as Parameters<typeof pairsIn>[0];
  const SUN = solarSky(index, DECADES, moonAt), SUN_NO_MOON = solarSky(index, DECADES, moonAt, [], [], new Set(['moon']));
  const SUN_MOONS = solarSky(index, DECADES, moonAt, MOONS);

  it('lists each body with the one it goes round: the Earth and Moon alone in the Earth\'s own sky, none with the Earth alone', () => {
    expect(pairsIn(EM).map(pairKey)).toEqual(['earth/moon']);
    expect(pairsIn(earthAloneSky())).toEqual([]);
    expect(pairsIn(SUN).map(pairKey)).toEqual(['sun/mercury', 'sun/venus', 'sun/earth', 'earth/moon', 'sun/mars', 'sun/jupiter', 'sun/saturn', 'sun/uranus', 'sun/neptune', 'sun/pluto']);
    expect(pairsIn(SUN_MOONS).map(pairKey)).toContain('jupiter/io');
    expect(pairsIn(SUN_MOONS).map(pairKey)).toContain('pluto/charon');
  });

  it('takes the Earth and Moon as the Moon page did, and the Earth about the Sun with its Moon, at their barycentre, DE440\'s', () => {
    const r = rng(3);
    for (let k = 0; k < 16; k++) {
      const ms = T0 + r() * 12 * 365 * DAY, et = etOf(ms);
      const em = pairState(EM, { primary: 'earth', secondary: 'moon' }, ms), m = moonAt(ms);
      expect(bits([...vec(em.s.r), ...vec(em.s.v), em.gm1, em.gm2], [...vec(m.r), ...vec(m.v), GM_EARTH, GM_MOON])).toBe(true);
      const se = pairState(SUN, { primary: 'sun', secondary: 'earth' }, ms);
      const dec = DECADES.find(d => et < d.et1)!, emb = bodyState(dec, info(3), et)!, sun = bodyState(dec, info(10), et)!;
      expect(dist(se.s.r, sub(emb.r, sun.r))).toBeLessThan(1e-6);
      expect(dist(se.s.v, sub(emb.v, sun.v))).toBeLessThan(1e-12);
      expect(se.gm2).toBe(GM_EARTH + GM_MOON);
      /* with the Moon's mark cleared, the Earth is the Earth alone, as the plan flies it */
      const alone = pairState(SUN_NO_MOON, { primary: 'sun', secondary: 'earth' }, ms), e = SUN_NO_MOON.stateOf('earth', ms);
      expect(bits([...vec(alone.s.r), ...vec(alone.s.v), alone.gm2], [...vec(e.r), ...vec(e.v), GM_EARTH])).toBe(true);
    }
  });

  it('takes a planet with its moons at its system\'s barycentre, with its system\'s GM', () => {
    for (const ms of [T0, T0 + 900 * DAY]) {
      const et = etOf(ms), dec = DECADES.find(d => et < d.et1)!;
      for (const [id, n] of [['jupiter', 5], ['saturn', 6], ['pluto', 9]] as const) {
        const p = pairState(SUN_MOONS, { primary: 'sun', secondary: id }, ms);
        const b = bodyState(dec, info(n), et)!, sun = bodyState(dec, info(10), et)!;
        expect(dist(p.s.r, sub(b.r, sun.r)), id).toBeLessThan(1e-5);
        expect(Math.abs(p.gm2 / info(n).gm - 1), id).toBeLessThan(1e-14);
      }
    }
  });
});

describe('the plan in the frame turning with a pair', () => {
  /* patched.test.ts's TLI: a circle in the Moon's plane, aimed by Lambert at the Moon three days on, past it by 4,000 km */
  const days = 3, mArr = moonAt(T0 + days * DAY);
  const n = unit(cross(mArr.r, mArr.v)), e1 = unit(mArr.r), e2 = cross(n, e1), ang = -175 * DEG;
  const rh = add(scale(e1, Math.cos(ang)), scale(e2, Math.sin(ang))), th = cross(n, rh), r0 = R_EARTH + 300;
  const s0 = { r: scale(rh, r0), v: scale(th, Math.sqrt(GM_EARTH / r0)) };
  const aim = add(mArr.r, scale(unit(cross(n, mArr.r)), -4000));
  const sol = lambertAlong(s0.r, aim, days * 86400, GM_EARTH, cross(s0.r, s0.v))!;
  const node = { t: T0, dv: dvComponents(nodeFrame(s0), sub(sol.v1, s0.v)) };
  const tr = buildTrajectory({ body: 'earth', t: T0, s: s0 }, [node], { horizonMs: 8 * DAY, moon: moonAt });
  const pair = { primary: 'earth', secondary: 'moon' };
  const path = turningPath(tr as never, pair);

  it('turns each point at its own instant, so its distances from the Earth and from the Moon are the ones flown', () => {
    expect(encounters(tr).length).toBeGreaterThan(0);
    for (const p of path) {
      const c = craftAt(tr, p.t, moonAt)!.geo.r, m = moonAt(p.t), f = frameOf(m);
      expect(Math.abs(mag(p.r) - mag(c))).toBeLessThan(1e-6 * mag(c));
      /* the Moon sits on +er at its distance then */
      expect(Math.abs(dist(p.r, { x: mag(m.r), y: 0, z: 0 }) - dist(c, m.r))).toBeLessThan(1e-6 * mag(c));
      expect(Math.abs(p.r.z - dot(c, f.h))).toBeLessThan(1e-6 * mag(c));
    }
  });

  it('runs from the plan\'s start to its end in time, and draws the pass by the Moon as finely as its arc', () => {
    expect(path[0]!.t).toBe(T0);
    expect(path[path.length - 1]!.t).toBe(tr.segments[tr.segments.length - 1]!.t1);
    for (let k = 1; k < path.length; k++) expect(path[k]!.t).toBeGreaterThan(path[k - 1]!.t);
    const e = encounters(tr)[0]!;
    const near = Math.min(...path.map(p => dist(p.r, { x: mag(moonAt(p.t).r), y: 0, z: 0 })));
    expect(near / e.d - 1).toBeLessThan(1e-3);
    expect(near / e.d - 1).toBeGreaterThanOrEqual(-1e-9);
  });

  /* the frame turns two degrees between two points at most: about 3.6 hours of the Moon's month */
  const step = 2 * Math.PI / 180 / lagrangeOf(moonAt(T0), GM_EARTH, GM_MOON).n * 1000;
  it('spreads each arc\'s points over the whole of its time: the way out to the Moon, part of a turn of a long ellipse, too', () => {
    expect(tr.segments.filter(g => g.t1 > g.t0).map(g => g.body).join()).toBe("earth,moon");
    for (let i = 0; i < tr.segments.length; i++) {
      const g = tr.segments[i]!, ts = [g.t0, ...path.filter(p => p.arc === i).map(p => p.t), g.t1].sort((a, b) => a - b);
      /* a burn at the plan's start leaves an arc of no time before it */
      if (!(g.t1 > g.t0)) continue;
      let gap = 0;
      for (let k = 1; k < ts.length; k++) gap = Math.max(gap, ts[k]! - ts[k - 1]!);
      expect(gap / step, `${g.body} arc ${i}`).toBeLessThanOrEqual(1 + 1e-9);
    }
  });

  it('and by its true anomaly, three degrees apart at most, from the arc\'s start to its end', () => {
    for (let i = 0; i < tr.segments.length; i++) {
      const g = tr.segments[i]!;
      if (!(g.t1 > g.t0)) continue;
      const nus = [g.t0, ...path.filter(p => p.arc === i).map(p => p.t), g.t1].sort((a, b) => a - b)
        .map(t => elements(propagate(g.s0, (t - g.t0) / 1000, g.el.mu)!, g.el.mu).nu);
      let worst = 0;
      for (let k = 1; k < nus.length; k++) worst = Math.max(worst, Math.abs(Math.atan2(Math.sin(nus[k]! - nus[k - 1]!), Math.cos(nus[k]! - nus[k - 1]!))));
      expect(worst / DEG, `${g.body} arc ${i}`).toBeLessThan(3.3);
    }
  });

  it('follows a closed orbit through every turn, and keeps to its budget on a long one', () => {
    const circle = buildTrajectory({ body: 'earth', t: T0, s: s0 }, [], { horizonMs: 2 * DAY, moon: moonAt });
    const p2 = turningPath(circle as never, pair);
    const turns = 2 * DAY / 1000 / circle.segments[0]!.el.period;
    expect(p2.length).toBeGreaterThan(turns * 100);
    for (const p of p2) expect(Math.abs(mag(p.r) / r0 - 1)).toBeLessThan(1e-9);
    /* each turn goes round once: the angle in the turning frame, unwrapped, ends near turns × 2π less the frame's own turn */
    let a = 0;
    for (let k = 1; k < p2.length; k++) {
      const u = p2[k - 1]!.r, v = p2[k]!.r;
      let d = Math.atan2(u.x * v.y - u.y * v.x, u.x * v.x + u.y * v.y);
      a += d;
    }
    const moonTurn = 2 * DAY / 1000 * lagrangeOf(moonAt(T0), GM_EARTH, GM_MOON).n;
    expect(Math.abs(Math.abs(a) - (turns * 2 * Math.PI - moonTurn * Math.sign(dot(n, cross(s0.r, s0.v)))))).toBeLessThan(0.3);
    const long = buildTrajectory({ body: 'earth', t: T0, s: s0 }, [], { horizonMs: 30 * DAY, moon: moonAt });
    expect(turningPath(long as never, pair, 3000).length).toBeLessThanOrEqual(3000 + 16);
  });
});
