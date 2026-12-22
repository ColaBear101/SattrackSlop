---
type: source
title: "README: the globe and its views"
authors: ["SattrackSlop project"]
raw: "README.md#L759-L1366"
snapshot: "34a23be (2026-12-07)"
ingested: 2026-11-24
created: 2026-11-24
updated: 2026-12-20
tags: [globe, earth-console]
entities: [knacksat-2, celestrak, legacy-earth-console]
concepts: [globe-scene, catalogue-colouring, spacecraft-shown-together, realistic-globe, close-up-camera, spacecraft-attitude, reader-uploaded-models, page-navigation-and-accessibility]
---

# README: the globe and its views

This range of the project `README.md` (lines 695–1234) describes the Earth console's 3D globe: its six camera positions, the colour and label rules that make it readable, the optional catalogue colourings, the opt-in "realistic" Earth and sky, the close-up of a spacecraft model and how that model flies, models a reader supplies, and finally how the page as a whole is laid out and navigated at every screen size. Much of it is written as a comparison with the old page (the [[legacy-earth-console]]), and many paragraphs point at rows of `CHANGES-FROM-LEGACY.md` (the [[change-ledger]]); those row numbers are written "ledger row L78" here to keep them apart from README line citations. It is a child of [[sattrackslop-readme]].

## The view from the spacecraft (L720–L780)

The camera control has six positions but only two kinds of camera: Free, Satellite and Bangkok are one camera at a fixed distance looking at the Earth's centre, while POV sits on the spacecraft, Close-up is POV's camera turned into an orbit round the craft, and Onboard is POV's camera fixed to the craft as its own camera is (README.md#L761-L767). AR is not a seventh camera; it leaves the globe for the phone's own camera (README.md#L767-L769; see [[ar-sky-view]]). POV faces along-track by default with the zenith as screen-up, after an earlier nadir-first default made sideways drags only roll the picture (README.md#L771-L776). The wheel changes the lens, 8° to 90° (README.md#L776-L779). From [[knacksat-2]] at 369.8 km the horizon is 70.94° off nadir, so the GSD readout reports the figure straight down, "at nadir, below frame" (README.md#L781-L785). Four non-obvious implementation points (per-frame orientation rebuild, hidden marker, sprite scale from the real camera distance, atmosphere shell dropped below 1.03 Earth radii) and the `verify-pov.js` suite close the section (README.md#L791-L819); between them, the orbit's path is not drawn in POV (ledger row L88), where the ring ran through the camera as a line up the middle of the picture (README.md#L806-L807). Detail: [[globe-scene]].

## Reading the globe (L782–L819)

The globe reuses the flat map's colours for the same meanings (cyan spacecraft, pink site, pale footprint, orange "in view from the site"); the orbit ring became neutral blue-grey because in the Satellite camera it read as data (README.md#L823-L828). A key in the bottom-left corner names the orbital-elements symbols when that layer is on (README.md#L828-L837). HTML labels are now hidden when the Earth is between camera and point, and the same test gates hover and click on the catalogue (README.md#L839-L845). The photographic map is chosen from a texture ladder by the view's need rather than the GPU's maximum (README.md#L847-L858). Detail: [[globe-scene]].

## More room for the globe (L821–L849)

Full screen (ledger rows L78, L85), a fold-away answer panel on wide screens, a globe that opens "plain" with every extra layer one press away in Layers (ledger row L80), and a switch for the observer pin and its 5° access circle (ledger row L79) (README.md#L862-L878). The flat map follows the same switches, with a Layers panel and a full screen of its own (ledger row L86) (README.md#L880-L888). Detail: [[globe-scene]], [[ground-track]].

## Colouring the catalogue (L851–L883)

Layers → Catalogue offers One colour (default, the old page's), By orbit, By type and By purpose (ledger row L76), with class counts for the 2,158 objects, colours chosen to stay apart under simulated colour-blindness, and a bit-exact return to the old rendering (README.md#L892-L922). Detail: [[catalogue-colouring]].

## Several spacecraft at once (README.md#L924-L953)

Up to eight catalogue spacecraft drawn with the one on screen (ledger row L104), chosen in a dialog from the search's last button, each in its own colour with its orbit and name on the globe and its track, marker and key row on the map, flown on its newest element set, carried by `also=` in the link and by the embed; the one on screen is still the only one analysed. Only the button is in the entry (README.md#L924-L953). Detail: [[spacecraft-shown-together]].

## The realistic globe (L885–L1038)

An opt-in surface (ledger rows L71, L74, L75) that draws the Earth "the way the owner's Blender renders draw it": Blue Marble Next Generation ground, a cloud shell, single-scattered air, ocean glint, relief, city lights, AgX tone mapping, NASA GIBS tiles close up, a corrected limb, and a full sky with Milky Way, stars, Sun glare and a lit, librating Moon shared with the Moon pages (README.md#L957-L1081). Detail: [[realistic-globe]].

## The close-up (L1040–L1087)

Close-up (ledger row L72) puts the camera a few metres from a 3D model flying in the local-vertical, local-horizontal frame, lit by the real Sun and the Earth's light; three models are listed (KNACKSAT-2, ISS, Tiangong), with a long account of how the KNACKSAT-2 model and its plate image are built reproducibly in Blender (README.md#L1085-L1130). Detail: [[close-up-camera]].

## How it flies (L1089–L1123)

A per-model panel (ledger row L77) sets pointing (along track, toward the Sun, fixed among the stars), yaw/pitch/roll offsets and spin rates about the model's own axes, kept in `gt.attitude` (README.md#L1134-L1166). Detail: [[spacecraft-attitude]].

## The onboard camera (L1125–L1143)

*Onboard* (ledger row L89) looks through the spacecraft's own camera, turning as the close-up's model flies: KNACKSAT-2's lens in its marked side, 17° across the picture; straight down from the middle for a spacecraft with no camera known. Drag, wheel and pinch do nothing; the marker, orbit, line of sight and key are hidden; the FOV line reads its lens, except at an instant the propagator refuses, where the free camera stands in with no FOV line, as for POV. It flies a reader's kept model if there is one, holds a model fixed among the stars where it first looked (the close-up opened next holds it there too; set any other way, even in another tab, the hold goes, and fixed among the stars again it is held from where it is then), and until the close-up's code is in looks straight down through the ordinary 42° lens (README.md#L1170-L1186). Detail: [[close-up-camera]].

## Your own model (L1145–L1157)

A reader may supply a self-contained .glb/.gltf (ledger row L73) for any spacecraft; it is validated, kept only in this browser's IndexedDB, and never uploaded (README.md#L1190-L1200). Detail: [[reader-uploaded-models]].

## Finding your way round the page (L1159–L1320)

The responsive layout (one-row header from 1100 px, one column below), the Report link and sticky section links, skip links, the Layers popover, the phone layout, the 11 px text floor, the Terms glossary, the footer credits and licence status, the two-press "Forget what this page stored" button, and the `npm run layout` check (README.md#L1204-L1365). Detail: [[page-navigation-and-accessibility]]; the Forget button is covered by [[forget-data]].

## Where this fits

- [[globe-scene]] — cameras, POV, colour key, label occlusion, texture ladder, Layers and full screen.
- [[catalogue-colouring]] — the four catalogue colourings and their class rules.
- [[realistic-globe]] — the opt-in realistic Earth and sky.
- [[close-up-camera]] — the close-up view and its spacecraft models.
- [[spacecraft-attitude]] — "How it flies": pointing, offsets and spin.
- [[reader-uploaded-models]] — models a reader adds.
- [[page-navigation-and-accessibility]] — layout, navigation, text sizes, Terms, credits, layout check.
- Related pages from other sections: [[knacksat-2]], [[celestrak]], [[ar-sky-view]], [[forget-data]], [[data-provenance]], [[earth-moon-page]], [[verbatim-ports]], [[lazy-chunks-and-entry-budget]], [[regression-gate]], [[change-ledger]], [[legacy-earth-console]], [[assignment-snapshot-tle-embedded]].
