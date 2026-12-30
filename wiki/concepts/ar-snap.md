---
type: concept
title: "AR Snap"
tags: [ar, data, verification]
sources: [readme-ar-and-architecture]
created: 2026-11-24
updated: 2026-12-07
---

# AR Snap

**Snap** is the first of the four tools in the [[ar-sky-view]] and the radar view ([[ar-radar]]): one press takes a single picture of what the screen shows, without the buttons, and hands it to the reader (docs/ar-sky-view.md#L517-L519). It is dimmed until the first orientation reading, after a failure, and while a picture is being made (including while the share sheet is open), so a double tap makes one file (docs/ar-sky-view.md#L519-L521).

## Contents

- **With a live camera**: a JPEG at quality 0.92, the screen's size at the view's pixel ratio (the device's, up to 2 — 780 × 1688 on a 390 × 844 screen at ratio 2 or 3), with the camera picture laid as `object-fit: cover` lays it (cropped, not letterboxed), the sky over it and the radar at its box (docs/ar-sky-view.md#L523-L527).
- **Without a camera picture** (radar view, or camera declined or busy): a PNG of the sky where drawn and the radar on the dark ground `#05090C` (docs/ar-sky-view.md#L527-L528).

A three-line caption strip runs along the foot: the spacecraft and where it was (e.g. "KNACKSAT-2 · 122° ESE · 30.7° up · 670 km" — see [[knacksat-2]]); the observer's name, coordinates and the view's instant in UTC, marked sim time or live; and where the phone is aimed, by which aim (docs/ar-sky-view.md#L528-L533). With no compass the aim line ends "· no compass", since the on-screen status warning is not in the picture and the bearing would otherwise read as fact (docs/ar-sky-view.md#L533-L534). Over-wide lines shrink to 72% before being squeezed; held sideways, the strip moves to the top when the radar reaches into the foot (docs/ar-sky-view.md#L535-L537).

**JPEG or PNG.** A camera picture is a photograph, suited to JPEG; the sky, radar and text are thin lines on a flat ground, which JPEG rings around and PNG keeps exactly (the suite's PNGs are about 130 KB at 780 × 1688). The type follows what the picture contains (docs/ar-sky-view.md#L546-L550).

## File name

`sattrack-sky-<site>-<yyyymmddThhmmssZ>.jpg`, or `sattrack-radar-<site>-….png` for the radar view (docs/ar-sky-view.md#L539-L540). The timestamp is the browser's clock at the moment of making, while the caption's is the view's (which on a rehearsed pass is the pass's) (docs/ar-sky-view.md#L540-L541). The site name is reduced to ASCII lower case with single hyphens, at most 24 characters, *site* if nothing remains, so observer input cannot form a path: `../../Etc/Passwd` becomes `etc-passwd` (docs/ar-sky-view.md#L541-L544).

## Hand-over

Where `navigator.share` exists and `canShare` accepts the file, the picture goes to the share sheet and the reader's choice there is invisible to the page; closing the sheet is a cancel, not an error (docs/ar-sky-view.md#L552-L555). Otherwise, or when the share throws anything but a cancel, it becomes a download via a temporary link created inside the view (the rest of the page being inert), clicked and removed at once, with its object URL revoked after 30 s (docs/ar-sky-view.md#L555-L559). The status line reports "Picture shared.", "Picture saved as <the name> — …" or "The picture could not be made (why)." (docs/ar-sky-view.md#L559-L561). A picture in progress when the view closes is dropped silently (docs/ar-sky-view.md#L562-L563). Focus returns to the button only under stated conditions (docs/ar-sky-view.md#L563-L565).

## Privacy statement

The view previously said the camera picture is never drawn into a canvas, read back or captured; Snap made that untrue, and the README states the replacement (docs/ar-sky-view.md#L567-L568):

- The picture is drawn once per press, by one `drawImage` of the video into a canvas `snap.ts` creates for the purpose, never added to the page and released after encoding (docs/ar-sky-view.md#L569-L571).
- The view's own sky and radar canvases never hold it; until Snap is pressed nothing draws, reads back or captures it (docs/ar-sky-view.md#L571-L572).
- The press makes no network request (no fetch, XHR, beacon or socket) and stores nothing (no `localStorage`, session storage or database); the file exists only as the handed-over blob and, for a download, its URL, released after 30 s (docs/ar-sky-view.md#L573-L576).
- The caption does carry the observer's name, coordinates and UTC instant into the kept file; after *Use my location* those are the phone's own coordinates to a hundredth of a degree (docs/ar-sky-view.md#L577-L579). See [[observer-value]].

The "What it costs" section restates that the view never draws the picture into the sky's or radar's canvas, and that Snap draws it once into its own canvas (docs/ar-sky-view.md#L608-L610).

## What is checked

These claims are held by `verification/suites/verify-ar-snap.js` and `tests/lib/snap.test.ts` (17 tests, covering file name, cover rectangle, draw order, strip placement, the 72%, the three hand-over paths and the aim vector) (docs/ar-sky-view.md#L581-L584).

`npm run ar-snap` has 79 checks, takes about a minute, runs alone, and is the `ar-snap` stage of `run.js` in the quick set, for the rebuilt page only (docs/ar-sky-view.md#L684-L686). Its parts press Snap with a live camera (A), with the camera declined and on an iPhone before north is found (B), in the radar view (C), and for names, live time, quick taps and closing mid-picture (D); part E presses nothing and expects a failed view's button dimmed (docs/ar-sky-view.md#L686-L689). Each file is decoded in a separate blank page, and the expected values are written out, not read from `snap.ts`: name, type and magic bytes (FF D8 FF or 89 50 4E 47), pixel size, colour at 197 points, the crosshair, the pass's gold, the strip's three lines, and the words caught at `fillText` (docs/ar-sky-view.md#L690-L695).

**The census** wraps the usual ways of using a picture — drawing the video, reading the sky canvas back, ImageBitmap, ImageCapture, MediaRecorder, a WebGL texture, OffscreenCanvas, VideoFrame, per-frame callbacks, a track's frames — and requires one press to be exactly one `drawImage` of the video, and a session without a press to leave the census empty with no download or object URL (docs/ar-sky-view.md#L695-L702). It also requires no request, no stored image and no database (docs/ar-sky-view.md#L702-L703). Nineteen injected faults were each caught (docs/ar-sky-view.md#L703-L707). The README is explicit that the census is a list a browser can add to, not a proof, and cannot show what a phone does with the file (docs/ar-sky-view.md#L707-L708); the share sheet in the suite is a stand-in and its camera is one colour (docs/ar-sky-view.md#L637-L639).

## Related

- [[ar-sky-view]], [[ar-radar]]
- [[forget-data]] — the project's broader stance on what the page keeps (not discussed in this range).
- [[verification-harness]]
