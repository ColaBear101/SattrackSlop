/* The mission planner's gate: are its numbers what they were?
 *
 * The console's gate (regress.js) holds the console's values to a baseline made from the old page. The planner had no such gate:
 * every check of it is a property within a tolerance, so a refactor could move its numbers in the last bits and still pass.
 * This records what the planner's maths gives for a fixed set of plans (mission-golden-cases.js) and holds it there exactly:
 * BIT-IDENTICAL, or each case that moved and the first value in it that did.
 *
 * It runs in a blank Chromium page, as the console's lib-mode gate does (snapshot.js): Node evaluates some Math functions
 * differently in the last bits, so the numbers are asked of the engine that made them. The page loads the planner's maths built
 * for node and browser alike (verification/.build/mission.cjs: npm run build:shims), the reference satellite.js and the Moon
 * pages' data. Numbers come back as JSON with -0, NaN and the infinities tagged; JSON prints a double as the shortest decimal
 * that reads back to it, so two equal texts are two equal sets of doubles. The record names the browser it was made in.
 *
 * --write --from <commit> records the golden, and only from committed maths: it first holds the git blob of every file under
 * src/lib/mission at that commit, and of the three ports, to the files on disk, and refuses unless all are the same; the record
 * names the commit. It was first recorded before the body-tree refactor of the second plan, which must leave every value where it
 * is. Recording it again needs --because "<reason>", kept in the record's history: a change meant to move the planner's numbers
 * (a fix) says why, there and in its commit; a refactor never does. If the gate moves and no one meant it to, the code is wrong.
 *
 * The seeded families (the scans, names starting "family") are kept as SHA-256 digests of their values; the rest in full, so
 * the first moved value is named. --dump <file> writes every value as it is now, to compare with a dump made elsewhere.
 *
 *   npm run gate:mission                                  (build-shims, then compare)
 *   node verification/gate/mission-golden.js --write --from <commit> [--because "<reason>"]
 *   node verification/gate/mission-golden.js --dump <file>
 */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');
const H = require('../lib/harness');
const { missionCases } = require('./mission-golden-cases');

const ROOT = H.ROOT;
const BUNDLE = path.join(ROOT, 'verification', '.build', 'mission.cjs');
const SATELLITE = path.join(ROOT, 'verification', 'reference', 'satellite.min.js');
const MOONDATA = path.join(ROOT, 'public', 'moon', 'moondata.js');
const GOLDEN = path.join(__dirname, 'mission-golden.json');
const BULK = /^family/;

const args = process.argv.slice(2);
const opt = k => (args.includes(k) ? args[args.indexOf(k) + 1] : null);
const WRITE = args.includes('--write');
const DUMP = opt('--dump') ? path.resolve(opt('--dump')) : null;
const BECAUSE = opt('--because');

const git = a => cp.execFileSync('git', a, { cwd: ROOT, encoding: 'utf8' }).trim();
/** the files the cases fly, at a commit: every file under src/lib/mission then, and the three ports */
function guarded(from) {
  const mission = git(['ls-tree', '--name-only', from, 'src/lib/mission/']).split(/\r?\n/).filter(Boolean);
  return [...mission, 'src/lib/core/lunar.ts', 'src/lib/core/moon-body.ts', 'src/lib/core/kepler-track.ts'];
}
/** the files on disk that are not what they were at the commit (and any file there now that was not then) */
function unlike(from) {
  const moved = [];
  for (const f of guarded(from)) {
    const was = git(['rev-parse', `${from}:${f}`]);
    const now = fs.existsSync(path.join(ROOT, f)) ? git(['hash-object', f]) : '(missing)';
    if (was !== now) moved.push(f);
  }
  const then = new Set(guarded(from));
  for (const f of fs.readdirSync(path.join(ROOT, 'src', 'lib', 'mission'))) if (!then.has('src/lib/mission/' + f)) moved.push('src/lib/mission/' + f + ' (not at ' + from + ')');
  return moved;
}

/* in the page: the numbers JSON cannot carry, tagged */
const ENCODE = function enc(x) {
  if (typeof x === 'number') return Object.is(x, -0) ? { $: '-0' } : x !== x ? { $: 'NaN' } : x === Infinity ? { $: 'Inf' } : x === -Infinity ? { $: '-Inf' } : x;
  if (Array.isArray(x)) return x.map(enc);
  if (x && typeof x === 'object') { const o = {}; for (const k of Object.keys(x)) o[k] = enc(x[k]); return o; }
  return x === undefined ? null : x;
};

async function measure() {
  if (!fs.existsSync(BUNDLE)) throw new Error(path.relative(ROOT, BUNDLE) + ' is missing: run npm run build:shims');
  const { chromium } = H.playwright({ testFlag: false });
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    const errs = [];
    page.on('pageerror', e => errs.push(String(e)));
    await page.goto('about:blank');
    for (const f of [SATELLITE, MOONDATA, BUNDLE]) await page.addScriptTag({ content: fs.readFileSync(f, 'utf8') });
    const t0 = Date.now();
    const cases = await page.evaluate(({ src, enc }) => {
      const run = new Function('return (' + src + ')')(), encode = new Function('return (' + enc + ')')();
      return encode(run(globalThis.Mission, globalThis.satellite, globalThis.MoonData));
    }, { src: missionCases.toString(), enc: ENCODE.toString() });
    if (errs.length) throw new Error('the page threw: ' + errs.join(' | '));
    return { cases, browser: browser.version(), seconds: (Date.now() - t0) / 1000 };
  } finally {
    await browser.close();
  }
}

const sha = s => crypto.createHash('sha256').update(s).digest('hex');
/** the first place two values differ, as a path, or null */
function firstDiff(a, b, at) {
  if (JSON.stringify(a) === JSON.stringify(b)) return null;
  if (a && b && typeof a === 'object' && typeof b === 'object' && !('$' in a) && !('$' in b)) {
    const keys = Array.isArray(a) ? [...Array(Math.max(a.length, b.length)).keys()] : [...new Set([...Object.keys(a), ...Object.keys(b)])];
    for (const k of keys) { const d = firstDiff(a[k], b[k], at + (Array.isArray(a) ? `[${k}]` : '.' + k)); if (d) return d; }
  }
  return `${at}: ${JSON.stringify(b)} was ${JSON.stringify(a)}`;
}

(async () => {
  let FROM = null, history = [];
  if (WRITE) {
    if (!opt('--from')) { console.error('refused: --write needs --from <commit>, the committed maths it records'); process.exit(2); }
    FROM = git(['rev-parse', '--verify', opt('--from') + '^{commit}']);
    const moved = unlike(FROM);
    if (moved.length) {
      console.error(`refused: the golden is recorded from committed maths only, and these are not ${FROM.slice(0, 7)}'s:\n  ` + moved.join('\n  '));
      process.exit(2);
    }
    if (fs.existsSync(GOLDEN)) {
      if (!BECAUSE) { console.error('refused: a golden is already recorded; recording it again needs --because "<reason>"'); process.exit(2); }
      const old = JSON.parse(fs.readFileSync(GOLDEN, 'utf8'));
      history = [...(old.history || []), { from: old.from, until: FROM, because: BECAUSE }];
    }
  }
  const m = await measure();
  const names = Object.keys(m.cases);
  if (DUMP) { fs.writeFileSync(DUMP, JSON.stringify(m.cases)); console.log(`wrote every value to ${DUMP}`); }
  if (WRITE) {
    const cases = {};
    for (const n of names) {
      const text = JSON.stringify(m.cases[n]);
      cases[n] = BULK.test(n) ? { sha256: sha(text), bytes: text.length } : m.cases[n];
    }
    const rec = {
      about: 'What the mission planner\'s maths gave, at the commit named, for verification/gate/mission-golden-cases.js; held by '
        + 'verification/gate/mission-golden.js. Recorded from committed maths only; recorded again only with a reason, kept below.',
      from: FROM, browser: m.browser, history, cases
    };
    fs.writeFileSync(GOLDEN, JSON.stringify(rec) + '\n');
    console.log(`recorded ${names.length} cases (${(fs.statSync(GOLDEN).size / 1024).toFixed(0)} KB) in ${m.seconds.toFixed(1)} s, in ${m.browser}`);
    return;
  }
  if (!fs.existsSync(GOLDEN)) { console.error('no ' + path.relative(ROOT, GOLDEN) + ': record it with --write --from <commit>'); process.exit(2); }
  const rec = JSON.parse(fs.readFileSync(GOLDEN, 'utf8'));
  FROM = rec.from.slice(0, 7);
  if (rec.browser !== m.browser) console.log(`note: recorded in ${rec.browser}, compared in ${m.browser}; if values move, the engine may be why`);
  const moved = [], missing = Object.keys(rec.cases).filter(n => !(n in m.cases)), extra = names.filter(n => !(n in rec.cases));
  for (const n of names) {
    if (!(n in rec.cases)) continue;
    const text = JSON.stringify(m.cases[n]), want = rec.cases[n];
    if (BULK.test(n)) { if (want.sha256 !== sha(text)) moved.push(`${n}: its digest moved (run --dump here and from ${FROM} to find where)`); }
    else { const d = firstDiff(want, m.cases[n], n); if (d) moved.push(d); }
  }
  console.log(`compared ${names.length} cases (${m.seconds.toFixed(1)} s, ${m.browser})`);
  if (missing.length) console.log('  cases the record has that were not run: ' + missing.join(', '));
  if (extra.length) console.log('  cases not in the record (not compared): ' + extra.join(', '));
  if (!moved.length && !missing.length) { console.log('BIT-IDENTICAL - every value the planner gave is what it gave at ' + FROM + '.'); return; }
  for (const d of moved) console.log('  MOVED ' + d.slice(0, 400));
  console.log(`${moved.length} case(s) moved`);
  process.exit(1);
})().catch(e => { console.error(e && e.stack || e); process.exit(1); });
