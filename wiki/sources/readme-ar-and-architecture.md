---
type: source
title: "README: The sky through the phone, and Architecture: the central body is a parameter"
authors: ["SattrackSlop project"]
raw: "README.md#L1235-L1913"
snapshot: "13d5ccd + uncommitted working-tree edits (2026-12-07)"
ingested: 2026-11-24
created: 2026-11-24
updated: 2026-12-07
tags: [ar, architecture, verification, earth-console]
entities: [knacksat-2, celestrak, legacy-earth-console, verification-harness]
concepts: [ar-sky-view, magnetic-declination-wmm, ar-radar, ar-snap, central-body-seam, regression-gate]
---

# README: The sky through the phone, and Architecture: the central body is a parameter

This range of the project README (part of [[sattrackslop-readme]]) covers two unrelated topics. The first and longer part documents the **AR view**: a full-screen mode, offered on touch devices, that draws the sky over the rear camera's picture so a reader can find a pass without translating a compass bearing, together with its camera-less **radar view**, its aim switch and its **Snap** picture tool (README.md#L1235-L1808). The second part explains how the code was refactored so that the central body (Earth or Moon) is a parameter rather than an assumption, and describes the **gate**, the bit-identical regression check that guarded that refactor and every change since (README.md#L1810-L1913).

## The sky through the phone (L1235–L1265)

An **AR** button appears at the right of the stage's tab row only where the primary pointer is coarse (a finger), so the desktop console is unchanged; a sibling **Radar** button opens the same view without a camera (README.md#L1240-L1244). The overlay draws, back to front, the shaded ground, elevation rings and meridians, the horizon, the 5° mask, compass points, the Sun, the current or next pass with minute marks, the spacecraft, and an off-screen pointer with steering words (README.md#L1246-L1254). It keeps the globe's colour meanings and needs no WebGL (README.md#L1254-L1265). See [[ar-sky-view]].

## Asking (L1267–L1290)

Motion-sensor and camera permissions are requested from one tap, motion first, because on iPhone `DeviceOrientationEvent.requestPermission()` only works while the tap is still the current user gesture (README.md#L1269-L1276). The page does not sniff the browser; only a secure page (https or localhost) receives the events; every refusal has its own sentence, and a refused camera still leaves the sky drawn on black (README.md#L1278-L1290). See [[ar-sky-view]].

## Which way the camera points (L1292–L1306)

The W3C orientation angles are treated as a Z-X'-Y'' rotation to East-North-Up and the camera direction is read from the matrix, never from α alone (README.md#L1294-L1298). Screen rotation turns the picture, not the view, with special handling for iOS reporting quirks (README.md#L1300-L1306). See [[ar-sky-view]].

## Which way is north (L1308–L1344)

Every platform reports magnetic north uncorrected (README.md#L1310). The iPhone needs a fused offset between a gyro-only α and a separately reported compass heading, sampled only in tilt ranges where it is trustworthy (README.md#L1318-L1334). Without a compass the reader turns the sky by hand (README.md#L1336-L1338). Only the first reading has a timeout (README.md#L1340-L1344). See [[ar-sky-view]].

## Declination (L1346–L1374)

Magnetic headings are corrected to true using the World Magnetic Model 2025, reproduced in `src/lib/ar/wmm.ts` against NOAA's test values, with example declinations for five cities and a check in Cape Town that measures the error left by omitting it (README.md#L1348-L1374). See [[magnetic-declination-wmm]].

## The lens (L1376–L1389)

No web API reports a camera's field of view; the view assumes 68° and lets a pinch or slider set it (README.md#L1378-L1383). Compass error is the larger term, so a sideways drag turns the drawn sky by hand, forgotten on every open (README.md#L1385-L1389). See [[ar-sky-view]].

## The radar (L1391–L1500)

A small polar plot of the whole sky, with the spacecraft's dot, the pass, and a blue crosshair for where the phone points; its sizing, placement, hiding, colours and redraw economy are specified in detail (README.md#L1393-L1500). See [[ar-radar]].

## The radar view (L1502–L1570)

The same view opened in a second mode with no camera, where the radar is the whole page; it is a mode of one controller rather than a second controller (README.md#L1504-L1570). See [[ar-radar]].

## Aim: the camera or the head (L1572–L1615)

A switch makes the radar's crosshair follow either the rear camera or the phone's top edge ("head"), with a separate smoother for the head (README.md#L1574-L1615). See [[ar-radar]].

## Snap (L1617–L1686)

One press produces a single JPEG (with a camera picture) or PNG (without), with a three-line caption, handed to the share sheet or downloaded; the page's privacy statement about the camera picture was rewritten to match (README.md#L1619-L1686). See [[ar-snap]].

## The clock and the observer (L1688–L1702)

The view stays on the live clock when opened live, or shows a rehearsed instant with a *Go live* button; the observer defaults to Bangkok and the view warns when the phone's time zone differs from the observer's by an hour or more (README.md#L1690-L1702). See [[ar-sky-view]] and [[observer-value]].

## What it costs (L1704–L1716)

While the view is open the WebGL globe draws nothing, the screen is kept awake, and closing removes every listener; up to three choices are kept in `localStorage` (README.md#L1706-L1716). See [[ar-sky-view]].

## What is checked, and what is not (L1718–L1808)

`GT_TARGET=new npm run ar` checks the maths in Node and then drives the production build in mocked phone contexts; 278 checks, with fault-injection runs; what only a real phone can show is left to a checklist (README.md#L1720-L1782). `npm run ar-snap` has 79 checks and a census of the ways a picture can be used (README.md#L1784-L1808). See [[ar-sky-view]], [[ar-radar]], [[ar-snap]] and [[verification-harness]].

## Architecture: the central body is a parameter (L1810–L1865)

Earth constants and Earth-only propagation had leaked into every layer; extending to the Moon meant splitting a **body** object from a **propagator** behind a `track.at(ms)` interface, forced by the fact that SGP4 has no lunar analogue (README.md#L1812-L1851). The section lists three by-products, including two latent Earth-only gates (README.md#L1853-L1864). See [[central-body-seam]].

## The gate (L1866–L1913)

`npm run gate` drives the real production page in a browser, reads full-precision values through the test surface, and compares 67,488 values with `===` against a baseline written only from the old page (README.md#L1868-L1906). See [[regression-gate]].

## Where this fits

- [[ar-sky-view]] — the AR view itself: permissions, orientation maths, north, lens, clock, cost, checks.
- [[magnetic-declination-wmm]] — the magnetic-to-true correction from WMM2025.
- [[ar-radar]] — the radar inset, the radar view mode, and the Aim switch.
- [[ar-snap]] — the Snap picture tool and its privacy census.
- [[central-body-seam]] — the body/propagator split that let the Moon in.
- [[regression-gate]] — the bit-identical gate against the old page.
- Related: [[knacksat-2]], [[celestrak]], [[sgp4-propagation]], [[pass-prediction]], [[legacy-earth-console]], [[verification-harness]], [[test-facade]], [[lunar-track-console]].
