---
type: concept
title: "Close-up camera"
tags: [globe, earth-console]
sources: [readme-globe-and-views]
created: 2026-11-24
updated: 2026-12-07
---

# Close-up camera

The close-up is the fourth of the [[globe-scene]]'s camera positions (ledger row L72 of the [[change-ledger]]), placed before POV in the camera row. It puts the camera a few metres from the selected spacecraft and draws that spacecraft's 3D model "the way it flies": along its track with its top away from the Earth, i.e. in the local-vertical, local-horizontal frame (README.md#L1008-L1010). Technically it is POV's on-board camera with its aim made into an orbit round the craft (README.md#L720).

## Controls and rendering

- Drag orbits round the model; scroll or pinch changes distance; *Reset view* starts again (README.md#L1010-L1011).
- The globe behind is drawn from where the spacecraft is (POV's camera); the model is a separate render pass of its own, in metres (README.md#L1011-L1012).
- Lighting: the real Sun — red, then gone as the spacecraft enters the Earth's shadow, which the card announces — plus the Earth's light from below and soft shadows (README.md#L1012-L1014). The sunlight model is shared with the [[realistic-globe]] (`src/lib/models/sunlight.ts`) (README.md#L917-L919).
- *Realistic Earth* on the card switches on the realistic surface, "one tick away" (README.md#L1014-L1015).
- The card names the model's source with the credit that source asks for (README.md#L1015).
- *Hide* folds the card to its title bar (spacecraft name and *Show*); both states persist while the page is open (README.md#L1077-L1079).
- Wherever the card reaches across under the globe's controls (in the planner's drawer up to 1024 px wide they sit under the clock since L89), it stops below them, so it never covers a camera button (README.md#L1195-L1201).

How the model is oriented and spun is configurable per model; see [[spacecraft-attitude]]. A reader may substitute their own model; see [[reader-uploaded-models]].

## The onboard camera

*Onboard* (ledger row L89), between Close-up and POV in the camera row, looks through the spacecraft's own camera: from where it sits on the model, the way it points and with its lens, turning as the model turns in the close-up (its own spin or the reader's setting; see [[spacecraft-attitude]]). [[knacksat-2]]'s is the lens in the round opening on its marked side, 17° across the picture's width; a spacecraft with no camera of its own looks straight down from its middle through the same lens. Drag, wheel and pinch do nothing (none of them reaches the free camera's range), the marker, orbit, line of sight and key are hidden, and the clock's FOV line reads the camera's lens. At an instant SGP4 refuses there is no spacecraft to be on: the free camera stands in, with no FOV line, as it does for POV (README.md#L1093-L1103; CHANGES-FROM-LEGACY.md, row L89).

It flies the model the close-up would show: a reader's kept model wins over the page's and is flown with its own attitude, which has no spin, and the reader's setting for it (see [[reader-uploaded-models]]). With the model set fixed among the stars, the spacecraft is held where the camera first looked from it, and the close-up opened next holds it there too. Set any other way, even in another tab, the hold goes, and fixed among the stars again it is held from where it is then (README.md#L1103-L1107).

The camera's mounting is in the model's registry entry (`camera` in `src/lib/models/registry.ts`); the aim is computed in the close-up's lazy chunk (`aimOnboard` in `src/scene/closeup-pass.ts`), which pressing Onboard fetches as Close-up does, and handed to the verbatim-ported `orbit3d.ts`, itself in the lazy scene chunk, by `setOnboardAim`. Until it is in (the first press, or a fetch that failed) the view looks straight down from the spacecraft through the ordinary 42° lens, with no FOV line (README.md#L1107-L1109). The entry gains only the sixth button, its words, the camera controller's branch for it and the globe's class that hides the key and the drag hint, 89.31 to 89.51 KB gzipped (CHANGES-FROM-LEGACY.md, row L89; see [[lazy-chunks-and-entry-budget]]).

## The bundled models

| Spacecraft (NORAD numbers) | Model | Size |
|---|---|---|
| [[knacksat-2]] (67683) | built for this page from the team's photographs and specifications | 6,486 triangles, 0.6 MB |
| ISS (25544, 49044, 36086) | NASA/JSC IGOAL, NASA 3D Resources, simplified (NASA does not endorse the page) | 75,000 triangles, 6.8 MB |
| Tiangong (48274, 53239, 54216) | "tianGong" by w29572227, CC BY 4.0, "once its file is baked" (`scripts/models/tiangong.py`) | not given |

Source: README.md#L1017-L1021. Each model is a separate file fetched only for its close-up, made by headless Blender scripts in `scripts/models/` that each write a preview image (README.md#L1023-L1024). The Tiangong row has no size and is qualified "once its file is baked", which suggests the model file may not yet be shipped; the README does not say so directly.

## The KNACKSAT-2 model

The model is a 3U CubeSat described in detail (README.md#L1019):

- large solar cells in a column on each side (six on three sides, four on the marked side), all oriented as the close-up photographs show — black under cover glass with faint fingers, a thin light edge, two cut forward corners; silver tabs, a zigzag wire and a matte gold interconnect bar at each cell's after end; silver screws in gold rims in the cut corners;
- on the marked side, a camera (lens down a round opening), two windows, the name and the marks of the team and partners, all white as on the satellite;
- at each end a flat black plate between black rails with silver screws, under NBSPACE's deployable antenna module.

**Antennas.** The antenna elements are flat tape-measure strips 6 mm wide, coiled inside the module, deploying through slots in its edge near a corner under strips of gold Kapton where they were tied down for launch; nothing of the antennas is on the end plate, which sits 1.5 mm inside the rail ends (README.md#L1043-L1050). At the forward end (the end the marked plate's camera is nearer) the VHF dipole runs up and down and the UHF dipole left and right, seen from ahead with the side away from the Earth up; at the after end the LoRa dipole runs left and right (README.md#L1051-L1053). Radio context: [[doppler-and-transmitters]].

The model turns slowly about its long axis, "as it does" (README.md#L1019); the default rate is 2 degrees a second about Z (README.md#L1074; see [[spacecraft-attitude]]).

### The marked plate, from a photograph

The marked plate wears an image of the real one, `scripts/models/knacksat2-plate.png`, produced by `scripts/models/plate-from-photo.py` from the owner's photograph of the flight model, which is not in the repository (README.md#L1024-L1026). The script maps the plate's four corners in the photograph to a rectangle, sets levels, paints out what the model draws itself (the camera's gold cover, off in flight; screw pads; tab edges), redraws NBSPACE's mark from its own artwork where the photo is soft (`--logo`, using `logo-nb-white.webp` from nbspace.co.th, also not in the repository), and with `--white` makes every mark white (README.md#L1026-L1032). Because the flight model was photographed slightly from one side, the plate's top and bottom edges slope 4° and 5° in the photo and the corners follow those slopes, or the print would come out rotated (README.md#L1032-L1034). The full Blender command lines are given in the README (README.md#L1037-L1040).

Both outputs are reproducible — the image to the pixel and the model to the byte; the lens's faces, which Blender's sphere returns in an order of its own, are sorted (README.md#L1042-L1043).

## Related

- [[globe-scene]] — the other camera positions, especially POV.
- [[spacecraft-attitude]], [[reader-uploaded-models]].
- [[knacksat-2]] — the assignment's spacecraft.
