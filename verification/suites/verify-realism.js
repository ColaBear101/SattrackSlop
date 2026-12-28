/*
 * The realistic globe (CHANGES-FROM-LEGACY.md, L71): the Layers panel's "Realistic: clouds & atmosphere" surface.
 *
 * It was opt-in until L98 made it the page's default; the test surface still opens on the old page's globe (the ab3d gate holds that), so what is checked here is that it stays out of the
 * way until it is chosen, does what it says when it is, and puts every last thing back when it is left:
 *
 *   - a first load fetches neither its chunk nor its cloud map, and the scene is the one the gate knows;
 *   - choosing it fetches both, puts a cloud shell on the Earth, a scattering sky on the atmosphere shell, black space behind them, and
 *     the clouds' source in the note under the list;
 *   - the picture is what it should be at a fixed instant: the day side lit, the night side dark, a pale-blue limb on the sunlit edge;
 *   - leaving it puts back the Earth's photographic material, the atmosphere's own geometry and material, the clear colour, and the
 *     scene's object count, and nothing in the page has complained;
 *   - L98: with the page's own defaults it opens on Realistic, first in the list, the plain Blue Marble gone (a saved or linked choice of it
 *     opens Blue Marble & city lights), and where the device does not look able to afford it a note says why and offers Blue Marble & city
 *     lights in one press, never switching by itself.
 *
 *   node verification/suites/verify-realism.js            (the rebuilt page only)
 *   node verification/suites/verify-realism.js --shots    also writes verification/screens/realism-*.png to look at
 */
const fs = require('fs');
const path = require('path');
const H = require('../lib/harness');

/* 18:00 in Bangkok: with the site camera over it the terminator crosses the disc, so day, night and the sunlit limb are all in view */
const T0 = Date.UTC(2026, 8, 13, 11, 0, 0);
const SHOTS = process.argv.includes('--shots');
const SCREENS = path.join(__dirname, '..', 'screens');

let fails = 0;
const chk = (name, ok, detail) => { console.log((ok ? '  PASS  ' : '  FAIL  ') + name + (detail ? '   ' + detail : '')); if (!ok) fails++; };

/* What the scene is, for comparing before and after: every object, the Earth's and the atmosphere's material and geometry. */
const snapshot = () => {
  const s = Orbit3D.scene, r = Orbit3D.renderer;
  let n = 0, earth = null, atmo = null, clouds = 0;
  s.traverse(o => {
    n++;
    if (o.name === 'realism-clouds') clouds++;
    const u = o.material && o.material.uniforms;
    if (u && (u.dayMap || u.uDay) && o.geometry && o.geometry.parameters && o.geometry.parameters.radius === 1) earth = o;
    if (o.material && o.material.side === 1 && o.geometry && o.geometry.parameters && (o.geometry.parameters.radius === 1.022 || o.geometry.parameters.radius === 1.12)) atmo = o;
  });
  return {
    objects: n, clouds,
    earthMat: earth && earth.material.uuid, earthReal: !!(earth && earth.material.uniforms.uDay),
    atmoMat: atmo && atmo.material.uuid, atmoGeo: atmo && atmo.geometry.uuid, atmoReal: !!(atmo && atmo.material.uniforms.uHaloK),
    clearAlpha: r.getClearAlpha(), toneMapping: r.toneMapping
  };
};

/* Render a frame and read back pixels where the day side, the night side and the sunlit limb are, found by projecting points on the
   sphere through the camera: a grid of directions, the most sunward and the most sunward-away of those well inside the visible disc,
   and a point 25 km above the edge of the disc on the side towards the Sun. */
const probes = () => {
  const r = Orbit3D.renderer, gl = r.getContext(), cv = r.domElement, cam = Orbit3D.camera, V = THREE.Vector3;
  let sun = null;
  Orbit3D.scene.traverse(o => { const u = o.material && o.material.uniforms; if (u && u.uSunW) sun = u.uSunW.value.clone().normalize(); });
  const c = cam.position.clone(), d = c.length(), cd = c.clone().normalize();
  let day = null, night = null, best = -2, worst = 2;
  for (let la = -85; la <= 85; la += 5) for (let lo = 0; lo < 360; lo += 5) {
    const a = la * Math.PI / 180, b = lo * Math.PI / 180;
    const n = new V(Math.cos(a) * Math.cos(b), Math.sin(a), -Math.cos(a) * Math.sin(b));
    if (n.dot(cd) < 0.75) continue;
    const s = n.dot(sun);
    if (s > best) { best = s; day = n; }
    if (s < worst) { worst = s; night = n; }
  }
  const t = sun.clone().addScaledVector(cd, -sun.dot(cd)).normalize();
  const limb = cd.clone().multiplyScalar(1 / d).addScaledVector(t, Math.sqrt(1 - 1 / (d * d))).multiplyScalar(1 + 25 / 6378.137);
  r.render(Orbit3D.scene, cam);
  const read = p => {
    const q = p.clone().project(cam), x = Math.round((q.x + 1) / 2 * cv.width), y = Math.round((q.y + 1) / 2 * cv.height);
    const px = new Uint8Array(4 * 9), out = [];
    gl.readPixels(x - 1, y - 1, 3, 3, gl.RGBA, gl.UNSIGNED_BYTE, px);
    for (let i = 0; i < 9; i++) out.push([px[i * 4], px[i * 4 + 1], px[i * 4 + 2]]);
    out.sort((u, v) => (u[0] + u[1] + u[2]) - (v[0] + v[1] + v[2]));
    return out[4];                                           // the median of a 3 x 3 patch
  };
  return { sunCos: [best, worst], day: day && read(day), night: night && worst < -0.3 ? read(night) : null, limb: read(limb) };
};

(async () => {
  if (H.targetName() !== 'new') { console.log('SKIP  the realistic globe exists only in the rebuilt page'); return; }
  const srv = await H.up();
  const { chromium } = H.playwright();
  const browser = await chromium.launch({ args: H.GL_ARGS });
  const ctx = await browser.newContext({ viewport: { width: 1100, height: 800 }, deviceScaleFactor: 1, timezoneId: 'UTC', locale: 'en-US' });
  const page = await ctx.newPage();
  const errs = [], got = [];
  page.on('pageerror', e => errs.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('console: ' + m.text().slice(0, 300)); });
  page.on('request', q => got.push(new URL(q.url()).pathname));
  await page.clock.setFixedTime(new Date(T0));
  await page.goto(srv.page, { waitUntil: 'load' });
  await page.waitForFunction(() => !!window.__gt && !!window.__gt.D && !!window.Orbit3D && !!Orbit3D.scene, null, { timeout: 60000 });
  await page.waitForTimeout(2500);

  /* ---- before: out of the way ---- */
  const realLoaded = () => got.some(p => /\/assets\/realism-[\w-]{8}\.js$/.test(p));
  const cloudsLoaded = () => got.some(p => /\/assets\/clouds-\d+-[\w-]{8}\.(jpg|webp)$/.test(p));
  chk('a first load fetches neither the realistic look nor its clouds', !realLoaded() && !cloudsLoaded());
  const modes = await page.evaluate(() => Orbit3D.surfaces().map(m => m.key + (m.real ? '*' : '')));
  chk('the surface list offers it last, after the old page\'s four, and only it asks for the look', modes.join(' ') === 'vector marble night clouds real*', modes.join(' '));
  const before = await page.evaluate(`(${snapshot})()`);
  chk('before it is chosen the scene has no cloud shell, the plain atmosphere and a clear canvas', before.clouds === 0 && !before.earthReal && !before.atmoReal && before.clearAlpha === 0,
    JSON.stringify(before));

  /* ---- choosing it, as a reader does ---- */
  await page.click('#layerstoggle');
  await page.click('input[name=globesurf][value=real]');
  await page.waitForFunction(() => {
    let on = false;
    Orbit3D.scene.traverse(o => { if (o.name === 'realism-clouds' && o.material.uniforms.uCloudOn.value === 1) on = true; });
    return on;
  }, null, { timeout: 60000 });
  await page.waitForTimeout(1500);
  const during = await page.evaluate(`(${snapshot})()`);
  chk('choosing it fetches its chunk and the cloud map', realLoaded() && cloudsLoaded());
  chk('...and the Earth wears the realistic material, under a cloud shell, a scattering sky and black space',
    during.earthReal && during.clouds === 1 && during.atmoReal && during.clearAlpha === 1 && during.toneMapping === 0, JSON.stringify(during));
  const note = await page.textContent('#texnote');
  /* L99: the credit is the makers' names alone (the full list, each map with its date, is the README's); it was the clouds' maker, Reto
     Stöckli, by name */
  chk('the note under the list credits the imagery\'s makers, short', /Imagery courtesy NASA \(Blue Marble.*ESA\/Gaia\/DPAC/.test(note || '') && (note || '').length < 320,
    (note || '').slice(0, 320));
  await page.keyboard.press('Escape');

  /* ---- the sky layers' names over the realistic sky (L75). It is drawn at the camera, the Moon where the camera sees it, which from the
     opening 4.2 Earth radii is up to 4 degrees from where the Earth's centre sees it; the layers' names, which the old page drew from the
     Earth's centre, go with it, or the Moon's name stands degrees off the Moon. Read off the scene: the drawn Moon's direction from the
     camera, and the name's, less the 7.5 units it is hung below its body. */
  const sky = () => {
    const V = THREE.Vector3, cam = Orbit3D.camera.position.clone();
    let moon = null, name = null;
    Orbit3D.scene.updateMatrixWorld(true);
    Orbit3D.scene.traverse(o => {
      const u = o.material && o.material.uniforms;
      if (o.isMesh && u && u.uLight && u.uView && o.parent && o.parent.name === 'realism-sky-date') moon = o;
      /* the sky layers' bodies: a group of sprites, each body's disc then its name, the Sun first and the Moon second */
      if (o.isGroup && o.children.length >= 4 && o.children.every(c => c.isSprite) && !o.children[2].userData.form && o.children[3].userData.form) name = o.children[3];
    });
    if (!moon || !name) return { moon: !!moon, name: !!name };
    const a = moon.getWorldPosition(new V()).sub(cam).normalize();
    const b = name.getWorldPosition(new V()).add(new V(0, 7.5, 0)).sub(cam).normalize();
    return { moon: true, name: true, deg: Math.acos(Math.min(1, a.dot(b))) * 180 / Math.PI, at: name.parent.position.length() };
  };
  await page.waitForTimeout(500);
  const s1 = await page.evaluate(`(${sky})()`);
  chk("the sky layers' Moon name stands under the Moon the realistic sky draws from the camera, not where the Earth's centre sees it",
    s1.moon && s1.name && s1.deg < 0.05 && s1.at > 1, JSON.stringify(s1));

  /* L83: the stars and the Milky Way are drawn at one exposure, worked out from what is bright in the view (lib/models/exposure.ts, whose
     figures tests/lib/exposure.test.ts holds) */
  const expo = () => page.evaluate(() => {
    const v = [];
    Orbit3D.scene.traverse(o => { const u = o.material && o.material.uniforms; if (u && u.uExpo && o.parent && /^realism-sky/.test(o.parent.name)) v.push(u.uExpo.value); });
    return v;
  });
  const e0 = await expo();
  chk("the realistic sky's stars and Milky Way are drawn at one exposure, between 0 and 1 (L83)", e0.length === 2 && e0[0] === e0[1] && e0[0] > 0 && e0[0] <= 1,
    JSON.stringify(e0));

  /* L99: the Milky Way is softened and dimmed only where a narrow lens magnifies its map (from 3 CSS pixels a texel, uMag); the opening
     view's 42 degrees is under that, so it is drawn as before, and POV's lens wheeled in to its 8 degrees is past 5 (on this
     800-pixel page the globe is shorter than the window; the softening is whole at 8) (the Onboard camera's 17-by-9.6 lens, the one that showed the grain, is about 10) */
  const mag = () => page.evaluate(() => {
    let m = null;
    Orbit3D.scene.traverse(o => { const u = o.material && o.material.uniforms; if (u && u.uMag && o.parent && /^realism-sky/.test(o.parent.name)) m = u.uMag.value; });
    return m;
  });
  const m0 = await mag();
  /* L101: the opening view takes the Milky Way's 2048 and leaves the Black Marble's 4096 to the ground's own 2048 city lights; POV, near the
     ground, needs more than a 4096 and brings both once it has stood still */
  const maps = () => ({ mw2048: got.filter(p => /\/assets\/milkyway-2048-[\w-]{8}\.jpg$/.test(p)).length,
    mw4096: got.filter(p => /\/assets\/milkyway-4096-[\w-]{8}\.jpg$/.test(p)).length, night: got.filter(p => /\/assets\/blackmarble-\d+-[\w-]{8}\.jpg$/.test(p)).length });
  const maps0 = maps(), cloudTiles = () => got.filter(p => /^\/clouds\/\d\/\d+\/\d+\.webp$/.test(p));
  chk('L109: the opening view asks for none of the clouds\' tiles', cloudTiles().length === 0);
  chk('L101: the opening view fetches the Milky Way\'s 2048 once, not its 4096, and no Black Marble', maps0.mw2048 === 1 && maps0.mw4096 === 0 && maps0.night === 0,
    JSON.stringify(maps0));
  await page.evaluate(() => Orbit3D.setPov(true));
  for (let i = 0; i < 20; i++) {                                // the wheel: 9 % a notch, to the lens's 8-degree stop
    await page.evaluate(() => Orbit3D.renderer.domElement.dispatchEvent(new WheelEvent('wheel', { deltaY: -100, bubbles: true, cancelable: true })));
    await page.waitForTimeout(30);
  }
  await page.waitForTimeout(500);
  const m1 = await mag(), lens = await page.evaluate(() => Orbit3D.camera.fov);
  /* L100: the fainter stars, fetched now (the lens is narrow for the first time) and drawn to a deeper magnitude than the page's own */
  const faint = () => page.evaluate(() => {
    let f = null;
    Orbit3D.scene.traverse(o => { if (o.name === 'realism-faint-stars') f = { n: o.geometry.attributes.position.count, on: o.visible, limit: o.material.uniforms.uLimit.value }; });
    return f;
  });
  await page.waitForFunction(() => { let ok = false; Orbit3D.scene.traverse(o => { if (o.name === 'realism-faint-stars') ok = true; }); return ok; }, null, { timeout: 20000 }).catch(() => {});
  await page.waitForTimeout(300);
  const f1 = await faint();
  chk('under a narrow lens the fainter stars are drawn, all 38,617, deeper than the page\'s own V 5.5 (L100)',
    !!f1 && f1.n === 38617 && f1.on && f1.limit > 6, JSON.stringify(f1));
  for (let i = 0; i < 20; i++) {                                // and back out, for the views after this one
    await page.evaluate(() => Orbit3D.renderer.domElement.dispatchEvent(new WheelEvent('wheel', { deltaY: 100, bubbles: true, cancelable: true })));
    await page.waitForTimeout(30);
  }
  await page.evaluate(() => Orbit3D.setFollow(true));
  await page.waitForTimeout(400);
  chk('the Milky Way is softened only under a narrow lens: the opening view under 3 pixels a texel, POV at its 8 degrees past 5 (L99)',
    m0 !== null && m0 > 0 && m0 < 3 && m1 > 5, JSON.stringify({ opening: m0, narrow: m1, lens }));
  const f2 = await faint();
  chk('...and the fainter stars are not drawn once the lens is wide again (L100)', !!f2 && !f2.on, JSON.stringify(f2));
  const maps1 = maps();
  /* L109: the clouds' own tiles, on the ground's grid, only where the view is and each once */
  const ct = cloudTiles();
  chk('L109: ...and the clouds\' tiles for the window under the view, no more than its 64 a place, each once', ct.length > 0 && ct.length <= 192 && new Set(ct).size === ct.length,
    ct.length + ' tiles, ' + new Set(ct).size + ' different');
  chk('L101: ...POV, near the ground, brings the Milky Way\'s 4096 and the Black Marble, each once', maps1.mw4096 === 1 && maps1.night === 1 && maps1.mw2048 === 1,
    JSON.stringify(maps1));

  /* L108, L109: the sharp maps are cut from NASA's two halves, which meet at longitude 0 and do not match there from 53 to 62 degrees south
     (a straight cut about 70 levels of 255 high, 1,000 km long), so the combined map has to have taken over by then. Read off the files the page is
     sent, the opening map and a row of tiles: across longitude 0 the clouds change no more than across the other meridians a tile ends on. */
  {
    const p = await ctx.newPage();
    await p.goto(new URL('/clouds/5/16/0.webp', srv.page).href);       // a picture of the page's own: same origin, so its pixels can be read
    const steps = await p.evaluate(async map => {
      const load = async url => {
        const b = await createImageBitmap(await (await fetch(url)).blob()), cv = new OffscreenCanvas(b.width, b.height), g = cv.getContext('2d');
        g.drawImage(b, 0, 0);
        const d = g.getImageData(0, 0, b.width, b.height).data;
        return { w: b.width, h: b.height, at: (x, y) => d[4 * (y * b.width + x)] };
      };
      const step = (l, lx, r, rx, y0, y1) => {                         // the mean change from the two columns before a meridian to the two after
        let s = 0;
        for (let y = y0; y < y1; y++) s += Math.abs(l.at(lx, y) + l.at(lx - 1, y) - r.at(rx, y) - r.at(rx + 1, y)) / 2;
        return s / (y1 - y0);
      };
      const im = await load(map), row = await Promise.all(Array.from({ length: 40 }, (_, c) => load('/clouds/5/16/' + c + '.webp')));
      const y = lat => Math.round((90 - lat) * im.h / 180), W = im.w / 40, whole = [], tiles = [];
      for (let c = 0; c < 40; c++) {                                   // 9 degrees apart, from longitude -180: the 20th is longitude 0
        const x = Math.round(c * W);
        whole.push(step(im, (x + im.w - 1) % im.w, im, x, y(-54), y(-63)));
        tiles.push(step(row[(c + 39) % 40], 511, row[c], 0, 0, 512));
      }
      return [whole, tiles].map(a => ({ at0: a[20], most: Math.max(...a.filter((_, c) => c !== 20)) }));
    }, got.find(p => /\/assets\/clouds-4096-[\w-]{8}\.webp$/.test(p)));
    await p.close();
    const say = s => s.at0.toFixed(1) + ' at longitude 0, at most ' + s.most.toFixed(1) + ' at the others';
    chk('L108: the clouds have no straight cut where NASA\'s halves meet, 54 to 63 degrees south: the opening map', steps[0].at0 <= steps[0].most, say(steps[0]));
    chk('L109: ...nor have their tiles', steps[1].at0 <= steps[1].most, say(steps[1]));
  }

  /* ---- the picture ---- */
  await page.evaluate(() => Orbit3D.setSite(true));
  await page.waitForTimeout(800);
  const p = await page.evaluate(`(${probes})()`);
  const lum = c => c ? 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2] : NaN;
  console.log('        probes: ' + JSON.stringify(p));
  chk('the day side is lit', p.day && lum(p.day) > 35 && lum(p.day) < 235, JSON.stringify(p.day));
  chk('the night side is dark', !p.night || lum(p.night) < 40, JSON.stringify(p.night));
  chk('the sunlit limb glows pale blue', p.limb && p.limb[2] > p.limb[0] && lum(p.limb) > 15, JSON.stringify(p.limb));
  if (SHOTS) {
    fs.mkdirSync(SCREENS, { recursive: true });
    await page.locator('#globe').screenshot({ path: path.join(SCREENS, 'realism-free.png') });
    for (let i = 0; i < 8; i++) {                               // in towards the limb
      await page.evaluate(() => Orbit3D.renderer.domElement.dispatchEvent(new WheelEvent('wheel', { deltaY: -100, bubbles: true, cancelable: true })));
      await page.waitForTimeout(60);
    }
    await page.waitForTimeout(1500);
    await page.locator('#globe').screenshot({ path: path.join(SCREENS, 'realism-near.png') });
    await page.evaluate(() => Orbit3D.setPov(true));
    await page.waitForTimeout(1500);
    await page.locator('#globe').screenshot({ path: path.join(SCREENS, 'realism-pov.png') });
    await page.evaluate(() => Orbit3D.setFollow(true));
    console.log('        screenshots in ' + SCREENS);
  }

  /* ---- leaving it ---- */
  await page.click('#layerstoggle');
  await page.click('input[name=globesurf][value=night]');
  await page.waitForFunction(() => /city lights|VIIRS/i.test((document.getElementById('texnote') || {}).textContent || ''), null, { timeout: 30000 });
  await page.waitForTimeout(1500);
  const after = await page.evaluate(`(${snapshot})()`);
  chk('leaving it puts back the photographic material, the atmosphere\'s own geometry and material, and the clear canvas',
    !after.earthReal && after.clouds === 0 && !after.atmoReal && after.atmoMat === before.atmoMat && after.atmoGeo === before.atmoGeo && after.clearAlpha === 0,
    JSON.stringify(after));
  chk('...and the scene holds as many objects as it did before', after.objects === before.objects, before.objects + ' -> ' + after.objects);
  const s2 = await page.evaluate(() => {
    let at = null;
    Orbit3D.scene.traverse(o => { if (o.isGroup && o.children.length >= 4 && o.children.every(c => c.isSprite) && !o.children[2].userData.form && o.children[3].userData.form) at = o.position.length(); });
    return at;
  });
  chk("...and the sky layers' names are back at the Earth's centre, as the old page keeps them", s2 === 0, String(s2));

  /* ---- L98: the page opens on Realistic, first in the list; the plain Blue Marble is no longer offered, and a saved or linked choice of it
     opens Blue Marble & city lights; where the device does not look able to afford Realistic (scene/afford.ts) a note says why and offers
     Blue Marble & city lights in one press, and the page never switches by itself. Each in a fresh context: the page's own defaults
     (__GT_DEFAULTS__, where the test surface does not put back the old page's surface) and the test's answer armed before the page loads
     (__GT_FAULT__.afford). This browser draws with SwiftShader (H.GL_ARGS), so with nothing armed the test's first part fails as it would
     for a reader whose browser has no graphics chip. */
  const fresh = async (o, url = srv.page) => {
    const c = await browser.newContext({ viewport: { width: 1100, height: 800 }, deviceScaleFactor: 1, timezoneId: 'UTC', locale: 'en-US' });
    await c.addInitScript(a => {
      if (a.defaults) window.__GT_DEFAULTS__ = true;
      if (a.fault) window.__GT_FAULT__ = { afford: a.fault };
      /* when the note first comes, from the page's own clock: the measured verdict cannot be sooner than 6 s (4 s settling, 2 s of frames) */
      new MutationObserver((_, obs) => { if (document.getElementById('realnote')) { window.__noteAt = performance.now(); obs.disconnect(); } })
        .observe(document, { childList: true, subtree: true });
      try { if (a.saved) localStorage.setItem('gt.surface', a.saved); } catch (e) {}
    }, o);
    const p = await c.newPage();
    p.on('pageerror', e => errs.push('L98: ' + e.message));
    await p.goto(url, { waitUntil: 'load' });
    await p.waitForFunction(() => !!window.__gt && !!window.Orbit3D && !!Orbit3D.scene, null, { timeout: 60000 });
    return { c, p };
  };
  const surf = p => p.evaluate(() => ({ surface: Orbit3D.surface, radios: [...document.querySelectorAll('input[name=globesurf]')].map(r => r.value + (r.checked ? '*' : '')).join(' '),
    search: location.search, note: (document.getElementById('realnote') || {}).textContent || null,
    stored: { surface: localStorage.getItem('gt.surface'), realnote: localStorage.getItem('gt.realnote') } }));
  const noteShown = (p, ms) => p.waitForFunction(() => !!document.getElementById('realnote'), null, { timeout: ms }).then(() => true, () => false);
  {
    const { c, p } = await fresh({ defaults: true, fault: 'none' });
    await p.waitForTimeout(2000);
    const s = await surf(p);
    chk('L98: the page opens on Realistic, the first in the list; the plain Blue Marble is not offered, and the link names no surface',
      s.surface === 'real' && s.radios === 'real* vector night clouds' && !/surface=/.test(s.search), JSON.stringify(s));
    chk('...and where the device can afford it, no note', s.note === null);
    await c.close();
  }
  {
    const { c, p } = await fresh({ saved: 'marble' });
    const s = await surf(p);
    const u = new URL(srv.page); u.searchParams.set('surface', 'marble');
    const l = await fresh({ defaults: true, fault: 'none' }, u.href);
    const s2 = await surf(l.p);
    chk('L98: a saved or linked choice of the plain Blue Marble opens Blue Marble & city lights', s.surface === 'night' && /night\*/.test(s.radios) && s2.surface === 'night' && /night\*/.test(s2.radios),
      JSON.stringify([s.surface, s.radios, s2.surface, s2.radios]));
    await c.close(); await l.c.close();
  }
  {
    const { c, p } = await fresh({ defaults: true });
    const shown = await noteShown(p, 20000);
    const s = await surf(p);
    chk('L98: in a browser drawing without a graphics chip (SwiftShader) the note says so and offers Blue Marble & city lights, and the surface stays Realistic',
      shown && /without a graphics chip/.test(s.note || '') && /Use Blue Marble & city lights/.test(s.note || '') && s.surface === 'real', JSON.stringify(s));
    const role = await p.evaluate(() => { const n = document.getElementById('realnote'); return n && [n.getAttribute('role'), n.getAttribute('aria-label'), n.closest('.controls') !== null]; });
    chk('...a polite status over the globe, under its controls', JSON.stringify(role) === JSON.stringify(['status', 'A lighter surface', true]), JSON.stringify(role));
    await p.click('#realnote-switch');
    await p.waitForFunction(() => Orbit3D.surface === 'night' && /city lights|VIIRS/i.test((document.getElementById('texnote') || {}).textContent || ''), null, { timeout: 30000 }).catch(() => {});
    const a = await surf(p);
    chk('...one press switches to Blue Marble & city lights, saved like a choice in the panel, and the note goes and is not shown again',
      a.surface === 'night' && /night\*/.test(a.radios) && a.note === null && a.stored.surface === 'night' && a.stored.realnote === '1' && /surface=night/.test(a.search), JSON.stringify(a));
    await c.close();
  }
  {
    const { c, p } = await fresh({ defaults: true, fault: 'texture' });
    const shown = await noteShown(p, 20000);
    const s = await surf(p);
    chk('L98: a GPU that takes textures under 8192 px is named, with its size', shown && /no wider than 4096 px/.test(s.note || ''), s.note);
    await p.click('#realnote-keep');
    await p.waitForTimeout(300);
    const a = await surf(p);
    chk('...and "Keep Realistic" puts the note away for good and leaves the surface as it was', a.note === null && a.surface === 'real' && a.stored.realnote === '1' && a.stored.surface === null, JSON.stringify(a));
    await c.close();
  }
  {
    const t0 = Date.now();
    const { c, p } = await fresh({ defaults: true, fault: 'slow' });
    const shown = await noteShown(p, 40000);
    const s = await surf(p), at = await p.evaluate(() => window.__noteAt ?? null);
    /* the note's time is the page's own, not when this script got to look: a slow load once had it up before fresh() returned */
    chk('L98: the measured part: once the look is on, two seconds of frames are timed and a slow rate is named, with the rate',
      shown && at !== null && at >= 6000 && /frames a second/.test(s.note || '') && s.surface === 'real', JSON.stringify({ noteAt: at, note: s.note, surface: s.surface, after: Date.now() - t0 }));
    await c.close();
  }

  console.log('\npage errors: ' + (errs.length ? errs.join(' | ') : 'none'));
  chk('nothing in the page complained', errs.length === 0);
  console.log('\n' + (fails ? fails + ' CHECK(S) FAILED' : 'ALL CHECKS PASS'));
  await browser.close(); await srv.close();
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
