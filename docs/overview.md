# The pages, what they fetch, and where the code is

[Back to the README](../README.md#documentation)

## Ground Track Console

Read a Two-Line Element set, report the Keplerian elements, propagate and plot a day of ground
track, and total the time a spacecraft is visible from Bangkok above a 5° elevation mask.

That was the assignment. The program outgrew it: the same engine now runs a Moon-centred console,
because the central body was the only part of it that was Earth-specific, and
a mission planner has taken in the Earth–Moon libration-point view, for any pair of bodies.

| | |
|---|---|
| **Ground track console** | https://sattrackslop.vercel.app |
| **Lunar track console** *(testing)* | https://sattrackslop.vercel.app/moon-track.html |
| **Mission planner** *(testing)*, with the Earth–Moon system's Lagrange points | https://sattrackslop.vercel.app/mission.html |

The Earth console is a Svelte 5 and TypeScript app built with Vite 8, so, unlike the page it
replaced, it has a build step and cannot be opened from disk: ES modules and the data files it
fetches need an origin. `npm ci`, then `npm run dev` (Vite on port 5173, with the cache API on
3001 beside it), or `npm run build` and `npm run preview` (port 4173); [**Running it**](running-and-checks.md#running-it) has the
rest. It needs no server of its own, though: `dist/` is static files, and the cache API in
`server/` is optional. Every difference from the old page is listed, with its reason, in
`CHANGES-FROM-LEGACY.md`. The lunar track console is the plain scripts it always was, in
`public/`, copied to `dist/` as it is, and it still opens from disk; beside it, the Earth–Moon
page's address is a stub to the planner now. The satellite catalogue, the
coastlines, the Blue Marble imagery and the city lights, the mission planner's Moon and the lunar
ephemerides ship with the pages. What they fetch, and what happens without it:

- **On load, from cdnjs, on the lunar track console only:** `three.js` r128 for its 3D view, which
  falls back to the flat map without it. It pins it by a Subresource Integrity hash as well as by
  version, so a changed file is refused rather than run. The Earth page loads no script
  from anyone else: `satellite.js` 6.0.1, the SGP4 it cannot work without, and `three.js` r128 are
  bundled from npm at exactly those versions, and the lockfile pins their tarballs by hash.
- **On load, optional:** on the lunar track console, the webfonts from Google Fonts (system fonts
  otherwise); the Earth page's fonts are files of its own. On the Earth page, the current element
  set for the spacecraft on screen (never for an orbit you designed yourself), from the page's own
  cache API, `/api/tle/<n>`, if one answers as itself (see [**Staying current**](staying-current.md#staying-current)), and otherwise
  from CelesTrak's `gp.php` (its OMM first, then its lines) with `tle.ivanstanojevic.me` as the
  fallback (Space-Track is asked by the cache API only, never by the page), asked for when a
  spacecraft is put on screen and every three hours while it stays there; an answer is reused for
  three hours and a failure retried after five minutes (the embedded snapshot otherwise; never
  under `?tle=embedded`, which asks no one for an element set, the page's own API included). On
  the lunar track page, the LRO surface mosaic from NASA Moon Trek (a surface painted from the
  feature list otherwise). The mission planner draws the same mosaic from a copy of its own, baked
  once (`npm run moon:map`), and asks Moon Trek nothing. The Earth–Moon page's stub fetches nothing.
- **Only when asked:** an object's element-set history for the decay forecast, from the page's own
  cache API, `/api/history/<n>`, if one answers as itself (see [**Staying current**](staying-current.md#staying-current)), and
  otherwise from CelesTrak's `graph-orbit-data.php`; a place-name search from Open-Meteo's
  geocoder (a Maidenhead grid square typed into the same box is read on the page and asks
  nobody); and yesterday's VIIRS true colour from NASA GIBS, if *Yesterday's clouds* is picked
  (the drawn coastlines otherwise), and its Blue Marble at 500 m for the ground in view when you
  come close on the *Realistic* surface (never on a slow connection or with Save-Data); and, in the
  AR view, CelesTrak's list of the brightest satellites, once its sky is dark or its *Find* is opened
  (never under `?tle=embedded`; the view shows the one spacecraft otherwise). The
  globe as it opens asks nobody for anything: the Blue Marble, the realistic surface's own maps
  and the city lights (`citylights-2048.jpg`, the VIIRS 2012 night-lights mosaic, saved once from
  GIBS on 2026-10-08) ship with the page. On a phone or tablet, the AR view asks the device, not a
  server, for its rear camera, its motion sensors and (if *Use my location* is pressed) its
  position; the radar view asks for the motion sensors alone. The camera's picture is shown under
  the sky by the browser, is drawn into none of the view's own canvases and goes nowhere, until
  *Snap* is pressed: then it is drawn once, into the picture that button makes, which the page
  hands to the phone's share sheet or to a download and sends nowhere itself (see [**Snap**](ar-sky-view.md#snap), in
  [*The sky through the phone*](ar-sky-view.md#the-sky-through-the-phone)). The sensor readings are neither kept nor sent; a position taken
  with *Use my location* becomes the observer, saved in this browser the way the console's own
  *Use my location* saves it.

## What's here

The console, the mission planner and the embed are built from `src/`; the lunar track console is
plain scripts in `public/`. They share one core, which exists in two forms: the classic scripts in
`public/core/`, which the lunar track page loads, and the Earth half of them ported to TypeScript
in `src/lib/core/`, which the Earth console is built from. A permanent test
(`tests/lib/core-equivalence.test.ts`) holds the two bit for bit equal. The layout says which is
which:

```
index.html          Earth ground track, elements, Bangkok visibility, decay forecast,
                    and orbits you design yourself. Vite's entry: it takes a build, and
                    does not open from disk
mission.html        the mission planner, a build of its own (vite.mission.config.ts)
embed.html          one spacecraft for another page's <iframe>, a build of its own too
                    (vite.embed.config.ts)
public/moon-track.html
                    Moon-centred: lunar orbiters and landing sites
public/moon.html    the Earth–Moon page's address: a stub to the planner's Lagrange points

src/                the Earth console's source: Svelte 5 + TypeScript
  main.ts             mounts App.svelte; the test surface (testing/surface.ts, which the
                      suites drive as window.__gt) is a lazy chunk, fetched only when
                      window.__GT_TEST__ is set
  styles/             the tokens (colour, type, space; light and dark), the base, the fonts
  lib/                plain TypeScript, no framework and no page state
    core/               the body-agnostic half: the Earth's, ported from public/core/
      body.ts             what is a property of the CENTRAL BODY — rotation,
                          sub-satellite point, look angles, radii, mu
      propagator.ts       what is a property of HOW A THING MOVES — SGP4 for Earth TLEs
      sun.ts              where the Sun is, and where it is overhead (from the old
                          page's inline script, not from public/core/)
      moon.ts, lunar.ts,  the Moon pages' ephemeris, orientation and two-body track, ported
      moon-body.ts,       word for word
      kepler-track.ts
    analysis/           elements, ground track, passes, the optics, the Doppler shift, the
                        frequency to tune to (tune.ts) and what to send and where to listen
                        through a transponder (transponder.ts)
    catalogue/          reading the catalogue; ranking what the picker offers; its other names; the
                        watchlist
    text/               the sentences the page builds from its numbers, and the glossary, as data
    net/                the element sets (the page's own cache API first, then CelesTrak and its
                        mirror, as the old page asked them) and the decay histories (the API,
                        then CelesTrak)
    export/             the CSV and the calendar, and one pass's calendar on its own
    data/               the downlink table's lookups (the table is data/transmitters.json), the
                        loader of the other names (data/aliases.json), and the uplink and
                        transponder table's (data/transponders.json, which the transponder
                        calculator's store fetches); the country borders' (data/borders-*.json)
    shims/              the entries scripts/build-shims.mjs bundles for the Node suites
    planner/            the planner, the Professor and the decay model, moved from the old page's
                        files with their arithmetic untouched
      planner.ts          your own orbits, the maths: typed mean elements to a Two-Line
                          Element set, validation, the matched B*, the eleven presets
      advisor.ts          the Professor's numbers: the kernels, the lifetime model and
                          the dictionary of figures worked out for an orbit
      advisor-copy.ts     the Professor's words: 87 items, each one condition and one text
      lifetime.ts         orbital decay and re-entry forecasting
      custom.ts           the reader's own orbits, from the old page's inline script, as
                          pure functions
    ar/
      wmm.ts              the World Magnetic Model 2025: how far a compass's north is
                          from true north, at the observer
      skyar.ts            the AR view's maths: the phone's orientation as a camera,
                          the projection, the iPhone's compass
      radar.ts            the radar: the sky as a polar plot with the phone's aim in
                          blue (the camera's, or the phone's head), drawn from the pose
                          the view already has; a corner of the AR view, or all of the
                          radar view
      snap.ts             Snap: one picture of what the screen shows, made when the
                          reader presses the button and handed to the share sheet or
                          to a download (share.ts, which the one-pass calendar file
                          uses too)
      arview.ts           the AR view and the radar view: the motion sensors, the rear
                          camera (not in the radar view), and the sky drawn over the
                          picture
      atlas.ts            the sky atlas's controller in the view: what is drawn, tapped,
                          found and followed (a chunk of its own, with sky/ below)
      skypaint.ts         the drawn sky: the air, the ground, the stars, the Moon
    sky/                the atlas's maths and tables: a direction among the stars as the
                        observer sees it (frame.ts), the planets (orbits.ts, planets.ts,
                        jupiter.ts), rising and setting (rise.ts), the satellites overhead and
                        the night's passes (overhead.ts), names and search (names.ts, find.ts),
                        the drawing (paint.ts), and the baked tables (atlas-data.ts)
    decay/              the model of the decay comparison
    models/             the close-up's 3D models: which spacecraft wears which, how one flies, and
                        the check of a reader's own file
    embed/              the embed's address and its builder's observer
    mission/            the mission planner's maths: conics, Lambert, patched conics, transfers,
                        porkchops, the planets, their moons and the small bodies
    maidenhead.ts       reading a grid square (gridshape.ts only knows the shape of one)
    forget.ts           what the page keeps in the browser, and forgetting it
    share.ts            handing a file the page made to the reader: the share sheet
                        where the browser takes it, a download where it does not
    places.ts           finding the observer: place search, this device, timezones
    observer.ts         where the observer is, and how that is remembered
    gt.ts               the DOM-free half of the test surface, which the gate measures
  state/              the stores (Svelte runes): app, clock, custom, live, life, prefs,
                      report, doppler, wall, watch, the transponder calculator's (lazy);
                      url.ts, shortcuts.ts, storage.ts; and the one engine, the network's
                      wiring and the planner's modules
  components/         the page's parts
    shell/              the app bar, the spacecraft picker, the observer chip, the theme toggle
    stage/              the globe and its controls, and the flat map
    rail/               the answer rail: the passes, the orbit, the element set's source; the
                        live Doppler line and, at its end, the transponder calculator (a chunk
                        of its own, xpdr.ts and TransponderPanel.svelte)
    transport/          the clock and the window
    report/             the written report: elements, ground track, passes, decay, method,
                        terms, and the Professor's notes
    planner/            the planner and the Professor
      plannerui.ts        the planner's form, the Professor's panel, the saved list, and
                          the Professor's section on the spacecraft on screen (the old
                          controller, ported; its markup is the .svelte files beside it)
    ar/                 the AR view, and the page's side of it
    closeup/            the close-up's card, how the model flies, a reader's own model
    share/              the embed's builder
    ui/                 the primitives: buttons, popovers, tabs, icons
  scene/              the 3D globe (three r128, imperative, not Svelte)
    orbit3d.ts          the WebGL globe
    orbitviz.ts         orbital-element vectors, stars, constellations, planets
    globetex.ts         NASA imagery for the globe's surface: the Blue Marble and the night
                        lights from src/assets/globe/, the dated layers from GIBS
    realism.ts          the realistic globe (with realism-detail.ts, its close-up tiles, and
                        realsky.ts, the sky behind it)
    closeup-pass.ts     the spacecraft's 3D model, drawn close up
    also3d.ts,          the spacecraft shown together, and the country borders
    borders3d.ts
  mission/            the mission planner's page: its stores, scene, components and worker
  embed/              the embed's page
  testing/            the test surface
  assets/             the globe's pictures (globe/), the sky's (sky/), the 3D models (models/) and
                      the planner's Moon (mission/)

public/             what the build copies to dist/ as it is: the lunar track console and
                    the Earth–Moon page's stub above, the scripts the first of them loads,
                    favicon.svg, and sky-licences.txt, the credits of the AR view's sky
  core/               the body-agnostic half, whole: the Earth's and the Moon's
    body.js             the central body, Earth and Moon (the Earth's half is body.ts)
    propagator.js       SGP4 for Earth TLEs, Kepler and daily-anchored for everything else
  moon/
    moondata.js         baked lunar orbiter ephemerides, landing sites, features
    moon3d.js           the lunar track console's 3D scene
  clouds/             the realistic globe's cloud tiles, 4,000 of them, at 2 and 1 km a pixel

server/, shared/    the cache API (Elysia): GET /api/health, /api/tle/:norad,
                    /api/history/:norad and the mission planner's /api/horizons/:probe; and
                    the code the browser and the server share
serve.ts            runs the API on a port (3001 unless PORT says otherwise)
data/               catalogue.txt (+ .meta.json): the 2,158 element sets; world.json: the
                    coastlines; transmitters.json: downlink frequencies; transponders.json:
                    uplinks, passbands and tones; aliases.json: the spacecraft's other names
                    (all three from SatNOGS DB); satcat.json: each object's type and purpose;
                    WMM.COF: NOAA's magnetic model; borders-*.json: the country borders; and the
                    mission planner's: de440/ (the Sun and planets), moons.json,
                    small-bodies.json and known-craft.json (real masses and engines)

scripts/            extract-data (the data files, from what the old page carried inline),
                    build-shims (esbuild bundles of the library for the Node suites),
                    check-deps (the layer rule), csp (the page's inline script against the
                    hash in vercel.json), legacy-manifest (pins the old page's files),
                    compare-planner-markup (the planner's markup against the old page's)
  bake/             the Python that made the globe's and the sky's pictures, the cloud tiles
                    and the star tables, once, from files kept outside the repository
  models/           the Blender scripts that made the 3D models, and KNACKSAT-2's plate
tests/              Vitest, a folder to a layer: lib, state, components, scene, net, shared,
                    server, mission; and data, build (what the bundle holds) and moon (the lunar
                    track console unchanged, the Earth–Moon page's stub)
verification/       run.js, which runs every stage and prints one table, and:
  gate/             the regression gate (regress.js against baseline.json, measured by
                    snapshot.js) and, made from the old page, what the rebuilt one is held
                    to: golden.json (its prose) and ab3d/ (its 3D scene)
  suites/           verify.js and the browser suites (verify-*.js, axe, perf, screens),
                    which serve the build over http through lib/harness.js
  reference/        the independent second implementation (core.js, propagate.js), the Sun as
                    NOAA has it (noaa-sun.js), an integrator and a Lambert solver for the planner, the
                    pinned satellite.min.js the old page loaded, and the Earth–Moon page's
                    lunar.js (ELP-2000 and the libration points), which the planner's port is
                    held to
  fixtures/         the inputs the suites read: catalog.txt, WMM.COF and NOAA's test values,
                    resource.txt, the behaviour and mutant lists
  tools/            not stages: the data fetchers, the mutation runners, check-behaviours, the
                    decay forecast's backtest (on history pages saved in a folder)
  lib/              the harness, the layout probe, the perf server, advisor-copy-checks,
                    the decay comparison's seed

docs/               this account of the project, a page to a subject, and the README's pictures
wiki/, raw/         a cross-referenced knowledge base about the project, and its pattern

vercel.json         frontend-only: the build, immutable /assets, nosniff, no-referrer, a
                    Permissions-Policy, and a report-only CSP that names the page's one
                    inline script by hash

legacy/             deleted at the cutover. The old page lives in git at the tag
                    `legacy-earth-console` (main@4eadd7a). To run a suite against it:
                    `git worktree add legacy legacy-earth-console`, then
                    `GT_TARGET=legacy node verification/suites/<suite>.js`. Three of the scripts
                    above (extract-data, legacy-manifest, compare-planner-markup) read it too.
```

The dependency graph is one-way, and `npm run check:deps` holds it: the components import the
stores, the stores import `lib/`, `lib/` imports only `shared/` (the one thing it takes from
`server/` is a type), the scene imports `lib/`, and the server imports `shared/` only. Pages
depend on `core/`, `core/` depends on nothing. No file in `src/` is loaded by the lunar track console, and
no file in `public/moon/` is loaded by the Earth page.

### Status

The Earth console is the finished piece: it answers the assignment and is held to a
bit-identical regression gate on every change.

**The lunar track console is marked *testing* in its own masthead**, as the Earth–Moon page was,
and the badge names the actual reasons rather than hedging. It is not covered by that gate; the
lunar ephemerides are baked
at build time and frozen, because Horizons sends no CORS header and a browser cannot re-fetch
them; positions agree with Horizons to about a kilometre and a half near a daily anchor and tens
of kilometres between them, and Horizons is itself predicting past each record's last tracking
data; and two of the five spacecraft have no published ephemeris at all. The page computes and
shows its own staleness: how long ago the data was baked, and which craft runs out of coverage
first, so the warning cannot go out of date unseen.
