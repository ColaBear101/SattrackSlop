---
type: source
title: "README: The sky through the phone, and Architecture: the central body is a parameter"
authors: ["SattrackSlop project"]
raw: "README.md#L1368-L2067"
snapshot: "34a23be (2026-12-07)"
ingested: 2026-11-24
created: 2026-11-24
updated: 2026-12-07
tags: [ar, architecture, verification, earth-console]
entities: [knacksat-2, celestrak, legacy-earth-console, verification-harness]
concepts: [ar-sky-view, magnetic-declination-wmm, ar-radar, ar-snap, central-body-seam, regression-gate]
---

# README: The sky through the phone, and Architecture: the central body is a parameter

This range of the project README (part of [[sattrackslop-readme]]) covers two unrelated topics. The first and longer part documents the **AR view**: a full-screen mode, offered on touch devices, that draws the sky over the rear camera's picture so a reader can find a pass without translating a compass bearing, together with its camera-less **radar view**, its aim switch and its **Snap** picture tool (README.md#L1368-L1962). The second part explains how the code was refactored so that the central body (Earth or Moon) is a parameter rather than an assumption, and describes the **gate**, the bit-identical regression check that guarded that refactor and every change since (README.md#L1964-L2067).

## The sky through the phone (L1368–L1406)

An **AR** button appears at the right of the stage's tab row only where the primary pointer is coarse (a finger), so the desktop console is unchanged; a sibling **Radar** button opens the same view without a camera (README.md#L1373-L1376). The overlay draws, back to front, the shaded ground, elevation rings and meridians, the horizon, the 5° mask, compass points, the Sun, the current or next pass with minute marks, the spacecraft, and an off-screen pointer with steering words (README.md#L1386-L1395). It keeps the globe's colour meanings and needs no WebGL (README.md#L1395-L1406). See [[ar-sky-view]].

## Asking (L1408–L1444)

Motion-sensor and camera permissions are requested from one tap, motion first, because on iPhone `DeviceOrientationEvent.requestPermission()` only works while the tap is still the current user gesture (README.md#L1410-L1417). The page does not sniff the browser; only a secure page (https or localhost) receives the events; every refusal has its own sentence, and a refused camera still leaves the sky drawn on black (README.md#L1419-L1444). See [[ar-sky-view]].

## Which way the camera points (L1446–L1460)

The W3C orientation angles are treated as a Z-X'-Y'' rotation to East-North-Up and the camera direction is read from the matrix, never from α alone (README.md#L1448-L1452). Screen rotation turns the picture, not the view, with special handling for iOS reporting quirks (README.md#L1454-L1460). See [[ar-sky-view]].

## Which way is north (L1462–L1498)

Every platform reports magnetic north uncorrected (README.md#L1464). The iPhone needs a fused offset between a gyro-only α and a separately reported compass heading, sampled only in tilt ranges where it is trustworthy (README.md#L1472-L1488). Without a compass the reader turns the sky by hand (README.md#L1490-L1492). Only the first reading has a timeout (README.md#L1494-L1498). See [[ar-sky-view]].

## Declination (L1500–L1528)

Magnetic headings are corrected to true using the World Magnetic Model 2025, reproduced in `src/lib/ar/wmm.ts` against NOAA's test values, with example declinations for five cities and a check in Cape Town that measures the error left by omitting it (README.md#L1502-L1528). See [[magnetic-declination-wmm]].

## The lens (L1530–L1543)

No web API reports a camera's field of view; the view assumes 68° and lets a pinch or slider set it (README.md#L1532-L1537). Compass error is the larger term, so a sideways drag turns the drawn sky by hand, forgotten on every open (README.md#L1539-L1543). See [[ar-sky-view]].

## The radar (L1545–L1654)

A small polar plot of the whole sky, with the spacecraft's dot, the pass, and a blue crosshair for where the phone points; its sizing, placement, hiding, colours and redraw economy are specified in detail (README.md#L1547-L1654). See [[ar-radar]].

## The radar view (L1656–L1724)

The same view opened in a second mode with no camera, where the radar is the whole page; it is a mode of one controller rather than a second controller (README.md#L1658-L1724). See [[ar-radar]].

## Aim: the camera or the head (L1726–L1769)

A switch makes the radar's crosshair follow either the rear camera or the phone's top edge ("head"), with a separate smoother for the head (README.md#L1728-L1769). See [[ar-radar]].

## Snap (L1771–L1840)

One press produces a single JPEG (with a camera picture) or PNG (without), with a three-line caption, handed to the share sheet or downloaded; the page's privacy statement about the camera picture was rewritten to match (README.md#L1773-L1840). See [[ar-snap]].

## The clock and the observer (L1842–L1856)

The view stays on the live clock when opened live, or shows a rehearsed instant with a *Go live* button; the observer defaults to Bangkok and the view warns when the phone's time zone differs from the observer's by an hour or more (README.md#L1844-L1856). See [[ar-sky-view]] and [[observer-value]].

## What it costs (L1858–L1870)

While the view is open the WebGL globe draws nothing, the screen is kept awake, and closing removes every listener; up to three choices are kept in `localStorage` (README.md#L1860-L1870). See [[ar-sky-view]].

## What is checked, and what is not (L1872–L1962)

`GT_TARGET=new npm run ar` checks the maths in Node and then drives the production build in mocked phone contexts; 278 checks, with fault-injection runs; what only a real phone can show is left to a checklist (README.md#L1874-L1936). `npm run ar-snap` has 79 checks and a census of the ways a picture can be used (README.md#L1938-L1962). See [[ar-sky-view]], [[ar-radar]], [[ar-snap]] and [[verification-harness]].

## Architecture: the central body is a parameter (L1964–L2018)

Earth constants and Earth-only propagation had leaked into every layer; extending to the Moon meant splitting a **body** object from a **propagator** behind a `track.at(ms)` interface, forced by the fact that SGP4 has no lunar analogue (README.md#L1966-L2005). The section lists three by-products, including two latent Earth-only gates (README.md#L2007-L2018). See [[central-body-seam]].

## The gate (L2020–L2066)

`npm run gate` drives the real production page in a browser, reads full-precision values through the test surface, and compares 67,488 values with `===` against a baseline written only from the old page (README.md#L2022-L2060). See [[regression-gate]].

## Where this fits

- [[ar-sky-view]] — the AR view itself: permissions, orientation maths, north, lens, clock, cost, checks.
- [[magnetic-declination-wmm]] — the magnetic-to-true correction from WMM2025.
- [[ar-radar]] — the radar inset, the radar view mode, and the Aim switch.
- [[ar-snap]] — the Snap picture tool and its privacy census.
- [[central-body-seam]] — the body/propagator split that let the Moon in.
- [[regression-gate]] — the bit-identical gate against the old page.
- Related: [[knacksat-2]], [[celestrak]], [[sgp4-propagation]], [[pass-prediction]], [[legacy-earth-console]], [[verification-harness]], [[test-facade]], [[lunar-track-console]].
