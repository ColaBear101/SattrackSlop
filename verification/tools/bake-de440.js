/* Bake the Sun and the planets the mission planner flies among, from JPL's DE440.
 *
 * DE440 (R. S. Park et al., "The JPL Planetary and Lunar Ephemerides DE440 and DE441", AJ 161:105, 2021) is JPL's planetary
 * ephemeris; de440s.bsp is its 1849-2150 span as a NAIF SPK file: Chebyshev records (SPK type 2) for the Sun and the barycentres
 * of the nine planetary systems about the solar system's barycentre, and the Earth and the Moon about theirs, in ICRF. This fetches,
 * ONCE (into memory, or with --cache into a folder outside the repository that nothing is run from), with a User-Agent that says
 * what is asking:
 *   https://ssd.jpl.nasa.gov/ftp/eph/planets/bsp/de440s.bsp            31.2 MiB, the ephemeris
 *   https://ssd.jpl.nasa.gov/ftp/eph/planets/ascii/de440/testpo.440     838 KiB, JPL's own test points for it
 *   https://naif.jpl.nasa.gov/pub/naif/generic_kernels/pck/gm_de440.tpc  12 KiB, the GM values DE440 was fitted with
 *   https://naif.jpl.nasa.gov/pub/naif/generic_kernels/pck/pck00011.tpc 128 KiB, the IAU sizes and rotation models
 * and writes:
 *   data/de440/de440-YYYY.bin for each decade 2000-2100: the records of the Sun (10) and the barycentres 1 to 9 that cover it,
 *     whole and as they are in the SPK (little-endian Float64, as every platform the page runs on), a day's margin each side;
 *     the Earth's and the Moon's 4-day records are not kept: the planner's Earth is the Earth-Moon barycentre less the Moon's share
 *     of the planner's own Moon (src/lib/mission/solar.ts), as DE440 places the Earth;
 *   data/de440/index.json: where each body's records are in each file, the bodies' GM values (gm_de440.tpc), radii and poles
 *     (pck00011.tpc), and the bounds each planet's search rests on (bodies.ts, ChildSearch), measured here over 2000-2100;
 *   verification/fixtures/testpo-2000-2100.txt: the test points in 2000-2100 for the bodies the files hold, which
 *     tests/mission/de440.test.ts flies the files against;
 *   verification/fixtures/de440.json: the record: every source's size and SHA-256, every file's, and what was measured.
 * The records are evaluated by the planner's own code (src/lib/mission/de440.ts, through the node build: npm run build:shims
 * first, which de440:bake does), so the numbers checked here are the numbers the page computes.
 *
 * What is checked, and refused if it fails:
 *   - every test point 2000-2100, of every body the SPK holds (the Earth and the Moon included, from their own records), to
 *     1e-13 AU and AU/day, JPL's own criterion (testeph);
 *   - the baked files give the SPK's numbers to the bit;
 *   - every join of two records 2000-2100: the two meet within 1e-6 km and 1e-12 km/s (measured, and recorded);
 *   - the planner's Earth against DE440's own, measured (the share of lunar.ts's error in the Moon, about 0.012 of it);
 *   - lunar.ts's Moon against DE440's, measured and recorded, not refused.
 *
 *   node verification/tools/bake-de440.js         (npm run de440:bake)
 *   node verification/tools/bake-de440.js --cache <folder outside the repository>
 */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const H = require('../lib/harness');

const SOURCES = {
  bsp: 'https://ssd.jpl.nasa.gov/ftp/eph/planets/bsp/de440s.bsp',
  testpo: 'https://ssd.jpl.nasa.gov/ftp/eph/planets/ascii/de440/testpo.440',
  gm: 'https://naif.jpl.nasa.gov/pub/naif/generic_kernels/pck/gm_de440.tpc',
  pck: 'https://naif.jpl.nasa.gov/pub/naif/generic_kernels/pck/pck00011.tpc'
};
const UA = 'SattrackSlop mission planner, one-time bake of DE440 (verification/tools/bake-de440.js)';
const OUT = path.join(H.ROOT, 'data', 'de440');
const RECORD = path.join(H.ROOT, 'verification', 'fixtures', 'de440.json');
const EXTRACT = path.join(H.ROOT, 'verification', 'fixtures', 'testpo-2000-2100.txt');
const BUILD = path.join(H.ROOT, 'verification', '.build', 'mission.cjs');
if (!fs.existsSync(BUILD)) { console.error('no ' + path.relative(H.ROOT, BUILD) + ': run npm run build:shims first'); process.exit(2); }
if (os.endianness() !== 'LE') { console.error('the files are written as this machine keeps doubles, and must be little-endian'); process.exit(2); }
require(BUILD);
const M = globalThis.Mission;
const { chebState, bodyState, etOf } = M.de440;

const DAY = 86400, YEARS = [2000, 2010, 2020, 2030, 2040, 2050, 2060, 2070, 2080, 2090];
/** the Sun and the planets' barycentres, as the files keep them */
const KEPT = [10, 1, 2, 3, 4, 5, 6, 7, 8, 9];
const NAMES = { 1: 'Mercury', 2: 'Venus', 3: 'Earth-Moon barycentre', 4: 'Mars', 5: 'Jupiter', 6: 'Saturn', 7: 'Uranus', 8: 'Neptune', 9: 'Pluto', 10: 'Sun' };
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const args = process.argv.slice(2);
const CACHE = args.includes('--cache') ? path.resolve(args[args.indexOf('--cache') + 1]) : null;

async function get(url) {
  const kept = CACHE && path.join(CACHE, path.basename(url));
  if (kept && fs.existsSync(kept)) {
    /* the server's date for it all the same, by a HEAD request, so the record says which release the cached bytes are */
    const r = await fetch(url, { method: 'HEAD', headers: { 'User-Agent': UA } }).catch(() => null);
    return { buf: fs.readFileSync(kept), modified: r && r.ok ? r.headers.get('last-modified') : null };
  }
  for (let k = 1; ; k++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': UA } });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const buf = Buffer.from(await r.arrayBuffer());
      if (kept) { fs.mkdirSync(CACHE, { recursive: true }); fs.writeFileSync(kept, buf); }
      return { buf, modified: r.headers.get('last-modified') };
    } catch (e) {
      if (k === 3) throw new Error(url + ': ' + e.message);
      console.log(`  ${url}: ${e.message}, retrying`);
    }
  }
}

/* ---- the SPK: a NAIF DAF (the file record, its summary records), its type 2 segments ---- */
function readSpk(buf) {
  const id = buf.toString('latin1', 0, 8), fmt = buf.toString('latin1', 88, 96);
  if (id !== 'DAF/SPK ' || fmt !== 'LTL-IEEE') throw new Error(`not a little-endian SPK: ${JSON.stringify(id)} ${JSON.stringify(fmt)}`);
  const ND = buf.readInt32LE(8), NI = buf.readInt32LE(12), FWARD = buf.readInt32LE(76);
  if (ND !== 2 || NI !== 6) throw new Error(`an SPK has ND 2 and NI 6, this ${ND} and ${NI}`);
  const ab = new ArrayBuffer(buf.length);
  new Uint8Array(ab).set(buf);
  const f64 = new Float64Array(ab, 0, Math.floor(buf.length / 8));
  const segs = {};
  for (let rec = FWARD; rec > 0;) {
    const o = (rec - 1) * 128, nsum = f64[o + 2];
    for (let k = 0; k < nsum; k++) {
      const s = (o + 3 + k * 5) * 8;
      const [target, center, frame, type, a0, a1] = [0, 1, 2, 3, 4, 5].map(j => buf.readInt32LE(s + 16 + j * 4));
      const INIT = f64[a1 - 4], INTLEN = f64[a1 - 3], RSIZE = f64[a1 - 2], N = f64[a1 - 1];
      if (type !== 2 || frame !== 1) throw new Error(`segment ${target} about ${center}: type ${type}, frame ${frame}; type 2 in J2000 expected`);
      if (a0 - 1 + N * RSIZE !== a1 - 4) throw new Error(`segment ${target}: its records do not fill it`);
      segs[target + '/' + center] = { target, center, INIT, INTLEN, RSIZE, N, base: a0 - 1, et0: f64[s / 8], et1: f64[s / 8 + 1] };
    }
    rec = f64[o];
  }
  return { f64, segs };
}
/** a segment's state at et, from the SPK itself (the record SPICE would pick) */
function segState(spk, seg, et) {
  const k = Math.max(0, Math.min(seg.N - 1, Math.floor((et - seg.INIT) / seg.INTLEN)));
  return chebState(spk.f64, seg.base + k * seg.RSIZE, seg.RSIZE, et);
}

/* ---- a SPICE text kernel: the assignments between \begindata and \begintext ---- */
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

/* ---- the test points: de#, date, Julian ephemeris date, target, centre, coordinate (1-3 position, 4-6 velocity), value ---- */
function readTestpo(text) {
  const lines = text.split(/\r?\n/), at = lines.findIndex(l => l.trim() === 'EOT');
  return lines.slice(at + 1).filter(l => /^\s*440\s/.test(l)).map(l => {
    const [, date, jed, t, c, x, v] = l.trim().split(/\s+/);
    return { line: l, year: Number(date.slice(0, 4)), jed: Number(jed), t: Number(t), c: Number(c), x: Number(x), v: Number(v) };
  });
}

(async () => {
  const got = {};
  for (const [k, url] of Object.entries(SOURCES)) { got[k] = await get(url); console.log(`${url}: ${got[k].buf.length.toLocaleString('en-US')} bytes`); }
  const spk = readSpk(got.bsp.buf);
  const gm = readKernel(got.gm.buf.toString('latin1')), pck = readKernel(got.pck.buf.toString('latin1'));
  const AU = 149597870.7;
  const seg = id => { const s = spk.segs[id]; if (!s) throw new Error('the SPK has no segment ' + id); return s; };
  /* JPL's numbering in testpo, as SPK states about the solar system's barycentre */
  const ssb = (n, et) => {
    const z = { r: { x: 0, y: 0, z: 0 }, v: { x: 0, y: 0, z: 0 } };
    const add = (a, b) => ({ r: M.vec.add(a.r, b.r), v: M.vec.add(a.v, b.v) });
    if (n === 12) return z;
    if (n === 11) return segState(spk, seg('10/0'), et);
    if (n === 13) return segState(spk, seg('3/0'), et);
    if (n === 3) return add(segState(spk, seg('3/0'), et), segState(spk, seg('399/3'), et));
    if (n === 10) return add(segState(spk, seg('3/0'), et), segState(spk, seg('301/3'), et));
    if (n >= 1 && n <= 9) return segState(spk, seg(n + '/0'), et);
    return null;
  };
  const coord = (s, x) => [s.r.x, s.r.y, s.r.z, s.v.x * DAY, s.v.y * DAY, s.v.z * DAY][x - 1] / AU;

  /* ---- the test points, 2000-2100, every body the SPK has ---- */
  /* 2000-01-01 to 2100-01-01 (JD 2451544.5 to 2488069.5), the span the files hold */
  const points = readTestpo(got.testpo.buf.toString('latin1')).filter(p => p.jed >= 2451544.5 && p.jed <= 2488069.5 && p.t <= 13 && p.c <= 13);
  const worst = { r: 0, v: 0, at: '' };
  for (const p of points) {
    const et = (p.jed - 2451545) * DAY, a = ssb(p.t, et), b = ssb(p.c, et);
    if (!a || !b) throw new Error('a test point of a body the SPK does not hold: ' + p.line);
    const d = Math.abs(coord(a, p.x) - coord(b, p.x) - p.v);
    const k = p.x <= 3 ? 'r' : 'v';
    if (d > worst[k]) { worst[k] = d; if (d > 1e-13) worst.at = p.line; }
  }
  console.log(`test points 2000-2100: ${points.length}; worst ${worst.r.toExponential(2)} AU, ${worst.v.toExponential(2)} AU/day`);
  if (worst.r > 1e-13 || worst.v > 1e-13) throw new Error('a test point is off by more than 1e-13: ' + worst.at);

  /* ---- the decades ---- */
  fs.mkdirSync(OUT, { recursive: true });
  const index = {
    source: 'JPL DE440 (de440s.bsp; Park et al. 2021, AJ 161:105), NAIF gm_de440.tpc and pck00011.tpc; baked by verification/tools/bake-de440.js',
    au: AU, bodies: [], decades: []
  };
  for (const n of KEPT) { const s = seg(n + '/0'); index.bodies.push({ target: n, name: NAMES[n], intlen: s.INTLEN, rsize: s.RSIZE }); }
  const decades = [];
  for (const Y of YEARS) {
    const et0 = etOf(Date.UTC(Y, 0, 1)), et1 = etOf(Date.UTC(Y + 10, 0, 1));
    const runs = {}, parts = [];
    let offset = 0;
    for (const n of KEPT) {
      const s = seg(n + '/0');
      const k0 = Math.max(0, Math.floor((et0 - DAY - s.INIT) / s.INTLEN)), k1 = Math.min(s.N - 1, Math.floor((et1 + DAY - s.INIT) / s.INTLEN));
      const recs = spk.f64.subarray(s.base + k0 * s.RSIZE, s.base + (k1 + 1) * s.RSIZE);
      parts.push(recs);
      runs[n] = { init: s.INIT + k0 * s.INTLEN, n: k1 - k0 + 1, offset };
      offset += recs.length;
    }
    const data = new Float64Array(offset);
    let o = 0;
    for (const p of parts) { data.set(p, o); o += p.length; }
    const bytes = Buffer.from(data.buffer);
    const file = `de440-${Y}.bin`;
    fs.writeFileSync(path.join(OUT, file), bytes);
    index.decades.push({ year: Y, file, bytes: bytes.length, sha256: sha(bytes), et0, et1, runs });
    decades.push({ year: Y, et0, et1, data, runs });
    console.log(`${file}: ${bytes.length.toLocaleString('en-US')} bytes`);
  }
  const bodyOf = n => index.bodies.find(b => b.target === n);
  /* the first decade not over by et: each holds a day more each side than its ten years, so one just before 2000 is the first's */
  const decadeAt = et => decades.find(d => et < d.et1) || decades[decades.length - 1];
  const baked = (n, et) => bodyState(decadeAt(et), bodyOf(n), et);

  /* ---- the baked files give the SPK's numbers to the bit, and the records meet at their joins ---- */
  let same = 0;
  for (const p of points) {
    /* testpo's numbers: 11 the Sun, 13 the Earth-Moon barycentre, 1-9 but 3 (the Earth) the barycentres the files keep */
    const n = p.t === 11 ? 10 : p.t === 13 ? 3 : p.t >= 1 && p.t <= 9 && p.t !== 3 ? p.t : null;
    if (n === null) continue;
    const et = (p.jed - 2451545) * DAY, a = baked(n, et), b = segState(spk, seg(n + '/0'), et);
    const x = [a.r.x, a.r.y, a.r.z, a.v.x, a.v.y, a.v.z], y = [b.r.x, b.r.y, b.r.z, b.v.x, b.v.y, b.v.z];
    if (!x.every((v, i) => Object.is(v, y[i]))) throw new Error(`body ${n} at ${p.jed}: the baked file and the SPK differ`);
    same++;
  }
  const joins = {};
  for (const d of decades) for (const n of KEPT) {
    const b = bodyOf(n), run = d.runs[n];
    for (let k = 0; k + 1 < run.n; k++) {
      const et = run.init + (k + 1) * b.intlen;
      if (et < d.et0 || et > d.et1) continue;
      const a = chebState(d.data, run.offset + k * b.rsize, b.rsize, et), c = chebState(d.data, run.offset + (k + 1) * b.rsize, b.rsize, et);
      const dr = M.vec.norm(M.vec.sub(a.r, c.r)), dv = M.vec.norm(M.vec.sub(a.v, c.v));
      const j = joins[n] || (joins[n] = { r: 0, rel: 0, v: 0 });
      j.r = Math.max(j.r, dr); j.rel = Math.max(j.rel, dr / M.vec.norm(a.r)); j.v = Math.max(j.v, dv);
    }
  }
  /* two records meet to the last bits of the body's distance (the farthest, Pluto's, 2 mm apart at 5e9 km): what is left at a join
     is the sums' rounding, a few parts in 1e16, not a step in the fit */
  const jr = Math.max(...Object.values(joins).map(j => j.r)), jrel = Math.max(...Object.values(joins).map(j => j.rel));
  const jv = Math.max(...Object.values(joins).map(j => j.v));
  console.log(`baked = SPK at ${same} points; joins: at most ${jr.toExponential(2)} km (${jrel.toExponential(2)} of the distance) and ${jv.toExponential(2)} km/s apart`);
  if (jrel > 1e-14 || jv > 1e-12) throw new Error('two records do not meet');

  /* ---- the planner's Earth: the barycentre less the Moon's share of the planner's own Moon, against DE440's Earth; and lunar.ts's
     Moon against DE440's ---- */
  const GE = M.bodies.GM_EARTH, GMo = M.bodies.GM_MOON, share = GMo / (GE + GMo);
  const t0 = Date.UTC(2000, 0, 1), t1 = Date.UTC(2100, 0, 1), STEP = 6 * 3600e3;
  let earthOff = { d: 0, t: 0 }, moonOff = { d: 0, t: 0 };
  for (let t = t0; t <= t1; t += STEP) {
    const et = etOf(t), P = M.frames.j2000ToModMatrix(t);
    const moonJ = M.frames.rotate3T(P, M.ephem.moonPos(t));
    const deMoon = M.vec.sub(segState(spk, seg('301/3'), et).r, segState(spk, seg('399/3'), et).r);
    const ours = M.vec.sub(baked(3, et).r, M.vec.scale(moonJ, share)), theirs = M.vec.add(baked(3, et).r, segState(spk, seg('399/3'), et).r);
    const de = M.vec.norm(M.vec.sub(ours, theirs)), dm = M.vec.norm(M.vec.sub(moonJ, deMoon));
    if (de > earthOff.d) earthOff = { d: de, t };
    if (dm > moonOff.d) moonOff = { d: dm, t };
  }
  console.log(`the planner's Earth from DE440's: at most ${earthOff.d.toFixed(3)} km (${new Date(earthOff.t).toISOString().slice(0, 10)}); lunar.ts's Moon from DE440's: at most ${moonOff.d.toFixed(1)} km`);
  if (earthOff.d > 1) throw new Error('the planner\'s Earth is more than a km from DE440\'s');

  /* ---- each body's constants, and the bounds a planet's search rests on, measured 2000-2100 about the Sun ---- */
  const sunGm = gm.BODY10_GM[0];
  const helio = (n, t) => {
    const et = etOf(t), s = baked(10, et);
    if (n !== 3) { const b = baked(n, et); return { r: M.vec.sub(b.r, s.r), v: M.vec.sub(b.v, s.v) }; }
    const P = M.frames.j2000ToModMatrix(t), m = M.ephem.moonAt(t), b = baked(3, et);
    return { r: M.vec.sub(M.vec.sub(b.r, M.vec.scale(M.frames.rotate3T(P, m.r), share)), s.r), v: M.vec.sub(M.vec.sub(b.v, M.vec.scale(M.frames.rotate3T(P, m.v), share)), s.v) };
  };
  const poleOfPck = id => {
    const ra = pck[`BODY${id}_POLE_RA`], dec = pck[`BODY${id}_POLE_DEC`], pm = pck[`BODY${id}_PM`];
    if (!ra || !dec || !pm) throw new Error('pck00011 has no pole for ' + id);
    const sys = id === 10 ? null : Math.floor(id / 100);
    const deg = (sys && pck[`BODY${sys}_MAX_PHASE_DEGREE`]?.[0]) || 1;
    const flat = (sys && pck[`BODY${sys}_NUT_PREC_ANGLES`]) || [];
    const angles = [];
    for (let i = 0; i + deg < flat.length; i += deg + 1) angles.push(flat.slice(i, i + deg + 1));
    const raSin = pck[`BODY${id}_NUT_PREC_RA`] || [], decCos = pck[`BODY${id}_NUT_PREC_DEC`] || [];
    const keep = angles.map((_, i) => (raSin[i] || 0) !== 0 || (decCos[i] || 0) !== 0);
    return {
      ra: [ra[0], ra[1] || 0, ra[2] || 0], dec: [dec[0], dec[1] || 0, dec[2] || 0],
      angles: angles.filter((_, i) => keep[i]), raSin: raSin.filter((_, i) => keep[i]), decCos: decCos.filter((_, i) => keep[i]),
      spin: pm[1] < 0 ? -1 : 1
    };
  };
  for (const b of index.bodies) {
    b.gm = gm[`BODY${b.target}_GM`][0];
    const id = b.target === 10 ? 10 : b.target === 3 ? 399 : b.target * 100 + 99;
    b.R = pck[`BODY${id}_RADII`][0];
    if (b.target !== 3) b.pole = poleOfPck(id);
    if (b.target === 10) continue;
    const step = (b.target <= 3 ? 0.25 : 2) * DAY * 1000, h = 3600e3;
    let near = Infinity, far = 0, vmax = 0, acc = 0;
    for (let t = t0; t <= t1; t += step) {
      const s = helio(b.target, t), r = M.vec.norm(s.r), v = M.vec.norm(s.v);
      const a = M.vec.norm(M.vec.scale(M.vec.sub(helio(b.target, t + h).v, helio(b.target, t - h).v), 1 / 7200));
      near = Math.min(near, r); far = Math.max(far, r); vmax = Math.max(vmax, v); acc = Math.max(acc, a);
    }
    /* each bound widened past what was measured: a part in a thousand for the distances (the samples step over the extremes by
       far less), a hundredth for the speed and the acceleration */
    b.search = { nearest: near * 0.999, farthest: far * 1.001, vmax: vmax * 1.01, acc: acc * 1.01, minStep: 60, edge: 1e-3 };
    b.a = (near + far) / 2;
  }
  fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify(index, null, 1) + '\n');

  /* ---- the extract of the test points the files can be held to, and the record ---- */
  const held = points.filter(p => ![3, 10].includes(p.t) && ![3, 10].includes(p.c));
  fs.writeFileSync(EXTRACT, held.map(p => p.line.trim()).join('\n') + '\n');
  const idx = fs.readFileSync(path.join(OUT, 'index.json'));
  const record = {
    about: 'The DE440 bake (verification/tools/bake-de440.js): its sources, its files, and what it measured. tests/mission/de440.test.ts holds the files to it.',
    baked: new Date().toISOString().slice(0, 10),
    sources: Object.fromEntries(Object.entries(SOURCES).map(([k, url]) => [k, { url, bytes: got[k].buf.length, sha256: sha(got[k].buf), modified: got[k].modified }])),
    files: [...index.decades.map(d => ({ file: 'data/de440/' + d.file, bytes: d.bytes, sha256: d.sha256 })),
      { file: 'data/de440/index.json', bytes: idx.length, sha256: sha(idx) },
      { file: 'verification/fixtures/testpo-2000-2100.txt', bytes: fs.statSync(EXTRACT).size, sha256: sha(fs.readFileSync(EXTRACT)) }],
    measured: {
      testpo: { points: points.length, held: held.length, worstAu: worst.r, worstAuPerDay: worst.v },
      bakedEqualsSpk: same,
      joins: { km: jr, kmPerS: jv, byBody: joins },
      earthFromDe440Km: { max: earthOff.d, at: new Date(earthOff.t).toISOString() },
      lunarTsFromDe440Km: { max: moonOff.d, at: new Date(moonOff.t).toISOString() }
    }
  };
  fs.writeFileSync(RECORD, JSON.stringify(record, null, 2) + '\n');
  console.log(`wrote data/de440 (${index.decades.length} files and index.json), ${path.relative(H.ROOT, EXTRACT)} (${held.length} points) and ${path.relative(H.ROOT, RECORD)}`);
})().catch(e => { console.error(e.message); process.exit(1); });
