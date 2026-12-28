/*
 * verify-layout.js - the rebuilt console's layout, at the sizes it is read at, in light and dark.
 *
 * The old suite (`git show legacy-earth-console:verification/suites/verify-layout.js`; it passed 60 checks on the old page) is a list of defects that shipped on the old page, each a check that drives
 * that page's DOM. The rebuilt page has a different DOM and a different design (CHANGES-FROM-LEGACY.md L1-L43: one-row header from 1100 px, a
 * Globe | Map stage, the answer rail as a side column / a panel / a bottom sheet with a peek, the transport docked at the bottom, the planner as a
 * drawer / a panel / a sheet, Layers / Camera / Trail as small controls, the AR opener in the row of tabs), so this one asks generic questions of
 * whatever is on screen and then the few things this design promises. Each check says which defect it would catch.
 *
 * Twelve sizes: 1440x900, 1280x720 (laptops), 1100x800 (the one-row header's narrowest), 1099x800 (the panel presentation's widest), 1024x650,
 * 768x1024 (a tablet), 390x844 and 844x390 (a phone upright and sideways), 915x412 and 932x430 (the largest phones sideways: wider than 900 px),
 * 360x640 and 320x568 (the smallest). From the tablet down the context has a touch screen as its primary pointer, so (pointer: coarse) is true there.
 * Each size is visited once, in these states, and every sweep runs in each of them, in light and in dark:
 *   default . the Layers panel . the spacecraft picker (and on a query whose rows are marked "decayed now") . the observer form . the window
 *   popover . the Map tab . the answer rail (its three tabs,
 *   the pass list's filter open, and folded, where it folds, and the transponder calculator open on QO-100, L63) . FO-29 with the Professor's
 *   group that holds "Go to Orbital decay" open (L64) . the orbit planner (a drawer, a sheet or a panel, by width)
 *   and, on a second page whose storage holds a comparison left open (seeded in that page alone), the decay comparison with nine rows,
 *   its search open, and its chart's view changed and zoomed with the reading shown
 *
 *   1  The page does not scroll sideways (documentElement.scrollWidth <= the window's width, as the context was given it: in a mobile context innerWidth
 *      itself grows with a wide page), in every state.
 *      Shipped on the old page: a 915 px phone got the desktop's layout; a clock line wider than a 360 px phone made the page wider than the screen.
 *   2  Reach, overlap, panels. A tap at the centre of every control lands on it (elementFromPoint), with the page at its top, with the stage's
 *      foot at the foot of the screen, with the stage's top at the top, and at the foot of the page, and again for each control brought to the
 *      middle of the screen; no two controls' boxes overlap; every popover and panel is inside the viewport and its last control can be reached.
 *      Shipped: the old transport bar sat on the camera and trail buttons; the open layers panel ran under the transport; the viewport clipped the
 *      panel's last switches out of reach. A control covered ON PURPOSE (by an open popover, by the expanded answer sheet, by the planner's sheet)
 *      is not a defect; one covered by anything else is.
 *   3  Text. No visible text under MIN_TEXT_PX (12: the type scale's floor), except the named cases below; no text cut off or sticking out of the
 *      box that is meant to hold it whole (content wider than an element that clips, with no ellipsis declared; text outside its own box).
 *      Shipped: 9 to 10.5 px data text; a long name and a long place name pushing neighbours out of their rows.
 *   4  Tap targets, on the touch sizes. Every control is 44 x 44 CSS px, or at least 24 x 24 with 8 px clear of every other target. That is the
 *      plan's number (44, section 3) with the exception the brief gave it; WCAG 2.2 SC 2.5.8 itself asks only 24 px, and tokens.css sets --tap to 40,
 *      so a row of 40 px buttons with no gap between them is under this rule and over WCAG's. The exemptions are the criterion's own: a link inside a
 *      sentence, and a range slider the page does not restyle. The controls that rely on the 24 px + 8 px exception are listed, with their clearance.
 *   5  What the design promises: the header is one row of fixed height from 1100 px and the identity line is whole (the age chip, also under
 *      ?tle=embedded, with the longest names in the catalogue, and the watchlist's star beside the name, on its row, or on a phone after
 *      the age chip); under 720 px the header's name wraps and never widens the page; the globe and the
 *      map are never slivers (200 x 150 for the globe, 200 x 100 for the 2:1 map); the answer rail is a column / a panel / a sheet and its peek says whether it is open; the AR opener
 *      exists on touch and only there; from 1100 px the globe fills the stage down to the transport and the map what its key and readouts leave
 *      of it, at a tall monitor's height too, with a long key and in a window taller than wide, and so beside the planner's drawer (L113); the Source tab does not widen its rail; with the planner open at 901 px and wider the rail is gone and the
 *      planner is inside the viewport; the skip links exist and are on screen when focused; the report's sub-navigation is sticky and does not
 *      cover the heading of a section it jumps to; the Moon links are in the report's navigation and the footer.
 *   6  Self-tests. A sweep that cannot see a violator is not a check, so each is shown one: a 9 px label, a 20 px button on the touch screen, a
 *      button stacked over another, a box wider than the screen, text cut off by its box, a popover hanging off the screen. The sweep reports it,
 *      the violator is removed, and the sweep is clean again.
 *
 * The measuring code is in lib/layout-probe.js (it runs in the page). The page is the production build served over http, loaded the way a visitor
 * gets it (no test flag), with the clock fixed so that the pass lists, and with them the layout, are the same every run.
 *
 *   npm run build && node verification/suites/verify-layout.js [--only 1,3] [--sizes 390x844,1440x900] [--verbose]
 *   GT_TARGET unset means the rebuilt page; GT_TARGET=legacy is refused: the old page's own suite is at the tag
 *   legacy-earth-console (see above). A failing sweep leaves a picture of the page where it failed in verification/screens/layout-*.png
 *   (the folder is not in git); the run deletes the last run's pictures first.
 *   --only runs just those groups (a subset never prints ALL CHECKS PASS).
 */
'use strict';
const fs = require('fs');
const path = require('path');
const H = require('../lib/harness');
const probe = require('../lib/layout-probe');
const CMP = require('../lib/decay-compare-seed');

if (!process.env.GT_TARGET && !process.env.GT_URL) process.env.GT_TARGET = 'new';
if (!process.env.GT_URL && H.targetName() !== 'new') {
  console.error('verify-layout checks the rebuilt page: run it with GT_TARGET=new (GT_DIST=<build folder>, or dist/). The old page has its own suite, at the tag legacy-earth-console.');
  process.exit(2);
}

const argv = process.argv.slice(2);
const argOf = k => { const i = argv.indexOf(k); return i >= 0 ? (argv[i + 1] || '') : null; };
const ONLY = argOf('--only') !== null ? new Set(argOf('--only').split(',').filter(Boolean)) : null;
const SIZES_ONLY = argOf('--sizes') !== null ? new Set(argOf('--sizes').split(',').filter(Boolean)) : null;
const VERBOSE = argv.includes('--verbose');
const want = g => !ONLY || ONLY.has(String(g));

/* ---- the numbers this suite holds the page to ---------------------------------------------------------------------------------------- */
const MIN_TEXT_PX = 12;               // the type scale's floor (tokens.css --fs-0): nothing below it
const TAP_FULL = 44, TAP_MIN = 24, TAP_CLEAR = 8;   // a target is 44 x 44, or >= 24 x 24 with 8 px clear of every other target
const MIN_STAGE = { w: 200, h: 150 }; // the globe, where shown
const MIN_MAP = { w: 200, h: 100 };   // the map: a 2:1 plate carree, so a 296 px column (a 320 px phone) makes it 148 px tall; what matters is that it is not a sliver
const SHEET_MAX = 719, PANEL_MAX = 1099;            // the answer rail is a sheet up to 719 px, a panel up to 1099, a column from 1100
const NOW = new Date('2026-10-05T12:00:00Z');
const MAX_SHOTS = 80;
const SCREENS = path.join(__dirname, '..', 'screens');

/* Text that may be under MIN_TEXT_PX, each with the reason a reviewer would accept. Empty means: nothing is exempt. */
const MIN_TEXT_EXCEPT = [];
/* Elements that may hold more than their box shows: [selector, why]. */
const CLIP_EXCEPT = [];

const SIZES = [
  { id: '1440x900', w: 1440, h: 900 }, { id: '1280x720', w: 1280, h: 720 }, { id: '1100x800', w: 1100, h: 800 },
  { id: '1099x800', w: 1099, h: 800 }, { id: '1024x650', w: 1024, h: 650 },
  { id: '768x1024', w: 768, h: 1024, touch: true },
  { id: '390x844', w: 390, h: 844, touch: true, phone: true }, { id: '844x390', w: 844, h: 390, touch: true, phone: true },
  { id: '915x412', w: 915, h: 412, touch: true, phone: true }, { id: '932x430', w: 932, h: 430, touch: true, phone: true },
  { id: '360x640', w: 360, h: 640, touch: true, phone: true }, { id: '320x568', w: 320, h: 568, touch: true, phone: true }
].filter(s => !SIZES_ONLY || SIZES_ONLY.has(s.id));
const railMode = s => (s.w > PANEL_MAX ? 'side' : s.w > SHEET_MAX ? 'panel' : 'sheet');
const plannerMode = s => (s.w >= 901 ? (s.h >= 561 ? 'drawer' : 'sheet') : 'flow');
const SCHEMES = ['light', 'dark'];

/* ---- results ------------------------------------------------------------------------------------------------------------------------- */
const GROUPS = { 1: 'The page does not scroll sideways', 2: 'Reach, overlap and panels', 3: 'Text', 4: 'Tap targets (touch screens)', 5: 'What the design promises', 6: 'Self-tests: the sweeps can see a violator' };
const OUT = { 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] };
let fails = 0, passes = 0;
const pageErrors = [];
function chk(g, name, ok, detail, notes) {
  if (ok) passes++; else fails++;
  OUT[g].push({ ok, name, detail: detail === undefined ? '' : String(detail), notes: notes || [] });
}
const crashes = [];

/* ---- helpers ------------------------------------------------------------------------------------------------------------------------- */
const TIMES = {};   // where the run's time goes, printed with --verbose
const timed = async (k, fn) => { const t = Date.now(); try { return await fn(); } finally { TIMES[k] = (TIMES[k] || 0) + Date.now() - t; } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const raf2 = page => page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
/* The globe's queue of frames drawn out. A change of spacecraft swings the camera for two or three seconds, and the software renderer falls
   behind it with the page's own thread idle, so the next press waits behind frames already asked for (2 to 8 s of them), and a step with a
   limit of its own (4 s for the scheme, once) could end first. Caught up is ten pairs of frames running, each within 100 ms. */
const caughtUp = async page => { for (let n = 0, end = Date.now() + 20000; n < 10 && Date.now() < end;) { const t = Date.now(); await raf2(page); n = Date.now() - t < 100 ? n + 1 : 0; } };
const waitFor = (page, fn, arg, ms) => page.waitForFunction(fn, arg === undefined ? null : arg, { timeout: ms || 15000 });
let shots = 0;
const shotAt = new Map();      // one picture per size, state and scroll position: the second kind of failure there points at the first one's
async function shot(page, size, scheme, state, kind, y) {
  const key = [size.id, state, y || 0].join('|');
  if (shotAt.has(key)) return shotAt.get(key);
  if (shots >= MAX_SHOTS) return '';
  try {
    fs.mkdirSync(SCREENS, { recursive: true });
    const file = path.join(SCREENS, ['layout', size.id, scheme, state, kind].concat(y ? ['y' + y] : []).join('-').replace(/[^A-Za-z0-9._-]/g, '_') + '.png');
    await page.evaluate(yy => scrollTo(0, yy || 0), y || 0);
    await raf2(page);
    await page.screenshot({ path: file });
    await page.evaluate(() => scrollTo(0, 0));
    shots++;
    shotAt.set(key, path.relative(process.cwd(), file));
    return shotAt.get(key);
  } catch (e) { return ''; }
}

function ctxOptions(size) {
  return { viewport: { width: size.w, height: size.h }, hasTouch: !!size.touch, isMobile: !!size.phone, deviceScaleFactor: 1, colorScheme: 'light' };
}
const urlWith = (srv, q) => srv.page + (q || '');

/* Open the page as a visitor gets it and wait until it has an answer, its report, its fonts and its globe; stop the clock so nothing moves. */
async function openPage(browser, srv, size, query, o) {
  o = o || {};
  const ctx = await browser.newContext(ctxOptions(size));
  await ctx.addInitScript(probe.install);
  if (o.noGL) await ctx.addInitScript(() => {
    const g = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (t, ...r) { return /webgl/i.test(t) ? null : g.call(this, t, ...r); };
  });
  if (!o.realClock) await ctx.clock.install({ time: NOW });
  const page = await ctx.newPage();
  if (o.seed) await page.addInitScript(CMP.seedStorage, o.seed);   // this page's storage only (lib/decay-compare-seed.js)
  page.on('pageerror', e => pageErrors.push('[' + size.id + (query || '') + '] ' + e.message));
  await page.goto(urlWith(srv, query), { waitUntil: 'load' });
  await page.evaluate(([w, h]) => window.__L.setWindow(w, h), [size.w, size.h]);
  await page.waitForSelector(o.ready || '#totalbig', { state: 'attached', timeout: 30000 });
  if (!o.light) await page.waitForSelector('#sec-terms', { state: 'attached', timeout: 30000 });   // the report is a chunk of its own
  await page.evaluate(() => document.fonts.ready);
  if (!o.light) await page.evaluate(() => { const b = document.getElementById('tpplay'); if (b && b.getAttribute('aria-label') === 'Pause') b.click(); });
  if (!o.light && !o.noGL) await waitFor(page, () => { const n = document.getElementById('o3name'); return !!n && n.textContent !== '—' && n.style.display === 'block'; }, undefined, 15000).catch(() => {});
  await page.waitForTimeout(o.light ? 150 : 500);
  return { ctx, page };
}

/* ---- the states a size is visited in ------------------------------------------------------------------------------------------------- */
const POP = l => '[role=dialog][aria-label="' + l + '"]';
function statesFor(page, size, assertPlanner) {
  const rm = railMode(size), pm = plannerMode(size);
  const hidden = sel => waitFor(page, s => { const e = document.querySelector(s); return !e || !e.checkVisibility() || e.hidden; }, sel, 6000);
  const shownSel = sel => waitFor(page, s => { const e = document.querySelector(s); return !!e && e.checkVisibility() && e.getBoundingClientRect().height > 0; }, sel, 8000);
  const esc = async sel => { await page.keyboard.press('Escape'); await hidden(sel); };
  const peekOpen = () => page.evaluate(() => { const p = document.querySelector('.rail .peek'); return !p || p.getAttribute('aria-expanded') === 'true'; });
  const peekTo = async want => {
    if (rm === 'side') return;
    if ((await peekOpen()) !== want) { await page.click('.rail .peek'); await page.waitForTimeout(150); }
  };
  const railTab = async label => {
    await peekTo(true);
    const t = await page.$('.rail [role=tab]:has-text("' + label + '")');
    if (t && (await t.getAttribute('aria-selected')) !== 'true') { await t.click(); await page.waitForTimeout(150); }
  };
  const S = [];
  S.push({ id: 'default', overlay: null, enter: async () => {}, exit: async () => {} });
  S.push({ id: 'layers', overlay: POP('Scene layers'), enter: async () => { await page.click('#layerstoggle'); await shownSel('#layersMenu'); await raf2(page); }, exit: () => esc('#layersMenu') });
  S.push({ id: 'picker', overlay: POP('Choose a spacecraft'), enter: async () => { await page.click('button.title'); await shownSel('#satsearch'); await raf2(page); }, exit: () => esc('#satsearch') });
  /* ...on a query whose rows include some SGP4 has down at NOW, marked "decayed now" beside their numbers, with the line under the list that
     says what the mark is (CHANGES-FROM-LEGACY.md, L59): the mark is worked out in a chunk of its own when the list first opens.
     "jilin-01 gaofen 3" lists six rows, three of them marked at NOW (JILIN-01 GAOFEN 3D 27, 3D 28 and 3G: long names beside the mark). */
  S.push({ id: 'picker-decayed', overlay: POP('Choose a spacecraft'), enter: async () => {
    await page.click('button.title'); await shownSel('#satsearch');
    await page.fill('#satsearch', 'jilin-01 gaofen 3'); await shownSel('#satdecayed'); await raf2(page);
  }, exit: () => esc('#satsearch') });
  /* ...on a query only an other name matches (CHANGES-FROM-LEGACY.md, L61), the longest line of the kind beside a long name: "heo-09" lists
     IRIDE-MS2-HEO-9, "matches HEO-09 (a.k.a Ornella Vanono)" (the table is a chunk of its own, asked for at the first query) */
  S.push({ id: 'picker-alias', overlay: POP('Choose a spacecraft'), enter: async () => {
    await page.click('button.title'); await shownSel('#satsearch');
    await page.fill('#satsearch', 'heo-09'); await shownSel('#satlist .al'); await raf2(page);
  }, exit: () => esc('#satsearch') });
  S.push({ id: 'observer', overlay: POP('Observer'), enter: async () => {
    await page.click('#siteopen'); await shownSel('#s-search');
    await page.evaluate(() => { const m = document.getElementById('s-manual'); if (m) m.open = true; });   // the coordinate fields: the form at its tallest
    /* ...with the site's grid square at its head and a four-character square in the list, with the button to the place search under it
       (CHANGES-FROM-LEGACY.md, L51): typed and found on the page, no request. The field gives up the focus, so that Escape closes the form
       (in the field, with the list open, Escape closes the list and stops there). */
    await page.fill('#s-search', 'OK03'); await page.press('#s-search', 'Enter');
    await shownSel('#s-gridplaces'); await shownSel('#s-grid');
    await page.evaluate(() => document.activeElement && document.activeElement.blur());
    await raf2(page);
  }, exit: () => esc('#s-search') });
  S.push({ id: 'window', overlay: POP('Analysis window'), enter: async () => { await page.click('#winOpen'); await shownSel('#winStartIn'); await raf2(page); }, exit: () => esc('#winStartIn') });
  S.push({ id: 'map', overlay: null, enter: async () => { await page.click('[role=tab]:has-text("Map")'); await shownSel('#map'); await page.waitForTimeout(300); },
    exit: async () => { await page.click('[role=tab]:has-text("Globe")'); await shownSel('#globe'); await page.waitForTimeout(200); } });
  /* the answer rail: on a phone it is the sheet along the bottom, shut until its peek is pressed; elsewhere it is open, and a panel (720-1099) folds */
  const ov = rm === 'sheet' ? '.rail.sheet' : null;
  for (const [id, tab] of [['rail-passes', 'Passes'], ['rail-orbit', 'Orbit'], ['rail-source', 'Source']]) {
    S.push({ id, overlay: ov, enter: () => railTab(tab), exit: async () => {} });
  }
  S[S.length - 1].exit = async () => { await railTab('Passes'); await peekTo(rm !== 'sheet'); };
  /* the pass list's filter, open (CHANGES-FROM-LEGACY.md, L56): a popover in the rail, whose panel is a chunk of its own asked for at the first
     press; on a phone it opens inside the sheet, over the sheet's own rows, so both are overlays there. Escape shuts it and leaves the sheet open. */
  const pf = POP('Filter the pass list');
  S.push({ id: 'rail-filter', overlay: rm === 'sheet' ? ['.rail.sheet', pf] : pf,
    enter: async () => { await railTab('Passes'); await page.click('#passfilterbtn'); await shownSel('#passfilter'); await raf2(page); },
    exit: async () => { await esc('#passfilter'); await peekTo(rm !== 'sheet'); } });
  if (rm === 'panel') S.push({ id: 'rail-folded', overlay: null, enter: () => peekTo(false), exit: () => peekTo(true) });
  /* the transponder calculator, open (CHANGES-FROM-LEGACY.md, L63): "Uplink and transponders", the disclosure that ends the live line in the
     Passes tab, whose panel is a chunk of its own mounted at the first opening, on QO-100 (ES'HAIL 2), the panel at its tallest (a linear
     passband: the record list, whose options are the longest of the table, the three-way hold, the dial, the nudges, the figures, the offset
     and its hint). Picked through the picker by its number; the default spacecraft is picked again on the way out. (FO-29 was passed
     over because its report opens the Professor's group with "Go to Orbital decay" in it, a link then 15 px tall; it has a full target
     under a finger now and a state of its own below, prof-decay, L64.) The press on the summary
     scrolls the rail to it; the rail is put back at its top, as the other states leave it, so that the pass list's sticky day header is
     not left over rows scrolled under it. */
  const pickNo = async (n, name) => {
    await page.click('button.title'); await shownSel('#satsearch');
    await page.fill('#satsearch', n); await page.press('#satsearch', 'Enter');
    await waitFor(page, nm => (document.getElementById('satname') || {}).textContent === nm, name, 15000);
    await page.waitForTimeout(300);
    await caughtUp(page);
  };
  S.push({ id: 'rail-xpdr', overlay: ov,
    enter: async () => {
      await pickNo('43700', "ES'HAIL 2");
      await railTab('Passes');
      await page.click('#xpdr summary'); await shownSel('#xpdrsel');
      await page.evaluate(() => { for (let e = document.getElementById('xpdr'); e && e !== document.body; e = e.parentElement) if (e.scrollTop) e.scrollTop = 0; });
      await raf2(page);
    },
    exit: async () => {
      await page.click('#xpdr summary'); await hidden('#xpdrsel');
      await peekTo(false);
      await pickNo('67683', 'KNACKSAT-2');
      await peekTo(rm !== 'sheet');
    } });
  /* FO-29 (JAS 2, 24278) with the Professor's group that holds life.tracked open (CHANGES-FROM-LEGACY.md, L64): the read-only note's
     "Go to Orbital decay", whose link is not in a sentence ("Go to" is two short words), so the tap sweep holds it to 44 px. The group
     opens by itself for FO-29, AO-7 and RS-44 and stays shut for the default, so the default state never sees the link; it is opened
     here as well (the property, not a press, so the group is left untouched and shuts again for the default on the way out), and the
     state is not entered until the link is drawn: the Professor is built in an idle callback after the spacecraft loads. */
  S.push({ id: 'prof-decay', overlay: null,
    enter: async () => {
      await pickNo('24278', 'JAS 2');
      const link = '#sec-prof li[data-id="life.tracked"] a[href="#sec-life"]';
      await waitFor(page, s => !!document.querySelector(s), link, 15000);
      await page.evaluate(s => { document.querySelector(s).closest('details').open = true; }, link);
      await shownSel(link); await raf2(page);
    },
    exit: async () => { await pickNo('67683', 'KNACKSAT-2'); } });
  S.push({ id: 'planner-' + pm, overlay: pm === 'sheet' ? '#planner' : null,
    enter: async () => {
      await page.click('#planopen');
      await waitFor(page, () => { const p = document.getElementById('planner'); return !!p && !p.hidden && p.getBoundingClientRect().height > 0; }, undefined, 25000);
      await page.waitForTimeout(400);
      if (assertPlanner) await plannerAssert(page, size);
    },
    exit: async () => { await page.click('#pl-close'); await hidden('#planner'); await page.waitForTimeout(200); } });
  return S;
}

/* The decay comparison (CHANGES-FROM-LEGACY.md, L66), on a second page of its own: the panel as a reader who has used it finds it on coming
   back, its record (open) and the histories it drew written into THAT page's storage before its code runs (lib/decay-compare-seed.js; never
   the context's or the first page's, whose states would all have it), so it opens from the cache as the section comes near, with no request:
   the selected spacecraft and four more in colour (the catalogue's longest name among them), two grey (one with a mark in its name), one
   waiting with its Fetch, one too high to draw, its reason beside it, the fold opened to show it; then its search, on a query whose rows
   carry the marks "in the comparison" and "decayed now" beside long names, with the line under the list that says what the second is;
   then the chart's view (L67) changed and zoomed, with the reading shown; then Show at the RAAN offset (L68), a row cached before it saying so. */
function compareStates(page) {
  const hidden = sel => waitFor(page, s => { const e = document.querySelector(s); return !e || !e.checkVisibility() || e.hidden; }, sel, 6000);
  const shownSel = sel => waitFor(page, s => { const e = document.querySelector(s); return !!e && e.checkVisibility() && e.getBoundingClientRect().height > 0; }, sel, 8000);
  return [
    { id: 'decay-compare', overlay: null, enter: async () => {
      await page.evaluate(() => document.getElementById('cmpopen').scrollIntoView({ block: 'center' }));
      await waitFor(page, () => {
        const r = document.getElementById('cmprows'), cv = document.getElementById('cmpcv');
        return !!r && r.children.length === 8 && !/Reading|Queued|Fetching/.test(r.innerText) && !!cv && !cv.hidden && !!document.getElementById('cmpmore');
      }, undefined, 20000);
      await page.click('#cmpmore');
      await waitFor(page, n => document.getElementById('cmprows').children.length === n, CMP.SEED_ROWS, 4000);
      await raf2(page);
    }, exit: async () => {} },
    { id: 'decay-compare-add', overlay: POP('Add a spacecraft to compare'), enter: async () => {
      await page.click('#cmpadd'); await shownSel('#cmpsearch');
      await page.fill('#cmpsearch', 'jilin-01 gaofen 3'); await shownSel('#cmpdecayed'); await raf2(page);
    }, exit: async () => { await page.keyboard.press('Escape'); await hidden('#cmpsearch'); } },
    /* ...and its chart's view changed (L67): Mean perigee altitude over 30 d, zoomed in from the reading slider (plus), so Reset zoom is
       beside the caption ("· zoomed in"), the note is under the key, and the slider's reading is held at the top of the plot over the
       canvas, with a dot on each line; the theme's redraw shows it again while the slider has the focus. Escape puts the reading away. */
    { id: 'decay-compare-view', overlay: null, enter: async () => {
      await page.selectOption('#cmpparam', 'hp');
      await page.click('#cmpr-30d');
      await page.focus('#cmpscrub');
      await page.keyboard.press('=');
      await shownSel('#cmpreset'); await shownSel('#cmptip'); await raf2(page);
    }, exit: async () => { await page.keyboard.press('Escape'); await hidden('#cmptip'); } },
    /* ...and the plane (L68): Show at the RAAN offset from the selected spacecraft over Auto (the zoom gone with the press), FLOCK 4G 24's
       row saying its cached history has no RAAN (the seed's one history cached before L68) beside its figures, and the note under the
       key saying what the offset is and when such a history will have it */
    { id: 'decay-compare-plane', overlay: null, enter: async () => {
      await page.click('#cmpr-auto');
      await page.selectOption('#cmpparam', 'raan');
      await shownSel('#cmpold-' + CMP.OLD_CACHE); await shownSel('#cmpnote'); await raf2(page);
    }, exit: async () => {} }
  ];
}

/* ---- one size: the walk through the states, every sweep in each ---------------------------------------------------------------------- */
async function walkSize(browser, srv, size, o) {
  const t0 = Date.now();
  const { ctx, page } = await timed('open page', () => openPage(browser, srv, size));
  const acc = { overflow: new Map(), reach: new Map(), each: new Map(), overlap: new Map(), panels: new Map(), small: new Map(), clipped: new Map(), taps: new Map(), exception: new Map(), exempt: new Map(),
                states: [], controls: 0, textSeen: 0, tapFull: 0, coarse: null, shots: [] };
  const pre = await page.evaluate(() => ({ iw: innerWidth, ih: innerHeight, sw: document.documentElement.scrollWidth, coarse: matchMedia('(pointer: coarse)').matches, theme: document.documentElement.dataset.theme, probe: typeof window.__L }));
  acc.coarse = pre.coarse;
  chk([1, 2, 3, 4, 5].find(want), size.id + ': the context is the size asked for (inner window, and a coarse primary pointer exactly on the touch sizes)',
      (pre.iw === size.w || pre.sw > pre.iw) && (pre.ih === size.h || pre.sw > pre.iw) && pre.coarse === !!size.touch && pre.probe === 'object', JSON.stringify(pre));
  const note = (m, key, detail) => { const k = key + ' :: ' + detail; const e = m.get(k) || { state: key, detail, schemes: new Set() }; m.set(k, e); return e; };

  /* every state on one page, each in light and dark, every sweep in each; the page is left in light */
  const sweep = async (page, states) => {
    let flip = false, cur = 'light';
    for (const st of states) {
      try { await timed('enter state', () => st.enter()); } catch (e) { crashes.push(size.id + ' ' + st.id + ': could not enter the state: ' + String(e.message).split('\n')[0]); try { await st.exit(); } catch (_) {} continue; }
      acc.states.push(st.id);
      for (const scheme of (flip = !flip) ? SCHEMES : SCHEMES.slice().reverse()) {   // the other way round each state: half the switches
        if (cur !== scheme) await timed('switch scheme', async () => {
          await page.emulateMedia({ colorScheme: scheme });
          await waitFor(page, t => document.documentElement.dataset.theme === t, scheme, 20000).catch(() => {});
          await raf2(page);
          cur = scheme;
        });
        const theme = await page.evaluate(() => document.documentElement.dataset.theme);
        if (theme !== scheme) { crashes.push(size.id + ' ' + st.id + ': the page did not take the ' + scheme + ' scheme (data-theme=' + theme + ')'); continue; }
        const r = await timed('sweeps', () => page.evaluate(a => {
          const L = window.__L, o = {};
          scrollTo(0, 0);
          o.overflow = L.overflow();
          if (a.g2) { o.reach = L.sweepReach(a.overlay); o.each = L.sweepEach(a.overlay); o.overlaps = L.overlaps(a.overlay); o.panels = L.panels(); }
          if (a.g3) { o.small = L.smallText(a.min, a.minExcept); o.clipped = L.clippedText(a.clipExcept); }
          if (a.g4 && L.coarse()) o.taps = L.taps(a.tap);
          scrollTo(0, 0);
          return o;
        }, { overlay: st.overlay, g2: want(2), g3: want(3), g4: want(4) && size.touch, min: MIN_TEXT_PX, minExcept: MIN_TEXT_EXCEPT, clipExcept: CLIP_EXCEPT, tap: { full: TAP_FULL, min: TAP_MIN, clear: TAP_CLEAR } }));

        const sid = st.id;
        if (r.overflow.sw > r.overflow.iw || r.overflow.bsw > r.overflow.iw) {
          const d = 'page ' + r.overflow.sw + ' px wide in a ' + r.overflow.iw + ' px window' + (r.overflow.wide.length ? ' (' + r.overflow.wide.join('; ') + ')' : '');
          const e = note(acc.overflow, sid, d); if (!e.schemes.size) e.shot = await shot(page, size, scheme, sid, 'overflow', 0); e.schemes.add(scheme);
        }
        if (r.reach) {
          acc.controls = Math.max(acc.controls, r.reach.n);
          for (const b of r.reach.bad) {
            const d = b.name + ' is covered by ' + b.by + ' (page at ' + b.pos + ', scrollY ' + b.scrollY + ')';
            const e = note(acc.reach, sid, d); if (!e.schemes.size) e.shot = await shot(page, size, scheme, sid, 'covered', b.scrollY); e.schemes.add(scheme);
          }
          for (const b of r.each.bad) {
            const d = b.name + ' is covered by ' + b.by + ' (scrolled to the middle of the screen)';
            const e = note(acc.each, sid, d); if (!e.schemes.size) e.shot = ''; e.schemes.add(scheme);
          }
          for (const o of r.overlaps.out) {
            const d = o.a + ' overlaps ' + o.b + ' by ' + o.w + ' x ' + o.h + ' px';
            const e = note(acc.overlap, sid, d); if (!e.schemes.size) e.shot = await shot(page, size, scheme, sid, 'overlap', 0); e.schemes.add(scheme);
          }
          for (const p of r.panels) {
            if (!p.inside) { const d = p.name + ' spans ' + p.left + '..' + p.right + ' in a ' + p.iw + ' px window'; const e = note(acc.panels, sid, d); if (!e.schemes.size) e.shot = await shot(page, size, scheme, sid, 'panel', 0); e.schemes.add(scheme); }
            if (!p.footOk) { const d = p.name + ': its last control, ' + p.foot + ', cannot be reached (covered by ' + p.footBy + ')'; const e = note(acc.panels, sid, d); if (!e.schemes.size) e.shot = await shot(page, size, scheme, sid, 'panelfoot', 0); e.schemes.add(scheme); }
          }
        }
        if (r.small) {
          acc.textSeen = Math.max(acc.textSeen, r.small.seen);
          for (const s of r.small.small) { const d = s.fs + ' px "' + s.text + '" (' + s.name + ')'; const e = note(acc.small, sid, d); if (!e.schemes.size) e.shot = await shot(page, size, scheme, sid, 'smalltext', 0); e.schemes.add(scheme); }
          for (const c of r.clipped) { const d = c.name + ' ' + c.why; const e = note(acc.clipped, sid, d); if (!e.schemes.size) e.shot = await shot(page, size, scheme, sid, 'clipped', 0); e.schemes.add(scheme); }
        }
        if (r.taps) {
          acc.tapFull = Math.max(acc.tapFull, r.taps.full);
          for (const t of r.taps.fail) {
            let e = acc.taps.get(t.name);
            if (!e) { e = { name: t.name, w: t.w, h: t.h, clear: t.clear, states: new Set(), shot: '' }; acc.taps.set(t.name, e); e.shot = await shot(page, size, scheme, sid, 'tap', 0); }
            e.clear = Math.min(e.clear, t.clear); e.states.add(sid);
          }
          for (const t of r.taps.exception) acc.exception.set(t.name, t.w + ' x ' + t.h + ', ' + (t.clear >= 999 ? 'alone' : t.clear + ' px clear'));
          for (const t of r.taps.exempt) acc.exempt.set(t.name, t.why);
        }
      }
      try { await timed('leave state', () => st.exit()); } catch (e) { crashes.push(size.id + ' ' + st.id + ': could not leave the state: ' + String(e.message).split('\n')[0]); break; }
    }
    await page.emulateMedia({ colorScheme: 'light' });
  };
  await sweep(page, o.sweeps ? statesFor(page, size, o.structure) : []);
  if (o.structure) {
    await caughtUp(page);
    const step = async (what, fn) => { try { await fn(); } catch (e) { crashes.push(size.id + ': ' + what + ': ' + String(e.message).split('\n')[0]); } };
    await step('structure', () => timed('structure', () => structureChecks(page, size)));
    if (!o.sweeps) await step('the planner', () => timed('planner check', () => plannerChecks(page, size)));
    await step('the Source tab', async () => {
      const src = await sourceTab(page, size);
      chk(5, size.id + ': the Source tab does not widen the rail or the page (the two 69-character raw lines fit, or scroll in their own box)', src.aside <= 0 && src.body <= 0 && src.page <= 0 && (src.pre === 'fits' || src.pre === 'scrolls'),
          'rail ' + src.w + ' px, overflow rail ' + src.aside + ' / body ' + src.body + ' / page ' + src.page + ', the two raw lines ' + src.pre);
    });
  }
  await ctx.close();
  /* the decay comparison, on a page of its own (compareStates) */
  if (o.sweeps) {
    const two = await timed('open page', () => openPage(browser, srv, size, '', { seed: CMP.compareSeed(NOW.getTime()) }));
    await sweep(two.page, compareStates(two.page));
    await two.ctx.close();
  }
  return { acc, t: (Date.now() - t0) / 1000 };
}

/* report the accumulated failures of one kind as ONE check for a size: the states and schemes it was seen in are in the detail */
function summarise(map) {
  const rows = [...map.values()];
  const list = rows.slice(0, 8).map(e => e.state + (e.schemes.size === 2 ? '' : '/' + [...e.schemes][0]) + ': ' + e.detail + (e.shot ? ' [' + e.shot + ']' : ''));
  if (rows.length > 8) list.push('...and ' + (rows.length - 8) + ' more');
  return list.join(' | ');
}

/* the controls under the tap rule, grouped by kind (button.trl, li#sopt*, ...) so that 80 rows of one list read as one line */
function tapSummary(map) {
  const groups = new Map();
  for (const e of map.values()) {
    const key = e.name.replace(/ ".*$/, '').replace(/#(tab|pl)-[a-z0-9]{4,6}-[a-z]+/, '#$1-*').replace(/#sopt[0-9]+/, '#sopt*');
    const label = (e.name.match(/ "(.*)"$/) || [])[1] || '';
    const g = groups.get(key) || { key, n: 0, w: 1e9, h: 1e9, clear: 1e9, labels: [], states: new Set(), shot: e.shot, least: null };
    if (!g.least || Math.min(e.w, e.h) < Math.min(g.least.w, g.least.h)) g.least = { label, w: e.w, h: e.h };
    g.n++; g.w = Math.min(g.w, e.w); g.h = Math.min(g.h, e.h); g.clear = Math.min(g.clear, e.clear); if (label && g.labels.length < 5) g.labels.push(label.replace(/…$/, ''));
    for (const st of e.states) g.states.add(st);
    groups.set(key, g);
  }
  const rows = [...groups.values()];
  const list = rows.slice(0, 12).map(g => g.key + (g.n > 1 ? ' x' + g.n : '') + (g.labels.length && g.n <= 6 ? ' (' + g.labels.join(', ') + ')' : g.n > 6 && g.least ? ' (smallest "' + g.least.label.replace(/…$/, '') + '" ' + g.least.w + ' x ' + g.least.h + ')' : '') + ': ' + g.w + ' x ' + g.h + ' px' + (g.n > 1 ? ' and up' : '') + ', ' + (g.clear >= 999 ? 'alone' : g.clear > 0 ? g.clear + ' px clear' : 'flush') + ' [' + [...g.states].slice(0, 3).join(',') + (g.states.size > 3 ? ',+' + (g.states.size - 3) : '') + ']');
  if (rows.length > 12) list.push('...and ' + (rows.length - 12) + ' more kinds');
  const shots = [...new Set([...map.values()].map(e => e.shot).filter(Boolean))];
  return map.size + ' control' + (map.size === 1 ? '' : 's') + ' in ' + rows.length + ' kind' + (rows.length === 1 ? '' : 's') + ' under the rule: ' + list.join('; ') + (shots.length ? ' [' + shots[0] + ']' : '');
}

/* ---- group 5: what the design promises ----------------------------------------------------------------------------------------------- */
async function structureChecks(page, size) {
  const rm = railMode(size);
  const m = await page.evaluate(({ rm }) => {
    const q = s => document.querySelector(s), L = window.__L;
    const R = e => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; };
    const o = {};
    // the rail
    const rail = q('aside.rail');
    o.rail = { cls: rail.className, mode: ['side', 'panel', 'sheet'].find(x => rail.classList.contains(x)), r: R(rail), pos: getComputedStyle(rail).position };
    const stage = q('section.stage'); o.stage = R(stage);
    const peek = q('.rail .peek');
    o.peek = peek ? { shown: L.shown(peek), expanded: peek.getAttribute('aria-expanded'), controls: peek.getAttribute('aria-controls'), h: R(peek).h } : null;
    const body = document.getElementById('answer-body');
    o.body = body ? { hidden: !body.checkVisibility() } : null;
    // the stage's pictures, where shown
    const cv = id => { const e = document.getElementById(id); return e && L.shown(e) ? R(e) : null; };
    o.globe = cv('globe'); o.map = cv('map');
    // the AR opener
    const ar = document.getElementById('arbtn');
    o.ar = ar ? { shown: L.shown(ar), r: R(ar) } : null;
    const tabs = q('section.stage [role=tablist]'); o.tabs = tabs ? R(tabs) : null;
    o.coarse = L.coarse();
    // skip links
    o.skips = [...document.querySelectorAll('a.skip')].map(a => ({ href: a.getAttribute('href'), target: !!document.querySelector(a.getAttribute('href')), text: a.textContent.trim() }));
    // the report navigation and the footer
    const nav = q('nav.rnav');
    o.nav = nav ? { pos: getComputedStyle(nav).position, top: getComputedStyle(nav).top, links: [...nav.querySelectorAll('a')].map(a => a.getAttribute('href')) } : null;
    const foot = q('footer');
    o.footer = foot ? [...foot.querySelectorAll('a')].map(a => a.getAttribute('href')) : null;
    return o;
  }, { rm });

  // ---- the answer rail's shape, and its peek
  const wantMode = rm;
  chk(5, size.id + ': the answer rail is a ' + { side: 'column beside the stage', panel: 'panel under the stage', sheet: 'sheet along the bottom' }[rm] +
         ' (' + (rm === 'side' ? '>= 1100' : rm === 'panel' ? '720-1099' : '< 720') + ' px)',
      m.rail.mode === wantMode && (rm === 'side' ? m.rail.r.l >= m.stage.r - 1 && Math.abs(m.rail.r.w - 360) < 1.5 && m.rail.r.t < m.stage.b
        : rm === 'panel' ? m.rail.r.t >= m.stage.b - 1 && m.rail.r.l >= 0 && m.rail.r.r <= size.w
        : m.rail.pos === 'fixed' && Math.abs(m.rail.r.b - size.h) < 1 && m.rail.r.l === 0 && m.rail.r.r === size.w),
      m.rail.mode + ' ' + Math.round(m.rail.r.w) + ' x ' + Math.round(m.rail.r.h) + ' at ' + Math.round(m.rail.r.l) + ',' + Math.round(m.rail.r.t) + ', position ' + m.rail.pos + '; stage ' + Math.round(m.stage.l) + '..' + Math.round(m.stage.r) + ' x ' + Math.round(m.stage.t) + '..' + Math.round(m.stage.b));
  if (rm === 'side') {
    chk(5, size.id + ': ...a column has no peek (nothing to fold)', !m.peek, m.peek ? 'a peek is drawn' : 'none');
    /* L78: the column folds away from the stage's row and back, the globe taking the width; the button says which */
    const fold = () => page.evaluate(() => {
      const b = document.querySelector('.railtoggle'), g = document.getElementById('globe').getBoundingClientRect(), r = b.getBoundingClientRect();
      const z = document.querySelector('.rail-zone'), h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return { shown: window.__L.shown(b), reach: !!h && (h === b || b.contains(h)), ex: b.getAttribute('aria-expanded'), label: b.getAttribute('aria-label'),
        rail: window.__L.shown(z), gw: Math.round(g.width), sw: document.documentElement.scrollWidth };
    });
    const f0 = await fold();
    await page.click('.railtoggle'); await page.waitForTimeout(300);
    const f1 = await fold();
    await page.click('.railtoggle'); await page.waitForTimeout(300);
    const f2 = await fold();
    chk(5, size.id + ': the answer column folds away from a button in the stage\'s row, the globe taking the width, and comes back (L78)',
        f0.shown && f0.reach && f0.ex === 'true' && f0.rail && !f1.rail && f1.ex === 'false' && /Show/.test(f1.label) && f1.gw >= f0.gw + 300
        && f1.sw <= size.w && f2.rail && f2.ex === 'true' && f2.gw === f0.gw, JSON.stringify([f0, f1, f2]));
  } else {
    const t0 = await page.evaluate(() => { const b = document.querySelector('.railtoggle'); return !!b && window.__L.shown(b); });
    chk(5, size.id + ': ...and there is no button to fold it away here, where it is not beside the stage (L78)', !t0, t0 ? 'shown' : 'none');
    // the peek: visible, its aria-expanded says whether the body is showing, and pressing it flips both, and again
    const t = [];
    const read = () => page.evaluate(() => { const p = document.querySelector('.rail .peek'), b = document.getElementById('answer-body'); return { ex: p.getAttribute('aria-expanded'), shown: b.checkVisibility(), peekShown: window.__L.shown(p) }; });
    let s0 = await read(); t.push(s0);
    await page.click('.rail .peek'); await page.waitForTimeout(200); const s1 = await read(); t.push(s1);
    await page.click('.rail .peek'); await page.waitForTimeout(200); const s2 = await read(); t.push(s2);
    const consistent = t.every(x => x.ex === String(x.shown));
    const startsRight = s0.ex === String(rm !== 'sheet');
    chk(5, size.id + ': ...the peek is on screen, aria-expanded says whether the answer is showing, and a press flips both (starts ' + (rm === 'sheet' ? 'shut' : 'open') + ')',
        !!m.peek && m.peek.shown && m.peek.controls === 'answer-body' && consistent && startsRight && s1.ex !== s0.ex && s2.ex === s0.ex,
        t.map(x => 'expanded=' + x.ex + ' body ' + (x.shown ? 'shown' : 'hidden')).join(' -> ') + ', peek ' + (m.peek ? Math.round(m.peek.h) + ' px tall' : 'missing'));
    await page.evaluate(() => scrollTo(0, 0));
  }
  // ---- the globe's view full screen (L78), where the browser can show an element so, and back
  {
    const fs = () => page.evaluate(() => {
      const b = document.getElementById('fullscreen'), c = document.getElementById('globe').getBoundingClientRect();
      return { enabled: document.fullscreenEnabled, btn: !!b && window.__L.shown(b), label: b ? b.textContent.trim() : null,
        el: document.fullscreenElement ? document.fullscreenElement.className : null, cw: Math.round(c.width), ch: Math.round(c.height), iw: innerWidth, ih: innerHeight,
        /* L85: the timeline bar goes with the view, along its foot, and comes back to its place after */
        bar: (() => { const t = document.querySelector('.transport'), r = t.getBoundingClientRect(), f = document.fullscreenElement;
          return { inFull: !!f && f.contains(t), inZone: !!t.closest('.transport-zone'), foot: Math.round(innerHeight - r.bottom), w: Math.round(r.width), folded: t.classList.contains('folded') }; })() };
    });
    const s0 = await fs();
    if (!s0.enabled) chk(5, size.id + ': no full-screen button where the browser cannot show an element full screen', !s0.btn, JSON.stringify(s0));
    else {
      /* each press waited for: the browser takes its own time to enter and to leave (3 s was not always enough on software WebGL). The
         limit is only how long it may take; what it must look like is asked after */
      await page.click('#fullscreen');
      await page.waitForFunction(() => !!document.fullscreenElement && /Exit/.test(document.getElementById('fullscreen').textContent), null, { timeout: 20000 }).catch(() => {});
      await page.waitForTimeout(200);
      const s1 = await fs();
      await page.click('.transport .fold'); await page.waitForTimeout(300);
      const sf = await fs();
      await page.click('.transport .fold'); await page.waitForTimeout(300);
      await page.click('#fullscreen');
      await page.waitForFunction(() => !document.fullscreenElement && !/Exit/.test(document.getElementById('fullscreen').textContent), null, { timeout: 20000 }).catch(() => {});
      await page.waitForTimeout(200);
      const s2 = await fs();
      chk(5, size.id + ': "Full screen" puts the globe\'s view over the whole screen and "Exit full screen" brings it back',
          s0.btn && s0.label === 'Full screen' && /viewport/.test(s1.el || '') && s1.label === 'Exit full screen' && s1.cw === s1.iw && s1.ch === s1.ih
          && s2.el === null && s2.label === 'Full screen' && s2.cw === s0.cw && s2.ch === s0.ch, JSON.stringify([s0, s1, s2]));
      chk(5, size.id + ': in full screen the timeline bar is along the foot of the view, the width of the screen; its button folds it to that button and back; after, it is in its place again (L85)',
          s1.bar.inFull && s1.bar.foot === 0 && s1.bar.w === s1.iw && !s1.bar.folded && sf.bar.inFull && sf.bar.folded && sf.bar.w < 60
          && !s2.bar.inFull && s2.bar.inZone && !s2.bar.folded, JSON.stringify([s1.bar, sf.bar, s2.bar]));
    }
  }
  // ---- the stage's pictures
  const globeOk = m.globe && m.globe.w >= MIN_STAGE.w && m.globe.h >= MIN_STAGE.h;
  chk(5, size.id + ': the globe is at least ' + MIN_STAGE.w + ' x ' + MIN_STAGE.h + ' px where shown', !!globeOk, m.globe ? Math.round(m.globe.w) + ' x ' + Math.round(m.globe.h) : 'the canvas is not shown');
  await page.evaluate(() => [...document.querySelectorAll('[role=tab]')].find(x => x.textContent.trim() === 'Map').click());
  await page.waitForTimeout(350);
  const mp = await page.evaluate(() => { const e = document.getElementById('map'), r = e.getBoundingClientRect(); return { shown: window.__L.shown(e), w: r.width, h: r.height }; });
  const mapOk = mp.shown && mp.w >= MIN_MAP.w && mp.h >= MIN_MAP.h;
  const mapShot = mapOk ? '' : await shot(page, size, 'light', 'map', 'mapsize', 0);
  await page.evaluate(() => [...document.querySelectorAll('[role=tab]')].find(x => x.textContent.trim() === 'Globe').click());
  await page.waitForTimeout(250);
  chk(5, size.id + ': ...and so is the map', mapOk, (Math.round(mp.w * 10) / 10) + ' x ' + (Math.round(mp.h * 10) / 10) + (mp.shown ? '' : ' (not shown)') + (mapShot ? ' [' + mapShot + ']' : ''));
  // ---- the stage fills its cell (L113): wide, the globe ends at the stage's padding above the transport, and the map is as large as its key and
  // readouts leave it, all of it in view; then the same at a tall monitor's height, where the globe once stopped at 880 px
  if (rm === 'side') {
    const tab = t => page.evaluate(t => [...document.querySelectorAll('[role=tab]')].find(x => x.textContent.trim() === t).click(), t);
    const fill = () => page.evaluate(() => {
      const R = s => { const e = document.querySelector(s), r = e && e.checkVisibility() ? e.getBoundingClientRect() : null; return r && { l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height) }; };
      const z = document.querySelector('.stage-zone');
      return { ih: innerHeight, beside: z.clientWidth / z.clientHeight >= 1.95 && z.clientHeight >= 520, bar: R('.transport'), globe: R('.viewport'), map: R('#map'), key: R('.legend'), row1: R('.legend li'), btn: R('#maplayers'), ctl: R('.mapctl'), read: R('.readouts'), scroll: z.scrollHeight - z.clientHeight };
    });
    for (const vp of [null].concat(size.id === '1440x900' ? [{ width: 1920, height: 1300 }] : [])) {
      if (vp) { await page.setViewportSize(vp); await page.waitForTimeout(300); }
      const at = vp ? vp.width + 'x' + vp.height : size.id;
      for (const hidden of [false, true]) {
        if (hidden) { await page.click('.railtoggle'); await page.waitForTimeout(250); }
        const g = await fill();
        await tab('Map'); await page.waitForTimeout(350);
        const p = await fill();
        await tab('Globe'); await page.waitForTimeout(250);
        const w = hidden ? 'the answer panel folded' : 'the answer panel beside it', under = g.globe ? g.bar.t - g.globe.b : null;
        chk(5, at + ', ' + w + ': the globe reaches down to the transport, the stage\'s 16 px of padding between them, and the stage does not scroll (L113)',
            under === 16 && g.scroll === 0, 'left under the globe ' + under + ' px, scroll ' + g.scroll);
        /* the map's size on the page before L113, when 250 px of the stage's height were kept for its key and readouts: it must be wider,
           unless it was as wide as the stage already */
        const all = (vp ? vp.width : size.w) - 32 - (hidden ? 0 : 360), old = Math.min(all, 2 * (p.ih - 394));
        const boxes = [p.map, p.key, p.ctl, p.read], apart = boxes.every((a, i) => boxes.every((b, j) => i >= j || a.r <= b.l || b.r <= a.l || a.b <= b.t || b.b <= a.t));
        chk(5, at + ', ' + w + ': the map is wider than it was before L113 (or the stage\'s whole width) and still 2:1, and it, its key, its controls and its readouts lie apart, above the transport (L113)',
            (p.map.w > old || p.map.w === all) && Math.abs(p.map.w - 2 * p.map.h) <= 2 && apart && boxes.every(b => b.b <= p.bar.t) && p.scroll === 0,
            'map ' + p.map.w + ' x ' + p.map.h + ' (was ' + old + '), readouts end ' + (p.bar.t - p.read.b) + ' px above it, scroll ' + p.scroll + (apart ? '' : ', OVERLAP ' + JSON.stringify(boxes)));
        /* where the stage is 39:20 or wider the three stand at the map's right, and otherwise under it */
        chk(5, at + ', ' + w + ': the map\'s key, controls and readouts stand ' + (p.beside ? 'at its right, the stage being about twice as wide as tall' : 'under it') + ' (L113)',
            boxes.slice(1).every(b => p.beside ? b.l >= p.map.r : b.t >= p.map.b), JSON.stringify(boxes));
        if (hidden) { await page.click('.railtoggle'); await page.waitForTimeout(250); }
      }
    }
    if (size.id === '1440x900') {
      /* a key grown long (the catalogue's colours by orbit) beside the map: the map keeps its size and the stage scrolls to the key's end */
      await page.setViewportSize({ width: 1366, height: 650 }); await page.click('.railtoggle'); await tab('Map'); await page.waitForTimeout(400);
      const k0 = await fill();
      const cat = async on => { await page.click('#maplayers'); await page.waitForTimeout(150); if (on) { await page.check('#mapcat'); await page.click('input[name=mapcatcolour][value=orbit]'); await page.waitForFunction(() => document.querySelectorAll('.legend li').length > 7, null, { timeout: 20000 }).catch(() => {}); } else { await page.click('input[name=mapcatcolour][value=one]'); await page.uncheck('#mapcat'); } await page.waitForTimeout(400); await page.keyboard.press('Escape'); await page.waitForTimeout(150); };
      await cat(true);
      const k1 = await fill(), z = await page.evaluate(() => { const z = document.querySelector('.stage-zone'); z.scrollTop = 9999; const b = document.querySelector('.legend').getBoundingClientRect().bottom, t = document.querySelector('.transport').getBoundingClientRect().top; z.scrollTop = 0; return { end: Math.round(t - b), across: z.scrollWidth - z.clientWidth }; });
      await cat(false);
      chk(5, '1366x650, the answer panel folded: with the catalogue coloured by orbit the key is longer than the room under the readouts, the map beside it keeps its size, and the stage scrolls to the key\'s end and not sideways (L113)',
          k0.beside && k1.key.h > k0.key.h && k1.scroll > 0 && k1.map.w === k0.map.w && k1.map.h === k0.map.h && k1.map.b < k1.bar.t && z.end >= 0 && z.across === 0,
          'key ' + k0.key.h + ' to ' + k1.key.h + ' px, map ' + k0.map.w + ' x ' + k0.map.h + ' to ' + k1.map.w + ' x ' + k1.map.h + ', scroll ' + k1.scroll + ', key ends ' + z.end + ' px above the transport, sideways ' + z.across);
      await tab('Globe'); await page.click('.railtoggle');
      /* a monitor on its end: the lens is fixed up and down (42 degrees, from 4.2 radii), so the Earth is 0.64 of the globe's height across */
      await page.setViewportSize({ width: 1200, height: 1920 }); await page.waitForTimeout(400);
      const g = await fill(); await tab('Map'); await page.waitForTimeout(350); const p = await fill(); await tab('Globe');
      chk(5, '1200x1920, a monitor on its end: the globe stops growing where the Earth\'s sides would be cut off, and the map is as wide as the stage with its key next to it (L113)',
          g.globe.w > 0.65 * g.globe.h && g.scroll === 0 && p.map.w === 1200 - 32 - 360 && Math.max(p.row1.t, p.btn.t) - p.map.b <= 40 && p.scroll === 0,
          'globe ' + g.globe.w + ' x ' + g.globe.h + ', map ' + p.map.w + ' x ' + p.map.h + ', its key\'s first row ' + (p.row1.t - p.map.b) + ' px and its buttons ' + (p.btn.t - p.map.b) + ' px under it');
      await page.setViewportSize({ width: size.w, height: size.h }); await page.waitForTimeout(300);
    }
  }
  // ---- the map's own controls (L86): its Layers panel sets the globe's switches, and its figure goes full screen with the timeline bar
  {
    await page.evaluate(() => [...document.querySelectorAll('[role=tab]')].find(x => x.textContent.trim() === 'Map').click());
    await page.waitForSelector('#maplayers', { state: 'visible', timeout: 5000 }).catch(() => {});
    const sw = () => page.evaluate(() => ({ map: document.getElementById('mapsite')?.checked, globe: document.getElementById('o3site')?.checked }));
    await page.click('#maplayers'); await page.waitForTimeout(150);      // the panel's switches are in the page while it is open
    const w0 = await sw();
    await page.click('#mapsite'); await page.waitForTimeout(100);
    const w1 = await sw();
    await page.click('#mapsite'); await page.waitForTimeout(100);
    const w2 = await sw();
    await page.keyboard.press('Escape'); await page.waitForTimeout(100);
    chk(5, size.id + ': the map\'s Layers panel holds the globe\'s switches: "Observer pin & circle" pressed there is pressed in the globe\'s panel, and back (L86)',
        w0.map === w0.globe && w1.map === !w0.map && w1.globe === w1.map && w2.map === w0.map && w2.globe === w0.globe, JSON.stringify([w0, w1, w2]));
    const ms = () => page.evaluate(() => {
      const b = document.getElementById('mapfull'), m = document.getElementById('map').getBoundingClientRect(), f = document.fullscreenElement, t = document.querySelector('.transport');
      const tr = t.getBoundingClientRect(), k = document.getElementById('mapclock');
      return { enabled: document.fullscreenEnabled, btn: !!b && window.__L.shown(b), pressed: b ? b.getAttribute('aria-pressed') : null, el: f ? f.className : null,
        mw: Math.round(m.width), mh: Math.round(m.height), mr: Math.round(m.right), mb: Math.round(m.bottom), iw: innerWidth, ih: innerHeight,
        clock: !!k && window.__L.shown(k), bar: { inFull: !!f && f.contains(t), inZone: !!t.closest('.transport-zone'), top: Math.round(tr.top), foot: Math.round(innerHeight - tr.bottom), w: Math.round(tr.width) } };
    });
    const m0 = await ms();
    if (!m0.enabled) chk(5, size.id + ': no full-screen button under the map where the browser cannot show an element full screen', !m0.btn, JSON.stringify(m0));
    else {
      await page.click('#mapfull');
      await page.waitForFunction(() => !!document.fullscreenElement && document.getElementById('mapfull').getAttribute('aria-pressed') === 'true', null, { timeout: 20000 }).catch(() => {});
      await page.waitForTimeout(300);
      const m1 = await ms();
      await page.click('#mapfull');
      await page.waitForFunction(() => !document.fullscreenElement, null, { timeout: 20000 }).catch(() => {});
      await page.waitForTimeout(300);
      const m2 = await ms();
      chk(5, size.id + ': "Full screen" under the map puts the map, its controls and its key over the whole screen, the map whole above the timeline bar along its foot and its clock over it, and brings it back at its size (L86)',
          m0.btn && /mapfig/.test(m1.el || '') && m1.pressed === 'true' && m1.mw >= Math.min(m0.mw, m1.iw) * 0.9 && m1.mr <= m1.iw && m1.mb <= m1.bar.top && m1.clock
          && m1.bar.inFull && m1.bar.foot === 0 && m1.bar.w === m1.iw && m2.el === null && m2.pressed === 'false' && !m2.clock && !m2.bar.inFull && m2.bar.inZone
          && m2.mw === m0.mw && m2.mh === m0.mh, JSON.stringify([m0, m1, m2]));
    }
    await page.evaluate(() => [...document.querySelectorAll('[role=tab]')].find(x => x.textContent.trim() === 'Globe').click());
    await page.waitForTimeout(250);
  }
  // ---- the AR opener: on a touch screen only. From the top of the page: the map's full screen, just before, now leaves the page where the reader
  // pressed it (its readouts are in its figure since L113; with them outside it the page went to its top), and there a phone's row of tabs is off the screen
  if (size.touch) {
    await page.evaluate(() => scrollTo(0, 0));
    await waitFor(page, () => { const b = document.getElementById('arbtn'); return !!b && window.__L.shown(b); }, undefined, 12000).catch(() => {});
  }
  const ar = await page.evaluate(() => {
    const b = document.getElementById('arbtn'); if (!b) return null;
    const L = window.__L, r = b.getBoundingClientRect(), tabs = document.querySelector('section.stage [role=tablist]').getBoundingClientRect();
    const stage = document.querySelector('section.stage').getBoundingClientRect();
    const h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return { shown: L.shown(b), reach: !!h && (h === b || b.contains(h)), inRow: r.top >= tabs.top - 20 && r.bottom <= tabs.bottom + 20 && r.right <= stage.right + 0.5, right: Math.round(stage.right - r.right), w: Math.round(r.width), h: Math.round(r.height) };
  });
  if (size.touch) chk(5, size.id + ': the AR opener is offered on this touch screen, in the stage\'s row of tabs, and a tap on it lands on it', !!ar && ar.shown && ar.reach && ar.inRow, ar ? JSON.stringify(ar) : '#arbtn is not in the page');
  /* L90: without a touch screen the opener is the desktop's AR, the sky drawn on the screen and looked round with the mouse: in the same row, in reach */
  else chk(5, size.id + ': the desktop\'s AR opener (L90) is offered without a touch screen, in the stage\'s row of tabs, and a click on it lands on it', !!ar && ar.shown && ar.reach && ar.inRow, ar ? JSON.stringify(ar) : '#arbtn is not in the page');
  // ---- skip links
  const sk = await page.evaluate(() => [...document.querySelectorAll('a.skip')].map(a => {
    a.focus();
    const r = a.getBoundingClientRect(), h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    const res = { href: a.getAttribute('href'), text: a.textContent.trim(), top: Math.round(r.top), left: Math.round(r.left), right: Math.round(r.right), onScreen: r.top >= 0 && r.left >= 0 && r.right <= window.__L.vw && r.bottom <= window.__L.vh, reach: h === a, target: !!document.querySelector(a.getAttribute('href')) };
    a.blur(); return res;
  }));
  chk(5, size.id + ': the two skip links exist, point at something, and are on screen and reachable when they have the focus',
      sk.length === 2 && sk.every(s => s.target && s.onScreen && s.reach) && sk[0].href === '#main' && sk[1].href === '#report', JSON.stringify(sk.map(s => s.href + ' ' + s.top + ',' + s.left + (s.onScreen ? '' : ' OFF') + (s.reach ? '' : ' COVERED'))));
  await page.evaluate(() => scrollTo(0, 0));
  // ---- the report's navigation: sticky, and a jump does not land under it
  const jump = await page.evaluate(async () => {
    const nav = document.querySelector('nav.rnav'); if (!nav) return null;
    const a = nav.querySelector('a[href="#sec-life"]'); a.click();
    await new Promise(r => setTimeout(r, 450));
    const sec = document.getElementById('sec-life'), h = sec && (sec.querySelector('h2') || sec), nb = nav.getBoundingClientRect(), hb = h.getBoundingClientRect(), sb = sec.getBoundingClientRect();
    const r = { navBottom: Math.round(nb.bottom), navTop: Math.round(nb.top), headingTop: Math.round(hb.top), headingBottom: Math.round(hb.bottom), secTop: Math.round(sb.top), pos: getComputedStyle(nav).position, y: Math.round(scrollY), vh: window.__L.vh };
    scrollTo(0, 0);
    return r;
  });
  chk(5, size.id + ': the report\'s navigation is sticky (stuck at the top of the screen after a jump) and the heading it jumps to is below it, not under it',
      !!jump && jump.pos === 'sticky' && jump.navTop === 0 && jump.headingTop >= jump.navBottom && jump.headingBottom <= jump.vh,
      jump ? 'nav ' + jump.navTop + '..' + jump.navBottom + ' px, #sec-life heading at ' + jump.headingTop + '..' + jump.headingBottom + ' px (section top ' + jump.secTop + ')' : 'no navigation');
  /* the lunar track console, and the mission planner the Earth-Moon page was folded into (CHANGES-FROM-LEGACY.md, L70) */
  const moon = h => h === 'moon-track.html' || h === 'mission.html';
  chk(5, size.id + ': the lunar track console and the mission planner are linked from the report\'s navigation and from the footer',
      !!m.nav && !!m.footer && ['moon-track.html', 'mission.html'].every(h => m.nav.links.includes(h) && m.footer.includes(h)), 'nav: ' + (m.nav ? m.nav.links.filter(moon).join(' ') : 'none') + '; footer: ' + (m.footer ? m.footer.filter(moon).join(' ') : 'none'));
  return m;
}

/* the Source tab: two 69-character lines scroll in their own box and do not widen the rail or the page; the rail's tab content stays in the rail */
async function sourceTab(page, size) {
  const rm = railMode(size);
  const open = await page.evaluate(() => { const p = document.querySelector('.rail .peek'); return !p || p.getAttribute('aria-expanded') === 'true'; });
  if (!open) { await page.click('.rail .peek'); await page.waitForTimeout(150); }
  await page.click('.rail [role=tab]:has-text("Source")');
  await page.waitForTimeout(200);
  const m = await page.evaluate(() => {
    const aside = document.querySelector('aside.rail'), body = document.getElementById('answer-body'), pre = document.getElementById('tleraw');
    return { aside: aside.scrollWidth - aside.clientWidth, body: body ? body.scrollWidth - body.clientWidth : 0, page: document.documentElement.scrollWidth - window.__L.vw, pre: pre ? (pre.scrollWidth <= pre.clientWidth ? 'fits' : /(auto|scroll)/.test(getComputedStyle(pre).overflowX) ? 'scrolls' : 'CUT') : 'missing', w: Math.round(aside.getBoundingClientRect().width) };
  });
  await page.click('.rail [role=tab]:has-text("Passes")');
  if (!open) { await page.click('.rail .peek'); await page.waitForTimeout(100); }
  return m;
}

/* ---- group 5, header: the identity line, the longest names, ?tle=embedded ----------------------------------------------------------- */
function longNames() {
  const t = fs.readFileSync(path.join(H.ROOT, 'data', 'catalogue.txt'), 'utf8').split(/\r?\n/);
  const all = [];
  for (let i = 0; i + 2 < t.length; i += 3) all.push({ name: t[i].trim(), norad: t[i + 1].slice(2, 7).trim() });
  const byLen = all.slice().sort((a, b) => b.name.length - a.name.length);
  const wide = s => (s.match(/[WMQ@%]/g) || []).length;            // the capitals that set widest in the title face
  const byWide = all.slice().sort((a, b) => wide(b.name) - wide(a.name) || b.name.length - a.name.length);
  const pick = [byLen[0], byLen[1], byLen[2], byWide[0]];
  return pick.filter((p, i) => pick.findIndex(q => q.norad === p.norad) === i);
}

/* what the header looks like on this page, as numbers */
const HEADER = () => {
  const q = s => document.querySelector(s), R = e => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; };
  const bar = q('header.bar-top'), id = q('header .id'), tools = q('header .tools'), title = q('header .title'), nm = document.getElementById('satname');
  const ids = q('header .ids'), chip = document.getElementById('agechip'), txt = document.getElementById('agetext'), snap = q('.chip.snapshot'), theme = q('.theme');
  const bh = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bar-h'));
  const o = { barH: R(bar).h, barVar: bh, id: R(id), tools: R(tools), title: R(title), name: R(nm), theme: R(theme), page: document.documentElement.scrollWidth - window.__L.vw };
  const lh = parseFloat(getComputedStyle(nm).lineHeight) || parseFloat(getComputedStyle(nm).fontSize) * 1.15;
  o.lines = Math.round(R(nm).h / lh);
  o.titleCut = title.scrollWidth - title.clientWidth;
  /* the watchlist's star (CHANGES-FROM-LEGACY.md, L60), the one of its two that is displayed: beside the name from 720 px (the title gives
     way to it), after the age chip on a phone; and how many are displayed (one) */
  const stars = [...bar.querySelectorAll('.star')].filter(e => window.__L.shown(e));
  o.star = stars.length ? Object.assign(R(stars[0]), { inIds: !!stars[0].closest('.ids') }) : null;
  o.stars = stars.length;
  if (ids && chip) {
    o.ids = R(ids); o.chip = R(chip); o.idsClip = ids.scrollWidth - ids.clientWidth;
    const cr = document.createRange(); cr.selectNodeContents(txt); const tr = cr.getBoundingClientRect();
    o.chipText = { l: tr.left, r: tr.right }; o.chipShown = window.__L.shown(chip);
    o.snap = snap ? { shown: window.__L.shown(snap), r: R(snap).r } : null;
    o.idsFont = parseFloat(getComputedStyle(ids).fontSize);
  }
  // everything in the header stays inside it
  o.out = [...bar.querySelectorAll('*')].filter(e => window.__L.shown(e)).map(e => ({ n: window.__L.name(e), b: e.getBoundingClientRect().bottom })).filter(x => x.b > R(bar).b + 0.5).map(x => x.n).slice(0, 3);
  return o;
};

async function headerChecks(browser, srv, size) {
  const wide = size.w >= 1100, phone = size.w < 720;
  const ready = '#agechip';
  // 1. the assignment snapshot (?tle=embedded): no network at all; the snapshot chip is added to the identity line
  {
    const { ctx, page } = await openPage(browser, srv, size, '?tle=embedded', { light: true, noGL: true, ready });
    const h = await page.evaluate(HEADER);
    await ctx.close();
    const chipWhole = h.chipShown && h.chip.l >= h.ids.l - 0.5 && h.chip.r <= h.ids.r + 0.5 && h.chipText.r <= h.chip.r + 0.5 && h.chipText.l >= h.chip.l - 0.5;
    chk(5, size.id + ': ?tle=embedded: the identity line is whole - the age chip is on screen, inside the line and not cut' + (wide ? ', and the header is still one row of ' + h.barVar + ' px' : ''),
        chipWhole && h.idsClip <= 0 && !h.out.length && h.page <= 0 && (!wide || Math.abs(h.barH - h.barVar) < 0.5),
        'header ' + Math.round(h.barH) + ' px; age chip ' + Math.round(h.chip.l) + '..' + Math.round(h.chip.r) + ' in a line of ' + Math.round(h.ids.l) + '..' + Math.round(h.ids.r) + ' (' + (h.idsClip > 0 ? 'CUT by ' + h.idsClip + ' px' : 'whole') + '), snapshot chip ' + (h.snap ? (h.snap.shown ? 'drawn' : 'not drawn') : 'absent') + (h.out.length ? ', sticks out of the header: ' + h.out.join(', ') : '') + (h.page > 0 ? ', page ' + h.page + ' px too wide' : ''));
  }
  // 2. the longest names: a real load of the longest, then the same header with each of the other long names in the title
  const names = longNames();
  {
    const first = names[0];
    const { ctx, page } = await openPage(browser, srv, size, '?sat=' + first.norad, { light: true, noGL: true, ready });
    const rows = [];
    let okAll = true;
    for (let i = 0; i < names.length; i++) {
      if (i > 0) await page.evaluate(n => { document.getElementById('satname').textContent = n; }, names[i].name);
      await raf2(page);
      const h = await page.evaluate(HEADER);
      const nm = await page.evaluate(() => document.getElementById('satname').textContent);
      const chipWhole = h.chip && h.chipShown && h.chip.l >= h.ids.l - 0.5 && h.chip.r <= h.ids.r + 0.5 && h.idsClip <= 0;
      let ok = chipWhole && !h.out.length && h.page <= 0 && h.titleCut <= 0 && h.name.r <= h.tools.l + 0.5 + (phone ? 1e9 : 0);
      if (wide) ok = ok && Math.abs(h.barH - h.barVar) < 0.5 && h.title.r <= h.tools.l + 0.5;
      if (phone) ok = ok && h.title.r <= h.theme.l + 0.5 && h.name.r <= size.w;
      /* ...and one star: from 720 px after the name, on its row, clear of the tools beside the row; on a phone after the age chip, inside
         the line of ids */
      const mid = h.star ? (h.star.t + h.star.b) / 2 : 0;
      const starOk = h.stars === 1 && (phone
        ? h.star.inIds && !!h.chip && h.star.l >= h.chip.r - 0.5 && h.star.r <= h.ids.r + 0.5 && mid > h.chip.t && mid < h.chip.b
        : !h.star.inIds && h.star.l >= h.title.r - 0.5 && h.star.r <= h.id.r + 0.5 && h.star.r <= h.tools.l + 0.5 && mid > h.title.t && mid < h.title.b);
      ok = ok && starOk;
      if (!ok) okAll = false;
      rows.push(nm + ' (' + names[i].norad + '): header ' + Math.round(h.barH) + ' px, name ' + h.lines + ' line' + (h.lines === 1 ? '' : 's') + ' ' + Math.round(h.name.l) + '..' + Math.round(h.name.r) + ', ' + (phone ? 'toggle at ' + Math.round(h.theme.l) : 'tools at ' + Math.round(h.tools.l)) + (h.chip ? ', age chip ' + (chipWhole ? 'whole' : 'CUT') : ', no age chip') + (h.page > 0 ? ', page ' + h.page + ' px too wide' : '') + (h.out.length ? ', sticks out: ' + h.out.join(', ') : '') + (h.titleCut > 0 ? ', title cut by ' + h.titleCut + ' px' : '') + (h.star ? ', star ' + Math.round(h.star.l) + '..' + Math.round(h.star.r) + (starOk ? '' : ' OUT OF PLACE') : ', NO STAR'));
    }
    if (!okAll) await shot(page, size, 'light', 'header-longname', 'header', 0);
    await ctx.close();
    chk(5, size.id + ': ' + (wide ? 'the header stays one row of fixed height and the identity line whole' : phone ? 'the header\'s name wraps in its own column and never widens the page' : 'the header wraps its rows and never widens the page') + ' with the longest names in the catalogue, and one watchlist star, ' + (phone ? 'after the age chip' : 'beside the name and clear of the tools'),
        okAll, rows.join(' | '));
  }
}

/* ---- group 5, per size: things that need their own flow ---------------------------------------------------------------------------- */
/* the planner open: how it is presented at this size (the page is already showing it) */
async function plannerAssert(page, size) {
  const pm = plannerMode(size);
  const m = await page.evaluate(() => {
    const L = window.__L, p = document.getElementById('planner'), r = p.getBoundingClientRect(), rail = document.querySelector('aside.rail'), st = document.querySelector('section.stage').getBoundingClientRect();
    const tr = document.querySelector('.transport').getBoundingClientRect(), pos = getComputedStyle(p).position, y = pos === 'fixed' ? 0 : scrollY;   // document coordinates, except for a fixed sheet
    return { r: { l: r.left, t: r.top + y, r: r.right, b: r.bottom + y, w: r.width }, pos, rail: rail ? { shown: L.shown(rail), display: getComputedStyle(rail).display } : null, stage: { l: st.left, r: st.right, t: st.top + scrollY, b: st.bottom + scrollY }, tr: { t: tr.top + scrollY, b: tr.bottom + scrollY }, page: document.documentElement.scrollWidth - window.__L.vw, expanded: document.getElementById('planopen').getAttribute('aria-expanded') };
  });
  let ok, why;
  if (pm === 'drawer') { ok = m.rail && !m.rail.shown && m.r.l >= m.stage.r - 1.5 && m.r.r <= size.w + 0.5 && m.r.l >= 0 && m.page <= 0; why = 'drawer ' + Math.round(m.r.l) + '..' + Math.round(m.r.r) + ' beside the stage (..' + Math.round(m.stage.r) + '), rail ' + (m.rail ? (m.rail.shown ? 'STILL SHOWN' : 'gone') : 'absent'); }
  else if (pm === 'sheet') { ok = m.rail && !m.rail.shown && m.pos === 'fixed' && m.r.l >= 0 && m.r.r <= size.w + 0.5 && m.r.t >= 0 && m.r.b <= size.h + 0.5 && m.page <= 0; why = 'sheet ' + Math.round(m.r.l) + '..' + Math.round(m.r.r) + ' x ' + Math.round(m.r.t) + '..' + Math.round(m.r.b) + ' (' + m.pos + '), rail ' + (m.rail ? (m.rail.shown ? 'STILL SHOWN' : 'gone') : 'absent'); }
  else { ok = m.rail && m.rail.shown && m.r.l >= -0.5 && m.r.r <= size.w + 0.5 && m.page <= 0 && m.r.t >= m.stage.b - 1 && m.r.b <= m.tr.t + 1; why = 'panel in the column ' + Math.round(m.r.l) + '..' + Math.round(m.r.r) + ' between the stage (..' + Math.round(m.stage.b) + ') and the transport (' + Math.round(m.tr.t) + '..), rail ' + (m.rail && m.rail.shown ? 'still below it' : 'GONE'); }
  chk(5, size.id + ': with the planner open (' + pm + ' presentation, ' + (size.w >= 901 ? '901 px and wider' : 'under 901 px') + (size.w >= 901 ? ', ' + (size.h >= 561 ? '561 px and taller' : 'under 561 px tall') : '') + ') ' +
        (pm === 'flow' ? 'it is a panel in the column and the rail is still there' : 'the rail is gone and the planner is inside the viewport'), !!ok && m.expanded === 'true', why + ', aria-expanded ' + m.expanded);
  if (pm === 'drawer') {
    const f = await page.evaluate(() => { const v = document.querySelector('.viewport'), z = document.querySelector('.stage-zone'); return { under: v.checkVisibility() ? Math.round(document.querySelector('.transport').getBoundingClientRect().top - v.getBoundingClientRect().bottom) : null, scroll: z.scrollHeight - z.clientHeight }; });
    chk(5, size.id + ': ...and beside the drawer the globe reaches down to the transport too, 16 px of padding between them (L113)', f.under === 16 && f.scroll === 0, 'left under the globe ' + f.under + ' px, scroll ' + f.scroll);
    /* under 1100 px the map beside the drawer is as wide as the stage, as it was, and the stage scrolls to its readouts; wider it is as large as they leave */
    const tab = t => page.evaluate(t => [...document.querySelectorAll('[role=tab]')].find(x => x.textContent.trim() === t).click(), t);
    await tab('Map'); await page.waitForSelector('#map', { state: 'visible', timeout: 10000 }); await page.waitForTimeout(350);
    const p = await page.evaluate(() => { const z = document.querySelector('.stage-zone'), m = document.getElementById('map').getBoundingClientRect(); return { w: Math.round(m.width), h: Math.round(m.height), all: z.clientWidth - 32, ih: innerHeight, scroll: z.scrollHeight - z.clientHeight, across: z.scrollWidth - z.clientWidth }; });
    await tab('Globe'); await page.waitForTimeout(250);
    chk(5, size.id + ': ...and the map beside it is ' + (size.w < 1100 ? 'as wide as the stage' : 'wider than it was before L113 (or as wide as the stage), its readouts in view') + ' (L113)',
        Math.abs(p.w - 2 * p.h) <= 2 && p.across === 0 && (size.w < 1100 ? p.w === p.all : (p.w === p.all || p.w > 2 * (p.ih - 394)) && p.scroll === 0), 'map ' + p.w + ' x ' + p.h + ', stage ' + p.all + ' px wide inside, scroll ' + p.scroll + ', sideways ' + p.across);
  }
}
/* ...and the same, opening it first and shutting it after (when the walk through the states is not being made) */
async function plannerChecks(page, size) {
  await page.click('#planopen');
  await waitFor(page, () => { const p = document.getElementById('planner'); return !!p && !p.hidden && p.getBoundingClientRect().height > 0; }, undefined, 25000);
  await page.waitForTimeout(400);
  await plannerAssert(page, size);
  await page.click('#pl-close');
  await waitFor(page, () => { const p = document.getElementById('planner'); return !p || p.hidden; }, undefined, 6000);
  await page.waitForTimeout(150);
}

/* ---- group 6: the sweeps can see a violator ---------------------------------------------------------------------------------------- */
async function selfTests(browser, srv) {
  const size = { id: '390x844', w: 390, h: 844, touch: true, phone: true };
  const { ctx, page } = await openPage(browser, srv, size, '', { light: false });
  const ev = (fn, arg) => page.evaluate(fn, arg);
  const prep = { min: MIN_TEXT_PX, tap: { full: TAP_FULL, min: TAP_MIN, clear: TAP_CLEAR } };

  // -- text under the floor
  {
    const before = await ev(a => window.__L.smallText(a.min, []).small.length, prep);
    await ev(() => { const s = document.createElement('span'); s.id = '__st_small'; s.textContent = 'a nine pixel label'; s.style.cssText = 'position:fixed;left:20px;top:200px;z-index:99999;font-size:9px;color:#000'; document.body.appendChild(s); });
    const during = await ev(a => window.__L.smallText(a.min, []).small.map(x => x.fs + ' ' + x.name), prep);
    const hidden = await ev(a => { document.getElementById('__st_small').style.display = 'none'; return window.__L.smallText(a.min, []).small.length; }, prep);
    const exc = await ev(a => window.__L.smallText(a.min, [['#__st_small', 'test']]).small.length, prep);
    await ev(() => document.getElementById('__st_small').remove());
    const after = await ev(a => window.__L.smallText(a.min, []).small.length, prep);
    chk(6, 'the min-text sweep reports a 9 px span, ignores it when hidden or named as an exception, and is clean again once it is removed',
        during.length === before + 1 && /^9 /.test(during.find(x => /__st_small/.test(x)) || '') && hidden === before && exc === before && after === before, 'violations ' + before + ' -> ' + during.length + ' -> (hidden) ' + hidden + ' -> (excepted) ' + exc + ' -> ' + after);
  }
  // -- tap targets
  {
    const base = await ev(a => { const t = window.__L.taps(a.tap); return t.fail.length; }, prep);
    await ev(() => {
      const mk = (id, css, txt) => { const b = document.createElement('button'); b.id = id; b.type = 'button'; b.textContent = txt || 'x'; b.style.cssText = 'position:fixed;z-index:99999;padding:0;border:1px solid #888;background:#fff;color:#000;font-size:12px;' + css; document.body.appendChild(b); return b; };
      mk('__tp_small', 'left:20px;top:300px;width:20px;height:20px;');                  // 20 px: under 24 whatever stands next to it
      mk('__tp_flush1', 'left:100px;top:300px;width:40px;height:40px;');                // 40 px, flush with a neighbour: 24 px is enough only with 8 px clear
      mk('__tp_flush2', 'left:140px;top:300px;width:40px;height:40px;');
      mk('__tp_alone', 'left:20px;top:380px;width:40px;height:40px;');                  // 40 px with 8 px or more clear on every side: the exception
      mk('__tp_big', 'left:200px;top:380px;width:44px;height:44px;');                   // 44 px: fine
    });
    const t = await ev(a => window.__L.taps(a.tap), prep);
    const failed = t.fail.map(x => x.name).join(' | '), exc = t.exception.map(x => x.name).join(' | ');
    const hasF = id => t.fail.some(x => x.name.indexOf('#' + id) >= 0), hasE = id => t.exception.some(x => x.name.indexOf('#' + id) >= 0);
    await ev(() => document.querySelectorAll('[id^=__tp_]').forEach(e => e.remove()));
    const after = await ev(a => window.__L.taps(a.tap).fail.length, prep);
    chk(6, 'the tap-target sweep, on this touch screen, reports a 20 px button and a 40 px button flush with another, accepts a 40 px button 8 px clear of everything and a 44 px one, and is clean again once they are removed',
        hasF('__tp_small') && hasF('__tp_flush1') && hasF('__tp_flush2') && !hasF('__tp_alone') && hasE('__tp_alone') && !hasF('__tp_big') && !hasE('__tp_big') && after === base,
        'failures ' + base + ' -> ' + t.fail.length + ' (' + failed.split(' | ').filter(x => /__tp_/.test(x)).map(x => x.replace(/ ".*/, '')).join(', ') + '), exception: ' + exc.split(' | ').filter(x => /__tp_/.test(x)).map(x => x.replace(/ ".*/, '')).join(', ') + ' -> ' + after);
  }
  // -- overlap and covered
  {
    const base = await ev(() => ({ o: window.__L.overlaps(null).out.length, r: window.__L.sweepReach(null).bad.length, e: window.__L.sweepEach(null).bad.length }));
    await ev(() => {
      const mk = (id, left, top) => { const b = document.createElement('button'); b.id = id; b.type = 'button'; b.textContent = id; b.style.cssText = 'position:fixed;z-index:99999;width:100px;height:40px;left:' + left + 'px;top:' + top + 'px;background:#fff;color:#000;border:1px solid #888;'; document.body.appendChild(b); };
      mk('__ov_under', 100, 250); mk('__ov_over', 120, 260);
    });
    const d = await ev(() => ({ o: window.__L.overlaps(null).out, r: window.__L.sweepReach(null).bad, e: window.__L.sweepEach(null).bad }));
    const overlay = await ev(() => ({ o: window.__L.overlaps('#__ov_over').out.length, r: window.__L.sweepReach('#__ov_over').bad.filter(x => /__ov_under/.test(x.name)).length }));
    await ev(() => document.querySelectorAll('[id^=__ov_]').forEach(e => e.remove()));
    const after = await ev(() => ({ o: window.__L.overlaps(null).out.length, r: window.__L.sweepReach(null).bad.length, e: window.__L.sweepEach(null).bad.length }));
    chk(6, 'the overlap sweep reports two buttons stacked over each other, the reach sweeps report the one underneath as covered by the other, a declared overlay excuses it, and all is clean again once they are removed',
        d.o.some(x => /__ov_under/.test(x.a + x.b) && /__ov_over/.test(x.a + x.b)) && d.r.some(x => /__ov_under/.test(x.name) && /__ov_over/.test(x.by)) && d.e.some(x => /__ov_under/.test(x.name) && /__ov_over/.test(x.by)) &&
        overlay.o === base.o && overlay.r === 0 && after.o === base.o && after.r === base.r && after.e === base.e,
        'overlaps ' + base.o + ' -> ' + d.o.length + ', covered ' + base.r + ' -> ' + d.r.length + ' (each-control sweep ' + base.e + ' -> ' + d.e.length + '), with the overlay declared: ' + overlay.o + ' overlap(s), ' + overlay.r + ' covered -> ' + after.o + '/' + after.r + '/' + after.e);
  }
  // -- sideways scroll
  {
    const b0 = await ev(() => window.__L.overflow());
    await ev(() => { const d = document.createElement('div'); d.id = '__wide'; d.textContent = 'wide'; d.style.cssText = 'position:absolute;left:0;top:300px;width:' + (__L.vw + 240) + 'px;height:20px;background:#ccc'; document.body.appendChild(d); });
    const d = await ev(() => window.__L.overflow());
    await ev(() => document.getElementById('__wide').remove());
    const a = await ev(() => window.__L.overflow());
    chk(6, 'the sideways-scroll sweep reports a box wider than the screen (and names it), and is clean again once it is removed',
        b0.sw <= b0.iw && d.sw > d.iw && d.wide.some(x => /__wide/.test(x)) && a.sw <= a.iw, b0.sw + ' -> ' + d.sw + ' (' + d.wide.join('; ') + ') -> ' + a.sw + ' px in a ' + a.iw + ' px window');
  }
  // -- text cut off by its box
  {
    const b0 = await ev(() => window.__L.clippedText([]).length);
    await ev(() => {
      const c = document.createElement('div'); c.id = '__cut'; c.textContent = 'a long sentence that does not fit in a box sixty pixels wide'; c.style.cssText = 'position:fixed;left:20px;top:500px;width:60px;overflow:hidden;white-space:nowrap;font-size:14px;z-index:99999;background:#fff;color:#000';
      const e = document.createElement('div'); e.id = '__ell'; e.textContent = 'a long sentence that does not fit in a box sixty pixels wide'; e.style.cssText = 'position:fixed;left:20px;top:540px;width:60px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:14px;z-index:99999;background:#fff;color:#000';
      const s = document.createElement('div'); s.id = '__scroll'; s.textContent = 'a long sentence that does not fit in a box sixty pixels wide'; s.style.cssText = 'position:fixed;left:20px;top:580px;width:60px;overflow-x:auto;white-space:nowrap;font-size:14px;z-index:99999;background:#fff;color:#000';
      const p = document.createElement('div'); p.id = '__spill'; p.textContent = 'text sticking out of its own box'; p.style.cssText = 'position:fixed;left:20px;top:620px;width:60px;white-space:nowrap;font-size:14px;z-index:99999;background:#fff;color:#000';
      document.body.append(c, e, s, p);
    });
    const d = await ev(() => window.__L.clippedText([]).map(x => x.name + ' ' + x.why));
    await ev(() => document.querySelectorAll('#__cut, #__ell, #__scroll, #__spill').forEach(e => e.remove()));
    const a = await ev(() => window.__L.clippedText([]).length);
    chk(6, 'the clipped-text sweep reports text cut off by a box (overflow: hidden) and text sticking out of its own box, but not text that declares an ellipsis or scrolls, and is clean again once they are removed',
        d.some(x => /__cut/.test(x)) && d.some(x => /__spill/.test(x)) && !d.some(x => /__ell|__scroll/.test(x)) && b0 === a && d.length === b0 + 2, b0 + ' -> ' + d.length + ' (' + d.filter(x => /__/.test(x)).map(x => x.replace(/ ".*?"/, '')).join('; ') + ') -> ' + a);
  }
  // -- a popover hanging off the screen
  {
    const b0 = await ev(() => window.__L.panels().filter(p => !p.inside || !p.footOk).length);
    await ev(() => {
      const d = document.createElement('div'); d.id = '__pop'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'violator');
      d.style.cssText = 'position:fixed;z-index:99999;top:100px;left:' + (__L.vw - 60) + 'px;width:260px;height:120px;background:#fff;color:#000;border:1px solid #888';
      const b = document.createElement('button'); b.type = 'button'; b.textContent = 'last'; d.appendChild(b); document.body.appendChild(d);
    });
    const d = await ev(() => window.__L.panels().filter(p => /violator/.test(p.name)).map(p => p.left + '..' + p.right + ' inside=' + p.inside));
    await ev(() => document.getElementById('__pop').remove());
    const a = await ev(() => window.__L.panels().filter(p => !p.inside || !p.footOk).length);
    chk(6, 'the panel sweep reports a popover that runs off the right edge of the screen, and is clean again once it is removed', d.length === 1 && /inside=false/.test(d[0]) && a === b0, b0 + ' -> ' + d.join(';') + ' -> ' + a);
  }
  await ctx.close();
}

/* A window zoomed to 125 % can be 1099.2 px wide, which is neither "at most 1099" nor "at least 1100": no emulated size is ever a fraction, so
   this has a browser of its own at that scale. The globe's box had no height there once its height was the stage's (L113, before it shipped) */
async function zoomedCheck(chromium, srv) {
  const browser = await chromium.launch({ args: (H.GL_ARGS || []).concat(['--force-device-scale-factor=1.25', '--window-size=1099,900']) });
  try {
    const page = await (await browser.newContext({ viewport: null })).newPage();
    await page.route(u => u.origin !== new URL(srv.page).origin, r => r.abort());
    await page.goto(srv.page); await page.waitForSelector('#globe', { state: 'attached' }); await page.waitForTimeout(500);
    const z = await page.evaluate(() => { const r = document.querySelector('.viewport').getBoundingClientRect(); return { w: visualViewport.width, between: !matchMedia('(max-width: 1099px)').matches && !matchMedia('(min-width: 1100px)').matches, gw: Math.round(r.width), gh: Math.round(r.height), page: document.documentElement.scrollWidth - document.documentElement.clientWidth }; });
    chk(5, 'a window zoomed to 125 %, ' + z.w.toFixed(1) + ' px wide, between the two layouts: the globe is there, in one column (L113)', z.between && z.gw >= MIN_STAGE.w && z.gh >= 360 && z.page <= 0, 'globe ' + z.gw + ' x ' + z.gh + (z.between ? '' : ', NOT BETWEEN THEM'));
  } finally { await browser.close(); }
}

/* ---- main ---------------------------------------------------------------------------------------------------------------------------- */
(async () => {
  const t0 = Date.now();
  try { for (const f of fs.readdirSync(SCREENS)) if (/^layout-.*\.png$/.test(f)) fs.unlinkSync(path.join(SCREENS, f)); } catch (e) { /* no folder yet */ }
  const srv = await H.up({ target: 'new' });
  const { chromium } = H.playwright({ testFlag: false });
  const browser = await chromium.launch({ args: H.GL_ARGS });   // software WebGL: the page opens on its globe, which is a thing to measure

  for (const size of SIZES) {
    const ts = Date.now();
    try {
      {
        const { acc } = await walkSize(browser, srv, size, { sweeps: want(1) || want(2) || want(3) || want(4), structure: want(5) });
        // ---- group 1
        if (want(1)) chk(1, size.id + ': no horizontal page scroll in any of ' + acc.states.length + ' states x 2 schemes (' + acc.states.join(', ') + ')', acc.overflow.size === 0, acc.overflow.size ? summarise(acc.overflow) : 'scrollWidth <= the window width throughout');
        // ---- group 2
        if (want(2)) {
          chk(2, size.id + ': a tap at the centre of every control lands on it (page at its top, stage foot at the foot of the screen, stage top at the top, page foot; and each control in the middle of the screen)',
              acc.reach.size === 0 && acc.each.size === 0 && acc.controls >= 15, acc.reach.size || acc.each.size ? [summarise(acc.reach), summarise(acc.each)].filter(Boolean).join(' || ') : acc.controls + ' controls at most in one state' + (acc.controls < 15 ? ' - TOO FEW: the sweep is not seeing the page' : ''));
          chk(2, size.id + ': no two controls\' boxes overlap', acc.overlap.size === 0, acc.overlap.size ? summarise(acc.overlap) : 'none');
          chk(2, size.id + ': every popover and panel is inside the viewport and its last control can be reached', acc.panels.size === 0, acc.panels.size ? summarise(acc.panels) : 'all inside');
        }
        // ---- group 3
        if (want(3)) {
          chk(3, size.id + ': no visible text under ' + MIN_TEXT_PX + ' px', acc.small.size === 0 && acc.textSeen >= 60, acc.small.size ? summarise(acc.small) : acc.textSeen + ' text boxes at most in one state, none under ' + MIN_TEXT_PX + ' px' + (acc.textSeen < 60 ? ' - TOO FEW: the sweep is not seeing the page' : ''));
          chk(3, size.id + ': no text cut off by, or sticking out of, the box that is meant to hold it whole', acc.clipped.size === 0, acc.clipped.size ? summarise(acc.clipped) : 'none');
        }
        // ---- group 4
        if (want(4) && size.touch) {
          const exc = [...acc.exception.entries()].map(([k, v]) => k.replace(/ "/, ' "') + ' ' + v);
          const exm = [...acc.exempt.entries()].map(([k, v]) => k + ' (' + v + ')');
          chk(4, size.id + ': every control is 44 x 44 px, or at least 24 x 24 with 8 px clear of every other target', acc.taps.size === 0 && acc.tapFull > 0, acc.taps.size ? tapSummary(acc.taps) : acc.tapFull + ' controls are 44 x 44 or more; ' + acc.exception.size + ' rely on the exception; ' + acc.exempt.size + ' exempt',
              [acc.exception.size ? 'rely on the 24 px + 8 px exception: ' + exc.join('; ') : '', acc.exempt.size ? 'exempt (WCAG 2.5.8 inline / user-agent control): ' + exm.join('; ') : ''].filter(Boolean));
        }
      }
      if (want(5)) await timed('header loads', () => headerChecks(browser, srv, size));
      if (want(5) && size.id === '1099x800') await zoomedCheck(chromium, srv);
    } catch (e) { crashes.push(size.id + ': ' + String(e.stack || e.message).split('\n').slice(0, 3).join(' / ')); }
    console.log('  .. ' + size.id + ' measured in ' + ((Date.now() - ts) / 1000).toFixed(1) + ' s');
  }
  if (want(6)) { try { await selfTests(browser, srv); } catch (e) { crashes.push('self-tests: ' + String(e.stack || e.message).split('\n').slice(0, 3).join(' / ')); } }
  await browser.close();
  await srv.close();

  // ---- print, group by group
  for (const g of [1, 2, 3, 4, 5, 6]) {
    if (!want(g) || !OUT[g].length) continue;
    console.log('\n== ' + g + '. ' + GROUPS[g] + ' ==');
    for (const r of OUT[g]) {
      console.log('  ' + (r.ok ? 'PASS' : 'FAIL') + '  ' + r.name + (r.detail !== '' ? '   ' + r.detail : ''));
      if (VERBOSE || !r.ok || r.notes.length) for (const n of r.notes) console.log('          ' + n);
    }
  }
  if (crashes.length) { console.log('\nCOULD NOT MEASURE:'); for (const c of crashes) console.log('  FAIL  ' + c); }
  console.log('\npage errors: ' + (pageErrors.length ? pageErrors.slice(0, 6).join(' | ') : 'none'));
  if (VERBOSE) console.log('time by phase (ms): ' + Object.entries(TIMES).map(([k, v]) => k + ' ' + v).join(', '));
  const ok = fails === 0 && crashes.length === 0 && pageErrors.length === 0;
  console.log((passes + fails) + ' checks, ' + passes + ' passed, ' + (shots ? shots + ' picture' + (shots === 1 ? '' : 's') + ' in verification/screens/layout-*.png, ' : '') + 'in ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s');
  const partial = ONLY || SIZES_ONLY;
  if (ok && !partial) console.log('ALL CHECKS PASS');
  else if (ok) console.log('(a subset: the full run is the one that ends ALL CHECKS PASS)');
  else console.log((fails + crashes.length) + ' CHECK(S) FAILED' + (pageErrors.length ? '   PAGE ERRORS: ' + pageErrors.length : ''));
  process.exit(ok ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
