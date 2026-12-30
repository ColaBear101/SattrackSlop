---
type: concept
title: "Close-up camera"
tags: [globe, earth-console]
sources: [readme-globe-and-views]
created: 2026-11-24
updated: 2026-12-07
---

# Close-up camera

The close-up is the fourth of the [[globe-scene]]'s camera positions (ledger row L72 of the [[change-ledger]]), placed before POV in the camera row. It puts the camera a few metres from the selected spacecraft and draws that spacecraft's 3D model "the way it flies": along its track with its top away from the Earth, i.e. in the local-vertical, local-horizontal frame (docs/globe-and-page.md#L331-L333). Technically it is POV's on-board camera with its aim made into an orbit round the craft (docs/globe-and-page.md#L12).

## Controls and rendering

- Drag orbits round the model; scroll or pinch changes distance; *Reset view* starts again (docs/globe-and-page.md#L333-L334).
- The globe behind is drawn from where the spacecraft is (POV's camera); the model is a separate render pass of its own, in metres (docs/globe-and-page.md#L334-L335).
- Lighting: the real Sun — red, then gone as the spacecraft enters the Earth's shadow, which the card announces — plus the Earth's light from the day side the spacecraft can see (out over the night side, so the craft is dark in the shadow; `earthGlow` in `src/lib/models/sunlight.ts`) and soft shadows (docs/globe-and-page.md#L335-L337). The sunlight model is shared with the [[realistic-globe]] (`src/lib/models/sunlight.ts`) (docs/globe-and-page.md#L240-L242).
- *Realistic Earth* on the card switches on the realistic surface, "one tick away" (docs/globe-and-page.md#L337-L338).
- The card names the model's source with the credit that source asks for (docs/globe-and-page.md#L338).
- *Hide* folds the card to its title bar (spacecraft name and *Show*); both states persist while the page is open (docs/globe-and-page.md#L400-L402).
- Wherever the card reaches across under the globe's controls (in the planner's drawer up to 1024 px wide they sit under the clock since L89), it stops below them, so it never covers a camera button (docs/globe-and-page.md#L518-L524).

How the model is oriented and spun is configurable per model; see [[spacecraft-attitude]]. A reader may substitute their own model; see [[reader-uploaded-models]].

## The onboard camera

*Onboard* (ledger row L89), between Close-up and POV in the camera row, looks through the spacecraft's own camera: from where it sits on the model, the way it points and with its lens, turning as the model turns in the close-up (its own spin or the reader's setting; see [[spacecraft-attitude]]). [[knacksat-2]]'s is the lens in the round opening on its marked side, 17° across the picture's width; a spacecraft with no camera of its own looks straight down from its middle through the same lens. Drag, wheel and pinch do nothing (none of them reaches the free camera's range), the marker, orbit, line of sight and key are hidden, and the clock's FOV line reads the camera's lens. At an instant SGP4 refuses there is no spacecraft to be on: the free camera stands in, with no FOV line, as it does for POV (docs/globe-and-page.md#L416-L426; CHANGES-FROM-LEGACY.md, row L89).

It flies the model the close-up would show: a reader's kept model wins over the page's and is flown with its own attitude, which has no spin, and the reader's setting for it (see [[reader-uploaded-models]]). With the model set fixed among the stars, the spacecraft is held where the camera first looked from it, and the close-up opened next holds it there too. Set any other way, even in another tab, the hold goes, and fixed among the stars again it is held from where it is then (docs/globe-and-page.md#L426-L430).

The camera's mounting is in the model's registry entry (`camera` in `src/lib/models/registry.ts`); the aim is computed in the close-up's lazy chunk (`aimOnboard` in `src/scene/closeup-pass.ts`), which pressing Onboard fetches as Close-up does, and handed to the verbatim-ported `orbit3d.ts`, itself in the lazy scene chunk, by `setOnboardAim`. Until it is in (the first press, or a fetch that failed) the view looks straight down from the spacecraft through the ordinary 42° lens, with no FOV line (docs/globe-and-page.md#L430-L432). The entry gains only the sixth button, its words, the camera controller's branch for it and the globe's class that hides the key and the drag hint, 89.31 to 89.51 KB gzipped (CHANGES-FROM-LEGACY.md, row L89; see [[lazy-chunks-and-entry-budget]]).

## The bundled models

| Spacecraft (NORAD numbers) | Model | Size |
|---|---|---|
| [[knacksat-2]] (67683) | built for this page from the team's photographs and specifications | 6,486 triangles, 0.6 MB |
| ISS (25544, 49044, 36086) | NASA/JSC IGOAL, NASA 3D Resources, simplified (NASA does not endorse the page) | 75,000 triangles, 6.8 MB |
| Tiangong (48274, 53239, 54216) | "tianGong" by w29572227, CC BY 4.0, "once its file is baked" (`scripts/models/tiangong.py`) | not given |

Source: docs/globe-and-page.md#L340-L344. Each model is a separate file fetched only for its close-up, made by headless Blender scripts in `scripts/models/` that each write a preview image (docs/globe-and-page.md#L346-L347). The Tiangong row has no size and is qualified "once its file is baked", which suggests the model file may not yet be shipped; the README does not say so directly.

## The KNACKSAT-2 model

The model is a 3U CubeSat described in detail (docs/globe-and-page.md#L342):

- large solar cells in a column on each side (six on three sides, four on the marked side), all oriented as the close-up photographs show — black under cover glass with faint fingers, a thin light edge, two cut forward corners; silver tabs, a zigzag wire and a matte gold interconnect bar at each cell's after end; silver screws in gold rims in the cut corners;
- on the marked side, a camera (lens down a round opening), two windows, the name and the marks of the team and partners, all white as on the satellite;
- at each end a flat black plate between black rails with silver screws, under NBSPACE's deployable antenna module.

**Antennas.** The antenna elements are flat tape-measure strips 6 mm wide, coiled inside the module, deploying through slots in its edge near a corner under strips of gold Kapton where they were tied down for launch; nothing of the antennas is on the end plate, which sits 1.5 mm inside the rail ends (docs/globe-and-page.md#L366-L373). At the forward end (the end the marked plate's camera is nearer) the VHF dipole runs up and down and the UHF dipole left and right, seen from ahead with the side away from the Earth up; at the after end the LoRa dipole runs left and right (docs/globe-and-page.md#L374-L376). Radio context: [[doppler-and-transmitters]].

The model turns slowly about its long axis, "as it does" (docs/globe-and-page.md#L342); the default rate is 2 degrees a second about Z (docs/globe-and-page.md#L397; see [[spacecraft-attitude]]).

### The marked plate, from a photograph

The marked plate wears an image of the real one, `scripts/models/knacksat2-plate.png`, produced by `scripts/models/plate-from-photo.py` from the owner's photograph of the flight model, which is not in the repository (docs/globe-and-page.md#L347-L349). The script maps the plate's four corners in the photograph to a rectangle, sets levels, paints out what the model draws itself (the camera's gold cover, off in flight; screw pads; tab edges), redraws NBSPACE's mark from its own artwork where the photo is soft (`--logo`, using `logo-nb-white.webp` from nbspace.co.th, also not in the repository), and with `--white` makes every mark white (docs/globe-and-page.md#L349-L355). Because the flight model was photographed slightly from one side, the plate's top and bottom edges slope 4° and 5° in the photo and the corners follow those slopes, or the print would come out rotated (docs/globe-and-page.md#L355-L357). The full Blender command lines are given in the README (docs/globe-and-page.md#L360-L363).

Both outputs are reproducible — the image to the pixel and the model to the byte; the lens's faces, which Blender's sphere returns in an order of its own, are sorted (docs/globe-and-page.md#L365-L366).

## Related

- [[globe-scene]] — the other camera positions, especially POV.
- [[spacecraft-attitude]], [[reader-uploaded-models]].
- [[knacksat-2]] — the assignment's spacecraft.
