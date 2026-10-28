/* Bake the masses and engines the mission planner knows.
 *
 * GCAT, Jonathan McDowell's General Catalog of Artificial Space Objects (planet4589.org/space/gcat), is released under CC-BY
 * 4.0: "This data may be freely reproduced as long as you cite it", as "data from GCAT (J. McDowell, planet4589.org/space/gcat)".
 * For each catalogued object its satcat gives the mass at launch ("at initial orbital insertion, not including mass of attached
 * objects"), the dry mass ("a reasonable proxy for the mass of the object after its active lifetime") and the name of the main
 * thruster or engine of its propulsion; its engine table gives that engine's specific impulse (s) and thrust (kN). A flag "?"
 * marks an estimate, "hopefully good to about 20 percent".
 *
 * This fetches the two files ONCE, into memory, never to disk (tsv/cat/satcat.tsv, about 18 MiB; tsv/tables/engines.tsv, about
 * 146 KiB), one after the other, with a User-Agent that says what is asking. It keeps the rows of the spacecraft the planner can
 * start from: the console's catalogue (data/catalogue.txt) and the lunar orbiters the Moon pages track (public/moon/moondata.js,
 * by key, through the short map below, which the run prints against GCAT's own names for review). It writes
 * data/known-craft.json (beside the console's other baked tables) and its record verification/fixtures/gcat.json: both sources' sizes, SHA-256 and update
 * lines, and the counts. tests/mission/known.test.ts holds the shipped file to that record.
 *
 * The engine table is read, and joined to the satcat's names for engines, by the planner's own code (src/lib/mission/known.ts,
 * tested in tests/mission/known.test.ts), through the node build: run npm run build:shims first (gcat:bake does).
 *
 *   node verification/tools/fetch-gcat.js        (npm run gcat:bake)
 *   node verification/tools/fetch-gcat.js --cache <folder outside the repository>
 */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const H = require('../lib/harness');

const BASE = 'https://planet4589.org/space/gcat/tsv';
const SATCAT = BASE + '/cat/satcat.tsv', ENGINES = BASE + '/tables/engines.tsv';
const OUT = path.join(H.ROOT, 'data', 'known-craft.json');
const RECORD = path.join(H.ROOT, 'verification', 'fixtures', 'gcat.json');
const CATALOGUE = path.join(H.ROOT, 'data', 'catalogue.txt');
/* the lunar orbiters the Moon pages track, by key, and their catalogue numbers (checked against the GCAT name the run prints) */
const LUNAR = { lro: '35315', ch2: '44441', kplo: '53365' };
const UA = 'SattrackSlop mission planner, one-time bake of GCAT (verification/tools/fetch-gcat.js)';
/* the planner's own reading of the engine table and its join to the satcat's names (src/lib/mission/known.ts, in the node build) */
const BUILD = path.join(H.ROOT, 'verification', '.build', 'mission.cjs');
if (!fs.existsSync(BUILD)) { console.error('no ' + path.relative(H.ROOT, BUILD) + ': run npm run build:shims first'); process.exit(2); }
require(BUILD);
const K = globalThis.Mission.known;

const sha = b => crypto.createHash('sha256').update(b).digest('hex');

/* --cache <folder>: read the two files from there when they are there, and keep them there when they are fetched; for working on
   this tool without fetching 18 MiB again each run. The record is the same either way: it holds the bytes' SHA-256 */
const args = process.argv.slice(2);
const CACHE = args.includes('--cache') ? path.resolve(args[args.indexOf('--cache') + 1]) : null;

async function get(url) {
  const kept = CACHE && path.join(CACHE, path.basename(url));
  if (kept && fs.existsSync(kept)) return fs.readFileSync(kept);
  const b = await fetchOnce(url);
  if (kept) { fs.mkdirSync(CACHE, { recursive: true }); fs.writeFileSync(kept, b); }
  return b;
}
async function fetchOnce(url) {
  for (let k = 1; ; k++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': UA } });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return Buffer.from(await r.arrayBuffer());
    } catch (e) {
      if (k === 3) throw new Error(url + ': ' + e.message);
      console.log(`  ${url}: ${e.message}, retrying`);
    }
  }
}

/** a GCAT TSV: the header's column names (its first line, after the #), the other comment lines, and the rows by name */
function tsv(buf) {
  const lines = buf.toString('utf8').split(/\r?\n/);
  const head = lines[0].replace(/^#/, '').split('\t').map(s => s.trim());
  const notes = lines.slice(1).filter(l => l.startsWith('#')).map(l => l.replace(/^#\s*/, '').trim());
  const rows = lines.slice(1).filter(l => l && !l.startsWith('#')).map(l => {
    const v = l.split('\t'), o = {};
    head.forEach((h, k) => { o[h] = (v[k] ?? '').trim(); });
    return o;
  });
  return { head, notes, rows };
}

/** a GCAT figure: '-' or empty is none */
const num = s => { if (s === undefined || s === '' || s === '-') return null; const x = Number(s); return Number.isFinite(x) ? x : null; };
const flag = s => (s === '?' ? '?' : '');

(async () => {
  const fetched = new Date();
  const satBuf = await get(SATCAT);
  console.log(`fetched satcat.tsv, ${(satBuf.length / 1048576).toFixed(1)} MiB`);
  const engBuf = await get(ENGINES);
  console.log(`fetched engines.tsv, ${(engBuf.length / 1024).toFixed(0)} KiB`);
  const sat = tsv(satBuf), eng = tsv(engBuf);
  console.log('satcat columns:', sat.head.join(' '));
  console.log('engines columns:', eng.head.join(' '));
  for (const want of ['Satcat', 'Name', 'Mass', 'MassFlag', 'DryMass', 'DryFlag', 'Motor']) if (!sat.head.includes(want)) throw new Error('satcat.tsv has no column ' + want);
  for (const want of ['Name', 'Thrust', 'Isp']) if (!eng.head.includes(want)) throw new Error('engines.tsv has no column ' + want);

  /* the numbers asked for: the catalogue's, and the lunar orbiters' */
  const asked = new Set();
  for (const l of fs.readFileSync(CATALOGUE, 'utf8').split(/\r?\n/)) if (/^1 /.test(l)) asked.add(String(parseInt(l.substring(2, 7), 10)));
  for (const n of Object.values(LUNAR)) asked.add(n);

  const bySat = new Map();
  for (const r of sat.rows) if (r.Satcat && asked.has(String(parseInt(r.Satcat, 10)))) bySat.set(String(parseInt(r.Satcat, 10)), r);
  for (const [key, n] of Object.entries(LUNAR)) console.log(`  lunar ${key}: ${n} is GCAT's ${bySat.get(n) ? JSON.stringify(bySat.get(n).Name) : 'NOTHING'}`);

  /* the engine table, read and joined to the satcat's engine names by the planner's own code (src/lib/mission/known.ts) */
  const engineRows = eng.rows.map(K.engineRow).filter(r => r.isp !== null || r.thrust !== null);
  const keyOf = new Map(), used = {};
  const keep = row => {
    if (keyOf.has(row)) return keyOf.get(row);
    let key = row.name;
    for (let k = 2; key in used; k++) key = `${row.name} #${k}`;
    keyOf.set(row, key);
    used[key] = [row.isp, row.thrust, row.ispUnsure ? 1 : 0, row.thrustUnsure ? 1 : 0];
    return key;
  };

  const craft = {}, unmatched = new Map();
  let withMass = 0, withDry = 0, withMotor = 0, byName = 0, byFamily = 0, estimates = 0;
  for (const n of [...asked].sort((a, b) => a - b)) {
    const r = bySat.get(n);
    if (!r) continue;
    const mass = num(r.Mass), dry = num(r.DryMass), motor = r.Motor && r.Motor !== '-' ? r.Motor : null;
    if (mass === null && dry === null) continue;
    const m = motor ? K.matchEngine(motor, engineRows) : null;
    craft[n] = [r.Name, mass, flag(r.MassFlag), dry, flag(r.DryFlag), motor,
      m && m.found ? keep(m.row) : null, m && m.found ? m.how : null, m && m.found ? m.as : null, m ? m.count : 1, m && m.unsure ? 1 : 0];
    if (mass !== null) withMass++;
    if (dry !== null) withDry++;
    if (flag(r.MassFlag) || flag(r.DryFlag)) estimates++;
    if (motor) {
      withMotor++;
      if (m.found) { if (m.how === 'name') byName++; else byFamily++; }
      else unmatched.set(motor, (unmatched.get(motor) || 0) + 1);
    }
  }
  if (unmatched.size) console.log('  engines the table gives no figures for:', [...unmatched].sort((a, b) => b[1] - a[1]).slice(0, 30).map(([m, c]) => `${m} (${c})`).join(', '));
  const found = Object.values(craft).filter(c => c[6] !== null);
  console.log('  joined:', [...new Set(found.map(c => `${c[5]} -> ${c[6]} (${c[7]})`))].slice(0, 40).join('; '));

  const out = {
    about: 'Masses and engines from GCAT (J. McDowell, planet4589.org/space/gcat), CC-BY 4.0, for the spacecraft the mission planner '
      + 'can start from; baked by verification/tools/fetch-gcat.js, its record verification/fixtures/gcat.json. craft: catalogue '
      + 'number -> [GCAT name, mass at insertion kg, its flag, dry mass kg, its flag, the engine as the satcat names it, the engine '
      + 'table\'s row, how it was found (name or family), as what, how many, GCAT unsure of it]; engines: row -> [Isp s, thrust N, '
      + 'Isp an estimate, thrust an estimate]; a flag "?" is GCAT\'s estimate, good to about 20 %. See src/lib/mission/known.ts.',
    lunar: LUNAR,
    craft,
    engines: Object.fromEntries(Object.entries(used).sort(([a], [b]) => (a < b ? -1 : 1)))
  };
  const text = JSON.stringify(out) + '\n';
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, text);
  const record = {
    about: 'What verification/tools/fetch-gcat.js baked data/known-craft.json from; tests/mission/known.test.ts holds the file to it.',
    credit: 'GCAT (J. McDowell, planet4589.org/space/gcat)',
    licence: 'CC-BY 4.0',
    /* when this ran; when GCAT made each file is its own "Updated" line */
    baked: fetched.toISOString(),
    sources: [
      { url: SATCAT, bytes: satBuf.length, sha256: sha(satBuf), updated: sat.notes.filter(n => /^Updated/.test(n)), rows: sat.rows.length },
      { url: ENGINES, bytes: engBuf.length, sha256: sha(engBuf), updated: eng.notes.filter(n => /^Updated/.test(n)), rows: eng.rows.length }
    ],
    output: { file: 'data/known-craft.json', bytes: Buffer.byteLength(text), sha256: sha(Buffer.from(text)) },
    counts: { asked: asked.size, found: bySat.size, kept: Object.keys(craft).length, withMass, withDry, withMotor, engineByName: byName, engineByFamily: byFamily, estimates, engines: Object.keys(used).length }
  };
  fs.writeFileSync(RECORD, JSON.stringify(record, null, 2) + '\n');
  console.log(`wrote ${path.relative(H.ROOT, OUT)} (${(record.output.bytes / 1024).toFixed(0)} KB): ${JSON.stringify(record.counts)}`);
})().catch(e => { console.error(e && e.stack || e); process.exit(1); });
