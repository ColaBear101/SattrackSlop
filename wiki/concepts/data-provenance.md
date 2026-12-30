---
type: concept
title: "Data provenance"
tags: [data, earth-console]
sources: [readme-moon-data-and-radio]
created: 2026-11-24
updated: 2026-12-28
---

# Data provenance

**Data provenance** in SattrackSlop is the record of where each embedded dataset came from, when it was fetched, under what licence, and how an exported answer can be traced back to its inputs. The README's *Data provenance* section names the source of the catalogue, the satellite-type table, the magnetic model and the imagery (docs/data-provenance.md#L1-L86); the CSV export carries per-row provenance columns (docs/exports-links-and-embeds.md#L85-L98).

## The embedded catalogue

`data/catalogue.txt` is a file of the page's own, fetched when the page opens, with `data/catalogue.meta.json` recording when and from what it was built; it holds 2,158 satellites in 319 KB (docs/data-provenance.md#L5-L7). Its two sources:

1. **SatNOGS DB** (`db.satnogs.org/api/tle/?format=json`, anonymous): 1,437 satellites, including [[knacksat-2]], whose own `tle_source` SatNOGS records as Space-Track.org. These sets are under CC BY-SA 4.0 and credited in the footer (docs/data-provenance.md#L9-L13).
2. **[[celestrak]] groups** (geo, resource, weather, science, military, stations): 721 satellites, fetched via a GitHub Actions mirror because celestrak.org was timing out from the build machine at the time (docs/data-provenance.md#L14-L17). Starlink and OneWeb groups were left out to avoid swamping the picker, but seven of their spacecraft arrived through the SatNOGS list; removing them is deferred to the next rebuild because it would change the count the [[regression-gate]] compares (docs/data-provenance.md#L17-L23).

Every block was validated before embedding: 69-character lines, matching NORAD IDs across lines 1 and 2, correct mod-10 checksums, and no epoch older than 60 days. 202 duplicates were resolved by keeping the most recent epoch and 211 stale objects dropped; epochs span 2026-07-14 → 2026-09-14 (docs/data-provenance.md#L25-L27). See [[tle-two-line-element-set]].

Space-Track.org requires an account, so it is not queried at build time; SatNOGS is used as its practical republisher (docs/data-provenance.md#L29-L31). At run time the optional cache API may ask Space-Track with an account of its own, for the one object on screen, as an OMM (ledger row L97, CHANGES-FROM-LEGACY.md#L152; docs/staying-current.md#L106-L115); the page never does. See [[live-element-refresh]].

## Other embedded data

- **Object type and purpose** (`data/satcat.json`) is made by `verification/tools/fetch-satcat.js` from CelesTrak's SATCAT and 34 element-set lists as of 2026-11-20: one letter of type and one of purpose per object, 4,479 bytes, plus the sum of the catalogue numbers of the catalogue it was made for, so a table built for a different catalogue is not read (docs/data-provenance.md#L33-L43). It feeds [[catalogue-colouring]].
- **Country borders** (`data/borders-110m.json`, `data/borders-10m.json`; ledger row L114, CHANGES-FROM-LEGACY.md#L169) are made by `verification/tools/fetch-borders.js` from Natural Earth 5.1.2 (public domain), each source file held to its SHA-256. The release is of May 2022, and Natural Earth's stated policy is to draw who controls the ground. The lines it calls international boundaries are kept apart from the ones it calls disputed, indefinite, indeterminate, unrecognized, a line of control or a claim boundary, which the page dashes. Its two files differ on which those are, so the 1:110m lines take their standing from the 1:10m ones they lie along, for each stretch of 50 km or more: 304 settled and 33 dashed at 1:110m, 443 and 66 at 1:10m. The limits of leases and buffer zones and three disputed lines at sea are left out. The 1:10m lines are thinned to within 300 m (docs/data-provenance.md#L43). They feed [[globe-scene]] and [[ground-track]].
- **The magnetic model** is WMM2025 (NOAA NCEI and BGS; epoch 2025.0, degree and order 12, valid to 2030.0, public domain), stored verbatim as `data/WMM.COF` and checked against NOAA's own test values (docs/data-provenance.md#L45-L53). See [[magnetic-declination-wmm]].
- **Realistic-surface maps** are NASA's: Blue Marble Next Generation, Blue Marble clouds, Black Marble 2016, GEBCO_08 topography, Deep Star Maps 2020 and the CGI Moon Kit colour map, each named under the surface's choice (docs/data-provenance.md#L55-L66). See [[realistic-globe]].
- **Transmitters, transponders and alternative names** come from SatNOGS DB; see [[doppler-and-transmitters]] and [[satellite-aliases]].

## What is not in the catalogue

An orbit designed in the [[orbit-planner]] is built in the page and never added to the 2,158: the catalogue count, the gate and the 3D cloud do not see it, nothing is requested for it, and its synthetic element set is numbered `O0001` upward so it cannot be mistaken for a real object (docs/data-provenance.md#L81-L86).

## Licence

SatNOGS DB data is CC BY-SA 4.0. The transmitter table, the transponder table, the 1,437 SatNOGS element sets and the alias table are treated as adaptations under the same licence; the footer credits *SatNOGS DB (element sets, transmitters, alternative names), CC BY-SA 4.0* (docs/doppler-and-radio.md#L56-L69). The share-alike reaches that data, not the project's code, which is MIT (docs/doppler-and-radio.md#L65-L69; the README's *Licences*, README.md#L163-L180).

## Provenance in exports

The CSV export once carried only a date in its filename, so two exports an hour apart could not be reproduced or cited (docs/exports-links-and-embeds.md#L85-L87). Eight columns now close every row, repeated on each so they survive sorting and filtering (docs/exports-links-and-embeds.md#L88-L91):

`tle_epoch_utc`, `tle_line1`, `tle_line2`, `tle_source`, `window_start_utc`, `window_span_h`, `mask_deg`, `site_alt_km`.

`tle_source` reads `embedded` for the built-in snapshot, plus the source that last confirmed it or the source and time of a newer fetched set; when the last check found no current set at CelesTrak, or a newer set SGP4 cannot propagate, that is appended (docs/exports-links-and-embeds.md#L91-L95). `verify-export.js` moves the observer away, re-applies the site from the file's columns, re-propagates the file's two lines over its window and must get the same AOS, LOS and peak elevation (docs/exports-links-and-embeds.md#L96-L98).

On screen, the provenance line under the element set states which set is showing and when it was checked; see [[live-element-refresh]].

## The AR view's sky atlas

The [[ar-sky-atlas]]'s tables (`src/lib/sky/atlas-data.ts`, L115) are CC BY-SA 4.0 as a whole: the HYG database v4.1 for the stars, the IAU's star names, Roman's constellation borders from astropy, OpenNGC, d3-celestial, W. E. Harris's globular clusters and the International Meteor Organization's calendar for 2027 (README.md#L175, docs/data-provenance.md#L68-L79). The notices are served with the page at `/sky-licences.txt`.

## Related

- [[assignment-snapshot-tle-embedded]] — the snapshot mode the README's figures are computed in.
- [[forget-data]] — what the page itself stores in the browser.
- [[readme-moon-data-and-radio]]
