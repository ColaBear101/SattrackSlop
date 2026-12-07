/* The cases the mission planner's gate records (verification/gate/mission-golden.js): one function, run in a blank Chromium page
 * with the planner's maths loaded (verification/.build/mission.cjs, as `Mission`), satellite.js (the reference copy, as
 * `satellite`) and the Moon pages' data (public/moon/moondata.js, as `MoonData`). It must be self-contained: it is sent to the page
 * as text. Every number it returns is recorded; -0, NaN and the infinities are tagged by the runner, so nothing is lost on the way.
 *
 * What it flies is what the tests and the node suite fly, so a refactor that moves one bit anywhere in the planner's maths is
 * seen here:
 *   - the seeded families of tests/mission/patched.test.ts (rng 31, 7, 32, 77) and transfer.test.ts (rng 52), recorded as digests;
 *   - an impact, a flyby, an insertion at its periselene, a trim inside the sphere and a node that turns the craft back, a lunar
 *     orbit with nodes given out of order, a re-entry, an escape, the arc limit;
 *   - every quick node, the tank's account and the orbit readout, from the page's own 300 km circle at 28.5°;
 *   - every preset of the orbit wanted (from that circle, and from a lunar orbit), with the transfers to it, the chosen one flown,
 *     its handles and a drag of each;
 *   - the three starts (SGP4 on a catalogue element set, the lunar orbiters' sets, an orbit of one's own);
 *   - the Moon, the lunar pole and the frame matrices at 64 instants across 2000-2100;
 *   - the node suite's eight trips: the porkchop's cheapest cell, Lambert, the aiming (nodes, residuals, iterations, flights),
 *     the insertion, and the plan flown. */
'use strict';

function missionCases(M, SAT, MD) {
  const DAY = 86400e3, T0 = Date.UTC(2026, 10, 1);
  const { GM_EARTH, GM_MOON, R_EARTH, R_MOON, SOI_MOON, SOI_EARTH } = M.bodies;
  const { moonAt, moonPos } = M.ephem;
  const V = M.vec;
  const mag = v => Math.hypot(v.x, v.y, v.z);
  /** mulberry32, as tests/mission/helpers.ts */
  const rng = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

  /* ---- what is kept of each thing: a whitelist, so a field added later does not count ---- */
  const v3 = v => (v ? [v.x, v.y, v.z] : null);
  const st = s => (s ? [...v3(s.r), ...v3(s.v)] : null);
  const ELS = ['mu', 'a', 'e', 'i', 'raan', 'argp', 'nu', 'p', 'rp', 'ra', 'energy', 'period'];
  const el = e => [...ELS.map(k => e[k]), ...v3(e.h), ...v3(e.P), ...v3(e.Q), ...v3(e.node)];
  const seg = g => [g.body, g.t0, g.t1, g.end, g.node, st(g.s0), st(g.s1), el(g.el)];
  const dv = d => (d ? [d.p, d.n, d.r] : null);
  const node = n => (n ? [n.t, dv(n.dv)] : null);
  const MEASURES = ['periselene', 'lunar-inclination', 'return-perigee', 'apoapsis', 'periapsis', 'inclination', 'bdott', 'bdotr'];
  const traj = (tr, full) => {
    const o = {
      segs: tr.segments.map(seg), closest: tr.closest ? [tr.closest.t, tr.closest.d] : null, ended: tr.ended, applied: tr.nodesApplied,
      encounters: M.patched.encounters(tr).map(x => [x.first, x.last, x.arc, x.t, x.d, x.impact])
    };
    if (full) {
      const g0 = tr.segments[0], g1 = tr.segments[tr.segments.length - 1];
      const at = [];
      for (let k = 0; k < 32; k++) {
        const t = g0.t0 + (g1.t1 - g0.t0) * k / 31;
        const c = M.patched.craftAt(tr, t, moonAt);
        at.push(c ? [c.body, st(c.s), st(c.geo)] : null);
      }
      o.craftAt = at;
      o.measures = MEASURES.map(k => M.target.measure(tr, k));
    }
    return o;
  };
  const fly = (start, nodes, horizonMs, more) => M.patched.buildTrajectory(start, nodes, Object.assign({ horizonMs, moon: moonAt }, more || {}));
  const out = {};

  /* ---- tests/mission/patched.test.ts's TLI: a circle in the Moon's plane, Lambert at the Moon's centre `days` later ---- */
  function tliCase(alt, days, depOffsetS, aim) {
    depOffsetS = depOffsetS || 0;
    const mArr0 = moonAt(T0 + days * DAY);
    const hM = V.cross(mArr0.r, mArr0.v);
    const n = { x: hM.x / mag(hM), y: hM.y / mag(hM), z: hM.z / mag(hM) };
    const e1 = { x: mArr0.r.x / mag(mArr0.r), y: mArr0.r.y / mag(mArr0.r), z: mArr0.r.z / mag(mArr0.r) };
    const e2 = V.cross(n, e1);
    const ang = -175 * Math.PI / 180;
    const rh = { x: Math.cos(ang) * e1.x + Math.sin(ang) * e2.x, y: Math.cos(ang) * e1.y + Math.sin(ang) * e2.y, z: Math.cos(ang) * e1.z + Math.sin(ang) * e2.z };
    const th = V.cross(n, rh);
    const r = R_EARTH + alt, v = Math.sqrt(GM_EARTH / r);
    const s = { r: { x: rh.x * r, y: rh.y * r, z: rh.z * r }, v: { x: th.x * v, y: th.y * v, z: th.z * v } };
    const tDep = T0 + depOffsetS * 1000;
    const sDep = M.uv.propagate(s, depOffsetS, GM_EARTH);
    const mArr = moonAt(tDep + days * DAY);
    const sol = M.lambert.lambertAlong(sDep.r, aim ? V.add(mArr.r, aim(mArr, n)) : mArr.r, days * 86400, GM_EARTH, V.cross(s.r, s.v));
    return { start: { body: 'earth', t: T0, s }, node: { t: tDep, dv: M.node.dvComponents(M.node.nodeFrame(sDep), V.sub(sol.v1, sDep.v)) } };
  }

  /* the impact, the flyby, the insertion, the trim, the turn back */
  {
    const { start, node: tli } = tliCase(300, 3.2);
    out.impact = traj(fly(start, [tli], 6 * DAY), true);
    let fb = null;
    for (let k = 1; k <= 60 && !fb; k++) {
      const n2 = { t: tli.t, dv: Object.assign({}, tli.dv, { p: tli.dv.p - 0.5 * k }) };
      const tr = fly(start, [n2], 12 * DAY);
      const arc = tr.segments.findIndex(g => g.end === 'soi-out');
      if (arc >= 0 && tr.segments[arc].el.rp > R_MOON + 1000) fb = { node: n2, tr, arc };
    }
    out.flyby = { node: node(fb.node), arc: fb.arc, traj: traj(fb.tr, true), bplane: (b => (b ? [v3(b.S), v3(b.T), v3(b.R), b.bt, b.br, b.b, b.vinf, b.delta] : null))(M.target.bPlane(fb.tr)) };
    const loi = M.target.lunarInsertion(fb.tr);
    out.insertion = { loi: [loi.t, st(loi.s), dv(loi.dv)], traj: traj(fly(start, [fb.node, { t: loi.t, dv: loi.dv }], 12 * DAY), true) };
    const g = fb.tr.segments[fb.arc], tp = M.patched.encounters(fb.tr)[0].t, tMid = Math.round((g.t0 + tp) / 2);
    out.trim = traj(fly(start, [fb.node, { t: tMid, dv: { p: 5, n: 0, r: 0 } }], 12 * DAY), true);
    const c = M.patched.craftAt(fb.tr, tMid, moonAt);
    out.turnBack = traj(fly(start, [fb.node, { t: tMid, dv: { p: -2 * mag(c.s.v) * 1000, n: 0, r: 0 } }], 12 * DAY), true);
  }

  /* the other ends, a lunar orbit with nodes out of order, the arc limit */
  {
    const leo = M.conic.stateFromElements({ rp: R_EARTH + 400, e: 0, i: 0.9, raan: 1, argp: 0, nu: 0 }, GM_EARTH);
    out.leo = traj(fly({ body: 'earth', t: T0, s: leo }, [], 3 * DAY), true);
    const low = M.conic.stateFromElements({ rp: R_EARTH + 80, ra: R_EARTH + 2000, i: 0.5, raan: 0, argp: 0, nu: Math.PI }, GM_EARTH);
    out.reentry = traj(fly({ body: 'earth', t: T0, s: low }, [], DAY), true);
    const h = { r: { x: R_EARTH + 500, y: 0, z: 0 }, v: { x: 0, y: 11.6, z: 0 } };
    out.escape = traj(M.patched.buildTrajectory({ body: 'earth', t: T0, s: h }, [], { horizonMs: 60 * DAY, moon: () => ({ r: { x: 0, y: 0, z: 1e7 }, v: { x: 0, y: 0, z: 0 } }) }), false);
    const lunar = M.conic.stateFromElements({ rp: R_MOON + 100, e: 0, i: 1.5, raan: 0, argp: 0, nu: 0 }, GM_MOON);
    const nodes = [{ t: T0 + 3600000, dv: { p: 10, n: 0, r: 0 } }, { t: T0 + 600000, dv: { p: 5, n: 0, r: 0 } }];
    out.lunarNodes = traj(fly({ body: 'moon', t: T0, s: lunar }, nodes, DAY), true);
    const { start, node: tli } = tliCase(300, 3.2);
    out.limit = traj(fly(start, [tli], 6 * DAY, { maxSegments: 2 }), false);
  }

  /* ---- the seeded families (recorded as digests by the runner) ---- */
  {
    const { start, node: tli } = tliCase(300, 3.2);
    let R = rng(31);
    const nearMiss = [];
    for (let k = 0; k < 40; k++) {
      const n2 = { t: tli.t, dv: { p: tli.dv.p - 2 - 6 * R(), n: tli.dv.n + 20 * (R() - 0.5), r: tli.dv.r } };
      nearMiss.push(traj(fly(start, [n2], 12 * DAY), false));
    }
    out.familyNearMiss = nearMiss;
    R = rng(7);
    const exits = [];
    for (let k = 0; k < 120; k++) {
      const n2 = { t: tli.t, dv: { p: tli.dv.p - 2 - 30 * R(), n: tli.dv.n + 40 * (R() - 0.5), r: tli.dv.r + 20 * (R() - 0.5) } };
      exits.push(traj(fly(start, [n2], 12 * DAY), false));
    }
    out.familyExits = exits;
    R = rng(32);
    const scan = [];
    for (let k = 0; k < 200; k++) {
      const c = tliCase(200 + 1000 * R(), 2.5 + 2 * R(), 5400 * R());
      const n2 = { t: c.node.t, dv: { p: c.node.dv.p + 40 * (R() - 0.5), n: c.node.dv.n + 60 * (R() - 0.5), r: c.node.dv.r + 20 * (R() - 0.5) } };
      scan.push(traj(fly(c.start, [n2], 8 * DAY), false));
    }
    out.familyScan = scan;
    R = rng(77);
    const graze = [];
    for (let k = 0; k < 150; k++) {
      const days = 2.6 + 1.6 * R(), f = 0.97 + 0.11 * R(), phi = 2 * Math.PI * R();
      const c = tliCase(300, days, 0, (m, n) => V.add(V.scale(m.r, SOI_MOON * f * Math.cos(phi) / mag(m.r)), V.scale(n, SOI_MOON * f * Math.sin(phi))));
      graze.push(traj(fly(c.start, [c.node], (days + 1.5) * DAY), false));
    }
    out.familyGraze = graze;
  }
  {
    const R = rng(52), cand = c => [c.method, c.burns.map(b => [b.t, dv(b.dv)]), c.total, c.duration, [c.miss.rp, c.miss.ra, c.miss.plane, c.miss.apse]];
    const res = [];
    for (let k = 0; k < 300; k++) {
      const s = M.conic.stateFromElements({ rp: R_EARTH + 300 + 2000 * R(), e: 0.2 * R(), i: Math.PI * R(), raan: 2 * Math.PI * R(), argp: 2 * Math.PI * R(), nu: 2 * Math.PI * R() }, GM_EARTH);
      const rp = R_EARTH + 300 + 30000 * R(), ra = rp + 30000 * R();
      const T = { rp, ra, i: Math.PI * R(), raan: 2 * Math.PI * R(), argp: 2 * Math.PI * R() };
      const r = M.transfer.planTransfer(s, T0, GM_EARTH, T, 0.9 * SOI_EARTH);
      res.push([r.best ? cand(r.best) : null, r.candidates.map(cand)]);
    }
    out.familyTransfer = res;
  }

  /* ---- the page's own craft: a 300 km circle at 28.5° (state/craft.svelte.ts's DEFAULT_OWN), quick nodes, tank, readout ---- */
  const own = { body: 'earth', hp: 300, ha: 300, i: 28.5, raan: 0, argp: 0, nu: 0 };
  const ownStart = M.sources.fromOwn(own, T0);
  {
    const start = { body: ownStart.body, t: ownStart.t, s: ownStart.s };
    const tr = fly(start, [], 10 * DAY);
    const quick = {};
    for (const [kind, height] of [['circularize-apo'], ['circularize-peri'], ['apo-to', 35786], ['peri-to', 200], ['equator'], ['moon-plane']]) {
      const q = M.nodes.quickNode(tr, kind, { height, moon: moonAt });
      quick[kind] = q.node ? [node(q.node), q.arc] : q.refused;
    }
    out.quick = quick;
    const apo = M.nodes.quickNode(tr, 'apo-to', { height: 35786, moon: moonAt });
    const tr1 = fly(start, [apo.node], 10 * DAY);
    const circ = M.nodes.quickNode(tr1, 'circularize-apo', { moon: moonAt });
    const nodes = [apo.node, circ.node];
    const tr2 = fly(start, nodes, 10 * DAY);
    out.hohmann = traj(tr2, true);
    const craft = { dry: 600, fuel: 900, engine: { isp: 315, thrust: 440 } };
    out.burnRows = M.nodes.burnRows(craft, nodes, tr2).map(b => [b.index, b.applied, b.startT,
      b.entry ? [b.entry.dv, b.entry.massBefore, b.entry.massAfter, b.entry.fuelUsed, b.entry.fuelLeft, b.entry.dvLeft, b.entry.seconds, b.entry.short] : null,
      b.before ? seg(b.before) : null, b.after ? seg(b.after) : null]);
    out.summary = tr2.segments.map(g => (s => [s.body, s.pe, s.ap, s.inc, s.period, s.open])(M.nodes.orbitSummary(g)));
    out.patchOf = [0, 1].map(i => (g => (g ? seg(g) : null))(M.nodes.patchOf(start, nodes, i, { horizonMs: 10 * DAY, moon: moonAt })));
    out.timeAtAnomaly = tr2.segments.map(g => [0.5, 2, 4].map(nu => M.nodes.timeAtAnomaly(g, nu, g.t0)));
  }

  /* ---- the orbit wanted: every preset, the transfers to it, the one flown, its handles and their drags ---- */
  {
    const W = M.wanted;
    const wantedOut = {};
    const run = (start, body, t0, name, horizon) => {
      const tr = fly(start, [], horizon);
      const g = tr.segments[0];
      const from = W.wantedOf(g.s0, body, g.t0);
      for (const id of W.PRESETS_FOR[body]) {
        const w = W.preset(id, from, id === 'sso' ? { h: (from.hp + from.ha) / 2, i: 97.0 * Math.PI / 180 } : null);
        if (!w) { wantedOut[name + ':' + id] = null; continue; }
        const t = W.toward(tr, w);
        const rec = { w: [w.body, w.hp, w.ha, w.i, w.raan, w.argp], target: t ? [t.target.rp, t.target.ra, t.target.i, t.target.raan, t.target.argp] : null };
        if (t) {
          rec.candidates = t.candidates.map(x => [x.fits, x.c.method, x.c.total, x.c.burns.map(b => [b.t, dv(b.dv)])]);
          const pick = t.candidates.find(x => x.fits);
          if (pick) {
            const f = W.flyToward(start, [], pick.c, t, body, { horizonMs: horizon, moon: moonAt });
            rec.flown = [f.reached, f.allBurned, f.ended, f.miss ? [f.miss.rp, f.miss.ra, f.miss.plane, f.miss.apse] : null];
            const p = W.transferPath(g.s0, g.t0, M.bodies.BODIES[body].mu, pick.c, 24);
            rec.path = [p.legs.map(l => l.map(v3)), p.burns.map(v3)];
          }
        }
        const geo = W.geometry(w, t0, 32);
        rec.geometry = [v3(geo.pe), v3(geo.ap), v3(geo.an), v3(geo.tilt), ['pe', 'ap', 'an', 'tilt'].map(h => v3(geo.normal[h])), geo.points.map(v3)];
        rec.drags = ['pe', 'ap', 'an', 'tilt'].map(h => (q => [false, true].map(snap => (d => [d.hp, d.ha, d.i, d.raan, d.argp])(W.dragTo(w, h, q, t0, snap))))(V.scale(geo[h], 1.07)));
        wantedOut[name + ':' + id] = rec;
      }
      wantedOut[name + ':from'] = [from.body, from.hp, from.ha, from.i, from.raan, from.argp];
    };
    run({ body: ownStart.body, t: ownStart.t, s: ownStart.s }, 'earth', T0, 'leo', 10 * DAY);
    const lunar = M.conic.stateFromElements({ rp: R_MOON + 50, ra: R_MOON + 200, i: 1.4, raan: 0.3, argp: 0.2, nu: 0.1 }, GM_MOON);
    run({ body: 'moon', t: T0, s: lunar }, 'moon', T0, 'lunar', 2 * DAY);
    out.wanted = wantedOut;
  }

  /* ---- the three starts ---- */
  {
    const ISS = ['1 25544U 98067A   26300.50000000  .00016717  00000-0  30261-3 0  9993', '2 25544  51.6400 247.4627 0006703 130.5360 325.0288 15.50000000 10002'];
    out.startTle = [0, 6, 24].map(h => (s => (s ? [s.body, s.t, st(s.s)] : null))(M.sources.fromTle(ISS[0], ISS[1], T0 + h * 3600e3, SAT)));
    out.startLunar = MD.tracked.map(c => {
      const sets = c.sets.map(x => ({ epoch: x[0], a: x[1], e: x[2], i: x[3], raan: x[4], argp: x[5], M: x[6] }));
      const t = sets[Math.floor(sets.length / 2)].epoch + 5 * 3600e3;
      const s = M.sources.fromLunarSets(sets, t);
      return [c.key, s ? [s.body, s.t, st(s.s), s.ageHours, s.beyond] : null];
    });
    out.startOwn = [own, { body: 'moon', hp: 100, ha: 3000, i: 85, raan: 40, argp: 270, nu: 10 }].map(o => (s => (s ? [s.body, s.t, st(s.s)] : null))(M.sources.fromOwn(o, T0)));
  }

  /* ---- the Moon, its pole and the frames, at 64 instants across 2000-2100 ---- */
  {
    const t0 = Date.UTC(2000, 0, 1), t1 = Date.UTC(2100, 0, 1), rows = [];
    for (let k = 0; k < 64; k++) {
      const t = t0 + (t1 - t0) * k / 63;
      rows.push([t, M.ephem.jdeOf(t), st(moonAt(t)), v3(moonPos(t)), v3(M.target.lunarPole(t)), M.frames.temeToModMatrix(t), M.frames.j2000ToModMatrix(t),
        M.frames.bodyFixedToModMatrix(M.ephem.moonBody().orientation(new Date(t)), t)]);
    }
    out.ephem = rows;
  }

  /* ---- verify-mission.js's eight trips: porkchop, Lambert, aiming, insertion, the plan flown ---- */
  {
    const circle = plane => {
      const r = R_EARTH + 300, v = Math.sqrt(GM_EARTH / r);
      if (plane === 'moon') {
        const m = moonAt(T0), h = V.unit(V.cross(m.r, m.v)), e1 = V.unit(m.r), e2 = V.cross(h, e1);
        return { r: V.scale(e1, r), v: V.scale(e2, v) };
      }
      return M.conic.stateFromElements({ rp: r, e: 0, i: plane * Math.PI / 180, raan: 0.6, argp: 0, nu: 0 }, GM_EARTH);
    };
    const CASES = [['moon', 100, false], ['moon', 500, false], ['moon', 2000, false], ['moon', 5000, false],
      ['moon', 100, true], [28.5, 100, false], [28.5, 1000, true], [51.6, 300, false]];
    out.trips = CASES.map(([plane, periAlt, polar]) => {
      const s = circle(plane), start = { body: 'earth', t: T0, s };
      const craft = ms => M.uv.propagate(s, (ms - T0) / 1000, GM_EARTH);
      const g = M.porkchop.porkchop({ craft, moon: moonAt, depFrom: T0, depTo: T0 + 2 * DAY, nDep: 192, tofFrom: 3 * 86400, tofTo: 5 * 86400, nTof: 9, captureAlt: periAlt });
      if (!g.best) return null;
      const k = g.best.i * g.tofs.length + g.best.j;
      const dep = g.deps[g.best.i], tof = g.tofs[g.best.j];
      const c = craft(dep), mA = moonAt(dep + tof * 1000);
      const sol = M.lambert.lambertAlong(c.r, mA.r, tof, GM_EARTH, V.cross(c.r, c.v));
      const tli = { t: dep, dv: M.node.dvComponents(M.node.nodeFrame(c), V.sub(sol.v1, c.v)) };
      const opts = { horizonMs: 9 * DAY, moon: moonAt };
      const ref = M.target.aimAtMoon(start, [tli], 0, periAlt, polar ? Math.PI / 2 : undefined, opts, { alt: 0.5, incl: 1e-3 });
      const loi = M.target.lunarInsertion(ref.trajectory);
      return {
        porkchop: [g.best.i, g.best.j, g.dv1[k], g.vinf[k], g.capture[k]], lambert: [dep, tof, v3(sol.v1)], tli: node(tli),
        aim: [ref.nodes.map(node), ref.converged, ref.residuals, ref.iterations, ref.flights, ref.reach === undefined ? null : ref.reach],
        traj: traj(ref.trajectory, true), loi: loi ? [loi.t, st(loi.s), dv(loi.dv)] : null
      };
    });
  }
  return out;
}

module.exports = { missionCases };
