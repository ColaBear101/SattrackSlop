# Architecture: the central body is a parameter

[Back to the README](../README.md#documentation)

The console was written for the Earth, and the Earth had leaked into every layer: `RE` and `MU`
at module scope in three files, every position through `satellite.gstime` → `eciToGeodetic`, and
SGP4 as the propagator. None of that was wrong; all of it was an assumption rather than a
parameter. Extending to the Moon meant turning the assumption back into a choice.

## The seam, and why it goes exactly there

Two objects, each with one job. The Earth console runs their Earth halves as
`src/lib/core/body.ts` and `src/lib/core/propagator.ts`, moved as they were; the classic scripts
`public/core/body.js` and `public/core/propagator.js`, which hold the Moon's halves too, stay for
`moon-track.html`, and `tests/lib/core-equivalence.test.ts` holds the two copies of the Earth half
to the same bits, on the constants, on the frame maths and on the track of every element set in the
catalogue.

**`core/body.js`** holds what is a property of the *central body*: where the prime meridian is now, how to
get from inertial to body-fixed, the sub-satellite point, look angles from a surface site, plus
the constants that used to be globals.

**`core/propagator.js`** holds what is a property of *how an object moves*, behind a single interface:

```
track.at(ms) -> {r, v} | null      body-centred inertial, km and km/s
```

That split is forced by a hard fact rather than chosen for tidiness. **SGP4 is defined only for
Earth satellites described by TLEs, and there is no lunar analogue.** Celestrak's own catalogue
record for LRO settles it:

```
LRO,2009-031A,35315,PAY,+,US,2009-06-18,AFETR,,,,,,,NEA,MO,ORB
```

`PERIOD`, `INCLINATION`, `APOGEE` and `PERIGEE` are all blank; `DATA_STATUS_CODE = NEA` is *No
Elements Available*; `ORBIT_CENTER = MO` is the Moon. Asking for its elements returns `No GP data
found`. Celestrak's documentation explains why: the SGP4 assumptions "are completely invalid when
applied to other celestial bodies". The theory hard-wires Earth's μ, Earth's J2/J3/J4 and an
Earth-fixed frame, and a TLE has no field in which to say what it orbits.

The propagation half of this program could not port, and the interface had to sit
above it.

Three things fell out of the work:

- The four propagation adapters (`sampleMs`, `sample`, `elevationAt`, `stateAt`) were the same
  three lines written out four times, each calling `satellite.js` directly and each closing over
  the observer. They are one place now (`src/lib/analysis/engine.ts`).
- Two latent Earth gates would have broken the second body without a word: `orbitviz` rejected any orbit
  with `a < RE*0.9` (a 1829 km lunar orbit fails that by a factor of three, and the whole element
  panel would have vanished with no error) and carried a *second* hard-coded μ.
- `earth/orbit3d.js` (now `src/scene/orbit3d.ts`) needed less work than expected. Its scene unit
  was already one Earth **radius** rather than one kilometre, so every geometry literal in it
  (sphere 1, atmosphere 1.022, track 1.004, footprint 1.006) is body-relative already and survives
  the swap untouched.

## The gate

A refactor is judged by its diff, since the errors this code has
had were invisible ones. The Kozai semi-major-axis error was 512 m. The culmination bug
hit 15 satellites out of 309. Neither would survive contact with a screenshot, and both would pass
a "looks the same to me".

`verification/gate/snapshot.js` drives the **real page in a browser** rather than a re-implementation
(since the rebuild, the production bundle that `npm run build` makes, served over http) and reads
full-precision values through a `window.__gt` test surface instead of scraping rounded text. The
surface is `src/testing/surface.ts`, a lazy chunk the page fetches only when `window.__GT_TEST__` is
set before it loads, so no visitor's bundle contains it. 38 satellites spanning LEO,
sun-synchronous, GEO, HEO and a decaying object, at two window spans: all six elements and every
derived quantity, every AOS/LOS to the millisecond, culmination, azimuths, range, visibility
totals, and 100 fixed sample probes each.

**67,488 values, bit-identical**, across `index.html`, `earth/orbit3d.js` and `earth/orbitviz.js`
when the central body became a parameter, and again, against the same baseline, across the rebuilt
console. `npm run gate` builds the production bundle, takes the measurements again in a real
browser, compares them with `verification/gate/baseline.json` with `===` and prints `BIT-IDENTICAL`.
`npm run gate:lib` takes the same measurements of the library bundle alone, in a blank Chromium
page with no app and no server, in seconds. It is Chromium and not Node because the baseline was
made in Chromium: the same bundle in Node 23.5 differs from it in 364 values by up to 1e-14, V8's
`Math` functions differing in the last bits, and in Chromium it is bit-identical.

Two reproducibility rules, both learned by getting them wrong first: the window start is a fixed
instant and never `Date.now()`; and the network is blocked during a run, because the live
element-set refresh (`refreshTLE()` on the old page) would otherwise rewrite the element set
mid-snapshot and the "baseline" would depend on what CelesTrak served that minute.

The baseline is the old page's answer, and it is written only from the old page:
`snapshot.js --write-baseline` refuses unless `GT_TARGET=legacy` is set, and the old page is the
tag `legacy-earth-console`, `main` at `4eadd7a`, the last commit before the rebuild
(`git worktree add legacy legacy-earth-console` puts it where the harness looks). `regress.js` takes the measurements in memory and compares them there, so
a failing run cannot overwrite the baseline it is being judged against.

A gate that has never failed is not a gate, so it was checked against a deliberate fault:
perturbing Earth's radius by **10 cm** produced 77 differences, down to 1.5e-9 relative in derived
quantities like the access half-angle. The only diffs during the actual refactor were the observer
gaining `name` and `tz` fields (which retired a duplicate `ICT` constant), and the baseline was
re-taken only after confirming no numeric value had moved.

```
npm run gate        # build the production bundle, measure it, assert bit-identical
npm run gate:lib    # the same measurements of the library bundle alone, in a blank Chromium page
GT_TARGET=legacy node verification/gate/snapshot.js --write-baseline    # only ever from the old page
```
