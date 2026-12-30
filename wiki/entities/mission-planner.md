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

The **mission planner** is `mission.html`, a second page of the project marked *testing*, that flies a craft "the way Kerbal Space Program does" around the Earth and the Moon, and, with the Sun checked, among the planets (docs/mission-planner.md#L5-L6). It is ledger row L69 in [[changes-from-legacy]] (CHANGES-FROM-LEGACY.md#L124), and row L70 folds the old [[earth-moon-page]] into it (CHANGES-FROM-LEGACY.md#L125). The request behind it was orbit planning and manoeuvres on a page of their own, with mass, propellant and Δv, lunar flybys and insertion, "in the manner of a web Kerbal Space Program" (CHANGES-FROM-LEGACY.md#L124). [[claude-md-project-instructions]] lists it beside the Earth console and the [[lunar-track-console]] (CLAUDE.md#L3).

It is **not** the console's [[orbit-planner]], which turns typed elements into a TLE the console runs on. The mission planner can start from an orbit designed there, but reads it and never writes it (docs/mission-planner.md#L7).

## A build of its own

- Built by `vite.mission.config.ts`, run after the console's by `npm run build:site` (which the deploy runs), into `dist/mission.html` and `dist/mission/assets/` (docs/mission-planner.md#L18-L19, CHANGES-FROM-LEGACY.md#L124).
- It is deliberately not an input of the console's `vite.config.ts`, which would let the bundler re-cut the console's chunks; the console's `dist/index.html` and `dist/assets/` must stay byte-identical with and without it (CLAUDE.md#L19). At L69 all 57 files were hashed against a build of `main` and `npm run gate` read BIT-IDENTICAL (docs/mission-planner.md#L19-L21, CHANGES-FROM-LEGACY.md#L124).
- Commands: `npm run build` is the console alone (what the [[regression-gate]] builds), `npm run build:mission` the planner, `npm run build:site` both in that order, which `test:fast` and `test:all` build; `npm run dev` serves `/mission.html` too (CLAUDE.md#L23).

## Code layout

- `mission.html`, `src/mission/` (stores, scene, components) and `src/lib/mission/` (the maths) (CLAUDE.md#L19). Words are in `src/lib/text/mission/` (CHANGES-FROM-LEGACY.md#L124).
- `check-deps` layers `mstate`, `mscene`, `mcomponents`, `mworkers` (its Web Workers: lib and shared only) and `mapp`, which nothing of the console may import (CLAUDE.md#L19). The planner imports the console's lib, styles and `components/ui` read-only, so editing a file the console imports changes the console (CLAUDE.md#L19, docs/mission-planner.md#L21-L22). See [[layer-dependency-rule]].
- The lunar ephemeris, the Moon's IAU rotation and the two-body track are verbatim ports of the Moon pages' scripts (`src/lib/core/lunar.ts`, `moon-body.ts`, `kepler-track.ts`), held bit for bit by `tests/lib/lunar-equivalence.test.ts`, which also checks Meeus's Example 47.a (CLAUDE.md#L19, docs/mission-planner.md#L482-L484). See [[verbatim-ports]].
- It stores nothing of its own; the plan lives in the address's fragment (CHANGES-FROM-LEGACY.md#L124).

## The maths

- **Patched conics.** Two-body arcs in universal variables, handed over at Laplace spheres (66,183 km about the Moon, 924,647 km about the Earth), with an entry search that cannot step over an entry (docs/mission-planner.md#L320-L330). Against a Dormand–Prince Earth–Moon integration the planned periselene comes out 68 to 833 km too high and 55 to 184 minutes late (CHANGES-FROM-LEGACY.md#L124; table at docs/mission-planner.md#L793-L802).
- **A tree of bodies** (`sky.ts`): each child searched on its own bounds, the earliest entry taken; a body's pole (`poleOf`), frame, ceiling, visits and end words come from its record (CLAUDE.md#L19, docs/mission-planner.md#L332-L350). The Earth and Moon are in the mean equator of date held at an epoch, every other body in ICRF (docs/mission-planner.md#L352-L355).
- **Lambert.** Izzo's method written from the paper; influenceth/lambert-orbit was a reference and is not used because it credits GPL-3.0 lamberthub and needs mathjs and cephes (docs/mission-planner.md#L486-L491, CHANGES-FROM-LEGACY.md#L124).
- **DE440.** The Sun and planets from JPL's DE440, baked by `npm run de440:bake` into `data/de440/` (records for 2000–2100, about 4.8 MB) and held to all 1,042 of JPL's test points in that span (docs/mission-planner.md#L366-L375). `solarSky` (`solar.ts`) builds the sky about the Sun; decades are fetched from the page's own server when a plan needs them (docs/mission-planner.md#L383-L396).
- **Moons.** Nineteen precessing ellipses fitted to JPL's satellite ephemerides by `npm run moons:bake` into `data/moons.json`, since JPL's mean elements do not hold as published; the page calls them approximate (docs/mission-planner.md#L398-L423).
- **Small bodies.** 4,049 asteroids and comets in `data/small-bodies.json` from `npm run small:bake`, flown two-body about the Sun; only the one picked joins the sky (docs/mission-planner.md#L437-L443, docs/mission-planner.md#L471-L472).
- **Probes.** Eight real spacecraft whose states about the Sun come from JPL Horizons through the server's `GET /api/horizons/:probe` (docs/mission-planner.md#L730-L734, CHANGES-FROM-LEGACY.md#L124). JPL asks that its APIs are not called from a web page, so the browser never fetches Horizons; without the server there is no probe to pick (CLAUDE.md#L13, CLAUDE.md#L19).
- **Every body's pull.** `fullpull.ts` re-flies the plan with every body of its sky as a point mass on `dopri.ts`, the node suite's integrator moved in and held bit for bit (docs/mission-planner.md#L812-L818). The 2028 Mars trip aimed by patched conics passes Mars 13.4 million km out (docs/mission-planner.md#L833-L837).
- Also: the node frame and rocket equation, the transfer solver (`transfer.ts`, 2 to 9 ms a target), aiming at the Moon by Gauss–Newton with Levenberg's damping in the B-plane, and the porkchop (docs/mission-planner.md#L231-L239, docs/mission-planner.md#L493-L499, docs/mission-planner.md#L618-L633).
- **Constants and frames.** GMs 398,600.435507 and 4,902.800118 km³/s²; SGP4 states are turned from TEME by the nutation, lunar orbiters' ICRF sets precessed (docs/mission-planner.md#L479-L482).

## Craft and data

A craft starts from a catalogue spacecraft (SGP4), a lunar orbiter (Horizons element sets), a console planner orbit or the reader's own orbit (docs/mission-planner.md#L6-L8). Masses and engines come from class presets or from GCAT (CC-BY 4.0), baked by `npm run gcat:bake` into `data/known-craft.json` for 2,059 catalogue spacecraft and the three lunar orbiters (docs/mission-planner.md#L116-L128). The Moon's surface is the LRO WAC mosaic baked by `npm run moon:map` into `src/assets/mission/moon-lroc-wac-2048.jpg` (docs/mission-planner.md#L295-L302); a re-bake rewrites image and record together, never the image alone (CLAUDE.md#L19). `?tle=embedded` holds the planner to the shipped element sets as on the console (docs/mission-planner.md#L152-L154). See [[data-provenance]].

## Panels and tabs

- The panel opens with *Simple · 2D* / *Full · 3D*, the plan at a glance (`PlanSummary.svelte`: craft, Δv asked of the tank, when and how the plan ends), then five tabs: **Burns**, **Craft**, **Target**, **Trip** and **Lagrange** (docs/mission-planner.md#L49-L60).
- **Burns:** KSP-style manoeuvre nodes with six handles whose rate grows as the square of the pull, typed components, per-node cost, and quick nodes (docs/mission-planner.md#L156-L196).
- **Target:** the orbit wanted, a ghost dragged by four handles, with presets and *Use these burns* (docs/mission-planner.md#L198-L278).
- **Trip:** a porkchop worked out in a Web Worker, departure, aiming, insertion and visit readouts, and *Every body's pull* (docs/mission-planner.md#L612-L669, docs/mission-planner.md#L812-L813).
- **The orbit wanted among the planets** (L107): about any planet or moon the craft goes round after the plan's last node, never the Sun or a small body, whose equators the planner does not know. Angles to the body's own equator; a low polar and a low equatorial circle, and *Bring it down* where there is air; no stationary orbit, since the planner holds no other body's turning. `wanted.ts`'s functions take the sky's bodies last, the Earth and the Moon's own unless given, so the gate's calls are unchanged (docs/mission-planner.md#L254-L278, CHANGES-FROM-LEGACY.md#L162).
- **A free return** (L106), under Trip and as a step of Simple mode: one burn that takes the craft behind the Moon and home (`src/lib/mission/freereturn.ts`, in the trip worker). The search is in the time of flight, 2 to 5 days, for the signed root of the return's perigee radius; the perigee itself folds at zero, and the first trial, which solved for it, stopped there. A height with none is refused with the nearest that has one (docs/mission-planner.md#L687-L726, CHANGES-FROM-LEGACY.md#L161).
- **Simple mode** (`mode=2d`): the same plan on a flat map in the Moon's plane, tabs **Steps**, **Burns** and **Craft**, and steps in plain words (round orbit, come down, go to the Moon, round it and home, stay, come home), each put in as ordinary burns with Undo (docs/mission-planner.md#L76-L105).

## The plan in the link

The plan is written into the address's fragment (`src/lib/mission/link.ts`), with every number the shortest decimal that reads back as the same double, read strictly with a refused part named, and written with `history.replaceState` once the plan is still, at most once a second (docs/mission-planner.md#L763-L783). A page opened plain stays plain, and the Moon page's `#lagrange` stays until the plan changes (docs/mission-planner.md#L781-L783).

## The Earth–Moon page folded in (L70)

`public/moon.html` is now a stub with no script that sends the reader to `mission.html#lagrange`, where the Earth and Moon's Lagrange points are shown; the console's two links to it now say "Mission planner" (CHANGES-FROM-LEGACY.md#L125, docs/mission-planner.md#L609-L610). The old `moonviz.js` scene is gone, and `lunar.js` is kept as `verification/reference/lunar.js` (CHANGES-FROM-LEGACY.md#L125). The L1 and L2 distances the old page quoted (58,024 and 64,521 km) came from kilogram masses; the README now quotes 58,019 and 64,515 km from the GMs (CHANGES-FROM-LEGACY.md#L125).

The **Lagrange** tab (`lpoints.ts`, `LagrangePanel.svelte`) gives the five points of any pair the plan is flown among, using the Moon page's own collinear roots; the Earth and Moon's are its `lagrange()` to the bit at 64 instants (docs/mission-planner.md#L575-L583). It can turn the view with the pair (docs/mission-planner.md#L596-L601). Routh's limit is 0.03852, which Pluto and Charon exceed (docs/mission-planner.md#L587-L590). See [[libration-points]].

## Verification

- **Its own gate.** `npm run gate:mission` (`verification/gate/mission-golden.js`, stage `gate-mission`) flies a fixed set of plans in blank Chromium and compares every value with `verification/gate/mission-golden.json` (278 KB) as text; it must read BIT-IDENTICAL (docs/mission-planner.md#L1098-L1113, CLAUDE.md#L19). It is recorded only from committed maths (`--write --from <commit>`) and again only `--because` a stated reason (CLAUDE.md#L19, docs/mission-planner.md#L1116-L1119). See [[regression-gate]].
- **Node suite.** `verify-mission.js` (stage `mission`): patched conics against an Earth–Moon integration held to a measured envelope, an Earth–Mars Hohmann check, and ten free returns flown again with the Earth and the Moon pulling together: planned at 1,000 to 10,000 km they pass 668 to 1,063 km lower, and planned at 500 km or less they hit the Moon (docs/mission-planner.md#L687-L726) (docs/mission-planner.md#L789-L810, docs/mission-planner.md#L671-L681).
- **Browser suite.** `verify-mission-ui.js` (stage `mission-ui`, 186 checks, run alone because a held handle's burn grows with the frames), through `window.__mission`, installed only when `window.__MISSION_TEST__` is set (docs/mission-planner.md#L983, CLAUDE.md#L19).
- **Layout and accessibility.** `verify-mission-layout.js` (`npm run mission-layout`) at ten sizes, and `axe-mission.js` (`npm run mission-axe`) at five viewports in both schemes, 180 runs, none failing (docs/mission-planner.md#L1077-L1093).
- **Unit tests.** `tests/mission/` (240 tests) and `tests/lib/lunar-equivalence.test.ts` (11) (docs/mission-planner.md#L850).
- **Mutation testing.** `npm run mutate:mission` (not in `test:all`) puts 212 faults from `verification/fixtures/mutants-mission.json` into the maths after checking an unmutated copy passes; 210 caught and two equivalent (docs/mission-planner.md#L1121-L1122, docs/mission-planner.md#L1188-L1190, CLAUDE.md#L19). A fault stopped only by the time limit counts as missed, and one such exposed an endless halving in the Moon search (docs/mission-planner.md#L1196-L1200).
- **Bake tools and their records.** Each bake writes a record under `verification/fixtures/` that a Vitest file holds the shipped data to: `gcat.json` (`known.test.ts`), `moon-map.json` (`moon-map.test.ts`), `de440.json` and the test points (`de440.test.ts`), `moons.json` and `moons-horizons.json` (`moons.test.ts`), `small-bodies.json` and its Horizons places (`small.test.ts`) (CLAUDE.md#L19, docs/mission-planner.md#L127-L128, docs/mission-planner.md#L380-L381, docs/mission-planner.md#L433-L435, docs/mission-planner.md#L474-L476). The Horizons route is held by `tests/server/horizons.test.ts` (docs/mission-planner.md#L748-L749).

See [[verification-harness]] for how these stages sit with the console's.

## Open questions

- **Byte-identical console.** The README and CLAUDE.md say the console's build is byte for byte the same with and without the planner (docs/mission-planner.md#L19-L21, CLAUDE.md#L19), but L70 changed the report chunk's link words, so 56 of 57 files match once hashes are taken out (CHANGES-FROM-LEGACY.md#L125). The rule seems to compare builds with and without the planner, not against `main`, but the sources do not say so outright.
- **Layers list.** CLAUDE.md and the README name a `mworkers` layer (CLAUDE.md#L19, docs/mission-planner.md#L619), but ledger row L69 lists only `mstate`, `mscene`, `mcomponents`, `mapp` (CHANGES-FROM-LEGACY.md#L124). The code has it (`scripts/check-deps.mjs` line 38), so the ledger row is the one behind.
- **Horizons caching.** The README says the server asks Horizons once an hour for each probe and keeps the answer (docs/mission-planner.md#L732-L733); L69 and CLAUDE.md say answers are kept six hours (CHANGES-FROM-LEGACY.md#L124, CLAUDE.md#L19). These may be compatible (an hourly key held six hours), but the sources do not reconcile them.
- **Layout states.** `verify-mission-layout.js` runs eighteen states, and the README names seventeen of them (docs/mission-planner.md#L1079-L1081): the one it leaves out is the page as it opens. The axe count of 180 is 5 viewports × 2 schemes × 18 (docs/mission-planner.md#L1089-L1090).

## Related

- [[readme-mission-planner]] — source summary.
- [[earth-moon-page]], [[libration-points]], [[lunar-track-console]], [[orbit-planner]].
- [[regression-gate]], [[verification-harness]], [[layer-dependency-rule]], [[verbatim-ports]], [[change-ledger]], [[data-provenance]].
