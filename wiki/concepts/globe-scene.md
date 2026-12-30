---
type: concept
title: "Globe scene"
tags: [globe, earth-console]
sources: [readme-globe-and-views]
created: 2026-11-24
updated: 2026-12-28
---

# Globe scene

The globe scene is the Earth console's 3D view: the Earth, the selected spacecraft with its orbit, and optional layers (trail, catalogue dots, footprint, observer pin), seen through one of six camera positions. This page covers the cameras (including the on-board POV view), the visual language that lets the globe be read like the flat map, how labels and picking respect the Earth's occlusion, how the photographic map is sized, and the controls that give the globe more room. The opt-in realistic surface is a separate page, [[realistic-globe]]; the spacecraft close-up is [[close-up-camera]].

## Six positions, two cameras

The camera control offers Free, Satellite, Bangkok, Close-up, Onboard and POV, but there are only two kinds of camera (docs/globe-and-page.md#L7-L8):

- **Orbiting camera** — Free, Satellite and Bangkok are the same camera: a point at a fixed distance from the Earth's centre, looking at the centre, differing only in how the bearing is chosen (docs/globe-and-page.md#L8-L9). "Satellite" therefore shows the Earth from the spacecraft's *direction*, not from the spacecraft; at 4.2 Earth radii out the spacecraft is a dot in mid-frame (docs/globe-and-page.md#L9-L11).
- **On-board camera** — POV sits on the spacecraft. Close-up is POV's camera with its aim turned into an orbit round the craft (docs/globe-and-page.md#L12; see [[close-up-camera]]), and Onboard is POV's camera fixed to the craft as its own camera is, with that camera's lens, turning as the craft turns (docs/globe-and-page.md#L12-L13; ledger row L89; see [[close-up-camera]]).

AR, which a touch screen shows among the stage's tabs, is not a seventh camera: it leaves the globe for the phone's own camera (docs/globe-and-page.md#L13-L15; see [[ar-sky-view]]).

## POV: the view from the spacecraft

POV faces **along-track** by default — forward along the horizontal part of the velocity, zenith as screen-up — so the horizon runs level (docs/globe-and-page.md#L17-L18). Nadir is pitch −90°, one drag down (docs/globe-and-page.md#L18-L19). The view used to open on nadir, the orientation nadir imagery is published in, but with the view axis on the local vertical a sideways drag (a yaw about that vertical) could only roll the picture and the camera "felt stuck"; facing forward separates yaw (turning the head) from pitch (tilting it) (docs/globe-and-page.md#L19-L22). Dragging turns the head rather than leaving the mode, and the wheel changes the **lens** rather than range: 8° is a long telephoto on the limb, 90° takes in the whole horizon (docs/globe-and-page.md#L22-L25).

From [[knacksat-2]] at 369.8 km the horizon is **70.94° off nadir**, 19.06° below the local horizontal, so the forward view opens with its centre above the limb: the Earth is a thin band along the bottom of the 42° frame under the atmosphere's glow, and two degrees of pitch up remove the planet from view (docs/globe-and-page.md#L27-L30). With no ground at the centre to measure, the GSD readout gives the figure straight down and says **"at nadir, below frame"**; the second half is dropped when nadir is in the picture, which from GEO can happen with the boresight already off the disc, since the whole Earth is 17° across from there (docs/globe-and-page.md#L30-L33). The catalogue cloud is still drawn, so the other 2,157 objects appear as points above the limb without any extra work (docs/globe-and-page.md#L33-L35). The orbit's path is not drawn in POV (docs/globe-and-page.md#L52-L53; ledger row L88): from on board the ring runs through the camera as a vertical line up the middle of the picture; the test surface draws it again so the old page's POV views still compare.

### Four lessons from building POV

The README lists four things that "were not obvious until the view existed" (docs/globe-and-page.md#L37-L50):

1. **Orientation is rebuilt from the same basis every frame**, not accumulated; accumulation lets a long drag walk the roll off true for good (docs/globe-and-page.md#L39-L40).
2. **The spacecraft marker is exactly where the camera is**, so it is hidden in POV (drawing it would fill the frame with the inside of a sprite), as is the halo (docs/globe-and-page.md#L41-L43).
3. **The marker scale factor read the wrong variable** — sprite sizes came from the free camera's distance from the origin, so the site pin and the 2,158-point cloud would have rendered at a stale size; they now use the actual camera distance (docs/globe-and-page.md#L44-L47).
4. **The atmosphere is a back-faced additive shell at 1.022 Earth radii** (140 km altitude), so a POV camera on a decaying object would sit inside it and see a full-frame wash; it is dropped below 1.03 (docs/globe-and-page.md#L48-L50).

`cam0`, the free camera's bearing and distance, is never written while POV is on, so leaving POV restores the previous camera exactly (docs/globe-and-page.md#L55-L56).

### How POV is checked

`verification/suites/verify-pov.js` measures the camera rather than the picture, because a camera at 0.9999 of the right place still renders a plausible image (docs/globe-and-page.md#L58-L59). It checks position against the propagated state vector (exact, 0.00 km), view direction against along-track and screen-up against zenith (both to 1e-6), that a full downward drag lands within the one-degree clamp of nadir, and then the real wheel and drag handlers (docs/globe-and-page.md#L59-L62). It works around one trap: the page owns the clock and pushes it into the scene every frame, so setting the scene's time directly is overwritten on the next frame, and at 7.7 km/s that one frame of drift looks exactly like a camera-placement bug (docs/globe-and-page.md#L62-L65). See [[verification-harness]].

## Reading the globe: colours and the key

The globe uses the flat map's colours for the flat map's meanings: **cyan** the spacecraft and its track, **pink** the site and its access circle, **pale** the footprint, **orange** "in view from the site" — the line of sight, and the marker while a pass is up (docs/globe-and-page.md#L69-L71). The orbit ring was orange too, but in the Satellite camera it ran edge-on through the marker and read as the stretch of orbit Bangkok can see; it is now a neutral blue-grey, as reference geometry rather than data (docs/globe-and-page.md#L71-L74).

A key sits in the bottom-left corner; it gives that corner up to the POV minimap, and is dropped on a phone for lack of room (docs/globe-and-page.md#L74-L81). Since ledger row L94 its rows are a few words each, *Orbit*, *Ground track*, *Visible from* the site, *Footprint*, the site's *range* and *Other satellites*, with *Drag · zoom · tap a dot to select* under it; the 5° mask the rows assume is said in the answer panel and the glossary, not on the globe (docs/globe-and-page.md#L74-L76; CHANGES-FROM-LEGACY.md#L149). Since row L95 a row shows only while its Layers switch is on: *Ground track* with a trail, *Footprint* with "Access footprint", the *range* with "Observer pin & circle", *Other satellites* (or the classes) with "Catalogue"; *Orbit* and *Visible from*, which no switch hides, always. The rows are hidden, not removed, and the test facade switches every layer on, so suites still see every row (docs/globe-and-page.md#L76-L78; CHANGES-FROM-LEGACY.md#L150). The words are in `src/lib/text/view.ts`; the flat map's key keeps its own. With the orbital-elements layer on, the key also names that layer's symbols — Ω, i, ω, θ, h, e and v, drawn on the globe as bare letters with the full sentence only under the pointer — each in its label's colour (docs/globe-and-page.md#L79-L82). That makes the key eleven rows, 225 px; on a screen under 560 px tall (a phone held sideways) it climbed into the clock, so there the element rows take the key to themselves while they show (docs/globe-and-page.md#L82-L83). The catalogue's rows in the key change with [[catalogue-colouring]].

## Labels, occlusion and picking

The spacecraft's name and the catalogue's hover name are HTML over the canvas and so have no depth. The marker behind the planet was hidden by the depth test while its name was still drawn over the near face — in the Bangkok camera, a bold KNACKSAT-2 over the Indian Ocean with the spacecraft over South America (docs/globe-and-page.md#L85-L89). A label is now hidden whenever the unit sphere lies between the camera and its point, and the same test gates hover and click on the catalogue, which three.js would otherwise raycast straight through the Earth (docs/globe-and-page.md#L89-L91). The test applies only while the Earth is drawn: hiding the Earth is how one looks at what was behind it (docs/globe-and-page.md#L91).

## Sizing the photographic map

The map texture is sized for the view, not the GPU (docs/globe-and-page.md#L93). The old ladder stopped only at `MAX_TEXTURE_SIZE` (8192 or more on most phones), so a phone at the opening zoom fetched the 6.6 MB map for a globe 560 device pixels across (docs/globe-and-page.md#L93-L95). The most magnified point of an orbiting camera's view is the middle of the disc, where a unit of surface spans f/(d−1) pixels; a map W = 2πf/(d−1) texels wide puts one texel under each pixel, and the page takes the smallest rung within a quarter of that (docs/globe-and-page.md#L96-L98). At the opening 4.2 Earth radii that is 2.56 times the drawing buffer's height — the 0.6 MB rung for a phone or a 1440×900 window, the 2 MB rung on a 2× display (docs/globe-and-page.md#L98-L99).

Zooming in fetches the sharper rung once the view has held still for 400 ms, alone, without the coarse "insurance" copy the first load starts with; POV always wants the best the GPU holds, since its lens is on the ground (docs/globe-and-page.md#L100-L102). Save-Data, or a connection the browser rates 3G or slower, keeps the coarse rung throughout, and the Layers panel notes this (docs/globe-and-page.md#L102-L103). `npm run globe` checks each case against a rung it computes itself from the canvas and camera (docs/globe-and-page.md#L104).

## More room, and a plain start

- **Full screen**, beside Layers (ledger row L78), shows the globe with its controls, clock, the close-up's card and the timeline bar (ledger row L85), which a chevron folds away; Escape or *Exit full screen* leaves it (docs/globe-and-page.md#L108-L111). It is offered only where the browser can full-screen part of a page (not iPhone Safari), as an icon alone on a phone, and not under 375 px wide, where the globe is already the screen's width (docs/globe-and-page.md#L111-L114).
- On a wide screen an arrow at the stage's top right folds the answer panel away so the globe takes the width; nothing is stored (docs/globe-and-page.md#L114-L116).
- **The globe opens plain** (ledger row L80): Earth, spacecraft and orbit only — no trail, catalogue dots, footprint or observer pin. Each is one press away in Layers, which also holds the trail length (Off, 30 m, 1 orbit, 6 h, 24 h); nothing is stored, so each visit opens plain (docs/globe-and-page.md#L118-L120).
- **Layers → Observer pin & circle** (ledger row L79) hides the pink pin and the dashed 5° access circle round the chosen place (docs/globe-and-page.md#L122-L124).
- **Layers → Country borders** (ledger row L114, CHANGES-FROM-LEGACY.md#L169), off as the page opens, draws the land borders between countries on whichever surface the globe wears: over the realistic clouds, under the track and the dots, a pale line with a dark edge, dashed where Natural Earth calls the border disputed or not settled. *Coastlines* gets the 1:110m lines, which end on its coast; the photographs get the 1:10m ones, which follow the rivers. Nothing of it is fetched before the switch is on (docs/globe-and-page.md#L124). The scene's half is `src/scene/borders3d.ts`, which hangs one group on the Earth's: each piece of a border is a quad widened on the screen, lying on the unit sphere itself so that it does not slide off its river as the view tilts. On the realistic surface the sky, then the clouds, are drawn before the borders, whether they are on or not, so the catalogue's dots are not veiled by the clouds. See [[data-provenance]].
- **The flat map follows the same switches** (ledger row L86): trail, pin and circle, footprint, the country borders and the catalogue's dots in their colouring, held in the globe's own state, with a Layers panel and a Full screen of its own under the map, or at its right in a wide stage (row L113) (docs/globe-and-page.md#L126-L134). See [[ground-track]].

The Layers control itself — a button on the globe opening a scrolling popover — is described under [[page-navigation-and-accessibility]].

## The view in the link

Since ledger row L96 the address carries the globe's view beside the spacecraft, window, site and tab: `layers=` (the Layers panel's switches that are on, `pin` standing for the observer's pin and circle; `layers=` alone is every one off), `trail=`, `cam=`, `surface=` and `colour=`. Each is written only when it is not what the page opens with, so a plain page keeps a plain address; a value that is not one of the listed ones is passed over; and a linked surface or colouring is taken for the visit without being saved over the reader's own (README.md#L48, docs/exports-links-and-embeds.md#L10-L14; CHANGES-FROM-LEGACY.md#L151). The flat map follows the same switches (row L86). The suites' test surface switches the old page's layers on, so their pages carry those parameters now; `verify-visitor`, on the page's own defaults, still finds the address plain. Since L98 the page opens on the Realistic surface, so a plain address leaves out `surface=real` and carries `surface=night` for *Blue Marble & city lights*, which the test surface opens on; a saved or linked `surface=marble` is read as `night` (CHANGES-FROM-LEGACY.md#L153; see [[realistic-globe]]).

## Embedding the view

Since L102, **Embed**, in the page's header beside the spacecraft's name (it was beside Layers until 2026-12-19), makes the code for an `<iframe>` that shows the spacecraft on screen in another page, starting from the view on screen and written in the same link words (CHANGES-FROM-LEGACY.md#L157). See [[embed]].

## Related

- [[realistic-globe]], [[close-up-camera]], [[catalogue-colouring]] — other parts of the same scene.
- [[ground-track]], [[pass-prediction]] — the flat-map meanings the colours borrow.
- [[legacy-earth-console]] — the old page the scene is compared against; [[regression-gate]] — the ab3d comparison of the 3D scene.
