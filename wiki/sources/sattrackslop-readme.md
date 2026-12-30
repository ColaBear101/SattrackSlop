---
type: source
title: "SattrackSlop README (Ground Track Console)"
authors: ["SattrackSlop project"]
url: "https://sattrackslop.vercel.app"
raw: "README.md#L1-L179, docs/"
snapshot: "34a23be (2026-12-07)"
ingested: 2026-11-24
created: 2026-11-24
updated: 2026-12-30
tags: [earth-console, meta]
entities: [knacksat-2, celestrak, earth-moon-page, lunar-track-console, legacy-earth-console, mission-planner]
concepts: [regression-gate, sgp4-propagation, data-provenance, forget-data]
---

# SattrackSlop README (Ground Track Console)

The project's own account is a short front page, `README.md`, and fifteen pages in `docs/`, one to a subject, which the front page lists under *Documentation* (README.md#L140-L160). Until 2026-12-30 they were one file, a front page over a folded "full technical README" of about 6,000 lines. The split moved the text as it stood; six source pages, made before it, cover the parts. This page is the parent: it summarises the front page and says which source page covers which file.

## Front page (README.md#L1-L179)

- **What it is.** "Ground Track Console": pick a satellite, see where it is and where it goes, and when it is above your horizon (README.md#L5). It started as a coursework assignment — read a Two-Line Element set, report the orbital elements, plot a day of ground track, and total the time above 5° elevation from Bangkok — and grew into a small console (README.md#L15). See [[readme-overview-and-assignment]].
- **How it works.** The page runs SGP4 (via satellite.js) on a satellite's element set every few seconds over the chosen window, computes elevation and azimuth from the observer, finds the stretches above the 5° mask and totals them; the globe is three.js, the page Svelte 5 + TypeScript built with Vite (README.md#L81-L83). See [[sgp4-propagation]], [[pass-prediction]].
- **Trusting the numbers.** It is a rebuild of an original single-file page ([[legacy-earth-console]]) and the numbers did not change: `npm run gate` compares 67,488 computed values (38 spacecraft, from Bangkok, over 24 and 72 hours) with the original exactly and must print `BIT-IDENTICAL`; 41 further stages surround it (README.md#L98-L100). See [[regression-gate]], [[verification-harness]].
- **Data and privacy.** Fonts, maths library and Earth imagery ship with the page; external requests go to the cache API or [[celestrak]] (fallback tle.ivanstanojevic.me), Open-Meteo for place names, and NASA GIBS for clouds and close-up imagery. Everything kept stays in the browser and "Forget what this page stored" removes it (README.md#L102-L121). See [[data-provenance]], [[forget-data]].
- **Where things are.** `src/` console, `server/`+`shared/` optional cache API, `data/` catalogue and tables, `mission.html` with `src/mission/` and `src/lib/mission/` the [[mission-planner]] (a build of its own), `public/` the lunar track console and the Earth–Moon page's stub, `verification/`+`tests/` the checks, plus the ledger and `CLAUDE.md` (README.md#L123-L138). See [[changes-from-legacy]], [[claude-md-project-instructions]].
- **Other pages.** Linked from the header as "testing": the lunar track console and the mission planner, which took in the Earth–Moon system page (README.md#L7-L9). See [[lunar-track-console]], [[mission-planner]], [[earth-moon-page]].
- **Licences.** The code is MIT (the root `LICENSE`, and `package.json`); the data carried from others keeps its own terms: SatNOGS DB's transmitters, aliases and 1,437 element sets CC BY-SA 4.0, CelesTrak's 721 as published, Natural Earth, NOAA's WMM and NASA's pictures public domain; the fonts under the SIL Open Font License (README.md#L163-L180).
- **Embedding.** *Embed*, beside the spacecraft's name and star in the header, makes the code for an `<iframe>` showing one spacecraft on the globe or the map in another page, `embed.html`, with the console's link words and four of its own (`ui=`, `theme=`, `speed=`, `place=`/`zone=`) (docs/exports-links-and-embeds.md#L16-L37). See [[embed]].
- **The mission planner.** "Fly a craft of your own, in testing": a page of its own that flies a craft the way Kerbal Space Program does (README.md#L26). See [[readme-mission-planner]].

## Section source pages

| Files | Source page | Covers |
|---|---|---|
| `README.md`, `docs/overview.md`, `docs/assignment.md` | [[readme-overview-and-assignment]] | The front page, what each page fetches, the map of the code, the assignment: elements, ground track, visibility, how the Earth numbers are checked |
| `docs/globe-and-page.md` | [[readme-globe-and-views]] | The 3D globe, catalogue colouring, realistic globe, close-up, attitude, uploaded models, navigation |
| `docs/ar-sky-view.md`, `docs/architecture.md` | [[readme-ar-and-architecture]] | AR sky view, sky atlas, declination, radar, Snap; the central-body seam; the gate |
| `docs/orbital-decay.md`, `docs/orbit-planner.md` | [[readme-decay-and-planner]] | Decay histories and forecast, comparison, the planner, the Professor |
| `docs/mission-planner.md` | [[readme-mission-planner]] | The mission planner: its page and build, panel, craft, nodes, model, trips, probes, the link, what is checked |
| `docs/moon-pages.md`, `docs/data-provenance.md`, `docs/exports-links-and-embeds.md`, `docs/observer-and-naked-eye.md`, `docs/doppler-and-radio.md`, `docs/staying-current.md`, `docs/running-and-checks.md` | [[readme-moon-data-and-radio]] | Moon pages, data provenance, exports, links and embeds, the observer, naked-eye visibility, Doppler, refresh, decayed objects, running it |

## Where this fits

The README is the main narrative source. The ledger [[changes-from-legacy]] records each intentional difference from the old page, and [[claude-md-project-instructions]] records the working rules. The wiki pattern itself is described in [[llm-wiki-idea-file]].
