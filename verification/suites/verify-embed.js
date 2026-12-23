/* The embed (embed.html, CHANGES-FROM-LEGACY.md, L102, L104, L105) as another site's reader meets it.
 *
 * The unit tests hold the address (tests/lib/embed-link.test.ts) and the bundle; this drives the page. A host page is served from
 * `localhost`, the build from `127.0.0.1`, so the frame is cross-origin and cross-site, as it is on somebody's blog, and the host holds
 * nothing but the <iframe> code the console's builder writes, with text above and below it so that it can scroll. Nothing in the frame is
 * reached by a test surface: what is checked is what the reader sees and presses.
 *
 *   1. The builder: opened from the console's Embed button, its code is one <iframe> on the console's own origin, with a title; choices
 *      made in it reach the code. That code, pasted into the host as it was copied, is what groups 2, 3 and 6 look at.
 *   2. The globe in the host: a picture is drawn, with the name, the clock, the key and the link to the whole console; no script error;
 *      nothing asked of any host but the page's own and the two element-set sources.
 *   3. The map in the host: a picture, its key and clock, and the globe's scene never fetched.
 *   4. Each word of the address: what `ui=` shows and offers, each word alone; the theme, the speed, the place and its zone, the trail,
 *      the layers, the camera, how the model flies, the other spacecraft.
 *   5. The zoom: + and - change the picture and the wheel does not (it scrolls the host's page); with the view offered the wheel is the
 *      globe's and the host's page stays.
 *   6. Nothing is stored: the frame's real localStorage, sessionStorage, IndexedDB and cookies are empty after a visit that pressed
 *      things; and on the console's own origin (the builder's preview) what the reader saved is neither read nor written over.
 *   7. Small frames: at nine sizes, five looks (one under a finger), nothing scrolls sideways, every control shown is inside the frame, takes
 *      its own press and overlaps no other, and no line of text over the picture runs into another or under a control; the picture, full screen, zoom, Layers, the tabs and the link are there at every size, and the
 *      rest where there is room; and the console's note about a lighter surface is never over the picture.
 *
 *   node verification/suites/verify-embed.js          (GT_DIST=<folder>: another build; it needs the embed's, npm run build:site)
 */
if (!process.env.GT_TARGET) process.env.GT_TARGET = 'new';
const http = require('http');
const fs = require('fs');
const path = require('path');
const H = require('../lib/harness');
const { chromium } = H.playwright({ testFlag: false });

let fails = 0, passes = 0;
const chk = (name, ok, detail) => {
  if (ok) passes++; else fails++;
  console.log((ok ? '  PASS  ' : '  FAIL  ') + name + (detail ? '   ' + detail : ''));
};
const ELEMENT_SETS = /(^|\.)(celestrak\.org|ivanstanojevic\.me)$/;

/* ---- the host: another site, whose page is whatever code it was given ---------------------------------------------------------------- */
function hostServer() {
  const pages = new Map();
  let n = 0;
  return new Promise(resolve => {
    const srv = http.createServer((req, res) => {
      const body = pages.get(req.url);
      res.writeHead(body ? 200 : 404, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(body || '');
    });
    srv.listen(0, 'localhost', () => {
      srv.unref();
      const origin = 'http://localhost:' + srv.address().port;
      resolve({
        origin,
        page(code) {
          const p = '/post-' + (++n);
          pages.set(p, '<!doctype html><html lang="en"><meta charset="utf-8"><link rel="icon" href="data:,"><title>A post</title>'
            + '<body style="margin:0"><p style="height:60px;margin:0">Above.</p>' + code + '<p style="height:3000px;margin:0">Below.</p></body></html>');
          return origin + p;
        }
      });
    });
  });
}
const frameCode = (url, w, h) => '<iframe src="' + url.replace(/&/g, '&amp;') + '" title="t" width="' + w + '" height="' + h
  + '" style="border:0;display:block" allow="fullscreen" allowfullscreen></iframe>';

/* ---- pictures ------------------------------------------------------------------------------------------------------------------------- */
/* The picture's colours, counted, and how much of it differs from another: PNGs decoded by a page of the suite's own. */
let lab;
const pixels = (a, b) => lab.evaluate(async ([x, y]) => {
  const read = async s => {
    const im = await createImageBitmap(await (await fetch('data:image/png;base64,' + s)).blob());
    const c = new OffscreenCanvas(im.width, im.height), g = c.getContext('2d');
    g.drawImage(im, 0, 0);
    return g.getImageData(0, 0, im.width, im.height).data;
  };
  const p = await read(x), q = y ? await read(y) : null, seen = new Set();
  let lit = 0, diff = 0;
  for (let i = 0; i < p.length; i += 4) {
    seen.add((p[i] >> 4) << 8 | (p[i + 1] >> 4) << 4 | p[i + 2] >> 4);
    if (p[i] + p[i + 1] + p[i + 2] > 120) lit++;
    if (q && Math.abs(p[i] - q[i]) + Math.abs(p[i + 1] - q[i + 1]) + Math.abs(p[i + 2] - q[i + 2]) > 30) diff++;
  }
  return { colours: seen.size, lit: lit / (p.length / 4), diff: q ? diff / (p.length / 4) : null };
}, [a.toString('base64'), b ? b.toString('base64') : null]);

(async () => {
  const srv = await H.up();
  if (!fs.existsSync(path.join(srv.root, 'embed.html'))) { console.error('no embed.html in ' + srv.root + ': run npm run build:site first'); process.exit(2); }
  const host = await hostServer();
  const browser = await chromium.launch();
  lab = await (await browser.newContext()).newPage();
  const E = q => srv.url('embed.html?' + q);

  /** A host page with `code` in it: the page, the embed's frame once it has its spacecraft, what it asked for and what went wrong. */
  async function open(code, o = {}) {
    const ctx = await browser.newContext({ viewport: { width: 1000, height: 760 }, ...o.ctx });
    const page = await ctx.newPage(), errs = [], reqs = [];
    page.on('pageerror', e => errs.push(e.message));
    page.on('request', r => reqs.push(r.url()));
    await page.goto(host.page(code), { waitUntil: 'load' });
    const el = await page.waitForSelector('iframe');
    const f = await el.contentFrame();
    await f.waitForSelector('.embed', { timeout: 30000 });
    await f.waitForFunction(() => !document.querySelector('.wait'), null, { timeout: 30000 });
    return { ctx, page, el, f, errs, reqs, close: () => ctx.close() };
  }
  const embed = (q, w = 720, h = 440, o) => open(frameCode(E(q), w, h), o);
  const visible = (f, s) => f.evaluate(x => [...document.querySelectorAll(x)].some(e => e.checkVisibility({ visibilityProperty: true, opacityProperty: false }) && e.getClientRects().length > 0), s);
  const text = (f, s) => f.evaluate(x => { const e = document.querySelector(x); return e ? e.textContent.replace(/\s+/g, ' ').trim() : null; }, s);
  /** the globe drawn: the picture's colours pass a count no empty canvas has, looked at until they do */
  async function drawn(v, sel, least) {
    let p = null, shot = null;
    for (let t = Date.now(); Date.now() - t < 25000; await v.page.waitForTimeout(400)) {
      shot = await v.f.locator(sel).screenshot(); p = await pixels(shot);
      if (p.colours >= least) break;
    }
    return { ...p, shot };
  }
  /** two pictures alike: the globe at rest (the clock turns it too slowly to count) */
  async function still(v, sel) {
    let a = await v.f.locator(sel).screenshot();
    for (let i = 0; i < 25; i++) {
      await v.page.waitForTimeout(350);
      const b = await v.f.locator(sel).screenshot(), d = await pixels(b, a);
      a = b;
      if (d.diff < 0.004) break;
    }
    return a;
  }
  /** run the jobs, a few pages at a time (the globe is drawn by the processor here) */
  async function pool(jobs, n = 3) {
    const q = jobs.slice(), out = [];
    await Promise.all(Array.from({ length: n }, async () => { for (let j = q.shift(); j; j = q.shift()) out.push(await j()); }));
    return out;
  }

  /* ---- 1. the builder ------------------------------------------------------------------------------------------------------------------ */
  console.log('1. The code the builder writes');
  /* the console as its reader left it: a site of their own, the dark theme, the map */
  const SAVED = { 'obs-site': JSON.stringify({ lat: 51.5074, lon: -0.1278, altKm: 0, name: 'London', tz: 0, zone: 'Europe/London' }), 'gt.prefs': JSON.stringify({ theme: 'dark', tab: 'globe' }) };
  const cctx = await browser.newContext({ viewport: { width: 1280, height: 860 } });
  const con = await cctx.newPage(), cerrs = [];
  con.on('pageerror', e => cerrs.push(e.message));
  await con.goto(srv.url('nothing-here'));
  await con.evaluate(s => { for (const k in s) localStorage.setItem(k, s[k]); }, SAVED);
  await con.goto(srv.page, { waitUntil: 'load' });
  await con.waitForSelector('#embedbtn', { timeout: 30000 });
  await con.waitForFunction(() => /\d/.test(document.querySelector('#o3clock')?.textContent || ''), null, { timeout: 30000 });
  await con.waitForTimeout(1500);
  const stored = () => con.evaluate(() => JSON.stringify(Object.entries({ ...localStorage }).sort()));
  const before = await stored();
  await con.click('#embedbtn');
  await con.waitForSelector('#embedcode');
  const codeNow = () => con.evaluate(() => document.getElementById('embedcode').textContent);
  const parse = c => lab.evaluate(s => {
    const d = new DOMParser().parseFromString(s, 'text/html'), all = [...d.body.children], i = all[0];
    return { n: all.length, tag: i && i.tagName, src: i && i.getAttribute('src'), title: i && i.title, loading: i && i.getAttribute('loading'), allow: i && i.getAttribute('allow') };
  }, c);
  const globeCode = await codeNow(), g = await parse(globeCode);
  chk('the code is one <iframe>, on the console\'s own origin, with a title for a screen reader, loaded lazily, full screen allowed',
    g.n === 1 && g.tag === 'IFRAME' && g.src.startsWith(srv.origin + '/embed.html?sat=67683') && /KNACKSAT-2/.test(g.title) && g.loading === 'lazy' && /fullscreen/.test(g.allow), globeCode);
  chk('the builder starts with the reader\'s full screen and zoom (L105)', /[?&]ui=[^&]*full,zoom/.test(g.src), g.src);
  /* the preview: the embed on the console's origin, where the reader's own choices are kept */
  const pv = await (await con.waitForSelector('.embedbld iframe')).contentFrame();
  await pv.waitForFunction(() => document.querySelector('.embed') && !document.querySelector('.wait'), null, { timeout: 30000 });
  await con.check('input[name="eb-tab"][value="map"]');
  await con.check('input[name="eb-theme"][value="dark"]');
  await con.waitForFunction(() => /theme=dark/.test(document.getElementById('embedcode').textContent));
  const mapCode = await codeNow(), m = await parse(mapCode);
  chk('choices made in it reach the code: the map (with the whole window\'s track) and the dark theme',
    /[?&]tab=map(&|$)/.test(m.src) && /[?&]trail=24h(&|$)/.test(m.src) && /[?&]theme=dark(&|$)/.test(m.src), m.src);

  /* ---- 2, 3. the code pasted into another site ------------------------------------------------------------------------------------------ */
  console.log('\n2. The globe, pasted into another site');
  const [G, M] = await Promise.all([open(globeCode), open(mapCode)]);
  const outside = v => [...new Set(v.reqs.map(u => new URL(u)).filter(u => /^https?:$/.test(u.protocol) && u.origin !== srv.origin && u.origin !== host.origin).map(u => u.hostname))];
  {
    const p = await drawn(G, '#globe', 60);
    chk('a globe is drawn', p.colours >= 60 && p.lit > 0.03, p.colours + ' colours, ' + (100 * p.lit).toFixed(1) + ' % of it lit');
    chk('with the spacecraft\'s name and number', await visible(G.f, '.foot .nm') && await text(G.f, '.foot .nm') === 'KNACKSAT-2' && await text(G.f, '.foot .id') === 'NORAD 67683', await text(G.f, '.foot'));
    chk('the clock, in UTC and the observer\'s time, and the key, for the observer on the author\'s screen', await visible(G.f, '#o3clock') && /^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/.test(await text(G.f, '#o3clock'))
      && await visible(G.f, '#o3clocklocal') && await visible(G.f, '#o3key') && await text(G.f, '#lbl-keyview') === 'Visible from London', await text(G.f, '#o3clock') + ' · ' + await text(G.f, '#lbl-keyview'));
    const a = await G.f.evaluate(() => { const x = document.querySelector('.gtc'); return { href: x.href, target: x.target, rel: x.rel }; });
    chk('and a link to the whole console on the same spacecraft, opened in a page of its own, with none of the embed\'s words',
      new URL(a.href).origin === srv.origin && new URL(a.href).pathname === '/' && new URL(a.href).searchParams.get('sat') === '67683' && !new URL(a.href).searchParams.has('ui') && a.target === '_blank' && /noopener/.test(a.rel), a.href);
    chk('no script error, and nothing asked of any host but the page\'s own and the element-set sources', G.errs.length === 0 && outside(G).every(h => ELEMENT_SETS.test(h)), (G.errs[0] || '') + ' ' + outside(G).join(', '));
  }
  console.log('\n3. The map, pasted into another site');
  {
    const p = await drawn(M, '#map', 12);
    chk('a map is drawn', p.colours >= 12, p.colours + ' colours');
    chk('with its clock and its key, in the dark theme', /^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d UTC · /.test(await text(M.f, '#emapclock') || '') && await visible(M.f, '.mkey')
      && await M.f.evaluate(() => document.documentElement.getAttribute('data-theme')) === 'dark', await text(M.f, '#emapclock'));
    const scene = M.reqs.filter(u => /\/(scene|three\.module|realism)-[\w-]{8}\.js/.test(u));
    chk('the globe\'s scene is not fetched for a map alone, and the script has no error', scene.length === 0 && M.errs.length === 0, scene.concat(M.errs).join(' ') || 'none');
  }

  /* group 6's second half, here because the console is still open: then everything drawing behind the checks is closed, since five globes
     on software WebGL make each check after them several times slower */
  console.log('\n6 (first part). On the console\'s own origin nothing of its reader\'s is read or written');
  {
    const own = await cctx.newPage(); await own.goto(E('sat=67683')); await own.waitForFunction(() => document.querySelector('.embed') && !document.querySelector('.wait'), null, { timeout: 30000 });
    const ownKey = await text(own, '#lbl-keyview'), ownTheme = await own.evaluate(() => document.documentElement.getAttribute('data-theme')), conKey = await text(con, '#lbl-keyview');
    await own.waitForTimeout(1500); await own.close();
    chk('on the console\'s own origin what its reader saved is not read: an embed opened there is at Bangkok and light, the console at London and dark',
      ownKey === 'Visible from Bangkok' && ownTheme !== 'dark' && /Visible from London/.test(conKey || '') && await con.evaluate(() => document.documentElement.getAttribute('data-theme')) === 'dark', ownKey + ', ' + ownTheme + ' · the console: ' + conKey);
    const after = await stored();
    chk('and nothing it saved is written over, by that or by the builder\'s preview', after === before && cerrs.length === 0, after === before ? 'unchanged' : before + ' -> ' + after);
  }
  await Promise.all([G.close(), M.close(), cctx.close()]);

  /* ---- 4. the words of the address ------------------------------------------------------------------------------------------------------- */
  console.log('\n4. Each word of the address');
  /* what each word of ui= puts on the page; `shown` is how it is seen, on the globe unless `q` says otherwise */
  const PARTS = {
    name: '.foot .nm', clock: '#o3clock', key: '#o3key', readouts: '.readouts', logos: '#o3sponsor',
    views: '.camseg', layers: '#layerstoggle', tabs: '.tabs', full: '#fullscreen', zoom: '#ezoomin'
  };
  const seen = f => f.evaluate(P => Object.keys(P).filter(k => { const e = document.querySelector(P[k]); return !!e && e.checkVisibility() && e.getClientRects().length > 0; }), PARTS);
  const jobs = [];
  jobs.push(async () => {
    const v = await embed('sat=67683&ui='); await drawn(v, '#globe', 40);
    const s = await seen(v.f);
    chk('ui= alone: the picture and the link to the console, nothing else', s.length === 0 && await visible(v.f, '.gtc'), 'shown: ' + (s.join(', ') || 'none'));
    await v.close();
  });
  jobs.push(async () => {
    const v = await embed('sat=67683'); await drawn(v, '#globe', 40);
    const s = await seen(v.f);
    chk('no ui at all: the name, the clock, the key and the makers\' logos', s.join() === 'name,clock,key,logos', 'shown: ' + s.join(', '));
    await v.close();
  });
  for (const k of Object.keys(PARTS)) jobs.push(async () => {
    const v = await embed('sat=67683&ui=' + k, 860, 520); await v.f.waitForTimeout(600);
    const s = await seen(v.f);
    chk('ui=' + k + ': that and nothing else', s.join() === k && v.errs.length === 0, 'shown: ' + s.join(', ') + (v.errs[0] ? ' · ' + v.errs[0] : ''));
    await v.close();
  });
  jobs.push(async () => {
    /* on the map: the clock counts a quarter of a second a frame at most, and the globe is drawn too slowly here for that */
    const v = await embed('sat=25544&tab=map&ui=clock&speed=600&theme=light', 480, 300); await v.f.waitForSelector('#map', { state: 'visible' }); await v.page.waitForTimeout(800);
    const at = async () => Date.parse((await text(v.f, '#emapclock')).slice(0, 19).replace(' ', 'T') + 'Z');
    const a = await at(), t = Date.now(); await v.page.waitForTimeout(3000);
    const b = await at(), rate = (b - a) / (Date.now() - t);
    chk('speed=600 runs the clock at 600 times real time; theme=light is light', rate > 450 && rate < 750 && await v.f.evaluate(() => document.documentElement.getAttribute('data-theme')) === 'light', rate.toFixed(0) + ' times');
    await v.close();
  });
  jobs.push(async () => {
    const v = await embed('sat=25544&site=48.8566,2.3522&place=Paris&zone=Europe/Paris&ui=key,clock,readouts&layers=earth,pin,footprint&trail=6h', 860, 520); await v.f.waitForTimeout(600);
    const key = await v.f.evaluate(() => [...document.querySelectorAll('#o3key li')].filter(e => e.checkVisibility()).map(e => e.textContent.trim()));
    const z = await text(v.f, '#lbl-tz1');
    chk('site, place and zone: the observer is Paris, on Paris\'s clock', key.includes('Visible from Paris') && /^(CET|CEST|UTC\+[12]|GMT\+[12])/.test(z), z + ' · ' + key.join(' | '));
    chk('layers=earth,pin,footprint and trail=6h: each has its row in the key, and the catalogue has none', key.includes('Ground track') && key.includes('Footprint') && key.includes('Paris\'s range') && !key.some(x => /satellites/i.test(x)), key.join(' | '));
    const r = await v.f.evaluate(() => [...document.querySelectorAll('.readouts dd')].map(e => e.textContent));
    chk('readouts: six figures, none of them empty', r.length === 6 && r.every(x => /\d/.test(x)), r.join(' '));
    await v.close();
  });
  jobs.push(async () => {
    const v = await embed('sat=25544&cam=close&ui=card,zoom&point=sun&face=back&turn=10,-20,30&spin=0,0,3', 900, 620);
    await v.f.waitForSelector('.closecard #flight', { timeout: 30000 });
    const said = await text(v.f, '.closecard');
    chk('cam=close with the card: the close-up\'s card, which says how the address flies the model, and has no "Your model…"',
      await v.f.evaluate(() => document.querySelector('.viewport').classList.contains('closeup')) && /Sun/.test(said) && !(await visible(v.f, '#mymodel')), said.slice(0, 200));
    await v.f.waitForSelector('#spinslot input[type="number"]');   // open as the card comes
    const rates = await v.f.evaluate(() => [...document.querySelectorAll('#spinslot input[type="number"]')].map(e => +e.value));
    chk('and spin=0,0,3 is the rates it turns at', rates.join() === '0,0,3', rates.join(', '));
    await v.close();
  });
  jobs.push(async () => {
    const v = await embed('sat=48274&cam=close', 720, 440); await v.f.waitForSelector('.foot .credit', { timeout: 30000 });
    chk('Tiangong\'s close-up without the card carries its model\'s credit and licence at the foot, and no card', /tianGong.*CC BY 4\.0/.test(await text(v.f, '.foot .credit')) && !(await visible(v.f, '.closecard')), await text(v.f, '.foot .credit'));
    await v.close();
  });
  jobs.push(async () => {
    const v = await embed('sat=25544&cam=onboard&ui=zoom', 720, 440);
    await v.f.waitForFunction(() => document.querySelector('.viewport')?.classList.contains('onboard'), null, { timeout: 30000 });
    chk('cam=onboard: the onboard camera, whose lens is fixed, so no zoom buttons', !(await visible(v.f, '#ezoomin')));
    await v.close();
  });
  jobs.push(async () => {
    const v = await embed('sat=25544&also=48274&also=20580&ui=', 860, 520);
    await v.f.waitForFunction(() => document.querySelectorAll('.o3-also').length >= 2, null, { timeout: 30000 }).catch(() => {});
    const names = await v.f.evaluate(() => [...document.querySelectorAll('.o3-also')].map(e => e.textContent.trim()));
    chk('also=: the two other spacecraft are drawn with it, by name (L104)', names.length === 2 && names.some(n => /HST/.test(n)), names.join(', '));
    const a = await v.f.evaluate(() => { const x = document.querySelector('.gtc'); x.dispatchEvent(new Event('focus')); return x.href; });
    chk('and the link to the console keeps them', new URL(a).searchParams.getAll('also').join() === '48274,20580', a);
    await v.close();
  });
  jobs.push(async () => {
    const v = await embed('sat=25544&ui=tabs', 720, 440); await drawn(v, '#globe', 40);
    await v.f.click('#etab-map'); await v.f.waitForSelector('#map', { state: 'visible' });
    const map = await visible(v.f, '#map') && !(await visible(v.f, '#globe'));
    await v.f.focus('#etab-map'); await v.page.keyboard.press('ArrowLeft');
    await v.f.waitForFunction(() => document.querySelector('#globe').checkVisibility());
    chk('tabs: a press shows the map, and the left arrow goes back to the globe with the focus on its tab', map && await v.f.evaluate(() => document.activeElement.id) === 'etab-globe');
    await v.close();
  });
  jobs.push(async () => {
    const v = await embed('sat=nonsense&tab=what&cam=sideways&ui=name,,bogus&theme=mauve&speed=-3&spin=a,b,c&site=999,999', 720, 440); await v.f.waitForTimeout(600);
    const s = await seen(v.f);
    chk('an address of nonsense opens the default spacecraft and has no script error', s.join() === 'name' && !!(await text(v.f, '.foot .nm')) && v.errs.length === 0, await text(v.f, '.foot .nm') + ' ' + (v.errs[0] || ''));
    await v.close();
  });
  await pool(jobs);

  /* ---- 5. the zoom ----------------------------------------------------------------------------------------------------------------------- */
  console.log('\n5. The zoom, and whose the wheel is');
  await pool([async () => {
    const v = await embed('sat=67683&cam=free&ui=zoom', 640, 400);   // the free camera: the others follow the craft, so their picture moves by itself
    await drawn(v, '#globe', 40);
    const box = await v.el.boundingBox(), mid = [box.x + box.width / 2, box.y + box.height / 2];
    const a = await still(v, '#globe');
    await v.page.mouse.move(mid[0], mid[1]); await v.page.mouse.wheel(0, 240); await v.page.waitForTimeout(700);
    const y = await v.page.evaluate(() => scrollY);
    await v.page.evaluate(() => scrollTo(0, 0));
    const b = await still(v, '#globe'), w = await pixels(b, a);
    chk('without the view, the wheel over the globe scrolls the host\'s page and leaves the globe as it was', y > 100 && w.diff < 0.02, 'scrolled ' + y + ' px, ' + (100 * w.diff).toFixed(2) + ' % of the picture changed');
    for (let i = 0; i < 3; i++) await v.f.click('#ezoomin');
    const c = await still(v, '#globe'), zin = await pixels(c, b);
    for (let i = 0; i < 6; i++) await v.f.click('#ezoomout');
    const d = await still(v, '#globe'), zout = await pixels(d, c);
    chk('+ comes nearer and − goes farther: each changes the picture, and the Earth fills more of it nearer', zin.diff > 0.05 && zout.diff > 0.05 && zin.lit > zout.lit,
      'near ' + (100 * zin.lit).toFixed(1) + ' % lit, far ' + (100 * zout.lit).toFixed(1) + ' %; changed ' + (100 * zin.diff).toFixed(1) + ' and ' + (100 * zout.diff).toFixed(1) + ' %');
    chk('and the host\'s page did not move for them', await v.page.evaluate(() => scrollY) === 0);
    await v.close();
  }, async () => {
    const v = await embed('sat=67683&ui=views', 860, 520); await drawn(v, '#globe', 40);
    const box = await v.el.boundingBox(), a = await still(v, '#globe');
    await v.page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    for (let i = 0; i < 4; i++) await v.page.mouse.wheel(0, 120);
    const b = await still(v, '#globe'), w = await pixels(b, a);
    chk('with the view offered, the wheel is the globe\'s and the host\'s page stays', w.diff > 0.03 && await v.page.evaluate(() => scrollY) === 0, (100 * w.diff).toFixed(1) + ' % of the picture changed');
    await v.close();
  }], 2);

  /* ---- 6. nothing stored ------------------------------------------------------------------------------------------------------------------ */
  console.log('\n6. Nothing is stored');
  {
    /* press what an embed offers, then look in the frame's real storage: the embed put one of its own in memory in place of localStorage,
       and a frame made inside it, on the same origin, still has the browser's */
    const v = await embed('sat=67683&ui=views,layers,tabs,zoom', 860, 520); await drawn(v, '#globe', 40);
    await v.f.click('#ezoomin'); await v.f.click('#layerstoggle'); await v.f.check('#o3cloud'); await v.f.check('#o3site'); await v.f.press('#layerstoggle', 'Escape').catch(() => {});
    await v.f.click('#etab-map'); await v.f.waitForSelector('#map', { state: 'visible' }); await v.page.waitForTimeout(1200);
    const real = f => f.evaluate(async () => {
      const i = document.createElement('iframe'); document.body.append(i);
      const w = i.contentWindow, out = { local: Object.keys(w.localStorage), session: Object.keys(w.sessionStorage), idb: (await indexedDB.databases()).map(d => d.name), cookie: document.cookie };
      let own = []; try { own = Array.from({ length: localStorage.length }, (_, k) => localStorage.key(k)); } catch (e) { /* none */ }
      i.remove(); return { ...out, own, same: w.localStorage === localStorage };
    });
    const r = await real(v.f);
    chk('after a visit that pressed things, the browser holds nothing of it: no localStorage, sessionStorage, IndexedDB or cookie', !r.local.length && !r.session.length && !r.idb.length && !r.cookie, JSON.stringify(r));
    chk('(the control: the page did write, to the storage in memory it gave itself)', r.own.length > 0 && !r.same, r.own.join(', '));
    await v.close();
  }

  /* ---- 7. small frames --------------------------------------------------------------------------------------------------------------------- */
  console.log('\n7. Small frames');
  /* what the smallest frame keeps: the picture, full screen, zoom, Layers, the tabs and the link; the rest goes as there is no room, and is back in a larger one */
  const SIZES = [[200, 150], [280, 210], [320, 180], [320, 480], [375, 300], [480, 270], [640, 360], [820, 200], [820, 460]];
  const looks = [['open', 'sat=67683', '#globe'], ['touch', 'sat=67683&ui=name,clock,key,readouts,views,layers,tabs,full,zoom', '#globe'], ['globe', 'sat=67683&ui=name,clock,key,logos,full,zoom', '#globe'], ['all', 'sat=67683&ui=name,clock,key,readouts,views,layers,tabs,full,zoom', '#globe'], ['map', 'sat=67683&tab=map&trail=24h&ui=name,clock,key,layers,full', '#map']];
  const sweep = looks.map(([label, q, sel]) => async () => {
    const v = await embed(q, 820, 460, label === 'touch' ? { ctx: { hasTouch: true, isMobile: true } } : {}); await v.f.waitForSelector(sel, { state: 'visible' });
    const keep = sel === '#map' ? ['#mapfull', '#maplayers', '.gtc'] : label === 'open' ? ['.gtc'] : label === 'globe' ? ['#fullscreen', '#ezoomin', '#ezoomout', '.gtc'] : ['#fullscreen', '#ezoomin', '#ezoomout', '#layerstoggle', '#etab-map', '.gtc'];
    for (const [w, h] of SIZES) {
      await v.page.evaluate(([W, T]) => { const i = document.querySelector('iframe'); i.width = W; i.height = T; }, [w, h]);
      await v.page.waitForTimeout(450);
      const bad = await v.f.evaluate(([keep, sel]) => {
        const W = innerWidth, T = innerHeight, out = [];
        const d = document.documentElement; if (d.scrollWidth > W || document.body.scrollWidth > W) out.push('scrolls sideways: ' + Math.max(d.scrollWidth, document.body.scrollWidth) + ' in ' + W);
        const say = e => e.id || e.getAttribute('aria-label') || e.textContent.trim().slice(0, 24) || e.className;
        const cs = [...document.querySelectorAll('button, a[href]')].filter(e => e.checkVisibility() && e.getClientRects().length).map(e => ({ e, r: e.getBoundingClientRect() }));
        for (const { e, r } of cs) {
          if (r.left < -0.5 || r.right > W + 0.5 || r.top < -0.5 || r.bottom > T + 0.5) { out.push(say(e) + ' outside the frame'); continue; }
          const at = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
          if (!at || !(e.contains(at) || at.contains(e))) out.push(say(e) + ' covered by ' + (at ? say(at) : 'nothing'));
        }
        for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) {
          const a = cs[i].r, b = cs[j].r, x = Math.min(a.right, b.right) - Math.max(a.left, b.left), y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
          if (x > 1 && y > 1) out.push(say(cs[i].e) + ' over ' + say(cs[j].e));
        }
        /* the words and marks over the picture, clear of the controls and of each other (the labels the scene hangs on its points move, and are not asked) */
        const ts = ['.hud .t1', '.hud .t2', '.o3-key', '.hint-drag', '#o3sponsor', '.mclock', '.mkey'].map(q => [q, document.querySelector(q)]).filter(([, e]) => e && e.checkVisibility() && e.getClientRects().length)
          .map(([q, e]) => { const g = document.createRange(); g.selectNodeContents(e); const r = g.getBoundingClientRect(); return { q, r }; }).filter(t => t.r.width > 0);
        const meet = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
        ts.forEach((t, i) => { for (const u of ts.slice(i + 1)) if (meet(t.r, u.r)) out.push(t.q + ' over ' + u.q); for (const { e, r } of cs) if (meet(t.r, r)) out.push(t.q + ' under ' + say(e)); });
        for (const k of keep) if (!cs.some(c => c.e.matches(k))) out.push(k + ' is not shown');
        const p = document.querySelector(sel).getBoundingClientRect(); if (p.width < 100 || p.height < 50) out.push('the picture is ' + Math.round(p.width) + ' x ' + Math.round(p.height));
        const has = s => [...document.querySelectorAll(s)].some(e => e.checkVisibility() && e.getClientRects().length);
        return { out, n: cs.length, pic: Math.round(p.width) + ' x ' + Math.round(p.height), extra: { readouts: has('.readouts'), views: has('.camseg'), key: has('.mkey'), clock: has('#emapclock'), note: has('#realnote') } };
      }, [keep, sel]);
      if (label === 'all' || label === 'touch') { if (w >= 720 && h >= 400 && !(bad.extra.readouts && bad.extra.views)) bad.out.push('the readouts or the cameras are missing with room for both'); }
      if (label === 'map' && w >= 480 && h >= 300 && !(bad.extra.key && bad.extra.clock)) bad.out.push('the key or the clock is missing with room for both');
      if (bad.extra.note) bad.out.push('the note that suggests a lighter surface is over the picture');
      chk(label + ' at ' + w + ' x ' + h + ': nothing sideways, every control inside, uncovered and apart, and what a small frame keeps is there', bad.out.length === 0 && bad.n > 0, bad.n + ' controls, the picture ' + bad.pic + (Object.keys(bad.extra).filter(k => bad.extra[k]).map(k => ', ' + k).join('')) + (bad.out.length ? ': ' + bad.out.slice(0, 5).join('; ') : ''));
      if (process.env.GT_SHOTS && bad.out.length) await v.el.screenshot({ path: path.join(process.env.GT_SHOTS, 'embed-' + label + '-' + w + 'x' + h + '.png') });
    }
    await v.close();
  });
  await pool(sweep);

  await browser.close();
  console.log('\n' + (fails ? fails + ' CHECK(S) FAILED of ' + (passes + fails) : 'ALL ' + passes + ' CHECKS PASS'));
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
