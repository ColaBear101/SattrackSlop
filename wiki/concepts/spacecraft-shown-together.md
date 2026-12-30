---
type: concept
title: "Several spacecraft at once: the ones shown with the one on screen"
tags: [earth-console, globe, architecture, data]
sources: [readme-globe-and-views, changes-from-legacy, claude-md-project-instructions]
created: 2026-12-20
updated: 2026-12-20
---

# Several spacecraft at once: the ones shown with the one on screen

**The spacecraft shown with the one on screen** (ledger row L104, CHANGES-FROM-LEGACY.md#L159) are up to eight catalogue spacecraft drawn on the [[globe-scene]] and the flat map beside the one the page analyses, each in a colour of its own (docs/globe-and-page.md#L170-L174). The one on screen is still the page's only subject: the passes, the readouts, the report and the Doppler panel are its own ([[doppler-and-transmitters]]); the others are drawn.

## Choosing them

The search's last button, *Show other spacecraft with it…*, opens a dialog: the list with each one's colour, name and number, *On screen* to analyse that one instead (the one that was on screen takes its place in the list and its colour), × to take one off, and a search of the catalogue (the picker's own ranking, its first 40) with a box to tick for each, up to eight (docs/globe-and-page.md#L176-L179). On the globe a press on a name does what *On screen* does. An orbit of the reader's own ([[orbit-planner]]) can be on screen with them; it has no number, so a swap takes the one pressed out of the list (CHANGES-FROM-LEGACY.md#L159).

## How each is drawn

- **On the globe** (`src/scene/also3d.ts`): a dot and a ring facing the camera in its colour, the ring in the in-view orange while the spacecraft is 5° or more above the observer's horizon, its orbit over one period about the instant shown, and its name beside it, hidden behind the globe (docs/globe-and-page.md#L179-L182). `orbit3d.ts`, a [[verbatim-ports]] file, gains one hook for it at a `CHANGED (L104)` line, `setOverlay`, called each frame after the camera has moved (docs/globe-and-page.md#L198-L199).
- **On the flat map** (`map-layers.svelte.ts`, `draw-map.ts`): each one's track on the trail the Layers panel chose, thinner than the one on screen's and under it, a marker in its colour ringed orange while above the mask, with its name, and a row each in the map's key; the map's picture names them for a screen reader (docs/globe-and-page.md#L182-L185).

Each is flown on its newest element set, asked for as it is added or as a link opens, as the one on screen's is ([[live-element-refresh]]: the cache API, then CelesTrak's OMM, then its lines, one request at a time), and checked again every ten minutes; under `?tle=embedded` none is asked for ([[assignment-snapshot-tle-embedded]]) (docs/globe-and-page.md#L189-L191). The catalogue was baked months before, and a set that old puts a low orbit thousands of kilometres from where it is (CHANGES-FROM-LEGACY.md#L159).

## In the link and the embed

The list is the address's `also=`, one word a NORAD number in the order they were added (`?sat=25544&also=48274&also=20580`; a list with commas is read too), so a link opens on the same set, and nothing is stored (docs/globe-and-page.md#L187-L189). One word a number, rather than a list with commas, because the address writer in the entry escapes a comma as `%2C` outside the layers' list, and teaching it otherwise cost 14 bytes the entry did not have (CHANGES-FROM-LEGACY.md#L159).

The [[embed]] draws them too, with the console's own store, its names not pressable. The builder's *Other spacecraft* lists the ones on the page, each kept or left out, its swatch the colour the embed draws it in, and writes them right after `sat=`; `src/lib/embed/link.ts` carries copies of the reader, the limit and the colours, held equal by the tests, because the builder importing `src/lib/catalogue/also.ts` would split it into a chunk the entry names (docs/globe-and-page.md#L192-L193; CLAUDE.md#L17).

## What it cost the entry

Only the button is in the entry; the store, the dialog (its styles injected) and the globe's part are one chunk, `also-chunk`, the one file the entry names for it, and the overlay `also3d` a chunk it fetches (docs/globe-and-page.md#L195-L199). The entry went from 91,877 to 91,989 bytes of the 92,000-byte budget, 11 left ([[lazy-chunks-and-entry-budget]]); each way that was found to cost more is in the row: an `$effect.root` (22 bytes in `index-client`), a stylesheet named by the entry, a `three` chunk split from the scene, and the commas (CHANGES-FROM-LEGACY.md#L159). The gate is BIT-IDENTICAL ([[regression-gate]]).
