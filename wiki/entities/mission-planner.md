---
type: entity
kind: page
title: "Mission planner"
tags: [moon, orbital-mechanics, architecture, verification]
sources: [readme-mission-planner, changes-from-legacy, claude-md-project-instructions]
created: 2026-12-07
updated: 2026-12-23
---

# Mission planner

The **mission planner** is `mission.html`, a second page of the project marked *testing*, that flies a craft "the way Kerbal Space Program does" around the Earth and the Moon, and, with the Sun checked, among the planets (README.md#L2881-L2882). It is ledger row L69 in [[changes-from-legacy]] (CHANGES-FROM-LEGACY.md#L124), and row L70 folds the old [[earth-moon-page]] into it (CHANGES-FROM-LEGACY.md#L125). The request behind it was orbit planning and manoeuvres on a page of their own, with mass, propellant and Δv, lunar flybys and insertion, "in the manner of a web Kerbal Space Program" (CHANGES-FROM-LEGACY.md#L124). [[claude-md-project-instructions]] lists it beside the Earth console and the [[lunar-track-console]] (CLAUDE.md#L3).

It is **not** the console's [[orbit-planner]], which turns typed elements into a TLE the console runs on. The mission planner can start from an orbit designed there, but reads it and never writes it (README.md#L2883).

## A build of its own

- Built by `vite.mission.config.ts`, run after the console's by `npm run build:site` (which the deploy runs), into `dist/mission.html` and `dist/mission/assets/` (README.md#L2894-L2895, CHANGES-FROM-LEGACY.md#L124).
- It is deliberately not an input of the console's `vite.config.ts`, which would let the bundler re-cut the console's chunks; the console's `dist/index.html` and `dist/assets/` must stay byte-identical with and without it (CLAUDE.md#L19). At L69 all 57 files were hashed against a build of `main` and `npm run gate` read BIT-IDENTICAL (README.md#L2895-L2897, CHANGES-FROM-LEGACY.md#L124).
- Commands: `npm run build` is the console alone (what the [[regression-gate]] builds), `npm run build:mission` the planner, `npm run build:site` both in that order, which `test:fast` and `test:all` build; `npm run dev` serves `/mission.html` too (CLAUDE.md#L23).

## Code layout

- `mission.html`, `src/mission/` (stores, scene, components) and `src/lib/mission/` (the maths) (CLAUDE.md#L19). Words are in `src/lib/text/mission/` (CHANGES-FROM-LEGACY.md#L124).
- `check-deps` layers `mstate`, `mscene`, `mcomponents`, `mworkers` (its Web Workers: lib and shared only) and `mapp`, which nothing of the console may import (CLAUDE.md#L19). The planner imports the console's lib, styles and `components/ui` read-only, so editing a file the console imports changes the console (CLAUDE.md#L19, README.md#L2897-L2898). See [[layer-dependency-rule]].
- The lunar ephemeris, the Moon's IAU rotation and the two-body track are verbatim ports of the Moon pages' scripts (`src/lib/core/lunar.ts`, `moon-body.ts`, `kepler-track.ts`), held bit for bit by `tests/lib/lunar-equivalence.test.ts`, which also checks Meeus's Example 47.a (CLAUDE.md#L19, README.md#L3332-L3334). See [[verbatim-ports]].
- It stores nothing of its own; the plan lives in the address's fragment (CHANGES-FROM-LEGACY.md#L124).

## The maths

- **Patched conics.** Two-body arcs in universal variables, handed over at Laplace spheres (66,183 km about the Moon, 924,647 km about the Earth), with an entry search that cannot step over an entry (README.md#L3170-L3180). Against a Dormand–Prince Earth–Moon integration the planned periselene comes out 68 to 833 km too high and 55 to 184 minutes late (CHANGES-FROM-LEGACY.md#L124; table at README.md#L3645-L3654).
- **A tree of bodies** (`sky.ts`): each child searched on its own bounds, the earliest entry taken; a body's pole (`poleOf`), frame, ceiling, visits and end words come from its record (CLAUDE.md#L19, README.md#L3182-L3200). The Earth and Moon are in the mean equator of date held at an epoch, every other body in ICRF (README.md#L3202-L3205).
- **Lambert.** Izzo's method written from the paper; influenceth/lambert-orbit was a reference and is not used because it credits GPL-3.0 lamberthub and needs mathjs and cephes (README.md#L3336-L3341, CHANGES-FROM-LEGACY.md#L124).
- **DE440.** The Sun and planets from JPL's DE440, baked by `npm run de440:bake` into `data/de440/` (records for 2000–2100, about 4.8 MB) and held to all 1,042 of JPL's test points in that span (README.md#L3216-L3225). `solarSky` (`solar.ts`) builds the sky about the Sun; decades are fetched from the page's own server when a plan needs them (README.md#L3233-L3246).
- **Moons.** Nineteen precessing ellipses fitted to JPL's satellite ephemerides by `npm run moons:bake` into `data/moons.json`, since JPL's mean elements do not hold as published; the page calls them approximate (README.md#L3248-L3273).
- **Small bodies.** 4,049 asteroids and comets in `data/small-bodies.json` from `npm run small:bake`, flown two-body about the Sun; only the one picked joins the sky (README.md#L3287-L3293, README.md#L3321-L3322).
- **Probes.** Eight real spacecraft whose states about the Sun come from JPL Horizons through the server's `GET /api/horizons/:probe` (README.md#L3582-L3586, CHANGES-FROM-LEGACY.md#L124). JPL asks that its APIs are not called from a web page, so the browser never fetches Horizons; without the server there is no probe to pick (CLAUDE.md#L13, CLAUDE.md#L19).
- **Every body's pull.** `fullpull.ts` re-flies the plan with every body of its sky as a point mass on `dopri.ts`, the node suite's integrator moved in and held bit for bit (README.md#L3664-L3670). The 2028 Mars trip aimed by patched conics passes Mars 13.4 million km out (README.md#L3685-L3689).
- Also: the node frame and rocket equation, the transfer solver (`transfer.ts`, 2 to 9 ms a target), aiming at the Moon by Gauss–Newton with Levenberg's damping in the B-plane, and the porkchop (README.md#L3107-L3115, README.md#L3343-L3349, README.md#L3468-L3483).
- **Constants and frames.** GMs 398,600.435507 and 4,902.800118 km³/s²; SGP4 states are turned from TEME by the nutation, lunar orbiters' ICRF sets precessed (README.md#L3329-L3332).

## Craft and data

A craft starts from a catalogue spacecraft (SGP4), a lunar orbiter (Horizons element sets), a console planner orbit or the reader's own orbit (README.md#L2882-L2884). Masses and engines come from class presets or from GCAT (CC-BY 4.0), baked by `npm run gcat:bake` into `data/known-craft.json` for 2,059 catalogue spacecraft and the three lunar orbiters (README.md#L2992-L3004). The Moon's surface is the LRO WAC mosaic baked by `npm run moon:map` into `src/assets/mission/moon-lroc-wac-2048.jpg` (README.md#L3145-L3152); a re-bake rewrites image and record together, never the image alone (CLAUDE.md#L19). `?tle=embedded` holds the planner to the shipped element sets as on the console (README.md#L3028-L3030). See [[data-provenance]].

## Panels and tabs

- The panel opens with *Simple · 2D* / *Full · 3D*, the plan at a glance (`PlanSummary.svelte`: craft, Δv asked of the tank, when and how the plan ends), then five tabs: **Burns**, **Craft**, **Target**, **Trip** and **Lagrange** (README.md#L2925-L2936).
- **Burns:** KSP-style manoeuvre nodes with six handles whose rate grows as the square of the pull, typed components, per-node cost, and quick nodes (README.md#L3032-L3072).
- **Target:** the orbit wanted, a ghost dragged by four handles, with presets and *Use these burns* (README.md#L3074-L3128).
- **Trip:** a porkchop worked out in a Web Worker, departure, aiming, insertion and visit readouts, and *Every body's pull* (README.md#L3462-L3519, README.md#L3664-L3665).
- **A free return** (L106), under Trip and as a step of Simple mode: one burn that takes the craft behind the Moon and home (`src/lib/mission/freereturn.ts`, in the trip worker). The search is in the time of flight, 2 to 5 days, for the signed root of the return's perigee radius; the perigee itself folds at zero, and the first trial, which solved for it, stopped there. A height with none is refused with the nearest that has one (README.md#L3537-L3576, CHANGES-FROM-LEGACY.md#L161).
- **Simple mode** (`mode=2d`): the same plan on a flat map in the Moon's plane, tabs **Steps**, **Burns** and **Craft**, and steps in plain words (round orbit, come down, go to the Moon, round it and home, stay, come home), each put in as ordinary burns with Undo (README.md#L2952-L2981).

## The plan in the link

The plan is written into the address's fragment (`src/lib/mission/link.ts`), with every number the shortest decimal that reads back as the same double, read strictly with a refused part named, and written with `history.replaceState` once the plan is still, at most once a second (README.md#L3615-L3635). A page opened plain stays plain, and the Moon page's `#lagrange` stays until the plan changes (README.md#L3633-L3635).

## The Earth–Moon page folded in (L70)

`public/moon.html` is now a stub with no script that sends the reader to `mission.html#lagrange`, where the Earth and Moon's Lagrange points are shown; the console's two links to it now say "Mission planner" (CHANGES-FROM-LEGACY.md#L125, README.md#L3459-L3460). The old `moonviz.js` scene is gone, and `lunar.js` is kept as `verification/reference/lunar.js` (CHANGES-FROM-LEGACY.md#L125). The L1 and L2 distances the old page quoted (58,024 and 64,521 km) came from kilogram masses; the README now quotes 58,019 and 64,515 km from the GMs (CHANGES-FROM-LEGACY.md#L125).

The **Lagrange** tab (`lpoints.ts`, `LagrangePanel.svelte`) gives the five points of any pair the plan is flown among, using the Moon page's own collinear roots; the Earth and Moon's are its `lagrange()` to the bit at 64 instants (README.md#L3425-L3433). It can turn the view with the pair (README.md#L3446-L3451). Routh's limit is 0.03852, which Pluto and Charon exceed (README.md#L3437-L3440). See [[libration-points]].

## Verification

- **Its own gate.** `npm run gate:mission` (`verification/gate/mission-golden.js`, stage `gate-mission`) flies a fixed set of plans in blank Chromium and compares every value with `verification/gate/mission-golden.json` (278 KB) as text; it must read BIT-IDENTICAL (README.md#L3940-L3955, CLAUDE.md#L19). It is recorded only from committed maths (`--write --from <commit>`) and again only `--because` a stated reason (CLAUDE.md#L19, README.md#L3958-L3961). See [[regression-gate]].
- **Node suite.** `verify-mission.js` (stage `mission`): patched conics against an Earth–Moon integration held to a measured envelope, an Earth–Mars Hohmann check, and ten free returns flown again with the Earth and the Moon pulling together: planned at 1,000 to 10,000 km they pass 668 to 1,063 km lower, and planned at 500 km or less they hit the Moon (README.md#L3537-L3576) (README.md#L3641-L3662, README.md#L3521-L3531).
- **Browser suite.** `verify-mission-ui.js` (stage `mission-ui`, 178 checks, run alone because a held handle's burn grows with the frames), through `window.__mission`, installed only when `window.__MISSION_TEST__` is set (README.md#L3828, CLAUDE.md#L19).
- **Layout and accessibility.** `verify-mission-layout.js` (`npm run mission-layout`) at ten sizes, and `axe-mission.js` (`npm run mission-axe`) at five viewports in both schemes, 180 runs, none failing (README.md#L3919-L3935).
- **Unit tests.** `tests/mission/` (234 tests) and `tests/lib/lunar-equivalence.test.ts` (11) (README.md#L3702).
- **Mutation testing.** `npm run mutate:mission` (not in `test:all`) puts 206 faults from `verification/fixtures/mutants-mission.json` into the maths after checking an unmutated copy passes; 204 caught and two equivalent (README.md#L3963-L3964, README.md#L4028-L4030, CLAUDE.md#L19). A fault stopped only by the time limit counts as missed, and one such exposed an endless halving in the Moon search (README.md#L4036-L4040).
- **Bake tools and their records.** Each bake writes a record under `verification/fixtures/` that a Vitest file holds the shipped data to: `gcat.json` (`known.test.ts`), `moon-map.json` (`moon-map.test.ts`), `de440.json` and the test points (`de440.test.ts`), `moons.json` and `moons-horizons.json` (`moons.test.ts`), `small-bodies.json` and its Horizons places (`small.test.ts`) (CLAUDE.md#L19, README.md#L3003-L3004, README.md#L3230-L3231, README.md#L3283-L3285, README.md#L3324-L3326). The Horizons route is held by `tests/server/horizons.test.ts` (README.md#L3600-L3601).

See [[verification-harness]] for how these stages sit with the console's.

## Open questions

- **Byte-identical console.** The README and CLAUDE.md say the console's build is byte for byte the same with and without the planner (README.md#L2895-L2897, CLAUDE.md#L19), but L70 changed the report chunk's link words, so 56 of 57 files match once hashes are taken out (CHANGES-FROM-LEGACY.md#L125). The rule seems to compare builds with and without the planner, not against `main`, but the sources do not say so outright.
- **Layers list.** CLAUDE.md and the README name a `mworkers` layer (CLAUDE.md#L19, README.md#L3469), but ledger row L69 lists only `mstate`, `mscene`, `mcomponents`, `mapp` (CHANGES-FROM-LEGACY.md#L124). The code has it (`scripts/check-deps.mjs` line 38), so the ledger row is the one behind.
- **Horizons caching.** The README says the server asks Horizons once an hour for each probe and keeps the answer (README.md#L3584-L3585); L69 and CLAUDE.md say answers are kept six hours (CHANGES-FROM-LEGACY.md#L124, CLAUDE.md#L19). These may be compatible (an hourly key held six hours), but the sources do not reconcile them.
- **Layout states.** `verify-mission-layout.js` runs eighteen states, and the README names seventeen of them (README.md#L3921-L3923): the one it leaves out is the page as it opens. The axe count of 180 is 5 viewports × 2 schemes × 18 (README.md#L3931-L3932).

## Related

- [[readme-mission-planner]] — source summary.
- [[earth-moon-page]], [[libration-points]], [[lunar-track-console]], [[orbit-planner]].
- [[regression-gate]], [[verification-harness]], [[layer-dependency-rule]], [[verbatim-ports]], [[change-ledger]], [[data-provenance]].
