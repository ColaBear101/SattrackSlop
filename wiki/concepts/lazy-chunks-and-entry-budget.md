---
type: concept
title: "Lazy chunks and the entry budget"
tags: [architecture, verification]
sources: [claude-md-project-instructions, changes-from-legacy, readme-mission-planner]
created: 2026-11-24
updated: 2026-12-28
---

# Lazy chunks and the entry budget

The rebuilt Earth console ships a small **entry** — the JavaScript the page cannot start without — and fetches almost every feature as a **lazy chunk** when something first needs it. The entry's gzipped size is held to a fixed **budget**, and the first screen's JavaScript to a **ceiling**, both enforced by `verify-visitor.js` (CLAUDE.md#L16). Because these limits bind, the [[change-ledger]] records the byte cost of nearly every later change, which makes it a running history of the budget.

## Why the page is split

The ledger gives the reasons row by row: the old page's single file was about 270 KB gzipped (CHANGES-FROM-LEGACY.md#L89); the orbit planner was about 150 KB of its script and nothing on the first screen needs it (CHANGES-FROM-LEGACY.md#L83); the written report is below the first screen and is most of the page's words (CHANGES-FROM-LEGACY.md#L89); most visits never scroll to the decay section (CHANGES-FROM-LEGACY.md#L73); the star sky is not on the critical path (CHANGES-FROM-LEGACY.md#L79).

## The chunks, as CLAUDE.md lists them

From the project instructions (CLAUDE.md#L16), with the trigger each is fetched on where one is given:

| Chunk | Fetched when |
|---|---|
| planner, AR (with its provider, `provider.ts`), report, Eden client, scene, sky data, export, grid square | listed without triggers in CLAUDE.md (the ledger gives some: report once the first answer is on screen; Eden client the first time the page asks its API; planner when the browser is idle after the first answer or on the pill, CHANGES-FROM-LEGACY.md#L89, CHANGES-FROM-LEGACY.md#L83) |
| `NowState` (rail's state now; shares `maidenhead` with the grid square) | not stated |
| `sky-live` (sky plot's live layer) | first time the clock is inside the pass it shows |
| `suntimes` (pass list's Sun times and words) | once there are passes |
| `PassFilterBar` / `PassFilter` | the bar once there are passes; its panel at the first press |
| `pass-ics` (one-pass calendar) | first press, with the export chunk; shares the `share` chunk with the AR view |
| `decayed.svelte` (picker's "decayed now" marks) | first time the list opens; never under `?tle=embedded` |
| `watch-press` (watchlist star) | first press |
| `alias` (picker's other names; its table is a file, `assets/aliases-<hash>.json`, L65) | together, the first time something is typed (not on opening) |
| `xpdr` (the transponder calculator, L63; its table is a file, `assets/transponders-<hash>.json`) | first opening of *Uplink and transponders* |
| `DecayCompare` (with store, chart, view controls, words, style) | first press of "Compare with other spacecraft", or when the Decay section comes near with the panel left open |
| `direct-history` (decay history's direct fetch) | first history request that has to ask CelesTrak itself |
| `realism` (with `realism-detail.ts`, `realsky.ts`) | when the "Realistic" surface is on, which since L98 is the page's default, so on the first screen; fetches GIBS tiles only close up |
| `RealNote` (the note that suggests a lighter surface, with `lib/text/realnote.ts`; L98) | when the device fails `scene/afford.ts`'s test while Realistic is on |
| `moon` (`lib/core/moon.ts`) | shared by `realism` and the AR view's drawn sky, which fetches it the first time it paints one (ledger row L92, CHANGES-FROM-LEGACY.md#L147) |
| `atlas` (the AR view\'s [[ar-sky-atlas]]: `lib/ar/atlas.ts`, `lib/sky/`, `lib/net/visual.ts`, `lib/text/arsky.ts`; 65 kB; L115) | asked for by `arview.ts` as the AR view opens, which goes on without it (CLAUDE.md#L16) |
| `closeup` (craft's pass, glTF loader, card, `state/attitude.svelte.ts`) | first press of the Close-up camera or of Onboard, whose aim it holds (L89) |
| `flight` (flight panel) | first press of "How it flies…" |
| `attitude` (shared pose arithmetic) | shared chunk |
| `uploads` (reader's model panel) | first press of "Your model…" |
| `three.module` | its own chunk, "since the scene and those two share it" — which two is ambiguous in CLAUDE.md; row L72 says the scene and "the two new chunks" (CHANGES-FROM-LEGACY.md#L127); `look-glsl` is likewise shared |
| `models.svelte` (reader's models in IndexedDB) | with the close-up, and by Forget |
| `catcolour` (with `lib/catalogue/classify.ts`) | first choice of a colouring under Layers → Catalogue |
| `satcat` (`data/satcat.json`) | by "By type" and "By purpose" only |
| `borders-chunk` (the country borders' loader, words and the component that hands them to the globe) and `borders3d` (`scene/borders3d.ts`), with the file `borders-110m` or `borders-10m`; L114 | first time *Country borders* is on; the map asks `borders-chunk` for the 1:110m lines itself |
| `direct` (the element set's direct fetches, with the OMM's reader `omm`; L97) | the first time the cache API has no answer; `omm` also when the API's answer or the stored set carries an OMM |
| `AddSet` (the picker's paste field, with `state/addset.ts` and `lib/text/addset.ts`; L97) | first press of "Paste a TLE or OMM, or look up a NORAD number…"; the button's words, the *Added this visit* heading and the `added` store stay in the entry |
| `map-chunk` (the flat map: `MapView`, `draw-map`, its Layers panel and full screen, the key's catalogue rows; L86) | first time the Map tab is shown |
| `EmbedBuilder` (the embed's builder, `components/share/EmbedBuilder.svelte`, with `lib/text/embed.ts` and `lib/embed/link.ts`; L102) | first press of Embed in the header, beside the star; handed `app` and `globe`, importing nothing from the entry; the button's two words (`lib/text/embed-open.ts`) stay in the entry |
| test facade | only when `window.__GT_TEST__` is set; must not be in the entry (CLAUDE.md#L18) |

The three SatNOGS tables are files, not chunks (L65): a browser keeps a failed `import()` for the life of the page, and a fetch can be made again (CLAUDE.md#L14, CHANGES-FROM-LEGACY.md#L120). The downlink table is asked for by `app.load` at every analysis, a no-op once it has come (CLAUDE.md#L16).

Two notes from the same paragraph: the report's chunk holds only the comparison's button, its two sentences and the import, and imports nothing of `DecayCompare`; and CelesTrak's page reader lives in the `lifetime` chunk, which the first screen fetches anyway, because as a chunk of its own it cost the first screen more than its ceiling allowed (CLAUDE.md#L16; also CHANGES-FROM-LEGACY.md#L123).

## The import rule

A lazy chunk must import nothing from the entry — not `app`, not `globe-state`, not `ui/Rich.svelte` — or the bundler splits the entry's shared modules into chunks of their own; so, for instance, the close-up is handed the globe and the app in `attach()` (CLAUDE.md#L16). A Svelte feature used only by a lazy component (the instructions cite `{#await}` and `bind:value` on a select) still lands in `index-client`, which counts toward the entry (CLAUDE.md#L16). The ledger shows the rule's consequence: when the lifetime chunk lost its last import from the entry, the bundler's dynamic-import helper moved to a new `rolldown-runtime` chunk, which `index.html` preloads and `verify-visitor` counts in the entry (CHANGES-FROM-LEGACY.md#L123). In practice the measured build is the arbiter: `PassFilterBar`, `DecayCompare` and `map-chunk` import `app`, `globe-state` and the UI components from `index` without splitting anything (the entry stays four files), so check the built chunk graph rather than assume. This rule is separate from, but sits alongside, the [[layer-dependency-rule]].

## Current figures

Per CLAUDE.md (CLAUDE.md#L16):

- The entry is ~91.5 KB gzipped in four files (91,546 bytes with L62–L65, 454 under the budget; 91,991 bytes after L105: 91,989 with L104's button and its loader, then 2 bytes for the builder chunk's new hashed name, which the entry imports; 91.91 with L102's Embed button) — `index`, `index-client`, `rich` and `rolldown-runtime`. It had grown to 91.74 by L85 (0.26 KB under the budget); moving the flat map into `map-chunk` with L86 brought it to 89.31, 2.7 KB under; the sixth camera's button, words, branch and the globe's class for it (Onboard, L89) made it 89.51, 2.5 KB under (CLAUDE.md#L16; CHANGES-FROM-LEGACY.md, row L89). It read 90.01 after the mission planner's merge and the shorter key (L94), and 90.73 with the globe's view in the link (L96: `readView`/`writeView` in `state/url.ts` and the globe's half in `globe-state`), 1.3 KB under (CLAUDE.md#L16; CHANGES-FROM-LEGACY.md#L151). With L97 (the OMM, Space-Track and the picker's paste) it is 91.36, 0.6 KB under: the direct fetches were made a chunk (`direct`) to pay for the picker's button, the `added` store and the OMM path in the live store (CLAUDE.md#L16; CHANGES-FROM-LEGACY.md#L152).
- With L98 (the Realistic surface the default) the entry measured 91.64 kB in `verify-visitor` (the note's state in `globe-state` and its lazy import in `GlobeControls`); the note itself is `RealNote`, a chunk fetched only when the device fails the test while Realistic is on, and the test is in the scene's chunk (`scene/afford.ts`) (CHANGES-FROM-LEGACY.md#L153).
- The budget is **92 KB** (`ENTRY_BUDGET` in `verify-visitor.js`), 90 KB until L72; it binds.
- The first screen's JavaScript had a ceiling 5 % over the **327.9 kB** it was re-measured at with L71–L73, until L101. Since L98 the first screen fetches the `realism` chunk (with `moon`, `look-glsl` and `attitude`) and the look's maps; with the maps sized to the opening view (their first form took the GPU's widest, 17.6 MB) `verify-visitor` measured 355.99 kB of JavaScript, over the 344.3 kB ceiling, and 6.07 MB in all, 3.58 MB of it the 4096 Milky Way, over the 1.39 MB ceiling for everything; the ledger row leaves the ceilings for the owner to decide (CHANGES-FROM-LEGACY.md#L153). L101 trimmed the opening view rather than raise them: the Milky Way's 2048 in place of its 4096 and the ground's own city lights in place of the Black Marble's 4096, until the view comes close, take everything to 2,733.5 kB; the JavaScript, 356.1 kB, is unchanged, the realistic look's own five chunks (21.8 kB) being the whole of its excess. The owner then had both ceilings re-measured on the trimmed view: the JavaScript held to 5 % over **356.12 kB** and everything to 5 % over **2,733.5 kB** (`MEASURED` in `verify-visitor.js`); the entry keeps its 90.0 kB measurement, the 92 KB budget binding below its ceiling (CHANGES-FROM-LEGACY.md#L156).
- Anything added to the entry, the scene, the lifetime chunk or the Decay panel's chunks must be paid for there.

## History from the ledger

Figures as each row states them (units as written; the ledger mixes "KB" and "kB"):

| Row (file line) | Entry | Budget / ceiling stated |
|---|---|---|
| L34 (CHANGES-FROM-LEGACY.md#L89) | 83 KB gzipped | budget 90 |
| L18 (CHANGES-FROM-LEGACY.md#L73) | main chunk 85 KB gzipped | under its 90 KB budget |
| Q (CHANGES-FROM-LEGACY.md#L43) | — | ceilings 5 % above measurement; 90 KB budget "not asserted, not met yet" |
| L55 (CHANGES-FROM-LEGACY.md#L110) | 87.15 → 87.60 kB, then 87.81 kB | had been 163 bytes over the old 5 % ceiling on 83,274 bytes; that ceiling re-based to 92.0 kB, "the 90 KB budget … is the one that binds" |
| L56 (CHANGES-FROM-LEGACY.md#L111) | 87.81 → 88.14 kB | within 90 KB |
| L57 (CHANGES-FROM-LEGACY.md#L112) | 88,144 → 88,547 bytes | within 90 KB |
| L58 (CHANGES-FROM-LEGACY.md#L113) | 88,547 → 88,776 bytes | within 90 KB |
| L59 (CHANGES-FROM-LEGACY.md#L114) | 88,778 → 88,982 bytes | within 90 KB |
| L60 (CHANGES-FROM-LEGACY.md#L115) | 89,356 bytes | within 90 KB |
| L61 (CHANGES-FROM-LEGACY.md#L116) | 89,352 → 89,643 bytes | within 90 KB |
| L66 (CHANGES-FROM-LEGACY.md#L121) | 89,738 bytes | first screen 324.63 kB of 324.8 kB allowed |
| L68 (CHANGES-FROM-LEGACY.md#L123) | 89,582 B in four files (89,735 B in three before) | first screen 324.75 kB, ceiling 324.8 kB; the 90 KB budget "had 265 B left" before the move |
| L72 (CHANGES-FROM-LEGACY.md#L127) | 90.0 kB | budget raised 90 → 92 KB at the owner's decision; first screen re-measured at 327.9 kB |
| L102 (CHANGES-FROM-LEGACY.md#L157) | 91,630 → 91,854 bytes | the Embed button; first screen 356.67 kB of JavaScript and 2,734.0 kB in all, within their ceilings |
| L101 (CHANGES-FROM-LEGACY.md#L156) | 91.64 kB | first screen re-measured at the owner's decision on the trimmed Realistic view: 356.12 kB of JavaScript, 2,733.5 kB in all |
| L103 (CHANGES-FROM-LEGACY.md#L158) | 91.91 → 91.88 kB (91,877 bytes) | the page's sentences reworded (stop-slop); first screen 356.69 kB of JavaScript and 2,734.2 kB in all, within their ceilings |
| L104 (CHANGES-FROM-LEGACY.md#L159) | 91,877 → 91,989 bytes | the picker's *Show other spacecraft with it…* and its loader, everything else in `also-chunk` ([[spacecraft-shown-together]]); first screen 356.81 kB of JavaScript and 2,734.3 kB in all, within their ceilings |
| L105 (CHANGES-FROM-LEGACY.md#L160) | 91,989 → 91,991 bytes | nothing of the embed's zoom, which is in the embed's build and the builder's chunk: the builder chunk's new hashed name, which the entry imports; first screen 356.80 kB of JavaScript and 2,734.3 kB in all, within their ceilings |
| L62–L65 on the main line (CHANGES-FROM-LEGACY.md#L120) | 91,991 → 91,546 bytes | the AR view's provider moved into the AR chunk; first screen 336.21 kB of JavaScript, its measurement lowered to 335.98 kB because the downlink table is no longer a chunk, and 2,734.0 kB in all |
| L114 (CHANGES-FROM-LEGACY.md#L169) | 91,622 → 91,943 bytes | the *Country borders* switch, its note, its word in the link and the address of the one chunk; everything else in `borders-chunk` and `borders3d`; 57 bytes left |

Small discontinuities between consecutive rows (e.g. 88,776 then 88,778; 89,356 then 89,352) are as written in the ledger.

## Discrepancies

- Row Q's "not asserted, not met yet" (CHANGES-FROM-LEGACY.md#L43) predates the later rows and conflicts with CLAUDE.md's statement that `verify-visitor.js` holds the entry to the budget (CLAUDE.md#L16).
- CLAUDE.md's 90.66 KB figure "with L76's choices" (CLAUDE.md#L16) is not restated in row L76, which says only that the entry holds the radios, the key's branch and the controller (CHANGES-FROM-LEGACY.md#L131).

## The mission planner is not a chunk

The [[mission-planner]] is a second page with a build of its own, `vite.mission.config.ts`, run after the console's (`npm run build:site`), writing only `dist/mission.html` and `dist/mission/assets/`. It must never become an input of `vite.config.ts`, which would re-cut the console's chunks; the console's `dist/index.html` and `dist/assets/` must stay byte-identical with and without it (CLAUDE.md#L19). It therefore costs the console's entry and first screen nothing; the console's link to it (ledger row L70) changed the report chunk's words alone, +19 B gzipped, outside the entry (CHANGES-FROM-LEGACY.md#L125). At the merge (34a23be) `verify-visitor.js` passed with the planner present.

## The embed is not a chunk either

The [[embed]] page is a third build, `vite.embed.config.ts`, run after the planner's, for the same reason; it writes only `dist/embed.html` and `dist/embed/assets/` and addresses every asset the console's build wrote at `/assets/` instead of writing it again (CLAUDE.md#L17). Only its builder is a chunk of the console, `EmbedBuilder`.

## Related

- [[test-facade]] — the lazy chunk that must never reach the entry
- [[verification-harness]] — `verify-visitor` and its weight checks
- [[change-ledger]] — where each change's byte cost is recorded
- [[decay-comparison]], [[realistic-globe]], [[close-up-camera]], [[reader-uploaded-models]], [[catalogue-colouring]], [[satellite-aliases]], [[decayed-objects]] — features delivered as lazy chunks
