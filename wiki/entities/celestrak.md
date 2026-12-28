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

CelesTrak (celestrak.org) is the external service the Earth console asks for current element sets and for element-set histories, when the project's own optional cache API is absent (README.md#L94, L110-L111). It is also where the original assignment starts: the brief asks for a satellite from CelesTrak's Earth Resources group (README.md#L401).

## What the console asks it for

| Request | Endpoint named in the README | When | Line |
|---|---|---|---|
| Current element set for the spacecraft on screen | `gp.php`, with `tle.ivanstanojevic.me` as fallback | when a spacecraft is put on screen and every three hours while it stays; an answer reused for three hours, a failure retried after five minutes | README.md#L110, L156-L161 |
| An object's element-set history | `graph-orbit-data.php` | only when a remaining-life estimate is asked for | README.md#L111, L165-L168 |

In both cases the page asks its own cache API first (`/api/tle/<n>`, `/api/history/<n>`) if one answers as itself, and goes to CelesTrak only otherwise; without the API the page asks CelesTrak itself, "as it always did" (README.md#L94, L177-L191). The README's lib layout notes the element-set code asks CelesTrak and its mirror "as the old page asked them" (README.md#L257-L259). See [[live-element-refresh]].

It is never asked for an orbit the user designed, and never under `?tle=embedded` (README.md#L110, L183-L184) — see [[assignment-snapshot-tle-embedded]].

## Privacy

The README notes that CelesTrak and the other external services see the user's IP address and what is asked for (README.md#L106).

## CelesTrak data inside the project

- `data/` holds "what CelesTrak says each of its objects is" (README.md#L131); the *By type* and *By purpose* catalogue colourings fetch that CelesTrak table (`satcat`) as a chunk of the page (README.md#L914-L916) — see [[catalogue-colouring]] and [[data-provenance]].
- `verification/fixtures/resource.txt` is a copy of the Earth Resources group's 167 element sets, used by the [[independent-reference-checks]] (README.md#L413, #L731-L732).
- Not every catalogue object comes from a CelesTrak group: [[knacksat-2]] came from SatNOGS, which is why it is outside the assignment's brief (README.md#L412-L415).

## Related

- [[tle-two-line-element-set]]
- [[orbital-decay-forecast]] — the consumer of the history endpoint.
- [[readme-overview-and-assignment]]
