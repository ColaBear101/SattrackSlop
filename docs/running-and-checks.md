# Running it

[Back to the README](../README.md#documentation)

**The lunar track console needs nothing; the Earth console needs a build.** The console is a
Svelte 5 and TypeScript app bundled by Vite 8, and a browser will not load its modules from a file,
so `index.html` opened from disk does not run. The lunar track console is the old plain scripts,
served from `public/` as they were, and opens from disk as it always did (its links back to the
Earth console only find it on a server, as the Earth–Moon page's stub only finds the planner on
one):

```
public/moon-track.html
```

Several of the checks drive a real browser through Playwright, which was once required with nothing
declaring it, so running the gate on a fresh clone meant setting `NODE_PATH` by hand. It is declared
now, and a fresh clone needs, once:

```
npm ci                            # the exact versions package-lock.json names
npx playwright install chromium   # the browser the checks drive; only the checks need it
```

It wants Node `^20.19.0 || >=22.12.0`, which is `engines` in `package.json` and Vite 8's own
requirement; Vitest 5 narrows that to 22.12, 24 and 26 and later, so the unit tests want one of
those. Every dependency is pinned exactly and `.npmrc` keeps it so, because the gate is
bit-identical and the globe's colours are tuned to three.js r128. Then:

```
npm run dev          # Vite on http://127.0.0.1:5173, and the cache API on :3001 beside it
npm run build        # the production build, into dist/
npm run preview      # dist/ on http://127.0.0.1:4173
npm run serve        # the cache API alone, on 127.0.0.1:3001
npm run build:site   # the console, the mission planner and the embed page, as the deploy builds them
```

`dev:web` and `dev:api` start the two halves of `dev` on their own. `preview` proxies `/api` to the
same port, so `npm run serve` in a second terminal gives a preview a cache API. With nothing
answering behind `/api`, as under a preview that has none beside it or on the deploy `vercel.json`
describes, the page asks CelesTrak and the mirror itself (see [*Staying current*](staying-current.md#staying-current)).

The page opened with `?tle=embedded` (`http://127.0.0.1:5173/?tle=embedded`) is the assignment
snapshot: the embedded element sets, each window at its set's epoch, and nothing asked of any other
host, the cache API included, which is how the README's figures are computed.

The rest of `package.json` is the checks. Two commands run them, each building first:

```
npm run test:fast    # types, layers, unit tests and the quick stages of run.js
npm run test:all     # every stage of verification/run.js, one table at the end
```

`test:fast` is the layer rule (`check:deps`: `src/lib` imports nothing from the stores, the stores
nothing from the components, the server nothing from the page), the type checks of the page and of
the server (`check`, `check:server`), a production build, the check that the one inline script in it
is the one `vercel.json`'s report-only policy names by hash (`check:csp`), the bundles the Node
suites load (`build:shims`), the Vitest tests in `tests/` (`test:unit`), and the stages `run.js`
marks quick. `test:all` is the build, `check:csp`, `build:shims` and then every stage of `run.js`:
the suites below, against the page `GT_TARGET` names (a stage written for the rebuilt page alone
runs only when that is `new`). `run.js` stops early only when the numbers move (`verify`, `evec`,
`planner`, `gate`, `slice` and `gate-mission`, in that order: nothing else is worth reading while they are wrong);
then it runs every other stage, the ones that measure time alone and the rest two at a time, prints
one table and exits non-zero if any stage failed. Each stage's output is in
`verification/.logs/<stage>.log` and the summary in `verification/last-run.json`; `--only a,b`,
`--skip a,b`, `--fast` and `--target new|legacy` choose what runs.

The suites do not open the page from disk. They serve the production build in `dist/` over http
through `verification/lib/harness.js`, a static server with no fall-back to the app shell (a missing
file is a 404), and drive it with Playwright's Chromium, the only browser any of them launches. So
build first (`gate`, `test:fast` and `test:all` do it themselves). `GT_DIST=<folder>` names a build
made elsewhere (`vite build --outDir <folder>`), so two runs never share a folder, and
`GT_URL=<url>` adopts a page that is already running, a preview or a deployment. Five of the suites,
`verify`, `planner`, `advisor`, `lifetime` and `ar`, also load the TypeScript library in node, as
the bundle `npm run build:shims` makes in `verification/.build/`, which is not in git: run it once
on a fresh clone and again after changing `src/lib` (`gate:lib`, `test:fast` and `test:all` do it
themselves). Individually:

```
npm run verify       # independent second implementation of elements/elevation/visibility, and that
                     # what runs is what is pinned: satellite.js and three.js by exact version and
                     # the lockfile's hash, the lunar track console's three.js tag by the hash
                     # of npm's file
npm run evec         # element-vector geometry, across e = 0.00013 to 0.91
npm run planner      # your own orbits, the maths: the TLE writer, the Kozai inversion, the matched
                     # B*, validation and the saved store, against satellite.js (node only, ~8 s)
npm run advisor      # the Professor: kernels against SGP4, all 87 items, every text rendered
                     # (node only, about 80 s)
npm run gate         # build, then compare the page's numbers with baseline.json: must print
                     # BIT-IDENTICAL
npm run gate:lib     # the same comparison on the library alone, bundled and loaded into a blank
                     # Chromium page with no app and no server: seconds, and exact, because it is
                     # the engine that made the baseline
npm run slice        # the page end to end as a visitor meets it: the assignment snapshot's 899.7 s
                     # over 2 passes read off the screen, no test surface and no third-party host
                     # on a visitor's load, the Moon pages served
npm run refresh      # the live TLE refresh, against mocked sources, and the snapshot that pins it
                     # (run.js runs it again as refresh-api, with a mock cache API answering)
npm run pov          # the POV camera, measured against the propagated state
npm run doppler      # range rate, against a numerical derivative of the range; the live line
                     # under the downlink box, against the law written out (the rebuilt page
                     # only: the old page has no such line)
npm run optical      # shadow cone geometry, brightness, and naked-eye passes; the rail's state
                     # now, in an umbra, in sunlight and in a penumbra (the rebuilt page only)
npm run site         # moving the observer, and that Bangkok stays the default
npm run export       # CSV and calendar, parsed back rather than eyeballed; one pass's calendar
                     # against the full one, downloaded, and on a phone handed to a share sheet
                     # one press at a time (the one-pass part on the rebuilt page only)
npm run catalogue    # objects that have come down: refused, or flagged and kept out of exports
npm run custom       # what the console does with an orbit that is not in the catalogue: zero
                     # requests, poisoned stores, exports, decay, two tabs (3 to 4 minutes)
npm run timeline     # the window rolling forward past its end, and the next pass beyond it; the
                     # sky plot's dot and flown stretch, read off its pixels; the pass list's day
                     # headers against NOAA's Sun, its grey and ringed rows, and its filter's rows
                     # against the analysis (the last three the rebuilt page only)
npm run elements     # the element labels: no overlap, nothing clipped, hover expands one;
                     # nothing named or picked through the Earth
npm run lifetime     # the decay forecast's refusals, and what it says when it has no history
npm run decay-compare # the decay comparison, the rebuilt page only: what it asks CelesTrak for
                     # and when, one request at a time, its chart, list, keyboard and a phone
                     # (about a minute; alone in run.js, since it times Clear's 0.6 s)
npm run ar           # the AR view: WMM2025 against NOAA's test values, the sensor frame, the
                     # order the tap asks in, every refusal's words, the marker on the
                     # spacecraft, the phone held sideways, the globe paused while covered, the
                     # radar with its blue crosshair, and the radar view with its aim switch and
                     # its four tools; 278 checks, about 5 minutes (120 of them also run on the
                     # old page, which has no radar; GT_AR_ONLY=radar runs the maths and the
                     # radar's 67, GT_AR_ONLY=radarview the maths and the radar view's 91, and
                     # nothing else)
npm run ar-snap      # Snap, the rebuilt page only: the file, its pixels, its caption, the share
                     # sheet, and that the camera's picture is drawn once, for the press; 79
                     # checks, about a minute; the stage `ar-snap` of run.js, in test:fast
npm run ar-sky       # the AR view's sky atlas, the rebuilt page only: stars and planets where they
                     # should be, taps, search, time, layers, the red screen, the satellites and
                     # tonight's passes, a refusal, lining up on a star, eight screen sizes and
                     # axe; 84 checks, about two minutes; the stage `ar-sky` of run.js, in test:fast
npm run realism      # the realistic surface, the rebuilt page only: nothing of it fetched by
                     # default, what choosing it fetches and adds, its limb, sea, clouds and night
                     # against their ranges, and leaving it puts the old scene back exactly
npm run closeup      # the close-up camera and its models, the rebuilt page only: the camera row,
                     # the pass, the renderer put back after each frame, the ISS and the Chinese
                     # station, how a model flies (read from the drawn frame), the onboard
                     # camera (its lens, turn, roll and place, the wheel, a drag and a pinch,
                     # the close-up's turn and hold, the hold among the stars and another tab's
                     # change, the view before its aim is in), and the orbit's path in POV
npm run models       # a reader's own model, the rebuilt page only: every refusal, a kept model
                     # across a reload (and the onboard camera flying it), Remove, and Forget
                     # taking the database
npm run catcolour    # the catalogue's colours, the rebuilt page only: the default's colours value
                     # for value, each colouring, its key and hover, a reload and Forget
npm run borders      # the country borders, the rebuilt page only: nothing fetched until they are
                     # on, then each border in view drawn where it is, and no other pixel changed,
                     # on three surfaces and the map; the link, off again, a file that fails
npm run embed        # the embed page in a frame on another origin's page, from the builder's
                     # own code (it needs the embed's build: npm run build:site)
npm run layout       # the rebuilt console at twelve sizes, light and dark: nothing scrolls
                     # sideways, nothing covers a control or hangs off the screen, no text under
                     # 12 px, targets big enough to tap, and what the design promises
npm run planner-ui   # the planner's own screen, driven as a student drives it: the form, the
                     # Professor's panel, the fixes, the saved list, the layouts, the details
npm run visitor      # the page with no test flag, as a visitor gets it: how the planner and the
                     # AR view arrive, what the first screen weighs (L101), a page that is refused
                     # what it asks for (site data, the element sets, a chunk), and forgetting
                     # what the page stored
npm run axe          # axe-core at five viewports in both colour schemes, in the states that change
                     # what is on screen; --strict fails on anything not listed with its reason
npm run golden       # the report's words against the old page's, word for word (white space is
                     # collapsed; intended differences are in golden-diffs.json and golden-rewrites.json): the
                     # 38 spacecraft of the baseline, two spans, three observers (minutes;
                     # golden-lite, in test:fast, is five spacecraft from one observer)
npm run ab3d         # the 3D scene against the old page's in 16 states: the scene graph and the
                     # pixels, exactly and then tile by tile
npm run frames       # how often the globe draws: none when nothing moves, about ten a second
npm run mission      # the mission planner's maths against an Earth–Moon integration (node only)
npm run mission-ui   # the planner's page, driven: nodes, handles, trips, Simple mode, the link
npm run mission-layout # the planner's layout at ten sizes, light and dark
npm run mission-axe  # the planner's accessibility rules
npm run gate:mission # the planner's own numbers, which must read BIT-IDENTICAL too
npm run mutate:mission # takes one guard at a time out of the planner's maths and asks whether its
                     # tests notice (not in run.js)
npm run backtest:decay # the decay forecast against objects that came down, on history pages
                     # saved in a folder (not in run.js)
npm run perf         # the old page and this one measured the same way, in one table (not in
                     # run.js; the old page, below, must be checked out, or pass --target new)
npm run mutate       # takes one guard at a time out of a scratch copy of src/ and asks whether
                     # `custom` notices (about 36 minutes for the list; not in run.js)
```

`baseline.json` is the old page's answer and is written only from it
(`GT_TARGET=legacy node verification/gate/snapshot.js --write-baseline`, which refuses anything else);
`npm run snapshot -- --out FILE` takes the same measurements of the page under test into a file.
`golden.json` and `verification/gate/ab3d/` are the old page's too, and `golden:write` and `ab3d:write`
capture only that.

**The old page** is no longer in the tree. It is in git at the tag `legacy-earth-console`, which is
`main` at 4eadd7a, the last commit before the rebuild. To run a suite on it, check it out where the
harness looks:

```
git worktree add legacy legacy-earth-console
GT_TARGET=legacy node verification/suites/verify-site.js
```

Every suite that was ported takes `GT_TARGET=new` or `GT_TARGET=legacy` (with nothing set it is
`new`) and runs the same file against either build; `golden` and `ab3d` hold the rebuilt page to what the old one produced (the
files above), and `perf` measures both. `slice`, `visitor`, `frames`, `axe`, `layout`, `ar-snap`, `ar-sky` and
`decay-compare` are about the rebuilt page alone, and `doppler` checks its live line (L52) on the rebuilt page only. `npm run extract-data`, which made `data/` from the old page's files, reads
that checkout too; `data/` is the source of truth now. `git worktree remove legacy` puts it away.

Every browser suite above except `perf` loads the page behind the same offline profile, `net()` in
the harness: CelesTrak, its mirror, NASA's imagery service, Open-Meteo and the font hosts are
refused, the cdnjs scripts the old page and the lunar track console ask for are answered from copies here,
and anything under `/api/` on the page's own origin answers 503, so a client that tries its cache
API first falls back to the paths the suites mock. Two reasons: the timings some of them measure are
wall-clock, and on the old page a megabyte of JPEG fetched ten times a run was rude to a service
that is free (the rebuilt page asks the imagery service only for the "Yesterday's clouds" surface).
`perf` makes its network another way, with stand-ins of its own for the third-party hosts the old
page asks, because Chromium's throttling does not reach a response that Playwright fulfils (its
header says why).

`npm run ar` sets its own clock. The window opens at "now", and what some of its checks need of it is
not true every day: *out of frame to the right* and its *above and to the right* twin aim the virtual
phone 40° and 30° in azimuth away from the spacecraft and expect it to be out of frame, with a pointer,
which fails when the spacecraft is near the zenith (on 4 October 2026 the highest pass peaked at 79.3°,
where 40° of azimuth is about 7° on the sky), the Cape Town check has the same trap, and London keeps
UTC+1 only until late October. So every page the suite opens starts at 2026-09-13T00:00Z on Playwright's
clock, which runs on from there and moves `Date`, the timers, `requestAnimationFrame` and
`performance.now` together; `GT_AR_AT=<an ISO instant in 2025-2029>` starts it somewhere else. Those
checks also make the geometry they need, so they do not depend on the day: they move the clock along
the pass to where the spacecraft is about 35° up, and the London check works out the phone's own offset
for the day. `npm run ar-snap` takes the phone's mocks out of this file as they are and starts its
pages at the same instant, 2026-09-13T00:00Z, on Playwright's clock, so that it does not depend on
the day it is run on; it has no `GT_AR_AT`.

A few checks measure wall-clock time, so on a machine busy with something else one can fail while
nothing is wrong: the advisor suite's budget of 120 ms at the 95th percentile for a whole advisor
pass read 128 ms once while this was written, and passed on the next run. Run it again before
looking for a fault. `run.js` gives the stages that measure time the machine to themselves.

The lunar checks, and the globe imagery check, are kept **out** of `test:all`, because they fetch
from JPL Horizons and NASA GIBS and a clean run should not depend on someone else's uptime:

```
npm run moon         # rotation vs Horizons sub-observer point
npm run moon:chain   # baked elements -> sub-point, end to end
npm run moon:bake    # re-bake public/moon/moondata.js from Horizons
npm run globe        # the globe's NASA imagery: orientation, terminator, city lights, map size
```

The data files are baked once and kept in the repository. These fetch and bake them again, each
from its source, and no check runs them:

```
npm run de440:bake   # data/de440/, the Sun and planets, from JPL's DE440
npm run moons:bake   # data/moons.json, the planets' moons
npm run small:bake   # data/small-bodies.json, asteroids and comets
npm run gcat:bake    # data/known-craft.json, real masses and engines
npm run moon:map     # the mission planner's picture of the Moon
```

The other tables have a `fetch-*.js` each in `verification/tools/`, and the pictures a script each
in `scripts/bake/`; [Data provenance](data-provenance.md) says what came from where.

**No CI runs on this repository.** The token it is pushed with has no `workflow` scope, so GitHub
refuses any push that touches `.github/workflows/`, and `.gitignore` keeps that directory out; no
workflow file is committed. The suite runs when someone runs `npm run test:all`. A scheduled run
would be the useful one, since the embedded catalogue ages on its own and the lunar track console
depends on cdnjs still serving its script, `three.js` r128; the Earth console bundles satellite.js and
three.js and asks no CDN for anything. The integrity hashes mean a changed file is refused, not that
a withdrawn one is replaced. Adding a scheduled run needs a token with that scope, or GitHub's own
*Actions → New workflow* editor, which needs none.

Playwright's Chromium is what the browser-driven checks drive. The lunar scripts cache their
Horizons responses in `$CLAUDE_JOB_DIR/tmp`, or in `gtc-lunar` under the system's temporary
directory, so a re-run is free; delete the files to fetch again. `moon:chain` reads the reference
tables that `npm run moon` fetches, so run that first.
