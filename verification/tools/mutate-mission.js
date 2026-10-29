/*
 * Do the mission planner's checks notice when its maths is broken?
 *
 * A check that cannot fail is not a check. This puts ONE fault into a scratch copy of the planner's maths
 * (verification/fixtures/mutants-mission.json: one exact-text edit of one file under src/lib), runs the Vitest tests in tests/mission
 * against the copy and, if they all pass, the node suite verify-mission.js too, and says whether a check died (CAUGHT, and where) or the
 * fault went through (SURVIVED). A survivor not marked equivalent is a gap in the checks: fix the checks, not the list. One marked
 * equivalent is a fault a second layer absorbs; it is run too, and must survive.
 *
 * Before any fault, the copy is checked UNMUTATED: every test and the suite must pass there, or every mutant would be "caught" by
 * whatever the copy lacks (the first version of this tool forgot verification/package.json, which makes verification/ CommonJS, and
 * caught everything with the same failing test). Then, for each mutant, a scratch folder under the temp directory gets a copy of
 * src/lib, shared/, tests/mission, the test configs, verification/{package.json,lib,reference}, verify-mission.js, data/,
 * the Moon map, GCAT's table, the DE440 decades, the moons, the small bodies and their records (src/assets/mission, data/;
 * verification/fixtures/moon-map.json, gcat.json, de440.json, testpo-2000-2100.txt, moons.json, moons-horizons.json,
 * small-bodies.json and small-bodies-horizons.json) and
 * scripts/build-shims.mjs, and a link
 * to the shared node_modules; the fault goes into the COPY. Node runs vitest and the suite
 * directly (no shell between, and vitest on threads, so a time limit stops the whole run and leaves no process behind); vitest
 * stops at its first failure (--bail), so a fault one test catches is not kept waiting on another it makes slow. The folder is
 * deleted afterwards: the link first, on its own, and the rest only once the link is confirmed gone, so nothing can ever delete
 * through it. Nothing is written in the repository.
 *
 * A fault "caught" only by the time limit is reported as TIMEOUT and counts as WRONG: a check that hangs has not said what is
 * wrong, and a hang is a fault of its own in the planner, which the page would freeze on. (The first full run caught dv-units
 * that way; the hang was an endless halving in the Moon search, there before the mutant too.) So does UNCLEAR, a vitest run
 * that failed with no failed test in its JSON report (written to the scratch folder, vitest.json). Stopped at its first failure,
 * vitest 5 can write the report before that failure is in it, and exit 1 over a report that says every test passed or is pending:
 * then the tests are run again without --bail, to the end, and that report names the test (the first M4 run showed it, for
 * fdot-sign and dv-units, which fail 26 tests and more run to the end). UNCLEAR is a run that fails even so and names nothing.
 *
 *   node verification/tools/mutate-mission.js --list            every mutant, and whether its anchor matches exactly once
 *   node verification/tools/mutate-mission.js                   the unmutated copy, then every mutant, one at a time (10 to 60 s each)
 *   node verification/tools/mutate-mission.js --only g0,mu-earth
 *   npm run mutate:mission
 *
 * Exit status 0 when the unmutated copy passes, every mutant not marked equivalent is caught by a check (not by the time limit)
 * and every equivalent one survives.
 */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const cp = require('child_process');

const ROOT = path.resolve(__dirname, '..', '..');
const LIST = require(path.join(ROOT, 'verification', 'fixtures', 'mutants-mission.json')).mutants;
const args = process.argv.slice(2);
const only = args.includes('--only') ? new Set(args[args.indexOf('--only') + 1].split(',')) : null;
const listOnly = args.includes('--list');
const VITEST = path.join(ROOT, 'node_modules', 'vitest', 'vitest.mjs');
const LIMIT_MS = 8 * 60_000;

function count(hay, needle) { let n = 0, i = 0; while ((i = hay.indexOf(needle, i)) >= 0) { n++; i += needle.length; } return n; }
const srcOf = m => fs.readFileSync(path.join(ROOT, 'src', m.file), 'utf8').replace(/\r\n/g, '\n');

let bad = 0;
for (const m of LIST) {
  const n = count(srcOf(m), m.find);
  if (n !== 1) { bad++; console.log(`  ANCHOR  ${m.id}: matches ${n} times in src/${m.file}`); }
  else if (listOnly) console.log(`  ok      ${m.id}${m.equivalent ? ' (equivalent)' : ''}: ${m.intent}`);
}
if (listOnly || bad) process.exit(bad ? 1 : 0);

function copyDir(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const e of fs.readdirSync(from, { withFileTypes: true })) {
    const a = path.join(from, e.name), b = path.join(to, e.name);
    if (e.isDirectory()) copyDir(a, b); else fs.copyFileSync(a, b);
  }
}
function scratch() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mutate-mission-'));
  copyDir(path.join(ROOT, 'src', 'lib'), path.join(dir, 'src', 'lib'));
  copyDir(path.join(ROOT, 'shared'), path.join(dir, 'shared'));          // src/lib imports it (the planner's lifetime, the TLE checks)
  copyDir(path.join(ROOT, 'tests', 'mission'), path.join(dir, 'tests', 'mission'));
  for (const d of ['lib', 'reference']) copyDir(path.join(ROOT, 'verification', d), path.join(dir, 'verification', d));
  fs.copyFileSync(path.join(ROOT, 'verification', 'package.json'), path.join(dir, 'verification', 'package.json'));
  fs.mkdirSync(path.join(dir, 'verification', 'suites'), { recursive: true });
  fs.copyFileSync(path.join(ROOT, 'verification', 'suites', 'verify-mission.js'), path.join(dir, 'verification', 'suites', 'verify-mission.js'));
  copyDir(path.join(ROOT, 'data'), path.join(dir, 'data'));
  /* the Moon map and its record, which tests/mission/moon-map.test.ts holds to each other */
  copyDir(path.join(ROOT, 'src', 'assets', 'mission'), path.join(dir, 'src', 'assets', 'mission'));
  fs.mkdirSync(path.join(dir, 'verification', 'fixtures'), { recursive: true });
  for (const f of ['moon-map.json', 'gcat.json', 'de440.json', 'testpo-2000-2100.txt', 'moons.json', 'moons-horizons.json', 'small-bodies.json', 'small-bodies-horizons.json']) fs.copyFileSync(path.join(ROOT, 'verification', 'fixtures', f), path.join(dir, 'verification', 'fixtures', f));
  fs.mkdirSync(path.join(dir, 'scripts'), { recursive: true });
  fs.copyFileSync(path.join(ROOT, 'scripts', 'build-shims.mjs'), path.join(dir, 'scripts', 'build-shims.mjs'));
  for (const f of ['vitest.config.ts', 'tsconfig.json', 'svelte.config.js', 'package.json']) fs.copyFileSync(path.join(ROOT, f), path.join(dir, f));
  fs.symlinkSync(path.join(ROOT, 'node_modules'), path.join(dir, 'node_modules'), 'junction');
  return dir;
}
function remove(dir) {
  const link = path.join(dir, 'node_modules');
  try { fs.unlinkSync(link); } catch { try { fs.rmdirSync(link); } catch { /* not there */ } }
  let still = false;
  try { fs.lstatSync(link); still = true; } catch { still = false; }
  if (still) { console.log(`  KEPT    ${dir}: its node_modules link could not be removed, so nothing in it was deleted`); return; }
  try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }); }
  catch (e) { console.log(`  KEPT    ${dir}: ${e.code || e.message} (delete it by hand; the link is already gone)`); }
}
function run(argv, cwd) {
  const r = cp.spawnSync(process.execPath, argv, { cwd, encoding: 'utf8', env: { ...process.env, GT_TARGET: 'new' }, timeout: LIMIT_MS, killSignal: 'SIGKILL', windowsHide: true });
  return { code: r.status, timedOut: !!(r.error && r.error.code === 'ETIMEDOUT') || r.signal === 'SIGKILL', out: (r.stdout || '') + (r.stderr || '') };
}
/** the first failed test (or test file) in vitest's JSON report, or null when it records none. Read from the report, not the
 *  console: stopped at its first failure, vitest can end before the console reporter has said which test it was */
function vitestFailure(dir) {
  try {
    const j = JSON.parse(fs.readFileSync(path.join(dir, 'vitest.json'), 'utf8'));
    for (const f of j.testResults || []) {
      const file = path.relative(dir, f.name).replace(/\\/g, '/');
      for (const a of f.assertionResults || []) if (a.status === 'failed') return [file, ...(a.ancestorTitles || []), a.title].join(' > ');
      if (f.status === 'failed') return file + ': ' + String(f.message || '').split('\n')[0];
    }
  } catch { /* no report */ }
  return null;
}
/** null when everything passes, else where it first failed, and whether only the time limit stopped it */
function check(dir) {
  const vargs = [VITEST, 'run', 'tests/mission', '--reporter=dot', '--reporter=json', '--outputFile.json=vitest.json', '--pool=threads'];
  const vt = run([...vargs, '--bail=1'], dir);
  if (vt.timedOut) return { where: 'vitest: over ' + LIMIT_MS / 60000 + ' min', timeout: true };
  if (vt.code !== 0) {
    const f = vitestFailure(dir);
    if (f) return { where: 'vitest: ' + f.slice(0, 160) };
    /* stopped at its first failure, vitest 5 can write its report before that failure is in it (the tests it had not finished
       "pending", none failed, "success": true) and still exit 1: then the tests are run again to the end, and that report names it */
    const all = run(vargs, dir);
    if (all.timedOut) return { where: 'vitest, run to the end: over ' + LIMIT_MS / 60000 + ' min', timeout: true };
    const g = all.code !== 0 ? vitestFailure(dir) : null;
    if (g) return { where: 'vitest, run to the end: ' + g.slice(0, 160) };
    if (all.code !== 0) return { where: `vitest exited ${all.code} and its report has no failed test`, unclear: true, out: all.out };
  }
  const b = run([path.join('scripts', 'build-shims.mjs')], dir);
  if (b.code !== 0) return { where: 'shim build failed' };
  const s = run([path.join('verification', 'suites', 'verify-mission.js')], dir);
  if (s.timedOut) return { where: 'verify-mission: over ' + LIMIT_MS / 60000 + ' min', timeout: true };
  if (s.code !== 0) return { where: 'verify-mission: ' + ((s.out.match(/FAIL\s+([^\n]+)/) || [])[1] || 'exit ' + s.code).slice(0, 160) };
  return null;
}

const t0 = Date.now();
{
  const dir = scratch();
  try {
    const res = check(dir);
    if (res) { console.log(`  BASELINE FAILS (${res.where}): the unmutated copy must pass before any mutant means anything`); process.exit(1); }
    console.log('  baseline: the unmutated copy passes every test and the suite');
  } finally { remove(dir); }
}
let wrong = 0;
for (const m of LIST) {
  if (only && !only.has(m.id)) continue;
  const dir = scratch();
  try {
    const f = path.join(dir, 'src', m.file);
    fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n').replace(m.find, m.replace));
    const res = check(dir);
    const caught = res !== null, timeout = !!(res && res.timeout), unclear = !!(res && res.unclear);
    const ok = m.equivalent ? !caught : caught && !timeout && !unclear;
    if (!ok) wrong++;
    console.log(`  ${!caught ? 'SURVIVED' : timeout ? 'TIMEOUT ' : unclear ? 'UNCLEAR ' : 'CAUGHT  '}${ok ? '' : ' (!)'} ${m.id}${m.equivalent ? ' (equivalent)' : ''}${caught ? '   ' + res.where : ''}`);
    /* what vitest said, when its report does not: an error outside every test (a module that throws as it loads, a worker lost) */
    if (unclear) for (const line of res.out.split('\n').map(l => l.trimEnd()).filter(Boolean).slice(-14)) console.log('             | ' + line.slice(0, 200));
  } finally { remove(dir); }
}
console.log(`\n${wrong ? wrong + ' MUTANT(S) WRONG (a survivor, a fault only the time limit stopped (find the hang), or a run no test failed in)' : 'EVERY MUTANT AS EXPECTED'}  (${((Date.now() - t0) / 60000).toFixed(1)} min)`);
process.exit(wrong ? 1 : 0);
