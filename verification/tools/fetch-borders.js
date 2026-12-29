/*
 * Bake data/borders-110m.json and data/borders-10m.json from Natural Earth: the land borders between countries, for the Layers
 * panel's "Country borders" on the globe and the flat map (CHANGES-FROM-LEGACY.md, L114).
 *
 * Two scales, because the page draws the ground two ways. The flat map and the globe's "Coastlines" surface are drawn from Natural
 * Earth's 1:110m land (data/world.json), and the 1:110m borders are cut to end on that coast; over the photographs that same line
 * would stand some kilometres off its river, tens of them in places, so they get the 1:10m one.
 *
 * What is kept, and why:
 *   - the lines of ne_<scale>_admin_0_boundary_lines_land at the release named below, in its order, each held to its SHA-256, so a
 *     file that is not the one these were baked from stops the bake;
 *   - Natural Earth says of each line what it is (FEATURECLA). "b" is its "International boundary"; "d", which the page dashes, is every
 *     line it calls disputed, indefinite, indeterminate, unrecognized, a line of control or a claim boundary (that last is one line, all
 *     there is at 1:110m between Kenya and South Sudan). Left out: a lease's or a buffer zone's
 *     limit inside a country (Guantanamo, Baikonur, the Korean DMZ's two edges, the UN's zones in Cyprus and on the Golan), and three
 *     disputed lines at sea (SEA: Juan de Fuca, the Kurils off Hokkaido, the Kerch Strait), since these are the borders on land. A class this
 *     list does not name stops the bake, so none is dropped unseen;
 *   - the two files do not agree on what is disputed. The 1:110m one calls whole borders international where the 1:10m one has a stretch of
 *     them disputed (Halaib between Egypt and Sudan, Belize, Syria and Lebanon), and three times the other way about (the west end of
 *     Kenya and South Sudan, two stretches of India and China), so a border would change its standing with the globe's surface. The
 *     1:110m lines take theirs from the 1:10m ones they lie along, for each stretch of 50 km or more (alongside);
 *   - the 1:10m lines thinned (Douglas-Peucker) to within 300 m of the original, which has a point about every 3 km; a ring the
 *     thinning would flatten (the Vatican) is kept whole. The 1:110m lines are kept as they are;
 *   - longitude and latitude in thousandths of a degree (111 m or less), each line its first point and then the steps from it.
 *
 * Shape: { source, q: 1000, b: [[lon, lat, dlon, dlat, ...], ...], d: [...] }; src/lib/data/borders.ts reads it.
 * Natural Earth is in the public domain.
 *
 *   node verification/tools/fetch-borders.js                    fetch the two files (about 2.6 MB) and write data/borders-*.json
 *   node verification/tools/fetch-borders.js --save <folder>    ...and keep them in <folder>
 *   node verification/tools/fetch-borders.js --from <folder>    write from kept files (no request)
 */
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const RELEASE = 'v5.1.2';
const FILE = s => 'ne_' + s + '_admin_0_boundary_lines_land.geojson';
const URL_OF = s => 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/' + RELEASE + '/geojson/' + FILE(s);
const UA = 'borders-bake/1.0 (node)';
const SCALES = [
  { scale: '110m', within: 0, sha256: 'd42479fd79552cca4eec7f85fcdca717a790d29ff06be7676f1af0568c6d3f7c' },
  { scale: '10m', within: 300, sha256: '74d9c16229c095fde65943a9919e337682f044bcebccb120764f38edf3b70f4a' }
];
const OUT = s => path.join(__dirname, '..', '..', 'data', 'borders-' + s + '.json');
const Q = 1000, M_PER_DEG = 111195;

/** Natural Earth's classes: 'b' settled, 'd' dashed, null left out (see above). */
const CLASS = {
  'International boundary (verify)': 'b',
  'Disputed (please verify)': 'd', 'Indefinite (please verify)': 'd', 'Indeterminant frontier': 'd', 'Unrecognized': 'd',
  'Line of control (please verify)': 'd', 'Claim boundary': 'd',
  'Lease limit': null, 'Overlay limit': null
};
/** The disputed lines that run at sea, by Natural Earth's own numbers, which its two scales share. */
const SEA = new Set([1746705265, 1746708827, 1746708837]);

const arg = name => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : null; };

/** Douglas-Peucker on the ground (longitudes shortened by the cosine of the latitude), `t` in degrees of arc. */
function thin(pts, t) {
  const keep = new Uint8Array(pts.length), stack = [[0, pts.length - 1]];
  keep[0] = keep[pts.length - 1] = 1;
  while (stack.length) {
    const [a, b] = stack.pop();
    if (b <= a + 1) continue;
    const k = Math.cos((pts[a][1] + pts[b][1]) / 2 * Math.PI / 180);
    const ax = pts[a][0] * k, ay = pts[a][1], dx = pts[b][0] * k - ax, dy = pts[b][1] - ay, q = dx * dx + dy * dy;
    let worst = -1, at = 0;
    for (let i = a + 1; i < b; i++) {
      const x = pts[i][0] * k - ax, y = pts[i][1] - ay;
      const u = q ? Math.max(0, Math.min(1, (x * dx + y * dy) / q)) : 0, e = Math.hypot(x - u * dx, y - u * dy);
      if (e > worst) { worst = e; at = i; }
    }
    if (worst > t) { keep[at] = 1; stack.push([a, at], [at, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}

/** A border's pieces joined end to end: Natural Earth cuts one border into many (a river's stretch, the land after it), and a piece's two
 *  ends are never thinned, so the pieces are taken as one line wherever exactly two of them meet. */
function join(pieces) {
  const key = p => p[0] + ',' + p[1], at = new Map();
  const ends = l => [key(l[0]), key(l[l.length - 1])];
  const add = l => { for (const k of ends(l)) at.set(k, (at.get(k) || []).concat([l])); };
  pieces.forEach(add);
  const lines = new Set(pieces);
  for (const [k, two] of at) {
    if (two.length !== 2 || two[0] === two[1]) continue;
    let [a, b] = two;
    if (key(a[a.length - 1]) !== k) a = a.slice().reverse();
    if (key(b[0]) !== k) b = b.slice().reverse();
    const l = a.concat(b.slice(1));
    for (const old of two) {
      lines.delete(old);
      for (const e of ends(old)) if (e !== k) at.set(e, at.get(e).map(o => o === old ? l : o));
    }
    two.length = 0;
    lines.add(l);
  }
  return [...lines];
}

/** The nearest of some lines to a point, looked for within two degrees: its class, and how far it is, km. `lines` is [[class, points], ...]. */
function finder(lines) {
  const cell = v => Math.floor(v / 2), grid = new Map();
  for (const [to, l] of lines) for (let i = 1; i < l.length; i++) {
    const [a, b] = [l[i - 1], l[i]], piece = [to, a, b], n = Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]))) || 1;
    for (let j = 0; j <= n; j++) {                   // in every square a long straight piece crosses
      const k = cell(a[0] + (b[0] - a[0]) * j / n) + ',' + cell(a[1] + (b[1] - a[1]) * j / n);
      if (!grid.has(k)) grid.set(k, []);
      if (grid.get(k).at(-1) !== piece) grid.get(k).push(piece);
    }
  }
  return ([x, y]) => {
    const c = Math.cos(y * Math.PI / 180);
    let km = Infinity, to = null;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const [t, a, b] of grid.get((cell(x) + i) + ',' + (cell(y) + j)) || []) {
      const ax = (a[0] - x) * c, ay = a[1] - y, dx = (b[0] - a[0]) * c, dy = b[1] - a[1], q = dx * dx + dy * dy;
      const u = q ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / q)) : 0, d = Math.hypot(ax + u * dx, ay + u * dy) * M_PER_DEG / 1000;
      if (d < km) { km = d; to = t; }
    }
    return { km, to };
  };
}

/** A coarse line given the class of the fine line it lies along: cut where that changes, a stretch under 50 km (unless it is the whole
 *  line) going with the one before it, and a stretch with no fine line within 40 km left what it was. */
function alongside(own, pts, nearest) {
  const steps = [];                                  // the line in steps of 5 km or less: [class, from, to, is `to` one of the line's points]
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]], at = u => u === 1 ? b : [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
    const n = Math.max(1, Math.ceil(Math.hypot((b[0] - a[0]) * Math.cos((a[1] + b[1]) / 2 * Math.PI / 180), b[1] - a[1]) * M_PER_DEG / 5000));
    for (let k = 0; k < n; k++) { const m = nearest(at((k + .5) / n)); steps.push([m.km < 40 ? m.to : own, at(k / n), at((k + 1) / n), k === n - 1]); }
  }
  const km = r => r.reduce((s, [, a, b]) => s + Math.hypot((b[0] - a[0]) * Math.cos(a[1] * Math.PI / 180), b[1] - a[1]) * M_PER_DEG / 1000, 0);
  let runs = [];
  for (const s of steps) { const r = runs[runs.length - 1]; if (r && r.to === s[0]) r.steps.push(s); else runs.push({ to: s[0], steps: [s] }); }
  for (let i = 0; runs.length > 1 && i < runs.length;) {
    if (km(runs[i].steps) >= 50) { i++; continue; }
    /* into its neighbour (the first run into the second), and the two either side of it into one if they are now alike */
    const into = i ? i - 1 : 1;
    runs[into].steps = i ? runs[into].steps.concat(runs[i].steps) : runs[i].steps.concat(runs[into].steps);
    runs.splice(i, 1);
    if (i && runs[i] && runs[i].to === runs[i - 1].to) { runs[i - 1].steps.push(...runs[i].steps); runs.splice(i, 1); }
  }
  return runs.map(({ to, steps: r }) => [to, [r[0][1], ...r.filter((s, i) => s[3] || i === r.length - 1).map(s => s[2])]]);
}

/** One line as its first point and its steps, in thousandths of a degree, a step of nothing left out. */
function pack(pts) {
  let x = Math.round(pts[0][0] * Q), y = Math.round(pts[0][1] * Q);
  const out = [x, y];
  for (const p of pts.slice(1)) {
    const X = Math.round(p[0] * Q), Y = Math.round(p[1] * Q);
    if (X === x && Y === y) continue;
    out.push(X - x, Y - y); x = X; y = Y;
  }
  return out;
}

async function get(s) {
  const from = arg('--from');
  if (from) return fs.readFileSync(path.join(from, FILE(s)));
  const r = await fetch(URL_OF(s), { headers: { 'User-Agent': UA } });
  if (!r.ok) throw new Error(URL_OF(s) + ' answered HTTP ' + r.status);
  return Buffer.from(await r.arrayBuffer());
}

/** The lines of one source file that are kept, joined: [[class, points], ...], and how many of its features were left out. */
function kept(features) {
  const lines = [];
  let left = 0;
  for (const f of features) {
    const p = f.properties, cls = p.FEATURECLA, to = CLASS[cls], g = f.geometry;
    if (to === undefined) throw new Error('a class this tool does not know: ' + cls);
    if (to === null || (to === 'd' && SEA.has(p.NE_ID || p.ne_id))) { left++; continue; }
    for (const pts of join(g.type === 'LineString' ? [g.coordinates] : g.coordinates)) lines.push([to, pts]);
  }
  return { lines, left };
}

async function main() {
  const read = {};
  for (const { scale, sha256 } of SCALES) {
    const raw = await get(scale), sum = crypto.createHash('sha256').update(raw).digest('hex');
    if (sum !== sha256) throw new Error(FILE(scale) + ' is not the file of ' + RELEASE + ' these were baked from (SHA-256 ' + sum + ')');
    const save = arg('--save');
    if (save) { fs.mkdirSync(save, { recursive: true }); fs.writeFileSync(path.join(save, FILE(scale)), raw); }
    read[scale] = kept(JSON.parse(raw.toString('utf8')).features);
  }
  const nearest = finder(read['10m'].lines);
  for (const { scale, within } of SCALES) {
    const out = { source: 'Natural Earth ' + RELEASE.slice(1) + ', 1:' + scale + ' admin 0 boundary lines (land)', q: Q, b: [], d: [] };
    let had = 0, has = 0;
    for (const [own, whole] of read[scale].lines) for (const [to, pts] of within ? [[own, whole]] : alongside(own, whole, nearest)) {
      const ring = pts[0][0] === pts[pts.length - 1][0] && pts[0][1] === pts[pts.length - 1][1];
      let p = within ? thin(pts, within / M_PER_DEG) : pts;
      if (ring && p.length < 5) p = pts;
      const l = pack(p);
      had += pts.length; has += l.length / 2;
      if (l.length > 2) out[to].push(l);
    }
    const text = JSON.stringify(out) + '\n';
    fs.writeFileSync(OUT(scale), text);
    console.log('data/borders-' + scale + '.json: ' + out.b.length + ' settled and ' + out.d.length + ' dashed lines, ' + read[scale].left + ' left out; ' + has + ' of ' + had + ' points; ' +
      text.length + ' bytes, ' + zlib.gzipSync(text, { level: 9 }).length + ' gzipped');
  }
}

module.exports = { thin, join, pack, finder, alongside, CLASS };
if (require.main === module) main().catch(e => { console.error(String(e && e.message || e)); process.exit(1); });
