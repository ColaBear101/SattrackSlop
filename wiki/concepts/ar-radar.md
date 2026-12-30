---
type: concept
title: "AR radar and radar view"
tags: [ar, earth-console, verification]
sources: [readme-ar-and-architecture]
created: 2026-11-24
updated: 2026-12-28
---

# AR radar and radar view

The **radar** is a small polar plot of the whole sky drawn in a corner of the [[ar-sky-view]]: north up, zenith at the centre, horizon at the rim, the spacecraft's dot, the current or next pass, and a blue crosshair at where the phone points (docs/ar-sky-view.md#L293-L296). It exists because the camera picture shows only a few tens of degrees of sky (34.6° × 68.0° on a phone held upright) and the edge pointer says which way to turn but not how the rest of the sky lies (docs/ar-sky-view.md#L291-L293). A reader who turned the wrong way sees the dot on the far side of the disc and turns until the crosshair is on it (docs/ar-sky-view.md#L296-L298). The **radar view** is the same full-screen view opened without the camera, with the radar as the whole page (docs/ar-sky-view.md#L402-L411).

## Geometry and content

It is the plot the console draws for the selected pass (`src/components/rail/draw-sky.ts`), with the same geometry, r = R (90 − el) / 90, east to the right, made smaller, so a pass reads as it does in the rail's Passes tab (docs/ar-sky-view.md#L298-L301).

Drawn: a dark-glass disc readable over daylit or black sky; rings at 30° and 60°; spokes every 45°; the horizon as the rim (the mask's pink dashed ring, once drawn, is not since ledger row L93, CHANGES-FROM-LEGACY.md#L148); N, E, S, W (docs/ar-sky-view.md#L303-L305). The pass is drawn in gold (`#E8BC5A`), the flown stretch faint, AOS and LOS on the mask ring, the highest point a small ring (docs/ar-sky-view.md#L305-L308). The spacecraft is a dot in the pass colour once above the mask, cyan between mask and horizon, and nothing below the horizon; it is the only solid dot on the plot (docs/ar-sky-view.md#L308-L310). An end cut off by the analysis window rather than the horizon is starred, AOS* or LOS* (docs/ar-sky-view.md#L310-L312). Pass and spacecraft follow the view's clock, so on a rehearsed pass radar and picture show the same moment (docs/ar-sky-view.md#L314-L315). See [[pass-prediction]].

## The crosshair

The crosshair is a ring with four arms in a dark casing, drawn last (docs/ar-sky-view.md#L316-L317). It is not recomputed: it is the pose the picture was just drawn for, after the declination ([[magnetic-declination-wmm]]), the hand turn and the smoothing, so the two cannot disagree — and it is no more accurate than the picture; a 10° compass error is 11 px at the rim of a 156 px radar against 110 px in the picture (docs/ar-sky-view.md#L317-L321). Below the horizon it stays on the rim at 60% strength with a broken ring; within 5° of straight down it is not drawn at all, since the azimuth there swings with hand tremor (docs/ar-sky-view.md#L322-L325). On an iPhone still finding north there is no crosshair, but disc, pass and spacecraft are drawn (docs/ar-sky-view.md#L346-L350).

Its blue, `#3D8BFF`, was chosen as a colour the view used for nothing else, distinguishable from the gold and cyan dot when they overlap (docs/ar-sky-view.md#L383-L388).

## Size and placement

Two fifths of the screen's short side, between 112 px and 200 px: 156 px on a 390 px phone, 200 px on a tablet (docs/ar-sky-view.md#L327-L328). Held upright it sits at the right with its foot 8 px above the readout; it rises at once when the readout grows but does not drop for small shrinks (so it does not bob under the eye), following only a fall of more than 40 px (docs/ar-sky-view.md#L329-L335). It is not drawn before the first reading, in the failed state, or when there is no room against the title bar or status line (docs/ar-sky-view.md#L339-L345). Since L115 it steps aside while the [[ar-sky-atlas]] holds the view close up on something. It takes no touch (`pointer-events: none`); the edge pointer and labels are moved off its box (docs/ar-sky-view.md#L352-L360).

The **Radar** tool hides and shows it; hiding writes `gt.arradar` = `0` to `localStorage`, showing writes `1`, and no write happens until the reader presses (docs/ar-sky-view.md#L360-L364).

## Redraw economy

The radar has its own canvas, at the picture's pixel ratio capped at 2 (docs/ar-sky-view.md#L390-L392). The static disc is painted once on its own layer and redrawn only on size, ratio, mask or colour change; the pass is a layer redrawn when it changes; a frame identical to the last to a tenth of a degree (at most 0.11 px at the rim of a 156 px radar) is skipped (docs/ar-sky-view.md#L392-L398).

## The radar view

A **Radar** button left of AR in the tab row, offered on the same terms, opens the view in a second mode (docs/ar-sky-view.md#L403-L406). Only motion sensors are requested; no camera stream is ever opened, and the title reads *Radar over Bangkok* (docs/ar-sky-view.md#L406-L409). The plot fills the room between top bar and readout, up to 420 px (366 px on a 390 × 844 phone), drawn in a unit `u` = side/156 clamped to 1–2.2 (docs/ar-sky-view.md#L411-L418). The lens, the hand-turn drag and pinch are gone; the first readout row is *Aim*, and the Target row ends with steering words including "on target" within 2° (docs/ar-sky-view.md#L422-L430). Align's buttons turn the crosshair a degree (docs/ar-sky-view.md#L430-L432). Its failure sentences are its own and never send the reader to the camera (docs/ar-sky-view.md#L436-L442).

**One controller, two modes.** Everything that makes the radar right — which orientation stream to trust, iPhone compass fusion, declination, hand turn, smoothing, clock and observer, Back handling, the inert page, the paused globe, wake lock — lives in the controller; a second controller would carry a second copy of each, and a difference between copies would go unseen until a real phone (docs/ar-sky-view.md#L444-L449). So the radar view is `open({ mode: 'radar' })`: a `data-mode` attribute the style sheet reads, plus some two dozen lines of `arview.ts` marked `CHANGED (radar view)` (docs/ar-sky-view.md#L449-L452). The single permission is still requested synchronously in the click, before anything is awaited (docs/ar-sky-view.md#L456-L461).

## Aim: camera or head

The **Aim** switch makes the crosshair follow either the rear camera or the phone's top edge, the "head" — useful for a phone held like a compass or laid flat (docs/ar-sky-view.md#L472-L477). In the radar view the first row and steering words follow it too; in the AR view the picture stays the camera's and the View row adds the head's direction (docs/ar-sky-view.md#L477-L479). The head is the device's +y axis, independent of screen rotation; laid flat face up it points at 360° − α (docs/ar-sky-view.md#L481-L484). The check takes one pose through all four screen rotations and wants the same head to 0.01° (docs/ar-sky-view.md#L487-L488). The choice is kept in `gt.araim`, written only on the press (docs/ar-sky-view.md#L494-L496).

The head has its own smoother. The pose smoother's time constant follows the speed of the held vector (0.12 s below 20°/s, 0.03 s from 90°/s up), but a flat phone spun about the vertical barely moves the camera axis, so in a model the head derived from the camera's smoothed pose trailed by about 20° at 180°/s; a second smoother keyed to the head's own speed trails by about 4° (docs/ar-sky-view.md#L499-L510). The README notes this figure is the model's, not a check's (docs/ar-sky-view.md#L510-L512).

## What is checked

Of the AR suite's 278 checks, 67 cover the radar and 91 the radar view, run on the rebuilt page only (docs/ar-sky-view.md#L642-L646). `GT_AR_ONLY=radar` and `GT_AR_ONLY=radarview` run those parts with the maths alone (docs/ar-sky-view.md#L646-L647). The plot's side, transform and colours are written out in the checks, not read from code, and compared against the radar canvas's pixels (docs/ar-sky-view.md#L647-L650). Seven radar rules were each removed from a scratch build and caught (docs/ar-sky-view.md#L656-L660); for the radar view, the head's direction is derived independently from the W3C angles as [−sin α cos β, cos α cos β, sin β] and compared over eight poses (docs/ar-sky-view.md#L662-L669), and fifteen injected faults were each caught (docs/ar-sky-view.md#L676-L682). The suite also confirms the radar view never asks for the camera and writes nothing to storage (docs/ar-sky-view.md#L669-L672).

## Related

- [[ar-sky-view]], [[ar-snap]] (Snap includes the radar in its picture), [[magnetic-declination-wmm]].
- [[verification-harness]] — how the suites run.
