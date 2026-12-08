/* Bake the small bodies the mission planner can fly to: a subset of JPL's numbered asteroids and periodic comets, with their
 * osculating elements at their epoch, which the page flies two-body about the Sun (src/lib/mission/small.ts).
 *
 * The subset:
 *   - every numbered asteroid with an absolute magnitude H of 11 or brighter (about 20 km across and up);
 *   - every numbered near-Earth asteroid (perihelion within 1.3 AU) with H of 18 or brighter (about 1 km across and up);
 *   - every numbered periodic comet, without its fragments (73P-B) and without the defunct ones (3D/Biela).
 * Left out: 134340 Pluto, which JPL numbers as an asteroid and the planner's sky has from DE440.
 *
 * This fetches, ONCE (into memory, or with --cache into a folder outside the repository that nothing is run from), with a
 * User-Agent that says what is asking:
 *   https://ssd.jpl.nasa.gov/dat/ELEMENTS.NUMBR.gz  every numbered asteroid's osculating elements, its H (38 MB, 102 MB unpacked)
 *   https://ssd.jpl.nasa.gov/dat/ELEMENTS.COMET     every comet's (0.5 MB)
 *   https://ssd-api.jpl.nasa.gov/sbdb_query.api     the diameters, GM values and albedos JPL has for them (three queries)
 *   https://ssd.jpl.nasa.gov/api/horizons.api       four of them about the Sun at their epoch and after it (four requests), to
 *     measure how far a two-body orbit drifts from JPL's ephemeris, which has every planet's pull
 * one request at a time, and writes:
 *   data/small-bodies.json: the bodies kept, one row each (the fields it names);
 *   verification/fixtures/small-bodies-horizons.json: Horizons's places of the four, which tests/mission/small.test.ts holds the
 *     page's two-body orbits to;
 *   verification/fixtures/small-bodies.json: the record: every source's size and SHA-256, the rule, the counts, the files', and the
 *     four's misses.
 *
 * Sizes: JPL's measured diameter where it has one. Otherwise an asteroid's from its H and its albedo (JPL's, or 0.14), and a
 * comet's nucleus taken as 3 km across. GM: JPL's where it has one, otherwise from the size at 2,000 kg/m³ for an asteroid and
 * 500 kg/m³ for a comet (67P's is 533). Each row says which (its 'size' field).
 *
 *   node verification/tools/bake-small-bodies.js         (npm run small:bake)
 *   node verification/tools/bake-small-bodies.js --cache <folder outside the repository>
 */
'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '..', '..');
const OUT = path.join(ROOT, 'data', 'small-bodies.json');
const RECORD = path.join(ROOT, 'verification', 'fixtures', 'small-bodies.json');
const POINTS = path.join(ROOT, 'verification', 'fixtures', 'small-bodies-horizons.json');
const INDEX = path.join(ROOT, 'data', 'de440', 'index.json');
const UA = 'SattrackSlop mission planner bake (verification/tools/bake-small-bodies.js; one-time download)';
const FILES = { numbered: 'https://ssd.jpl.nasa.gov/dat/ELEMENTS.NUMBR.gz', comets: 'https://ssd.jpl.nasa.gov/dat/ELEMENTS.COMET' };
const SBDB = 'https://ssd-api.jpl.nasa.gov/sbdb_query.api';
const HORIZONS = 'https://ssd.jpl.nasa.gov/api/horizons.api';
const QUERIES = {
  bright: { 'sb-kind': 'a', 'sb-ns': 'n', 'sb-cdata': JSON.stringify({ AND: ['H|LE|11'] }) },
  neo: { 'sb-kind': 'a', 'sb-ns': 'n', 'sb-group': 'neo', 'sb-cdata': JSON.stringify({ AND: ['H|LE|18'] }) },
  comets: { 'sb-kind': 'c', 'sb-ns': 'n' }
};
/** the four held to Horizons: a main-belt asteroid, a near-Earth one, one that passes 0.14 AU from the Sun, and a comet */
const CHECKS = [
  { id: '1', command: '1;' }, { id: '433', command: '433;' }, { id: '3200', command: '3200;' }, { id: '2P', command: 'DES=2P;CAP;NOFRAG;' }
];
/** the days after each one's epoch Horizons is asked for */
const AFTER = [0, 30, 365.25, 3652.5];
const RULE = 'numbered asteroids with H <= 11; numbered asteroids with q <= 1.3 AU and H <= 18; numbered periodic comets (P), not their fragments; not 134340 Pluto';
const AU = 149597870.7, DEG = Math.PI / 180, G = 6.6743e-20;
const ALBEDO = 0.14, RHO_ASTEROID = 2000e9, RHO_COMET = 500e9, COMET_R = 1.5;
const args = process.argv.slice(2);
const CACHE = args.includes('--cache') ? path.resolve(args[args.indexOf('--cache') + 1]) : null;
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const pause = () => new Promise(res => setTimeout(res, 1500));

async function get(name, url) {
  const kept = CACHE ? path.join(CACHE, name) : null;
  if (kept && fs.existsSync(kept)) return fs.readFileSync(kept);
  const r = await fetch(url, { headers: { 'User-Agent': UA } });
  if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`);
  const buf = Buffer.from(await r.arrayBuffer());
  if (kept) { fs.mkdirSync(path.dirname(kept), { recursive: true }); fs.writeFileSync(kept, buf); }
  if (!url.startsWith('https://ssd.jpl.nasa.gov/dat/')) await pause();
  return buf;
}

/** a fixed-width table: the column under each run of dashes, named by the header line above them (the last column runs to the end
 *  of the line). Its rows are read one at a time, a cell when asked for: the numbered asteroids are 850,000 lines */
function table(text) {
  const lines = text.split(/\r?\n/);
  const dash = lines.findIndex(l => /^-+( +-+)+\s*$/.test(l));
  if (dash < 1) throw new Error('no header in the elements file');
  const cols = [...lines[dash].matchAll(/-+/g)].map(m => [m.index, m.index + m[0].length]);
  const names = cols.map(([a, b]) => lines[dash - 1].slice(a, b).trim());
  const at = new Map(names.map((n, k) => [n, k === cols.length - 1 ? [cols[k][0], Infinity] : cols[k]]));
  return {
    names, count: lines.length - dash - 1,
    *rows() {
      for (let k = dash + 1; k < lines.length; k++) {
        const l = lines[k];
        if (l.trim()) yield name => { const c = at.get(name); if (!c) throw new Error('no column ' + name); return l.slice(c[0], c[1]).trim(); };
      }
    }
  };
}
const num = s => (s === '' || s === undefined ? NaN : Number(s));
/** a calendar date YYYYMMDD.ddddd (TDB) as a JD (Meeus, chapter 7: the Gregorian calendar) */
function jdOf(x) {
  let Y = Math.floor(x / 10000), M = Math.floor(x / 100) % 100;
  const D = x - Math.floor(x / 100) * 100;
  if (M <= 2) { Y -= 1; M += 12; }
  const A = Math.floor(Y / 100), B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (Y + 4716)) + Math.floor(30.6001 * (M + 1)) + D + B - 1524.5;
}
const sig = (x, n) => Number(x.toPrecision(n));

/* ---- two-body about the Sun from (q, e, i, w, node, tp): src/lib/mission/small.ts flies the same ---- */
const EPS = 84381.448 / 3600 * DEG;
function twoBody(b, jd, mu) {
  const q = b.q * AU, e = b.e, a = q / (1 - e), n = Math.sqrt(mu / (a * a * a));
  let M = (n * (jd - b.tp) * 86400) % (2 * Math.PI);
  if (M > Math.PI) M -= 2 * Math.PI; else if (M < -Math.PI) M += 2 * Math.PI;
  let E = e < 0.8 ? M : Math.PI * Math.sign(M || 1);
  for (let k = 0; k < 60; k++) { const d = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E)); E -= d; if (Math.abs(d) < 1e-15) break; }
  const xp = a * (Math.cos(E) - e), yp = a * Math.sqrt(1 - e * e) * Math.sin(E);
  const O = b.node * DEG, w = b.w * DEG, i = b.i * DEG;
  const P = [Math.cos(O) * Math.cos(w) - Math.sin(O) * Math.sin(w) * Math.cos(i), Math.sin(O) * Math.cos(w) + Math.cos(O) * Math.sin(w) * Math.cos(i), Math.sin(w) * Math.sin(i)];
  const Q = [-Math.cos(O) * Math.sin(w) - Math.sin(O) * Math.cos(w) * Math.cos(i), -Math.sin(O) * Math.sin(w) + Math.cos(O) * Math.cos(w) * Math.cos(i), Math.cos(w) * Math.sin(i)];
  const ex = xp * P[0] + yp * Q[0], ey = xp * P[1] + yp * Q[1], ez = xp * P[2] + yp * Q[2];
  return [ex, ey * Math.cos(EPS) - ez * Math.sin(EPS), ey * Math.sin(EPS) + ez * Math.cos(EPS)];
}

async function main() {
  const index = JSON.parse(fs.readFileSync(INDEX, 'utf8'));
  const MU = index.bodies.find(b => b.target === 10).gm;
  const src = {};
  const gz = await get('ELEMENTS.NUMBR.gz', FILES.numbered);
  src.numbered = { url: FILES.numbered, bytes: gz.length, sha256: sha(gz) };
  const numbered = table(zlib.gunzipSync(gz).toString('latin1'));
  const cbuf = await get('ELEMENTS.COMET', FILES.comets);
  src.comets = { url: FILES.comets, bytes: cbuf.length, sha256: sha(cbuf) };
  const comets = table(cbuf.toString('latin1'));
  console.log(`numbered asteroids: ${numbered.count}; comets: ${comets.count}`);

  /* the asteroids kept */
  const kept = [], seen = new Set();
  const keep = b => { if (seen.has(b.id)) throw new Error(`${b.id} is given two ways`); seen.add(b.id); kept.push(b); };
  for (const r of numbered.rows()) {
    const H = num(r('H')), a = num(r('a')), e = num(r('e'));
    if (!Number.isFinite(H) || !Number.isFinite(a) || !Number.isFinite(e)) continue;
    const q = a * (1 - e);
    if (!(H <= 11 || (q <= 1.3 && H <= 18)) || r('Num') === '134340') continue;
    if (!(e < 1)) throw new Error(`asteroid ${r('Num')}: e ${e}`);
    const epoch = num(r('Epoch')) + 2400000.5, n = Math.sqrt(MU / (a * a * a * AU * AU * AU));
    keep({ id: r('Num'), name: r('Name'), kind: q <= 1.3 ? 'n' : 'a', epoch, q: sig(q, 10), e, i: num(r('i')), w: num(r('w')), node: num(r('Node')),
      tp: Math.round((epoch - num(r('M')) * DEG / n / 86400) * 1e6) / 1e6, H });
  }
  /* the comets kept */
  const head = comets.names[0];
  for (const r of comets.rows()) {
    const m = /^(\d+)P\/(.+)$/.exec(r(head));
    if (!m || /-[A-Z]{1,2}$/.test(m[2].trim())) continue;
    const e = num(r('e'));
    if (!(e < 1)) throw new Error(`comet ${m[1]}P: e ${e}`);
    keep({ id: m[1] + 'P', name: `${m[1]}P/${m[2].trim()}`, kind: 'c', epoch: num(r('Epoch')) + 2400000.5, q: num(r('q')), e, i: num(r('i')), w: num(r('w')),
      node: num(r('Node')), tp: Math.round(jdOf(num(r('Tp'))) * 1e6) / 1e6, H: null });
  }

  /* their sizes, from JPL's physical parameters where it has them */
  const phys = new Map();
  src.sbdb = {};
  for (const [name, q] of Object.entries(QUERIES)) {
    const url = SBDB + '?' + new URLSearchParams({ fields: 'pdes,diameter,GM,albedo', ...q });
    const buf = await get(`sbdb-${name}.json`, url);
    const j = JSON.parse(buf.toString('utf8'));
    if (!Array.isArray(j.data)) throw new Error(`the SBDB query ${name} sent no rows: ${buf.toString('utf8').slice(0, 300)}`);
    src.sbdb[name] = { url, bytes: buf.length, sha256: sha(buf), rows: j.data.length };
    for (const [pdes, D, GM, albedo] of j.data) phys.set(pdes, { D: D === null ? null : Number(D), GM: GM === null ? null : Number(GM), albedo: albedo === null ? null : Number(albedo) });
  }
  for (const b of kept) {
    const p = phys.get(b.id) ?? { D: null, GM: null, albedo: null };
    const comet = b.kind === 'c';
    const R = p.D ? p.D / 2 : comet ? COMET_R : 1329 / Math.sqrt(p.albedo || ALBEDO) * Math.pow(10, -b.H / 5) / 2;
    const gm = p.GM ? p.GM : G * (comet ? RHO_COMET : RHO_ASTEROID) * 4 / 3 * Math.PI * R * R * R;
    b.R = p.D ? R : sig(R, 4);
    b.gm = p.GM ? p.GM : sig(gm, 4);
    b.size = p.D && p.GM ? 'm' : p.D ? 'd' : comet ? 'x' : 'h';
  }

  /* four of them against Horizons: how far two-body goes from JPL's ephemeris */
  const points = {}, checks = [];
  src.horizons = {};
  for (const c of CHECKS) {
    const b = kept.find(x => x.id === c.id);
    if (!b) throw new Error(`${c.id} is not among the bodies kept`);
    const tlist = AFTER.map(d => `'${(b.epoch + d).toFixed(6)}'`).join(' ');
    const url = HORIZONS + '?' + new URLSearchParams({
      format: 'json', COMMAND: `'${c.command}'`, OBJ_DATA: "'NO'", MAKE_EPHEM: "'YES'", EPHEM_TYPE: "'VECTORS'", CENTER: "'500@10'",
      REF_PLANE: "'FRAME'", REF_SYSTEM: "'ICRF'", VEC_TABLE: "'2'", VEC_CORR: "'NONE'", OUT_UNITS: "'KM-S'", CSV_FORMAT: "'YES'", TIME_TYPE: "'TDB'",
      TLIST_TYPE: "'JD'", TLIST: tlist
    });
    const buf = await get(`horizons-${c.id}.json`, url);
    const s = JSON.parse(buf.toString('utf8')).result;
    const a0 = s.indexOf('$$SOE'), a1 = s.indexOf('$$EOE');
    if (a0 < 0 || a1 < 0) throw new Error(`Horizons sent no vectors for ${c.id}: ${s.slice(0, 400)}`);
    const at = s.slice(a0 + 5, a1).trim().split(/\n/).map(l => { const x = l.split(',').map(y => y.trim()); return [+x[0], +x[2], +x[3], +x[4]]; });
    const target = (/Target body name:\s*([^\n{]+)/.exec(s) || [])[1]?.trim() ?? null, solution = (/Soln\.date:\s*([^\s#]+)/.exec(s) || [])[1] ?? null;
    src.horizons[c.id] = { bytes: buf.length, sha256: sha(buf) };
    points[c.id] = at;
    const misses = at.map(([jd, x, y, z]) => { const r = twoBody(b, jd, MU); return { days: Math.round((jd - b.epoch) * 100) / 100, km: Math.round(Math.hypot(r[0] - x, r[1] - y, r[2] - z) * 10) / 10 }; });
    checks.push({ id: c.id, name: b.kind === 'c' ? b.name : `${b.id} ${b.name}`, epoch: b.epoch, target, solution, misses });
    console.log(`${c.id.padEnd(5)} ${misses.map(m => `${m.days} d: ${m.km} km`).join(', ')}`);
  }

  const FIELDS = ['id', 'name', 'kind', 'epoch', 'q', 'e', 'i', 'w', 'node', 'tp', 'H', 'R', 'gm', 'size'];
  const out = {
    source: `JPL SSD's osculating elements of the numbered asteroids (ELEMENTS.NUMBR) and comets (ELEMENTS.COMET), kept: ${RULE}; sizes and GM from JPL's SBDB where it gives them, else estimated (the size field: m measured, d measured diameter, h from H, x an assumed 3 km nucleus); baked by verification/tools/bake-small-bodies.js. Flown two-body about the Sun: the planets' pulls are left out.`,
    frame: 'heliocentric, the ecliptic and equinox of J2000; q in AU, angles in degrees, epoch and tp in JD TDB; R km, gm km^3/s^2',
    fields: FIELDS,
    bodies: kept.map(b => FIELDS.map(f => b[f]))
  };
  const text = JSON.stringify(out).replace(/\],\[/g, '],\n[') + '\n';
  const ptext = JSON.stringify({ source: 'JPL Horizons API: each body about the Sun\'s centre, ICRF, TDB; [JD TDB, x, y, z km]; fetched by verification/tools/bake-small-bodies.js', bodies: points }) + '\n';
  fs.writeFileSync(OUT, text);
  fs.writeFileSync(POINTS, ptext);
  const counts = { asteroids: 0, nea: 0, comets: 0 }, sizes = { m: 0, d: 0, h: 0, x: 0 };
  for (const b of kept) { counts[b.kind === 'a' ? 'asteroids' : b.kind === 'n' ? 'nea' : 'comets']++; sizes[b.size]++; }
  const record = {
    baked: new Date().toISOString().slice(0, 10), rule: RULE, sources: src, counts: { ...counts, total: kept.length }, sizes,
    assumed: { albedo: ALBEDO, asteroidDensity: 2000, cometDensity: 500, cometDiameter: 2 * COMET_R },
    files: [OUT, POINTS].map(f => { const b = fs.readFileSync(f); return { file: path.relative(ROOT, f).replace(/\\/g, '/'), bytes: b.length, sha256: sha(b) }; }),
    checks
  };
  fs.writeFileSync(RECORD, JSON.stringify(record, null, 2) + '\n');
  console.log(`kept ${kept.length} (${counts.asteroids} asteroids, ${counts.nea} near-Earth, ${counts.comets} comets); sizes ${JSON.stringify(sizes)}; ${text.length} bytes`);
}

main().catch(e => { console.error(e.stack || e.message); process.exit(1); });
