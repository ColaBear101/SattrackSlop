---
type: entity
kind: spacecraft
title: "KNACKSAT-2"
tags: [earth-console, orbital-mechanics]
sources: [readme-overview-and-assignment]
created: 2026-11-24
updated: 2026-12-28
---

# KNACKSAT-2

KNACKSAT-2 is a Thai CubeSat, NORAD 67683, international designator 1998-067XZ (docs/assignment.md#L14). It is the Earth console's default spacecraft and the worked example for the whole of the README's assignment section: every figure in parts (a)–(c) is computed for it (docs/assignment.md#L8-L10, #L22).

## Orbit

The README reads its origin from the designator: `1998-067` is the ISS, so KNACKSAT-2 was deployed from the station and shares its orbit — 51.63° inclination at roughly 360 km, not sun-synchronous (docs/assignment.md#L14-L16).

The assignment element set, epoch 2026-09-12 07:29:09.993 UTC (docs/assignment.md#L26-L32):

```
KNACKSAT-2
1 67683U 98067XZ  26255.31192122  .00056149  00000-0  48789-3 0  9995
2 67683  51.6258 213.5681 0007959 152.6345 207.5073 15.68476422 33916
```

Key figures from that set, window opening at epoch:

| Quantity | Value | Line |
|---|---|---|
| Semi-major axis (SGP4 Brouwer mean) | 6741.908 km | docs/assignment.md#L100 |
| Naive Kepler-third-law a | 6741.396 km (−512 m) | docs/assignment.md#L116, #L127 |
| Eccentricity, inclination, RAAN, ω, M | 0.0007959, 51.6258°, 213.5681°, 152.6345°, 207.5073° | docs/assignment.md#L101-L105 |
| Osculating a, e, ω at epoch | 6747.93 km, 0.0012452, 83.03° | docs/assignment.md#L136 |
| Nodal period | 91.75 min | docs/assignment.md#L143 |
| Altitude over one revolution | 358.0–383.8 km | docs/assignment.md#L144 |
| Ground-track latitude band | ±51.8° geodetic | docs/assignment.md#L180 |
| Visible from Bangkok above 5° | 899.7 s over 2 passes (peaks 45.1° and 40.0°) | docs/assignment.md#L206-L211 |

The README calls its 51.63° inclination a best case for the Kozai/Brouwer difference, which nearly vanishes at 54.7° (docs/assignment.md#L130-L131) — see [[brouwer-vs-kozai-mean-motion]]. Its drag term `ndot = .00056149` is three orders of magnitude larger than a sun-synchronous imager's, so its element sets go stale fast (docs/assignment.md#L169-L170) — see [[tle-two-line-element-set]].

## Outside the brief

The assignment asks for a satellite from [[celestrak]]'s Earth Resources group, and KNACKSAT-2 is not in it: `verification/fixtures/resource.txt`, a copy of that group's 167 element sets, has no entry for it, and it entered the project's catalogue from SatNOGS rather than a CelesTrak group (docs/assignment.md#L18-L21; see [[data-provenance]]). The README says the figures are correct for KNACKSAT-2 but are not an answer from the named group (docs/assignment.md#L21-L22). The old page said so above the answer, in a note headed "Outside the brief"; the rebuilt page no longer does, leaving it to the README and to the glossary entry "Earth Resources group, the brief" (docs/assignment.md#L22-L24).

## On the page

- Default spacecraft (docs/assignment.md#L22); found in the picker by `knack` or `knacksat 2` (docs/assignment.md#L50, #L54).
- One of two spacecraft with a built-in 3D model in the close-up camera, the other being the ISS (README.md#L22) — see [[close-up-camera]].
- Its passes and total can be reproduced exactly with [[assignment-snapshot-tle-embedded]] and the observer reset to Bangkok (docs/assignment.md#L40-L46).
- The 1 s brute-force check counts 899 s in 2 runs against the page's 899.7 s (docs/assignment.md#L345-L346) — see [[independent-reference-checks]].
- The README has a later section on KNACKSAT-2 under orbital decay (docs/orbital-decay.md#L321), outside this page's source range; see [[orbital-decay-forecast]].

## Remaining life

From the decay section, on the record to 13 September 2026 (docs/orbital-decay.md#L321-L334): mean altitude 362.9 km, decay rate −0.289 km/day, fitted density trend −0.32 %/day, fixed-atmosphere estimate 2027-02-11, and **2027-05-02 with the solar trend** (2027-04-16 before the fit was mended, ledger row L111). One step of the trend's search moves a date that far out by five weeks (docs/orbital-decay.md#L333-L334). By 27 December 2026 the record had it at 288.0 km, falling 0.97 km a day, and the two models put it down on **19 and 21 January 2027** (docs/orbital-decay.md#L338-L342). See [[orbital-decay-forecast]] and [[readme-decay-and-planner]].

The README's independent SGP4 B* run reaches 120 km on 2027-06-09 (docs/orbital-decay.md#L334-L336). Until L111 the README called that "within a day of the trend model's figure" beside a trend figure of 2027-04-16, an open question of this page's; it now gives the date alone, and says that all three were late.

## Related

- [[pass-prediction]], [[ground-track]], [[sgp4-propagation]]
- [[readme-overview-and-assignment]]
