---
type: source
title: "README — Moon pages, data provenance, embedding, observer, optics, radio, freshness and running it"
authors: ["SattrackSlop project"]
raw: "docs/moon-pages.md#L5-L370, docs/data-provenance.md#L1-L86, docs/exports-links-and-embeds.md#L39-L207, docs/observer-and-naked-eye.md#L5-L298, docs/doppler-and-radio.md#L1-L400, docs/staying-current.md#L1-L287, docs/running-and-checks.md#L1-L276"
snapshot: "34a23be (2026-12-07)"
ingested: 2026-11-24
created: 2026-11-24
updated: 2026-12-28
tags: [moon, data, radio, orbital-mechanics, earth-console, verification]
entities: [earth-moon-page, lunar-track-console, knacksat-2, celestrak, verification-harness, legacy-earth-console]
concepts: [libration-points, data-provenance, forget-data, embed, observer-value, eclipse-shadow-cone, sunlit-visibility, doppler-and-transmitters, satellite-aliases, live-element-refresh, decayed-objects, assignment-snapshot-tle-embedded, regression-gate]
---

# README — Moon pages, data provenance, embedding, observer, optics, radio, freshness and running it

The final stretch of the project `README.md` (docs/moon-pages.md#L5 to the end of the file, docs/running-and-checks.md#L276), a child of [[sattrackslop-readme]]. It covers the Moon pages kept from the old project (the Earth–Moon page now as the record of a page folded into the [[mission-planner]], and the lunar track console), where every embedded dataset comes from, the two export formats, the embed for another page, the editable observer, the difference between radio and naked-eye visibility, Doppler and transmitter frequencies, the live element-set refresh and its handling of re-entered objects, and finally how to build, serve and test the project. The [[forget-data]] page also draws on README.md#L102-L121 and docs/globe-and-page.md#L557-L599, outside this range, because the button it describes is only cross-referenced here.

## The Earth–Moon system page (`docs/moon-pages.md` L5–L141)

`public/moon.html` is now a stub that sends the reader to `mission.html#lagrange`: the page was folded into the [[mission-planner]] (ledger row L70), its ephemeris kept in `verification/reference/lunar.js` and its scene gone, and the section is the page's record as written while it stood (docs/moon-pages.md#L7-L12). It was a geocentric view of the Moon's orbit with the five Earth–Moon libration points moving with it (docs/moon-pages.md#L14-L15). The Moon's position is a truncated ELP-2000/82B series, checked against JPL Horizons over 731 daily samples with a worst angular error of 9.5″ (docs/moon-pages.md#L21-L31). L1–L3 are solved as roots of the circular restricted three-body quintic and L4/L5 placed in the instantaneous orbit plane; μ is taken from GM rather than masses (docs/moon-pages.md#L38-L78). The section also records three scene defects found during verification, three factual corrections (Queqiao-2's orbit, the Earth–Moon instability timescale, L4/L5 stability), and two computed claims about the orbit's shape (docs/moon-pages.md#L80-L133). See [[earth-moon-page]] and [[libration-points]].

## The lunar track console (`docs/moon-pages.md` L143–L370)

`public/moon-track.html` is the old Earth console's layout pointed at the Moon, not rebuilt with the Earth console (docs/moon-pages.md#L145-L148). It grades five spacecraft as *tracked*, *published* or *schematic* (docs/moon-pages.md#L152-L156), explains why there are no lunar TLEs (docs/moon-pages.md#L167-L179), and replaces a single element set with daily osculating anchors baked from Horizons, with measured error growth per craft (docs/moon-pages.md#L181-L210). It documents a 69.184 s TDB/UTC bake bug, the fit-versus-prediction boundary in each Horizons record, the 13-term libration series in the Moon's rotation model, a 3D body-fixed globe, engineering readouts in the lunar-equator frame, and the ME/PA frame question (docs/moon-pages.md#L212-L370). See [[lunar-track-console]].

## Data provenance (`docs/data-provenance.md` L1–L86)

The embedded catalogue is 2,158 satellites in 319 KB, from SatNOGS DB (1,437) and CelesTrak groups (721), validated and de-duplicated, with epochs 2026-07-14 → 2026-09-14 (docs/data-provenance.md#L5-L27). It also names the sources of the satellite-type table, the WMM2025 magnetic model, the NASA imagery for the realistic surface, and states that planner orbits are never added to the catalogue (docs/data-provenance.md#L33-L86). See [[data-provenance]].

## Taking the answer away (`docs/exports-links-and-embeds.md` L39–L122)

Two export formats are built in the browser and handed over as a Blob: a full-precision **CSV** of the pass table and an **iCalendar** file with one `VEVENT` per pass and a 10-minute alarm (docs/exports-links-and-embeds.md#L41-L50). A single selected pass can be written to its own calendar file, sharing the full file's `UID` scheme, and on a coarse-pointer device is offered to the share sheet before falling back to a download (docs/exports-links-and-embeds.md#L52-L75). Passes clipped by the window edge are flagged in both formats (`aos_clipped`, `los_clipped`, `X-GT-CLIPPED`) (docs/exports-links-and-embeds.md#L77-L83). Eight provenance columns close every CSV row so an export can be reproduced (docs/exports-links-and-embeds.md#L85-L98) — see [[data-provenance]]. Re-parsing the files found two bugs invisible on screen: a doubled `Z` in timestamps and line folding by characters instead of 75 octets (docs/exports-links-and-embeds.md#L104-L113); `verify-export.js` now parses both formats back, including a site name containing a comma and quotes (docs/exports-links-and-embeds.md#L115-L122).

## Embedding a view in another page (`docs/exports-links-and-embeds.md` L124–L207)

An embed (ledger row L102) is the console's link opened in a page that is only the picture: `embed.html`, the console's own stores, globe and map filling an `<iframe>`, without the bar, the answer panel, the transport or the report (docs/exports-links-and-embeds.md#L126-L129). The **Embed** button in the header, beside the spacecraft's name and star, opens a builder that starts from the view on screen and lets the author choose the picture, what is shown with it (name, clock, key, the look from the observer) and what the reader may change, each on its own (the view, the layers, globe or map, full screen, zoom, the last two ticked when the builder opens), the layers, trail, camera, surface and colouring, the observer (the one on screen, the page's own, or another place found by its name or typed in as a latitude and a longitude, docs/exports-links-and-embeds.md#L136-L137; never a position the device gave), the theme, the clock's speed and the frame's size, with a live preview and the escaped `<iframe>` code to copy (docs/exports-links-and-embeds.md#L129-L143). The address adds words of its own to the console's link, `ui=`, `theme=`, `speed=` and `place=`/`zone=`, and for the close-up's model `point=`, `face=`, `turn=` and `spin=` (how it flies and how fast it turns, which the builder sets when the reader has no card to set it with), each written only when it differs from what the embed opens with (docs/exports-links-and-embeds.md#L145-L153). The page is a build of its own, run after the planner's, which addresses the console's pictures, fonts and data at `/assets/` instead of writing them again and stubs the Doppler store, so it never fetches the transmitter table (docs/exports-links-and-embeds.md#L155-L162). It keeps nothing: an in-memory `localStorage`, installed before any store starts, keeps it from reading what the reader saved or writing over it (docs/exports-links-and-embeds.md#L164-L169). Without controls the wheel scrolls the host page, and a pinch, a held Ctrl or the zoom buttons zoom the globe (docs/exports-links-and-embeds.md#L171-L176). `vercel.json` lets any page frame it (docs/exports-links-and-embeds.md#L185-L187); the checks are listed at docs/exports-links-and-embeds.md#L189-L207. See [[embed]].

## The observer is a value now (`docs/observer-and-naked-eye.md` L5–L101)

The observing site, formerly fixed at Bangkok, is editable, persisted and has four entry routes: place search, Maidenhead grid square, device location and raw coordinates (docs/observer-and-naked-eye.md#L7-L72). The timezone is resolved per instant, and the regression baseline still pins Bangkok (docs/observer-and-naked-eye.md#L22-L24, #L76-L87). See [[observer-value]].

## Radio visibility is not naked-eye visibility (`docs/observer-and-naked-eye.md` L103–L298)

All pass figures in the README are radio visibility above a 5° mask (docs/observer-and-naked-eye.md#L105). Naked-eye visibility adds lighting conditions and a magnitude estimate, with four verdicts (docs/observer-and-naked-eye.md#L108-L202); see [[sunlit-visibility]]. Earth's shadow is modelled as a cone with umbra and penumbra (docs/observer-and-naked-eye.md#L204-L220); see [[eclipse-shadow-cone]]. A NaN at the sub-solar point was found and clamped (docs/observer-and-naked-eye.md#L222-L232), one duplicated solar-position copy is kept on purpose (docs/observer-and-naked-eye.md#L234-L242), and a rail block reports sunlight state, range rate, speed and sub-satellite grid square at the clock's instant (docs/observer-and-naked-eye.md#L244-L298).

## Doppler, and where the frequency comes from (`docs/doppler-and-radio.md` L1–L400)

Range rate is taken in the body-fixed frame with the transport term included, and checked against a numerical derivative whose noise floor is explained by Julian-date quantisation (docs/doppler-and-radio.md#L5-L38). Frequencies come from SatNOGS DB's transmitter table under CC BY-SA 4.0 (docs/doppler-and-radio.md#L40-L88); the same database supplies the picker's alternative names (docs/doppler-and-radio.md#L90-L133). A live "tune" line gives receive and transmit frequencies to the hertz (docs/doppler-and-radio.md#L240-L289). See [[doppler-and-transmitters]] and [[satellite-aliases]].

## Staying current (`docs/staying-current.md` L1–L96)

On load, on each change of spacecraft and every three hours, the page fetches the current element set for the one object on screen, from an optional cache API (which asks Space-Track's OMM first when it has an account), then CelesTrak's OMM, then CelesTrak's lines, then a mirror, then the embedded snapshot (docs/staying-current.md#L9-L19). See [[live-element-refresh]].

## OMM first, and Space-Track; the reader's own set (`docs/staying-current.md` L98–L162)

Ledger row L97. An OMM is the same set written one field a value, epoch to the microsecond, room for six-digit numbers (docs/staying-current.md#L98-L104). The cache API asks Space-Track with its own account (one shared login, a 30-minute wait after a failed one, 20 requests a minute and 250 an hour), never the page; then CelesTrak's OMM before its lines; `shared/omm.ts` reads either spelling and writes the lines from it; SGP4 starts from the OMM with `json2satrec`; the embedded catalogue and the gate stay on the lines; 100000–339999 travel as Alpha-5 (docs/staying-current.md#L106-L138). Under the picker, one field takes a pasted TLE, a pasted OMM or a number to look up: a catalogue object's set is replaced for the visit, anything else joins *Added this visit*; nothing pasted is saved, and the live check confirms it against a source in three hours (docs/staying-current.md#L140-L162). See [[live-element-refresh]].

## When the object is no longer there (`docs/staying-current.md` L164–L287)

SGP4 either refuses a re-entered object (error 6, or error 1 for STARLINK-2342) or propagates it to impossible altitudes; the page now handles both, marks *decayed now* rows in the picker, and has three special refresh answers (docs/staying-current.md#L166-L261). The section ends with a long list of what `verify-catalogue.js` types into the picker (docs/staying-current.md#L265-L287). See [[decayed-objects]].

## Running it (`docs/running-and-checks.md` L1–L276)

The Moon pages open from disk; the Earth console is a Svelte 5 + TypeScript app bundled by Vite 8 and must be served (docs/running-and-checks.md#L5-L14). A fresh clone needs `npm ci` and `npx playwright install chromium`, on Node `^20.19.0 || >=22.12.0`, with every dependency pinned exactly (docs/running-and-checks.md#L20-L28). `npm run dev`, `build`, `preview` and `serve` start the dev server, production build, preview and cache API (docs/running-and-checks.md#L30-L41). `?tle=embedded` gives the assignment snapshot from which the README's figures are computed (docs/running-and-checks.md#L43-L45; see [[assignment-snapshot-tle-embedded]]). `test:fast` and `test:all` run the checks through `verification/run.js`, which stops early only when the numbers move (docs/running-and-checks.md#L47-L66). The section lists every suite and what it checks (docs/running-and-checks.md#L79-L187), how to run a suite against the old page at the `legacy-earth-console` tag (docs/running-and-checks.md#L195-L208; see [[legacy-earth-console]]), the offline network profile the suites use (docs/running-and-checks.md#L210-L219), and that the lunar checks are kept out of `test:all` because they depend on JPL Horizons (docs/running-and-checks.md#L240-L248). No CI runs on the repository (docs/running-and-checks.md#L264-L271). The harness itself is described in [[verification-harness]]; the bit-identical comparison in [[regression-gate]].

## Where this fits

- [[earth-moon-page]] — the geocentric Earth–Moon view.
- [[lunar-track-console]] — the lunar ground-track console.
- [[libration-points]] — L1–L5 as the Moon page computes them.
- [[data-provenance]] — where the catalogue and other embedded data come from, and the CSV's provenance columns.
- [[forget-data]] — what the page stores and the button that removes it.
- [[embed]] — the `<iframe>` view of one spacecraft for another page, and its builder.
- [[observer-value]] — the editable observing site.
- [[sunlit-visibility]] — naked-eye verdicts and the magnitude estimate.
- [[eclipse-shadow-cone]] — the umbra/penumbra shadow model.
- [[doppler-and-transmitters]] — range rate, Doppler and the transmitter table.
- [[satellite-aliases]] — the picker's other names from SatNOGS DB.
- [[live-element-refresh]] — keeping the element set current.
- [[decayed-objects]] — handling objects that have re-entered.
- [[verification-harness]], [[regression-gate]], [[assignment-snapshot-tle-embedded]] — how the figures are checked.
- [[knacksat-2]], [[celestrak]], [[sgp4-propagation]], [[tle-two-line-element-set]], [[pass-prediction]] — the Earth-side objects and methods these sections build on.
