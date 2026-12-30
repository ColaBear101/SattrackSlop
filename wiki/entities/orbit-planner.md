---
type: entity
kind: tool
title: "Orbit planner"
tags: [planner, earth-console, verification]
sources: [readme-decay-and-planner]
created: 2026-11-24
updated: 2026-12-07
---

# Orbit planner

The **orbit planner** is the Earth console's feature for designing an orbit nobody flies: the reader types orbital elements and the console treats the result like a catalogue spacecraft — globe and ground track, observer passes, naked-eye verdict (on an assumed standard magnitude), Doppler card (which asks for a frequency), both exports and the Decay section (docs/orbit-planner.md#L5-L9). It shares a drawer with [[the-professor]]. It is meant for learning, sizing and comparing orbits; the orbit is exactly what SGP4 makes of the elements, with no thrust, station-keeping or radiation pressure (docs/orbit-planner.md#L11-L14).

## Opening it

The planner is not on the first screen. Its maths, the Professor, the Professor's words, the drag integrator, the form's controller and the form's markup are six lazy chunks; five are fetched when the browser is idle after the first answer, or immediately when the pill is pressed, and the sixth (the drag integrator) is shared with the Decay section (docs/orbit-planner.md#L18-L22). If a chunk cannot be fetched, the pill disappears and the console is unchanged (docs/orbit-planner.md#L22-L26). The old page loaded the planner's five scripts before first paint (docs/orbit-planner.md#L26-L27). See [[lazy-chunks-and-entry-budget]].

Entry points: *Plan an orbit* in the header (*+ Plan* at 1,080 px and below); the picker's *+ Plan a custom orbit…* row; Enter on a search matching nothing (the search becomes the name); and, for a designed orbit, the header's *Custom orbit · edit* chip and *Edit in planner* in the answer rail's *Source* tab (docs/orbit-planner.md#L29-L34). Layout depends on room: a drawer replacing the rail from 901 px wide and 561 px tall, a panel under the globe at 900 px and narrower, or a full-screen dialog when wide but 560 px tall or less (docs/orbit-planner.md#L34-L37).

## The form

The form takes a name, a starting point (the spacecraft on screen, a saved orbit, or one of eleven presets from ISS-like to Molniya and Tundra), the orbit as altitudes, as *a* and *e*, or as a period, plus inclination, node (RAAN or local time of the ascending node), argument of perigee, mean anomaly, an epoch in UTC, and what the craft is (docs/orbit-planner.md#L39-L42). Altitudes are **mean** altitudes, so they can differ from the element card's by kilometres to tens of kilometres (docs/orbit-planner.md#L42-L45). A name already used by a catalogue spacecraft or saved orbit is refused (docs/orbit-planner.md#L45).

Typing is never blocked or rewritten, and a starting point fills only the form. The console changes only on *Add to console*, *Update on globe* or *Save as new*; an orbit SGP4 cannot fly is refused with SGP4's own reason (docs/orbit-planner.md#L47-L49). Notes update 160 ms after the last keystroke, and at 500 ms the page's own pass finder runs the draft so the Professor's pass figures match the rail's (docs/orbit-planner.md#L49-L51).

How the elements become a TLE is covered in [[elements-to-tle-conversion]]; the drag input in [[drag-area-over-mass]].

## The placeholder number

A designed orbit gets a catalogue number `O0001`, `O0002` and on, using NORAD's Alpha-5 scheme, which skips the letters I and O, so no real object can carry a number starting with O (docs/orbit-planner.md#L105-L108). Numeric placeholders were rejected because the catalogue already uses thirteen numbers from 98247 to 99416 (docs/orbit-planner.md#L108-L109). Identity is the flag `custom`, never the number: a custom entry carrying 25544 finds no downlink and is not treated as docked to the ISS (docs/orbit-planner.md#L111-L113). Adding an orbit makes zero requests to any host, and `fetchLiveTle` independently refuses anything that is not one to five digits (docs/orbit-planner.md#L113-L116). The counter only grows, stops at `O9999`, and survives an empty list (docs/orbit-planner.md#L116-L118, docs/orbit-planner.md#L294-L296).

## Saved orbits

Orbits are kept in `localStorage` under `gt.custom` as the typed elements only — no lines, number, flag or B* — so the TLE is rebuilt and revalidated on every read (docs/orbit-planner.md#L264-L272). At most 12 orbits and 24 code points of name; the thirteenth Add is refused with nothing evicted (docs/orbit-planner.md#L272-L273). If storage is blocked or full, the orbit works for the visit and the form says it will not be remembered (docs/orbit-planner.md#L278-L279).

`Planner.sanitizeStore` treats stored data as hostile: oversized records are dropped unread, non-JSON or wrong-version records are moved to `gt.custom.bak`, only named fields are read (so a `__proto__` key dies), and names are cleaned of control and bidirectional characters and leading spreadsheet-formula characters (docs/orbit-planner.md#L281-L292). Tabs are last-writer-wins; tombstones were considered and rejected as too much machinery for twelve orbits (docs/orbit-planner.md#L296-L299). The store is per browser and per origin (docs/orbit-planner.md#L299-L301).

## Decay, exports and the snapshot

- **Decay.** No history and no request; the page's atmosphere is run three times and reported as a duration with a range, never a date. See [[orbital-decay-forecast]] (docs/orbit-planner.md#L305-L318).
- **Exports.** No column is added (columns are only ever appended, pinned by `verify-export.js`). The `satellite` column ends ` (custom orbit)`, `norad` is the placeholder, `tle_source` states that nothing was fetched, and the calendar `SUMMARY` starts `[custom orbit] ` (docs/orbit-planner.md#L340-L348).
- **Snapshot.** Under `?tle=embedded` ([[assignment-snapshot-tle-embedded]]) the planner is off by design: none of its five own chunks is fetched, nothing is restored or written, and the *Plan* pill stays but is `aria-disabled` with an explanation (docs/orbit-planner.md#L350-L354).
- **Comparison.** With a planned orbit selected the [[decay-comparison]] panel is put away (docs/orbital-decay.md#L298-L299).

## Verification

The README names several layers (docs/orbit-planner.md#L358-L479):

- `verify-planner.js` — 665 node checks against `satellite.js`, an independent checksum and real element sets; 49 injected faults all caught (docs/orbit-planner.md#L361-L389).
- `verify-custom.js` — 208 in-page checks in 24 groups: zero requests, poisoned stores, blocked storage, the thirteenth Add, the counter, two tabs, chunk failures (docs/orbit-planner.md#L421-L428).
- `verify-planner-ui.js` — drives the form, notes, fixes and saved list across twelve viewports and both colour schemes; `behaviours.json` traces seventy behaviours to their checks (docs/orbit-planner.md#L430-L438).
- `verify-visitor.js` — loads the page without the test flag to confirm the lazy-loading order (docs/orbit-planner.md#L442-L451).
- Mutation testing: 79 guards removed from the old page, and 86 mutants of `src/` via `npm run mutate`, whose first run exposed an unchecked twelve-orbit cap in the cross-tab merge (docs/orbit-planner.md#L453-L468).
- The [[regression-gate]] still reads `BIT-IDENTICAL` on all 67,488 values with the planner loaded (docs/orbit-planner.md#L438-L440).

## Stated limits

No osculating input, maneuvers, thrust, station-keeping, radiation pressure or solar-cycle model; only the orbit on screen is drawn on the globe; no share link, import/export of saved orbits, constellations or sync (docs/orbit-planner.md#L503-L507). `O0001` is not a NORAD number; the epoch runs 2000–2056 (docs/orbit-planner.md#L508-L510). Deep-space orbits far from their epoch are slow to compute, so Add moves the window to the epoch when it is more than 10 days away (docs/orbit-planner.md#L511-L519). Screen readers, Firefox, Safari and real phones were not tried (docs/orbit-planner.md#L522-L525). The README directs mission analysis to tools such as GMAT or STK (docs/orbit-planner.md#L529).

## Related

- [[the-professor]], [[elements-to-tle-conversion]], [[drag-area-over-mass]], [[orbital-decay-forecast]].
- [[readme-decay-and-planner]] — source summary.
