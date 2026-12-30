---
type: source
title: "README: Orbital decay and the orbit planner"
authors: ["SattrackSlop project"]
raw: "docs/orbital-decay.md#L1-L342, docs/orbit-planner.md#L1-L529"
snapshot: "34a23be (2026-12-07)"
ingested: 2026-11-24
created: 2026-11-24
updated: 2026-12-28
tags: [decay, planner, earth-console, orbital-mechanics, verification]
entities: [orbit-planner, the-professor, knacksat-2, celestrak]
concepts: [orbital-decay-forecast, decay-comparison, elements-to-tle-conversion, drag-area-over-mass, tle-two-line-element-set, sgp4-propagation, brouwer-vs-kozai-mean-motion, assignment-snapshot-tle-embedded, regression-gate]
---

# README: Orbital decay and the orbit planner

Two adjacent sections of the project `README.md` (part of [[sattrackslop-readme]]). The first, *Orbital decay and remaining life*, explains how the Earth console forecasts when a catalogue spacecraft runs out of altitude, how well that forecast does against real re-entries, what it refuses to answer, and the multi-spacecraft comparison panel. The second, *Your own orbits: the planner and the Professor*, describes the [[orbit-planner]], which turns typed orbital elements into a two-line element set the rest of the console runs on, and [[the-professor]], a panel of worked advice about an orbit; it closes with an inventory of what is and is not checked.

## Orbital decay and remaining life (`docs/orbital-decay.md` L1–L342)

- **Motivation.** [[knacksat-2]] is losing altitude: [[celestrak]]'s record shows mean altitude falling from 418.6 km to 362.9 km between 5 Feb and 13 Sep 2026, 55.7 km in 220 days and accelerating (docs/orbital-decay.md#L5-L8).
- **Where the history comes from.** CelesTrak's `graph-orbit-data.php` page embeds every mean element set it has held in a `plotData` string (534 rows for KNACKSAT-2); its "SMA" column is actually mean altitude (docs/orbital-decay.md#L12-L15). The page asks its own cache API (`/api/history/<id>`) first and CelesTrak directly otherwise, parsed by one shared function, `shared/plot.ts` (docs/orbital-decay.md#L20-L23). Rows are accepted between 80 km and 400,000 km mean altitude; an earlier 60,000 km ceiling wrongly discarded high eccentric orbits such as XMM-NEWTON (docs/orbital-decay.md#L30-L33). Failures are reported as one of six causes, four of which offer a retry (docs/orbital-decay.md#L33-L36). Fetches are slow and unpredictable (2 s to over 90 s observed), so they run only on a button press, with a 75 s give-up and a 12-hour cache (docs/orbital-decay.md#L38-L44).
- **Why not extrapolate the line.** A drag model with an atmosphere shape from a standard table and amplitude calibrated from the object's own history; the absolute density scale cancels, and three implementation choices each changed the answer (docs/orbital-decay.md#L46-L89). See [[orbital-decay-forecast]].
- **How well it works.** A backtest on 35 objects that actually re-entered (31 got a date), by lead time and by the length of the forecast given; usable to about two months, months early from three; how the mended fit, the old one and the still air compare (docs/orbital-decay.md#L91-L177).
- **What it refuses to answer.** Boosted objects, no measurable decay, too little history, eccentric orbits (with a perigee-based explanation), and dates already past ("Probably re-entered") (docs/orbital-decay.md#L179-L222).
- **Comparing with other spacecraft.** A lazily loaded panel charting several spacecraft's altitude histories and forecasts on one axis, with strict request limits (docs/orbital-decay.md#L224-L319). See [[decay-comparison]].
- **KNACKSAT-2.** A worked result table: mean altitude 362.9 km, decay rate −0.289 km/day, fitted density trend −0.32 %/day, fixed-atmosphere estimate 2027-02-11, trend estimate 2027-05-02, all on its record to 13 September 2026 (docs/orbital-decay.md#L323-L332). An SGP4 B*-based propagation to 120 km gives 2027-06-09 (docs/orbital-decay.md#L334-L336); by 27 December 2026 the record pointed to 19 or 21 January 2027 (docs/orbital-decay.md#L338-L342). Detail belongs on [[knacksat-2]].

## Your own orbits: the planner and the Professor (`docs/orbit-planner.md` L1–L529)

- **Overview.** A typed orbit is treated like a catalogue spacecraft by the globe, ground track, passes, visibility verdict, Doppler card, exports and Decay section; it is exactly what SGP4 makes of the elements, with no thrust, station-keeping or radiation pressure (docs/orbit-planner.md#L5-L14).
- **Opening it.** Six lazy chunks, loaded when idle after the first answer; entry points in the header, picker and answer rail; responsive drawer/panel/dialog layout; form fields and mean-altitude semantics; the console changes only on explicit buttons (docs/orbit-planner.md#L16-L51). See [[orbit-planner]].
- **How the elements become a TLE.** The planner writes ordinary 69-character lines and four measured traps (Kozai vs Brouwer inversion, rounding order, radius and rotation constants, SGP4's lack of validation) (docs/orbit-planner.md#L53-L101). See [[elements-to-tle-conversion]].
- **The placeholder number.** Designed orbits are numbered `O0001` onward in Alpha-5 style, which no real object can carry; identity is a `custom` flag, never the number (docs/orbit-planner.md#L103-L119).
- **Drag: area over mass, not B\*.** The user gives area over mass with Cd fixed at 2.2; B* is matched to the page's atmosphere at the epoch height, with tables comparing SGP4 and the lifetime model (docs/orbit-planner.md#L121-L185). See [[drag-area-over-mass]].
- **The Professor.** A numbers layer (`advisor.ts`) and a words layer (`advisor-copy.ts`) with 87 records, a five-level severity scale, a ladder of certainty, one-click fixes and a single renameable label; it also annotates catalogue spacecraft (docs/orbit-planner.md#L187-L260). See [[the-professor]].
- **Saved orbits.** Stored in `localStorage` under `gt.custom` as typed elements only, at most 12, validated as hostile on read, last-writer-wins across tabs (docs/orbit-planner.md#L262-L301).
- **Decay for a planned orbit.** No history, so the page's atmosphere is run three times (drag ×3, ×1, ×⅓); the result is a duration and a range, never a date (docs/orbit-planner.md#L303-L336). See [[orbital-decay-forecast]].
- **Exports and `?tle=embedded`.** CSV and calendar exports mark designed orbits without adding columns; the [[assignment-snapshot-tle-embedded]] turns the planner off by design (docs/orbit-planner.md#L338-L354).
- **What is checked, and what is not.** Node suites `verify-planner.js` (665 checks) and `verify-advisor.js` (392 checks), page suites `verify-custom.js` (208 checks in 24 groups), `verify-planner-ui.js` and `verify-visitor.js`, mutation testing, Vitest unit tests, and a list of explicit limits; the [[regression-gate]] still reads `BIT-IDENTICAL` on all 67,488 values with the planner loaded (docs/orbit-planner.md#L356-L529).

## Where this fits

- [[orbital-decay-forecast]] — the calibrated forecast for catalogue objects and the assumed band for planned orbits.
- [[decay-comparison]] — the compare-with-other-spacecraft panel.
- [[orbit-planner]] — the planner as a feature: opening, form, saved orbits, placeholder numbers, exports, checks.
- [[the-professor]] — the advice panel.
- [[elements-to-tle-conversion]] — how typed elements become a valid TLE.
- [[drag-area-over-mass]] — area-over-mass input and the matched B*.
- [[knacksat-2]], [[celestrak]] — the worked example and the history source.
- [[tle-two-line-element-set]], [[sgp4-propagation]], [[brouwer-vs-kozai-mean-motion]] — the underlying element and propagation concepts.
- [[assignment-snapshot-tle-embedded]], [[regression-gate]] — the snapshot mode that disables the planner, and the gate it leaves untouched.
