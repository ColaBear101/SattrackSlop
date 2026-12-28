/*
 * verify-visitor.js - the rebuilt page as a VISITOR gets it.
 *
 * Every other browser suite loads the page with window.__GT_TEST__ set (the harness does it for every context). With it, src/testing/
 * surface.ts brings the orbit planner and the AR view up EAGERLY, before it publishes window.__gt, so no other suite ever sees how a
 * visitor's planner arrives. A reviewer deleted scheduleSession() from src/main.ts and verify-custom (205 checks) and verify-planner-ui
 * (665) both still passed. This is the guard for that path. It opens the page with H.playwright({ testFlag: false }), the way a visitor
 * does, tracks every request, and says what was fetched and when.
 *
 * Eight groups, each measured on the page as it is (the chunk names are assets/<name>-<hash>.js):
 *   1  a fresh visitor on a desktop: the first answer before any planner chunk, the pill from the first paint, the planner's chunks
 *      once each when the browser idles, no AR chunk, no test surface, no transponder calculator (its chunk and its table, L63, are for
 *      whoever opens "Uplink and transponders"), nothing on the window, nothing in storage, nobody else asked;
 *      the report's footer states the version, the repository and the licence of the SatNOGS DB data, and no licence for the code (L49);
 *      and the control that a live visit does ask the page's own cache API (/api/tle/<n>), which group 4 says it does not under the snapshot
 *   2  a visitor with a saved orbit: it is listed once the planner is up, the record is not rewritten, the planner lists it
 *   3  the pill pressed at first paint, before the browser has idled: it opens when its chunks arrive; the page's own idle request,
 *      kept back and answered AFTER the press, starts nothing twice; Add; reload; the address bar
 *   4  ?tle=embedded: no planner chunk at all, nothing asked of any other origin or of /api/ (the path, not the origin: the API is the page's
 *      own), the pill and the note say why, the pill does nothing, the answer is the snapshot's, the OPEN picker has no Plan row
 *   5  a file of the planner that cannot be fetched, each of the six in turn (planner, plannerui, advisor, advisor-copy, parts, lifetime):
 *      no pill, no Plan row, no saved orbits listed, the record untouched, no page error
 *   6  the AR view, where a finger is the primary pointer, and nowhere else: a desktop and a touch laptop (a mouse is primary; the touch
 *      screen is only any-pointer) get nothing; two tablets (portrait 820x1180, landscape 1180x820) and a phone get its own chunk, once,
 *      after the first answer; on the phone, a child of <body>, inert, closed
 *   7  the weight of the first screen, which must not grow: its JavaScript (the entry chunk, and all of it), and everything the visit fetches
 *      from this origin (the globe's texture, the catalogue, the world map, the fonts, the stylesheet as well). The budget for the entry
 *      is 92 KB gzipped (ENTRY_BUDGET; 90 KB until the close-up, L72), and each figure is held to 5 % over its measurement
 *   8  a slow catalogue (kept back 3 s), on a desktop and on a phone: no planner chunk, and no AR chunk, is requested before the first
 *      answer. With the catalogue at hand the answer and the browser's first idle moment are milliseconds apart and that claim is a race;
 *      here the browser is idle at once and for 3 s, so a chunk that waited only for the browser is requested at once and seen
 *  10  forgetting what the page stored (L50): on an empty store the button's press says so and writes nothing; with one key of every kind the
 *      page keeps, the first press says what will go and writes nothing, Escape (with the focus on the button or off it), a blur and a press
 *      elsewhere stand it down, a double-click and a held Enter only arm it, and the second
 *      press leaves no gt.* / obs-* / tle:* / hist:* key (somebody else's key stays) and opens a page that writes nothing, without the site
 *      and the tab in its address; with site data blocked it says there is nothing to forget
 *
 * Nothing here compares with the old page (the old page had no chunks): the rebuilt page only, on the folder in GT_DIST (or dist/). GT_TARGET
 * unset means the rebuilt page; GT_TARGET=legacy is refused (exit 2), so that nothing here can "pass" having checked nothing.
 *   GT_TARGET=new GT_DIST=dist-v node verification/suites/verify-visitor.js            all groups
 *   GT_TARGET=new GT_DIST=dist-v node verification/suites/verify-visitor.js --only 1,7  just these (7 needs the page of group 1, and runs it)
 *
 * Waits are on conditions, each with a deadline of 15 s. What can only be said as "nothing happened" is said after 8 s of idle (the
 * page's own idle request gives up waiting at 4 s) or a short settle, and the measurement is printed. The ordering claims (answer, then
 * chunks) are read off the page's own clock: a MutationObserver and a PerformanceObserver installed before the page's first script, so a
 * loaded machine delaying this process cannot reorder them. The 6 s given to the planner's chunks after the first answer is the page's own
 * 4 s wait for an idle moment and 2 s: it assumes that 4 s (IDLE_TIMEOUT below) and moves with it. What the weight ceilings do not cover:
 * the gzip of a file is measured, the transfer (headers, the HTTP version, compression the real host chooses) is not.
 *
 * What the browser cannot be made to be, and what stands in for it: Playwright's hasTouch makes the touch screen the primary pointer (a phone,
 * a tablet), so a FINE primary pointer with a touch screen also attached is not a context option; group 6's touch laptop answers the one query
 * (any-pointer: coarse) as such a laptop does (see TOUCH_LAPTOP), and leaves the rest to the browser.
 */
'use strict';
const H = require('../lib/harness');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const argv = process.argv.slice(2);
const oi = argv.indexOf('--only');
const ONLY = oi >= 0 ? new Set((argv[oi + 1] || '').split(',').filter(Boolean)) : null;
const want = g => !ONLY || ONLY.has(String(g));

let fails = 0, passes = 0;
const allErrs = [];
function chk(name, ok, detail) {
  if (ok) passes++; else fails++;
  console.log('  ' + (ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' ? '   ' + detail : ''));
}
const note = s => console.log('        ' + s);

const WAIT = 15000;
const IDLE_SETTLE = 8000;          // "nothing is brought in that cannot be used": looked at after this long
/* The page asks the browser for idle time after the first answer and gives up waiting for it at 4 s (scheduleSession in the planner's session,
   ar.watch in the AR view's: { timeout: 4000 }). The budget below is that timeout and 2 s: it ASSUMES the 4 s, and the two numbers move together. */
const IDLE_TIMEOUT = 4000;
const BOOT_BUDGET = IDLE_TIMEOUT + 2000;   // the chunks are requested within this long of the first answer
const HOLD = 3000;                 // group 8: how long the catalogue is kept back (the page has nothing to show, and nothing to do, for that long)

/* ---- what a visitor's page is made of -------------------------------------------------------------------------------------------- */
/* The planner's own chunks. `lifetime` is also the Decay panel's (the drag integrator is shared), so on a desktop it is fetched at boot, with
   the Decay panel, and not by the planner: it is counted once for the whole visit and not ordered. */
const FAMILY = ['planner', 'plannerui', 'advisor', 'advisor-copy', 'parts'];
/* three.js is a chunk of its own since the realistic globe and the close-up (L71, L72) share it with the scene; realism, closeup and uploads
   are theirs, fetched only when they are asked for; catcolour and satcat are the catalogue's colours by class and CelesTrak's table for
   them (L76), fetched only when a colouring is chosen (verify-catcolour.js) */
const EXPECTED = FAMILY.concat(['lifetime', 'chunk', 'scene', 'sky-data', 'surface', 'Report', 'reporter', 'treaty2', 'index-client',
  'three.module', 'realism', 'closeup', 'uploads', 'catcolour', 'satcat', 'flight', 'xpdr']);
/* The transponder calculator (CHANGES-FROM-LEGACY.md, L63): its chunk, xpdr (in EXPECTED), and its table, a file of the page's own
   (assets/transponders-<hash>.json, fetched, not imported: a browser keeps a failed import() for the life of the page), are asked for
   when "Uplink and transponders" is first opened, never by a visit that does not open it. */
const XPDR_TABLE = /^\/assets\/transponders-[A-Za-z0-9_-]{8}\.json$/;
/* The downlink table and the picker's other names are files of the page's own too, fetched, not imported (L65): the downlink table once by
   every visit, after its first analysis (the box under the sky plot lists its downlinks), the other names only once something is typed
   into the picker, which a plain visit does not do. */
const TX_TABLE = /^\/assets\/transmitters-[A-Za-z0-9_-]{8}\.json$/, ALIAS_TABLE = /^\/assets\/aliases-[A-Za-z0-9_-]{8}\.json$/;
const pathOf = u => { try { return new URL(u, 'http://x').pathname; } catch (e) { return ''; } };
/* ...and the six files whose refusal takes the planner away (group 5). */
const REFUSED = FAMILY.concat(['lifetime']);
/* The two element-set sources the page asks directly when no cache API answers as itself (CHANGES-FROM-LEGACY 7). Nothing else. */
const ELEMENT_SET_HOSTS = ['celestrak.org', 'tle.ivanstanojevic.me'];
/* Everything the test surface, the planner or the AR view put on the window. A visitor has none of it. */
const FACADE = ['__gt', 'ARView', 'Planner', 'PlannerUI', 'Advisor', 'AdvisorCopy', 'Lifetime', '__host', '__planner', 'satellite',
  'Orbit3D', 'OrbitViz', 'THREE', 'SkyAR', 'WMM', '__GT_FAULT__'];
const SNAPSHOT_SENTENCE = 'The orbit planner is off in the assignment snapshot (?tle=embedded).';

/* An orbit in the planner's stored format (Planner.storable / sanitizeStore: the inputs only, in this key order), for the visitor who made
   one on an earlier visit. The epoch is fixed, so nothing here depends on the day. */
const ORBIT = { a: 6978.135, e: 0.001, i: 97.8, raan: 120.5, argp: 90, M: 0, epoch: Date.UTC(2026, 9, 1), am: 0.0043 };
const SEED = JSON.stringify({ v: 1, next: 2, items: [{ id: 'c1', name: 'Saved earlier', made: 1, el: ORBIT }] });
/* group 10: one key of every kind the page keeps (lib/forget.ts), and one of somebody else's on the same origin */
const LONDON = { lat: 51.5, lon: -0.12, altKm: 0.02, name: 'London', tz: 0, zone: 'Europe/London', where: 'England' };
const SEED_ALL = {
  'obs-site': JSON.stringify(LONDON), 'obs-recent': JSON.stringify([LONDON]), 'gt.prefs': JSON.stringify({ theme: 'dark', tab: 'map' }), 'gt.surface': 'vector',
  'gt.custom': SEED, 'gt.arlens': '60', 'gt.araim': 'head', 'gt.arradar': '0', 'gt.watch': '["25544"]', 'gt.xpdr': '{"24278":400}',
  'gt.arsky': '{"grid":false}', 'gt.arsats': '{"at":0,"s":[["ISS (ZARYA)","25544","",""]]}',
  'tle:25544': JSON.stringify({ l1: '', l2: '', src: 'celestrak', at: 0 }), 'hist:25544': JSON.stringify({ at: 0, P: [] }), 'someone-else': 'keep me'
};
const PAGE_KEY = /^(gt\.|obs-|tle:|hist:)/;

/* The chunk a URL is, by name: assets/<name>-<8 character hash>.js */
function chunkOf(url) {
  let p; try { p = new URL(url, 'http://x').pathname; } catch (e) { return null; }
  const m = /^\/assets\/(.+)-[A-Za-z0-9_-]{8}\.js$/.exec(p);
  return m ? m[1] : null;
}

/* ---- the page's own clock -------------------------------------------------------------------------------------------------------- */
/* Installed in every context before the page's first script. Records (all on performance.now(), which is also what a resource entry's
   startTime is on): when the first answer was on screen, when the pill was first in the page and whether it was shown, every resource
   request; and every call to localStorage's mutators and to history's (a custom orbit must never put sat=O.... in the address bar).
   With `hold`, the page's own requests for idle time are kept (not dropped) and never answered until window.__release() is called, so a
   press of the pill is certain to come before the browser has "idled", and the idle request can then be answered AFTER the press, as the
   order is when a visitor is quick. __release() hands them to the real requestIdleCallback, in the order they were made, and returns how
   many there were; v.ran counts the ones that have run. The seed, when there is one, is written first and so is not counted as a write. */
function RECORDER(o) {
  const v = window.__v = { answer: null, pill: null, pillShown: null, pillFirstHidden: false, res: [], writes: [], urls: [], held: 0, ran: 0 };
  if (o.hold && window.name !== 'gt-idle-ok') {
    const ric = window.requestIdleCallback, cic = window.cancelIdleCallback, held = [];
    window.__hold = true;
    window.requestIdleCallback = function (cb, opts) {
      if (!window.__hold) return ric.call(window, cb, opts);
      held.push([cb, opts]); v.held = held.length;
      return -held.length;                       // a kept request's id is negative, so that it is never a real one
    };
    window.cancelIdleCallback = function (id) { if (id < 0) held[-id - 1] = null; else cic.call(window, id); };
    window.__release = function () {
      window.__hold = false;
      const mine = held.splice(0).filter(Boolean);
      for (const [cb, opts] of mine) ric.call(window, function (d) { try { return cb.call(window, d); } finally { v.ran++; } }, opts);
      return mine.length;
    };
  }
  for (const m of ['setItem', 'removeItem', 'clear']) {
    const f = Storage.prototype[m];
    Storage.prototype[m] = function (k) { v.writes.push(m + ':' + (this === window.localStorage ? 'local' : 'session') + ':' + k); return f.apply(this, arguments); };
  }
  for (const m of ['pushState', 'replaceState']) {
    const f = History.prototype[m];
    History.prototype[m] = function (s, t, u) { if (u !== undefined && u !== null) v.urls.push(String(u)); return f.apply(this, arguments); };
  }
  const shown = p => !p.closest('[hidden]') && p.getClientRects().length > 0;
  const look = () => {
    const now = performance.now();
    if (v.answer === null) { const n = document.getElementById('totalbig'); if (n && /\d/.test(n.textContent || '')) v.answer = now; }
    const p = document.getElementById('planopen');
    if (p && v.pill === null) { v.pill = now; v.pillFirstHidden = !shown(p); }
    if (p && v.pillShown === null && shown(p)) v.pillShown = now;
    if (v.answer !== null && v.pillShown !== null) mo.disconnect();
  };
  const mo = new MutationObserver(look);
  mo.observe(document, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['hidden'] });
  new PerformanceObserver(l => { for (const e of l.getEntries()) v.res.push({ t: e.startTime, url: e.name }); }).observe({ type: 'resource', buffered: true });
}

/* A group that throws (a harness step that timed out because the machine stalled, say) is a FAILED check naming the step, not the end of the
   run: the contexts it opened are closed and the next group goes on. */
const opened = new Set();
async function group(n, fn) {
  try { await fn(); } catch (e) { chk('group ' + n + ' ran to its end', false, String((e && e.message) || e).split(/\r?\n/)[0].slice(0, 200)); }
  for (const c of opened) await c.close().catch(() => { /* already gone: it is cleanup */ });
  opened.clear();
}

/* The devices a visitor comes on. Playwright's hasTouch alone turns on (pointer: coarse) and (hover: none), so each of the three touch
   devices below has a finger as its primary pointer. What it cannot make is a FINE primary pointer with a touch screen also attached (a touch
   laptop): that is TOUCH_LAPTOP, below. */
const DESKTOP = { viewport: { width: 1400, height: 900 } };
const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true };
const TABLET = { viewport: { width: 820, height: 1180 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true };
const TABLET_LAND = { viewport: { width: 1180, height: 820 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true };
/* A desktop with a mouse (its primary pointer is fine) and a touch screen as well: Chromium reports (any-pointer: coarse) there and
   (pointer: coarse) not. The browser cannot be put in that state through the context's options (hasTouch makes the touch screen the primary
   pointer), so the one query is answered the way such a laptop answers it; the page's own (pointer: coarse) is left to the browser. */
function TOUCH_LAPTOP() {
  const mm = window.matchMedia.bind(window);
  window.matchMedia = q => { const r = mm(q); if (/any-pointer\s*:\s*coarse/.test(q)) Object.defineProperty(r, 'matches', { value: true }); return r; };
}
/* The catalogue is the one file the first answer waits for. Holding it back for HOLD ms leaves the page nothing to compute and the main thread
   idle, so the browser is "idle" at once and for a long time, which is the only way to see that a chunk is waited for the answer and not just for
   the browser: with the catalogue at hand the answer and the first idle moment are a few milliseconds apart and a race. */
const CATALOGUE = /\/assets\/catalogue-[A-Za-z0-9_-]{8}\.txt$/;

/* A visitor: a context with the recorder (and the seed, if there is one), a page that logs what it is asked for and what goes wrong. */
async function visit(browser, o) {
  o = o || {};
  const ctx = await browser.newContext(o.device || DESKTOP);
  if (o.seed) await ctx.addInitScript(s => { try { localStorage.setItem('gt.custom', s); } catch (e) { /* no storage: the seed is the check's, and it will say so */ } }, o.seed);
  /* a store with one key of every kind the page keeps (group 10), written once for the tab, so that the reload after forgetting does not bring it back */
  if (o.seedAll) await ctx.addInitScript(all => { try { if (sessionStorage.getItem('__seeded')) return; for (const k of Object.keys(all)) localStorage.setItem(k, all[k]); sessionStorage.setItem('__seeded', '1'); } catch (e) { /* the check says so */ } }, o.seedAll);
  if (o.laptop) await ctx.addInitScript(TOUCH_LAPTOP);
  await ctx.addInitScript(RECORDER, { hold: !!o.hold });
  opened.add(ctx);
  const page = await ctx.newPage();
  const w = { ctx, page, reqs: [], failed: [], errs: [], cons: [], opts: o };
  if (o.slow) await page.route(CATALOGUE, async r => { await new Promise(res => setTimeout(res, o.slow)); await r.fallback().catch(() => { /* the visit is over */ }); });
  page.on('request', r => w.reqs.push(r.url()));
  page.on('requestfailed', r => w.failed.push(r.url()));
  page.on('pageerror', e => w.errs.push(String((e && e.message) || e)));
  /* The offline profile refuses every third-party host and answers /api with 503, and the browser says so on the console; that is the
     profile, not the page. Anything else the page writes there is the page's. */
  page.on('console', m => { if (m.type() === 'error' && !/^Failed to load resource/.test(m.text())) w.cons.push(m.text()); });
  return w;
}
const count = (w, name) => w.reqs.filter(u => chunkOf(u) === name).length;
const clock = w => w.page.evaluate(() => window.__v);
const until = (page, fn, arg, ms) => page.waitForFunction(fn, arg === undefined ? null : arg, { timeout: ms || WAIT, polling: 100 }).then(() => true, () => false);
const answerOn = w => until(w.page, () => window.__v && window.__v.answer !== null);
const round = x => Math.round(x);
function noErrors(label, w, allow) {
  const cons = allow ? w.cons.filter(c => !allow.test(c)) : w.cons;
  chk(label + ': no page error, and nothing on the console but the refused resources' + (allow ? ' and the failed chunk' : ''), !w.errs.length && !cons.length,
    w.errs.length || cons.length ? w.errs.concat(cons).join(' | ').slice(0, 300) : 'none');
  allErrs.push(...w.errs);
}

/* The planner is up when the picker offers its row. Opens the picker, waits for the row, shuts it. */
async function plannerUp(w) {
  await H.openPicker(w.page);
  const ok = await until(w.page, () => !!document.getElementById('soptplan'));
  await H.closePicker(w.page);
  return ok;
}
/* The picker's count, read the way a person does (H.satCount: open it, look, shut it), after waiting for it to say what is asked: the picker
   is held open for the wait, since the count repaints when the planner brings the saved orbits in. Not a poll that opens and shuts it every
   quarter second: on a loaded machine each round costs more than the thing waited for. */
async function countIs(page, text) {
  const t0 = Date.now();
  await H.openPicker(page);
  const ok = await until(page, t => { const c = document.getElementById('satcount'); return !!c && c.textContent === t; }, text);
  await H.closePicker(page);
  const c = await H.satCount(page);
  return { ok: ok && c === text, c, ms: Date.now() - t0 };
}
const storeNow = page => page.evaluate(() => { try { return { keys: Object.keys(localStorage), rec: localStorage.getItem('gt.custom') }; } catch (e) { return { keys: null, rec: null }; } });
const visible = (page, sel) => page.evaluate(s => { const e = document.querySelector(s); return !!e && !e.closest('[hidden]') && e.getClientRects().length > 0; }, sel);

/* The weight of a file as a visitor's browser pays for it: gzipped (level 9, so the number is the same on every run), read over http. */
const gzCache = new Map();
async function gzBytes(srv, url) {
  const p = new URL(url, 'http://x').pathname;
  if (gzCache.has(p)) return gzCache.get(p);
  const res = await fetch(srv.url(p));
  const n = res.ok ? zlib.gzipSync(Buffer.from(await res.arrayBuffer()), { level: 9 }).length : null;
  gzCache.set(p, n);
  return n;
}
/* The page's own cache API (/api/tle/<n>, /api/history/<n>): the same origin as the page, so "nothing leaves the origin" cannot see it. */
const isApi = (srv, u) => u.startsWith(srv.origin + '/') && /^\/api\//.test(new URL(u).pathname);

/* ---- the ceilings of group 7 ------------------------------------------------------------------------------------------------------ */
/* Measured on the build these were written against (gzip level 9, bytes), then 5 % added: the weight must not grow. The entry is what the
   page cannot start without: the entry chunk, the Svelte runtime it shares with the lazy chunks (index-client), the tiny shared chunk of
   the rich-text renderer and the bundler's own helper (rolldown-runtime: the object a dynamic import of a shared chunk is handed, which
   the entry and the lifetime chunk both make; it was inside the entry chunk until the decay history's direct fetch and CelesTrak's page
   reader left it (CHANGES-FROM-LEGACY.md, L68), and with them the lifetime chunk's last import from it); the 92 KB budget (ENTRY_BUDGET) is for
   that sum (the report below the first screen, the element-set client and the planner are chunks of their own). */
/* total: index, scene, sky-data, lifetime, and the Decay panel's own life and draw-life (counted whether or not the visit fetched them: see
   DECAY_OWN). The downlink table was a chunk counted here until it became a file of its own (L65): it is data now, weighed under all. */
const ENTRY_GRAPH = ['index', 'index-client', 'rich', 'rolldown-runtime'];
/* fetched when the section is near, or at idle, or on the first ask of the API: which comes first depends on the layout and the machine, so
   each is counted whether or not the visit fetched it */
const DECAY_OWN = ['life', 'draw-life', 'Report', 'reporter', 'treaty2', ...ENTRY_GRAPH];
/* all: every file of this origin the visit fetches, of any kind (the JavaScript above; the stylesheet; the catalogue and the world map; the six
   fonts; the globe's maps, the images that are most of the weight: since L98 the Realistic surface's clouds, Milky Way, Moon, day and night maps), the planner's own five chunks and its stylesheet apart. Images
   and woff2 do not shrink under gzip, so the figure is what the browser pays for them too. */
/* entry and total re-measured with the owner's agreement when the realistic globe, the close-up and the reader's models came (CHANGES-FROM-LEGACY.md,
   L71-L73): the entry 89992 (the Close-up button and what calls its chunk), the total 327910 (three.js a chunk of its own, the scene's hooks, the
   Report's Forget for the models); the budget for the entry, which binds, raised from 90 to 92 KB at the same time (ENTRY_BUDGET) */
/* total and all re-measured with the owner's agreement once the opening view was trimmed (CHANGES-FROM-LEGACY.md, L101): the Realistic surface,
   the page's opening surface since L98, brings its own chunks (realism, look-glsl, moon, attitude, RealNote: total 356120, was 327910 on Blue
   Marble & city lights) and its maps (the clouds, the Milky Way's 2048, the Moon, and the day and night maps it draws on: all 2733481, was
   1324275, and 6066 kB before L101's trims); the entry keeps its measurement, since the 92 KB budget binds below its ceiling */
const MEASURED = { entry: 89992, total: 335980, all: 2733481 };   // total was 356120 until the downlink table (20140 bytes) stopped being a chunk (L65): taken off, so that the ceiling came down with it; it was 327910 and all 1324275 until L101; all was 1194100 before the city lights (132570 bytes) became a file of the page's own   // entry was 87601 (index 68948 + index-client 18441 + rich 212), and 83274 (index 64538 + index-client 18483 + rich 253) until the pass list's day headers (CHANGES-FROM-LEGACY.md, L55) took it 163 bytes past the ceiling 5 % above that; total was 309367
const ENTRY_BUDGET = 92000;                                        // the budget that binds for the entry: 90 KB until L71-L73
const CEIL = { entry: Math.ceil(MEASURED.entry * 1.05), total: Math.ceil(MEASURED.total * 1.05), all: Math.ceil(MEASURED.all * 1.05), entryMeasured: MEASURED.entry, totalMeasured: MEASURED.total, allMeasured: MEASURED.all };
const kB = n => (n / 1000).toFixed(1) + ' kB';
const kindOf = p => /\.js$/.test(p) ? 'JavaScript' : /\.css$/.test(p) ? 'stylesheet' : /\.(woff2?|ttf)$/.test(p) ? 'fonts' : /\.(jpe?g|png|webp|svg|ico|gif)$/.test(p) ? 'images' : /\.html?$/.test(p) ? 'page' : 'data';

/* The old page had no chunks, so there is nothing here to run against it. Unset, GT_TARGET means the rebuilt page (the harness's own default is the
   old one, and `npm run visitor` by hand must not check nothing and exit 0, which reads as a pass); GT_TARGET=legacy is refused, non-zero. */
if (!process.env.GT_TARGET) process.env.GT_TARGET = 'new';

(async () => {
  if (H.targetName() !== 'new') {
    console.error('verify-visitor checks the rebuilt page as a visitor gets it, and the old page has no chunks to check: run it with GT_TARGET=new (GT_DIST=<build folder>, or dist/)');
    process.exit(2);
  }
  const srv = await H.up();
  const { chromium } = H.playwright({ testFlag: false });
  const browser = await chromium.launch();
  const t0 = Date.now();

  /* ---- 0. what the build is made of, so that "not requested" can never pass because a chunk was renamed ------------------------- */
  console.log('\n0. The build: the chunks these checks are about exist, once each');
  {
    const index = await (await fetch(srv.page)).text();
    const entry = (/<script[^>]+type="module"[^>]+src="([^"]+)"/.exec(index) || [])[1];
    chk('index.html loads one module script, the entry chunk', !!entry && chunkOf(srv.origin + entry) === 'index', entry || 'none');
    if (srv.root) {
      const byName = {};
      for (const f of fs.readdirSync(path.join(srv.root, 'assets')).filter(f => f.endsWith('.js'))) (byName[chunkOf('/assets/' + f)] = byName[chunkOf('/assets/' + f)] || []).push(f);
      chk('every chunk the checks below name is one file in the build (a rename would make each "not requested" vacuous; the "requested once" checks prove the planner\'s and the AR view\'s names on the wire)',
        EXPECTED.every(n => (byName[n] || []).length === 1), EXPECTED.map(n => n + ' ' + ((byName[n] || []).join(',') || 'MISSING')).join('  '));
      const tables = fs.readdirSync(path.join(srv.root, 'assets')).filter(f => XPDR_TABLE.test('/assets/' + f));
      chk('...and the transponder table is one file of its own (assets/transponders-<hash>.json), so that "not requested" below means something', tables.length === 1, tables.join(', ') || 'MISSING');
      const files = re => fs.readdirSync(path.join(srv.root, 'assets')).filter(f => re.test('/assets/' + f));
      chk('...and so are the downlink table and the other names (assets/transmitters-<hash>.json, assets/aliases-<hash>.json), with no chunk of either',
        files(TX_TABLE).length === 1 && files(ALIAS_TABLE).length === 1 && !byName.transmitters && !byName.aliases,
        files(TX_TABLE).concat(files(ALIAS_TABLE)).join(', ') + '; chunks: ' + ((byName.transmitters || []).concat(byName.aliases || []).join(', ') || 'none'));
    } else note('(GT_URL: the build\'s files cannot be listed; the "requested once" checks prove the names on the wire)');
  }

  /* ---- 1 and 7. a fresh visitor, desktop ------------------------------------------------------------------------------------------ */
  if (want(1) || want(7)) await group('1/7', async () => {
    console.log('\n1. A fresh visitor on a desktop (fine pointer, empty storage)');
    const w = await visit(browser);
    await w.page.goto(srv.page, { waitUntil: 'load' });
    const answered = await answerOn(w);
    const got = answered ? await w.page.evaluate(() => document.getElementById('totalbig').textContent.trim()) : '';
    const famSeen = await until(w.page, f => f.every(n => window.__v.res.some(r => new RegExp('/assets/' + n + '-[A-Za-z0-9_-]{8}\\.js$').test(r.url))), FAMILY);
    const up = await plannerUp(w);
    const v = await clock(w);
    const t = n => v.res.filter(r => chunkOf(r.url) === n).map(r => r.t);
    const first = Math.min.apply(null, FAMILY.map(n => Math.min.apply(null, t(n).concat([Infinity]))));
    const last = Math.max.apply(null, FAMILY.map(n => Math.max.apply(null, t(n).concat([-Infinity]))));

    if (want(1)) {
      chk('the first answer is on screen (#totalbig reads a number)', answered && /\d/.test(got), got || 'never');
      chk('...before any planner chunk has been requested', v.answer !== null && first !== Infinity && v.answer < first,
        'answer at ' + round(v.answer) + ' ms, the first planner chunk at ' + round(first) + ' ms (+' + round(first - v.answer) + ' ms)');
      chk('#planopen is in the page, and shown, from the first paint (never seen hidden, shown before the first answer and any planner chunk)',
        v.pillShown !== null && !v.pillFirstHidden && v.pillShown <= v.answer && v.pillShown < first,
        'pill shown at ' + (v.pillShown === null ? 'never' : round(v.pillShown) + ' ms') + ', first answer at ' + round(v.answer) + ' ms');
      chk('...and is visible now', await w.page.isVisible('#planopen'));
      const counts = FAMILY.map(n => n + ' ' + count(w, n));
      chk('the planner\'s five chunks (planner, plannerui, advisor, advisor-copy, parts) are each requested exactly once', famSeen && FAMILY.every(n => count(w, n) === 1), counts.join(', '));
      chk('...all after the first answer, and within ' + BOOT_BUDGET / 1000 + ' s of it (the browser idles)', famSeen && first > v.answer && last - v.answer <= BOOT_BUDGET,
        'first +' + round(first - v.answer) + ' ms, last +' + round(last - v.answer) + ' ms after the answer; the last at ' + round(last) + ' ms from navigation');
      const tl = t('lifetime');
      chk('lifetime is requested exactly once for the whole visit (the Decay panel and the planner share the chunk, so which of them asks first depends on where the Decay section sits)', count(w, 'lifetime') === 1,
        count(w, 'lifetime') + ' request, at ' + (tl.length ? round(tl[0]) + ' ms (' + (tl[0] < v.answer ? 'before' : 'after') + ' the answer)' : 'never'));
      chk('the planner is up: the picker offers its Plan row (the idle request was answered, init ran)', up);
      /* The report's footer ends with the credits (CHANGES-FROM-LEGACY.md, L49): package.json's version as Vite wrote it in, the repository,
         and the licence of the SatNOGS DB data the page carries (the catalogue's element sets from its TLE list, the transmitter table, and
         L61's alternative names, data/aliases.json); it names no licence for the code, which is MIT (the repository's LICENSE and
         package.json say so; the page need not). A paragraph of its own with no span in it, so the four spans golden reads (foot[])
         are the same four; the links are links only, and the host check below covers a visit with them in the page. */
      const creditShown = await until(w.page, () => { const p = document.getElementById('footcredit'); return !!p && p.getClientRects().length > 0; });
      const cr = await w.page.evaluate(() => {
        const p = document.getElementById('footcredit');
        return p ? { text: p.textContent.replace(/\s+/g, ' ').trim(), links: [...p.querySelectorAll('a')].map(a => [a.getAttribute('href'), a.textContent.trim()]),
          spans: p.querySelectorAll('span').length, footSpans: document.querySelectorAll('#report footer span').length, inFooter: !!p.closest('#report footer') } : null;
      });
      const version = require('../../package.json').version;
      const WANT = 'Ground Track Console ' + version + ' · github.com/ColaBear101/SattrackSlop · Data: SatNOGS DB (element sets, transmitters, alternative names), CC BY-SA 4.0';
      chk('the report\'s footer states the version (' + version + ', package.json\'s), the repository and "Data: SatNOGS DB (element sets, transmitters, alternative names), CC BY-SA 4.0", with links to the repository, SatNOGS DB and the licence, and no licence for the code; no span in it, and the footer\'s four spans are still four',
        creditShown && !!cr && cr.inFooter && cr.text === WANT && !/\bMIT\b|licen[cs]e/i.test(cr.text) && cr.spans === 0 && cr.footSpans === 4
          && JSON.stringify(cr.links) === JSON.stringify([['https://github.com/ColaBear101/SattrackSlop', 'github.com/ColaBear101/SattrackSlop'], ['https://db.satnogs.org/', 'SatNOGS DB'], ['https://creativecommons.org/licenses/by-sa/4.0/', 'CC BY-SA 4.0']]),
        JSON.stringify(cr));
      /* the control for the claim of group 4: it only means something if the page, not embedded, does ask its API (the offline profile answers 503,
         which the page reads as "no API here"; the request was made all the same) */
      const apiPaths = w.reqs.filter(u => isApi(srv, u)).map(u => new URL(u).pathname);
      chk('the page, live, asks its own cache API for the element set (/api/tle/<n>): the control for group 4, where under ?tle=embedded it must not', apiPaths.some(p => /^\/api\/tle\//.test(p)), apiPaths.join(' ') || 'none');
      chk('the AR chunk is not requested (a fine pointer is offered the desktop\'s AR, L90, whose chunk is fetched at its first press, not before)', count(w, 'chunk') === 0, 'chunk requests: ' + count(w, 'chunk'));
      chk('the test surface chunk is not requested', count(w, 'surface') === 0, 'surface requests: ' + count(w, 'surface'));
      const tablesAsked = w.reqs.filter(u => XPDR_TABLE.test(pathOf(u))).length;
      chk('the transponder calculator\'s chunk (xpdr) and its table (transponders) are not requested: nobody opened "Uplink and transponders" (L63)', count(w, 'xpdr') === 0 && tablesAsked === 0,
        'xpdr requests: ' + count(w, 'xpdr') + ', transponders requests: ' + tablesAsked);
      const txAsked = w.reqs.filter(u => TX_TABLE.test(pathOf(u))).length, aliasAsked = w.reqs.filter(u => ALIAS_TABLE.test(pathOf(u))).length;
      chk('the downlink table is fetched once (a file of its own, L65), and the other names and their finder not at all: nobody typed into the picker',
        txAsked === 1 && aliasAsked === 0 && count(w, 'alias') === 0, 'transmitters ' + txAsked + ', aliases ' + aliasAsked + ', alias ' + count(w, 'alias'));
      const win = await w.page.evaluate(n => n.map(k => k + ':' + typeof window[k]), FACADE);
      chk('nothing of the facade is on the window (' + FACADE.join(', ') + ')', win.every(s => /:undefined$/.test(s)), win.filter(s => !/:undefined$/.test(s)).join(' ') || 'all undefined');
      /* L90: a desktop is offered AR, the sky drawn on the screen and looked round with the mouse; the view comes in at the press, so until then it is not in the page */
      chk('#arbtn is visible (the desktop\'s AR, L90), and the AR view is not in the page at all until it is pressed', (await visible(w.page, '#arbtn')) && (await w.page.evaluate(() => document.getElementById('arview') === null)));
      const hosts = [...new Set(w.reqs.map(u => { try { const x = new URL(u); return /^https?:$/.test(x.protocol) && x.origin !== srv.origin ? x.hostname : null; } catch (e) { return null; } }).filter(Boolean))];
      chk('no host is contacted but the two element-set sources the page asks when no cache API answers (CelesTrak and its mirror)', hosts.every(h => ELEMENT_SET_HOSTS.includes(h)),
        hosts.join(', ') || 'none');
      /* the globe opens on the Realistic surface since L98 (it opened on the old page's own default, "Blue Marble & city lights", until then), from
         files of the page's own: its 2048 day map (Blue Marble Next Generation), the city lights (a GIBS mosaic the old page fetched at every
         start), the look's chunk and its cloud map; the 500 m tiles from NASA only close up, so nothing from NASA at the opening view */
      const lights = w.reqs.filter(u => /\/assets\/citylights-2048-[A-Za-z0-9_-]{8}\.jpg$/.test(u)), marble = w.reqs.filter(u => /\/assets\/bmng-2048-[A-Za-z0-9_-]{8}\.jpg$/.test(u));
      const realism = w.reqs.filter(u => /\/assets\/realism-[A-Za-z0-9_-]{8}\.js$/.test(u)), clouds = w.reqs.filter(u => /\/assets\/clouds-\d+-[A-Za-z0-9_-]{8}\.(jpg|webp)$/.test(u));
      const surface = await w.page.evaluate(() => { const r = document.querySelector('input[name=globesurf]:checked'); return r ? r.value : null; });
      /* L80: the globe opens plain, as a visitor gets it (the test surface puts the old page's switches back for the other suites) */
      const plain = await w.page.evaluate(() => {
        const on = id => { const e = document.getElementById(id); return e ? e.checked : null; };
        const t = document.querySelector('.trailseg .trl[aria-pressed="true"]');
        return { trail: t ? t.dataset.t : null, catalogue: on('o3cloud'), footprint: on('o3fov'), pin: on('o3site'), earth: on('o3earth2'),
          inPanel: !!document.querySelector('#layersMenu .trailseg'), overGlobe: !!document.querySelector('.controls > .trailseg') };
      });
      chk("the globe opens with the trail off and the catalogue, the footprint and the observer's pin switched off, the Earth on, the trail's buttons in the Layers panel (L80)",
        plain.trail === 'off' && plain.catalogue === false && plain.footprint === false && plain.pin === false && plain.earth === true && plain.inPanel && !plain.overGlobe,
        JSON.stringify(plain));
      chk('the globe opens on the Realistic surface (L98) from files of its own: its chunk once, a cloud map once, the lights once, the 2048 day map once, and nothing from NASA',
        surface === 'real' && realism.length === 1 && clouds.length === 1 && !w.reqs.some(u => /\/clouds\/\d/.test(u)) && lights.length === 1 && marble.length === 1 && !w.reqs.some(u => /gibs|nasa/i.test(u)),
        'surface ' + surface + ', realism ' + realism.length + ', clouds ' + clouds.length + ', lights ' + lights.length + ', day map ' + marble.length);
      const st = await storeNow(w.page);
      chk('localStorage is empty after the page has settled', Array.isArray(st.keys) && st.keys.length === 0, JSON.stringify(st.keys));
      chk('...and nothing was written to or removed from any storage, by the page or by the planner', v.writes.length === 0, v.writes.join(' ') || 'none');
      noErrors('group 1', w);
    }
    if (want(7)) {
      console.log('\n7. The weight of the first screen: its JavaScript, and everything else it fetches from this origin (a ceiling 5 % above each measurement; the budget for the entry chunk is ' + ENTRY_BUDGET / 1000 + ' KB gzipped)');
      const files = [...new Set(w.reqs.filter(u => chunkOf(u) !== null && !FAMILY.includes(chunkOf(u)) && !['chunk', 'surface'].includes(chunkOf(u))))];
      const sizes = [];
      for (const u of files) sizes.push({ name: chunkOf(u), gz: await gzBytes(srv, u) });
      /* The Decay panel's own chunks are fetched when its section is near enough to view, which depends on the layout and the machine: counted
         whether or not this visit fetched them, so that the number is the same on every run and a chunk that grows is seen on every run. */
      for (const n of DECAY_OWN) {
        const f = srv.root && fs.readdirSync(path.join(srv.root, 'assets')).find(x => chunkOf('/assets/' + x) === n);
        if (f && !sizes.some(x => x.name === n)) sizes.push({ name: n, gz: await gzBytes(srv, '/assets/' + f), unfetched: true });
      }
      const total = sizes.reduce((s, x) => s + x.gz, 0);
      const entry = { gz: sizes.filter(x => ENTRY_GRAPH.includes(x.name)).reduce((s, x) => s + x.gz, 0), n: sizes.filter(x => ENTRY_GRAPH.includes(x.name)).length };
      note(sizes.sort((a, b) => b.gz - a.gz).map(x => x.name + ' ' + (x.gz / 1000).toFixed(1) + ' kB' + (x.unfetched ? ' (not fetched by this visit)' : '')).join(', '));
      chk('the entry (the entry chunk, the Svelte runtime it shares, the rich-text chunk and the bundler\'s helper) is no heavier than ' + (CEIL.entry / 1000).toFixed(1) + ' kB gzipped (measured ' + (CEIL.entryMeasured / 1000).toFixed(1) + ' kB, +5 %), and is within the ' + ENTRY_BUDGET / 1000 + ' kB budget', entry.n === ENTRY_GRAPH.length && entry.gz <= CEIL.entry && entry.gz <= ENTRY_BUDGET,
        'now ' + (entry.gz / 1000).toFixed(2) + ' kB gzipped in ' + entry.n + ' files; the ' + ENTRY_BUDGET / 1000 + ' kB budget is ' + (entry.gz <= ENTRY_BUDGET ? 'met' : 'NOT met'));
      chk('all the first screen\'s JavaScript (what the visitor fetched, and the Decay panel\'s own chunks whether or not this visit was near enough to fetch them) but the planner\'s five chunks is no heavier than ' + (CEIL.total / 1000).toFixed(1) + ' kB gzipped (measured ' + (CEIL.totalMeasured / 1000).toFixed(1) + ' kB, +5 %)', total <= CEIL.total,
        'now ' + (total / 1000).toFixed(2) + ' kB (' + total + ' bytes) in ' + sizes.length + ' files');
      /* The weight of everything else the first screen fetches. The JavaScript is not the heaviest part of it: the globe's texture alone is more
         than the JavaScript of the entry chunk, and a scene that asked for a larger tier of it would cost the visitor megabytes. Every distinct file of
         this origin the visit asked for, but the planner's own (five chunks and the stylesheet that comes with `parts`) and the page's API, and the
         Decay panel's own two chunks always counted (as above). A file the server does not have (a favicon) is no weight. */
      const everyone = [...new Set(w.reqs.filter(u => u.startsWith(srv.origin + '/') && !isApi(srv, u)).map(u => new URL(u).pathname))]
        .filter(p => !FAMILY.includes(chunkOf(p)) && !/^\/assets\/parts-[A-Za-z0-9_-]{8}\.css$/.test(p));
      const weigh = [];
      for (const p of everyone) { const gz = await gzBytes(srv, p); if (gz !== null) weigh.push({ p, gz, kind: kindOf(p) }); }
      for (const x of sizes.filter(s => s.unfetched)) weigh.push({ p: x.name, gz: x.gz, kind: 'JavaScript' });
      const byKind = {};
      for (const x of weigh) byKind[x.kind] = (byKind[x.kind] || 0) + x.gz;
      const everything = weigh.reduce((s, x) => s + x.gz, 0);      note(Object.keys(byKind).sort((a, b) => byKind[b] - byKind[a]).map(k => k + ' ' + kB(byKind[k])).join(', ') + '; the largest: ' + weigh.slice().sort((a, b) => b.gz - a.gz).slice(0, 3).map(x => x.p.replace(/^\/assets\//, '') + ' ' + kB(x.gz)).join(', '));
      chk('everything the first screen fetches from this origin (the JavaScript above and the stylesheet, the catalogue, the world map, the fonts and the globe\'s texture; not the planner\'s five chunks and its stylesheet) is no heavier than ' + kB(CEIL.all) + ' gzipped (measured ' + kB(CEIL.allMeasured) + ', +5 %)',
        everything <= CEIL.all, 'now ' + kB(everything) + ' (' + everything + ' bytes) in ' + weigh.length + ' files');
      /* what strictly came before the first planner chunk is printed as well, for whoever lowers the ceilings; it depends on when the browser idles, so it is not asserted */
      const order = w.reqs.filter(u => chunkOf(u) !== null);
      const cut = order.findIndex(u => FAMILY.includes(chunkOf(u)));
      note('fetched before the first planner chunk: ' + order.slice(0, cut < 0 ? order.length : cut).map(chunkOf).join(', '));
    }
    await w.ctx.close();
  });

  /* ---- 2. a visitor with a saved orbit ----------------------------------------------------------------------------------------------- */
  if (want(2)) await group(2, async () => {
    console.log('\n2. A visitor with one saved orbit');
    const w = await visit(browser, { seed: SEED });
    await w.page.goto(srv.page, { waitUntil: 'load' });
    await answerOn(w);
    const c = await countIs(w.page, '2,158 + 1 of yours');
    chk('once the planner is up the picker counts "2,158 + 1 of yours" (the saved orbit is restored without anything being pressed)', c.ok, '"' + c.c + '" after ' + c.ms + ' ms');
    await H.openPicker(w.page);
    const rows = await w.page.evaluate(() => [...document.querySelectorAll('#satlist li')].slice(0, 4).map(l => ({ cls: l.className.replace(/svelte-\w+/g, '').trim(), role: l.getAttribute('role'), nm: (l.querySelector('.nm') || l).textContent.trim(), tag: (l.querySelector('.tag') || {}).textContent || null })));
    chk('the picker lists it under "Your orbits" (a group heading, then li.cu with its name and the tag), and the catalogue under its own', rows.length >= 3 && rows[0].cls === 'grp' && rows[0].nm === 'Your orbits' && /\bcu\b/.test(rows[1].cls) && rows[1].nm === 'Saved earlier' && rows[1].tag === 'custom' && rows[2].cls === 'grp' && rows[2].nm === 'Catalogue',
      JSON.stringify(rows.map(r => r.cls + ':' + r.nm + (r.tag ? '/' + r.tag : ''))));
    chk('...and offers the Plan row, last', await w.page.evaluate(() => { const l = [...document.querySelectorAll('#satlist li[role=option]')]; return !!l.length && l[l.length - 1].id === 'soptplan'; }));
    await H.closePicker(w.page);
    let st = await storeNow(w.page);
    let v = await clock(w);
    chk('the saved record is byte-identical to what was seeded, and is not rewritten (no write, no removal)', st.rec === SEED && v.writes.length === 0, (st.rec === SEED ? 'identical' : 'CHANGED') + '; writes: ' + (v.writes.join(' ') || 'none'));
    await w.page.click('#planopen');
    const opened = await until(w.page, () => { const p = document.getElementById('planner'); return !!p && !p.hidden && document.getElementById('planopen').getAttribute('aria-expanded') === 'true'; });
    const list = await w.page.evaluate(() => [...document.querySelectorAll('#pl-saved-list li')].map(l => l.textContent.replace(/\s+/g, ' ').trim()));
    chk('#planopen opens the planner, and #pl-saved-list lists the saved orbit', opened && list.length === 1 && /^Saved earlier/.test(list[0]), list.join(' | ') || 'no rows');
    st = await storeNow(w.page); v = await clock(w);
    chk('...the record is still byte-identical, and nothing was written', st.rec === SEED && v.writes.length === 0 && st.keys.length === 1, st.keys.join(',') + '; writes: ' + (v.writes.join(' ') || 'none'));
    chk('...and each planner chunk was requested once only (the pill after the idle request does not fetch again)', FAMILY.every(n => count(w, n) === 1) && count(w, 'lifetime') === 1, FAMILY.concat(['lifetime']).map(n => n + ' ' + count(w, n)).join(', '));
    noErrors('group 2', w);
    await w.ctx.close();
  });

  /* ---- 3. the pill pressed at first paint --------------------------------------------------------------------------------------------- */
  if (want(3)) await group(3, async () => {
    console.log('\n3. The pill pressed at first paint, before the browser has idled');
    const w = await visit(browser, { hold: true });
    await w.page.goto(srv.page, { waitUntil: 'commit' });
    await w.page.waitForSelector('#planopen', { state: 'visible', timeout: WAIT });
    const before = FAMILY.reduce((s, n) => s + count(w, n), 0);
    const answeredAtPress = await w.page.evaluate(() => window.__v.answer !== null);
    await w.page.click('#planopen');
    chk('no planner chunk had been requested when the pill was pressed (so the press is what brings the planner)', before === 0, 'requests at the press: ' + before + '; the first answer was ' + (answeredAtPress ? '' : 'not yet ') + 'on screen');
    /* The page's own request for idle time is made once the first answer is committed, and was kept: answered NOW, after the press, while the
       planner is on its way (or just up). That is the order a quick visitor makes, and the one in which the planner could be started twice. */
    const kept = await until(w.page, () => window.__v.held >= 1);
    const released = kept ? await w.page.evaluate(() => window.__release()) : 0;
    const ranAll = kept && await until(w.page, n => window.__v.ran >= n, released);
    const opened = await until(w.page, () => { const p = document.getElementById('planner'); return !!p && !p.hidden && document.getElementById('planopen').getAttribute('aria-expanded') === 'true' && document.activeElement && document.activeElement.id === 'pl-name'; });
    const s = await w.page.evaluate(() => ({ hidden: (document.getElementById('planner') || {}).hidden, exp: document.getElementById('planopen').getAttribute('aria-expanded'), focus: document.activeElement && document.activeElement.id }));
    chk('the planner opens once its chunks arrive: #planner shown, #planopen aria-expanded=true, the focus on #pl-name', opened, JSON.stringify(s));
    chk('the page\'s own request for idle time was kept until after the press and then answered (its callback ran), so the idle request did come second', kept && released >= 1 && ranAll, released + ' kept request(s) answered after the press; ' + (kept && ranAll ? 'all ran' : 'not run'));
    const dom = await w.page.evaluate(() => ({ panels: document.querySelectorAll('#planner').length, live: document.querySelectorAll('#pl-live').length, names: document.querySelectorAll('#pl-name').length }));
    chk('...each of its chunks fetched once, whoever asked first (the press, then the idle request), and the planner is in the page once', FAMILY.every(n => count(w, n) === 1) && dom.panels === 1 && dom.live === 1 && dom.names === 1,
      FAMILY.map(n => n + ' ' + count(w, n)).join(', ') + '; ' + JSON.stringify(dom));
    await w.page.fill('#pl-name', 'Made at first paint');
    await w.page.click('#pl-add');
    const added = await until(w.page, () => /Added/.test((document.getElementById('pl-status') || {}).textContent || ''));
    const status = await w.page.evaluate(() => (document.getElementById('pl-status') || {}).textContent.replace(/\s+/g, ' ').trim());
    /* A planner started twice (the press, then the idle request) is a controller that answers one press twice: the second Add finds the name taken and
       says "Not added: ... is already a name", where the first said Added. Nothing else of the page shows a second start. */
    chk('Add (a name typed, #pl-add pressed once) adds an orbit: the status line says Added (and not "Not added: ... already a name", which is what a planner started twice says)', added && /^Added /.test(status), status.slice(0, 120));
    const chip = await w.page.evaluate(() => { const c = document.getElementById('customchip'); return { shown: !!c && !c.closest('[hidden]') && c.getClientRects().length > 0, text: c ? c.textContent.trim() : '' }; });
    chk('...and the header shows the Custom orbit chip', chip.shown && /Custom orbit/.test(chip.text), JSON.stringify(chip));
    const rec = JSON.parse((await storeNow(w.page)).rec || 'null');
    chk('...and it is saved (gt.custom holds one orbit, named as typed)', !!rec && rec.items.length === 1 && rec.items[0].name === 'Made at first paint', rec ? rec.items.map(i => i.id + ' ' + i.name).join(',') : 'no record');
    let v = await clock(w);
    chk('the address bar does not carry sat=O... after Add (the placeholder is nobody\'s number)', !/[?&]sat=O/i.test(w.page.url()) && !v.urls.some(u => /sat=O/i.test(u)), w.page.url().replace(srv.origin, '') + (v.urls.length ? '  history writes: ' + v.urls.join(' ') : ''));
    noErrors('group 3 (before the reload)', w);

    await w.page.evaluate(() => { window.name = 'gt-idle-ok'; });  // the reload is a visitor who is let to idle
    await w.page.reload({ waitUntil: 'load' });
    await answerOn(w);
    const c = await countIs(w.page, '2,158 + 1 of yours');
    chk('reload: after idle the picker counts "2,158 + 1 of yours"', c.ok, '"' + c.c + '" after ' + c.ms + ' ms');
    await H.openPicker(w.page);
    const names = await w.page.evaluate(() => [...document.querySelectorAll('#satlist li.cu .nm')].map(n => n.textContent.trim()));
    await H.closePicker(w.page);
    chk('...and it is the orbit that was made', names.length === 1 && names[0] === 'Made at first paint', names.join(', '));
    v = await clock(w);
    chk('the address bar never carried sat=O... (before the reload and after it)', !/[?&]sat=O/i.test(w.page.url()) && !v.urls.some(u => /sat=O/i.test(u)), w.page.url().replace(srv.origin, ''));
    noErrors('group 3', w);
    await w.ctx.close();
  });

  /* ---- 4. ?tle=embedded ---------------------------------------------------------------------------------------------------------------- */
  if (want(4)) await group(4, async () => {
    console.log('\n4. ?tle=embedded, the assignment snapshot');
    const w = await visit(browser, { seed: SEED });
    await w.page.goto(srv.page + '?tle=embedded', { waitUntil: 'load' });
    const answered = await answerOn(w);
    const t = await w.page.evaluate(() => window.__v.answer);
    const idled = await until(w.page, ms => performance.now() - window.__v.answer >= ms, IDLE_SETTLE, WAIT + IDLE_SETTLE);
    const fam = FAMILY.concat(['chunk', 'surface']).map(n => n + ' ' + count(w, n));
    chk('no planner chunk is requested at all, even after ' + IDLE_SETTLE / 1000 + ' s of idle', answered && idled && FAMILY.every(n => count(w, n) === 0) && w.reqs.every(u => !/parts-[\w-]+\.css/.test(u)), fam.join(', ') + '; lifetime ' + count(w, 'lifetime') + ' (the Decay panel\'s)');
    /* The page's own cache API is on the page's origin, so "nothing leaves the origin" does not see it: it is looked for by its path (CHANGES-FROM-LEGACY
       7: under ?tle=embedded nothing is asked, not even the API). Group 1 has the control that a live visit does ask it. */
    const away = w.reqs.filter(u => !u.startsWith(srv.origin) && !u.startsWith('data:')), api = w.reqs.filter(u => isApi(srv, u));
    chk('...nor the AR chunk, nor the test surface, and nothing is asked of any other origin or of the page\'s own cache API (/api/...)', count(w, 'chunk') === 0 && count(w, 'surface') === 0 && away.length === 0 && api.length === 0,
      (away.concat(api).join(' ') || 'every request is a file of ' + srv.origin) + '; chunk ' + count(w, 'chunk') + ', surface ' + count(w, 'surface'));
    const pill = await w.page.evaluate(() => { const p = document.getElementById('planopen'); return { shown: !p.closest('[hidden]') && p.getClientRects().length > 0, disabled: p.getAttribute('aria-disabled'), title: p.title, expanded: p.getAttribute('aria-expanded') }; });
    chk('#planopen is visible and aria-disabled="true", titled with the sentence', pill.shown && pill.disabled === 'true' && pill.title === SNAPSHOT_SENTENCE, JSON.stringify(pill));
    const nt = await w.page.evaluate(() => { const n = document.getElementById('plannote'); const a = n && n.querySelector('a[href="?"]'); return { shown: !!n && !n.closest('[hidden]') && n.getClientRects().length > 0, text: n ? n.textContent.replace(/\s+/g, ' ').trim() : '', link: a ? a.textContent.trim() : null }; });
    chk('#plannote is visible, says the sentence, and has the way back: a[href="?"] "Back to the live element sets"', nt.shown && nt.text.indexOf(SNAPSHOT_SENTENCE) === 0 && nt.link === 'Back to the live element sets', JSON.stringify(nt));
    await w.page.click('#planopen', { force: true });          // a visitor can press it with the mouse: Playwright refuses an aria-disabled button unless forced
    await w.page.waitForTimeout(700);
    const after = await w.page.evaluate(() => ({ expanded: document.getElementById('planopen').getAttribute('aria-expanded'), node: !!document.getElementById('planner') }));
    chk('pressing the pill does nothing: aria-expanded stays false, no planner node appears, no chunk is fetched', after.expanded === 'false' && !after.node && FAMILY.every(n => count(w, n) === 0), JSON.stringify(after) + '; ' + FAMILY.map(n => n + ' ' + count(w, n)).join(', '));
    const st = await storeNow(w.page), v = await clock(w);
    chk('a saved orbit seeded beforehand is untouched (byte-identical, no write, no removal)', st.rec === SEED && v.writes.length === 0, (st.rec === SEED ? 'identical' : 'CHANGED') + '; writes: ' + (v.writes.join(' ') || 'none'));
    const exact = (await w.page.textContent('#totalexact')).replace(/\s+/g, ' ').trim();
    const name = (await w.page.textContent('#satname')).trim();
    chk('the answer is the snapshot\'s: KNACKSAT-2, 899.7 s over 2 passes', name === 'KNACKSAT-2' && /899\.7 s over 2 passes/.test(exact), name + ': ' + exact);
    /* read with the picker OPEN: a shut popover has no list in the page, and a Plan row could not be found in it whatever the page did */
    await H.openPicker(w.page);
    const listed = await until(w.page, () => document.querySelectorAll('#satlist li[role=option]').length > 0);
    const pk = await w.page.evaluate(() => ({ count: (document.getElementById('satcount') || {}).textContent || '', list: !!document.getElementById('satlist'), rows: document.querySelectorAll('#satlist li[role=option]').length,
      plan: !!document.getElementById('soptplan') || !!document.querySelector('#satlist li.plan, #satlist [data-plan]'), cu: document.querySelectorAll('#satlist li.cu').length, grp: document.querySelectorAll('#satlist li.grp').length }));
    await H.closePicker(w.page);
    chk('the picker, open, counts the catalogue only ("2,158 spacecraft"), lists spacecraft, and has no Plan row (#soptplan) and none of the reader\'s orbits', listed && pk.count === '2,158 spacecraft' && pk.list && pk.rows > 0 && !pk.plan && pk.cu === 0 && pk.grp === 0, JSON.stringify(pk));
    noErrors('group 4', w);
    await w.ctx.close();
  });

  /* ---- 5. a planner chunk that cannot be fetched --------------------------------------------------------------------------------------- */
  /* The planner is six files, not one: the five chunks of FAMILY and `lifetime`, the drag integrator the Decay panel shares with it. Each is refused in
     turn, since the page loads them through different paths (the controller, the parts, the four maths modules) and a refusal could be handled in one
     and not in another. Whichever it is, the planner is not to be had, and the page is to say nothing about it but the one console line. */
  if (want(5)) await group(5, async () => {
    console.log('\n5. A file of the planner that cannot be fetched (assets/<name>-*.js aborted), each of the six in turn');
    for (const name of REFUSED) {
      const P = '[' + name + ' refused] ';
      console.log('   ' + name);
      const w = await visit(browser, { seed: SEED });
      await w.page.route(new RegExp('/assets/' + name + '-[A-Za-z0-9_-]{8}\\.js$'), r => r.abort());      // one name: advisor- is also the start of advisor-copy-, so the hash is anchored
      await w.page.goto(srv.page, { waitUntil: 'load' });
      const answered = await answerOn(w);
      const gone = await until(w.page, () => { const p = document.getElementById('planopen'); return !!p && (!!p.closest('[hidden]') || p.getClientRects().length === 0); });
      const pill = await w.page.evaluate(() => { const p = document.getElementById('planopen'), t = p.closest('.t-plan'); const r = p.getBoundingClientRect(); return { wrapperHidden: !!t && t.hidden, boxes: p.getClientRects().length, w: r.width, h: r.height }; });
      const v = await clock(w);
      chk(P + 'once the failure is known the pill is gone: its wrapper hidden, no box', gone && pill.wrapperHidden && pill.boxes === 0, JSON.stringify(pill));
      chk(P + '...it had been shown from the first paint (a failure is not a reason for it to be missing earlier)', v.pillShown !== null && !v.pillFirstHidden && v.pillShown <= v.answer, 'shown at ' + (v.pillShown === null ? 'never' : round(v.pillShown) + ' ms'));
      chk(P + 'the chunk was asked for and its request failed (so the abort is what happened), and for no more than the page itself asks',
        count(w, name) >= 1 && w.failed.some(u => chunkOf(u) === name) && count(w, 'chunk') === 0 && count(w, 'surface') === 0, FAMILY.concat(['lifetime']).map(n => n + ' ' + count(w, n)).join(', ') + '; failed: ' + (w.failed.filter(u => chunkOf(u) !== null).map(chunkOf).join(', ') || 'none'));
      const first = await w.page.evaluate(() => document.getElementById('totalbig').textContent.trim());
      chk(P + 'the console works: the answer is on screen', answered && /\d/.test(first), first);
      const count1 = await H.satCount(w.page);
      await H.openPicker(w.page);
      const picker = await w.page.evaluate(() => ({ plan: !!document.getElementById('soptplan') || !!document.querySelector('#satlist li.plan'), cu: document.querySelectorAll('#satlist li.cu').length, grp: [...document.querySelectorAll('#satlist li.grp')].map(g => g.textContent.trim()), rows: document.querySelectorAll('#satlist li[role=option]').length }));
      await H.closePicker(w.page);
      chk(P + '...the picker opens and lists 2,158 spacecraft, and no Plan row', count1 === '2,158 spacecraft' && !picker.plan && picker.rows > 0, '"' + count1 + '", ' + JSON.stringify(picker));
      chk(P + 'a saved orbit is simply not listed (no "Your orbits", no row of its own)', picker.cu === 0 && picker.grp.length === 0, JSON.stringify(picker.grp));
      const st = await storeNow(w.page), v2 = await clock(w);
      chk(P + '...and the saved record is untouched (byte-identical, no write, no removal)', st.rec === SEED && v2.writes.length === 0, (st.rec === SEED ? 'identical' : 'CHANGED') + '; writes: ' + (v2.writes.join(' ') || 'none'));
      noErrors('group 5 [' + name + ' refused]', w, /dynamically imported module|Failed to fetch|module script/i);
      await w.ctx.close();
      opened.delete(w.ctx);
    }
  });

  /* ---- 6. the AR view ------------------------------------------------------------------------------------------------------------------- */
  if (want(6)) await group(6, async () => {
    console.log('\n6. The AR view: through the camera where a finger is the primary pointer, and on a desktop (L90) as a sky drawn on the screen, its chunk fetched at the press');
    {
      const w = await visit(browser);
      await w.page.goto(srv.page, { waitUntil: 'load' });
      await answerOn(w);
      const idled = await until(w.page, () => window.__v.res.some(r => /\/assets\/plannerui-/.test(r.url)));      // the browser has idled: whatever idle brings has been asked for
      await w.page.waitForTimeout(400);
      chk('desktop (fine pointer): #arbtn is visible (L90), the AR chunk is not requested before it is pressed, and there is no AR view in the page', idled && (await visible(w.page, '#arbtn')) && count(w, 'chunk') === 0 && (await w.page.evaluate(() => document.getElementById('arview') === null)),
        'chunk requests ' + count(w, 'chunk'));
      /* the press: the chunk once, and the view opened as the mouse-look sky - no camera's picture, the hint for a mouse, nothing asked for */
      await w.page.click('#arbtn');
      const up = await until(w.page, () => { const v = document.getElementById('arview'); return !!v && !v.hidden && v.dataset.state === 'running'; }, undefined, 20000);
      const desk = await w.page.evaluate(() => { const v = document.getElementById('arview'); return v ? { look: v.dataset.look, video: getComputedStyle(document.getElementById('ar-video')).display,
        said: document.getElementById('ar-status').textContent, north: document.getElementById('ar-north').textContent,
        /* L91: with no camera's picture the sky canvas is painted, every pixel opaque, not left clear over black */
        painted: (() => { const c = document.getElementById('ar-sky'), x = c.getContext('2d'); return [[0.5, 0.02], [0.1, 0.5], [0.9, 0.98]].every(([u, w]) => x.getImageData(Math.floor(c.width * u), Math.floor(c.height * w), 1, 1).data[3] === 255); })() } : null; });
      chk('desktop: a press on #arbtn fetches the AR chunk once and opens the sky looked round with the mouse (data-look "mouse", running, no camera picture, the mouse\'s hint, north not from a compass, and a drawn sky painted over the whole view, L91)',
        up && !!desk && desk.painted && desk.look === 'mouse' && desk.video === 'none' && /^Drag to look around/.test(desk.said) && /^true north/.test(desk.north) && count(w, 'chunk') === 1, JSON.stringify(desk) + ', chunk requests ' + count(w, 'chunk'));
      await w.page.keyboard.press('Escape');
      const back = await w.page.evaluate(() => ({ hidden: document.getElementById('arview').hidden, focus: document.activeElement && document.activeElement.id }));
      chk('...and Escape closes it, the focus back on #arbtn', back.hidden && back.focus === 'arbtn', JSON.stringify(back));
      await w.ctx.close();
    }
    /* A touch laptop: the primary pointer is a mouse and a touch screen is also attached. The page reads the PRIMARY pointer ("never a touch laptop,
       whose primary pointer is fine": ar/session.svelte.ts), so a question that was (any-pointer: coarse) would offer the view here and fetch its chunk. */
    {
      const w = await visit(browser, { laptop: true });
      await w.page.goto(srv.page, { waitUntil: 'load' });
      await answerOn(w);
      const idled = await until(w.page, () => window.__v.res.some(r => /\/assets\/plannerui-/.test(r.url)));
      await w.page.waitForTimeout(400);
      const mq = await w.page.evaluate(() => ({ any: matchMedia('(any-pointer: coarse)').matches, primary: matchMedia('(pointer: coarse)').matches }));
      chk('touch laptop (a mouse is the primary pointer, a touch screen is also there: (any-pointer: coarse) true, (pointer: coarse) false): a desktop - #arbtn is the desktop\'s (L90), the AR chunk is not requested before a press, no AR view in the page',
        mq.any === true && mq.primary === false && idled && (await visible(w.page, '#arbtn')) && count(w, 'chunk') === 0 && (await w.page.evaluate(() => document.getElementById('arview') === null)), JSON.stringify(mq) + ', chunk requests ' + count(w, 'chunk'));
      await w.ctx.close();
    }
    /* Tablets, in both orientations: a finger is the primary pointer, whatever the width, so the view is offered and its chunk fetched once. (Playwright's
       hasTouch makes the touch screen the primary pointer, which the first check says; it is what a tablet is.) */
    for (const [label, device] of [['tablet, portrait 820x1180', TABLET], ['tablet, landscape 1180x820', TABLET_LAND]]) {
      const w = await visit(browser, { device });
      await w.page.goto(srv.page, { waitUntil: 'load' });
      await answerOn(w);
      const offered = await until(w.page, () => { const b = document.getElementById('arbtn'); return !!b && !b.closest('[hidden]') && b.getClientRects().length > 0; });
      await w.page.waitForTimeout(400);
      const mq = await w.page.evaluate(() => ({ any: matchMedia('(any-pointer: coarse)').matches, primary: matchMedia('(pointer: coarse)').matches, w: innerWidth, h: innerHeight }));
      const v = await clock(w), at = v.res.filter(r => chunkOf(r.url) === 'chunk').map(r => r.t);
      chk(label + ' (touch, coarse pointer): #arbtn is offered (visible)', mq.primary === true && offered, JSON.stringify(mq) + ', offered ' + offered);
      chk('...the AR chunk was requested exactly once, after the first answer, and the test surface not at all', count(w, 'chunk') === 1 && at.length === 1 && v.answer !== null && at[0] > v.answer && count(w, 'surface') === 0,
        'chunk requests ' + count(w, 'chunk') + (at.length ? ', at +' + round(at[0] - v.answer) + ' ms after the answer' : ''));
      noErrors(label, w);
      await w.ctx.close();
    }
    const w = await visit(browser, { device: PHONE });
    await w.page.goto(srv.page, { waitUntil: 'load' });
    await answerOn(w);
    const offered = await until(w.page, () => { const b = document.getElementById('arbtn'); return !!b && !b.closest('[hidden]') && b.getClientRects().length > 0; });
    await until(w.page, () => !!document.getElementById('pl-live'));       // the planner's body-level pieces are in the page: they are inert too
    const a = await w.page.evaluate(() => { const b = document.getElementById('arbtn'), r = document.getElementById('arview'); return { popup: b && b.getAttribute('aria-haspopup'), controls: b && b.getAttribute('aria-controls'), parent: r && r.parentElement && r.parentElement.tagName, inApp: !!r && !!r.closest('#app'), hidden: r && r.hidden }; });
    chk('phone (touch, coarse pointer): after idle #arbtn is visible, has aria-haspopup=dialog and aria-controls=arview', offered && a.popup === 'dialog' && a.controls === 'arview', JSON.stringify({ offered, popup: a.popup, controls: a.controls }));
    const pv = await clock(w), arAt = pv.res.filter(r => chunkOf(r.url) === 'chunk').map(r => r.t);
    chk('...the AR chunk was requested exactly once, after the first answer (group 8 holds the answer back to show it is the answer that is waited for), and the test surface not at all', count(w, 'chunk') === 1 && arAt.length === 1 && pv.answer !== null && arAt[0] > pv.answer && count(w, 'surface') === 0,
      'chunk requests ' + count(w, 'chunk') + (arAt.length ? ', at +' + round(arAt[0] - pv.answer) + ' ms after the answer' : ''));
    chk('...#arview is a direct child of <body>, not inside #app, and hidden', a.parent === 'BODY' && !a.inApp && a.hidden === true, JSON.stringify(a));
    const win = await w.page.evaluate(n => n.filter(k => typeof window[k] !== 'undefined'), FACADE);
    chk('...the visitor has no window.ARView (nor any other part of the facade)', win.length === 0, win.join(' ') || 'none');
    await w.page.tap('#arbtn');
    const open = await w.page.evaluate(() => ({ cls: document.documentElement.classList.contains('ar-open'), hidden: document.getElementById('arview').hidden,
      others: [...document.body.children].filter(c => c.id !== 'arview' && c.tagName !== 'SCRIPT').map(c => c.tagName.toLowerCase() + (c.id ? '#' + c.id : '') + ':' + (c.inert ? 'inert' : 'LIVE')) }));
    chk('pressing #arbtn opens the view: the html element has ar-open, #arview is not hidden', open.cls && open.hidden === false, JSON.stringify({ cls: open.cls, hidden: open.hidden }));
    chk('...every other child of <body> but #arview and the scripts is inert', open.others.length >= 1 && open.others.every(s => /:inert$/.test(s)), open.others.join(' '));
    const failedState = await until(w.page, () => document.getElementById('arview').dataset.state === 'failed');
    const status = await w.page.evaluate(() => document.getElementById('ar-status').textContent.replace(/\s+/g, ' ').trim());
    chk('the sensors are not available here: the view is in the failed state and says why in #ar-status', failedState && status.length > 0, status.slice(0, 90));
    chk('...and still no window.ARView', await w.page.evaluate(() => typeof window.ARView === 'undefined'));
    await w.page.tap('#ar-close');
    const closed = await until(w.page, () => !document.documentElement.classList.contains('ar-open') && document.getElementById('arview').hidden);
    const back = await w.page.evaluate(() => ({ cls: document.documentElement.classList.contains('ar-open'), hidden: document.getElementById('arview').hidden, inert: [...document.body.children].filter(c => c.inert).map(c => c.tagName), anyInert: document.querySelectorAll('[inert]').length, focus: document.activeElement && document.activeElement.id }));
    chk('Close (#ar-close) puts everything back: no ar-open, the view hidden, nothing inert, the focus on #arbtn', closed && !back.cls && back.hidden && back.inert.length === 0 && back.anyInert === 0 && back.focus === 'arbtn', JSON.stringify(back));
    noErrors('group 6', w);
    await w.ctx.close();
  });

  /* ---- 8. a slow catalogue ----------------------------------------------------------------------------------------------------------------- */
  if (want(8)) await group(8, async () => {
    console.log('\n8. A slow catalogue (kept back ' + HOLD / 1000 + ' s): the planner and the AR view wait for the first answer, and not only for the browser to be idle');
    /* With the catalogue at hand the first answer and the first idle moment of the browser are a few milliseconds apart, and "the planner comes after the
       answer" is decided by that race (a page that waited for the browser only, and not for the answer, passed group 1 two runs in three). Here the main
       thread has nothing to do for HOLD ms, so the browser is idle from the start: a chunk requested before the answer is a chunk that did not wait for it. */
    for (const [label, device] of [['desktop', DESKTOP], ['phone', PHONE]]) {
      const P = '[' + label + ', slow catalogue] ';
      console.log('   ' + label);
      const w = await visit(browser, { device, slow: HOLD });
      await w.page.goto(srv.page, { waitUntil: 'load' });
      const answered = await answerOn(w);
      const famSeen = await until(w.page, f => f.every(n => window.__v.res.some(r => new RegExp('/assets/' + n + '-[A-Za-z0-9_-]{8}\\.js$').test(r.url))), FAMILY);
      const arSeen = device !== PHONE || await until(w.page, () => window.__v.res.some(r => /\/assets\/chunk-[A-Za-z0-9_-]{8}\.js$/.test(r.url)));
      const v = await clock(w);
      const t = n => v.res.filter(r => chunkOf(r.url) === n).map(r => r.t);
      const first = Math.min.apply(null, FAMILY.map(n => Math.min.apply(null, t(n).concat([Infinity]))));
      const last = Math.max.apply(null, FAMILY.map(n => Math.max.apply(null, t(n).concat([-Infinity]))));
      chk(P + 'the catalogue was kept back: the first answer is on screen, and came no sooner than ' + HOLD + ' ms after the navigation (what follows is about a page that waited)', answered && v.answer !== null && v.answer >= HOLD,
        'answer at ' + (v.answer === null ? 'never' : round(v.answer) + ' ms'));
      chk(P + 'no planner chunk was requested before the first answer (the browser had been idle for ' + HOLD / 1000 + ' s)', answered && first !== Infinity && first > v.answer, 'first planner chunk at ' + round(first) + ' ms, the answer at ' + round(v.answer) + ' ms (+' + round(first - v.answer) + ' ms)');
      chk(P + 'the planner\'s five chunks then arrive, once each, within ' + BOOT_BUDGET / 1000 + ' s of the answer', famSeen && FAMILY.every(n => count(w, n) === 1) && last - v.answer <= BOOT_BUDGET, 'last +' + round(last - v.answer) + ' ms after the answer; ' + FAMILY.map(n => n + ' ' + count(w, n)).join(', '));
      if (device === PHONE) {
        const at = t('chunk');
        chk(P + 'the AR chunk is requested after the first answer too, and once', arSeen && count(w, 'chunk') === 1 && at.length === 1 && at[0] > v.answer, 'chunk requests ' + count(w, 'chunk') + (at.length ? ', at +' + round(at[0] - v.answer) + ' ms after the answer' : ''));
      }
      noErrors('group 8 [' + label + ']', w);
      await w.ctx.close();
      opened.delete(w.ctx);
    }
  });

  /* ---- 9. what the page cannot have --------------------------------------------------------------------------------------------------------- */
  if (want(9)) await group(9, async () => {
    console.log('\n9. A page that is refused what it asks for: site data, the element sets, the code of the Decay panel');
    /* Blocked site data: in some browsers (every cookie blocked, a sandboxed frame) merely naming window.localStorage throws. The old page started. */
    {
      const w = await visit(browser, {});
      await w.ctx.addInitScript(() => { Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('Access is denied for this document.', 'SecurityError'); } }); });
      await w.page.goto(srv.page, { waitUntil: 'load' });
      const up = await until(w.page, () => !!document.getElementById('totalbig') && /\d/.test(document.getElementById('totalbig').textContent));
      const said = await w.page.evaluate(() => ({ name: (document.getElementById('satname') || {}).textContent, text: document.body.innerText.length }));
      chk('[site data blocked: localStorage throws when it is named] the page opens on its default spacecraft with its answer', up && said.name === 'KNACKSAT-2' && said.text > 5000, 'name ' + said.name + ', ' + said.text + ' characters');
      noErrors('group 9 [site data blocked]', w);
      await w.ctx.close(); opened.delete(w.ctx);
    }
    /* The element sets are a file of the page's own: when it does not come, the rail says so in words, with a button, and the button asks again. */
    for (const [label, device] of [['desktop', DESKTOP], ['phone', PHONE]]) {
      const w = await visit(browser, { device });
      let refuse = true;
      await w.page.route(CATALOGUE, r => (refuse ? r.abort() : r.fallback()));
      await w.page.goto(srv.page, { waitUntil: 'load' });
      const shown = await until(w.page, () => !!document.getElementById('catretry'));
      const a = await w.page.evaluate(() => ({ note: (document.querySelector('.notice.bad') || {}).textContent || '', peek: (document.querySelector('.peek') || {}).textContent || '' }));
      chk('[' + label + ', element sets refused] the rail says they could not be loaded, in words, with a Try again button' + (device === PHONE ? ', and the sheet\'s peek says it too' : ''),
        shown && /could not be loaded/.test(a.note) && /Try again/.test(a.note) && !/Failed to fetch|Cannot read/.test(a.note) && (device !== PHONE || /could not be loaded/.test(a.peek)), JSON.stringify(a).slice(0, 220));
      refuse = false;
      await w.page.click('#catretry');
      const back = await until(w.page, () => !!document.getElementById('totalbig') && /\d/.test(document.getElementById('totalbig').textContent));
      const after = await w.page.evaluate(() => ({ name: (document.getElementById('satname') || {}).textContent, button: !!document.getElementById('catretry') }));
      chk('[' + label + ', element sets refused] Try again, once they can come, opens the page on the default spacecraft and the notice is gone', back && after.name === 'KNACKSAT-2' && !after.button, JSON.stringify(after));
      /* What waited for the first answer was bound before it failed: after a retry that works, it must come all the same. */
      const famBack = await until(w.page, f => f.every(n => window.__v.res.some(r => new RegExp('/assets/' + n + '-[A-Za-z0-9_-]{8}\\.js$').test(r.url))), FAMILY);
      const arBack = device !== PHONE || await until(w.page, () => window.__v.res.some(r => /\/assets\/chunk-[A-Za-z0-9_-]{8}\.js$/.test(r.url)));
      chk('[' + label + ', element sets refused] ...and the planner' + (device === PHONE ? ' and the AR view come' : ' comes') + ' as on a page that never failed (they were waiting on the first try)', famBack && arBack, 'planner chunks ' + famBack + (device === PHONE ? ', AR chunk ' + arBack : ''));
      if (device === PHONE) {
        const folded = await w.page.evaluate(() => document.querySelector('.peek').getAttribute('aria-expanded'));
        chk('[phone, element sets refused] the sheet that opened by itself is folded again once the page has come', folded === 'false', 'aria-expanded=' + folded);
      }
      await w.ctx.close(); opened.delete(w.ctx);
    }
    /* A link to a spacecraft survives a failed first try: pressing a tab while the notice is up rewrites the address, and the retry opens what was linked. */
    {
      const w = await visit(browser, {});
      let refuse = true;
      await w.page.route(CATALOGUE, r => (refuse ? r.abort() : r.fallback()));
      await w.page.goto(srv.page + '?sat=60543', { waitUntil: 'load' });
      await until(w.page, () => !!document.getElementById('catretry'));
      await w.page.click('[role=tab]:has-text("Map")');
      refuse = false;
      await w.page.click('#catretry');
      await until(w.page, () => !!document.getElementById('totalbig') && /d/.test(document.getElementById('totalbig').textContent));
      const name = await w.page.evaluate(() => (document.getElementById('satname') || {}).textContent);
      chk('[element sets refused, a link to ?sat=60543] Try again opens the linked spacecraft, whatever was pressed in between', name === 'ARCTIC WEATHER SATELLITE', 'opened ' + name);
      await w.ctx.close(); opened.delete(w.ctx);
    }
    for (const [label, body] of [['empty', ''], ['not element sets', '<html>not found</html>'], ['an HTTP error', null]]) {
      const w = await visit(browser, {});
      await w.page.route(CATALOGUE, r => (body === null ? r.fulfill({ status: 404, body: 'no' }) : r.fulfill({ status: 200, contentType: 'text/plain', body })));
      await w.page.goto(srv.page, { waitUntil: 'load' });
      const shown = await until(w.page, () => !!document.getElementById('catretry'));
      const note = await w.page.evaluate(() => (document.querySelector('.notice.bad') || {}).textContent || '');
      chk('[element sets: ' + label + '] said in words, not in the browser\'s own', shown && /could not be loaded/.test(note) && !/Cannot read|undefined|SyntaxError/.test(note), note.replace(/\s+/g, ' ').slice(0, 200));
      await w.ctx.close(); opened.delete(w.ctx);
    }
    /* The Decay panel's code is fetched when the section is near: the connection can go before it comes, and "Estimate remaining life" then
       said it was waiting for CelesTrak for 75 seconds, with no button. */
    {
      const w = await visit(browser, {});
      await w.page.route(/\/assets\/life-[A-Za-z0-9_-]{8}\.js$/, r => r.abort());
      await w.page.route(/(celestrak\.org|ivanstanojevic\.me)/, r => r.abort());
      await w.page.goto(srv.page, { waitUntil: 'load' });
      const btn = await until(w.page, () => !!document.getElementById('lifego'));
      let said = '';
      if (btn) {
        await w.page.evaluate(() => document.getElementById('lifego').scrollIntoView());
        await w.page.click('#lifego');
        await until(w.page, () => /could not be loaded/.test((document.getElementById('sec-life') || {}).innerText || ''), undefined, 6000);
        said = await w.page.evaluate(() => (document.getElementById('sec-life') || {}).innerText.replace(/\s+/g, ' '));
      }
      chk('[Decay code refused] "Estimate remaining life" says within seconds that the part that reads a history could not be loaded, and offers Try again', btn && /could not be loaded/.test(said) && /Try again/.test(said) && !/up to 75 seconds/.test(said), said.slice(0, 260));
      await w.ctx.close(); opened.delete(w.ctx);
    }
    /* A press in the picker's list (its scrollbar, a heading) must leave the focus in the field: the keys are the field's. */
    {
      const w = await visit(browser, {});
      await w.page.goto(srv.page, { waitUntil: 'load' });
      await until(w.page, () => !!document.getElementById('totalbig'));
      await w.page.click('#satname');
      await w.page.waitForSelector('#satlist');
      /* the press itself: a mousedown that reaches the list (its scrollbar, a heading, the gap between two rows) and is not cancelled would give the list the focus */
      const r = await w.page.evaluate(() => { const ul = document.getElementById('satlist'); const ev = new MouseEvent('mousedown', { bubbles: true, cancelable: true }); ul.dispatchEvent(ev); return { prevented: ev.defaultPrevented, focus: (document.activeElement || {}).id || '' }; });
      chk('[picker] a press on the list itself (its scrollbar, a heading) is not left to move the focus out of the search field', r.prevented && r.focus === 'satsearch', JSON.stringify(r));
      await w.ctx.close(); opened.delete(w.ctx);
    }
    /* The Source tab holds two 69-character lines: they scroll inside their own box and do not widen the rail or the page. A long name on a phone
       wraps in its own column. */
    for (const [label, device, sat] of [['desktop 1100', { viewport: { width: 1100, height: 800 } }, null], ['phone', PHONE, null], ['phone, a long name', PHONE, '60543']]) {
      const w = await visit(browser, { device });
      await w.page.goto(srv.page + (sat ? '?sat=' + sat : ''), { waitUntil: 'load' });
      await until(w.page, () => !!document.getElementById('totalbig'));
      if (device === PHONE) await w.page.click('.peek');
      await w.page.click('[role=tab]:has-text("Source")');
      await w.page.waitForTimeout(200);
      const m = await w.page.evaluate(() => {
        const aside = document.querySelector('aside.rail'), pre = document.getElementById('tleraw'), t = document.querySelector('.title').getBoundingClientRect(), th = document.querySelector('.t-theme').getBoundingClientRect();
        return { aside: aside.scrollWidth - aside.clientWidth, page: document.documentElement.scrollWidth - innerWidth, preScrolls: pre.scrollWidth > pre.clientWidth, titleRight: Math.round(t.right), themeLeft: Math.round(th.left) };
      });
      chk('[' + label + '] the Source tab does not widen the rail or the page (the raw lines scroll in their own box)' + (sat ? ', and the name stays clear of the theme toggle' : ''),
        m.aside <= 0 && m.page <= 0 && m.preScrolls && (!sat || m.titleRight <= m.themeLeft), JSON.stringify(m));
      await w.ctx.close(); opened.delete(w.ctx);
    }
  });

  /* ---- 10. forgetting what the page stored ----------------------------------------------------------------------------------------------- */
  if (want(10)) await group(10, async () => {
    console.log('\n10. Forgetting what the page stored: the button at the foot of the report (L50)');
    const LABEL = 'Forget what this page stored', ARMED = 'Forget and reload';
    const state = page => page.evaluate(() => {
      const b = document.getElementById('forgetbtn'), s = document.getElementById('forgetsay');
      return b ? { label: b.textContent.trim(), said: s ? s.textContent.trim() : null, inFooter: !!b.closest('#report footer'), focus: document.activeElement === b } : null;
    });
    const labelIs = (page, l) => until(page, x => { const b = document.getElementById('forgetbtn'); return !!b && b.textContent.trim() === x; }, l);
    /* An empty store: the press says so, and does nothing else. The footer is in the page here, so this is also a plain visit with it. */
    {
      const w = await visit(browser);
      await w.page.goto(srv.page, { waitUntil: 'load' });
      await answerOn(w);
      const there = await until(w.page, () => !!document.getElementById('forgetbtn'));
      const s0 = await state(w.page);
      const spans = await w.page.evaluate(() => document.querySelectorAll('#report footer span').length);
      chk('the report\'s footer ends with a button, "' + LABEL + '", with nothing said beside it and no span in it (the footer\'s four spans are still four)',
        there && !!s0 && s0.inFooter && s0.label === LABEL && s0.said === '' && spans === 4, JSON.stringify(s0) + ', footer spans ' + spans);
      await w.page.evaluate(() => { window.__stay = 1; });
      await w.page.click('#forgetbtn');
      await until(w.page, () => ((document.getElementById('forgetsay') || {}).textContent || '') !== '');
      const s1 = await state(w.page), stayed = await w.page.evaluate(() => window.__stay === 1);
      const v = await clock(w), st = await storeNow(w.page);
      chk('[nothing stored] a press says "This page has stored nothing in this browser." and is not armed (the label is the same); nothing is reloaded, written or removed, and storage is still empty',
        !!s1 && s1.said === 'This page has stored nothing in this browser.' && s1.label === LABEL && stayed && v.writes.length === 0 && Array.isArray(st.keys) && st.keys.length === 0,
        JSON.stringify(s1) + '; reloaded ' + !stayed + '; writes: ' + (v.writes.join(' ') || 'none'));
      noErrors('group 10 [nothing stored]', w);
      await w.ctx.close(); opened.delete(w.ctx);
    }
    /* One key of every kind the page keeps, and one of somebody else's. The address asks for the map (which the page saves as a choice). */
    {
      const w = await visit(browser, { seedAll: SEED_ALL });
      await w.page.goto(srv.page + '?sat=25544&tab=map', { waitUntil: 'load' });
      await answerOn(w);
      await until(w.page, () => !!document.getElementById('forgetbtn') && /[?&]site=/.test(location.search));
      const before = await w.page.evaluate(() => ({ keys: Object.keys(localStorage).sort(), theme: document.documentElement.getAttribute('data-theme'), search: location.search,
        star: document.getElementById('watchstar') && document.getElementById('watchstar').getAttribute('aria-pressed') }));
      chk('[everything stored] the page opened on what was stored: the dark theme, the site (in the address, where the page puts it), the map, ISS (ZARYA) watched (its star on, L60), and every key in place',
        before.theme === 'dark' && /[?&]site=/.test(before.search) && /[?&]tab=map/.test(before.search) && before.star === 'true' && JSON.stringify(before.keys) === JSON.stringify(Object.keys(SEED_ALL).sort()), JSON.stringify(before));
      const w0 = (await clock(w)).writes.length;
      await w.page.click('#forgetbtn');
      const armed = await labelIs(w.page, ARMED);
      const s1 = await state(w.page);
      const WANT = 'Press again to forget these and reload the page: your saved site, 1 recent place, your display choices, 1 watched spacecraft, 1 orbit of your own, 2 cached element sets and 1 cached decay history. Your own orbits cannot be brought back.';
      chk('[everything stored] the first press arms it: the label becomes "' + ARMED + '" and it says what the second press will forget, counted from the store, and that orbits of your own do not come back',
        armed && !!s1 && s1.said === WANT, JSON.stringify(s1));
      const st1 = await storeNow(w.page);
      chk('...and the first press writes and removes nothing', (await clock(w)).writes.length === w0 && JSON.stringify(st1.keys.slice().sort()) === JSON.stringify(Object.keys(SEED_ALL).sort()), st1.keys.length + ' keys');
      await w.page.keyboard.press('Escape');
      const s2 = await state(w.page);
      chk('[everything stored] Escape stands it down: the label is "' + LABEL + '" again, nothing is said, and the focus stays on the button', !!s2 && s2.label === LABEL && s2.said === '' && s2.focus, JSON.stringify(s2));
      await w.page.click('#forgetbtn');
      await labelIs(w.page, ARMED);
      await w.page.evaluate(() => document.activeElement && document.activeElement.blur());
      const s3 = await state(w.page);
      chk('...so does the focus leaving the button', !!s3 && s3.label === LABEL && s3.said === '' && !s3.focus, JSON.stringify(s3));
      await w.page.click('#forgetbtn');
      await labelIs(w.page, ARMED);
      /* a browser that does not focus a button it clicks (Safari) never blurs it: a press anywhere else, with the focus left where it was */
      await w.page.evaluate(() => document.getElementById('footepoch').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })));
      const s4 = await state(w.page);
      chk('...and so does a press anywhere else, with the focus left on the button (a browser that does not focus a button it clicks never blurs it)', !!s4 && s4.label === LABEL && s4.said === '' && s4.focus, JSON.stringify(s4));
      const st4 = await storeNow(w.page);
      chk('...and none of the three forgot anything', JSON.stringify(st4.keys.slice().sort()) === JSON.stringify(Object.keys(SEED_ALL).sort()), st4.keys.length + ' keys');
      /* Safari and Firefox on macOS do not focus a button they click, so Escape goes to the page, not to the button: armed by a click that
         leaves the focus where it was (element.click() does not focus), Escape still stands it down */
      await w.page.evaluate(() => { if (document.activeElement) document.activeElement.blur(); document.getElementById('forgetbtn').click(); });
      await labelIs(w.page, ARMED);
      const s5 = await state(w.page);
      await w.page.keyboard.press('Escape');
      await labelIs(w.page, LABEL);
      const s6 = await state(w.page);
      chk('...and so does Escape when the button never had the focus (Safari and Firefox on macOS do not focus a button they click)',
        !!s5 && s5.label === ARMED && !s5.focus && !!s6 && s6.label === LABEL && s6.said === '', JSON.stringify(s5) + ' -> ' + JSON.stringify(s6));
      /* The second press is a press of its own (ForgetData.svelte, GAP_MS): the second click of a double-click, or a double tap, is not it,
         and nor is a held Enter's repeat. Each would otherwise forget everything before the first press's words could be read. */
      const kept = async () => { const st = await storeNow(w.page); return JSON.stringify(st.keys.slice().sort()) === JSON.stringify(Object.keys(SEED_ALL).sort()); };
      await w.page.evaluate(() => { window.__stay = 1; });
      await w.page.dblclick('#forgetbtn');
      await w.page.waitForTimeout(1000);
      const s7 = await state(w.page), stay7 = await w.page.evaluate(() => window.__stay === 1).catch(() => false), kept7 = stay7 && await kept();
      chk('[everything stored] a double-click only arms it: the label is "' + ARMED + '", every key is still there and the page was not reloaded (its second click is not the second press)',
        stay7 && kept7 && !!s7 && s7.label === ARMED, JSON.stringify(s7) + '; reloaded ' + !stay7 + '; keys kept ' + kept7);
      await w.page.keyboard.press('Escape');
      await labelIs(w.page, LABEL);
      await w.page.focus('#forgetbtn');
      await w.page.keyboard.down('Enter');                 // the first keydown presses: it arms
      await labelIs(w.page, ARMED);
      await w.page.waitForTimeout(1000);                   // past the gap, so that only the repeat is what is ignored
      await w.page.keyboard.down('Enter');                 // a second down without an up is a repeat (KeyboardEvent.repeat)
      await w.page.keyboard.up('Enter');
      await w.page.waitForTimeout(1000);
      const s8 = await state(w.page), stay8 = await w.page.evaluate(() => window.__stay === 1).catch(() => false), kept8 = stay8 && await kept();
      chk('...and nor does Enter held down: its first keydown arms it and its repeats do not press it again',
        stay8 && kept8 && !!s8 && s8.label === ARMED, JSON.stringify(s8) + '; reloaded ' + !stay8 + '; keys kept ' + kept8);
      await w.page.keyboard.press('Escape');
      await labelIs(w.page, LABEL);
      await w.page.click('#forgetbtn');
      await labelIs(w.page, ARMED);
      await w.page.waitForTimeout(1000);                   // a reader's second press, well past the gap that turns a double-click away
      await w.page.evaluate(() => { window.__stay = 1; });
      const loaded = w.page.waitForEvent('load', { timeout: WAIT }).then(() => true, () => false);
      await w.page.click('#forgetbtn');
      const navigated = await loaded;
      await answerOn(w);
      const up = await plannerUp(w);              // the planner has come (and found no orbit to restore) before the page is called settled
      await w.page.waitForTimeout(1000);
      const after = await w.page.evaluate(() => ({ stay: window.__stay === 1, keys: Object.keys(localStorage), theme: document.documentElement.getAttribute('data-theme'), search: location.search }));
      const v = await clock(w);
      chk('[everything stored] the second press forgets it and opens the page again (a new page, not the one pressed): localStorage holds no key of the page\'s (gt.*, obs-*, tle:*, hist:*), only somebody else\'s',
        navigated && !after.stay && !after.keys.some(k => PAGE_KEY.test(k)) && JSON.stringify(after.keys) === JSON.stringify(['someone-else']), JSON.stringify(after.keys) + '; a new page ' + (navigated && !after.stay));
      chk('...the address keeps the spacecraft and drops the site and the tab (a tab in the address is saved again by the page that opens it)', /[?&]sat=25544(&|$)/.test(after.search) && !/[?&](site|tab)=/.test(after.search), after.search);
      chk('...and the page is a first visit\'s: the theme follows the system again (light here), the site is the default (none in the address once settled), and the page, settled with its planner up, wrote nothing',
        up && after.theme === 'light' && !/[?&]site=/.test(after.search) && v.writes.length === 0, 'planner ' + up + ', theme ' + after.theme + '; writes: ' + (v.writes.join(' ') || 'none'));
      noErrors('group 10 [everything stored]', w);
      await w.ctx.close(); opened.delete(w.ctx);
    }
    /* Site data blocked: nothing was ever stored, and the press says why there is nothing to forget. */
    {
      const w = await visit(browser, {});
      await w.ctx.addInitScript(() => { Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('Access is denied for this document.', 'SecurityError'); } }); });
      await w.page.goto(srv.page, { waitUntil: 'load' });
      await answerOn(w);
      await until(w.page, () => !!document.getElementById('forgetbtn'));
      await w.page.click('#forgetbtn');
      await until(w.page, () => ((document.getElementById('forgetsay') || {}).textContent || '') !== '');
      const s = await state(w.page);
      chk('[site data blocked] a press says "This browser does not let the page store anything, so there is nothing to forget." and is not armed',
        !!s && s.said === 'This browser does not let the page store anything, so there is nothing to forget.' && s.label === LABEL, JSON.stringify(s));
      noErrors('group 10 [site data blocked]', w);
      await w.ctx.close(); opened.delete(w.ctx);
    }
  });

  await browser.close();
  console.log('\n' + (ONLY ? '(groups ' + [...ONLY].join(',') + ' only, plus the build check: ' + (passes + fails) + ' checks, ' + passes + ' passed)' : (passes + fails) + ' checks, ' + passes + ' passed') + '   in ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s');
  const ok = fails === 0 && allErrs.length === 0;
  if (ok && !ONLY) console.log('ALL CHECKS PASS');
  else if (ok) console.log('(the full run is the one that ends ALL CHECKS PASS)');
  else console.log(fails + ' CHECK(S) FAILED' + (allErrs.length ? '   PAGE ERRORS: ' + allErrs.length : ''));
  process.exit(ok ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
