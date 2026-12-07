---
type: entity
kind: organization
title: "CelesTrak"
tags: [data]
sources: [readme-overview-and-assignment]
created: 2026-11-24
updated: 2026-12-07
---

# CelesTrak

CelesTrak (celestrak.org) is the external service the Earth console asks for current element sets and for element-set histories, when the project's own optional cache API is absent (README.md#L64, L80-L81). It is also where the original assignment starts: the brief asks for a satellite from CelesTrak's Earth Resources group (README.md#L346).

## What the console asks it for

| Request | Endpoint named in the README | When | Line |
|---|---|---|---|
| Current element set for the spacecraft on screen | `gp.php`, with `tle.ivanstanojevic.me` as fallback | when a spacecraft is put on screen and every three hours while it stays; an answer reused for three hours, a failure retried after five minutes | README.md#L80, L149-L153 |
| An object's element-set history | `graph-orbit-data.php` | only when a remaining-life estimate is asked for | README.md#L81, L157-L160 |

In both cases the page asks its own cache API first (`/api/tle/<n>`, `/api/history/<n>`) if one answers as itself, and goes to CelesTrak only otherwise; without the API the page asks CelesTrak itself, "as it always did" (README.md#L64, L147-L160). The README's lib layout notes the element-set code asks CelesTrak and its mirror "as the old page asked them" (README.md#L208-L210). See [[live-element-refresh]].

It is never asked for an orbit the user designed, and never under `?tle=embedded` (README.md#L80, L152-L153) — see [[assignment-snapshot-tle-embedded]].

## Privacy

The README notes that CelesTrak and the other external services see the user's IP address and what is asked for (README.md#L76).

## CelesTrak data inside the project

- `data/` holds "what CelesTrak says each of its objects is" (README.md#L101); the *By type* and *By purpose* catalogue colourings fetch that CelesTrak table (`satcat`) as a chunk of the page (README.md#L855-L857) — see [[catalogue-colouring]] and [[data-provenance]].
- `verification/fixtures/resource.txt` is a copy of the Earth Resources group's 167 element sets, used by the [[independent-reference-checks]] (README.md#L358, L676).
- Not every catalogue object comes from a CelesTrak group: [[knacksat-2]] came from SatNOGS, which is why it is outside the assignment's brief (README.md#L357-L360).

## Related

- [[tle-two-line-element-set]]
- [[orbital-decay-forecast]] — the consumer of the history endpoint.
- [[readme-overview-and-assignment]]
