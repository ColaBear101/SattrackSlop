---
type: concept
title: "AR sky atlas"
tags: [ar, earth-console, data, verification]
sources: [readme-ar-and-architecture]
created: 2026-12-28
updated: 2026-12-28
---

# AR sky atlas

The **AR sky atlas** (ledger rows L115–L117, CHANGES-FROM-LEGACY.md#L170-L172) is what the [[ar-sky-view]] draws besides the spacecraft, and what a reader does with it: named stars, constellations, planets, the Moon, the Milky Way, deep-sky objects, meteor showers and every bright satellite overhead, each of which can be tapped, looked up and followed (docs/ar-sky-view.md#L181-L190). It is drawn over the camera's picture at night and on the drawn sky whenever that is dark; over the live camera by day it adds nothing until the reader asks for it (*By day too*), and the radar view has none of it (docs/ar-sky-view.md#L183-L190, #L211-L219).

## What a reader does

- **Tap** — the nearest thing within 30 px answers, a bright one counting as nearer; between them all, the constellation the point is in, by Roman's borders. A finger that moves over 8 px or stays over 0.6 s is a drag (docs/ar-sky-view.md#L192-L199).
- **Find** — by name, letter, number or common name ("north star", "iss"); with nothing typed, what is up, the showers running and the night's visible passes (docs/ar-sky-view.md#L201-L209).
- **Time, Layers, Night, Camera** — the page's one clock; seven things to take off and one to add; a red glass over the whole screen; the drawn sky in the picture's place. The layers and the red screen are kept in `gt.arsky` (docs/ar-sky-view.md#L211-L219).
- **Zoom in** — up to 3,000 times, on the drawn sky only; on a phone the view is held on the thing meanwhile, and a pinch changes the zoom and never the camera's lens setting (docs/ar-sky-view.md#L221-L229).
- **Line up on it** (L117) — the real Moon, Sun, planet or star held on the cross, and the sky turned by what the compass was out: the same hand turn as *Align*'s (docs/ar-sky-view.md#L231-L237).

## The satellites (L116)

One request to [[celestrak]] for its *visual* group, about 150 objects, the first time the sky is dark or *Find* is opened; kept three hours in `gt.arsats`, not repeated for ten minutes after a refusal, and never made under [[assignment-snapshot-tle-embedded]] (docs/ar-sky-view.md#L239-L251). They are run by the console's own SGP4, shadow cone and brightness estimate. The passes listed are the stretches at least 10° up, sunlit, of magnitude 6 or brighter, with the Sun 6° down (docs/ar-sky-view.md#L253-L258; see [[sunlit-visibility]]).

## How well it is placed

Precession (IAU 1976), mean sidereal time and annual aberration; planets from Simon et al. 1994 (docs/ar-sky-view.md#L260-L265). Against Skyfield with DE421: stars 25″, planets 2′ or better, rising and setting a minute; a satellite within 0.01° of SGP4 (docs/ar-sky-view.md#L267-L274). Nutation, UT1 less UTC, the stars' own motions and refraction are left out, and said to be (docs/ar-sky-view.md#L276-L282). All of it is far under a phone's compass error, which is why *Line up on it* matters more than another decimal.

## Where the code and the data are

`src/lib/ar/atlas.ts` (the controller) and `src/lib/sky/` are one lazy chunk, `atlas`, asked for as the view opens; without it the view is the one it was (docs/ar-sky-view.md#L284-L287; see [[lazy-chunks-and-entry-budget]]). The tables are baked by `scripts/bake/bake-sky-atlas.py` and are CC BY-SA 4.0 as a whole (README.md#L175, docs/data-provenance.md#L68-L79; see [[data-provenance]]).

## What is checked

`npm run ar-sky` (`verify-ar-sky.js`, 84 checks, the rebuilt page only) drives taps, search, time, layers, night, zoom, the satellites with CelesTrak answered by a stand-in, lining up with the compass seven degrees out, and eight screen sizes (docs/running-and-checks.md#L133-L136). No suite asks CelesTrak itself, and none has a real phone's sensors.

## Related

- [[ar-sky-view]], [[ar-radar]], [[ar-snap]] — the view it is drawn in.
- [[celestrak]], [[data-provenance]], [[forget-data]]
