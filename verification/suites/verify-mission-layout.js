/*
 * verify-mission-layout.js - the mission planner's layout (mission.html), at the sizes it is read at, in light and dark.
 *
 * The console's suite (verify-layout.js) asks generic questions of whatever is on screen, through the measuring code in
 * lib/layout-probe.js, then the few things the console's design promises. This asks the same generic questions of the planner's page,
 * in the states that change what is on it, then what the planner's design promises. Each size is visited once, in these states, and
 * every sweep runs in each, in light and in dark:
 *   default (the Burns tab) . a node, its panel open . a tab's "How it works" open . the Target tab, the orbit wanted shown . the
 *   Lagrange tab, the points shown and the view turning with them . the Trip tab with a porkchop . the Craft tab searching the
 *   catalogue . the note on a link the page could not read . the list of bodies open . the Sun's sky, with the planets . the one
 *   search box's list open
 *
 *   1  The page does not scroll sideways, in any state.
 *   2  Reach, overlap, panels. A tap at the centre of every control lands on it (with the page at its top, at its foot, and with each
 *      control brought to the middle of the screen); no two controls' boxes overlap; every popover is inside the viewport and its last
 *      control can be reached. A control covered on purpose (by the open list of bodies, by the search box's list) is not a defect.
 *   3  Text. None under 12 px (the type scale's floor); none cut off by, or sticking out of, the box meant to hold it whole.
 *   4  Tap targets, on the touch sizes: 44 x 44 CSS px, or at least 24 x 24 with 8 px clear of every other target (verify-layout.js's
 *      rule and its exemptions: a link inside a sentence, a range slider the page does not restyle).
 *   5  What the design promises: the header is one row; the view is never a sliver (300 x 240 at least); the plan at a glance and the
 *      orbit over the tab row, which fits the panel or scrolls in its own box; from 900 px wide the view and the panel share one
 *      screen side by side, the page itself does not scroll, the panel is a box that scrolls on its own, its tab row staying at its
 *      top, and the clock lies over the view's foot; narrower, the panel is under the view and the clock under it, not over it, and
 *      on a screen 700 px tall or more the view stays at the top of it as the page scrolls (it covers the panel scrolled under it on
 *      purpose, so the sweeps take it as an overlay there, as the console's suite takes its open sheets).
 *   6  Self-tests. A sweep that cannot see a violator is not a check, so on this page each is shown one: a 9 px label, a box wider than
 *      the screen, a 20 px button on the touch screen, a button stacked over another. The sweep reports it, the violator is removed, and
 *      the sweep is clean again.
 *
 * The page is the production build served over http, loaded with ?tle=embedded (a catalogue craft asks nobody for a current element
 * set) and the clock fixed, with the planner's test facade (window.__MISSION_TEST__), through which the states are put on screen as a
 * reader's clicks put them: it changes nothing a reader sees.
 *
 *   npm run build:site && node verification/suites/verify-mission-layout.js [--only 1,3] [--sizes 390x844,1440x900] [--verbose]
 *   A failing sweep leaves a picture of the page in verification/screens/mission-layout-*.png (the folder is not in git); the run
 *   deletes the last run's pictures first. --only and --sizes run a subset, which never prints ALL CHECKS PASS.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const H = require('../lib/harness');
const probe = require('../lib/layout-probe');

if (H.targetName() !== 'new') {
  console.error('verify-mission-layout checks the rebuilt repository (the old page had no mission planner): GT_TARGET=new');
  process.exit(2);
}

const argv = process.argv.slice(2);
const argOf = k => { const i = argv.indexOf(k); return i >= 0 ? (argv[i + 1] || '') : null; };
const ONLY = argOf('--only') !== null ? new Set(argOf('--only').split(',').filter(Boolean)) : null;
const SIZES_ONLY = argOf('--sizes') !== null ? new Set(argOf('--sizes').split(',').filter(Boolean)) : null;
const VERBOSE = argv.includes('--verbose');
const want = g => !ONLY || ONLY.has(String(g));

const MIN_TEXT_PX = 12, TAP_FULL = 44, TAP_MIN = 24, TAP_CLEAR = 8;
const MIN_VIEW = { w: 300, h: 240 }, WIDE = 900, HEADER_MAX = 64, HELD_MIN_H = 700;
const NOW = new Date('2026-10-30T12:00:00Z');
const MAX_SHOTS = 60;
const SCREENS = path.join(__dirname, '..', 'screens');
/* text that may be under MIN_TEXT_PX, and elements that may hold more than they show: [selector, why]; none */
const MIN_TEXT_EXCEPT = [];
const CLIP_EXCEPT = [];

const SIZES = [
  { id: '1440x900', w: 1440, h: 900 }, { id: '1280x720', w: 1280, h: 720 }, { id: '1024x650', w: 1024, h: 650 },
  { id: '900x800', w: 900, h: 800 }, { id: '899x800', w: 899, h: 800 },
  { id: '768x1024', w: 768, h: 1024, touch: true },
  { id: '390x844', w: 390, h: 844, touch: true, phone: true }, { id: '844x390', w: 844, h: 390, touch: true, phone: true },
  { id: '360x640', w: 360, h: 640, touch: true, phone: true }, { id: '320x568', w: 320, h: 568, touch: true, phone: true }
].filter(s => !SIZES_ONLY || SIZES_ONLY.has(s.id));
const SCHEMES = ['light', 'dark'];

const GROUPS = { 1: 'The page does not scroll sideways', 2: 'Reach, overlap and panels', 3: 'Text', 4: 'Tap targets (touch screens)', 5: 'What the design promises', 6: 'Self-tests: the sweeps can see a violator' };
const OUT = { 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] };
let fails = 0, passes = 0;
const crashes = [], pageErrors = [];
function chk(g, name, ok, detail) {
  if (ok) passes++; else fails++;
  OUT[g].push({ ok, name, detail: detail === undefined ? '' : String(detail) });
}

const raf2 = page => page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
const waitFor = (page, fn, arg, ms) => page.waitForFunction(fn, arg === undefined ? null : arg, { timeout: ms || 15000 });
let shots = 0;
const shotAt = new Map();
async function shot(page, size, scheme, state, kind) {
  const key = size.id + '|' + state;
  if (shotAt.has(key)) return shotAt.get(key);
  if (shots >= MAX_SHOTS) return '';
  try {
    fs.mkdirSync(SCREENS, { recursive: true });
    const file = path.join(SCREENS, ['mission-layout', size.id, scheme, state, kind].join('-').replace(/[^A-Za-z0-9._-]/g, '_') + '.png');
    await page.screenshot({ path: file });
    shots++;
    shotAt.set(key, path.relative(process.cwd(), file));
    return shotAt.get(key);
  } catch (e) { return ''; }
}

async function openPage(browser, srv, size) {
  const ctx = await browser.newContext({ viewport: { width: size.w, height: size.h }, hasTouch: !!size.touch, isMobile: !!size.phone, deviceScaleFactor: 1, colorScheme: 'light' });
  await ctx.addInitScript(probe.install);
  await ctx.addInitScript(() => { window.__MISSION_TEST__ = true; });
  await ctx.clock.install({ time: NOW });
  const page = await ctx.newPage();
  page.on('pageerror', e => pageErrors.push('[' + size.id + '] ' + e.message));
  await page.goto(srv.url('mission.html?tle=embedded'), { waitUntil: 'load' });
  await page.evaluate(([w, h]) => window.__L.setWindow(w, h), [size.w, size.h]);
  await waitFor(page, () => !!window.__mission && !!window.__mission.plan.trajectory, undefined, 30000);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500);
  return { ctx, page };
}

/* ---- the states a size is visited in ------------------------------------------------------------------------------------------------- */
const POP = l => '[role=dialog][aria-label="' + l + '"]';
function statesFor(page) {
  const shownSel = (sel, ms) => waitFor(page, s => { const e = document.querySelector(s); return !!e && e.checkVisibility() && e.getBoundingClientRect().height > 0; }, sel, ms || 15000);
  const hidden = sel => waitFor(page, s => { const e = document.querySelector(s); return !e || !e.checkVisibility(); }, sel, 8000);
  /* the craft's kind: its row of buttons, or on the smallest phones the list that stands in for it */
  const kindTab = async (name, value) => {
    if (await page.locator('#mvkind').isVisible()) await page.selectOption('#mvkind', value);
    else await page.getByRole('group', { name: 'Where the craft starts' }).getByRole('button', { name }).click();
  };
  /* a tab of the panel opened by its name, the page at its top first (on a tall phone the tab row may be under the view it holds) */
  const tab = async name => {
    const t = page.getByRole('tab', { name, exact: true });
    if ((await t.getAttribute('aria-selected')) === 'true') return;
    await page.evaluate(() => scrollTo(0, 0));
    await t.click();
    await raf2(page);
  };
  return [
    { id: 'default', overlay: null, enter: async () => {}, exit: async () => {} },
    /* a node added at the instant on screen, its panel open (the node stays for the states after) */
    { id: 'node', overlay: null, enter: async () => { await tab('Burns'); await page.click('#mvaddnode'); await shownSel('#mvnodedv'); await raf2(page); }, exit: async () => {} },
    { id: 'how', overlay: null, enter: async () => { await page.click('.nodes details summary'); await shownSel('.nodes details .body'); await raf2(page); },
      exit: async () => { await page.click('.nodes details summary'); await raf2(page); } },
    { id: 'wanted', overlay: null, enter: async () => { await tab('Target'); await page.click('#mvwanted'); await shownSel('#mvw-ha'); await raf2(page); },
      exit: async () => { await page.click('#mvwanted'); await hidden('#mvw-ha'); } },
    { id: 'lagrange', overlay: null, enter: async () => { await tab('Lagrange'); await page.check('#mvlp-show'); await page.check('#mvlp-turn'); await shownSel('#mvturning'); await page.waitForTimeout(300); },
      exit: async () => { await page.uncheck('#mvlp-turn'); await page.uncheck('#mvlp-show'); await page.waitForTimeout(200); } },
    { id: 'porkchop', overlay: null, enter: async () => { await tab('Trip'); await page.click('#mvtrip-find'); await shownSel('#mvtrip-chop', 90000); await page.waitForTimeout(300); }, exit: async () => {} },
    /* a free return put in under Trip, with what it says; taken out again, so the states after are as they were */
    { id: 'free-return', overlay: null, enter: async () => { await page.click('#mvtrip-free'); await shownSel('#mvtrip-free-off', 60000); await raf2(page); },
      exit: async () => { await page.evaluate(() => { const m = window.__mission; m.plan.remove(m.trip.depId); m.trip.forget(); }); await page.waitForTimeout(200); } },
    { id: 'satellite', overlay: null, enter: async () => { await tab('Craft'); await kindTab('Satellite', 'catalogue'); await page.fill('#mvsearch', 'starlink'); await shownSel('section.craft .list'); await raf2(page); },
      exit: async () => { await page.fill('#mvsearch', ''); await kindTab('Your own', 'own'); await page.waitForTimeout(200); } },
    /* the note on a link the page could not read, with its longest part's words */
    { id: 'link-note', overlay: null, enter: async () => { await page.evaluate(() => { window.__mission.link.note = { kind: 'bad', part: 'horizon', typed: false }; }); await shownSel('#mvlink-note'); await raf2(page); },
      exit: async () => { await page.click('#mvlink-note button'); await hidden('#mvlink-note'); } },
    { id: 'bodies', overlay: POP('Bodies the plan is flown among'), enter: async () => { await page.click('#mvbodies'); await shownSel('#mvbodylist'); await raf2(page); },
      exit: async () => { await page.keyboard.press('Escape'); await hidden('#mvbodylist'); } },
    /* the Sun's sky: its decades fetched and the plan flown among the planets, the focus a list and the one search box shown */
    { id: 'planets', overlay: null, enter: async () => {
      await page.evaluate(() => window.__mission.view.check('sun', true, () => null));
      await waitFor(page, () => { const m = window.__mission; return m.solar.sky && m.plan.trajectory && m.plan.trajectory.sky === m.solar.sky; }, undefined, 45000);
      await shownSel('#mvfind'); await page.waitForTimeout(400);
    }, exit: async () => {} },
    { id: 'search', overlay: '#mvfindlist', enter: async () => { await page.fill('#mvfind', 'sat'); await shownSel('#mvfindlist'); await raf2(page); },
      exit: async () => { await page.keyboard.press('Escape'); await page.evaluate(() => window.__mission.view.check('sun', false, () => null)); await page.waitForTimeout(300); } },
    /* Simple mode: the flat map and its steps, a step taken and said, its burns tab with a burn's two parts, and its craft tab with the
       own orbit in the Moon's plane */
    { id: 'simple', overlay: null, enter: async () => {
      await page.evaluate(() => scrollTo(0, 0)); await page.click('#mvmode-simple');
      await waitFor(page, () => !!window.__mission.scene.flat); await shownSel('#mvsteps'); await raf2(page);
    }, exit: async () => {} },
    { id: 'simple-step', overlay: null, enter: async () => { await page.fill('#mvstep-apo-h', '35786'); await page.click('#mvstep-apo'); await shownSel('#mvstep-said'); await raf2(page); },
      exit: async () => {} },
    /* the way to the Moon worked out in the trip's worker, and said */
    { id: 'simple-moon', overlay: null, enter: async () => {
      await page.click('#mvstep-moon-go');
      await waitFor(page, () => { const s = window.__mission.steps; return !s.busy && !!s.done && s.done.kind === 'moon-go'; }, undefined, 120000);
      await shownSel('#mvstep-said'); await raf2(page);
    }, exit: async () => {} },
    /* round it and home, in its place: its words and what patched conics leave out */
    { id: 'simple-round', overlay: null, enter: async () => {
      await page.click('#mvstep-undo'); await page.click('#mvstep-moon-round');
      await waitFor(page, () => { const s = window.__mission.steps; return !s.busy && !!s.done && s.done.kind === 'moon-round'; }, undefined, 60000);
      await shownSel('#mvstep-free-off'); await raf2(page);
    }, exit: async () => {} },
    { id: 'simple-burns', overlay: null, enter: async () => { await tab('Burns'); await shownSel('#mvnodedv'); await raf2(page); }, exit: async () => {} },
    { id: 'simple-craft', overlay: null, enter: async () => { await tab('Craft'); await shownSel('#mvownplane'); await raf2(page); }, exit: async () => {} }
  ];
}

/* ---- one size: the promises, then the walk through the states, every sweep in each ----------------------------------------------- */
async function walkSize(browser, srv, size) {
  const { ctx, page } = await openPage(browser, srv, size);
  const acc = { overflow: new Map(), reach: new Map(), overlap: new Map(), panels: new Map(), small: new Map(), clipped: new Map(), taps: new Map(), exception: new Map(), exempt: new Map(),
                states: [], controls: 0, textSeen: 0, tapFull: 0 };
  const pre = await page.evaluate(() => ({ iw: innerWidth, ih: innerHeight, sw: document.documentElement.scrollWidth, coarse: matchMedia('(pointer: coarse)').matches }));
  chk([1, 2, 3, 4, 5].find(want), size.id + ': the context is the size asked for (inner window, and a coarse primary pointer exactly on the touch sizes)',
      (pre.iw === size.w || pre.sw > pre.iw) && (pre.ih === size.h || pre.sw > pre.iw) && pre.coarse === !!size.touch, JSON.stringify(pre));
  if (want(5)) await promises(page, size);
  const note = (m, key, detail) => { const k = key + ' :: ' + detail; const e = m.get(k) || { state: key, detail, schemes: new Set() }; m.set(k, e); return e; };
  /* on a screen narrower than 900 px and 700 px tall or more, the view stays at the top of the screen and the panel scrolls under it;
     wider, the tab row stays at the top of the panel and a tab's content scrolls under it: each covers what is under it on purpose */
  const held = size.w < WIDE && size.h >= HELD_MIN_H;
  if (want(1) || want(2) || want(3) || want(4)) {
    let cur = 'light';
    for (const st of statesFor(page)) {
      try { await st.enter(); } catch (e) { crashes.push(size.id + ' ' + st.id + ': could not enter the state: ' + String(e.message).split('\n')[0]); try { await st.exit(); } catch (_) {} continue; }
      acc.states.push(st.id);
      for (const scheme of (cur === 'light' ? SCHEMES : SCHEMES.slice().reverse())) {
        if (cur !== scheme) {
          await page.emulateMedia({ colorScheme: scheme });
          await waitFor(page, t => document.documentElement.dataset.theme === t, scheme, 4000).catch(() => {});
          await raf2(page);
          cur = scheme;
        }
        const r = await page.evaluate(a => {
          const L = window.__L, o = {};
          scrollTo(0, 0);
          o.overflow = L.overflow();
          if (a.g2) { o.reach = L.sweepReach(a.overlay); o.each = L.sweepEach(a.overlay); o.overlaps = L.overlaps(a.overlay); o.panels = L.panels(); }
          if (a.g3) { o.small = L.smallText(a.min, a.minExcept); o.clipped = L.clippedText(a.clipExcept); }
          if (a.g4 && L.coarse()) o.taps = L.taps(a.tap);
          scrollTo(0, 0);
          return o;
        }, { overlay: held ? [].concat(st.overlay || [], 'section.view') : size.w >= WIDE ? [].concat(st.overlay || [], '[role=tablist]') : st.overlay, g2: want(2), g3: want(3), g4: want(4) && !!size.touch, min: MIN_TEXT_PX, minExcept: MIN_TEXT_EXCEPT, clipExcept: CLIP_EXCEPT, tap: { full: TAP_FULL, min: TAP_MIN, clear: TAP_CLEAR } });
        const sid = st.id;
        if (r.overflow.sw > r.overflow.iw || r.overflow.bsw > r.overflow.iw) {
          const e = note(acc.overflow, sid, 'page ' + r.overflow.sw + ' px wide in a ' + r.overflow.iw + ' px window' + (r.overflow.wide.length ? ' (' + r.overflow.wide.join('; ') + ')' : ''));
          if (!e.schemes.size) e.shot = await shot(page, size, scheme, sid, 'overflow'); e.schemes.add(scheme);
        }
        if (r.reach) {
          acc.controls = Math.max(acc.controls, r.reach.n);
          for (const b of r.reach.bad.concat(r.each.bad.map(x => ({ ...x, pos: 'the middle of the screen', scrollY: '-' })))) {
            const e = note(acc.reach, sid, b.name + ' is covered by ' + b.by + ' (page at ' + b.pos + ', scrollY ' + b.scrollY + ')'); if (!e.schemes.size) e.shot = await shot(page, size, scheme, sid, 'covered'); e.schemes.add(scheme);
          }
          for (const o of r.overlaps.out) { const e = note(acc.overlap, sid, o.a + ' overlaps ' + o.b + ' by ' + o.w + ' x ' + o.h + ' px'); if (!e.schemes.size) e.shot = await shot(page, size, scheme, sid, 'overlap'); e.schemes.add(scheme); }
          for (const p of r.panels) {
            if (!p.inside) { const e = note(acc.panels, sid, p.name + ' spans ' + p.left + '..' + p.right + ' in a ' + p.iw + ' px window'); if (!e.schemes.size) e.shot = await shot(page, size, scheme, sid, 'panel'); e.schemes.add(scheme); }
            if (!p.footOk) { const e = note(acc.panels, sid, p.name + ': its last control, ' + p.foot + ', cannot be reached (covered by ' + p.footBy + ')'); if (!e.schemes.size) e.shot = await shot(page, size, scheme, sid, 'panelfoot'); e.schemes.add(scheme); }
          }
        }
        if (r.small) {
          acc.textSeen = Math.max(acc.textSeen, r.small.seen);
          for (const s of r.small.small) { const e = note(acc.small, sid, s.fs + ' px "' + s.text + '" (' + s.name + ')'); if (!e.schemes.size) e.shot = await shot(page, size, scheme, sid, 'smalltext'); e.schemes.add(scheme); }
          for (const c of r.clipped) { const e = note(acc.clipped, sid, c.name + ' ' + c.why); if (!e.schemes.size) e.shot = await shot(page, size, scheme, sid, 'clipped'); e.schemes.add(scheme); }
        }
        if (r.taps) {
          acc.tapFull = Math.max(acc.tapFull, r.taps.full);
          for (const t of r.taps.fail) {
            let e = acc.taps.get(t.name);
            if (!e) { e = { name: t.name, w: t.w, h: t.h, clear: t.clear, states: new Set(), shot: await shot(page, size, scheme, sid, 'tap') }; acc.taps.set(t.name, e); }
            e.clear = Math.min(e.clear, t.clear); e.states.add(sid);
          }
          for (const t of r.taps.exception) acc.exception.set(t.name, t.w + ' x ' + t.h + ', ' + (t.clear >= 999 ? 'alone' : t.clear + ' px clear'));
          for (const t of r.taps.exempt) acc.exempt.set(t.name, t.why);
        }
      }
      try { await st.exit(); } catch (e) { crashes.push(size.id + ' ' + st.id + ': could not leave the state: ' + String(e.message).split('\n')[0]); break; }
    }
    await page.emulateMedia({ colorScheme: 'light' });
  }
  await ctx.close();
  return acc;
}

/* ---- group 5: what the design promises, on the page as it opens ---------------------------------------------------------------------- */
async function promises(page, size) {
  const m = await page.evaluate(() => {
    const q = s => document.querySelector(s), box = e => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width, h: r.height }; };
    const bar = q('.bar'), view = q('section.view'), panel = q('aside.panel'), canvas = q('#mvcanvas'), clock = q('.clock');
    const kids = [...bar.children].map(e => box(e));
    const list = q('[role=tablist]'), sum = q('#mvsummary'), mode = q('aside.panel > .mode');
    return {
      bar: box(bar), barRow: kids.every(k => k.t >= box(bar).t - 1 && k.b <= box(bar).b + 1),
      view: box(view), panel: box(panel), canvas: box(canvas), clock: box(clock), ih: innerHeight, sh: document.documentElement.scrollHeight,
      panelScrolls: getComputedStyle(panel).overflowY === 'auto',
      list: box(list), listFits: list.scrollWidth <= list.clientWidth + 1, listScrolls: getComputedStyle(list).overflowX === 'auto',
      sum: box(sum), mode: box(mode), modeFits: mode.scrollWidth <= mode.clientWidth + 1,
      headFirst: panel.firstElementChild === mode && mode.nextElementSibling === sum
    };
  });
  const wide = size.w >= WIDE;
  chk(5, size.id + ': the header is one row', m.bar.h <= HEADER_MAX && m.barRow, Math.round(m.bar.h) + ' px tall');
  chk(5, size.id + ': the mode (Simple or Full) and the plan at a glance head the panel, the mode in one row, over the orbit and the tab row, which fits the panel or scrolls in its own box',
      m.headFirst && m.modeFits && m.mode.b <= m.sum.t + 1 && m.sum.b <= m.list.t + 1 && (m.listFits || m.listScrolls),
      (m.listFits ? 'the tabs fit' : 'the tabs scroll in their row') + ', the mode to ' + Math.round(m.mode.b) + ', the summary to ' + Math.round(m.sum.b) + ', the tab row from ' + Math.round(m.list.t));
  chk(5, size.id + ': the view is no sliver (' + MIN_VIEW.w + ' x ' + MIN_VIEW.h + ' at least)', m.canvas.w >= MIN_VIEW.w && m.canvas.h >= MIN_VIEW.h, Math.round(m.canvas.w) + ' x ' + Math.round(m.canvas.h));
  if (wide) {
    chk(5, size.id + ': wide, the view and the panel share one screen side by side, the page itself does not scroll, and the panel is a box that scrolls on its own',
        m.panel.l >= m.view.r - 1 && m.view.b <= m.ih + 1 && m.panel.b <= m.ih + 1 && m.sh <= m.ih + 1 && m.panelScrolls,
        'view ' + Math.round(m.view.w) + ' x ' + Math.round(m.view.h) + ', panel from ' + Math.round(m.panel.l) + ' px; page ' + m.sh + ' px tall in ' + m.ih + (m.panelScrolls ? ', the panel scrolls' : ', the panel does not scroll'));
    /* a long tab (the Lagrange points, their table and its explanation open), the panel scrolled: the tab row stays at its top */
    const st = await page.evaluate(async () => {
      const t = [...document.querySelectorAll('[role=tab]')].find(x => x.textContent.trim() === 'Lagrange');
      t.click();
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      const d = document.querySelector('#mvlp details'); d.open = true;
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      const panel = document.querySelector('aside.panel'), list = document.querySelector('[role=tablist]');
      panel.scrollTop = panel.scrollHeight;
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      const out = { scrolled: panel.scrollTop, panelTop: panel.getBoundingClientRect().top, listTop: list.getBoundingClientRect().top };
      d.open = false; panel.scrollTop = 0;
      [...document.querySelectorAll('[role=tab]')].find(x => x.textContent.trim() === 'Burns').click();
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      return out;
    });
    chk(5, size.id + ': scrolled to the foot of a long tab, the panel keeps its tab row at its top', st.scrolled > 0 && Math.abs(st.listTop - st.panelTop) <= 1,
        'scrolled ' + Math.round(st.scrolled) + ' px, the tab row ' + Math.round(st.listTop - st.panelTop) + ' px from the panel\'s top');
    chk(5, size.id + ': the clock lies over the view\'s foot', Math.abs(m.clock.b - m.view.b) <= 1 && m.clock.t < m.canvas.b, 'clock ' + Math.round(m.clock.t) + '..' + Math.round(m.clock.b) + ', view to ' + Math.round(m.view.b));
  } else {
    chk(5, size.id + ': narrow, the panel is under the view, and the clock under the view, not over it', m.panel.t >= m.view.b - 1 && m.clock.t >= m.canvas.b - 1,
        'canvas to ' + Math.round(m.canvas.b) + ', clock from ' + Math.round(m.clock.t) + ', panel from ' + Math.round(m.panel.t));
    if (size.h >= HELD_MIN_H) {
      const h = await page.evaluate(async () => {
        const v = document.querySelector('section.view'), h0 = v.getBoundingClientRect().height;
        scrollTo(0, document.documentElement.scrollHeight);
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
        const b = v.getBoundingClientRect(), c = document.getElementById('mvcanvas').getBoundingClientRect(), y = scrollY;
        scrollTo(0, 0);
        return { y, top: b.top, h0, h: b.height, cw: c.width, ch: c.height };
      });
      chk(5, size.id + ': on a screen this tall the view stays at the top of it as the page scrolls, as large as before and no sliver',
          h.y >= 80 && Math.abs(h.top) <= 1 && Math.abs(h.h - h.h0) <= 1 && h.cw >= MIN_VIEW.w && h.ch >= MIN_VIEW.h,
          'scrolled ' + Math.round(h.y) + ' px: the view at ' + Math.round(h.top) + ', ' + Math.round(h.h) + ' px tall (' + Math.round(h.h0) + ' before), the canvas ' + Math.round(h.cw) + ' x ' + Math.round(h.ch));
    }
  }
}

/* ---- group 6: each sweep shown a violator, on this page ------------------------------------------------------------------------------- */
async function selfTests(browser, srv) {
  const size = SIZES.find(s => s.id === '390x844') || { id: '390x844', w: 390, h: 844, touch: true, phone: true };
  const { ctx, page } = await openPage(browser, srv, size);
  const ev = (fn, a) => page.evaluate(fn, a);
  {
    const b0 = await ev(m => window.__L.smallText(m, []).small.length, MIN_TEXT_PX);
    await ev(() => { const s = document.createElement('span'); s.id = '__tiny'; s.textContent = 'nine pixels'; s.style.cssText = 'font-size:9px'; document.querySelector('aside.panel').prepend(s); });
    const d = await ev(m => window.__L.smallText(m, []).small.map(x => x.name + ' ' + x.fs), MIN_TEXT_PX);
    await ev(() => document.getElementById('__tiny').remove());
    const a = await ev(m => window.__L.smallText(m, []).small.length, MIN_TEXT_PX);
    chk(6, 'the small-text sweep reports a 9 px label in the panel, and is clean again once it is removed', b0 === 0 && d.some(x => /__tiny/.test(x)) && a === 0, b0 + ' -> ' + d.length + ' -> ' + a);
  }
  {
    const b0 = await ev(() => window.__L.overflow());
    await ev(() => { const d = document.createElement('div'); d.id = '__wide'; d.textContent = 'wide'; d.style.cssText = 'width:' + (__L.vw + 240) + 'px;height:20px'; document.querySelector('aside.panel').appendChild(d); });
    const d = await ev(() => window.__L.overflow());
    await ev(() => document.getElementById('__wide').remove());
    const a = await ev(() => window.__L.overflow());
    chk(6, 'the sideways-scroll sweep reports a box wider than the screen, and is clean again once it is removed', b0.sw <= b0.iw && d.sw > d.iw && a.sw <= a.iw, b0.sw + ' -> ' + d.sw + ' -> ' + a.sw + ' px in a ' + a.iw + ' px window');
  }
  {
    const tap = { full: TAP_FULL, min: TAP_MIN, clear: TAP_CLEAR };
    const b0 = await ev(t => window.__L.taps(t).fail.length, tap);
    await ev(() => { const b = document.createElement('button'); b.id = '__small'; b.type = 'button'; b.textContent = 'x'; b.style.cssText = 'width:20px;height:20px;padding:0;min-height:0;min-width:0'; document.querySelector('aside.panel').prepend(b); });
    const d = await ev(t => window.__L.taps(t).fail.map(x => x.name), tap);
    await ev(() => document.getElementById('__small').remove());
    const a = await ev(t => window.__L.taps(t).fail.length, tap);
    chk(6, 'the tap-target sweep reports a 20 px button on the touch screen, and is clean again once it is removed', b0 === 0 && d.some(x => /__small/.test(x)) && a === 0, b0 + ' -> ' + d.length + ' -> ' + a);
  }
  {
    const base = await ev(() => ({ o: window.__L.overlaps(null).out.length, r: window.__L.sweepReach(null).bad.length }));
    await ev(() => {
      const mk = (id, top) => { const b = document.createElement('button'); b.id = id; b.type = 'button'; b.textContent = id; b.style.cssText = 'position:fixed;left:40px;top:' + top + 'px;width:120px;height:48px;z-index:' + (id === '__ov_over' ? 99999 : 99998); return b; };
      document.body.append(mk('__ov_under', 300), mk('__ov_over', 310));
    });
    const d = await ev(() => ({ o: window.__L.overlaps(null).out, r: window.__L.sweepReach(null).bad }));
    await ev(() => document.querySelectorAll('[id^=__ov_]').forEach(e => e.remove()));
    const a = await ev(() => ({ o: window.__L.overlaps(null).out.length, r: window.__L.sweepReach(null).bad.length }));
    chk(6, 'the overlap and reach sweeps report a button stacked over another, and are clean again once they are removed',
        d.o.some(x => /__ov_under/.test(x.a + x.b) && /__ov_over/.test(x.a + x.b)) && d.r.some(x => /__ov_under/.test(x.name) && /__ov_over/.test(x.by)) && a.o === base.o && a.r === base.r,
        'overlaps ' + base.o + ' -> ' + d.o.length + ' -> ' + a.o + ', covered ' + base.r + ' -> ' + d.r.length + ' -> ' + a.r);
  }
  await ctx.close();
}

function summarise(map) {
  const rows = [...map.values()];
  const list = rows.slice(0, 8).map(e => e.state + (e.schemes.size === 2 ? '' : '/' + [...e.schemes][0]) + ': ' + e.detail + (e.shot ? ' [' + e.shot + ']' : ''));
  if (rows.length > 8) list.push('...and ' + (rows.length - 8) + ' more');
  return list.join(' | ');
}
function tapSummary(map) {
  const rows = [...map.values()];
  const list = rows.slice(0, 12).map(e => e.name + ': ' + e.w + ' x ' + e.h + ' px, ' + (e.clear >= 999 ? 'alone' : e.clear > 0 ? e.clear + ' px clear' : 'flush') + ' [' + [...e.states].slice(0, 3).join(',') + ']' + (e.shot ? ' [' + e.shot + ']' : ''));
  if (rows.length > 12) list.push('...and ' + (rows.length - 12) + ' more');
  return map.size + ' control' + (map.size === 1 ? '' : 's') + ' under the rule: ' + list.join('; ');
}

(async () => {
  const t0 = Date.now();
  try { for (const f of fs.readdirSync(SCREENS)) if (/^mission-layout-.*\.png$/.test(f)) fs.unlinkSync(path.join(SCREENS, f)); } catch (e) { /* no folder yet */ }
  const srv = await H.up({ target: 'new' });
  const { chromium } = H.playwright({ testFlag: false });
  const browser = await chromium.launch({ args: H.GL_ARGS });
  for (const size of SIZES) {
    const ts = Date.now();
    try {
      const acc = await walkSize(browser, srv, size);
      if (want(1)) chk(1, size.id + ': no horizontal page scroll in any of ' + acc.states.length + ' states x 2 schemes (' + acc.states.join(', ') + ')', acc.overflow.size === 0, acc.overflow.size ? summarise(acc.overflow) : 'scrollWidth <= the window width throughout');
      if (want(2)) {
        chk(2, size.id + ': a tap at the centre of every control lands on it (page at its top and foot, and each control in the middle of the screen)', acc.reach.size === 0 && acc.controls >= 15,
            acc.reach.size ? summarise(acc.reach) : acc.controls + ' controls at most in one state' + (acc.controls < 15 ? ' - TOO FEW: the sweep is not seeing the page' : ''));
        chk(2, size.id + ': no two controls\' boxes overlap', acc.overlap.size === 0, acc.overlap.size ? summarise(acc.overlap) : 'none');
        chk(2, size.id + ': every popover is inside the viewport and its last control can be reached', acc.panels.size === 0, acc.panels.size ? summarise(acc.panels) : 'all inside');
      }
      if (want(3)) {
        chk(3, size.id + ': no visible text under ' + MIN_TEXT_PX + ' px', acc.small.size === 0 && acc.textSeen >= 40, acc.small.size ? summarise(acc.small) : acc.textSeen + ' text boxes at most in one state, none under ' + MIN_TEXT_PX + ' px' + (acc.textSeen < 40 ? ' - TOO FEW: the sweep is not seeing the page' : ''));
        chk(3, size.id + ': no text cut off by, or sticking out of, the box that is meant to hold it whole', acc.clipped.size === 0, acc.clipped.size ? summarise(acc.clipped) : 'none');
      }
      if (want(4) && size.touch) {
        chk(4, size.id + ': every control is 44 x 44 px, or at least 24 x 24 with 8 px clear of every other target', acc.taps.size === 0 && acc.tapFull > 0,
            acc.taps.size ? tapSummary(acc.taps) : acc.tapFull + ' controls are 44 x 44 or more; ' + acc.exception.size + ' rely on the exception; ' + acc.exempt.size + ' exempt');
        if (VERBOSE) for (const [k, v] of acc.exception) console.log('        ' + size.id + ' exception: ' + k + ' ' + v);
      }
    } catch (e) { crashes.push(size.id + ': ' + String(e.stack || e.message).split('\n').slice(0, 3).join(' / ')); }
    console.log('  .. ' + size.id + ' measured in ' + ((Date.now() - ts) / 1000).toFixed(1) + ' s');
  }
  if (want(6)) { try { await selfTests(browser, srv); } catch (e) { crashes.push('self-tests: ' + String(e.stack || e.message).split('\n').slice(0, 3).join(' / ')); } }
  await browser.close();
  await srv.close();
  for (const g of [1, 2, 3, 4, 5, 6]) {
    if (!want(g) || !OUT[g].length) continue;
    console.log('\n== ' + g + '. ' + GROUPS[g] + ' ==');
    for (const r of OUT[g]) console.log('  ' + (r.ok ? 'PASS' : 'FAIL') + '  ' + r.name + (r.detail !== '' ? '   ' + r.detail : ''));
  }
  if (crashes.length) { console.log('\nCOULD NOT MEASURE:'); for (const c of crashes) console.log('  FAIL  ' + c); }
  console.log('\npage errors: ' + (pageErrors.length ? pageErrors.slice(0, 6).join(' | ') : 'none'));
  const ok = fails === 0 && crashes.length === 0 && pageErrors.length === 0;
  console.log((passes + fails) + ' checks, ' + passes + ' passed, ' + (shots ? shots + ' picture(s) in verification/screens/mission-layout-*.png, ' : '') + 'in ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s');
  if (ok && !ONLY && !SIZES_ONLY) console.log('ALL CHECKS PASS');
  else if (ok) console.log('(a subset: the full run is the one that ends ALL CHECKS PASS)');
  else console.log((fails + crashes.length) + ' CHECK(S) FAILED' + (pageErrors.length ? '   PAGE ERRORS: ' + pageErrors.length : ''));
  process.exit(ok ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
