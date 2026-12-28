/* run.js - run the suites, stop early only on the numbers, and say what happened to all of them.
 *
 * The old `npm test` was a chain of `&&`: the first failure hid every later stage, and on a day when
 * verify-ar's highest pass is near the zenith that meant layout and planner-ui were never reached.
 * This runs the stages that guard the NUMBERS first and stops there if one fails (nothing else is worth
 * reading while the numbers have moved); then it runs every remaining stage, prints one table, and exits
 * non-zero if any stage failed.
 *
 *   node verification/run.js                       everything
 *   node verification/run.js --only verify,gate    just these
 *   node verification/run.js --skip custom,planner-ui
 *   node verification/run.js --fast                the quick subset (no browser-heavy suites)
 *   GT_TARGET=legacy|new node verification/run.js  which build the browser stages open
 *
 * Output of every stage goes to verification/.logs/<stage>.log; the table shows the last line. A summary
 * is written to verification/last-run.json (HEAD, whether the tree was dirty, per-stage result).
 * Timing-sensitive stages run alone; the other browser stages run two at a time.
 */
'use strict';
const cp = require('child_process');
const fs = require('fs');
const path = require('path');

const DIR = __dirname;
const ROOT = path.join(DIR, '..');
const LOGS = path.join(DIR, '.logs');

/* kind: 'numbers' stops the run on failure; alone = timing-sensitive, never overlapped */
const STAGES = [
  { name: 'verify',      script: 'suites/verify.js',              kind: 'numbers', fast: true },
  { name: 'evec',        script: 'suites/verify-evec.js',         kind: 'numbers', fast: true },
  { name: 'planner',     script: 'suites/verify-planner.js',      kind: 'numbers', fast: true },
  { name: 'gate',        script: 'gate/regress.js',               kind: 'numbers', fast: true },
  { name: 'slice',       script: 'suites/verify-slice.js',        kind: 'numbers', fast: true, target: 'new' },
  { name: 'advisor',     script: 'suites/verify-advisor.js',      alone: true, fast: true },
  /* the mission planner's own gate: every value of its golden cases as recorded (in Chromium, exactly; the old page had no planner) */
  { name: 'gate-mission', script: 'gate/mission-golden.js',       kind: 'numbers', fast: true, target: 'new' },
  /* the mission planner's maths against an Earth-Moon integration (node only; the old page had no planner) */
  { name: 'mission',     script: 'suites/verify-mission.js',      fast: true, target: 'new' },
  /* the planner's page: nodes added, typed, held by their handles, slid along the orbit, quick nodes, the tank's warnings, the
     keyboard's way (rebuilt page only). Alone: how much a held handle adds depends on the frames it is held for */
  { name: 'mission-ui',  script: 'suites/verify-mission-ui.js',   alone: true, fast: true, target: 'new' },
  /* the planner's layout at ten sizes, in light and dark, in the states that change its screen (layout-probe.js's sweeps, as the
     console's layout stage asks them, and what the planner's design promises); and its accessibility rules, as the axe stage's. Alone:
     both drive a browser through every state */
  { name: 'mission-layout', script: 'suites/verify-mission-layout.js', alone: true, target: 'new' },
  { name: 'mission-axe', script: 'suites/axe-mission.js',         alone: true, target: 'new', args: ['--strict'] },
  /* the report's words against the old page's: five spacecraft that differ in kind, from one site, for a day; the whole matrix
     (38 x 2 spans x 3 sites, ten minutes) is the stage after it */
  { name: 'golden-lite', script: 'gate/golden.js',                fast: true, target: 'new', args: ['--sats', 'KNACKSAT-2;ISS (ZARYA);CLUSTER II-FM8;INTELSAT 10-02;TEN-KOH', '--sites', 'svalbard', '--spans', '24'] },
  { name: 'golden',      script: 'gate/golden.js',                alone: true, target: 'new' },
  /* the 3D scene against the old page's: pixels and the scene graph, in 16 states (three of them here, the whole set after it) */
  { name: 'ab3d-lite',   script: 'gate/ab3d.js',                  alone: true, fast: true, target: 'new', args: ['--target', 'new', '--fit', '--only', 'default,elements,pov'] },
  { name: 'ab3d',        script: 'gate/ab3d.js',                  alone: true, target: 'new', args: ['--target', 'new', '--fit'] },
  { name: 'frames',      script: 'suites/verify-frames.js',       alone: true, target: 'new' },
  { name: 'refresh',     script: 'suites/verify-refresh.js',      alone: true },
  { name: 'refresh-api', script: 'suites/verify-refresh.js',      alone: true, env: { GT_API: 'up' }, target: 'new' },
  { name: 'pov',         script: 'suites/verify-pov.js' },
  { name: 'doppler',     script: 'suites/verify-doppler.js' },
  { name: 'optical',     script: 'suites/verify-optical.js' },
  { name: 'site',        script: 'suites/verify-site.js' },
  { name: 'export',      script: 'suites/verify-export.js' },
  { name: 'catalogue',   script: 'suites/verify-catalogue.js' },
  { name: 'custom',      script: 'suites/verify-custom.js',       alone: true },
  { name: 'timeline',    script: 'suites/verify-timeline.js' },
  { name: 'elements',    script: 'suites/verify-elements.js' },
  { name: 'lifetime',    script: 'suites/verify-lifetime.js' },
  /* the decay comparison (L66): what it fetches and when, one request at a time, its chart and list. Alone: it times Clear's 0.6 s and a
     held request's seconds. Rebuilt page only: the old page had no comparison */
  { name: 'decay-compare', script: 'suites/verify-decay-compare.js', alone: true, target: 'new' },
  { name: 'ar',          script: 'suites/verify-ar.js',           alone: true },
  /* the Snap button of the AR and radar views: the picture's file and pixels, its caption, the share sheet, and that the camera's picture is
     drawn exactly once, for the press. About 30 s on an idle machine (a minute and more while other browsers run), so in the fast set too;
     rebuilt page only: the old page had no Snap */
  { name: 'ar-snap',     script: 'suites/verify-ar-snap.js',      alone: true, fast: true, target: 'new' },
  /* the AR view's sky atlas (L115-L117), rebuilt page only: it times a held finger and the drawn frames, so alone */
  { name: 'ar-sky',      script: 'suites/verify-ar-sky.js',       alone: true, fast: true, target: 'new' },
  /* the realistic globe (L71), the close-up and its models (L72), and a reader's own model kept in the browser (L73): rebuilt page only; they
     draw heavy shaders on software WebGL, so alone */
  { name: 'realism',     script: 'suites/verify-realism.js',      alone: true, target: 'new' },
  { name: 'closeup',     script: 'suites/verify-closeup.js',      alone: true, target: 'new' },
  { name: 'models',      script: 'suites/verify-models.js',       alone: true, target: 'new' },
  /* the catalogue's dots coloured by class (L76): the default's colours value for value, each colouring, the key, a reload and Forget.
     Rebuilt page only; it hovers dots on software WebGL, so alone */
  { name: 'catcolour',   script: 'suites/verify-catcolour.js',    alone: true, target: 'new' },
  /* the country borders (L114): off and unfetched until switched on, then every changed pixel on a border and every border in view drawn, on
     the globe's surfaces and the map, against this suite's own projection. Rebuilt page only; whole pictures on software WebGL, so alone */
  { name: 'borders',     script: 'suites/verify-borders.js',      alone: true, target: 'new' },
  /* the embed page (L102, L104, L105) in a frame on another origin's page, from the builder's own code: what each word of its address does,
     the zoom, nothing stored, small frames. Rebuilt page only; three frames at a time on software WebGL, so alone. It needs the embed's build */
  { name: 'embed',       script: 'suites/verify-embed.js',        alone: true, target: 'new' },
  { name: 'layout',      script: 'suites/verify-layout.js',       alone: true, target: 'new' },
  { name: 'planner-ui',  script: 'suites/verify-planner-ui.js',   alone: true },
  /* the page as a VISITOR gets it (no test flag): how the planner and the AR view arrive, which every other browser stage short-circuits
     (the test surface brings both up eagerly). Rebuilt page only: the old page had no chunks to arrive. */
  { name: 'visitor',     script: 'suites/verify-visitor.js',      alone: true, target: 'new' },
  /* the accessibility rules, at five viewports in both colour schemes, in the states that change what is on screen (the planner among them) */
  { name: 'axe',         script: 'suites/axe.js',                 alone: true, target: 'new', args: ['--strict'] }
];

const argv = process.argv.slice(2);
const list = n => { const i = argv.indexOf(n); return i >= 0 ? (argv[i + 1] || '').split(',').filter(Boolean) : null; };
/* --target legacy|new overrides GT_TARGET for every stage (children inherit the environment) */
const argTarget = argv.indexOf('--target');
if (argTarget >= 0) process.env.GT_TARGET = argv[argTarget + 1];
const only = list('--only'), skip = list('--skip') || [];
const TARGET = process.env.GT_TARGET || 'new';
let stages = STAGES.filter(s => (!only || only.includes(s.name)) && !skip.includes(s.name) && (!s.target || s.target === TARGET));
if (argv.includes('--fast')) stages = stages.filter(s => s.fast);
for (const n of (only || [])) if (!STAGES.some(s => s.name === n)) { console.error('unknown stage: ' + n); process.exit(2); }

fs.mkdirSync(LOGS, { recursive: true });

function run(stage) {
  return new Promise(resolve => {
    const t0 = Date.now();
    const log = fs.createWriteStream(path.join(LOGS, stage.name + '.log'));
    const child = cp.spawn(process.execPath, [path.join(DIR, stage.script)].concat(stage.args || []), { cwd: ROOT, env: Object.assign({}, process.env, stage.env || {}) });
    let tail = '';
    const take = d => { log.write(d); tail = (tail + d).slice(-4000); };
    child.stdout.on('data', take); child.stderr.on('data', take);
    child.on('close', code => {
      log.end();
      const lines = tail.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
      resolve({ name: stage.name, ok: code === 0, code, seconds: (Date.now() - t0) / 1000, last: lines[lines.length - 1] || '' });
    });
    child.on('error', e => resolve({ name: stage.name, ok: false, code: -1, seconds: (Date.now() - t0) / 1000, last: String(e) }));
  });
}

function pad(s, n) { s = String(s); return s.length >= n ? s : s + ' '.repeat(n - s.length); }
function report(results, stopped) {
  console.log('\n' + pad('stage', 15) + pad('result', 8) + pad('seconds', 9) + 'last line');
  console.log('-'.repeat(78));
  for (const r of results) console.log(pad(r.name, 15) + pad(r.ok ? 'pass' : 'FAIL', 8) + pad(r.seconds.toFixed(1), 9) + r.last.slice(0, 80));
  const failed = results.filter(r => !r.ok);
  console.log('-'.repeat(78));
  console.log(stopped ? 'STOPPED after a failure in the numbers: ' + stopped
                      : failed.length ? failed.length + ' of ' + results.length + ' stages FAILED: ' + failed.map(r => r.name).join(', ')
                                      : 'all ' + results.length + ' stages passed');
  let head = '', dirty = null;
  try { head = cp.execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim();
        dirty = cp.execFileSync('git', ['status', '--porcelain'], { cwd: ROOT, encoding: 'utf8' }).trim().length > 0; } catch (e) { /* no git */ }
  fs.writeFileSync(path.join(DIR, 'last-run.json'), JSON.stringify({
    when: new Date().toISOString(), head, dirty, target: process.env.GT_TARGET || 'new', stopped: stopped || null,
    stages: results.map(r => ({ name: r.name, ok: r.ok, seconds: +r.seconds.toFixed(1), last: r.last }))
  }, null, 2));
  return failed.length === 0 && !stopped;
}

(async () => {
  console.log('target: ' + (process.env.GT_TARGET || 'new') + '   stages: ' + stages.map(s => s.name).join(', '));
  const results = [];
  /* 1. the numbers, in order, fail fast */
  for (const s of stages.filter(s => s.kind === 'numbers')) {
    process.stdout.write('  running ' + s.name + ' ... ');
    const r = await run(s); results.push(r);
    console.log(r.ok ? 'pass (' + r.seconds.toFixed(1) + ' s)' : 'FAIL');
    if (!r.ok) process.exit(report(results, s.name) ? 0 : 1);
  }
  /* 2. everything else: timing-sensitive stages alone, the rest two at a time */
  const rest = stages.filter(s => s.kind !== 'numbers');
  const parallel = rest.filter(s => !s.alone), alone = rest.filter(s => s.alone);
  for (const s of alone) {
    process.stdout.write('  running ' + s.name + ' ... ');
    const r = await run(s); results.push(r);
    console.log(r.ok ? 'pass (' + r.seconds.toFixed(1) + ' s)' : 'FAIL');
  }
  const queue = parallel.slice();
  async function worker() {
    for (let s = queue.shift(); s; s = queue.shift()) {
      const r = await run(s); results.push(r);
      console.log('  ' + s.name + ': ' + (r.ok ? 'pass (' + r.seconds.toFixed(1) + ' s)' : 'FAIL'));
    }
  }
  await Promise.all([worker(), worker()]);
  const order = new Map(STAGES.map((s, i) => [s.name, i]));
  results.sort((a, b) => order.get(a.name) - order.get(b.name));
  process.exit(report(results, null) ? 0 : 1);
})();
