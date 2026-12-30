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
- **Fly a craft of your own, in testing.** The *Mission planner* is a page of its own that flies a craft the way Kerbal Space Program does, around the Earth and the Moon and out to the planets: start from a catalogue spacecraft, a lunar orbiter or an orbit you drag into shape, give it a mass, propellant and an engine, and see its path and the Δv its tank holds. Plan its burns as KSP's manoeuvre nodes, or drag the orbit you want and let the page find the burns that get there. It plans trips to the Moon, round the Moon and home, and to the planets and their moons, shows the Lagrange points of any pair of bodies, and has a *Simple* mode in two dimensions. The plan travels in the link.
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

A link also carries the globe's view: the layers, the trail, the camera, the surface and the spacecraft drawn together. Every word it can hold is in [Exports, links and embeds](docs/exports-links-and-embeds.md#the-words-in-a-link).

Keys: <kbd>Space</kbd> play/pause · <kbd>←</kbd> <kbd>→</kbd> a minute back/forward (with <kbd>Shift</kbd>, an hour) · <kbd>[</kbd> <kbd>]</kbd> slower/faster · <kbd>g</kbd> globe · <kbd>m</kbd> map · <kbd>/</kbd> search for a spacecraft.

### Embed it in another page

**Embed**, beside the spacecraft's name and its star in the page's header, makes the code for an `<iframe>` that shows one spacecraft on the globe or the map in another page. You choose what is shown, what the reader may change, the theme, the clock's speed and the size, with a live preview:

```html
<iframe src="https://sattrackslop.vercel.app/embed.html?sat=25544&amp;layers=earth,pin&amp;trail=orbit"
        title="ISS (ZARYA) on the globe, Ground Track Console" style="width:100%;aspect-ratio:16/9;border:0"
        loading="lazy" allow="fullscreen" allowfullscreen></iframe>
```

An embed keeps nothing in the reader's browser. The words its address takes are in [Exports, links and embeds](docs/exports-links-and-embeds.md#embed-it-in-another-page).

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

## The assignment's answer

The coursework was worked for **KNACKSAT-2** (NORAD 67683), from the element set of 2026-09-12 07:29:09.993 UTC, over the 24 hours that follow:

| | |
|---|---|
| Orbit | a = 6741.908 km, e = 0.0007959, i = 51.6258°, Ω = 213.5681°, ω = 152.6345°, M = 207.5073° |
| Time above 5° from Bangkok | **899.7 s (14.99 minutes) over 2 passes** |
| First pass | 09:02:12 to 09:09:47 UTC, 45.1° at its highest |
| Second pass | 18:48:18 to 18:55:42 UTC, 40.0° at its highest |

The live page fetches a newer element set and starts its window now, so it shows other numbers. [`/?tle=embedded`](https://sattrackslop.vercel.app/?tle=embedded), with Bangkok as the place, shows these. KNACKSAT-2 is not in the Earth Resources group the brief names; [the full working](docs/assignment.md) says why it is used, and explains each step.

## Can you trust the numbers?

This is a rebuild of the project's original single-file page, and the numbers did not change. A regression gate (`npm run gate`) rebuilds the production bundle and compares **67,488 computed values** (38 spacecraft, from Bangkok, over 24 and 72 hours) with a baseline taken from the original page, exactly, with `===`; it must print `BIT-IDENTICAL`. Around it sit 41 more stages of checks (`npm run test:all`): an independent second implementation of the orbit maths, comparisons of the 3D scene with the original (identical in all 16 test views), the planner and Professor, accessibility rules, and layout at twelve screen sizes. The checks drive a real browser, so run `npx playwright install chromium` once first. The old page is kept in git at the tag [`legacy-earth-console`](https://github.com/ColaBear101/SattrackSlop/tree/legacy-earth-console).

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
| `index.html`, `src/` | the console: `lib/` the maths and the sentences, `state/` the stores, `components/` the screens, `scene/` the 3D globe |
| `mission.html`, `src/mission/`, `src/lib/mission/` | the mission planner: a page of its own with a build of its own (`vite.mission.config.ts`), and its maths |
| `embed.html`, `src/embed/`, `src/lib/embed/` | the embed: one spacecraft for another page's `<iframe>`, also a build of its own (`vite.embed.config.ts`) |
| `server/`, `shared/`, `serve.ts` | the optional cache API, the code it shares with the page, and what runs it |
| `data/` | the catalogue, what CelesTrak says each of its objects is, the coastlines, the country borders, the radio tables, the magnetic model, and the mission planner's planets, moons, small bodies and known craft |
| `public/` | the lunar track console, as it always was; the Earth–Moon page's address, a stub to the planner now; and the realistic globe's cloud tiles |
| `scripts/` | the build's and the checks' helpers; `bake/` makes the pictures, the cloud tiles and the star tables from their sources, and `models/` the 3D models |
| `tests/`, `verification/` | the checks: unit tests, and the regression gate with the browser suites. `verification/tools/` also has the scripts that fetch and bake `data/` |
| `docs/` | the long account, a page to a subject (below) |
| `wiki/`, `raw/` | a cross-referenced knowledge base about the project, kept by an AI assistant, and the source it was modelled on |
| [`CHANGES-FROM-LEGACY.md`](CHANGES-FROM-LEGACY.md) | every difference from the original page, with its reason |
| [`CLAUDE.md`](CLAUDE.md) | the working rules for anyone changing the code |

## Documentation

The long account of the project, one page to a subject. It was written with AI assistance.

| Page | What is in it |
|---|---|
| [Overview](docs/overview.md) | the pages, what each fetches and when, and a map of the code |
| [The assignment](docs/assignment.md) | the elements, the ground track and the visibility from Bangkok, worked through, and how the numbers are checked |
| [The globe and the page](docs/globe-and-page.md) | the cameras, the realistic globe, the close-up and its models, the layout |
| [The sky through the phone](docs/ar-sky-view.md) | the AR view, the sky atlas, the radar, Snap |
| [Orbital decay](docs/orbital-decay.md) | the remaining-life forecast, how well it did on real re-entries, what it refuses |
| [The orbit planner](docs/orbit-planner.md) | your own orbits, and the Professor |
| [The mission planner](docs/mission-planner.md) | the craft, the burns, the trips, the model and its errors |
| [The Moon pages](docs/moon-pages.md) | the lunar track console, and the record of the old Earth–Moon page |
| [The observer and the naked eye](docs/observer-and-naked-eye.md) | choosing the place, when a pass can be seen, the Earth's shadow |
| [Doppler and radio](docs/doppler-and-radio.md) | frequencies, uplinks and transponders |
| [Exports, links and embeds](docs/exports-links-and-embeds.md) | the spreadsheet and the calendar, every word a link or an embed takes |
| [Staying current](docs/staying-current.md) | where element sets come from and how often, objects that have come down |
| [Data provenance](docs/data-provenance.md) | where each table and picture came from |
| [Architecture](docs/architecture.md) | the central body as a parameter, and the regression gate |
| [Running and checking](docs/running-and-checks.md) | every command and every suite |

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

The fonts (Archivo, IBM Plex Sans, IBM Plex Mono) are under the SIL Open Font License, and the libraries keep their own licences (`package-lock.json` records each). Every other source of the realistic globe's and the mission planner's data is credited under [Data provenance](docs/data-provenance.md).
