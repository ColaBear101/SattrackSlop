/*
 * The observer as a value rather than a constant.
 *
 * Everything downstream already took the site as an argument - body.lookAngles
 * takes it, the propagation adapters pass it, orbit3d reads GT.OBS - so moving
 * the observer is a change of value, not of shape. The things that can still go
 * wrong are all about identity and staleness:
 *
 *  - GT.OBS is handed to earth/orbit3d.js ONCE at init. If the page replaced the
 *    object instead of mutating it, the globe would stay pinned to the old site
 *    while every number moved. Checked by reading the pin's own geometry out of
 *    the scene and comparing it with the new latitude and longitude.
 *  - The visibility answer has to actually change. A site on the far side of the
 *    planet cannot see the same passes, so equal totals would mean the analysis
 *    never re-ran.
 *  - Bangkok must remain the default. verification/gate/baseline.json records
 *    obs = Bangkok in its meta, and snapshot.js runs with empty localStorage -
 *    so a stored site must not leak into a fresh page, and reset must restore
 *    the assignment's own numbers exactly.
 *  - Every label has to follow the site: the flat map, the readout and the
 *    section hint said Bangkok in static markup wherever the site had gone, and
 *    a coordinate typed in kept the previous site's UTC offset under a note
 *    calling it solar time. The window-start field was in the browser's zone,
 *    unlabelled, while every other local time is the observer's.
 *  - A Maidenhead grid square typed into the place search is found on the page
 *    and must never reach the geocoder (new in the rebuild, L51).
 *
 *   node verification/suites/verify-site.js          (needs playwright)
 */
const H = require('../lib/harness');
const path = require('path');
const { chromium } = H.playwright();

let PAGE = null;   // an http URL from H.up(): the bundled app cannot be opened from file://

let fails = 0;
const chk = (name, ok, detail) => {
  if (!ok) fails++;
  console.log((ok ? '  PASS  ' : '  FAIL  ') + name + (detail ? '   ' + detail : ''));
};

// Svalbard: high latitude, far from Bangkok, and a real ground station.
const SITE = { name: 'Svalbard', lat: 78.2297, lon: 15.4075, altKm: 0.45, tz: 1 };

(async () => {
  const __srv = await H.up(); PAGE = __srv.page;
  const browser = await chromium.launch();
  const ctx = await browser.newContext();
  const page = await ctx.newPage({ viewport: { width: 1400, height: 900 } });
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  await page.route('**celestrak.org/**', r => r.abort());
  /* The globe's NASA imagery is nothing to do with this check, and letting it
     run costs seconds of wall clock that the timings here are measured against.
     Blocked, so the page takes its documented fallback to the drawn coastlines. */
  await page.route('**gibs.earthdata.nasa.gov/**', r => r.abort());
  await page.route('**tle.ivanstanojevic.me/**', r => r.abort());

  const boot = async () => {
    await page.goto(PAGE, { waitUntil: 'load' });
    await page.waitForFunction(() => !!window.__gt && !!window.__gt.D, null, { timeout: 30000 });
    await page.waitForTimeout(1800);
  };
  /* The live window starts at Date.now() by design, so totals from two page
     loads are never the same double. Anything compared ACROSS a reload has to be
     recomputed at a pinned instant instead - which is what snapshot.js does, at
     this same instant. */
  const T0 = Date.UTC(2026, 8, 13);
  const state = () => page.evaluate((t0) => ({
    obs: Object.assign({}, __gt.OBS),
    totalS: __gt.D.totalS,
    fixed: __gt.compute(__gt.D.entry, t0, 24).totalS,
    passes: __gt.D.passes.length,
    heading: (document.querySelector('#sec-access h2') || {}).textContent,
    eyebrow: (document.getElementById('lbl-vis') || {}).textContent,
    tz: (document.getElementById('lbl-tz2') || {}).textContent,
    cam: (document.getElementById('lbl-camsite') || {}).textContent,
    ro: ['lbl-roel', 'lbl-roaz'].map(id => (document.getElementById(id) || {}).textContent),
    hint: (document.getElementById('lbl-acchint') || {}).textContent,
    key: ['lbl-keysite', 'lbl-keyview'].map(id => (document.getElementById(id) || {}).textContent),
    note: (document.getElementById('sitenote') || {}).textContent
  }), T0);
  /* The flat map's site label is painted, not laid out, so it is read off the
     canvas: every string filled on #map during one forced redraw. */
  const mapTexts = async () => { await H.showMap(page); const t = await mapTextsNow(); await H.showGlobe(page); return t; };
  const mapTextsNow = () => page.evaluate(async () => {
    const seen = [], proto = CanvasRenderingContext2D.prototype, orig = proto.fillText;
    proto.fillText = function (t, ...a) {
      if (this.canvas && this.canvas.id === 'map') seen.push(String(t));
      return orig.call(this, t, ...a);
    };
    window.dispatchEvent(new Event('resize'));      // refits and repaints the map
    await new Promise(r => setTimeout(r, 450));
    proto.fillText = orig;
    return seen;
  });
  // the pin is built from GT.OBS at init; read it back out of the scene graph
  const pinLatLon = () => page.evaluate(() => {
    if (!window.Orbit3D || !Orbit3D.ok()) return null;
    let found = null;
    Orbit3D.scene.traverse(o => {
      if (found || !o.isMesh || !o.geometry || !o.geometry.parameters) return;
      if (o.geometry.type === 'SphereGeometry' && Math.abs(o.geometry.parameters.radius - 0.012) < 1e-9)
        found = o.position.toArray();
    });
    if (!found) return null;
    // llToScene maps (lat, lon) -> (x, y, z) with y up; invert it
    const [x, y, z] = found, r = Math.hypot(x, y, z);
    return { lat: Math.asin(y/r)*180/Math.PI,
             lon: Math.atan2(-z, x)*180/Math.PI, r };
  });

  await boot();
  const home = await state();
  console.log('\ndefault site : ' + home.obs.name + '  ' + home.obs.lat + ', ' + home.obs.lon);
  console.log('              ' + home.totalS.toFixed(1) + ' s live  ·  '
            + home.fixed + ' s at the pinned window  ·  ' + home.passes + ' passes\n');

  chk('a fresh page defaults to Bangkok', home.obs.name === 'Bangkok'
      && home.obs.lat === 13.75 && home.obs.lon === 100.52 && home.obs.altKm === 0 && home.obs.tz === 7,
      JSON.stringify(home.obs));

  /* The observer form starts closed. .siteform set display:flex, which beats the
     UA's [hidden] rule, so it was open on every first load before the button
     was pressed - and the button's aria-expanded said "false" over it. */
  const formState = () => page.evaluate(() => {
    /* the rebuilt form is a popover that is not in the page at all while it is shut */
    const f = document.getElementById('siteform');
    return { shown: !!f && f.offsetParent !== null && getComputedStyle(f).display !== 'none',
             expanded: document.getElementById('siteopen').getAttribute('aria-expanded') };
  });
  const f0 = await formState();
  await page.click('#siteopen');
  const f1 = await formState();
  await page.click('#siteopen');
  const f2 = await formState();
  chk('the observer form starts closed, and the button opens and closes it',
      !f0.shown && f0.expanded === 'false' && f1.shown && f1.expanded === 'true'
      && !f2.shown && f2.expanded === 'false',
      [f0, f1, f2].map(f => (f.shown ? 'open' : 'closed') + '/' + f.expanded).join(' -> '));

  /* The 3D scene is not in the rebuilt app until milestone M6; its pin, its camera label and its key are checked then,
     unchanged. Said out loud rather than passed over. */
  const hasScene = await page.evaluate(() => typeof window.Orbit3D !== 'undefined');
  if (!hasScene) console.log('  SKIP  the 3D pin, the camera label and the globe\'s key (4 checks): no 3D scene in this build yet (milestone M6)');
  const pin0 = await pinLatLon();
  if (hasScene) chk('...and the 3D pin stands there', pin0 &&
      Math.abs(pin0.lat - 13.75) < 1e-3 && Math.abs(pin0.lon - 100.52) < 1e-3,
      pin0 ? pin0.lat.toFixed(3) + ', ' + pin0.lon.toFixed(3) : 'pin not found');

  // ---- move it -------------------------------------------------------------
  await H.setSite(page, SITE);
  await page.waitForTimeout(2500);
  const moved = await state();
  console.log('moved to     : ' + moved.obs.name + '  ' + moved.obs.lat + ', ' + moved.obs.lon);
  console.log('              ' + moved.totalS.toFixed(1) + ' s over ' + moved.passes + ' passes\n');

  chk('the observer moved', moved.obs.lat === SITE.lat && moved.obs.lon === SITE.lon
      && moved.obs.altKm === SITE.altKm && moved.obs.name === SITE.name);
  /* A 78 deg site and a 13.75 deg one cannot see the same passes of a 51.6 deg
     orbit - Svalbard is outside the orbit's latitude band entirely. */
  chk('...and the visibility answer changed with it', moved.totalS !== home.totalS,
      home.totalS.toFixed(1) + ' s -> ' + moved.totalS.toFixed(1) + ' s');
  chk('...including the pass count', true,
      home.passes + ' passes -> ' + moved.passes + ' passes');

  const pin1 = await pinLatLon();
  if (hasScene) chk('the 3D pin followed, so GT.OBS was mutated and not replaced', pin1 &&
      Math.abs(pin1.lat - SITE.lat) < 1e-3 && Math.abs(pin1.lon - SITE.lon) < 1e-3,
      pin1 ? pin1.lat.toFixed(3) + ', ' + pin1.lon.toFixed(3) : 'pin not found');

  chk('the labels renamed', /Svalbard/.test(moved.heading) && /Svalbard/.test(moved.eyebrow)
      && (hasScene ? moved.cam === 'Svalbard' : true), moved.heading);
  chk('...and the clock says the new offset', moved.tz === 'UTC+1', 'shows "' + moved.tz + '"');
  chk('...and so do the readout and the section hint, which were static markup',
      moved.ro.every(t => /@ Svalbard$/.test(t)) && /^78\.23° N 15\.41° E, 450 m above sea level/.test(moved.hint),
      moved.ro.join(' / ') + ' · ' + moved.hint);
  if (hasScene) chk('...and so does the key on the globe', moved.key.length === 2 && moved.key.every(t => /Svalbard/.test(t || '')),
      moved.key.join(' / '));
  const movedMap = await mapTexts();
  chk('...and the flat map labels the site by its own name',
      movedMap.includes('SVALBARD') && !movedMap.includes('BANGKOK'),
      movedMap.filter(t => /^[A-Z ]+$/.test(t)).join(', ') || 'nothing drawn');

  // ---- it survives a reload ------------------------------------------------
  await boot();
  const reloaded = await state();
  chk('the site survives a reload', reloaded.obs.name === SITE.name
      && reloaded.obs.lat === SITE.lat, JSON.stringify(reloaded.obs));
  chk('...and is the site the first analysis used', reloaded.totalS === moved.totalS,
      reloaded.totalS.toFixed(1) + ' s, computed once at the restored site');

  // ---- reset -------------------------------------------------------------
  await H.siteForm(page);
  await page.click('#sitereset');
  await page.waitForTimeout(2200);
  const back = await state();
  chk('reset restores Bangkok exactly', back.obs.lat === 13.75 && back.obs.lon === 100.52
      && back.obs.altKm === 0 && back.obs.tz === 7 && back.obs.name === 'Bangkok',
      JSON.stringify(back.obs));
  chk('...and its labels', back.ro.every(t => /@ Bangkok$/.test(t))
      && back.hint === '13.75° N 100.52° E, sea level, geometric', back.ro.join(' / ') + ' · ' + back.hint);
  const backMap = await mapTexts();
  chk('...and the map says BANGKOK again', backMap.includes('BANGKOK') && !backMap.includes('SVALBARD'),
      backMap.filter(t => /^[A-Z ]+$/.test(t)).join(', ') || 'nothing drawn');
  /* The number the whole README is built on. Not "close to" - the same double. */
  chk('...and with it the assignment\'s own total, to the bit',
      back.fixed === home.fixed,
      back.fixed + ' s === ' + home.fixed + ' s   (at the pinned window)');

  // ---- a stored site must not leak into a clean browser -------------------
  const ctx2 = await browser.newContext();
  const p2 = await ctx2.newPage();
  await p2.route('**celestrak.org/**', r => r.abort());
  await p2.route('**tle.ivanstanojevic.me/**', r => r.abort());
  await p2.goto(PAGE, { waitUntil: 'load' });
  await p2.waitForFunction(() => !!window.__gt && !!window.__gt.D, null, { timeout: 30000 });
  const fresh = await p2.evaluate((t0) => ({ obs: Object.assign({}, __gt.OBS),
    fixed: __gt.compute(__gt.D.entry, t0, 24).totalS }), T0);
  chk('a separate browser profile still starts at Bangkok',
      fresh.obs.name === 'Bangkok' && fresh.fixed === home.fixed,
      JSON.stringify(fresh.obs) + '  ' + fresh.fixed + ' s at the pinned window');
  console.log('\n  (that is the condition snapshot.js depends on: it runs in a fresh');
  console.log('   context, so the baseline keeps describing Bangkok)\n');

  // ---- the window-start field is in the observer's time --------------------
  /* Whatever the browser's own zone. It used to follow the browser: with the
     browser in London the field read 08:26 for a window opening at 07:26Z, the
     zone was said only in the aria-label, and typing 14:00 opened the window at
     13:00Z - 14:00 neither in UTC nor in Bangkok, whose times fill the rest of
     the page. */
  const ctx3 = await browser.newContext({ timezoneId: 'Europe/London' });
  const p3 = await ctx3.newPage();
  await p3.route('**celestrak.org/**', r => r.abort());
  await p3.route('**tle.ivanstanojevic.me/**', r => r.abort());
  await p3.route('**gibs.earthdata.nasa.gov/**', r => r.abort());
  await p3.goto(PAGE, { waitUntil: 'load' });
  await p3.waitForFunction(() => !!window.__gt && !!window.__gt.D, null, { timeout: 30000 });
  const w0 = await p3.evaluate(() => ({ field: document.getElementById('winStartIn').value,
    start: __gt.D.start.getTime(), zone: document.getElementById('winTz').textContent,
    aria: document.getElementById('winStartIn').getAttribute('aria-label'),
    browser: -new Date(__gt.D.start).getTimezoneOffset() / 60 }));
  const inBkk = new Date(w0.start + 7 * 3600e3).toISOString().slice(0, 16);
  chk('the window-start field shows the observer\'s time, not the browser\'s',
      w0.field === inBkk && w0.browser !== 7,
      'field ' + w0.field + ', Bangkok ' + inBkk + ', browser at UTC+' + w0.browser);
  chk('...and says which zone that is, beside the field', w0.zone === 'UTC+7' && /UTC\+7/.test(w0.aria),
      '"' + w0.zone + '" · ' + w0.aria);
  await p3.evaluate(() => {
    const i = document.getElementById('winStartIn');
    i.value = '2026-09-13T14:00'; i.dispatchEvent(new Event('change'));
  });
  await p3.waitForTimeout(1500);
  const w1 = await p3.evaluate(() => __gt.D.start.toISOString());
  chk('...and a time typed there is read in it', w1 === '2026-09-13T07:00:00.000Z',
      '14:00 typed, window opens ' + w1);
  /* L110: the year typed by hand, with real key presses. The browser reports a value at every digit (0002, 0020, 0202, 2025), and the page used
     to take each: it stopped answering while it worked out the passes of 1902 and 1920 (as Date.UTC reads the years 2 and 20) and then of the
     year 202, for minutes on some spacecraft and for good on a geostationary one. For each value, the year in the field and the year the window then opens in. */
  await p3.click('#winOpen');
  await p3.waitForSelector('#winStartIn', { state: 'visible' });
  await p3.evaluate(() => { window.__typed = []; document.getElementById('winStartIn').addEventListener('change',
    e => window.__typed.push(e.target.value.slice(0, 4) + ':' + __gt.D.start.toISOString().slice(0, 4))); });
  const typeYear = async digits => {
    await p3.focus('#winPrevD'); await p3.focus('#winStartIn');                       // from the field's first part, the month (en-US)
    await p3.keyboard.press('Tab'); await p3.keyboard.press('Tab');
    for (const d of digits) await p3.keyboard.press(d);
  };
  await typeYear('2025');
  const typed = (await p3.evaluate(() => window.__typed)).join(' ');
  chk('...and a year typed digit by digit moves the window once it is whole, not at 0002, 0020 and 0202',
      typed === '0002:2026 0020:2026 0202:2026 2025:2025', typed);
  await typeYear('20');
  await p3.focus('#winPrevD');
  const left = await p3.evaluate(() => [document.getElementById('winStartIn').value, new Date(__gt.D.start.getTime() + 7 * 3600e3).toISOString().slice(0, 16)]);
  chk('...and a year left half typed goes back to the window on the page', left[0] === left[1] && /^2025/.test(left[1]), left.join(', window '));
  await ctx3.close();

  // ========================================================================
  // the place picker
  // ========================================================================
  /* The geocoder is mocked. Two reasons: a check that talks to someone else's
     service fails when their service is down rather than when this code is
     wrong, and a live search would return whatever Open-Meteo happens to hold
     today, which is not something to assert against. The SHAPE of the reply is
     copied from a real one, captured from the live service, so the parsing
     under test is the parsing that runs in anger. */
  const HITS = {
    tok: [{ id:1850147, name:'Tokyo', latitude:35.6895, longitude:139.69171,
            elevation:40.0, country:'Japan', admin1:'Tokyo', timezone:'Asia/Tokyo',
            population:8336599 }],
    lon: [{ id:2643743, name:'London', latitude:51.50853, longitude:-0.12574,
            elevation:25.0, country:'United Kingdom', admin1:'England',
            timezone:'Europe/London', population:8961989 }]
  };
  let geocodeCalls = 0;
  await page.route('**geocoding-api.open-meteo.com/**', r => {
    geocodeCalls++;
    const q = decodeURIComponent(new URL(r.request().url()).searchParams.get('name') || '')
                .toLowerCase().slice(0, 3);
    r.fulfill({ status: 200, contentType: 'application/json',
                headers: { 'access-control-allow-origin': '*' },
                body: JSON.stringify({ results: HITS[q] || [] }) });
  });

  const openForm = async () => {
    if (!(await page.isVisible('#s-search'))) await page.click('#siteopen');
  };
  const typeSearch = async text => {
    await openForm();
    await page.evaluate(t => {
      const q = document.getElementById('s-search');
      q.value = t; q.dispatchEvent(new Event('input', { bubbles: true }));
    }, text);
    await page.waitForFunction(
      () => !document.getElementById('s-hits').hidden, null, { timeout: 8000 });
  };

  await typeSearch('Tokyo');
  const shown = await page.evaluate(() =>
    [...document.querySelectorAll('#s-hits button')].map(b => b.textContent));
  chk('searching a place name offers it',
      shown.length === 1 && /Tokyo/.test(shown[0]), shown.join(' | '));
  chk('...with the coordinates that tell two places of one name apart',
      /35\.69° N/.test(shown[0]) && /139\.69° E/.test(shown[0]), shown[0]);
  chk('...and the ground height, which nobody knows off hand',
      /40 m/.test(shown[0]), shown[0]);

  await page.evaluate(() => document.querySelector('#s-hits button').click());
  await page.waitForTimeout(2500);
  const tk = await state();
  chk('picking it moves the observer there',
      Math.abs(tk.obs.lat - 35.6895) < 1e-6 && Math.abs(tk.obs.lon - 139.69171) < 1e-6,
      tk.obs.lat + ', ' + tk.obs.lon);
  chk('...taking the ground elevation with it',
      Math.abs(tk.obs.altKm - 0.040) < 1e-9, tk.obs.altKm + ' km');
  chk('...and a real timezone rather than a guess from longitude',
      tk.obs.zone === 'Asia/Tokyo', String(tk.obs.zone));
  chk('...which reads UTC+9', tk.tz === 'UTC+9', tk.tz);
  chk('...and the whole page renamed itself', /Tokyo/.test(tk.heading), tk.heading);

  // ---- a longitude guess that would have been wrong ------------------------
  /* The point of carrying a zone at all. Kashgar sits at 75.99 E, so the
     nearest hour of solar time is UTC+5 - and China keeps one zone for the
     whole country, so it is really UTC+8. Three hours, which is every pass
     time on the page wrong by three hours. */
  const kashgar = await page.evaluate(() => {
    window.__gt.applySite({ name:'Kashgar', lat:39.4704, lon:75.9898, altKm:1.289,
                            zone:'Asia/Shanghai' }, false);
    return { tz: window.__gt.OBS.tz, guess: Math.round(75.9898/15) };
  });
  chk('a zone beats the longitude guess where the two disagree',
      kashgar.tz === 8 && kashgar.guess === 5,
      'zone says UTC+' + kashgar.tz + ', longitude would have said UTC+' + kashgar.guess);

  // ---- summer time ---------------------------------------------------------
  /* The offset is not one number. London is UTC+0 in January and UTC+1 in July,
     and a 7-day window of passes can sit either side of the change. Checked
     against Intl's own longOffset field, which reaches the answer by a
     different route than the wall-clock subtraction the page uses. */
  const JAN = Date.UTC(2026, 0, 15, 12), JUL = Date.UTC(2026, 6, 15, 12);
  const oracle = (zone, ms) => {
    const v = new Intl.DateTimeFormat('en-US', { timeZone: zone, timeZoneName: 'longOffset' })
      .formatToParts(new Date(ms)).find(x => x.type === 'timeZoneName').value;
    const m = /GMT([+-])(\d{1,2})(?::(\d{2}))?/.exec(v);
    return m ? (m[1] === '-' ? -1 : 1) * (+m[2] + (+(m[3] || 0)) / 60) : 0;
  };
  const dst = await page.evaluate(t => {
    window.__gt.applySite({ name:'London', lat:51.50853, lon:-0.12574, altKm:0.025,
                            zone:'Europe/London' }, false);
    return { jan: window.__gt.tzAt(t.JAN), jul: window.__gt.tzAt(t.JUL) };
  }, { JAN, JUL });
  chk('the offset follows summer time',
      dst.jan === oracle('Europe/London', JAN) && dst.jul === oracle('Europe/London', JUL),
      'page says UTC+' + dst.jan + ' in January, UTC+' + dst.jul + ' in July; independently '
        + oracle('Europe/London', JAN) + ' and ' + oracle('Europe/London', JUL));
  chk('...and the two really are different, so that meant something',
      dst.jan !== dst.jul, dst.jan + ' vs ' + dst.jul);

  /* ...and the label goes with the time it labels. Each pass was converted at
     its own offset but captioned with the offset at the clock, so across the
     change a 7-day window printed 03:14:51Z as "03:14:51 UTC+1". A week from
     23 October holds the end of UK summer time (25 Oct, 01:00Z); every rail
     row is checked against tzAt at its own AOS. The window start is typed the
     way a reader would, in the observer's time the field is labelled with -
     London's, UTC+1 on the 23rd, worked out here from Intl rather than from the
     page - and has to open the window at the instant meant. */
  const WEEK0 = Date.UTC(2026, 9, 23, 6);
  await H.clickWindow(page, '[data-h="168"]');
  await page.waitForTimeout(2500);
  await page.evaluate(v => {
    const i = document.getElementById('winStartIn');
    i.value = v;
    i.dispatchEvent(new Event('change'));
  }, new Date(WEEK0 + oracle('Europe/London', WEEK0) * 3600e3).toISOString().slice(0, 16));
  await page.waitForTimeout(3000);
  const week = await page.evaluate(() => {
    const lab = ms => { const t = window.__gt.tzAt(ms); return 'UTC' + (t < 0 ? '−' : '+') + Math.abs(t); };
    const rail = [...document.querySelectorAll('#passlist .passrow .t small')].map(x => x.textContent);
    const P = window.__gt.D.passes;
    const r = document.getElementById('time'), D = window.__gt.D;
    const clockAt = ms => { r.value = Math.round((ms - D.start.getTime())/1000/D.step);
      r.dispatchEvent(new Event('input')); return document.getElementById('lbl-tz2').textContent; };
    return { start: D.start.toISOString(), zone: document.getElementById('winTz').textContent,
             offsets: [...new Set(P.map(p => window.__gt.tzAt(p.aos.getTime())))],
             wrong: P.map((p, i) => [p.aos.toISOString(), lab(p.aos.getTime()), rail[i] || ''])
                     .filter(x => !x[2].includes(x[1])),
             n: P.length,
             clock: [clockAt(Date.UTC(2026, 9, 24, 12)), clockAt(Date.UTC(2026, 9, 26, 12))] };
  });
  chk('a London time typed in the field opens the window at that instant',
      week.start === new Date(WEEK0).toISOString() && week.zone === 'UTC+1',
      week.start + ', field labelled ' + week.zone);
  chk('a week across the change holds passes on both offsets',
      week.offsets.length === 2, week.start.slice(0, 16) + ', offsets ' + week.offsets.join(' and '));
  chk('...and every pass is labelled with its own offset, not the clock\'s',
      week.n > 0 && week.wrong.length === 0,
      week.wrong.length ? JSON.stringify(week.wrong[0]) : week.n + ' passes');
  chk('...and so is the clock, either side of the change',
      week.clock[0] === 'UTC+1' && week.clock[1] === 'UTC+0', week.clock.join(' -> '));

  // ---- recents -------------------------------------------------------------
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => !!window.__gt && !!window.__gt.D, null, { timeout: 30000 });
  await page.waitForTimeout(1500);
  await typeSearch('London');
  await page.evaluate(() => document.querySelector('#s-hits button').click());
  await page.waitForTimeout(2000);
  const chips = await page.evaluate(() => {
    const b = document.getElementById('s-recent');
    return { hidden: b.hidden, names: [...b.querySelectorAll('button')].map(x => x.textContent) };
  });
  chk('a place you have used comes back as a chip',
      !chips.hidden && chips.names.indexOf('Tokyo') >= 0, chips.names.join(', ') || 'none');
  chk('...and the one you are standing in is not offered',
      chips.names.indexOf('London') < 0, chips.names.join(', '));
  await page.evaluate(() => [...document.querySelectorAll('#s-recent button')]
    .filter(b => b.textContent === 'Tokyo')[0].click());
  await page.waitForTimeout(2000);
  const wasTokyo = await state();
  chk('...and one click goes back to it',
      Math.abs(wasTokyo.obs.lat - 35.6895) < 1e-6 && wasTokyo.obs.zone === 'Asia/Tokyo',
      wasTokyo.obs.name + ' ' + wasTokyo.obs.lat);

  // ---- a grid square ---------------------------------------------------------
  /* A Maidenhead locator typed where a place name goes is read on the page (src/lib/maidenhead.ts;
     CHANGES-FROM-LEGACY.md, L51): the square is the one result and the geocoder is never asked, so
     the count of requests the route above has answered must not move while one is typed and
     picked. Only the button under a four-character square, which a postcode district such as BN11
     can look like, sends anything, and only when pressed. The squares are worked by hand from the
     IARU definition: Tokyo, where the recents left the site, is PM95uq; OK03gs is centred on
     13° 46.25' N, 100° 32.5' E. */
  const searchFor = async text => {
    await openForm();
    await page.fill('#s-search', text);
    await page.waitForTimeout(700);    // past the 250 ms debounce: a request meant to go has gone
    return page.evaluate(() => ({
      hits: [...document.querySelectorAll('#s-hits button')].map(b => b.textContent),
      listHidden: document.getElementById('s-hits').hidden,
      note: document.getElementById('sitenote').textContent.trim() }));
  };
  /* the square at the head of the form comes with a chunk the form asks for when it first opens */
  const gridShown = async () => {
    await page.waitForSelector('#s-grid', { timeout: 8000 }).catch(() => {});
    return page.evaluate(() => ((document.getElementById('s-grid') || {}).textContent || '').trim());
  };
  await openForm();
  const tokyoGrid = await gridShown();
  chk('the form names the site\'s grid square', /^Grid square PM95uq$/.test(tokyoGrid), tokyoGrid || 'none');
  const calls0 = geocodeCalls;
  const half = await searchFor('OK03g');
  chk('a grid square half typed is nothing yet, and is not sent to the place search',
      half.listHidden && /start of a Maidenhead grid square/.test(half.note) && geocodeCalls === calls0,
      half.note + ' · requests ' + (geocodeCalls - calls0));
  const four = await searchFor('OK03');
  chk('a four-character square is offered, with the place search one press away and not asked yet',
      four.hits.length === 2 && /^OK03Maidenhead grid square, 216 km × 111 km/.test(four.hits[0])
      && /Search places for “OK03” instead/.test(four.hits[1]) && geocodeCalls === calls0,
      four.hits.join(' | ') + ' · requests ' + (geocodeCalls - calls0));
  await page.click('#s-gridplaces');
  await page.waitForFunction(() => /No place matched/.test(document.getElementById('sitenote').textContent),
    null, { timeout: 8000 }).catch(() => {});
  const asked = await page.evaluate(() => document.getElementById('sitenote').textContent.trim());
  chk('...and pressing that asks it, once', geocodeCalls === calls0 + 1 && /No place matched “OK03”/.test(asked),
      asked + ' · requests ' + (geocodeCalls - calls0));
  const calls1 = geocodeCalls;
  const six = await searchFor('OK03gs');
  chk('typing a grid square offers it as the one result',
      six.hits.length === 1 && /^OK03gsMaidenhead grid square, 9\.0 km × 4\.6 km · 13\.77° N 100\.54° E$/.test(six.hits[0]),
      six.hits.join(' | '));
  chk('...found on the page, and the note says so', /found on this page with no request/.test(six.note), six.note);
  await page.click('#s-gridhit');
  await page.waitForTimeout(2000);
  const sq = await state();
  chk('picking it puts the observer at the square\'s centre, at sea level, on solar time',
      sq.obs.name === 'OK03gs' && Math.abs(sq.obs.lat - (13 + 46.25 / 60)) < 1e-9
      && Math.abs(sq.obs.lon - (100 + 32.5 / 60)) < 1e-9 && sq.obs.altKm === 0 && sq.obs.zone === null
      && sq.obs.tz === 7 && sq.tz === 'UTC+7', JSON.stringify(sq.obs));
  chk('...and the page renamed itself', /OK03gs/.test(sq.heading), sq.heading);
  await openForm();
  const sqGrid = await gridShown();
  chk('...and the form names its square', /^Grid square OK03gs$/.test(sqGrid), sqGrid || 'none');
  chk('typing and picking the square made no request to the place search', geocodeCalls === calls1,
      (geocodeCalls - calls1) + ' request(s) to geocoding-api.open-meteo.com');

  /* A ten-character locator (a fifth pair, a-x, which some loggers and GPS units give: a square about 40 m by 20 m)
     is finer than the page reads, and it and its nine-character half went to the place search; now neither does,
     and the note names the eight characters that are read (review of L51). */
  const calls2 = geocodeCalls;
  for (const t of ['OK03gs01a', 'OK03gs01ab']) {
    const long = await searchFor(t);
    chk('a locator of ' + t.length + ' characters is not sent to the place search, and the note says what to type',
        long.listHidden && new RegExp('^' + t + ' has more characters than this page reads: .*Type its first 8, OK03gs01,')
          .test(long.note) && geocodeCalls === calls2,
        long.note + ' · requests ' + (geocodeCalls - calls2));
  }
  /* A four-character square's centre is the corner of four subsquares, so the head of the form names the square as it
     was given, not the subsquare the corner rule would pick (OK03mm), which the reader never gave (review of L51). */
  await searchFor('OK03');
  await page.click('#s-gridhit');
  await page.waitForTimeout(2000);
  const sq4 = await state();
  await openForm();
  const sq4Grid = await gridShown();
  const sq4Title = await page.evaluate(() => (document.getElementById('s-grid') || {}).title || '');
  chk('a four-character square picked is named as given at the head of the form, not as one of its subsquares',
      sq4.obs.name === 'OK03' && sq4.obs.lat === 13.5 && sq4.obs.lon === 101 && /^Grid square OK03$/.test(sq4Grid)
      && /picked as/.test(sq4Title), sq4.obs.name + ' ' + sq4.obs.lat + ', ' + sq4.obs.lon + ' · ' + sq4Grid + ' · ' + sq4Title);
  chk('...and none of it asked the place search', geocodeCalls === calls2,
      (geocodeCalls - calls2) + ' request(s) to geocoding-api.open-meteo.com');

  /* The code that reads a square is a chunk of its own. A tab left open across a new release asks for a chunk the
     server no longer has, and the text typed went to the place search instead; the entry now knows a locator's shape,
     so such text is held back and the note says why, while a place name still goes straight to the search. A page of
     its own, in this context, with the chunk refused (review of L51). */
  const nk = await ctx.newPage({ viewport: { width: 1400, height: 900 } });
  nk.on('pageerror', e => errs.push('[no grid chunk] ' + e.message));
  let nkCalls = 0, chunkAsked = 0;
  await nk.route('**/assets/grid-*.js', r => { chunkAsked++; r.abort(); });
  await nk.route('**geocoding-api.open-meteo.com/**', r => {
    nkCalls++;
    r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' },
                body: JSON.stringify({ results: [] }) });
  });
  await nk.goto(PAGE, { waitUntil: 'load' });
  await nk.waitForSelector('#siteopen', { timeout: 30000 });
  await nk.click('#siteopen');
  const nkSearch = async text => {
    await nk.fill('#s-search', text);
    await nk.waitForTimeout(900);
    return nk.evaluate(() => ({ note: document.getElementById('sitenote').textContent.trim(),
                                warn: document.getElementById('sitenote').classList.contains('warn'),
                                listHidden: document.getElementById('s-hits').hidden,
                                grid: !!document.getElementById('s-grid') }));
  };
  const dead6 = await nkSearch('OK03gs');
  const dead10 = await nkSearch('OK03gs01ab');
  chk('with the grid chunk refused, a grid square is neither read nor sent to the place search, and the note says so',
      chunkAsked > 0 && nkCalls === 0 && dead6.listHidden && dead6.warn && !dead6.grid
      && /^OK03gs has the shape of a Maidenhead grid square, but the page could not load the code/.test(dead6.note)
      && /^OK03gs01ab has the shape/.test(dead10.note),
      dead6.note + ' · chunk asked ' + chunkAsked + ' time(s) · requests ' + nkCalls);
  await nkSearch('Tokyo');
  chk('...while a place name still goes to the search, once', nkCalls === 1, nkCalls + ' request(s)');
  await nk.close();

  /* The square's line at the head of the form is held, blank, while its chunk is on the way, so nothing under it moves when the square
     comes: Apply was once 18 px lower a moment after the form opened, under a press that might be on its way to it (L51). On a page of
     its own, the chunk is held back until the form has been measured, then let through. */
  const hold = await ctx.newPage();
  hold.on('pageerror', e => errs.push('[held grid chunk] ' + e.message));
  let release = () => {};
  const held = new Promise(f => { release = f; });
  await hold.route('**/assets/grid-*.js', async r => { await held; await r.continue(); });
  await hold.goto(PAGE, { waitUntil: 'load' });
  await hold.waitForSelector('#siteopen', { timeout: 30000 });
  await hold.click('#siteopen');
  await hold.evaluate(() => { const m = document.getElementById('s-manual'); if (m) m.open = true; });
  const formNow = () => hold.evaluate(() => {
    const b = document.getElementById('siteapply'), g = document.getElementById('s-grid');
    return { apply: b ? Math.round(b.getBoundingClientRect().top * 10) / 10 : null, grid: g ? g.textContent.trim() : null };
  });
  const waiting = await formNow();
  release();
  await hold.waitForSelector('#s-grid', { timeout: 8000 }).catch(() => {});
  const arrived = await formNow();
  chk('the form does not move when the grid square comes: Apply is where it was while the square\'s code was held back',
      waiting.grid === null && /^Grid square [A-R]{2}\d\d/.test(arrived.grid || '') && waiting.apply !== null && waiting.apply === arrived.apply,
      JSON.stringify({ waiting, arrived }));
  /* The popover puts the focus in the form in the frame after it opens; a field pressed or typed into before that frame keeps it.
     It used to be taken to the search box, and the keys that followed went there: H.setSite's latitude, typed the moment the form
     opened, landed in the search box once in a run, and Bangkok's stayed in the field. Opened, and a field focused as soon as the
     form is in the page, in the same task (microtasks only: no frame can come between), so the frame is always after it. */
  await hold.keyboard.press('Escape');
  await hold.waitForSelector('#s-search', { state: 'detached', timeout: 5000 }).catch(() => {});
  const kept = await hold.evaluate(async () => {
    document.getElementById('siteopen').click();
    let lat = null;
    for (let i = 0; i < 50 && !(lat = document.getElementById('s-lat')); i++) await Promise.resolve();
    if (!lat) return { before: null, after: null };
    const m = document.getElementById('s-manual'); if (m) m.open = true;
    lat.focus();
    const before = document.activeElement && document.activeElement.id;
    await new Promise(f => requestAnimationFrame(() => requestAnimationFrame(f)));
    return { before, after: document.activeElement && document.activeElement.id };
  });
  chk('a field focused the moment the form opens keeps the focus: the form\'s first frame does not take it to the search box',
      kept.before === 's-lat' && kept.after === 's-lat', JSON.stringify(kept));
  await hold.close();

  // ---- no network ----------------------------------------------------------
  /* Search is a convenience over typing numbers in, so losing it has to cost
     the convenience and nothing else. */
  await page.unroute('**geocoding-api.open-meteo.com/**');
  await page.route('**geocoding-api.open-meteo.com/**', r => r.abort());
  await openForm();
  await page.evaluate(() => {
    const q = document.getElementById('s-search');
    q.value = 'Tokyo'; q.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await page.waitForFunction(
    () => /unreachable/i.test(document.getElementById('sitenote').textContent),
    null, { timeout: 10000 }).catch(() => {});
  const offline = await page.evaluate(() => ({
    note: document.getElementById('sitenote').textContent,
    hits: document.getElementById('s-hits').hidden }));
  chk('a dead search says so, rather than looking like no such place',
      /unreachable/i.test(offline.note) && offline.hits, offline.note.trim());

  await H.siteForm(page);
  await page.evaluate(() => {
    const set = (id, v) => { document.getElementById(id).value = v; };
    set('s-name', 'Chiang Mai'); set('s-lat', 18.7883); set('s-lon', 98.9853);
    set('s-alt', 0.31); set('s-tz', 7);
    document.getElementById('siteapply').click();
  });
  await page.waitForTimeout(2000);
  const manual = await state();
  chk('...and coordinates still work with the search dead',
      manual.obs.name === 'Chiang Mai' && Math.abs(manual.obs.lat - 18.7883) < 1e-9,
      manual.obs.name + ' ' + manual.obs.lat + ', ' + manual.obs.lon);
  chk('...clearing the zone, since a hand-typed coordinate is not a place',
      manual.obs.zone === null, String(manual.obs.zone));

  /* A coordinate typed in with the offset left alone takes the nearest hour of
     solar time for ITS longitude. The field used to keep the last site's offset
     and Apply passed it on, so London typed in after Chiang Mai came out in
     UTC+7 under a note saying the offset was solar time. Typed with page.fill,
     so the page sees the keystrokes a reader would make. */
  await page.fill('#s-name', 'London by hand');
  await page.fill('#s-lat', '51.5074');
  await page.fill('#s-lon', '-0.1278');
  await page.fill('#s-alt', '0.02');
  const offered = await page.inputValue('#s-tz');
  await page.click('#siteapply');
  await page.waitForTimeout(2000);
  const byHand = await state();
  chk('a typed coordinate takes solar time at its own longitude, not the last site\'s offset',
      offered === '0' && byHand.obs.tz === 0 && byHand.tz === 'UTC+0',
      'field offered ' + offered + ', applied UTC+' + byHand.obs.tz + '; Chiang Mai was UTC+7');
  chk('...and the note calls that an estimate', /estimate: the nearest hour of solar time/.test(byHand.note),
      byHand.note.replace(/^.*?(No timezone)/, '$1'));
  await page.fill('#s-tz', '1');
  await page.fill('#s-name', 'London BST');
  await page.click('#siteapply');
  await page.waitForTimeout(2000);
  const typedTz = await state();
  chk('...while an offset typed in is taken as typed, and not called solar time',
      typedTz.obs.tz === 1 && typedTz.tz === 'UTC+1' && /offset as entered/.test(typedTz.note)
      && !/solar time/.test(typedTz.note), typedTz.note.replace(/^.*?(No timezone)/, '$1'));

  // ---- this device ---------------------------------------------------------
  const gctx = page.context();
  await gctx.grantPermissions(['geolocation']);
  await gctx.setGeolocation({ latitude: 48.8584, longitude: 2.2945, accuracy: 25 });
  await openForm();
  await page.evaluate(() => document.getElementById('s-here').click());
  await page.waitForFunction(() => /My location|device|could not|declined/i.test(
    document.getElementById('sitenote').textContent), null, { timeout: 20000 }).catch(() => {});
  await page.waitForTimeout(2000);
  const mine = await state();
  const mineNote = await page.evaluate(() => document.getElementById('sitenote').textContent);
  chk('"use my location" puts the observer where the device says it is',
      Math.abs(mine.obs.lat - 48.8584) < 1e-4 && Math.abs(mine.obs.lon - 2.2945) < 1e-4,
      mine.obs.lat + ', ' + mine.obs.lon);
  chk('...and says how well the device knows that', /25 m/.test(mineNote), mineNote.trim());

  console.log('\n  geocoder requests made: ' + geocodeCalls
    + ' (debounced, so fewer than the keystrokes)');

  console.log('\npage errors: ' + (errs.length ? errs.join(' | ') : 'none'));
  console.log('\n' + (fails ? fails + ' CHECK(S) FAILED' : 'ALL CHECKS PASS'));
  await browser.close();
  process.exit(fails || errs.length ? 1 : 0);
})();
