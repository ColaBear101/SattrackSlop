---
type: concept
title: "AR radar and radar view"
tags: [ar, earth-console, verification]
sources: [readme-ar-and-architecture]
created: 2026-11-24
updated: 2026-12-07
---

# AR radar and radar view

The **radar** is a small polar plot of the whole sky drawn in a corner of the [[ar-sky-view]]: north up, zenith at the centre, horizon at the rim, the spacecraft's dot, the current or next pass, and a blue crosshair at where the phone points (README.md#L1548-L1551). It exists because the camera picture shows only a few tens of degrees of sky (34.6° × 68.0° on a phone held upright) and the edge pointer says which way to turn but not how the rest of the sky lies (README.md#L1546-L1548). A reader who turned the wrong way sees the dot on the far side of the disc and turns until the crosshair is on it (README.md#L1551-L1553). The **radar view** is the same full-screen view opened without the camera, with the radar as the whole page (README.md#L1657-L1666).

## Geometry and content

It is the plot the console draws for the selected pass (`src/components/rail/draw-sky.ts`), with the same geometry, r = R (90 − el) / 90, east to the right, made smaller, so a pass reads as it does in the rail's Passes tab (README.md#L1553-L1556).

Drawn: a dark-glass disc readable over daylit or black sky; rings at 30° and 60°; spokes every 45°; the horizon as the rim (the mask's pink dashed ring, once drawn, is not since ledger row L93, CHANGES-FROM-LEGACY.md#L148); N, E, S, W (README.md#L1558-L1560). The pass is drawn in gold (`#E8BC5A`), the flown stretch faint, AOS and LOS on the mask ring, the highest point a small ring (README.md#L1560-L1563). The spacecraft is a dot in the pass colour once above the mask, cyan between mask and horizon, and nothing below the horizon; it is the only solid dot on the plot (README.md#L1563-L1565). An end cut off by the analysis window rather than the horizon is starred, AOS* or LOS* (README.md#L1565-L1567). Pass and spacecraft follow the view's clock, so on a rehearsed pass radar and picture show the same moment (README.md#L1569-L1570). See [[pass-prediction]].

## The crosshair

The crosshair is a ring with four arms in a dark casing, drawn last (README.md#L1571-L1572). It is not recomputed: it is the pose the picture was just drawn for, after the declination ([[magnetic-declination-wmm]]), the hand turn and the smoothing, so the two cannot disagree — and it is no more accurate than the picture; a 10° compass error is 11 px at the rim of a 156 px radar against 110 px in the picture (README.md#L1572-L1576). Below the horizon it stays on the rim at 60% strength with a broken ring; within 5° of straight down it is not drawn at all, since the azimuth there swings with hand tremor (README.md#L1577-L1580). On an iPhone still finding north there is no crosshair, but disc, pass and spacecraft are drawn (README.md#L1601-L1605).

Its blue, `#3D8BFF`, was chosen as a colour the view used for nothing else, distinguishable from the gold and cyan dot when they overlap (README.md#L1638-L1643).

## Size and placement

Two fifths of the screen's short side, between 112 px and 200 px: 156 px on a 390 px phone, 200 px on a tablet (README.md#L1582-L1583). Held upright it sits at the right with its foot 8 px above the readout; it rises at once when the readout grows but does not drop for small shrinks (so it does not bob under the eye), following only a fall of more than 40 px (README.md#L1584-L1590). It is not drawn before the first reading, in the failed state, or when there is no room against the title bar or status line (README.md#L1594-L1600). It takes no touch (`pointer-events: none`); the edge pointer and labels are moved off its box (README.md#L1607-L1615).

The **Radar** tool hides and shows it; hiding writes `gt.arradar` = `0` to `localStorage`, showing writes `1`, and no write happens until the reader presses (README.md#L1615-L1619).

## Redraw economy

The radar has its own canvas, at the picture's pixel ratio capped at 2 (README.md#L1645-L1647). The static disc is painted once on its own layer and redrawn only on size, ratio, mask or colour change; the pass is a layer redrawn when it changes; a frame identical to the last to a tenth of a degree (at most 0.11 px at the rim of a 156 px radar) is skipped (README.md#L1647-L1653).

## The radar view

A **Radar** button left of AR in the tab row, offered on the same terms, opens the view in a second mode (README.md#L1658-L1661). Only motion sensors are requested; no camera stream is ever opened, and the title reads *Radar over Bangkok* (README.md#L1661-L1664). The plot fills the room between top bar and readout, up to 420 px (366 px on a 390 × 844 phone), drawn in a unit `u` = side/156 clamped to 1–2.2 (README.md#L1666-L1673). The lens, the hand-turn drag and pinch are gone; the first readout row is *Aim*, and the Target row ends with steering words including "on target" within 2° (README.md#L1677-L1685). Align's buttons turn the crosshair a degree (README.md#L1685-L1687). Its failure sentences are its own and never send the reader to the camera (README.md#L1691-L1697).

**One controller, two modes.** Everything that makes the radar right — which orientation stream to trust, iPhone compass fusion, declination, hand turn, smoothing, clock and observer, Back handling, the inert page, the paused globe, wake lock — lives in the controller; a second controller would carry a second copy of each, and a difference between copies would go unseen until a real phone (README.md#L1699-L1704). So the radar view is `open({ mode: 'radar' })`: a `data-mode` attribute the style sheet reads, plus some two dozen lines of `arview.ts` marked `CHANGED (radar view)` (README.md#L1704-L1707). The single permission is still requested synchronously in the click, before anything is awaited (README.md#L1711-L1716).

## Aim: camera or head

The **Aim** switch makes the crosshair follow either the rear camera or the phone's top edge, the "head" — useful for a phone held like a compass or laid flat (README.md#L1727-L1732). In the radar view the first row and steering words follow it too; in the AR view the picture stays the camera's and the View row adds the head's direction (README.md#L1732-L1734). The head is the device's +y axis, independent of screen rotation; laid flat face up it points at 360° − α (README.md#L1736-L1739). The check takes one pose through all four screen rotations and wants the same head to 0.01° (README.md#L1742-L1743). The choice is kept in `gt.araim`, written only on the press (README.md#L1749-L1751).

The head has its own smoother. The pose smoother's time constant follows the speed of the held vector (0.12 s below 20°/s, 0.03 s from 90°/s up), but a flat phone spun about the vertical barely moves the camera axis, so in a model the head derived from the camera's smoothed pose trailed by about 20° at 180°/s; a second smoother keyed to the head's own speed trails by about 4° (README.md#L1754-L1765). The README notes this figure is the model's, not a check's (README.md#L1765-L1767).

## What is checked

Of the AR suite's 278 checks, 67 cover the radar and 91 the radar view, run on the rebuilt page only (README.md#L1895-L1899). `GT_AR_ONLY=radar` and `GT_AR_ONLY=radarview` run those parts with the maths alone (README.md#L1899-L1900). The plot's side, transform and colours are written out in the checks, not read from code, and compared against the radar canvas's pixels (README.md#L1900-L1903). Seven radar rules were each removed from a scratch build and caught (README.md#L1909-L1913); for the radar view, the head's direction is derived independently from the W3C angles as [−sin α cos β, cos α cos β, sin β] and compared over eight poses (README.md#L1915-L1922), and fifteen injected faults were each caught (README.md#L1929-L1935). The suite also confirms the radar view never asks for the camera and writes nothing to storage (README.md#L1922-L1925).

## Related

- [[ar-sky-view]], [[ar-snap]] (Snap includes the radar in its picture), [[magnetic-declination-wmm]].
- [[verification-harness]] — how the suites run.
