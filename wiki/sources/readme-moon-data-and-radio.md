---
type: source
title: "README — Moon pages, data provenance, embedding, observer, optics, radio, freshness and running it"
authors: ["SattrackSlop project"]
raw: "README.md#L4081-L5915"
snapshot: "34a23be (2026-12-07)"
ingested: 2026-11-24
created: 2026-11-24
updated: 2026-12-19
tags: [moon, data, radio, orbital-mechanics, earth-console, verification]
entities: [earth-moon-page, lunar-track-console, knacksat-2, celestrak, verification-harness, legacy-earth-console]
concepts: [libration-points, data-provenance, forget-data, embed, observer-value, eclipse-shadow-cone, sunlit-visibility, doppler-and-transmitters, satellite-aliases, live-element-refresh, decayed-objects, assignment-snapshot-tle-embedded, regression-gate]
---

# README — Moon pages, data provenance, embedding, observer, optics, radio, freshness and running it

The final stretch of the project `README.md` (L3978 to the end of the file, L5564), a child of [[sattrackslop-readme]]. It covers the Moon pages kept from the old project (the Earth–Moon page now as the record of a page folded into the [[mission-planner]], and the lunar track console), where every embedded dataset comes from, the two export formats, the embed for another page, the editable observer, the difference between radio and naked-eye visibility, Doppler and transmitter frequencies, the live element-set refresh and its handling of re-entered objects, and finally how to build, serve and test the project. The [[forget-data]] page also draws on README.md#L104-L122 and #L1191-L1228, outside this range, because the button it describes is only cross-referenced here.

## The Earth–Moon system page (L4081–L4217)

`public/moon.html` is now a stub that sends the reader to `mission.html#lagrange`: the page was folded into the [[mission-planner]] (ledger row L70), its ephemeris kept in `verification/reference/lunar.js` and its scene gone, and the section is the page's record as written while it stood (README.md#L4083-L4088). It was a geocentric view of the Moon's orbit with the five Earth–Moon libration points moving with it (README.md#L4090-L4091). The Moon's position is a truncated ELP-2000/82B series, checked against JPL Horizons over 731 daily samples with a worst angular error of 9.5″ (README.md#L4097-L4107). L1–L3 are solved as roots of the circular restricted three-body quintic and L4/L5 placed in the instantaneous orbit plane; μ is taken from GM rather than masses (README.md#L4114-L4154). The section also records three scene defects found during verification, three factual corrections (Queqiao-2's orbit, the Earth–Moon instability timescale, L4/L5 stability), and two computed claims about the orbit's shape (README.md#L4156-L4209). See [[earth-moon-page]] and [[libration-points]].

## The lunar track console (L4219–L4446)

`public/moon-track.html` is the old Earth console's layout pointed at the Moon, not rebuilt with the Earth console (README.md#L4221-L4224). It grades five spacecraft as *tracked*, *published* or *schematic* (README.md#L4228-L4232), explains why there are no lunar TLEs (README.md#L4243-L4255), and replaces a single element set with daily osculating anchors baked from Horizons, with measured error growth per craft (README.md#L4257-L4286). It documents a 69.184 s TDB/UTC bake bug, the fit-versus-prediction boundary in each Horizons record, the 13-term libration series in the Moon's rotation model, a 3D body-fixed globe, engineering readouts in the lunar-equator frame, and the ME/PA frame question (README.md#L4288-L4446). See [[lunar-track-console]].

## Data provenance (L4448–L4518)

The embedded catalogue is 2,158 satellites in 319 KB, from SatNOGS DB (1,437) and CelesTrak groups (721), validated and de-duplicated, with epochs 2026-07-14 → 2026-09-14 (README.md#L4450-L4472). It also names the sources of the satellite-type table, the WMM2025 magnetic model, the NASA imagery for the realistic surface, and states that planner orbits are never added to the catalogue (README.md#L4478-L4518). See [[data-provenance]].

## Taking the answer away (L4520–L4603)

Two export formats are built in the browser and handed over as a Blob: a full-precision **CSV** of the pass table and an **iCalendar** file with one `VEVENT` per pass and a 10-minute alarm (README.md#L4522-L4531). A single selected pass can be written to its own calendar file, sharing the full file's `UID` scheme, and on a coarse-pointer device is offered to the share sheet before falling back to a download (README.md#L4533-L4556). Passes clipped by the window edge are flagged in both formats (`aos_clipped`, `los_clipped`, `X-GT-CLIPPED`) (README.md#L4558-L4564). Eight provenance columns close every CSV row so an export can be reproduced (README.md#L4566-L4579) — see [[data-provenance]]. Re-parsing the files found two bugs invisible on screen: a doubled `Z` in timestamps and line folding by characters instead of 75 octets (README.md#L4585-L4594); `verify-export.js` now parses both formats back, including a site name containing a comma and quotes (README.md#L4596-L4603).

## Embedding a view in another page (L4605–L4688)

An embed (ledger row L102) is the console's link opened in a page that is only the picture: `embed.html`, the console's own stores, globe and map filling an `<iframe>`, without the bar, the answer panel, the transport or the report (README.md#L4607-L4610). The **Embed** button in the header, beside the spacecraft's name and star, opens a builder that starts from the view on screen and lets the author choose the picture, what is shown with it (name, clock, key, the look from the observer) and what the reader may change, each on its own (the view, the layers, globe or map, full screen, zoom, the last two ticked when the builder opens), the layers, trail, camera, surface and colouring, the observer (the one on screen, the page's own, or another place found by its name or typed in as a latitude and a longitude, README.md#L4617-L4618; never a position the device gave), the theme, the clock's speed and the frame's size, with a live preview and the escaped `<iframe>` code to copy (README.md#L4610-L4624). The address adds words of its own to the console's link, `ui=`, `theme=`, `speed=` and `place=`/`zone=`, and for the close-up's model `point=`, `face=`, `turn=` and `spin=` (how it flies and how fast it turns, which the builder sets when the reader has no card to set it with), each written only when it differs from what the embed opens with (README.md#L4626-L4634). The page is a build of its own, run after the planner's, which addresses the console's pictures, fonts and data at `/assets/` instead of writing them again and stubs the Doppler store, so it never fetches the transmitter table (README.md#L4636-L4643). It keeps nothing: an in-memory `localStorage`, installed before any store starts, keeps it from reading what the reader saved or writing over it (README.md#L4645-L4650). Without controls the wheel scrolls the host page, and a pinch, a held Ctrl or the zoom buttons zoom the globe (README.md#L4652-L4657). `vercel.json` lets any page frame it (README.md#L4666-L4668); the checks are listed at README.md#L4670-L4688. See [[embed]].

## The observer is a value now (L4690–L4786)

The observing site, formerly fixed at Bangkok, is editable, persisted and has four entry routes: place search, Maidenhead grid square, device location and raw coordinates (README.md#L4692-L4757). The timezone is resolved per instant, and the regression baseline still pins Bangkok (README.md#L4707-L4709, L4761-L4772). See [[observer-value]].

## Radio visibility is not naked-eye visibility (L4788–L4983)

All pass figures in the README are radio visibility above a 5° mask (README.md#L4790). Naked-eye visibility adds lighting conditions and a magnitude estimate, with four verdicts (README.md#L4793-L4887); see [[sunlit-visibility]]. Earth's shadow is modelled as a cone with umbra and penumbra (README.md#L4889-L4905); see [[eclipse-shadow-cone]]. A NaN at the sub-solar point was found and clamped (README.md#L4907-L4917), one duplicated solar-position copy is kept on purpose (README.md#L4919-L4927), and a rail block reports sunlight state, range rate, speed and sub-satellite grid square at the clock's instant (README.md#L4929-L4983).

## Doppler, and where the frequency comes from (L4985–L5382)

Range rate is taken in the body-fixed frame with the transport term included, and checked against a numerical derivative whose noise floor is explained by Julian-date quantisation (README.md#L4987-L5020). Frequencies come from SatNOGS DB's transmitter table under CC BY-SA 4.0 (README.md#L5022-L5070); the same database supplies the picker's alternative names (README.md#L5072-L5115). A live "tune" line gives receive and transmit frequencies to the hertz (README.md#L5222-L5271). See [[doppler-and-transmitters]] and [[satellite-aliases]].

## Staying current (L5384–L5477)

On load, on each change of spacecraft and every three hours, the page fetches the current element set for the one object on screen, from an optional cache API (which asks Space-Track's OMM first when it has an account), then CelesTrak's OMM, then CelesTrak's lines, then a mirror, then the embedded snapshot (README.md#L5390-L5400). See [[live-element-refresh]].

## OMM first, and Space-Track; the reader's own set (L5479–L5543)

Ledger row L97. An OMM is the same set written one field a value, epoch to the microsecond, room for six-digit numbers (README.md#L5479-L5485). The cache API asks Space-Track with its own account (one shared login, a 30-minute wait after a failed one, 20 requests a minute and 250 an hour), never the page; then CelesTrak's OMM before its lines; `shared/omm.ts` reads either spelling and writes the lines from it; SGP4 starts from the OMM with `json2satrec`; the embedded catalogue and the gate stay on the lines; 100000–339999 travel as Alpha-5 (README.md#L5487-L5519). Under the picker, one field takes a pasted TLE, a pasted OMM or a number to look up: a catalogue object's set is replaced for the visit, anything else joins *Added this visit*; nothing pasted is saved, and the live check confirms it against a source in three hours (README.md#L5521-L5543). See [[live-element-refresh]].

## When the object is no longer there (L5545–L5668)

SGP4 either refuses a re-entered object (error 6, or error 1 for STARLINK-2342) or propagates it to impossible altitudes; the page now handles both, marks *decayed now* rows in the picker, and has three special refresh answers (README.md#L5547-L5642). The section ends with a long list of what `verify-catalogue.js` types into the picker (README.md#L5646-L5668). See [[decayed-objects]].

## Running it (L5670–L5915)

The Moon pages open from disk; the Earth console is a Svelte 5 + TypeScript app bundled by Vite 8 and must be served (README.md#L5672-L5681). A fresh clone needs `npm ci` and `npx playwright install chromium`, on Node `^20.19.0 || >=22.12.0`, with every dependency pinned exactly (README.md#L5687-L5695). `npm run dev`, `build`, `preview` and `serve` start the dev server, production build, preview and cache API (README.md#L5697-L5708). `?tle=embedded` gives the assignment snapshot from which the README's figures are computed (README.md#L5710-L5712; see [[assignment-snapshot-tle-embedded]]). `test:fast` and `test:all` run the checks through `verification/run.js`, which stops early only when the numbers move (README.md#L5714-L5733). The section lists every suite and what it checks (README.md#L5746-L5838), how to run a suite against the old page at the `legacy-earth-console` tag (README.md#L5846-L5859; see [[legacy-earth-console]]), the offline network profile the suites use (README.md#L5861-L5870), and that the lunar checks are kept out of `test:all` because they depend on JPL Horizons (README.md#L5891-L5899). No CI runs on the repository (README.md#L5901-L5908). The harness itself is described in [[verification-harness]]; the bit-identical comparison in [[regression-gate]].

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
