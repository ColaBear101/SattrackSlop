/* axe-mission.js - an accessibility sweep of the mission planner (mission.html): the rules axe-core knows, at the viewports and in
 * the themes the console's sweep (axe.js) looks at, in the states that change what is on the planner's screen:
 *   default (the Burns tab) . a node, its panel open . a tab's "How it works" open . the Target tab, the orbit wanted shown . the
 *   Lagrange tab, the points shown and the view turning with them . the Trip tab with a porkchop . the Craft tab searching the
 *   catalogue . the note on a link the page could not read . the list of bodies open . the Sun's sky, with the planets . the one
 *   search box's list open . Simple mode: its steps, a step taken and said, the way to the Moon worked out, its burns tab, its craft tab
 *
 *   npm run build:site && node verification/suites/axe-mission.js [--strict] [--only desktop,phone]
 *
 * It reports; it does not fail unless --strict is given (then any violation not listed in ALLOWED does). The page is loaded with
 * ?tle=embedded and the planner's test facade (window.__MISSION_TEST__), through which a state or two is put on screen as a reader's
 * clicks put it; the facade adds nothing to the page itself.
 */
'use strict';
const H = require('../lib/harness');

if (H.targetName() !== 'new') {
  console.error('axe-mission checks the rebuilt repository (the old page had no mission planner): GT_TARGET=new');
  process.exit(2);
}
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const STRICT = process.argv.includes('--strict');
const ONLY = (arg('only', '') || '').split(',').filter(Boolean);
const NOW = new Date('2026-10-30T12:00:00Z');
/* What is known and accepted, with the reason. A rule not here fails --strict. */
const ALLOWED = {};

const VIEWS = [
  { id: 'desktop', w: 1440, h: 900, touch: false },
  { id: 'laptop', w: 1024, h: 650, touch: false },
  { id: 'tablet', w: 768, h: 1024, touch: true },
  { id: 'phone', w: 390, h: 844, touch: true },
  { id: 'landscape', w: 844, h: 390, touch: true }
].filter(v => !ONLY.length || ONLY.includes(v.id));

(async () => {
  const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
  const srv = await H.up({ target: 'new' });
  const { chromium } = H.playwright({ testFlag: false });
  const browser = await chromium.launch({ args: H.GL_ARGS });
  let total = 0, ok = 0;
  const rules = new Map();
  const errors = [];

  for (const v of VIEWS) {
    for (const theme of ['light', 'dark']) {
      const ctx = await browser.newContext({ viewport: { width: v.w, height: v.h }, colorScheme: theme, hasTouch: v.touch, isMobile: v.touch && v.w < 720 });
      await ctx.addInitScript(t => { try { localStorage.setItem('gt.prefs', JSON.stringify({ theme: t })); } catch (e) {} }, theme);
      await ctx.addInitScript(() => { window.__MISSION_TEST__ = true; });
      await ctx.clock.install({ time: NOW });
      const page = await ctx.newPage();
      page.on('pageerror', e => errors.push(v.id + '/' + theme + ': ' + e.message));
      await page.goto(srv.url('mission.html?tle=embedded'), { waitUntil: 'load' });
      await page.waitForFunction(() => !!window.__mission && !!window.__mission.plan.trajectory, null, { timeout: 30000 });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(400);
      const scan = async name => {
        const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice']).analyze();
        const label = v.id + '/' + theme + '/' + name;
        if (!r.violations.length) { ok++; return; }
        for (const x of r.violations) {
          total += x.nodes.length;
          const g = rules.get(x.id) || { impact: x.impact, help: x.help, nodes: 0, where: new Set(), samples: new Set() };
          g.nodes += x.nodes.length; g.where.add(label);
          for (const n of x.nodes.slice(0, 2)) g.samples.add(n.target.join(' ') + '  ' + ((n.failureSummary || '').split('\n')[1] || '').trim());
          rules.set(x.id, g);
        }
      };
      const shown = (sel, ms) => page.waitForFunction(s => { const e = document.querySelector(s); return !!e && e.checkVisibility() && e.getBoundingClientRect().height > 0; }, sel, { timeout: ms || 15000 });
      const tab = async name => {
        const t = page.getByRole('tab', { name, exact: true });
        if ((await t.getAttribute('aria-selected')) === 'true') return;
        await page.evaluate(() => scrollTo(0, 0));
        await t.click();
      };
      const kind = async (name, value) => {
        if (await page.locator('#mvkind').isVisible()) await page.selectOption('#mvkind', value);
        else await page.getByRole('group', { name: 'Where the craft starts' }).getByRole('button', { name }).click();
      };
      const states = [
        ['default', async () => {}],
        ['node', async () => { await page.click('#mvaddnode'); await shown('#mvnodedv'); }],
        ['how', async () => { await page.click('.nodes details summary'); await shown('.nodes details .body'); }],
        ['wanted', async () => { await page.click('.nodes details summary'); await tab('Target'); await page.click('#mvwanted'); await shown('#mvw-ha'); }],
        ['lagrange', async () => { await page.click('#mvwanted'); await tab('Lagrange'); await page.check('#mvlp-show'); await page.check('#mvlp-turn'); await shown('#mvturning'); }],
        ['porkchop', async () => { await page.uncheck('#mvlp-turn'); await page.uncheck('#mvlp-show'); await tab('Trip'); await page.click('#mvtrip-find'); await shown('#mvtrip-chop', 90000); }],
        ['free-return', async () => { await page.click('#mvtrip-free'); await shown('#mvtrip-free-off', 60000); }],
        ['satellite', async () => { await page.evaluate(() => { const m = window.__mission; m.plan.remove(m.trip.depId); m.trip.forget(); }); await tab('Craft'); await kind('Satellite', 'catalogue'); await page.fill('#mvsearch', 'starlink'); await shown('section.craft .list'); }],
        ['link-note', async () => {
          await page.fill('#mvsearch', ''); await kind('Your own', 'own');
          await page.evaluate(() => { window.__mission.link.note = { kind: 'bad', part: 'horizon', typed: false }; }); await shown('#mvlink-note');
        }],
        ['bodies', async () => { await page.click('#mvlink-note button'); await page.click('#mvbodies'); await shown('#mvbodylist'); }],
        ['planets', async () => {
          await page.keyboard.press('Escape');
          await page.evaluate(() => window.__mission.view.check('sun', true, () => null));
          await page.waitForFunction(() => { const m = window.__mission; return m.solar.sky && m.plan.trajectory && m.plan.trajectory.sky === m.solar.sky; }, null, { timeout: 45000 });
          await shown('#mvfind');
        }],
        ['search', async () => { await page.fill('#mvfind', 'sat'); await shown('#mvfindlist'); }],
        /* Simple mode: the flat map and its steps, a step taken and said, a burn's two parts, and the own orbit in the Moon's plane */
        ['simple', async () => {
          await page.keyboard.press('Escape');
          await page.evaluate(() => window.__mission.view.check('sun', false, () => null));
          await page.evaluate(() => scrollTo(0, 0)); await page.click('#mvmode-simple');
          await page.waitForFunction(() => !!window.__mission.scene.flat, null, { timeout: 15000 }); await shown('#mvsteps');
        }],
        ['simple-step', async () => { await page.fill('#mvstep-apo-h', '35786'); await page.click('#mvstep-apo'); await shown('#mvstep-said'); }],
        ['simple-moon', async () => {
          await page.click('#mvstep-moon-go');
          await page.waitForFunction(() => { const s = window.__mission.steps; return !s.busy && !!s.done && s.done.kind === 'moon-go'; }, null, { timeout: 120000 });
          await shown('#mvstep-said');
        }],
        ['simple-round', async () => {
          await page.click('#mvstep-undo'); await page.click('#mvstep-moon-round');
          await page.waitForFunction(() => { const s = window.__mission.steps; return !s.busy && !!s.done && s.done.kind === 'moon-round'; }, null, { timeout: 60000 });
          await shown('#mvstep-free-off');
        }],
        ['simple-burns', async () => { await tab('Burns'); await shown('#mvnodedv'); }],
        ['simple-craft', async () => { await tab('Craft'); await shown('#mvownplane'); }]
      ];
      for (const [name, go] of states) {
        try { await go(); await page.waitForTimeout(250); await scan(name); } catch (e) { errors.push(v.id + '/' + theme + '/' + name + ': could not enter the state: ' + String(e.message).split('\n')[0]); }
      }
      await ctx.close();
    }
  }
  await browser.close();
  await srv.close();
  for (const [id, g] of rules) {
    console.log('  ' + (ALLOWED[id] ? 'ALLOWED' : 'FAIL') + '  ' + id + ' (' + g.impact + ') x' + g.nodes + '  ' + g.help);
    console.log('          in ' + g.where.size + ' state(s): ' + [...g.where].slice(0, 6).join(', ') + (g.where.size > 6 ? ', ...' : ''));
    for (const t of [...g.samples].slice(0, 2)) console.log('          ' + t);
  }
  for (const e of errors) console.log('  FAIL  ' + e);
  const blocking = [...rules].filter(([id]) => !ALLOWED[id]);
  console.log('\n' + ok + ' clean state(s); ' + (total ? total + ' violating node(s) in ' + rules.size + ' rule(s), ' + blocking.length + ' not allowed' : 'no violations'));
  if (STRICT && (blocking.length || errors.length)) process.exitCode = 1;
  else if (STRICT) console.log('ALL CHECKS PASS (axe, strict: nothing but what is allowed)');
})().catch(e => { console.error(e); process.exitCode = 1; });
