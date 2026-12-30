# The globe, its cameras and finding your way round

[Back to the README](../README.md#documentation)

## The view from the spacecraft

The camera control has six positions (Free, Satellite, Bangkok, Close-up, Onboard, POV), but only two
kinds of camera. The first three are the *same* camera: a point at a fixed distance from the Earth's centre,
looking at the Earth's centre, differing only in how the bearing is chosen. "Satellite" therefore
shows the Earth from the spacecraft's **direction**, which is not the same thing as showing it from
the spacecraft. At 4.2 Earth radii out, the spacecraft is a dot in the middle of the frame.
Close-up is POV's camera with its aim made an orbit round the craft (see **The close-up**), and Onboard
is POV's camera fixed to the craft as its own camera is (see **The onboard camera**). *AR*, which
a touch screen has in the stage's row of tabs and not among these, is not a seventh: it leaves the
globe for the phone's own camera (see [**The sky through the phone**](ar-sky-view.md#the-sky-through-the-phone)).

**POV** sits on the spacecraft, facing **along-track** by default: forward along the horizontal part
of the velocity, with the zenith as screen-up, so the horizon runs level across the frame. Nadir is
pitch −90°, one drag down. It used to open on nadir, the orientation nadir imagery is published in,
and that was given up for a mechanical reason: with the view axis on the local vertical, a sideways
drag, which yaws about that vertical, could only roll the picture, and the camera felt stuck.
Facing forward separates the two, so yaw turns the head and pitch tilts it. Dragging turns the head
instead of leaving the mode, and the wheel changes the **lens** rather than the range, because there
is no range to change from on board: 8° is a long telephoto on the limb, 90° takes in the whole
horizon.

From KNACKSAT-2 at 369.8 km the horizon sits **70.94° off nadir**, 19.06° below the local
horizontal, so the forward view opens with its centre above the limb: the Earth is a thin band along
the bottom of the 42° frame with the atmosphere's glow over it, and two degrees of pitch up take the
planet itself out of the picture. There is no ground at the centre of that view to measure, so the
GSD readout gives the figure straight down instead and says where that is: **at nadir, below frame**.
The second half is dropped when nadir is in the picture, which from GEO it can be with the boresight
already off the disc: the whole Earth is 17° across from there. The catalogue cloud is still drawn,
which means the other 2,157 objects are visible from orbit as points above the limb; that falls out
of the existing scene rather than being built.

Four things were not obvious until the view existed:

- **The orientation is rebuilt from the same basis every frame**, not accumulated onto the previous
  one. Accumulating lets a long drag walk the roll off true, and the error never comes back.
- **The spacecraft marker is exactly where the camera is.** Drawing it fills the frame with the
  inside of a sprite, so it is hidden in this mode, as is the halo, which cannot face a camera
  standing on it.
- **The marker scale factor read the wrong variable.** Sprite sizes were derived from the free
  camera's distance from the origin, which is meaningless once the camera is somewhere else
  entirely: the site pin and the 2,158-point cloud would have rendered at whatever size the free
  camera happened to be the last time it was used. It comes from the camera's actual distance now.
- **The atmosphere is a back-faced additive shell at 1.022 Earth radii.** That is 140 km altitude,
  so a POV camera on a decaying object is *inside* it, where a rim glow becomes a full-frame wash.
  It is dropped below 1.03.

The orbit's path is not drawn in POV (L88): from on board the ring runs through the camera, a line
straight up the middle of the picture that reads as something in the view.

`cam0` (the free camera's bearing and distance) is never written while POV is on, so leaving the
mode restores the previous camera exactly rather than stranding it wherever the spacecraft was.

`verification/suites/verify-pov.js` measures the camera rather than the picture, because a camera at 0.9999
of the right place still renders a plausible one: position against the propagated state vector
(exact, 0.00 km), view direction against the along-track direction and screen-up against the zenith
(both to 1e-6), a full downward drag landing within the one-degree clamp of nadir, then the real
wheel and drag handlers for the rest. One trap it documents by working around it: the page owns
the clock and pushes it into the scene every frame, so setting the scene's time is silently
overwritten on the next animation frame, and at 7.7 km/s that single frame of drift reads exactly
like a camera-placement bug.

### Reading the globe

The globe uses the flat map's colours for the flat map's meanings: cyan the spacecraft and its track,
pink the site and its access circle, pale the footprint, and orange **in view from the site**: the
line of sight, and the marker while a pass is up. The orbit ring used to be orange too. In the
Satellite camera it runs edge-on straight through the marker, and read as the stretch of orbit
Bangkok can see; it is a neutral blue-grey now, as reference geometry rather than data. A key sits
in the bottom-left corner, in a few words a row (*Orbit*, *Ground track*, *Visible from Bangkok*,
*Footprint*, *Bangkok's range*, *Other satellites*, and under it *Drag · zoom · tap a dot to select*;
L94: the 5° mask they all assume is in the glossary and the answer panel, not repeated on the globe;
and a row shows only while its switch in the Layers panel is on, the trail, the footprint, the pin and
its circle, the catalogue, L95, so the key names what the globe draws), which it gives up to the POV minimap, and on a phone it is dropped for the
same lack of room. While the orbital-elements layer is on, the key also names its symbols. The layer
draws Ω, i, ω, θ, h, e and v as bare letters and gives the full sentence only under the pointer,
which a newcomer has no reason to go looking for; the key lists each one in its label's colour.
That makes the key eleven rows, 225 px, and on a screen under 560 px tall, a phone held sideways,
it climbed into the clock. There the element rows take the key to themselves while they show.

The spacecraft's name and the catalogue's hover name are HTML over the canvas, so they have no depth:
the marker behind the planet was hidden by the depth test while its name went on being drawn over
the near face: in the Bangkok camera, where the spacecraft is behind the disc for most of every
orbit, a bold KNACKSAT-2 over the Indian Ocean with the spacecraft over South America. A label is now
hidden whenever the unit sphere lies between the camera and its point, and the same test gates hover
and click on the catalogue, which three.js otherwise raycasts straight through the Earth. Only while
the Earth is drawn: hiding it is how you look at what it was in front of.

The photographic map is sized for the view in front of the reader, not for the GPU. The ladder used
to stop only at `MAX_TEXTURE_SIZE`, which most phones put at 8192 or more, so a phone at the opening
zoom fetched the 6.6 MB map for a globe 560 device pixels across. The most magnified point of an
orbiting camera's view is the middle of the disc, where a unit of surface spans f/(d−1) pixels, so
a map W = 2πf/(d−1) texels wide puts one texel under each of them; the page takes the smallest rung
within a quarter of that. At the opening 4.2 Earth radii it is 2.56 times the drawing buffer's height:
the 0.6 MB rung for a phone or a 1440×900 window, the 2 MB one on a 2× display. Zoom in and the
sharper rung is fetched once the view has held still for 400 ms, alone, without the coarse insurance
copy the first load starts with; POV always wants the best the GPU holds, since its lens is on the
ground. Save-Data, or a connection the browser rates 3G or slower, keeps the coarse rung throughout,
and the note under the surface choices in the Layers panel says so. `npm run globe` checks each of
those against a rung it works out itself from the canvas and the camera.

### More room for the globe

*Full screen*, beside *Layers* in the globe's controls (CHANGES-FROM-LEGACY.md, L78), shows the globe's
view over the whole screen, with its controls, its clock and the close-up's card, and the timeline bar
along its foot (L85), which the chevron at its end folds away and brings back; Escape or *Exit full
screen* brings it back. It is offered where the browser can show part of a page full screen (an
iPhone's Safari cannot), as its icon alone on a phone, and not on the smallest phones, under 375 px,
whose strip of controls along the globe's foot has no room for it (the globe is the screen's width
there already). On a wide screen, where the answer panel is a column beside the stage, the arrow at
the stage's top right folds the panel away so the globe takes the width, and brings it back; nothing
is stored, so the panel is there again on the next visit.

The globe opens plain (L80): the Earth, the spacecraft and its orbit, with no trail, no catalogue
dots, no footprint and no pin on your place. Each is one press away in *Layers*, which also holds the
trail's length (Off, 30 m, 1 orbit, 6 h, 24 h); nothing is stored, so each visit opens plain again.

*Layers → Observer pin & circle* (L79) switches off the pink pin standing on your chosen place and the
dashed 5° access circle round it, when they are in the way of what you are looking at; on, they are as
they always were. *Layers → Country borders* (L114), off as the page opens, draws the land borders between countries on the globe, over whichever surface it wears and under the track and the dots: a pale line with a dark edge, so it reads over snow, cloud and night, dashed where Natural Earth calls the border disputed or not settled, and the note under the switch says so. They are Natural Earth's of May 2022 (see [*Data provenance*](data-provenance.md#data-provenance)), whose stated policy is to draw who controls the ground, not what any one government claims; what has moved since, or what it does not draw, is not on the page either. On *Coastlines* they are its 1:110m lines, which end on the coast drawn there; on the photographs its 1:10m ones, which follow the rivers. The code (`borders-chunk`, `borders3d`) and the file for the surface (12.5 or 101 kB gzipped) are fetched the first time the switch is on, and nothing of them before.

The flat map follows the same switches (L86): the trail (Off draws no track, 30 m, 1 orbit and 6 h
draw that much behind the spacecraft and 8 minutes ahead, fading toward the tail, with the passes in
orange; 24 h draws the whole window, as the map always did), the pin and its circle, the footprint, the country borders (named in the key, L114), and
the catalogue as dots in the colouring chosen, the one under your pointer or finger named beside it.
Its own *Layers* under the map (or at its right, L113) holds those switches, so you can set them without going to the globe,
and *Full screen* beside it shows the map, its controls and its key over the whole screen, with the
timeline bar along the foot and the clock over the map. Since the page opens plain, the map opens with
the spacecraft and the day and night alone. The map is a chunk of its own, fetched the first time its
tab is shown.

### Colouring the catalogue

*Layers → Catalogue* has four choices under the switch (CHANGES-FROM-LEGACY.md, L76). *One colour*,
the default, is the old page's: every dot in the track's cyan, dimmed. The other three give each
dot the colour of its class, the key's "Other satellites" becomes the classes, each in the
colour its dots rest in, and under the pointer a dot's name is followed by its class, so no dot is
known by its colour alone.

- *By orbit* is read from each object's own elements, the first rule that fits: HEO, an
  eccentricity of 0.25 or more; GEO, a period within 1.5 % of a sidereal day and under 15° of
  inclination, or IGSO if inclined more; LEO, an apogee under 2,000 km, or SSO, a low orbit whose
  plane J2 turns with the mean Sun (0.9856° a day, give or take 0.1°); MEO, higher with a shorter
  period than GEO's; beyond GEO, a longer one. Of the 2,158: 17 HEO, 547 GEO, 23 IGSO, 367 LEO,
  1,183 SSO, 18 MEO and 3 beyond GEO.
- *By type* is SATCAT's object type: 2,132 payloads, 6 rocket bodies, 6 pieces of debris and one
  unknown. The 13 objects SatNOGS numbers itself, of which SATCAT has no record, are unknown too.
- *By purpose* is what CelesTrak's element-set lists say: communications, navigation, Earth
  observation and weather, science, crewed stations, military, amateur and education. CelesTrak
  files objects by list, not by purpose, and an object on several lists takes the first of them in
  a fixed order, which the note under the choice gives. Half the catalogue, 1,091 objects, is on no
  list (most of them working, and launched since 2020); they are "other or unknown", a dark grey the
  classes stand out against.

Choosing a colouring fetches a chunk of its own (`catcolour`, `src/components/stage/catcolour.ts`,
with `src/lib/catalogue/classify.ts`); *By type* and *By purpose* also fetch CelesTrak's table
(`satcat`; see [*Data provenance*](data-provenance.md#data-provenance)). Each class keeps the old dims. The colours are picked so that
the dots, as they rest, are well apart in OKLab to normal sight and under simulated protanopia and
deuteranopia (`tests/lib/classify.test.ts` holds the figures), and the old cyan is kept for the
classes most dots are in (SSO, payloads, Earth observation), so a colouring changes as few dots as
it can. The selected spacecraft's dot stays orange. The choice is remembered in `gt.catcolour`,
written only when a colouring is chosen and removed again by *One colour*. *One colour* puts every
dot back to the value the old page drew it in; `verify-catcolour` holds that to the bit, and the
ab3d gate, which never chooses a colouring, sees none of it.

### Several spacecraft at once

The globe and the map can draw up to eight catalogue spacecraft with the one on screen
(CHANGES-FROM-LEGACY.md, L104). The one on screen is still the only one the page analyses: the
passes, the readouts, the report and the Doppler panel are its own. The others are drawn.

*Show other spacecraft with it…*, the search's last button, opens a dialog: the list, each with its
colour, name and number, *On screen* to analyse that one instead (the one that was on screen takes
its place in the list, and its colour), × to take it off, and a search of the catalogue (the
picker's own ranking, its first 40) with a box to tick for each, up to eight. On the globe each is a
dot and a ring in its colour, the ring in the in-view orange while it is 5° or more above the
observer's horizon, its orbit over one period about the instant shown, and its name, which a press
puts on screen. On the map each has its track on the trail the Layers panel chose, thinner than the
one on screen's and under it, a marker in its colour (ringed orange while it is above the mask) with
its name, and a row in the map's key; the map's picture names them for a screen reader. An orbit of
your own can be on screen with them.

The list is the address's `also=`, one word a NORAD number in the order they were added
(`?sat=25544&also=48274&also=20580`; a list with commas is read too), so a link opens on the same
set; nothing is stored. Each is flown on its newest element set, asked for as it is added or as a
link opens, as the one on screen is (the cache API, then CelesTrak's OMM, then its lines, one
request at a time), and checked again every ten minutes; under `?tle=embedded` none is asked for.
An embed draws them too (its names are not pressable there), and the builder lists them under
*Other spacecraft*, each kept or left out, its swatch the colour the embed draws it in.

None of it is in the entry but the button: the store, the dialog and the globe's part are one chunk
(`also-chunk`, `src/components/stage/also-chunk.ts`), fetched at the button's first press, as a
page opens on `also=`, by the map when the list changes, and by the embed; the globe's overlay
(`src/scene/also3d.ts`) is a chunk it fetches when there is one to draw, and `orbit3d.ts` calls it
once a frame through the one hook it has for it (`setOverlay`, a `CHANGED (L104)` line).

### The realistic globe

*Layers → Globe surface → Realistic: clouds & atmosphere* (CHANGES-FROM-LEGACY.md, L71, L74 and
L75) draws the Earth the way the owner's Blender renders draw it. It is the surface the page opens
with, first in the list (L98; it was off unless chosen, and the page opened on *Blue Marble & city
lights*, the old page's default, until then), and a surface chosen in the list is remembered as
before (`gt.surface`). The list is *Realistic*, *Coastlines*, *Blue Marble & city lights* and
*Yesterday's clouds*: the plain *Blue Marble* is no longer offered, and a saved or linked
`surface=marble` opens *Blue Marble & city lights*, the same map with the lights after dark (the
scene still draws the plain one, for the suites that compare with the old page). It has a chunk of
its own (`realism`, `src/scene/realism.ts`) and its maps, which no other surface asks for:

- the ground: NASA's Blue Marble Next Generation for August 2004 (`bmng-2048.jpg`, `-4096` and
  `-8192`), the month NASA's tile service serves, so the sharper tiles below match it in colour
  (the other surfaces keep the 2002 Blue Marble, so their pixels do not move);
- a cloud shell 11.5 km up, NASA's Blue Marble cloud composite (`clouds-2048.jpg`, NASA's own file,
  `-8192` from NASA's larger one, `clouds-4096.webp` shrunk from `clouds-16384.jpg`, L108, 2.4 km a
  pixel, from NASA's full-resolution halves, L87, which close up comes as tiles, L109, on phones too), thinned over Thailand so the page's own country
  shows clearly (L84; the credit says so), lit by the Sun as far as a deck that high sees it (3.4° past
  the ground's terminator, L87) and fading out past that, so no dark cloud stands on the night
  limb, red at sunset, thicker toward
  the limb as a slanting look through it is, whiter where it is thicker and shaded by its own slopes (the map read as the deck's height, L108), its edges broken by noise, finer than the map holds, only where a pixel is small
  enough to show it, and casting its shadows a little way towards the Sun, and from low orbit on lower cloud too (L112);
- the air: single-scattered sunlight, Rayleigh and aerosol, in an exponential atmosphere, along
  each ray that misses the planet, with the Earth's shadow falling on the air, and the soft blue
  glow the owner's compositor laid outside the limb; over the ground, the haze between it and the
  eye;
- the Sun's glint off open water, from NASA's map of the open sea (`ocean-8192.png`);
- the relief of the land, GEBCO's heights (`relief-8192.jpg`), tilting the normal the sunlight sees;
- the Black Marble 2016's city lights (`blackmarble-8192.jpg`), fading in through twilight;
- the sky beyond, below, on black, and AgX, the owner's view transform, over all of it: from low orbit (the close-up, POV, Onboard; none of it from half an Earth radius up) at three times the exposure and with more contrast, the haze looking down up to 40 % thinner, the ground's tiles sharpened and the spacecraft brighter to match (`nearness` in `src/scene/look-glsl.ts`, L112).

Every map comes at the size the view needs (L98; until then the look's own came at the GPU's
widest): the narrowest whose width, a quarter to spare, puts a texel under a pixel at the nearest
ground, a sharper one once the view has stood still for 400 ms, never a coarser one. The opening
view takes the 4096 clouds (a WebP of 0.93 MB, near the 2048 JPEG's 0.83; the 2048 is for a slow connection, L108) and the ground's own 2048 city lights, the Black Marble waiting until the view needs more than a 2048 of the night (L101); POV, the close-up and Onboard take the widest, and the clouds' tiles (`public/clouds/`, 4,000 of 512 pixels at 2 and at 1 km a pixel, 43 MB of which a view asks for some 64, `scripts/bake/bake-cloud-tiles.py`) come over them for the part of the Earth in view, on the ground's own grid, by the same window (*Closer than the map*, below), from the page's own origin and never on a slow connection (L109). The first screen so weighs 2,848.2 kB from the page's own origin, 339.5 kB of it JavaScript (6,066 kB before L101), and `npm run visitor` holds it to 5 % over the 2,733.5 kB and 336.0 kB it was measured at, the entry to its 92 KB budget. They
are no wider than 4096 on a phone or a tablet, whose memory the full set would crowd, and the
narrowest on a slow connection or with Save-Data. The relief and the sharp sea, which come only at
8192, wait until the view needs more than a 4096 gives, and are left out on both; until then the
coastlines stand in for the sea. Optical depth is never marched: it is Chapman's grazing-incidence
function in Schüler's form (`src/scene/look-glsl.ts`), which the close-up's lighting shares
(`src/lib/models/sunlight.ts`).

**Where the device may not afford it (L98).** The page does not switch surfaces for the reader.
Where the device does not look able to draw the realistic surface well, a note under the globe's
controls (`src/components/stage/RealNote.svelte`, a chunk of its own, its words in
`src/lib/text/realnote.ts`) says why and offers *Blue Marble & city lights* in one press, beside
*Keep Realistic*; either answer puts the note away for good (`gt.realnote`). The test
(`src/scene/afford.ts`) has two parts, and the first that fails is the one the note names:

- at once, as the scene is built, from what the browser reports: no WebGL 2; a largest texture
  under 8192 px (the look's maps are 8192 wide on a desktop); under 4 GB of memory
  (`navigator.deviceMemory`, where the browser gives it); or a software renderer (SwiftShader,
  llvmpipe, Microsoft's Basic Render Driver: no graphics chip at all);
- measured, once the look is on: four seconds after it is put on, the page draws every frame for
  two seconds and times the interval between them; under 20 frames a second at the median fails
  (the median, so the one long frame a large map's upload takes does not count). A run that saw
  fewer than three frames (the globe hidden, covered by the AR view, or the tab in the background)
  proves nothing and is tried again, up to five times; it runs once a visit.

The suites arm the answer before the page loads (`window.__GT_FAULT__ = { afford: ... }`), and the
test surface still opens on *Blue Marble & city lights* for the suites that compare with the old
page, unless a suite asks for the page's own defaults (`window.__GT_DEFAULTS__`).

**Closer than the map (L74).** The sharpest map is 4.9 km a texel, and the closest views want half
a kilometre. One larger map cannot give it: 16384 is the most most GPUs take, and that would still
be 2.4 km. So close up, whenever a pixel at the middle of the view covers less than four fifths of a
texel of the map (about 3.9 km), the page asks NASA GIBS for the same Blue Marble at 500 m (`BlueMarble_NextGeneration`,
tile levels 5 to 7, about 2, 1 and 0.5 km a pixel) for the ground under the middle of the view, and
only there (`src/scene/realism-detail.ts`): a window of 8 × 8 tiles (4 × 4 with a coarse pointer)
in one texture, addressed round, so a window that moves fetches only the tiles it gains, six at a
time, nearest the middle first. The Earth's shader takes a tile where one has arrived and feathers
it into the map toward the window's edge. Nothing is asked at the opening range, nor on a slow
connection or with Save-Data ([*Data and privacy*](../README.md#data-and-privacy) lists the request).

**The horizon (L74).** The Earth is a polygon of 160 × 96 facets whose middles lie up to 2 km
inside the true sphere, and the air's shader left every ray that meets the true sphere to the
Earth's, so close up a dashed dark line ran along the limb where neither drew. The Earth and the
cloud shell are now drawn a little inflated (0.04 %) and cut to the true sphere in their shaders,
from each ray's closest approach to the centre and its change across a pixel, which the multisample
buffer turns into a smooth edge (`alphaToCoverage`; a hard one without multisampling), and the air
clamps its ray to the limb instead of dropping it. Both limbs are the true circle, with nothing
missing between them. The compositor's glow fades out once the air's own height spans a few pixels,
where it was a stripe beside the air the page draws itself.

**The sky (L75).** While the realistic surface is on, the sky behind the Earth is drawn too
(`src/scene/realsky.ts`), and the sky layers' own flat Sun and Moon discs and star points step
aside. The planets, the constellation figures and every name stay, and go with the sky to the
camera, the Moon's name under the Moon drawn, which from an orbit stands degrees from where the
Earth's centre sees it:

- the Milky Way: NASA's Scientific Visualization Studio's starless map of the sky (Deep Star Maps
  2020: the light of the Gaia DR2 stars too faint to draw one by one), baked by
  `scripts/bake/bake-milkyway.py` to `src/assets/sky/milkyway-4096.jpg` and a 2048 (the 2048 first; the 4096, five times its weight, once the view needs more than a 4096 of the ground, with the relief: POV, the close-up, Onboard, a camera brought close, L101; never on a phone or a slow
  connection), in linear light; under a narrow lens, where one of its texels would span more than 3 CSS pixels (the Onboard camera's 17 degrees: about 10), it is read from a coarser level and dimmed, so its grain of stars too faint to draw is not blown up into grey blotches (L99);
- the stars: the page's own catalogue (HYG, to magnitude 5.5, 2,865 stars), each a soft point whose
  brightness and size follow its magnitude and whose colour follows its B−V as a black body's; and under a narrow lens, as the Milky Way is softened, the HYG database's 38,617 fainter stars to magnitude 8.0 (`src/assets/sky/stars-faint.bin`, 232 KB, baked by `scripts/bake/bake-stars.py` from HYG v4.4 and fetched the first time a lens is that narrow), the faintest drawn deepening from 5.5 at 3 pixels a texel of the Milky Way's map to 8.0 at 8, each dimmer than the page's own (L100);
- the Sun: its disc and its glare (a wide bloom, six diffraction spikes with six fainter between, a
  faint ghost ring), in the colour and the share of the Sun that reach the camera, so the Earth's
  limb puts it out and the air reddens it on the way;
- the Moon: NASA's Lunar Reconnaissance Orbiter's colour map (the CGI Moon Kit, baked by
  `scripts/bake/bake-moon.py` to `moon-2048.jpg`; the 1024 first, the 2048 once a narrow lens makes the
  disc some 400 px wide, never on a phone, L98) on a sphere lit by the Sun with the
  regolith's Lommel–Seeliger law, in its true direction, size and phase as seen from the camera,
  with its face turned and librating as the ephemeris says, and dark in the Earth's shadow.

The stars and the Milky Way are in J2000, turned to the date by the precession the sky layers use;
the sky is placed at the camera, so it has no parallax. They fade when something bright is in the
view (L83), as they do for a camera or an eye in orbit: with the Sun in the view only the brightest
few are left, faintly; over the sunlit Earth they dim as far as it fills the view; in sunlight they
are never more than half there, and in the close-up, with the sunlit spacecraft in the middle of the
view, a sixth; in the Earth's shadow they are all there. The change eases in over about a second. The Moon is the Moon pages' own
(`src/lib/core/moon.ts`): its place comes from `lunar.js`'s (now in `verification/reference/`) truncated ELP-2000/82B, good
to about 11 arcseconds and 30 km against JPL's DE441, and which way it faces from
`public/core/body.js`'s IAU/NAIF rotation, with its 13-term libration series. Those two files are
frozen for the Moon pages, so the console carries a verbatim copy, and
`tests/lib/moon-equivalence.test.ts` runs the classic files beside it at 485 instants from 1990 to
2050 and demands the same bits. The IAU axes are given in J2000 and are precessed to the date,
without which the libration would be wrong by the precession itself, 0.36° in 2026.
`tests/lib/moon.test.ts` holds it to Meeus's worked examples (the place, 47.a; the lit share and the
bright limb, 48.a; the librations and the axis, 53.a and 53.b), to published instants of new and
full Moon, and to four total eclipses.

Leaving the surface puts back everything it changed; `verify-realism` holds that, and the ab3d gate
never sees any of it. The maps are made by `scripts/bake/bake-bmng.py`, `bake-clouds.py`, `bake-clouds-full.py`, `bake-clouds-4096.py`, `bake-cloud-tiles.py` (the first and the last of these three on `cloud_halves.py`, which joins NASA's halves),
`bake-realism.py`, `bake-milkyway.py` and `bake-moon.py` from NASA's own files, which stay outside
the repository (see [*Data provenance*](data-provenance.md#data-provenance)).

### The close-up

*Close-up*, before POV in the camera row (L72), puts the camera a few metres from the spacecraft and
draws its 3D model, the way it flies: along its track, its top away from the Earth (the
local-vertical, local-horizontal frame). Drag to orbit round it, scroll or pinch to come closer or
go further, *Reset view* to start again. The globe behind it is the globe from where the spacecraft
is (POV's camera); the model is a second pass of its own, in metres, with the real Sun (red, then
gone, as the spacecraft passes into the Earth's shadow, when the card says so), the Earth's light
from the day side it can see (out over the night side, so dark in the shadow), and soft shadows. *Realistic Earth* on the card is the realistic surface above, one tick
away. The card names the model's source with the credit it asks for. The models:

| Spacecraft | Model | Size |
|---|---|---|
| KNACKSAT-2 (67683) | built for this page from the team's photographs and specifications: 3U, large cells in a column on each side (six on three sides, four on the marked side), all the same way round as the close-up photographs show them: black under their cover glass, with faint fingers along the length, a thin light edge and the two corners of the forward end cut off; at each cell's after end three silver tabs joined by a zigzag wire over a matte gold interconnect bar, and one tab at its forward end; silver screws in gold rims in the cut corners; on the marked side the camera (a lens down a round opening), two windows, the name and the marks of the team and its partners, taken from a photograph of the flight model (NBSPACE's from its own artwork) and every mark white as it is on the satellite; at each end a flat black plate between the rails, which run black to the end, with silver screws beside them, over NBSPACE's deployable antenna module, whose flat tape-measure elements are coiled inside it and deploy from slots in its edge, under gold Kapton: the VHF dipole up and down and the UHF dipole left and right at the forward end, the LoRa dipole at the after end; it turns slowly about its long axis, as it does | 6,486 triangles, 0.6 MB |
| ISS (25544, 49044, 36086) | NASA/JSC IGOAL, NASA 3D Resources, simplified for this page (NASA does not endorse this page) | 75,000 triangles, 6.8 MB |
| Tiangong (48274, 53239, 54216) | "tianGong" by w29572227, CC BY 4.0, once its file is baked (`scripts/models/tiangong.py`) | |

Each is a file of its own, fetched only for its close-up. They are made by the Blender scripts in
`scripts/models/` (run headless; each writes a preview to look at). KNACKSAT-2's marked plate wears
an image of the real one, `scripts/models/knacksat2-plate.png`, which `scripts/models/plate-from-photo.py`
took from the owner's photograph of the flight model (the photograph is not in the repository). It
maps the plate's four corners in the photograph back to a rectangle, sets the levels, paints out what
the model draws for itself (the camera's gold cover, which is off in flight, the screw pads, and the
edges of the tabs), draws NBSPACE's mark from its own artwork where the photograph shows it soft
(`--logo`, with `logo-nb-white.webp` from nbspace.co.th, not in the repository either), and with
`--white` makes every mark white, as it is on the satellite, whatever colour the photograph's light
gave it. The flight model was photographed a little from one side, so
the plate's top and bottom edges slope in the photograph (4° and 5°, the slope of the gold tabs above
it and of its lettering): the corners follow them, or the print comes out turned on the plate. The
commands, with the corners read off the photograph:

```
blender --background --factory-startup --python scripts/models/plate-from-photo.py -- <flight-model photo> scripts/models/knacksat2-plate.png --corners 331,511,593,530,594,934,332,911 --size 81.4,120 --white --blank -41,58.5,41,61 --blank -41,-61,41,-55.6 --blank -41,61,-39.9,-61 --blank 39.9,61,41,-61 --blank -34.9,32.4,6.1,26.5 --blank -34.9,26.5,2.5,18.5 --blank -34.9,18.5,6.1,10 --blank -34.9,10,2.3,1.5 --blank -34.9,1.5,6.1,-5.2 --ungold 2.0,26.5,6.2,18.5 --ungold 1.8,10,6.2,1.5 --dot -37.2,41.0,4.4 --dot -36.9,4.9,4.4 --dot 37.3,40.5,4.4 --dot 37.3,4.6,4.4 --logo <NBSPACE logo> -12.3,-49.0,14.4,-53.3
blender --background --factory-startup --python scripts/models/knacksat2.py -- src/assets/models/knacksat2.glb preview.png --plaque scripts/models/knacksat2-plate.png
```

Both come out the same each time, the image to the pixel and the model to the byte (the lens's faces,
which Blender's sphere hands back in an order of its own, are sorted). Each end is as deployed
CubeSats are photographed: a flat black plate between the four rails, notched round them and 1.5 mm
inside their ends, which run black right to the end, with a silver screw beside each rail; over it
NBSPACE's deployable antenna module, which its products page shows, whose elements are flat
tape-measure strips, 6 mm wide, coiled inside it. Each deploys out of the satellite through a slot
in the module's edge near a corner, in the band of frame between the side panels and the end plate,
under a strip of gold Kapton where it was tied down for launch, and runs straight out past the
rails, turning the same way round; nothing of the antennas is on the plate.
At the forward end, the end the marked plate's camera is nearer, the VHF tapes go up and down and the
UHF tapes left and right (seen from ahead, the side away from the Earth up); at the after end the
LoRa tapes go left and right the same way.

### How it flies

*How it flies…* on the close-up's card (L77) opens a small panel that changes how the model flies,
for that model only, in this browser:

- **Where it points:** *Along the track*, with the face you choose leading; *Toward the Sun*, which
  holds that face on the Sun and turns the model smoothly round an orbit; or *Fixed among the
  stars*, which holds the model as it was among the stars when you chose it (or, after a reload or
  another model, when it is next put up: the hold itself is not kept), the way a spacecraft
  left to itself stays while the Earth turns past it.
- **Yaw, pitch and roll from there:** yaw + turns the front to the right, pitch + raises it, roll +
  lowers the right side.

The spin is on the card itself, under **Spin rates**, which shows and hides it (it stays as you left
it while the page is open): a slider and a number for each of the model's own three axes, X side to
side, Y top to bottom, Z front to back, up to 90 degrees a second either way, + anticlockwise seen
from the axis's tip. Rates about more than one axis turn the model about their direction at their
length (3 about X and 4 about Y is 5 degrees a second about (0.6, 0.8, 0)), as rates held steady
about a body's own axes do; the card says how long a turn takes and which way. *Its own spin* puts
back the model's own (KNACKSAT-2's 2 degrees a second about Z, none for the others), and *Stop* holds
it still. *Reset orientation*, beside it, puts the model straight again at that instant (along the
track, its front leading, no yaw, pitch or roll), with the turns it had made let go and its spin
rates as they are, so it turns on from straight. *Hide*, at the top of the card, folds the card to
its title bar (the spacecraft's name and *Show*) so the view behind it is clear, and *Show* opens it again; both stay as you left them
while the page is open.

The spin keeps time with the page's clock: it stands still while the clock is paused and runs fast
when the clock does. A new rate, about any axis, leaves the model where it is at that instant and turns it
on from there; a new pointing or face moves it at once to where it was sent. Until you change anything,
the close-up draws what it always drew: KNACKSAT-2 turning slowly about its long axis, the stations
along their track, and your own models the way you turned them. The card says when a model flies as
you set it rather than as the page does, and *Reset to its own* puts it back exactly. A setting is
kept per model in `gt.attitude`, and only once you change something; a model of your own takes its
setting with it when it is removed or replaced. A private window, or the snapshot under
`?tle=embedded`, keeps the setting for the visit only, and says so.

### The onboard camera

*Onboard*, between Close-up and POV in the camera row (L89), looks through the spacecraft's own camera:
from where it sits on the model, the way it points, with its lens, and turning as the spacecraft
turns, so the view is whatever the close-up's model faces as it flies (its spin, or what you set in
*How it flies*). KNACKSAT-2's is the lens in the round opening on its marked side, with a 17-degree
field across the picture's width; as the satellite turns slowly about its long axis, the view sweeps
from the black sky to the Earth's limb, the ground under it and round again, 2 degrees a second. A
spacecraft with no camera of its own looks straight down from its middle through the same lens.
Dragging, the wheel and a pinch do nothing here, since the camera is fixed to the craft, and the
marker, the orbit, the line of sight and the key are not drawn; the clock's FOV line reads the
camera's lens (at an instant the propagator refuses there is no spacecraft to be on, and the free
camera stands in with no FOV line, as for POV). It flies the model the close-up would show: your
own, if you have kept one for that spacecraft (with no spin, as the close-up flies it), and as you
set it in *How it flies*. Fixed among the stars, the spacecraft is held where the camera first looked
from it, and the close-up opened next holds it there too; set any other way, even in another tab,
the hold goes, and fixed among the stars again it is held where it is then. The camera's aim comes
with the close-up's code, fetched at the first press of either button; until it is in, the view
looks straight down from the spacecraft through the ordinary 42-degree lens, with no FOV line.

### Your own model

For any spacecraft, *Your model…* on the close-up's card takes a .glb, or a .gltf that carries its
data inside it (L73). The file is checked before anything is built from it
(`src/lib/models/validate.ts`): its size (50 MB at most), its header, its description, any
extension it needs that the page cannot read without a decoder (Draco, meshopt, Basis), every
buffer and image (all must be inside the file: a model that points at the web is refused, and
nothing it names is ever fetched), and its size in triangles. It is shown at once with its size, so a
file in millimetres shows itself up, and the units and the two axes turn it until it looks right.
*Keep this model* files it in this browser only, in IndexedDB; it is never sent anywhere. It wins over
the page's model for that spacecraft, *Remove my model* gives that back, and *Forget what this page
stored* takes it with everything else. A private window, or the snapshot under `?tle=embedded`, keeps
it for the visit only, and says so.

### Finding your way round the page

The console fills the first screen. From 1100 px wide the header is one row, 76 px high, and the
console takes what is left of the screen: the stage on the left, the answer rail beside it in a
column 360 px wide, and the transport docked under both. The globe fills the stage down to the transport (in a stage much taller than wide it stops where the Earth's sides would be cut off), and the flat map, which is 2:1, is the largest that its controls, key and readouts leave room for; where the stage is about twice as wide as tall they stand beside it (L113). On the old page too the console filled the
first screen, and at 1440×900 nothing on it said that the analysis the assignment asks for (the
elements, the ground-track map, the pass table) was underneath. The one pointer was a link at the
foot of the rail, which scrolls on its own, about 1000 px out of view, and the two Moon pages were
linked beside it. The old header was given a line of links to each section below and to both Moon
pages. At that size the header grew by 6 px, and with the transport's tick labels at 11 px the
globe was 8 px shorter than it had been. Between 901 and about 1030 px wide the links wrapped to two
lines under the ids, which had already wrapped under the name, and the globe gave up about 50 px
there.

The rebuilt page says it where the eye already is. The stage's row of tabs carries a **Report ↓**
link at its right, and the report opens with a sticky line of links to each section (Elements,
Ground track, Passes, Decay, Method, Terms), with the lunar track console and the mission planner
(once the Earth–Moon page) at its right end and again in the footer. Two skip links come before everything else, "Skip to the page" and "Skip to the written
analysis", and a link into the report lands 56 px under the top of the screen, to make room for
the sticky line.

The old page's layers panel ran out of room between 901 and about 1030 px wide too. It was open
all the time, 327 px tall from 92 px down, so it wanted a globe 431 px tall, and between those
widths or in a short window it did not get one. Its last switches, the orbital elements and the
constellations, ran under the transport bar, and the viewport clipped them there, out of the
pointer's reach. The old panel was then made to stop 12 px above the globe's lower edge and scroll
in what that left. Layers is now a button on the globe, under the camera and trail rows, closed to
begin with, and the panel it opens is 260 px wide and scrolls within 60 % of the window's height,
420 px at most. It opens upward where it would not fit below and there is more room above, and
hangs from its other edge where it would run off the side of the screen.

Below 1100 px the console is one column, in reading order (the stage, the transport, the answer),
and the answer rail changes shape with the width: a panel under the stage that folds away behind
its headline from 720 px, and under 720 px a sheet along the foot of the screen whose peek is the
headline and the countdown, for which the page leaves 72 px at its end. On the old page, below
900 px the console stacked, and on a 390×844 phone three things were wrong with it:

- **The layers panel** hung open over half the globe, the clock and the trail row, and nothing
  closed it. The old page then folded it behind a Layers button, closed to begin with, which
  reported its state in `aria-expanded` and closed on Escape. Opened, it stopped short of the trail
  and camera rows and scrolled within the height that left. It folded the same way on any screen
  500 px tall or less: the largest phones held sideways are 915 and 932 px wide and got the desktop
  console, where the open panel covered a 231 px globe and could not be put away. Otherwise, above
  900 px, it was the open panel it always was. The rebuilt page folds it at every size, the desktop
  included: the button reports its state in `aria-expanded`, and the panel closes on Escape, which
  returns the focus to the button, and on a press outside it.
- **The transport bar** was sticky at the foot of the screen, where it wrapped to four rows, 193
  px, so the camera and trail buttons along the globe's lower edge were under it: a tap on Free
  landed on the transport. The window bar had no place in the stacking order, so it sat between the
  header and the globe and pushed the globe down into it. The old page then had it follow the
  transport, as on a desktop. Its header and transport stayed sticky only where they fit round the
  globe, from 641 to 900 px wide on a screen taller than 700 px. Everywhere narrower or shorter
  they were ordinary bars, one either side of the globe. Held sideways, the phone's sticky header
  used to cover the Layers button and the clock whenever the camera row was in view. Where it was
  sticky, it was sticky inside the console and scrolled away with it, so a jump from its links
  landed 16 px from the top of the screen with nothing to make room for. The rebuilt page's header
  and transport are ordinary bars at every size, the header above the console and the transport
  under the globe, and the bar that sticks is the report's line of links (the planner's Add bar
  sticks above 900 px, and from 1100 px the sky plot beside the pass table sticks within its
  section). The window's controls are not a bar of their own but a Window button in the transport,
  which opens a popover. Under 820 px the transport is three rows: play, the rate and the Window
  button; the scrubber across the width; the two clocks on a line of their own, which wraps onto two
  lines on a 360 px phone rather than make the page wider than the screen.
- **The captions** over the button rows were all hidden below 900 px. That left three rows of
  "6 h" and "24 h", for trail length, window step and window length, with nothing to say which was
  which. The old page kept them from then on, and on a phone put the camera and trail captions above
  their rows. In the rebuilt page the window's start, its steps and its length are in the Window
  popover, under the headings "Window opens" and "Span". The camera's caption is drawn from 720 px
  up (the trail's went into the Layers panel with the trail, L80), but not from 901 to 1124 px wide
  with the planner's drawer open, where there is no room for it; there the observer's button holds at
  most 6em of its name, up to 1000 px the camera buttons draw in their sides, and up to 1024 px,
  since the sixth camera (L89), the controls sit under the clock, where in a window up to 800 px tall
  the globe's key keeps only the rows of the layer that asked for it (on a touch screen up to 640 px
  it is not shown while the elements are); elsewhere the observer's button holds at most 9em, and
  below 760 px 7em, as on a phone; the widths count a classic scrollbar, which a media query
  includes. The close-up's card stops below the controls wherever it reaches across under them, so
  it never covers a camera button. The caption is left out on a screen 520 px tall or less, and on a
  phone, where the controls are a strip along the foot of the globe, the camera row across its width
  and Full screen and Layers under it; each camera button is as wide as its name, a finger's 44 px at
  least, and the observer's name gives way first. Without a caption the buttons name themselves:
  Free, Satellite, Bangkok, Close-up, Onboard, POV.

No text on the page is smaller than 11 px. What is set in HTML comes from a type scale whose floor
is 12 px; the labels drawn into the sky plot, the map and the decay chart, and the AR view's
readout, go down to 11. The old page's went down to 9 px, the layers panel's heading. Twenty
labels were 9.5 px, and the local time of every pass in the rail was 10 px, though it is the figure
a reader most wants. The degree sign on the element cards now sits on its number rather than a
space away.

The page's vocabulary is spelled out in a **Terms** section at the foot of the page: AOS and LOS,
Z, NORAD and COSPAR IDs, TEME, B* in 1/ER, standard magnitude, penumbra, POV, FOV and GSD, AR,
heading and declination, the entry interface, and the brief's Earth Resources group. It has a
search box; an entry that does not match is hidden, not removed, so a link to any of them still
lands. The abbreviations in the header, over the globe, in the rail, in the sky plot and in the
pass table carry their expansion as a tooltip, and the notes that lean on a term, the re-entry
warning and the Professor's notes, link to its entry.

Under it, the footer's last line is the page's credits: *Ground Track Console 1.0.0 ·
github.com/ColaBear101/SattrackSlop · Data: SatNOGS DB (element sets, transmitters, alternative
names), CC BY-SA 4.0*, with links to the repository, to SatNOGS DB and to the data's licence. It
names no licence for the page's code: that is MIT, and the repository's `LICENSE` file and
`package.json` say so (see [*Licences*](../README.md#licences)).
The version is the one in `package.json`, which the build writes in (`__APP_VERSION__`, defined in
`vite.config.ts`), so the line changes when that does and is never edited by hand. The links are
only links: the page asks nothing of those hosts. Why the data has a licence of its own is under
[*The frequency is the one thing that cannot be derived*](doppler-and-radio.md#the-frequency-is-the-one-thing-that-cannot-be-derived), [*Other names, from the same database*](doppler-and-radio.md#other-names-from-the-same-database) and
[*Uplinks and transponders, from the same table*](doppler-and-radio.md#uplinks-and-transponders-from-the-same-table) (whose file the line's "transmitters" covers).
The old page said none of this.

Under the credits is a button, **Forget what this page stored**. Everything the page keeps is in
the browser's `localStorage` (nothing is in session storage, a cookie or a service worker) but the
3D models a reader gives the close-up, which are files and live in IndexedDB, in the database
`gt-models`, written by `src/state/models.svelte.ts` alone (their list, `gt.models`, is in
`localStorage` with the rest, said as "2 3D models you added", and the second press deletes the
database too, CHANGES-FROM-LEGACY.md L73). The keys are under four namespaces: the old page's `obs-site` and `obs-recent` (the saved site and the
last six places); `gt.*`, the page's own (the theme and the tab, `gt.prefs`; the globe's surface,
`gt.surface`; your own orbits, `gt.custom`, and `gt.custom.bak`, a record this version could not
read; the AR view's lens, aim, radar and sky layers, `gt.arlens`, `gt.araim`, `gt.arradar` and
`gt.arsky`; the bright satellites' element sets, `gt.arsats`, counted as one of the cached element
sets; the pass list's
filter, `gt.passfilter`; the spacecraft you watch, `gt.watch`, said as "3 watched spacecraft"; the
transponder offsets you set, `gt.xpdr`, said among "your display choices", which is not quite what
they are, but a word of their own would weigh on the report's chunk; the spacecraft you compare
decay with, `gt.decaycmp`, how you colour the catalogue, `gt.catcolour`,
and how you fly the close-up's models, `gt.attitude`, each counted among the display choices); and
two caches, an object's element set (`tle:<n>`) and its history of element sets (`hist:<n>`). A
cached copy is used for three hours or twelve, and an old one stays until that object's is fetched
again or it is forgotten here (a history past its twelve hours is also taken out when the decay
comparison next asks for one), so the caches are also a list of the objects you looked at.
The first press reads the store, writes nothing, and says what the second will
forget, counted: *Press again to forget these and reload the page: your saved site, 2 recent
places, your display choices, 1 orbit of your own and 3 cached element sets. Your own orbits cannot
be brought back.* The button then reads *Forget and reload*; Escape, the focus leaving it or a
press anywhere else stands it down. Escape is heard wherever the focus is, since Safari and Firefox
on macOS do not focus a button that is clicked. The second press has to be a press of its own: one
that comes within 0.6 s of the first (the second click of a double-click, or a double tap) is
ignored, and so are the repeats of a held Enter, so the first press's words are always on screen
before anything goes. The second press removes every key in those four namespaces,
and no other key the origin holds, and opens the page again, so that nothing held in memory from
what was stored (the site, the orbits, the theme) outlives it. It opens the same address without
`site`, `tab` and the globe's view (`layers`, `trail`, `cam`, `surface`, `colour`): the first is the observer's position, which the page writes into the address
itself, a page opened with the second saves it as a choice at once, and the view is written there from your own choices, a linked surface or colouring being the one just forgotten. With nothing stored the
press says so and arms nothing, and where the browser refuses site data it says there is nothing
to forget. Two limits: a live visit keeps the element set it fetches for the spacecraft on screen,
so the page that opens afterwards keeps one again as soon as it has fetched it (not under
`?tle=embedded`, which fetches nothing); and another tab of the page that is still open keeps what
it holds in memory, and stores it again when something is changed there.
`tests/lib/forget.test.ts` scans the source for every key handed to `getItem`, `setItem` and
`removeItem` and fails on one that `src/lib/forget.ts` does not cover, or on a key it lists that
the code no longer uses; `verify-visitor.js` (group 10) shows that a double-click and a held Enter
only arm the button, and forgets a store holding one key of every kind and one of somebody else's.
The old page had no such button.

`npm run layout` checks all of this on the production build, in light and in dark, at 1440×900 and
1280×720, at 1100 and 1099 px wide (the one-row header's narrowest and the panel's widest), at
1024×650, on a tablet, on a phone held upright and sideways, on the two largest phones held
sideways, 915×412 and 932×430, and on the two smallest, 360×640 and 320×568, and in the states that
change what is on screen: the Layers panel, the picker, the observer's form, the window popover, the
Map tab, the answer rail's three tabs, the pass list's filter open, the planner, and the decay
comparison open and with its search open (on a second page, whose storage alone is seeded). It tests
whether a button or a layer switch is covered with `elementFromPoint` at its centre, with the layers
panel, or any panel that scrolls, scrolled to the control, with the page at its top, with the
stage's foot at the foot of the screen, with the stage's top at the top, at the foot of the page
and with each control brought to the middle of the screen, rather than by reading z-indices. The
reasons for each difference from the old page's layout are in `CHANGES-FROM-LEGACY.md` (L1 to L3,
L5, L17, L21, L26 and L35 are the ones this section describes).
