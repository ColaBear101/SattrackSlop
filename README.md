<div align="center">

# Ground Track Console

**Pick a satellite. See where it is, where it goes, and when it is above your horizon.**

[**Open the console →**](https://sattrackslop.vercel.app)
&nbsp;·&nbsp; [Lunar track console](https://sattrackslop.vercel.app/moon-track.html) *(testing)*
&nbsp;·&nbsp; [Mission planner](https://sattrackslop.vercel.app/mission.html) *(testing)*

<img src="docs/img/console-light.jpg" alt="The console: a globe with the satellite KNACKSAT-2 and its trail, and on the right '19.2 min visible from Bangkok' with the next passes" width="900">

</div>

It started as a coursework assignment: read a Two-Line Element set, report the orbit's elements, plot a day of ground track, and total the time the satellite is above 5° elevation from Bangkok. It grew into a small satellite console. Everything is computed in your browser; there is no account, no analytics or cookies of its own, and nothing to install.

## What you can do

- **Search 2,158 spacecraft** by name (its words in any order), NORAD number, or another name it goes by (AO-7, SO-50, RS-44), and see the answer straight away: how many minutes it is above 5° from your place in the next 24 hours, when the next pass starts, and the passes one by one, the selected one with its sky plot. Star the ones you follow, and they head the list when you open the search.
- **Read the passes by your own day.** They come under each date at your place, with that day's sunrise, sunset and hours of darkness; the passes already flown turn grey, and while the selected pass is flown, its sky plot shows where the spacecraft is on it. *Filter* can keep only the passes that peak high enough, that the naked eye can see, or that rise in the hours you choose.
- **Watch it move.** A 3D globe and a flat map, a clock you can run up to 3,600× or scrub, trails, the footprint on the ground, and a camera that can ride on the satellite or look from your site. *Layers → Catalogue* colours the catalogue's dots by orbit, by type or by purpose, and *Layers → Country borders* draws the borders between countries. *Full screen*, beside Layers, puts the globe over the whole screen, and on a wide screen the arrow at the stage's top right folds the answer panel away so the globe takes the width. *Show other spacecraft with it…*, at the foot of the search, draws up to eight others with it on the globe and the map, each in a colour of its own; press one's name on the globe to analyse it instead.
- **See the real Earth, and the spacecraft itself.** The globe opens on *Realistic: clouds & atmosphere*, which draws it the way a camera in orbit would see it: NASA's Blue Marble, down to half a kilometre when you come close, NASA's clouds and their shadows, a blue scattering sky, red sunsets along the terminator, the Sun's glint off the sea, mountains in relief and the Black Marble's city lights at night, and behind it the Milky Way, the stars in their colours, the Sun's glare and the Moon in its phase. The *Close-up* camera puts you a few metres from the spacecraft, lit by the real Sun (it goes red, then dark, as the spacecraft enters the Earth's shadow), with a 3D model of KNACKSAT-2 or the ISS, flying as it does or as you set it (where it points, and how fast it spins); for any other spacecraft you can give it a model of your own (.glb), which stays in your browser.
- **Set your own place.** Bangkok is the default; search for a town, use your location, type coordinates, or type a Maidenhead grid square such as OK03gs, which the page reads itself and sends nowhere. The form names your site's own square too. Times are shown in UTC and in the observer's local time (exact for a town or your device's location; for typed coordinates or a grid square, the nearest hour of solar time unless you enter an offset).
- **Take it with you.** Download the passes as a spreadsheet (CSV) or add them to your calendar, every pass at once or the selected one alone (on a phone, offered to the share sheet); the address carries the spacecraft, the window length, the place and the tab, so a link opens what you were looking at.
- **Design your own orbit.** *Plan an orbit* lets you type altitude, inclination and the rest, and *the Professor* explains in plain words what that orbit does (sun-synchronous or not, how long it survives, when it sees the Sun). Your orbits stay in your browser.
- **Fly a craft of your own, in testing.** The *Mission planner* is a page of its own that flies a craft the way Kerbal Space Program does, around the Earth and the Moon: start from a catalogue spacecraft, a lunar orbiter or an orbit you drag into shape, give it a mass, propellant and an engine, and see its path and the Δv its tank holds. Plan its burns as KSP's manoeuvre nodes, or drag the orbit you want and let the page find the burns that get there. Trips to the Moon are being added to it.
- **Ask when it will come down.** Where an object's history of element sets supports it, the page estimates the remaining life; for boosted, station-kept or too-little-history objects it refuses, and says why. The search marks *decayed now* the ones the orbit model already has down. *Compare with other spacecraft* sets as many as you like beside it on a chart of its own, seven of them in colour and the rest in grey, each history fetched only when you ask.
- **See it through your phone.** On a phone or tablet (over https), the AR view draws the sky, with the satellite in it, over the camera picture, and a small radar in the corner shows all of the sky with a blue crosshair where the phone points, at the camera or, if you choose, at the phone's top edge. After dark it is a star atlas too (and on a computer, without the camera): named stars, constellations, planets, the Moon, galaxies and clusters, meteor showers and every bright satellite overhead. Tap one to learn what it is, find one by name, run the clock, zoom in on Jupiter's moons, or line the sky up on a star when the compass is out. The *Radar* button opens that radar full screen with no camera at all, and *Snap* saves a picture of what the screen shows. The page sends none of it anywhere: the camera's picture is drawn once, into the picture you save, when you press Snap, and where that file goes (your phone's share sheet, or a download) is your choice.
- **Radio and eyes.** Doppler shift for the satellites that have a published downlink, with the frequency to tune to, to the hertz, now or at the clock's instant (and the one to send on, for an uplink you type in), a calculator for working a linear transponder or an FM repeater (what to send on and where to listen, both legs' Doppler, the passband, the sideband, the tone, your own offset), and a naked-eye verdict for each pass. Under the countdown, the page says whether the spacecraft is in sunlight or in the Earth's shadow, how fast it is approaching or receding, its speed, and the grid square below it.

<p align="center">
  <img src="docs/img/console-dark-map.jpg" alt="Dark theme, flat map: the ISS ground track over a day with Bangkok's visibility circle" width="49%">
  <img src="docs/img/planner.jpg" alt="The orbit planner open beside the globe" width="49%">
</p>
<p align="center">
  <img src="docs/img/phone-dark.jpg" alt="The console on a phone, dark theme" width="24%">
</p>

## Try it

Links open the console already set up:

| Link | Shows |
|---|---|
| [`/?sat=25544`](https://sattrackslop.vercel.app/?sat=25544) | the ISS |
| [`/?sat=25544&span=72&tab=map`](https://sattrackslop.vercel.app/?sat=25544&span=72&tab=map) | the ISS, a three-day window, on the flat map |
| [`/?site=35.6762,139.6503`](https://sattrackslop.vercel.app/?site=35.6762,139.6503) | passes seen from Tokyo |
| [`/?sat=25544&layers=earth,catalogue,pin,footprint&trail=6h&cam=free`](https://sattrackslop.vercel.app/?sat=25544&layers=earth,catalogue,pin,footprint&trail=6h&cam=free) | the ISS on a globe with the catalogue, the observer's pin and circle, the footprint, a six-hour trail and the free camera |
| [`/?tle=embedded`](https://sattrackslop.vercel.app/?tle=embedded) | the *assignment snapshot*: the element sets that ship with the page, each window opening at its set's epoch, and no element-set requests at all (the planner is switched off) |

The globe's view travels in the link too, as the page writes it while you change it (L96): `layers=` the Layers panel's switches that
are on (`earth`, `catalogue`, `pin`, `footprint`, `frame`, `elements`, `constellations`, `borders` (L114); `layers=` alone is every one off), `trail=`
`30m`, `orbit`, `6h` or `24h`, `cam=` `free`, `site`, `close`, `onboard` or `pov`, `surface=` a surface's key and `colour=` `orbit`,
`type` or `purpose`. What the page opens with is left out, so a plain page keeps a plain address, and a linked surface or colouring is
taken for that visit without being saved over your own. `also=`, one word a NORAD number (`also=48274&also=20580`), names the spacecraft drawn with the one on screen (L104).

### Embed it in another page

**Embed**, beside the spacecraft's name and its star in the page's header (on a phone an icon beside Plan), makes the code for an `<iframe>` that shows one spacecraft on the globe or the map
in another page (L102): choose the picture, what is shown with it (the name, the clock, the key, the position and the look, and for KNACKSAT-2 the logos of KMUTNB and INSTED), what the
reader may change (the view, the close-up's card, the layers, globe or map, full screen, zoom, each on its own), what is drawn, the trail, the camera and, for the close-up, how the model flies and how fast it turns, the surface,
the theme, the clock's speed and the size, with a live preview, then copy it: `embed.html`, the console's link words and four of its own:

| Word | Means |
|---|---|
| `ui=` | what is shown around the picture, `name`, `clock`, `key`, `readouts`, `logos` (KNACKSAT-2's makers' logos over the globe, offered for it alone), and what the reader may change, each on its own: `views` (the camera), `card` (the close-up's card), `layers`, `tabs` (globe or map), `full` (full screen), `zoom` (+ and − on the globe) (absent: `name,clock,key,logos`, while the builder starts with `full,zoom` as well; `ui=` alone: the picture and the slim bar that links to the whole console) |
| `theme=` | `light` or `dark` (absent: the reader's system) |
| `speed=` | the clock, 1 to 3600 times real time (absent: real time) |
| `place=`, `zone=` | the observer's name and IANA time zone, with `site=` |

```html
<iframe src="https://sattrackslop.vercel.app/embed.html?sat=25544&amp;layers=earth,pin&amp;trail=orbit"
        title="ISS (ZARYA) on the globe, Ground Track Console" style="width:100%;aspect-ratio:16/9;border:0"
        loading="lazy" allow="fullscreen" allowfullscreen></iframe>
```

An embed keeps nothing in the reader's browser and reads nothing the reader saved on the console, so it opens on what its author
chose. Without `views` the wheel scrolls the page around it, and a pinch, a held <kbd>Ctrl</kbd> or the + and − buttons (`zoom`) zoom the globe. With the Close-up or the Onboard camera, `point=` (`sun`, `stars`), `face=` (`back`, `top`, `bottom`, `left`, `right`), `turn=` (yaw, pitch and roll, degrees) and `spin=` (the rotation speed about the model's own X, Y and Z, degrees a second; `spin=0,0,0` none) say how the model flies, which an embed without its card leaves its reader no way to change. The spacecraft drawn with the one on screen go into the embed too, as `also=` right after `sat=`, each kept or left out in the builder.

Keys: <kbd>Space</kbd> play/pause · <kbd>←</kbd> <kbd>→</kbd> a minute back/forward (with <kbd>Shift</kbd>, an hour) · <kbd>[</kbd> <kbd>]</kbd> slower/faster · <kbd>g</kbd> globe · <kbd>m</kbd> map · <kbd>/</kbd> search for a spacecraft.

## Run it yourself

You need Node 22.12 or newer. (Node 20.19 can build and preview the page, but `npm run dev` and the tests need 22.12.)

```bash
npm ci
npm run dev        # the console on http://127.0.0.1:5173, with the optional cache API beside it
npm run build      # the production build, into dist/
npm run preview    # dist/ on http://127.0.0.1:4173
npm run build:site # the console, then the mission planner (dist/mission.html) and the embed (dist/embed.html) beside it, as the deploy builds them
```

The built page is static files: any web server will do. The cache API in `server/` (a small [Elysia](https://elysiajs.com) service that remembers element sets for a few hours) is optional; without it the page asks [CelesTrak](https://celestrak.org) itself, as it always did.

## How it works, in a paragraph

The page takes a satellite's Two-Line Element set, works out its orbit, and runs the **SGP4** model (the one the published element sets are made for) to place it every few seconds over the window you choose. From the satellite's position and yours it computes elevation and azimuth, finds the stretches above the 5° mask, and totals them. The globe is [three.js](https://threejs.org); the SGP4 is [satellite.js](https://github.com/shashwatak/satellite-js); the page is [Svelte 5](https://svelte.dev) and TypeScript, built with [Vite](https://vite.dev).

## Can you trust the numbers?

This is a rebuild of the project's original single-file page, and the numbers did not change. A regression gate (`npm run gate`) rebuilds the production bundle and compares **67,488 computed values** (38 spacecraft, from Bangkok, over 24 and 72 hours) with a baseline taken from the original page, exactly, with `===`; it must print `BIT-IDENTICAL`. Around it sit 33 more stages of checks (`npm run test:all`): an independent second implementation of the orbit maths, comparisons of the 3D scene with the original (identical in all 16 test views), the planner and Professor, accessibility rules, and layout at twelve screen sizes. The checks drive a real browser, so run `npx playwright install chromium` once first. The old page is kept in git at the tag [`legacy-earth-console`](https://github.com/ColaBear101/SattrackSlop/tree/legacy-earth-console).

## Data and privacy

The console loads nothing from anyone else: its fonts, its maths library, the Blue Marble picture and the night-lights map are all files of the page itself. (The lunar track console is older and still uses cdnjs, Google Fonts and NASA Moon Trek; the Earth–Moon page's address, `moon.html`, is a stub now that loads nothing.) CelesTrak and the other services below do see your IP address and what you ask them for.

| When | Who is asked | What for |
|---|---|---|
| a spacecraft is on screen (then every 3 hours) | the page's cache API if there is one, otherwise [CelesTrak](https://celestrak.org), with [tle.ivanstanojevic.me](https://tle.ivanstanojevic.me) as a fallback | its current element set (never for an orbit you designed, and never under `?tle=embedded`) |
| you ask for a remaining-life estimate | the cache API if there is one, otherwise CelesTrak | the object's history of element sets |
| you type a place name | [Open-Meteo](https://open-meteo.com) | finding its coordinates |
| you pick *Yesterday's clouds* | [NASA GIBS](https://nasa-gibs.github.io/gibs-api-docs/) | yesterday's satellite picture |
| the sky in the AR view is dark, or you open its *Find* | [CelesTrak](https://celestrak.org) | the element sets of its *visual* group, the 150 or so brightest satellites, in one request (at most every 3 hours; never under `?tle=embedded`) |
| you come close to the Earth on the *Realistic* surface | [NASA GIBS](https://nasa-gibs.github.io/gibs-api-docs/) | the Blue Marble at 500 m for the ground in view (never on a slow connection or with Save-Data) |

A Maidenhead grid square (such as OK03gs) typed where a place name goes is resolved on the page, and nobody is asked. Text with a grid square's shape is never sent to the place search unasked, even when the page does not read it (a half-typed OK03g, a ten-character OK03gs01ab) or cannot load the code that reads one.

What the page keeps, it keeps in your browser and nowhere else: the site you saved and your last few places, your theme, tab, globe surface and the catalogue's colouring, the AR view's settings, its layers and red screen, the pass list's filter, the spacecraft you watch, the transponder offsets you set, the orbits you designed, the 3D models you gave the close-up and how you set its models to fly, and the element sets and decay histories it fetched (each is used for a few hours, and kept until it is fetched again or forgotten). A model you add is never uploaded: it is a file in your browser's IndexedDB, the one thing the page keeps outside `localStorage`, because a model is too big for it. *Forget what this page stored*, at the foot of the page, removes all of it: the first press says what will go, the second removes it and reloads the page.

The mission planner (`/mission.html`) asks anyone else for one thing: the current element set of the catalogue spacecraft you start a craft from, the console's own request through the same cache and the same three hours. A probe's state comes from the page's own server, which asks JPL Horizons for it: Horizons sees the server, not you. The planner stores nothing of its own. Your plan is kept in the page's address, after the `#`, which your browser keeps in its history as it keeps any address and never sends to a server; a link you copy carries the plan, and an orbit you designed in it as its element set and name, to whoever you send it to. It reads, and never changes, the orbits you designed in the console, and it loads the lunar orbiters' element sets from the lunar track console's own file. Its two pictures, the Blue Marble and the Moon (the LRO Wide Angle Camera's global mosaic, baked once from NASA Moon Trek), are files of its own.

The camera, motion sensors and your location are used only when you tap the button that needs them, and the page sends none of them anywhere. The camera's picture has one way out, and it is yours to use: *Snap*, in the AR and radar views, draws what the screen shows (the camera's picture, where there is one, with the sky and the radar) into one image, with a caption that carries the place's name and coordinates and the time, and hands it to your phone's share sheet or downloads it. The page sends that image nowhere; where it goes from the share sheet is your choice.

## Where things are

| | |
|---|---|
| `src/` | the console: `lib/` the maths and the sentences, `state/` the stores, `components/` the screens, `scene/` the 3D globe |
| `mission.html`, `src/mission/`, `src/lib/mission/` | the mission planner: a page of its own with a build of its own (`vite.mission.config.ts`), and its maths; its Moon in `src/assets/mission/`, baked by `npm run moon:map` |
| `server/`, `shared/` | the optional cache API |
| `data/` | the catalogue, what CelesTrak says each of its objects is, the coastlines, the country borders, the radio tables, the magnetic model |
| `public/` | the lunar track console, as it always was, and the Earth–Moon page's address, a stub to the planner now |
| `verification/`, `tests/` | the checks |
| [`CHANGES-FROM-LEGACY.md`](CHANGES-FROM-LEGACY.md) | every difference from the original page, with its reason |
| [`CLAUDE.md`](CLAUDE.md) | the working rules for anyone changing the code |

## Licences

The code is under the [MIT licence](LICENSE). The data the page carries from others keeps its own terms:

| Files | From | Terms |
|---|---|---|
| `data/transmitters.json`, `data/aliases.json`, and the 1,437 element sets in `data/catalogue.txt` that came from SatNOGS DB | [SatNOGS DB](https://db.satnogs.org/), Libre Space Foundation | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/): credit SatNOGS DB, link the licence, say what was changed, and share what is made from them under the same licence. The MIT licence does not cover them. |
| the other 721 element sets in `data/catalogue.txt` | [CelesTrak](https://celestrak.org) | orbital data published by CelesTrak |
| `data/world.json` (coastlines), `data/borders-110m.json` and `data/borders-10m.json` (country borders) | [Natural Earth](https://www.naturalearthdata.com), 1:110m, and 1:10m for the second borders file | public domain |
| `data/WMM.COF` (World Magnetic Model 2025) | [NOAA NCEI](https://www.ncei.noaa.gov/products/world-magnetic-model) | public domain |
| the globe's Blue Marble and city-lights pictures | [NASA](https://visibleearth.nasa.gov) | public domain |
| `src/assets/sky/stars-faint.bin` (the realistic sky's fainter stars) | the [HYG database](https://codeberg.org/astronexus/hyg) v4.4, David Nash, astronexus | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), which the file carries too |
| `src/scene/sky-data.ts` (the stars and the constellation figures) | the HYG database v4.0, David Nash, astronexus; the figures from [d3-celestial](https://github.com/ofrohn/d3-celestial), Olaf Frohn | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) for the stars; BSD-3-Clause for the figures |
| `src/lib/sky/atlas-data.ts` (the AR view's sky atlas: names, borders, deep-sky objects, showers) | the HYG database v4.1, [OpenNGC](https://github.com/mattiaverga/OpenNGC) (Mattia Verga), d3-celestial, [astropy](https://www.astropy.org), the IAU's star names, the International Meteor Organization's calendar for 2027 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) as a whole; the file's header has each source, what was changed, and the BSD notices, and so does [`public/sky-licences.txt`](public/sky-licences.txt), which the page links to |
| the planets' tables in `src/lib/sky/orbits.ts` | [ERFA](https://github.com/liberfa/erfa) (NumFOCUS), from the IAU's SOFA; Simon et al. 1994 | BSD-3-Clause, whose notice the file carries |
| `data/known-craft.json` (the mission planner's masses and engines) | [GCAT](https://planet4589.org/space/gcat), Jonathan McDowell | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), credited as GCAT asks |

The fonts (Archivo, IBM Plex Sans, IBM Plex Mono) are under the SIL Open Font License, and the libraries keep their own licences (`package-lock.json` records each). Every other source of the realistic globe's and the mission planner's data is credited under *Data provenance*, in the full technical README.

## The full technical README

The long account of the project (the orbit maths worked through for the assignment, the decay model, the planner and the Professor, the AR view, the Moon pages, how every check works) is below, folded away. It was written with AI assistance.

<details>
<summary><b>Open the full technical README</b> <i>(about 3,600 lines)</i></summary>

### Ground Track Console

Read a Two-Line Element set, report the Keplerian elements, propagate and plot a day of ground
track, and total the time a spacecraft is visible from Bangkok above a 5° elevation mask.

That was the assignment. The program outgrew it: the same engine now runs a Moon-centred console,
because the central body was the only part of it that was Earth-specific, and
a mission planner has taken in the Earth–Moon libration-point view, for any pair of bodies.

| | |
|---|---|
| **Ground track console** | https://sattrackslop.vercel.app |
| **Lunar track console** *(testing)* | https://sattrackslop.vercel.app/moon-track.html |
| **Mission planner** *(testing)*, with the Earth–Moon system's Lagrange points | https://sattrackslop.vercel.app/mission.html |

The Earth console is a Svelte 5 and TypeScript app built with Vite 8, so, unlike the page it
replaced, it has a build step and cannot be opened from disk: ES modules and the data files it
fetches need an origin. `npm ci`, then `npm run dev` (Vite on port 5173, with the cache API on
3001 beside it), or `npm run build` and `npm run preview` (port 4173); **Running it** has the
rest. It needs no server of its own, though: `dist/` is static files, and the cache API in
`server/` is optional. Every difference from the old page is listed, with its reason, in
`CHANGES-FROM-LEGACY.md`. The lunar track console is the plain scripts it always was, in
`public/`, copied to `dist/` as it is, and it still opens from disk; beside it, the Earth–Moon
page's address is a stub to the planner now. The satellite catalogue, the
coastlines, the Blue Marble imagery and the city lights, the mission planner's Moon and the lunar
ephemerides ship with the pages. What they fetch, and what happens without it:

- **On load, from cdnjs, on the lunar track console only:** `three.js` r128 for its 3D view, which
  falls back to the flat map without it. It pins it by a Subresource Integrity hash as well as by
  version, so a changed file is refused rather than run. The Earth page loads no script
  from anyone else: `satellite.js` 6.0.1, the SGP4 it cannot work without, and `three.js` r128 are
  bundled from npm at exactly those versions, and the lockfile pins their tarballs by hash.
- **On load, optional:** on the lunar track console, the webfonts from Google Fonts (system fonts
  otherwise); the Earth page's fonts are files of its own. On the Earth page, the current element
  set for the spacecraft on screen (never for an orbit you designed yourself), from the page's own
  cache API, `/api/tle/<n>`, if one answers as itself (see **Staying current**), and otherwise
  from CelesTrak's `gp.php` (its OMM first, then its lines) with `tle.ivanstanojevic.me` as the
  fallback (Space-Track is asked by the cache API only, never by the page), asked for when a
  spacecraft is put on screen and every three hours while it stays there; an answer is reused for
  three hours and a failure retried after five minutes (the embedded snapshot otherwise; never
  under `?tle=embedded`, which asks no one for an element set, the page's own API included). On
  the lunar track page, the LRO surface mosaic from NASA Moon Trek (a surface painted from the
  feature list otherwise). The mission planner draws the same mosaic from a copy of its own, baked
  once (`npm run moon:map`), and asks Moon Trek nothing. The Earth–Moon page's stub fetches nothing.
- **Only when asked:** an object's element-set history for the decay forecast, from the page's own
  cache API, `/api/history/<n>`, if one answers as itself (see **Staying current**), and
  otherwise from CelesTrak's `graph-orbit-data.php`; a place-name search from Open-Meteo's
  geocoder (a Maidenhead grid square typed into the same box is read on the page and asks
  nobody); and yesterday's VIIRS true colour from NASA GIBS, if *Yesterday's clouds* is picked
  (the drawn coastlines otherwise), and its Blue Marble at 500 m for the ground in view when you
  come close on the *Realistic* surface (never on a slow connection or with Save-Data); and, in the
  AR view, CelesTrak's list of the brightest satellites, once its sky is dark or its *Find* is opened
  (never under `?tle=embedded`; the view shows the one spacecraft otherwise). The
  globe as it opens asks nobody for anything: the Blue Marble, the realistic surface's own maps
  and the city lights (`citylights-2048.jpg`, the VIIRS 2012 night-lights mosaic, saved once from
  GIBS on 2026-10-08) ship with the page. On a phone or tablet, the AR view asks the device, not a
  server, for its rear camera, its motion sensors and (if *Use my location* is pressed) its
  position; the radar view asks for the motion sensors alone. The camera's picture is shown under
  the sky by the browser, is drawn into none of the view's own canvases and goes nowhere, until
  *Snap* is pressed: then it is drawn once, into the picture that button makes, which the page
  hands to the phone's share sheet or to a download and sends nowhere itself (see **Snap**, in
  *The sky through the phone*). The sensor readings are neither kept nor sent; a position taken
  with *Use my location* becomes the observer, saved in this browser the way the console's own
  *Use my location* saves it.

#### What's here

Three pages over one shared core, which now exists in two forms: the classic scripts in
`public/core/`, which the lunar track page loads, and the Earth half of them ported to TypeScript
in `src/lib/core/`, which the Earth console is built from. A permanent test
(`tests/lib/core-equivalence.test.ts`) holds the two bit for bit equal. The layout says which is
which:

```
index.html          Earth ground track, elements, Bangkok visibility, decay forecast,
                    and orbits you design yourself. Vite's entry: it takes a build, and
                    does not open from disk
public/moon-track.html
                    Moon-centred: lunar orbiters and landing sites
public/moon.html    the Earth–Moon page's address: a stub to the planner's Lagrange points

src/                the Earth console's source: Svelte 5 + TypeScript
  main.ts             mounts App.svelte; the test surface (testing/surface.ts, which the
                      suites drive as window.__gt) is a lazy chunk, fetched only when
                      window.__GT_TEST__ is set
  styles/             the tokens (colour, type, space; light and dark), the base, the fonts
  lib/                plain TypeScript, no framework and no page state
    core/               the body-agnostic half: the Earth's, ported from public/core/
      body.ts             what is a property of the CENTRAL BODY — rotation,
                          sub-satellite point, look angles, radii, mu
      propagator.ts       what is a property of HOW A THING MOVES — SGP4 for Earth TLEs
      sun.ts              where the Sun is, and where it is overhead (from the old
                          page's inline script, not from public/core/)
    analysis/           elements, ground track, passes, the optics, the Doppler shift, the
                        frequency to tune to (tune.ts) and what to send and where to listen
                        through a transponder (transponder.ts)
    catalogue/          reading the catalogue; ranking what the picker offers; its other names; the
                        watchlist
    text/               the sentences the page builds from its numbers, and the glossary, as data
    net/                the element sets (the page's own cache API first, then CelesTrak and its
                        mirror, as the old page asked them) and the decay histories (the API,
                        then CelesTrak)
    export/             the CSV and the calendar, and one pass's calendar on its own
    data/               the downlink table's lookups (the table is data/transmitters.json), the
                        loader of the other names (data/aliases.json), and the uplink and
                        transponder table's (data/transponders.json, which the transponder
                        calculator's store fetches); the country borders' (data/borders-*.json)
    shims/              the entries scripts/build-shims.mjs bundles for the Node suites
    planner/            the planner, the Professor and the decay model, moved from the old page's
                        files with their arithmetic untouched
      planner.ts          your own orbits, the maths: typed mean elements to a Two-Line
                          Element set, validation, the matched B*, the eleven presets
      advisor.ts          the Professor's numbers: the kernels, the lifetime model and
                          the dictionary of figures worked out for an orbit
      advisor-copy.ts     the Professor's words: 87 items, each one condition and one text
      lifetime.ts         orbital decay and re-entry forecasting
      custom.ts           the reader's own orbits, from the old page's inline script, as
                          pure functions
    ar/
      wmm.ts              the World Magnetic Model 2025: how far a compass's north is
                          from true north, at the observer
      skyar.ts            the AR view's maths: the phone's orientation as a camera,
                          the projection, the iPhone's compass
      radar.ts            the radar: the sky as a polar plot with the phone's aim in
                          blue (the camera's, or the phone's head), drawn from the pose
                          the view already has; a corner of the AR view, or all of the
                          radar view
      snap.ts             Snap: one picture of what the screen shows, made when the
                          reader presses the button and handed to the share sheet or
                          to a download (share.ts, which the one-pass calendar file
                          uses too)
      arview.ts           the AR view and the radar view: the motion sensors, the rear
                          camera (not in the radar view), and the sky drawn over the
                          picture
      atlas.ts            the sky atlas's controller in the view: what is drawn, tapped,
                          found and followed (a chunk of its own, with sky/ below)
      skypaint.ts         the drawn sky: the air, the ground, the stars, the Moon
    sky/                the atlas's maths and tables: a direction among the stars as the
                        observer sees it (frame.ts), the planets (orbits.ts, planets.ts,
                        jupiter.ts), rising and setting (rise.ts), the satellites overhead and
                        the night's passes (overhead.ts), names and search (names.ts, find.ts),
                        the drawing (paint.ts), and the baked tables (atlas-data.ts)
    share.ts            handing a file the page made to the reader: the share sheet
                        where the browser takes it, a download where it does not
    places.ts           finding the observer: place search, this device, timezones
    observer.ts         where the observer is, and how that is remembered
    gt.ts               the DOM-free half of the test surface, which the gate measures
  state/              the stores (Svelte runes): app, clock, custom, live, life, prefs,
                      report, doppler, wall, watch, the transponder calculator's (lazy);
                      url.ts, shortcuts.ts, storage.ts; and the one engine, the network's
                      wiring and the planner's modules
  components/         the page's parts
    shell/              the app bar, the spacecraft picker, the observer chip, the theme toggle
    stage/              the globe and its controls, and the flat map
    rail/               the answer rail: the passes, the orbit, the element set's source; the
                        live Doppler line and, at its end, the transponder calculator (a chunk
                        of its own, xpdr.ts and TransponderPanel.svelte)
    transport/          the clock and the window
    report/             the written report: elements, ground track, passes, decay, method,
                        terms, and the Professor's notes
    planner/            the planner and the Professor
      plannerui.ts        the planner's form, the Professor's panel, the saved list, and
                          the Professor's section on the spacecraft on screen (the old
                          controller, ported; its markup is the .svelte files beside it)
    ar/                 the AR view, and the page's side of it
    ui/                 the primitives: buttons, popovers, tabs, icons
  scene/              the 3D globe (three r128, imperative, not Svelte)
    orbit3d.ts          the WebGL globe
    orbitviz.ts         orbital-element vectors, stars, constellations, planets
    globetex.ts         NASA imagery for the globe's surface: the Blue Marble and the night
                        lights from src/assets/globe/, the dated layers from GIBS
  assets/globe/       the Blue Marble (2048, 4096 and 8192 px) and the city lights

public/             what the build copies to dist/ as it is: the lunar track console and
                    the Earth–Moon page's stub above, the scripts the console loads, and
                    favicon.svg
  core/               the body-agnostic half, whole: the Earth's and the Moon's
    body.js             the central body, Earth and Moon (the Earth's half is body.ts)
    propagator.js       SGP4 for Earth TLEs, Kepler and daily-anchored for everything else
  moon/
    moondata.js         baked lunar orbiter ephemerides, landing sites, features
    moon3d.js           the lunar track console's 3D scene

server/, shared/    the cache API (Elysia): GET /api/health, /api/tle/:norad,
                    /api/history/:norad and the mission planner's /api/horizons/:probe; and
                    the code the browser and the server share
serve.ts            runs the API on a port (3001 unless PORT says otherwise)
data/               catalogue.txt (+ .meta.json): the 2,158 element sets; world.json: the
                    coastlines; transmitters.json: downlink frequencies; transponders.json:
                    uplinks, passbands and tones; aliases.json: the spacecraft's other names
                    (all three from SatNOGS DB); WMM.COF: NOAA's magnetic model; borders-*.json: the country borders

scripts/            extract-data (the data files, from what the old page carried inline),
                    build-shims (esbuild bundles of the library for the Node suites),
                    check-deps (the layer rule), csp (the page's inline script against the
                    hash in vercel.json), legacy-manifest (pins the old page's files),
                    compare-planner-markup (the planner's markup against the old page's)
tests/              Vitest, a folder to a layer: lib, state, components, scene, net, shared,
                    server; and data, build (what the bundle holds) and moon (the lunar
                    track console unchanged, the Earth–Moon page's stub)
verification/       run.js, which runs every stage and prints one table, and:
  gate/             the regression gate (regress.js against baseline.json, measured by
                    snapshot.js) and, made from the old page, what the rebuilt one is held
                    to: golden.json (its prose) and ab3d/ (its 3D scene)
  suites/           verify.js and the browser suites (verify-*.js, axe, perf, screens),
                    which serve the build over http through lib/harness.js
  reference/        the independent second implementation (core.js, propagate.js), the
                    pinned satellite.min.js the old page loaded, and the Earth–Moon page's
                    lunar.js (ELP-2000 and the libration points), which the planner's port is
                    held to
  fixtures/         the inputs the suites read: catalog.txt, WMM.COF and NOAA's test values,
                    resource.txt, the behaviour and mutant lists
  tools/            not stages: the data fetchers, the mutation runners, check-behaviours, the
                    decay forecast's backtest (on history pages saved in a folder)
  lib/              the harness, the layout probe, the perf server, advisor-copy-checks,
                    the decay comparison's seed

vercel.json         frontend-only: the build, immutable /assets, nosniff, no-referrer, a
                    Permissions-Policy, and a report-only CSP that names the page's one
                    inline script by hash

legacy/             deleted at the cutover. The old page lives in git at the tag
                    `legacy-earth-console` (main@4eadd7a). To run a suite against it:
                    `git worktree add legacy legacy-earth-console`, then
                    `GT_TARGET=legacy node verification/suites/<suite>.js`. Three of the scripts
                    above (extract-data, legacy-manifest, compare-planner-markup) read it too.
```

The dependency graph is one-way, and `npm run check:deps` holds it: the components import the
stores, the stores import `lib/`, `lib/` imports only `shared/` (the one thing it takes from
`server/` is a type), the scene imports `lib/`, and the server imports `shared/` only. Pages
depend on `core/`, `core/` depends on nothing. No file in `src/` is loaded by the lunar track console, and
no file in `public/moon/` is loaded by the Earth page.

##### Status

The Earth console is the finished piece: it answers the assignment and is held to a
bit-identical regression gate on every change.

**The lunar track console is marked *testing* in its own masthead**, as the Earth–Moon page was,
and the badge names the actual reasons rather than hedging. It is not covered by that gate; the
lunar ephemerides are baked
at build time and frozen, because Horizons sends no CORS header and a browser cannot re-fetch
them; positions agree with Horizons to about a kilometre and a half near a daily anchor and tens
of kilometres between them, and Horizons is itself predicting past each record's last tracking
data; and two of the five spacecraft have no published ephemeris at all. The page computes and
shows its own staleness: how long ago the data was baked, and which craft runs out of coverage
first, so the warning cannot go out of date unseen.

#### The assignment

Select a satellite from CelesTrak's Earth Resources group and build a web program that reports its
orbital elements, plots a day of ground track, and totals its visibility from Bangkok above a 5°
mask. Parts (a), (b) and (c) below work it for KNACKSAT-2, which is **not** in that group (see
**Satellite**).

#### Satellite

**KNACKSAT-2** (NORAD 67683, international designator 1998-067XZ) is a Thai CubeSat. That
designator is the giveaway: `1998-067` is the ISS, so KNACKSAT-2 was deployed from the station
and shares its 51.63° orbit at roughly 360 km, not a sun-synchronous one.

**KNACKSAT-2 is outside the brief.** It is not in CelesTrak's Earth Resources group:
`verification/fixtures/resource.txt`, a copy of that group's 167 element sets, has no entry for it, and it
came into this catalogue from SatNOGS rather than from a CelesTrak group (see **Data
provenance**). The figures in (a) to (c) are correct for KNACKSAT-2, but they are not an answer
from the group the brief names. KNACKSAT-2 stays the page's default. The page no longer says so
over the answer (the old one did, in a note headed "Outside the brief"); this is where it is said,
and the glossary's entry "Earth Resources group, the brief" says it again.

```
KNACKSAT-2
1 67683U 98067XZ  26255.31192122  .00056149  00000-0  48789-3 0  9995
2 67683  51.6258 213.5681 0007959 152.6345 207.5073 15.68476422 33916
```

Epoch: **2026-09-12 07:29:09.993 UTC** (day 255.31192122 of 2026).

Every figure quoted in this README is computed from *that* element set, with the window opening
at its epoch, so the numbers stay checkable. The live page does neither: it fetches a newer set on
load (see **Staying current** below) and opens the window at the reader's clock, so what it shows
will differ, as it should. The line under the headline total says which window and which set it
used, so two readers an hour apart can see why their numbers disagree.

To reproduce the README on the page, open it with `?tle=embedded`, the **assignment snapshot**
link in the answer rail's *Source* tab, under the element set's two lines. That keeps the embedded
element sets, asks no source for a newer one, and opens each spacecraft's window at its own epoch.
The observer has to be Bangkok too: a site you moved to is remembered, so press *Reset to Bangkok*
in the observer's panel (the chip in the header) first if you did. KNACKSAT-2 then reads
899.7 s over 2 passes ("15 min 00 s in view over 24 h from 2026-09-12 14:29 UTC+7 … Element set
epoch 2026-09-12 07:29Z, embedded").
`verification/suites/verify-refresh.js` checks it, with a newer set on offer that must not be asked for.

The picker is the page's title, at the top left: press the name and it opens a search over **2,158
spacecraft** by name or NORAD ID: type `knack`, `noaa`, `iss`, or `25544`. A name or number that
starts with what was typed comes first, then one that contains it elsewhere, as on the old page. After
them come the ones found word by word: each word typed, with everything but letters and digits taken
out, is looked for in the name taken apart the same way, so `iss zarya` finds ISS (ZARYA), `ao91`
AO-91 and `knacksat 2` KNACKSAT-2; a word of digits may also be the whole NORAD number without its
leading zeros, so `007530` and `oscar 7530` find OSCAR 7 (07530), and `landsat 9` does not list
LANDSAT 8 for the 9 in its 39084. A letter or digit of any script counts, and full-width letters
read as the plain ones: a Thai or Cyrillic word must be in the name like any other, so `ดาวเทียม 2`
finds nothing in the catalogue, whose names are all in Latin letters, and Enter opens the planner
with it as the orbit's name, while your own orbit ดาวเทียม-ไทย is found by `ดาวเทียม ไทย`. These
come in the same order as the rest: a name that starts with the first word before one that only
holds the words, so `iss.` lists the two ISS modules before AAC-AIS-SAT-1. Last come the ones
found by **another name**: many spacecraft are known by a name the catalogue does not carry, an
AMSAT designator or a mission's own (AO-7 is listed as OSCAR 7, SO-50 as SAUDISAT 1C, FO-29 as
JAS 2, and RS-44 under the rocket stage it rode on, BREEZE-KM R/B), and the picker also looks in
the names SatNOGS DB keeps for them, so `rs44`, `rs-44` or `RS 44` finds BREEZE-KM R/B and `so50`
SAUDISAT 1C. There, each word typed must begin a word of the name (`iss` is not looked for inside
*Mission*), and a name that is the whole query comes first, so `ao7` lists OSCAR 7 (AO-7) before
FUNCUBE 1 (AO-73). The row says which name matched, *matches RS-44*, in the option, after the
catalogue's name. The names are a file of the page's own (see *Other names, from the same
database*), asked for the first time something is typed, and nobody else is asked anything. Until
they have come, a first query nothing else matches is not yet answered: the list does not say that
nothing matches, and does not offer the Plan row as the choice. Enter on it waits for them, and then
acts on that query only: if you have typed on, or closed the list, it does nothing, and your next
Enter decides. Rows they bring after a query has been answered come before the Plan row, which
stays chosen if you had chosen it. Your own orbits are found by name,
never by their placeholder number, and never by another name. A spacecraft
SGP4 has down at the clock's instant when the list is opened carries a mark beside its number,
*decayed now*; it is still listed, and still picked like any other (see *When the object is no
longer there*).
Everything on the page recomputes on selection.

The star beside the name (on a phone, at the end of the line under it, after the age chip) puts
the spacecraft on screen on your **watchlist**: press it (from the name, Tab reaches it, and Space
or Enter presses it), and the picker, opened with nothing typed, lists the spacecraft you watch
first, under *Watched*, in
the order you starred them, then your own orbits, then the catalogue without them. What you type
is still answered in the search's own order, with no group. The star is a toggle button named
*Watch*, so a screen reader says whether it is pressed; pressed again, it takes the spacecraft off.
Up to 50 are kept, and a press on a 51st puts nothing on and says so under the bar. Your own
orbits have no NORAD number, so they have no star. The list is kept in your browser under
`gt.watch`, as the NORAD numbers, written when you press the star and at no other time; the last
one taken off leaves nothing stored. Another tab of the page follows a change at once (the browser
tells it). Nothing is fetched for a watched spacecraft: the list only orders the picker. The
press is a chunk of its own, asked for at the first one; reading the list is in the entry.

#### (a) Orbital elements at epoch

| Element | Symbol | Value | Where it comes from |
|---|---|---|---|
| Semi-major axis | a | **6741.908 km** | SGP4's Brouwer value, recovered from the Kozai mean motion |
| Eccentricity | e | **0.0007959** | line 2 cols 27–33 (leading decimal implied) |
| Inclination | i | **51.6258°** | line 2 cols 9–16 |
| RAAN | Ω | **213.5681°** | line 2 cols 18–25 |
| Argument of perigee | ω | **152.6345°** | line 2 cols 35–42 |
| Mean anomaly at epoch | M | **207.5073°** | line 2 cols 44–51 |

The TLE holds five of the six as they are. It does not hold the semi-major axis, and getting that
right takes more than one line of algebra. All six are SGP4 *mean* elements: the theory's averaged
orbit, with its periodic terms taken out. They are not the osculating elements of the instantaneous
two-body orbit, and that gap, 6 km in a here, outweighs the 512 m correction worked out next.

The obvious route is Kepler's third law applied to the TLE's mean motion:

```
n = 15.68476422 rev/day × 2π / 86400 = 1.140651e-3 rad/s
a = (μ / n²)^(1/3),  μ = 398600.4418 km³/s²   →   6741.396 km
```

**That is not the value SGP4 works with.** The mean motion in a TLE is a *Kozai* mean motion, and
SGP4's theory runs on Brouwer's mean elements. The two are different mean-element conventions, and
their mean motions differ by a term of order J2. SGP4 converts
the Kozai value to Brouwer's during initialisation and recovers the Brouwer semi-major axis from it,
and that is the value the page shows:

```
a = 6741.908 km            (SGP4's Brouwer mean value, on WGS-72 where the theory is defined)
naive form, against it:      −512 m
```

The difference depends on inclination through a (3cos²i − 1) term, so it nearly vanishes at 54.7°
and is largest for equatorial and polar orbits. KNACKSAT-2, at 51.63°, is a best case.
Across the 2158-satellite catalogue the median difference is **2.95 km**, the largest **6.38 km**.

Neither number is the semi-major axis of the ellipse the spacecraft is on at the epoch. Convert
SGP4's own position and velocity there to two-body elements (on its μ = 398 600.8 km³/s²) and the
osculating orbit has a = 6747.93 km, e = 0.0012452 and ω = 83.03°, against the mean 6741.908 km,
0.0007959 and 152.63°; its a moves 12.1 km over one revolution. The page lists these under the mean
elements. At an eccentricity this small ω and M are each poorly defined, and only their sum, the
argument of latitude, means much: the epoch sits 0.14° past the ascending node in the mean elements
and 0.00° in the osculating ones. The 512 m is a real correction, because SGP4 does not use the
naive form, but it is small beside the 6 km between the mean and osculating a.

Derived: nodal period 91.75 min, measured node-to-node rather than as 86400/n, which runs 3.7 s
long. Altitude 358.0–383.8 km over one revolution, taken from the propagation rather than from
a(1∓e) − Rₑ. The mean-element form gives a swing of 2ae = 10.7 km and misses two things of the same
size. The orbit radius itself varies 19.5 km, because SGP4's periodic terms move it: 8.3 km of the
excess is J3's long-period eccentricity term and under 1 km is J2's short-period one. And altitude
is height above the WGS-84 ellipsoid, whose surface under the track is 13.2 km lower at ±51.8° than
at the equator. The two combine, by phase, into the swing above. On a highly eccentric object the
mean-element form also returns a perigee altitude *below the surface*.

These figures are for a window starting at the epoch. The page measures the period and the apsis
altitudes over the first revolution of whatever window is set (by default one starting now), so
its figures move a little with the window, and it says so under them.

For a near-equatorial object in deep space the node-to-node period is not a usable number. At
i = 0.03° the latitude being timed never exceeds a few hundredths of a degree, and the Moon and Sun
move it by as much. With the window at the regression baseline's start, 2026-09-13 00:00 UTC, GEO
objects in the catalogue below 0.3° measured anywhere from 1307 to 1543 min against a sidereal day
of 1436.07 (GOES 18: 1461.4); started at each object's own epoch, the low end is 724 min (ASTRA 2G),
about half a revolution. LEO orbits are unaffected even at 0.23°, because J2 is symmetric about
the equator; SGP4 applies lunisolar terms only past 225 min. For deep-space orbits below 1°, and
wherever no two nodes are found, the page shows the Keplerian 2π√(a³/μ) from SGP4's a instead and
labels it "Kepler period": 1436.13 min for GOES 18. The apsis altitudes there are still sampled
over one node-to-node interval, because the regression baseline is built on it, so the page gives
that interval's length and the fraction of a revolution it covers instead of calling it one
revolution, and does not set a radius swing from half an orbit against 2ae.

The drag term `ndot = .00056149` is three orders of magnitude larger than a sun-synchronous imager's. At
360 km the atmosphere is still biting, and this element set goes stale fast.

#### (b) Ground track

24 hours from the epoch, SGP4-propagated, sampled every 10 s (8641 points), drawn on an
equirectangular projection with Natural Earth 110 m coastlines. TEME → ECEF by Greenwich mean
sidereal time → geodetic sub-satellite point on WGS-84. The track breaks at the antimeridian.
Segments where Bangkok has the spacecraft above 5° are overdrawn thicker and in a second colour.
A time scrubber moves the spacecraft along the track and re-renders the day/night terminator.

At 51.63° inclination the track is a band between ±51.8° geodetic latitude: the orbit plane bounds
geocentric latitude at the inclination, and geodetic latitude runs about 0.2° higher up there.
Bangkok at 13.75°N sits well inside it, unlike a near-polar track that crosses the tropics
almost vertically.

The inclination card reads that reach off the drawn track and gives each reason it differs from i,
both measured on the same samples: geodetic against geocentric latitude, 0.18° here, and the actual
plane against the mean i, 0.02° here. At LEO the second is SGP4's periodic terms, which a mean
element averages out. In deep space there is more to it. The i in the element set is the mean
inclination *at the epoch*, and SGP4 moves the mean inclination itself at a steady rate under the
Moon's and Sun's pull, so a fortnight later the mean in force is a different number, and near the
equator that drift can be most of the inclination. In a 24 h window from 2026-09-27 00:00 UTC,
GOES 18's plane peaks at 0.008° against the element set's 0.035°. At that instant, 14.9 days after
the epoch, SGP4's own mean inclination is 0.007°, and the periodic terms put the plane 0.001°
above it. ASTRA 2G in the same window goes the other way: its mean has risen to 0.029°, and the
periodic terms hold the plane at 0.002°. At its epoch there is no drift yet, and its plane sits at
0.001° against a mean 0.024°. So the card works out the mean in force where the track peaks from
SGP4's own rate, and credits the periodic terms only with the rest: for MMS 1 over a week from the
same date, 0.9° of periodic terms on 0.1° of drift. The card reads the track only when the window
holds a whole revolution. MMS 1's period is 85 h, so a 24 h window holds about a quarter of one,
and the arc in it reached ±11.5° in the case that found this. For such a window the card gives the
plane's osculating tilt at the window start, about ±74° (a geocentric figure, as the plane's bound
is) and says how far the arc got, in geodetic latitude like the map.

#### (c) Visibility from Bangkok (13.75°N, 100.52°E, 5° mask)

**Total cumulative time in view: 899.7 s = 14.99 minutes**, 1.04 % of the day, over **2 passes**.

| # | Date | AOS (UTC) | LOS (UTC) | Duration | Max elevation | Min range |
|---|---|---|---|---|---|---|
| 1 | 2026-09-12 | 09:02:12 | 09:09:47 | 7m 36s | 45.1° | 505 km |
| 2 | 2026-09-12 | 18:48:18 | 18:55:42 | 7m 24s | 40.0° | 538 km |

Fewer passes than a polar satellite but much better ones: both climb above 40°. The low orbit is the reason for both: a 14.5° access footprint means the
spacecraft must pass close overhead to be seen at all, but when it does, it is only ~500 km away.

Elevation is scanned every 4 s and each crossing of the 5° mask is then bracketed and bisected to
1 ms, so the total is not quantised by the scan. The scan has to be finer than the shortest pass
worth reporting: bisection only refines a crossing it has already bracketed, so at a 10 s step a
6-second pass is invisible.

The page dates each pass in UTC, as the table above does, and a local time that falls on another
calendar day carries that day. It used to tag times with "+Nd" counted in whole 24 h periods from
the window start, which begins at whatever the clock said, so a pass at 03:07Z the next morning
had no tag, and "+1d" could mean two calendar days on. A pass already above the mask when the
window opens, or still above it when the window closes, is marked `*`: its AOS or LOS there is the
window edge, not a horizon crossing, and its duration counts only the part inside the window. A
geostationary spacecraft is the whole-window case, and the countdown says it is still up at the
window end rather than that it sets. After the window's last pass the countdown searches the 48 h
beyond the window for the real next pass. It used to count down to the window's first pass as if
the ground track repeated every window, which in the case that found it was 66.6 minutes late and
promised 74.2° for a 19.7° pass.

In the rail the pass list is grouped by the observer's own calendar day of each pass's AOS, under
a header that stays at the top of the rail (or of a phone's sheet) while that day's passes scroll
under it. The rows still lead with the UTC date, so the header says it is the local date and names
the offset: "Thu 15 Oct local date, UTC+7". Each time under it is at the offset in force at that
time, so on the day a site's clock changes the header names both, with the wall time the second
starts: "UTC+0, then UTC+1 from 02:00" in London on 29 March. Where summer time starts at midnight,
as at Santiago, Havana or Beirut, the wall clock never reads 00:00 that night, and the day starts at
the change. Under it is the Sun at the site that day, "Dark until
05:47 · Sunrise 06:09 · Sunset 17:59 · Dark from 18:20" for Bangkok in mid-October. Dark means the
Sun 6° or more below the horizon, the end of civil twilight, which is where the naked-eye test below
calls the sky dark: a pass outside those hours is radio only whatever the spacecraft does, which is
most of any list, and the header shows why at a glance. Near the poles it says "Sun up all day",
"Sun down all day", "Dark all day" or "Never dark" rather than leave a gap. The times come from the
page's own Sun, the almanac model the shadow test uses: its elevation is read every 10 minutes and
each crossing of 0.833° below the horizon (sunrise and sunset, which allow for refraction and the
Sun's half-width) or of 6° below is bisected to a second. The Sun's highest and lowest points of the
day are found as well, so a Sun that dips through the horizon and back between two readings, as it
does at Svalbard in the days the midnight sun ends, is not missed. They are shown to the minute, for
a level horizon: against the NOAA Solar Calculator's equations they agree to within 11 s at Bangkok
and at Svalbard (78° N) on every date tested (`tests/lib/sun-times.test.ts` holds a table of NOAA's
values, and `verify-timeline.js` checks each day of a week against
`verification/reference/noaa-sun.js`, the same equations). The code and its words are a chunk of
their own, 1.5 KB gzipped, fetched once there are passes.

With the clock inside the window, the rows of passes already flown at the clock's instant are grey
and the pass in view at it has its number ringed, and a line under the list says what they mean.
The clock is the transport's, which can be scrubbed, sped up or paused, so unless it is running at
real time within 5 s of the wall clock (the live Doppler line's rule) the line says the grey rows
were "flown before the clock's instant" and "The clock is on sim time, not now." A paused clock is
never now, however close to it it stopped, since nothing repaints a paused page: the line turns at
the pause. A screen reader hears the same words on each grey or ringed row, as its description,
since the grey and the ring are colour and shape. A row given the focus under a day's header is
scrolled out from under it. Nothing in a row's own text, label or title changes, so the
old page's words are still compared as they were.

The list can be filtered. *Filter*, over it, opens a panel with three tests, each off until it is
chosen: the lowest peak shown (any, 10°, 20°, 30° or 45°, compared as the row shows the peak, to the
whole degree, so a row that reads 30° is kept by 30°), only the passes the naked eye can see
(the verdict the facts under the sky plot give the whole pass, "Naked eye: yes": fully sunlit
against a dark sky at magnitude +6 or brighter; a pass bright enough only in partial shadow is left
out), and only the passes that rise between two times of the site's day, or outside them. The hour
is the AOS at the site's offset at that instant, so it follows a change of summer time; the offset
printed beside the time fields names both when the site's clock changes inside the window ("UTC+1,
then UTC+0 from 10-25"). A span that ends earlier than it starts runs past midnight: 18:00 to 06:00
is the night. A time field left empty shows the time still in force once it is left. It filters the
list and nothing else. The mask stays at 5° and the analysis is the same one: the minutes in view,
the count, the countdown, the passes marked on the timeline, the report's table and the exports
still count every pass, and a row shown keeps its number and selects the same pass. The line under
the list speaks only of the grey and ringed rows that are shown. A line under the button says how
many passes are shown and by what ("Showing 6 of 25 passes: peaking at 30° or more."), and says so
when the selected pass is one of those hidden, whose sky plot and facts stay on screen. The choice
is kept in the browser, written only when it is changed; *Show every pass* removes it. On a phone
the panel opens inside the answer sheet, and Escape shuts the panel first and the sheet only at the
next press. The bar is a chunk of its own, 2.2 KB gzipped, fetched once there are passes, and the
panel another, 1.8 KB, fetched at the first press. `tests/lib/pass-filter.test.ts` holds the rows
kept to the peaks the rows show and the passes' own verdicts and hours, and `verify-timeline.js`
checks the rows on the page against the analysis for each test, by their own index.

The selected pass is drawn on a sky plot, in the rail under the pass list and beside the pass table
in the report: a polar plot, north up, the zenith at the centre and the horizon at the rim, with the
arc from AOS to LOS and a dot at its highest point. While the clock is inside that pass the plot
also shows where the spacecraft is, a dot in ink ringed as the map rings it, and draws the stretch
already flown faint, as the AR view's radar does. Press a pass in the list, which stops the clock at
its culmination, or scrub into one, and the dot is there; play the clock and it moves along the
arc. The dot is where the engine puts the spacecraft at the clock's instant: propagated to that
instant, as the "Elevation at … now" figure is, not read off the stored samples, which near the top
of a pass are degrees apart. The flown stretch is counted in the arc's 91 samples, so it grows a
ninetieth of the pass at a time, about every 5 s for a seven-minute pass at real time. Outside the
pass the plot is the old page's, pixel for pixel. Nothing is drawn that does not change: the plot is
drawn once and kept, and each tick of the clock (ten a second while it plays) lays it down again and
draws only the dot; it is drawn afresh only when the flown stretch grows by a sample. A plot out of
view, the report's copy below the fold or the rail's in a closed sheet or behind another tab, is not
drawn until it comes into view. The clock publishes no ticks while it is paused, so nothing is drawn
again while it stays paused: a paused plot is drawn once, when a pass is chosen or the clock is
moved, and again only when it comes into view or changes size or colours. The code is a
chunk of its own, under 1 KB gzipped, which the page fetches the first time the clock is inside the
pass on screen. `verify-timeline.js` stops the clock 60 % of the way through a pass and reads the
canvas: the dot's pixel in ink where the plot's projection puts the engine's azimuth and elevation,
the flown stretch no longer in the arc's colour, the stretch still to come unchanged, and no other
pixel different from the plot outside the pass, which it is again once the clock leaves (a pixel at
the edge of the stretch still to come may be up to 5 levels off: that stretch is drawn as a path of
its own, and its anti-aliasing can come out a level or three apart). It counts
the drawing calls too: none in a second paused, and playing at real time one laid-down picture and
one dot a tick, with the plot itself drawn only as the stretch grows and the report's copy, out of
view, not drawn at all. The old page drew the arc alone.

Geometry only: no refraction, terrain or link budget, and no daylight/eclipse condition (this is
radio visibility, not naked-eye). Refraction is the largest unmodelled term: at 5° it is about
9.9 arcminutes, which adds roughly **8.4 s (+0.93 %)** to the total and moves each horizon crossing
by about 2 s. Worth knowing when reading a figure quoted to 0.1 s.

#### How the Earth numbers are checked

An independent second implementation (own WGS-84 ECEF→ENU elevation, own TLE column parsing,
own Kepler-third-law semi-major axis, own Kozai-to-Brouwer conversion) was cross-checked against
this one:

- The five elements read straight from the TLE agree to better than 1e-12 relative. The
  semi-major axis, the period and the apsis altitudes are now taken from SGP4 rather than from
  mean-element algebra, for the reasons in section (a), so they deliberately differ from the
  harness's naive values.
- The semi-major axis the page does show is checked on its own. The harness re-derives SGP4's
  un-Kozai step from Spacetrack Report #3 on WGS-72 and compares it with the value
  `src/lib/core/propagator.ts` hands the page (the harness reaches it through the library bundle
  that `npm run build:shims` makes): they agree to 2.7e-16 relative across all 167 element sets
  in `verification/fixtures/resource.txt`. Until that check existed, nothing independent looked at the
  number on the card; the naive-against-naive comparison above passed whatever SGP4 did.
- Topocentric elevation agrees with `satellite.js` look angles to 2.6e-10 degrees over 200
  samples across the day, and with a from-scratch WGS-84 topocentric implementation to 1.1e-9
  degrees over 24 h: floating-point noise, no systematic bias.
- The visibility total is stable to 10 milliarcseconds across scan steps of 10 s, 5 s, 1 s and
  0.25 s, and the culmination solver matches a 200 000-point brute force to 0 ms.
- A brute-force check, dumb on purpose, of 86 400 one-second samples, counting those above 5°:
  - KNACKSAT-2: **899 s in 2 runs** vs this program's **899.7 s in 2 passes**

  The gap is the expected quantisation of a 1 s counter against millisecond-precise AOS/LOS.
- Both sides run the same SGP4 bytes. The harness propagates with `verification/reference/satellite.min.js`,
  the `satellite.js` 6.0.1 file the old page loaded from cdnjs under an integrity hash. The
  rebuilt page loads nothing from a CDN: it bundles `satellite.js` 6.0.1 from npm, and the harness
  requires `package.json` and `package-lock.json` to name exactly that version and the sha512 of
  its tarball recorded in `verification/suites/verify.js` (check 5a; three.js r128, which the globe's
  palette is tuned to, is pinned the same way). `tests/lib/satellite-parity.test.ts` proves that
  the npm build and `verification/reference/satellite.min.js` give the same bits, on every element set in the
  catalogue and a spread of instants. A bumped version or a swapped tarball fails the check, and a
  build that gave other bits would fail the parity test, so the second implementation cannot drift
  onto a different build from the page it is checking. The gate, which loads the built page, would
  already notice a build that moved the numbers; the pin also refuses one that leaves them alone
  and does something else. The lunar track console, which still loads three.js r128 from cdnjs, is
  held to the hash of the bytes npm ships for it (check 5b).

Run it yourself, on the rebuilt page: `npm run build:shims` once, then
`GT_TARGET=new node verification/suites/verify.js`.

#### The view from the spacecraft

The camera control has six positions (Free, Satellite, Bangkok, Close-up, Onboard, POV), but only two
kinds of camera. The first three are the *same* camera: a point at a fixed distance from the Earth's centre,
looking at the Earth's centre, differing only in how the bearing is chosen. "Satellite" therefore
shows the Earth from the spacecraft's **direction**, which is not the same thing as showing it from
the spacecraft. At 4.2 Earth radii out, the spacecraft is a dot in the middle of the frame.
Close-up is POV's camera with its aim made an orbit round the craft (see **The close-up**), and Onboard
is POV's camera fixed to the craft as its own camera is (see **The onboard camera**). *AR*, which
a touch screen has in the stage's row of tabs and not among these, is not a seventh: it leaves the
globe for the phone's own camera (see **The sky through the phone**).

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

##### Reading the globe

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

##### More room for the globe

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
they always were. *Layers → Country borders* (L114), off as the page opens, draws the land borders between countries on the globe, over whichever surface it wears and under the track and the dots: a pale line with a dark edge, so it reads over snow, cloud and night, dashed where Natural Earth calls the border disputed or not settled, and the note under the switch says so. They are Natural Earth's of May 2022 (see *Data provenance*), whose stated policy is to draw who controls the ground, not what any one government claims; what has moved since, or what it does not draw, is not on the page either. On *Coastlines* they are its 1:110m lines, which end on the coast drawn there; on the photographs its 1:10m ones, which follow the rivers. The code (`borders-chunk`, `borders3d`) and the file for the surface (12.5 or 101 kB gzipped) are fetched the first time the switch is on, and nothing of them before.

The flat map follows the same switches (L86): the trail (Off draws no track, 30 m, 1 orbit and 6 h
draw that much behind the spacecraft and 8 minutes ahead, fading toward the tail, with the passes in
orange; 24 h draws the whole window, as the map always did), the pin and its circle, the footprint, the country borders (named in the key, L114), and
the catalogue as dots in the colouring chosen, the one under your pointer or finger named beside it.
Its own *Layers* under the map (or at its right, L113) holds those switches, so you can set them without going to the globe,
and *Full screen* beside it shows the map, its controls and its key over the whole screen, with the
timeline bar along the foot and the clock over the map. Since the page opens plain, the map opens with
the spacecraft and the day and night alone. The map is a chunk of its own, fetched the first time its
tab is shown.

##### Colouring the catalogue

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
(`satcat`; see *Data provenance*). Each class keeps the old dims. The colours are picked so that
the dots, as they rest, are well apart in OKLab to normal sight and under simulated protanopia and
deuteranopia (`tests/lib/classify.test.ts` holds the figures), and the old cyan is kept for the
classes most dots are in (SSO, payloads, Earth observation), so a colouring changes as few dots as
it can. The selected spacecraft's dot stays orange. The choice is remembered in `gt.catcolour`,
written only when a colouring is chosen and removed again by *One colour*. *One colour* puts every
dot back to the value the old page drew it in; `verify-catcolour` holds that to the bit, and the
ab3d gate, which never chooses a colouring, sees none of it.

##### Several spacecraft at once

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

##### The realistic globe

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
view takes the 4096 clouds (a WebP of 0.93 MB, near the 2048 JPEG's 0.83; the 2048 is for a slow connection, L108) and the ground's own 2048 city lights, the Black Marble waiting until the view needs more than a 2048 of the night (L101); POV, the close-up and Onboard take the widest, and the clouds' tiles (`public/clouds/`, 4,000 of 512 pixels at 2 and at 1 km a pixel, 43 MB of which a view asks for some 64, `scripts/bake-cloud-tiles.py`) come over them for the part of the Earth in view, on the ground's own grid, by the same window (*Closer than the map*, below), from the page's own origin and never on a slow connection (L109). The first screen so weighs 2,848.2 kB from the page's own origin, 339.5 kB of it JavaScript (6,066 kB before L101), and `npm run visitor` holds it to 5 % over the 2,733.5 kB and 336.0 kB it was measured at, the entry to its 92 KB budget. They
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
connection or with Save-Data (*Data and privacy* lists the request).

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
  `scripts/bake-milkyway.py` to `src/assets/sky/milkyway-4096.jpg` and a 2048 (the 2048 first; the 4096, five times its weight, once the view needs more than a 4096 of the ground, with the relief: POV, the close-up, Onboard, a camera brought close, L101; never on a phone or a slow
  connection), in linear light; under a narrow lens, where one of its texels would span more than 3 CSS pixels (the Onboard camera's 17 degrees: about 10), it is read from a coarser level and dimmed, so its grain of stars too faint to draw is not blown up into grey blotches (L99);
- the stars: the page's own catalogue (HYG, to magnitude 5.5, 2,865 stars), each a soft point whose
  brightness and size follow its magnitude and whose colour follows its B−V as a black body's; and under a narrow lens, as the Milky Way is softened, the HYG database's 38,617 fainter stars to magnitude 8.0 (`src/assets/sky/stars-faint.bin`, 232 KB, baked by `scripts/bake-stars.py` from HYG v4.4 and fetched the first time a lens is that narrow), the faintest drawn deepening from 5.5 at 3 pixels a texel of the Milky Way's map to 8.0 at 8, each dimmer than the page's own (L100);
- the Sun: its disc and its glare (a wide bloom, six diffraction spikes with six fainter between, a
  faint ghost ring), in the colour and the share of the Sun that reach the camera, so the Earth's
  limb puts it out and the air reddens it on the way;
- the Moon: NASA's Lunar Reconnaissance Orbiter's colour map (the CGI Moon Kit, baked by
  `scripts/bake-moon.py` to `moon-2048.jpg`; the 1024 first, the 2048 once a narrow lens makes the
  disc some 400 px wide, never on a phone, L98) on a sphere lit by the Sun with the
  regolith's Lommel–Seeliger law, in its true direction, size and phase as seen from the camera,
  with its face turned and librating as the ephemeris says, and dark in the Earth's shadow.

The stars and the Milky Way are in J2000, turned to the date by the precession the sky layers use;
the sky is placed at the camera, so it has no parallax. They fade when something bright is in the
view (L83), as they do for a camera or an eye in orbit: with the Sun in the view only the brightest
few are left, faintly; over the sunlit Earth they dim as far as it fills the view; in sunlight they
are never more than half there, and in the close-up, with the sunlit spacecraft in the middle of the
view, a sixth; in the Earth's shadow they are all there. The change eases in over about a second. The Moon is the Moon pages' own
(`src/lib/core/moon.ts`): its place comes from `public/moon/lunar.js`'s truncated ELP-2000/82B, good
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
never sees any of it. The maps are made by `scripts/bake-bmng.py`, `bake-clouds.py`, `bake-clouds-full.py`, `bake-clouds-4096.py`, `bake-cloud-tiles.py` (the first and the last of these three on `cloud_halves.py`, which joins NASA's halves),
`bake-realism.py`, `bake-milkyway.py` and `bake-moon.py` from NASA's own files, which stay outside
the repository (see *Data provenance*).

##### The close-up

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

##### How it flies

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

##### The onboard camera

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

##### Your own model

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

##### Finding your way round the page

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
`package.json` say so (see *Licences*, near the top).
The version is the one in `package.json`, which the build writes in (`__APP_VERSION__`, defined in
`vite.config.ts`), so the line changes when that does and is never edited by hand. The links are
only links: the page asks nothing of those hosts. Why the data has a licence of its own is under
*The frequency is the one thing that cannot be derived*, *Other names, from the same database* and
*Uplinks and transponders, from the same table* (whose file the line's "transmitters" covers).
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

#### The sky through the phone

The console says when a pass happens and where to look ("68° NE"), and outdoors that still
leaves the reader turning a compass bearing into a direction in the sky. On a phone or a tablet
the stage's row of tabs has one more button, **AR**, which does it for them: the rear camera's
picture, full screen, with the sky drawn over it where the phone points. It is offered that way
where the primary pointer is a finger, `(pointer: coarse)`. It is not a camera position of the globe, and sits at the right of the row of tabs
rather than among the camera buttons, so it is there on the Map tab too. Beside it a second
button, **Radar**, opens the same view with no camera (**The radar view**, below).

Under a mouse (L90) the same button opens the same view with no camera and no sensors: the sky,
the pass, the spacecraft and the radar drawn over a painted sky (L91, below), opening on the spacecraft
while it is up, else on the top of its next pass, else south. A drag turns the view, the wheel
fits the lens, the arrow keys turn it 5° (1° with Shift), and Escape closes it. North is true
north, with no compass to correct, so the North row says the view is turned by hand. Nothing is
asked for, so the view's chunk is fetched at the first press, never before. The Radar button,
which follows a phone, stays a phone's.

Drawn over the picture, back to front: the ground below the horizon, lightly shaded; elevation
rings every 15° and meridians every 30°; the horizon with a tick every 10° (the 5° mask, once drawn
dashed above it, is not drawn since L92, nor the radar's ring since L93; the Target row says when the spacecraft is under it);
the compass points; the Sun; the current or next pass, with a mark every minute (or as many
minutes as keep it to fifteen marks) on the observer's clock, its direction of travel and its
highest point; the spacecraft; and, when the thing to find is off the screen, an arrow on the edge
with the words "turn right 30° · up 12°", "turn round", or, looking nearly straight up, where
"right" means nothing, "face SW (226°) · 34° above the horizon". While the spacecraft is below the
horizon and a pass is coming, the arrow points at where it will rise instead: "KNACKSAT-2 rises
here at 18:36, in 00:05:03". The colours keep the globe's meanings (cyan the spacecraft, orange
in view from the site, pink the mask) and, over a camera picture, are the same in either theme.
The title says whose sky it is: "Sky over Bangkok". Under it the readout gives the view's
direction, where north came from, the declination applied, the clock, the target and the pass.
Held sideways, a phone's sky is 390 px tall, so the readout is a column a third of the width down
the left, clear of the middle (half the width, the first way it was tried, covered the spacecraft),
with only the rows that pointing needs; North and Declination are left to the phone held
upright. In the lower right a small radar shows all of the sky, and where the phone points in it
(**The radar**, below). Four tools, **Snap**, **Aim**, **Radar** and **Align**, are buttons in the
readout's row, which held sideways on a wide enough screen move up into the top bar (**The radar**
says where, and why). The view needs no WebGL, and stays offered when the globe falls back to the
flat map.

##### Asking

Two permissions, the motion sensors and the camera, from one tap (the radar view asks for the first
alone), and the order is not free. On an iPhone `DeviceOrientationEvent.requestPermission()` asks
only while the tap is still the current user gesture, and WebKit carries that across an `await`
only for a few kinds of work, of which `getUserMedia` is not one: asking for the camera first and
then for motion loses the motion prompt. So the tap asks for motion first and the camera second, in
the same task, and only then waits for either, as WebKit's own engineers advise for two capture
requests. Starting the camera inside the tap has a second use: in WebKit that is what lets a camera
declined earlier be asked for again.

`requestPermission` existing does not mean iOS. Chrome 152 has it too, and answers "granted"
there while the motion-sensor setting stays at its default of Allow. Firefox and Samsung Internet
have none, and give events to anyone who listens. Nothing sniffs the browser.

Only a secure page gets either: Chrome delivers orientation events only to one, and Safari 26.4
does not even define `DeviceOrientationEvent` over http. An https page qualifies, and so does
localhost; `file://` did too, but the Earth console no longer opens from disk. A copy of the page
served over plain http from a laptop to a phone does not qualify, and says so, with the https
address. Every refusal has its sentence, and a refused camera is not fatal: a drawn sky stands in
for the picture and the view says why: declined, no rear camera, in use by another app, or only a front camera (whose
picture would be of the reader, under a sky drawn for the direction behind the phone).

The drawn sky (L91, `src/lib/ar/skypaint.ts`) is what the view paints behind its lines whenever there
is no camera's picture, on a phone and under a mouse alike: the air coloured for the Sun's height at
the observer and the instant shown (blue by day, deepest overhead, pale at the horizon and bright
round the Sun; the orange and violet of twilight, warm on the Sun's side; night), the ground below
the horizon lit to match, and once the Sun is well down the page's own star catalogue (the globe's
sky data, HYG to V 5.5, fetched the first time a dark enough sky is drawn), faded into the twilight
and the murk at the horizon. The atlas (below) places them, precession and all; should its chunk not
come, they are placed by sidereal time alone, a third of a degree out.
The Moon (L92) is drawn in it too, by day and by night: from the Moon pages' ephemeris
(`lib/core/moon`, fetched the first time a drawn sky is painted), seen from the observer with its
parallax (up to a degree), its disc at its true size, its phase the ephemeris's lit share, and its
lit side turned to the Sun as the screen shows it, with its name beside it.
It is a picture, not a measurement; Snap takes it with the rest. A declined
motion prompt on an iPhone comes back only once Safari has been closed and reopened, and the
sentence says that. A camera that answers after the view has been closed is stopped at once.

##### Which way the camera points

The W3C angles are an intrinsic Z-X′-Y″ rotation, R = Rz(α)·Rx(β)·Ry(γ), from the device's axes to
East-North-Up, and the rear camera looks along the device's −z. The camera's direction is always
taken from the matrix, never from α: held upright, β is 90° and α and γ swing together through
180° for the smallest wobble, and two different triples describe one pose; the check proves
that (α, β, γ) and (α+180, 180−β, γ+180) agree to 1.6e-15 over 2000 poses.

Turning the phone sideways turns the picture, not the view. The screen's rotation comes from
`window.orientation` where there is one, because iOS 16.4 reported `screen.orientation.angle` in
the opposite sense to every other engine, and a home-screen app on iOS 26 has been reported stuck
at portrait; where the reported angle contradicts the window's own shape, the edge gravity says is
up is used. A marker in the middle of the screen is blind to all of this, since it is in the middle
whichever way the picture is turned, so the check holds the phone sideways both ways and measures
the horizon instead: level to within 0.01 px across 20°, with east to the right.

##### Which way is north

Every platform gives **magnetic** north, and none corrects it.

| | Where the heading comes from | Accuracy reported |
|---|---|---|
| Chrome, Samsung Internet, Firefox 110+ (Android) | `deviceorientationabsolute`, from the rotation vector: magnetic | no |
| Safari and every browser on an iPhone | `webkitCompassHeading`, magnetic, beside an α whose zero is arbitrary | ± degrees, negative when invalid |
| No compass | α relative to wherever it started | — |

The iPhone is the awkward one. Its α comes from Core Motion's gyro-only frame, zeroed wherever the
phone happened to face when motion updates started, and drifting slowly after that; north arrives
separately, as the compass heading of the phone's portrait top edge. The two are tied by an
offset, heading − (360 − α), which is exact for the top edge whenever the phone is less than
upright. What Apple does not document is which axis that heading follows once the phone *is*
upright, or tipped back at the sky, which is how AR is used; one developer reports it
flipping towards the camera. The page samples the offset only where that cannot matter (within 60°
of flat, or at 60° to 85° of tilt where the top edge's and the camera's readings of the heading
agree to 2°) and holds it, without re-reading, while the phone points up. The cost is stated on screen: an
iPhone raised straight to the sky starts on "Finding north: tip the phone towards flat for a
moment", with only the horizon, the mask and the rings drawn, since those need no bearing.
Samples are averaged on the circle, refused while the phone turns faster than 20°/s (the compass
lags the gyro), and while the compass says it is uncalibrated or worse than ±25°; a reading that
disagrees by more than 20° is believed once it has held for 1.5 s of usable samples in a row. The
average runs in the time its own samples cover, so after half a minute with the phone held up, the
first sample taken on lowering it is one sample among many, not a new bearing. Coming back to the page starts
again, since Core Motion re-zeroes when its updates restart.

With no compass at all, the view turns with the phone and says it is not tied to north, and the
reader drags the drawn sky round until the drawn Sun sits on the real one. If a compass reading
arrives later it takes over and the hand turn is cleared.

A phone held still is silent: Chrome sends an orientation event only when an angle changes by
0.1°, and since Chrome 153 it suspends them whenever the page is hidden, covered or out of focus, and
possibly, though that is not measured here, while a permission prompt is showing.
That is why there is a timeout only for the *first* reading, started once both prompts have been answered,
and no alarm for silence after that.

##### Declination

True azimuth = magnetic azimuth + D, with D east of true north positive. D comes from the World
Magnetic Model 2025 at the observer, for today by the wall clock, not the console's clock, since it
corrects the compass in the reader's hand now. `src/lib/ar/wmm.ts` reproduces all 100 rows of
NOAA's test file to within 0.005° in declination and inclination (the file prints them to 0.01°),
and the twelve rows of NOAA's separate table to the 0.01° it gives them to. At the end of
September 2026 (decimal year 2026.74), at sea level:

| | D |
|---|---|
| Bangkok | 0.66° W |
| London | 1.20° E |
| New York | 12.46° W |
| Seattle | 14.88° E |
| Cape Town | 26.80° W |

In Bangkok the correction is smaller than the spacecraft's marker, which is exactly why leaving it
out would be easy to miss from there. In Cape Town the check moves the observer, aims the phone,
and finds that without it the view faces 26.8° away from the spacecraft. How far that is on the
screen depends on how high the spacecraft is, since an azimuth offset shrinks by the cosine of the
elevation, so the check does not leave it to the day it runs: it sets its own clock and moves it
along the pass to where the spacecraft is about 35° up (the culmination, when the pass never gets
so high). There, in the last run, the marker was 335 px off centre, off a 34.6°-wide portrait frame
altogether. Before the suite set its own clock the pass it aimed at depended on the day: in the run
this was written from, a 77° culmination, 85 px off centre; at a low pass, off the frame
altogether. The model expires at 2030.0, after which the view still uses it and says so.
Near the magnetic poles, where the horizontal field is under 2000 nT (NOAA's "blackout zone"), a
compass is no guide at all, and the view says that instead of applying a figure.

##### The lens

No web API reports a camera's field of view. Phone main cameras are 24 to 28 mm equivalent, 71.6°
to 63.4° across a 4:3 sensor's long side, and the view assumes 68°. Behind `object-fit: cover` on
a phone held upright the picture's height is the sensor's long side, so on a 390×844 screen a
1080×1440 stream gives a focal length of 625.6 px: a view 34.6° × 68.0°, 10.9 px per degree at
the centre. A 10° compass error is 110 px. A pinch, or the lens slider under *Align*, sets the
lens, which is kept for next time; the readout says "assumed" until it has been.

Compass error is the larger term: 5° to 10° outdoors after calibration is typical and 20° is
common, worse near a car, a steel desk or a magnetic phone case, so a sideways drag turns the drawn
sky by hand, divided by the cosine of the elevation so that the sky follows the finger, and the
*North* line says by how much ("turned +4.0° by hand"). The turn is forgotten on every open,
because the error changes with the place and with what metal is nearby.

##### The sky atlas

Until L115 the view knew the sky as a backdrop: dots for stars, and the Moon. It is now an atlas a
reader can ask, drawn over the camera's picture at night and on the drawn sky at any time it is
dark: the page's 2,865 stars with their names (420 have one of their own, and the rest a letter or a
number), the 88 constellations with their figures and borders, the Sun, the Moon and seven planets,
the Milky Way, 184 galaxies, clusters and nebulae (Messier's 110 among them), the radiants of twelve
meteor showers while each is running, and every bright satellite overhead (below). Four buttons at the
left edge, five on a phone with a camera, work it, and the radar view has none of them. Over the live
camera by day nothing is added unless you ask for it: there is no star to match one to.

*Tapping* a thing says what it is, in a card that takes the readout's place: where it is now, when
it rises, stands highest and sets, how bright and what it takes to see it, and what is particular to
it (a planet's distance, disc and light time, Saturn's rings and which side of them shows, the
Moon's phase, a star's distance and class, a constellation's stars and deep-sky objects, a shower's
rate and peak). For a thing already past its highest that is the time it *was* highest, and a time on
another day there says so. A planet or a star beside the Sun is said to be too close to it to see. Within 30 px the nearest wins, a bright thing counting as nearer than a faint one;
where nothing is that near, the constellation the point is in answers, by Roman's table of the
borders. A finger that moves more than 8 px, or stays longer than 0.6 s, is a drag and chooses nothing.

*Find* looks anything up by name: a star by its name, its letter ("alpha lyrae", "α Lyr") or its
number, a constellation, a planet, an object by any of its names ("m31", "NGC 224", "Andromeda"), a
shower, and any spacecraft the page's own picker knows, by name, by number or by SatNOGS's other names
for it. What people call things works too: "north star", "big dipper", "southern cross", "seven
sisters", "hubble", and "iss" is the station first. With nothing typed it
lists what is up now, brightest first, the showers that are running, and the satellites that can be
seen from the site in the next 24 hours, in its own time. What is chosen is named on the sky, or pointed at with the same words as
the spacecraft ("turn left 40° · up 12°") when it is off the screen, and *Go to when it rises* moves
the clock there when it is down. Under a mouse *Centre* turns the view to it.

*Time* moves the page's one clock: ten minutes, an hour or a day at a press, twelve hours either way
on a slider, and 1×, 60× or 600×. *Go live* undoes it. *Layers* takes any of seven things off the
sky, and its eighth, *By day too*, draws the stars and the satellites in daylight, over the camera as
well; at its foot are the sky's sources, with a link to `public/sky-licences.txt`, their terms and
notices. *Night* turns the whole screen red, the camera's picture and the search with it, which keeps
the eye's dark adaptation; what is written is then in colours that are full of red, since through the
glass nothing else is left of them. *Camera* puts the drawn sky in the
picture's place and back. The layers and the red screen are kept in `gt.arsky`, written when the
reader changes one, and removed when all are as they came.

*Zoom in*, on the card of the Moon, a planet or a deep-sky object, narrows the lens until it can be
seen for what it is, up to 3,000 times, on the drawn sky: Jupiter with its belts and four moons,
Saturn with its rings, Venus as a crescent, the Moon with its own face, turned and lit as it is at
the instant (the page's map of it, `moon-1024.jpg`, fetched then), and the 38,617 fainter stars of the
realistic globe, to magnitude 8. On a phone the view is held on the thing while it is zoomed in,
since a hand cannot hold a twentieth of a degree, and a drag or *Zoom out* gives it back. The wheel
goes on narrowing past the lens's 45° the same way, and so does a pinch, which on a phone with a camera
changes the zoom alone: the lens setting belongs to the camera's picture. Over that picture there is no
zoom, since it has the camera's scale.

*Line up on it* mends the compass. A phone's heading is a few degrees out, and more beside a car or a
steel rail, and lining the sky up by dragging needs something to line it up with. Over the camera's
picture, choose the Moon, the Sun, or a planet or a star of magnitude 2.5 or brighter, hold the real one on the cross in the middle of the
screen, press *Set*, and the sky is turned by the difference: the same turn by hand as *Align*'s,
said on the North row, and forgotten at the next opening. It is offered between the horizon and 75°
up (nearer the zenith a sideways turn no longer moves the picture sideways), and says when the tilt is
out by 2° or more, which it does not change.

**The satellites (L116).** The console follows one spacecraft, and an evening shows many more. The
first time the sky in the view is dark, or *Find* is opened, the page asks CelesTrak for its *visual*
group, the 150 or so brightest objects, in one request (`src/lib/net/visual.ts`), and keeps it three
hours, in `gt.arsats`, after which it is asked for again if the view is still open. It is asked for by
the page itself, there being no route for it on the cache API; a refusal is not followed by another
request for ten minutes, and the copy kept before is used meanwhile. Under `?tle=embedded` the catalogue's own are used and nobody is asked. Each one above the
horizon is drawn where SGP4 has it, a dot with a tail while the Sun is on it and a hollow ring in the
Earth's shadow, by the console's own engine, shadow cone and magnitude estimate, so nothing here is a
second opinion about any of them. A set more than a fortnight from the instant shown is not run, but
the console's own spacecraft is shown where the console has it, with a word on how old its set is.
Tapping one says how bright, whether it is lit and until when, and when it sets; *Track it* puts it on
screen in the console, keeping the time, with the set the sky was drawn from where that is newer than
the console's, so nothing is asked for again, and the address then names it.

The passes *Find* lists are the stretches in which a satellite is at least 10° up, in sunlight, no
fainter than magnitude 6 by the estimate, and the observer's Sun at least 6° down: from when it comes
into sight to when it goes, and how it goes (sets, into the shadow, into the dawn). Ten are shown, the
brightest, in the order of time; a pass that the end of the 24 hours would cut in two is left out. The search is run 5 ms a frame while the list is open, so that the
sky keeps moving under it. Where the spacecraft on screen in the console goes into the Earth's shadow
on its pass while the sky is dark, the pass is marked with the time.

**Where things are drawn.** `src/lib/sky/frame.ts` turns a J2000 direction to the observer's east,
north and up by the IAU 1976 precession, the mean sidereal time and annual aberration. The planets are
Simon et al.'s mean orbits with their periodic terms (1994, as in ERFA's `plan94`), with light time and
the observer's parallax, and Mallama and Hilton's magnitudes (2018), as in the Astronomical Almanac;
Jupiter's moons are Meeus's short method; the Moon is the console's own (L75). A shower's radiant moves
east by about a degree a day, and is drawn where it is on the day.

| Against | What | Largest difference |
|---|---|---|
| Skyfield with JPL's DE421, three sites, six instants from 2012 to 2044 | four stars | 25″ |
| Skyfield, the same | Jupiter, Saturn, Uranus | 2′ |
| Skyfield, the same | the other planets | 45″ |
| Skyfield, the same | the planets' magnitudes | 0.04 |
| Skyfield's almanac, Bangkok and London | rising and setting of the Moon and the planets | 1 min |
| SGP4 at every instant | a satellite between two answers 5 s apart | 0.01° |

Left out: nutation (17″), UT1 less UTC (13″ at most), the stars' own motions, and refraction, which
lifts a star by half a degree at the horizon and a tenth of one 10° up. Nothing else the view draws has
refraction, and stars lifted past the horizon, the Sun and the spacecraft would be out of step with
all of them; the rising and setting times do have it, as an almanac's do, so a thing that has just
risen is drawn a little under the drawn horizon. All of this is far under what a phone's compass gets
wrong. The satellites' brightness is the console's estimate, which can be wrong by several magnitudes
(*Lit is not the same as bright*, below), so a listed pass is one worth looking for and not a promise.

The tables (`src/lib/sky/atlas-data.ts`, 104 kB) are baked by `scripts/bake-sky-atlas.py` from files
kept outside the repository, each held to its sha256; its header says what is whose. With the
controller (`src/lib/ar/atlas.ts`) and the maths they are one lazy chunk, `atlas`, 65 kB compressed,
fetched when the view opens and never before. Should it not come, the view is the one it was.

##### The radar

The picture shows a few tens of degrees of sky, 34.6° × 68.0° on a phone held upright, and the
spacecraft is often outside it. The pointer on the edge says which way to turn, but not how the
rest of the sky lies round the reader. So there is a **radar**: all of the sky as a small
polar plot, north up, the zenith at the centre and the horizon at the rim, with the spacecraft's dot
on it and, in blue, a crosshair at the azimuth and elevation the rear camera points to (or the
phone's top edge, by *Aim*, below). A reader who
has turned the wrong way sees the dot on the far side of the disc from the crosshair, and turns until
the crosshair is on it; the spacecraft is then in the middle of the picture. It is the plot the
console draws for the selected pass (`src/components/rail/draw-sky.ts`) with the same geometry, r = R
(90 − el) / 90 with east to the right, made smaller, so a pass reads on it as it does in the rail's
Passes tab.

What is on it: a disc of dark glass, so that it reads over a daylit sky and over a black one; rings
at 30° and 60°, spokes every 45°, the horizon as the rim (the mask's pink dashed ring is not drawn since L93), and N, E,
S and W round it. The pass is the one the picture draws, the current one or the next: its line in the
pass's colour (gold, `#E8BC5A`), the stretch already flown faint, its two ends at 5° up
labelled AOS and LOS, and its highest point a small ring. The spacecraft is a dot in the pass's
colour once it has cleared the mask and cyan between the mask and the horizon, and the only solid
dot on the plot, so that the ring is not taken for it; nothing is drawn for one below the horizon,
where the plot has no place for it. An end of the pass that the analysis window cut off, and not the
horizon, is starred, as the picture's own labels star it: AOS* or LOS*. A pass that is up for the
whole of the window of a spacecraft that hardly moves has both ends at nearly one point, and the two
labels sit on one another; that is accepted, and the console's own plot does the same. Pass and
spacecraft are at the view's clock, so on a rehearsed pass (see **The clock and the observer**) the
radar and the picture show the same moment. It leaves out the console's ring labels and what the
picture has besides: the Sun, the minute marks and the pointer. The crosshair is a ring with four arms in a dark casing, drawn last, so that
nothing covers it. It is not worked out again: it is the pose the picture has just been drawn for,
after the declination, the hand turn and the smoothing, so the two cannot disagree. Nor is it more
accurate than the picture: with no compass it is no more tied to north than the picture is (see
**Which way is north**), and a 10° compass error puts it 11 px out round the rim of a 156 px radar,
where it puts the sky 110 px out in the picture. Pointed below the horizon, it stays on the rim at
its azimuth, at 60% strength and with a broken ring. Pointed more than 85° below it, within 5° of
straight down, where the readout says "straight down" too, it is not drawn at all: the azimuth there
is only the direction of a small tilt, and swings right round the rim with the tremor of a hand, so
a crosshair would spin where the reader has nothing to follow.

It is two fifths of the screen's short side, from 112 px to 200 px: 156 px on a 390 px wide phone,
where the disc is 126 px across and a degree of elevation is 0.7 px, and 200 px on a tablet. Held
upright it sits at the right, 12 px in from the edge, with its foot 8 px above the top of the
readout, so it rises, at once, when the Align panel or a longer line makes the readout taller. It
does not come down with a readout that shrinks by a line or two, which is what happens when the
pointer's words leave the Target row or a pass's text wraps another way: a radar that dropped and
rose with every such change would bob under the eye of a reader who is bringing the crosshair onto
the spacecraft, so it stays at the height it had. A fall of more than 40 px, which is the Align panel
closing, is followed, and so is any that keeping the height would cost the radar its room. Held
sideways it sits at the foot of the screen at the right, where the Align panel is, and gives way
while that is open.

It is not drawn before the first reading, since there is no pose to show; not in the failed state,
where there is nothing to point with and the screen is for the reason; and not where there is no
room, which is when its top edge would come within 8 px of the foot of the title bar or of the
status line, whichever is lower. That is measured against where the bars end, however long
the status line is. On a short phone with Align open, and the three or four lines of the sentence
that says the phone is not where the observer is, the room for labels is so squeezed that they fall
back to the whole screen; the radar is then left out, and not drawn under the status line, where
there is least room for it. On an iPhone that is still *finding north* the camera's azimuth means
nothing, so the radar has no crosshair then, as the picture draws only the horizon and
the rings; the disc, the pass and the spacecraft are drawn all the same, since none of them depends
on where the phone points, and the reader can see where to look while tipping the phone towards
flat.

It takes no touch (`pointer-events: none`): a drag across it turns the sky by hand, as a drag
anywhere does, and a pinch across it still sets the lens. Its box is one of the places the view's
labels keep clear of, and the pointer on the edge of the screen, which when the spacecraft is off to
the lower right would end up under it, slides along the edge of the safe rectangle to whichever side
of the radar is nearer and stops 8 px clear of it, still pointing the way; if neither side has room
it stays where it was. The pointer's words, and the spacecraft's name, which are kept inside the
safe rectangle when nothing else fits, are not kept over the radar either: they are moved off its
box, along their own row to the left of it, else above it. Nothing else is moved for it, so with
the radar hidden the labels are placed as they were. The **Radar** button, one of the view's four
tools (below), hides and shows it, outlined in the crosshair's blue while it is on (`aria-pressed`
says so too). The choice is kept: hiding it writes `gt.arradar` = `0` to `localStorage` and showing
it again writes `1`, it is read at every opening, and a reader who has never pressed the button has
nothing written and gets the radar. Where storage is refused the radar is on at every opening.

The four tools are **Snap**, **Aim**, **Radar** and **Align**, in that order (the next three
subsections are about the first two and the radar view), and with *Go live*, when that is shown,
they are the readout's row of buttons. Held sideways, a column a third of the width has no room for
four, as it had for three, so on a screen 640 px wide or more, and under 541 px tall, they stand in
a row in the top bar, in the middle between the title block and *Close*, where nothing else is;
*Go live* stays in the column. The title block's width is held to 100% − 350 px to leave them
theirs, so that a long site name wraps its second line, the position and *Use my location*, and
does not go under them (the checks use a 24-character name). Under 640 px wide the tools stay in
the column, which cannot then also hold the whole readout: it is held below the title block, its
text scrolls under a cap, and the buttons stay where they are, closed up (a 4 px gap, 8 px of
padding at each side, no letter spacing) as the three were. In the radar view the Radar button is
not there, since that is the view, and there are three tools. Two limits are known and accepted.
The band the tools need in the top bar is sized for the default text size, and a large system font
can make them reach the title block. And in the radar view the plot can change size when a status
line comes or goes: it is never put under the status line, and the room it has is measured against
where the bars end.

The blue, `#3D8BFF`, is a colour the view had not used for anything else: cyan is the spacecraft
(`#55D1E7`), gold the pass, pink the mask. The crosshair is brought onto the dot, so when the two
overlap each must still be told from the other: the blue differs in hue from the gold the dot has
above the mask and is deeper and bluer than the cyan it has below it, the dot is solid where the
crosshair is a ring and arms (and the pass's own highest point is a ring, so that the dot is the one
solid thing on the plot), and the crosshair is drawn last.

Most of each frame is not drawn again. The radar is a canvas of its own, drawn in the view's loop
after the picture's sky, at the device pixel ratio the picture uses, capped at 2. The disc, its
rings, spokes, mask, horizon and letters are painted once, on a layer of their own, and laid down
with one `drawImage`, and painted again only if the size, the pixel ratio, the mask or the colours
change. The pass is a layer too, painted again when it changes or when another of its samples has
been flown. A frame that would come out as the last one is not drawn at all: the crosshair and the
spacecraft are compared to a tenth of a degree, which is at most 0.11 px on the screen at the rim of
a 156 px radar (0.14 px at 200 px), and while the phone is held still and the spacecraft has not
moved that far the canvas is left as it is.

##### The radar view

The radar answers *which way do I turn*, and for that it needs the phone's pose and the
spacecraft's, not the camera's picture. So the view can be opened without the camera: a **Radar**
button, to the left of AR in the stage's row of tabs, offered on the same terms (a finger for the
primary pointer, the view's chunk brought in before the button is). It opens the same full-screen
view in a second mode. Only the motion sensors are asked for; the camera is not, by the tap or by
*Try again*, no stream is ever opened, and the video is not shown. Nothing is drawn over a picture:
the sky's canvas stays in the page, because the controller measures the screen by its box, and
stays empty. The title says *Radar over Bangkok*.

The radar is the page here, and not a corner of it. It takes the room between the foot of the top
bar and the top of the readout (beside the readout's column when the phone is held sideways, and
beside the Align panel while that is open), centred in it, and as large as the room allows up to
420 px: 366 px on a 390 × 844 phone, 351 on a 375 × 667, 190 on a 320 × 568. It is drawn in a unit
`u`, the side over 156 held between 1 and 2.2, which scales its lettering, lines and marks, and the
horizon is at R = side/2 − 15u: 150 px from the centre of the 366 px plot, where the corner inset's
is 63. (The inset is drawn in the same unit, so 1 from 112 to 156 px and 1.28 at a tablet's 200.) It
is there from the moment the view opens, with the pass and the spacecraft and no crosshair, since
neither needs the phone's pose; it is left out only when the view has failed or there are not 96 px
for it.

What is gone is what only a picture needs: the lens (no slider, no *Reset lens*), the drag that
turns the sky by hand and the pinch that fits the lens, and the hint that says so. The readout's
first row, which the AR view calls *View* and ends with the lens, is *Aim*, and says where the phone
is aimed and by what ("249° WSW · 20° up · camera"); the Target row ends with the words that steer,
"turn right 30° · up 12°", "turn round", and "on target" within 2° of the spacecraft in azimuth and
in elevation (2° of angle, looking steeply up). They are
what the AR view's pointer on the edge of the screen says, said about the aim, since there is no
edge to put an arrow on (with the spacecraft below the horizon and a pass coming they point at
where it will rise, and say nothing at that point itself). Align stays, for a compass that is off;
its pair of buttons, which move the drawn sky a degree in the AR view, turn the crosshair a degree
about the plot's centre, ↻ 1° clockwise and 1° ↺ anticlockwise, since there is no sky to move.
A phone held upright and no more than 700 px tall drops the North and Declination rows, as it does
held sideways, so that the plot has the room.

Where the AR view's sentences would be wrong here, the radar view has its own. A page that is not
secure says *The radar needs a secure page* and gives the https address; a device with no motion
sensor says the radar needs a phone or a tablet; a request that throws says to tap Radar again;
with no compass, or near a magnetic pole, it says to open Align and turn the crosshair until it is
on something whose bearing is known, where the AR view says to drag the drawn Sun onto the real
one. No sentence of a failed radar view sends the reader to the AR view, the AR button or the
camera, which are not what they opened.

**Why a mode of the same view, and not a second one.** Everything that makes the radar right is in
the controller: which of three streams of orientation to believe, the iPhone's compass and the
places its offset is sampled, the declination, the hand turn, the smoothing, the page's clock and
observer, the history entry that makes Back close the view, the inert page behind it, the globe
left undrawn, the screen kept awake. A second controller would carry a second copy of each, and a
difference between two copies is a fault that nobody sees until a phone is in a reader's hand. So
the radar view is `open({ mode: 'radar' })`: a `data-mode` on the view's root, which the style
sheet reads to hide the video, the lens and the corner inset's switch, and some two dozen lines of
`arview.ts` marked `CHANGED (radar view)`. Closing it puts the focus back on the Radar button, and
the checks open and close each of the two views between the other's to see that neither leaks
into it.

**The permission is still asked inside the tap.** One permission in place of two does not change
the iPhone's rule (**Asking**): `requestPermission()` is answered only while the tap is the current
user gesture. So the chunk is there, and the controller initialised, before the button is shown;
the tap only calls `open`; and the one request the radar view makes is made in the click itself,
synchronously, before anything is awaited; the check finds it in the log before `click()` has
returned. *Try
again* after a declined prompt asks again inside its own tap, and a browser with nothing to ask
for (Firefox, Samsung Internet) is asked for nothing and the view runs.

The Radar button is 44 px high and about 50 wide. Under `(pointer: coarse)` the stage's *Report ↓*
link gives up 60 px of its right to make room for it (56, with less padding, at 340 px and
narrower), so that at 320, 360, 390 and 768 px the link, the two buttons and the tabs cross
nothing and the page is no wider than the screen.

##### Aim: the camera or the head

The crosshair shows where the rear camera points. That is right for a phone held up to the sky and
no use to one laid flat, which looks at the ground, where below −85° the crosshair is left out. A
phone held like a compass, or laid on a table, has another end that points somewhere useful: its
top edge. So there is a switch among the tools, **Aim: camera** or **Aim: head**, in the AR view
and the radar view alike, and the radar's crosshair follows what it says. In the radar view the
first row and the words that steer follow it too. In the AR view the picture and the sky drawn over
it stay the camera's, as they must, and the View row adds where the head points ("… · head 302°
WNW · 59° up").

The head is the phone's own top edge, the device's +y axis, whichever way the screen has turned,
and not the screen's up. Held upright the head points at the zenith and the camera at the horizon;
laid flat, face up, the head points along the horizon, at 360° − α, since α grows
counter-clockwise (α = 40 is a head at 320°, north-west), as a compass needle does. The screen's up
is a different edge of the phone each time the system turns the picture, which it does at a moment
of its own choosing, so a crosshair that followed it would jump by 90° with the phone where it was.
The head is the phone's, the same in all four rotations of the screen: the check takes one pose with
the screen turned through 0°, 90°, 180° and 270°, and wants the same head each time to 0.01°. The
floor of 85° below the horizon applies to the head as it does to the camera: a phone upside down,
its top edge at the ground, draws no crosshair, and the row says *straight down*. Near the zenith
the head has no azimuth, and the crosshair sits at the plot's centre (a phone held upright says
*straight up*), which is accepted.

The choice is kept in `gt.araim`, as `head` when the reader has chosen it and `camera` when they
have chosen it back; it is written on the press and by nothing else (opening, using and closing
the views writes nothing), and anything else found there is the camera. The button keeps the width
of its longer label, so that its neighbours do not move under a finger when it changes.

**The head has a smoother of its own.** The view smooths the pose before it draws it: the camera's
axis and the picture's up are blended, with a time constant that follows the speed of the vector
being held, 0.12 s below 20°/s and 0.03 s from 90°/s up, so that a still phone is steady and a
sweeping one does not lag. Taking the head out of that smoothed pose is wrong exactly where the
head matters: a phone laid flat and spun barely moves the camera's axis, which goes on pointing at
the ground, so the smoother takes the phone for still and uses its slowest constant while the head
sweeps the horizon. Measured in a model (the page's own smoother, stepped at 60 Hz, a phone laid
flat and turned about the vertical at 180°/s) the head taken from the camera's smoothed pose
trailed its true direction by about 20° and the camera's axis by nothing. So the head is smoothed on
its own, by a second smoother that holds the head, with the camera's axis (square to the head) for
its up, and takes its time constant from the head's own speed; in the same model it trails by about
4° at 180°/s. Both are snapped when the screen turns and reset wherever the pose is reset. The
suite settles each pose before it reads it and does not time a spin, so that figure is the
model's, not a check's. A phone laid flat and spun with Aim: head sweeps the crosshair round the
rim like a compass needle, and that is what it is for.

##### Snap

**Snap**, the first of the tools, takes one picture of what the screen shows, without the buttons,
and hands it to the reader. It is in the AR view and in the radar view, and is dimmed until the
first reading arrives, since before it there is nothing to take a picture of; it is dimmed again
after a failure, and while a picture is being made, which includes the time the share sheet is
open, so that a double tap makes one file.

**What is in it.** With the camera live it is a JPEG, quality 0.92, of the screen's size at the
view's pixel ratio, which is the device's up to 2 (780 × 1688 on a 390 × 844 screen at a ratio of 2,
and the same at 3): the camera's picture laid as
`object-fit: cover` lays it, cropped to the screen's shape and not letterboxed, the sky over it and
the radar at its box. Without a camera picture (the radar view, or a camera that is declined or in
use) it is a PNG of the sky as drawn (in the AR view over the drawn sky, L91) and the radar, on the dark ground `#05090C` where nothing is painted. A strip
of three lines of light text on a dark band goes along the foot: the spacecraft and where it was
("KNACKSAT-2 · 122° ESE · 30.7° up · 670 km", or how far below the horizon); the observer's name,
coordinates and the view's instant in UTC ("Bangkok · 13.75° N 100.52° E · 09-13 08:00:40Z · sim
time", or *live*); and where the phone is aimed, by which aim ("Camera 122° ESE · 31° up", "Head
302° WNW · 59° up"). With no compass the aim line ends "· no compass": the status line that says
north is a guess is not in the picture, and the bearing would read as a fact. A line too wide for
the picture is set smaller, down to 72% of its size, and squeezed only after that. Held sideways
the radar stands 12 px up from the foot, where the strip would cover the plot, so the strip goes
along the top when the radar reaches into the foot and there is room above.

The file is `sattrack-sky-<site>-<yyyymmddThhmmssZ>.jpg`, or `sattrack-radar-<site>-….png` for the
radar view. The instant is the moment the picture is made, by the browser's clock (the caption's
is the view's own, which on a rehearsed pass is the pass's), and the site's name is cut down to what
a file name can hold: ASCII, lower case, single hyphens, 24 characters at most, *site* if nothing
is left, so that nothing a reader types into the observer's form can make a path
(`../../Etc/Passwd` is `etc-passwd`).

**JPEG or PNG.** A camera's picture is a photograph, which is what JPEG is for. The sky, the radar
and the words are thin lines and letters on a flat ground, which JPEG rings round and PNG keeps
exactly (the suite's pictures of that kind are about 130 KB at 780 × 1688). So the type follows
what the picture holds: a JPEG when there is a camera's picture in it, with the lines drawn over it
at its quality, and a PNG when there is not.

**Where it goes.** Where the browser has a share sheet that takes files (`navigator.share`, with
`canShare` saying yes to this file) the picture is handed to it, and what is chosen there, Save
Image, a message, a cloud drive, is the reader's: the page does not see it. A reader who closes the
sheet has cancelled, which is not an error and is not said. Where there is none, or the browser
refuses (a share that throws anything but a cancel, `canShare` saying no, or no `canShare`), the
picture is a download into the phone's own storage: a link made inside the view, since the rest of
the page is inert while the view is open, clicked and removed at once, and its address let go after
30 s. The status line says which, "Picture shared.", "Picture saved as <the name>. Look in this
phone's downloads." or "The picture could not be made (why).", in a place of its own above the
camera's standing message and *Use my location*'s answer, which a save must not hide behind. A
picture being made when the view is closed is dropped: nothing is handed over, and nothing is said
when the view is opened again. The focus comes back to the button afterwards, if it was on the
button when the picture was asked for, nothing has taken it since and the view is still open (a
disabled button drops it to the page, where Escape no longer reaches the view).

**What the page now says about the picture.** The view used to say that the camera's picture is
never drawn into a canvas, read back or captured. That is no longer true, and what is true is this.
The picture is drawn once, when the reader presses Snap, by one `drawImage` of the video into a
canvas that `snap.ts` makes for the purpose, which is never put in the page and is let go once the
picture is encoded. The view's own canvases, the sky's and the radar's, which are drawn every frame,
never hold it. Until Snap is pressed nothing draws, reads back or captures the picture, as before.
The page sends the file nowhere: it makes no request in the press (no fetch, XHR, beacon or socket)
and stores nothing (not in `localStorage`, session storage or a database), and the file is in the
page only as the blob it hands over and, for a download, the address of that blob, which is let go
after 30 s. What happens after that is the reader's choice, the share sheet's where there is one.
The caption carries the observer's name and coordinates, and the UTC instant, into the file the
reader keeps: after *Use my location* the coordinates are the phone's own, to a hundredth of a
degree, and Snap then puts them in every picture.

These claims are kept by `verification/suites/verify-ar-snap.js`, with a census of the ways a picture can
be used (**What is checked**, below), and `tests/lib/snap.test.ts` (17 tests) holds the file's
name, the cover rectangle, the order things are drawn in, where the strip goes, the 72%, the three
ways of handing over, and the aim vector.

##### The clock and the observer

There is one clock. Opened on the present at 1×, the view stays on it: the console's clock is
capped at a quarter of a second a frame, so a phone locked and unlocked would otherwise come back
behind, and whenever the clock is more than a second from the present the view puts it back.
Opened on a scrubbed or sped-up clock, it
draws that instant, says "sim time · the sky at 09-30 01:54:51Z, 12h 47m ahead · not the sky
above you now", and offers *Go live*, which puts the clock on the present at real time, moving the
analysis window only if the present has left it; a pass can be rehearsed on the real sky that way.

The observer defaults to Bangkok, wherever the reader is. When the phone's time zone differs from
the observer's by an hour or more the view says so ("The sky is drawn from Bangkok, and this
phone keeps UTC+1. If you are not there, every direction here is wrong"), and *Use my location*
moves the observer to the phone through the same path as the console's own. It cannot tell two
cities in one zone apart, which is why the title always names the observer.

##### What it costs

While the view is open the WebGL globe draws nothing and its labels are not laid out (the check
counts no render calls in 20 frames under the view, and some within 20 frames of closing), and the
screen is kept awake, since a phone held up to the sky is not being touched. Closing it, by
*Close*, Escape, the phone's Back or leaving the page, stops the camera and removes every listener
it added. The view never draws the camera's picture into the sky's canvas or the radar's, reads it
back or captures it; **Snap** draws it, once, for the one picture the reader asks for, into a
canvas of its own. The view keeps up to four choices in `localStorage`, each written only when the
reader makes it: the lens (`gt.arlens`, by a pinch, the slider or *Reset lens*), whether the radar
is shown (`gt.arradar`, by *Radar*), what its crosshair follows (`gt.araim`, by *Aim*) and what the
atlas draws (`gt.arsky`, by *Layers* and *Night*); beside them it keeps the bright satellites' element
sets it fetched (`gt.arsats`, used for three hours). *Use my
location* goes through the console's own path, which saves the observer there as well, and which
never writes it into the address bar.

##### What is checked, and what is not

`GT_TARGET=new npm run ar` checks the maths in node (the frame against the spec's worked poses,
2000 random ones, the projection, the Sun against a separate derivation, the iPhone's compass
fusion, the ticks, and the magnetic model against NOAA) and then drives the production build,
served over http, in Chromium phone contexts with the permissions, the camera, the page's
visibility and the sensors mocked, on a clock of its own (see **Running it**): the order the tap
asks in, the marker on the spacecraft to about 1e-12 px, the pointer's words, every refusal's
sentence, the phone held sideways, the globe paused, closing by *Close*, Escape and Back, an iPhone
finding north, the radar, the radar view with its aim switch and its four tools (below), a phone in
London with the observer in Bangkok, and a phone with no WebGL. Snap has a suite of its own, after
these. It was run against three deliberate faults, and each was caught: the declination's sign
flipped fails 10 of its checks, the camera asked for before the motion sensors fails the order check,
and the screen's rotation ignored fails both sideways horizons, 220 px out of level. Its events are
synthetic, so it proves the maths and the wiring, not a phone's sensors. What only a phone can show
is left to a checklist: on iPhone Safari, an iPhone home-screen app, Chrome for iOS, a Pixel's
Chrome, Samsung Internet and Firefox for Android, covering the first tap, a refusal and Try again, a
declined camera, locking and unlocking, turning sideways, pointing at the Sun and at a landmark of
known bearing, and, for the radar, whether it can be read in sunlight; for *Aim: head*, whether a
phone laid flat and turned follows a real compass's needle; for Snap, what each phone's own share
sheet offers for a file (the suite's is a stand-in that records the call, and its camera is one
colour); and what a notched iPhone's safe-area insets do to the tools held sideways (the suite's
phones have no insets).

The suite has 278 checks and takes about five minutes (5 min 21 s in its last run on its own, nearly
eight in one run of the whole set). 120 of them also run on the old page, which
has no radar: the maths in node (46), the phone (55), the iPhone (5), a phone in London (10), no
WebGL (2) and the desktop (2). The other 158 run on the rebuilt page alone, the radar's part (67)
and the radar view's (91). `GT_AR_ONLY=radar` runs the maths and the radar's part alone, in about
half the time, and `GT_AR_ONLY=radarview` the maths and the radar view's part. The radar's plot is
written out in the checks (its side, its transform, its colours), not read from the code, and what
is compared with it is the radar canvas's own pixels as well as where the page says it drew: the
disc, the crosshair and the spacecraft; the crosshair on the rim below the horizon and left out
within 5° of straight down; the highest point a ring and the spacecraft the one solid dot; AOS* and
LOS* on a pass the window cut off at its start and at its end; where the radar is held upright and
held both ways sideways, and that on a small phone, with Align open, and under a status of four or
five lines, it is clear of every bar and control or is not shown; its height as the readout grows
and shrinks; the pointer and its words off it; the *Radar* button and what it keeps; and that the
radar never reads the camera's picture. Seven of its rules were each taken out of a scratch copy of
the build in turn, and each was caught: the crosshair left out beside straight down, the starred
ends, the hollow ring, the room the bars leave, the height it holds, the words moved off it,
and the one row of buttons held sideways (when the three buttons were the column's; the same rule
for the four is one of the fifteen below).

The radar view's part (the button; the camera never asked for; the radar as the page; its states
and failures; the words; the aim; an iPhone; the four tools held sideways) is worked out in the
suite as well, and above all the head's direction, from the W3C angles themselves: the device's +y
axis for Rz(α)·Rx(β)·Ry(γ) is [−sin α cos β, cos α cos β, sin β], and the camera's is minus the
device's z. Those are compared with what the page aims along for eight poses (upright, laid flat at
two headings, tipped back 30° and 60° and forward 45°, rolled, and rolled the other way up),
and, for one pose, through the four turns of the screen; for a flat phone with a hand turn; and on an
iPhone before and after it has found north. The part holds that one tap on Radar asks for the motion sensors and never for the camera
(the call log, the streams, the video's source, every pixel of the sky's canvas, and a census of the
usual ways of using a picture, which stays empty), that opening, using, failing, retrying and
closing the radar view write nothing to storage, and that the AR view beside it is as it was. The tools are measured on the
screen: held sideways at 667 × 375, 844 × 390, 932 × 430 and 640 × 360 the four are one row in the
top bar between the title block and *Close*, each 40 px high or more and reachable, with *Go live*
in the column and the column neither grown up over the bar nor under a control; at 568 × 320 they
stay in the column. Fifteen faults were taken, one at a time, into a scratch copy of the build (the
head ignoring the screen's turn, the camera asked for in the radar view, the plot not scaled by its
unit, or filling 60% of the room, a drag taken, the focus sent back to AR, the hint said, the
opening writing `gt.araim`, the tools never going up into the top bar, the first row labelled
*View*, the words following the camera and not the aim, "on target" never said, the sky drawn in
the radar view, the head taken at a screen turn of 0, the radar's room ignoring Align), and each
was caught.

`npm run ar-snap` has 79 checks, takes about a minute (53 s in its last run on its own, 120 s in one
run of the whole set) and runs alone, and is the stage `ar-snap` of
`run.js` (in the quick set, for the rebuilt page only, since the old page has no Snap). It presses
Snap in the AR view with a live camera (A), with the camera declined and on an iPhone before it has
found north (B), in the radar view (C), and for the names, the live time, quick taps and closing
while a picture is being made (D); part E presses nothing, and wants a failed view's button dimmed.
It decodes each file in a blank page of its own, so that reading a picture's pixels is not
something the phone's page does, and what it asserts is written out and not read from `snap.ts`: the
name, the type and the first bytes (FF D8 FF, or 89 50 4E 47), the size in pixels, the colour at 197
points of the frame (the stream's, to every edge, or the dark ground), the blue crosshair at the
plot's own point for the aim, the gold of the pass on the sky and on the radar, three lines of light
text in the strip and none above it, and the words, caught at `fillText`. **The census** is what
holds the privacy statement above to what it says. It wraps the usual ways of using a picture:
drawing the video, reading the sky's canvas back, an ImageBitmap, ImageCapture, MediaRecorder, a
WebGL texture, an OffscreenCanvas, a VideoFrame, a callback for every frame, a track's frames. It
wants one press to be exactly one `drawImage` of the video and nothing else, a second press one
more, and a session that never presses Snap (the AR view with a live camera, the switches, Align,
the radar view, a failed view) to have an empty census, no download and no object URL. It wants the
page to make no request, to store no image and make no database, and the object URL of a download
to be made once and let go after 30 s. Nineteen faults were put into a scratch copy of the build in
turn (the video not drawn, the sky's canvas read back, the picture posted to a server, a wrong name,
the cover lost, the address revoked at once, the button never dimmed, a refused share dropped or a
cancel not taken for one, the sky or the radar left out of the picture, the aim ignored, ...) and
each was caught. It is a list of the usual ways, which a browser can add to, and not a proof; and
what it cannot show is what a phone does with the file.

#### Architecture: the central body is a parameter

The console was written for the Earth, and the Earth had leaked into every layer: `RE` and `MU`
at module scope in three files, every position through `satellite.gstime` → `eciToGeodetic`, and
SGP4 as the propagator. None of that was wrong; all of it was an assumption rather than a
parameter. Extending to the Moon meant turning the assumption back into a choice.

##### The seam, and why it goes exactly there

Two objects, each with one job. The Earth console runs their Earth halves as
`src/lib/core/body.ts` and `src/lib/core/propagator.ts`, moved as they were; the classic scripts
`public/core/body.js` and `public/core/propagator.js`, which hold the Moon's halves too, stay for
`moon-track.html`, and `tests/lib/core-equivalence.test.ts` holds the two copies of the Earth half
to the same bits, on the constants, on the frame maths and on the track of every element set in the
catalogue.

**`core/body.js`** holds what is a property of the *central body*: where the prime meridian is now, how to
get from inertial to body-fixed, the sub-satellite point, look angles from a surface site, plus
the constants that used to be globals.

**`core/propagator.js`** holds what is a property of *how an object moves*, behind a single interface:

```
track.at(ms) -> {r, v} | null      body-centred inertial, km and km/s
```

That split is forced by a hard fact rather than chosen for tidiness. **SGP4 is defined only for
Earth satellites described by TLEs, and there is no lunar analogue.** Celestrak's own catalogue
record for LRO settles it:

```
LRO,2009-031A,35315,PAY,+,US,2009-06-18,AFETR,,,,,,,NEA,MO,ORB
```

`PERIOD`, `INCLINATION`, `APOGEE` and `PERIGEE` are all blank; `DATA_STATUS_CODE = NEA` is *No
Elements Available*; `ORBIT_CENTER = MO` is the Moon. Asking for its elements returns `No GP data
found`. Celestrak's documentation explains why: the SGP4 assumptions "are completely invalid when
applied to other celestial bodies". The theory hard-wires Earth's μ, Earth's J2/J3/J4 and an
Earth-fixed frame, and a TLE has no field in which to say what it orbits.

The propagation half of this program could not port, and the interface had to sit
above it.

Three things fell out of the work:

- The four propagation adapters (`sampleMs`, `sample`, `elevationAt`, `stateAt`) were the same
  three lines written out four times, each calling `satellite.js` directly and each closing over
  the observer. They are one place now (`src/lib/analysis/engine.ts`).
- Two latent Earth gates would have broken the second body without a word: `orbitviz` rejected any orbit
  with `a < RE*0.9` (a 1829 km lunar orbit fails that by a factor of three, and the whole element
  panel would have vanished with no error) and carried a *second* hard-coded μ.
- `earth/orbit3d.js` (now `src/scene/orbit3d.ts`) needed less work than expected. Its scene unit
  was already one Earth **radius** rather than one kilometre, so every geometry literal in it
  (sphere 1, atmosphere 1.022, track 1.004, footprint 1.006) is body-relative already and survives
  the swap untouched.

##### The gate

A refactor is judged by its diff, since the errors this code has
had were invisible ones. The Kozai semi-major-axis error was 512 m. The culmination bug
hit 15 satellites out of 309. Neither would survive contact with a screenshot, and both would pass
a "looks the same to me".

`verification/gate/snapshot.js` drives the **real page in a browser** rather than a re-implementation
(since the rebuild, the production bundle that `npm run build` makes, served over http) and reads
full-precision values through a `window.__gt` test surface instead of scraping rounded text. The
surface is `src/testing/surface.ts`, a lazy chunk the page fetches only when `window.__GT_TEST__` is
set before it loads, so no visitor's bundle contains it. 38 satellites spanning LEO,
sun-synchronous, GEO, HEO and a decaying object, at two window spans: all six elements and every
derived quantity, every AOS/LOS to the millisecond, culmination, azimuths, range, visibility
totals, and 100 fixed sample probes each.

**67,488 values, bit-identical**, across `index.html`, `earth/orbit3d.js` and `earth/orbitviz.js`
when the central body became a parameter, and again, against the same baseline, across the rebuilt
console. `npm run gate` builds the production bundle, takes the measurements again in a real
browser, compares them with `verification/gate/baseline.json` with `===` and prints `BIT-IDENTICAL`.
`npm run gate:lib` takes the same measurements of the library bundle alone, in a blank Chromium
page with no app and no server, in seconds. It is Chromium and not Node because the baseline was
made in Chromium: the same bundle in Node 23.5 differs from it in 364 values by up to 1e-14, V8's
`Math` functions differing in the last bits, and in Chromium it is bit-identical.

Two reproducibility rules, both learned by getting them wrong first: the window start is a fixed
instant and never `Date.now()`; and the network is blocked during a run, because the live
element-set refresh (`refreshTLE()` on the old page) would otherwise rewrite the element set
mid-snapshot and the "baseline" would depend on what CelesTrak served that minute.

The baseline is the old page's answer, and it is written only from the old page:
`snapshot.js --write-baseline` refuses unless `GT_TARGET=legacy` is set, and the old page is the
tag `legacy-earth-console`, `main` at `4eadd7a`, the last commit before the rebuild
(`git worktree add legacy legacy-earth-console` puts it where the harness looks). `regress.js` takes the measurements in memory and compares them there, so
a failing run cannot overwrite the baseline it is being judged against.

A gate that has never failed is not a gate, so it was checked against a deliberate fault:
perturbing Earth's radius by **10 cm** produced 77 differences, down to 1.5e-9 relative in derived
quantities like the access half-angle. The only diffs during the actual refactor were the observer
gaining `name` and `tz` fields (which retired a duplicate `ICT` constant), and the baseline was
re-taken only after confirming no numeric value had moved.

```
npm run gate        # build the production bundle, measure it, assert bit-identical
npm run gate:lib    # the same measurements of the library bundle alone, in a blank Chromium page
GT_TARGET=legacy node verification/gate/snapshot.js --write-baseline    # only ever from the old page
```

#### Orbital decay and remaining life

KNACKSAT-2 is falling. The drag term in its TLE is three orders of magnitude larger than a
sun-synchronous imager's, and CelesTrak's record shows the mean altitude going **418.6 km → 362.9 km between
5 Feb and 13 Sep 2026**: 55.7 km in 220 days, and accelerating. The page estimates when it runs
out of altitude.

##### Where the history comes from

`celestrak.org/NORAD/elements/graph-orbit-data.php?CATNR=<id>` returns an HTML page with the whole
run of mean elements embedded in one `plotData` string: date, RAAN, inclination, argument of
perigee, SMA, eccentricity, for every element set CelesTrak has held. For KNACKSAT-2 that is 534
rows. The "SMA" column is the mean **altitude** a − Rₑ, not the semi-major axis. The page keeps
each row's date, mean altitude and eccentricity, and its inclination and RAAN for the comparison
below; not the argument of perigee. It sends `Access-Control-Allow-Origin: *`, so the browser can
read it without a backend.

The page asks its own cache API first, `/api/history/<id>`, if one answers as itself (*Staying
current* says how that is judged), and CelesTrak directly when none does, or when the one that does
cannot reach CelesTrak itself. Both read the page with one function (`shared/plot.ts`), so the
bounds and the answers below are the same either way. Neither the direct request nor that function
is in the code every visit downloads: the request is a small chunk of its own, fetched at the first
history it has to ask CelesTrak for, and the function comes with the decay model's chunk, which the
first screen fetches anyway (`CHANGES-FROM-LEGACY.md`, L68). The cache keeps a history for twelve hours,
and if it reports that CelesTrak did not answer inside its own 70 seconds, that is the answer: the
page does not wait a second time.

Rows are read between 80 km and 400,000 km of mean altitude, bounds meant to throw out garbage
rather than orbits. The ceiling was 60,000 km, which threw out every row of every high eccentric
orbit (XMM-NEWTON's mean altitude is 60,550 km, the Cluster II spacecraft's about 65,600), and the
page then said CelesTrak had returned no history or could not be reached. It now says which of six
things happened: no answer inside 75 seconds, a request that failed outright, an HTTP error, an
answer with no history in it, a history with no rows, or rows that all fell outside those bounds.
The first four offer a retry; the last two are answers, and do not.

It is also **slow, and not predictably so**, because the archive is rebuilt on each request. The
first measurement was about 35 seconds per object. On 25 September 2026 the ISS and
KNACKSAT-2 took 25 s and more than 90 s; on 27 September the same two took 24 s and 2 s, and 6 s
and 2 s when asked again a minute later. The page gives up at 75 s. So the fetch
does not fire when you pick a spacecraft: clicking through the catalogue could queue a dozen
minute-long requests against someone else's server. There is a button, one shared request per
object, and a 12-hour cache, and the page quotes the range rather than a typical time.

##### Why not extrapolate the line

A straight line through the observed drop always over-estimates the remaining life, because decay
accelerates: the object falls into denser air, so it falls faster. For a near-circular orbit

```
da/dt = -rho(h) * B * sqrt(mu*a),    B = Cd*A/m
```

The **shape** of rho(h) comes from the standard piecewise-exponential atmosphere (US Standard 1976
+ CIRA-72, Vallado Table 8-4); the **amplitude** and the unknown ballistic coefficient are
calibrated from the object's own history. Only the ratio rho(h)/rho(h_now) is taken from the model,
and that ratio is far better known than absolute density, which matters because density at 400 km
swings by an order of magnitude over a solar cycle.

That has a consequence worth stating plainly: **the absolute density scale cancels out.** Multiply
rho by *k* and the calibration divides B by *k*, leaving the forecast identical. An "uncertainty
band" built by scaling density up and down is therefore exactly zero wide. The first version of
this printed such a band, 85 to 341 days, before that was checked. It was meaningless.

Three implementation details that each changed the answer:

- **Integrate in altitude, not time.** The last 40 km are covered at hundreds of km/day, so a fixed
  time step overshoots the surface and the integration blows up mid-plunge. Marching down in
  altitude is unconditionally stable and lands exactly on the threshold. It also needs a floor
  guard: once the remaining gap falls below the ULP of the radius (~1e-12 km in LEO), subtracting
  the step is absorbed by floating point and the loop spins forever.
- **Calibrate exactly, not by a mean-altitude rate.** Time is inversely proportional to B, so one
  integration at B = 1 and a divide reproduces the observed drop with its curvature intact. Pinning
  a straight-line rate to the window's mean altitude is fine while the curve is flat and wrong once
  it steepens, which is when the forecast matters. This cut the 30-day-out mean error from
  **108 days to 3**.
- **Fit the solar trend.** A second parameter, a log-linear density trend standing in for the solar
  cycle, read off the object's own record. KNACKSAT-2's fit says the atmosphere is thinning at
  0.32 %/day (cycle 25 is past maximum), so its observed decay rate has risen only
  ×1.21 over 220 days where a fixed atmosphere predicts ×2.15. Until L111 the fit had two slips of
  arithmetic: it took the drop between the middles of the record's first and last eighths as the
  drop over the whole of it, and read the model's curve at the next stored point, up to 4 km low,
  not at the element set's own time. On a made-up record without noise, 180 days from its end, the
  date came out five to six weeks early. It is now within two days there out to a year
  (`tests/lib/lifetime-trend.test.ts`).

Re-entry is called at 120 km. The exact threshold barely matters: 100 km and 150 km move a 170-day
answer by 0.16 days, because by then the object has hours left.

##### How well it works

Validated against objects that **have re-entered**, with decay dates from the CelesTrak SATCAT.
The history is truncated at a fixed lead time, the predictor is run on what remains, and the answer
is compared with what happened:

| Lead time | One fortnight: n | Median error | Half-IQR | Other dates: n | Median error | Half-IQR |
|---|---|---|---|---|---|---|
| 30 d | 22 | +7 d | 2 d | 8 | +4 d | 12 d |
| 60 d | 22 | +10 d | 5 d | 9 | +12 d | 19 d |
| 90 d | 21 | +22 d | 7 d | 9 | −6 d | 24 d |
| 120 d | 22 | 0 d | 6 d | 8 | −13 d | 27 d |
| 180 d | 22 | **−45 d** | 10 d | 8 | **−49 d** | 32 d |
| 270 d | 21 | **−157 d** | 10 d | 7 | **−131 d** | 60 d |
| 365 d | 21 | +30 d | 47 d | 6 | −133 d | 97 d |

The first set is the 24 objects this was first measured on, which all came down between 28 August
and 12 September 2026. The second is eleven pieces of debris, the first eleven of 42 drawn at random
from the SATCAT's debris and rocket bodies that came down between April 2025 and December 2026 (then
CelesTrak began to take over half a minute to answer, and was left alone). Both were run on
28 December 2026 with the mended fit (L111). Two of the 24 are too eccentric to get a date, and two
of the eleven never got one: their records show no decay to measure, or end months before it. At 365
days the fitted trend gave no date for 20 of the 21 in the first set and 3 of the 6 others, since its
projection never comes down, so that row is mostly the still-air model's.

**What mending the fit changed, and what it did not.** On the same records the old fit's medians
for the first set were +12, +11, +6, −20, −66, −146 and +45 days. The middle error, early or late,
over both sets, with the still-air date's beside it (the page prints both, and headlines the trend's):

| Lead time | Old fit | Mended fit | Atmosphere held still |
|---|---|---|---|
| 30 d | 11 d | 7 d | 2 d |
| 60 d | 16 d | 14 d | 11 d |
| 90 d | 16 d | 24 d | 10 d |
| 120 d | 22 d | 15 d | 25 d |
| 150 d | 50 d | 29 d | 53 d |
| 180 d | 68 d | 50 d | 60 d |
| 225 d | 112 d | 113 d | 69 d |
| 270 d | 145 d | 155 d | 108 d |

At four to six months out the mended fit is nearer than the old one for 20 to 24 of the 30 objects.
At three months it is further off, and at nine no nearer. What is left is not arithmetic: the density
goes on changing, but not at the rate of the last 220 days. Up to three months out, and again at
seven and a half to nine, holding the atmosphere still did better than fitting its trend; only at
four to six months did the trend earn its place in the headline. That choice is left as it was.

A table by lead time tells a reader nothing they can use, because the lead is what they do not know:
nine months out the method gives a date some four months away. So the page now goes by the length
of the forecast it is showing. Over leads of 15 to 600 days, in steps of 15, the same 31 objects gave:

| The forecast is for | Half of them came down | The middle one |
|---|---|---|
| under 60 days | 7 days before the date to 15 after | 3 days before |
| 60 to 90 days | 12 days before to 75 after | 2 days before |
| 90 to 220 days | 20 to 148 days after | 84 days after |
| 220 to 330 days | 49 to 265 days after | 165 days after |
| 330 days or more | not a forecast: half are wrong by more than 112 days, one way or the other | |

Usable to about two months. From three months on it runs **months early**, and past eleven it is not
a forecast at all. The page says which of those regimes it is in rather than printing one number and
leaving the reader to assume it means the same thing at every range. For three to seven months it
also gives the months those figures move the date to. The headline stays the model's own figure, and
a month is as fine as so few objects will bear. For 220 to 330 days it gives the direction alone (147
of those 171 forecasts were early), because the size is set by where the leads stop: the middle one
came down 57 days after its date with leads to 450 days, 66 with leads to 500, 96 to 550 and 165 to
600.

The two models are named on the page, fixed atmosphere and fitted trend, with the headline the
second. It used to say both "bracket" the date and label the band between them on the chart
"estimator spread", which reads as an uncertainty band. It is how far the two models disagree, and
the chart now says so: for a forecast of three to seven months the backtest put the truth 84 days
past the headline in the middle, outside that band whenever the atmosphere is thinning.

**The validation set's own limitation, since it bounds everything above:** 22 of the 31 objects
re-entered within one fortnight, so they met the same solar weather on the way down. Their errors are
correlated, the tight half-IQRs in the first set are an artefact of that rather than evidence of
precision, and the measured bias partly reflects one phase of one solar cycle. The other nine are
too few to settle it, and all debris. CelesTrak's page holds a history from the end of June 2024 at
the earliest, so a decay in the last months of 2024 can be tried only at short leads. `npm run
backtest:decay` prints these tables from history pages saved in a folder; it fetches nothing. The
run of that day is in `verification/fixtures/decay-backtest.txt`, object by object, and a unit test
holds the page's words to it.

One thing the tables deliberately leave out, because it would flatter the method: running the
predictor on each object's **full** history reproduces its real decay date to ±1 day. That is not a
forecast: those histories run to within a day of re-entry, when the object is already near 150 km
and falling fast. It confirms the endgame integration, nothing more.

##### What it refuses to answer

A drag model applied to a spacecraft under thrust produces fiction, so the estimator checks first:

- **Boosted**: sustained rises in the record. PROGRESS-MS 33 climbed 271 → 420 km before its
  deorbit burn and is declined outright: its re-entry was a decision, not a deadline.
- **No measurable decay**: station-kept, or too high for drag to bite.
- **Too little history**: under ~25 element sets or 45 days, TLE scatter swamps the trend.
- **Eccentric**: a median eccentricity above 0.02 over the last 45 days. The model applies drag at
  the mean altitude, where a near-circular orbit spends its time; an eccentric one loses its energy
  at perigee, a·e lower, which at e = 0.02 is about 135 km down in low orbit, where the air is ten
  to twenty times denser. Eccentricity was read with every row and never used: ION SCV-016 (e 0.057,
  perigee 303 km, mean altitude 711 km) got a date, and SLS DEB (e 0.15) and OV3-3 (e 0.10), whose
  mean altitude sits above the 1,000 km top of the density table, were "no measurable decay", SLS
  DEB with 25 km of mean altitude gone in its last 45 days. The page now gives the perigee instead,
  from the latest element sets: under 120 km it says the object is re-entering, above 1,000 km that
  drag is not what is moving the orbit, and between the two that a circular-orbit date would answer
  the wrong question. The eccentricity it quotes for that refusal is the 45-day median it was made
  on, not the latest set's, which for an orbit rounding out can already be under 0.02. KNACKSAT-2,
  at e 0.0008, and every near-circular object take the same path as before, to the bit.

  How an eccentric orbit comes down depends on its apogee, and the page says which case it is in.
  With a low one, drag shapes it: it comes down apogee first, perigee holding nearly still until it
  is close to circular, and forecasting that means integrating on perigee height, which is not done
  here. ION SCV-016, OV3-3 and SLS DEB, apogees 1,100 to 2,800 km, each kept perigee within 3 km
  over their last 180 days while apogee fell by 30 to 250 km. With a high one it does not hold. The
  Moon and the Sun pull harder on a larger orbit while the J2 precession that averages their pull
  away slows, so the swing they give perigee grows roughly as the sixth power of the semi-major axis:
  CLUSTER II-FM8's perigee fell 1,340 km in its last 180 days, to below the surface, and a dead
  high orbit usually comes down when they lower perigee into the air. The first version said
  "apogee first" for every eccentric orbit with a perigee between 120 and 1,000 km, including
  ARKTIKA-M 1 on a Molniya orbit (perigee 789 km, apogee 39,572 km); it now says it only below a
  5,000 km apogee, where the swing is a few km, and above that says the Moon and the Sun move
  perigee as well, which a drag model does not see. The same split applies above 1,000 km, where
  every such orbit was told the Moon and the Sun were moving its perigee. The line between the two
  cases is not sharp (near the critical inclination of 63.4°, where perigee stands still, their
  pull accumulates even on a smaller orbit), and 5,000 km sits on the low side of it.

And one answer it will not give: a date already past. The forecast runs from the last element set
in CelesTrak's record, and CelesTrak publishes none for an object once it is down, so a record that
ends before its own forecast date is most likely the record of one that has come down. ICEYE-X34's
panel read "2026-09-14", "0 days from the last element set", eleven days after that date, over the
within-three-weeks backtest line. It now reads **Probably re-entered**, with the forecast date and
how long ago it was, and no accuracy claim: the backtest measured dates still to come.

##### Comparing with other spacecraft

Under the chart and its panel, which stay as they are, **Compare with other spacecraft** opens a
panel with a chart of its own: the selected spacecraft and the ones you add, each one's mean
altitude history and its forecast to 120 km, on one time axis. The button is a disclosure (Tab
reaches it, Space or Enter opens and shuts it, and it says whether the panel is open); shutting the
panel keeps the list.

**Add spacecraft** opens a search of the catalogue, the picker's own (words in any order or a NORAD
number, the spacecraft you watch first when nothing is typed; not the other names, L61). Enter or a
click adds the highlighted row and leaves the search open with what you typed, so several can be
added from one search; a row already in the comparison, or the selected one, says so and is not
added twice. **Add watched (10)** adds every watched spacecraft not yet listed. The list keeps up to
50.

Up to seven are drawn in colour, besides the selected one in the page's cyan, a heavier line drawn
last; the rest are thin grey lines, there for context. A row's square turns its colour on or off;
the eighth is refused with a sentence that says to turn one off first. A spacecraft keeps its colour
until you turn it off or remove it, and a freed colour goes to the next one turned on, so the lines
already drawn never change colour. Nothing above 2,000 km of mean altitude is drawn (drag does not
matter there, and one such line would flatten the others), nor a history too short or with nothing
in it to fit; the row says which. The chart is fitted to the lines in colour: it shows at least a
year of their past, or as much past as it shows future, and runs to the latest re-entry drawn; the
grey ones are cut at its edges.
With four or fewer lines in colour (the selected one's included) and room for them, each is named at
its last element set, unless two names would sit too close, in which case none is. Under the
pointer, a line across the chart and a box beside it give the date and each coloured line's
value there (the altitude, or what **Show** below picks), highest first.

**Range** picks what the chart spans: Auto (the fitted frame above, the default), the last 30 or 90
days or year of history up to the newest element set, or All. **Show** picks what it plots: mean
altitude, mean perigee or apogee altitude (from the mean elements), the decay rate (the section's
45-day measure at each element set), eccentricity, orbital period, mean motion, inclination, or the
RAAN offset from the selected spacecraft: each element set's right ascension of the ascending node
less the selected one's at the same instant (read between its two nearest element sets, when they
are ten days apart or less), wrapped to ±180°, so the selected spacecraft is the line at 0 and two
planes drifting apart show as lines leaving it; a line breaks where its offset wraps. Only mean
altitude, period and mean motion have the dashed forecast. A history your browser cached before
the page kept inclination and RAAN has neither: while Show is either, its row says it is not in
that cached history, and nothing is fetched for it; its next fetch, once its twelve hours in the
cache are up, has them. The line over the chart names the
quantity, its unit and the dates shown. On a desktop, drag across the chart or double-click it to
zoom, and Reset zoom to go back. On a phone, tap the chart (or the slider under it) to pin the
reading, slide sideways to move it, and tap anywhere else to let it go; a scroll or a pinch that
starts on the chart leaves no reading. The slider under the chart reads every coloured line's value
at a date from the keyboard, with plus and minus to zoom (the line over the chart says so while the
slider has the focus, and the slider says the dates then drawn). Range and Show are kept with the
list, but are this tab's: another tab of the page keeps its own. A zoom is not kept.

The list under the chart is the table of the same thing, the selected spacecraft first: each row has
the re-entry date or the verdict (the section's own words, from the same history and code), the mean
altitude and the decay rate, and what is happening to its history (*Queued, 2nd*, *Fetching… 12 s*,
*Not received* with *Try again*). Eight rows show; the rest fold under *Show the other 5*, and
*Show only the first 8* folds them again.

Histories are fetched only when you ask, by the rule above: adding one spacecraft asks for its
history, turning a colour on asks for that one's, and **Fetch 7 more** or **Fetch the rest (3)**
asks for the rows that wait. *Add watched* asks only for the ones it puts in colour, and goes once
the list holds 50. No press starts more than seven requests, the selected spacecraft's own among
them when it has not been estimated (the same request as the panel's *Estimate* button, and the
panel above paints from it), and a double-click is one press (its second click would land on
whatever came under the pointer: the next row's remove button, another *Fetch*). They go one
at a time, and with the cache API answering, at least seven seconds apart (it allows ten a minute);
a history cached in the last twelve hours is drawn at once. The comparison and the panel above ask
through one history source, so the panel's *Estimate* for a spacecraft the comparison is already
fetching (one you listed, then picked) waits for that same request instead of sending a second;
its row says *Fetching… 12 s* meanwhile. A request cannot be called back: a spacecraft removed
while its history is on the way still fills the cache, and the next request waits for it (the line
under the toolbar says so, also for one added meanwhile). A line under the toolbar says what each
press did and, once the queue is through, what came in ("6 fetched, 1 not received"). Before its
first request of a run, the comparison takes the cached histories past their twelve hours out of
your browser's storage: they would not be used, and a long list asked for over many visits would
otherwise fill the storage your orbits, stars and choices share.

With a planned orbit selected the panel says only that the comparison is put away (a planned orbit
has no history and its forecast has no dates) and comes back with a catalogue spacecraft.

The list, which ones are in colour and whether the panel is open are kept in your browser under
`gt.decaycmp`, written only when you change them; reading it back fetches nothing, and a spacecraft
not in the cache waits for *Fetch*. Another tab of the page follows a change to the list. The panel
is a chunk of its own (24.0 KB gzipped), asked for at the first press, or when the section comes
near if you left the panel open; a visit that never opens it does not download it. If it does not
arrive, a line beside the button says so and asks for a reload: the browser keeps a failed download
for the rest of the page, so another press would not bring it.

`npm run decay-compare` drives all of this in a browser with CelesTrak faked per spacecraft,
counting each one's requests and how many are out at once: nothing asked for on a fresh visit, on a
reload or for a planned orbit, one request per add, never two at once, seven at most per press (a
double-click too), the colours on the canvas, the readout, the keyboard's focus, *Clear*, a failure,
a listed spacecraft picked while its history is on the way, a list nearly full, a phone (a tap, a
sideways finger and a vertical swipe on the chart), the chart's view (each range and quantity,
the zoom, the reading slider, and what is kept) and the inclination and RAAN offset (read off each
made-up plane, and a history cached before the page kept them) (about a minute).
`npm run layout` and `npm run axe` look at the panel too, open with nine rows, with its search open,
with its chart zoomed in on another quantity, and at the RAAN offset with one row's history cached
before the page kept it, on a page of their own whose storage alone holds the list and its histories.

##### KNACKSAT-2

| | |
|---|---|
| Mean altitude | 362.9 km |
| Decay rate | −0.289 km/day |
| Fitted density trend | −0.32 %/day (halving every 217 days) |
| Fit residual | 0.4 km rms, over the middle seven eighths of the sets of its last 220 days |
| Fixed-atmosphere estimate | 2027-02-11 |
| **With the solar trend** | **2027-05-02** |

Those are from its record up to 13 September 2026: roughly seven and a half months. (Before L111 the
trend read −0.24 %/day, the residual 2.7 km and the date 2027-04-16.) The trend is searched in steps
of 0.04 % a day, and one step moves a date this far out by five weeks. An independent check:
propagating the TLE forward with SGP4's own B* drag term until it reaches 120 km gives 2027-06-09, a
different method, from a different input.

All three were late. By 27 December 2026 the record had KNACKSAT-2 at 288.0 km and falling 0.97 km a
day, over three times as fast as in September, and from there the two models put it down on 19 and
21 January 2027. The September date is then over three months late, while the backtest's objects
mostly came down later than a forecast of that length, not earlier: that is what the limitation above
means.

#### Your own orbits: the planner and the Professor

Type the elements of an orbit nobody flies and the console treats it as it treats a catalogue
spacecraft: the globe and ground track, the Bangkok passes, the naked-eye verdict (on an assumed
standard magnitude), the Doppler card (which asks for a frequency, since a designed orbit has no
published downlink), both exports and the Decay section all run on it. The same drawer carries a
second panel, the **Professor**: what kind of orbit this is, whether it will survive, what the Sun
does to it, what it does over the observer and what to be careful of, in figures worked out from
what was typed, with one-click fixes that change the form and nothing else. It is for learning,
sizing and comparing orbits: the orbit is exactly what SGP4 makes of the elements, with no thrust,
no station-keeping and no radiation pressure. The limits are collected under **What is checked, and
what is not: the planner and the Professor**.

##### Opening it

The planner is not on the first screen. Its maths, the Professor, the Professor's words, the drag
integrator, the form's controller and the form's markup are six lazy chunks (`src/lib/planner/`,
`src/components/planner/`), five of them fetched when the browser is idle after the first answer, or
at once when the pill is pressed; the sixth, the drag integrator, is the Decay section's too and
comes with whichever asks first. Until they arrive the console is the console without a planner: the
pill works (it brings them in and opens the planner when they are here), the saved orbits are not
yet in the picker and the Professor's notes on the spacecraft on screen are not yet built; if a
chunk cannot be fetched the pill goes and the console is what it was (`CHANGES-FROM-LEGACY.md`, L28,
L33). Under `?tle=embedded` none of the five is fetched. The old page loaded the planner's five
scripts before its first paint.

*Plan an orbit* is a button in the header, between the observer and the theme toggle (*+ Plan* at
1,080 px and below); the count of spacecraft is the last line of the picker, the popover the page's
title opens. The picker's last row, *+ Plan a custom orbit…*, opens the planner too, and so does
Enter on a search that matches nothing (the search becomes the name); on a designed orbit so do the
header's *Custom orbit · edit* chip and *Edit in planner* under its element set, in the answer
rail's *Source* tab. It takes the room there is: a drawer in the rail's place (the rail is not shown
while it is open; `CHANGES-FROM-LEGACY.md`, L27) from 901 px wide and 561 px tall, a panel under
the globe at 900 px and narrower (the Professor beside the form from 641 px), a full-screen dialog
when the window is wide but 560 px tall or less.

The form takes a name; a starting point (the spacecraft on screen, a saved orbit, or one of eleven
presets, from an ISS-like orbit to Molniya and Tundra); the orbit as altitudes, as *a* and *e*, or
as a period, with inclination, node (RAAN or local time of the ascending node), argument of perigee
and mean anomaly; the epoch, in UTC whatever zone the browser is in; and what the craft is.
Altitudes are **mean** altitudes, a(1∓e) − 6378.137 km, so the element card, which reads them off
the propagation (section (a)), can differ by kilometres to tens of kilometres; the Professor says by
how much for the orbit typed. A name a catalogue spacecraft or a saved orbit already has is refused.

Typing is never blocked or rewritten (`97.` stays `97.`), and a starting point fills the form and
nothing else. **The console changes only on *Add to console*, *Update on globe* or *Save as new*,**
and an orbit SGP4 cannot fly is refused with SGP4's own reason and nothing kept. Notes follow 160 ms
after the last keystroke; at 500 ms the page's own pass finder runs the draft over the window on
screen, painting nothing, so the pass count and minutes in view the Professor quotes are the rail's.

##### How the elements become a TLE

The planner does not make a second kind of object. It writes the two 69-character lines a catalogue
entry has, and the existing path (SGP4, passes, exports) runs on them unchanged: KNACKSAT-2's own
two lines, sent down the custom path, give bit-identical elements, passes and ground track (all
8,641 samples, 987,552 bytes of JSON compared). The *Earth observation, sun-synchronous, 700 km*
preset (LTAN 10:30, epoch 2026-10-01 12:00 UTC) writes:

```
1 O0001U          26274.50000000  .00000000  00000-0  53966-4 0    14
2 O0001  98.2130 167.7354 0000000   0.0000   0.0000 14.56987942    04
```

Everything else the form does not supply is blanks and zeros, and the page prints the revolution
number as `n/a (planned)`. The elements are SGP4 *mean* elements, as in section (a), so a real
spacecraft's elements typed back in give the orbit SGP4 draws for it (*The spacecraft on screen*, as
a starting point, does that, with its B* worked back to an area over mass). An osculating element is
a different number (6 km in `a` for KNACKSAT-2, section (a)); there is no conversion, and one typed
in as a mean element is wrong by that much. Four traps, each measured, each with a check that fails
when it is stepped in:

- **Kozai against Brouwer.** The 14.56987942 is a *Kozai* mean motion; SGP4 turns it into the
  Brouwer `a` the card prints. Going from a typed `a` to the `n` to write needs the inverse, which
  has no closed form, so the planner iterates: five passes here, at most seven over 60,000 valid
  orbits (e to 0.995, `a` to 1.2 million km). Kepler's third law is not the inverse: on the written
  `n` it lands 2.9 km above the 7,078.137 km typed here, and at 6,878.137 km it is 6.41 km low at
  i = 0 and 3.02 km high at i = 97.8. **The verified residual:** SGP4 hands back the typed `a` to the
  rounding of `n` (eight decimals, a half-unit of 5·10⁻⁹ rev/day): 1.5 mm for a low orbit, 0.14 m at
  geostationary, 37 m at 393,200 km. That bound plus 20 % is the tolerance of every round-trip
  check; the worst measured was 0.83 of it over 5,000 random orbits, 0.75 over a 90-orbit grid and
  0.60 over 20,000 low-Earth ones, and the preset above is 0.4 mm off. The two largest orbits
  allowed (400,000 km circular; 393,200 km at e = 0.5) propagate a whole period with no refused
  sample.
- **The rounding order.** A TLE holds e to 10⁻⁷ and i to 10⁻⁴°. They are rounded first, the
  inversion runs on the rounded values, and only then is `n` rounded. Round them after the inversion
  and 7,010 of 20,000 random low-Earth orbits come back from SGP4 outside the bound, the worst at 3.5
  times it, and one golden pair of lines differs in its own text (`15.23267821`, check digit 8, for
  `15.23267823`, 0).
- **Which radius, which rotation.** WGS-72's 6378.135 km un-normalises `a`; 6378.137 km (WGS-84) is
  the datum of every altitude; each constant taken from SGP4 is compared with `satellite.constants`
  bit for bit. A repeating track needs `gstime`'s 360.98564736629 °/day, not the 360.985605 of
  `BODY.omega` (4.2·10⁻⁵ °/day off), which moves the node after 233 revolutions from 7·10⁻⁵° to
  7.5·10⁻⁴°.
- **SGP4 accepts anything.** `satellite.js` validates nothing: garbage lines read back as error 0 and
  a bad checksum is accepted. `Planner.verifyTLE` is the only guard: length, checksums, layout, every
  element read back through SGP4 within the quantum of what was typed, then SGP4 asked for the epoch
  itself and for 400 samples of one period, and the orbit refused if the epoch or all 400 are
  refused (a part of each revolution underground is a warning). The page keeps an orbit only if its
  own gate and `verifyTLE` both pass.

##### The placeholder number

A designed orbit has no catalogue number, and an invented one must not be mistakable for a real
object's. It is `O0001`, `O0002` and on: NORAD's Alpha-5 numbering, which extends the five-character
field past 99,999, skips the letters I and O (they read as 1 and 0), so no real object can carry a
number beginning with O. Digits would sit in a range this catalogue already uses: thirteen numbers
from 98247 to 99416, each with a SatNOGS downlink.

The number is never looked up; identity is the flag `custom`, not the number. A custom entry
carrying the real number 25544 still finds no downlink; one whose lines equal the ISS's is not
"docked to" it for brightness. Adding an
orbit, and the re-check after it, make **zero requests to any host** (`verify-custom.js` counts
them, the page's own cache API among them), and `fetchLiveTle` (`src/lib/net/tle-source.ts`) also
refuses anything that is not one to five digits, so a second layer holds with the first removed.
The counter only grows (clearing site data restarts it at `O0001`), and *Undo* of a delete hands
back the same number. *Copy as TLE* says that some tools want a numeric
catalogue number, so `O0001` has to be replaced.

##### Drag: area over mass, not B*

A student knows an area and a mass, not a B*, so the planner asks for the area over the mass in
m²/kg, with the drag coefficient fixed at 2.2 (shown, never typed). *What it is* fills it: *Typical
satellite* 0.0043 (the default; Cd·A/m of 0.0095), *Small satellite* 0.010, *3U CubeSat* 0.009,
*Dense and compact* 0.002, *Large satellite or station* 0.0012 (the ISS's own fitted B*, worked
back), or *Custom*. The default is measured from the embedded catalogue: its B* values, worked back
through the same conversion the planner uses the other way, give a median Cd·A/m of 0.0095 for
near-circular satellites with a perigee of 500 to 700 km. That is a middle, not a constant: 0.0078
at 300 to 500 km, 0.0150 at 700 to 1,000 km, and 0.0091 however "low orbit" is cut (1,418 to 1,466
sets). All of these are *fitted* figures, not measured ones.

SGP4 still wants a B*, so the planner chooses the one for which SGP4's decay rate at the epoch
height equals the rate of the page's own atmosphere (the table the Decay section uses),
orbit-averaged when e > 0. **No height-independent constant does that.** B* per unit Cd·A/m is
0.0506 at 360 km, 0.0368 at 420, 0.0225 at 500 and 0.0055 at 700; the textbook
B* = ½·Cd·(A/m)·0.15696615 is one constant, 0.0785, which is 1.6 times too much at 360 km, 2.1 at
420, 3.5 at 500 and 14 at 700. Against SGP4 itself (circular, 51.6°, osculating `a` sampled once per
nodal period for two days) the matched decay rate is within 0.2 % from 500 to 990 km (0.9983 to
0.9989), 0.4 % at 400 (1.0038) and 4.7 % at 300, then 1.21 at 250 and 1.17 at 200, where SGP4
treats low perigees differently. B* is not monotone in perigee: it falls to 4.18·10⁻⁴ at 150 km and
rises to 5.84·10⁻⁴ at 200 km, because SGP4 switches one of its own height parameters at 156 km.
Below a 120 km perigee it is held at its 120 km value, since an unmatched one means nothing there;
that orbit is a *Below the re-entry line* Problem and Add stays enabled. Above 120 km a B* over 0.1
is refused (*Too much drag for SGP4 at this height*) and the error offers the largest area over mass
that passes: 0.61 m²/kg at 120 km, 0.74 at 200, 1.1 at 400, 2.0 at 500, 4.1 at 600, 8.2 at 700.

**SGP4 against the physical model.** The Professor and the Decay section use one lifetime model, the
page's own atmosphere; the globe uses SGP4 with the matched B*. They agree on the rate at the epoch
and then part. Circular, area over mass 0.010, 51.6°, days from the epoch to 120 km; the model's
range is drag ×3, ×1 and ×⅓:

| Height | Model: ×3 / ×1 / ×⅓ | SGP4 reaches 120 km | SGP4 ÷ model's ×1 |
|---|---|---|---|
| 300 km | 6 / 18 / 53 | day 28 | 1.59 |
| 400 km | 47 / 141 / 422 | day 269 | 1.91 |
| 500 km | 282 / 847 / 2,542 | day 1,907 | 2.25 |
| 600 km | 1,440 / 4,321 / 12,964 | day 11,365 | 2.63 |
| 650 km | 3,089 / 9,268 / 27,805 | day 25,010 | 2.70 |
| 700 km | 6,385 / 19,156 / past the cap | after day 40,000 | above 2.08 |

The globe comes down later than the model's middle case, by 1.6 to 2.7 times here, and inside the
range, but the margin to its top is not wide: at 600 and 650 km SGP4's day is 0.88 and 0.90 of the
×⅓ figure. This comparison catches the textbook B* (the globe then falls at 650 km on day 2,522 and
at 700 km on day 3,838, below the range) but not a B* twice too big, which stays inside the range at
every height (days 14, 135, 954, 5,683, 12,505 and 27,290 at 300, 400, 500, 600, 650 and 700 km).
The rate comparison above is the sharp test.

For an **eccentric** orbit the ratio is not one-sided (area over mass 0.020, 51.6°, argument of
perigee 0):

| Perigee × apogee | e | Model's ×1 | SGP4 reaches 120 km | SGP4 ÷ model |
|---|---|---|---|---|
| 700 × 750 km | 0.0035 | day 13,301 | day 36,696 | 2.76 |
| 300 × 450 km | 0.011 | day 33 | day 47 | 1.44 |
| 400 × 800 km | 0.029 | day 669 | day 843 | 1.26 |
| 400 × 1,400 km | 0.069 | day 2,311 | day 1,733 | 0.75 |
| 500 × 1,500 km | 0.068 | day 11,812 | day 10,547 | 0.89 |
| 300 × 2,800 km | 0.158 | day 1,278 | day 477 | 0.37 |
| 300 × 5,000 km | 0.260 | day 2,824 | day 751 | 0.27 |

The globe can be faster or slower, and at 300 × 5,000 km it is below a third of the model's figure,
outside the range. `verify-planner.js` asserts that each of the last six rows lies between 0.25 and
3; the first row is in no suite. For these orbits the Decay section says "sooner or later" and calls
the comparison a rough cross-check only.

##### The Professor

Two layers, one contract between them. `src/lib/planner/advisor.ts` works the numbers out of the
elements and hands over a flat dictionary of figures (144 keys in the contract: `h_mean`, `period`,
`sso_inc`, `life_mid` …). Its rates are SGP4's own secular terms, not first-order J2, which would
put the sun-synchronous inclination 0.024° low (97.4019° at 500 km for SGP4's 97.4260°) and slide
the local time by about 4.65 minutes a year; its Sun is the page's own, so the eclipse and beta
angle quoted are the ones the globe's shading uses. `src/lib/planner/advisor-copy.ts` holds the 87
things that can be said, each a record: a condition on the dictionary, a title, a body, a basis line
and sometimes buttons. Sixty-seven are advice, in five groups (*What kind of orbit is this?* 21,
*Will it survive?* 15, *Sun and eclipse* 7, *Ground track and Bangkok*, or whichever site is set,
12, *Caveats* 12); twenty are messages about the input. There is no logic in a template, and an
item whose figure has no value is dropped rather than written with `NaN` in it.

Each item carries one of five words, a glyph (a circle with a tick, a circle with an *i*, a
triangle, a square with a cross) and a coloured border, so the scale reads in greyscale and aloud:
**Good**, **Note**, **Check**, **Problem**, **Fix this** (a Problem on an input, which stops the
Add). The panel's heading counts what is *to check*: the Checks, Problems and Fix-thises; Notes and
Goods are not in it and the spoken summary never reads them out. Eight of the sixty-seven pieces of
advice are Goods: the point is to say what is right as well as what is wrong.

The words keep to a **ladder of certainty**. *Is* means computed here from these numbers. *About* or
*roughly* means a closed form, rounded. *Usually* and *often* mean convention. *Between X and Y* is
a range, the only way a lifetime is ever written. *This page does not model* is a stated limit. A
bold figure is always a number worked out from the elements or the page's own run. The ladder is a
convention written at the head of `src/lib/planner/advisor-copy.ts`; no check reads a sentence for
the right rung. What is checked, on every item rendered with real numbers, is the rest of the voice:
a title of at most 48 characters, a body of at most 70 words (the longest is 66), no sentence past
32 words, none of fifteen words ("wrong", "obviously", "just", "guarantee" among them), no
contraction, "I" or "we", no `NaN` or hole, and that a bold figure is a number. The observer is
`{site}`, never a literal Bangkok; a check moves the observer and reads every item again.

**Fixes.** Twenty-six buttons sit on twenty-two items. A button writes the form and nothing else: it
says what it did (*Set i to 97.43 (was 51.64).*), moves the focus to the first field it changed and
offers **Undo**, one level deep. A *Raise* or *Lower* button moves the orbit the way it says by more
than 5 km (checked for every such button of every orbit rendered), and 348 buttons are applied
through the planner to confirm each is accepted and does what it promised. Heights round the safe
way, to 10 km (up for *raise to*, down for *lower to*), so a 25-year fix is never above 25 years: at
the typical satellite the mid-case 2-, 5- and 25-year heights are 443.2, 495.5 and 594.0 km, and the
buttons say 450, 490 and 590. At 550 km there is no 25-year button, since the orbit is already below
that height; *Lower it to 490 km (about 5 years)* is the one offered. Where no honest height exists
(a two-year life needs an area over mass below about 5, a 25-year one below about 0.5) the button is
absent and the item stays. A fix that resizes a sun-synchronous orbit solves its inclination again.

**The label.** The panel's name is one constant, `AdvisorCopy.ADVISOR_LABEL`, in
`src/lib/planner/advisor-copy.ts`: `'Professor’s notes'`. The heading, the region's accessible
name, the spoken summary (a separate status, 1.2 s after the last change and only when the set of
things to check has changed) and the tooltip on each *Basis* line read it, and nothing else does:
no title, body or button names the speaker or contains the label. To rename the panel, change that
one line. `advisor-copy-checks.js` and `verify-advisor.js` stub it to `Tutor` and confirm that no
string of any advice changes, and "Professor" appears once in the four modules outside a comment,
as the constant's definition. The panel's footer says what it is: closed-form estimates, good for
learning, sizing and comparing, and for a real mission a tool such as GMAT.

**On the catalogue spacecraft.** The Professor also reads whatever spacecraft is on the globe: under
*Orbital elements at epoch* a section, *Professor’s notes on KNACKSAT-2* (the name follows the
spacecraft), holds the same five groups in the same words, built by the same code as the planner’s
panel, and a link to it ends the hint under that heading. It is worked out from the spacecraft’s own
two lines, not validated first (the catalogue holds two sets with their perigee underground, which
are also the two with e above 0.9, and one with a B* of −0.27, and the Professor describes them as
they are), and the passes it quotes are the page’s own run. It has no buttons and none of the notes
that talk about what was typed; it leaves lifetime to the forecast fitted to the spacecraft’s own
history under *Orbital decay* (*Lifetime: see Orbital decay* links there), because an assumed drag
set beside that forecast would contradict it; that link, on a line of its own, is 44 px tall under a
finger, as the page's other small links are. It is built once the planner has arrived (*Opening
it*) and the spacecraft has loaded, in an idle moment (the median is 0.6 ms and the slowest of the
2,158 sets 6 ms, so nothing the console computes waits for it), and it is hidden until then, for a
designed orbit (the planner is that orbit’s panel), in the assignment snapshot (`?tle=embedded`,
where the planner is off), for good when a chunk of the planner cannot be fetched and, with a
message on the console, if building it ever fails. At the window of 2026-10-01 12:00Z, 24 h,
Bangkok, eight spacecraft (KNACKSAT-2, the ISS, SENTINEL-2A, LANDSAT 9, NOAA 20, THEOS and two
geostationary ones, which add the 225-minute note) get exactly the notes expected of them; the one
note that changes with the day is the one about the best pass of the window, which needs that pass
to stay under 60°. `verify-planner-ui.js` group 20 holds all of this.

##### Saved orbits

An orbit is kept in `localStorage` under `gt.custom`, as the typed elements and nothing derived:

```
{"v":1,"next":2,"items":[{"id":"c1","name":"Polar 600","made":1790856000000,
  "el":{"a":6978.137,"e":0,"i":97.8,"raan":120.5,"argp":90,"M":0,"epoch":1790856000000,"am":0.0043}}]}
```

No lines, number, flag or B* is stored, so every stored byte passes the same validator as the form
and the TLE is rebuilt on every read. At most **12** orbits and 24 code points of name; the
thirteenth Add is refused and nothing is evicted. A page opened with nothing saved writes nothing and
adds no request of its own, and it opens on the catalogue default, never on a saved orbit. The
saved orbits are read when the planner arrives, so for the first moments of a visit the picker lists
none of them and no Plan row: only the catalogue, after the spacecraft you watch if there are any
(the *Watched* and *Catalogue* group rows do not wait for the planner; `CHANGES-FROM-LEGACY.md`, L33
and L60). If storage is blocked or full the orbit works for the visit and the form says that it will
not be remembered.

**Validated on read.** `Planner.sanitizeStore` treats a stored record as hostile. Above 65,536
characters it is refused before parsing and dropped unread; a record that is not JSON or is of
another version is moved aside to `gt.custom.bak` (replacing an earlier one), not destroyed. An item
survives only if its id is `c` and one to four digits, its name passes the cleaner and its elements
pass the form's own validator. Only the named fields are read (no spread, no `Object.assign` from
storage), so a `__proto__` key dies. Ten poisoned stores are fixtures in node (not JSON, another
version, an array, 70,000 characters, NaN and strings where numbers go, e = 1.5, a stored TLE and
`custom` flag, a `__proto__` key and ids that are not `cN`, thirty orbits, and a name of markup, a
formula and a forged calendar line); the page's suite runs them and an eleventh, a perigee 5 km
above the ground, which the form accepts and SGP4 refuses. A name is cleaned whenever it is made:
control and bidirectional characters become spaces, a leading `= + - @ | ' "` is stripped until none
is left (a spreadsheet would run a formula), and it is cut at 24 code points.

The counter survives an empty list (`{"v":1,"next":3,"items":[]}`), or the first orbit after
deleting them all would be `O0001` again, and stops at `O9999`: past it the page says "This browser
has used every orbit number" rather than hand one out twice. **Tabs are last-writer-wins.** A second
tab takes the orbits the first one added and never removes one, above all not the one on its screen,
so an orbit deleted in one tab can come back from another tab's next save; tombstones were weighed
and left out as more machinery than twelve orbits justify. The store is per browser and per origin,
never synced: the dev server (`127.0.0.1:5173`), the preview (`127.0.0.1:4173`) and any other host
each keep a list of their own, and two builds served from one origin share it.

##### Decay for a planned orbit

A planned orbit has no history of element sets to fit, so the Decay section cannot do what it does
for KNACKSAT-2, and it makes no request. What it has is the area over mass typed and the page's own
atmosphere, **run forward three times**: the drag as typed, three times as strong, a third as
strong. The band is a factor of 3 either way because the drag as a whole, air density and the guess
about the craft together, is allowed that much, and a solar cycle alone swings the air at 400 km by
about a factor of ten. It is an assumed range, not an uncertainty, and the reverse of the calibrated
forecast in *Why not extrapolate the line*: there, fitting B to a history makes a band built by
scaling density exactly zero wide; here B is a guess, so the band is the point.

It is **never a date**. An orbit no spacecraft flies has no calendar to decay on, so the headline is
a duration (*27.5 years*), the sub-line a range (*between 9.2 years and 82.5 years after the epoch*,
for a 600 km orbit of the typical satellite), and the chart's axis is time since the epoch (`epoch`,
`+11 d`, `+22 d`, `+33 d` where the longest run is 33 days), running to the end of the longest of
the three runs so the band is not clipped. At the typical satellite (area over mass 0.0043,
circular, 51.6°):

| Height | Drag ×3 | Middle | Drag ×⅓ |
|---|---|---|---|
| 300 km | 14 days | 41 days | 4.0 months |
| 400 km | 3.6 months | 10.7 months | 2.7 years |
| 500 km | 1.8 years | 5.4 years | 16.2 years |
| 600 km | 9.2 years | 27.5 years | 82.5 years |
| 700 km | 40.7 years | more than a century | more than a century |

The model is `Lifetime.integrate` for a circular orbit (e under 0.002) and an orbit-averaged march
on perigee for 0.002 ≤ e ≤ 0.3 with an apogee up to 5,000 km and a perigee from 120 to 1,000 km; the
two agree within 1 % at e = 0.002 (0.9909, 0.9928 and 0.9933 at 400, 500 and 600 km), so nothing
jumps as the eccentricity knob crosses it. Elsewhere there is no estimate and the section says why:
a period of 225 minutes or more (the Moon and Sun, not drag, decide what happens to perigee), a
perigee above 1,000 km (above the atmosphere this page knows; a sail or a balloon might still feel
it), an apogee past 5,000 km or e above 0.3, a perigee under 120 km (*Re-entering*), or an area over
mass of 0 (*No drag*).

##### Exports and `?tle=embedded`

The CSV and calendar of a designed orbit say so. **No column is added**: columns are only ever
appended, and `verify-export.js` pins the order from `spacecraft` to the end (the clip flags,
`est_magnitude`, then the eight provenance columns), so one added in the middle would move every
column a reader finds by position. The `satellite` column ends ` (custom orbit)`; `norad` is the
placeholder, which also keeps the calendar's `UID` unique between two designed orbits; `tle_source`
reads *custom orbit planned on this page from user-entered elements; not a catalogue object; nothing
was fetched*. The calendar's `SUMMARY` starts `[custom orbit] ` and its `DESCRIPTION` says no
spacecraft is known to fly the orbit. File names read `passes-custom-<name>-<site>-<date>.csv`. Both
exports still refuse an orbit SGP4 takes under 120 km inside the window.

`?tle=embedded`, the assignment snapshot, turns the planner **off by design**: none of its five own
chunks is fetched, nothing is restored or written, the saved store is neither listed nor modified
(another tab's change is not merged in either), and the picker's count reads `2,158 spacecraft`. The
*Plan* pill stays, focusable and marked `aria-disabled`, with the sentence saying why and a link
back to the live element sets.

##### What is checked, and what is not: the planner and the Professor

The checks are the repository's usual kind: a second implementation, SGP4 itself, or a count of what
the page does, and a fault put in on purpose to see which check dies.

**In node.** `verification/suites/verify-planner.js` (`GT_TARGET=new npm run planner`; 665 checks, about
8 s) holds the planner to `satellite.js`, an independent regex checksum and real element sets. The
counts in this section are the rebuilt page's, which `GT_TARGET=new` names; run against the old page
(`GT_TARGET=legacy`) the suites count a few more or fewer. The node suites load the TypeScript
modules as one esbuild bundle (`npm run build:shims`, into `verification/.build/`), and where they
scan a module's text, for a clock or for the word "Professor", they scan the TypeScript it was moved
into. One check, V15 (the four drag functions throw when `Lifetime` is absent), is skipped out loud:
in a module the atmosphere is an import, and cannot be absent.

- The TLE writer: its checksum agrees with an independent one on all 4,316 catalogue lines; the B*
  and epoch vectors and two golden pairs of lines match to the character; 5,000 random valid orbits
  (epochs 2000–2056, `a` to 400,000 km, e to 0.95) are accepted by `verifyTLE` and read back by SGP4
  to 5.0·10⁻⁵° in the angles, 5.0·10⁻⁸ in e and 0.43 ms in the epoch; `brouwerFromKozai` equals
  `satrec.a` on all 2,158 catalogue sets (worst 1.5·10⁻¹¹ km). Garbage lines, bad checksums and a
  perigee underground are refused.
- SGP4's secular rates equal the satrec's to 10⁻⁹ °/day over 340 orbits; at ten heights from 300 to
  5,000 km SGP4 itself, not the planner, measures the node rate at the sun-synchronous root:
  0.985643 to 0.985653 °/day against the Sun's 0.985647. The matched B* and the lifetime model as
  above, and the drag integral against a 32,768-node reference to 4·10⁻⁴ (perigees to 500 km) and
  1.7·10⁻³ (950 km). Each of the fourteen error codes is raised by exactly its condition; 6,525
  hostile forms throw nothing; the module reads no clock.
- The `i = 180°` singularity: SGP4's position at i = 179.99°, e = 0.01 differs from its mirror image
  (i = 0.01°) by 864 to 865 km after a day, whatever `a` (6,700 to 11,500 km). The planner computes
  the error from the elements the TLE will hold (857 km here; SGP4's measured error is at most 1.010
  times that over 48 cases) and blocks the Add above 100 km.
- Forty-nine faults put into the planner (`earth/planner.js` then; `src/lib/planner/planner.ts` is
  that file moved without a change to its arithmetic) one at a time (no inversion, the wrong
  rounding order, the textbook B*, `BODY.omega`, `mu = 398600.4418`, no 120 km clamp …): every one
  failed a check.

`verification/suites/verify-advisor.js` (`GT_TARGET=new npm run advisor`; 392 checks, about 80 s, and
three more skipped out loud: two ask whether a script is an IIFE over `window` and one whether it
attaches itself to `window`, which a module is not) holds the Professor to SGP4 and to real element
sets. It runs the checks of `advisor-copy-checks.js` (87 on their own under `GT_TARGET=new`, under a
second) again against the real dictionary:

- The Sun to an independent one within 0.0083° over 500 dates, and equal to the page's `sunEci` to
  the last bit: the old page's, read out of its `index.html`, so this group needs the old page
  checked out as `legacy/` (see **Guards taken away**, below) and fails without it.
  `src/lib/core/sun.ts` is that function moved verbatim, and group 12 of `verify-custom.js` asks the
  same of the rebuilt page's. Local time of the node against SGP4's node crossing: 0.000 minutes at
  +0, +3, +30 and +90 days for five orbits; the daytime pass over Bangkok and Hobart against SGP4's
  own passes, within 0.1 h for five local times.
- Five published repeating orbits (Landsat 233/16, Sentinel-2 143/10, Sentinel-1 175/12, Envisat
  501/35, TOPEX/Jason 127/10) to 0.02 km and 0.002°, and a sixth, TerraSAR-X from the catalogue, to
  0.5 km (it comes out 1 m off); SGP4 closes a 233/16 track to 6·10⁻⁵°.
- Eclipse: the circular closed form against SGP4 and a cone test, 35 cases, runs from 0.44 of a
  percentage point of the orbit too short to 0.15 too long, and 1.2 points short at worst, near the
  critical beta. The sampled year used for 0.005 ≤ e < 0.05 matches a 1,440-sample brute force on
  every eclipse-free day (8 of 8 cases) and on the longest eclipse to 0.22 min; the circular formula
  is up to 19 days out there (1,000 km, e = 0.04).
- A geostationary satellite's elevation from Bangkok against `satellite.js` look angles (0.03° at six
  longitudes) and its drift against 150 real sets (0.012 °/day). Each of the 67 pieces of advice
  fires in at least one orbit and stays quiet in at least one; 300 seeded forms and the eleven
  presets render with nothing unresolved (2,525 items, 625 buttons); every orbit of an 851-orbit
  grid gets a *what kind of orbit* item, none both polar and retrograde.
- Fifty-eight faults put into the advisor, its words and the planner: 57 killed by a named check; the
  survivor is an equivalent mutant (a condition on one button that the item's own condition implies).
  The mutation scripts, like the planner's, are not in the repository.

**In the page.** `verification/suites/verify-custom.js` (`GT_TARGET=new npm run custom`; 208 checks in 24
groups, about three to four minutes): zero requests, to any host and the page's own cache API
included; the differential above; the eleven poisoned stores; blocked storage; the thirteenth Add;
the counter; two tabs; an Add SGP4 cannot load, refused with the console's note untouched; the page
opening cleanly with any one of the planner's six chunks refused, with a stored orbit and with a
`Planner.toTLE` that throws; a deep-space orbit a year from the window. Like every browser suite it
serves the page over http through `verification/lib/harness.js`, and one file runs against either
build (`GT_TARGET=new` or `legacy`).

`verification/suites/verify-planner-ui.js` (`npm run planner-ui`) drives the planner's own screen the way a
student does: the form, the notes, the fixes, the saved list, twelve viewport sizes in both colour
schemes (and, on the rebuilt page, the globe's key, the close-up's card and the camera row against the
controls over the globe in the drawer, mouse and touch, with and without a scrollbar: group 9b, L89),
and the Professor’s section on catalogue spacecraft (eight real ones, eleven awkward sets
through the picker, and the section hidden for a designed orbit, with the planner off, in the
snapshot and when its build throws). `verification/fixtures/behaviours.json` traces each of the seventy
behaviours it holds to the checks that prove it, and `node verification/tools/check-behaviours.js` keeps
that map honest. `npm run gate` (it builds the page first, then compares) still reads
`BIT-IDENTICAL` on all 67,488 values with the planner loaded: none of this touches `compute()` or
`elements()`.

**The way in.** Every group of those two suites runs on the test-surface path: the harness sets
`window.__GT_TEST__`, and the page then brings the planner up eagerly, before it publishes
`window.__gt`. That is not how a visitor meets it, so `verification/suites/verify-visitor.js`
(`npm run visitor`) opens the page without the flag and says what was fetched and when: the first
answer on screen before any of the planner's five own chunks is asked for, the pill from the first
paint, each of the five once within seconds of the answer and none of them under `?tle=embedded`
(the sixth, the drag integrator the Decay section shares, is counted once for the whole visit,
whichever asks first), a chunk that cannot be fetched taking the pill away and leaving the console,
the picker and the saved record as they were, and the pill pressed at first paint opening a planner
that was started once.

**Guards taken away.** `verification/tools/verify-custom-mutants.js` takes 79 guards out of a copy of the
old page's `index.html` one at a time and each is caught by a named check; 3 more, second layers
behind a tested first one, survive as listed (25 to 35 minutes; not in `npm run test:all`). It edits
that page's text, so it cannot be pointed at a bundle, and runs only with the old page checked out
as `legacy/` (`git worktree add legacy legacy-earth-console`). For the rebuilt page there is
`npm run mutate` (`verification/tools/mutate-new.js`; 36 minutes at one job, about 20 at two): each of the
86 mutants in `verification/fixtures/mutants-new.json` is an exact-text edit of one file of `src/`, made in a
scratch copy that is built and run through `verify-custom.js` on the groups meant to catch it, and 3
of them are equivalents that must survive. Its first full run, of the first 85, caught 81 of the other 82
and let one through, the twelve-orbit cap in the merge of another tab's record, which no check looked at in
either build; group 13 has the check now. The 86th, `rank-words-number`, came with the picker's search by
the words of a query: it lets that search find an orbit of the reader's own by its placeholder number,
and group 4's check that `O0001` lists nothing catches it. `--list` checks that every edit's anchor still matches
exactly once. `verification/fixtures/behaviours-custom.json` maps each of the 79 old mutants, the 3
equivalents and the 24 groups to the check, or the Vitest test, that guards the same behaviour here,
and `node verification/tools/check-behaviours-custom.js` keeps that map honest.

**Beside the suites.** Vitest (`npm run test:unit`) holds the pure halves of this:
`tests/lib/custom.test.ts` (what an entry is, what is stored and read back, which names and numbers
are free), `tests/lib/custom-guards.test.ts` (the guards above that are pure functions: a custom
orbit is judged by its flag, never by its number or its name, and what it writes into a file a
reader takes away says what it is), `tests/lib/life-custom.test.ts` (the Decay section's words for a
planned orbit) and `tests/components/planner-markup.test.ts` (the ids, the aria wiring and the
hidden states of the markup the controller writes into, which is the old page's;
`node scripts/compare-planner-markup.mjs` compares it with the old page node for node, and needs a
browser and the old page checked out). `npm run axe` sweeps axe-core's rules over the console, the
planner open among its states, at five viewports in both colour schemes.

**Not checked, and limits.**

- **The lifetime is an assumed band, not a forecast, and never a date.** SGP4 takes 1.6 to 2.7 times
  as long as the model's middle case on a circular orbit, with 10 to 12 % to spare under the band's
  top at 600 and 650 km; on an eccentric one it can run 0.27 or 2.8 times the model's figure, the
  first outside the band. The eccentric model is checked against the circular one as e → 0, against
  a 32,768-node quadrature of its drag integral and against the rough SGP4 comparison above, not
  against real eccentric decays. There is no solar-cycle model: the atmosphere is the page's fixed
  table.
- B* below a 120 km perigee is held at its 120 km value. The retrograde-equatorial bound is measured
  only under 225 minutes (above it the figure is the same term, labelled *on the order of*). The
  eclipse is umbra only, with a cylindrical shadow, and numeric only for 0.005 ≤ e < 0.05; from
  e = 0.05 the sun items stay silent, and where the closed form hands over to the sampled year, at
  e = 0.005, the count of eclipse-free days can step by a few (282 to 285 at 700 km, LTAN 06:00).
  The radiation bands and the South Atlantic Anomaly are textbook figures with no percentages.
  SDP4's resonance leaves a drift on a geostationary orbit whose Kepler period was set: 0.013 °/day
  east for the preset over ten days (no secant fix is offered). The critical inclination offered for
  a Molniya-like orbit (63.4° or 116.6°) is the J2/J4 value; with the Sun and Moon terms a deep
  orbit's own root sits up to about half a degree off, and the Molniya preset at 116.6° drifts its
  perigee at −0.0060 °/day, over the 0.0055 line, so that Check fires and its button, which sets i to
  116.6°, changes nothing. The pass counts and minutes in view are the page's own pass finder, never
  a closed-form estimate.
- No osculating input, no maneuvers, thrust, station-keeping or radiation pressure, no perturbation
  beyond SGP4 and no solar-cycle model. Only the orbit on screen is drawn on the globe; the others
  are in the picker, not the 3D cloud. No share link, no export or import of saved orbits, no
  constellation, no sync, and no look-alikes, debris or launch sites from the Professor, which does
  not compute them.
- `O0001` is not a NORAD number, and tools that want digits will refuse a copied set. The epoch runs
  2000 to 2056 (the TLE's two-digit year), and the mean anomaly belongs to its epoch: a geostationary
  satellite moves 0.25° for a minute's change in it.
- Moving the window by hand far from a deep-space orbit's epoch is slow, as for any catalogue
  geostationary set with an old epoch. The page's `compute()` over 24 h, in headless Chromium (two
  runs of a script, not a suite, on a busy machine): a designed Molniya takes 0.1 to 0.2 s at its
  epoch, 1 to 2 s 30 days away and 22 to 30 s a year away (11 s on a quieter machine, when it was
  first measured); a geostationary one 0.2 s, 0.8 s and 7 s; a 700 km sun-synchronous one 0.1 s
  anywhere.
  Add, Update and choosing a saved deep-space orbit therefore move the window to the epoch when it is more
  than 10 days away, and the Professor's own pass finder skips a deep-space draft more than 3 days
  from the window.
- Phone decimal keypads have no minus sign and no colon: the node box switches to a text keypad for
  a local time, and a negative angle is typed as its positive equivalent (330 for −30).
- **Screen readers were not tried.** The live regions follow the page's own pattern, but no real
  reader was run. Firefox and Safari were not exercised, the `storage` event between tabs was
  exercised in Chromium only, no real phone was used, and the AR view was not run with a designed
  orbit as its target.
- `satellite.js` is pinned at 6.0.1, and the 225-minute switch to SDP4, the `i = 180°` singularity
  and the meaning of its mean elements were measured on that version. A bump must re-run
  `verify-planner.js`; its first group compares every constant it takes with `satellite.constants`.
- None of this is mission analysis. For that, use a tool made for it: GMAT, or STK.

#### The mission planner

`mission.html`, marked *testing*: a page of its own that flies a craft the way Kerbal Space Program does, around the Earth and
the Moon. A craft starts from a catalogue spacecraft (SGP4 on its current element set), a lunar orbiter of the lunar track
console (its daily element sets from JPL Horizons), an orbit designed in the console's planner (read, never written) or an orbit
of the reader's own, dragged into shape with sliders; it is given a dry mass, propellant, an engine's specific impulse and
thrust (a real spacecraft's own, where GCAT has them), and the page draws its path and says what Δv the tank holds. Manoeuvre nodes are placed on the path and shaped with KSP's
handles or typed, and each says what its burn costs; or the orbit wanted is dragged into shape, and the page finds the burns that
reach it. A trip to the Moon, a planet or one of their moons is planned from a porkchop of its windows, and the plan can be flown
again with every body's pull. The Earth–Moon page is folded in: the Lagrange points of any pair of bodies, and the frame turning
with the pair (`CHANGES-FROM-LEGACY.md`, L69 and L70). The address carries the plan as it is edited, so a bookmark, a reload or a
link sent to someone opens the same plan.

##### A page beside the console, not in it

It is a build of its own (`vite.mission.config.ts`), run after the console's (`npm run build:site`), into `dist/mission.html` and
`dist/mission/assets/`. A second input of the console's own build would have let the bundler share the Svelte runtime, satellite.js
and three between the pages and re-cut the console's chunks; as it is, the console's `dist/index.html` and `dist/assets/` are byte
for byte what they are without the planner (all 57 files hashed against a build of `main`). The planner imports the console's
maths, catalogue, element-set source, styles and UI pieces, and `npm run check:deps` refuses the other direction. It has a clock of
its own, and its 3D view (three r128, with three's own OrbitControls) draws a frame only when something moved.

The view draws the path as KSP's map view does, arc by arc in the colour of the body it is about, and after the first node in the
planned colour. A lunar orbit is drawn about the Moon. Drawn as flown (each point with the Moon where it is when the craft passes),
the Moon's own motion, 7,000 km in a low orbit's two hours, smears the loop into a coil beside the Moon. So a run of lunar orbits
joined by nodes is drawn about one Moon:
- where it is now, while the craft is in the run;
- where it is at the run's start, before then, so the run meets the flyby that brought the craft in;
- where it is at the run's end, after then.

A flyby is drawn as flown, so it meets the Earth arcs it joins.

**The Moon on arrival.** The Moon is drawn where it is at the instant on screen, so a flyby days ahead bends round empty space.
When the path enters the Moon's sphere, the Moon is drawn again, faint, where it will be as the craft gets there: at the closest
approach on the way in (`encounters` in `src/lib/mission/patched.ts`). That approach is one of these:
- the first periselene passed, through any nodes before it;
- the instant of a node that turns the craft away from the Moon, as an insertion at the periselene does;
- the surface, for an impact.

The flyby drawn as flown passes the faint Moon at its periselene height. A lunar orbit drawn about the Moon at its run's start
(above) is drawn round it. It is labelled with the time into the plan, *Moon on arrival · T+3 d 05:36:01* (or *Moon at impact*).
Far out, where it is a dot, it has a ring that keeps its size on screen. It goes once the clock reaches its instant, when the Moon
itself is there.

##### The panel: the plan at a glance, and its parts in tabs

The panel beside the view (under it on a phone) opens with how the plan is seen and edited, *Simple · 2D* or *Full · 3D* (below),
then the plan at a glance (`PlanSummary.svelte`, `src/lib/mission/summary.ts`, its figures the plan's own accounts):
- the craft: an orbit of the reader's own or the spacecraft's name, and the preset of its mass and engine; pressed, it opens the
  Craft tab;
- the Δv the burns the plan reaches ask of the tank, and a bar of their share of it; past the tank, the bar and the words in red,
  with how far short;
- when and how the plan ends, in the words the readouts always used: *Ends at T+2 d 03:12:00: enters the atmosphere (120 km)*.

Then the orbit the craft is on, and the plan's parts in five tabs (the console's `Tabs.svelte`: the arrow keys between them, each
panel named by its tab, and every panel kept in the page, so a probe's request, a trip's answers and a link's restore run whichever
is shown): **Burns** (the nodes, their editor and the quick nodes; open first), **Craft**, **Target** (the orbit you want),
**Trip** (a trip to another body, and every body's pull) and **Lagrange**.
- A link opens the tab of what it carries (the Lagrange points shown, or the orbit wanted); a node put in or picked in the view
  opens Burns.
- Each tab opens with one sentence and its controls. The long explanation is folded under *How it works*, and the model's and the
  pictures' notes under *About this page*.
- Wide, the panel is a box that scrolls on its own, its tab row staying at its top. On a phone or a tablet 700 px tall or more, the
  view and its clock stay at the top of the screen while the panel scrolls under them, so what a burn typed does is in sight.
- In the view, a label that would lie over a more important one is not drawn: a body's name first, then the Lagrange points, the
  nodes, the orbit wanted, the Moon on arrival, the events, and an orbit's Pe and Ap last (a small orbit seen from far off kept
  its Pe and Ap over the Earth's name).

Before the tabs the panel was one scroll: 3,512 px in an 847 px window, on a phone a page of 4,470 px, the craft, where a plan
starts, three screens down, and about 900 words of explanation before the controls.

##### Simple mode: a flat map, and steps in plain words

*Simple · 2D* (`view.mode`; a link carries `mode=2d`) is another way to see and edit the same plan, not other physics: the Moon is
the real one, and a plan flies the same in either mode. Its tabs are **Steps** (open first), **Burns** and **Craft**; Full mode's
Target, Trip and Lagrange keep their state, not drawn on the flat map.
- **The flat map** (`src/lib/mission/simple.ts`, `state/simple.svelte.ts`):
  - its plane is the Moon's orbit at the plan's start (its r × v) when the Moon is in the plan, else the start orbit's own;
  - it is seen from straight above, the north pole up it, so an orbit going round with the Moon goes anticlockwise. The scene's
    `setFlat` turns OrbitControls' turning off: a drag pans, and the wheel or a pinch zooms. Back in Full the view turns again from
    35° off the plane;
  - an orbit of the reader's own is kept in that plane: its inclination and node follow it as the mode is chosen and the start
    moves (from 2026-10-30 the Moon's plane turns 0.074° in nine days). A real satellite's flies as it is, drawn tilted, with how
    far.
- **Burns in the plane:**
  - the selected burn's four handles: speed up and slow down, out and in;
  - the Burns tab types the two parts. A normal part typed in Full is kept and said;
  - the orbit reads as its low point, high point and one lap, and the map labels Low and High where Full says Pe and Ap.
- **Steps** (`StepsPanel.svelte`, `state/steps.svelte.ts`): each is worked out on the orbit after the plan's last burn and put in
  as ordinary burns. It is said in plain words (*Added: speed up 2,426 m/s at T+01:30:31. Now: low point 300 km, high point
  35,786 km.*), with Undo:
  - change the high point (at the next low point) or the low point (at the next high point) to a height; make the orbit round at
    either;
  - move to a round orbit at a height: two quick nodes, the second on the plan flown with the first (`roundOrbit`), Hohmann's two
    for a circle;
  - come down through the air: the low point put 50 km up at the next high point (`comeDown`);
  - turn into the Moon's plane, offered only to an orbit tilted from the map: the one step out of the plane, said so;
  - the Moon: go there, passing above it at a height. That is the trip's porkchop and aiming in its worker, with the departure's
    normal part let go and the aiming done in the plane (`aimAt`'s `vars`, `['p', 'r']`);
  - go round the Moon and home (a free return, below), at a height of its own, 1,500 km as it stands: one burn in the plane, home to a
    perigee of 50 km;
  - stay there, in a round orbit at that height (the trip's insertion);
  - come home (`homeFrom`): one prograde burn that leaves the Moon against its motion. Beyond the Moon's pull the craft keeps
    v∞ = |V| − v_a along −V turned into the orbit's plane, V the Moon's velocity at the burn. The burn is θ∞ = acos(−1/e) before
    that asymptote, and its prograde part is then solved for a perigee of 50 km in the Earth's air. From a 100 km lunar orbit at
    four dates it is 775 to 796 m/s, and the perigee comes out at 49.7 to 50.0 km (the solve stops within a kilometre). Taking V
    as it is when the craft reaches the edge of the Moon's sphere instead cost 6 to 9 m/s more.

  A step that cannot be taken says why in place of what it does. A tank short of the plan's burns is said under the result: the
  default lunar probe's 2,831 m/s does not take it to the Moon, round it and home (about 4,700 m/s from 300 km).

##### The craft's mass and engine

A craft has a dry mass, propellant, and an engine's specific impulse and thrust. Class presets stand in where a craft's own figures
are not known: a CubeSat on cold gas, a small satellite on hydrazine, a lunar probe, an Apollo-like service module, and an electric
small satellite. An element set carries no mass, so for a real spacecraft the page looks it up in GCAT, Jonathan McDowell's
General Catalog of Artificial Space Objects (planet4589.org/space/gcat). GCAT is CC-BY 4.0, and the page credits it as it asks.

**The bake.**
- `npm run gcat:bake` (`verification/tools/fetch-gcat.js`) fetched GCAT's satcat (18.4 MiB) and its engine table (146 KiB) once,
  into memory.
- It kept the rows of the spacecraft the planner can start from: 2,059 of the console's 2,158, and the three lunar orbiters.
- It wrote `data/known-craft.json`, beside the console's other baked tables: 133 KB, or 29 KB gzipped, fetched from the page's
  own server the first time a craft is picked.
- Its record, `verification/fixtures/gcat.json`, holds both sources' sizes and SHA-256 and the counts.
  `tests/mission/known.test.ts` holds the table to that record.

**The masses.**
- GCAT gives a mass "at initial orbital insertion, not including mass of attached objects", and a dry mass, "a reasonable proxy
  for the mass of the object after its active lifetime".
- The page therefore fills in the dry mass, and that mass less the dry mass as the propellant at launch. It says that what is left now
  is not known.
- GCAT marks 890 of these figures as estimates, "hopefully good to about 20 percent", and the page says so where one is.
- An object is named as GCAT names it. The catalogue's 25544 is Zarya alone, the station's first module, not the whole ISS.

**The engines.**
- 708 of the rows name an engine, in the satcat's own words ("R-4D-15-375", "S400 x2", "IHI BT-4", "XPS/PPS-5000"). The engine
  table names its rows another way ("R-4D-11", "S-400-12", "BT-4", "PPS-5000").
- `matchEngine` (`src/lib/mission/known.ts`) joins the two part by part, treating runs of letters and runs of digits as parts.
  It tries in this order:
  - the name itself, each name given with "/", and the name without its maker's word;
  - else the engine's family: the name cut back one part at a time, taken only when every engine of that name agrees within 3 %.
- The result: 163 are found by name and 248 by family.
  - The rest name a kind of system rather than an engine ("AOCS" 132 times, "LAE", "EP"), or an engine the table gives no figures
    for (the DFH-4's apogee engine, the PM200).
  - Those keep the engine last chosen or typed, and the page says so.
- The table gives thrust in kN to two decimal places, so a thruster under 5 N reads 0.00. Its thrust then counts as not given, and
  only its specific impulse is filled in. The Δv in the tank needs only that.

A class preset, or any figure typed, replaces GCAT's figures, and the preset list offers them again. As on the console,
`?tle=embedded` keeps a catalogue spacecraft on the element set shipped with the page and asks nobody for a current one. The
browser suite runs that way.

##### Manoeuvre nodes

A node is a burn at an instant on the path, given in the frame of the orbit there, as KSP gives it: prograde along the velocity,
normal along the orbit's angular momentum, and radial out square to both, all in metres per second. A burn is instantaneous.

- **Placing one.** A click on the drawn path puts a node at the next time the craft passes that point after the instant on screen,
  so on an orbit drawn once and flown a hundred times it is the next pass. *Add a node* puts one at the instant on screen. A click
  is a press that moved less than 5 px from where it went down. A node dragged slides along its arc, a revolution at a time,
  between the node or event before it and the one after: it never jumps onto another body's arc or past another node.
- **The handles.** The selected node has six, in KSP's colours: prograde and retrograde (yellow-green), normal and anti-normal
  (violet), and radial out and in (cyan). The positive way is a disc and the negative a ring, each on a stalk 46 px long on screen
  however far away the camera is. They are picked on screen, within 16 px of the pointer (26 px with a finger).
  - Held out, a handle changes its component at a rate that grows as the square of the pull: nothing in the first 4 px, 100 m/s
    each second at 64 px, and at most 2,000 m/s each second. *Fine*, or Shift, gives a tenth of that.
  - A drag that starts on a handle or a node turns the camera controls off until the pointer is let go.
  - `verification/suites/verify-mission-ui.js` holds the handles with the mouse in Chromium. How much a held handle adds depends
    on the frames it is held for, so the suite checks what does not: the burn grows no faster than the law allows for the time
    held (one run added 155.4 m/s in 1.05 s at 80 px, against the law's 169), a pull inside the dead zone adds nothing, fine mode
    gives under a quarter, and the camera does not turn.
- **Typed.** Every component and the instant (UTC) can be typed, and the instant moved by a minute or an orbit. This is also the
  keyboard's way, since the handles are pointer only.
- **What it costs.** The tank is drawn on by the nodes the plan reaches, in the order it reaches them. Each node shows:
  - its Δv and its burn time, which starts half of it before the node, as KSP times a burn;
  - the propellant used and left, and the mass and the Δv left;
  - the orbit it leaves.

  It also warns:
  - a burn the tank cannot give says how many m/s short it is, and the path drawn after it is still the whole burn's;
  - a burn longer than a tenth of an orbit says that an instantaneous impulse is a poor picture of it;
  - a node before the plan's start, or past its end (a re-entry, an impact), is flown by nobody, and says so.
- **Quick nodes.** These are:
  - circularize at Ap or Pe;
  - set Ap at the next Pe, or Pe at the next Ap, to a height;
  - match the equator (the Earth's, or the Moon's about the Moon) or the Moon's orbit plane, at the next crossing.

  Each is worked out in closed form on the first arc after the plan's last node that reaches its point before it ends. So a craft
  sent to the Moon by a burn at perigee is circularized at its periselene. A quick node is never put at the very instant of the
  node before it: an arc that starts at its own apse has its next one a revolution on.

  Checked in the page, from the 300 km circle: *At Pe, set Ap to 35,786 km* then *Circularize at Ap* are 2,426 and 1,467 m/s,
  Hohmann's two burns to the m/s, and the lunar probe's tank falls 1,062 m/s short of the second.

##### The orbit you want

The other way to plan: say where the craft is to end up, and the page finds the burns. *Drag the orbit you want* draws a ghost
orbit, dashed and in a colour of its own, that starts as the orbit the craft is on after the plan's last node. It is shaped by four
handles, or typed:
- **Pe** (a disc) moves anywhere in the orbit's plane. Its distance is the periapsis, and its direction the line of the apsides.
- **Ap** (a disc) moves along that line, out and in.
- **The node** (a ring) moves round the body's equator.
- **The tilt** (a square) sits 90° on from the node, where the inclination shows as height, and turns the plane about the node
  line, past 90° into a retrograde orbit.

A handle follows the point where the pointer's ray meets the plane it moves in: the orbit's plane for Pe and Ap, the equator for the
node, and the plane square to the node line for the tilt. Shift snaps heights to 10 km and angles to 1°.
- **Limits.** The periapsis is held between the surface and the apoapsis, and the apoapsis under a ceiling:
  - about the Earth, 277,439 km, short of where the Moon's sphere can come (the Moon is never nearer than 350,000 km), so a
    transfer there meets no Moon;
  - about the Moon, inside nine tenths of its sphere, 57,827 km.
- **Circles.** A circle has no apsides, so its Pe and Ap are drawn 45° on from the node and opposite, clear of the node's ring and
  the tilt's square. The first drag gives the circle the line of apsides it is dragged to, without a jump.
- **Frames.** Heights are above the body, and angles are to its own equator. So a polar lunar orbit is polar to the Moon, its node
  counted from where the lunar equator crosses the Earth's.
- **Presets.** They follow the body the craft is about after the plan's last node. About the Earth:
  - geostationary, 35,786 km over the equator;
  - its transfer orbit: the craft's own periapsis and plane, with the apoapsis lifted to that height, which is one burn;
  - Molniya, 540 × 39,900 km at 63.4°, with the apoapsis over the north;
  - sun-synchronous: a circle at the craft's mean height, at the inclination the console's planner finds with SGP4's own node rate;
  - *Bring it down*: the periapsis lowered to 50 km, under the re-entry line;
  - the graveyard, 300 km above geostationary.

  About the Moon, 100 km circles, polar and equatorial. About a planet or another moon, the ones below.
- **Framing.** When the ghost is shown or a preset is chosen, the view pulls back along its line of sight until the whole orbit is
  in sight. It never moves in, and does this only when the view is on that orbit's body.

**The transfer.** The solver (`src/lib/mission/transfer.ts`) tries:
- the closed forms: Hohmann's one or two burns, the bi-elliptic, the plane change shared between Hohmann's two burns, and the
  bi-elliptic that turns the plane at its far apoapsis;
- a two-burn Lambert search.

It flies each two-body and keeps those that land on the orbit wanted: within 1 km in the apsides, and a hundredth of a degree in the
plane and the line of apsides. It takes 2 to 9 ms a target (from the page's default craft, to
targets from geostationary to a tilted ellipse), so there is no estimate for the drag: the page runs the solver itself on every frame
of a drag, and the figure under the pointer is the answer. The page shows:
- the cheapest that fits, named by what it does, with its total, each burn (when, and how much) and how long it takes;
- whether the tank holds it after the plan's own burns, and if not, how many m/s short it is;
- whether the whole plan flown with it ends on that orbit: patched conics with the Moon's sphere and the atmosphere, not the
  solver's two-body flight;
- the other ways there, one of each, to choose instead. The solver can reach one twice: at either crossing of the two planes, or as
  a closed form and again as Lambert's answer;
- how many more would reach it but have a burn past the end of the arc they leave from: a re-entry, the Moon's sphere, or the end
  of the plan.

*Use these burns* puts the chosen transfer into the plan as manoeuvre nodes. They are then nodes like any other, to fly as they
are or to tune with their handles, and the page then says the craft is on the orbit wanted. A transfer is about one body. An
orbit wanted about another body than the craft's after the plan's last node would be a trip between the two, which is not an orbit
transfer, and the page says so.

**About the planets and their moons.** Among the planets, the orbit wanted is about whichever body the craft goes round after the
plan's last node: the Earth, the Moon, or any of the eight planets and fifteen moons the planner flies a craft about (Phobos, Deimos,
Enceladus and Miranda have no sphere to orbit in). It is not offered about the Sun, nor about an asteroid or a comet, whose equator
the planner does not know, and the panel says so.
- Its angles are to that body's equator, from its IAU pole, the node counted from where that equator crosses the Earth's of J2000.
  Heights are above the surface, or above the level where the air is at 1 bar about a giant.
- Its presets are a low circle over the poles and one over the equator, going round the way the body turns, and *Bring it down*
  where there is air:

  | Body | Low circle | Bring it down |
  |---|---|---|
  | Mercury, Pluto, and the moons but Titan | 100 km | not offered: no air |
  | Venus | 300 km | 130 km |
  | Mars | 225 km | 55 km |
  | Titan | 1,370 km | 1,200 km |
  | Jupiter, Saturn, Uranus, Neptune | 3,600, 3,000, 1,300 and 1,200 km | 70 km under the 1 bar level |

  A low circle is 100 km above the ground or the top of the air, and about a giant a twentieth of its radius. Coming down lowers the
  periapsis 70 km under the top of the air, as 50 km does under the Earth's 120. There is no stationary orbit: the planner holds no
  other body's turning.
- Its ceiling is reckoned as the Earth's and the Moon's are: 516,105 km about Mars, 340,697 km about Jupiter, short of Io, and
  9,956 km about Pluto, short of Charon.
- Shown, or a preset chosen, the view turns to that body. A link carries the orbit wanted with its body.

From a 300 km circle at 45° about Mars, the 225 km equatorial circle is 1,857 m/s in two burns, and coming down is 59 m/s in one.

Checked in the page from the 300 km circle at 28.5° (`verify-mission-ui.js`):
- **Geostationary:** 4,231 m/s in two burns over 5.28 h. That is the plane change shared between Hohmann's two burns, to the m/s
  of the suite's own scan of the split.
  - Flown with the plan, the burns end there.
  - The lunar probe's tank falls 1,401 m/s short, by the rocket equation.
  - *Use these burns* gives two nodes, and the second leaves a 35,786 × 35,786 km orbit.
- **Drags:** Ap dragged out from 35,786 km to 42,676 km makes the answer 4,187 m/s over 5.95 h. A drag of the tilt gives 13.67°.
  The camera does not move.
- **Sun-synchronous at 300 km:** 96.695°, 0.023° from J2's closed form; the page uses SGP4's node rate, not the closed form's.
  Three ways are listed.
- **From LRO about the Moon:** an orbit about the Earth is refused, and the page says why. 100 km polar is 181 m/s in two burns
  over 59.4 min, and flown it ends there.

##### The Moon it draws

The surface is the LRO Wide Angle Camera's global morphology mosaic, 100 m a pixel (the LROC Team at Arizona State University;
NASA/GSFC/Arizona State University, as LROC asks to be credited). It is archived in NASA's PDS and is in the public domain. NASA Moon
Trek tiles it as the layer the lunar track console fetches each time it opens.

`npm run moon:map` (`verification/tools/fetch-moon-map.js`) fetched Moon Trek's level 2 once: 32 tiles of 256 px, 1.6 MB. It
stitched them in Chromium into one 2048 × 1024 equirectangular map, 745 KB, the size of the Earth the planner draws. It writes
`src/assets/mission/moon-lroc-wac-2048.jpg`, and `verification/fixtures/moon-map.json` records the source, every tile's size and
SHA-256, and the result's.

Before it writes anything, the tool measures the map's mean brightness within 60° of the equator, and it refuses a map that is turned,
upside down or mirrored. The maria make three halves darker:
- the near side, 72.1 against the far side's 88.9;
- the near side's north (Imbrium, Serenitatis, Frigoris), 64.8 against its south's 79.3;
- the near side's west (Oceanus Procellarum), 67.7 against its east's 76.5.

The map's own brightness is the Moon's, a reflectance of about 0.12, as dark as worn asphalt. The view lifts it as a photograph's
exposure would, by a factor in linear light, and leaves the map untouched.

The sphere is turned by the Moon's IAU rotation (`bodyFixedToModMatrix` in `src/lib/mission/frames.ts`, held to the lunar track
console's own `toFixed`). Over a year its sub-Earth point stays within the librations: at most 7.90° in longitude and 6.84° in
latitude, with a mean longitude of 0.01°. A screenshot checks the same thing by eye. The predicted places of the north pole, Mare
Crisium and Mare Smythii on the drawn disc are where they appear.

##### The model

**Patched conics.** Two-body arcs about the Earth or the Moon, handed from one to the other at the Moon's sphere of influence, the
Laplace sphere a·(m/M)^(2/5): 66,183 km about the Moon, and 924,647 km about the Earth, beyond which the planner stops ("the Sun is
not modelled"). An arc ends at the 120 km re-entry line, at the Moon's surface or at a sphere's edge, each solved on the arc itself;
entering the Moon's sphere depends on where the Moon is, and is searched with a step that cannot pass over an entry (the gap to the
sphere can close no faster than the craft's speed and the Moon's allow, and its closing can quicken no faster than the pull on the
two allows; a straight path's distance from a point only curves up, so the motion's curvature can only open the gap), then halved
to a millisecond. An arc that starts on the sphere's edge on its way out, as the one after leaving it does, is not an entry. The
change of centre puts that start a hair inside the sphere half the time: 186 of 370 exits measured, by at most 0.1 mm. Read as an
entry, the craft went in and out in arcs of no length until the planner's limit of 12 cut the plan short; the search for the Moon
on arrival found it. The arcs are propagated in universal variables (Stumpff's functions, a Newton step kept inside a bracket that
always holds the root), one formulation for ellipses, parabolas and hyperbolas.

**A tree of bodies.** The Earth and the Moon are one sky of a tree (`src/lib/mission/sky.ts`), the sky of every plan that names no
other: each body but the root sits in its parent's sphere, with bounds on where it can be and how it moves about its parent (the
Moon's are the search's constants: never nearer the Earth than 350,000 km, slower than 1.2 km/s, its acceleration under
3.3·10⁻⁶ km/s²), and the arcs about a body search for each of its children on that child's own bounds, each only up to the
earliest entry found before it, so the earliest entry wins whichever child is searched first. A child searched before another's
entry cut the arc short is searched again to the arc's new end, for its closest approach on the arc as flown. Leaving a moon's
moon hands the craft back to the moon, and leaving the root's sphere is an escape. An Earth arc makes the one search it made
before there was a tree, in the same order on the same numbers, and the planner's gate holds every value to what it was. The tests
fly skies made for the purpose (`tests/mission/sky.test.ts`: a planet with two small moons on circles, so where each is is exact,
and a moon's own moon): grazes of each sphere, searched on its own bounds (the shallowest 6 km inside); two spheres on one arc,
entered in the order they are met whichever is searched first; a tie between mirror-image moons, met at one instant to the bit; and an arc
that comes down into a sphere from beyond its moon's orbit.

What the page says of a body comes from its record too, not from its name. Its pole (`poleOf` in `src/lib/mission/frames.ts`) is the
frame's own z for the Earth and the IAU pole for the Moon, and every inclination to a body's own equator, the orbit wanted's frame and
the plane-matching quick node read it. The orbit wanted's ceiling is the lower of nine tenths of the body's sphere and the nearest any
child's sphere can come: 277,439 km above the Earth, as before, because of the Moon. A visit is every arc inside a sphere, a moon's
moon met on the way in a visit of its own, and the moon's closest approach the periapsis about it after that. How a plan ends is said
of the bodies in it, word for word as before for the Earth and the Moon ("hits the Moon"), and of any other by its name ("hits Io").

**The frame edge.** The Earth and the Moon are reckoned, as they always were, in the Earth's mean equator and equinox of date, held
as fixed axes at an epoch: the plan's start, or the instant the craft came into the Earth's sphere from the Sun's. Every other body
is in ICRF, DE440's frame. Where the craft crosses between the two it is turned by the precession at that epoch, not at the
crossing: the arcs inside were flown in those axes as fixed ones. Turned at the crossing instead, a departure would be turned by the
precession since the epoch, about 50″ a year. Measured for a 3 km/s departure after half a year in orbit, in four directions: 92 to
113 km and 0.30 to 0.37 m/s off at the edge, and 1,457 to 33,930 km off after the 259 days a Hohmann transfer to Mars takes.
The Moon's place is still lunar.ts's, in the mean equator of its own instant: against axes held at an epoch that is off by the
precession since, about 0.26 km a day, which the planner has always left in. `craftIn` gives the craft about any body of a sky, in
that body's axes; about the Earth in the Earth's own sky it is the geocentric state the page has always drawn, to the bit. The tests
fly a sky about the Sun made up for the purpose (`tests/mission/solar.test.ts`: the Earth and a Mars on circles, and the planner's
own Moon). A plan that stays inside the Earth's sphere flies there exactly as in the Earth's own sky. Leaving the sphere is a
hand-over to the Sun turned at the plan's start, both straight out and after 120 days in orbit, when the crossing's turn would be
tens of km away. Coming back holds the Earth's axes from the entry, and going on into Mars, ICRF into ICRF, turns nothing.

**The planets.** The Sun and the planets are JPL's DE440 (R. S. Park et al., AJ 161:105, 2021), as its SPK file for 1849-2150,
de440s.bsp, holds them: Chebyshev records for the Sun and the barycentres of the nine planetary systems, in ICRF. `npm run
de440:bake` (`verification/tools/bake-de440.js`) fetched it once (31.2 MiB), with JPL's own test points for it (testpo.440) and
NAIF's GM values (gm_de440.tpc) and IAU rotation models (pck00011.tpc). It kept the records that cover 2000-2100, ten years a file:
`data/de440/de440-2000.bin` to `de440-2090.bin`, about 490 KB each and 4.8 MB in all. With them is `index.json`: where each body's
records are, its GM, radius and pole, and the bounds its search rests on, measured over the century. The page evaluates them as the
SPK does (`src/lib/mission/de440.ts`: Clenshaw's recurrence on each record's series for the position, and on its derivative's for
the velocity), at the planner's own clock (TDB taken for TT, by lunar.ts's ΔT). The bake held them to JPL's test points for
2000-2100, all 1,042, to 1.07·10⁻¹⁴ AU and 1.4·10⁻¹⁷ AU a day (JPL's own criterion is 10⁻¹³); to the SPK's own numbers, to the bit;
and at every join of two records, which meet to 4·10⁻¹⁶ of the body's distance (2 mm at Pluto's). The Earth's and the Moon's 4-day
records do not ship. The planner's Earth is the Earth–Moon barycentre less the Moon's share of the planner's own Moon (lunar.ts), as
DE440 places the Earth: over the century it comes out at most 0.331 km from DE440's own Earth, and lunar.ts's Moon at most 27.2 km
from DE440's. Each planet's pole is the IAU's, with its periodic terms: Mars's at J2000 comes out within 0.0006° of the 2009
model's, where its polynomial alone would be 1.55° off in declination. Venus and Uranus, which turn backwards, have their spin poles,
the opposite of the IAU's north. `tests/mission/de440.test.ts` holds the files to their record (`verification/fixtures/de440.json`)
and flies them against the 729 test points of the bodies they hold (`verification/fixtures/testpo-2000-2100.txt`).

**The sky about the Sun.** `solarSky` (`src/lib/mission/solar.ts`) builds the tree on those decades. The Sun is its root, and the
planets are its children, each the barycentre of its system, with the system's GM, the IAU radius and pole, Laplace's sphere from
its mean distance (Mars's about 577,000 km, Jupiter's about 48 million) and the bounds the bake measured. An arc down to Venus ends at
200 km above it (Pioneer Venus's entry interface), to Mars at 125 km, to a giant at its 1-bar level, and to Mercury or Pluto at the
ground. The Earth and the Moon are the planner's own records, the Earth's unchanged but for its parent and its bounds about the
Sun. `tests/mission/solar-sky.test.ts` holds it to this: flown in it, the families the planner's gate holds (the random TLIs, the
grazes, the flybys out of the Moon's sphere, the escape), 101 plans, are the Earth's own sky's to the bit, up to the arc that leaves
the Earth's sphere; that arc differs only in how it ends, a hand-over to the Sun where the Earth's own sky has an escape (3 of the
101 leave). A transfer aimed at a point 40,000 km off Mars 210 days on, from just outside the Earth's sphere on 2028-12-01, enters
Mars's sphere 1.1 days before that instant, as a sphere 577,000 km across is crossed at 6 km/s, and passes 35,000 km above it. A
plan flown past the decades it was given ends where they end, 'flown as far as the planets' ephemeris goes'. The page fetches a
decade from its own server the first time a plan needs it (`src/mission/state/sky.svelte.ts`), as the view among the planets asks
(below). The browser suite has the page fetch the 2030s and finds Mars and the Earth where the node build puts them from the same
files, to the bit.

**The moons.** Nineteen, in `data/moons.json` (17,930 bytes), baked once by `npm run moons:bake`
(`verification/tools/bake-moons.js`):
- Phobos and Deimos;
- Io, Europa, Ganymede and Callisto;
- Enceladus, Tethys, Dione, Rhea, Titan and Iapetus;
- Miranda, Ariel, Umbriel, Titania and Oberon;
- Triton and Charon.

Their GM values and radii are JPL's satellite physical parameters, and their poles the IAU's (pck00011).

*Why the bake fits its own ellipses.* Their orbits were to be JPL's mean orbital elements, flown as precessing ellipses. JPL says
those are not for computing ephemerides, and read against its own ephemerides the table showed why:
- its period is the mean anomaly's for Jupiter's moons and the sidereal one for Uranus's;
- its Saturnian rows are up to 157° of longitude from where the moons are at their own epoch;
- Triton's node turns once in 299 years, where JPL's ephemeris has about 688.

*How the fit is made.* The bake starts from the table, in the table's frames: a moon's Laplace plane, or its planet's equator at
J2000. It fits each moon's own precessing ellipse to JPL's satellite ephemerides through Horizons, one request at a time. The ellipse
is its size, shape and tilt, with its mean longitude, periapsis and node each turning at a rate. The data are an hour's states for a
month at J2000, then ten days' over 2000-2100. The span is widened in stages: a month, then a year, ten, thirty and a hundred. A fit
that misses by more than 5 % of the orbit's size is refused.

*How far off they are.* The largest misses over the century are 1 km for Charon, and a few hundred to a few thousand km for most.
The worst are 6,859 km for Ganymede, 10,133 km for Iapetus and 11,662 km for Tethys, which its resonance with Mimas swings back and
forth. In proportion, Phobos is the worst: 425 km, 4.5 % of its orbit. The page calls the moons approximate. The fitted mean motions
keep Laplace's resonance: n₁ − 3n₂ + 2n₃ = −3·10⁻⁶ °/day.

*In the sky about the Sun* (`src/lib/mission/moons.ts`, `solar.ts`), each moon is a child of its planet.
- The planet is then its own centre: its barycentre less its moons' shares of the system, with its own GM, the system's less theirs.
  Over 2026-2036 Jupiter's centre is up to 220 km from its barycentre, Saturn's 267 to 312 km, Neptune's 74 km and Pluto's 2,131 km.
  The planet's search bounds are widened by that swing.
- A moon whose sphere of influence is under twice its radius is drawn but not patched: Phobos, Deimos, Enceladus and Miranda. A craft
  passing one goes on as if it were not there.
- An arc down to Titan ends at its 1,270 km entry interface (Huygens's); an arc down to any other moon ends at the ground.

*What holds them.* The record `verification/fixtures/moons.json` keeps every source's size and SHA-256, and each fit's misses.
`verification/fixtures/moons-horizons.json` keeps Horizons's places every five years. `tests/mission/moons.test.ts` flies the moons
against those places.

**The small bodies.** 4,049 of JPL's, in `data/small-bodies.json` (509,294 bytes), baked once by `npm run small:bake`
(`verification/tools/bake-small-bodies.js`):
- the 2,542 numbered asteroids with an absolute magnitude H of 11 or brighter (about 20 km across and up) that are not near the Earth;
- the 1,010 numbered near-Earth asteroids, perihelion within 1.3 AU, with H of 18 or brighter (about 1 km across and up);
- the 497 numbered periodic comets, without their fragments (73P-B) and without the defunct ones (3D/Biela).

134340 Pluto, which JPL numbers as an asteroid, is left out: the sky has it from DE440.

*Where they come from.* JPL's files of osculating elements, `ELEMENTS.NUMBR` (38 MB gzipped, 895,911 asteroids) and
`ELEMENTS.COMET` (4,083 comets), fetched once. Each body's size and GM come from JPL's small-body database where it has them, in
three queries:
- 13 have a measured diameter and GM;
- 1,883 have a measured diameter, their GM taken at 2,000 kg/m³ (500 for a comet: 67P's is 533);
- 1,751 asteroids are sized from H and an albedo (JPL's, or 0.14);
- 402 comets are taken as 3 km across.

The table says which for each body.

*How they are flown.* Two-body about the Sun from their elements at their epoch (`src/lib/mission/small.ts`: heliocentric, the
ecliptic of J2000, turned into ICRF by its obliquity). The planets' pulls are left out. The bake measured what that costs against
JPL's own ephemeris through Horizons, which has every planet's pull:

| Body | At the epoch | 30 days on | A year on | Ten years on |
|---|---|---|---|---|
| 1 Ceres | 14 km | 342 km | 100,782 km | 6.1 million km |
| 433 Eros | 19 km | 383 km | 32,141 km | 319,876 km |
| 3200 Phaethon | 26 km | 219 km | 34,179 km | 203,016 km |
| 2P/Encke | 35 km | 426 km | 53,844 km | 2.0 million km |

At the epoch the difference is the elements' printed digits: angles to 10⁻⁵°, 36 km at Ceres. The asteroids' epoch is
2026-06-09. A comet's is its last apparition's, decades ago for some: Halley's elements are of 1968. So the page says, under a
small body picked, that it is flown two-body, from when, and what that cost those four a year on, or ten years on once the plan
is two years or more from the epoch.

*In the sky about the Sun.* Only the body picked joins the sky (`solarSky`'s last argument), as a child of the Sun, so the arcs
about the Sun search for one more body, not four thousand. Its sphere is Laplace's (Eros's 354 km, for a body 17 km across). It is
searched for on its ellipse's bounds, with a least step that crosses a tenth of its sphere at its top speed. Orbits about it are
read against the ecliptic, since its pole is not known for most. `tests/mission/small.test.ts` holds the table to its record
(`verification/fixtures/small-bodies.json`) and its rule, and the four to Horizons's places
(`verification/fixtures/small-bodies-horizons.json`). A transfer from just outside the Earth's sphere, sent at Eros, enters Eros's
sphere a few seconds before the instant it was aimed at.

**Constants and frames.** One pair of gravitational parameters for the page, the DE440 values the lunar ephemeris carries
(398,600.435507 and 4,902.800118 km³/s²), and the radii 6,378.137 and 1,737.4 km. The frame is the lunar ephemeris's: geocentric,
the mean equator and equinox of date. An SGP4 state is in TEME and is turned into it by the nutation (about 20″: 287 m at the
ISS); a lunar orbiter's element sets are referred to ICRF and are precessed (IAU 1976, 0.36° by 2026). The lunar ephemeris,
the Moon's IAU rotation and the two-body track are the Moon pages' own code, moved into TypeScript and held to the classic
scripts bit for bit by a permanent test, which also checks Meeus's Example 47.a to the printed digits.

**Lambert.** Izzo's method, written from the paper (D. Izzo, "Revisiting Lambert's problem", 2015). The JavaScript of
[influenceth/lambert-orbit](https://github.com/influenceth/lambert-orbit) was the reference for what to build (multiple
revolutions, both senses, both branches) and is not used: it credits a port of lamberthub, which is GPL-3.0, and it needs mathjs
and a WebAssembly build of cephes. It is checked against a solver of a different kind written for the purpose
(`verification/reference/lambert-uv.js`, universal variables by bisection, after Bate, Mueller and White): 10,000 transfers agree
to 1·10⁻⁸, and 20,000 solutions flown back land within 1·10⁻¹⁰ of where they were aimed.

**Aiming at the Moon.** A burn is aimed at a periselene height, and an inclination to the lunar equator, by Gauss–Newton with
Levenberg's damping on the burn's components, measured on the whole flown trajectory, with continuation for far goals and a
budget so a goal that cannot be met costs seconds, not minutes. An inclination is aimed at in the B-plane first (the plane through
the Moon square to the incoming asymptote), where the trajectory moves almost in proportion to the burn: with B at an angle θ, cos i
= cos θ·sin δ, δ being the asymptote's angle to the lunar pole. So an approach can give only the inclinations whose cosine is
within ±sin δ, and an equatorial lunar orbit straight from an approach near the lunar equator is a plane change after the
insertion, which the planner says.

##### The view among the planets

**One sky, a check mark for each body.** Above the view, *Bodies* lists every body the planner knows, each with a check mark:
- the Earth, always in: the craft's home;
- the Moon;
- the Sun, and with it the planets, JPL's DE440, fetched the first time it is checked;
- each planet, with the catalogue's moons under it;
- a small body picked with the search box.

A body checked is in the plan: drawn, searched for by patched conics, and pulling in the check with every body's pull. Cleared, it
is gone. Checked, a body brings in what it goes round, a moon its planet and a planet the Sun. Cleared, a planet takes its moons
out with it.
- With the Sun cleared the planner is the Earth and Moon it always was: the planner's gate holds it, and nothing of DE440 is
  fetched.
- With the Moon cleared too it is the Earth alone, two-body out to the Earth's sphere, and the Moon is not drawn.
- A planet with none of its moons checked is its system's barycentre again, with the system's GM, as before the catalogue; with
  some, it is that less their shares.

The Sun checked, the plan is flown in the sky about the Sun, on the decades of DE440 its span needs, and a list in place of the
three focus buttons makes any of its bodies, or the craft, the focus. A plan started outside 2000-2100 is not flown there, and the
view says why. So is a start about a body whose check mark is cleared, a probe's about the Sun with the Sun out among them. Time warp goes to ×10M, a year in about three seconds, and the plan's horizon
to ten years; the time bar stops at the plan's end, so the instant on screen stays inside the decades loaded.

**Where an arc is drawn.** As in Kerbal Space Program, each arc is drawn about its own body, and what the view changes is where that
body is put (`src/lib/mission/drawn.ts`). The view is centred on its root, the focus's planet-level body: the Earth for the Earth,
the Moon or a craft near them, Mars for Mars, the Sun for the Sun.
- The root's own arcs are drawn as they are.
- An arc about a body in the root's tree has that body where it is: at each point's instant for a crossing, drawn as flown, and for
  a run of closed orbits about it at one instant, now, clamped to the run. So before the craft gets there, a lunar orbit meets the
  arc that brings it in.
- The arcs outside the root's tree are chained as one run, about the lowest body above them and the root, with the root where it
  was as the path left its tree. The leg after the Earth's sphere is drawn with the Sun at −E(t₁), so it starts where the
  departure drawn about the Earth ends, and Mars is drawn where it will be when the craft gets there.

`tests/mission/drawn.test.ts` holds the path unbroken at every crossing and burn, to 0.1 m, about the Earth, the Sun, Mars and the
Moon: an escape, a transfer to Mars, a pass through the Earth's sphere, and a trip into orbit about the Moon.

**Precision.** A single float holds 7 digits, so 1.5 AU from the root a vertex is good to 13 km, a jitter once the view is close.
Each body is a group placed in double precision, each line is cut into chunks of 24 points placed at their first, and the craft's
and the nodes' markers are placed by their objects with their one point at the origin; three.js forms every model-view matrix on the
CPU in doubles. Placed by its vertex, the craft's marker was 2.2 px off the centre of a view following it half a year out; now it
is on it to the pixel. The axes are ICRF, or the Earth's mean equator at the plan's epoch when the root is the Earth, so the Earth's
own view and the Sun's agree, and the orbit wanted's handles are where its maths puts them.

**Orbits through what they carry.** A planet's orbit is its osculating conic about the Sun. Sampled evenly, a chord a degree and a
half long passes 59,000 km, most of a Jupiter radius, off Jupiter. So the root's own orbit is sampled from its place now, both ways,
in steps growing as the cube, and drawn again once it has moved a twentieth of the camera's distance; every other orbit is redrawn
as the day changes. The arc the craft is on gets points closing in on the craft by halves of its even step, so the line passes
through the craft: an even chord a degree long, 1.5 AU from the Sun, passes 8,600 km off it. About a planet with moons, each
moon's osculating ellipse is drawn round it too, again each hour.

**One search box.** Beside the focus list, *Find a planet, moon, asteroid…* finds any body of the Sun's sky by name (the Sun, the
planets and the moons), and the asteroids and comets by name or designation. The 0.5 MB of them is fetched the first time the box
is used. The list puts a designation given whole first ("433", "1p"), then names that start with the words, then names that hold
them. The arrow keys move through it, Enter picks, Escape empties the box, as in the console's picker. A body picked is the view's
focus. A small body joins the sky first: one at a time, a second taking the first one's place. The note at the foot of the view
then says how it is flown.

**What is drawn small.** A body under 7 px across is a ring that keeps its size, as the Moon on arrival is, and a body within 12 px
of the one it goes round is drawn as that one's dot: seen from the Sun, the Moon puts no ring or name over the Earth's. The planets
are shaded spheres in their own colours, lit from the Sun, which lights itself. The orbit wanted is about any
planet or moon the craft goes round, and after a node on a cruise about the Sun the panel says it is not offered there.

**Found while checking it**, in the preview and the browser suite:
- the Earth's name, at its centre, was hidden by its own sphere, as a label behind it is;
- the page hands the scene a plan flown in the new sky a moment before the sky itself, and switching back to the Earth and Moon
  threw: the scene now draws a plan only once it is flown in the sky the view is in;
- the craft's marker and the planets' orbits off where they are (above);
- the orbit wanted, asked for about the Sun, would have thrown: its frames were the Earth's and the Moon's;
- a start moved to another decade asked the sky for places it does not have before that decade came: the planets now wait at the
  span's edge.

##### The Lagrange points, and the frame turning with a pair

The Earth–Moon page's libration points, for any pair of bodies the plan is flown among (`src/lib/mission/lpoints.ts`,
`LagrangePanel.svelte`): a body and one that goes round it, the Earth and the Moon, the Sun and any planet, a planet and any of its
moons. The panel picks the pair (the Earth and Moon first, else the Sun and Earth), lists the five points at the clock's instant
with their distances from both bodies and how each holds a craft, and says the pair's mass ratio, its separation now and the range
of it on its orbit, the barycentre, and Routh's verdict on L4 and L5.
- **The points** are the circular restricted three-body problem's, set at the pair's separation and in its orbit's plane at the
  instant, as the Moon page set them: the three on the line through the pair are the Moon page's own roots (`Lunar.collinear`,
  bisection to adjacent doubles and Newton's polish) on the pair's mass ratio, L4 and L5 the equilateral vertices, L4 ahead. For
  the Earth and the Moon they are the Moon page's `lagrange()` to the bit, at 64 instants across the century.
- **The pair** is the secondary with whatever goes round it, as one body at their barycentre with their GM: the Earth and its
  Moon about the Sun at DE440's Earth–Moon barycentre (to 10⁻⁶ km), Jupiter with its moons at its system's. The primary is the
  body alone. With the Moon's check mark cleared, the Earth is the Earth alone, as the plan flies it.
- **How a point holds a craft**: the three on the line are saddles, e-folding in 1/(λn), λ from λ⁴ + (2 − c)λ² + (1 + c − 2c²) =
  0; L4 and L5 hold it while μ is under Routh's limit, 0.03852, and lose it above, at the growing root of λ⁴ + λ² + 27μ(1 − μ)/4
  = 0. Pluto and Charon are over it (μ = 0.1088): their L4 and L5 e-fold in 2.6 days. Each is held to the roots of the linearised
  problem worked out afresh from the potential's own gradient, for six pairs either side of the limit.
- **Shown**, the five are drawn as diamonds with their names, with the barycentre, the line the collinear three sit on and the two
  triangles, the view pulled back until all five are in sight. A point within a few pixels of either body on screen is drawn as
  that body's dot (the Sun and Earth's L1 and L2 seen from AU off), and the barycentre is not drawn while it is inside the primary
  (the Earth and Moon's, 4,671 km from the Earth's centre at the mean separation; the Sun and Earth's, about 450 km from the Sun's).

**Turning with the pair** puts the view in the frame those points stand still in. The scene is turned into the pair's axes now
(toward the secondary, ahead of it, above the pair's plane), so the Moon holds still on the line from the Earth as the clock runs,
and the plan is drawn as that frame sees it: each point turned by the frame at its own instant, not now's. A way out to the Moon
is the curve the textbooks draw; the Moon on arrival is on the line, at its distance then. The orbits of the bodies, the plan's arcs
as drawn in the fixed frame, the nodes and the orbit wanted belong to the fixed frame and are not drawn; nodes are edited with
the view still. Among the planets the Sun and Earth's frame holds their L4 still on screen over a month.

The points of the turning frame's line are spread along each arc by its true anomaly, three degrees apart, so a close pass is
drawn as finely as its arc, and by time, two degrees of the frame's own turn apart. The first draft spread them by anomaly alone,
and took an ellipse's end anomaly by its share of the period, as on a circle: a way out to the Moon was followed for its first
hours, then drawn as one chord, the craft a day on 15 px off the line drawn. The browser suite found it; two tests now hold the
spacing, by anomaly and by time, and the craft is on its line to 0.03 px.

`public/moon.html` sends the reader here (`mission.html#lagrange`, the points shown), and the console's links that went to it go
to the planner.

##### A trip to another body

The panel *A trip to another body* plans the way there in four steps, each a manoeuvre node like any other once it is in the plan.
It leaves from the orbit the plan is on after its last node, and goes to a child of that orbit's body (the Moon, from the Earth;
Titan, from an orbit about Saturn) or, in the Sun's sky, to a body that goes round the same parent (a planet, from the Earth).

**The windows.** A porkchop: for each departure date and time of flight, the Lambert transfer and what it costs, worked out in a Web
Worker (`src/mission/workers/trip.worker.ts`, a check-deps layer of its own, `mworkers`, lib and shared only) so the page does not
stop for it.
- To the Moon, it is the planner's first porkchop: two days of departures from the craft's own orbit, 2.5 to 5.5 days of flight,
  each cell's burn from where the craft is, and the capture there.
- To another planet's moon, it is the same porkchop about that planet: 1.2 of the moon's periods of departures and a fifth to two
  thirds of its period of flight, the capture priced at the moon's own GM and radius.
- To a small body picked, it is a planet's porkchop about the Sun. Its pull is so slight that the capture is a rendezvous, a burn
  of the arrival's excess speed. To Eros, from the page's 300 km circle in late 2026, the cheapest window departs on 2028-02-17
  for 242 days. Its C3 is 16.5 km²/s², its excess speed at Eros 5.09 km/s, and it costs 10,198 m/s from the craft's own orbit.
  Aimed at 300 km above Eros, the trip gets there in one flight of the plan, sent off its centre by the impact parameter.
- To a planet (`transferPorkchop` in `porkchop.ts`), it runs between the two bodies about their parent, over a synodic period and a
  fifth of departures (so the next window is whole in it), and from half to one and a half of Hohmann's time of flight, within the
  ephemeris. Each cell's C3 is the square of the departure's excess speed. From a circular parking orbit of radius r the burn is
  √(v∞² + 2μ/r) − √(μ/r), and the capture into a circle at the periapsis asked is the same formula at the far end. The grid,
  120 × 60, takes 20 to 70 ms.
- The plot is shaded in one hue, the cheapest strongest, out to twice the least C3 (or half as much again of the least burns), and
  past that faintest. The cheapest windows are listed beside it as a table.

  To a planet the windows are listed by the burn from the craft's own orbit, since a way out far from its plane turns the plane
  too. From the page's 300 km, 28.5° circle in late 2026, the 2028 window, the least C3 of the two (9.00 km²/s² against 9.22),
  costs 11,495 m/s, because its way out lies far out of that orbit's plane. The 2026 window costs 3,601 m/s. The panel names the
  orbit of the same inclination that would hold the way out (its ascending node), which the craft panel's own orbit can be set to.

**The departure** (`src/lib/mission/trip.ts`).
- A hyperbola that leaves along Ŝ at v∞ has its periapsis ν∞ = arccos(−1/e) behind the asymptote, e = 1 + r·v∞²/μ. So the burn
  point is where the parking orbit's radius makes that angle with Ŝ. The hyperbola's plane is the one through that radius and Ŝ,
  and the burn gives its periapsis speed in that plane: along the orbit when the orbit's plane holds Ŝ, with a turn of the plane
  when it is a little out of it.
- No point will do when Ŝ is more than 180° − ν∞ out of the plane (about 30° at 3 km/s from 300 km). The burn is then along the
  orbit where the radius comes nearest, and the panel says how far off the way out is.
- Of the passes of that point, the burn takes the one whose hyperbola reaches the sphere's edge when the transfer, leaving the
  centre on its date, would be there: half a day after the transfer's date for the Earth, as a hyperbola outruns a straight line
  at v∞.

Given the transfer's own v∞, a cruise to Mars missed it by 4.4 million km. Patched at a sphere of finite size, the hyperbola keeps
some speed over v∞ there (3.14 km/s at the Earth's sphere for 3.0 at infinity), and the transfer leaves from the edge, days
later. So the excess velocity asked of the burn is corrected by what the craft has at the edge against what a Lambert transfer
from there needs, round by round, each about eight times closer, to 0.06 mm/s (`departureTo`).
The transfer is also sent at the right point:
- Aimed at the planet's centre, the craft comes in straight down. The periapsis then grows only as the square of the miss, so
  an aim solved from there cannot start: the first trial of this check stalled 14 km short after 191 flights.
- The transfer is therefore sent off the centre in the B-plane by the impact parameter of the periapsis asked, on the side that goes
  round the way the transfer does (`arrivalPoint`). It then arrives 70 to 102 km from the periapsis asked, for 300 km to 5,000 km.

**The aiming, the insertion, the visits.**
- `aimAt` and `insertionAt` (`target.ts`) are the Moon's aiming and insertion with the body as a parameter. The Moon's calls are
  the same arithmetic, and the planner's gate holds them to their record.
- A trip that does not enter the body's sphere is aimed in by its closest approach. Aimed at a 300 km periapsis above Mars, the
  departure converges in 8 to 15 flights of the plan (20 to 90 ms, in the worker).
- Each visit of the plan is read out (`visits`): its periapsis, the excess speed in and out (one for an unpowered flyby), the
  angle it turns the craft's course (2·arcsin(1/e) for one arc), and the orbit about the parent after it.

**An Earth–Mars Hohmann transfer against the closed form** (`verify-mission.js`, section 5). On a sky made for it, the Earth and
Mars on circles of 1 and 1.524 AU in one plane, the closed form says 258.9 days, v∞ 2.946 km/s out and 2.650 in, burns of 3,590.3
and 2,091.9 m/s from and to 300 km circles. Flown:
- The porkchop's least C3 is Hohmann's, 8.6793 km²/s², 0.25 days of flight off (its grid's step) and on the window's day.
- The departure from a parking orbit in that plane is along it.
- Aimed at a 300 km periapsis above Mars in 59 flights, the departure is 3,549.6 m/s and the capture 2,077.2 m/s. They are 40.7
  and 14.7 m/s under the textbook's: patched conics credit the planet's potential at the sphere's edge, 2μ/r_soi. With that
  term the closed form gives 3,552.2 and 2,078.4 m/s, 2.6 and 1.2 m/s from what is flown.
- The cruise is 1.00017 × 1.52395 AU, and it takes 0.8 days less than half its period from the burn to Mars's periapsis.

The suite holds these to the envelope measured, plus 20 %.

In the page, from its 300 km, 28.5° circle in the Earth and Moon's sky, the trip to the Moon departs at 3.9 km/s. That is more than
the 3.1 km/s from a circle in the Moon's plane: that circle is out of it, and the porkchop reckons from the craft's own orbit. Aimed
at 100 km in 33 flights, it inserts at 0.80 km/s.

##### Round the Moon and home: a free return

One burn takes the craft behind the Moon and back to the Earth with no other, as Apollo's first flights went. *Round the Moon and
home*, under the Trip panel's Moon, asks for the height above the Moon (the trip's own field) and the perigee to come home to, 50 km
as it stands, in the Earth's air. Simple mode has it as a step (above). It leaves from the orbit after the plan's last burn, within
two days, and the burn found is a node like any other.

**How it is found** (`src/lib/mission/freereturn.ts`, in the trip worker).
- The craft passes ahead of the Moon and goes round it against the Moon's own motion, which takes speed from it.
- At one height above the Moon there is one time of flight that comes home. A slower flight is turned too little and passes the
  Earth wide on one side; a faster one is turned too much and passes wide on the other.
- The search is in that time, from 2 to 5 days. For each, it takes the cheapest Lambert departure of the two days to a point ahead
  of the Moon, and moves that point until the plan, flown as any plan is, passes at the height asked.
- What it brings to zero is signed: the square root of the return's perigee radius, + for a craft that comes back round the Earth
  the way it left, − for the other way. The perigee itself has a fold at zero, where the way back points at the Earth's centre, and
  the first trial of this search, which solved for it, stopped there.
- The aiming (`refine`) then meets both heights at once, the Moon's within half a kilometre and the perigee within one. In Simple
  mode the burn is kept in the map's plane.

**What it costs.** From the page's 300 km, 28.5° circle on 2026-11-01:

| Height above the Moon | Burn | To the Moon | Home |
|---|---|---|---|
| 100 km | 3,504 m/s | 2.82 days | 5.77 days |
| 1,500 km | 3,515 m/s | 3.10 days | 6.37 days |
| 10,000 km | 3,538 m/s | 3.90 days | 8.08 days |

About 1,450 to 1,660 m/s of each is a turn of the plane, since that circle lies out of the Moon's. A flight takes 0.2 to 0.4 s to find.

**A height with none** is refused with the nearest that has one. At 45,000 km the page names 23,700 km, which takes it a few seconds
to find: higher up, the Moon turns the craft too little to send it home. A free return is refused too from an orbit about another body
and from one that leaves the Earth.

**What patched conics leave out** (`verify-mission.js`, section 7: five heights at two dates, from a circle in the Moon's plane, flown
again with the Earth and the Moon pulling together).
- Planned at 1,000 to 10,000 km, the craft passes the Moon 668 to 1,063 km lower. Those planned at 1,000 and 3,000 km do
  not come home in the week flown.
- Planned at 100 or 500 km, it hits the Moon.
- The page says so under each free return it puts in ("about 600 to 1,100 km lower"), and points to *Every body's pull*, which flies
  the plan that way. A real flight corrects its course on the way, as Apollo's did.

##### Probes from JPL Horizons

The craft panel's *Probe* starts the plan from a real spacecraft: one of eight, its state about the
Sun from JPL Horizons at the hour the plan starts in. The page asks for it through its own server
(`src/mission/state/probes.svelte.ts`, the server's `/api/horizons/:probe`, above), which asks
Horizons once an hour for each probe and keeps the answer. The page asks again when the plan's start
moves to another hour.
- The page checks first that its server is there: `/api/health`, answered with the API's own header.
  Without it (a static deploy, a page opened from a file) there is no probe to pick, and the panel
  says why.
- Picking one puts the view among the planets, where a start about the Sun can be flown. Asked for
  in the Earth and Moon's sky, it is not flown there, and the view says so.
- A probe inside a planet's sphere is handed to that planet at once. Juno, at 09:00 UT on
  2026-10-29, is 5.8 million km from Jupiter, and the planner flies it on a 32.7-day orbit with
  apojove at 5.8 million km and e = 0.973, as Juno flies its extended mission.
- Before a probe's launch, or past its predicts, Horizons has no state, and the panel says that: for
  Juno, after 2028-09-02.
- GCAT's masses and engines are for the console's catalogue and the lunar orbiters, so a probe keeps
  the preset chosen.

`tests/server/horizons.test.ts` holds the route to Horizons's own answers, recorded once
(`tests/server/fixtures`):
- the question asked, its User-Agent, and the hour;
- an hour's answer kept and an answer in flight shared;
- two probes asked together answered in turn;
- "no ephemeris" kept as an answer;
- refusals asking nobody;
- outages never kept;
- an answer it does not understand not read as a state.

`serve.test.ts` asks it through the Node adapter, and the browser suite works the panel both ways,
without the server and with it.

##### The plan in the link

The address carries the plan (`src/lib/mission/link.ts`, `src/mission/state/link.svelte.ts`). Once the plan changes, the page
writes it into the address's fragment, so a bookmark, a reload or a link sent to someone opens the same plan. A browser never sends
the fragment to a server: the plan goes no further than the reader and whoever they send the link to.
- **What it holds:** the plan's start; the craft (an orbit of the reader's own; a catalogue spacecraft or an orbit designed in the
  console's planner, each with the element set the plan was made on, since the catalogue's next set, or the designer's browser, is
  not that one; a lunar orbiter or a probe by its name); its mass and engine and the preset they came from; every node; the
  horizon; the check marks and the asteroid or comet in the sky; the orbit wanted and the transfer chosen; and the view's focus
  and Lagrange pair, shown and turning. A plain plan is a short line:
  `#plan=1&t=20261030T120000Z&src=own&orbit=earth,300,300,28.5,0,0,0&craft=probe&mass=600,900,315,440&h=10`.
- **Exact.** Every number is the shortest decimal that reads back as the same double, −0 kept, so the plan read back is the plan
  written and flies the same trajectory to the last digit. A node's instant is milliseconds after the start, which comes back
  exactly for two instants within a factor of two of each other (Sterbenz); one that would not is written whole, after an @.
- **Read strictly.** A value the page could not fly refuses the link (a date that is none, an element set whose checksum fails, a
  horizon the page does not offer, an asteroid in the Earth and Moon's sky), and a note over the page names the part. The page
  then starts as it always does, or, for a link typed into the address of the open page, keeps the plan it has. A link from a
  newer planner is refused as such; a setting of the view it cannot read is dropped alone.
- **Written gently.** With `history.replaceState`, so the history gains no entry and Back leaves the page as it always did; once
  the plan has been still for 0.3 s, and never more than once a second (Safari refuses a page more than a hundred address changes in
  thirty seconds, and a held handle changes the plan every frame); and never for the plan the address holds already, so a page
  opened plain stays plain, a link opened stays as it was, and the Moon page's `#lagrange` stays until the plan changes. What a
  link names that comes later (the asteroids and comets, GCAT's table) holds the address as it is until it is here.
- **Copy link**, in the header, writes the plan to the address at once and copies it; where the clipboard refuses, the page says
  to copy the address instead.

##### What patched conics cost, measured

KSP's model is a model. `verification/suites/verify-mission.js` flies the same trips again with a numerical integration of the
Earth and the Moon as point masses (Dormand–Prince 5(4) at 10⁻¹², the Moon on the same ephemeris, the indirect term in: written
apart from the planner, with a self-test of its own). Each trip leaves a 300 km circle, aimed by the planner:

| Departure | Planned periselene | Integrated | Difference | Periselene time |
|---|---|---|---|---|
| in the Moon's orbit plane | 100.1 km | −368.7 km (an impact) | −468.8 km | 153.1 min sooner |
| in the Moon's orbit plane | 500.4 km | −6.5 km (an impact) | −506.9 km | 153.7 min sooner |
| in the Moon's orbit plane | 2,000.0 km | 1,378.0 km | −622.0 km | 157.0 min sooner |
| in the Moon's orbit plane | 5,000.0 km | 4,198.7 km | −801.3 km | 160.7 min sooner |
| in the Moon's orbit plane, polar arrival | 100.0 km | 32.1 km | −67.9 km | 91.6 min sooner |
| 28.5° | 100.0 km | −464.1 km (an impact) | −564.1 km | 62.2 min sooner |
| 28.5°, polar arrival | 1,000.0 km | 836.5 km | −163.5 km | 54.6 min sooner |
| 51.6° | 300.0 km | −533.3 km (an impact) | −833.3 km | 183.5 min sooner |

The integrated periselene is always the lower and the sooner one: outside the sphere patched conics leave the Moon's pull out,
and over the last day or two of the approach it draws the craft in and speeds it up (from 200,000 km to the sphere's edge it adds
about 50 m/s to a 1 km/s approach). A low periselene planned with patched conics is an impact; a real mission is planned again in a
full force model and corrected on the way. The planner's own insertion burn, given blind at its planned instant to the integrated
craft, still captures it, but that instant is after the real periselene and the orbit it leaves meets the surface. A catalogue
spacecraft's two-body arc is 463 km from SGP4 a day later for the ISS and 1,056 km for KNACKSAT-2: SGP4 has the Earth's bulge and
drag, and the planner does not. The suite holds each of these inside its measured envelope plus 20 %.

**The page's own check.** The panel *Every body's pull* flies the plan again with every body of its sky pulling at once
(`src/lib/mission/fullpull.ts`, in the trip tools' worker):
- **Who pulls.** In the Earth and Moon's sky, the Earth and the Moon, as above. Among the planets, 30 bodies: the Sun, the
  planets, the Moon, the catalogue's moons and a small body picked, each a point mass where its ephemeris puts it.
- **The model.** The craft is integrated about the sky's root, with each body's pull less its pull on the root (the indirect
  term). The integrator is `src/lib/mission/dopri.ts`, the suite's Dormand–Prince 5(4) moved into the planner's maths operation
  for operation, and held to it bit for bit.
- **The burns.** Each burn is given at its instant, along the orbit the craft is on then: about the body whose sphere it is in.
- **What it finds.** Every closest approach, located to a millisecond. The bodies the plan visits are watched even outside their
  spheres, so a miss says how far off it passes.
- **What it reads out.** Each visit as planned beside how it comes out. Each departure's speed kept beyond the body's pull,
  √(v² − 2μ/r), beside the speed at the sphere's edge that patched conics keep. And how far from the patched craft the flight
  ends.

Flown from the same state after the burn, it gives the eight trips above exactly: the four periselenes above the ground to 0.0 mm
and 0.000 ms, and the four below it as impacts on the Moon (`verify-mission.js`, section 6). From the page's own 300 km, 28.5°
circle the trip to the Moon comes out differently from the table, since the check flies the hours in the parking orbit under the
Moon's tide too:
- planned for a 100 km periselene, it passes at 2,191 km, 153 minutes sooner;
- the insertion burn, given at its planned instant, then leaves an orbit that meets the Moon.

Among the planets the largest thing patched conics leave out is at the sphere's edge. They end a body's pull there, so the craft
keeps its speed at the edge for ever. Flown with every body's pull it still has the edge's potential, 2μ/r_soi, to climb. The
2028 trip to Mars, aimed by patched conics at 300 km above Mars:
- it keeps 2.833 km/s beyond the Earth's pull, where patched conics keep 2.990: 157 m/s;
- it passes Mars 13.4 million km out, 15.9 days late (`verify-mission.js` holds both to their envelope).

In Kerbal Space Program's own universe, where a body's pull does stop at its sphere, the plan is exact. In the solar system a plan
made with patched conics is a first draft, which a real mission aims again in a model like this one and corrects on the way. Juno,
from its Horizons state, passes perijove 8,592 km up with Jupiter's moons and the Sun pulling, against 8,212 km by patched
conics, 29 s sooner.

What it costs: a year's cruise is a few hundred steps, a tenth of a second. Ten days in a low orbit are 76,000 steps, about 3 s
in the Earth and Moon's sky and 7 s among the planets. The page gives the integration a budget of 150,000 steps, and a longer
flight says where it stopped.

##### What is checked

`tests/mission/` (240 tests) and `tests/lib/lunar-equivalence.test.ts` (11):
- **Universal variables** against the two-body track's Kepler solver on 10,000 orbits, energy and angular momentum kept on
  hyperbolic and near-parabolic arcs, and two steps landing where one does.
- **Conics** there and back through elements, the singular cases included.
- **Lambert** flown back, and against the independent solver (above).
- **Patched conics:** arcs met exactly where the radius says. The Moon search is held to brute-force scans on 200 transfers
  aimed at the Moon and on 150 aimed at the sphere's edge, where a pass inside lasts hours or minutes. On 120 flybys, an exit is
  never read as an entry, though half of them land a hair inside.
- **Known masses and engines** (`tests/mission/known.test.ts`):
  - the engine table read in seconds and newtons;
  - engines found by name, by their other name, without the maker's word, among names given with "/", with a count, and as
    unsure;
  - families found only where their engines agree; never by a loose prefix; never for a word such as AOCS;
  - the propellant at launch and the estimate flags;
  - the shipped table against its record, and the credit on the page.
- **The Moon on arrival** (`encounters`): a flyby's closest approach is its periselene, against a scan each tenth of a second,
  and the Moon at that instant is that far from the craft. Also checked: an impact, an insertion at the periselene (the visit
  going on in the lunar orbit after it), a node before the periselene, and a node that turns the craft away. A plan that never
  enters the sphere, or starts about the Moon and stays there, has none.
- **The pieces:** the node frame, the rocket equation composing, and the burn time. The frames against the IAU 1976 angles
  and the nutation.
- **The transfer solver:** Hohmann to geostationary (3.89 km/s, the burns 5.3 h apart), the 28.5° plane change merged into
  the climb, the bi-elliptic turn, a Molniya-like target and 300 random ones, each flown to land on its target.
- **The quick nodes, and the aiming:** the B-plane identity, its refusal of an inclination the approach cannot give, and its
  budget counted from outside the solver.
- **The nodes** (`tests/mission/nodes.test.ts`):
  - the handles' rate law (the dead zone, the square, the ceiling, fine mode's tenth), and each handle's component and sign;
  - a click on an orbit flown many times (the next pass after the instant on screen), and a node dragged round and round (a
    revolution at a time, held inside its arc);
  - the quick nodes flown: circles, Hohmann, the equator and the Moon's plane, the refusals, the periselene after a TLI, and
    never the very instant of the node before;
  - the tank's account, taken in the order the plan reaches the nodes, each burn centred on its node.

- **The orbit wanted** (`tests/mission/wanted.test.ts`):
  - there and back through the body's frame, a polar lunar orbit polar to the lunar equator, and LRO's inclination read in it;
  - the handles where they are drawn, and dragged: to where they are, nothing changes; a point off the plane counts as its foot;
    the limits and the ceiling; a circle's handles apart, and its Ap dragged out without a jump; Shift's snapping;
  - the presets, sun-synchronous at 600 km among them (97.7° to 97.9°);
  - the shared plane change to geostationary against a scan of its split, the transfer orbit as one burn at the vis-viva Δv,
    and *Bring it down* reaching its orbit, then re-entering;
  - every way to the transfer orbit, flown, ending there. This includes a burn given at the plan's very start: its flight was
    once read off the arc of no length before the burn, the 300 km circle, so the page said those burns did not end there;
  - the drawn legs meeting the burns, a transfer whose burns fall past the plan's end never the one flown, and the transfer
    about the Moon.
- **The orbit wanted among the planets** (`tests/mission/wanted-elsewhere.test.ts`):
  - offered about the eight planets and fifteen moons, never about the Sun; its frame's pole each body's own, and the orbit a craft is
    on read back through it;
  - its presets' heights, above the ground, the air and under the ceiling; coming down only where there is air;
  - every preset about every one of them, reached: the plan flown to it, and the burns given again two-body in the test, end in the
    apsides and the inclination asked for;
  - its handles dragged about Mars to the ground and the ceiling, and about Jupiter under its 1 bar level.
- **The view among the planets** (`tests/mission/drawn.test.ts`): the path unbroken at every crossing and burn about four roots,
  the root's own arcs turned into ICRF, the leg after the Earth's sphere chained at −E(t₁), a lunar orbit about the Moon as the
  craft arrives until the clock is there, and a planet met on the way where it will be. About the Sun an inclination is to the
  ecliptic of J2000: the Earth's own path lies in it, and Mars's is 1.85° out of it (`solar-sky.test.ts`).
- **The moons** (`tests/mission/moons.test.ts`):
  - held to their record, and within their recorded misses of Horizons's places every five years over 2000-2100;
  - their velocity the derivative of their place, and Laplace's resonance kept;
  - in the sky about the Sun, each its planet's child, with the planet's own GM;
  - the system's centre of mass DE440's barycentre to 0.1 m, and the planet's search widened by its centre's swing;
  - a porkchop about Saturn priced on Saturn's GM and Titan's;
  - the bodies the check marks leave out: a planet with its moons, a moon by itself, the Moon, never the Earth; a planet with none
    of its moons its system's barycentre again; and the Earth alone flown as the Earth and Moon's sky until the Moon's sphere;
  - the four too small to patch drawn and never searched for;
  - a craft about Saturn, sent at Titan, entering its sphere.
- **The Lagrange points** (`tests/mission/lpoints.test.ts`): the Earth and Moon's the Moon page's `lagrange()` to the bit; the
  classic numbers at the mean separation; each point where the potential's gradient vanishes, in a tilted, eccentric pair; how each
  holds a craft against the linearised problem's roots, and Routh's limit, Pluto and Charon over it; the Sun and Earth's 1.5
  million km and 23 days; the pairs a sky holds, each secondary's system at its barycentre (DE440's Earth–Moon barycentre,
  Jupiter's, Saturn's and Pluto's); and the plan in the turning frame, its distances from both bodies the ones flown, its points
  three degrees of anomaly and two of the frame's turn apart, a closed orbit followed through every turn, and its budget kept.
- **The plan at a glance** (`tests/mission/summary.test.ts`): the burns the plan reaches counted at the tank's own figures, a node
  before the plan starts not; how far short the tank falls; and the end and its instant from the trajectory's last arc.
- **A free return** (`tests/mission/freereturn.test.ts`):
  - one burn and one pass, at the height asked, against the Moon's motion and behind it, then down through the Earth's air, going
    round the Earth the way it left, at 10,000 km too, where a faster flight comes home the other way round;
  - kept in the plane, with no normal part; from an orbit tilted to the Moon's, and from a long ellipse, at the cheapest departure of
    the two days against a scan of them;
  - within the two days from an orbit 3.9 days round (the first draft burned at its next periapsis, after them), a second after the
    plan's last burn where that is the cheapest, and to the perigee asked;
  - a height with none refused, and the one named flown; no height, an orbit about the Moon and one leaving the Earth refused.
- **Simple mode** (`tests/mission/simple.test.ts`):
  - the flat map's plane: the Moon's (normal to its r and v at four dates, 18 to 29 degrees from the equator), the start's with the
    Moon cleared, the equator's for a fall straight down; its up the pole seen in it; an orbit going round with the Moon
    anticlockwise on it;
  - an own orbit turned into the plane: its normal the plane's to 1e-12 for 200 planes and the Moon's, about either body, its
    heights and phase kept; and the tilt, in radians, the same either way round;
  - a round orbit at a height, out to 35,786 km and in to 300 km, for Hohmann's two within 0.1 m/s and half a transfer apart; from an
    ellipse and after a burn; refused under the surface and when round there already;
  - down through the air from three orbits, ending in re-entry; refused about the Moon and for an orbit coming down already;
  - home from a 100 km lunar orbit at four dates and four phases: in the plane, 700 to 900 m/s, within a lap, a perigee of 50 km to
    1 km, ending in re-entry; from a retrograde orbit and after a burn; refused for an orbit not about the Moon, leaving it, or
    square to its motion;
  - the aiming in the plane: 100 km above the Moon with the normal part left at 0, where Full mode's aiming moves it.
- **The plan in a link** (`tests/mission/link.test.ts`):
  - 3,000 seeded plans of every kind of start, their numbers' bits drawn at random, read back as the plans written, bit for bit
    (−0 among them), and written as the same text again;
  - a plain plan a short line of its own; nothing in a link that a fragment, or a Markdown link round it, chokes on; every
    spacecraft of the catalogue carried by its own element set and name; a plan read back flying the trajectory it flew;
  - a node's instant exact as milliseconds from the plan's start, or whole after an @ where that would not come back;
  - no plan read from another fragment (the Moon page's #lagrange among them); a link refused part by part where it holds what
    the page could not fly, and one from a newer planner as such; a setting of the view it cannot read dropped alone;
  - the address written once the plan is still and never more than once a second: once for a handle held two seconds, a change
    taken back not at all, and never for the link the page was opened with.
- **The small bodies** (`tests/mission/small.test.ts`):
  - held to their record, its rule and its counts, with Pluto left to DE440;
  - the four flown within their recorded misses of Horizons;
  - their velocity the derivative of their place, and their energy their orbit's;
  - found by the search box's words in the rule's order, wherever each is in the table;
  - one picked: the Sun's child where its elements put it, moving no planet, searched for on bounds that hold it, and met by a
    transfer sent at it.
- **The check with every body's pull** (`tests/mission/fullpull.test.ts`):
  - the integrator is the node suite's reference to the bit: forward, backward, a first step given, an event located;
  - the Earth's own sky flown as that reference flies it, burn and all, to the bit;
  - with nobody but the root pulling, Kepler's flight;
  - a closest approach where a scan of the flight puts it, to 5 cm;
  - each way a flight ends: a re-entry, an impact, the root's sphere left, the ephemeris's end, the budget;
  - a start in the mean equator of date turned at its epoch, and each burn along the orbit the craft is on;
  - the speed a departure keeps beyond the Earth's pull, √(v² − 2μ/r_soi) of the edge's;
  - a visit matched by its rules, and the marks leaving the flight as it is.
- **A trip to another body** (`tests/mission/trip.test.ts`):
  - the departure from a parking orbit leaves exactly along the excess velocity asked (200 seeded ways out within the plane's
    reach, to 10⁻⁹ rad and 10⁻⁹ of the speed); it is a burn along the orbit of √(v∞² + 2μ/r) − √(μ/r) when the plane holds the
    way out; out of reach, the burn is along the orbit and says how far off; it is given at a pass of the burn point, half a
    revolution at most from the right one;
  - corrected at the sphere's edge, a cruise in the 2028-29 window meets Mars, where one for the transfer's own v∞ passes
    millions of km off; sent at the arrival point, it comes within 125 km of the periapsis asked, round Mars the way the
    transfer goes, and is aimed in within twelve flights;
  - on circles in one plane, the porkchop's least C3 is Hohmann's, at its time of flight;
  - at Mars: a periapsis and a polar arrival aimed in its B-plane, where cos i = cos θ · sin δ; an insertion into a circle or
    the apoapsis asked; a flyby's excess speed in and out one, its turn 2·arcsin(1/e), and the arc it leaves on; a miss measured
    by the closest approach.

  In a browser, `verify-mission-ui.js` (186 checks) works the nodes, the orbit wanted, the Moon on arrival, GCAT's figures, the
  view among the planets, a trip to another body (from a start of its own, 2026-10-30 00:00 UTC: from 06:00 UTC that day on, the
  way to Mars passed through the Moon's sphere and its aiming ran out of flights), the Lagrange points, the plan in the link, the
  panel's tabs and Simple mode as a reader would, opening each tab before its controls:
  - GCAT's figures for a satellite and a lunar orbiter picked: a count of engines, Zarya, and a CubeSat with no engine. Then a
    preset and a typed figure in their place;
  - nodes added, typed, held by their handles, put on the orbit by a click and slid along it;
  - the quick nodes' Hohmann burns to the m/s, the tank's shortfall, and the keyboard's way;
  - the orbit wanted framed, its transfer to geostationary to the m/s, flown, short of the tank by the rocket equation, and put
    into the plan, landing there;
  - its handles dragged and a height typed, sun-synchronous against J2, and from a lunar orbit an Earth orbit refused and a lunar
    one reached;
  - the Moon on arrival, for a flyby the suite works out with the planner's own maths:
    - it is where the ephemeris puts the Moon at the closest approach, and its words give that time to the second;
    - it is a ring far out, and gone once the clock passes its instant;
    - after an insertion, the lunar orbit is drawn round it; aimed at the Moon's centre, it says impact;
    - there is none for a plan that never gets there;
  - the view among the planets:
    - the warp to ×10M and the ten-year horizon; Solar system flying the plan in the Sun's sky, any of its bodies the focus;
    - about the Earth, the Earth's own view with its name; Mars at the centre, drawn whole; from the Sun, every body in sight a
      ring, and the Moon the Earth's dot;
    - a departure drawn unbroken, to half a pixel from the Sun and 600 m about the Earth;
    - mid-cruise, the craft at the centre and on its line, and its marker there to the pixel, read back from the frame (placed by
      its vertex, it was 2.2 px off);
    - Jupiter at the centre for forty frames of ×10M; the orbit wanted not offered about the Sun; a start before 2000 not flown;
      and back to the Earth and Moon;
    - the check marks: the list as it opens, Jupiter cleared taking its moons out, Europa checked bringing Jupiter back while Io
      stays out, and the Moon cleared, the plan flown about the Earth alone;
    - the nineteen moons each a focus, and Io's view about Jupiter with the four Galilean moons in it;
  - the Lagrange points:
    - the Moon page's address sending the reader on to them, drawn;
    - the Earth and Moon's five in the table at the clock's instant, to the km of the planner's maths, and drawn, named and in
      sight, the barycentre inside the Earth not;
    - turned with the pair: the view saying so, the fixed frame's arcs, labels and nodes gone, the turning line as many points as
      the maths gives; the Moon still on screen over a day (62 px in the fixed frame), the craft on the line to the pixel a day
      into a flyby, the Moon on arrival on the line at its distance then; and back;
    - among the planets: every pair, each planet's moons after it; the Sun and Earth's L1 and L2 at 1.5 million km and 23 days,
      drawn as the Earth's dot from AU off; their L4 still on screen over a month when turned with them, 77 px off it when not;
  - a trip to another body:
    - to the Moon: the porkchop from the craft's own orbit, its cheapest cell chosen, a cell chosen by a click and moved by the
      arrow keys; the departure the cell said put in; aimed at a 100 km periselene in the worker; inserted into a 100 km circle
      at 0.8 km/s; the visit's readout;
    - to Mars: the porkchop over a synodic period and a fifth, its windows listed by the burn from the craft's own orbit; the
      departure put in, the plan reaching Mars's sphere, and "Mars on arrival" drawn there; aimed at a 300 km periapsis; the
      flyby's readout (its excess speed in and out one, its turn, the orbit about the Sun after); inserted into a 300 km circle;
    - from that circle, the orbit wanted about Mars: its three presets, the view turned to Mars with the four handles in sight, a
      transfer flown to 225 km over the poles, Ap dragged out, the link opened in a page of its own with the same orbit and the same
      transfer, its burns used, and coming down to 55 km;
    - each flown with every body's pull: the Moon's visit as planned and as flown; to Mars, the speed kept beyond the Earth's pull
      under patched conics' and Mars passed outside its sphere; and the check marked as flown for the plan before, once it
      changes;
  - the one search box:
    - a moon, an asteroid and a comet found, the box a combobox, and the asteroids and comets fetched once, when it is first used;
    - Halley picked by its designation with the keys, its note saying its elements are of 1968;
    - Eros by name, taking the comet's place in the sky, the view about it;
    - a trip to Eros found, put in, aimed and inserted about it;
  - a probe:
    - without the page's own server there is none to pick, and the panel says why;
    - with it, the eight listed, and Juno asked for the hour the plan starts in and flown about Jupiter on its 33-day orbit;
    - not flown in the Earth and Moon's sky;
  - the plan in the link:
    - a page opened plain left plain, and the plan written to its address once it changes, with no entry added to the history;
    - that link opened in a page of its own: the same start, nodes, horizon, orbit wanted and view, flown to the same trajectory to
      the last digit, the address left as it was opened;
    - a catalogue spacecraft's link starting the craft from the element set it carries, and saying so; among the planets with 433
      Eros, the decades and the asteroid fetched, the view on it, and the address not written while they come;
    - a link that cannot be read, opened or typed into the address, leaving the page as it was and saying which part; a newer
      planner's said so; a plan's link typed into the address of an open page opened there with no reload;
    - the Moon page's #lagrange left as it is until the plan changes; a handle held two seconds written once, after it is let go;
      Copy link putting the link on the clipboard, and saying to copy the address where the clipboard refuses;
  - the panel:
    - five tabs, Burns open first and its panel the one shown, each panel named by its tab; the arrow keys, End and Home between
      them, the focus with them;
    - the plan at a glance against the rocket equation worked out here: none of the tank asked with no burns, 1,000 m/s of its
      2,831 and the bar its share, and 3,300 m/s, 469 short in red, the end the escape the trajectory's last arc says; its craft
      opening the Craft tab;
    - "How it works" folded until pressed; a node put in by a click on the orbit opening Burns from another tab; a link opening the
      tab of what it carries;
  - Simple mode:
    - the flat map straight above the Moon's plane worked out here, the pole up it, turning off; a drag panning and the wheel
      zooming, nothing turning it; an own orbit turned into the plane, and again for a new start;
    - a burn tapped onto the orbit with four handles and two parts in plain words; a normal part typed in Full kept and said; Full's
      layers not drawn; the link reopening the plan in Simple to the bit, and Full in 3D again;
    - the steps against vis-viva worked out here (2,426 m/s to put the high point at 35,786 km, then round there), the map's Low and
      High, Undo, a round orbit at 2,000 km from the ellipse left, down through the air with the summary's end, a refusal and a step
      not offered, each saying why, and the ISS tilted to the Moon's plane and turned into it out of the plane;
    - to the Moon, round it and home from 2026-11-01: each burn in the plane, and the plan flown again here passing 100 km above the
      Moon, round at 100 km, and back to a 50 km perigee in the air; the tank's shortfall as the summary says it; Undo;
  - a free return:
    - under Trip, one burn that flown again here passes 2,000 km above the Moon and comes home to the 60 km perigee asked, with what
      it says of it; asked for again at 800 km, in the first one's place; at 45,000 km refused, with the nearest height;
    - Simple mode's step, in the plane, at 1,500 km as it stands and home to 50 km; Undo; and a height with none refused there too;
  - nothing fetched from anyone else.

  `verify-mission-layout.js` (`npm run mission-layout`, run.js's stage `mission-layout`, alone) asks the console's layout suite's
  questions of the planner (lib/layout-probe.js's sweeps) at ten sizes
  from 1440 x 900 to 320 x 568, in light and dark, in eighteen states (a node, a tab's "How it works", the Target tab's orbit
  wanted, the Lagrange tab turning, the Trip tab's porkchop, the Craft tab's catalogue searched, the note on a link, the list of
  bodies, the planets, the search box's list, and Simple mode's steps, a step said, the way to the Moon, its Burns and its Craft, and a free return in each mode): nothing scrolls sideways, every control is reached and none overlaps another, no
  text is under 12 px or cut off, every control on a touch screen is 44 px or 24 px with 8 px clear, the header is one row and the
  view no sliver, the plan at a glance over a tab row that fits, from 900 px the view and the panel share a screen and the tab row
  stays at the panel's top, and on a screen 700 px tall the view stays at its top as the page scrolls. It found, and the page was
  changed for: the clock's eight rates and the craft's five kinds wider than a phone (a list there now), the mass figures two by
  two wider than a 320 px panel, the porkchop taking its width from a box it widened itself, three kinds of control under a
  finger's size, a body's name not turned back at the view's edge, the Lagrange points framed by their distance from the centre,
  which left L2 at a phone view's edge (each now framed inside the view's middle four fifths, by its own depth), and the clock in
  two rows running over the panel on a short phone (the view now as tall as the map and the clock together). `axe-mission.js` (`npm run mission-axe`, the stage `mission-axe`, strict) runs axe-core's rules at five
  viewports in both schemes in the same states (180): none fails. It found
  the panel's headings starting at h3 under the page's h1, and the map view marked an image with its controls inside it, which
  hid them from a screen reader; and, once Simple mode put a burn the tank cannot give in the selected row, its red on that row's
  inverted ground at 2.7:1 and 2.4:1 (now the other theme's red, 6.4:1 and 5.6:1).
- **The Moon's face and its map:** the IAU rotation goes there and back through the classic `toFixed`, and its sub-Earth point
  stays within the librations for a year. The shipped map is held to its record (size, SHA-256, every tile once, the
  orientation measured at the bake) and to its credit on the page.

**The planner's own gate.** Every check above is a property held within a tolerance, so a change could move the planner's
numbers in their last bits and still pass them all. `npm run gate:mission` (`verification/gate/mission-golden.js`) holds them
exactly.
- **How it runs.** It flies a fixed set of plans in a blank Chromium page, the engine the numbers are asked of, as the console's
  lib-mode gate does. It compares every value with its record, `verification/gate/mission-golden.json` (278 KB), as text. JSON
  prints each double as the shortest decimal that reads back to it, and −0, NaN and the infinities are tagged, so equal texts mean
  equal bits.
- **What it flies** (`mission-golden-cases.js`): the plans of the tests and of the node suite.
  - The seeded scans, kept as SHA-256 digests.
  - An impact, a flyby, an insertion, a trim, a turn back, and the other ways a plan ends.
  - Every quick node, and the tank's account.
  - Every preset of the orbit wanted, with its transfers flown and its handles dragged.
  - The three kinds of start.
  - The Moon and the frames at 64 instants across 2000–2100.
  - The node suite's eight aimed trips.
- **What it says:** BIT-IDENTICAL, or each case that moved and the first value in it that did.
- **Shown to work:** one search constant nudged by a part in ten million moved 11 of the 27 cases. Among them an aimed TLI's
  prograde burn moved by 0.00004 m/s, which every tolerance passes.
- **When it was recorded:** at 330773f, before the body-tree refactor of the second plan, which must leave every value where it
  is.
  - `--write` records only from committed maths: each file's git blob is held to the named commit's.
  - Recording it again needs `--because` and a stated reason, which the record keeps.

**Faults put in.** `npm run mutate:mission` checks that an unmutated copy of the maths passes, then puts 212 faults into
copies of it, one at a time (`verification/fixtures/mutants-mission.json`). Among them:
- wrong constants and powers, and a Stumpff function without its factor;
- signs in Lambert and in the frames, radial out pointing in, g0 rounded, a frame change skipped, and the Moon's prime
  meridian turned the wrong way;
- the Moon search stepping too far, or taking an approach for a retreat;
- no budget, no continuation, no B-plane, and the bi-elliptic threshold typed in;
- handles that grow in proportion to the pull, creep at rest or push the wrong way, a node that jumps a revolution when dragged
  back, a quick node past its arc's end or at the very instant of the node before, a burn not centred, and the tank drawn on in
  the wrong order;
- an orbit wanted about the Moon held in the Earth's frame, or in the Moon's turned over; a Pe dragged off its plane taken as it
  is; an Ap with no ceiling; the tilt read from the wrong side; a circle's handles on top of each other; a transfer taken to fit
  wherever its burns fall; and Molniya's apoapsis over the south;
- an exit from the Moon's sphere read as an entry; and the Moon on arrival put at the entry, at a node before the periselene, at
  every lunar arc, or past a node that turns the craft away;
- GCAT's mass at launch taken as all propellant, kN read as newtons, an estimate's mark dropped, a family taken though its engines
  disagree, and families matched as loose prefixes;
- a transfer's flight read off the orbit before its last burn;
- in the tree: a child's sphere left unsearched, the one searched first entered, not the one met first, a moon's moon handed to
  the planet, a visit ended at the first exit from any sphere, and every pole taken for the Moon's;
- at the frame edge: the precession taken at the crossing, or not at all, and the axes still held at the plan's start;
- in DE440: a velocity left per unit of the record's time, Clenshaw's sum ended with 2τ, the record picked as the nearest start,
  the backward spinners given the IAU's north, the Earth taken for the barycentre, and a plan flown past the decades loaded;
- in the drawing: a transfer into the Moon's sphere taken for a closed orbit, a lunar orbit drawn about the Moon now before the
  craft gets there, the legs outside the view's tree chained one by one, an arc about the Earth or the Moon's place left in the
  mean equator among the planets, the ecliptic's pole mirrored, and inclinations about the Sun read to the Earth's equator;
- on a trip: the departure's burn point on the wrong side of the asymptote, its periapsis speed without the 2 in 2μ/r, the pass
  nearest the transfer's own date, the excess velocity never corrected at the sphere's edge, a transfer sent through the planet's
  centre or round it the wrong way, a visit's turn read off one asymptote, the orbit after a flyby read off the flyby, C3 taken as
  the speed, the parking orbit's speed added to its departure burn, a miss measured from the centre, and an insertion's apoapsis
  height taken as a radius;
- in the moons: the argument of periapsis taken with the node added, Kepler's equation's sign turned, the velocity at the mean
  longitude's rate, the node's turn the wrong way, and the frame's node mirrored;
- about a planet with moons: its centre on their side of the barycentre, its system's GM kept, its search not widened, a moon
  patched once its sphere clears its radius, Laplace's sphere by the square root, a moon's top speed under Kepler's or its nearest
  at its orbit's size, a moon not patched searched for all the same, and a porkchop to another moon priced at the Moon or solved
  on the Earth's GM;
- in the small bodies: the ecliptic turned the wrong way, the mean anomaly in hours, the axis from q over 1 + e, the velocity at
  the mean anomaly's rate, the ellipse mirrored, the search's order taken from the table, Laplace's sphere by the square root, the
  top speed under Kepler's, and the planets' least step of a minute;
- in the check with every body's pull:
  - a tableau coefficient mistyped, the step grown straight after a rejection, and an event's bisection keeping the wrong half;
  - the indirect term's sign, and a body left out;
  - a start left unturned, and a burn given about the root;
  - the farthest points taken for the closest, and a flight ended at the surface under an atmosphere;
  - a visit's window ten times wide, half the edge's potential, and a mark taken at its step's end;
- in the check marks: the Moon kept with its mark cleared, a planet's moons kept without it, and the outer planets kept whatever
  their marks say;
- in the Lagrange points: L5 put where L4 is, the collinear points reckoned from the barycentre, the barycentre on the far side,
  the quartic's middle sign turned, Routh's limit widened, the triangular rate from the imaginary part, a secondary weighed without
  its moons, the Moon's place added unturned; and in the turning frame, every point turned at the plan's start, an ellipse's end
  anomaly by its share of the period, the time steps left out, and the sky's root listed as a pair;
- in the link: −0 written as 0, a node's instant always as an offset, an element set read without its checksums, a newer link read
  as this one's, the 30th of February taken, the Earth left out by name, an asteroid in the Earth and Moon's sky, a horizon the
  page does not offer, the default focus written into every link; and the address written as soon as the plan is still however
  soon after the last, while a handle is still held, or over the link the page was opened with;
- in the plan at a glance: a shortfall never said, the tank's share capped at a full one, the end read off the first arc, and a
  node never reached counted as a burn;
- in Simple mode: the map seen from below, its up not the pole, an own orbit's node from atan2's arguments swapped, the tilt half
  a turn for an orbit going the other way or in degrees, a round orbit's second burn at the wrong point, the steps worked from the
  plan's first orbit, down to 150 km, the way home turned the wrong way, v∞ with the Moon's speed added, home to 150 km, no refusal
  for a plane square to the Moon's motion, and the aiming in the plane moving the normal part too;
- the free return's perigee without its sign, a flight round the Moon the wrong way, a burn at the instant of the one before it, one
  out of Simple mode's plane, a dear departure, and the height asked named as the nearest that works;
- the orbit wanted offered about the Sun, judged on the Earth's GM, low inside the air of Venus and Titan, brought down where there is
  no air or stopping above it, and one about Mars taken from a link in a sky with no Mars.

Each of the 210 is caught by a named test or suite check (all 212 put in again on 2026-12-23, in 12.5 minutes as four runs side by side). The two
marked equivalent go through, as they must: one inverts a first guess that the check after it corrects, the other takes out a guard
against flights round the Moon the wrong way, which the search never meets.

A run that fails without naming a test counts as missed too. vitest, stopped at its first failure, can write its report before
that failure is in it, and exit with an error over a report of tests passed and pending. So the runner then runs the tests again
to the end, and that report names the test, as it did for four faults in the run that first showed it.

A fault stopped only by the time limit counts as missed. The first full run "caught" one that way, and the hang behind it
was the planner's own. The Moon search halved a crossing with its midpoint rounded down to a whole millisecond. From a whole
millisecond, with a bracket between one and two milliseconds wide, the midpoint was the bracket's end, so the halving never
moved again; a dragged burn could have frozen the page. Now the midpoint is not rounded, the halvings are counted, and a test
calls the halving with that bracket. The same run showed one term of the search's step bound to be unneeded, because the
curvature of the craft's path only opens the gap to the sphere. It was taken out, and the search takes about 15 % fewer steps
(31 a flight against 37, over a far refinement's 4,100 flights): most of its steps are set by the craft's speed, not by the
bound's curve.

#### The Earth–Moon system page

Folded into the mission planner (`CHANGES-FROM-LEGACY.md`, L70; the planner's *The Lagrange points, and the frame turning with a
pair*). `public/moon.html` is now a stub with no script that sends the reader to `mission.html#lagrange`, where the points are
shown; the console's links that went to it go to the planner. Its ephemeris, `lunar.js`, is kept as it was in
`verification/reference/lunar.js`, where `tests/lib/lunar-equivalence.test.ts` holds the planner's port of it,
`src/lib/core/lunar.ts`, to the bit; its three.js scene, `moonviz.js`, is gone. What follows is the page's record, written while
it stood; its numbers are the planner's now.

It was a geocentric view of the Moon's orbit with the five Earth–Moon libration points marked and moving with it, linked from the
Earth console at the right of the report's sticky sub-navigation and again in its footer. The lunar track console and the scripts
it loads (`public/core/`, `public/moon/`) are plain files that the Vite build does not process: it copies them to `dist/` as they
are.

##### The Moon's position

Truncated ELP-2000/82B: the standard 60-term longitude and radius tables plus the 60-term
latitude table, with nutation in longitude and true obliquity for the apparent place. Not a
circle and not a fixed ellipse: the evection term alone swings the Moon ±1.27° and the
variation another ±0.66°, so anything simpler is wrong by degrees.

Checked against JPL Horizons over **731 daily samples spanning 2026–2028**:

| | median | p90 | worst |
|---|---|---|---|
| Angular separation | 1.9″ | 4.6″ | 9.5″ |
| Geocentric distance | 27.0 km | — | 44.9 km |

The lunar disc is 1865″ across, so the worst case is about 1/200 of a diameter. Calls cost
8.5 µs, which matters because the scene asks for a position every frame.

##### The libration points

Solved, not approximated. L1, L2 and L3 are roots of a quintic in the circular restricted
three-body problem, found by bracketed bisection to machine precision (residual gradient
~10⁻¹⁶). L4 and L5 are the exact equilateral vertices, placed in the Moon's *instantaneous*
orbit plane from its position and velocity rather than a fixed ecliptic, since the nodes
regress over 18.6 years.

Cross-checked against an independently written solver: agreement to **0.000 km** on all five
points, L4/L5 exactly R from both bodies, barycentre at 4 671 km.

At mean separation:

| Point | From Earth | From Moon |
|---|---|---|
| L1 | 326 381 km | 58 019 km |
| L2 | 448 915 km | 64 515 km |
| L3 | 381 675 km | 766 075 km |
| L4 / L5 | 384 400 km | 384 400 km |

Two things the numbers settle:

- The familiar `R(μ/3)^⅓` Hill-radius shortcut puts L1 and L2 at 61 275 km from the Moon. The
  true roots are 58 019 and 64 515 km, so it is **wrong by about 3 250 km in opposite directions**. A
  decent mnemonic, a poor answer, so it is not used.
- This table once gave L1 and L2 at 58 024 and 64 521 km from the Moon, the roots of the μ from
  kilogrammes below, and so did the Moon page's text: the code had moved to μ from GM, and the
  numbers quoted had not. `tests/mission/lpoints.test.ts` now holds these, and an independent
  solver in 40 digits agrees with them to the metre.
- The points sit at fixed *fractions* of the instantaneous separation, which runs 356 400 –
  406 700 km. So they breathe: **L1 moves 42 600 km in and out every month**, L2 about 58 600.
  "Fixed point" is the wrong mental model before you even reach the instability.

##### μ comes from GM, not from kilogrammes

Nobody measures the mass of the Earth. Spacecraft tracking measures the *product* GM, and DE440
carries GM_earth and GM_moon to about one part in 10¹¹. Converting to kilogrammes means dividing
by G (the worst-known constant in physics, at ~2.2×10⁻⁵ relative), so a mass in kg throws away
six orders of magnitude before you start. The CR3BP only ever wants the ratio, so the division
is pure loss.

It matters: μ from kg came out **0.0253 % high**, which moved L2 by 5.7 km and the
barycentre by 1.2 km, visible at the resolution this page quotes.

##### Three defects found while verifying the scene

- **The default camera sat in the orbit plane.** Elevation was measured from the *equator*, but
  the Moon's orbit is inclined 18.3°–28.6° to the equator depending on where the nodes have
  regressed to, so the camera could land within a degree of the orbit plane. The orbit collapsed
  to a sliver and L4/L5 appeared collinear with L1/L2/L3, the one thing the view exists to
  disprove. Raised to 58°, which clears the plane by 37°–83° at every azimuth.
- **A label widened the document.** `place()` allows anchors up to 6 % outside the frustum, and
  nothing clipped them, so the "to Sun" tag pushed `scrollWidth` to 443 px at a 390 px viewport.
  Labels are now clamped and the viewport clips.
- **The barycentre tag landed on the Earth's**, rendering as "Earthcentre", which is inevitable at true
  scale, since the two are 4 671 km apart. It gets its own line.

##### Facts that needed correcting

Written from sources rather than memory, and three claims did not survive:

- **Queqiao-2 is not an EML2 spacecraft.** It flies a frozen elliptical lunar orbit, about
  200 × 16 000 km with a 24-hour period as CNSA announced it, **retrograde at ~118°** to the lunar
  equator per the mission's VLBI team (independent amateur tracking found 119.25°). The 62.4°
  quoted before launch was a prograde plan it did not fly. Only **Queqiao-1** holds a halo about
  EML2, which it has done since 2018, and it is
  the only long-duration operational libration-point spacecraft in the Earth–Moon system.
  CAPSTONE flew an NRHO *about* EML2, which is an orbit around the point rather than the point,
  and its mission ended in June 2026.
- **The "23 days" instability timescale is the Sun–Earth figure**, repeated almost everywhere as
  if it were universal. Running the CR3BP linearisation
  (`λ⁴ + (2−c)λ² + (1+c−2c²) = 0`, time unit 1/n = 4.348 d) gives:

  | | L1 | L2 | L3 |
  |---|---|---|---|
  | Earth–Moon e-folding | **1.48 d** | **2.01 d** | 24.4 d |
  | Sun–Earth e-folding | 23.0 d | 23.4 d | — |

  Twelve times faster. It is why ARTEMIS station-kept roughly weekly, for only ~15 m/s total.

- **L4/L5 are stable only in the idealised problem.** The Routh criterion (μ < 0.0385) is
  satisfied comfortably at μ = 0.0122, and most summaries stop there. But the Sun pulls on the
  Moon **2.20× harder than the Earth does**, and that perturbation destroys the strict
  equilibrium: what survives near L4/L5 are a few periodic *substitute* orbits, with test
  particles wandering chaotically and many escaping. The page says "in theory" and explains why.
  The Kordylewski dust clouds reported there since 1961 remain unconfirmed.

##### Two checkable claims the page makes

Both computed rather than repeated:

- **The Moon's orbit is not a visibly squashed ellipse.** At e = 0.0549 the semi-minor axis is
  0.99849 of the semi-major: 0.15 % off round, 580 km on 384 400, which no eye will catch. What
  is visible is that the Earth sits **21 104 km** from the ellipse's centre, 3.3 Earth radii. The
  shape reads as a circle; the off-centre focus is the part that shows.
- **The Moon's path around the Sun is always concave toward the Sun.** Integrating the
  heliocentric path over a year, the minimum of (path acceleration · Sun direction) is **+0.889**,
  positive everywhere, so it never loops backwards. The reason is the 2.20 : 1 pull ratio above.

##### Verified

Zero page errors in light and dark after exercising every control; no horizontal scroll at 390,
414, 768 and 1400 px; time controls advance the readouts; the scene renders with all nine labels
placed. The scale toggle defaults to **true scale** and always states which mode is showing, since
enlarging the bodies makes them visible but misrepresents a geometry where the Moon is 60 Earth
radii away.

#### The lunar track console

`public/moon-track.html` is the same console pointed at the Moon. Same layout, same transport, same
palette; different central body, which is the point of the split above. "Same" means the old
Earth page's: the Earth console has since been rebuilt (`CHANGES-FROM-LEGACY.md`) and this page
has not.

Five objects, and the page's job is to say **how well each one is known**:

| Grade | Objects | What it means |
|---|---|---|
| **tracked** | LRO, Chandrayaan-2, Danuri | 740 daily osculating element sets baked from JPL Horizons trajectories, which are fit to the operating agencies' own tracking up to a date each record states and **predicted** after it; the page marks every anchor past that date |
| **published** | Queqiao-2 | no ephemeris exists publicly; the orbit is rebuilt from published mission parameters. Size, shape and inclination are right; the **phase** is not knowable |
| **schematic** | Queqiao-1 | a halo orbit is not a conic and cannot be drawn from orbital elements at all. Listed, not propagated |

That distinction exists because of a real gap. **JPL Horizons carries no Chinese lunar
spacecraft**: a name search for `Queqiao` returns "No matches found", and `Chang*` matches only
three spent boosters. CNSA publishes no machine-readable ephemeris. That is why trackers fed from
Horizons show an empty Moon where those spacecraft are.

Leaving them off would assert that three spacecraft are at the Moon, which is false. Showing them
as though tracked would be worse than either. So they are on the map with the grade stated on
every row.

##### There are no lunar TLEs

The Earth console runs on SGP4, which exists only for Earth satellites described by two-line
elements. Celestrak's own catalogue record for LRO settles it:

```
LRO,2009-031A,35315,PAY,+,US,2009-06-18,AFETR,,,,,,,NEA,MO,ORB
```

`PERIOD`, `INCLINATION`, `APOGEE` and `PERIGEE` are blank; `DATA_STATUS_CODE = NEA` is *No
Elements Available*; `ORBIT_CENTER = MO` is the Moon. Requesting its elements returns `No GP data
found`. Celestrak's documentation explains why: the SGP4 assumptions "are completely invalid when
applied to other celestial bodies."

##### Why daily anchors, not one element set

The Moon's gravity field is dominated by mascons rather than a smooth J2 term, so the quantities a
Keplerian propagator holds constant do not stay constant. Measured from Horizons, LRO's argument
of periapsis moves about **3.1°/day** and its period grows about **1.7 s every four hours**.
Period error integrates into along-track error, so one element set puts the spacecraft on the
wrong side of the Moon within weeks.

Adding J2 does not rescue it: J2 captures nodal regression and misses the mascon-driven evolution
of ω and e, which is the part that hurts. A fresh anchor does. Checked against Horizons at the
same UTC instants, 289 samples at 30-minute spacing over 14–20 September 2026 (`npm run
moon:chain`, on the element sets the page ships):

| Hours from anchor | LRO on the ground | LRO in space | Chandrayaan-2 in space | Danuri in space |
|---|---|---|---|---|
| 0 – 2 | 1.4 km | 1.3 km | 1.6 km | 1.5 km |
| 2 – 4 | 4.7 km | 5.0 km | 8.7 km | 6.0 km |
| 4 – 6 | 8.2 km | 8.5 km | 15.5 km | 10.5 km |
| 6 – 8 | 12.3 km | 13.1 km | 22.1 km | 15.5 km |
| 8 – 10 | 16.2 km | 17.4 km | 28.5 km | 20.4 km |
| 10 – 12 | 20.2 km | 21.2 km | 35.1 km | 24.9 km |

"On the ground" is the sub-spacecraft point against Horizons' own sub-observer point, so it
includes the rotation model; "in space" is the position against Horizons' state vectors. Against
**32–57 km** for a single element set held for days. Chandrayaan-2's orbit loosens faster between
anchors than LRO's, and the single LRO curve that used to stand in for all three said 17 km at ten
to twelve hours where Chandrayaan-2 is at 35. Each craft now carries its own fit, and the chain
check fails if the panel's figure strays from the measured one by more than 20 % (or 1 km). The
panel shows the anchor epoch, the hours since it, and the error that implies, rather than printing
a position as if it were exact.

**This table once read 1.0 km near an anchor while the page was 113 km out.** Horizons gives
osculating elements in TDB only (asking for `TIME_TYPE='UT'` is refused), and the bake turned
those Julian dates into Unix milliseconds as if they were UTC. The page's clock is UTC, so every
anchor sat 69.184 s late (37 leap seconds, plus TT − TAI = 32.184 s), and LRO covers 3.5° of orbit
in that time. The checks missed it because they fetched their reference in TT and compared it with
TDB epochs: consistent with each other to 2 ms, and blind to the one conversion the page
makes. The bake now converts (TAI − UTC is 37 s through June 2027 by IERS Bulletin C 72, and it
warns past that) and writes `public/moon/moondata.js` itself, so there is no hand-copied step
between Horizons and the page. Both checks run in UTC, and the chain check fails above 3 km near an
anchor: on the old data it reads 107 km.

##### Fit, then prediction

All of the above is agreement **with Horizons**. A Horizons spacecraft trajectory is fit to the
operating agency's tracking up to some date and is a prediction after it, and a prediction cannot
know about the next manoeuvre or orbit determination. Each record's header says where the join is,
in wording that differs by mission, and the bake keeps it:

| | Record header | Anchors past it, as baked 25 Sep 2026 |
|---|---|---|
| LRO | "prediction after 2026-Aug-04" | 487 of 487 |
| Chandrayaan-2 | "tracking data through 2026-Sep-13" | 26 of 40 |
| Danuri | "Tag-up w/data through September 21" | 191 of 213 |

How far a prediction wanders is not published, but it can be measured after the fact. The anchors
baked on 14 September, set against Horizons' later fits to tracking, had drifted **104 km** for
Chandrayaan-2 by 13 September, twelve days after that record was revised, and **21 km** for Danuri
by 21 September, thirteen days after its revision. So
the page grades those anchors *tracked · predicted*, says how many days past the data the instant
is, and labels the ± "error vs Horizons" rather than calling it the error.

##### The rotation, and why libration is not optional

Earth's GMST is a smooth polynomial. The Moon's orientation is a polynomial **plus a 13-term
libration series**, applied to the pole's right ascension and declination *and* to the prime
meridian. Leave it out and the sub-spacecraft point is wrong by **44 km**. With it, **0.17 km**
against Horizons over 289 epochs in UTC (max 0.45 km), a factor of about 260.

Three traps, each found by measurement rather than by reading:

- **The NAIF `NUT_PREC` rates are per Julian *century*** while every other term in the model is
  per day. The check that settles it: E₁ is the lunar node, and −1935.5364525 / 36525 =
  −0.052992 °/day, exactly the 18.6-year nodal regression. Read as a daily rate it advances the
  arguments 36,525× too fast and puts the pole 1.9° out. What identified it was the error's
  *shape*: latitude depends only on the pole, longitude on W, so a latitude-only error pointed
  straight at the pole.
- **Horizons' `VECTORS` defaults to the ecliptic plane** while the IAU rotation wants ICRF
  equatorial. `REF_PLANE='FRAME'` is required; without it everything tilts by the obliquity.
- **`VECTORS` and `ELEMENTS` epochs are TDB, `OBSERVER` epochs are UT**, 69 s apart, and LRO
  covers 3.5° of orbit in 69 s, enough to swamp the error being measured. The rotation check first
  lined the two up in TT, which hid the same trap in the bake (above). It now asks for both tables
  with `TIME_TYPE='UT'`, which `VECTORS` accepts and `ELEMENTS` does not.

A fourth, about the API rather than the physics: **date parameters must not be quoted while
`STEP_SIZE` must be**, and a wrongly-quoted parameter is *silently ignored* rather than rejected.
The first validation run returned a year of defaults instead of the range asked for, and looked
entirely plausible.

##### The globe

A 3D view, in `public/moon/moon3d.js`, with the flat map kept as a toggle.

It differs from `src/scene/orbit3d.ts` in one deliberate way: the Earth globe draws the
**inertial** frame and spins the planet under a fixed orbit, while this one is **body-fixed**:
the Moon holds still and the orbit sweeps around it. That is the right choice for a tidally
locked body. The near side permanently faces the Earth, so holding it still is how anyone
pictures the Moon, and it keeps the near/far boundary (the thing that decides whether
a lander can call home) fixed on screen instead of rotating away. The cost is that the orbit
plane visibly turns over a month, which is true and worth seeing.

The surface is the real **LRO Wide Angle Camera global mosaic**, pulled from NASA Moon Trek's
WMTS tiles. Level 1 is a 4×2 grid of 256 px tiles (1024×512 for about 400 KB), and it is the
one imagery source that sends `Access-Control-Allow-Origin: *`, which is the only reason a page
with no backend can use it at all.

three.js itself comes from cdnjs pinned by version **and** by a sha512 subresource-integrity
hash, so a changed file is refused rather than run. A refusal leaves `THREE` undefined, which the
page already treats as "no WebGL" and answers with the flat map.

Tiles are painted to a **second** canvas rather than the live one. Drawing a cross-origin image
taints a canvas, and a tainted canvas throws at texture-upload time rather than at draw time,
which would take out the whole scene rather than the imagery alone. Painting elsewhere and testing
readability first means a blocked tile costs nothing: the procedurally painted fallback, where
the maria are drawn from the feature list, stays in place.

##### Working it like the Earth console

Same affordances, because it is the same instrument:

- **Every object is drawn at once**, not the selected one alone: there has to be something to
  click. Hovering names it; clicking switches to it.
- A **layers panel** built from the scene's own layer list, so adding a layer to
  `public/moon/moon3d.js` puts a checkbox on the page without touching the page.
- **Follow** swings the camera to hold the selected spacecraft's sub-point beneath it, the lunar
  equivalent of the Earth console's satellite camera.

Two details that are not obvious until they bite:

**The click follows the hover label, not a fresh raycast.** Those look equivalent and are not.
LRO and Chandrayaan-2 both fly ~100 km polar orbits, so their hit spheres overlap on screen and
the two picks can resolve to different objects one frame apart. A test saw it happen, with the
label reading Chandrayaan-2 while the click selected LRO. Using the hovered index makes the rule
simple and true: you get what the label says.

**The click target is a separate, invisible sphere**, larger than the marker. At normal zoom the
visible dot is about nine pixels across: findable by eye, a coin-toss to hit with a mouse, and
hopeless on a phone. The hit sphere is about twenty-six. Keeping them apart lets the marker stay
small without punishing anyone. It has to stay `visible: true`, since three.js raycasts
invisible objects without complaint, so hiding it would leave a ghost target behind, a bug already
paid for once on the Earth console's catalogue cloud.

Site labels are **de-cluttered** by a fixed priority (the selected spacecraft, the sub-Earth
point, then sites in catalogue order), and a label that would overlap one already placed is
dropped for that frame; its pin stays and the surface table names it. On a 390 px phone the near
side otherwise printed fourteen overlapping pairs, "Chang'e-6Chang'e-3" among them.

And the drag guard measures **displacement from pointerdown**, not the sum of the moves. Summing
every delta lets ordinary hand jitter exceed any sane threshold and kills the click without a sign, a bug
also already paid for once.

##### Engineering readouts

Sub-point, altitude and altitude rate, inertial and ground speed, the radial/transverse velocity
split, live osculating elements recovered from the state vector rather than read off the stored
anchor, period, apsis altitudes, specific orbital energy, specific angular momentum, Earth range
and one-way light time, Earth elevation from the spacecraft, the sub-Earth point, solar elevation
and shadow state.

The elements are referred to the **lunar equator of date** (Z along the IAU pole, X at its
ascending node on the ICRF equator), and so is the fleet table. The baked sets are in ICRF, the
Earth's mean equator, because that is what the rotation model takes, and the two poles are 22–25°
apart. Quoted in ICRF on 25 September, LRO reads 104.4° where it is 83.9° to the lunar equator,
Danuri 103.1° for 90.2°, Chandrayaan-2 96.5° for 91.2°: a polar lunar orbit looks retrograde there.
The page used to show the ICRF values under a lunar-equator label, and to hand Queqiao-2's
published elements straight to the ICRF propagator, which drew that orbit at 40° to the lunar
equator. Those elements are now stored as lunar-equatorial, and the propagated state is rotated
out to ICRF at each instant.

And for every landing site, **whether the Earth is above its horizon at all**. From a far-side
site the Earth never rises: the elevation is negative at every instant. Chang'e-4 and
Chang'e-6 both landed there and neither could have returned a single bit directly, which is the
entire reason Queqiao exists. The table computes it rather than asserting it.

##### Frames, and why they agree

Landing-site coordinates are published in the **mean Earth / polar axis** (ME) frame, the
cartographic standard. The IAU/WGCCRE series implemented here approximates that same frame:
`pck00011.tpc` calls it "a trigonometric polynomial approximation yielding the orientation of the
lunar Mean Earth/Polar Axis (ME) reference frame", valid to about **150 m** (Archinal et al.
2011). Sites and rotation therefore share a frame, which fits the 0.17 km agreement with Horizons
above. The **principal axis** (PA) frame, the one lunar ephemerides integrate in, differs from ME
by about 0.029°, roughly **875 m** (NAIF lunar frame kernels), and this page does not use it. An
earlier version of this section had that backwards and called the 860 m an accepted error.

One more difference from Earth worth knowing: the Moon's surface rotates beneath an orbiter at
only about **4.6 m/s** against about **1.56 km/s** of orbital ground speed (0.3 %), where a LEO
satellite sees about 6 %. So lunar ground tracks are nearly great circles, LRO's equator crossings
shift west by only **1.07°** (~32 km) per revolution, and global coverage takes a month rather
than a day.

#### Data provenance

The embedded catalogue (`data/catalogue.txt`, a file of the page's own that it fetches when it
opens, with `data/catalogue.meta.json` beside it recording when it was fetched and from what) is
**2,158 satellites, 319 KB**, built from:

1. **SatNOGS DB** at `https://db.satnogs.org/api/tle/?format=json`, which serves anonymously
   (no API key). 1,437 satellites kept. KNACKSAT-2 comes from here; SatNOGS records its own
   `tle_source` for that object as **Space-Track.org**. SatNOGS DB publishes its data under
   CC BY-SA 4.0, and these element sets carry that licence; the footer credits them (see *The
   frequency is the one thing that cannot be derived*).
2. **CelesTrak** groups (geo, resource, weather, science, military, stations): 721 satellites,
   via a GitHub Actions mirror, because celestrak.org was timing out from the build machine on
   both :80 and :443 at the time (it answers now; the block appears to have been transient or
   rate-limit related). The Starlink and OneWeb groups were deliberately not pulled: thousands of
   near-identical objects would swamp the picker. Seven of their spacecraft are in the catalogue
   anyway (six STARLINK and ONEWEB-0639), because they came in with the SatNOGS list, where each
   has a published downlink, and nothing filtered that list by constellation. Dropping them belongs
   to the next rebuild: done by hand it would change the catalogue count the regression gate
   compares. One, STARLINK-2342, is among the objects the page refuses: SGP4 reads its set, but its
   drag terms run out two days after the epoch (error 1; see *When the object is no longer there*).

Every block was validated before embedding: 69-character lines, matching NORAD IDs across lines 1
and 2, correct mod-10 checksums, and no epoch older than 60 days. 202 duplicates were resolved by
keeping the most recent epoch; 211 stale objects were dropped. Epochs span 2026-07-14 → 2026-09-14.

**Space-Track.org direct access needs an account** (username and password, no anonymous API), so
it is not queried at build time. SatNOGS is the practical substitute and republishes Space-Track
data for exactly this reason.

**What each object is**, for the globe's *By type* and *By purpose*, is `data/satcat.json`, which
`verification/tools/fetch-satcat.js` makes from CelesTrak (Dr T.S. Kelso): from its SATCAT
(`https://celestrak.org/pub/satcat.csv`, the OBJECT_TYPE column) and from 34 of its element-set
lists (`gp.php?GROUP=<list>&FORMAT=csv`, of which only the numbers are read), as they were on
2026-11-20. It holds one letter of type and one of purpose for each of the 2,158, in the
catalogue's order (4,479 bytes), and the sum of the numbers of the catalogue it was made for: a
table made for another catalogue is not read, and the note under the choice says so. An object is
matched to SATCAT by its number only where its designator names the same launch.
`node verification/tools/fetch-satcat.js` re-bakes it, one request per file with a pause between
(`--save <folder>` keeps the answers, `--from <folder>` bakes from kept answers with no request);
since it describes the catalogue it was made with, it is re-baked whenever the catalogue is. **The country borders** (L114) are `data/borders-110m.json` and `data/borders-10m.json`, which `verification/tools/fetch-borders.js` makes from Natural Earth 5.1.2's `admin_0_boundary_lines_land` at the two scales, each source file held to its SHA-256: the lines it calls international boundaries, and apart from them, to be dashed, the ones it calls disputed, indefinite, indeterminate, unrecognized, a line of control or a claim boundary. Its two files do not agree on which those are (Halaib between Egypt and Sudan, Belize, and Syria and Lebanon are disputed in the 1:10m file alone), so the 1:110m lines take their standing from the 1:10m ones they lie along, for each stretch of 50 km or more, and a border does not change it with the globe's surface. That leaves 304 settled lines and 33 dashed at 1:110m, 443 and 66 at 1:10m. The limits of a lease or a buffer zone inside a country are left out, and so are three disputed lines at sea. The 1:10m lines are thinned to within 300 m of the original, and both are kept to a thousandth of a degree. `--save` and `--from` work as for the others.

**The magnetic model** the AR view corrects a compass with is WMM2025, from NOAA's National
Centers for Environmental Information and the British Geological Survey: epoch 2025.0, degree and
order 12, valid to 2030.0, and in the public domain. Its coefficient file, `WMM.COF`, is
`data/WMM.COF`, which `src/lib/ar/wmm.ts` imports as text. It is NOAA's file verbatim: on the old
page it was a literal in `earth/wmm.js`, copied in by script from `WMM2025COF.zip`
(https://www.ncei.noaa.gov/sites/default/files/2024-12/WMM2025COF.zip, 42,887 bytes), and the
bytes are the same now. `verification/fixtures/WMM.COF` is the same file committed as a second copy. The
same zip's `WMM2025_TestValues.txt` is `verification/fixtures/WMM2025_TestValues.txt`, and is what the model
is checked against. The zip's README offers test values of its own; they are the previous model's.

**The realistic surface's maps** (*The realistic globe*) are NASA's, baked by the scripts named
there from files kept outside the repository, each script's header giving its source's address:
the Blue Marble Next Generation for August 2004 (NASA Earth Observatory, Reto Stöckli; the 21600 ×
10800 base map) for the ground, and NASA GIBS's `BlueMarble_NextGeneration` tiles of it close up;
the Blue Marble cloud composite (Reto Stöckli, NASA GSFC: `clouds-2048.jpg` is NASA's own 2048 ×
1024 file, the 16384 and the 4096 shrunk from it come from NASA's full-resolution halves (south of 50° S and north of 65° N from the 8192: the halves lack the polar clouds, and do not match where they meet south of Africa, L108), and the 8192 from `cloud_combined_8192.tif`, read from the Internet Archive's
copy of NASA's file, whose size and ETag match NASA's, since NASA's own host no longer answers for
it); the Black Marble 2016 (NASA Earth Observatory, VIIRS); Visible Earth's GEBCO_08 topography;
the Blue Marble Next Generation for April 2004, for where the open sea is; the Deep Star Maps 2020
starless Milky Way (NASA/Goddard Space Flight Center Scientific Visualization Studio, from Gaia DR2:
ESA/Gaia/DPAC); the fainter stars, the HYG database v4.4 (David Nash, astronexus; from Hipparcos, Yale and Gliese; CC BY-SA 4.0, and so is `stars-faint.bin`, L100); and the CGI Moon Kit's colour map (NASA's Scientific Visualization Studio; LRO LROC
WAC, NASA/GSFC/Arizona State University). The page names their makers under the surface's choice, short (L99); this is the full list.

**The AR view's sky atlas** (*The sky atlas*) is `src/lib/sky/atlas-data.ts`, written once by
`scripts/bake-sky-atlas.py` from files kept outside the repository, each at a fixed commit and held to
its sha256: the stars' letters, numbers, distances and classes from the HYG database v4.1 (David Nash,
astronexus; CC BY-SA 4.0), their proper names from the IAU's Working Group on Star Names (adopted to
20 June 2026; CC BY), the borders from N. G. Roman's table (1987, CDS VI/42) as astropy carries it, the
deep-sky objects' places from OpenNGC (Mattia Verga; CC BY-SA 4.0), with Messier's magnitudes and sizes
from d3-celestial (Olaf Frohn) and the globular clusters' magnitudes from W. E. Harris's catalogue
(edition of 2010), the Milky Way's brightness from the page's own map of it (above), and twelve meteor
showers from the International Meteor Organization's calendar for 2027, their radiants checked
against the IAU Meteor Data Center's. What was put right by hand is in the script, each with its reason.
The bright satellites are CelesTrak's *visual* group, fetched when they are wanted and not kept in the
repository.

**Orbits you design are not in this catalogue.** One made in the planner is built in the page from
the elements typed and is never added to the 2,158: the catalogue, its count in the regression gate
and the 3D cloud do not see it, and nothing is requested for it from any host (the suites count the
requests). Its element set is synthetic, numbered `O0001` and up so that it cannot be mistaken for a
real object, and the page says so under the element set. What the browser keeps is the typed
elements, in `localStorage` under `gt.custom` (see *Your own orbits*).

#### Taking the answer away

Two formats, because they answer different questions. The **CSV** is the whole pass table at full
precision (AOS and LOS as RFC 3339, duration, elevations, azimuths, range, range rate, Doppler,
and the naked-eye verdict with the magnitude estimate behind it), for anything that wants to
compute with it. The **calendar** is for turning up: one `VEVENT` per pass with a 10-minute alarm,
titled with the spacecraft, its peak elevation and where to look, so a phone says
"KNACKSAT-2 — 68° NE" rather than nothing at all (its 18:12Z pass on 14 September, in the
regression baseline's 72-hour window).

Both are built in the page and handed over as a Blob, so nothing is sent anywhere and no server is
needed to make them; the code that writes them is a chunk of its own, fetched at the first press.

**One pass on its own.** Under the selected pass's facts in the rail, *Add this pass to your
calendar* (`#exp-pass`) writes that pass by itself. It is the same calendar writer, handed the
analysis with that one pass in it and nothing else changed (a shallow copy, so the analysis on screen
is not touched), so the file is the whole window's calendar cut down to that pass's event: the same
summary, description and 10-minute alarm, and the same `UID`, which is the spacecraft's number and
the AOS instant in milliseconds, so a calendar that takes both files, written from the same analysis
on screen, holds the pass once. Written from another analysis it may not: the AOS is narrowed to
the millisecond by halving one step of a scan that starts at the window's opening, so after a
reload or with the window moved the same pass can come out a millisecond apart, under another `UID`,
and a calendar given both files shows it twice (the `UID` is the verbatim writer's). It is named for the
spacecraft and the pass's AOS in UTC, `sattrack-knacksat-2-pass-20260914T181233Z.ics`, so two passes
saved one after the other are two files. On a phone or a tablet (a coarse pointer, the AR view's own
test) the file goes to the share sheet when the browser says its sheet takes it (`navigator.canShare`
with the file), so that a calendar app can be picked from it; anywhere else, and where the sheet does
not take a calendar file, it is a download, as Snap's picture is (`src/lib/share.ts`, the AR view's
helper moved where both can use it). A closed sheet is a cancel and says nothing; otherwise a line
beside the button says which pass was written and the file's name, or that it was shared. The
button takes one press at a time, as Snap does: it is disabled until the press is done (the focus
comes back to it), because a second share sheet asked for while one is up is refused, and the
refused file would be downloaded beside the sheet. iOS Safari
keeps a downloaded `.ics` in Files until it is opened, and Google Calendar for Android imports none,
which is why a phone is offered the sheet first. An object SGP4 takes below the entry interface is
refused as the full export refuses it. The button comes with the page; what it runs is the
export's chunk and a small one of its own, fetched at the first press.

A pass cut by the window edge is flagged in both, because its AOS or LOS is where the analysis
stopped and the files otherwise present it as a horizon crossing. The CSV's `aos_clipped` and
`los_clipped` are `true` or `false`, appended after every column that was already there, so each
one a reader finds by name or by position stays where it was; `est_magnitude` went on after
them for the same reason. The calendar event carries `X-GT-CLIPPED`, is marked window-clipped in
its summary, says in its description which end is the window's, and its alarm no longer announces
the window's opening as an AOS.

The CSV also says what it was computed from, which it did not. The element set is replaced as soon
as a newer one is published and the window opens at the reader's clock, so two exports an hour apart
differ, and neither could be reproduced or cited: the filename carried the date and nothing else.
Eight columns now close every row (`tle_epoch_utc`, `tle_line1`, `tle_line2`, `tle_source`,
`window_start_utc`, `window_span_h`, `mask_deg` and `site_alt_km`), with the same values on each,
since a header block would break CSV readers and a value on every row survives sorting and
filtering. `tle_source` is `embedded`, for the snapshot built into the page, with the source that
last confirmed it current if one has, or the source a newer set was fetched from and when. When the
last check found no current set at CelesTrak, or a newer one SGP4 cannot propagate (in practice an
object that has come down), that is appended with its time, as the page says it under the element
set. The site is already in `site`, `site_lat_deg` and `site_lon_deg`.
`verification/suites/verify-export.js` moves the observer away, applies the site from those columns and
`site_alt_km`, hands the two lines and the window from the file back to the propagator, and gets
the same passes: AOS, LOS and peak elevation.

`spacecraft` is the spacecraft's illumination at mid-pass (`sun`, `penumbra` or `umbra`), the value
the calendar description prints as "spacecraft sun". It keeps its short name because columns are
found by name.

Parsing them back, rather than looking at them, found two bugs that look identical to correct
output on screen:

- **`iso()` formats for a reader**: a space instead of a `T`, and a `Z` already on the end.
  Appending another gave `...33ZZ`, which `Date.parse` answers with `NaN`. Every timestamp in both
  files was unparseable.
- **RFC 5545 folds at 75 *octets*, not characters.** The summary carries an em dash: one JavaScript
  character, three UTF-8 bytes. Folding on `.length` let a 74-character line out of the door at 76
  octets, and Google Calendar and Outlook reject an over-long line outright rather than wrapping
  it. The fold iterates by code point now, which also keeps surrogate pairs whole.

`verification/suites/verify-export.js` drives the real buttons, intercepts the download, and re-parses the
result: a strict quoted-field CSV parser checking the column count on every row, and an unfolder
checking every line's octet length, the event count, the UTC stamps and the ordering.

Nothing in the catalogue contains a comma, so CSV quoting was never reached by accident. The site
name is typed by a user though, and `Bangkok, "KMUTNB" site` is the obvious thing to type, so the
check sets exactly that and confirms the field round-trips with doubled quotes rather than shifting
every column after it.

#### Embedding a view in another page

The console's link (the spacecraft, the window, the site and the tab, and since L96 the globe's view) already carried everything a
second reader needed to see what the first saw. An embed (L102) is that link, opened in a page that is only the picture: `embed.html`,
the console's own stores, globe and map, filling the frame, with none of the bar, the answer panel, the transport or the report. The
**Embed** button, in the page's header beside the spacecraft's name and the watchlist's star (on a phone, whose line of ids has no room for another target, the icon alone beside Plan; it was beside Layers on the globe and on the flat map until 2026-12-19), opens the builder on the stage's tab as it is (`src/components/share/EmbedBuilder.svelte`, a chunk
of its own fetched at the first press), which starts from the view on screen and lets the embed's author choose:

- the picture (the globe or the map) and what is shown with it: the spacecraft's name, the clock, the key, the logos of KNACKSAT-2's makers, KMUTNB and INSTED (offered for it alone, and shown unless taken out), and the position and the look
  from the observer; and what the reader may change, each on its own: the view (the camera row; with it a dot can be pressed to load
  it), the close-up's card (its spin rates and *How it flies…*), the layers (the Layers panel, on the globe and the map), the picture (Globe and Map as tabs), full screen and zoom (+ and − at the globe's right edge), the last two ticked when the builder opens;
- what is drawn (the Layers panel's switches), the trail, the camera, the surface and the catalogue's colouring, in the link's own words; and, with the Close-up or the Onboard camera, how the spacecraft's model flies (*How it flies*: along the track, toward the Sun or fixed among the stars, the face it leads with, yaw, pitch and roll, and its rotation speed about each of its own axes), all that the close-up's card and its panel set on the console, since the reader of an embed without the card can set none of it; it starts from how the model flies on screen;
- the observer: the one on screen, named, with its time zone, the page's own, or another place, found by its name (Open-Meteo's search, the observer's own, copied into `src/lib/embed/place.ts`, since `lib/places` is the entry's) or typed in as a latitude and a longitude, and named as the author likes (24 characters; with no name, "Linked site"); a position this device gave is never put in the code,
  as the console never puts it in its address (the builder says so, and offers another place; it carries no height, as the console's link carries none);
- the theme, the clock's speed (1 to 3600 times real time) and the frame's size (the width of its column at a ratio, or fixed).

A preview beside the choices is the embed page itself, in a frame, reloaded a moment after the last change. Under it is the code: an
`<iframe>` with the address, a title for screen readers (`ISS (ZARYA) on the globe, Ground Track Console`), the size, no border,
`loading="lazy"` and full screen allowed, its attributes escaped. *Copy code* and *Copy link* put either on the clipboard (a browser that
refuses has the code selected instead), and *Open in a new tab* opens the embed alone.

The address (`src/lib/embed/link.ts`) is the console's link plus words of its own, each written only when it is not what the embed
opens with and read only when it is one of its values (and for the model, beside these: `point=` `sun` or `stars`; `face=` `back`, `top`, `bottom`, `left` or `right`, words since a `+` in a query is a space; `turn=` yaw, pitch and roll, -180 to 180 degrees; `spin=` the three rates, -90 to 90 degrees a second, absent the model's own and `0,0,0` none):

| Word | Values | Absent |
|---|---|---|
| `ui=` | `name`, `clock`, `key`, `readouts`, `logos`, then the reader's `views`, `card`, `layers`, `tabs`, `full`, `zoom`, in that order | `name,clock,key,logos` (`ui=` alone: none); the builder starts from `name,clock,key,logos,full,zoom` |
| `theme=` | `light`, `dark` | the reader's system |
| `speed=` | 1 to 3600 | 1, real time |
| `place=`, `zone=` | a name of up to 24 characters (the console's own limit), an IANA zone | "Linked site", the nearest hour |

The embed page is a build of its own, `vite.embed.config.ts`, run after the console's and the mission planner's (`npm run build:site`),
for the planner's reason: a second input to the console's build would re-cut the console's chunks, which must stay what they are. It
writes `dist/embed.html` and `dist/embed/assets/` only, and the console's `dist/index.html` and `dist/assets/` are byte-identical with and
without it. Its scripts are its own (its chunks import one another by relative paths), but every picture, font and data file it uses is
the console's: an asset the console's build already wrote, with the same hashed name and so the same bytes, is addressed at `/assets/`
and not written again. The embed adds 1.3 MB of scripts to the site and no copy of the globe's maps, and a reader who has seen the
console has those cached. The Doppler panel's store is stubbed in that build (`src/embed/doppler-none.ts`), since the embed has no
panel to tune, so an embed never fetches the transmitter table (21 kB gzipped); a map alone never fetches the 3D scene.

**It keeps nothing.** The console's stores read the reader's saved choices as they start (the observer, the surface, the colouring, the
tab, the theme, the cached element sets) and write a choice back when one is made. An embed is somebody else's page showing what its
author chose: it must open on that, not on what this reader saved, and a press inside it must not change what the console opens on next
time; an embed on the console's own origin, the builder's preview among them, would otherwise share its storage. So `src/embed/memory.ts`,
imported first, gives the page a `localStorage` of its own in memory before any store is evaluated. Its theme is set in its `<head>`
from `theme=` or the system, never from the console's saved one. How the model flies reaches the close-up the same way: `src/embed/flight.ts`, imported next, writes the address's flight into that storage as the reader's setting for the model (`gt.attitude`), before the close-up's chunk is ever fetched, so the craft is put up flying it.

**It sits in somebody's page.** Without `views`, the wheel over the globe scrolls the page around the frame, as it would over a
picture, and a pinch, a held <kbd>Ctrl</kbd> or, with `zoom`, the + and − buttons zoom the globe (L105: a press is two of the wheel's notches, so each camera zooms as it does for the wheel, and the buttons sit in the globe's own box, so they are there in full screen; Onboard's lens is fixed, and with it they are hidden); with `views` the wheel is the globe's, as on the console. The console lays the
globe's controls along its foot under 720 px, where the key is, so a narrow frame with any of the reader's controls has no key, as a
phone's has none; without them a key asked for shows in a narrow frame too. The map's clock, which the console shows only in full
screen, is said under the map. A slim bar under the picture always links to the whole console on the same spacecraft, site and view
(the embed's address less its own words), in a new tab. Without `card` the close-up's card is not shown, and with it the card has no model's description; a credit the model's licence asks for (Tiangong's, CC BY 4.0) is in the slim bar instead, while the close-up shows the model (`EMBED_CREDITS`, held to the card's); *Your model…* is never offered, since a reader's model is kept in IndexedDB and an embed keeps nothing.

**In a small frame** what does not fit goes, in this order: the readouts (under 320 px tall; under 240 where the frame is 720 px wide
or more), the camera row (under 320 px wide or about 180 tall; 240 tall under a finger), the logos, the drag hint and the map's key
(under 240 tall), and the clock last (under 200). The picture, full screen, + and −, *Layers*, the tabs and the link to the console
stay down to 200 × 150, and full screen has room for the rest. Under 720 px wide, with any control, + and − lie side by side at the
left of the foot, across from *Full screen* and *Layers*. The note that suggests a lighter surface on a slow device (L98) is the
console's alone: an embed's author chooses the surface, and an answer kept nowhere would bring the note back at every visit.

**Deploying it.** `vercel.json` gives `/embed.html` a report-only policy of its own whose `frame-ancestors` is `*` (the console's and
the planner's are `'self'`), naming its own inline script by hash, and `/embed/assets/` the immutable cache the console's assets have;
`npm run check:csp` holds each page's policy to its script and its framing.

Checked by `tests/lib/embed-link.test.ts` (the builder's lists equal to the console's link's and the close-up's, its reader of `gt.attitude` equal to the close-up's, how the model flies written and read back, every address it writes read back by the
console's own `readUrl` and `readView`, the iframe's escaping, the console link), `tests/build/bundle.test.ts` (the header's button's two words in
the entry and the builder's out of it, one `EmbedBuilder` chunk, which imports nothing of the close-up's chunks, the embed's files: scripts only, every shared asset present, no
transmitter table, nothing of the test surface) and `check-deps` (the embed page is a layer of its own, `eapp`, which nothing of the
console or the planner may import).

And in a browser by `verify-embed.js` (88 checks), as another site's reader meets it. A host page is served from `localhost` and the
build from `127.0.0.1`, so the frame is cross-origin, and nothing in it is reached by a test surface:
- the code copied from the console's own builder, pasted into the host, for the globe and for the map: each draws, with its name, clock
  and key, and the map never fetches the globe's scene;
- each word of `ui=` alone shows its own part and no other; the theme, the speed, the place and its zone, the layers, the close-up
  with its card and how the model flies, Tiangong's credit, the onboard camera, `also=`, the tabs, and an address of nonsense;
- the wheel over the globe scrolls the host's page, and + and − zoom; with the view offered the wheel is the globe's;
- after a visit that pressed things the frame's real storage is empty, and on the console's own origin the preview neither reads nor
  writes what the reader saved;
- at nine sizes from 200 × 150, in five looks, one of them under a finger, nothing scrolls sideways, every control shown is inside,
  uncovered and apart, no line of text runs into another, and what a small frame keeps is there.

The entry the console starts with grows by 285 bytes gzipped, to 91.91 KB of its 92 KB budget.

#### The observer is a value now

Bangkok was a constant. `lookAngles(site, rFixed)` had always taken the site as an argument, the
propagation adapters had always passed it, and `orbit3d` had always read `GT.OBS`, so the seam
existed; only the value was frozen. It is editable now, with a UTC offset, and it persists.

Two things make that safe:

- **`OBS` is never held, only read.** The old page handed `earth/orbit3d.js` the object once at
  init and mutated it in place: the scene read it every frame, and assigning a new object would
  have left the globe pinned to the old site while every number on the page moved, the worst
  kind of failure, because it looks fine. The rebuilt console goes the other way and removes the
  failure by a different route. Moving the observer builds a new site object and a new engine
  around it (`setObserver`, `src/state/engine.ts`), and the globe is given a getter, so it asks
  for the current site each time it needs it and keeps no reference to an old one; the pin is
  rebuilt and the site camera re-aimed when the site changes. The check is the same one: it reads
  the pin's own geometry back out of the scene and compares it against the new coordinates.
- **Bangkok stays the default.** `verification/gate/baseline.json` records `obs = Bangkok` in its meta,
  and `snapshot.js` runs in a fresh browser context with empty `localStorage`, so a stored site
  cannot leak into it. Reset restores the assignment's own total to the bit.

Four ways in, because the observer used to be five numbers you had to already know:

- **Search a place name.** One request to Open-Meteo's geocoder (no key, CORS open) returns the
  position, the *ground elevation*, and a real IANA timezone. Results carry their coordinates
  because two places share a name more often than not; searching "Chiang Mai" offers the city, the
  airport, and a village of the same name in Chiang Rai.
- **Type a grid square.** A Maidenhead locator, the square radio amateurs give for where a station
  stands, typed into the same box (`OK03gs`, in either case) is read on the page and asks nobody:
  `src/lib/maidenhead.ts`, written from the IARU's definition of the system (field A–R of 20° of
  longitude by 10° of latitude, square 0–9 of 2° by 1°, subsquare a–x of 5′ by 2.5′, extended
  square 0–9 of 0.5′ by 0.25′, longitude first in each pair). It takes 4, 6 or 8 characters and
  offers the square as the one result, with its size and the centre that will stand for it; the
  note says how far a station in a corner can be from that centre (5.1 km for a six-character
  square at Bangkok's latitude, 122 km for a four-character one). Picked, the centre is the site,
  at sea level, with the solar-time offset a bare coordinate gets; the height and the offset can be
  corrected under *Enter coordinates*. A locator half typed (`OK03g`) is sent nowhere either, nor
  is one with a fifth pair, a–x, which some loggers and GPS units give (`OK03gs01ab`, a square
  about 40 m by 20 m, and its nine-character half): the page reads 8 characters at most, and the
  note says to type the first eight. A four-character square has the shape of a British postcode
  district (BN11), so under it the list offers *Search places for “BN11” instead*, which asks the
  geocoder only when pressed. The head of the form names the current site's own six-character
  square, whichever way the site was set (Bangkok is OK03gs), on a line of its own under the
  coordinates; a site picked as a square, while it is still that square's centre, is named by the
  square as it was given (OK03, whose centre is the corner of four subsquares and would otherwise
  be named OK03mm, one of them). That line is there, blank, from the moment the form opens, so the
  fields and *Apply* under it do not move when the square arrives; and a field pressed or typed
  into before the form's first frame keeps the focus (the form, like every popover of the page,
  puts the focus in itself in that frame, but not when one of its own fields has it). The code and
  its words (`src/lib/text/grid.ts`, and
  `maidenhead.ts`, a chunk of its own that the rail's state now shares, below under "Sunlit or
  eclipsed now") are two chunks, about 1.7 KB gzipped together, fetched from the page's own origin
  when the form first opens (the locator's code may be there already, brought by the rail). The
  entry carries only a locator's shape (`src/lib/gridshape.ts`, two patterns), so that text with that shape waits
  for the chunk instead of going to the geocoder, and if the chunk cannot be fetched at all (a
  tab left open across a new release asks for one the server no longer has) it is held back
  under a note that says so, a four-character postcode district with it, until the page is
  reloaded. Anything else goes to the geocoder at once. A position is turned into a whole number
  of extended squares once, with one floor, and the characters are its digits, so a point on a
  cell's edge cannot fall in on one level and out on the next; 90° of latitude and 180° of
  longitude are counted in the last cell (R, 9, x, 9), since there is no nineteenth field. The
  size in the result is in whole metres under 100 m, so a square a few metres from a pole is not
  called nought wide.
- **Use my location.** The browser's own coordinates and accuracy, with the zone the device is set
  to, which for the device in your hand is the right answer and needs no request.
- **Coordinates.** Folded away behind a disclosure, and kept: an arbitrary point on the Earth
  still has to be reachable, and it is the only path that works with no network at all. Its
  offset field now follows the longitude as you type (below).

The last few sites come back as chips, so returning to one is a click.

The timezone follows the site, and it is **not one number**. A site with a zone is asked for its
offset *at the instant being displayed*, so summer time is right on both sides of a transition;
a 7-day window of passes can straddle one. Each pass time is converted at the offset in force at
that pass, and the label beside it now says the same: it used to follow the clock, so after the
change London printed 03:14:51Z as "03:14:51 UTC+1". A site typed in as bare coordinates has no discoverable
zone, so the offset field follows the longitude being typed (the nearest hour of solar time)
until someone types in the field itself, and an offset typed there is taken as typed. It used to
keep the previous site's offset, and Apply passed that on: London entered by hand came out in
UTC+7, Bangkok's, under a note calling it solar time, and every local time was seven hours out.
The note now says which of the three is on screen: a zone, a solar-time estimate, or an offset as
entered. The estimate is worth replacing: China keeps one zone across sixty degrees of longitude,
so Kashgar came out three hours adrift, and India and Nepal are on half and quarter hours.

The window-start field is in the observer's time too, with its offset printed beside it. It was
in the browser's own zone, said only in its aria-label, while every other local time on the page
is the observer's: with the browser in London and the site in Bangkok it read 08:00 for a window
opening at 07:00Z, and typing 14:00 opened the window at 13:00Z, which is 14:00 nowhere the page shows.

A note under the form also says which regime the page is in: the assignment's site, where the
README's figures need the assignment snapshot to reproduce, or moved, in which case they no
longer describe what is on screen. The flat map's marker, the readout's elevation and azimuth and
the visibility section's hint follow the site as well; they were static, and said Bangkok wherever
the site had gone.

Moving to Svalbard (78.23°N) returns **0 passes**, which is the right answer and a useful check:
KNACKSAT-2's 51.6° orbit never reaches that latitude, so a site there cannot see it at all.

#### Radio visibility is not naked-eye visibility

Every pass figure in this README is **radio** visibility: geometry above a 5° mask, day or night.
The page used to say so in a disclaimer. It computes the difference now.

Seeing a pass needs two more conditions that pull against each other (the spacecraft lit while the
observer is not) and a third that the first version left out: it has to be bright enough. The
first two are why satellites are watched in the hour after dusk and before dawn, and why most radio
passes are not watchable at all. KNACKSAT-2's two highest passes in the regression baseline's
72-hour window from 2026-09-13 00:00 UTC are both radio-only, for opposite reasons: the 68.1° pass
at 18:12Z on 14 September has the sun 67° below Bangkok's horizon but the spacecraft **in
eclipse**; the 50.1° pass at 07:20Z on 15 September has it sunlit and the sun **55.8° up**.

##### Lit is not the same as bright

The first version stopped at geometry, and said "naked eye: yes" whenever part of a pass was lit
against a dark sky. At LEO that is most of the answer. Further out it is none of it: an object
fades by 5·log₁₀(range) magnitudes, ten between 1,000 km and 100,000 km, and the page was calling
CLUSTER II-FM8 at 124,000 km, INTELSAT 36 at 37,000 km and MERIDIAN 10 at 12,000 km visible to the
eye, and writing "— visible" into their calendar events.

The verdict now rests on an estimated magnitude, in the usual convention. A **standard magnitude**
is an object's brightness at 1,000 km with half its face lit (the Sun 90° away, as seen from it).
The estimate scales that by range and by the phase function of a diffusely reflecting sphere,
normalised to 1 at 90°:

```
m = m_std + 5·log10(range / 1000 km) − 2.5·log10 F(φ)
F(φ) = (π − φ)·cos φ + sin φ        π face-on to the Sun (1.24 mag brighter), 0 backlit
```

φ is the phase angle, at the spacecraft between the observer and the Sun. Range and phase are taken
in the body-fixed frame, where the site is a constant vector and the Sun rotates like anything
else. **Yes** means fully sunlit, the Sun below −6° at the site, and magnitude +6 or brighter.

**The standard magnitude is the weak term.** A TLE carries no size and the catalogue carries
nothing else, so an object gets **5.0** (an intact satellite a few metres across) unless its
figure is published. Heavens-Above quotes an "intrinsic brightness" in exactly this convention, and
the page uses it for the ISS (**−1.8**), HST (**2.2**) and the Chinese station (**0.0**). Before
those went in, 5.0 called the ISS too faint on a low pass at 1,800 km, where it is around
magnitude 0. Only the convention is shared, not the phase law: Heavens-Above's own "maximum
brightness" figures (−5.6, −1.1 and −4.1, at perigee and fully lit) imply, taking the range as the
perigee height, a gain of 1.7 to 2.0 magnitudes from half lit to fully lit, where the diffuse sphere
gives 1.24. Near full phase the estimate here is the fainter of the two, by about half a magnitude.

A station is more than one catalogue entry. Each module and each visiting vehicle keeps its own
NORAD number, and while attached is published on the station's own element set: in this catalogue
ISS (NAUKA), POISK, CREW DRAGON 12, CYGNUS NG-24 and PROGRESS-MS 34 are on the ISS's, and CSS
(WENTIAN), CSS (MENGTIAN), SHENZHOU-23 and TIANZHOU-10 on Tianhe's. Looked up by number, all but the
other two CSS modules got 5.0, and ISS (NAUKA), which is what typing "ISS" and pressing Enter
loads, read **too faint** at magnitude 6.2 on the 2026-09-29 12:30Z pass that ISS (ZARYA) called
**yes** at −0.5. The figure now goes by element set. An entry with the same epoch and the same six
elements as a station's, each to within one unit in its last printed digit, is that station: the
copies are close but not byte-identical (POISK and the three vehicles carry the ISS eccentricity as
0004952 against ZARYA's 0004953), and the revolution count is each object's own.

The comparison is made on the sets as they stand and again on the embedded snapshot, where every
set was fetched together. The second is what survives a live refresh, which replaces the set of the
spacecraft on screen and no other: a docked Dragon refreshed to this week's set no longer matches
the station's snapshot copy, because the two are of different days, though it has not left. The
cost is the opposite case. A vehicle that has undocked since the snapshot keeps the station's
figure, since telling a departure from a refresh would need a current copy of the station's set as
well, and the page fetches only the spacecraft on screen.

The assumption can be wrong by several magnitudes either way, which is why it is printed beside
every estimate: "std mag 5.0 assumed", "std mag −1.8, Heavens-Above", or for a docked entry
"std mag −1.8, Heavens-Above · docked to ISS (ZARYA)". KNACKSAT-2 is itself a CubeSat, several
magnitudes fainter than 5.0 and a binocular object at best, so its "yes" passes are optimistic, and
the label is the only thing on screen that says so.

What the estimate does get right is the dependence on range and phase, and that is what separates
the cases above. Over the week from 2026-09-15, as `verification/suites/verify-optical.js` computes it:

| | Standard magnitude | Brightest estimate, lit against a dark sky | Verdicts |
|---|---|---|---|
| INTELSAT 36 | 5.0 assumed | **11.6** at 37,082 km | too faint on its one (window-long) pass |
| MERIDIAN 10 | 5.0 assumed | **8.6** at 7,567 km | too faint on all 7 |
| CLUSTER II-FM8 | 5.0 assumed | **7.0** at 3,399 km | too faint on the 9 lit ones |
| NOAA 15 | 5.0 assumed | **4.0** at 895 km | yes on 3, too faint on 6 |
| HST | 2.2 published | **1.0** at 888 km | yes on 10 of 53 |

The GEO verdict does not hang on the assumption: to reach +6 from 37,000 km INTELSAT 36 would need a
standard magnitude of −0.6, brighter than the Chinese station. MERIDIAN 10 and CLUSTER II-FM8 are
closer calls: they would need 2.4 and 4.0. NOAA 15 is the case a range term exists for: the same
spacecraft, yes on some passes and too faint on others.

Penumbra is reported on its own. A satellite in it is dimmed by an amount this does not model, so a
penumbral sample never counts towards yes, and its undimmed estimate is only a ceiling. That makes
four verdicts: **yes**, **penumbra only** (bright enough only while partly shadowed), **too faint**
and **radio only**, the same words on screen, in the CSV's `naked_eye` column and in the calendar
description. The estimate travels with them: a Brightness row on screen, an `est_magnitude` column,
and a calendar summary that ends "— naked eye (est. mag 3.1)" on yes passes and on no others.

+6 is the eye's limit under a dark rural sky. From a city, or in the civil twilight that the −6°
cut admits, the practical limit is two or three magnitudes brighter, so yes is the best case, and
the number is printed for a reader to hold against their own sky.

The row below the estimate gives the Sun's elevation and the spacecraft's illumination at mid-pass,
and is labelled **At mid-pass** to say so. It was "Sun at site", and read "spacecraft eclipsed"
directly under a yes whenever the lit stretch of the pass fell before or after its middle.

##### The shadow is a cone

The Sun is not a point. At 696,000 km radius and 1.496×10⁸ km away it subtends about half a degree,
so Earth's shadow tapers and is wrapped in a penumbra that widens with distance. A cylinder is the
usual shortcut, and it is wrong in the direction that matters: it reports full shadow where there is
only partial shading.

Measured rather than asserted: walking down the anti-sun axis, the umbra closes at **1.3916×10⁶ km**,
matching `Re·d/(Rs−Re)` to within 0.000 %. A cylinder never closes at all. At 40,000 km behind the
Earth the umbra radius is 6194.8 km and the penumbra 6564.9 km, bracketing Earth's own 6378.1 km.

Umbra and penumbra are reported separately rather than collapsed. At LEO the penumbra crossing lasts
seconds (**0.25 %** of KNACKSAT-2's orbit), but it is a real state, and a satellite in it is dimmed
rather than dark.

The same code has to produce both extremes, which is the check worth having: a 51.6° LEO orbit is
sunlit **60.5 %** of the day, a sun-synchronous METOP-B **71.4 %**.

##### One bug this found, which was not hypothetical

Solar elevation comes from `asin` of the cosine of the zenith angle. With the site *at* the
sub-solar point that expression is sin² + cos², which rounds to 1.0000000000000002 and takes `asin`
straight to **NaN**. Not a corner case: the sub-solar point crosses Bangkok's latitude twice a year.
It is clamped, and the check that caught it (the Sun must be exactly overhead at its own sub-point)
is kept.

What survives is 8.54×10⁻⁷ degrees, and that is the formulation, not the code: `asin` has a diverging
derivative at ±1, which is precisely where that test sits, so a double's 2×10⁻¹⁶ becomes √(4×10⁻¹⁶)
≈ 1.1×10⁻⁶ degrees. Three milliarcseconds, at the one point on Earth where it is worst.

##### One duplication deliberately kept

`src/scene/orbit3d.ts` (the old `earth/orbit3d.js`) carries its own copy of the solar position for
the directional light, one that leaves out the obliquity's slow drift, about 0.004°. It is a
standalone renderer that has to work without the page, and the two are used for different things.
The library's own copy, `src/lib/core/sun.ts`, is stated once, as `sunEci`, with `subsolar`
expressed in terms of it. Merging the two was planned for the rewrite and declined
(`CHANGES-FROM-LEGACY.md`, row 2): the globe is held to the old page's pixels, and its light is
part of them.

##### Sunlit or eclipsed now

The pass facts give the shadow at mid-pass. The answer rail gives it at any instant: under
*Elevation at Bangkok now* and the countdown, the rail's "now" section has a block of four figures
at the clock's instant (`#nowstate`, `src/components/rail/NowState.svelte`), each with a word on
what it is:

- **Sunlight**: *Sunlit*, the whole Sun in view; *Penumbra*, part of the Sun hidden; or
  *Eclipsed*, in the Earth's shadow. This is what explains a spacecraft that fades in the middle
  of a pass and is gone before it sets: it has gone into the umbra.
- **Range rate**: how fast the distance from the observer is growing, *+3.982 km/s receding*, or
  shrinking, *−0.188 km/s approaching*. It is the figure the Doppler shift is worked out from.
- **Speed**: the length of the velocity SGP4 gives, in its own inertial frame (TEME), *7.700 km/s
  relative to the stars*: the figure the globe's orbital elements layer draws as v, which a reader
  without WebGL now has too. It is not the speed relative to the turning Earth, which is lower for a prograde
  orbit and higher for a retrograde one by up to the frame's own speed there, ωr, 0.49 km/s at
  400 km over the equator.
- **Below it**: the Maidenhead grid square of the sub-satellite point, six characters, with its
  latitude and longitude (*CI53rl, 6.51° S 128.55° W*).

Nothing in it is new arithmetic (`src/lib/analysis/live-state.ts`). The engine propagates once,
with `fix`, and every figure is read from that state by code the page already runs: the
sub-satellite point by the engine's `subPoint` (what `sampleMs` does after the same `fix`), the
range rate by its `rangeRateAt` (what `rangeRateMs` does), the grid square by the observer form's
`toLocator`, and the shadow by the optical code's `sunlitState`, which is what `opticalAt` asks of
the same state. While the clock plays, the shadow is tested at most once a second of the clock: at
real time, once a second, while the figures beside it follow every tick. A LEO spacecraft takes 8 s
or more to cross the penumbra (the Sun is half a degree across, and the orbit turns about 0.065° a
second), so a second is finer than the state changes; a seek of a second or more, or another
spacecraft, tests it again at once. A paused clock's instant is always tested itself: what a pause
shows stays on the page for as long as the pause lasts, and a student who stops the clock to see the
moment a spacecraft fades must not be shown the shadow of up to a second before it. Like the
elevation beside it, the block is repainted on the clock's tick, ten times a second while the clock
plays and never while it is paused.

The block, its words (`src/lib/text/now-state.ts`) and its code are a chunk of their own, 1.1 KB
gzipped with 0.2 KB of stylesheet, which shares the grid square's code (`maidenhead.ts`, 0.7 KB)
with the observer form. It is asked for when its place in the rail first comes into view: at once
on a desktop, when the sheet is first opened on a phone. Its height is kept while it is on its
way, so nothing under it moves when it comes. The entry grew by under 0.2 KB gzipped, for the place
and the request.

`verify-optical.js` puts the clock, to the millisecond, in the middle of the longest umbra in the
window, of the longest sunlit stretch and of a penumbra crossing (found at 10 s and then 0.25 s
steps; the test surface's `seek`), and the block must name the state `opticalAt` gives there, in
its words, tested at the clock's own instant. Its range rate and speed are worked out again from the
test surface at that instant, and its grid square by a Maidenhead encoder written in the suite. The
shadow test is counted through the optics the page calls (the test surface hands out the live
object, `__gt.optics`): none while the clock is paused, and no more than one a second of the clock
while it plays at real time, with the figures following the ticks. A pause pressed while it plays,
and a scrub of a third of a second while it is paused, must each leave the shadow tested at the
paused instant itself, the state `opticalAt` gives there. The block's own code is not on
the test surface: imported there as well, it would be split into a chunk of its own, one more
request for every visitor. `tests/lib/live-state.test.ts` holds it to the engine's and the optics'
own calls instead.

#### Doppler, and where the frequency comes from

Range rate is what the pass table was missing. It is taken in the **body-fixed frame**, because
that is the one frame where the ground station is at rest: the site is a constant vector there, so
the closing speed is a projection onto the line of sight and nothing more.

The trap is that the spacecraft's velocity in that frame is *not* the propagated velocity with its
axes turned. Turning the axes leaves the frame's own rotation unaccounted for, and the transport
term −ω × r is what carries the observer: **0.452 km/s at Bangkok**, which is 0.65 kHz
at 435 MHz. Small beside a spacecraft's 7.7 km/s, and far too large to drop from a figure quoted in
kHz. `omega` and `siteFixed` live on the body, so this stays a property of the central body rather
than another Earth assumption.

Checked against a numerical derivative of the range, which shares only the propagator: no frames,
no ω, no transport term. Worst disagreement **3.1 cm/s** over 401 samples of the day after the element set's epoch; dropping the transport
term breaks it by **0.439 km/s**, 14,000× larger, so the check demonstrably has teeth. The day matters: SGP4's velocity is not the exact derivative of its position, and the two part as a set ages (KNACKSAT-2's by 16 cm/s at 102 days).

##### The floor that check runs into

The agreement cannot be improved by shrinking the step, and finding out why was the useful part.
The first threshold failed at 2.2e-4 km/s, which looked like a formula error. It was not: moving to
a 4th-order stencil made the agreement *worse*, and shrinking `h` made it worse still: 6e-4 km/s at
h = 0.0625 s, flipping sign as it went. That is quantisation, not truncation.

`satellite.js` carries time as a **Julian date**, about 2.46×10⁶ for these epochs, where a double's
ulp is **4.02×10⁻⁵ s**. At 7.66 km/s that quantises the propagated position at **0.308 m**, so a
differenced range carries ε/(2h) of noise however exact the propagation is:

| h | predicted ε/(2h) | observed |
|---|---|---|
| 0.5 s | 3.08e-4 km/s | 3.2e-4 |
| 1 s | 1.54e-4 | 1.1e-4 |
| 8 s | 1.93e-5 | 1.6e-5 |

`h` is chosen where that noise and the stencil's truncation balance, and the script says so rather
than leaving a tolerance that looks arbitrary.

##### The frequency is the one thing that cannot be derived

`data/transmitters.json` (on the old page, `earth/transmitters.js`) is baked from **SatNOGS DB**'s
transmitter endpoint, the same anonymous source that supplies most of the embedded catalogue, so
this adds a field to a source already trusted rather than a new dependency. One request, not
2,158: the whole table is 3.9 MB unpaginated in about seven seconds, and asking per object would
be 2,158 requests for the same bytes. The table is a file of the page's own
(`assets/transmitters-<hash>.json`, the same bytes), fetched as soon as the first answer has been
computed, so the entry the page cannot start without does not carry it. It is fetched rather than
imported as a chunk because a browser keeps a failed `import()` for the life of the page: a table
lost on a dropped connection is asked for again when the next spacecraft is shown, and comes
(`src/lib/net/file.ts`; the box says *no published downlink* until it has).

Kept: **active** transmitters only, with a published downlink, deduplicated on frequency and mode,
at most four per object, and only for objects in the catalogue.

SatNOGS DB is a Libre Space Foundation project, and its data is published under the Creative
Commons Attribution-ShareAlike 4.0 licence ([CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)).
`data/transmitters.json` is an adaptation of it (cut down as above), so it carries the same
licence: whoever shares the file, or something made from it, must credit SatNOGS DB, link the
licence, say what was changed, and license it under CC BY-SA 4.0 too. So does
`data/transponders.json`, the uplink and transponder table (below), a second adaptation of the
same transmitter list. The same goes for the 1,437 of the 2,158 element sets in
`data/catalogue.txt` that came from SatNOGS DB's TLE endpoint (see *Data provenance*; the other 721
are CelesTrak's), and for the picker's table of other names, `data/aliases.json` (below): the owner
decided that the database's licence reaches them as well. The page gives the credit in the footer's
last line, *Data: SatNOGS DB (element sets, transmitters, alternative names), CC BY-SA 4.0*, with a
link to each; its "transmitters" covers both adaptations of the transmitter list. The share-alike
reaches that data and what is made from it, not the project's own code, which is MIT (see
*Licences*, near the top).

| | |
|---|---|
| Transmitters | **2,037** on **1,213** objects |
| Coverage | 56.2 % of the catalogue |
| Dropped | 183 not active, 2 with no downlink, 194 duplicate or over cap |
| Bands | 685 S-band, 398 UHF 420–450, 76 VHF 144–148, 878 other |

The other 43.8 % have **no published downlink**, which is the normal case for the government and
commercial half of the catalogue. The panel says so instead of offering a plausible default to tune
to, and the box stays editable either way, since a station knows its own bird better than a database does.

KNACKSAT-2 comes back with 145.825 MHz FSK 9k6 (IARU coordinated, digipeater) and 400.630 MHz for
telemetry. Over its 68.1° pass at 18:12Z on 14 September, in the regression baseline's 72-hour
window, those give a swing of **6.77 kHz** and **18.59 kHz**.

```
node verification/tools/fetch-transmitters.js   # re-bake data/transmitters.json
```

##### Other names, from the same database

The catalogue names an object as its element-set source does, and that is often not the name a
radio amateur knows it by. `data/aliases.json` holds the other names of **494** of the 2,158
spacecraft, **712** names in all: the name SatNOGS DB gives each, and its alternative names, where
a search of the catalogue's own name would not find them. AO-7 for OSCAR 7, SO-50 for SAUDISAT 1C,
FO-29 for JAS 2, PO-101 for DIWATA 2B, QO-100 for ES'HAIL 2, RS-44 and DOSAAF-85 for BREEZE-KM R/B,
call signs such as DP0BEE, and the names of launch objects the catalogue still calls OBJECT G or
OBJECT AY (MESAT-1, MO-122; ASRTU-1, AO-123). The picker matches a search against them after its own
rows (see *Satellite*).

It was baked on **16 October 2026** (13:16 UTC) from SatNOGS DB's satellite endpoint,
`db.satnogs.org/api/satellites/`, which is anonymous and answered with all 2,839 of its records in
one unpaginated request (`verification/tools/fetch-aliases.js`, which names the repository in its
User-Agent and would follow a paginated answer one page at a time). Kept: catalogue objects only, by
NORAD number, and of each one's names (the SatNOGS name, and the alternative names, split at commas
and semicolons) only those a search would miss. Both sides are stripped of everything but letters,
marks and digits, as the search strips them, and a name is dropped when it is the catalogue number
or is held in the catalogue's own name (ISS for ISS (ZARYA)), when it is a spelling of one already
kept, when it is not a name at all (an international designator or a date given as one, the
placeholders *Object A* and *Unknown Satellite*: 399 of them), when it is over 30 characters (an
acronym spelled out, *Television Infrared Observation Satellite-N* for TIROS N: 32), or when it is
another object's name in the catalogue. That last is where SatNOGS DB and the catalogue disagree on
which object is which: SatNOGS gives CBERS-4A to 44879, which the catalogue calls OBJECT A, while
the catalogue's CBERS 4A is 44883, and GRUS-1D to 47935, the catalogue's GRUS-1E (2 names; kept,
they would list a second spacecraft under a name that is another's). The file is 14.0 KB (14,021
bytes), 6.0 KB gzipped, keyed by the NORAD number without its leading zeros; it is a file of the
page's own (`assets/aliases-<hash>.json`) that the picker fetches the first time something is typed
into it, not at boot and not when the list opens, so a visit that never searches never loads it.
Fetched, not imported, for the same reason as the transmitter table: one that did not come is asked
for again at the next query typed. The code that searches it is a chunk (0.5 KB), asked for in the
same moment, so the two come in one round trip.
The page asks SatNOGS nothing: the names are a file of the page's own, so the table in *Data and
privacy* is unchanged.

Like the transmitter table, it is an adaptation of SatNOGS DB's data, so it is under CC BY-SA 4.0
too, and the footer's line credits it with the transmitters and the catalogue's element sets:
*Data: SatNOGS DB (element sets, transmitters, alternative names), CC BY-SA 4.0*.

```
node verification/tools/fetch-aliases.js                    # re-bake data/aliases.json (one request)
node verification/tools/fetch-aliases.js --save <file>      # ...and keep the answer
node verification/tools/fetch-aliases.js --from <file>      # re-bake from a kept answer, no request
```

##### Uplinks and transponders, from the same table

The downlink table above is for listening: it keeps no uplink, and at most four records an object,
lowest first. Working a spacecraft needs what it leaves out on purpose: the frequency the spacecraft
listens on, the edges of a linear transponder's passband, whether the passband inverts, the mode to
send in and the CTCSS tone a repeater wants. `data/transponders.json` holds them, from the same
SatNOGS DB transmitter records, adapted a second time. `data/transmitters.json` is not touched (the
same bytes, still 2,037 records on 1,213 objects, four at most), so the downlink box, its options and
the Doppler rows read from it are as they were.

It was baked from SatNOGS DB's transmitter endpoint, `db.satnogs.org/api/transmitters/`, which
answered on **17 October 2026** (05:01 UTC) with all 5,118 of its records in one unpaginated request.
That answer was kept, and the file is baked from it with `--from`, no further request
(`verification/tools/fetch-transponders.js`, which names the repository in its User-Agent and would
follow a paginated answer one page at a time, writing nothing if pages are still to come after 50 or
the pages hold other than the count they give). The two tables are a month apart (the downlink table
is of 14 September), and each carries its own date. Of the 5,118 records:

| step | records |
|---|---|
| of objects in the catalogue | 2,418 (2,700 are not) |
| active | 2,228 (190 are not) |
| with an uplink | 83 (2,145 have none) |
| ...and a downlink | 81 (CHUBUSAT 2 and 3 are uplink-only) |
| every edge in an amateur band | 72 (9 out) |
| a linear passband or a single-frequency pair | 71 (KOSEN-1 is neither) |
| exact duplicates | 0 |
| **kept** | **71 records on 47 objects** |

The bands are the amateur service's, in any ITU region (420–450 MHz, say), each leg inside one of
them, not the narrower amateur-satellite sub-bands: AO-7's Mode B uplink at 432.125 MHz is older than
those and would be lost. That drops what no amateur station is meant to transmit to: the S-band
TT&C links of two cubesats, NORSAT 2's maritime VDES link at 157/161 MHz, ORSTED's Radio B, a
laser retroreflector on LARES-2 filed at 40 GHz, and four links of two launch objects at 401 MHz
and in S-band. A **linear passband** is a `Transponder` record with a range on both legs of equal
width, which is what lets the transponder map one onto the other point for point; a **pair** has a
single frequency on each leg (an FM repeater, a digipeater, a transceiver). KOSEN-1's record, an HF
receive range of 21.125–21.150 MHz reporting on one UHF frequency, is neither, and is left out.
There is no cap per object, and records equal in everything the page works with (the four edges,
the invert flag, both modes, the tone) are kept once (none today).

**17 linear passbands on 9 objects**: AO-7 (OSCAR 7) Mode A, 145.850–145.950 MHz up to
29.400–29.500 MHz, filed twice for CW and SSB, and Mode B, 432.125–432.175 to 145.925–145.975 MHz,
inverting; FO-29 (JAS 2), 145.900–146.000 to 435.800–435.900 MHz, inverting, LSB up and USB down;
AO-73 (FUNCUBE 1), EO-79 (QB50P1), UKUBE 1, JO-97 (JY1SAT) and CAS-6 (OBJECT C), U/V and inverting;
RS-44 (BREEZE-KM R/B), 145.935–145.995 to 435.610–435.670 MHz, inverting; and QO-100 (ES'HAIL 2), the
geostationary narrowband transponder, in six segments from 2,400.005 to 2,400.495 MHz, each brought
down by the same 8,089.500 MHz. **54 pairs on 39 objects**: SO-50, the ISS's voice repeater
(145.990 to 437.800 MHz), AO-91, PO-101, IO-86, TAURUS-1, the nine TEVEL-2 cubesats, the Tiangong
core module's eight channels, ESEO's 23 cm uplink, and 18 records on 15 objects that send on the
frequency they hear, digipeaters most of them. The ISS's 145.800 MHz, which the downlink table's cap
leaves out, is here as the downlink of the crew's two FM channels (144.490 MHz up in Regions 2 and
3, 145.200 MHz in Region 1), from SatNOGS's own records. Some well-known transponders are not here:
XW-2A to F and CAS-4A and B are not in the catalogue, and XW-3 (CAS-9) is, but its transponder
record is inactive.

Three things SatNOGS DB files are corrected, and the tool says each one it corrects:

- **One invert flag a passband.** A transponder is one piece of hardware, so every record of an
  object on the same four edges must agree on whether it inverts. JO-97's do not: its CW record is
  filed non-inverting beside its inverting SSB record (LSB up, USB down) on the same 435.100–435.120
  to 145.855–145.875 MHz. Through the CW record, 435.105 MHz on board would come down on 145.860 MHz
  instead of 145.870 MHz, 10 kHz out. A record whose sidebands bear out its own flag settles it:
  one filed inverting with LSB up and USB down (or the other way) makes every record of the passband
  inverting (*invert reconciled*: JO-97's CW record), and one filed non-inverting with the same
  sideband up and down makes every record non-inverting. Where the flags disagree and no record
  settles them, or records settle them both ways, the passband is left out; and a record whose own
  sidebands contradict its own flag is no evidence, and is left out too (none today).
- **No FM on a linear passband.** SatNOGS files five of QO-100's six segments, the SSB-only and
  digimode ones among them, as FM, the one mode its band plan excludes. A passband relays whatever
  is put into it, so a linear record's FM is written as no mode, and the description (*SSB Only
  Transpoder*, as SatNOGS spells it) says what the segment is for.
- **Ranges in order.** A range filed high to low is sorted into ascending order before anything else
  (*range normalised*; none today), and its invert flag is kept as filed.

A tone is read from the description (*CTCSS 67.0 Hz*, *PL 88.5Hz*, *67.0 PL*) and kept only when it
is one of the 50 tones of EIA/TIA-603: 67.0 Hz on the ISS's voice repeater, SO-50, TAURUS-1 and
QMR-KWT 2, 88.5 Hz on IO-86's two records, none on AO-91 (*no CTCSS any longer*). SatNOGS's drift
figures (parts per billion, on AO-27 and SO-50) are not used, as the downlink box does not use them.

Each record is nine fields, `[ulLo, ulHi, dlLo, dlHi, inv, mode, upMode, tone, desc]`: the uplink and
downlink edges in whole hertz (a pair has each leg's two equal), 1 for an inverting passband (never
for a pair), SatNOGS's downlink mode, its uplink mode where it gives a different one, the tone (0 for
none) and the description cut to 44 characters. Each object lists its passbands first, then its
pairs, each by uplink. The file is 6.4 KB (6,521 bytes), 1.6 KB gzipped, keyed by the NORAD number
without its leading zeros. It is the table of the transponder calculator (*Working a transponder*,
below), which fetches it, as a file of the page's own (`assets/transponders-<hash>.json`, the same
bytes), the first time the calculator is opened, so no visit that does not open it fetches it. It is
fetched rather than imported as a chunk because a browser keeps a failed `import()` for the life of
the page: a chunk lost on a dropped connection could not be asked for again, and the calculator's
*Try again* would be a button that cannot work. The loader (`src/lib/data/transponders.ts`, with the
50 tones as `CTCSS_HZ`) builds the table from what it is handed and takes anything that is not the
table's shape as a failure. The page asks SatNOGS nothing, so the table in *Data and privacy* is
unchanged.
`tests/lib/transponders-data.test.ts` holds the file to these rules record by record, checks the
birds above, feeds the tool's rules records of its own (a reversed range, JO-97's two flags, a
passband a non-inverting record settles, one shown both ways, a linear FM, a duplicate), and checks
that `data/transmitters.json` is the same bytes as before.

```
node verification/tools/fetch-transponders.js                  # re-bake data/transponders.json (one request)
node verification/tools/fetch-transponders.js --save <file>    # ...and keep the answer
node verification/tools/fetch-transponders.js --from <file>    # re-bake from a kept answer, no request
```

##### Tuning while it is up

The rows above give the shift at three instants. Under the downlink box a line of its own
(`#doplive`) gives it at one instant, as the frequency to tune to: the downlink chosen in the box
as a receiver on the ground hears it, to the hertz, and how far that is from the published figure:
*Receive 145.827 627 MHz +2.627 kHz*. Type the frequency a spacecraft listens on into the
**Uplink** box beside it and a second figure says what to send on: *Transmit 145.897 372 MHz
−2.628 kHz*.

Both come from the range rate and nothing else (`src/lib/analysis/tune.ts`, which only calls the
engine, so the gate has nothing new to compare). Down is the engine's own first-order law,
f (1 − ṙ/c), the same call the Doppler rows make, so the line and the rows agree at AOS,
culmination and LOS. Up is f / (1 − ṙ/c). The spacecraft hears what the ground sends shifted by
that same law, so this is the frequency it brings to exactly f on board, and the round trip
closes. The usual first-order form, f (1 + ṙ/c), falls short of it by f (ṙ/c)²: at 7.5 km/s a
quarter of a hertz at 435 MHz and 1.5 Hz at 2.4 GHz, the size of the second-order terms
(relativistic among them) that a first-order law leaves out either way. The hertz digit is exact
arithmetic, not an exact orbit. Near culmination on a high pass the shift at 435 MHz moves by more
than 100 Hz a second, so an element set one second out along the track puts the figure that far
out too.

"Now" has to mean now. The line says **Tune now**, and is worked out for the wall clock, only
while the page's clock is running at real time within 5 s of it: the countdown's test, with
running added, because a paused clock stays within 5 s for five more seconds and a paused page is
not repainted. At any other instant (scrubbed, paused, sped up, or left behind while the tab was
hidden and the browser stopped the frame loop) it is worked out for the clock's instant and says
which, *Tune at sim time 10-14 19:57:53Z*, beside a **Go live** button that runs the clock at
real time from now, as the AR view does (a window that does not hold now is opened at it). The
button goes once the line is live; a press that had the focus leaves it on the caption, which now
says *Tune now*, so it does not fall to the page, and the next Tab goes on to the Uplink box. While
the spacecraft is under the 5° mask the passes are found with, the line adds *below the 5° mask*.
It is repainted on the clock's tick, ten times a second while the clock plays and never while it is
paused.

The uplink is held in memory for the spacecraft it was typed for: another spacecraft shows an empty
box, and a reload forgets it. It is not stored and not sent anywhere. A screen reader names the box
with its unit, *Uplink frequency in MHz*, as it names the downlink box beside it.

`verify-doppler.js` scrubs 30 % of the way into a pass, where the range rate is several km/s, and
works the line's figures out again from the test surface's range rate at the instant the line
names, with the law written out: for the downlink chosen from the table, for 437.100 MHz typed in,
and for a 145.900 MHz uplink, which must come back to 145.900 MHz on board. That a paused line
does no work cannot be read off its text, which would come out the same, so the suite counts it:
the test surface hands out the engine (`__gt.eng`), and while the clock stands still for 0.7 s the
line must not call its `stateAt` once, then must call it at once when the clock is moved a step;
the paused line must also stay on the clock's instant. It checks that after Go live, pressed with
Enter, the line says now, keeps the focus on its caption, is within a second of the wall clock, is
still right and moves with the clock; and that another spacecraft has an empty uplink box. The old
page has no such line, so with `GT_TARGET=legacy` the suite runs its range-rate checks and says
the line is not checked.

##### Working a transponder

The line ends with **Uplink and transponders**, a disclosure. Opened, it lists the spacecraft's
records from the uplink and transponder table (*Uplinks and transponders, from the same table*,
above) and works out, for the one chosen, the frequency to send on and the one to listen on at the
line's instant: the caption above it, *Tune now* or *Tune at sim time ...* with its *Go live*,
speaks for these figures too. For FO-29 (JAS 2), receding at 3 km/s, sending on 145.950 000 MHz:
*Send on 145.950 000 MHz +1.460 kHz*, *Listen on 435.847 101 MHz −4.359 kHz*, and between them what
the spacecraft hears and sends, *On board 145.948 541 → 435.851 460 MHz*. The rows have words of
their own, not the line's *Transmit* and *Receive*, which sit just above for another frequency (the
downlink chosen in the box and an uplink typed there); nothing the calculator does changes either
box or the Doppler rows.

The arithmetic (`src/lib/analysis/transponder.ts`) follows the signal and uses the line's two laws
and nothing else. The spacecraft hears the ground the way the ground hears it, so the uplink on board
is fu = tx (1 − ṙ/c). The transponder maps what it hears onto what it sends: a linear passband point
for point, without inverting, fu + (dlLo − ulLo), or inverting, (ulLo + dlHi) − fu, so that the
uplink's low edge comes down on the downlink's high edge and USB comes down as LSB; a pair (an FM
repeater, a digipeater) sends on its one downlink whatever it hears in its channel. Then the
spacecraft's own offset is added, and the ground hears fd (1 − ṙ/c), the line's own law, so the
figure is the line's to the hertz for the same downlink at the same instant. Backwards, with
f / (1 − ṙ/c), it gives the frequency to send for a frequency held on the receiver, and the two
directions agree to a millihertz, at QO-100's 10 GHz too. Through a non-inverting passband the two
legs' shifts add, about −(fu + fd) ṙ/c; through an inverting one they partly cancel,
about −(fd − fu) ṙ/c, which is why V/U and U/V transponders invert: FO-29's net shift is that of
290 MHz, not 581. A QO-100 band plan filed as six records is measured as the one transponder it is
(the records that share the map, joined over gaps of up to 25 kHz, the guard round its middle
beacon), so a dial in its SSB segment is inside the passband whichever segment is chosen.

**Hold** says which figure stays where it is: **Send** (the transmitter; the receiver follows),
**Listen** (the receiver; the transmitter follows) or **On board** (the spot in the passband, both
ground frequencies following, so that a contact stays put, as computer-controlled stations work).
Choosing a record holds its lower-frequency leg, the one with the smaller shift (the 2 m side of
FO-29 and RS-44, the 2 m downlink of AO-73), at its centre, to the hertz. Changing the hold keeps
every figure where it is: the dial takes the newly held figure. The dial, **Held at**, is a text box
read to the hertz: a decimal comma is taken (the decimal keypad of a phone set to German, French or
Polish has no point), and what is not a frequency (*145.95.5*, *1e3*) leaves the figures as dashes
rather than a frequency you did not mean; what it reads is written back as 145.952000. It moves by
**±100 Hz** and **±1 kHz** with four buttons. Not with the arrow keys: in a text box those move the
caret, and the page's own arrow keys, which step the clock, never act in a field.

The On board row shows how far outside the passband the spacecraft hears you, when it does
(*0.459 kHz below*), and the line under it says so: **⚠ Outside the passband: the spacecraft hears
you below it, and relays nothing.** It is the spacecraft's view, not the dial's: a dial 1 kHz inside
RS-44's low edge is outside on board at 3 km/s receding. A frequency nowhere near the transponder
(FO-29's downlink typed as the frequency to send on, a common slip) gives no figure to follow and
says where the transponder works instead: *⚠ Not in this transponder's uplink, 145.900–146.000 MHz*.
Under it, the mode: *Send LSB, heard as USB* through an inverting passband, *Mode FM* for a
repeater, never FM for a linear passband (see the table's corrections); and the record's CTCSS tone,
*CTCSS tone 67.0 Hz*. The tone is a fact of the record, not a setting: the page drives no radio. The
last line says where the record comes from, *From SatNOGS DB, 2026-10-17 · Mode V/U Linear
Transponder*.

**The offset.** A transponder's oscillator puts its downlink a little off its published place, and
each spacecraft's own drift is what a station corrects by ear. Send, find yourself on the receiver,
type the frequency it shows into **Heard on** and press **Set offset**: the offset moves by how far
the downlink was from the one predicted, worked back on board, T(heard) − T(predicted). The
prediction is the one at the moment you start typing (the first character typed into the empty box),
not at the press seconds later: near culmination it moves by tens of hertz a second, and the stored
offset would carry that. So a figure typed is good for one press. The box is emptied by the press
that sets the offset, by **Reset**, and by another spacecraft, record, hold or held frequency (what
you heard was heard against what was set before), and a press on the empty box asks for a figure
rather than compare the old one with the prediction at the press. A figure the press refuses stays
in the box, against the prediction its typing took, until you put it right. The press works only
while the line says *Tune now* (you hear your own signal now, not at a scrubbed instant) and the
spacecraft hears you inside the passband (outside, it relays nothing to hear); at other times the
button says it cannot be pressed (it stays focusable, and the hint under it says when it can) and a
press says why. A figure more than 50 kHz from the one predicted is refused, with the reason (*That
is 739.860 MHz from the predicted figure: type the frequency your receiver shows for the
spacecraft's downlink*): it is another frequency, a slip, or an LNB's intermediate frequency, and an
LNB's own error belongs in the receiver's setting. So is one that would put the offset beyond 50
kHz. Nothing is clamped, so what is kept is what was heard. **Reset** takes it back to nought. The
offset is per spacecraft: AO-7's Modes A and B share one, though they are two transponders with
oscillators of their own, so set it again after changing mode. It is kept in this browser under
`gt.xpdr`, `{"<NORAD number>": hertz}`, written only by those two presses (a browser that refuses
storage keeps it for the visit and the press says so); another tab follows a change at once, and
*Forget what this page stored* removes it with the rest.

The calculator is a chunk of its own (`xpdr`: the panel, its store, its words and its arithmetic),
asked for the first time the disclosure is opened and rendered in it, and its table a file of its
own, fetched then; the entry carries the disclosure and its one line of words. A table that did not
come is said, with **Try again** (its line goes as the table is asked for again, and a press from
the keyboard leaves the focus on the disclosure's summary, not on the page). A calculator chunk that
did not come leaves the disclosure empty, and the browser keeps that failure for the life of the
page, so a reload is what asks again. The panel works only while open, and asks the engine for
nothing: its figures are for the line's instant and from the range rate the line has already worked
out there, so paused, choosing and nudging are arithmetic on that one figure, and shut it does
nothing at all. An orbit of your own has no records, even when its pasted element set carries a real
NORAD number: it is not that spacecraft. The words are in `src/lib/text/transponder.ts`.

`verify-doppler.js` checks it after the line: neither chunk nor table asked for before the first
opening, and each once at it; the ISS's voice repeater (send T(145.990 MHz), listen R(437.800 MHz),
FM with its 67.0 Hz tone, nothing to hold) and FO-29 at a scrubbed instant, worked out again from
the test surface's range rate with the map written out; the record list saying the record the
figures are for when OSCAR 7's Mode B has been picked in it, the ISS shown, and OSCAR 7 shown again
(a picked option no longer follows its `selected` attribute, so the list is set by its index, as the
downlink list is); the nudges (+1 kHz twice moves the receive figure down by 2 kHz (1 − ṙ/c)²), the
three holds, *145,952*, a frequency outside the passband (the amount to the hertz) and one far from
it; that no box or row golden reads moves; that the arrows in the dial and Space on the summary
leave the clock alone; Set offset refused while scrubbed, set live from 300 Hz above the receive
figure against the snapshot the panel exposes (`data-pred`, `data-pred-ms`), the box emptied by that
press and by a nudge so that a second press asks for a figure, refused 60 kHz out and refused again
against the same snapshot until put right, a new snapshot in the box of a disclosure shut and opened
again, kept only on the press, still there after a reload, and reset; a table refused once and
fetched by Try again pressed from the keyboard, which leaves the focus on the summary; no state
asked of the engine while paused (a nudge and two changes of hold included) and one a tick, the
line's, open or shut; no request to SatNOGS; and a calculator chunk refused, which leaves the
summary working and no page error. `axe.js` scans it open on FO-29, with a frequency outside the
passband and on the ISS's repeater; `verify-layout.js` lays it out open on QO-100, whose options are
the longest, at every size.

#### Staying current

A TLE is a snapshot, and the embedded catalogue is a snapshot of snapshots. At 360 km with
`ndot = .00056` the KNACKSAT-2 element set is worth about a day; quoting pass times from a
week-old set is quoting fiction. So the page does not rely on what is baked into it.

**On load, on every change of spacecraft, and every three hours the page stays open, it fetches
the current element set for that one object**, not the whole catalogue. A few hundred bytes, for
the object being analysed:

1. The page's own cache API, `/api/tle/<id>`, if one answers as itself (below). It asks
   Space-Track for the object's OMM first when it has an account, then the sources below.
2. `celestrak.org/NORAD/elements/gp.php?CATNR=<id>&FORMAT=json`: the same set as an OMM
   (see **OMM first, and Space-Track**).
3. `celestrak.org/NORAD/elements/gp.php?CATNR=<id>&FORMAT=tle`: the two lines, ~170 bytes.
4. `tle.ivanstanojevic.me/api/tle/<id>`: fallback, JSON.
5. The embedded snapshot, if none of them answers.

Both live sources send `Access-Control-Allow-Origin: *`, which is the only reason a static page with
no backend can do this at all, and the way every visit goes where there is no cache API. (CelesTrak
emits the header only when the request carries an `Origin`, so a bare `curl` appears to show no CORS
support; a browser sees it.)

The first of those is new with the rebuild, and optional. `server/` is a small Elysia app
(`GET /api/health`, `/api/tle/:norad` and `/api/history/:norad`, with the types the two ends share
in `shared/`) that does what the page would otherwise do for itself: ask CelesTrak, then the
mirror, and judge what comes back with the same functions the page uses (`shared/tle.ts`). It
keeps the answer, so that N visitors cost CelesTrak one request, not N, and it computes nothing:
every number on the page is still made in the browser. An element set is served from memory for
three hours counted from the instant it was fetched, not the instant it was asked for, so passing
through the cache does not make a set look younger, and concurrent requests for one object share
one upstream call. A set older than the one already held, or with an epoch more than three days
ahead of the server's clock, is refused. CelesTrak's "No GP data found" is an answer and is kept
like one; a failure is never kept, and a set past its three hours is not served because a source
is down. The decay history is the same arrangement with a twelve-hour life.

For the mission planner it has one more route, `GET /api/horizons/:probe?t=<ms>`
(`server/routes/horizons.ts`): a spacecraft's state from JPL Horizons, about the Sun's centre in
ICRF, at the start of the hour `t` falls in. JPL asks that its APIs are not called from a web
page, and none of them sends CORS headers, so the planner never asks Horizons itself. The server
passes on no id but its own list's eight (`shared/probes.ts`: Juno, Europa Clipper, JUICE, Psyche,
Lucy, BepiColombo, Parker Solar Probe, New Horizons), and no instant outside 2000-2100. It asks
Horizons one question at a time, across every probe and client, with the User-Agent that names
the project. It keeps each answer for six hours, Horizons's "no ephemeris" (before a launch, past
the predicts) among them. A failure is never kept, as with the others.

`npm run dev` starts it beside Vite, which proxies `/api` to it; `npm run serve` starts it alone,
on 127.0.0.1:3001, and with `SERVE_STATIC=1` it serves `dist/` too, so that one process is the
whole site. Outside production it also serves its own OpenAPI documentation at `/api/docs`.
Nothing in the repository chooses a host for it: the deploy `vercel.json` describes is the
frontend alone, and there the page does what the old one did.

The page does not take the API's word for being the API. Only a reply that carries the header
`x-gt-api: 1` and whose body is the JSON the schema promises counts (`src/lib/net/api.ts`); a 404
page, the app shell, a captive portal, a rate limit, a timeout or a connection that failed is "no
API here", and the page goes straight on to CelesTrak and the mirror. Such a failure opens a
circuit breaker, which leaves the API alone for ten minutes and then probes it once more, so a
page with no API behind it costs one failed request per ten minutes and not one for every
spacecraft picked. The one failure that does not open it is the API answering as itself that its
own sources are down (502 or 504): the page goes direct for that object and asks the API about
the next. `VITE_API=off` at build time skips even the probe, and `VITE_API_BASE` points the page
at another origin. Under `?tle=embedded` nothing is asked, the API included, and nothing is asked
for an orbit you designed.

Five details that matter more than the fetch itself:

- **It only ever moves forward.** A mirror can legitimately serve an element set *older* than the
  embedded one. Epochs are compared and an older set is refused, since replacing a newer TLE with an
  older one in the name of freshness would be backwards.
- **It validates before believing.** A source that is up but has no such object answers **200**
  with an HTML error page. Line lengths and the NORAD ID on line 1 are checked against the
  requested object before anything is swapped in.
- **It says which set is on screen.** "Updated live from CelesTrak", "Confirmed current against…",
  or "No live source reachable, so the page shows the embedded snapshot." Failing without a word and letting the
  page imply the numbers are fresh is the one outcome worth engineering against.
- **The clock stays where you put it.** The window and span are unchanged, so a swap re-runs the
  analysis underneath the scrubber without throwing away the time you were looking at. Results are
  cached per NORAD ID in `localStorage` for three hours, so switching back and forth costs nothing.
- **It keeps checking.** This used to be one check per object per *session*, which is right for a
  visit and wrong for a console left running: the set on screen would age unnoticed past the point
  where its pass times were worth quoting. The check now re-arms on the same three-hour beat as the
  cache, so the retry lands exactly when the cached copy goes stale rather than being answered from
  the copy it is trying to refresh. It rides the 30 s timer the age readout already uses, so all but
  one call in 360 is a comparison rather than a request. Background tabs have their timers throttled
  hard (Chrome drops them to about once a minute and may suspend them outright), so returning to
  the tab also triggers a check. And the provenance line now says *when*: "confirmed current against
  CelesTrak · checked 2.4 h ago" reads differently from the same sentence with no time on it, which
  is the point.

The embedded catalogue remains the offline fallback and what the first answer is computed from, and
the other 2,157 objects in the 3D catalogue cloud are still drawn from it; they are context, not
analysis. To refresh that baseline, rebuild the catalogue and replace `data/catalogue.txt` (and
`data/catalogue.meta.json`) with it, together with `verification/fixtures/catalog.txt`, its independent
copy, which a unit test holds equal to it.

##### OMM first, and Space-Track

A TLE is one way of writing an element set: two 69-character lines, with every value squeezed
into fixed columns. The same set can be written as an OMM, the CCSDS Orbit Mean-Elements Message,
which CelesTrak and Space-Track serve as JSON: one field a value, the epoch to the microsecond,
and room for a catalogue number past 99999, which the TLE's five columns cannot hold. The page
now asks for the OMM first and the lines second (L97):

- **The cache API asks Space-Track first, when it has an account.** `SPACETRACK_USER` and
  `SPACETRACK_PASS` (both or neither) give the server one; it logs in with them
  (`/ajaxauth/login`), keeps the session cookie, and asks `class/gp` for the object's newest
  OMM (`server/lib/spacetrack.ts`). A query refused for the session logs in once more and asks
  once more. A login that fails is not tried again for 30 minutes, so a wrong password cannot
  lock the account, and every request to Space-Track counts against a budget of 20 a minute and
  250 an hour (`RATE_SPACETRACK_PER_MIN`, `RATE_SPACETRACK_PER_HOUR`), under the limits
  Space-Track sets. The password never reaches the page, and the page never asks Space-Track:
  it sends no CORS headers, and the credentials are the server's. Without an account the server
  skips it.
- **Then CelesTrak's OMM, then the lines.** The server and the page both ask CelesTrak for
  `FORMAT=json` before `FORMAT=tle`; once an OMM has answered the lines are not asked for.
  CelesTrak's "No GP data found" is the same answer in either format. `OMM_FIRST=0` turns the
  server back to the lines alone (its own tests run that way, so the TLE path keeps its checks).
- **The OMM is the set; the lines are written from it.** `shared/omm.ts` reads an OMM, Space-Track's
  (every value a string) or CelesTrak's (numbers), and refuses one whose values a TLE's columns
  cannot hold, whose number is not the one asked for, or whose ephemeris type is not 0 (SGP4's own
  mean elements). It writes the two lines from it, the checksums recomputed, so the rest of the page
  (the elements table, the exports, the decay history's matching) reads a set as it always did.
  SGP4 itself is started from the OMM with `json2satrec` (`src/lib/core/propagator.ts`, a CHANGED
  line), the epoch rounded to the millisecond as `satellite.js` reads it. The page reads again every
  OMM the API sends and writes its lines itself, whatever lines came with it, and a stored one is
  read again before it is used. The two starts agree to within 50 m three hours after the epoch,
  for every seventh set in the catalogue (`tests/shared/omm.test.ts`): the epoch is good to
  0.864 ms in a TLE and 1 ms through `json2satrec`, a few metres at 8 km/s. The embedded catalogue and the gate stay on the
  lines, so no number the gate holds moves.
- **Numbers past 99999.** A link, the picker and the API take a number of up to six digits. A TLE
  writes 100000 to 339999 in the Alpha-5 form (`A0000` to `Z9999`, without I and O), which
  `shared/tle.ts` reads and `shared/omm.ts` writes; a number past 339999 cannot be written in a TLE
  at all and is refused.

The provenance line names which it was: "Updated live from Space-Track (OMM)", "…from CelesTrak
(OMM)", or "…from CelesTrak" when only the lines answered.

##### Your own element set, in the picker

Under the picker's list, *Paste a TLE or OMM, or look up a NORAD number…* opens one field (its own
chunk, `AddSet.svelte`, made at the first press). It takes three things, and its button says which
it will do:

- **A TLE**, two lines or three with a name (Space-Track's `0 ` before the name dropped). Both
  checksums are checked, and the two lines must name the same object.
- **An OMM**, the JSON of one, or a list of them, from either source; the newest for its number is
  taken.
- **A NORAD number**, one to six digits, which is looked up as the page looks up any spacecraft:
  the cache API, then CelesTrak.

A pasted set for an object in the catalogue replaces that object's set for this visit; one for
any other object, and any number looked up that the catalogue does not hold, joins the list under
*Added this visit*, above the catalogue, and the count says "+ N added". Either way it is on screen
at once, and the live check (above) treats it as it treats any set: a pasted set is checked
against the sources in three hours, and the provenance line says until then "Pasted here as a
TLE, not from any source". A link to a number the catalogue does not hold (`?sat=148493`) looks
it up the same way when the page opens. Nothing pasted is saved: a reload is the catalogue again.
A paste is read in the browser (`src/lib/catalogue/addset.ts`), and is refused, with the reason,
when it is not one of the three; the exports say "pasted by the reader" of a set that came this
way.

##### When the object is no longer there

The catalogue is a snapshot, and some of what it holds has since come down. SGP4 meets such an
object in one of two ways, and the page used to handle neither.

- **SGP4 refuses it.** Once the drag terms put the orbit inside the Earth, SGP4 returns error 6
  ("decayed") for every instant and there is nothing to analyse. By late September 2026 that is
  fourteen catalogue entries (COSMOS 2558, ODIN and DUCHIFAT 1 among them, all three recorded as
  re-entered in the CelesTrak SATCAT), plus STARLINK-2342, whose set SGP4 reads cleanly but refuses
  with error 1 from 11 August, two days after its epoch, once its drag terms have taken the mean
  eccentricity below SGP4's floor. Picking one threw after the picker had already moved: the
  masthead, passes and globe stayed on the previous spacecraft under a picker naming the new one,
  and every later change of span or window threw again. The new analysis is now computed before
  anything on screen is touched. If it cannot be, the picker, window and span go back to what is
  still on screen, and a note under the picker gives SGP4's reason: "ODIN not loaded: SGP4 cannot
  propagate it anywhere in this window (error 6: decayed)". A window SGP4 cannot fill is refused the
  same way, playback that runs into one stops at its edge, and a default spacecraft that has itself
  come down falls back to the next in the preference list rather than opening a blank page. To make
  the reason available at all, the propagator keeps SGP4's error code (`track.lastError`) where it
  used to flatten it to `null`; the success path, and the `r` and `v` it hands through, are
  untouched.
- **SGP4 propagates it anyway.** Short of that point it goes on producing positions at 40 km,
  then at 20, and the page quoted passes, naked-eye verdicts and Doppler for them. ICEYE-X34,
  re-entered 14 September, showed a mean altitude of 42.7 km. The analysis now records how low the
  propagation goes, over the window's own samples and the densely-sampled first revolution from
  its start, and whether SGP4 raised error 6 on the way. Below the ~120 km entry interface, or at
  any error 6, the answer block says so above the minutes-in-view figure, and neither export will
  write the passes: once they are a spreadsheet row or a phone alarm, the warning is no longer
  beside them. The revolution matters on its own account. CLUSTER II-FM8 has a 53 h period, so a
  24 h window can hold nothing but apogee arcs from an object whose perigee is underground.

**The picker marks what SGP4 has down now.** A row of the spacecraft picker whose element set SGP4
has down at the clock's instant when the list is opened reads *decayed now* beside its number, and
while one is in the list a line under it says what the mark is: "Decayed now: at the clock's instant
SGP4 has it below the 120 km entry interface, or refuses it as decayed (error 6), or its drag terms
have carried it past what they can model (after the set's epoch: refused with error 1 to 4, or put
above its own apogee). It is still listed; picking it asks SGP4 for its whole window." It is one
SGP4 sample per entry, at that instant, through the page's own propagator
(`src/lib/catalogue/decayed.ts`), on the lines a pick would analyse (the live set, where one was
taken). The instant is the clock's, not the wall clock's: a load puts the clock at the start of the
window it analyses, so moving the window (to a set's epoch with the Window popover's *Epoch*, say)
moves the marks with it, and while the clock runs at real time it is now. The mark takes nothing
away: the list still holds 2,158, and a marked row is picked as any other is (ODIN is then refused
with SGP4's reason, STARLINK-2342 with its error 1, and COSMOS 2558 on 14 September loads with its
re-entry note). At 2026-09-14 00:00 UTC it marks fourteen entries, ODIN, COSMOS 2558 and
STARLINK-2342 among them; at 00:00 UTC on 16 October, twenty-four.

The third way down is SGP4's own arithmetic. In its near-earth theory (periods under 225 minutes)
only the drag terms change the mean orbit's size and shape over time, and with a positive B* they
only shrink it after the epoch: the semi-major axis goes as a(1 − C1·t − …)², and the eccentricity
falls with t. Run far enough, the eccentricity falls through SGP4's floor and SGP4 refuses the set
(error 1, or 4), or the polynomial passes zero and the orbit grows again, to thousands of
kilometres. So for a near-earth set SGP4 read without complaint, with a positive B*, after its
epoch, a refusal with error 1 to 4, or a position more than 1 % over the set's own apogee radius, is
a decay and not an orbit; SGP4's short-period terms take such a set at most 0.16 % over its apogee
in this catalogue before the drag runs out. STARLINK-2342 is the first kind: SGP4 reads its set
(epoch 9 August) cleanly, has it under 120 km 16 hours later and refuses it with error 1 from 11
August. DUCHIFAT 1 is the second: refused with error 6 from late September, it is put at 2,690 km on
28 October and at 19,464 km on 1 November. Before a set's epoch (where SGP4 runs the drag backwards,
to a larger orbit), with a B* of zero or less, or in deep space (where the Sun and the Moon move the
eccentricity), an error 1 to 4 is not called a decay: the analysis names the reason.

None of this is the analysis's test, which samples the whole window and a revolution. An orbit whose
perigee SGP4 puts underground can be above 120 km at the instant asked, and a set long gone can, for
a while, sit between 120 km and its apogee as its drag polynomial passes back through the size it
had, so a row without the mark can still be refused, and the window's answer is the one that counts.
Long after a decay the runaway can even be analysed: on 1 November compute() loads DUCHIFAT 1 with
no re-entry note at a mean height of 22,562 km, which the mark there contradicts; that is the
analysis's, and older than the mark. The 2,158 propagations take a few tens of milliseconds. They
are a chunk of their own, asked for the first time the list opens and spread over the browser's idle
moments, so a visit that never opens the list does none of them, and the marks appear together once
every entry has been through. They are worked out again at the next opening when a live set has been
taken or given back since (the check after a pick can adopt one), or when the clock is more than an
hour from the instant they were worked out for. Under `?tle=embedded` nothing is marked, because
each window there opens at its own set's epoch and a mark for one instant could contradict a window
that loads. Nothing is stored and nothing is asked of any host. `verify-catalogue.js` opens the list
on a clock that starts on 14 September and checks every row it reads against the pinned satellite.js
run apart from the page, then again with the clock put at KNACKSAT-2's epoch; `axe.js` and
`verify-layout.js` look at the marked rows too.

The live refresh has three answers of its own that are not a fresher set:

- **A newer set SGP4 cannot propagate is refused.** A source can serve a later set for an object
  that has since come down, as the TLE API does for ICEYE-X34. Adopting it threw out of the reload
  with the entry already rewritten. The page now tries it, keeps the set that works if it fails,
  and says what the newer one showed.
- **CelesTrak's "No GP data found" is a withdrawal, not an outage.** CelesTrak answers for an
  object it no longer carries with a 404 and that text, and for something in this catalogue that
  nearly always means re-entry. It was treated as a failure and the mirror asked next, which,
  still serving the last set it had seen, turned CLUSTER II-FM8 (re-entered 1 September) into
  "Confirmed current". The page now says "CelesTrak has no current elements for this object; it
  may have re-entered", and does not ask the mirror.
- **The provenance line belongs to the spacecraft on screen.** It was one page-wide value that a
  change of spacecraft never reset, so it described whichever object had been checked last:
  GOES 18's embedded set read "Updated live from CelesTrak" because KNACKSAT-2's had been, and
  KNACKSAT-2's live set, revisited, read "No live source reachable" because GOES 18's check had
  failed. The result of each object's last check is now kept under its own NORAD number, and the
  line is read for the object on screen.

These objects stay in the embedded catalogue for now. Dropping them belongs to the next rebuild;
doing it by hand would change the catalogue count the regression gate compares.
`verification/suites/verify-catalogue.js` drives both SGP4 cases through the picker, the window and span
buttons, the transport and the export buttons, in a fixed window (which objects are decayed
depends on when you ask), and phases 6 to 8 of `verify-refresh.js` cover the three refresh answers.
On the rebuilt page it also types `iss zarya`, `ao91`, `007530` and `landsat 9` into the picker and
reads what it lists, and presses Enter on `oscar 7530`, which picks OSCAR 7 rather than opening the
planner. It types the other names, on a page of its own: the table not asked for at boot or when
the list opens; the table and its code, each held back 1.5 s, both asked for at once on the first
query, and until they come `fo29` saying neither that nothing matches nor offering the Plan row;
Enter at once on it waiting and then picking JAS 2; on fresh loads, Enter on a first `fo29` then
`iss` typed, and on a first `tango` then Escape, `/` and `zzqq nothing`, each doing nothing when
the table comes; `cube` with ArrowUp to the Plan row, which stays the active option when the six
rows of its other names come, and Enter then opening the planner; `rs44` (and `rs-44`, `RS 44`,
`RS-44`) listing BREEZE-KM R/B with *matches
RS-44* in plain text in its option; `ao7` listing OSCAR 7 before FUNCUBE 1; `so50` SAUDISAT 1C, and
Enter on it picking it; `iss` its seven rows as before, with no line; `o000`, `customs` and the
empty query as before; the table and its code asked for once each from the page's own origin,
nothing asked of any SatNOGS host, and nothing stored. It then works the watchlist's star: beside the
name on its row, reached by Tab from the name, its focus ring whole inside its own box, and pressed
with Space, nothing stored until then and `gt.watch` written at the press; the picker's *Watched* group on the
empty query, in the order starred, with the same 80 rows and notes and a query's order untouched;
a second tab that follows the first without a reload; nothing left stored once the last is off; no
star for an orbit of your own; and, with 50 watched, a 51st refused with the sentence under the bar.
The default's fallback is not in the suite: exercising it needs a doctored catalogue.

#### Running it

**The lunar track console needs nothing; the Earth console needs a build.** The console is a
Svelte 5 and TypeScript app bundled by Vite 8, and a browser will not load its modules from a file,
so `index.html` opened from disk does not run. The lunar track console is the old plain scripts,
served from `public/` as they were, and opens from disk as it always did (its links back to the
Earth console only find it on a server, as the Earth–Moon page's stub only finds the planner on
one):

```
public/moon-track.html
```

Several of the checks drive a real browser through Playwright, which was once required with nothing
declaring it, so running the gate on a fresh clone meant setting `NODE_PATH` by hand. It is declared
now, and a fresh clone needs, once:

```
npm ci                            # the exact versions package-lock.json names
npx playwright install chromium   # the browser the checks drive; only the checks need it
```

It wants Node `^20.19.0 || >=22.12.0`, which is `engines` in `package.json` and Vite 8's own
requirement; Vitest 5 narrows that to 22.12, 24 and 26 and later, so the unit tests want one of
those. Every dependency is pinned exactly and `.npmrc` keeps it so, because the gate is
bit-identical and the globe's colours are tuned to three.js r128. Then:

```
npm run dev          # Vite on http://127.0.0.1:5173, and the cache API on :3001 beside it
npm run build        # the production build, into dist/
npm run preview      # dist/ on http://127.0.0.1:4173
npm run serve        # the cache API alone, on 127.0.0.1:3001
npm run build:site   # the console, the mission planner and the embed page, as the deploy builds them
```

`dev:web` and `dev:api` start the two halves of `dev` on their own. `preview` proxies `/api` to the
same port, so `npm run serve` in a second terminal gives a preview a cache API. With nothing
answering behind `/api`, as under a preview that has none beside it or on the deploy `vercel.json`
describes, the page asks CelesTrak and the mirror itself (see *Staying current*).

The page opened with `?tle=embedded` (`http://127.0.0.1:5173/?tle=embedded`) is the assignment
snapshot: the embedded element sets, each window at its set's epoch, and nothing asked of any other
host, the cache API included, which is how the README's figures are computed.

The rest of `package.json` is the checks. Two commands run them, each building first:

```
npm run test:fast    # types, layers, unit tests and the quick stages of run.js
npm run test:all     # every stage of verification/run.js, one table at the end
```

`test:fast` is the layer rule (`check:deps`: `src/lib` imports nothing from the stores, the stores
nothing from the components, the server nothing from the page), the type checks of the page and of
the server (`check`, `check:server`), a production build, the check that the one inline script in it
is the one `vercel.json`'s report-only policy names by hash (`check:csp`), the bundles the Node
suites load (`build:shims`), the Vitest tests in `tests/` (`test:unit`), and the stages `run.js`
marks quick. `test:all` is the build, `check:csp`, `build:shims` and then every stage of `run.js`:
the suites below, against the page `GT_TARGET` names (a stage written for the rebuilt page alone
runs only when that is `new`). `run.js` stops early only when the numbers move (`verify`, `evec`,
`planner`, `gate` and `slice`, in that order: nothing else is worth reading while they are wrong);
then it runs every other stage, the ones that measure time alone and the rest two at a time, prints
one table and exits non-zero if any stage failed. Each stage's output is in
`verification/.logs/<stage>.log` and the summary in `verification/last-run.json`; `--only a,b`,
`--skip a,b`, `--fast` and `--target new|legacy` choose what runs.

The suites do not open the page from disk. They serve the production build in `dist/` over http
through `verification/lib/harness.js`, a static server with no fall-back to the app shell (a missing
file is a 404), and drive it with Playwright's Chromium, the only browser any of them launches. So
build first (`gate`, `test:fast` and `test:all` do it themselves). `GT_DIST=<folder>` names a build
made elsewhere (`vite build --outDir <folder>`), so two runs never share a folder, and
`GT_URL=<url>` adopts a page that is already running, a preview or a deployment. Five of the suites,
`verify`, `planner`, `advisor`, `lifetime` and `ar`, also load the TypeScript library in node, as
the bundle `npm run build:shims` makes in `verification/.build/`, which is not in git: run it once
on a fresh clone and again after changing `src/lib` (`gate:lib`, `test:fast` and `test:all` do it
themselves). Individually:

```
npm run verify       # independent second implementation of elements/elevation/visibility, and that
                     # what runs is what is pinned: satellite.js and three.js by exact version and
                     # the lockfile's hash, the lunar track console's three.js tag by the hash
                     # of npm's file
npm run evec         # element-vector geometry, across e = 0.00013 to 0.91
npm run planner      # your own orbits, the maths: the TLE writer, the Kozai inversion, the matched
                     # B*, validation and the saved store, against satellite.js (node only, ~8 s)
npm run advisor      # the Professor: kernels against SGP4, all 87 items, every text rendered
                     # (node only, about 80 s)
npm run gate         # build, then compare the page's numbers with baseline.json: must print
                     # BIT-IDENTICAL
npm run gate:lib     # the same comparison on the library alone, bundled and loaded into a blank
                     # Chromium page with no app and no server: seconds, and exact, because it is
                     # the engine that made the baseline
npm run slice        # the page end to end as a visitor meets it: the assignment snapshot's 899.7 s
                     # over 2 passes read off the screen, no test surface and no third-party host
                     # on a visitor's load, the Moon pages served
npm run refresh      # the live TLE refresh, against mocked sources, and the snapshot that pins it
                     # (run.js runs it again as refresh-api, with a mock cache API answering)
npm run pov          # the POV camera, measured against the propagated state
npm run doppler      # range rate, against a numerical derivative of the range; the live line
                     # under the downlink box, against the law written out (the rebuilt page
                     # only: the old page has no such line)
npm run optical      # shadow cone geometry, brightness, and naked-eye passes; the rail's state
                     # now, in an umbra, in sunlight and in a penumbra (the rebuilt page only)
npm run site         # moving the observer, and that Bangkok stays the default
npm run export       # CSV and calendar, parsed back rather than eyeballed; one pass's calendar
                     # against the full one, downloaded, and on a phone handed to a share sheet
                     # one press at a time (the one-pass part on the rebuilt page only)
npm run catalogue    # objects that have come down: refused, or flagged and kept out of exports
npm run custom       # what the console does with an orbit that is not in the catalogue: zero
                     # requests, poisoned stores, exports, decay, two tabs (3 to 4 minutes)
npm run timeline     # the window rolling forward past its end, and the next pass beyond it; the
                     # sky plot's dot and flown stretch, read off its pixels; the pass list's day
                     # headers against NOAA's Sun, its grey and ringed rows, and its filter's rows
                     # against the analysis (the last three the rebuilt page only)
npm run elements     # the element labels: no overlap, nothing clipped, hover expands one;
                     # nothing named or picked through the Earth
npm run lifetime     # the decay forecast's refusals, and what it says when it has no history
npm run decay-compare # the decay comparison, the rebuilt page only: what it asks CelesTrak for
                     # and when, one request at a time, its chart, list, keyboard and a phone
                     # (about a minute; alone in run.js, since it times Clear's 0.6 s)
npm run ar           # the AR view: WMM2025 against NOAA's test values, the sensor frame, the
                     # order the tap asks in, every refusal's words, the marker on the
                     # spacecraft, the phone held sideways, the globe paused while covered, the
                     # radar with its blue crosshair, and the radar view with its aim switch and
                     # its four tools; 278 checks, about 5 minutes (120 of them also run on the
                     # old page, which has no radar; GT_AR_ONLY=radar runs the maths and the
                     # radar's 67, GT_AR_ONLY=radarview the maths and the radar view's 91, and
                     # nothing else)
npm run ar-snap      # Snap, the rebuilt page only: the file, its pixels, its caption, the share
                     # sheet, and that the camera's picture is drawn once, for the press; 79
                     # checks, about a minute; the stage `ar-snap` of run.js, in test:fast
npm run ar-sky       # the AR view's sky atlas, the rebuilt page only: stars and planets where they
                     # should be, taps, search, time, layers, the red screen, the satellites and
                     # tonight's passes, a refusal, lining up on a star, eight screen sizes and
                     # axe; 84 checks, about two minutes; the stage `ar-sky` of run.js, in test:fast
npm run realism      # the realistic surface, the rebuilt page only: nothing of it fetched by
                     # default, what choosing it fetches and adds, its limb, sea, clouds and night
                     # against their ranges, and leaving it puts the old scene back exactly
npm run closeup      # the close-up camera and its models, the rebuilt page only: the camera row,
                     # the pass, the renderer put back after each frame, the ISS and the Chinese
                     # station, how a model flies (read from the drawn frame), the onboard
                     # camera (its lens, turn, roll and place, the wheel, a drag and a pinch,
                     # the close-up's turn and hold, the hold among the stars and another tab's
                     # change, the view before its aim is in), and the orbit's path in POV
npm run models       # a reader's own model, the rebuilt page only: every refusal, a kept model
                     # across a reload (and the onboard camera flying it), Remove, and Forget
                     # taking the database
npm run catcolour    # the catalogue's colours, the rebuilt page only: the default's colours value
                     # for value, each colouring, its key and hover, a reload and Forget
npm run borders      # the country borders, the rebuilt page only: nothing fetched until they are
                     # on, then each border in view drawn where it is, and no other pixel changed,
                     # on three surfaces and the map; the link, off again, a file that fails
npm run embed        # the embed page in a frame on another origin's page, from the builder's
                     # own code (it needs the embed's build: npm run build:site)
npm run layout       # the rebuilt console at twelve sizes, light and dark: nothing scrolls
                     # sideways, nothing covers a control or hangs off the screen, no text under
                     # 12 px, targets big enough to tap, and what the design promises
npm run planner-ui   # the planner's own screen, driven as a student drives it: the form, the
                     # Professor's panel, the fixes, the saved list, the layouts, the details
npm run visitor      # the page with no test flag, as a visitor gets it: how the planner and the
                     # AR view arrive, what the first screen weighs (L101), a page that is refused
                     # what it asks for (site data, the element sets, a chunk), and forgetting
                     # what the page stored
npm run axe          # axe-core at five viewports in both colour schemes, in the states that change
                     # what is on screen; --strict fails on anything not listed with its reason
npm run golden       # the report's words against the old page's, word for word (white space is
                     # collapsed; intended differences are in golden-diffs.json and golden-rewrites.json): the
                     # 38 spacecraft of the baseline, two spans, three observers (minutes;
                     # golden-lite, in test:fast, is five spacecraft from one observer)
npm run ab3d         # the 3D scene against the old page's in 16 states: the scene graph and the
                     # pixels, exactly and then tile by tile
npm run frames       # how often the globe draws: none when nothing moves, about ten a second
npm run perf         # the old page and this one measured the same way, in one table (not in
                     # run.js; the old page, below, must be checked out, or pass --target new)
npm run mutate       # takes one guard at a time out of a scratch copy of src/ and asks whether
                     # `custom` notices (about 36 minutes for the list; not in run.js)
```

`baseline.json` is the old page's answer and is written only from it
(`GT_TARGET=legacy node verification/gate/snapshot.js --write-baseline`, which refuses anything else);
`npm run snapshot -- --out FILE` takes the same measurements of the page under test into a file.
`golden.json` and `verification/gate/ab3d/` are the old page's too, and `golden:write` and `ab3d:write`
capture only that.

**The old page** is no longer in the tree. It is in git at the tag `legacy-earth-console`, which is
`main` at 4eadd7a, the last commit before the rebuild. To run a suite on it, check it out where the
harness looks:

```
git worktree add legacy legacy-earth-console
GT_TARGET=legacy node verification/suites/verify-site.js
```

Every suite that was ported takes `GT_TARGET=new` or `GT_TARGET=legacy` (with nothing set it is
`new`) and runs the same file against either build; `golden` and `ab3d` hold the rebuilt page to what the old one produced (the
files above), and `perf` measures both. `slice`, `visitor`, `frames`, `axe`, `layout`, `ar-snap`, `ar-sky` and
`decay-compare` are about the rebuilt page alone, and `doppler` checks its live line (L52) on the rebuilt page only. `npm run extract-data`, which made `data/` from the old page's files, reads
that checkout too; `data/` is the source of truth now. `git worktree remove legacy` puts it away.

Every browser suite above except `perf` loads the page behind the same offline profile, `net()` in
the harness: CelesTrak, its mirror, NASA's imagery service, Open-Meteo and the font hosts are
refused, the cdnjs scripts the old page and the lunar track console ask for are answered from copies here,
and anything under `/api/` on the page's own origin answers 503, so a client that tries its cache
API first falls back to the paths the suites mock. Two reasons: the timings some of them measure are
wall-clock, and on the old page a megabyte of JPEG fetched ten times a run was rude to a service
that is free (the rebuilt page asks the imagery service only for the "Yesterday's clouds" surface).
`perf` makes its network another way, with stand-ins of its own for the third-party hosts the old
page asks, because Chromium's throttling does not reach a response that Playwright fulfils (its
header says why).

`npm run ar` sets its own clock. The window opens at "now", and what some of its checks need of it is
not true every day: *out of frame to the right* and its *above and to the right* twin aim the virtual
phone 40° and 30° in azimuth away from the spacecraft and expect it to be out of frame, with a pointer,
which fails when the spacecraft is near the zenith (on 4 October 2026 the highest pass peaked at 79.3°,
where 40° of azimuth is about 7° on the sky), the Cape Town check has the same trap, and London keeps
UTC+1 only until late October. So every page the suite opens starts at 2026-09-13T00:00Z on Playwright's
clock, which runs on from there and moves `Date`, the timers, `requestAnimationFrame` and
`performance.now` together; `GT_AR_AT=<an ISO instant in 2025-2029>` starts it somewhere else. Those
checks also make the geometry they need, so they do not depend on the day: they move the clock along
the pass to where the spacecraft is about 35° up, and the London check works out the phone's own offset
for the day. `npm run ar-snap` takes the phone's mocks out of this file as they are and starts its
pages at the same instant, 2026-09-13T00:00Z, on Playwright's clock, so that it does not depend on
the day it is run on; it has no `GT_AR_AT`.

A few checks measure wall-clock time, so on a machine busy with something else one can fail while
nothing is wrong: the advisor suite's budget of 120 ms at the 95th percentile for a whole advisor
pass read 128 ms once while this was written, and passed on the next run. Run it again before
looking for a fault. `run.js` gives the stages that measure time the machine to themselves.

The lunar checks, and the globe imagery check, are kept **out** of `test:all`, because they fetch
from JPL Horizons and NASA GIBS and a clean run should not depend on someone else's uptime:

```
npm run moon         # rotation vs Horizons sub-observer point
npm run moon:chain   # baked elements -> sub-point, end to end
npm run moon:bake    # re-bake public/moon/moondata.js from Horizons
npm run globe        # the globe's NASA imagery: orientation, terminator, city lights, map size
```

**No CI runs on this repository.** The token it is pushed with has no `workflow` scope, so GitHub
refuses any push that touches `.github/workflows/`, and `.gitignore` keeps that directory out; no
workflow file is committed. The suite runs when someone runs `npm run test:all`. A scheduled run
would be the useful one, since the embedded catalogue ages on its own and the lunar track console
depends on cdnjs still serving its script, `three.js` r128; the Earth console bundles satellite.js and
three.js and asks no CDN for anything. The integrity hashes mean a changed file is refused, not that
a withdrawn one is replaced. Adding a scheduled run needs a token with that scope, or GitHub's own
*Actions → New workflow* editor, which needs none.

Playwright's Chromium is what the browser-driven checks drive. The lunar scripts cache their
Horizons responses in `$CLAUDE_JOB_DIR/tmp`, or in `gtc-lunar` under the system's temporary
directory, so a re-run is free; delete the files to fetch again. `moon:chain` reads the reference
tables that `npm run moon` fetches, so run that first.

</details>
