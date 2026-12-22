---
type: concept
title: "Realistic globe"
tags: [globe, earth-console, moon]
sources: [readme-globe-and-views]
created: 2026-11-24
updated: 2026-12-07
---

# Realistic globe

The realistic globe is the surface the [[globe-scene]] opens on, *Layers → Globe surface → Realistic: clouds & atmosphere* (ledger rows L71, L74 and L75 of the [[change-ledger]]; the default and first in the list since L98). It draws the Earth "the way the owner's Blender renders draw it": a seasonal Blue Marble ground, a lit cloud shell, a scattering atmosphere, ocean glint, relief, city lights and a full sky with stars, Milky Way, Sun and Moon (README.md#L957-L985). Until L98 it was off unless chosen and the page opened on *Blue Marble & city lights*, the old page's default; a surface chosen in the list is still remembered in `gt.surface`. The list is now *Realistic*, *Coastlines*, *Blue Marble & city lights* and *Yesterday's clouds*: the plain *Blue Marble* is no longer offered, and a saved or linked `surface=marble` opens *Blue Marble & city lights* (the scene still draws the plain one, for the suites and the [[regression-gate]]'s ab3d stage that ask for it by name). It loads a lazy chunk of its own (`realism`, `src/scene/realism.ts`) plus maps no other surface requests, now on the first screen (README.md#L957-L965; see [[lazy-chunks-and-entry-budget]]).

The note under the surface's choice is two sentences (the second still says the clouds are thinned over Thailand, which L84 had in the credit) and its credit names only the makers — NASA (Blue Marble, Black Marble, GIBS, LRO, SVS), GEBCO, ESA/Gaia/DPAC and, since the fainter stars (L100), the HYG database (CC BY-SA, whose licence asks for the credit); the full list of maps, each with its date and maker, is the README's sources section (ledger row L99; README.md#L4407-L4419).

## Layers of the look

As listed in the README (README.md#L967-L985):

- **Ground** — NASA's Blue Marble Next Generation for August 2004 (`bmng-2048.jpg`, `-4096`, `-8192`), the month NASA's tile service serves, so the sharper tiles used close up match in colour. The other surfaces keep the 2002 Blue Marble, so their pixels do not move (README.md#L967-L969).
- **Clouds** — a shell 11.5 km up from NASA's Blue Marble cloud composite (`clouds-2048.jpg` and larger), thinned over Thailand so the page's own country shows clearly (ledger row L84; the note under the choice says so, since L99). It is lit by the Sun only as far as a deck 11.5 km up sees it, 3.4° past the ground's terminator, and fades out past that, so no black cloud edge stands on the night limb against the stars; on a desktop whose GPU takes 16384 the map is `clouds-16384.jpg` (2.4 km a pixel) from NASA's full-resolution halves, with NASA's combined map blended in at the poles (ledger row L87, CHANGES-FROM-LEGACY.md#L142). It is red at sunset, thicker toward the limb, edge-broken by noise only where a pixel is small enough, and casts shadows a little toward the Sun (README.md#L970-L977).
- **Air** — single-scattered sunlight, Rayleigh and aerosol, in an exponential atmosphere along each ray that misses the planet, with the Earth's shadow on the air and the soft blue glow the owner's compositor laid outside the limb; over the ground, the haze between ground and eye (README.md#L978-L981).
- **Sun glint** off open water, from NASA's open-sea map (`ocean-8192.png`) (README.md#L982).
- **Relief** — GEBCO heights (`relief-8192.jpg`) tilting the normal the sunlight sees (README.md#L983).
- **City lights** — Black Marble 2016 (`blackmarble-8192.jpg`), fading in through twilight (README.md#L984).
- **Sky** beyond, on black, and **AgX**, the owner's view transform, over everything (README.md#L985).

## Map sizes and slow connections

Since L98 every map comes at the size the view needs, the look's own as well as the ground (see the texture ladder in [[globe-scene]]): the narrowest rung whose width, with a quarter to spare, puts a texel under a pixel at the nearest ground, a sharper one once the view has stood still for 400 ms, never a coarser one (`src/scene/realism.ts`, the same arithmetic as orbit3d's `texNeed`, from the camera the look is drawn with) (README.md#L987-L989). Until L98 the look's own maps came at the widest the GPU allowed, which made the first screen some 17 MB once Realistic became the default. The opening view takes the 2048 clouds and, since L101, the ground's own 2048 city lights: the Black Marble's narrowest rung is a 4096, so its ladder waits until the view needs more than a 2048 of the night (ledger row L101). POV, the close-up and Onboard take the widest. On a phone or tablet nothing is wider than 4096, and on a slow connection or with Save-Data every map is the narrowest (README.md#L990-L992). The relief and the sharp sea, which exist only at 8192, wait until the view needs more than a 4096 gives, and are never fetched on a phone or a lean connection; until then the coastlines stand in for the sea (README.md#L992-L994). Since L101 the Milky Way joins them: its 2048 first, its 4096 (3.59 MB) once the view needs more than a 4096, with the relief (see *The sky* below). With both, everything the first screen fetches fell from 6,066 kB to 2,733.5 kB; its JavaScript, 356.1 kB, is the look's own code, and both of verify-visitor's ceilings, set on Blue Marble & city lights, are still over and wait on the owner (ledger row L101).

Optical depth is never ray-marched: it uses Chapman's grazing-incidence function in Schüler's form (`src/scene/look-glsl.ts`), which the close-up's lighting shares (`src/lib/models/sunlight.ts`) (README.md#L994-L996; see [[close-up-camera]]).

## Where the device may not afford it (ledger row L98)

The page never switches surfaces for the reader. Where the device does not look able to draw the realistic surface well, a note under the globe's controls (`src/components/stage/RealNote.svelte`, a chunk of its own; words in `src/lib/text/realnote.ts`) says why and offers *Blue Marble & city lights* in one press, beside *Keep Realistic*; either answer puts the note away for good (`gt.realnote`, which [[forget-data]] lists) (README.md#L998-L1003). The test (`src/scene/afford.ts`) has two parts, and the first that fails is the one the note names (README.md#L1003-L1013):

- **At once**, from what the browser reports as the scene is built: no WebGL 2; a largest texture under 8192 px; under 4 GB of memory (`navigator.deviceMemory`, where given); or a software renderer (SwiftShader, llvmpipe, Microsoft's Basic Render Driver).
- **Measured**, once the look is on: four seconds after it is put on, the page draws every frame for two seconds and times the interval between the look's frames; under 20 frames a second at the median fails, the median so that one long map upload does not count. A run of fewer than three frames (globe hidden, under the AR view, tab in the background) is tried again, up to five times; it runs once a visit.

The suites arm the answer with `window.__GT_FAULT__ = { afford: ... }`, and the test surface still opens on *Blue Marble & city lights* for the suites that compare with the old page unless one asks for the page's own defaults (`window.__GT_DEFAULTS__`) (README.md#L1015-L1017). The suites' browser draws with SwiftShader, so with the page's defaults the note shows there, naming the software renderer; `verify-realism` checks it, both buttons, a texture-size verdict and the measured part (CHANGES-FROM-LEGACY.md#L153).

## Closer than the map (ledger row L74)

The sharpest bundled map is 4.9 km a texel and the closest views want about half a kilometre; even a 16384 map, the most most GPUs take, would be 2.4 km (README.md#L1019-L1021). So whenever a pixel at the middle of the view covers less than four fifths of a texel (about 3.9 km), the page asks NASA GIBS for the same Blue Marble at 500 m (`BlueMarble_NextGeneration`, tile levels 5 to 7, about 2, 1 and 0.5 km a pixel), for the ground under the middle of the view only (`src/scene/realism-detail.ts`) (README.md#L1021-L1024). Tiles live in one texture as a window of 8 × 8 (4 × 4 with a coarse pointer), addressed round so a moving window fetches only the tiles it gains, six at a time, nearest the middle first; the Earth's shader feathers them into the map toward the window's edge (README.md#L1024-L1027). Nothing is requested at the opening range, on a slow connection or with Save-Data, and *Data and privacy* lists the request (README.md#L1027-L1028; see [[data-provenance]]).

## The horizon (ledger row L74)

The Earth mesh is a polygon of 160 × 96 facets whose middles lie up to 2 km inside the true sphere, while the air's shader left any ray meeting the true sphere to the Earth's shader — so close up a dashed dark line ran along the limb where neither drew (README.md#L1030-L1032). The fix: the Earth and cloud shell are drawn inflated by 0.04 % and cut to the true sphere in their shaders, from each ray's closest approach to the centre and its change across a pixel, which multisampling turns into a smooth edge (`alphaToCoverage`; a hard edge without multisampling); the air clamps its ray to the limb instead of dropping it (README.md#L1032-L1036). Both limbs are now the true circle, and the compositor's glow fades out once the air's own height spans a few pixels (README.md#L1036-L1038).

## The sky (ledger row L75)

While the realistic surface is on, the sky behind the Earth is drawn too (`src/scene/realsky.ts`), and the ordinary sky layers' flat Sun and Moon discs and star points step aside; the planets, constellation figures and names stay and move with the sky to the camera (README.md#L1040-L1044). The Moon's name sits under the drawn Moon, which from orbit stands degrees from where the Earth's centre sees it (README.md#L1043-L1044).

- **Milky Way** — NASA SVS Deep Star Maps 2020 starless map (light of Gaia DR2 stars too faint to draw singly), baked by `scripts/bake-milkyway.py` to `src/assets/sky/milkyway-4096.jpg` and a 2048: the 2048 first everywhere, the 4096 once the view needs more than a 4096 of the ground (POV, the close-up, Onboard, a camera brought close; never on a phone or slow connection), since from farther the sunlit Earth's exposure draws it at a sixth of its light or less (ledger row L101), in linear light (README.md#L1046-L1049). L99's softening is reckoned on the texels of the map each device drew with before L101, so it starts at the same lens whichever map is in. Under a narrow lens, where one of its texels would span more than 3 CSS pixels (the Onboard camera's 17 degrees: about 10), it is read from a coarser level and dimmed to 0.35, so the grain of stars too faint to draw is not blown up into grey blotches; the opening view and wider ones are drawn as before (ledger row L99; README.md#L1049).
- **Stars** — the page's own HYG catalogue to magnitude 5.5, 2,865 stars, each a soft point sized and brightened by magnitude and coloured by B−V as a black body (README.md#L1050-L1051). Under a narrow lens, as far as the Milky Way is softened, 38,617 fainter stars to magnitude 8.0 from the HYG database v4.4 join them (`src/assets/sky/stars-faint.bin`, 232 KB, baked by `scripts/bake-stars.py`, fetched the first time a lens is that narrow), the faintest drawn deepening from 5.5 to 8.0 as the lens narrows, each dimmer than the page's own (ledger row L100; README.md#L1051).
- **Sun** — disc and glare (wide bloom, six diffraction spikes with six fainter between, a faint ghost ring) in the colour and share of sunlight reaching the camera, so the Earth's limb puts it out and the air reddens it (README.md#L1052-L1054).
- **Moon** — the LRO colour map (CGI Moon Kit, baked by `scripts/bake-moon.py` to `moon-2048.jpg`; the 1024 first and the 2048 only once a narrow lens makes the disc some 400 px wide, never on a phone, since L98) on a sphere lit with the Lommel–Seeliger law, in true direction, size and phase from the camera, turned and librating per the ephemeris, and dark in the Earth's shadow (README.md#L1055-L1059).

Stars and Milky Way are in J2000, precessed to the date as the sky layers do; the sky is placed at the camera, so it has no parallax (README.md#L1061-L1062). They fade when something bright is in view (ledger row L83): with the Sun in view only the brightest few remain, faintly; over the sunlit Earth they dim as far as it fills the view; in sunlight they are never more than half there, and in the close-up (sunlit spacecraft mid-view) a sixth; in the Earth's shadow they are all there. The change eases in over about a second (README.md#L1062-L1066).

### The Moon shared with the Moon pages

The Moon is the Moon pages' own (`src/lib/core/moon.ts`): position from `public/moon/lunar.js`'s truncated ELP-2000/82B, good to about 11 arcseconds and 30 km against JPL's DE441, and orientation from `public/core/body.js`'s IAU/NAIF rotation with its 13-term libration series (README.md#L1066-L1070). Those two files are frozen for the Moon pages, so the console carries a verbatim copy, and `tests/lib/moon-equivalence.test.ts` runs the classic files beside it at 485 instants from 1990 to 2050 and demands the same bits (README.md#L1070-L1072; see [[verbatim-ports]], [[earth-moon-page]], [[lunar-track-console]]). The IAU axes are given in J2000 and precessed to the date; without that the libration would be wrong by the precession itself, 0.36° in 2026 (README.md#L1072-L1073). `tests/lib/moon.test.ts` checks against Meeus's worked examples (47.a place; 48.a lit share and bright limb; 53.a and 53.b librations and axis), published new- and full-Moon instants, and four total eclipses (README.md#L1074-L1076).

## Reversibility and provenance

Leaving the surface restores everything it changed; `verify-realism` holds that, and the ab3d gate never sees any of it (README.md#L1078-L1079; see [[regression-gate]]). The maps are made by `scripts/bake-bmng.py`, `bake-clouds.py`, `bake-realism.py`, `bake-milkyway.py` and `bake-moon.py` from NASA's own files, which stay outside the repository (README.md#L1079-L1081; see [[data-provenance]]).

## Related

- [[globe-scene]] — the default surfaces and the texture ladder.
- [[close-up-camera]] — shares the sunlight model; its card offers *Realistic Earth* as a one-tick shortcut (README.md#L1091-L1092).
- [[eclipse-shadow-cone]] — the project's treatment of the Earth's shadow, which the sky and Moon here are dimmed by.
