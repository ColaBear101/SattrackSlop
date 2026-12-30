---
type: concept
title: "Catalogue colouring"
tags: [globe, earth-console, data]
sources: [readme-globe-and-views]
created: 2026-11-24
updated: 2026-12-07
---

# Catalogue colouring

Catalogue colouring is the choice, under *Layers → Catalogue* on the [[globe-scene]], of how the dots of the other catalogued objects are coloured. There are four choices (ledger row L76 of the [[change-ledger]]): *One colour*, the default and the old page's look, and three classifications — *By orbit*, *By type* and *By purpose* (docs/globe-and-page.md#L138-L139). The figures below are for the page's catalogue of 2,158 objects (docs/globe-and-page.md#L148).

## One colour (default)

Every dot in the track's cyan, dimmed, exactly as the [[legacy-earth-console]] drew it (docs/globe-and-page.md#L139-L140). Choosing it puts every dot back to the old page's value; `verify-catcolour` holds that "to the bit", and the ab3d gate, which never chooses a colouring, sees none of the feature (docs/globe-and-page.md#L166-L168; see [[regression-gate]]).

## The three classifications

When a class colouring is chosen, each dot takes its class's colour, the key's "Other satellites" row ("Rest of the catalogue" until ledger row L94; shown only while the Catalogue switch is on since L95) becomes one row per class in the colour its dots rest in, and the hover name is followed by the class, "so no dot is known by its colour alone" (docs/globe-and-page.md#L140-L142).

### By orbit

Read from each object's own elements; the **first rule that fits** wins (docs/globe-and-page.md#L144-L148):

| Class | Rule as stated | Count |
|---|---|---|
| HEO | eccentricity 0.25 or more | 17 |
| GEO | period within 1.5 % of a sidereal day and inclination under 15° | 547 |
| IGSO | as GEO but inclined more | 23 |
| LEO | apogee under 2,000 km | 367 |
| SSO | a low orbit whose plane J2 turns with the mean Sun (0.9856° a day, ±0.1°) | 1,183 |
| MEO | higher, with a shorter period than GEO's | 18 |
| beyond GEO | a longer period than GEO's | 3 |

Counts: docs/globe-and-page.md#L148-L149. The counts sum to the 2,158. The README phrases LEO and SSO as one rule ("LEO, an apogee under 2,000 km, or SSO, a low orbit whose plane…"), so SSO is a subset of the low orbits split out (docs/globe-and-page.md#L146-L147).

### By type

SATCAT's object type: 2,132 payloads, 6 rocket bodies, 6 pieces of debris and one unknown; the 13 objects SatNOGS numbers itself, which SATCAT has no record of, are counted as unknown too (docs/globe-and-page.md#L150-L151).

### By purpose

What [[celestrak]]'s element-set lists say: communications, navigation, Earth observation and weather, science, crewed stations, military, amateur and education (docs/globe-and-page.md#L152-L154). CelesTrak files objects by list rather than by purpose, so an object on several lists takes the first in a fixed order, which the note under the choice gives (docs/globe-and-page.md#L154-L155). Half the catalogue, 1,091 objects, is on no list — mostly working, and launched since 2020 — and is shown as "other or unknown" in a dark grey the classes stand out against (docs/globe-and-page.md#L155-L157).

## Implementation and data

- Choosing a colouring fetches a lazy chunk of its own, `catcolour` (`src/components/stage/catcolour.ts` with `src/lib/catalogue/classify.ts`); By type and By purpose also fetch CelesTrak's table, `satcat` (docs/globe-and-page.md#L159-L161; see [[lazy-chunks-and-entry-budget]], [[data-provenance]]).
- Each class keeps the old dims (docs/globe-and-page.md#L161).
- Colours are chosen so the resting dots are well apart in OKLab to normal sight and under simulated protanopia and deuteranopia; `tests/lib/classify.test.ts` holds the figures (docs/globe-and-page.md#L161-L163).
- The old cyan is kept for the classes most dots fall in (SSO, payloads, Earth observation), so a colouring changes as few dots as it can (docs/globe-and-page.md#L163-L165).
- The selected spacecraft's dot stays orange (docs/globe-and-page.md#L165).
- The choice is remembered in `gt.catcolour`, written only when a colouring is chosen and removed again by One colour (docs/globe-and-page.md#L165-L166). It is one of the keys [[forget-data]] clears (docs/globe-and-page.md#L569-L572).

## On the flat map

The map draws the same dots in the same colouring since ledger row L86, each in its class's key swatch (`CatTint.css`, the `seenAs` colour), asking the colours' chunk itself so the colours are there with no globe; the map's key gains the classes' rows while the dots are drawn (CHANGES-FROM-LEGACY.md#L141).

## Related

- [[globe-scene]] — the key and the catalogue layer.
- [[tle-two-line-element-set]] — the elements the By orbit rules read.
