---
type: concept
title: "Decayed objects"
tags: [data, decay, orbital-mechanics, earth-console]
sources: [readme-moon-data-and-radio]
created: 2026-11-24
updated: 2026-12-07
---

# Decayed objects

**Decayed objects** are catalogue entries that have re-entered since the embedded snapshot was taken. The catalogue is a snapshot, and SGP4 meets such an object in one of two ways — refusing it or propagating it anyway — neither of which the page originally handled (docs/staying-current.md#L166-L167). The README's *When the object is no longer there* section describes how the Earth console now handles both, a third failure mode from SGP4's own arithmetic, and a *decayed now* mark in the picker. See [[sgp4-propagation]].

## SGP4 refuses it

Once drag puts the orbit inside the Earth, SGP4 returns error 6 ("decayed") for every instant (docs/staying-current.md#L169-L170). By late September 2026 that was fourteen entries, including COSMOS 2558, ODIN and DUCHIFAT 1, plus STARLINK-2342, which SGP4 refuses with error 1 from 11 August, two days after its epoch (docs/staying-current.md#L170-L174).

Picking one used to throw after the picker had moved, leaving the rest of the page on the previous spacecraft (docs/staying-current.md#L174-L176). Now the new analysis is computed before anything changes; if it fails, picker, window and span revert and a note gives SGP4's reason, e.g. "ODIN not loaded: SGP4 cannot propagate it anywhere in this window (error 6: decayed)" (docs/staying-current.md#L176-L179). Windows SGP4 cannot fill are refused the same way, playback stops at the edge, and a decayed default spacecraft falls back to the next in the preference list (docs/staying-current.md#L179-L181). The propagator now keeps SGP4's error code in `track.lastError`, leaving the success path untouched (docs/staying-current.md#L181-L184).

## SGP4 propagates it anyway

Short of error 6, SGP4 keeps producing positions at 40 km and 20 km, and the page quoted passes, naked-eye verdicts and Doppler for them; ICEYE-X34, re-entered 14 September, showed a mean altitude of 42.7 km (docs/staying-current.md#L185-L187). The analysis now records the lowest propagated altitude over the window's samples and a densely sampled first revolution, and whether error 6 occurred (docs/staying-current.md#L187-L189). Below the ~120 km entry interface, or at any error 6, the answer block says so and neither export writes the passes (docs/staying-current.md#L189-L191). The first revolution matters because CLUSTER II-FM8's 53 h period lets a 24 h window hold only apogee arcs of an object whose perigee is underground (docs/staying-current.md#L192-L193).

## SGP4's own arithmetic

In SGP4's near-earth theory (periods under 225 minutes), only the drag terms change the mean orbit's size and shape, and with positive B* they shrink it after epoch; run far enough, eccentricity falls through SGP4's floor (error 1 or 4) or the semi-major-axis polynomial passes zero and the orbit grows to thousands of kilometres (docs/staying-current.md#L211-L216). So, for a near-earth set read without complaint, with positive B*, after its epoch, an error 1–4 or a position more than 1 % over the set's own apogee radius is called a decay; short-period terms put sets in this catalogue at most 0.16 % over apogee before drag runs out (docs/staying-current.md#L216-L219). STARLINK-2342 is the first kind; DUCHIFAT 1 the second, placed at 2,690 km on 28 October and 19,464 km on 1 November (docs/staying-current.md#L219-L222). Before epoch, with B* ≤ 0, or in deep space, an error 1–4 is not called a decay (docs/staying-current.md#L222-L224). See [[orbital-decay-forecast]] for the separate forecast feature.

## The *decayed now* mark

A picker row whose set SGP4 has down at the clock's instant when the list opens reads *decayed now*, with an explanatory line under the list (docs/staying-current.md#L195-L200). It is one SGP4 sample per entry at that instant, through `src/lib/catalogue/decayed.ts`, on the set a pick would analyse (docs/staying-current.md#L200-L203). The instant is the page clock's, so moving the window moves the marks (docs/staying-current.md#L203-L205). The mark removes nothing: all 2,158 stay pickable (docs/staying-current.md#L205-L208). At 2026-09-14 00:00 UTC it marks fourteen entries; at 00:00 UTC on 16 October, twenty-four (docs/staying-current.md#L208-L209).

The mark is not the analysis's test, which samples the whole window, so an unmarked row can still be refused; on 1 November `compute()` loads DUCHIFAT 1 with no re-entry note at a mean height of 22,562 km, which the mark contradicts (docs/staying-current.md#L226-L232). The 2,158 propagations take a few tens of milliseconds, run as a lazy chunk in idle time on first opening the list, and are recomputed when a live set changes or the clock moves more than an hour; nothing is marked under `?tle=embedded` (docs/staying-current.md#L232-L239). See [[lazy-chunks-and-entry-budget]] and [[assignment-snapshot-tle-embedded]].

## Refresh answers and the catalogue

The [[live-element-refresh]] refuses a newer set SGP4 cannot propagate (the TLE mirror serves one for ICEYE-X34), and treats CelesTrak's "No GP data found" as a withdrawal; the mirror had turned CLUSTER II-FM8, re-entered 1 September, into "Confirmed current" (docs/staying-current.md#L244-L255). Decayed objects stay in the embedded catalogue until the next rebuild, because removing them by hand would change the count the [[regression-gate]] compares (docs/staying-current.md#L263-L264).

## Checks

`verify-catalogue.js` drives both SGP4 cases through the picker, window and span buttons, transport and exports in a fixed window, and checks every *decayed now* row against a pinned satellite.js run apart from the page; `axe.js` and `verify-layout.js` inspect the marked rows (docs/staying-current.md#L239-L242, #L265-L267). The default-spacecraft fallback is not tested, since it would need a doctored catalogue (docs/staying-current.md#L287). See [[verification-harness]].

## Related

- [[data-provenance]]
- [[decay-comparison]]
- [[readme-moon-data-and-radio]]
