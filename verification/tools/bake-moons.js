/* Bake the major moons the mission planner flies among: precessing ellipses fitted to JPL's satellite ephemerides.
 *
 * JPL publishes mean orbital elements for each planetary satellite (https://ssd.jpl.nasa.gov/sats/elem/): "the elements of a
 * precessing ellipse which has been fit in a least squares sense to the numerically integrated orbit", at an epoch, in a frame (the
 * moon's local Laplace plane, whose pole is given, or the planet's equator), with the periods of the precession of the periapsis
 * and the node. Read against JPL's own ephemerides (Horizons), the table does not hold as published: its period is the mean
 * anomaly's for some moons and the mean longitude's for others, the way each precession runs is not given (Io's and Europa's
 * periapses regress, held by their resonance; most advance), its Saturnian rows (SAT441) miss their own epoch by up to 157° of
 * longitude and Titan's and Iapetus's periapses, and Triton's node turns at 299 years where Horizons has it near 688. So the bake
 * makes the same kind of fit itself: for each moon, a precessing ellipse in the table's frame, started from the table's elements
 * read as best matches Horizons's first decade, and fitted to Horizons over 2000-2100 (a dense month at J2000 to pin the mean
 * motion, then every 10 days, the span widened in stages). The page calls the moons approximate: the fit's largest miss over the
 * century is recorded for each, from 1 km (Charon) to 4.5 % of the orbit's size (Phobos, 425 km). The largest in km is Tethys's,
 * 11,662 km (4 %): Mimas holds it in a resonance an ellipse cannot follow.
 *
 * This fetches, ONCE (into memory, or with --cache into a folder outside the repository that nothing is run from), with a
 * User-Agent that says what is asking:
 *   https://ssd.jpl.nasa.gov/sats/elem/      the mean orbital elements (HTML, one table): the starting point and the frames
 *   https://ssd.jpl.nasa.gov/sats/phys_par/  the physical parameters: each moon's GM and mean radius
 *   https://naif.jpl.nasa.gov/pub/naif/generic_kernels/pck/pck00011.tpc  the IAU rotation models: each moon's pole
 *   https://ssd.jpl.nasa.gov/api/horizons.api  each moon about its planet's centre, ICRF, TDB: hourly over January 2000 and every
 *     10 days over 2000-2100, one request at a time (38 in all)
 * and writes:
 *   data/moons.json: for each moon kept, its planet, its fitted ellipse and frame, its GM, radius and IAU pole, and the fit's miss;
 *   verification/fixtures/moons-horizons.json: Horizons's places every five years 2000-2100 and three in January 2000, which
 *     tests/mission/moons.test.ts holds the baked moons to;
 *   verification/fixtures/moons.json: the record: every source's size and SHA-256, the files', and each fit's misses.
 *
 * The moons kept: Phobos and Deimos; Io, Europa, Ganymede and Callisto; Titan, Enceladus, Tethys, Dione, Rhea and Iapetus;
 * Miranda, Ariel, Umbriel, Titania and Oberon; Triton; Charon. Refused: a moon missing from either table or the PCK, a moon given two
 * ways, a fit that misses Horizons anywhere in the century by more than 5 % of its orbit's size.
 *
 *   node verification/tools/bake-moons.js         (npm run moons:bake)
 *   node verification/tools/bake-moons.js --cache <folder outside the repository>
 */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '..', '..');
const OUT = path.join(ROOT, 'data', 'moons.json');
const RECORD = path.join(ROOT, 'verification', 'fixtures', 'moons.json');
const POINTS = path.join(ROOT, 'verification', 'fixtures', 'moons-horizons.json');
const INDEX = path.join(ROOT, 'data', 'de440', 'index.json');
const UA = 'SattrackSlop mission planner bake (verification/tools/bake-moons.js; one-time download)';
const PAGES = {
  elem: 'https://ssd.jpl.nasa.gov/sats/elem/',
  phys: 'https://ssd.jpl.nasa.gov/sats/phys_par/',
  pck: 'https://naif.jpl.nasa.gov/pub/naif/generic_kernels/pck/pck00011.tpc'
};
const HORIZONS = 'https://ssd.jpl.nasa.gov/api/horizons.api';
/** NAIF code: the planet's id in the planner's sky */
const KEEP = {
  401: 'mars', 402: 'mars', 501: 'jupiter', 502: 'jupiter', 503: 'jupiter', 504: 'jupiter',
  602: 'saturn', 603: 'saturn', 604: 'saturn', 605: 'saturn', 606: 'saturn', 608: 'saturn',
  701: 'uranus', 702: 'uranus', 703: 'uranus', 704: 'uranus', 705: 'uranus', 801: 'neptune', 901: 'pluto'
};
const CENTRE = { mars: 499, jupiter: 599, saturn: 699, uranus: 799, neptune: 899, pluto: 999 };
const TARGET = { mars: 4, jupiter: 5, saturn: 6, uranus: 7, neptune: 8, pluto: 9 };
const SPANS = { dense: ['2000-01-01', '2000-02-01', '1 h'], long: ['2000-01-01', '2100-01-01', '10 d'] };
const JD0 = 2451545.0, DEG = Math.PI / 180;
const args = process.argv.slice(2);
const CACHE = args.includes('--cache') ? path.resolve(args[args.indexOf('--cache') + 1]) : null;
const sha = b => crypto.createHash('sha256').update(b).digest('hex');

async function get(name, url) {
  const kept = CACHE ? path.join(CACHE, name) : null;
  if (kept && fs.existsSync(kept)) return fs.readFileSync(kept);
  const r = await fetch(url, { headers: { 'User-Agent': UA } });
  if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`);
  const buf = Buffer.from(await r.arrayBuffer());
  if (kept) { fs.mkdirSync(path.dirname(kept), { recursive: true }); fs.writeFileSync(kept, buf); }
  if (url.startsWith(HORIZONS)) await new Promise(res => setTimeout(res, 1500));
  return buf;
}
const horizonsUrl = (naif, centre, [start, stop, step]) => HORIZONS + '?' + new URLSearchParams({
  format: 'json', COMMAND: `'${naif}'`, OBJ_DATA: "'NO'", MAKE_EPHEM: "'YES'", EPHEM_TYPE: "'VECTORS'", CENTER: `'500@${centre}'`,
  REF_PLANE: "'FRAME'", REF_SYSTEM: "'ICRF'", VEC_TABLE: "'2'", VEC_CORR: "'NONE'", OUT_UNITS: "'KM-S'", CSV_FORMAT: "'YES'", TIME_TYPE: "'TDB'",
  START_TIME: `'${start}'`, STOP_TIME: `'${stop}'`, STEP_SIZE: `'${step}'`
});
/** Horizons's vectors: days from J2000 (TDB) and the place, km */
function vectors(buf) {
  const s = JSON.parse(buf.toString('utf8')).result;
  const a = s.indexOf('$$SOE'), b = s.indexOf('$$EOE');
  if (a < 0 || b < 0) throw new Error('Horizons sent no vectors: ' + s.slice(0, 300));
  return s.slice(a + 5, b).trim().split(/\n/).map(l => { const c = l.split(',').map(x => x.trim()); return { t: +c[0] - JD0, r: [+c[2], +c[3], +c[4]] }; });
}

/** an HTML page's table rows, each its cells' text (tags dropped, entities read, blanks as empty cells) */
function rows(html) {
  const text = s => s.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n))).replace(/\s+/g, ' ').trim();
  return [...html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)].map(m => [...m[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map(c => text(c[1])));
}
const num = s => { const x = Number(String(s).replace(/,/g, '')); return Number.isFinite(x) ? x : null; };

/* the same reading of a NAIF text kernel, and of a pole, the DE440 bake makes (bake-de440.js) */
function readKernel(text) {
  const out = {};
  let data = '';
  for (const part of text.split(/\\begindata/).slice(1)) data += ' ' + part.split(/\\begintext/)[0];
  const re = /([A-Z0-9_]+)\s*=\s*\(([^)]*)\)|([A-Z0-9_]+)\s*=\s*([^\s(][^\s]*)/g;
  let m;
  while ((m = re.exec(data))) {
    const name = m[1] || m[3], body = m[2] !== undefined ? m[2] : m[4];
    out[name] = body.trim().split(/[\s,]+/).filter(Boolean).map(x => (/^'/.test(x) ? x : Number(x.replace(/[dD]/, 'e'))));
  }
  return out;
}
function poleOf(pck, id) {
  const ra = pck[`BODY${id}_POLE_RA`], dec = pck[`BODY${id}_POLE_DEC`], pm = pck[`BODY${id}_PM`];
  if (!ra || !dec || !pm) throw new Error('pck00011 has no pole for ' + id);
  const sys = Math.floor(id / 100), deg = pck[`BODY${sys}_MAX_PHASE_DEGREE`]?.[0] || 1, flat = pck[`BODY${sys}_NUT_PREC_ANGLES`] || [];
  const angles = [];
  for (let i = 0; i + deg < flat.length; i += deg + 1) angles.push(flat.slice(i, i + deg + 1));
  const raSin = pck[`BODY${id}_NUT_PREC_RA`] || [], decCos = pck[`BODY${id}_NUT_PREC_DEC`] || [];
  const keep = angles.map((_, i) => (raSin[i] || 0) !== 0 || (decCos[i] || 0) !== 0);
  return {
    ra: [ra[0], ra[1] || 0, ra[2] || 0], dec: [dec[0], dec[1] || 0, dec[2] || 0],
    angles: angles.filter((_, i) => keep[i]), raSin: raSin.filter((_, i) => keep[i]), decCos: decCos.filter((_, i) => keep[i]),
    spin: pm[1] < 0 ? -1 : 1
  };
}
/** a planet's pole at J2000 as its spin turns (the IAU's, turned over for Uranus), from the DE440 index: the frame of the table's
 *  "equatorial" elements */
function planetPoleJ2000(index, planet) {
  const p = index.bodies.find(b => b.target === TARGET[planet]).pole;
  let ra = p.ra[0], dec = p.dec[0];
  p.angles.forEach((a, i) => { ra += (p.raSin[i] || 0) * Math.sin(a[0] * DEG); dec += (p.decCos[i] || 0) * Math.cos(a[0] * DEG); });
  return p.spin < 0 ? { ra: ra + 180, dec: -dec } : { ra, dec };
}

/* ---- the precessing ellipse (src/lib/mission/moons.ts flies the same): p = a, e, i, λ0, λ̇, ϖ0, ϖ̇, Ω0, Ω̇ (rad, rad/day); the node
   measured in the frame from its ascending node on the ICRF equator ---- */
const frameOf = ({ ra, dec }) => {
  const z = [Math.cos(dec * DEG) * Math.cos(ra * DEG), Math.cos(dec * DEG) * Math.sin(ra * DEG), Math.sin(dec * DEG)], x = [-Math.sin(ra * DEG), Math.cos(ra * DEG), 0];
  return { x, y: [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]], z };
};
function place(p, F, t) {
  const [a, e, i, l0, ld, w0, wd, O0, Od] = p, lam = l0 + ld * t, pi = w0 + wd * t, O = O0 + Od * t, M = lam - pi, w = pi - O;
  let E = M;
  for (let k = 0; k < 40; k++) { const d = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E)); E -= d; if (Math.abs(d) < 1e-15) break; }
  const nu = 2 * Math.atan2(Math.sqrt(1 + e) * Math.sin(E / 2), Math.sqrt(1 - e) * Math.cos(E / 2)), r = a * (1 - e * Math.cos(E)), u = w + nu;
  const xp = r * (Math.cos(O) * Math.cos(u) - Math.sin(O) * Math.sin(u) * Math.cos(i)), yp = r * (Math.sin(O) * Math.cos(u) + Math.cos(O) * Math.sin(u) * Math.cos(i)), zp = r * Math.sin(u) * Math.sin(i);
  return [0, 1, 2].map(k => xp * F.x[k] + yp * F.y[k] + zp * F.z[k]);
}
function solve(A, b) {
  const n = b.length, M = A.map((row, i) => [...row, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    if (Math.abs(M[c][c]) < 1e-300) return null;
    for (let r = c + 1; r < n; r++) { const f = M[r][c] / M[c][c]; for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; }
  }
  const x = new Array(n).fill(0);
  for (let r = n - 1; r >= 0; r--) { let s = M[r][n]; for (let k = r + 1; k < n; k++) s -= M[r][k] * x[k]; x[r] = s / M[r][r]; }
  return x;
}
/** Levenberg-Marquardt on the places (km), the parameters `free` moving */
function fit(p, F, data, free) {
  const res = q => { const out = []; for (const d of data) { const x = place(q, F, d.t); out.push(x[0] - d.r[0], x[1] - d.r[1], x[2] - d.r[2]); } return out; };
  const cost = r => r.reduce((s, x) => s + x * x, 0);
  const span = Math.max(1, ...data.map(d => Math.abs(d.t)));
  const step = k => (k === 0 ? 1e-6 * p[0] : k === 4 || k === 6 || k === 8 ? 1e-7 / span : 1e-7);
  let r = res(p), c = cost(r), lam = 1e-3;
  for (let it = 0; it < 60; it++) {
    const J = free.map(k => { const h = step(k), q1 = [...p], q2 = [...p]; q1[k] += h; q2[k] -= h; const a = res(q1), b = res(q2); return a.map((x, j) => (x - b[j]) / (2 * h)); });
    const n = free.length, A = Array.from({ length: n }, () => new Array(n).fill(0)), g = new Array(n).fill(0);
    for (let a = 0; a < n; a++) {
      for (let b = a; b < n; b++) { let s = 0; for (let j = 0; j < r.length; j++) s += J[a][j] * J[b][j]; A[a][b] = A[b][a] = s; }
      let s = 0;
      for (let j = 0; j < r.length; j++) s += J[a][j] * r[j];
      g[a] = -s;
    }
    let ok = false;
    for (let tries = 0; tries < 10 && !ok; tries++) {
      const dx = solve(A.map((row, a) => row.map((x, b) => (a === b ? x * (1 + lam) + 1e-30 : x))), g);
      if (!dx) { lam *= 10; continue; }
      const q = [...p];
      free.forEach((k, a) => { q[k] += dx[a]; });
      if (q[1] < 0) q[1] = -q[1];
      const r2 = res(q), c2 = cost(r2);
      if (c2 < c) { const rel = (c - c2) / c; p = q; r = r2; c = c2; lam = Math.max(lam / 10, 1e-12); ok = true; if (rel < 1e-13) return p; }
      else lam *= 10;
    }
    if (!ok) break;
  }
  return p;
}
const misses = (p, F, data) => data.map(d => { const x = place(p, F, d.t); return Math.hypot(x[0] - d.r[0], x[1] - d.r[1], x[2] - d.r[2]); });

(async () => {
  const index = JSON.parse(fs.readFileSync(INDEX, 'utf8'));
  const got = {};
  for (const [k, url] of Object.entries(PAGES)) { got[k] = await get({ elem: 'elem.html', phys: 'phys_par.html', pck: 'pck00011.tpc' }[k], url); console.log(`${url}: ${got[k].length.toLocaleString('en-US')} bytes`); }
  const pck = readKernel(got.pck.toString('latin1'));

  /* the published elements: # | planet | satellite | code | ephemeris | frame | epoch | a | e | w | M | i | node | P | P_apsis | P_node | RA | Dec | tilt | ref */
  const elem = new Map();
  for (const c of rows(got.elem.toString('utf8'))) {
    if (c.length < 16 || num(c[3]) === null || !/^\d{4}-\d{2}-\d{2}/.test(c[6] || '')) continue;
    const code = num(c[3]);
    const row = { planet: c[1], name: c[2], ephemeris: c[4], frame: c[5].toLowerCase(), epoch: c[6], a: num(c[7]), e: num(c[8]), w: num(c[9]), M: num(c[10]),
      i: num(c[11]), node: num(c[12]), P: num(c[13]), Papsis: num(c[14]) || null, Pnode: num(c[15]) || null, ra: num(c[16]), dec: num(c[17]) };
    /* a moon can be in the table twice, from two of JPL's ephemerides (Puck: URA182 and URA184); one kept must be there once */
    if (elem.has(code)) { if (code in KEEP && JSON.stringify(elem.get(code)) !== JSON.stringify(row)) throw new Error('the elements table gives ' + code + ' two ways'); continue; }
    elem.set(code, row);
  }
  /* the physical parameters: planet | satellite | code | GM (value sigma ref, in one cell) | mean radius (the same) | density */
  const phys = new Map();
  for (const c of rows(got.phys.toString('utf8'))) {
    if (c.length < 5 || num(c[2]) === null) continue;
    const code = num(c[2]), row = { gm: num(c[3].split(' ')[0]), R: num(c[4].split(' ')[0]) };
    if (phys.has(code)) { if (code in KEEP && JSON.stringify(phys.get(code)) !== JSON.stringify(row)) throw new Error('the physical parameters give ' + code + ' two ways'); continue; }
    phys.set(code, row);
  }

  const moons = [], points = {}, horizons = {};
  for (const [code, planet] of Object.entries(KEEP).map(([k, v]) => [Number(k), v])) {
    const e = elem.get(code), ph = phys.get(code);
    if (!e) throw new Error('no elements for ' + code);
    if (!ph || !(ph.gm > 0) || !(ph.R > 0)) throw new Error('no GM or radius for ' + code);
    if (!['laplace', 'equatorial'].includes(e.frame)) throw new Error(`${e.name}: elements in the ${e.frame} frame, which the bake does not read`);
    const pole = e.frame === 'laplace' ? { ra: e.ra, dec: e.dec } : planetPoleJ2000(index, planet), F = frameOf(pole);
    const data = {};
    for (const [kind, span] of Object.entries(SPANS)) {
      const url = horizonsUrl(code, CENTRE[planet], span), buf = await get(`horizons-fit/${code}-${kind}.json`, url);
      data[kind] = vectors(buf);
      horizons[`${code}-${kind}`] = { bytes: buf.length, sha256: sha(buf), lines: data[kind].length };
    }
    const { dense, long } = data;
    /* the starting point: the published elements, read each of the eight ways (P the mean anomaly's or the mean longitude's period,
       the periapsis advancing or regressing, the node regressing or advancing), the longitude put where Horizons has the moon at
       J2000; the one nearest Horizons over the first ten years taken */
    let start = null;
    for (const P of ['M', 'L']) for (const sw of [1, -1]) for (const sO of [-1, 1]) {
      const wd = e.Papsis ? sw * 360 / (e.Papsis * 365.25) : 0, Od = e.Pnode ? sO * 360 / (e.Pnode * 365.25) : 0;
      const ld = P === 'M' ? 360 / e.P + wd + Od : 360 / e.P;
      const p = [e.a, Math.max(e.e, 1e-4), e.i * DEG, (e.node + e.w + e.M) * DEG, ld * DEG, (e.node + e.w) * DEG, wd * DEG, e.node * DEG, Od * DEG];
      let near = Infinity, turn = 0;
      for (let k = 0; k < 360; k++) { const q = [...p]; q[3] += k * DEG; const d = misses(q, F, [dense[0]])[0]; if (d < near) { near = d; turn = k; } }
      p[3] += turn * DEG;
      const score = misses(p, F, long.filter(d => d.t <= 3652.5)).reduce((s, x) => s + x * x, 0);
      if (!start || score < start.score) start = { p, score, read: `${P}${sw > 0 ? '+' : '-'}${sO > 0 ? '+' : '-'}`, turn };
    }
    /* the fit: the month first (the precession held), then the long samples, the span widened in stages */
    let p = fit(start.p, F, dense, [0, 1, 2, 3, 4, 5, 7]);
    for (const years of [1, 10, 30, 100]) p = fit(p, F, [...dense, ...long.filter(d => d.t <= years * 365.25)], [0, 1, 2, 3, 4, 5, 6, 7, 8]);
    /* the same plane with a positive inclination: i and −i are one plane with the node a half turn round */
    if (p[2] < 0) { p[2] = -p[2]; p[7] += Math.PI; }
    const wrap = x => ((x % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    for (const k of [3, 5, 7]) p[k] = wrap(p[k]);
    const m = misses(p, F, long), max = Math.max(...m), rms = Math.sqrt(m.reduce((s, x) => s + x * x, 0) / m.length);
    if (!(max < 0.05 * p[0])) throw new Error(`${e.name}: the fitted ellipse misses Horizons by ${max.toFixed(0)} km, over 5 % of its orbit's size`);
    const soi = p[0] * Math.pow(ph.gm / (index.bodies.find(b => b.target === TARGET[planet]).gm), 0.4);
    moons.push({
      id: e.name.toLowerCase(), name: e.name, naif: code, parent: planet, ephemeris: e.ephemeris, frame: { kind: e.frame, ra: pole.ra, dec: pole.dec },
      epoch: JD0, a: p[0], e: p[1], i: p[2] / DEG, lam0: p[3] / DEG, lamDot: p[4] / DEG, pi0: p[5] / DEG, piDot: p[6] / DEG, node0: p[7] / DEG, nodeDot: p[8] / DEG,
      gm: ph.gm, R: ph.R, pole: poleOf(pck, code), miss: { rms: Math.round(rms), max: Math.round(max) }
    });
    points[code] = { centre: CENTRE[planet], at: [...dense.filter((_, k) => k % 248 === 0).slice(0, 3), ...long.filter((_, k) => k % 183 === 0)].map(d => [d.t + JD0, ...d.r]) };
    console.log(`${e.name.padEnd(9)} read ${start.read} (turned ${start.turn}°), fitted: a ${p[0].toFixed(1)} km, e ${p[1].toFixed(5)}, i ${(p[2] / DEG).toFixed(3)}°, ` +
      `n ${(p[4] / DEG).toFixed(6)}°/d; misses Horizons by ${rms.toFixed(0)} km rms, ${max.toFixed(0)} km at most (${(max / p[0] * 100).toFixed(2)} %); sphere ${soi.toFixed(0)} km, radius ${ph.R} km`);
  }
  const out = {
    source: 'precessing ellipses fitted to JPL\'s satellite ephemerides (Horizons, 2000-2100), started from JPL SSD\'s mean orbital elements ' +
      '(ssd.jpl.nasa.gov/sats/elem) in their frames; GM and radii from JPL SSD\'s physical parameters (/sats/phys_par); poles from NAIF pck00011.tpc; ' +
      'baked by verification/tools/bake-moons.js. Approximate: each moon\'s largest miss over the century is its miss.max (km).',
    moons
  };
  const text = JSON.stringify(out, null, 1) + '\n', ptext = JSON.stringify({ source: 'JPL Horizons API: each moon about its planet\'s centre, ICRF, TDB; [JD TDB, x, y, z km]; fetched by verification/tools/bake-moons.js', moons: points }) + '\n';
  fs.writeFileSync(OUT, text);
  fs.writeFileSync(POINTS, ptext);
  const record = {
    baked: new Date().toISOString().slice(0, 10),
    sources: Object.fromEntries(Object.entries(PAGES).map(([k, url]) => [k, { url, bytes: got[k].length, sha256: sha(got[k]) }])),
    horizons: { url: HORIZONS, spans: SPANS, requests: horizons },
    files: [{ file: 'data/moons.json', bytes: Buffer.byteLength(text), sha256: sha(Buffer.from(text)) },
      { file: 'verification/fixtures/moons-horizons.json', bytes: Buffer.byteLength(ptext), sha256: sha(Buffer.from(ptext)) }],
    moons: moons.map(m => ({ naif: m.naif, name: m.name, miss: m.miss }))
  };
  fs.writeFileSync(RECORD, JSON.stringify(record, null, 2) + '\n');
  console.log(`wrote data/moons.json (${moons.length} moons, ${Buffer.byteLength(text).toLocaleString('en-US')} bytes), verification/fixtures/moons-horizons.json and verification/fixtures/moons.json`);
})().catch(e => { console.error(e && e.stack || e); process.exit(1); });
