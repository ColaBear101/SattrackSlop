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
 *  5. An Earth-Mars Hohmann transfer, in a sky made for it (the Earth and Mars on circles in one plane), against the closed form:
 *     the porkchop's least C3 is Hohmann's, at its time of flight; the departure from a parking orbit in that plane, aimed at a 300 km
 *     periapsis above Mars, and the capture there come out at the closed form's burns as patched conics fly them (at spheres of
 *     finite size), within the envelope measured when the check was written, plus 20 %.
 *  6. The page's own check with every body's pull (src/lib/mission/fullpull.ts): the eight trips of 1 flown again by it from the same
 *     state after the burn, the Earth and the Moon pulling, give the reference integration's periselene to a millimetre, or end on
 *     the Moon where the reference's lies under its ground. Then the 2028 trip to Mars, aimed at 300 km by patched conics, flown on
 *     DE440 with every body's pull: it leaves the Earth's sphere keeping less speed beyond the Earth's pull than patched conics say
 *     (they end that pull at the sphere's edge) and passes Mars outside its sphere, within the envelope measured when the check was
 *     written, plus 20 %.
 *  7. Free returns: five heights above the Moon, one burn each from a 300 km circle in the Moon's plane, on two dates. The planner's
 *     come home to the 50 km perigee on patched conics; flown by the reference integration, with the Earth and the Moon pulling
 *     together, they pass the Moon lower, by amounts held to the envelope the page quotes, and the ones planned at 500 km or less
 *     hit it.
 *  8. Purity: the planner's maths reads no clock and draws no random number.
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
  const row = { label, plane, hpPc: el.rp - R_MOON, hpInt, dh: hpInt - (el.rp - R_MOON), dt: (tInt - tPeri) / 1000, steps: out.steps, t, tInt };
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

/* The Hohmann check's envelope, measured when it was written (2026-10-29) plus 20 %: the porkchop's least C3 0.000 % over Hohmann's
   at -0.25 days of flight (its grid's step) and on the window's day; the departure along the orbit, 2.6 m/s and the capture 1.2 m/s
   under the burns at spheres of finite size; the cruise's apses 0.017 % off the circles; the flight 0.8 days short of half the
   ellipse's period (it is reckoned from the burn, days before the craft leaves the Earth's sphere). */
const HOHMANN = { c3: 1e-4, tofDays: 0.3, depDays: 0.15, offPlane: 1e-6, dvOut: 3.2, apse: 2e-4, dvIn: 1.5, flightDays: 1.0 };
console.log('\n5. an Earth-Mars Hohmann transfer flown in patched conics, against the closed form');
{
  /* a sky about the Sun made for the purpose: the Earth and Mars on circles of 1 and 1.524 AU in the ecliptic of J2000, Mars placed
     so that Hohmann's window opens 60 days after T0; the craft on a 300 km circle in the same plane. The closed form is the
     textbook's: an ellipse touching both circles, its excess speeds and burns, and half its period. */
  const V = M.vec, { GM_SUN, AU, EARTH } = M.bodies;
  const circular = (mu, p, q, tp) => {
    const a = mag(p), u = V.scale(p, 1 / a), w = V.unit(V.sub(q, V.scale(u, V.dot(q, u)))), n = Math.sqrt(mu / (a * a * a));
    const at = ms => { const th = n * (ms - tp) / 1000, c = Math.cos(th), s = Math.sin(th); return { r: V.add(V.scale(u, a * c), V.scale(w, a * s)), v: V.add(V.scale(w, a * n * c), V.scale(u, -a * n * s)) }; };
    return { a, at, search: { nearest: 0.999 * a, farthest: 1.001 * a, vmax: 1.001 * a * n, acc: 1.001 * a * n * n, minStep: 30, edge: 1e-3 } };
  };
  const EPS = 23.4392811 * Math.PI / 180, ecl = (x, y) => ({ x, y: y * Math.cos(EPS), z: y * Math.sin(EPS) });
  const r1 = AU, r2 = 1.524 * AU, MU_MARS = 42828.37, R_MARS = 3389.5;
  const aT = (r1 + r2) / 2, tH = Math.PI * Math.sqrt(aT ** 3 / GM_SUN);
  const wD = Math.sqrt(GM_SUN / r1) * (Math.sqrt(2 * r2 / (r1 + r2)) - 1), wA = Math.sqrt(GM_SUN / r2) * (1 - Math.sqrt(2 * r1 / (r1 + r2)));
  const rP = R_EARTH + 300, rC = R_MARS + 300;
  const dvD = (Math.sqrt(wD * wD + 2 * GM_EARTH / rP) - Math.sqrt(GM_EARTH / rP)) * 1000, dvC = (Math.sqrt(wA * wA + 2 * MU_MARS / rC) - Math.sqrt(MU_MARS / rC)) * 1000;
  /* the same, as patched conics fly it: the craft meets the transfer at the edge of a sphere of finite size, where the planet's
     potential, 2μ/r_soi, is still to be climbed out of (or has been fallen into), so the burns come out that much smaller */
  const soiM = r2 * Math.pow(MU_MARS / GM_SUN, 0.4);
  const dvDs = (Math.sqrt(wD * wD - 2 * GM_EARTH / EARTH.soi + 2 * GM_EARTH / rP) - Math.sqrt(GM_EARTH / rP)) * 1000;
  const dvCs = (Math.sqrt(wA * wA - 2 * MU_MARS / soiM + 2 * MU_MARS / rC) - Math.sqrt(MU_MARS / rC)) * 1000;
  const n1 = Math.sqrt(GM_SUN / r1 ** 3), n2 = Math.sqrt(GM_SUN / r2 ** 3), open = 60 * 86400;
  const thM0 = (Math.PI - n2 * tH) + n1 * open - n2 * open;
  const CE = circular(GM_SUN, ecl(r1, 0), ecl(0, 1), T0), CM = circular(GM_SUN, ecl(r2 * Math.cos(thM0), r2 * Math.sin(thM0)), ecl(-Math.sin(thM0), Math.cos(thM0)), T0);
  const bodies = {
    sun: { id: 'sun', name: 'Sun', pole: 'ecliptic', frame: 'icrf', parent: null, mu: GM_SUN, R: 695700, soi: 1e11, floor: 695700, floorKind: 'surface' },
    earth: Object.assign({}, EARTH, { parent: 'sun', search: CE.search }),
    mars: { id: 'mars', name: 'Mars', pole: 'frame', frame: 'icrf', parent: 'sun', mu: MU_MARS, R: R_MARS, soi: soiM, floor: R_MARS + 125, floorKind: 'atmosphere', search: CM.search }
  };
  const places = { earth: CE.at, mars: CM.at };
  const sky = M.sky.makeSky(bodies, 'sun', (id, ms) => places[id](ms));

  /* the porkchop over the window: its least C3 against Hohmann's */
  const g = M.porkchop.transferPorkchop({ from: CE.at, to: CM.at, mu: GM_SUN, depFrom: T0 + 40 * DAY, depTo: T0 + 80 * DAY, nDep: 161,
    tofFrom: tH - 20 * 86400, tofTo: tH + 20 * 86400, nTof: 161, park: { r: rP, mu: GM_EARTH }, capture: { r: rC, mu: MU_MARS } });
  const dep = g.deps[g.leastC3.i], tof = g.tofs[g.leastC3.j], arrive = dep + tof * 1000;
  const c3Off = g.leastC3.c3 / (wD * wD) - 1, tofOff = (tof - tH) / 86400, depOff = (dep - (T0 + 60 * DAY)) / DAY;
  console.log(`        Hohmann: ${f1(tH / 86400)} days, v-inf ${wD.toFixed(3)} km/s out and ${wA.toFixed(3)} in; burns ${f1(dvD)} and ${f1(dvC)} m/s`);
  console.log(`        porkchop's least C3: ${g.leastC3.c3.toFixed(4)} km2/s2 (${(c3Off * 100).toFixed(3)} % over), ${tofOff >= 0 ? '+' : ''}${tofOff.toFixed(2)} days of flight, leaving ${depOff >= 0 ? '+' : ''}${depOff.toFixed(2)} days off the window`);

  /* the departure from the parking orbit, the cruise, the aiming at a 300 km periapsis and the capture into a 300 km circle */
  const turn = M.frames.j2000ToModMatrix(T0), nE = M.frames.rotate3(turn, { x: 0, y: -Math.sin(EPS), z: Math.cos(EPS) });
  const u0 = V.unit(V.cross(nE, { x: 1, y: 0, z: 0 })), park = { r: V.scale(u0, rP), v: V.scale(V.cross(nE, u0), Math.sqrt(GM_EARTH / rP)) };
  const start = { body: 'earth', t: T0, s: park }, opts = { horizonMs: arrive - T0 + 40 * DAY, maxSegments: 24, sky };
  const x = M.porkchop.transferAt(CE.at, CM.at, GM_SUN, dep, tof);
  const point = M.trip.arrivalPoint(CM.at(arrive).r, x.into, V.cross(CE.at(dep).r, x.v1), MU_MARS, rC);
  const d = M.trip.departureTo(park, T0, GM_EARTH, EARTH.soi, CE.at, turn, GM_SUN, point, dep, arrive);
  const aim = M.target.aimAt(start, [{ t: d.t, dv: d.dv }], 0, 'mars', 300, undefined, opts, { alt: 1, incl: 1e-3 }, 1500);
  const tr = aim.trajectory, cruise = tr.segments.find(x => x.body === 'sun');
  const ins = M.target.insertionAt(tr, 'mars');
  const kept = M.patched.buildTrajectory(start, [...aim.nodes, { t: ins.t, dv: ins.dv }], opts), last = kept.segments[kept.segments.length - 1];
  const dvOut = M.node.dvMag(aim.nodes[0].dv), dvIn = M.node.dvMag(ins.dv), flight = (ins.t - aim.nodes[0].t) / 86400e3;
  const sg = x => (x >= 0 ? '+' : '') + f1(x);
  console.log(`        at spheres of finite size: burns ${f1(dvDs)} and ${f1(dvCs)} m/s`);
  console.log(`        flown (aimed in ${aim.flights} flights): departure ${f1(dvOut)} m/s (${sg(dvOut - dvD)}; ${sg(dvOut - dvDs)} at the sphere), cruise ${(cruise.el.rp / AU).toFixed(5)} x ${(cruise.el.ra / AU).toFixed(5)} AU, ` +
    `${f1(flight)} days from the burn to Mars's periapsis (${sg(flight - tH / 86400)}), capture ${f1(dvIn)} m/s (${sg(dvIn - dvC)}; ${sg(dvIn - dvCs)} at the sphere)`);
  chk('the porkchop\'s least C3 is Hohmann\'s, at its time of flight and in its window', Math.abs(c3Off) < HOHMANN.c3 && Math.abs(tofOff) < HOHMANN.tofDays && Math.abs(depOff) < HOHMANN.depDays,
    `${(c3Off * 100).toFixed(3)} %, ${tofOff.toFixed(2)} d, ${depOff.toFixed(2)} d`);
  chk('the departure from a parking orbit in the transfer\'s plane is along it, and aimed it is the closed form\'s burn within the measured envelope',
    d.exact && Math.abs(d.dv.n) + Math.abs(d.dv.r) < HOHMANN.offPlane && Math.abs(dvOut - dvDs) < HOHMANN.dvOut,
    `${sg(dvOut - dvDs)} m/s; aimed, ${sg(aim.nodes[0].dv.p - d.dv.p)} prograde, ${sg(aim.nodes[0].dv.n)} normal, ${sg(aim.nodes[0].dv.r)} radial`);
  chk('the cruise is Hohmann\'s ellipse: apoapsis at Mars\'s circle, periapsis at the Earth\'s', Math.abs(cruise.el.ra / r2 - 1) < HOHMANN.apse && Math.abs(cruise.el.rp / r1 - 1) < HOHMANN.apse,
    `${((cruise.el.ra / r2 - 1) * 100).toFixed(3)} %, ${((cruise.el.rp / r1 - 1) * 100).toFixed(3)} %`);
  chk('aimed at a 300 km periapsis above Mars, and captured there into a 300 km circle at the closed form\'s cost',
    aim.converged && last.body === 'mars' && Math.abs(last.el.rp - rC) < 1 && Math.abs(last.el.ra - rC) < 1 && Math.abs(dvIn - dvCs) < HOHMANN.dvIn, sg(dvIn - dvCs) + ' m/s');
  chk('the burn to Mars\'s periapsis takes Hohmann\'s half revolution, within the measured envelope', Math.abs(flight - tH / 86400) < HOHMANN.flightDays, f1(flight - tH / 86400) + ' days');
}

console.log('\n6. the page\'s check with every body\'s pull');
{
  const sky = M.sky.earthMoonSky(moonAt);
  let worst = 0, worstT = 0, impacts = 0, same = 0;
  for (const r of rows) {
    const tli = r.t.tr.segments[0], after = M.node.applyDv(tli.s1, r.t.nodes[0].dv);
    const full = M.fullpull.flyFull({ body: 'earth', t: tli.t1, s: after }, [], sky, { horizonMs: 7 * DAY });
    if (r.hpInt > 0) {
      const p = full.periapses.find(x => x.body === 'moon' && x.inside);
      if (!p) { chk('the page\'s check finds the periselene: ' + r.label, false, 'none'); continue; }
      worst = Math.max(worst, Math.abs(p.d - R_MOON - r.hpInt)); worstT = Math.max(worstT, Math.abs(p.t - r.tInt));
      same++;
    } else if (full.ended.kind === 'impact' && full.ended.body === 'moon' && full.ended.t < r.tInt) impacts++;
  }
  const under = rows.filter(r => !(r.hpInt > 0)).length;
  chk('it flies the trips as the reference does: each periselene above the ground to a millimetre and a millisecond',
    same === rows.length - under && worst < 1e-3 && worstT < 1, `${same} trips, worst ${(worst * 1e6).toFixed(1)} mm and ${worstT.toFixed(3)} ms`);
  chk('and the trips whose periselene the reference finds under the ground end on the Moon before it', impacts === under, `${impacts} of ${under}`);

  /* the 2028 trip to Mars on DE440, with the catalogue's moons */
  const IX = JSON.parse(fs.readFileSync(path.join(H.ROOT, 'data', 'de440', 'index.json'), 'utf8'));
  const decade = y => { const d = IX.decades.find(x => x.year === y), b = fs.readFileSync(path.join(H.ROOT, 'data', 'de440', d.file)), ab = new ArrayBuffer(b.length);
    new Uint8Array(ab).set(b); return { year: y, et0: d.et0, et1: d.et1, data: new Float64Array(ab), runs: d.runs }; };
  const MOONS = JSON.parse(fs.readFileSync(path.join(H.ROOT, 'data', 'moons.json'), 'utf8')).moons;
  const SKY = M.solar.solarSky(IX, [decade(2020), decade(2030)], moonAt, MOONS);
  const earth = t => SKY.stateOf('earth', t), mars = t => SKY.stateOf('mars', t), MARS = SKY.bodies.mars, SUN_MU = SKY.bodies.sun.mu;
  const T28 = Date.UTC(2028, 8, 1), R0 = R_EARTH + 300;
  const w = M.porkchop.transferPorkchop({ from: earth, to: mars, mu: SUN_MU, depFrom: T28, depTo: T28 + 240 * DAY, nDep: 120, tofFrom: 120 * 86400, tofTo: 360 * 86400,
    nTof: 60, park: { r: R0, mu: GM_EARTH }, capture: { r: MARS.R + 300, mu: MARS.mu } });
  const DEP = w.deps[w.leastC3.i], TOF = w.tofs[w.leastC3.j], ARRIVE = DEP + TOF * 1000, tS = DEP - 6 * 3600e3;
  const park = M.conic.stateFromElements({ rp: R0, e: 0, i: 28.5 * Math.PI / 180, raan: 0.6, argp: 0, nu: 0 }, GM_EARTH);
  const start = { body: 'earth', t: tS, s: park }, opts = { horizonMs: ARRIVE - tS + 30 * DAY, maxSegments: 24, sky: SKY };
  const x = M.porkchop.transferAt(earth, mars, SUN_MU, DEP, TOF);
  const point = M.trip.arrivalPoint(mars(ARRIVE).r, x.into, M.vec.cross(earth(DEP).r, x.v1), MARS.mu, MARS.R + 300);
  const d = M.trip.departureTo(park, tS, GM_EARTH, M.bodies.EARTH.soi, earth, M.frames.j2000ToModMatrix(tS), SUN_MU, point, DEP, ARRIVE);
  const aimed = M.target.aimAt(start, [{ t: d.t, dv: d.dv }], 0, 'mars', 300, undefined, opts, { alt: 1, incl: 1e-3 }, 1500);
  const tr = aimed.trajectory;
  const full = M.fullpull.flyFull(start, aimed.nodes, SKY, { horizonMs: opts.horizonMs, watch: ['mars'], marks: M.fullpull.departures(tr) });
  const [visit] = M.fullpull.checkVisits(tr, full), [dep] = M.fullpull.checkDepartures(tr, full);
  const kept = (dep.planned - dep.flown) * 1000, miss = visit.flown ? visit.flown.alt + MARS.R : NaN, late = visit.flown ? (visit.flown.t - visit.planned.t) / DAY : NaN;
  console.log(`        aimed at ${f1(visit.planned.alt)} km above Mars by patched conics; flown with every body's pull (${full.bodies.length} bodies, ${full.steps} steps): leaving the Earth's sphere ${dep.flown.toFixed(3)} km/s kept beyond its pull against ${dep.planned.toFixed(3)}, ${f1(kept)} m/s less; past Mars at ${(miss / 1e6).toFixed(3)} million km, ${late.toFixed(2)} days ${late < 0 ? 'early' : 'late'}`);
  /* The envelope measured when this check was written (2026-10-29): 157.2 m/s less kept at the Earth's sphere, and Mars passed
     13.376 million km out, 15.87 days late; plus and minus 20 %. Patched conics end the Earth's pull at its sphere: the craft keeps
     2μ/r_soi less of its square of speed than they say, and a transfer aimed by them misses its planet by millions of km. A real
     mission is aimed in a model with every body's pull, and corrected on the way. */
  const MARS_ENVELOPE = { keptMs: [157.2 / 1.2, 157.2 * 1.2], missKm: [13.376e6 / 1.2, 13.376e6 * 1.2], lateDays: [15.87 / 1.2, 15.87 * 1.2] };
  chk('the departure keeps less beyond the Earth\'s pull than patched conics say, by the sphere\'s edge\'s potential, within the measured envelope',
    kept > MARS_ENVELOPE.keptMs[0] && kept < MARS_ENVELOPE.keptMs[1] && Math.abs(dep.flown - Math.sqrt(dep.planned ** 2 - 2 * GM_EARTH / M.bodies.EARTH.soi)) < 0.02,
    f1(kept) + ' m/s');
  chk('and the cruise passes Mars outside its sphere, as far and as late as measured',
    visit.flown && !visit.flown.inside && miss > MARS_ENVELOPE.missKm[0] && miss < MARS_ENVELOPE.missKm[1] && late > MARS_ENVELOPE.lateDays[0] && late < MARS_ENVELOPE.lateDays[1],
    `${(miss / 1e6).toFixed(3)} million km, ${late.toFixed(2)} days`);
}

console.log('\n7. free returns against an Earth-Moon integration');
{
  /* what the page says (words.ts, FREE_OFF): planned at 1,000 to 10,000 km, "about 600 to 1,100 km lower"; at 500 km or less, on the
     Moon. Measured when this was written (2026-12-23), over these ten and two more dates: 620 to 1,064 km. */
  const SAYS = { least: 600, most: 1100 };
  let worst = 0, least = Infinity, home = 0, hits = 0, asked = 0;
  for (const t0 of [T0, Date.UTC(2028, 6, 20)]) {
    const m = moonAt(t0), h = M.vec.unit(M.vec.cross(m.r, m.v)), e1 = M.vec.unit(m.r), r0 = R_EARTH + 300;
    const start = { body: 'earth', t: t0, s: { r: M.vec.scale(e1, r0), v: M.vec.scale(M.vec.cross(h, e1), Math.sqrt(GM_EARTH / r0)) } };
    for (const alt of [100, 500, 1000, 3000, 10000]) {
      asked++;
      const f = M.freereturn.freeReturn(start, [], { horizonMs: 9 * DAY, moon: moonAt }, { alt, moon: moonAt });
      if (f.refused) { console.log('        ' + alt + ' km: refused, ' + f.refused); continue; }
      const tr = M.patched.buildTrajectory(start, [f.node], { horizonMs: 20 * DAY, moon: moonAt });
      if (tr.ended === 'reentry' && tr.segments.length === 4 && Math.abs(tr.segments[3].el.rp - R_EARTH - 50) < 1.01 && Math.abs(tr.segments[2].el.rp - R_MOON - alt) < 0.51) home++;
      const burn = tr.segments[0], out = integrate(M.node.applyDv(burn.s1, f.node.dv), burn.t1, 7 * 86400);
      const low = out.event ? mag(sub(stateOf(out.event.y).r, moonAt(burn.t1 + out.event.t * 1000).r)) - R_MOON : NaN;
      console.log('        ' + new Date(t0).toISOString().slice(0, 10) + ', ' + alt + ' km: patched home in ' + ((f.back - f.node.t) / DAY).toFixed(2) + ' d; integrated, passes the Moon at ' + f1(low) + ' km');
      if (alt <= 500) { if (low < 0) hits++; } else { worst = Math.max(worst, alt - low); least = Math.min(least, alt - low); }
    }
  }
  chk('each free return passes the Moon at its height and comes home to 50 km with one burn, on patched conics', home === asked, home + ' of ' + asked);
  chk('integrated, those from 1,000 to 10,000 km pass the Moon lower by what the page says', least >= SAYS.least && worst <= SAYS.most, f1(least) + ' to ' + f1(worst) + ' km lower');
  chk('integrated, those at 500 km or less hit the Moon, as the page says', hits === 4, hits + ' of 4');
}

console.log('\n8. purity');
const dir = path.join(H.ROOT, 'src', 'lib', 'mission');
for (const f of fs.readdirSync(dir).filter(x => x.endsWith('.ts'))) {
  const src = fs.readFileSync(path.join(dir, f), 'utf8');
  const bad = /Date\.now\(|new Date\(\)|Math\.random\(|performance\.now\(|document\.|window\./.test(src);
  chk(f + ' reads no clock, draws no random number and touches no page', !bad);
}

console.log('\n' + (fails ? fails + ' CHECK(S) FAILED' : 'ALL CHECKS PASS'));
process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
