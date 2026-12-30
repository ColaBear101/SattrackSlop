---
type: concept
title: "Satellite aliases (other names)"
tags: [data, radio, earth-console]
sources: [readme-moon-data-and-radio]
created: 2026-11-24
updated: 2026-12-23
---

# Satellite aliases (other names)

**Satellite aliases** are the alternative names by which the Earth console's spacecraft picker can find an object. The catalogue names each object as its element-set source does, which is often not the name radio amateurs use (docs/doppler-and-radio.md#L92-L93). `data/aliases.json` supplies those other names, from SatNOGS DB.

## Contents

The file holds other names for 494 of the 2,158 spacecraft, 712 names in all: the SatNOGS name and its alternative names, where a search of the catalogue's own name would not find them (docs/doppler-and-radio.md#L93-L95). Examples given: AO-7 for OSCAR 7, SO-50 for SAUDISAT 1C, FO-29 for JAS 2, PO-101 for DIWATA 2B, QO-100 for ES'HAIL 2, RS-44 and DOSAAF-85 for BREEZE-KM R/B, call signs such as DP0BEE, and names for launch objects the catalogue still calls OBJECT G or OBJECT AY (docs/doppler-and-radio.md#L95-L98). The picker matches a search against them after its own rows (docs/doppler-and-radio.md#L98-L99).

## How it was baked

It was baked on 16 October 2026 (13:16 UTC) from SatNOGS DB's anonymous satellite endpoint, which returned all 2,839 records in one unpaginated request; `verification/tools/fetch-aliases.js` names the repository in its User-Agent and would follow pagination one page at a time (docs/doppler-and-radio.md#L101-L104).

Filtering rules (docs/doppler-and-radio.md#L104-L115):

- catalogue objects only, matched by NORAD number;
- names split at commas and semicolons;
- both sides stripped to letters, marks and digits, as the search strips them;
- dropped: the catalogue number itself, a name already inside the catalogue name (ISS for ISS (ZARYA)), a spelling of one already kept, non-names (designators, dates, *Object A*, *Unknown Satellite*: 399), names over 30 characters (32), and names that are another catalogue object's name.

The last rule handles disagreements: SatNOGS gives CBERS-4A to 44879, which the catalogue calls OBJECT A, while the catalogue's CBERS 4A is 44883; and GRUS-1D to 47935, the catalogue's GRUS-1E (docs/doppler-and-radio.md#L112-L115).

## Size and loading

The file is 14,021 bytes (6.0 KB gzipped), keyed by NORAD number without leading zeros (docs/doppler-and-radio.md#L115-L117). It is a file of the page's own (a chunk until L65), fetched the first time something is typed into the picker — not at boot, not when the list opens — with its 0.5 KB search code fetched in the same round trip (docs/doppler-and-radio.md#L117-L121); see [[lazy-chunks-and-entry-budget]]. The page asks SatNOGS nothing at runtime: the names are a file of the page's own (docs/doppler-and-radio.md#L122-L123).

## Licence

As an adaptation of SatNOGS DB data it is under CC BY-SA 4.0 and credited in the footer alongside the transmitters and element sets (docs/doppler-and-radio.md#L125-L127); see [[data-provenance]]. Re-baking: `node verification/tools/fetch-aliases.js`, with `--save <file>` to keep the answer and `--from <file>` to re-bake without a request (docs/doppler-and-radio.md#L129-L133).

## Checks

`verify-catalogue.js` types alias queries into the picker on a page of their own: it checks the table and its code are not fetched at boot or on opening the list, are fetched once each on the first query, and that early Enter presses wait or do nothing correctly (docs/staying-current.md#L269-L276). It checks that `rs44` (and `rs-44`, `RS 44`, `RS-44`) lists BREEZE-KM R/B with *matches RS-44* in its option, `ao7` lists OSCAR 7 before FUNCUBE 1, `so50` picks SAUDISAT 1C, and nothing is asked of any SatNOGS host or stored (docs/staying-current.md#L276-L281). See [[verification-harness]].

## Related

- [[doppler-and-transmitters]] — the transmitter table from the same database.
- [[page-navigation-and-accessibility]] — the picker's keyboard behaviour.
- [[readme-moon-data-and-radio]]
