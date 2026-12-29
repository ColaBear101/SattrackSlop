/*
 * The country borders (CHANGES-FROM-LEGACY.md, L114): the Layers switch "Country borders", on the globe and on the flat map.
 *
 *   - the page opens with them off, having fetched nothing of them, and the scene and the address know nothing of them;
 *   - on, the globe draws them: every pixel that changes is on a border, and the borders facing the eye are drawn, the settled whole and the
 *     disputed in dashes, by this file's own projection of the baked lines; the ones on the far side are not. The 1:110m lines on
 *     "Coastlines", the 1:10m on a photograph; over the realistic clouds, and from the spacecraft's own seat, along the ground and down;
 *   - the same switch is the map's: what changes there is on a border too, the key names them, and the note says whose they are;
 *   - they go into the link, which opens with them on; off puts the scene, the map and the address back as they were;
 *   - a file that does not come is said, under each switch, and is asked for again.
 *
 *   node verification/suites/verify-borders.js            (the rebuilt page only)
 *   node verification/suites/verify-borders.js --shots    also writes verification/screens/borders-*.png to look at
 */
const fs = require('fs');
const path = require('path');
const H = require('../lib/harness');

const SHOTS = process.argv.includes('--shots');
const SCREENS = path.join(__dirname, '..', 'screens');

let fails = 0;
const chk = (name, ok, detail) => { console.log((ok ? '  PASS  ' : '  FAIL  ') + name + (detail ? '   ' + detail : '')); if (!ok) fails++; };

/* The borders as points a quarter of a degree apart or less, read from the baked file by this suite's own hand; or closer than that, and only
   those within so many degrees of a place, for a camera near the ground. */
function points(scale, step = .25, [lon0, lat0, within] = [0, 0, 180]) {
  const D = Math.PI / 180, near = p => Math.sin(p[1] * D) * Math.sin(lat0 * D) + Math.cos(p[1] * D) * Math.cos(lat0 * D) * Math.cos((p[0] - lon0) * D) >= Math.cos(within * D);
  const f = JSON.parse(fs.readFileSync(path.join(H.ROOT, 'data', 'borders-' + scale + '.json'), 'utf8'));
  const out = [];
  for (const [set, dashed] of [[f.b, 0], [f.d, 1]]) for (const l of set) {
    let x = l[0], y = l[1];
    out.push([x / f.q, y / f.q, dashed]);
    for (let i = 2; i < l.length; i += 2) {
      const n = Math.ceil(Math.max(Math.abs(l[i]), Math.abs(l[i + 1])) / (f.q * step));
      for (let k = 1; k <= n; k++) out.push([(x + l[i] * k / n) / f.q, (y + l[i + 1] * k / n) / f.q, dashed]);
      x += l[i]; y += l[i + 1];
    }
  }
  return out.filter(near);
}

/* ---- in the page ---- */
/* The frame drawn twice in one task, with the borders and without, and compared: which pixels they change, and where each point of a
   border falls. A point's place is worked out here from the Earth group's matrix and the camera's alone. */
const compare = pts => {
  const O = Orbit3D, r = O.renderer, gl = r.getContext(), g = O.scene.getObjectByName('borders');
  const W = gl.drawingBufferWidth, Hh = gl.drawingBufferHeight, grab = () => { r.render(O.scene, O.camera); const a = new Uint8Array(W * Hh * 4); gl.readPixels(0, 0, W, Hh, gl.RGBA, gl.UNSIGNED_BYTE, a); return a; };
  const on = grab(); g.visible = false; const off = grab(); g.visible = true;
  const changed = new Uint8Array(W * Hh);
  let n = 0;
  for (let i = 0; i < W * Hh; i++) if (Math.abs(on[i * 4] - off[i * 4]) + Math.abs(on[i * 4 + 1] - off[i * 4 + 1]) + Math.abs(on[i * 4 + 2] - off[i * 4 + 2]) > 24) { changed[i] = 1; n++; }
  const D = Math.PI / 180, eye = g.parent.worldToLocal(O.camera.position.clone());
  const near = new Uint8Array(W * Hh);              // within 4 px of a border that faces the eye, or is about to
  const has = (x, y, d, a) => { for (let v = -d; v <= d; v++) for (let u = -d; u <= d; u++) { const X = x + u, Y = y + v; if (X >= 0 && Y >= 0 && X < W && Y < Hh) { if (a === near) a[Y * W + X] = 1; else if (a[Y * W + X]) return true; } } return false; };
  let front = 0, drawn = 0, back = 0, dashes = 0, inked = 0;
  for (const [lon, lat, dashed] of pts) {
    const p = new THREE.Vector3(Math.cos(lat * D) * Math.cos(lon * D), Math.sin(lat * D), -Math.cos(lat * D) * Math.sin(lon * D));
    const e = eye.clone().sub(p), up = e.dot(p) / e.length();            // the sine of the eye's height over the horizon there
    if (up < -0.02) { back++; continue; }
    const q = g.parent.localToWorld(p.clone()).project(O.camera), x = Math.round((q.x * .5 + .5) * W - .5), y = Math.round((q.y * .5 + .5) * Hh - .5);
    if (q.z > 1) continue;
    has(x, y, 4, near);                              // a point just off the picture too: its line's edge can be on it
    if (Math.abs(q.x) > 1 || Math.abs(q.y) > 1) continue;
    if (up < .25) continue;                          // the last of the limb fades
    /* a dash's gaps are looked for at the point itself, since a pixel beside it can be the end of the next dash */
    if (dashed) { dashes++; if (has(x, y, 0, changed)) inked++; continue; }
    front++;
    if (has(x, y, 1, changed)) drawn++;
  }
  let stray = 0;
  for (let i = 0; i < W * Hh; i++) if (changed[i] && !near[i]) stray++;
  return { n, front, drawn, back, stray, dashes, inked };
};
const scene = () => {
  let objects = 0; Orbit3D.scene.traverse(() => { objects++; });
  const g = Orbit3D.scene.getObjectByName('borders');
  return { objects, on: !!g, quads: g ? g.children[0].geometry.index.count / 6 : 0 };
};
const said = () => ({
  box: document.getElementById('o3borders')?.checked ?? null, note: document.getElementById('bordernote')?.textContent ?? null,
  mapBox: document.getElementById('mapborders')?.checked ?? null, mapNote: document.getElementById('mapbordernote')?.textContent ?? null,
  key: [...document.querySelectorAll('.mk')].map(l => l.textContent.trim()).filter(t => /border/i.test(t)),
  layers: new URLSearchParams(location.search).get('layers')
});
const mapPixels = () => { const c = document.getElementById('map'); return { w: c.width, h: c.height, d: Array.from(c.getContext('2d').getImageData(0, 0, c.width, c.height).data) }; };

const NOTE = 'Natural Earth’s borders, as of 2022. Dashed: those it marks as disputed or not settled.';
const FAILED = 'The borders could not be loaded. Reload the page to try again.';

(async () => {
  if (H.targetName() !== 'new') { console.log('SKIP  the country borders exist only in the rebuilt page'); return; }
  const srv = await H.up();
  const { chromium } = H.playwright();
  const browser = await chromium.launch({ args: H.GL_ARGS });
  const ctx = await browser.newContext({ viewport: { width: 1100, height: 800 }, deviceScaleFactor: 1, timezoneId: 'UTC', locale: 'en-US' });
  const page = await ctx.newPage();
  const errs = [], got = [];
  page.on('pageerror', e => errs.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('console: ' + m.text().slice(0, 300)); });
  page.on('request', q => got.push(new URL(q.url()).pathname));
  const fetched = re => got.filter(p => re.test(p)).length;
  const CODE = /\/assets\/borders(-chunk|3d)-[\w-]{8}\.js$/, COARSE = /\/assets\/borders-110m-[\w-]{8}\.json$/, FINE = /\/assets\/borders-10m-[\w-]{8}\.json$/;
  /* the plain switches the page itself opens with (window.__GT_DEFAULTS__), and a fixed day */
  await page.addInitScript(() => { window.__GT_DEFAULTS__ = true; });
  await page.clock.setFixedTime(new Date(Date.UTC(2026, 8, 13, 11, 0, 0)));
  const AT = Date.UTC(2026, 8, 13, 12, 0, 0);
  const open = async query => {
    await page.goto(srv.page + (srv.page.includes('?') ? '&' : '?') + query, { waitUntil: 'load' });
    await page.waitForFunction(() => !!window.__gt && !!window.__gt.D && !!window.Orbit3D && !!Orbit3D.scene, null, { timeout: 60000 });
    /* the page's clock runs on though the day's is still, and the night with it: stopped, so that two pictures differ by the borders alone */
    await page.evaluate(at => __gt.seek(at), AT);
    await page.waitForTimeout(800);
  };
  const press = async (menu, button, box) => { if (await page.isHidden(menu)) await page.click(button); await page.click(box); };
  /* the map's panel is on the page only while it is open */
  const mapPanel = async () => { if (!(await page.$('#mapLayersMenu'))) await page.click('#maplayers'); };
  const mapSwitch = async () => { await mapPanel(); await page.click('#mapborders'); };
  const globeSwitch = () => press('#layersMenu', '#layerstoggle', '#o3borders');
  const quads = (at, over) => page.waitForFunction(([at, over]) => { const g = Orbit3D.scene.getObjectByName('borders'), n = g ? g.children[0].geometry.index.count / 6 : 0; return n > at && n < over; }, [at, over], { timeout: 30000, polling: 100 });
  const shot = async (name, what) => { if (SHOTS) { fs.mkdirSync(SCREENS, { recursive: true }); await page.locator(what).screenshot({ path: path.join(SCREENS, 'borders-' + name + '.png') }); } };
  const dashed = (n, of) => of > 40 && n / of > .3 && n / of < .9;
  const drawnWell = c => c.front > 200 && c.drawn / c.front > .97 && c.stray === 0 && c.back > 200 && dashed(c.inked, c.dashes);

  console.log('\n1. Off, as the page opens');
  await open('surface=vector&cam=site&site=48,10');
  const s0 = await page.evaluate(scene), w0 = await page.evaluate(said);
  chk('the page opens with the borders off, and has fetched neither their code nor their files', w0.box === false && !s0.on && fetched(CODE) + fetched(COARSE) + fetched(FINE) === 0);
  chk('...with no note, and nothing of them in the address', w0.note === null && w0.layers === null, JSON.stringify(w0));

  console.log('\n2. On the globe');
  await globeSwitch();
  await quads(3000, 12000);
  await page.waitForTimeout(300);
  const s1 = await page.evaluate(scene), w1 = await page.evaluate(said);
  chk('on, with the drawn coastlines: the 1:110m file is fetched, and not the 1:10m', fetched(CODE) === 2 && fetched(COARSE) === 1 && fetched(FINE) === 0 && s1.objects === s0.objects + 3, s1.quads + ' pieces');
  chk('...the note under the switch says whose they are, and the address carries them', w1.box === true && w1.note === NOTE && w1.layers === 'earth,borders', JSON.stringify(w1));
  await page.keyboard.press('Escape');
  const c1 = await page.evaluate(compare, points('110m'));
  chk('...each border facing the eye is drawn where it is, the disputed in dashes, nothing else in the picture changes, and none is drawn on the far side', drawnWell(c1), JSON.stringify(c1));
  await shot('coastlines', '#globe');
  if (await page.isHidden('#layersMenu')) await page.click('#layerstoggle');
  await page.click('input[name=globesurf][value=night]');
  await quads(40000, 90000);
  await page.waitForTimeout(1500);
  await page.keyboard.press('Escape');
  const c2 = await page.evaluate(compare, points('10m'));
  chk('on a photograph they are the 1:10m ones, drawn where they are', fetched(FINE) === 1 && drawnWell(c2), JSON.stringify(c2));
  await shot('photograph', '#globe');
  await page.click('#layerstoggle');
  await page.click('input[name=globesurf][value=real]');
  await page.waitForFunction(() => { const c = Orbit3D.scene.getObjectByName('realism-clouds'); return !!c && c.visible; }, null, { timeout: 60000, polling: 200 });
  await page.waitForTimeout(2500);
  await page.keyboard.press('Escape');
  const c3 = await page.evaluate(compare, points('10m'));
  chk('...and on the Realistic surface, over its clouds; the file is not fetched again', fetched(FINE) === 1 && drawnWell(c3), JSON.stringify(c3));
  /* the sky's light is added to what is drawn before it: after the clouds, it would wash them out along the limb */
  const order = await page.evaluate(() => {
    let sky = null; Orbit3D.scene.traverse(o => { if (o.isMesh && o.material.fragmentShader && o.material.uniforms.uHalo) sky = o.renderOrder; });
    return { sky, clouds: Orbit3D.scene.getObjectByName('realism-clouds').renderOrder, borders: Orbit3D.scene.getObjectByName('borders').children.map(m => m.renderOrder) };
  });
  chk('...the sky is drawn first, then the clouds, then the borders', order.sky !== null && order.sky < order.clouds && order.borders.every(b => b > order.clouds), JSON.stringify(order));
  await shot('realistic', '#globe');
  /* KNACKSAT-2 over Lake Chad, where four countries meet, with the borders of a dozen more ahead of it and behind */
  const CHAD = [14, 14.5, 30];
  /* the seat is where it should be, and looks where it should: how far the eye's subpoint is from Lake Chad, and the view's angle to the
     ground, in degrees. Waited for, since a slow machine is a frame or two behind */
  const seat = (dip, tol) => page.waitForFunction(([lon, lat, dip, tol]) => {
    const D = Math.PI / 180, g = Orbit3D.scene.getObjectByName('borders').parent, c = Orbit3D.camera, e = g.worldToLocal(c.position.clone()).normalize();
    const f = g.worldToLocal(c.position.clone().add(c.getWorldDirection(new THREE.Vector3()))).sub(g.worldToLocal(c.position.clone())).normalize();
    return e.distanceTo(new THREE.Vector3(Math.cos(lat * D) * Math.cos(lon * D), Math.sin(lat * D), -Math.cos(lat * D) * Math.sin(lon * D))) < .02 && Math.abs(Math.asin(Math.max(-1, Math.min(1, f.dot(e)))) / D - dip) < tol;
  }, [CHAD[0], CHAD[1], dip, tol], { timeout: 60000, polling: 100 });
  await page.click('.cam[data-mode=pov]');
  await page.evaluate(() => __gt.seek(Date.UTC(2026, 8, 13, 14, 8, 45)));
  await seat(0, 1);
  await page.waitForTimeout(500);
  const p1 = await page.evaluate(compare, points('10m', .02, CHAD));
  chk('from the spacecraft\'s own seat, looking along the ground: no border behind the eye is dragged across the picture', p1.stray === 0 && p1.n > 200, JSON.stringify(p1));
  const gb = await page.locator('#globe').boundingBox();
  /* dragged between the inset map and the panels on the right, which take the pointer where they are */
  await page.mouse.move(gb.x + 270, gb.y + 130); await page.mouse.down();
  await page.mouse.move(gb.x + 270, gb.y + 440, { steps: 6 }); await page.mouse.up();
  await seat(-90, 8);
  await page.waitForTimeout(500);
  const p2 = await page.evaluate(compare, points('10m', .02, CHAD));
  chk('...and looking down, they are drawn where they are', p2.front > 200 && p2.drawn / p2.front > .97 && p2.stray === 0, JSON.stringify(p2));
  await shot('pov', '#globe');
  await page.evaluate(at => __gt.seek(at), AT);
  await page.click('.cam[data-mode=site]');
  const s3 = await page.evaluate(scene);
  await globeSwitch();
  await page.waitForFunction(() => !Orbit3D.scene.getObjectByName('borders'), null, { timeout: 10000 });
  const s2 = await page.evaluate(scene), w2 = await page.evaluate(said);
  chk('off, all three of their objects are out of the scene, the note is gone, and so are they from the address', s2.objects === s3.objects - 3 && w2.note === null && !/borders/.test(w2.layers || ''), s3.objects + ' -> ' + s2.objects + ' objects; ' + JSON.stringify(w2));
  await page.keyboard.press('Escape');

  console.log('\n3. On the map');
  await H.showMap(page);
  await page.waitForTimeout(800);
  const m0 = await page.evaluate(mapPixels);
  await mapPanel();
  const k0 = await page.evaluate(said);
  chk('the map has the same switch, off with the globe\'s', k0.mapBox === false && k0.key.length === 0 && k0.mapNote === null, JSON.stringify(k0));
  await mapSwitch();
  await page.waitForFunction(() => !!document.getElementById('mapbordernote'), null, { timeout: 15000 });
  await page.waitForTimeout(600);
  const m1 = await page.evaluate(mapPixels), k1 = await page.evaluate(said);
  chk('on, the key names them, dashed and not, the note says whose they are, and the globe\'s switch is on with it',
    k1.mapBox === true && k1.box === true && k1.key.length === 1 && k1.key[0] === 'Country border (dashed: disputed)' && k1.mapNote === NOTE, JSON.stringify(k1));
  chk('...and the 1:110m file is not fetched a second time', fetched(COARSE) === 1);
  {
    const { w, h } = m0, diff = new Uint8Array(w * h), near = new Uint8Array(w * h);
    let n = 0, stray = 0, front = 0, drawn = 0, dashes = 0, inked = 0;
    for (let i = 0; i < w * h; i++) if ([0, 1, 2].some(k => Math.abs(m1.d[i * 4 + k] - m0.d[i * 4 + k]) > 6)) { diff[i] = 1; n++; }
    for (const [lon, lat, dash] of points('110m')) {
      const x = Math.floor((lon + 180) / 360 * w), y = Math.floor((90 - lat) / 180 * h);
      let hit = false;
      for (let v = -3; v <= 3; v++) for (let u = -3; u <= 3; u++) { const X = x + u, Y = y + v; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; near[Y * w + X] = 1; if (Math.abs(u) < 2 && Math.abs(v) < 2 && diff[Y * w + X]) hit = true; }
      if (dash) { dashes++; if (diff[y * w + x]) inked++; } else { front++; if (hit) drawn++; }
    }
    for (let i = 0; i < w * h; i++) if (diff[i] && !near[i]) stray++;
    chk('...each border is drawn where it is on the map, the disputed in dashes, and nothing else on it changes', m0.w === m1.w && m0.h === m1.h && drawn / front > .97 && stray === 0 && dashed(inked, dashes), JSON.stringify({ w, h, n, front, drawn, stray, dashes, inked }));
  }
  await shot('map', '#map');

  console.log('\n4. In a link');
  const link = new URL(page.url()).search.slice(1);
  got.length = 0;
  await open(link);
  await page.waitForFunction(() => document.querySelectorAll('.mk').length > 0, null, { timeout: 30000 });
  await mapPanel();
  const k2 = await page.evaluate(said);
  chk('the address opens the map with them on', /layers=earth,borders/.test(link) && k2.mapBox === true && fetched(COARSE) === 1, link);
  await H.showGlobe(page);
  await quads(40000, 90000);
  chk('...and the globe', (await page.evaluate(said)).box === true);
  await H.showMap(page);
  await mapSwitch();
  await page.waitForTimeout(600);
  const k3 = await page.evaluate(said), m3 = await page.evaluate(mapPixels);
  const left = m3.d.length === m0.d.length ? m3.d.reduce((n, v, i) => n + (v !== m0.d[i]), 0) : -1, onGlobe = (await page.evaluate(scene)).on;
  chk('off on the map takes them off the map, its key, the globe and the address', k3.key.length === 0 && k3.mapNote === null && !onGlobe && !/borders/.test(k3.layers || '') && left === 0, JSON.stringify({ ...k3, left, onGlobe }));

  console.log('\n5. When the file does not come');
  await page.route(/borders-1\d*m-[\w-]{8}\.json$/, r => r.abort());
  await open('surface=vector&cam=site&site=48,10&tab=globe');
  await globeSwitch();
  await page.waitForFunction(() => !!document.getElementById('bordernote'), null, { timeout: 30000 });
  const f1 = await page.evaluate(said);
  chk('the globe\'s panel says so, and nothing is drawn', f1.note === FAILED && !(await page.evaluate(scene)).on, f1.note);
  await page.keyboard.press('Escape');
  await H.showMap(page);
  await mapPanel();
  await page.waitForFunction(() => !!document.getElementById('mapbordernote'), null, { timeout: 30000 });
  const f2 = await page.evaluate(said);
  chk('...and so does the map\'s, whose key does not claim them', f2.mapNote === FAILED && f2.key.length === 0, f2.mapNote);
  await page.unroute(/borders-1\d*m-[\w-]{8}\.json$/);
  await mapSwitch(); await mapSwitch();
  await page.waitForFunction(() => document.querySelectorAll('.mk .line').length === 1, null, { timeout: 15000 }).catch(() => {});
  const f3 = await page.evaluate(said);
  await page.keyboard.press('Escape');
  await H.showGlobe(page);
  await quads(3000, 12000).catch(() => {});
  const f4 = await page.evaluate(said);
  chk('...and switched off and on again they are asked for again, and drawn on both', f4.note === NOTE && f3.mapNote === NOTE && f3.key.length === 1 && (await page.evaluate(scene)).on, JSON.stringify([f3, f4]));

  chk('no error on the page', errs.length === 0, errs.join(' | ').slice(0, 600));
  await browser.close();
  srv.close();
  console.log('\n' + (fails ? fails + ' CHECK(S) FAILED' : 'ALL CHECKS PASS'));
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
