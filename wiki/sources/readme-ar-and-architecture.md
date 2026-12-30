---
type: source
title: "README: The sky through the phone, and Architecture: the central body is a parameter"
authors: ["SattrackSlop project"]
raw: "docs/ar-sky-view.md#L1-L708, docs/architecture.md#L1-L105"
snapshot: "34a23be (2026-12-07)"
ingested: 2026-11-24
created: 2026-11-24
updated: 2026-12-28
tags: [ar, architecture, verification, earth-console]
entities: [knacksat-2, celestrak, legacy-earth-console, verification-harness]
concepts: [ar-sky-view, magnetic-declination-wmm, ar-radar, ar-snap, central-body-seam, regression-gate]
---

# README: The sky through the phone, and Architecture: the central body is a parameter

This range of the project README (part of [[sattrackslop-readme]]) covers two unrelated topics. The first and longer part documents the **AR view**: a full-screen mode, offered on touch devices, that draws the sky over the rear camera's picture so a reader can find a pass without translating a compass bearing, together with its camera-less **radar view**, its aim switch and its **Snap** picture tool (docs/ar-sky-view.md#L1-L708). The second part explains how the code was refactored so that the central body (Earth or Moon) is a parameter rather than an assumption, and describes the **gate**, the bit-identical regression check that guarded that refactor and every change since (docs/architecture.md#L1-L105).

## The sky through the phone (`docs/ar-sky-view.md` L1–L41)

An **AR** button appears at the right of the stage's tab row only where the primary pointer is coarse (a finger), so the desktop console is unchanged; a sibling **Radar** button opens the same view without a camera (docs/ar-sky-view.md#L8-L11). The overlay draws, back to front, the shaded ground, elevation rings and meridians, the horizon, the 5° mask, compass points, the Sun, the current or next pass with minute marks, the spacecraft, and an off-screen pointer with steering words (docs/ar-sky-view.md#L21-L30). It keeps the globe's colour meanings and needs no WebGL (docs/ar-sky-view.md#L30-L41). See [[ar-sky-view]].

## Asking (`docs/ar-sky-view.md` L43–L80)

Motion-sensor and camera permissions are requested from one tap, motion first, because on iPhone `DeviceOrientationEvent.requestPermission()` only works while the tap is still the current user gesture (docs/ar-sky-view.md#L45-L52). The page does not sniff the browser; only a secure page (https or localhost) receives the events; every refusal has its own sentence, and a refused camera still leaves the sky drawn on black (docs/ar-sky-view.md#L54-L80). See [[ar-sky-view]].

## Which way the camera points (`docs/ar-sky-view.md` L82–L96)

The W3C orientation angles are treated as a Z-X'-Y'' rotation to East-North-Up and the camera direction is read from the matrix, never from α alone (docs/ar-sky-view.md#L84-L88). Screen rotation turns the picture, not the view, with special handling for iOS reporting quirks (docs/ar-sky-view.md#L90-L96). See [[ar-sky-view]].

## Which way is north (`docs/ar-sky-view.md` L98–L134)

Every platform reports magnetic north uncorrected (docs/ar-sky-view.md#L100). The iPhone needs a fused offset between a gyro-only α and a separately reported compass heading, sampled only in tilt ranges where it is trustworthy (docs/ar-sky-view.md#L108-L124). Without a compass the reader turns the sky by hand (docs/ar-sky-view.md#L126-L128). Only the first reading has a timeout (docs/ar-sky-view.md#L130-L134). See [[ar-sky-view]].

## Declination (`docs/ar-sky-view.md` L136–L164)

Magnetic headings are corrected to true using the World Magnetic Model 2025, reproduced in `src/lib/ar/wmm.ts` against NOAA's test values, with example declinations for five cities and a check in Cape Town that measures the error left by omitting it (docs/ar-sky-view.md#L138-L164). See [[magnetic-declination-wmm]].

## The lens (`docs/ar-sky-view.md` L166–L179)

No web API reports a camera's field of view; the view assumes 68° and lets a pinch or slider set it (docs/ar-sky-view.md#L168-L173). Compass error is the larger term, so a sideways drag turns the drawn sky by hand, forgotten on every open (docs/ar-sky-view.md#L175-L179). See [[ar-sky-view]].

## The sky atlas (`docs/ar-sky-view.md` L181–L287)

The stars, constellations, planets, deep-sky objects and showers named and drawn, what a reader does with them (tap, *Find*, *Time*, *Layers*, *Night*, *Zoom in*, *Line up on it*), the bright satellites from CelesTrak's *visual* group with the night's visible passes, how well each is placed against Skyfield and SGP4, and what is left out (docs/ar-sky-view.md#L181-L287). See [[ar-sky-atlas]].

## The radar (`docs/ar-sky-view.md` L289–L398)

A small polar plot of the whole sky, with the spacecraft's dot, the pass, and a blue crosshair for where the phone points; its sizing, placement, hiding, colours and redraw economy are specified in detail (docs/ar-sky-view.md#L291-L398). See [[ar-radar]].

## The radar view (`docs/ar-sky-view.md` L400–L468)

The same view opened in a second mode with no camera, where the radar is the whole page; it is a mode of one controller rather than a second controller (docs/ar-sky-view.md#L402-L468). See [[ar-radar]].

## Aim: the camera or the head (`docs/ar-sky-view.md` L470–L513)

A switch makes the radar's crosshair follow either the rear camera or the phone's top edge ("head"), with a separate smoother for the head (docs/ar-sky-view.md#L472-L513). See [[ar-radar]].

## Snap (`docs/ar-sky-view.md` L515–L584)

One press produces a single JPEG (with a camera picture) or PNG (without), with a three-line caption, handed to the share sheet or downloaded; the page's privacy statement about the camera picture was rewritten to match (docs/ar-sky-view.md#L517-L584). See [[ar-snap]].

## The clock and the observer (`docs/ar-sky-view.md` L586–L600)

The view stays on the live clock when opened live, or shows a rehearsed instant with a *Go live* button; the observer defaults to Bangkok and the view warns when the phone's time zone differs from the observer's by an hour or more (docs/ar-sky-view.md#L588-L600). See [[ar-sky-view]] and [[observer-value]].

## What it costs (`docs/ar-sky-view.md` L602–L616)

While the view is open the WebGL globe draws nothing, the screen is kept awake, and closing removes every listener; up to four choices are kept in `localStorage` (docs/ar-sky-view.md#L604-L616). See [[ar-sky-view]].

## What is checked, and what is not (`docs/ar-sky-view.md` L618–L708)

`GT_TARGET=new npm run ar` checks the maths in Node and then drives the production build in mocked phone contexts; 278 checks, with fault-injection runs; what only a real phone can show is left to a checklist (docs/ar-sky-view.md#L620-L682). `npm run ar-snap` has 79 checks and a census of the ways a picture can be used (docs/ar-sky-view.md#L684-L708). See [[ar-sky-view]], [[ar-radar]], [[ar-snap]] and [[verification-harness]].

## Architecture: the central body is a parameter (`docs/architecture.md` L1–L57)

Earth constants and Earth-only propagation had leaked into every layer; extending to the Moon meant splitting a **body** object from a **propagator** behind a `track.at(ms)` interface, forced by the fact that SGP4 has no lunar analogue (docs/architecture.md#L5-L44). The section lists three by-products, including two latent Earth-only gates (docs/architecture.md#L46-L57). See [[central-body-seam]].

## The gate (`docs/architecture.md` L59–L105)

`npm run gate` drives the real production page in a browser, reads full-precision values through the test surface, and compares 67,488 values with `===` against a baseline written only from the old page (docs/architecture.md#L61-L99). See [[regression-gate]].

## Where this fits

- [[ar-sky-view]] — the AR view itself: permissions, orientation maths, north, lens, clock, cost, checks.
- [[ar-sky-atlas]] — the named sky, search, the satellites overhead and lining up on a star.
- [[magnetic-declination-wmm]] — the magnetic-to-true correction from WMM2025.
- [[ar-radar]] — the radar inset, the radar view mode, and the Aim switch.
- [[ar-snap]] — the Snap picture tool and its privacy census.
- [[central-body-seam]] — the body/propagator split that let the Moon in.
- [[regression-gate]] — the bit-identical gate against the old page.
- Related: [[knacksat-2]], [[celestrak]], [[sgp4-propagation]], [[pass-prediction]], [[legacy-earth-console]], [[verification-harness]], [[test-facade]], [[lunar-track-console]].
