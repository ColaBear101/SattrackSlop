/*
 * The sky of the AR view (CHANGES-FROM-LEGACY.md, L115-L117): what the atlas draws, and what a reader does with it.
 *
 * verify-ar.js holds the view itself (the pose, the camera, the labels, the radar) and verify-ar-snap.js its picture. This is the rest: tapping
 * a thing, looking one up, moving the time, the layers, the red screen, the zoom, lining the phone up on a star, and the bright satellites from
 * CelesTrak. Where things are is held by the unit tests to positions worked out by another program (tests/lib/sky-planets.test.ts,
 * sky-overhead.test.ts); what is asked here is that the page shows them there, and says of them what they are.
 *
 *  A. On a desktop, a drawn sky at night, CelesTrak answered from a fixture: the buttons, a tap on a planet, a star, an empty part of a
 *     constellation and a drag, the search and Centre, the zoom, Escape's order, the time, the layers, the red screen, and what is stored.
 *  B. The bright satellites: one request for the whole group and no more, the passes listed for the night, a pass gone to and its satellite
 *     found where its card says, "Track it", with the set the sky was drawn from, for one the catalogue has and one it has not; the group
 *     asked for again when it is old; a CelesTrak that refuses: one request, and the view says so; and ?tle=embedded, with nobody asked.
 *  C. On a phone with a live camera: nothing of the sky over the camera by day and nothing asked of anybody, the drawn sky in the camera's
 *     place and back, a pinch on it that leaves the camera's lens alone, lining up on a star with the compass seven degrees out, a Moon
 *     whose picture does not come, and the red screen after a view that failed.
 *  D. The buttons and the panels at eight sizes: on the screen, reachable, 40 px, over none of the view's own; and axe on each panel.
 *
 * The browser's clock is set to the evening of 12 September 2026 over Bangkok, which is the day of the catalogue the fixture is made from.
 *
 *   node verification/suites/verify-ar-sky.js                 (needs playwright and a build in dist/, or GT_DIST; the rebuilt page only)
 *   GT_SKY_ONLY=A,C node verification/suites/verify-ar-sky.js (just these parts)
 *   node verification/suites/verify-ar-sky.js --shots         also writes verification/screens/ar-sky-*.png to look at
 */
'use strict';
const fs = require('fs');
const path = require('path');
const H = require('../lib/harness');
const { chromium } = H.playwright();

if (H.targetName() !== 'new') { console.log('verify-ar-sky: the sky atlas exists only in the rebuilt page (GT_TARGET=new).'); process.exit(0); }
const SHOTS = process.argv.includes('--shots'), SCREENS = path.join(__dirname, '..', 'screens');
const ONLY = (process.env.GT_SKY_ONLY || 'A,B,C,D').split(',');
let fails = 0, passes = 0;
const chk = (name, ok, detail) => { if (ok) passes++; else fails++; console.log((ok ? '  PASS  ' : '  FAIL  ') + name + (detail ? '   ' + detail : '')); };
const near = (a, b, tol) => Math.abs(a - b) <= tol;
const wrap = a => ((a + 180) % 360 + 360) % 360 - 180;

/* 19:10 in Bangkok, the Sun 13 degrees down */
const EVENING = Date.UTC(2026, 8, 12, 12, 10), NOON = Date.UTC(2026, 8, 12, 5, 0);

/* CelesTrak's OMM JSON for 150 low satellites of the embedded catalogue, the space station and the Hubble among them, as its GP service writes
   them: made from the two lines. */
function group() {
  const L = fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'catalog.txt'), 'utf8').split(/\r?\n/).filter(Boolean), out = [];
  const ex = s => { const m = s.trim().match(/^([+-]?)(\d+)([+-]\d)$/); return m ? +(m[1] + '0.' + m[2] + 'e' + m[3]) : 0; };
  for (let i = 0; i + 2 < L.length; i += 3) {
    const name = L[i].replace(/^0 /, '').trim(), a = L[i + 1], b = L[i + 2], mm = +b.slice(52, 63);
    if (mm < 14 || /STARLINK|ONEWEB/.test(name) || out.length >= 148 && !/^(25544|20580)$/.test(a.slice(2, 7))) continue;
    const ep = new Date(Date.UTC(2000 + +a.slice(18, 20), 0, 1) + (+a.slice(20, 32) - 1) * 86400000);
    out.push({ OBJECT_NAME: name, OBJECT_ID: '19' + a.slice(9, 11) + '-' + a.slice(11, 17).trim(), EPOCH: ep.toISOString().slice(0, 23) + '000', MEAN_MOTION: mm, ECCENTRICITY: +('0.' + b.slice(26, 33)),
      INCLINATION: +b.slice(8, 16), RA_OF_ASC_NODE: +b.slice(17, 25), ARG_OF_PERICENTER: +b.slice(34, 42), MEAN_ANOMALY: +b.slice(43, 51), EPHEMERIS_TYPE: 0, CLASSIFICATION_TYPE: 'U', NORAD_CAT_ID: +a.slice(2, 7),
      ELEMENT_SET_NO: 999, REV_AT_EPOCH: +b.slice(63, 68), BSTAR: ex(a.slice(53, 61)), MEAN_MOTION_DOT: +a.slice(33, 43), MEAN_MOTION_DDOT: 0 });
  }
  return out;
}
const GROUP = group();
/* The Hubble's set half a day newer than the catalogue's, for the same places (the mean anomaly moved on by the half day), so that which of the
   two the console took can be told; and an object that no catalogue has, on the station's path a third of a turn behind it. */
const HST = GROUP.find(g => g.NORAD_CAT_ID === 20580), STATION = GROUP.find(g => g.NORAD_CAT_ID === 25544), STRANGER = 61999;
{
  const was = Date.parse(HST.EPOCH.slice(0, 23) + 'Z');
  HST.EPOCH = new Date(was + 43200000).toISOString().slice(0, 23) + '000'; HST.MEAN_ANOMALY = +((HST.MEAN_ANOMALY + HST.MEAN_MOTION * 180) % 360).toFixed(4);
  GROUP.push(Object.assign({}, STATION, { OBJECT_NAME: 'STRANGER ROCKET BODY', NORAD_CAT_ID: STRANGER, MEAN_ANOMALY: (STATION.MEAN_ANOMALY + 240) % 360 }));
}
const isGroup = u => /[?&]GROUP=visual(&|$)/.test(u);

/* A page with the browser's clock moved to `at`, the phone's sensors played by the suite, and everything outside refused but what `sky` answers. */
async function open(br, srv, o) {
  const cx = await br.newContext(Object.assign({ deviceScaleFactor: 1, timezoneId: 'Asia/Bangkok', permissions: o.camera ? ['camera'] : [] },
    o.phone ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } : { viewport: { width: 1190, height: 695 } }, o.size ? { viewport: o.size } : {}));
  const page = await cx.newPage(), errs = [], asked = [];
  page.on('pageerror', e => errs.push(String(e)));
  page.on('request', r => { if (!r.url().startsWith(srv.origin) && !/^(blob|data):/.test(r.url())) asked.push(r.url()); });
  await cx.route(u => u.origin !== srv.origin, r => {
    const u = r.request().url();
    if (isGroup(u) && o.sky !== 'refuse') return r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*' }, contentType: 'application/json', body: JSON.stringify(GROUP) });
    if (isGroup(u)) return r.fulfill({ status: 403, headers: { 'access-control-allow-origin': '*' }, contentType: 'text/plain', body: 'Forbidden' });
    return r.abort();
  });
  await cx.route('**/api/**', r => r.abort());
  if (o.deny) await cx.route(o.deny, r => r.abort());
  await page.addInitScript(at => {
    const D = Date; let off = at - D.now();
    window.__later = ms => { off += ms; };
    window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + off); } static now() { return D.now() + off; } };
    window.__GT_TEST__ = true;
    if (window.DeviceOrientationEvent) DeviceOrientationEvent.requestPermission = async () => 'granted';
    /* the phone held upright, its camera towards az and el; a hair of movement, since a sensor that never changes is taken for a dead one */
    window.__pose = null;
    setInterval(() => { if (!window.__pose) return; const [az, el] = window.__pose, j = (D.now() / 50 % 2 | 0) * 0.02;
      window.dispatchEvent(new DeviceOrientationEvent('deviceorientationabsolute', { alpha: ((360 - az) % 360 + 360) % 360 + j, beta: 90 + el, gamma: 0, absolute: true })); }, 50);
  }, o.at || EVENING);
  if (o.keep) await page.addInitScript(k => { for (const n in k) if (localStorage.getItem(n) === null) localStorage.setItem(n, k[n]); }, o.keep);
  await page.goto(srv.origin + '/' + (o.q || ''), { waitUntil: 'load' });
  await page.waitForFunction(() => window.__gt && window.__gt.D && window.ARView);
  const h = {
    page, errs, asked, cx, press: (s, i) => { const l = i == null ? page.locator(s) : page.locator(s).nth(i); return o.phone ? l.tap() : l.click(); },
    probe: () => page.evaluate(() => { const p = Object.assign({}, ARView.probe); delete p.stream; return JSON.parse(JSON.stringify(p)); }),
    frames: (n = 4) => page.evaluate(n => new Promise(r => { const f = () => (n-- > 0 ? requestAnimationFrame(f) : r()); f(); }), n),
    /* the compass is magnetic, and the view corrects it by the declination there, 0.7 degrees */
    aim: async (az, el) => { await page.evaluate(p => { window.__pose = p; }, [az, el]);
      await page.waitForFunction(([az, el]) => { const v = ARView.probe.view; return v && Math.abs(((v.az - az + 540) % 360) - 180) * Math.cos(el * Math.PI / 180) < 1.2 && Math.abs(v.el - el) < 0.3; }, [az, el], { timeout: 8000 }); },
    settle: () => page.waitForTimeout(800),
    rows: () => page.evaluate(() => Object.fromEntries([...document.querySelectorAll('#ar-cardrows > div')].map(d => [d.children[0].textContent, d.children[1].textContent]))),
    text: s => page.evaluate(s => document.querySelector(s).textContent, s),
    visible: s => page.isVisible(s),
    focus: () => page.evaluate(() => document.activeElement.id || document.activeElement.className || document.activeElement.tagName),
    /** the page as it is seen, a rectangle of it, as numbers: the share of its light that is not red, and its brightest red */
    red: async clip => { const s = (await page.screenshot({ clip })).toString('base64');
      return page.evaluate(async s => { const im = new Image(); im.src = 'data:image/png;base64,' + s; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0);
        const d = g.getImageData(0, 0, c.width, c.height).data; let r = 0, o = 0; for (let i = 0; i < d.length; i += 4) { r = Math.max(r, d[i]); o = Math.max(o, d[i + 1], d[i + 2]); } return { red: r, other: o }; }, s); },
    keys: () => page.evaluate(() => Object.fromEntries(Object.keys(localStorage).filter(k => k.startsWith('gt.ar')).map(k => [k, localStorage.getItem(k)]))),
    shot: async n => { if (SHOTS) { fs.mkdirSync(SCREENS, { recursive: true }); await page.screenshot({ path: path.join(SCREENS, 'ar-sky-' + n + '.png') }); } },
    start: async (az, el) => {
      if (o.phone) { await page.evaluate(p => { window.__pose = p; }, [az, el]); await page.locator('#arbtn').tap(); }
      else await page.evaluate(() => document.getElementById('arbtn').click());
      await page.waitForFunction(() => ARView.isOpen && ARView.state === 'running' && ARView.probe.sky && ARView.probe.sky.ready && ARView.probe.sky.figures);
      await h.frames(6);
    },
    find: async (q) => { if (!(await page.isVisible('#ar-findbox'))) await h.press('#ar-find'); await page.fill('#ar-q', q); await h.frames(2); },
    /** looked up and, on a desktop, turned to */
    go: async (q) => { await h.find(q); await page.press('#ar-q', 'Enter'); await h.frames(2); if (!o.phone && await page.isVisible('#ar-cardgo')) { await h.press('#ar-cardgo'); await h.settle(); } }
  };
  return h;
}

async function partA(br, srv) {
  console.log('\nA. A desktop, a drawn sky at night');
  const h = await open(br, srv, {}), p = h.page;
  chk('before the view is opened nothing of it is fetched: no atlas, no request for the group', !(await p.evaluate(() => performance.getEntriesByType('resource').some(r => /\/atlas-/.test(r.name)))) && !h.asked.some(isGroup));
  await h.start();
  let q = await h.probe();
  chk('the sky is drawn: hundreds of stars, constellations and the planets that are up, at an evening the Sun is 13 degrees down', q.sky.draw.stars > 100 && q.sky.draw.figures >= 3 && q.sky.dark > 0.9, q.sky.draw.stars + ' stars, ' + q.sky.draw.figures + ' figures');
  chk('opening it stores nothing of the reader\'s: the only record is the satellites\' element sets', JSON.stringify(Object.keys(await h.keys()).filter(k => k !== 'gt.arsats')) === '[]', Object.keys(await h.keys()).join(', '));
  chk('the four buttons stand on it (no Camera where there is none), and no panel is open', await h.visible('#ar-find') && await h.visible('#ar-time') && await h.visible('#ar-layers') && await h.visible('#ar-night') && !(await h.visible('#ar-cam')) && q.sky.panel === '');

  /* a tap on what is drawn, at the place the view says it drew it */
  await h.go('Saturn');
  const sat = (await h.probe()).sky.sel;
  chk('the search finds Saturn by its name, and Return takes it', sat && sat.key === 'p:saturn', JSON.stringify(sat));
  let rows = await h.rows();
  chk('its card says where it is, when it rises, how bright, how far, how large and how its rings lie', !!(rows.Now && rows.Times && /^magnitude /.test(rows.Bright) && / au · its light takes /.test(rows.Distance) && /″ across/.test(rows.Disc) && /^(open|edge-on)/.test(rows.Rings) && rows.In), JSON.stringify(rows));
  await p.keyboard.press('Escape'); await h.frames();
  chk('Escape closes the card and not the view', !(await h.visible('#ar-card')) && await p.evaluate(() => ARView.isOpen) && (await h.probe()).sky.sel === null);
  await h.go('Saturn'); await h.press('#ar-cardwhen'); await p.waitForTimeout(500);       // the card is written four times a second
  const rise = await h.rows();
  chk('"Go to when it rises" moves the clock to then: it is just over the horizon', /^[01]° up/.test(rise.Now) && !(await h.visible('#ar-cardwhen')), JSON.stringify(rise.Now) + ' at ' + await p.evaluate(() => document.getElementById('ar-clock').textContent));
  await h.press('#ar-cardclose');
  /* two hours more, well up */
  await h.press('#ar-time'); for (let i = 0; i < 2; i++) await h.press('[data-step="60"]'); await h.press('#ar-time'); await h.frames();
  await h.go('Saturn'); await h.press('#ar-cardclose'); await h.frames(6);
  q = await h.probe();
  const drawn = q.sky.draw.planets.find(x => x.id === 'saturn');
  chk('Centre turned the view to it: it is drawn in the middle of the screen', drawn && near(drawn.x, 595, 3) && near(drawn.y, 347, 3), JSON.stringify(drawn));
  await p.mouse.click(drawn.x + 6, drawn.y - 5); await h.frames();
  chk('a press beside it opens its card', (await h.text('#ar-cardname')) === 'Saturn' && await h.visible('#ar-card'));
  await p.mouse.click(drawn.x, drawn.y); await h.frames();
  chk('a second press on it closes the card', !(await h.visible('#ar-card')));
  await p.mouse.move(800, 200); await p.mouse.down(); await p.mouse.move(700, 230, { steps: 6 }); await p.mouse.up(); await h.frames();
  const turned = await h.probe();
  chk('a drag turns the view and chooses nothing', turned.sky.sel === null && Math.abs(wrap(turned.view.az - q.view.az)) > 2, 'by ' + wrap(turned.view.az - q.view.az).toFixed(1) + '°');

  /* a star, by its designation, and the empty sky of a constellation */
  await h.go('alpha lyrae');
  rows = await h.rows();
  chk('a star is found by its letter: α Lyrae is Vega, 25.0 light years off, of magnitude 0.0', (await h.text('#ar-cardname')) === 'Vega' && /^25\.0 light years/.test(rows.Distance) && /^magnitude (−)?0\.0/.test(rows.Bright) && rows.In === 'Lyra', (await h.text('#ar-cardkind')) + ' ' + JSON.stringify(rows));
  await h.press('#ar-cardclose');
  await h.go('Hercules'); await h.press('#ar-cardclose'); await h.frames();
  const spot = await p.evaluate(() => { const z = ARView.probe; return z.sky.on.lines ? [z.cx + 24, z.cy - 40] : null; });
  await p.mouse.click(spot[0], spot[1]); await h.frames();
  const got = (await h.probe()).sky.sel;
  chk('a press on the sky between the stars of Hercules says a thing of that part of the sky', !!got && (got.key === 'c:Her' || (await h.rows()).In === 'Hercules'), JSON.stringify(got));
  await p.keyboard.press('Escape');

  /* the zoom */
  await h.go('Jupiter');
  if (!(await h.visible('#ar-cardzoom'))) { await p.keyboard.press('Escape'); await h.go('Saturn'); }
  const who = await h.text('#ar-cardname');
  await h.press('#ar-cardzoom'); await h.settle(); await h.frames();
  q = await h.probe();
  chk('Zoom in brings ' + who + ' up until it has a disc, and the view says how far it is zoomed', q.zoom > 100 && /zoom ×/.test(await h.text('#ar-view')), 'zoom ' + q.zoom.toFixed(0) + ', ' + (await h.text('#ar-view')));
  await h.shot('zoom');
  chk('...with the fainter stars fetched for it', q.sky.faint > 10000, q.sky.faint + ' stars');
  await h.press('#ar-cardzoom'); await h.settle();
  chk('Zoom out goes back to the whole sky', near((await h.probe()).zoom, 1, 0.01));
  await h.press('#ar-cardzoom'); await h.settle(); await h.press('#ar-cardclose'); await h.settle();
  chk('Close on the card of a thing close up does too, since the way back goes with it', near((await h.probe()).zoom, 1, 0.01), 'zoom ' + (await h.probe()).zoom.toFixed(1));
  await h.go(who); await h.press('#ar-cardzoom'); await h.settle();
  for (let i = 0; i < 6 && !/below the horizon/.test((await h.rows()).Now); i++) { await h.press('#ar-time'); for (let j = 0; j < 3; j++) await h.press('[data-step="60"]'); await h.press('#ar-time'); await p.waitForTimeout(300); }
  chk('close up on a thing until it has set, the way back out is still there', /below the horizon/.test((await h.rows()).Now) && await h.visible('#ar-cardzoom') && (await h.text('#ar-cardzoom')) === 'Zoom out', JSON.stringify((await h.rows()).Now));
  await h.press('#ar-cardzoom'); await h.settle();
  await p.keyboard.press('Escape'); await h.press('#ar-live'); await h.go('Vega'); await h.press('#ar-cardclose');
  await p.mouse.move(600, 300); await p.mouse.wheel(0, -600); await h.frames(8);
  const wheeled = await h.probe();
  chk('the wheel narrows the lens', wheeled.fov < q.fov || wheeled.zoom > 1, 'lens ' + wheeled.fov.toFixed(0) + '°, zoom ' + wheeled.zoom.toFixed(2));
  await p.mouse.wheel(0, 900); await h.frames(8);

  /* the time */
  await h.press('#ar-time');
  const clock = () => p.evaluate(() => document.getElementById('ar-clock').textContent);
  const c0 = await clock();
  await h.press('[data-step="1440"]'); await h.frames();
  const c1 = await clock();
  chk('A day on: the clock is no longer live, and "Go live" is offered', c0 !== c1 && await h.visible('#ar-live'), c0 + ' to ' + c1);
  chk('...and the panel says how far ahead that is', / ahead$/.test(await h.text('#ar-timesaid')), await h.text('#ar-timesaid'));
  await h.press('#ar-speed'); chk('Speed goes from real time to a minute a second', (await h.text('#ar-speed')) === 'Speed 60×');
  await h.press('#ar-speed'); await h.press('#ar-speed'); chk('...to ten minutes a second, and back', (await h.text('#ar-speed')) === 'Speed 1×');
  await p.evaluate(() => { const s = document.getElementById('ar-timeslide'); s.value = '-300'; s.dispatchEvent(new Event('input', { bubbles: true })); }); await h.frames();
  const s0 = await h.text('#ar-timesaid');
  await p.focus('#ar-timeslide'); await p.keyboard.press('ArrowRight'); await h.frames();
  chk('the slider moves the time, by hand and from the keyboard', (await h.text('#ar-timesaid')) !== s0, s0 + ' to ' + (await h.text('#ar-timesaid')));
  await h.press('#ar-live'); await h.frames(20);
  chk('Go live brings it back', /now$/.test(await h.text('#ar-timesaid')), await h.text('#ar-timesaid'));
  for (let i = 0; i < 3; i++) await h.press('[data-step="1440"]');
  await h.press('#ar-live'); await h.frames(20);
  await p.focus('#ar-timeslide'); for (let i = 0; i < 5; i++) await p.keyboard.press('ArrowRight'); await h.frames();
  chk('three days on, live again, and a touch of the slider: minutes from now, not days', / \d+ (s|min) ahead$/.test(await h.text('#ar-timesaid')), await h.text('#ar-timesaid'));
  await h.press('#ar-live'); await h.frames(20);
  await h.press('#ar-time');

  /* the layers and the red screen, and what is kept of them */
  await h.press('#ar-layers');
  const off = async k => { await h.press('[data-layer="' + k + '"]'); await h.frames(6); return h.probe(); };
  q = await off('stars'); chk('Stars off: none is drawn', q.sky.draw.stars === 0);
  q = await off('lines'); chk('Constellations off: none is drawn', q.sky.draw.figures === 0);
  chk('...and the two choices are kept, and nothing else', (await h.keys())['gt.arsky'] === '{"stars":false,"lines":false}', (await h.keys())['gt.arsky']);
  await off('stars'); q = await off('lines');
  chk('both on again: the sky is back, and nothing is kept', q.sky.draw.stars > 100 && q.sky.draw.figures > 2 && !('gt.arsky' in await h.keys()));
  await h.press('#ar-layers');
  await h.press('#ar-night'); await h.frames();
  const red = await p.evaluate(() => { const r = document.getElementById('ar-red'), c = getComputedStyle(r), b = r.getBoundingClientRect(); return { shown: !r.hidden, blend: c.mixBlendMode, over: b.width >= innerWidth && b.height >= innerHeight, through: c.pointerEvents }; });
  chk('Night turns the whole screen red, and lets every press through', red.shown && red.blend === 'multiply' && red.over && red.through === 'none', JSON.stringify(red));
  await h.shot('night');
  await h.find('mars'); await h.frames(8);
  const look = await h.red({ x: 12, y: 12, width: 380, height: 160 });
  chk('...the search with the rest: nothing on it but red', look.red > 200 && look.other < 60, JSON.stringify(look));
  await h.shot('night-find');
  const dim = await p.evaluate(() => [...document.querySelectorAll('#arview .ar-top *, #ar-findbox *, #ar-rail .btn, .ar-dl *, .ar-actions .btn')].filter(e => e.offsetWidth && e.textContent.trim() && ![...e.children].some(c => c.textContent.trim()))
    .map(e => [e.id || e.className || e.tagName, getComputedStyle(e).color.match(/\d+/g).map(Number)]).filter(([, c]) => c[0] < 250 && c[0] + c[1] + c[2] > 200 && !(c[0] > 225)).map(x => x.join(' ')));
  chk('...and nothing is written in a colour the red glass would put out', !dim.length, dim.slice(0, 5).join('; '));
  await h.press('#ar-findclose');
  chk('Close on the search leaves the keyboard on the button that opened it', (await h.focus()) === 'ar-find', await h.focus());
  await h.press('#ar-time'); await h.press('#ar-speed'); await h.press('#ar-time');
  await h.find(''); await p.waitForFunction(() => document.querySelectorAll('#ar-findlist .ar-item').length > 3);
  await p.evaluate(() => { const b = [...document.querySelectorAll('#ar-findlist .ar-item')]; window.__row = b.find(x => /Vega/.test(x.textContent)) || b[b.length - 1]; window.__row.focus(); });
  await p.waitForTimeout(2600);
  chk('the list keeps its rows under the reader while it is brought up to date: the one with the keyboard is the one it was', await p.evaluate(() => document.activeElement === window.__row && window.__row.isConnected), await h.focus());
  await p.keyboard.press('Escape'); await h.frames(); await h.press('#ar-live');
  await h.find('iss'); await p.press('#ar-q', 'Enter'); await h.frames();
  chk('"iss" and Return is the space station, and not a star with those letters in it', /^ISS \(ZARYA\)/.test(await h.text('#ar-cardname')), await h.text('#ar-cardname'));
  await p.keyboard.press('Escape'); await h.frames();
  await p.keyboard.press('Escape'); await p.waitForFunction(() => !ARView.isOpen);
  chk('Escape with nothing open closes the view', true);
  await h.start(); await h.frames();
  chk('opened again it is red still, and the page beside it is not', await p.evaluate(() => document.getElementById('arview').hasAttribute('data-night') && !document.documentElement.hasAttribute('data-night')));
  await h.press('#ar-night');
  chk('...and it is put back', !('gt.arsky' in await h.keys()));
  chk('no page error', !h.errs.length, h.errs.slice(0, 3).join(' | '));
  await h.cx.close();
}

async function partB(br, srv) {
  console.log('\nB. The bright satellites');
  const h = await open(br, srv, { phone: true }), p = h.page;
  chk('the page alone does not ask CelesTrak for the group', !h.asked.some(isGroup));
  await h.start(330, 45);
  await p.waitForFunction(() => ARView.probe.sky.sats.state === 'in');
  let q = await h.probe();
  chk('a dark sky asks for it once, and has all of it', h.asked.filter(isGroup).length === 1 && q.sky.sats.n >= 140, q.sky.sats.n + ' of ' + GROUP.length);
  await h.press('#ar-find');
  await p.waitForFunction(() => ARView.probe.sky.passes.done, null, { timeout: 60000 });
  await p.waitForTimeout(400);
  const items = await p.evaluate(() => [...document.querySelectorAll('#ar-findlist .ar-item')].map(b => [b.children[0].textContent, b.children[1].textContent]));
  const passes_ = items.filter(i => /^\d\d:\d\d( tomorrow)?  /.test(i[0]));
  chk('Find lists the passes of the night, each with its time, brightness, height and way', passes_.length >= 5 && passes_.every(i => /^magnitude .* · up to \d+° · [NSEW]+ to [NSEW]+ · /.test(i[1])), passes_.length + ': ' + passes_.slice(0, 2).map(i => i.join(' ')).join(' | '));
  await h.shot('passes');
  /* one that starts later than now, so that there is somewhere to go to */
  const k = passes_.findIndex(i => { const [a, b] = i[0].split(':').map(x => parseInt(x, 10)); return a * 60 + b > 19 * 60 + 20 || a < 12; });
  await h.press('#ar-findlist .ar-item', items.indexOf(passes_[k])); await h.frames(8);
  let rows = await h.rows();
  chk('a pass opens its satellite\'s card, with the pass on it', !!rows.Pass && rows.Pass.startsWith(passes_[k][0].slice(0, 5)), JSON.stringify(rows));
  await h.press('#ar-cardwhen'); await p.waitForTimeout(9000);
  rows = await h.rows(); q = await h.probe();
  const m = /^(\d+)° up · (\d+)° [NSEW]+ · ([\d,]+) km/.exec(rows.Now || '');
  chk('"Go to its start" moves the clock there: seconds later it is up, and in sunlight', !!m && /^in sunlight/.test(rows.Light || ''), JSON.stringify(rows));
  if (m) {
    await h.aim(+m[2], +m[1] + 3); await h.settle();
    rows = await h.rows(); q = await h.probe();
    const n = /^(\d+)° up · (\d+)°/.exec(rows.Now), at = await p.evaluate(([az, el]) => ARView.project(az, el), [+n[2], +n[1]]);
    /* what the card says is to a degree, 8 pixels here */
    chk('with the phone turned there it is drawn where its card says it is', q.sky.draw.sel && q.sky.draw.sel.on && near(q.sky.draw.sel.x, at.x, 14) && near(q.sky.draw.sel.y, at.y, 14), JSON.stringify(q.sky.draw.sel) + ' and ' + JSON.stringify([at.x, at.y].map(Math.round)));
    await h.shot('pass');
  }
  const own = () => h.asked.filter(u => /[?&](CATNR|INTDES|NAME)=/.test(u)).length;
  await h.press('#ar-cardclose'); await h.find('hubble'); await p.press('#ar-q', 'Enter'); await h.frames();
  const name = await h.text('#ar-cardname'), before = await p.evaluate(() => document.getElementById('ar-clock').textContent), had = own();
  chk('"hubble" finds it by the name people call it', name === 'HST', name);
  await h.press('#ar-cardtrack');
  await p.waitForFunction(n => __gt.D.entry.name === n, name, { timeout: 8000 }).catch(() => {});
  const after = await p.evaluate(() => [__gt.D.entry.name, document.getElementById('ar-clock').textContent]);
  chk('"Track it" puts it on screen in the console, at the time the sky was at', after[0] === name && before.slice(0, 5) === after[1].slice(0, 5), before + ' to ' + after.join(', '));
  const set = await p.evaluate(() => { const e = __gt.D.entry; return (e.l1 || '').slice(18, 32); });
  chk('...with the set the sky was drawn from, which is newer than the catalogue\'s, and nobody asked for another', Math.abs(+set.slice(2) - ((Date.parse(HST.EPOCH.slice(0, 23) + 'Z') - Date.UTC(2026, 0, 1)) / 86400000 + 1)) < 0.001 && own() === had, set + ', ' + (own() - had) + ' asked');
  await h.press('#ar-cardclose'); await h.find('stranger'); await p.press('#ar-q', 'Enter'); await h.frames();
  chk('an object of the group that no catalogue has is found by its name', (await h.text('#ar-cardname')) === 'STRANGER ROCKET BODY');
  await h.press('#ar-cardtrack'); await p.waitForFunction(n => +__gt.D.entry.satnum === n, STRANGER, { timeout: 8000 }).catch(() => {});
  chk('...and tracked with the set that is here: nobody is asked for it', (await p.evaluate(() => +__gt.D.entry.satnum)) === STRANGER && own() === had, (own() - had) + ' asked');
  chk('one request for the group in all that, and for no other group', h.asked.filter(isGroup).length === 1 && !h.asked.some(u => /GROUP=(?!visual)/.test(u)), h.asked.filter(u => /celestrak/.test(u)).length + ' to CelesTrak');
  await h.press('#ar-cardclose'); await h.press('#ar-close'); await p.waitForFunction(() => !ARView.isOpen); await p.waitForTimeout(400);
  const named = await p.evaluate(() => [new URLSearchParams(location.search).get('sat'), location.search, history.state && history.state.ar]);
  chk('the view closed, the address names the spacecraft tracked from it and not the one before', /61999/.test(named[1]) && !named[2], JSON.stringify(named));
  await h.start(330, 45); await h.find('hubble'); await p.press('#ar-q', 'Enter'); await h.frames(); await h.press('#ar-cardtrack');
  await p.waitForFunction(() => __gt.D.entry.name === 'HST', null, { timeout: 8000 }).catch(() => {});
  await p.goBack(); await p.waitForFunction(() => !ARView.isOpen); await p.waitForTimeout(400);
  chk('...and so by Back', /20580/.test(await p.evaluate(() => location.search)), await p.evaluate(() => location.search));
  await h.start(330, 45); await p.waitForTimeout(600);
  const once = h.asked.filter(isGroup).length;
  await p.evaluate(() => window.__later(3 * 3600000 + 60000)); await p.waitForTimeout(1500);
  chk('the group is asked for again once what is here is three hours old, and not before', once === 1 && h.asked.filter(isGroup).length === 2, once + ', then ' + h.asked.filter(isGroup).length);
  chk('no page error', !h.errs.length, h.errs.slice(0, 3).join(' | '));
  await h.cx.close();

  const r = await open(br, srv, { phone: true, sky: 'refuse' });
  await r.start(330, 45);
  await r.page.waitForFunction(() => ARView.probe.sky.sats.state === 'none');
  await r.press('#ar-find'); await r.frames();
  chk('a CelesTrak that refuses: the list says the other satellites are not drawn, and has the planets and the stars', /CelesTrak did not answer/.test(await r.text('#ar-findlist')) && /Up now/.test(await r.text('#ar-findlist')));
  await r.press('#ar-findclose'); await r.press('#ar-close'); await r.page.waitForFunction(() => !ARView.isOpen);
  await r.start(330, 45); await r.press('#ar-find'); await r.page.waitForTimeout(500);
  const twice = r.asked.filter(isGroup).length;
  await r.page.evaluate(() => window.__later(11 * 60000)); await r.page.waitForTimeout(1500);
  chk('...and it is not asked again by opening the view again, but is after ten minutes', twice === 1 && r.asked.filter(isGroup).length === 2, twice + ', then ' + r.asked.filter(isGroup).length);
  chk('no page error', !r.errs.length, r.errs.slice(0, 3).join(' | '));
  await r.cx.close();

  /* the console's own spacecraft is where the console draws it, however old its set, and its card says what that is worth */
  const e = await open(br, srv, { sky: 'refuse', at: EVENING + 40 * 86400000 });
  await e.start();
  await e.find((await e.page.evaluate(() => __gt.D.entry.name))); await e.page.press('#ar-q', 'Enter'); await e.frames();
  const old = await e.rows();
  chk('forty days after its element set the spacecraft on screen still has a place on its card, and a word on how sure it is', /° (up|below the horizon)/.test(old.Now || '') && /too long from this time to be sure/.test(old.Orbit || ''), JSON.stringify(old));
  await e.cx.close();

  /* ?tle=embedded: the bright ones the snapshot has, and nobody outside asked for anything */
  const s = await open(br, srv, { q: '?tle=embedded' });
  await s.start();
  await s.press('#ar-find'); await s.page.waitForFunction(() => ARView.probe.sky.passes.done, null, { timeout: 60000 }); await s.page.waitForTimeout(400);
  const n = (await s.probe()).sky.sats.n, listed = await s.text('#ar-findlist');
  chk('under ?tle=embedded the snapshot\'s bright satellites are drawn and their passes listed, and nobody is asked for them', n > 5 && /magnitude .* · up to \d+°/.test(listed) && !s.asked.some(u => /celestrak/i.test(u)), n + ' of them, ' + s.asked.length + ' asked outside');
  await s.cx.close();
}

async function partC(br, srv) {
  console.log('\nC. A phone with a live camera');
  const d = await open(br, srv, { phone: true, camera: true, at: NOON });
  await d.start(190, 40);
  await d.page.waitForFunction(() => ARView.probe.camera === 'live');
  await d.settle();
  let q = await d.probe();
  chk('by day the camera\'s picture has nothing of the sky over it, and nobody is asked for a satellite', q.sky.draw.stars === 0 && q.sky.draw.figures === 0 && q.sky.draw.sats === 0 && !d.asked.some(isGroup), JSON.stringify(q.sky.draw));
  await d.cx.close();

  const h = await open(br, srv, { phone: true, camera: true }), p = h.page;
  await h.start(40, 45);
  await p.waitForFunction(() => ARView.probe.camera === 'live');
  await h.settle();
  q = await h.probe();
  chk('by night the stars and the figures lie over the camera\'s picture, which is still the camera\'s', q.sky.draw.stars > 50 && q.picture === true && await p.evaluate(() => { const v = document.querySelector('#arview video'); return v && getComputedStyle(v).visibility !== 'hidden' && v.videoWidth > 0; }), q.sky.draw.stars + ' stars');
  await h.press('#ar-cam'); await h.frames();
  q = await h.probe();
  chk('Camera puts the drawn sky in its place', q.picture === false && await p.getAttribute('#ar-cam', 'aria-pressed') === 'false');
  await h.shot('drawn');
  /* two fingers opened over the drawn sky: it is zoomed, and the camera's lens is not touched */
  const lens = (await h.probe()).fov;
  await p.evaluate(async () => { const c = document.getElementById('ar-sky'), ev = (t, id, x) => c.dispatchEvent(new PointerEvent(t, { pointerId: id, pointerType: 'touch', clientX: x, clientY: 400, bubbles: true }));
    ev('pointerdown', 11, 170); ev('pointerdown', 12, 220); for (let i = 1; i <= 10; i++) { ev('pointermove', 11, 170 - 10 * i); ev('pointermove', 12, 220 + 10 * i); await new Promise(requestAnimationFrame); } ev('pointerup', 11, 70); ev('pointerup', 12, 320); });
  await h.frames(6);
  q = await h.probe();
  chk('a pinch over the drawn sky zooms it, and leaves the lens the camera\'s picture is matched by', q.zoom > 3 && q.fov === lens && !('gt.arlens' in await h.keys()), 'zoom ' + q.zoom.toFixed(1) + ', lens ' + q.fov + '°');
  await h.press('#ar-cam'); await h.frames();
  chk('...and the camera back, unzoomed', (await h.probe()).picture === true && (await h.probe()).zoom === 1);

  /* Lining up: the compass is seven degrees out, so the phone that says 340 is looking at 347. The star is held on the cross and Set pressed. */
  await h.find('Vega'); await p.press('#ar-q', 'Enter'); await h.frames();
  const m = /^(\d+)° up · (\d+)°/.exec((await h.rows()).Now);
  chk('Vega is up, and can be lined up on', !!m && (await h.text('#ar-cardgo')) === 'Line up on it', JSON.stringify(await h.rows()));
  const where = await p.evaluate(() => { const s = ARView.probe; return s.trim; });
  await h.press('#ar-cardgo'); await h.frames();
  chk('it asks for the real Vega on the cross, and says Set and Cancel', /^Hold the real Vega on the cross/.test(await h.text('#ar-cardnote')) && (await h.text('#ar-cardgo')) === 'Set' && (await h.text('#ar-cardclose')) === 'Cancel');
  await h.aim(+m[2] - 7, +m[1]); await h.settle(); await h.shot('lineup');
  await h.press('#ar-cardgo'); await h.settle();
  q = await h.probe();
  chk('Set turns the sky by what the compass was out, and the star is on the cross', near(wrap(q.trim - where), 7, 1.2) && near(q.sky.draw.sel.x, q.cx, 2), 'turned ' + wrap(q.trim - where).toFixed(1) + '°, the star ' + (q.sky.draw.sel.x - q.cx).toFixed(1) + ' px off');
  chk('...and it says so', /^Lined up on Vega by turning the sky \+\d\.\d°\./.test(await h.text('#ar-cardnote')), await h.text('#ar-cardnote'));
  await h.press('#ar-cardclose');
  chk('no page error', !h.errs.length, h.errs.slice(0, 3).join(' | '));

  /* close up on a phone the view is held on the thing, whatever the hand does, and a drag lets it go */
  await h.press('#ar-cam');
  await h.find('Moon'); await p.press('#ar-q', 'Enter'); await h.frames();
  let far = await h.visible('#ar-cardzoom');
  if (!far) { await h.press('#ar-cardclose'); await h.find('Venus'); await p.press('#ar-q', 'Enter'); await h.frames(); far = await h.visible('#ar-cardzoom'); }
  if (far) {
    await h.press('#ar-cardzoom'); await h.settle(); await h.frames();
    const z = await h.probe();
    await p.evaluate(() => { window.__pose = [200, 20]; }); await h.settle();
    const z2 = await h.probe();
    chk('Zoom in on a phone holds the view on it, though the hand moves', !!z.held && z.zoom > 5 && near(z2.sky.draw.sel.x, z2.cx, 2) && near(z2.sky.draw.sel.y, z2.cy, 2), 'zoom ' + z.zoom.toFixed(0));
    chk('...with the radar out of its way', !(await h.visible('#ar-radar')));
    await h.shot('held');
    await h.press('#ar-cardzoom'); await h.settle();
    chk('Zoom out gives the view back to the hand', (await h.probe()).held === null);
  } else chk('something to zoom in on is up', false);
  await h.cx.close();

  /* the Moon close up with its picture refused: it is a plain disc, and the picture is not asked for at every frame */
  const m2 = await open(br, srv, { deny: u => /moon[^/]*\.(jpe?g|webp|png)$/i.test(u.pathname) }), k = m2.page;
  let tries = 0; k.on('requestfailed', r => { if (/moon[^/]*\.(jpe?g|webp|png)$/i.test(r.url())) tries++; });
  await m2.start(); await m2.go('Moon'); if (await m2.visible('#ar-cardwhen')) await m2.press('#ar-cardwhen'); await k.waitForTimeout(400);
  await m2.press('#ar-cardzoom'); await k.waitForTimeout(2500);
  q = await m2.probe();
  chk('a picture of the Moon that does not come is asked for once, not at every frame, and the Moon is drawn without it', tries === 1 && q.sky.face === false && q.sky.draw.moon && q.sky.draw.moon.r > 15, tries + ' asked, ' + JSON.stringify(q.sky.draw.moon));
  await m2.cx.close();

  /* red kept from another visit, a phone that says no to its sensors at first, and yes when asked again */
  const n2 = await open(br, srv, { phone: true, camera: true, keep: { 'gt.arsky': '{"night":true}' } }), g = n2.page;
  await n2.start(330, 45); await n2.press('#ar-close'); await g.waitForFunction(() => !ARView.isOpen);
  await g.evaluate(() => { let n = 0; DeviceOrientationEvent.requestPermission = async () => (n++ ? 'granted' : 'denied'); });
  await n2.press('#arbtn'); await g.waitForFunction(() => ARView.state === 'failed');
  await n2.press('#ar-retry'); await g.waitForFunction(() => ARView.state === 'running'); await n2.frames(6);
  const lit = await g.evaluate(() => [document.getElementById('ar-night').getAttribute('aria-pressed'), document.getElementById('arview').hasAttribute('data-night'), !document.getElementById('ar-red').hidden]);
  chk('a view that failed and was tried again is as red as its Night button says', lit[0] === 'true' && lit[1] && lit[2], JSON.stringify(lit));
  chk('no page error', !n2.errs.length, n2.errs.slice(0, 3).join(' | '));
  await n2.cx.close();
}

const SIZES = [[320, 568], [360, 640], [390, 844], [430, 932], [844, 390], [667, 375], [768, 1024], [1190, 695]];
async function partD(br, srv) {
  console.log('\nD. The buttons and the panels at eight sizes');
  const Axe = (() => { const m = require('@axe-core/playwright'); return m.default || m; })();
  const small = [], hidden = [], over = [], wide = [], sorts = new Map(), text = [];
  for (const [w, ht] of SIZES) {
    const phone = w < 1000, h = await open(br, srv, { phone, size: { width: w, height: ht } }), p = h.page, tag = w + 'x' + ht;
    await h.start(330, 45); await h.settle();
    const look = async what => {
      const r = await p.evaluate(() => {
        const root = document.getElementById('arview'), out = { small: [], hidden: [], over: [], wide: root.scrollWidth > innerWidth || document.documentElement.scrollWidth > innerWidth, text: [] };
        const name = b => b.id || b.dataset.step || b.dataset.layer || b.className;
        const mine = '#ar-rail .btn, #ar-findbox input, #ar-findbox .btn, #ar-card .btn, #ar-timebox .btn, #ar-timebox input, #ar-layerbox .btn';
        const box = b => b.getBoundingClientRect(), vis = b => b.offsetWidth > 0 && getComputedStyle(b).visibility !== 'hidden';
        const all = [...root.querySelectorAll('.btn, input')].filter(vis);
        for (const b of all) {
          const r = box(b), own = b.matches(mine);
          if (own && (r.width < 40 || r.height < (b.type === 'range' ? 24 : 40))) out.small.push(name(b) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height));
          /* the search covers the view while it is open, and only its own have to be reached */
          if (!document.getElementById('ar-findbox').hidden && !b.closest('#ar-findbox')) continue;
          const e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
          if (!(e && (e === b || b.contains(e)))) out.hidden.push(name(b));
        }
        const rail = document.getElementById('ar-rail');
        if (vis(rail) && document.getElementById('ar-findbox').hidden) for (const s of ['.ar-top', '.ar-read', '#ar-radar', '#ar-status', '.ar-tools']) {
          const e = root.querySelector(s); if (!e || !vis(e)) continue;
          const a = box(rail), b = box(e); if (a.x < b.right - 1 && a.right > b.x + 1 && a.y < b.bottom - 1 && a.bottom > b.y + 1) out.over.push(s);
        }
        for (const e of root.querySelectorAll('.ar-card *, .ar-timebox *, .ar-layerbox *, .ar-findbox *, .ar-rail *')) if (vis(e) && e.childElementCount === 0 && e.textContent.trim() && parseFloat(getComputedStyle(e).fontSize) < 11) out.text.push(name(e));
        return out;
      });
      const say = (a, l) => { if (l.length) a.push(tag + ' ' + what + ': ' + [...new Set(l)].join(', ')); };
      say(small, r.small); say(hidden, r.hidden); say(over, r.over); say(text, r.text); if (r.wide) wide.push(tag + ' ' + what);
      if (w === 390 || w === 1190) {
        const a = await new Axe({ page: p }).include('#arview').analyze();
        for (const v of a.violations) sorts.set(v.id, (sorts.get(v.id) || []).concat(tag + ' ' + what + ' ' + v.nodes.slice(0, 2).map(n => n.target.join(' ')).join(' | ')));
      }
      await h.shot(tag + '-' + what);
    };
    await look('plain');
    if (await h.visible('#ar-rail')) {
      await h.press('#ar-time'); await h.frames(); await look('time'); await h.press('#ar-time');
      await h.press('#ar-layers'); await h.frames(); await look('layers'); await h.press('#ar-layers');
      await h.find('Saturn'); await look('find'); await p.press('#ar-q', 'Enter'); await h.frames(); await look('card'); await h.press('#ar-cardclose');
    } else hidden.push(tag + ': no buttons at all');
    await h.cx.close();
  }
  chk('no sideways scroll at any of them', !wide.length, wide.join('; '));
  chk('every new button and field is 40 px each way (the slider 24)', !small.length, small.join('; '));
  chk('every button and field of the view can be reached at its middle, whichever panel is open', !hidden.length, hidden.join('; '));
  chk('the rail lies over none of the view\'s own: the top bar, the readout, the radar, the status line, the tools', !over.length, over.join('; '));
  chk('no text under 11 px', !text.length, text.join('; '));
  chk('axe finds nothing in the view, with each panel open, on a phone and on a desktop', !sorts.size, [...sorts].map(([k, v]) => k + ': ' + v.slice(0, 3).join('; ')).join(' || '));
}

(async () => {
  const srv = await H.serve();
  const br = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
  try {
    for (const [k, f] of [['A', partA], ['B', partB], ['C', partC], ['D', partD]]) if (ONLY.includes(k)) {
      try { await f(br, srv); } catch (e) { chk('part ' + k + ' ran to its end', false, String(e && e.stack || e).split('\n').slice(0, 4).join(' ')); }
    }
  } finally { await br.close(); srv.close(); }
  console.log('\n' + (fails ? fails + ' FAILED, ' : 'ALL CHECKS PASS, ') + passes + ' passed');
  process.exit(fails ? 1 : 0);
})();
