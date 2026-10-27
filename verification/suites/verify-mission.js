/*
 * verify-mission.js - the mission planner's maths (src/lib/mission), in node, against things it did not write.
 *
 * The planner flies patched conics, as Kerbal Space Program does: two-body arcs about the Earth or the Moon, switched at the
 * Moon's sphere of influence. That is a model, and this suite measures its price instead of asserting it away:
 *
 *  0. The yardsticks check themselves: verification/reference/reference-selftest.js (the independent Lambert solver and the
 *     integrator, written apart from the planner) must pass before anything is measured with them.
 *  1. Patched conics against an integration. The same trips to the Moon (departures from 300 km circles in three planes,
 *     aimed by the planner's own refinement at periselenes from 100 to 5,000 km, some at a polar arrival) are flown again by a
 *     numerical integration of the Earth and the Moon as point masses (verification/reference/integrate.js, Dormand-Prince 5(4)
 *     at 1e-12, written apart from the planner; the Moon on the same ephemeris, the indirect term included). The periselene
 *     height and time each gives are compared and the differences printed: that is what the README quotes. The check is that
 *     the integration finds a periselene for every trip and that the differences stay inside the envelope measured when this
 *     suite was written (plus 20 %, as the repository's other measured bounds).
 *  2. A plan executed in the integration: the planner's lunar orbit insertion, applied at its planned instant to the integrated
 *     craft, captures it (bound to the Moon a day later), and the orbit it leaves is printed beside the planned one.
 *  3. Lambert to the Moon's centre, one transfer per departure plane: two-body, it hits the centre to a few metres; with the
 *     Moon's gravity it does not, and the integrated closest approach is printed.
 *  4. Catalogue starts: the state the planner starts a catalogue spacecraft from is SGP4's, rotated from TEME by about 20
 *     arcseconds; how far the planner's two-body arc has drifted from SGP4 a day later is printed (J2 at work).
 *  5. Purity: the planner's maths reads no clock and draws no random number.
 *
 *   npm run build:shims && node verification/suites/verify-mission.js        (npm run mission)
 */
'use strict';
const fs = require('fs');
const path = require('path');
const H = require('../lib/harness');

if (H.targetName() !== 'new') {
  console.error('verify-mission checks the rebuilt repository (the old page had no mission planner): GT_TARGET=new');
  process.exit(2);
}
const BUILD = path.join(H.ROOT, 'verification', '.build', 'mission.cjs');
if (!fs.existsSync(BUILD)) { console.error('no ' + path.relative(H.ROOT, BUILD) + ': run npm run build:shims first'); process.exit(2); }
require(BUILD);
const M = globalThis.Mission;
const I = require('../reference/integrate.js');
const sat = require('../reference/satellite.min.js');

let fails = 0;
const chk = (name, ok, detail) => {
  if (!ok) fails++;
  console.log((ok ? '  PASS  ' : '  FAIL  ') + name + (detail ? '   ' + detail : ''));
};
const f1 = x => x.toFixed(1);
const { GM_EARTH, GM_MOON, R_EARTH, R_MOON, SOI_MOON } = M.bodies;
const { moonAt, moonPos } = M.ephem;
const DAY = 86400e3;
const T0 = Date.UTC(2026, 10, 1);
const mag = v => Math.hypot(v.x, v.y, v.z);
const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });

/* ---- the trips ---------------------------------------------------------------------------------------------------------- */
/** a 300 km circle in a plane: 'moon' (the Moon's orbit plane at T0) or an inclination to the equator */
function circle(plane) {
  const r = R_EARTH + 300, v = Math.sqrt(GM_EARTH / r);
  if (plane === 'moon') {
    const m = moonAt(T0), h = M.vec.unit(M.vec.cross(m.r, m.v)), e1 = M.vec.unit(m.r), e2 = M.vec.cross(h, e1);
    return { r: M.vec.scale(e1, r), v: M.vec.scale(e2, v) };
  }
  return M.conic.stateFromElements({ rp: r, e: 0, i: plane * Math.PI / 180, raan: 0.6, argp: 0, nu: 0 }, GM_EARTH);
}
function trip(plane, periAlt, polar) {
  const s = circle(plane);
  const start = { body: 'earth', t: T0, s };
  const craft = ms => M.uv.propagate(s, (ms - T0) / 1000, GM_EARTH);
  const g = M.porkchop.porkchop({ craft, moon: moonAt, depFrom: T0, depTo: T0 + 2 * DAY, nDep: 192, tofFrom: 3 * 86400, tofTo: 5 * 86400, nTof: 9, captureAlt: periAlt });
  if (!g.best) return null;
  const dep = g.deps[g.best.i], tof = g.tofs[g.best.j];
  const c = craft(dep), mA = moonAt(dep + tof * 1000);
  const sol = M.lambert.lambertAlong(c.r, mA.r, tof, GM_EARTH, M.vec.cross(c.r, c.v));
  const tli = { t: dep, dv: M.node.dvComponents(M.node.nodeFrame(c), sub(sol.v1, c.v)) };
  const opts = { horizonMs: 9 * DAY, moon: moonAt };
  /* the planner's own aiming: the periselene alone, or through the B-plane for a polar arrival */
  const ref = M.target.aimAtMoon(start, [tli], 0, periAlt, polar ? Math.PI / 2 : undefined, opts, { alt: 0.5, incl: 1e-3 });
  return { start, nodes: ref.nodes, converged: ref.converged, tr: ref.trajectory, lambert: { dep, tof, v1: sol.v1, c } };
}

/** fly a geocentric state from t0 (ms) with the Earth and the Moon; stop at the first periselene (closest approach) */
function integrate(s, t0, tSpanS, opts = {}) {
  const moonAtS = t => moonPos(t0 + t * 1000);
  const f = I.earthMoon(GM_EARTH, GM_MOON, moonAtS);
  const y0 = [s.r.x, s.r.y, s.r.z, s.v.x, s.v.y, s.v.z];
  const ev = (t, y) => {
    const m = moonAt(t0 + t * 1000);
    return (y[0] - m.r.x) * (y[3] - m.v.x) + (y[1] - m.r.y) * (y[4] - m.v.y) + (y[2] - m.r.z) * (y[5] - m.v.z);
  };
  const near = opts.periselene !== false;
  return I.dopri5(f, 0, y0, tSpanS, { rtol: 1e-12, atol: 1e-9, hmax: 3600, event: near ? ev : undefined, direction: 1, terminal: near, eventTol: 1e-3 });
}
const stateOf = y => ({ r: { x: y[0], y: y[1], z: y[2] }, v: { x: y[3], y: y[4], z: y[5] } });

(async () => {
/* 0. the yardsticks first: the independent Lambert solver and the integrator check themselves (their own self-test, 22 checks:
   the Dormand-Prince tableau's order conditions, shoot-backs, energy, convergence order 5, the indirect term's sign) */
console.log('\n0. the reference solvers check themselves');
{
  const r = require('child_process').spawnSync(process.execPath, [path.join(H.ROOT, 'verification', 'reference', 'reference-selftest.js')], { encoding: 'utf8' });
  const last = (r.stdout || '').trim().split(/\r?\n/).pop();
  chk('verification/reference/reference-selftest.js passes', r.status === 0, last);
}

console.log('\n1. patched conics against an Earth-Moon integration');
const CASES = [
  ['moon', 100, false], ['moon', 500, false], ['moon', 2000, false], ['moon', 5000, false],
  ['moon', 100, true], [28.5, 100, false], [28.5, 1000, true], [51.6, 300, false]
];
const rows = [];
for (const [plane, alt, polar] of CASES) {
  const t = trip(plane, alt, polar);
  const label = `plane ${plane}, periselene ${alt} km${polar ? ', polar' : ''}`;
  if (!t || !t.converged) { chk('the planner aims ' + label, false, 'refinement did not converge'); continue; }
  const moonArc = t.tr.segments.find(g => g.body === 'moon');
  const el = moonArc.el;
  const tPeri = moonArc.t0 + M.conic.timeBetween(el, el.nu, 0) * 1000;
  /* the state just after the TLI, geocentric */
  const tli = t.tr.segments[0];
  const after = M.node.applyDv(tli.s1, t.nodes[0].dv);
  const out = integrate(after, tli.t1, 7 * 86400);
  if (!out.event) { chk('the integration meets the Moon: ' + label, false, 'no periselene within 7 days'); continue; }
  const m = moonAt(tli.t1 + out.event.t * 1000);
  const hpInt = mag(sub(stateOf(out.event.y).r, m.r)) - R_MOON;
  const tInt = tli.t1 + out.event.t * 1000;
  const row = { label, plane, hpPc: el.rp - R_MOON, hpInt, dh: hpInt - (el.rp - R_MOON), dt: (tInt - tPeri) / 1000, steps: out.steps, t };
  rows.push(row);
  console.log(`        ${label}: patched ${f1(row.hpPc)} km, integrated ${f1(hpInt)} km (${row.dh >= 0 ? '+' : ''}${f1(row.dh)} km), time ${row.dt >= 0 ? '+' : ''}${f1(row.dt / 60)} min  (${out.steps} steps)`);
}
chk('every trip is aimed by the planner and met by the integration', rows.length === CASES.length, rows.length + ' of ' + CASES.length);
/* The envelope measured when this suite was written (2026-10-27, these eight trips), plus 20 %: |Δ periselene| 833.3 km and
   |Δ time| 183.5 min. The integrated periselene is always the LOWER and EARLIER one: outside the sphere patched conics
   leave the Moon's pull out, and it draws the craft in and speeds it up over the last day or two of the approach (from
   200,000 km to the sphere's edge it adds about 50 m/s to a 1 km/s approach). A planned 100 km periselene is then an
   impact; the README says so, and the planner's own words do. */
const ENVELOPE = { dh: 833.3 * 1.2, dtMin: 183.5 * 1.2 };
const worstDh = Math.max(...rows.map(r => Math.abs(r.dh))), worstDt = Math.max(...rows.map(r => Math.abs(r.dt / 60)));
chk('the patched periselene is within the measured envelope of the integrated one', worstDh <= ENVELOPE.dh, 'worst ' + f1(worstDh) + ' km');
chk('the patched periselene time is within the measured envelope', worstDt <= ENVELOPE.dtMin, 'worst ' + f1(worstDt) + ' min');

console.log('\n2. a plan executed in the integration: lunar orbit insertion');
for (const r of rows.filter(x => !x.label.includes('5000'))) {
  const t = r.t;
  const loi = M.target.lunarInsertion(t.tr);
  if (!loi) { chk('insertion planned: ' + r.label, false); continue; }
  /* integrate from the TLI to the planned LOI instant, apply the planned impulse (inertial), then fly a day */
  const tli = t.tr.segments[0];
  const after = M.node.applyDv(tli.s1, t.nodes[0].dv);
  const leg = integrate(after, tli.t1, (loi.t - tli.t1) / 1000, { periselene: false });
  const sNow = stateOf(leg.y);
  const mNow = moonAt(loi.t);
  const rel = { r: sub(sNow.r, mNow.r), v: sub(sNow.v, mNow.v) };
  const dvVec = M.node.dvVector(M.node.nodeFrame(rel), loi.dv);
  const kicked = { r: sNow.r, v: { x: sNow.v.x + dvVec.x, y: sNow.v.y + dvVec.y, z: sNow.v.z + dvVec.z } };
  const day = integrate(kicked, loi.t, 86400, { periselene: false });
  const mEnd = moonAt(loi.t + 86400e3);
  const relEnd = { r: sub(stateOf(day.y).r, mEnd.r), v: sub(stateOf(day.y).v, mEnd.v) };
  const elEnd = M.conic.elements(relEnd, GM_MOON);
  const bound = elEnd.e < 1 && elEnd.ra < SOI_MOON;
  /* the burn is big enough to capture the craft even so; but given blind at the planned instant, which in the integrated field
     is after the real periselene, it leaves an orbit that meets the surface. Printed, as what a patched-conic plan is worth
     without a correction on the way. */
  chk('the planned insertion burn leaves the integrated craft bound to the Moon: ' + r.label, bound,
    `planned ${f1(r.hpPc)} km circular; flown blind ${f1(elEnd.rp - R_MOON)} x ${f1(elEnd.ra - R_MOON)} km${elEnd.rp < R_MOON ? ' (meets the surface)' : ''}`);
}

console.log('\n3. Lambert to the Moon\'s centre, with and without the Moon\'s gravity');
/* one trip per departure plane: aimed at the centre, the trips of one plane are the same transfer (the periselene asked of
   them changes only the porkchop's capture cost, which leaves its cheapest cell where it is) */
for (const r of rows.filter((x, k) => rows.findIndex(y => y.plane === x.plane) === k)) {
  const L = r.t.lambert;
  const two = M.uv.propagate({ r: L.c.r, v: L.v1 }, L.tof, GM_EARTH);
  const miss2 = mag(sub(two.r, moonAt(L.dep + L.tof * 1000).r));
  const out = integrate({ r: L.c.r, v: L.v1 }, L.dep, L.tof + 86400);
  const hit = out.event ? mag(sub(stateOf(out.event.y).r, moonAt(L.dep + out.event.t * 1000).r)) : NaN;
  chk('two-body, the transfer reaches the Moon\'s centre: ' + r.label, miss2 < 0.01, f1(miss2 * 1000) + ' m');
  console.log(`        with the Moon's pull, closest approach to its centre: ${f1(hit)} km (${hit < R_MOON ? 'an impact' : 'a miss'})`);
}

console.log('\n4. catalogue starts: SGP4 at the start, then two-body');
const cat = fs.readFileSync(path.join(H.ROOT, 'data', 'catalogue.txt'), 'utf8').split(/\r?\n/).filter(Boolean);
const pickSat = n => { for (let i = 0; i < cat.length; i += 3) if (cat[i + 1].substring(2, 7).trim() === n) return { name: cat[i].trim(), l1: cat[i + 1], l2: cat[i + 2] }; return null; };
for (const n of ['25544', '67683']) {
  const e = pickSat(n);
  if (!e) { chk('catalogue has ' + n, false); continue; }
  const rec = sat.twoline2satrec(e.l1, e.l2);
  const ms = Date.UTC(2026, 9, 1);
  const st = M.sources.fromTle(e.l1, e.l2, ms, sat);
  const pv = sat.propagate(rec, new Date(ms));
  const rot = mag(sub(st.s.r, pv.position));
  chk(`${e.name}: the start is SGP4's state, rotated by the nutation (under 1 km at this radius)`, rot > 0 && rot < 1, f1(rot * 1000) + ' m');
  const day = M.uv.propagate(st.s, 86400, GM_EARTH);
  const sg = M.sources.fromTle(e.l1, e.l2, ms + DAY, sat);
  console.log(`        a day later the two-body arc is ${f1(mag(sub(day.r, sg.s.r)))} km from SGP4 (J2 and drag)`);
}

console.log('\n5. purity');
const dir = path.join(H.ROOT, 'src', 'lib', 'mission');
for (const f of fs.readdirSync(dir).filter(x => x.endsWith('.ts'))) {
  const src = fs.readFileSync(path.join(dir, f), 'utf8');
  const bad = /Date\.now\(|new Date\(\)|Math\.random\(|performance\.now\(|document\.|window\./.test(src);
  chk(f + ' reads no clock, draws no random number and touches no page', !bad);
}

console.log('\n' + (fails ? fails + ' CHECK(S) FAILED' : 'ALL CHECKS PASS'));
process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
