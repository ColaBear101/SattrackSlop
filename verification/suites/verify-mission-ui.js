/*
 * verify-mission-ui.js - the mission planner's page in a browser: its manoeuvre nodes as a reader works them.
 *
 * The maths behind every figure is checked in node (tests/mission, verify-mission.js); this checks that the page puts it in a
 * reader's hands: a node added and typed, its handles held out, a click on the orbit, a node slid along it, the quick nodes, the
 * tank's warnings, the keyboard's way through, the view among the planets (any body the focus, a departure drawn unbroken, the craft
 * drawn where it is an AU out, ×10M), a trip to another body, the one search box (a moon, a comet and an asteroid found and picked,
 * and a trip to the asteroid), a probe from JPL Horizons (absent without the page's own server; with it, Juno's state as Horizons
 * gave it, flown about Jupiter), the Lagrange points of a pair and the view turning with it (the Earth and Moon's, and the Sun and
 * Earth's among the planets), the plan in the link (written to the address as it changes, opened in a page of its own as the same
 * plan to the bit, refused where it cannot be read, Copy link), the panel's tabs and the plan at a glance, Simple mode (its flat map
 * in the Moon's plane, a burn's two parts in it, its steps against vis-viva, and to the Moon, round it and home, the plan flown again
 * here), and nothing fetched from anyone. The figures it reads off the page are worked
 * out here apart from the planner (vis-viva, the rocket equation, Hohmann's two burns).
 *
 * The handles are held for real, with the mouse. How much a held handle adds depends on how many frames it is held for, so what is
 * checked is what does not: the burn grows while a handle is held and no faster than the rate law allows for the time held, a pull
 * inside the dead zone adds nothing, fine mode gives under a quarter of the same pull, the camera does not turn. The law's own
 * numbers are tests/mission/nodes.test.ts's.
 *
 * The page's test facade (window.__mission: the scene, the plan, the clock, the orbit wanted) is installed only when
 * window.__MISSION_TEST__ is set before the page loads; the scene's testPoints() says where the nodes, the handles, the drawn path
 * and the Moon on arrival are on screen. The flyby the Moon on arrival is checked with is worked out here with the planner's own
 * maths built for node (verification/.build/mission.cjs), from the start the page reports.
 *
 *   npm run build:site && npm run build:shims && node verification/suites/verify-mission-ui.js        (npm run mission-ui)
 */
'use strict';
const fs = require('fs');
const path = require('path');
const H = require('../lib/harness');

if (H.targetName() !== 'new') {
  console.error('verify-mission-ui checks the rebuilt repository (the old page had no mission planner): GT_TARGET=new');
  process.exit(2);
}

let fails = 0;
const chk = (name, ok, detail) => {
  if (!ok) fails++;
  console.log((ok ? '  PASS  ' : '  FAIL  ') + name + (detail !== undefined && detail !== '' ? '   ' + detail : ''));
};
const num = s => parseFloat(String(s).replace(/,/g, ''));

/* the craft every check starts from: the page's default, a 300 km circle, and its default engine (the lunar probe) */
const MU = 398600.435507, RE = 6378.137, G0 = 9.80665;
const R0 = RE + 300, VC = Math.sqrt(MU / R0), M0 = 1500, ISP = 315, F = 440, C = ISP * G0;
/* the rate law's ceiling for a pull (nodes.ts: 100 m/s each second at 60 px past a 4 px dead zone, as the square) */
const rateAt = px => Math.min(2000, 100 * (Math.max(0, px - 4) / 60) ** 2);

/* the planner's own maths, built for node (npm run build:shims), for the flyby the Moon on arrival is checked with */
const BUILD = path.join(H.ROOT, 'verification', '.build', 'mission.cjs');
if (!fs.existsSync(BUILD)) { console.error('no ' + path.relative(H.ROOT, BUILD) + ': run npm run build:shims first'); process.exit(2); }
require(BUILD);
const M = globalThis.Mission;
const R_MOON = M.bodies.R_MOON, T_FLY = Date.UTC(2026, 10, 1);
const toScene = v => [v.x / M.bodies.R_EARTH, v.z / M.bodies.R_EARTH, -v.y / M.bodies.R_EARTH];
/** A flyby from a start state: departures over one revolution, a 3.2-day Lambert transfer to the Moon's centre, the cheapest
 *  (`centre`, which hits it); then its prograde taken down half a metre a second at a time until the craft passes over 1,000 km up
 *  and leaves the Moon's sphere again. */
function flyby(start, horizonMs) {
  const { GM_EARTH } = M.bodies, opts = { horizonMs, moon: M.ephem.moonAt };
  const r0 = Math.hypot(start.s.r.x, start.s.r.y, start.s.r.z), P = 2 * Math.PI * Math.sqrt(r0 ** 3 / GM_EARTH);
  let best = null;
  for (let k = 0; k < 120; k++) {
    const t = start.t + Math.round(k / 120 * P * 1000), c = M.uv.propagate(start.s, (t - start.t) / 1000, GM_EARTH);
    const tof = 3.2 * 86400, sol = M.lambert.lambertAlong(c.r, M.ephem.moonAt(t + tof * 1000).r, tof, GM_EARTH, M.vec.cross(c.r, c.v));
    if (!sol) continue;
    const dv = M.node.dvComponents(M.node.nodeFrame(c), M.vec.sub(sol.v1, c.v));
    if (!best || M.node.dvMag(dv) < M.node.dvMag(best.dv)) best = { t, dv };
  }
  if (!best) return null;
  for (let k = 1; k <= 120; k++) {
    const node = { t: best.t, dv: { ...best.dv, p: best.dv.p - 0.5 * k } };
    const tr = M.patched.buildTrajectory(start, [node], opts);
    const i = tr.segments.findIndex(g => g.end === 'soi-out');
    if (i >= 0 && tr.segments[i].el.rp > R_MOON + 1000) return { node, tr, centre: best };
  }
  return null;
}

(async () => {
  const srv = await H.up({ target: 'new' });
  const { chromium } = H.playwright({ testFlag: false });
  const browser = await chromium.launch({ args: H.GL_ARGS });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(() => { window.__MISSION_TEST__ = true; });
  const page = await ctx.newPage();
  const errs = [], away = new Set();
  page.on('pageerror', e => errs.push(String(e)));
  /* a console error but for the offline profile's own 503 to the page's /api (section 13 asks whether the page's server is there,
     and Chrome logs the answer as a failed load) */
  page.on('console', m => { if (m.type() === 'error' && !(/^\/api\//.test(new URL(m.location().url || 'about:blank', 'http://x').pathname) && /status of 503/.test(m.text()))) errs.push('console: ' + m.text()); });
  page.on('request', r => { const u = new URL(r.url()); if (/^https?:$/.test(u.protocol) && u.origin !== srv.origin) away.add(u.hostname); });
  /* the asteroids and comets: fetched once, the first time the search box is used */
  let smallAsked = 0;
  page.on('request', r => { if (/\/small-bodies-[\w-]+\.json$/.test(new URL(r.url()).pathname)) smallAsked++; });
  /* ?tle=embedded, as the console's suites run: a catalogue craft picked asks nobody for a current element set */
  await page.goto(srv.url('mission.html?tle=embedded'), { waitUntil: 'load' });
  await page.waitForFunction(() => !!window.__mission, null, { timeout: 20000 });
  await page.waitForTimeout(600);

  const pts = () => page.evaluate(() => window.__mission.scene.testPoints());
  const plan = () => page.evaluate(() => { const p = window.__mission.plan; return { nodes: p.nodes.map(n => ({ id: n.id, t: n.t, dv: { ...n.dv } })), selected: p.selected }; });
  const text = async sel => (await page.locator(sel).count()) ? page.locator(sel).first().innerText() : '';
  /** a body's check mark set or cleared through the list of bodies above the view, which is then closed */
  const mark = async (id, on) => {
    await page.click('#mvbodies');
    await page.waitForSelector('#mvbody-' + id);
    if (on) await page.check('#mvbody-' + id); else await page.uncheck('#mvbody-' + id);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(250);
  };
  /** a tab of the panel opened by its name, as a reader opens it: the controls of the others are hidden */
  const tab = async (name, p = page) => {
    const t = p.getByRole('tab', { name, exact: true });
    if ((await t.getAttribute('aria-selected')) !== 'true') { await t.click(); await p.waitForTimeout(120); }
  };
  const box = await page.locator('#mvcanvas').boundingBox();
  const at = p => ({ x: box.x + p.x, y: box.y + p.y });
  const camera = () => page.evaluate(() => window.__mission.scene.camera.position.toArray());
  /* hold a handle out `pull` px along its stalk for `ms`, the mouse moved there in eight steps; returns how long it was held */
  const hold = async (h, node, pull, ms) => {
    const len = Math.hypot(h.x - node.x, h.y - node.y), d = { x: (h.x - node.x) / len, y: (h.y - node.y) / len }, a = at(h);
    await page.mouse.move(a.x, a.y);
    const t0 = Date.now();
    await page.mouse.down();
    for (let k = 1; k <= 8; k++) await page.mouse.move(a.x + d.x * pull * k / 8, a.y + d.y * pull * k / 8);
    await page.waitForTimeout(ms);
    await page.mouse.up();
    const held = (Date.now() - t0) / 1000;
    await page.waitForTimeout(150);
    return held;
  };

  console.log('\n1. a node added and typed');
  await page.click('#mvaddnode');
  await page.waitForTimeout(250);
  let s = await plan(), P = await pts();
  chk('Add a node puts one node in the plan, selected, drawn with six handles', s.nodes.length === 1 && s.selected === s.nodes[0].id && P.nodes.length === 1 && P.handles.length === 6,
    `${s.nodes.length} node(s), ${P.nodes.length} drawn, ${P.handles.length} handles`);
  await page.fill('#mvdv-p', '500');
  await page.press('#mvdv-p', 'Tab');
  await page.waitForTimeout(250);
  const v = VC + 0.5, a = 1 / (2 / R0 - v * v / MU), apWant = 2 * a - R0 - RE;
  const used = M0 * (1 - Math.exp(-500 / C)), secs = used * C / F;
  chk('typed 500 m/s prograde, the node reads 500 m/s', (await text('#mvnodedv')) === '500 m/s', await text('#mvnodedv'));
  chk('and the orbit it leaves has the apoapsis vis-viva gives', Math.abs(num(await text('#mvafterap')) - apWant) <= 1, `${await text('#mvafterap')} against ${apWant.toFixed(1)} km`);
  const burn = await text('#mvburn');
  chk('its burn time is the rocket equation\'s, started half of it before the node', burn.startsWith(Math.round(secs).toLocaleString('en-US') + ' s, from ' + Math.round(secs / 2).toLocaleString('en-US') + ' s before'), burn);
  chk('and the Δv left is the tank\'s less it', Math.abs(num(await text('#mvdvleft')) - (C * Math.log(M0 / 600) - 500)) <= 1, await text('#mvdvleft'));

  console.log('\n2. the handles, held out');
  P = await pts();
  const node = P.nodes[0], hp = id => P.handles.find(h => h.id === id);
  const cam0 = await camera();
  let before = (await plan()).nodes[0].dv;
  await hold(hp('prograde'), node, 3, 500);
  let now = (await plan()).nodes[0].dv;
  chk('held inside the dead zone, a handle adds nothing', now.p === before.p, `${before.p} -> ${now.p}`);
  const held = await hold(hp('prograde'), node, 80, 900);
  now = (await plan()).nodes[0].dv;
  const coarse = now.p - before.p;
  chk('held 80 px out, prograde grows, and no faster than the rate law allows for the time held', coarse > 0 && coarse <= rateAt(80) * held * 1.05,
    `+${coarse.toFixed(1)} m/s in ${held.toFixed(2)} s (at most ${(rateAt(80) * held).toFixed(0)})`);
  chk('the others stay put', now.n === before.n && now.r === before.r);
  chk('the camera did not turn while a handle was held', (await camera()).every((x, k) => Math.abs(x - cam0[k]) < 1e-9));
  chk('the typed field follows the handle', Math.abs(num(await page.inputValue('#mvdv-p')) - now.p) < 0.06, await page.inputValue('#mvdv-p'));
  await page.check('#mvfine');
  P = await pts();
  before = now;
  await hold(P.handles.find(h => h.id === 'prograde'), P.nodes[0], 80, 900);
  now = (await plan()).nodes[0].dv;
  chk('Fine: the same pull for the same time gives under a quarter of it', now.p - before.p > 0 && now.p - before.p < coarse / 4, `+${(now.p - before.p).toFixed(1)} m/s against +${coarse.toFixed(1)}`);
  await page.uncheck('#mvfine');
  P = await pts();
  for (const [id, k, sign] of [['retrograde', 'p', -1], ['antinormal', 'n', -1], ['radialOut', 'r', 1]]) {
    const h = P.handles.find(x => x.id === id), n0 = P.nodes[0];
    if (!h || Math.hypot(h.x - n0.x, h.y - n0.y) < 8) { console.log(`        (${id} points at the camera: not pulled)`); continue; }
    before = (await plan()).nodes[0].dv;
    await hold(h, n0, 70, 500);
    now = (await plan()).nodes[0].dv;
    chk(`${id} moves ${k} ${sign > 0 ? 'up' : 'down'}`, sign * (now[k] - before[k]) > 5, `${before[k].toFixed(1)} -> ${now[k].toFixed(1)} m/s`);
    P = await pts();
  }

  console.log('\n3. the orbit clicked, and a node slid along it');
  P = await pts();
  const n1 = P.nodes[0];
  const far = P.path.map(p => ({ p, d: Math.hypot(p.x - n1.x, p.y - n1.y) })).filter(x => x.d > 120).sort((x, y) => x.d - y.d)[0];
  if (!far) chk('a point of the orbit away from the node is on screen', false);
  else {
    const c = at(far.p);
    await page.mouse.click(c.x, c.y);
    await page.waitForTimeout(250);
    s = await plan();
    chk('a click on the orbit puts a second node there, selected', s.nodes.length === 2 && s.selected === s.nodes[1].id, `${s.nodes.length} nodes`);
    const t0 = s.nodes[1]?.t;
    P = await pts();
    const n2 = s.nodes[1] && P.nodes.find(n => n.id === s.nodes[1].id);
    const near = n2 && P.path.map(p => ({ p, d: Math.hypot(p.x - n2.x, p.y - n2.y) })).filter(x => x.d > 40 && x.d < 140).sort((x, y) => x.d - y.d)[0];
    if (!n2 || !near) chk('the second node, and a point of the orbit near it, are on screen', false);
    else {
      const b0 = at(n2), b1 = at(near.p);
      await page.mouse.move(b0.x, b0.y); await page.mouse.down();
      for (let k = 1; k <= 10; k++) await page.mouse.move(b0.x + (b1.x - b0.x) * k / 10, b0.y + (b1.y - b0.y) * k / 10);
      await page.mouse.up(); await page.waitForTimeout(250);
      const t1 = (await plan()).nodes[1].t;
      chk('dragged along the orbit, the node moves in time, and only it', Math.abs(t1 - t0) > 30_000 && (await plan()).nodes[0].t === s.nodes[0].t, `${((t1 - t0) / 1000).toFixed(0)} s`);
    }
    const sel0 = (await plan()).selected;
    const blank = at({ x: 40, y: box.height - 120 });
    await page.mouse.click(blank.x, blank.y);
    await page.waitForTimeout(200);
    chk('a click on empty sky selects no node', sel0 !== null && (await plan()).selected === null);
  }

  console.log('\n4. the quick nodes: a Hohmann climb to geostationary height, and a tank it overruns');
  await page.click('text=Delete all nodes');
  await page.fill('.q input >> nth=0', '35786');
  await page.click('#mvq-apo-to');
  await page.waitForTimeout(250);
  const RG = RE + 35786, h1 = (Math.sqrt(MU * (2 / R0 - 2 / (R0 + RG))) - VC) * 1000, h2 = (Math.sqrt(MU / RG) - Math.sqrt(MU * (2 / RG - 2 / (R0 + RG)))) * 1000;
  chk('At Pe, set Ap to 35,786 km is Hohmann\'s first burn', Math.abs(num(await text('#mvnodedv')) - h1) <= 1 && Math.abs(num(await text('#mvafterap')) - 35786) <= 1,
    `${await text('#mvnodedv')} (want ${h1.toFixed(0)}), Ap ${await text('#mvafterap')}`);
  await page.click('#mvq-circularize-apo');
  await page.waitForTimeout(250);
  chk('Circularize at Ap is its second, and leaves a circle at that height', Math.abs(num(await text('#mvnodedv')) - h2) <= 1 && Math.abs(num(await text('#mvafterpe')) - 35786) <= 1,
    `${await text('#mvnodedv')} (want ${h2.toFixed(0)}), Pe ${await text('#mvafterpe')}`);
  const tank = C * Math.log(M0 / 600), left = tank - h1;
  const shortTxt = await text('#mvshort'), shortBy = num((shortTxt.match(/([\d,]+) m\/s short/) || [])[1]);
  chk('the lunar probe\'s tank cannot give both: the second says how short, as the rocket equation does', Math.abs(shortBy - (h2 - left)) <= 1, `${shortTxt.slice(0, 60)} (want ${(h2 - left).toFixed(0)} m/s)`);
  chk('and the total says so, against the tank', (await text('.nodes .note.mono.bad')).includes('of 2,831 m/s'), await text('.nodes .note.mono'));
  await page.click('#mvq-equator'); await page.waitForTimeout(150);
  await page.click('#mvq-equator'); await page.waitForTimeout(150);
  chk('Match the equator twice: the second is refused, the orbit is in that plane already', (await text('#mvquickmsg')).includes('in that plane already'), await text('#mvquickmsg'));
  const count = (await plan()).nodes.length;
  await page.click('text=Delete this node');
  chk('Delete this node takes the selected one away', (await plan()).nodes.length === count - 1);

  console.log('\n5. the keyboard\'s way');
  await page.click('text=Delete all nodes');
  await page.focus('#mvaddnode');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(150);
  await page.focus('#mvdv-n');
  await page.keyboard.press('Control+A');
  await page.keyboard.type('-250');
  await page.keyboard.press('Tab');
  await page.waitForTimeout(250);
  s = await plan();
  chk('Enter on Add a node, then a typed normal of −250 m/s: a node with that burn', s.nodes.length === 1 && s.nodes[0].dv.n === -250 && (await text('#mvnodedv')) === '250 m/s', JSON.stringify(s.nodes[0]?.dv));
  await page.fill('#mvnodetime', 'not a time');
  await page.press('#mvnodetime', 'Tab');
  chk('a time that cannot be read is refused, and says how to write one', (await text('[role=alert]')).includes('2026-10-28 14:05:00'), await text('[role=alert]'));

  console.log('\n6. the orbit you want');
  await page.click('text=Delete all nodes');
  const tgt = () => page.evaluate(() => { const t = window.__mission.target; return { on: t.on, w: t.wanted && { ...t.wanted }, usable: t.usable.length }; });
  const onCanvas = h => h.x >= 0 && h.y >= 0 && h.x <= box.width && h.y <= box.height;
  await tab('Target');
  await page.click('#mvwanted');
  await page.waitForTimeout(300);
  let T = await tgt();
  chk('shown, the ghost starts as the craft\'s own orbit, 300 km at 28.5°, and says it is there already',
    T.on && Math.abs(T.w.hp - 300) < 1e-6 && Math.abs(T.w.ha - 300) < 1e-6 && Math.abs(T.w.i * 180 / Math.PI - 28.5) < 1e-9 && (await text('#mvarrived')).length > 0);
  await page.click('#mvwp-geo');
  await page.waitForTimeout(400);
  P = await pts();
  chk('Geostationary: the view pulls back until its four handles are in sight', P.target.length === 4 && P.target.every(onCanvas), JSON.stringify(P.target.map(h => [h.id, Math.round(h.x), Math.round(h.y)])));
  /* the shared plane change, worked out here: the least sum over the split of the two combined burns */
  const RG2 = RE + 35786, at2 = (R0 + RG2) / 2, th = 28.5 * Math.PI / 180;
  const vt1 = Math.sqrt(MU * (2 / R0 - 1 / at2)), vt2 = Math.sqrt(MU * (2 / RG2 - 1 / at2)), vcG = Math.sqrt(MU / RG2);
  const comb = (a, b, t) => Math.sqrt((a - b) ** 2 + 4 * a * b * Math.sin(t / 2) ** 2);
  let least = Infinity;
  for (let k = 0; k <= 20000; k++) least = Math.min(least, comb(VC, vt1, k / 20000 * th) + comb(vt2, vcG, (1 - k / 20000) * th));
  const geoTxt = await text('#mvtransfer');
  chk('its transfer is the plane change shared between Hohmann\'s two burns, to the m/s', Math.abs(num(geoTxt) - least * 1000) <= 1 && /in 2 burns/.test(geoTxt), `${geoTxt} (want ${(least * 1000).toFixed(0)} m/s)`);
  chk('flown with the whole plan, it ends there', (await text('#mvflown')).startsWith('Flown with the whole plan'), await text('#mvflown'));
  const tankTxt = await text('#mvtank'), shortGeo = num((tankTxt.match(/([\d,]+) m\/s short/) || [])[1]);
  chk('and the lunar probe\'s tank is short of it by what the rocket equation leaves', Math.abs(shortGeo - (num(geoTxt) - C * Math.log(M0 / 600))) <= 1, tankTxt);
  await page.click('#mvwp-gto');
  await page.waitForTimeout(400);
  chk('Geostationary transfer: one burn, given at the plan\'s start, which flown ends on that orbit (not read off the orbit before it)',
    /in one burn/.test(await text('#mvtransfer')) && (await text('#mvflown')).startsWith('Flown with the whole plan'), `${await text('#mvtransfer')}; ${await text('#mvflown')}`);
  await page.click('#mvwp-geo');
  await page.waitForTimeout(400);
  await page.click('#mvuse');
  await page.waitForTimeout(400);
  s = await plan();
  chk('Use these burns: two nodes in the plan, and after them the craft is on that orbit', s.nodes.length === 2 && (await text('#mvarrived')).length > 0, `${s.nodes.length} nodes`);
  await tab('Burns');
  await page.locator('.nodes .list .row').nth(1).click();
  await page.waitForTimeout(200);
  chk('the second node\'s orbit after the burn is geostationary', Math.abs(num(await text('#mvafterpe')) - 35786) <= 1 && Math.abs(num(await text('#mvafterap')) - 35786) <= 1,
    `Pe ${await text('#mvafterpe')}, Ap ${await text('#mvafterap')}`);
  await page.click('text=Delete all nodes');
  await tab('Target');
  await page.click('#mvwp-geo');
  await page.waitForTimeout(300);
  P = await pts();
  const tAp = P.target.find(h => h.id === 'ap'), tPe = P.target.find(h => h.id === 'pe');
  const ha0 = (await tgt()).w.ha, before6 = await text('#mvtransfer'), cam6 = await camera();
  {
    const a0 = at(tAp), d = { x: tAp.x - tPe.x, y: tAp.y - tPe.y }, L = Math.hypot(d.x, d.y);
    await page.mouse.move(a0.x, a0.y); await page.mouse.down();
    for (let k = 1; k <= 10; k++) await page.mouse.move(a0.x + d.x / L * 60 * k / 10, a0.y + d.y / L * 60 * k / 10);
    await page.mouse.up(); await page.waitForTimeout(300);
  }
  T = await tgt();
  chk('Ap dragged outward lifts the apoapsis, and the transfer follows', T.w.ha > ha0 + 1000 && (await text('#mvtransfer')) !== before6, `${ha0.toFixed(0)} -> ${T.w.ha.toFixed(0)} km; ${await text('#mvtransfer')}`);
  P = await pts();
  {
    const tl = P.target.find(h => h.id === 'tilt'), i0 = T.w.i, a0 = at(tl);
    await page.mouse.move(a0.x, a0.y); await page.mouse.down();
    for (let k = 1; k <= 10; k++) await page.mouse.move(a0.x, a0.y - 6 * k);
    await page.mouse.up(); await page.waitForTimeout(300);
    chk('the tilt dragged turns the inclination', Math.abs((await tgt()).w.i - i0) > 1e-3, `${(i0 * 180 / Math.PI).toFixed(2)} -> ${((await tgt()).w.i * 180 / Math.PI).toFixed(2)}°`);
  }
  {
    const cam = await camera();
    chk('a drag of the ghost leaves the camera where it was', cam.every((v, k) => Math.abs(v - cam6[k]) < 1e-9), `${cam6.map(v => v.toFixed(3))} -> ${cam.map(v => v.toFixed(3))}`);
  }
  await page.fill('#mvw-hp', '1200'); await page.press('#mvw-hp', 'Tab');
  await page.waitForTimeout(200);
  chk('a height typed is the orbit wanted\'s', (await tgt()).w.hp === 1200);
  await page.click('#mvwp-sso');
  await page.waitForTimeout(800);
  /* sun-synchronous by J2's closed form, apart from the console planner's SGP4 rate the page uses: within a tenth of a degree */
  const J2 = 1.08262668e-3, RHO = 2 * Math.PI / (365.2421897 * 86400), muW = 398600.4418;
  const iJ2 = Math.acos(-2 * RHO * R0 ** 3.5 / (3 * J2 * RE * RE * Math.sqrt(muW))) * 180 / Math.PI;
  T = await tgt();
  chk('Sun-synchronous: a circle at the craft\'s height, at the inclination J2 gives within 0.1°',
    Math.abs(T.w.hp - 300) < 1e-6 && T.w.ha === T.w.hp && Math.abs(T.w.i * 180 / Math.PI - iJ2) < 0.1,
    `${T.w.hp.toFixed(6)} × ${T.w.ha.toFixed(6)} km at ${(T.w.i * 180 / Math.PI).toFixed(3)}° against ${iJ2.toFixed(3)}°`);
  chk('and the other ways there are listed', T.usable > 1, `${T.usable} ways`);
  await tab('Craft');
  await page.getByRole('group', { name: 'Where the craft starts' }).getByRole('button', { name: 'Lunar orbiter' }).click();
  await page.locator('section.craft .list .row', { hasText: 'LRO' }).first().click();
  await page.waitForTimeout(400);
  chk('an orbit about the Earth wanted from a lunar orbit is no transfer, and says why', (await text('.wanted .note.bad')).includes('about one body'), await text('.wanted .note.bad'));
  await tab('Target');
  await page.click('#mvwp-lunar-polar');
  await page.waitForTimeout(400);
  chk('100 km polar about the Moon: a transfer, which flown ends there', /m\/s/.test(await text('#mvtransfer')) && (await text('#mvflown')).startsWith('Flown with the whole plan'), `${await text('#mvtransfer')}; ${await text('#mvflown')}`);

  console.log('\n7. the Moon on arrival');
  /* an Earth craft again (the reader's own), the plan's start fixed, and a flyby worked out here with the planner's maths */
  await tab('Craft');
  await page.getByRole('group', { name: 'Where the craft starts' }).getByRole('button', { name: 'Your own' }).click();
  await tab('Burns');
  if (await page.locator('text=Delete all nodes').count()) await page.click('text=Delete all nodes');
  await page.evaluate(t => { window.__mission.target.stop(); window.__mission.clock.setStart(t); }, T_FLY);
  await page.getByRole('group', { name: 'Look at' }).getByRole('button', { name: 'Earth' }).click();
  await page.waitForTimeout(400);
  chk('a plan that never reaches the Moon draws no Moon on arrival', (await pts()).ghosts.length === 0);
  const fl = await page.evaluate(() => { const p = window.__mission.plan, g = p.trajectory.segments[0]; return { start: { body: g.body, t: g.t0, s: g.s0 }, horizonMs: p.horizonDays * 86400e3 }; });
  const fb = flyby(fl.start, fl.horizonMs);
  chk('the suite finds a flyby to put on the page', !!fb);
  if (fb) {
    const e = M.patched.encounters(fb.tr)[0], want = toScene(M.ephem.moonAt(e.t).r);
    await page.evaluate(n => { window.__mission.plan.add(n.t, n.dv); }, fb.node);
    await page.waitForTimeout(400);
    let G = (await pts()).ghosts;
    chk('a flyby: one Moon on arrival, drawn where the Moon is at the closest approach', G.length === 1 && G[0].shown && Math.abs(G[0].t - e.t) < 1 &&
      Math.hypot(G[0].at[0] - want[0], G[0].at[1] - want[1], G[0].at[2] - want[2]) < 1e-6, JSON.stringify(G.map(g => ({ t: new Date(g.t).toISOString(), at: g.at.map(v => +v.toFixed(4)) }))));
    const words = await text('.mlabel-ghost'), mt = words.match(/^Moon on arrival · T\+(?:(\d+) d )?(\d\d):(\d\d):(\d\d)$/);
    const said = mt ? (+(mt[1] || 0)) * 86400 + (+mt[2]) * 3600 + (+mt[3]) * 60 + (+mt[4]) : NaN;
    chk('its words say when, to the second, as time into the plan', Math.abs(said - (e.t - T_FLY) / 1000) <= 0.5, words);
    const pe = (await page.locator('.mlabel-apsis').allInnerTexts()).filter(s => s === `Pe ${Math.round(e.d - R_MOON).toLocaleString('en-US')} km`);
    chk('and the flyby drawn by it is labelled with the periselene it passes it at', pe.length === 1, `Pe ${Math.round(e.d - R_MOON)} km`);
    const look = async (back, up, side) => {
      await page.evaluate(([at, b, u, s]) => { const sc = window.__mission.scene; sc.controls.target.set(at[0], at[1], at[2]); sc.camera.position.set(at[0] + s, at[1] + u, at[2] + b); sc.request(); }, [G[0].at, back, up, side]);
      await page.waitForTimeout(300);
      return (await pts()).ghosts[0];
    };
    const far = await look(55, 95, 10), near = await look(1.6, 1.3, 0.9);
    chk('far out it is a ring that keeps its size; close up, the Moon alone', far.ring && !near.ring && near.shown);
    await page.evaluate(t => window.__mission.clock.seek(t + 60_000), e.t);
    await page.waitForTimeout(300);
    G = (await pts()).ghosts;
    const goneLabel = await page.locator('.mlabel-ghost').count();
    await page.evaluate(t => window.__mission.clock.seek(t), T_FLY);
    await page.waitForTimeout(300);
    chk('gone once the clock passes that instant, when the Moon itself is there; back before it', !G[0].shown && !G[0].ring && goneLabel === 0 && (await pts()).ghosts[0].shown);
    /* an insertion at the periselene: the lunar orbit after it is drawn about the Moon at the run's start, which is that instant */
    const loi = M.target.lunarInsertion(fb.tr);
    await page.evaluate(n => { window.__mission.plan.add(n.t, n.dv); }, { t: loi.t, dv: loi.dv });
    await page.waitForTimeout(400);
    G = (await pts()).ghosts;
    chk('with an insertion there, still one, at the insertion, round which the lunar orbit is drawn', G.length === 1 && Math.abs(G[0].t - loi.t) < 1 && (await text('.mlabel-ghost')).startsWith('Moon on arrival'),
      `${G.length} at ${G.map(g => new Date(g.t).toISOString())}, the insertion at ${new Date(loi.t).toISOString()}`);
    /* aimed at the Moon's centre */
    await page.click('text=Delete all nodes');
    await page.evaluate(n => { window.__mission.plan.add(n.t, n.dv); }, fb.centre);
    await page.waitForTimeout(400);
    const hit = M.patched.encounters(M.patched.buildTrajectory(fl.start, [fb.centre], { horizonMs: fl.horizonMs, moon: M.ephem.moonAt }))[0];
    G = (await pts()).ghosts;
    chk('aimed at its centre, the Moon at impact, at the instant the craft reaches the surface', !!hit && hit.impact && G.length === 1 && Math.abs(G[0].t - hit.t) < 1 &&
      (await text('.mlabel-ghost')).startsWith('Moon at impact · T+'), await text('.mlabel-ghost'));
    /* how the plan ends is said of the body its last arc is about (words.ts, ENDS), in the words it always had */
    chk('and the summary over the tabs says when and how the plan ends, of the body it ends on', /^Ends at T\+[\d d:]+: hits the Moon$/.test(await text('#mvsummary-end')), await text('#mvsummary-end'));
  }
  await tab('Craft');
  await page.getByRole('group', { name: 'Where the craft starts' }).getByRole('button', { name: 'Lunar orbiter' }).click();
  await page.locator('section.craft .list .row', { hasText: 'LRO' }).first().click();
  await page.waitForTimeout(400);
  chk('a craft about the Moon from the start has no arrival to draw', (await pts()).ghosts.length === 0);

  console.log('\n8. what GCAT knows');
  /* the table the page ships, which tests/mission/known.test.ts holds to its record; the Δv is worked out here */
  const KT = JSON.parse(fs.readFileSync(path.join(H.ROOT, 'data', 'known-craft.json'), 'utf8'));
  const mass = async () => ({
    preset: await page.locator('#mvpreset').inputValue(), dry: num(await page.locator('#mvdry').inputValue()), fuel: num(await page.locator('#mvfuel').inputValue()),
    isp: num(await page.locator('#mvisp').inputValue()), thrust: num(await page.locator('#mvthrust').inputValue()),
    dv: num(await text('#mvdvavail')), note: await text('#mvknown')
  });
  const pickSat = async n => {
    await tab('Craft');
    await page.getByRole('group', { name: 'Where the craft starts' }).getByRole('button', { name: 'Satellite' }).click();
    await page.fill('#mvsearch', n);
    await page.locator('section.craft .list .row', { hasText: n }).first().click();
    await page.waitForFunction(() => { const k = document.querySelector('#mvknown'); return !!k && !/Looking it up/.test(k.textContent || ''); }, null, { timeout: 15000 });
    return mass();
  };
  const rocket = (dry, fuel, isp) => isp * G0 * Math.log((dry + fuel) / dry);
  {
    const r = KT.craft['22787'], e = KT.engines[r[6]];
    const m = await pickSat('22787');
    chk('a satellite picked: its dry mass and propellant at launch are GCAT\'s, its engine found by name, and said where from',
      m.preset === 'known' && m.dry === r[3] && m.fuel === r[1] - r[3] && m.isp === e[0] && m.thrust === e[1] && m.note.includes(r[0]) && m.note.includes('estimate'),
      JSON.stringify(m));
    chk('and the Δv in the tank follows from them by the rocket equation', Math.abs(m.dv - rocket(m.dry, m.fuel, m.isp)) <= 0.5, `${m.dv} m/s`);
  }
  {
    const r = KT.craft['23802'], e = KT.engines[r[6]];
    const m = await pickSat('23802');
    chk('a count of engines ("MR-50 x 4") is the thrust of all of them', r[9] === 4 && m.thrust === 4 * e[1] && m.isp === e[0], `${m.thrust} N`);
  }
  {
    const m = await pickSat('25544');
    chk('the catalogue\'s 25544 is GCAT\'s Zarya, and the page says so', m.note.includes('Zarya') && m.dry === KT.craft['25544'][3], m.note);
  }
  {
    const r = KT.craft['27844'];
    const m = await pickSat('27844');
    chk('a CubeSat with no engine named: no propellant counted, and the engine is the last one chosen or typed, as said',
      r[5] === null && m.fuel === 0 && m.dv === 0 && m.isp === ISP && m.thrust === F && m.note.includes('last one chosen'), JSON.stringify(m));
  }
  await page.getByRole('group', { name: 'Where the craft starts' }).getByRole('button', { name: 'Lunar orbiter' }).click();
  await page.locator('section.craft .list .row', { hasText: 'LRO' }).first().click();
  await page.waitForFunction(() => { const k = document.querySelector('#mvknown'); return !!k && !/Looking it up/.test(k.textContent || ''); }, null, { timeout: 15000 });
  {
    const r = KT.craft[KT.lunar.lro], m = await mass();
    chk('a lunar orbiter picked: LRO\'s own figures, by its catalogue number', m.dry === r[3] && m.fuel === r[1] - r[3] && m.note.includes('Lunar Reconnaissance Orbiter'), JSON.stringify(m));
    await page.selectOption('#mvpreset', 'cubesat');
    const c = await mass();
    await page.selectOption('#mvpreset', 'known');
    const back = await mass();
    chk('a class preset in its place, and back to GCAT\'s again from the list', c.dry === 4 && c.note === '' && back.dry === r[3] && back.preset === 'known', `${c.dry} kg, then ${back.dry} kg`);
    await page.fill('#mvdry', '1500'); await page.press('#mvdry', 'Tab');
    await page.waitForTimeout(150);
    const typed = await mass();
    chk('a figure typed makes the craft the reader\'s own, and the note goes', typed.preset === 'custom' && typed.dry === 1500 && typed.note === '', JSON.stringify(typed));
  }

  console.log('\n9. the planets');
  {
    /* the store the view at the planets' scale uses, through the facade: the page fetches its own decade of DE440 and builds the sky
       about the Sun on it, and where Mars and the Earth are then is what the node build gives from the same files */
    await page.waitForFunction(() => !!(window.__mission && window.__mission.solar), null, { timeout: 15000 });
    const tP = Date.UTC(2031, 5, 1, 6), fetched = [];
    const seen = r => { const u = new URL(r.url()); if (/\.(bin|json)$/.test(u.pathname)) fetched.push(u.pathname); };
    page.on('response', seen);
    const got = await page.evaluate(async t => {
      const s = window.__mission.solar, sky = await s.ensure(t, t + 86400e3);
      const v = x => [x.r.x, x.r.y, x.r.z, x.v.x, x.v.y, x.v.z];
      return { status: s.status, span: sky.span, mars: v(sky.stateOf('mars', t)), earth: v(sky.stateOf('earth', t)) };
    }, tP);
    page.off('response', seen);
    const IX = JSON.parse(fs.readFileSync(path.join(H.ROOT, 'data', 'de440', 'index.json'), 'utf8'));
    const d = IX.decades.find(x => x.year === 2030), b = fs.readFileSync(path.join(H.ROOT, 'data', 'de440', d.file));
    const ab = new ArrayBuffer(b.length);
    new Uint8Array(ab).set(b);
    const MOONS = JSON.parse(fs.readFileSync(path.join(H.ROOT, 'data', 'moons.json'), 'utf8')).moons;
    const sky = M.solar.solarSky(IX, [{ year: 2030, et0: d.et0, et1: d.et1, data: new Float64Array(ab), runs: d.runs }], M.ephem.moonAt, MOONS);
    const v6 = x => [x.r.x, x.r.y, x.r.z, x.v.x, x.v.y, x.v.z], off = (a, c) => Math.max(...a.map((x, i) => Math.abs(x - c[i])));
    const dm = off(got.mars, v6(sky.stateOf('mars', tP))), de = off(got.earth, v6(sky.stateOf('earth', tP)));
    chk('the page fetches one decade of DE440 from itself, and builds the sky about the Sun on it',
      got.status === 'ready' && got.span.from === Date.UTC(2030, 0, 1) && got.span.to === Date.UTC(2040, 0, 1) && fetched.filter(u => /\.bin$/.test(u)).length === 1,
      JSON.stringify({ status: got.status, fetched }));
    chk('where Mars and the Earth are then is what the node build gives from the same files', dm < 1e-6 && de < 1e-6, `Mars ${dm.toExponential(1)}, the Earth ${de.toExponential(1)} (km or km/s)`);
  }

  console.log('\n10. the view among the planets');
  {
    /* afresh: the page's default craft, a 300 km circle, and no nodes */
    await page.goto(srv.url('mission.html?tle=embedded'), { waitUntil: 'load' });
    await page.waitForFunction(() => !!window.__mission, null, { timeout: 20000 });
    await page.waitForTimeout(600);
    const cv = await page.locator('#mvcanvas').boundingBox(), mid = { x: cv.width / 2, y: cv.height / 2 };
    const off = p => p ? Math.hypot(p.x - mid.x, p.y - mid.y) : Infinity;
    const look = () => page.evaluate(() => {
      const m = window.__mission, tr = m.plan.trajectory;
      return { P: m.scene.testPoints(), root: tr && tr.sky.root, segs: tr ? tr.segments.map(g => g.body + ':' + g.end).join(' ') : '' };
    });
    const focusOn = async f => { await page.selectOption('#mvfocus', f); await page.waitForTimeout(350); return look(); };
    const names = () => page.evaluate(() => [...document.querySelectorAll('.mlabel-body')].filter(e => !e.hidden).map(e => e.textContent));
    /* each crossing as drawn: the last point of one arc and the first of the next, on screen (both in front of the camera), or in
       the scene's units (Earth radii), wherever the camera is */
    const joins = P => P.path.flatMap((p, k) => k && p.arc !== P.path[k - 1].arc && p.front && P.path[k - 1].front ? [Math.hypot(p.x - P.path[k - 1].x, p.y - P.path[k - 1].y)] : []);
    const gaps = P => P.path.flatMap((p, k) => k && p.arc !== P.path[k - 1].arc ? [Math.hypot(...p.at.map((x, i) => x - P.path[k - 1].at[i]))] : []);

    const horizons = await page.locator('#mvhorizon option').evaluateAll(os => os.map(o => [o.value, o.textContent]));
    chk('time warp goes to ×10M, and the plan\'s horizon to ten years',
      (await page.getByRole('group', { name: 'Time warp' }).getByRole('button', { name: '×10M' }).count()) === 1 && horizons.some(([v, t]) => v === '3652.5' && t === '10 years'),
      horizons.map(h => h[1]).join(', '));

    await mark('sun', true);
    await page.waitForFunction(() => !!window.__mission.solar.sky && !!document.querySelector('#mvfocus'), null, { timeout: 20000 });
    await page.waitForTimeout(400);
    let L = await look();
    const foci = await page.locator('#mvfocus option').evaluateAll(os => os.map(o => o.value));
    chk('Solar system flies the plan in the Sun\'s sky, and any of its bodies, or the craft, can be the focus',
      L.root === 'sun' && L.segs === 'earth:horizon' && ['sun', 'mercury', 'venus', 'earth', 'moon', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'craft'].every(f => foci.includes(f)),
      `${L.root}: ${L.segs}; ${foci.join(' ')}`);
    const earth = L.P.bodies.find(b => b.id === 'earth');
    chk('about the Earth the view is the Earth\'s own: centred on it, its name over it (its own sphere does not hide it)',
      L.P.root === 'earth' && off(earth) < 0.5 && !earth.ring && (await names()).includes('Earth'), `${L.P.root}, ${off(earth).toFixed(2)} px`);

    L = await focusOn('mars');
    const mars = L.P.bodies.find(b => b.id === 'mars');
    chk('a Mars focus: the view about Mars, Mars at the centre of the canvas and drawn whole, not as a ring',
      L.P.root === 'mars' && off(mars) < 0.5 && !mars.ring, `${L.P.root}, ${off(mars).toFixed(2)} px, ring ${mars.ring}`);

    L = await focusOn('sun');
    const inSight = L.P.bodies.filter(b => b.front && b.x >= 0 && b.x <= cv.width && b.y >= 0 && b.y <= cv.height);
    const moon = L.P.bodies.find(b => b.id === 'moon'), e2 = L.P.bodies.find(b => b.id === 'earth'), shown = await names();
    /* the planets: a moon in sight is a pixel or two from its planet, and drawn as the planet's dot (below) */
    const planets = new Set(['sun', 'mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto']);
    chk('from the Sun every body in sight is a ring, a dot that keeps its size', inSight.filter(b => planets.has(b.id)).length >= 5 && inSight.filter(b => planets.has(b.id)).every(b => b.ring),
      inSight.map(b => b.id + (b.ring ? '(ring)' : '')).join(' '));
    chk('and the Moon, a pixel from the Earth, is drawn as the Earth\'s dot: no ring or name of its own over it',
      Math.hypot(moon.x - e2.x, moon.y - e2.y) < 12 && !moon.ring && !shown.includes('Moon') && shown.includes('Earth'), shown.join(', '));

    /* out of the Earth's sphere: 4 km/s prograde from the 300 km circle, a year of it */
    await page.selectOption('#mvhorizon', '365.25');
    await tab('Burns');
    await page.click('#mvaddnode');
    await page.waitForTimeout(250);
    await page.fill('#mvdv-p', '4000');
    await page.press('#mvdv-p', 'Tab');
    await page.waitForTimeout(600);
    L = await look();
    const atSun = joins(L.P);
    L = await focusOn('earth');
    const atEarth = gaps(L.P);
    chk('a departure flown out of the Earth\'s sphere is drawn unbroken: every crossing within half a pixel seen from the Sun, and within 600 m about the Earth',
      L.segs === 'earth:node earth:soi-out sun:horizon' && atSun.length === 2 && atEarth.length === 2 && atSun.every(d => d < 0.5) && atEarth.every(d => d < 1e-4),
      `${L.segs}; from the Sun ${atSun.map(d => d.toFixed(3)).join(', ')} px, about the Earth ${atEarth.map(d => (d * 6378.137).toFixed(4)).join(', ')} km`);

    /* half a year on, the craft about the Sun: its line passes through it, and its marker is drawn where it is */
    await page.evaluate(() => { const c = window.__mission.clock; c.seek(c.start + 0.5 * 365.25 * 86400e3); });
    await page.waitForTimeout(300);
    L = await focusOn('craft');
    const toSeg = (p, a, b) => { const dx = b.x - a.x, dy = b.y - a.y, l = dx * dx + dy * dy, u = l ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l)) : 0; return Math.hypot(a.x + u * dx - p.x, a.y + u * dy - p.y); };
    let onLine = Infinity;
    for (let k = 1; k < L.P.path.length; k++) { const a = L.P.path[k - 1], b = L.P.path[k]; if (a.arc === b.arc && a.front && b.front) onLine = Math.min(onLine, toSeg(mid, a, b)); }
    chk('mid-cruise, a craft focus: the view about the Sun, the craft at the centre and on its line as drawn (a chord of the even samples passes 8,600 km off)',
      L.P.root === 'sun' && off(L.P.craft) < 0.5 && onLine < 0.5, `${L.P.root}, ${off(L.P.craft).toFixed(3)} px, the line ${onLine.toFixed(3)} px from it`);
    const px = await page.evaluate(() => {
      /* the frame drawn again and read back at once (the canvas keeps no drawing buffer): the marker's bright pixels near the centre */
      const s = window.__mission.scene, r = s.renderer, gl = r.getContext();
      r.render(s.scene, s.camera);
      const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, n = 41, x0 = (w >> 1) - 20, y0 = (h >> 1) - 20, b = new Uint8Array(4 * n * n);
      gl.readPixels(x0, y0, n, n, gl.RGBA, gl.UNSIGNED_BYTE, b);
      let sx = 0, sy = 0, c = 0;
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = 4 * (y * n + x); if (b[i] > 200 && b[i + 1] > 200 && b[i + 2] > 200) { sx += x; sy += y; c++; } }
      const dpr = w / r.domElement.clientWidth;
      return { c, dx: (x0 + sx / c + 0.5 - w / 2) / dpr, dy: (y0 + sy / c + 0.5 - h / 2) / dpr };
    });
    chk('and its marker is drawn there to the pixel, 1.5 AU from the view\'s root (placed in double precision: a single float there is good to 13 km)',
      px.c >= 20 && Math.hypot(px.dx, px.dy) < 1, `${px.c} px lit, centred ${px.dx.toFixed(2)}, ${px.dy.toFixed(2)} px off`);

    L = await focusOn('jupiter');
    const J = await page.evaluate(async () => {
      /* forty frames of ×10M from the plan's start: where Jupiter is drawn on screen, frame by frame */
      const m = window.__mission, c = m.clock, cvs = document.querySelector('#mvcanvas'), cx = cvs.clientWidth / 2, cy = cvs.clientHeight / 2, dev = [];
      c.seek(c.start);
      const t0 = c.exact();
      c.setRate(10000000);
      c.play();
      for (let k = 0; k < 40; k++) {
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
        const j = m.scene.testPoints().bodies.find(b => b.id === 'jupiter');
        dev.push(Math.hypot(j.x - cx, j.y - cy));
      }
      c.pause();
      c.setRate(1);
      return { max: Math.max(...dev), days: (c.exact() - t0) / 86400e3 };
    });
    chk('a Jupiter focus at ×10M: Jupiter stays at the centre frame after frame, the view about it as it moves on its orbit',
      J.days > 30 && J.max < 0.5, `${J.days.toFixed(0)} days in 40 frames, at most ${J.max.toFixed(3)} px off`);

    /* the catalogue's moons: every one a focus, a moon's view its planet's */
    {
      const all = ['phobos', 'deimos', 'io', 'europa', 'ganymede', 'callisto', 'enceladus', 'tethys', 'dione', 'rhea', 'titan', 'iapetus',
        'ariel', 'umbriel', 'titania', 'oberon', 'miranda', 'triton', 'charon'];
      const listed = await page.locator('#mvfocus option').evaluateAll(os => os.map(o => o.value));
      const I = await focusOn('io'), io = I.P.bodies.find(b => b.id === 'io');
      const four = I.P.bodies.filter(b => ['io', 'europa', 'ganymede', 'callisto'].includes(b.id)).length;
      chk('the catalogue\'s nineteen moons can each be the focus; Io\'s view is about Jupiter, Io at its centre, Jupiter\'s four moons in its sky',
        all.every(id => listed.includes(id)) && I.P.root === 'jupiter' && off(io) < 0.5 && four === 4, `${I.P.root}, ${off(io).toFixed(2)} px, ${four} moons`);
    }

    /* a node on the cruise: the arc after it goes round the Sun, about which the orbit wanted is not offered: the planner has the planets' and the moons' equators */
    await page.evaluate(() => { const m = window.__mission; m.plan.add(m.clock.start + 200 * 86400e3); });
    await page.waitForTimeout(400);
    const not = await text('#mvwantednot');
    chk('a node on the cruise: the orbit wanted is not offered about the Sun, and the panel says so',
      not.includes('goes round the Sun') && (await page.locator('#mvwanted').count()) === 0, not);

    await page.evaluate(() => window.__mission.clock.setStart(Date.UTC(1995, 0, 1)));
    await page.waitForTimeout(400);
    const outside = await text('#mvplanets');
    chk('a plan started before 2000 is not flown among the planets, and the view says why',
      outside.includes('2000 to 2100') && await page.evaluate(() => window.__mission.plan.trajectory === null), outside);
    await page.click('#mvnow');
    await page.waitForTimeout(400);

    /* the check marks: one body at a time in or out of the plan */
    {
      await page.click('#mvbodies');
      await page.waitForSelector('#mvbody-charon');
      const list = await page.evaluate(() => [...document.querySelectorAll('#mvbodylist input')].map(i => ({ id: i.id.slice(7), on: i.checked, fixed: i.disabled })));
      await page.keyboard.press('Escape');
      chk('the list of bodies: the Earth always in, the Moon, the Sun, every planet and the catalogue\'s moons under theirs, all checked with the Sun',
        list.length === 30 && list[0].id === 'earth' && list[0].on && list[0].fixed && list.slice(1).every(x => x.on && !x.fixed) && list.findIndex(x => x.id === 'io') === list.findIndex(x => x.id === 'jupiter') + 1,
        list.map(x => x.id).join(' '));
      const inSky = () => page.evaluate(() => Object.keys(window.__mission.solar.sky.bodies));
      await mark('io', false);
      await mark('jupiter', false);
      const without = await inSky(), foci = await page.locator('#mvfocus option').evaluateAll(os => os.map(o => o.value));
      chk('Jupiter cleared takes its moons out of the plan with it: out of the sky and of the focus list, the plan flown without them',
        !['jupiter', 'io', 'europa', 'ganymede', 'callisto'].some(b => without.includes(b) || foci.includes(b)) && without.includes('saturn') && !!(await page.evaluate(() => window.__mission.plan.trajectory)),
        `${without.length} bodies`);
      await mark('europa', true);
      const back = await inSky();
      chk('a moon checked brings its planet back with it; the moon cleared by itself stays out', ['jupiter', 'europa', 'ganymede', 'callisto'].every(b => back.includes(b)) && !back.includes('io'),
        `${back.length} bodies`);
      await mark('io', true);
    }

    await mark('sun', false);
    await page.waitForTimeout(400);
    L = await look();
    chk('back to Earth and Moon: the plan flown about the Earth and its Moon again, in their own view',
      L.root === 'earth' && L.P.root === undefined && (await page.locator('#mvfocus').count()) === 0 && (await names()).every(n => n === 'Moon'),
      `${L.root}: ${L.segs}`);
    /* the Moon cleared too: the Earth alone */
    await mark('moon', false);
    const alone = await page.evaluate(() => { const tr = window.__mission.plan.trajectory; return { bodies: Object.keys(tr.sky.bodies), targets: window.__mission.trip.targets.length, button: document.querySelector('#mvbodies').textContent }; });
    chk('the Moon cleared: the plan flown about the Earth alone, the Moon not drawn, nowhere for a trip to go',
      alone.bodies.join() === 'earth' && !(await names()).includes('Moon') && alone.targets === 0 && /Earth alone/.test(alone.button), JSON.stringify(alone));
    await mark('moon', true);
  }

  console.log('\n11. a trip to another body');
  {
    /* afresh, in the Earth and Moon's sky: the page's 300 km circle, from a start of the suite's own. From the page's own start (the
       hour the suite runs) the way to Mars can pass through the Moon's sphere, and the aiming then runs out of its flights: started
       every three hours of 2026-10-30, from 06:00 UTC on it passed the Moon at 17,000 to 57,000 km and stopped 45,600 to 221,000 km
       off Mars; from 00:00 and 03:00 it met no Moon and reached 300 km in 15 flights */
    await page.goto(srv.url('mission.html?tle=embedded'), { waitUntil: 'load' });
    await page.waitForFunction(() => !!window.__mission, null, { timeout: 20000 });
    await page.evaluate(t => window.__mission.clock.setStart(t), Date.UTC(2026, 9, 30));
    await page.waitForTimeout(600);
    const T = () => page.evaluate(() => {
      const m = window.__mission, tr = m.plan.trajectory, t = m.trip;
      const arc = g => g ? { body: g.body, end: g.end, pe: g.el.rp, ap: g.el.ra } : null;
      return {
        nodes: m.plan.nodes.map(n => ({ id: n.id, dv: Math.hypot(n.dv.p, n.dv.n, n.dv.r) })), segs: tr ? tr.segments.map(g => g.body + ':' + g.end) : [],
        last: tr ? arc(tr.segments[tr.segments.length - 1]) : null, moon: tr ? arc(tr.segments.find(g => g.body === 'moon')) : null,
        mars: tr ? arc(tr.segments.find(g => g.body === 'mars')) : null, aimed: t.aimed, refusal: t.refusal, cell: t.cell,
        best: t.chop && t.chop.best, n: t.chop ? [t.chop.deps.length, t.chop.tofs.length] : null, insId: t.insId, horizon: m.plan.horizonDays,
        R: m.solar.sky ? m.solar.sky.bodies.mars.R : null
      };
    });
    const settle = () => page.waitForFunction(() => !window.__mission.trip.busy, null, { timeout: 60000 });
    const figure = (s, what) => num((s.match(new RegExp(what + ' ([\\d,.]+)')) || [])[1]);

    await tab('Trip');
    await page.click('#mvtrip-find');
    await page.waitForFunction(() => !!window.__mission.trip.chop, null, { timeout: 30000 });
    await settle();
    let S = await T();
    const cell1 = await text('#mvtrip-cell'), rows = await page.locator('#mvtrip-windows tbody tr').count();
    chk('to the Moon: the porkchop of its windows from the craft\'s own orbit, the cheapest chosen, its figures shown and five windows listed',
      S.best && S.cell && S.cell.i === S.best.i && S.cell.j === S.best.j && figure(cell1, 'departure') > 3000 && rows === 5, cell1.replace(/\s+/g, ' '));
    /* a click on the plot chooses the cell under it, and the arrow keys move it */
    {
      const b = await page.locator('#mvtrip-chop').boundingBox(), [nD, nT] = S.n;
      await page.mouse.click(b.x + b.width * (10.5 / nD), b.y + b.height * (1 - 4.5 / nT));
      const a = (await T()).cell;
      await page.keyboard.press('ArrowRight');
      await page.keyboard.press('ArrowUp');
      const c2 = (await T()).cell;
      await page.keyboard.press('Home');
      const home = (await T()).cell;
      chk('a click on the porkchop chooses the cell under it; the arrow keys move it, and Home goes back to the cheapest',
        a.i === 10 && a.j === 4 && c2.i === 11 && c2.j === 5 && home.i === S.best.i && home.j === S.best.j, JSON.stringify([a, c2, home]));
    }
    await page.click('#mvtrip-use');
    await page.waitForTimeout(300);
    S = await T();
    chk('its departure put into the plan: the burn the cell said, and the plan reaches the Moon',
      S.nodes.length === 1 && Math.abs(S.nodes[0].dv - figure(cell1, 'departure')) <= 1 && S.segs.includes('earth:soi-in'), `${Math.round(S.nodes[0].dv)} m/s; ${S.segs.join(' ')}`);
    await page.click('#mvtrip-aim');
    await page.waitForFunction(() => !!window.__mission.trip.aimed, null, { timeout: 60000 });
    await settle();
    S = await T();
    chk('aimed at a 100 km periselene, in the worker', S.aimed.converged && Math.abs(S.moon.pe - R_MOON - 100) <= 1, `${(S.moon.pe - R_MOON).toFixed(2)} km in ${S.aimed.flights} flights`);
    await page.click('#mvtrip-insert');
    await page.waitForTimeout(300);
    S = await T();
    const loi = S.nodes.find(x => x.id === S.insId), vis1 = await text('#mvtrip-visits');
    chk('and inserted there into a 100 km circle, at the 0.8 to 0.9 km/s the README quotes',
      S.last.body === 'moon' && Math.abs(S.last.pe - R_MOON - 100) <= 1 && Math.abs(S.last.ap - R_MOON - 100) <= 1 && ['0.8', '0.9'].includes((loi.dv / 1000).toFixed(1)), `${Math.round(loi.dv)} m/s`);
    chk('the visit says when and how high the craft passes, how fast it came in, and that it stays', /Moon, T\+.*periapsis 100 km/.test(vis1) && /km\/s in; captured/.test(vis1), vis1.replace(/\s+/g, ' '));
    /* the same plan with every body's pull: in the Earth and Moon's sky, the two of them at once */
    await page.click('#mvfull-run');
    await page.waitForFunction(() => !!window.__mission.trip.full, null, { timeout: 60000 });
    await settle();
    const fullMoon = await text('#mvfull-visits'), fullEnd = await text('#mvfull-end');
    const fullWho = await page.evaluate(() => window.__mission.trip.full.flight.bodies.join(','));
    chk('flown with every body\'s pull, the Earth and the Moon at once: the Moon\'s visit as planned and as flown, and where the flight ends',
      fullWho === 'earth,moon' && /^Moon, T\+[^:]+:\d\d:\d\d: 100 km planned\.\s+With every body’s pull(,| it hits the Moon)/.test(fullMoon) && /^It (is flown|hits|comes down|leaves)/.test(fullEnd),
      fullMoon.replace(/\s+/g, ' ') + ' | ' + fullEnd);

    /* among the planets: Mars, from the same 300 km circle */
    await page.evaluate(() => { window.__mission.plan.clear(); window.__mission.trip.forget(); });
    await mark('sun', true);
    await page.waitForFunction(() => !!window.__mission.solar.sky && !!window.__mission.plan.trajectory, null, { timeout: 20000 });
    await page.selectOption('#mvtrip-to', 'mars');
    await page.waitForTimeout(150);
    await page.click('#mvtrip-find');
    await page.waitForFunction(() => window.__mission.trip.chop && window.__mission.trip.chop.to.id === 'mars', null, { timeout: 60000 });
    await settle();
    const totals = await page.locator('#mvtrip-windows tbody tr td:last-child').allInnerTexts();
    const span = await page.evaluate(() => { const c = window.__mission.trip.chop; return (c.deps[c.deps.length - 1] - c.deps[0]) / 86400e3; });
    chk('to Mars: the porkchop over a synodic period and a fifth, its windows listed by the burn from the craft\'s own orbit, with the capture',
      totals.length === 5 && totals.map(num).every((x, k, a) => !k || x >= a[k - 1]) && span > 1.15 * 779.9 && span < 1.25 * 779.9, `${span.toFixed(0)} days; ${totals.join(', ')}`);
    await page.click('#mvtrip-use');
    await page.waitForTimeout(600);
    S = await T();
    chk('its departure put in: the plan leaves the Earth\'s sphere, crosses to Mars\'s and is flown long enough to arrive',
      S.segs.includes('earth:soi-out') && S.segs.includes('sun:soi-in') && !!S.mars && S.horizon >= 365.25, S.segs.join(' '));
    await page.selectOption('#mvfocus', 'sun');
    await page.waitForTimeout(500);
    const ghost = await page.evaluate(() => { const g = window.__mission.scene.testPoints().ghosts.find(x => x.body === 'mars'); const l = [...document.querySelectorAll('.mlabel-ghost')].map(e => e.textContent); return { shown: !!g && g.shown, label: l.find(x => /^Mars/.test(x)) || '' }; });
    chk('Mars drawn where it will be when the craft gets there, "Mars on arrival", with the time into the plan', ghost.shown && /^Mars on arrival · T\+\d+ d/.test(ghost.label), ghost.label);
    await page.click('#mvtrip-aim');
    await page.waitForFunction(() => !!window.__mission.trip.aimed, null, { timeout: 120000 });
    await settle();
    S = await T();
    const vis2 = await text('#mvtrip-visits'), sp = vis2.match(/v∞ ([\d.]+) km\/s in, ([\d.]+) out/);
    chk('aimed at a 300 km periapsis above Mars, in the worker', S.aimed.converged && Math.abs(S.mars.pe - S.R - 300) <= 1, `${(S.mars.pe - S.R).toFixed(2)} km in ${S.aimed.flights} flights`);
    chk('the flyby says its periapsis, its excess speed in and out (one), the turn of its course, and the orbit about the Sun after',
      /Mars, T\+.*periapsis 300 km/.test(vis2) && sp && sp[1] === sp[2] && /course turned \d+\.\d°/.test(vis2) && /then about the Sun: [\d.]+ AU × [\d.]+ AU/.test(vis2), vis2.replace(/\s+/g, ' '));
    await page.click('#mvtrip-insert');
    await page.waitForTimeout(500);
    S = await T();
    chk('and inserted into a 300 km circle about Mars', S.last.body === 'mars' && Math.abs(S.last.pe - S.R - 300) <= 1 && Math.abs(S.last.ap - S.R - 300) <= 1,
      `${(S.last.pe - S.R).toFixed(1)} x ${(S.last.ap - S.R).toFixed(1)} km`);
    /* the orbit wanted about Mars, from the orbit the plan ends in there: its presets, the view on it, its transfer, its handles, its
       link; the plan put back as it was after */
    {
      const n0 = S.nodes.length;
      await tab('Target');
      const names = await page.locator('.wanted .presets button').allInnerTexts();
      await page.click('#mvwp-low-polar');
      await page.waitForTimeout(500);
      const M = () => page.evaluate(() => {
        const m = window.__mission, t = m.target, b = document.getElementById('mvcanvas').getBoundingClientRect();
        return { w: t.wanted && { ...t.wanted }, focus: m.view.focus, P: m.scene.testPoints().target, W: b.width, H: b.height, x: b.left, y: b.top, arrived: t.arrived };
      });
      let m = await M();
      const inside = h => h.x >= 0 && h.y >= 0 && h.x <= m.W && h.y <= m.H;
      chk('about Mars the orbit wanted is offered: two low circles and coming down, no stationary orbit', names.join('; ') === '225 km polar; 225 km equatorial; Bring it down', names.join('; '));
      chk('225 km polar: the view turns to Mars with the four handles in sight, apart from each other',
        m.focus === 'mars' && m.w.body === 'mars' && m.w.hp === 225 && Math.abs(m.w.i - Math.PI / 2) < 1e-12 && m.P.length === 4 && m.P.every(inside) &&
        m.P.every((a, i) => m.P.every((b, j) => j <= i || Math.hypot(a.x - b.x, a.y - b.y) > 10)), JSON.stringify(m.P.map(h => [h.id, Math.round(h.x), Math.round(h.y)])));
      const frame = (await text('.wanted .note.dim')), tr = await text('#mvtransfer'), fl = await text('#mvflown');
      chk('its transfer is found and flown with the whole plan, and its angles are said to be to Mars\'s equator',
        /m\/s in \d burns?|m\/s in one burn/.test(tr) && /^Flown with the whole plan \(every sphere/.test(fl) && /Mars’s equator/.test(frame), tr + ' | ' + fl + ' | ' + frame);
      const ap = m.P.find(h => h.id === 'ap'), c = m.P.find(h => h.id === 'pe'), mx = m.x + (ap.x + c.x) / 2, my = m.y + (ap.y + c.y) / 2;
      await page.mouse.move(m.x + ap.x, m.y + ap.y);
      await page.mouse.down();
      for (let k = 1; k <= 6; k++) await page.mouse.move(m.x + ap.x + (m.x + ap.x - mx) * 0.1 * k, m.y + ap.y + (m.y + ap.y - my) * 0.1 * k);
      await page.mouse.up();
      await page.waitForTimeout(200);
      m = await M();
      chk('its Ap handle dragged out lifts the apoapsis, about Mars', m.w.ha > 500 && Math.abs(m.w.hp - 225) < 1e-6, Math.round(m.w.hp) + ' x ' + Math.round(m.w.ha) + ' km');
      await page.waitForTimeout(2500);
      const url = await page.evaluate(() => location.href), p2 = await ctx.newPage();
      p2.on('pageerror', e => errs.push('[mars link] ' + String(e)));
      await p2.goto(url, { waitUntil: 'load' });
      await p2.waitForFunction(() => window.__mission && window.__mission.target.sky && window.__mission.target.sky.bodies.mars && window.__mission.target.pick, null, { timeout: 30000 }).catch(() => {});
      await p2.waitForTimeout(500);
      const L = await p2.evaluate(() => ({ w: { ...window.__mission.target.wanted }, focus: window.__mission.view.focus, n: window.__mission.scene.testPoints().target.length }));
      const T1 = await p2.locator('#mvtransfer').innerText().catch(() => ''), T0 = await text('#mvtransfer');
      await p2.close();
      chk('a link carries it: opened in a page of its own, the same orbit about Mars, drawn there, and the same transfer',
        /&want=mars,/.test(url) && ['body', 'hp', 'ha', 'i', 'raan', 'argp'].every(k => L.w[k] === m.w[k]) && L.focus === 'mars' && L.n === 4 && T1 === T0 && T1 !== '', T1);
      await page.click('#mvwp-low-equatorial');
      await page.waitForTimeout(300);
      await page.click('#mvuse');
      await page.waitForTimeout(500);
      m = await M();
      chk('Use these burns: after them the craft is on that orbit about Mars', m.arrived && (await T()).nodes.length > n0 && (await text('#mvarrived')).length > 0);
      await page.click('#mvwp-deorbit');
      await page.waitForTimeout(300);
      const dn = await text('#mvflown');
      chk('Bring it down: 55 km up, and the craft then comes down', (await M()).w.hp === 55 && /comes down/.test(dn), dn);
      await page.click('#mvwanted');
      await page.evaluate(k => { const m = window.__mission; for (const n of m.plan.nodes.slice(k)) m.plan.remove(n.id); m.view.focus = 'earth'; }, n0);
      await tab('Trip');
      await page.waitForTimeout(400);
      S = await T();
      chk('the added burns deleted, the plan is the trip as it was', S.nodes.length === n0 && S.last.body === 'mars' && Math.abs(S.last.pe - S.R - 300) <= 1, S.nodes.length + ' nodes');
    }
    /* with every body's pull, among the planets: the speed it keeps beyond the Earth's pull, and Mars missed */
    await page.click('#mvfull-run');
    await page.waitForFunction(() => { const t = window.__mission.trip; return !!t.full && t.full.tr === window.__mission.plan.trajectory; }, null, { timeout: 120000 });
    await settle();
    const fv = await text('#mvfull-visits'), fd = await text('#mvfull-departures');
    const kept = fd.match(/is ([\d.]+) km\/s with every body’s pull; patched conics keep ([\d.]+) km\/s/);
    chk('to Mars with every body\'s pull (30 bodies): leaving the Earth\'s sphere it keeps less speed beyond its pull than patched conics say, and passes Mars outside its sphere',
      await page.evaluate(() => window.__mission.trip.full.flight.bodies.length) === 30 && !!kept && +kept[1] < +kept[2] && /outside its sphere, a miss/.test(fv),
      fd.replace(/\s+/g, ' ') + ' | ' + fv.replace(/\s+/g, ' '));
    await page.evaluate(() => { const m = window.__mission, n = m.plan.nodes[0]; m.plan.setDv(n.id, { ...n.dv, p: n.dv.p + 1 }); });
    await page.waitForTimeout(300);
    chk('a change to the plan, and the check says it was flown for the plan before', (await page.locator('#mvfull-stale').count()) === 1);
  }

  console.log('\n12. one search box, and a small body');
  {
    await page.evaluate(() => { window.__mission.plan.clear(); window.__mission.trip.forget(); window.__mission.view.focus = 'earth'; });
    await page.waitForTimeout(400);
    const options = () => page.evaluate(() => [...document.querySelectorAll('#mvfindlist [role=option]')].map(o => ({
      name: o.querySelector('.nm').textContent, kind: o.querySelector('.kd').textContent, on: o.getAttribute('aria-selected') === 'true', id: o.id })));
    const before = smallAsked;
    await page.click('#mvfind');
    await page.fill('#mvfind', 'tit');
    await page.waitForFunction(() => window.__mission.solar.smallStatus === 'ready', null, { timeout: 30000 });
    await page.waitForTimeout(200);
    let O = await options();
    const combo = await page.evaluate(() => { const f = document.querySelector('#mvfind'); return { role: f.getAttribute('role'), expanded: f.getAttribute('aria-expanded'), active: f.getAttribute('aria-activedescendant') }; });
    chk('the search box: "tit" lists Titan first, a moon of Saturn, then Titania and asteroid 593 Titania; a combobox whose active option is the first',
      O[0] && O[0].name === 'Titan' && O[0].kind === 'moon of Saturn' && O[0].on && O.some(o => o.name === 'Titania') && O.some(o => o.name === '593 Titania' && o.kind === 'asteroid') &&
      combo.role === 'combobox' && combo.expanded === 'true' && combo.active === O[0].id, O.slice(0, 4).map(o => `${o.name} (${o.kind})`).join(', '));
    chk('the asteroids and comets fetched once, the first time the box is used, from the page\'s own server', before === 0 && smallAsked === 1, `${before} before, ${smallAsked} after`);

    /* a comet by its designation, with the keys */
    await page.fill('#mvfind', '1p');
    await page.waitForTimeout(200);
    await page.press('#mvfind', 'ArrowDown');
    await page.press('#mvfind', 'ArrowUp');
    O = await options();
    await page.press('#mvfind', 'Enter');
    await page.waitForFunction(() => window.__mission.view.focus === 'sb-1P', null, { timeout: 20000 });
    await page.waitForTimeout(400);
    let note = await text('#mvsmall');
    chk('"1p" and the arrow keys: 1P/Halley picked, the focus, its note saying it is flown two-body from JPL\'s elements of 1968, decades from the plan',
      O[0].name === '1P/Halley' && O[0].kind === 'comet' && O[0].on && /^1P\/Halley: two-body from JPL’s elements of 1968-01-20, \d+ years from this plan, without the planets’ pulls/.test(note), note);
    await page.click('#mvfind');
    await page.fill('#mvfind', 'zzqq');
    await page.waitForTimeout(200);
    const none = await text('#mvfindnote');
    await page.press('#mvfind', 'Escape');
    const esc = await page.evaluate(() => ({ value: document.querySelector('#mvfind').value, list: !!document.querySelector('#mvfindlist') }));
    chk('a name nothing has says so, and Escape empties the box', none === 'No body by that name.' && esc.value === '' && !esc.list, none);

    /* an asteroid by name: it takes the comet's place in the sky */
    await page.fill('#mvfind', 'eros');
    await page.waitForTimeout(200);
    await page.press('#mvfind', 'Enter');
    await page.waitForFunction(() => window.__mission.view.focus === 'sb-433', null, { timeout: 20000 });
    await page.waitForTimeout(500);
    const cv = await page.locator('#mvcanvas').boundingBox();
    const E = await page.evaluate(() => {
      const m = window.__mission, P = m.scene.testPoints();
      return { root: P.root, at: P.bodies.find(b => b.id === 'sb-433'), sky: Object.keys(m.solar.sky.bodies).filter(id => id.startsWith('sb-')),
        sun: m.solar.sky.children.sun.map(c => c.id), select: document.querySelector('#mvfocus').selectedOptions[0].textContent };
    });
    note = await text('#mvsmall');
    const offE = E.at ? Math.hypot(E.at.x - cv.width / 2, E.at.y - cv.height / 2) : Infinity;
    chk('"eros": 433 Eros picked, in the comet\'s place as the Sun\'s one small body, the view about it with Eros at its centre',
      E.root === 'sb-433' && E.sky.join() === 'sb-433' && E.sun.includes('sb-433') && offE < 0.5 && E.select === '433 Eros', `${E.sky.join()}, ${offE.toFixed(2)} px`);
    chk('its note: two-body from JPL\'s elements of 2026, the planets\' pulls left out, and what that costs a year on',
      /^433 Eros: two-body from JPL’s elements of 2026-\d\d-\d\d, without the planets’ pulls \(a year on, 30,000 to 100,000 km off\)\.$/.test(note), note);

    /* a trip to it, from the page's 300 km circle */
    await tab('Trip');
    await page.selectOption('#mvtrip-to', 'sb-433');
    await page.waitForTimeout(150);
    await page.click('#mvtrip-find');
    await page.waitForFunction(() => window.__mission.trip.chop && window.__mission.trip.chop.to.id === 'sb-433', null, { timeout: 60000 });
    await page.waitForFunction(() => !window.__mission.trip.busy, null, { timeout: 60000 });
    const wins = await page.locator('#mvtrip-windows tbody tr').count();
    await page.click('#mvtrip-use');
    await page.waitForTimeout(800);
    let S = await page.evaluate(() => { const tr = window.__mission.plan.trajectory; return { segs: tr.segments.map(g => g.body + ':' + g.end) }; });
    chk('a trip to Eros: its windows found, and the departure put in takes the plan into Eros\'s sphere',
      wins === 5 && S.segs.includes('earth:soi-out') && S.segs.some(x => x.startsWith('sb-433:')), S.segs.join(' '));
    await page.click('#mvtrip-aim');
    await page.waitForFunction(() => !!window.__mission.trip.aimed, null, { timeout: 120000 });
    await page.waitForFunction(() => !window.__mission.trip.busy, null, { timeout: 120000 });
    await page.click('#mvtrip-insert');
    await page.waitForTimeout(600);
    S = await page.evaluate(() => {
      const m = window.__mission, tr = m.plan.trajectory, a = m.trip.aimed, g = tr.segments.find(x => x.body === 'sb-433'), last = tr.segments[tr.segments.length - 1];
      return { a, pe: g.el.rp - m.solar.sky.bodies['sb-433'].R, last: last.body, lastPe: last.el.rp - m.solar.sky.bodies['sb-433'].R, lastAp: last.el.ra - m.solar.sky.bodies['sb-433'].R };
    });
    const vis = await text('#mvtrip-visits');
    chk('aimed at its periapsis height above Eros, and inserted there into a circle about it; the visit read out by its name',
      S.a.converged && Math.abs(S.pe - S.a.periAlt) <= 1 && S.last === 'sb-433' && Math.abs(S.lastPe - S.a.periAlt) <= 1 && Math.abs(S.lastAp - S.a.periAlt) <= 1 && /^433 Eros, T\+/.test(vis),
      `${S.pe.toFixed(2)} km (asked ${S.a.periAlt}), then ${S.lastPe.toFixed(1)} x ${S.lastAp.toFixed(1)} km`);
  }

  console.log('\n13. a probe from JPL Horizons');
  {
    /* the suites' offline profile answers /api with a page of its own: no server of the page's own here */
    await tab('Craft');
    await page.getByRole('group', { name: 'Where the craft starts' }).getByRole('button', { name: 'Probe' }).click();
    await page.waitForFunction(() => !!document.querySelector('#mvprobes-absent'), null, { timeout: 10000 });
    const absent = await text('#mvprobes-absent');
    chk('without the page\'s own server there is no probe to start from, and the panel says why',
      /through its own server/.test(absent) && (await page.locator('#mvprobes').count()) === 0, absent);

    /* the server's answers, as it gives them: its health, and Juno's state from Horizons as recorded (tests/server/fixtures) */
    const rec = JSON.parse(fs.readFileSync(path.join(H.ROOT, 'tests', 'server', 'fixtures', 'horizons-juno.json'), 'utf8')).result;
    const row = /\$\$SOE\s*([\s\S]*?)\s*\$\$EOE/.exec(rec)[1].split(/\r?\n/)[0].split(',').map(x => x.trim()), X = row.slice(2, 8).map(Number);
    const T = Date.UTC(2026, 9, 29, 9), askedHorizons = [];
    const api = { 'x-gt-api': '1', 'content-type': 'application/json' };
    await page.route('**/api/health', r => r.fulfill({ status: 200, headers: api, body: JSON.stringify({ ok: true, version: 'test', now: Date.now() }) }));
    await page.route('**/api/horizons/**', r => {
      const u = new URL(r.request().url());
      askedHorizons.push(u.pathname + u.search);
      r.fulfill({ status: 200, headers: api, body: JSON.stringify({ status: 'ok', probe: 'juno', naif: -61, name: 'Juno', t: Number(u.searchParams.get('t')),
        r: X.slice(0, 3), v: X.slice(3), src: 'JPL Horizons', at: Date.now() }) });
    });
    await page.goto(srv.url('mission.html?tle=embedded'), { waitUntil: 'load' });
    await page.waitForFunction(() => !!window.__mission, null, { timeout: 20000 });
    await page.waitForTimeout(400);
    await page.evaluate(T => window.__mission.clock.setStart(T + 17 * 60_000), T);
    await tab('Craft');
    await page.getByRole('group', { name: 'Where the craft starts' }).getByRole('button', { name: 'Probe' }).click();
    await page.waitForFunction(() => !!document.querySelector('#mvprobes'), null, { timeout: 10000 });
    const names = await page.locator('#mvprobes button').allInnerTexts();
    await page.locator('#mvprobes button', { hasText: 'Juno' }).click();
    await page.waitForFunction(() => { const m = window.__mission; return m.solar.sky && m.plan.trajectory && m.plan.trajectory.segments.some(g => g.body === 'jupiter'); }, null, { timeout: 30000 });
    await page.waitForTimeout(400);
    const J = await page.evaluate(() => {
      const m = window.__mission, tr = m.plan.trajectory, g = tr.segments.find(x => x.body === 'jupiter');
      return { sky: m.view.sky, focus: m.view.focus, t0: tr.segments[0].t0, first: tr.segments[0].body + ':' + tr.segments[0].end, e: g.el.e, period: g.el.period / 86400, ra: g.el.ra };
    });
    const say = await text('#mvprobe-say');
    chk('with the server, the eight probes to start from; Juno picked, its state asked for the hour the plan starts in, from the page\'s own server',
      names.length === 8 && names.includes('Juno') && askedHorizons.length === 1 && askedHorizons[0] === `/api/horizons/juno?t=${T}` &&
      /^Juno: JPL Horizons’s state of 2026-10-29 09:00 UTC, about the Sun/.test(say), `${names.join(', ')}; ${askedHorizons.join(' ')}; ${say}`);
    chk('flown among the planets from that hour: handed to Jupiter at once, on its 33-day orbit out to 5.8 million km, the view following the craft',
      J.sky === 'solar' && J.focus === 'craft' && J.t0 === T && J.first === 'sun:soi-in' && J.e > 0.95 && J.e < 0.99 && J.period > 30 && J.period < 36 && J.ra > 5.5e6 && J.ra < 6.1e6,
      `${J.first}, then e ${J.e.toFixed(4)}, ${J.period.toFixed(2)} d, apojove ${(J.ra / 1e6).toFixed(2)} M km`);
    await mark('sun', false);
    const em = await text('#mvplanets');
    chk('in the Earth and Moon\'s sky a probe is not flown, and the view says why',
      /among the planets/.test(em) && await page.evaluate(() => window.__mission.plan.trajectory === null), em);
  }

  console.log('\n14. the Lagrange points, and the view turning with their pair');
  {
    /* the Earth–Moon page's own address: its stub sends the reader to the planner's Lagrange points */
    await page.goto(srv.url('moon.html'), { waitUntil: 'load' });
    await page.waitForURL(/mission\.html#lagrange$/, { timeout: 15000 });
    await page.waitForFunction(() => !!window.__mission, null, { timeout: 20000 });
    await page.waitForTimeout(800);
    const came = await page.evaluate(() => ({ url: location.pathname + location.hash, on: window.__mission.view.lpoints, drawn: window.__mission.scene.testPoints().lp.map(x => x.id).sort().join() }));
    chk('the Earth–Moon page\'s own address sends the reader on to the planner\'s Lagrange points, drawn in the view', came.url === '/mission.html#lagrange' && came.on && came.drawn === 'L1,L2,L3,L4,L5', JSON.stringify(came));
    /* afresh, in the Earth and Moon's sky, with the flyby section 7 flies: the points at the plan's start, against the planner's maths */
    await page.goto(srv.url('mission.html?tle=embedded'), { waitUntil: 'load' });
    await page.waitForFunction(() => !!window.__mission, null, { timeout: 20000 });
    await page.waitForTimeout(600);
    await page.evaluate(t => window.__mission.clock.setStart(t), T_FLY);
    await page.waitForTimeout(300);
    const LP = M.lpoints, RE = M.bodies.R_EARTH;
    const want = LP.lagrangeOf(M.ephem.moonAt(T_FLY), M.bodies.GM_EARTH, M.bodies.GM_MOON);
    const rows = await page.locator('#mvlp-table tbody tr').evaluateAll(rs => rs.map(r => [...r.children].map(c => c.textContent)));
    const listed = () => page.locator('#mvlp-pair option').evaluateAll(os => os.map(o => o.value));
    chk('the Earth and Moon\'s sky holds one pair: its five points at the clock\'s instant, km from each body as the planner\'s maths has them, and how each holds a craft',
      (await listed()).join() === 'earth/moon' && rows.length === 5 && rows.every((r, k) => { const n = LP.L_NAMES[k]; return r[0] === n && Math.abs(num(r[1]) - want.d[n]) <= 1 && Math.abs(num(r[2]) - want.fromSecond[n]) <= 1; }) &&
      /^no: a saddle, e-folds in 1\.\d\d d$/.test(rows[0][3]) && rows[3][3] === 'yes, for the pair alone', rows.map(r => r.join(' ')).join(' | '));
    const fl = await page.evaluate(() => { const p = window.__mission.plan, g = p.trajectory.segments[0]; return { start: { body: g.body, t: g.t0, s: g.s0 }, horizonMs: p.horizonDays * 86400e3 }; });
    const fb = flyby(fl.start, fl.horizonMs);
    await page.evaluate(n => { window.__mission.plan.add(n.t, n.dv); }, fb.node);
    await page.waitForTimeout(300);
    await tab('Lagrange');
    await page.check('#mvlp-show');
    await page.waitForTimeout(500);
    let P = await pts();
    const names = async () => (await page.locator('.mlabel-lpoint').evaluateAll(es => es.filter(e => !e.hidden).map(e => e.textContent))).sort().join();
    const onScreen = q => q.front && q.x >= 0 && q.x <= box.width && q.y >= 0 && q.y <= box.height;
    chk('shown: the five drawn and named, the view pulled back until all are in sight; the barycentre, inside the Earth, not drawn',
      P.lp.map(x => x.id).sort().join() === 'L1,L2,L3,L4,L5' && P.lp.every(onScreen) && await names() === 'L1,L2,L3,L4,L5', JSON.stringify(P.lp.map(x => [x.id, Math.round(x.x), Math.round(x.y)])));
    /* the Moon's name on screen, where its label is put */
    const moonAt = () => page.evaluate(() => { const e = [...document.querySelectorAll('.mlabel-body')].find(x => x.textContent === 'Moon'); const m = /translate\(([-\d.]+)px, ([-\d.]+)px\)/.exec(e.style.transform); return { x: +m[1], y: +m[2] }; });
    const day = async k => { await page.evaluate(t => window.__mission.clock.seek(t), T_FLY + k * 86400e3); await page.waitForTimeout(300); };
    const m0 = await moonAt(); await day(1); const m1 = await moonAt(); await day(0);
    await page.check('#mvlp-turn');
    await page.waitForTimeout(500);
    P = await pts();
    const chip = await text('#mvturning');
    chk('turned with the pair: the view says so; the nodes, the plan\'s arcs drawn in the fixed frame and their Pe and Ap are not drawn, the plan as the turning frame sees it is',
      /^Turning with the Earth–Moon pair/.test(chip) && P.nodes.length === 0 && P.path.length === 0 && (await page.locator('.mlabel-apsis').count()) === 0 && P.turning &&
      Math.abs(P.turning.points - LP.turningPath(fb.tr, { primary: 'earth', secondary: 'moon' }).length) <= 2 && P.turning.path.length > 50,
      `${chip}; nodes ${P.nodes.length}, fixed path ${P.path.length}, turning ${P.turning && P.turning.points} (${LP.turningPath(fb.tr, { primary: 'earth', secondary: 'moon' }).length} here)`);
    const t0 = await moonAt(); await day(1); const t1 = await moonAt();
    chk('in the turning frame the Moon holds still on screen as a day goes by, where in the fixed frame it moves on round the Earth',
      Math.hypot(t1.x - t0.x, t1.y - t0.y) < 8 && Math.hypot(m1.x - m0.x, m1.y - m0.y) > 40, `turning ${Math.hypot(t1.x - t0.x, t1.y - t0.y).toFixed(1)} px, fixed ${Math.hypot(m1.x - m0.x, m1.y - m0.y).toFixed(1)} px`);
    P = await pts();
    const c = P.turning.craft, path = P.turning.path;
    let near = Infinity;
    for (let k = 1; k < path.length; k++) {
      const a = path[k - 1], b = path[k], dx = b.x - a.x, dy = b.y - a.y, L2 = dx * dx + dy * dy, u = L2 ? Math.max(0, Math.min(1, ((c.x - a.x) * dx + (c.y - a.y) * dy) / L2)) : 0;
      near = Math.min(near, Math.hypot(a.x + u * dx - c.x, a.y + u * dy - c.y));
    }
    const e = M.patched.encounters(fb.tr)[0], G = P.ghosts, dm = Math.hypot(M.ephem.moonAt(e.t).r.x, M.ephem.moonAt(e.t).r.y, M.ephem.moonAt(e.t).r.z) / RE;
    chk('a day into the flight the craft is on the line drawn; the Moon on arrival is where the turning frame has it then, on the line from the Earth at its distance',
      c && c.front && near < 3 && G.length === 1 && Math.abs(G[0].at[0] - dm) < 1e-6 && Math.abs(G[0].at[1]) < 1e-6 && Math.abs(G[0].at[2]) < 1e-6,
      `craft ${near.toFixed(2)} px off; ghost at ${G.length && G[0].at.map(v => +v.toFixed(6))} for ${dm.toFixed(6)}`);
    await day(0);
    await page.uncheck('#mvlp-turn');
    await page.waitForTimeout(500);
    P = await pts();
    chk('turned back: the nodes and the plan\'s arcs drawn again, and the view says nothing', P.nodes.length === 1 && P.path.length > 0 && P.turning === null && (await page.locator('#mvturning').count()) === 0,
      `nodes ${P.nodes.length}, path ${P.path.length}`);

    /* among the planets: every pair of the sky, each body's moons after it; the Sun and Earth's */
    await mark('sun', true);
    await page.waitForFunction(() => { const m = window.__mission; return m.solar.sky && m.plan.trajectory && m.plan.trajectory.sky === m.solar.sky; }, null, { timeout: 30000 });
    await page.waitForTimeout(400);
    const all = await listed();
    chk('among the planets, every pair the sky holds, each planet\'s moons after it: the Sun and Earth, then the Earth and Moon',
      all.length > 20 && all.indexOf('earth/moon') === all.indexOf('sun/earth') + 1 && all.indexOf('mars/phobos') === all.indexOf('sun/mars') + 1 && all.includes('pluto/charon'), all.join(' '));
    await page.selectOption('#mvlp-pair', 'sun/earth');
    await page.waitForTimeout(600);
    const se = await page.locator('#mvlp-table tbody tr').evaluateAll(rs => rs.map(r => [...r.children].map(c => c.textContent)));
    P = await pts();
    chk('the Sun and Earth\'s: L1 and L2 about 1.5 million km from the Earth, e-folding in about 23 days; seen from AU off, L1 and L2 drawn as the Earth\'s dot, the barycentre inside the Sun not drawn',
      /^1,4\d\d,\d\d\d km$/.test(se[0][2]) && /^1,[45]\d\d,\d\d\d km$/.test(se[1][2]) && /e-folds in 2[2-4]\.\d d$/.test(se[0][3]) && /e-folds in 2[2-4]\.\d d$/.test(se[1][3]) &&
      P.lp.map(x => x.id).sort().join() === 'L3,L4,L5' && P.lp.every(onScreen), `${se.map(r => r.join(' ')).join(' | ')}; drawn ${P.lp.map(x => x.id).join(' ')}`);
    const l4 = async () => (await pts()).lp.find(x => x.id === 'L4');
    const daysOn = async k => { await page.evaluate(t => window.__mission.clock.seek(t), T_FLY + k * 86400e3); await page.waitForTimeout(400); };
    const f0 = await l4(); await daysOn(30); const f1 = await l4(); await daysOn(0);
    await page.check('#mvlp-turn');
    await page.waitForTimeout(500);
    const s0 = await l4(); await daysOn(30); const s1 = await l4(); await daysOn(0);
    chk('turned with the Sun and Earth: their L4 holds still on screen over a month, where in the fixed frame it goes on round the Sun with the Earth',
      /^Turning with the Sun–Earth pair/.test(await text('#mvturning')) && Math.hypot(s1.x - s0.x, s1.y - s0.y) < 6 && Math.hypot(f1.x - f0.x, f1.y - f0.y) > 20,
      `turning ${Math.hypot(s1.x - s0.x, s1.y - s0.y).toFixed(1)} px, fixed ${Math.hypot(f1.x - f0.x, f1.y - f0.y).toFixed(1)} px`);
    await page.uncheck('#mvlp-turn');
    await mark('sun', false);
  }

  console.log('\n15. the plan in the link');
  {
    /* each link opened in a page of its own, as a reader sent it would open it */
    const pages = [];
    const openAt = async url => {
      const p = await ctx.newPage();
      p.on('pageerror', e => errs.push('[link] ' + String(e)));
      p.on('console', m => { if (m.type() === 'error' && !(/^\/api\//.test(new URL(m.location().url || 'about:blank', 'http://x').pathname) && /status of 503/.test(m.text()))) errs.push('[link] console: ' + m.text()); });
      p.on('request', r => { const u = new URL(r.url()); if (/^https?:$/.test(u.protocol) && u.origin !== srv.origin) away.add(u.hostname); });
      await p.goto(url, { waitUntil: 'load' });
      await p.waitForFunction(() => !!window.__mission, null, { timeout: 20000 });
      await p.waitForTimeout(600);
      pages.push(p);
      return p;
    };
    const BASE = srv.url('mission.html?tle=embedded');
    const hashOf = p => p.evaluate(() => location.hash);
    /* the address once the plan has been still long enough for it to be written, and stays so */
    const stable = async p => {
      let h = await hashOf(p);
      for (let k = 0; k < 8; k++) { await p.waitForTimeout(1400); const g = await hashOf(p); if (g === h) return g; h = g; }
      return h;
    };
    /* the plan as a page holds it, every number as the shortest decimal that is it (−0 kept) */
    const state = p => p.evaluate(() => {
      const m = window.__mission, tr = m.plan.trajectory, s = x => (Object.is(x, -0) ? '-0' : String(x));
      return { flown: tr ? JSON.stringify(tr.segments) : null, nodes: m.plan.nodes.map(n => [n.t, n.dv.p, n.dv.n, n.dv.r].map(s).join(',')),
        h: m.plan.horizonDays, start: m.clock.start, focus: m.view.focus, lp: m.view.lpoints, pair: m.view.pair,
        want: m.target.on && m.target.wanted ? JSON.stringify(m.target.wanted) + m.target.chosen : null, src: { ...m.craft.source, sets: undefined }, mass: JSON.stringify(m.craft.mass), preset: m.craft.preset };
    });
    /* hold the selected node's prograde handle out `pull` px for `ms`, the mouse moved there in eight steps */
    const holdOn = async (p, pull, ms) => {
      const P = await p.evaluate(() => window.__mission.scene.testPoints()), n = P.nodes[0], h = P.handles.find(x => x.id === 'prograde');
      const b = await p.locator('#mvcanvas').boundingBox(), len = Math.hypot(h.x - n.x, h.y - n.y), d = { x: (h.x - n.x) / len, y: (h.y - n.y) / len }, a = { x: b.x + h.x, y: b.y + h.y };
      await p.mouse.move(a.x, a.y);
      await p.mouse.down();
      for (let k = 1; k <= 8; k++) await p.mouse.move(a.x + d.x * pull * k / 8, a.y + d.y * pull * k / 8);
      await p.waitForTimeout(ms);
      await p.mouse.up();
    };

    const a = await openAt(BASE);
    const len0 = await a.evaluate(() => history.length);
    await a.waitForTimeout(1500);
    chk('a page opened plain stays plain: nothing is written to its address until the plan changes', (await hashOf(a)) === '', await hashOf(a));
    /* section 7's flyby, a second burn (at a fraction of a millisecond, its radial −0), a month's horizon, the orbit wanted, and the view
       on the Moon with the Earth and Moon's Lagrange points */
    await a.evaluate(t => window.__mission.clock.setStart(t), T_FLY);
    await a.waitForTimeout(300);
    const fa = await a.evaluate(() => { const g = window.__mission.plan.trajectory.segments[0]; return { body: g.body, t: g.t0, s: g.s0 }; });
    const fbA = flyby(fa, 10 * 86400e3);
    chk('the suite finds the flyby for a link to carry', !!fbA);
    await a.evaluate(n => {
      const m = window.__mission;
      m.plan.add(n.t, n.dv);
      m.plan.add(n.t + 6 * 86400e3 + 0.25, { p: -12.5, n: 3.125, r: -0 });
      m.plan.horizonDays = 30;
      m.target.start();
      m.target.set({ ha: 52000.5, i: 0.3 });
      m.view.focus = 'moon'; m.view.pair = 'earth/moon'; m.view.lpoints = true;
    }, fbA ? fbA.node : { t: T_FLY + 3600e3, dv: { p: 3100, n: 0, r: 0 } });
    const linkA = await stable(a), A = await state(a);
    chk('the plan changed, it is written to the address as a link of its own, with no entry added to the history',
      /^#plan=1&t=20261101T000000Z&src=own&orbit=earth,300,300,28\.5,0,0,0&craft=probe&mass=600,900,315,440&h=30&nodes=[^&;]+;[^&;]+,-12\.5,3\.125,-0&want=earth,[^&]+&focus=moon&pair=earth\/moon&lp=1$/.test(linkA) &&
      (await a.evaluate(() => history.length)) === len0, linkA);
    const b = await openAt(BASE + linkA);
    const B = await state(b);
    await b.waitForTimeout(1500);
    chk('opened in a page of its own, the link is the same plan: its start, its nodes to the bit, the horizon, the orbit wanted, the view; flown, the same trajectory to the last digit',
      B.flown !== null && B.flown === A.flown && B.nodes.join(';') === A.nodes.join(';') && B.h === 30 && B.start === T_FLY && B.want !== null && B.want === A.want &&
      B.focus === 'moon' && B.lp && B.pair === 'earth/moon', `${B.flown === A.flown ? 'flown the same' : 'flown otherwise'}; nodes ${B.nodes.join(' | ')}`);
    chk('and that page leaves its address as it was opened', (await hashOf(b)) === linkA, await hashOf(b));

    /* a catalogue spacecraft: the link carries the element set the plan was made on, and GCAT's figures */
    await tab('Craft', a);
    await a.getByRole('group', { name: 'Where the craft starts' }).getByRole('button', { name: 'Satellite' }).click();
    await a.fill('#mvsearch', '25544');
    await a.locator('section.craft .list .row', { hasText: '25544' }).first().click();
    await a.waitForFunction(() => window.__mission.craft.preset === 'known', null, { timeout: 15000 });
    const linkS = await stable(a), S = await state(a);
    const c = await openAt(BASE + linkS);
    await c.waitForFunction(() => window.__mission.craft.preset === 'known', null, { timeout: 15000 }).catch(() => {});
    const C = await state(c), sgp4 = await c.locator('#mvsgp4').innerText().catch(() => '');
    chk('a catalogue spacecraft\'s link carries its name, its element set and GCAT\'s figures: opened, the craft starts from those lines, says so, and flies the same',
      /&src=sat&sat=25544&name=ISS\+%28ZARYA%29&l1=1\+25544U\+/.test(linkS) && /&craft=known&/.test(linkS) && C.src.kind === 'catalogue' && C.src.linked === true &&
      C.src.l1 === S.src.l1 && C.src.l2 === S.src.l2 && C.mass === S.mass && C.preset === 'known' && C.flown !== null && C.flown === S.flown && /the element set the link carries/.test(sgp4), sgp4.slice(0, 120));

    /* among the planets, with an asteroid in the sky and the view on it */
    await a.evaluate(() => window.__mission.view.check('sun', true, () => null));
    await a.waitForFunction(() => { const m = window.__mission; return m.solar.sky && m.plan.trajectory && m.plan.trajectory.sky === m.solar.sky; }, null, { timeout: 30000 });
    await a.fill('#mvfind', 'eros');
    await a.waitForTimeout(250);
    await a.press('#mvfind', 'Enter');
    await a.waitForFunction(() => { const m = window.__mission; return m.view.focus === 'sb-433' && m.solar.picked && m.plan.trajectory && m.plan.trajectory.sky === m.solar.sky; }, null, { timeout: 30000 });
    const linkE = await stable(a), E = await state(a);
    const d = await openAt(BASE + linkE);
    const dAt = await hashOf(d);
    await d.waitForFunction(() => { const m = window.__mission; return m.solar.sky && m.solar.picked && m.solar.picked.id === '433' && m.plan.trajectory && m.plan.trajectory.sky === m.solar.sky; }, null, { timeout: 30000 }).catch(() => {});
    await d.waitForTimeout(1500);
    const D = await state(d);
    chk('among the planets with an asteroid: the link brings the decades, 433 Eros and the view on it, flies the same, and the address is not written while they come',
      /&sun=1&small=433(&want=[^&]+)?&focus=sb-433/.test(linkE) && D.focus === 'sb-433' && D.flown !== null && D.flown === E.flown && dAt === linkE && (await hashOf(d)) === linkE,
      linkE.replace(/&l[12]=[^&]+/g, '&l…'));

    /* links the page cannot read */
    const BAD = '#plan=1&t=20260230T000000Z&src=own&orbit=earth,300,300,28.5,0,0,0&craft=probe&mass=600,900,315,440&h=10';
    const e = await openAt(BASE + BAD);
    await e.waitForTimeout(1500);
    const eNote = await e.locator('#mvlink-note p').innerText().catch(() => ''), eS = await state(e);
    chk('a link that cannot be read: the page starts as it always does, says so, naming the part, and leaves the address as it was',
      /\(its start is not one the planner can fly\), so the page starts as it always does\.$/.test(eNote) && eS.nodes.length === 0 && eS.src.kind === 'own' && (await hashOf(e)) === BAD, eNote);
    await e.click('#mvlink-note button');
    await e.waitForTimeout(200);
    chk('Dismiss puts the note away', (await e.locator('#mvlink-note').count()) === 0);
    /* typed into the address of the open page */
    await e.evaluate(h => { window.__stayed = true; location.hash = h; }, linkA);
    await e.waitForTimeout(900);
    const T1 = await state(e);
    chk('a plan\'s link typed into the address of an open page is opened there, with no reload: the plan its own page has',
      (await e.evaluate(() => window.__stayed === true)) && T1.flown === A.flown && T1.nodes.join(';') === A.nodes.join(';'), T1.nodes.length + ' nodes');
    await e.evaluate(h => { location.hash = h; }, linkA.replace('#plan=1', '#plan=2'));
    await e.waitForTimeout(600);
    const T2 = await state(e), t2 = await e.locator('#mvlink-note p').innerText().catch(() => '');
    chk('a link from a newer planner, typed so, leaves the plan as it was and says why', /newer mission planner than this page.* so the plan is left as it was\.$/.test(t2) && T2.flown === A.flown, t2);

    /* the Moon page's #lagrange */
    const f = await openAt(srv.url('mission.html?tle=embedded#lagrange'));
    await f.waitForTimeout(1500);
    chk('the Moon page\'s #lagrange is left as it is, the points shown, until the plan changes', (await hashOf(f)) === '#lagrange' && (await f.evaluate(() => window.__mission.view.lpoints)), await hashOf(f));
    await tab('Burns', f);
    await f.click('#mvaddnode');
    const linkF = await stable(f);
    chk('then the plan is written in its place, the points shown as they were', /^#plan=1&t=\d{8}T\d{6}Z&src=own&.*&h=10&nodes=0,0,0,0&lp=1$/.test(linkF), linkF);

    /* a handle held: the plan changes every frame, the address once it is let go */
    await f.evaluate(() => { window.__writes = []; const rs = history.replaceState.bind(history); history.replaceState = (s, t, u) => { window.__writes.push(String(u)); return rs(s, t, u); }; });
    await holdOn(f, 80, 2000);
    const during = await f.evaluate(() => window.__writes.length);
    await f.waitForTimeout(1600);
    const WR = await f.evaluate(() => ({ writes: window.__writes.slice(), p: window.__mission.plan.nodes[0].dv.p }));
    chk('a handle held for two seconds, the burn growing every frame: the address is not written as it grows, but once it is let go, with the burn it was let go at',
      WR.p > 0 && during <= 2 && WR.writes.length >= 1 && WR.writes.length <= 3 && WR.writes[WR.writes.length - 1].includes('&nodes=0,' + WR.p + ',0,0'),
      `${during} write(s) while held, ${WR.writes.length} in all; prograde ${WR.p} m/s`);

    /* Copy link */
    await f.evaluate(() => { window.__copied = null; navigator.clipboard.writeText = async t => { window.__copied = t; }; });
    await f.click('#mvcopy');
    await f.waitForTimeout(300);
    const cp = await f.evaluate(() => ({ copied: window.__copied, href: location.href, label: document.getElementById('mvcopy').getAttribute('aria-label') }));
    chk('Copy link puts the link to the plan on the clipboard, the address the same, and says so', cp.copied === cp.href && /#plan=1&/.test(cp.href) && cp.label === 'Link copied', cp.label);
    await f.evaluate(() => { navigator.clipboard.writeText = async () => { throw new Error('refused'); }; });
    await f.click('#mvcopy');
    await f.waitForTimeout(300);
    chk('and where the clipboard refuses it, says to copy the address instead', /Copy the address instead/.test(await f.locator('#mvcopy-failed').innerText().catch(() => '')));
    for (const p of pages) await p.close();
  }

  console.log('\n16. the panel: its tabs, and the plan at a glance');
  {
    await page.goto(srv.url('mission.html?tle=embedded'), { waitUntil: 'load' });
    await page.waitForFunction(() => !!window.__mission, null, { timeout: 20000 });
    await page.waitForTimeout(500);
    const tabs = () => page.evaluate(() => [...document.querySelectorAll('[role=tab]')].map(t => ({ name: t.textContent.trim(), on: t.getAttribute('aria-selected') === 'true' })));
    const selected = () => page.evaluate(() => { const t = document.querySelector('[role=tab][aria-selected=true]'); return t ? t.textContent.trim() : null; });
    const T0 = await tabs();
    const panels = await page.evaluate(() => [...document.querySelectorAll('[role=tabpanel]')].map(p => ({ by: document.getElementById(p.getAttribute('aria-labelledby'))?.textContent.trim(), shown: !p.hidden })));
    chk('the panel opens on Burns: five tabs, Burns the one selected and its panel the one shown, each panel named by its tab',
      T0.map(t => t.name).join() === 'Burns,Craft,Target,Trip,Lagrange' && T0.filter(t => t.on).map(t => t.name).join() === 'Burns' &&
      panels.length === 5 && panels.map(p => p.by).join() === 'Burns,Craft,Target,Trip,Lagrange' && panels.filter(p => p.shown).map(p => p.by).join() === 'Burns' &&
      await page.locator('#mvaddnode').isVisible() && !(await page.locator('#mvpreset').isVisible()), T0.map(t => t.name + (t.on ? '*' : '')).join(' '));
    await page.getByRole('tab', { name: 'Burns', exact: true }).focus();
    const keyed = async k => { await page.keyboard.press(k); await page.waitForTimeout(80); return { on: await selected(), focus: await page.evaluate(() => document.activeElement.textContent.trim()) }; };
    const k1 = await keyed('ArrowRight'), k2 = await keyed('End'), k3 = await keyed('ArrowRight'), k4 = await keyed('Home');
    chk('the arrow keys move between the tabs (round from the last to the first), End and Home to the last and the first, the focus with them',
      k1.on === 'Craft' && k1.focus === 'Craft' && k2.on === 'Lagrange' && k3.on === 'Burns' && k4.on === 'Burns' && k4.focus === 'Burns', JSON.stringify([k1, k2, k3, k4]));

    /* the plan at a glance, against the rocket equation worked out here: the lunar probe's tank holds C ln(1500 / 600) */
    const tank = C * Math.log(M0 / 600), fmt = x => Math.round(x).toLocaleString('en-US');
    const glance = () => page.evaluate(() => ({ dv: document.getElementById('mvsummary-dv').textContent.replace(/\s+/g, ' ').trim(), short: !!document.getElementById('mvsummary-short'),
      end: document.getElementById('mvsummary-end').textContent, w: parseFloat(document.querySelector('#mvsummary .meter span').style.width), red: document.querySelector('#mvsummary .meter span').classList.contains('over'),
      craft: document.getElementById('mvsummary-craft').textContent.replace(/\s+/g, ' ').trim() }));
    const G0 = await glance();
    chk('with no burns: your own orbit and its craft named, none of the tank asked, and the plan flown to its end, when',
      G0.craft === 'Your own orbit Lunar probe, bipropellant' && G0.dv === 'Δv 0 of ' + fmt(tank) + ' m/s · no burns yet' && G0.w === 0 && G0.end === 'Ends at T+10 d 00:00:00: flown to the end of the plan',
      JSON.stringify(G0));
    await page.click('#mvaddnode');
    await page.fill('#mvdv-p', '1000');
    await page.press('#mvdv-p', 'Tab');
    await page.waitForTimeout(300);
    const G1 = await glance();
    chk('a burn of 1,000 m/s: the summary says it of the tank\'s ' + fmt(tank) + ', the bar its share, nothing short',
      G1.dv === 'Δv 1,000 of ' + fmt(tank) + ' m/s · 1 burn' && !G1.short && !G1.red && Math.abs(G1.w - 1000 / tank * 100) < 0.06, JSON.stringify(G1));
    await page.fill('#mvdv-p', '3300');
    await page.press('#mvdv-p', 'Tab');
    await page.waitForTimeout(300);
    const G2 = await glance(), endWords = await page.evaluate(() => { const tr = window.__mission.plan.trajectory; return tr.ended + '@' + tr.segments[tr.segments.length - 1].t1; });
    chk('one of 3,300 m/s, more than the tank holds: how far short in red, the bar full and red, and the end the escape the trajectory\'s last arc says',
      G2.dv === 'Δv 3,300 of ' + fmt(tank) + ' m/s · 1 burn · ' + fmt(3300 - tank) + ' m/s short' && G2.short && G2.red && G2.w === 100 &&
      /^escape@/.test(endWords) && /^Ends at T\+\d+ d [\d:]+: leaves the Earth’s sphere of influence; the Sun is not modelled$/.test(G2.end), `${G2.dv}; ${G2.end}`);
    await page.click('#mvsummary-craft');
    await page.waitForTimeout(150);
    chk('the summary\'s craft opens the Craft tab, its mass and engine there', (await selected()) === 'Craft' && await page.locator('#mvpreset').isVisible());

    /* a panel's long explanation, folded */
    await tab('Lagrange');
    const how = () => page.evaluate(() => { const d = document.querySelector('#mvlp details'); return { open: d.open, text: d.querySelector('.body').innerText.length }; });
    const h0 = await how();
    await page.click('#mvlp details summary');
    await page.waitForTimeout(100);
    const h1 = await how();
    chk('a tab opens with one sentence and its controls; "How it works" is folded until it is pressed', !h0.open && h1.open && h1.text > 200 &&
      (await page.locator('#mvlp > p.note').first().innerText()).split(/[.:]\s/).length <= 2, JSON.stringify([h0, h1]));

    /* a node put in from the view, the panel on another tab: Burns opens, the node there */
    await tab('Trip');
    let P = await pts();
    const pt = P.path[Math.floor(P.path.length / 3)];
    const c = at(pt);
    await page.mouse.click(c.x, c.y);
    await page.waitForTimeout(300);
    chk('a node put in by a click on the orbit, the panel on Trip: Burns opens, the new node selected', (await selected()) === 'Burns' && (await plan()).nodes.length === 2 && (await plan()).selected !== null,
      `${await selected()}; ${(await plan()).nodes.length} nodes`);

    /* a link opens the tab of what it carries */
    /* the orbit wanted shown from the 300 km circle (with the escape above still in the plan, there is no orbit to start it from) */
    const want = await page.evaluate(() => { const m = window.__mission; m.plan.clear(); m.target.start(); return m.target.on; });
    await page.waitForTimeout(1800);
    const linkW = await page.evaluate(() => location.hash);
    /* opened as a reader opens a link sent to them: a page loaded afresh (the same address with only its fragment changed would be
       no load at all, and this one is the address the page holds already) */
    await page.goto('about:blank');
    await page.goto(srv.url('mission.html?tle=embedded') + linkW, { waitUntil: 'load' });
    await page.waitForFunction(() => !!window.__mission, null, { timeout: 20000 });
    await page.waitForTimeout(400);
    const onW = await selected();
    await page.goto(srv.url('mission.html?tle=embedded#lagrange'), { waitUntil: 'load' });
    await page.waitForFunction(() => !!window.__mission, null, { timeout: 20000 });
    await page.waitForTimeout(400);
    chk('a link opens the tab of what it carries: the orbit wanted, Target; the Moon page\'s #lagrange, Lagrange',
      want && /&want=/.test(linkW) && !/&lp=1/.test(linkW) && onW === 'Target' && (await selected()) === 'Lagrange', `${onW}, then ${await selected()}`);
  }

  console.log('\n17. Simple mode: the flat map, and its burns in one plane');
  {
    await page.goto(srv.url('mission.html?tle=embedded'), { waitUntil: 'load' });
    await page.waitForFunction(() => !!window.__mission && !!window.__mission.plan.trajectory, null, { timeout: 20000 });
    await page.waitForTimeout(500);
    const tabNames = () => page.evaluate(() => [...document.querySelectorAll('[role=tab]')].map(t => t.textContent.trim() + (t.getAttribute('aria-selected') === 'true' ? '*' : '')).join(' '));
    /* the Moon's plane at the plan's start, worked out here from the planner's lunar ephemeris built for node */
    const moonN = t => { const m = M.ephem.moonAt(t); return M.vec.unit(M.vec.cross(m.r, m.v)); };
    const angleTo = (a, b) => Math.atan2(M.vec.norm(M.vec.cross(a, b)), Math.abs(M.vec.dot(a, b)));
    const own = () => page.evaluate(() => { const m = window.__mission, st = m.craft.info.start; return { src: JSON.parse(JSON.stringify(m.craft.source)), start: m.clock.start, s: st && JSON.parse(JSON.stringify(st.s)) }; });
    const cam = () => page.evaluate(() => {
      const sc = window.__mission.scene, c = sc.camera, d = c.getWorldDirection(c.position.clone()).toArray();
      return { dir: d, up: c.up.toArray(), target: sc.controls.target.toArray(), dist: c.position.distanceTo(sc.controls.target), rotate: sc.controls.enableRotate, flat: sc.flat };
    });
    const cos = (u, v) => u.reduce((a, x, k) => a + x * v[k], 0);
    /** the direction the camera looks along to see the plane of normal n from above, in the scene's axes */
    const downOf = n => { const v = toScene(n), l = Math.hypot(...v); return v.map(x => -x / l); };
    const O0 = await own();
    await page.click('#mvmode-simple');
    await page.waitForTimeout(400);
    const O1 = await own(), T1 = await tabNames(), hash1 = await page.evaluate(() => location.hash);
    const n1 = moonN(O1.start), tilt1 = angleTo(M.vec.cross(O1.s.r, O1.s.v), n1);
    chk('Simple · 2D: Simple\'s tabs (Steps open), the link says so, and your own orbit is turned into the Moon\'s plane, the map\'s, its heights kept',
      T1 === 'Steps* Burns Craft' && /&mode=2d$/.test(hash1) && tilt1 < 1e-9 && O1.src.orbit.hp === O0.src.orbit.hp && O1.src.orbit.ha === O0.src.orbit.ha &&
      Math.abs(O1.src.orbit.i - O0.src.orbit.i) > 0.01 && await page.locator('#mvownplane').count() === 1,
      `${T1}; tilt ${(tilt1 / Math.PI * 180).toExponential(2)}°, i ${O0.src.orbit.i} -> ${O1.src.orbit.i.toFixed(4)}, node ${O1.src.orbit.raan.toFixed(4)}`);
    /* the camera straight above the map, the plane's up at the top, nothing to turn it */
    const C1 = await cam(), dirDot = cos(C1.dir, downOf(n1)), upDot = cos(C1.up, C1.dir);
    /* up: the north pole's part in the plane */
    const pole = M.vec.unit(M.vec.sub({ x: 0, y: 0, z: 1 }, M.vec.scale(n1, n1.z))), poleS = toScene(pole), pl = Math.hypot(...poleS);
    chk('the map is seen from straight above the Moon\'s plane (looking down its normal), the north pole up the map, turning off',
      dirDot > 1 - 1e-9 && Math.abs(upDot) < 1e-9 && cos(C1.up, poleS.map(x => x / pl)) > 1 - 1e-9 && C1.rotate === false && !!C1.flat,
      `cos ${dirDot.toFixed(12)}, up·dir ${upDot.toExponential(1)}, up ${C1.up.map(x => x.toFixed(3))}`);
    /* a drag over empty space moves the map; the wheel takes it further off; neither turns it */
    const from = { x: box.x + box.width * 0.12, y: box.y + box.height * 0.85 };
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    for (let k = 1; k <= 8; k++) await page.mouse.move(from.x + 12 * k, from.y - 6 * k);
    await page.mouse.up();
    await page.waitForTimeout(700);
    const C2 = await cam();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.wheel(0, 400);
    await page.waitForTimeout(700);
    const C3 = await cam();
    const moved = Math.hypot(...C2.target.map((x, k) => x - C1.target[k]));
    chk('a drag over empty space pans the map (what it looks at moves, the view straight above still), the wheel zooms it out, and nothing turns it',
      moved > 0.05 && cos(C2.dir, C1.dir) > 1 - 1e-9 && cos(C3.dir, C1.dir) > 1 - 1e-9 && C3.dist > C2.dist * 1.04 && (await plan()).nodes.length === 0,
      `moved ${moved.toFixed(3)}, distance ${C2.dist.toFixed(2)} -> ${C3.dist.toFixed(2)}`);
    /* a burn put in by a tap on the orbit: its two parts in the plane (the view centred on the Earth again first) */
    await page.evaluate(() => window.__mission.view.focus = 'moon');
    await page.waitForTimeout(200);
    await page.evaluate(() => window.__mission.view.focus = 'earth');
    await page.waitForTimeout(500);
    let P = await pts();
    const c = at(P.path[Math.floor(P.path.length / 4)]);
    await page.mouse.click(c.x, c.y);
    await page.waitForTimeout(400);
    P = await pts();
    const ids = P.handles.map(h => h.id).sort().join();
    const fields = await page.evaluate(() => ['p', 'n', 'r'].filter(k => !!document.getElementById('mvdv-' + k)).join());
    const labels = await page.evaluate(() => [...document.querySelectorAll('.editor .dv .field > span')].map(e => e.textContent.trim()).join(' | '));
    chk('a burn put in by a tap on the orbit has four handles, all in the plane (speed up, slow down, out, in), and two parts to type',
      (await plan()).nodes.length === 1 && ids === 'prograde,radialIn,radialOut,retrograde' && fields === 'p,r' && labels === 'Speed up (prograde), m/s | Out (radial), m/s',
      `${(await plan()).nodes.length} node(s); ${ids}; ${fields}; ${labels}`);
    await page.fill('#mvdv-p', '800');
    await page.press('#mvdv-p', 'Tab');
    await page.waitForTimeout(300);
    const after = await page.evaluate(() => [...document.querySelectorAll('.editor .sums dt')].map(e => e.textContent.trim()).join());
    const read = await page.evaluate(() => [...document.querySelectorAll('section.readout dt')].map(e => e.textContent.trim()).join());
    const quick = await page.locator('#mvq-apo-to').count();
    chk('in plain words: the orbit after it as its low point, high point and one lap, the orbit now the same, no inclination, no quick nodes (the steps are Simple\'s)',
      /Low point,High point,One lap$/.test(after) && read === 'Around,Low point,High point,One lap,Speed now' && quick === 0, `${after}; ${read}; quick ${quick}`);
    /* a burn with a part out of the plane, typed in Full mode, says so in Simple and keeps it */
    await page.click('#mvmode-full');
    await page.waitForTimeout(300);
    const six = (await pts()).handles.length;
    await page.fill('#mvdv-n', '40');
    await page.press('#mvdv-n', 'Tab');
    await page.click('#mvmode-simple');
    await page.waitForTimeout(300);
    const note = await text('#mvoutofplane'), kept = (await plan()).nodes[0].dv;
    chk('back in Full the burn has its six handles; a part out of the plane typed there is kept in Simple and said, not lost',
      six === 6 && /pushes 40 m\/s out of the plane \(normal\): Full mode edits that part\.$/.test(note) && kept.n === 40 && kept.p === 800, `${six} handles; "${note}"`);
    await page.click('#mvmode-full');
    await page.fill('#mvdv-n', '0');
    await page.press('#mvdv-n', 'Tab');
    await page.click('#mvmode-simple');
    /* a new start: the Moon's plane has turned, and the orbit with it */
    const t2 = O1.start + 9 * 86400e3;
    await page.evaluate(t => window.__mission.clock.setStart(t), t2);
    await page.waitForTimeout(400);
    const O2 = await own(), n2 = moonN(O2.start), tilt2 = angleTo(M.vec.cross(O2.s.r, O2.s.v), n2), C4 = await cam();
    chk('a new start: the Moon\'s plane has turned, the own orbit with it, and the map is above the new plane',
      O2.start === t2 && tilt2 < 1e-9 && angleTo(n1, n2) > 1e-4 && cos(C4.dir, downOf(n2)) > 1 - 1e-9 && O2.src.orbit.raan !== O1.src.orbit.raan,
      `the plane turned ${(angleTo(n1, n2) / Math.PI * 180).toFixed(3)}°; tilt ${(tilt2 / Math.PI * 180).toExponential(2)}°`);
    /* Full mode's layers are not drawn on the flat map, though they are kept */
    await page.evaluate(() => { const m = window.__mission; m.view.lpoints = true; m.target.start(); });
    await page.waitForTimeout(500);
    const layers = await pts();
    chk('Full mode\'s layers are not drawn on the flat map: no Lagrange points, no orbit wanted (both kept for Full)',
      layers.lp.length === 0 && layers.target.length === 0 && await page.evaluate(() => window.__mission.view.lpoints && window.__mission.target.on),
      `${layers.lp.length} points, ${layers.target.length} target handles`);
    await page.evaluate(() => { const m = window.__mission; m.view.lpoints = false; m.target.stop(); });
    /* the link reopens the same plan on the flat map */
    await page.waitForTimeout(1800);
    const linkS = await page.evaluate(() => location.hash), nodesS = JSON.stringify((await plan()).nodes.map(n => [n.t, n.dv]));
    await page.goto('about:blank');
    await page.goto(srv.url('mission.html?tle=embedded') + linkS, { waitUntil: 'load' });
    await page.waitForFunction(() => !!window.__mission && !!window.__mission.plan.trajectory, null, { timeout: 20000 });
    await page.waitForTimeout(500);
    const back = await own(), C5 = await cam(), nodesB = JSON.stringify((await plan()).nodes.map(n => [n.t, n.dv]));
    chk('the link (mode=2d) reopens the same plan on the flat map: Simple, the same orbit and burns to the bit, the view straight above',
      /&mode=2d$/.test(linkS) && await page.locator('#mvmode-simple[aria-pressed=true]').count() === 1 && (await tabNames()) === 'Steps* Burns Craft' &&
      JSON.stringify(back.src) === JSON.stringify(O2.src) && nodesB === nodesS && !!C5.flat && C5.rotate === false && (await page.evaluate(() => location.hash)) === linkS,
      `${await tabNames()}; ${nodesB}`);
    /* and Full mode: the same plan, in 3D again */
    await page.click('#mvmode-full');
    await page.waitForTimeout(400);
    const C6 = await cam(), full = await own();
    const off = Math.acos(Math.min(1, Math.abs(cos(C6.dir, C5.dir)))) / Math.PI * 180;
    chk('Full · 3D: the same plan (the orbit stays in the Moon\'s plane), its five tabs, the view turning again from 35° off the map\'s normal',
      JSON.stringify(full.src) === JSON.stringify(O2.src) && (await tabNames()) === 'Burns* Craft Target Trip Lagrange' && C6.rotate === true && C6.flat === null &&
      C6.up.join() === '0,1,0' && Math.abs(off - 35) < 0.5, `${off.toFixed(2)}° off`);
  }

  console.log('\n18. Simple mode: the steps');
  {
    await page.goto('about:blank');
    await page.goto(srv.url('mission.html?tle=embedded'), { waitUntil: 'load' });
    await page.waitForFunction(() => !!window.__mission && !!window.__mission.plan.trajectory, null, { timeout: 20000 });
    await page.waitForTimeout(400);
    await page.click('#mvmode-simple');
    await page.waitForTimeout(400);
    const tabNames = () => page.evaluate(() => [...document.querySelectorAll('[role=tab]')].map(t => t.textContent.trim() + (t.getAttribute('aria-selected') === 'true' ? '*' : '')).join(' '));
    const said = () => text('#mvstep-said');
    /** the plan's orbit after its last burn, as heights above the Earth, and how the plan ends */
    const orbit = () => page.evaluate(() => {
      const tr = window.__mission.plan.trajectory, i = tr.segments.map(g => g.end).lastIndexOf('node'), g = tr.segments[i + 1] || tr.segments[0], R = tr.sky.bodies[g.body].R;
      return { pe: g.el.rp - R, ap: g.el.ra - R, e: g.el.e, ended: tr.ended };
    });
    const step = async (id, wait = 300) => { await page.click('#mvstep-' + id); await page.waitForTimeout(wait); };
    const steps0 = await page.evaluate(() => [...document.querySelectorAll('#mvsteps .step .t')].map(e => e.textContent.trim()).join(' | '));
    chk('Simple opens on its Steps: five steps about the orbit and the Moon\'s four, in plain words, no turn into the Moon\'s plane offered to an orbit flat on the map, no note of a tilt',
      (await tabNames()) === 'Steps* Burns Craft' && steps0 === 'Change the high point (apoapsis) to | Change the low point (periapsis) to | Make the orbit round | Move to a round orbit at | Come down through the air | ' +
      'Go to the Moon, passing above it at | Stay at the Moon | Come home | Go round the Moon and home, passing above it at' &&
      (await page.locator('#mvtilt').count()) === 0, `${await tabNames()}; ${steps0}`);
    /* vis-viva, worked out here: from the 300 km circle, the burn that puts the far side at 35,786 km, and the one that rounds it there */
    const RA = RE + 35786, vp = Math.sqrt(MU * (2 / R0 - 2 / (R0 + RA))), va = Math.sqrt(MU * (2 / RA - 2 / (R0 + RA)));
    const dv1 = (vp - VC) * 1000, dv2 = (Math.sqrt(MU / RA) - va) * 1000, fmt = x => Math.round(x).toLocaleString('en-US');
    await page.fill('#mvstep-apo-h', '35786');
    await step('apo');
    let s = await plan(), o = await orbit(), w = await said();
    chk('Change the high point to 35,786 km: one burn of ' + fmt(dv1) + ' m/s ahead (vis-viva), selected, the high point there, and said in plain words',
      s.nodes.length === 1 && s.selected === s.nodes[0].id && Math.abs(s.nodes[0].dv.p - dv1) < 0.5 && s.nodes[0].dv.n === 0 && s.nodes[0].dv.r === 0 && Math.abs(o.ap - 35786) < 1 &&
      w === `Added: speed up ${fmt(dv1)} m/s at ${w.match(/at (T\+[^.]+)\./)?.[1]}. Now: low point 300 km, high point 35,786 km.` && (await tabNames()) === 'Steps* Burns Craft',
      `${s.nodes[0] && s.nodes[0].dv.p.toFixed(2)} m/s; "${w}"`);
    /* the map says the orbit's points in the same words; Full mode in KSP's */
    const apses = () => page.evaluate(() => [...document.querySelectorAll('.mlabel-apsis')].map(e => e.textContent).sort().join(' | '));
    const flatWords = await apses();
    await page.click('#mvmode-full');
    await page.waitForTimeout(300);
    const fullWords = await apses();
    await page.click('#mvmode-simple');
    await page.waitForTimeout(300);
    chk('the map labels the orbit\'s points in the same plain words (High, Low), and Full mode in KSP\'s (Ap, Pe)',
      /^High 35,786 km \| Low 300 km$/.test(flatWords) && /^Ap 35,786 km \| Pe 300 km$/.test(fullWords) && (await tabNames()) === 'Steps* Burns Craft', `${flatWords}; ${fullWords}`);
    await step('round-apo');
    s = await plan(); o = await orbit(); w = await said();
    chk('Make the orbit round at the high point: a second burn of ' + fmt(dv2) + ' m/s there, the orbit round at 35,786 km',
      s.nodes.length === 2 && Math.abs(s.nodes[1].dv.p - dv2) < 0.5 && Math.abs(o.pe - 35786) < 1 && Math.abs(o.ap - 35786) < 1 && /^Added: speed up [\d,]+ m\/s at T\+.*\. Now: round at 35,786 km\.$/.test(w),
      `${s.nodes[1] && s.nodes[1].dv.p.toFixed(2)} m/s; "${w}"`);
    await step('undo');
    s = await plan(); o = await orbit(); w = await said();
    chk('Undo takes the last step\'s burn out, and says so: the plan is the first step\'s again', s.nodes.length === 1 && Math.abs(o.ap - 35786) < 1 && o.pe < 301 && w === 'Taken out: the plan is as it was before that step.' &&
      (await page.locator('#mvstep-undo').count()) === 0, `${s.nodes.length} node(s); "${w}"`);
    /* from the 300 x 35,786 km orbit to a round one at 2,000 km: the far side brought down, then round there */
    await page.fill('#mvstep-round-h', '2000');
    await step('round-at');
    s = await plan(); o = await orbit(); w = await said();
    chk('Move to a round orbit at 2,000 km, from 300 x 35,786 km: two burns (slow down at the low point, then speed up at the high), round at 2,000 km',
      s.nodes.length === 3 && s.nodes[1].dv.p < 0 && s.nodes[2].dv.p > 0 && Math.abs(o.pe - 2000) < 1 && Math.abs(o.ap - 2000) < 1 &&
      /^Added 2 burns: slow down [\d,]+ m\/s at T\+[^,]+, then speed up [\d,]+ m\/s at T\+.*\. Now: round at 2,000 km\.$/.test(w), `"${w}"`);
    await step('down');
    s = await plan(); o = await orbit(); w = await said();
    chk('Come down through the air: a burn back at the next high point, the low point 50 km up, the plan ending as the craft comes down',
      s.nodes.length === 4 && s.nodes[3].dv.p < 0 && Math.abs(o.pe - 50) < 1 && o.ended === 'reentry' && /^Added: slow down [\d,]+ m\/s at T\+.*\. Now: low point 50 km, high point 2,000 km\. It comes down through the air at T\+.*\.$/.test(w) &&
      (await text('#mvsummary-end')).endsWith('enters the atmosphere (120 km)'), `"${w}"`);
    await step('down');
    w = await said();
    chk('a step that cannot be taken says why, in place of what it did: this orbit comes down already, and nothing is added',
      (await plan()).nodes.length === 4 && w === 'The orbit after your last burn comes down through the air already.' && await page.locator('#mvstep-said.bad').count() === 1, `"${w}"`);
    /* about the Moon there is no air: the step is not offered, and its reason stands in place of what it does */
    await page.evaluate(() => window.__mission.plan.clear());
    await tab('Craft');
    await page.getByRole('group', { name: 'Around' }).getByRole('button', { name: 'Moon' }).click();
    await page.waitForTimeout(300);
    await tab('Steps');
    const downOff = await page.evaluate(() => ({ off: document.getElementById('mvstep-down').disabled, why: document.querySelector('[aria-labelledby=mvstep-down-t] .about').textContent }));
    chk('about the Moon, Come down is not offered, and says why where it says what it does', downOff.off && downOff.why === 'The Moon has no air to come down through.', JSON.stringify(downOff));
    await tab('Craft');
    await page.getByRole('group', { name: 'Around' }).getByRole('button', { name: 'Earth' }).click();
    /* a real satellite's orbit is drawn as it is, tilted to the map: the turn into the Moon's plane is offered, out of the plane */
    await page.getByRole('group', { name: 'Where the craft starts' }).getByRole('button', { name: 'Satellite' }).click();
    await page.fill('#mvsearch', '25544');
    await page.locator('section.craft .list .row', { hasText: '25544' }).first().click();
    await page.waitForTimeout(500);
    await tab('Steps');
    const tilt0 = await text('#mvtilt'), deg0 = num((tilt0.match(/tilted ([\d.]+)°/) || [])[1]);
    const tiltHere = await page.evaluate(() => window.__mission.simple.tilt * 180 / Math.PI);
    await step('turn', 400);
    s = await plan(); w = await said();
    const tilt1 = await page.evaluate(() => window.__mission.simple.tilt * 180 / Math.PI);
    chk('the ISS on the flat map: tilted to the Moon\'s plane and said so; the turn into it is one burn out of the plane (normal), said so, and after it the orbit is flat on the map',
      deg0 > 1 && Math.abs(deg0 - tiltHere) < 0.06 && s.nodes.length === 1 && Math.abs(s.nodes[0].dv.n) > 100 && tilt1 < 0.01 &&
      /^Added: a turn of [\d,]+ m\/s out of the plane \(normal\) at T\+.*\. Now: in the Moon’s plane, flat on the map\.$/.test(w) &&
      (await page.locator('#mvtilt').count()) === 0 && (await page.locator('#mvstep-turn').count()) === 0, `${deg0}° then ${tilt1.toFixed(4)}°; "${w}"`);
  }

  console.log('\n19. Simple mode: to the Moon, round it, and home');
  {
    await page.goto('about:blank');
    await page.goto(srv.url('mission.html?tle=embedded'), { waitUntil: 'load' });
    await page.waitForFunction(() => !!window.__mission && !!window.__mission.plan.trajectory, null, { timeout: 20000 });
    /* a start of the suite's own, as section 11's: the trip is the same whenever the suite runs */
    await page.evaluate(t => window.__mission.clock.setStart(t), T_FLY);
    await page.waitForTimeout(300);
    await page.click('#mvmode-simple');
    await page.waitForTimeout(400);
    const said = () => text('#mvstep-said');
    const why = id => page.evaluate(id => ({ off: document.getElementById('mvstep-' + id).disabled, why: document.querySelector('[aria-labelledby=mvstep-' + id + '-t] .about').textContent }), id);
    /** the page's plan flown again here, with the planner's own maths built for node */
    const flown = async () => {
      const p = await page.evaluate(() => { const m = window.__mission; return { st: JSON.parse(JSON.stringify(m.craft.info.start)), nodes: m.plan.nodes.map(n => ({ t: n.t, dv: { ...n.dv } })), h: m.plan.horizonDays }; });
      const tr = M.patched.buildTrajectory(p.st, p.nodes, { horizonMs: p.h * 86400e3, moon: M.ephem.moonAt });
      return { tr, nodes: p.nodes, h: p.h, peri: M.target.measure(tr, 'periselene'), back: M.target.measure(tr, 'return-perigee') };
    };
    const stay0 = await why('moon-stay'), home0 = await why('home');
    chk('from the Earth, Stay and Come home are not offered, and say why where they say what they do',
      stay0.off && stay0.why === 'The plan does not reach the Moon: go there first.' && home0.off && home0.why === 'Come home starts from an orbit round the Moon: stay there first.',
      JSON.stringify([stay0, home0]));
    await page.fill('#mvstep-pass-h', '100');
    await page.click('#mvstep-moon-go');
    const busy = await page.locator('#mvstep-busy').count();
    await page.waitForFunction(() => !window.__mission.steps.busy && !!window.__mission.steps.done, null, { timeout: 120000 });
    await page.waitForTimeout(300);
    let F = await flown(), w = await said();
    const dep = F.nodes[0];
    chk('Go to the Moon: one burn, in the plane (its normal part 0), worked out in the worker as it says, and flown here it passes 100 km above the Moon',
      F.nodes.length === 1 && dep.dv.n === 0 && dep.dv.p > 3000 && busy === 1 && Math.abs(F.peri - 100) < 1 &&
      /^Added: speed up [\d,]+ m\/s at T\+[^.]*\. It reaches the Moon’s sphere at T\+[^.]* and passes 100 km above the Moon\.$/.test(w), `${F.peri.toFixed(2)} km; "${w}"`);
    await page.click('#mvstep-moon-stay');
    await page.waitForTimeout(400);
    F = await flown(); w = await said();
    const ins = F.nodes[1], lunarArc = F.tr.segments[F.tr.segments.findIndex(g => g.end === 'node' && g.node === 1) + 1];
    const lp = lunarArc ? [lunarArc.el.rp - R_MOON, lunarArc.el.ra - R_MOON] : [NaN, NaN];
    chk('Stay at the Moon: a burn back at the closest point, in the plane, and the orbit after it round at 100 km above the Moon',
      F.nodes.length === 2 && ins.dv.p < 0 && ins.dv.n === 0 && ins.dv.r === 0 && lunarArc && lunarArc.body === 'moon' && Math.abs(lp[0] - 100) < 1 && Math.abs(lp[1] - 100) < 1 &&
      w === `Added: slow down ${Math.round(Math.hypot(ins.dv.p, ins.dv.n, ins.dv.r)).toLocaleString('en-US')} m/s at ${w.match(/at (T\+[^.]+)\./)?.[1]}. Now: round at 100 km above the Moon.`,
      `${lp.map(x => x.toFixed(2)).join(' x ')} km; "${w}"`);
    const stay1 = await why('moon-stay');
    await page.click('#mvstep-home');
    await page.waitForTimeout(600);
    F = await flown(); w = await said();
    const home = F.nodes[2], end = await text('#mvsummary-end'), stay2 = await why('moon-stay'), home2 = await why('home');
    chk('Come home: one burn ahead, prograde, in the plane, and flown here the craft falls back to a 50 km perigee and comes down through the Earth\'s air; Stay and Come home then not offered, the craft on its way out',
      F.nodes.length === 3 && home.dv.p > 700 && home.dv.p < 900 && home.dv.n === 0 && home.dv.r === 0 && Math.abs(F.back - 50) < 1 && F.tr.ended === 'reentry' &&
      F.tr.segments[F.tr.segments.length - 1].body === 'earth' && F.h >= 30 && /^Added: speed up [\d,]+ m\/s at T\+[^.]*\. It falls back to the Earth and comes down through its air at T\+.*\.$/.test(w) &&
      end.endsWith('enters the atmosphere (120 km)') && stay1.why === 'The craft goes round the Moon already.' &&
      stay2.off && stay2.why === 'The craft leaves the Moon after your last burn.' && home2.off && home2.why === stay2.why,
      `perigee ${F.back.toFixed(2)} km, ${home.dv.p.toFixed(1)} m/s; "${w}"; then ${stay2.why}`);
    /* the lunar probe's tank cannot give all three: said under the result, as the plan at a glance's figure */
    const sumShort = num(((await text('#mvsummary-short')).match(/([\d,]+) m\/s short/) || [])[1]);
    const stepShort = num(((await text('#mvstep-short')).match(/is ([\d,]+) m\/s short/) || [])[1]);
    chk('the lunar probe\'s tank is short of the three, and the step says by how much, as the plan at a glance does, and what the Craft tab can do',
      sumShort > 0 && stepShort === sumShort && /The Craft tab sets the craft’s mass and propellant/.test(await text('#mvstep-short')), `${stepShort} m/s`);
    /* undo the way home: the orbit round the Moon again */
    await page.click('#mvstep-undo');
    await page.waitForTimeout(400);
    F = await flown();
    const back = await why('home');
    chk('Undo takes the way home out: the craft goes round the Moon again, and Come home is offered again', F.nodes.length === 2 && !back.off && F.tr.segments[F.tr.segments.length - 1].body === 'moon',
      `${F.nodes.length} burns, ends about the ${F.tr.segments[F.tr.segments.length - 1].body}`);
  }

  console.log('\n20. Round the Moon and home: a free return, as a step and under Trip');
  {
    await page.goto('about:blank');
    await page.goto(srv.url('mission.html?tle=embedded'), { waitUntil: 'load' });
    await page.waitForFunction(() => !!window.__mission && !!window.__mission.plan.trajectory, null, { timeout: 20000 });
    await page.evaluate(t => window.__mission.clock.setStart(t), T_FLY);
    await page.waitForTimeout(300);
    /** the page's plan flown again here, with the planner's own maths built for node, and its way round the Moon */
    const flown = async () => {
      const p = await page.evaluate(() => { const m = window.__mission; return { st: JSON.parse(JSON.stringify(m.craft.info.start)), nodes: m.plan.nodes.map(n => ({ t: n.t, dv: { ...n.dv } })), h: m.plan.horizonDays }; });
      const tr = M.patched.buildTrajectory(p.st, p.nodes, { horizonMs: p.h * 86400e3, moon: M.ephem.moonAt });
      return { tr, nodes: p.nodes, peri: M.target.measure(tr, 'periselene'), back: M.target.measure(tr, 'return-perigee') };
    };
    const freeDone = () => page.waitForFunction(() => { const m = window.__mission; return !m.trip.busy && !m.steps.busy && !!m.trip.freed; }, null, { timeout: 60000 });
    /* under Trip, in Full mode, from the 28.5 degree circle the page opens on */
    await page.getByRole('tab', { name: 'Trip', exact: true }).click();
    await page.fill('#mvtrip-alt', '2000'); await page.press('#mvtrip-alt', 'Tab');
    await page.fill('#mvtrip-home', '60'); await page.press('#mvtrip-home', 'Tab');
    await page.click('#mvtrip-free');
    await freeDone();
    await page.waitForTimeout(400);
    let F = await flown(), w = (await text('#mvtrip-freed')).replace(/\s+/g, ' ');
    chk('Trip: one burn, which flown here passes 2,000 km above the Moon and comes home to the 60 km perigee asked, down through the air',
      F.nodes.length === 1 && Math.abs(F.peri - 2000) < 1 && Math.abs(F.back - 60) < 1.1 && F.tr.ended === 'reentry' && F.tr.segments.length === 4, `${F.peri.toFixed(2)} km, home ${F.back.toFixed(2)} km`);
    chk('it says the burn, how high it passes the far side and when, and when it is home; and what patched conics leave out',
      /^Departure: [\d,]+ m\/s at T\+.*\. It passes 2,000 km above the far side of the Moon at T\+.* and comes home at T\+.*, with no other burn\.$/.test(w) &&
      /600 to 1,100 km lower/.test(await text('#mvtrip-free-off')), w);
    /* asked again, it is in place of the first, not beside it */
    await page.fill('#mvtrip-alt', '800'); await page.press('#mvtrip-alt', 'Tab');
    await page.click('#mvtrip-free'); await page.waitForTimeout(100); await freeDone(); await page.waitForTimeout(300);
    F = await flown();
    chk('asked for again at 800 km, it takes the place of the first', F.nodes.length === 1 && Math.abs(F.peri - 800) < 1, `${F.nodes.length} burn, ${F.peri.toFixed(2)} km`);
    /* a height none has: refused, the nearest that has one named, the plan as it was */
    await page.fill('#mvtrip-alt', '45000'); await page.press('#mvtrip-alt', 'Tab');
    await page.click('#mvtrip-free'); await page.waitForTimeout(100); await freeDone(); await page.waitForTimeout(300);
    const none = await text('#mvtrip-freed'), near = num((none.match(/nearest height that has one is ([\d,]+) km/) || [])[1]);
    const G = await flown();
    chk('at 45,000 km there is none: it says so and names the nearest height that has one, and the plan is as it was',
      /^No free return passes the Moon at 45,000 km/.test(none) && near > 10000 && near < 45000 && G.nodes.length === 1 && Math.abs(G.peri - 800) < 1, none);
    /* as a step of Simple mode, on the flat map */
    await page.goto('about:blank');
    await page.goto(srv.url('mission.html?tle=embedded'), { waitUntil: 'load' });
    await page.waitForFunction(() => !!window.__mission && !!window.__mission.plan.trajectory, null, { timeout: 20000 });
    await page.evaluate(t => window.__mission.clock.setStart(t), T_FLY);
    await page.click('#mvmode-simple');
    await page.waitForTimeout(500);
    const asked = await page.inputValue('#mvstep-loop-h');
    await page.click('#mvstep-moon-round');
    await freeDone(); await page.waitForTimeout(400);
    F = await flown(); w = await text('#mvstep-said');
    chk('Simple mode\'s step: one burn in the plane (its normal part 0), 1,500 km above the far side as it stands, home to 50 km, and said so',
      asked === '1500' && F.nodes.length === 1 && F.nodes[0].dv.n === 0 && Math.abs(F.peri - 1500) < 1 && Math.abs(F.back - 50) < 1.1 && F.tr.ended === 'reentry' &&
      /^Added: speed up [\d,]+ m\/s at T\+[^.]*\. It passes 1,500 km above the far side of the Moon at T\+.* and comes home at T\+.*, with no other burn\.$/.test(w), w);
    chk('with what patched conics leave out under it', /one planned at 500 km or less hits the Moon/.test(await text('#mvstep-free-off')));
    await page.click('#mvstep-undo'); await page.waitForTimeout(300);
    F = await flown();
    chk('Undo takes it out', F.nodes.length === 0 && await text('#mvstep-said') === 'Taken out: the plan is as it was before that step.');
    await page.fill('#mvstep-loop-h', '60000');
    await page.click('#mvstep-moon-round');
    await page.waitForFunction(() => !window.__mission.steps.busy && !!window.__mission.steps.refused, null, { timeout: 60000 });
    await page.waitForTimeout(200);
    w = await text('#mvstep-said');
    chk('and a height with none is refused in the step too, with the nearest named', /^No free return passes the Moon at 60,000 km.*The nearest height that has one is [\d,]+ km\.$/.test(w) && (await flown()).nodes.length === 0, w);
  }

  console.log('\n21. the page');
  chk('no errors on the page', errs.length === 0, errs.join(' | '));
  chk('nothing is fetched from anyone else', away.size === 0, [...away].join(', '));
  await browser.close();
  await srv.close();
  console.log(fails ? `\n${fails} CHECK(S) FAILED` : '\nALL CHECKS PASS');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e && e.stack || e); process.exit(1); });
