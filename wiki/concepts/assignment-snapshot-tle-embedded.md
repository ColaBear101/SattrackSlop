---
type: concept
title: "Assignment snapshot (?tle=embedded)"
tags: [earth-console, data, verification]
sources: [readme-overview-and-assignment]
created: 2026-11-24
updated: 2026-12-07
---

# Assignment snapshot (`?tle=embedded`)

The *assignment snapshot* is a mode of the Earth console, opened with the URL parameter `?tle=embedded`, that uses only the element sets shipped with the page, opens each spacecraft's window at its own set's epoch, and makes no element-set requests at all (README.md#L49). It exists so that the README's figures, which are all computed from fixed sets at their epochs, can be reproduced on the live page (docs/assignment.md#L34-L42).

## Why it is needed

Every figure the README quotes is computed from [[knacksat-2]]'s embedded set with the window opening at its epoch, "so the numbers stay checkable" (docs/assignment.md#L34-L35). The live page does neither: it fetches a newer set on load ([[live-element-refresh]]) and opens the window at the reader's clock, so its numbers differ — and the README says they should. The line under the headline total states which window and which set were used, so two readers an hour apart can see why their numbers disagree (docs/assignment.md#L35-L38).

## What the mode does

- Keeps the embedded element sets and asks no source for a newer one (docs/assignment.md#L41-L42) — not [[celestrak]], not its mirror, and not the page's own cache API (docs/overview.md#L44-L45, L110).
- Opens each spacecraft's window at its own epoch (docs/assignment.md#L42).
- Switches the orbit planner off (README.md#L49). A later section adds that none of the planner's five chunks is fetched, nothing is restored or written, the saved store is neither listed nor modified, the picker's count reads 2,158 spacecraft, and the *Plan* pill stays but is marked `aria-disabled` with a link back to the live element sets (docs/orbit-planner.md#L350-L354) — see [[orbit-planner]].
- It is linked from the answer rail's *Source* tab, under the element set's two lines (docs/assignment.md#L40-L41).

## Reproducing the README

The observer must also be Bangkok. A moved site is remembered, so *Reset to Bangkok* in the observer panel is needed first if the site was changed (docs/assignment.md#L43-L44; see [[observer-value]]). KNACKSAT-2 then reads 899.7 s over 2 passes, with the page's line reading "15 min 00 s in view over 24 h from 2026-09-12 14:29 UTC+7 … Element set epoch 2026-09-12 07:29Z, embedded" (docs/assignment.md#L44-L46). That matches the README's part (c) total (docs/assignment.md#L206); see [[pass-prediction]].

## Live page vs. snapshot at a glance

| | Live page (default) | `?tle=embedded` |
|---|---|---|
| Element set | fetched on load, refreshed every 3 h (README.md#L108, L186) | the set shipped with the page (docs/assignment.md#L41) |
| Window start | the reader's clock (docs/assignment.md#L36-L37) | each set's own epoch (docs/assignment.md#L42) |
| Network requests for element sets | cache API, else CelesTrak, else mirror (docs/overview.md#L38-L44) | none, the page's own API included (docs/overview.md#L44-L45) |
| Orbit planner | available | switched off (README.md#L49) |

## How it is checked

`verification/suites/verify-refresh.js` checks the snapshot, with a newer element set on offer that must not be asked for (docs/assignment.md#L47).

## Related

- [[tle-two-line-element-set]]
- [[data-provenance]]
- [[readme-overview-and-assignment]]
