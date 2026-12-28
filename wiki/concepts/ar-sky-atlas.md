---
type: concept
title: "AR sky atlas"
tags: [ar, earth-console, data, verification]
sources: [readme-ar-and-architecture]
created: 2026-12-28
updated: 2026-12-28
---

# AR sky atlas

The **AR sky atlas** (ledger rows L115–L117, CHANGES-FROM-LEGACY.md#L168-L170) is what the [[ar-sky-view]] draws besides the spacecraft, and what a reader does with it: named stars, constellations, planets, the Moon, the Milky Way, deep-sky objects, meteor showers and every bright satellite overhead, each of which can be tapped, looked up and followed (README.md#L1562-L1571). It is drawn over the camera's picture at night and on the drawn sky whenever that is dark; over the live camera by day it adds nothing until the reader asks for it (*By day too*), and the radar view has none of it (README.md#L1564-L1571, #L1592-L1600).

## What a reader does

- **Tap** — the nearest thing within 30 px answers, a bright one counting as nearer; between them all, the constellation the point is in, by Roman's borders. A finger that moves over 8 px or stays over 0.6 s is a drag (README.md#L1573-L1580).
- **Find** — by name, letter, number or common name ("north star", "iss"); with nothing typed, what is up, the showers running and the night's visible passes (README.md#L1582-L1590).
- **Time, Layers, Night, Camera** — the page's one clock; seven things to take off and one to add; a red glass over the whole screen; the drawn sky in the picture's place. The layers and the red screen are kept in `gt.arsky` (README.md#L1592-L1600).
- **Zoom in** — up to 3,000 times, on the drawn sky only; on a phone the view is held on the thing meanwhile, and a pinch changes the zoom and never the camera's lens setting (README.md#L1602-L1610).
- **Line up on it** (L117) — the real Moon, Sun, planet or star held on the cross, and the sky turned by what the compass was out: the same hand turn as *Align*'s (README.md#L1612-L1618).

## The satellites (L116)

One request to [[celestrak]] for its *visual* group, about 150 objects, the first time the sky is dark or *Find* is opened; kept three hours in `gt.arsats`, not repeated for ten minutes after a refusal, and never made under [[assignment-snapshot-tle-embedded]] (README.md#L1620-L1632). They are run by the console's own SGP4, shadow cone and brightness estimate. The passes listed are the stretches at least 10° up, sunlit, of magnitude 6 or brighter, with the Sun 6° down (README.md#L1634-L1639; see [[sunlit-visibility]]).

## How well it is placed

Precession (IAU 1976), mean sidereal time and annual aberration; planets from Simon et al. 1994 (README.md#L1641-L1646). Against Skyfield with DE421: stars 25″, planets 2′ or better, rising and setting a minute; a satellite within 0.01° of SGP4 (README.md#L1648-L1655). Nutation, UT1 less UTC, the stars' own motions and refraction are left out, and said to be (README.md#L1657-L1663). All of it is far under a phone's compass error, which is why *Line up on it* matters more than another decimal.

## Where the code and the data are

`src/lib/ar/atlas.ts` (the controller) and `src/lib/sky/` are one lazy chunk, `atlas`, asked for as the view opens; without it the view is the one it was (README.md#L1665-L1668; see [[lazy-chunks-and-entry-budget]]). The tables are baked by `scripts/bake-sky-atlas.py` and are CC BY-SA 4.0 as a whole (README.md#L151, #L4698-L4709; see [[data-provenance]]).

## What is checked

`npm run ar-sky` (`verify-ar-sky.js`, 84 checks, the rebuilt page only) drives taps, search, time, layers, night, zoom, the satellites with CelesTrak answered by a stand-in, lining up with the compass seven degrees out, and eight screen sizes (README.md#L5998-L6001). No suite asks CelesTrak itself, and none has a real phone's sensors.

## Related

- [[ar-sky-view]], [[ar-radar]], [[ar-snap]] — the view it is drawn in.
- [[celestrak]], [[data-provenance]], [[forget-data]]
