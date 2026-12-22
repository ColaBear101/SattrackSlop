---
type: source
title: "README — Moon pages, data provenance, embedding, observer, optics, radio, freshness and running it"
authors: ["SattrackSlop project"]
raw: "README.md#L4045-L5879"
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

## The Earth–Moon system page (L4045–L4181)

`public/moon.html` is now a stub that sends the reader to `mission.html#lagrange`: the page was folded into the [[mission-planner]] (ledger row L70), its ephemeris kept in `verification/reference/lunar.js` and its scene gone, and the section is the page's record as written while it stood (README.md#L4047-L4052). It was a geocentric view of the Moon's orbit with the five Earth–Moon libration points moving with it (README.md#L4054-L4055). The Moon's position is a truncated ELP-2000/82B series, checked against JPL Horizons over 731 daily samples with a worst angular error of 9.5″ (README.md#L4061-L4071). L1–L3 are solved as roots of the circular restricted three-body quintic and L4/L5 placed in the instantaneous orbit plane; μ is taken from GM rather than masses (README.md#L4078-L4118). The section also records three scene defects found during verification, three factual corrections (Queqiao-2's orbit, the Earth–Moon instability timescale, L4/L5 stability), and two computed claims about the orbit's shape (README.md#L4120-L4173). See [[earth-moon-page]] and [[libration-points]].

## The lunar track console (L4183–L4410)

`public/moon-track.html` is the old Earth console's layout pointed at the Moon, not rebuilt with the Earth console (README.md#L4185-L4188). It grades five spacecraft as *tracked*, *published* or *schematic* (README.md#L4192-L4196), explains why there are no lunar TLEs (README.md#L4207-L4219), and replaces a single element set with daily osculating anchors baked from Horizons, with measured error growth per craft (README.md#L4221-L4250). It documents a 69.184 s TDB/UTC bake bug, the fit-versus-prediction boundary in each Horizons record, the 13-term libration series in the Moon's rotation model, a 3D body-fixed globe, engineering readouts in the lunar-equator frame, and the ME/PA frame question (README.md#L4252-L4410). See [[lunar-track-console]].

## Data provenance (L4412–L4482)

The embedded catalogue is 2,158 satellites in 319 KB, from SatNOGS DB (1,437) and CelesTrak groups (721), validated and de-duplicated, with epochs 2026-07-14 → 2026-09-14 (README.md#L4414-L4436). It also names the sources of the satellite-type table, the WMM2025 magnetic model, the NASA imagery for the realistic surface, and states that planner orbits are never added to the catalogue (README.md#L4442-L4482). See [[data-provenance]].

## Taking the answer away (L4484–L4567)

Two export formats are built in the browser and handed over as a Blob: a full-precision **CSV** of the pass table and an **iCalendar** file with one `VEVENT` per pass and a 10-minute alarm (README.md#L4486-L4495). A single selected pass can be written to its own calendar file, sharing the full file's `UID` scheme, and on a coarse-pointer device is offered to the share sheet before falling back to a download (README.md#L4497-L4520). Passes clipped by the window edge are flagged in both formats (`aos_clipped`, `los_clipped`, `X-GT-CLIPPED`) (README.md#L4522-L4528). Eight provenance columns close every CSV row so an export can be reproduced (README.md#L4530-L4543) — see [[data-provenance]]. Re-parsing the files found two bugs invisible on screen: a doubled `Z` in timestamps and line folding by characters instead of 75 octets (README.md#L4549-L4558); `verify-export.js` now parses both formats back, including a site name containing a comma and quotes (README.md#L4560-L4567).

## Embedding a view in another page (L4569–L4652)

An embed (ledger row L102) is the console's link opened in a page that is only the picture: `embed.html`, the console's own stores, globe and map filling an `<iframe>`, without the bar, the answer panel, the transport or the report (README.md#L4571-L4574). The **Embed** button in the header, beside the spacecraft's name and star, opens a builder that starts from the view on screen and lets the author choose the picture, what is shown with it (name, clock, key, the look from the observer) and what the reader may change, each on its own (the view, the layers, globe or map, full screen, zoom, the last two ticked when the builder opens), the layers, trail, camera, surface and colouring, the observer (the one on screen, the page's own, or another place found by its name or typed in as a latitude and a longitude, README.md#L4581-L4582; never a position the device gave), the theme, the clock's speed and the frame's size, with a live preview and the escaped `<iframe>` code to copy (README.md#L4574-L4588). The address adds words of its own to the console's link, `ui=`, `theme=`, `speed=` and `place=`/`zone=`, and for the close-up's model `point=`, `face=`, `turn=` and `spin=` (how it flies and how fast it turns, which the builder sets when the reader has no card to set it with), each written only when it differs from what the embed opens with (README.md#L4590-L4598). The page is a build of its own, run after the planner's, which addresses the console's pictures, fonts and data at `/assets/` instead of writing them again and stubs the Doppler store, so it never fetches the transmitter table (README.md#L4600-L4607). It keeps nothing: an in-memory `localStorage`, installed before any store starts, keeps it from reading what the reader saved or writing over it (README.md#L4609-L4614). Without controls the wheel scrolls the host page, and a pinch, a held Ctrl or the zoom buttons zoom the globe (README.md#L4616-L4621). `vercel.json` lets any page frame it (README.md#L4630-L4632); the checks are listed at README.md#L4634-L4652. See [[embed]].

## The observer is a value now (L4654–L4750)

The observing site, formerly fixed at Bangkok, is editable, persisted and has four entry routes: place search, Maidenhead grid square, device location and raw coordinates (README.md#L4656-L4721). The timezone is resolved per instant, and the regression baseline still pins Bangkok (README.md#L4671-L4673, L4725-L4736). See [[observer-value]].

## Radio visibility is not naked-eye visibility (L4752–L4947)

All pass figures in the README are radio visibility above a 5° mask (README.md#L4754). Naked-eye visibility adds lighting conditions and a magnitude estimate, with four verdicts (README.md#L4757-L4851); see [[sunlit-visibility]]. Earth's shadow is modelled as a cone with umbra and penumbra (README.md#L4853-L4869); see [[eclipse-shadow-cone]]. A NaN at the sub-solar point was found and clamped (README.md#L4871-L4881), one duplicated solar-position copy is kept on purpose (README.md#L4883-L4891), and a rail block reports sunlight state, range rate, speed and sub-satellite grid square at the clock's instant (README.md#L4893-L4947).

## Doppler, and where the frequency comes from (L4949–L5235)

Range rate is taken in the body-fixed frame with the transport term included, and checked against a numerical derivative whose noise floor is explained by Julian-date quantisation (README.md#L4951-L4984). Frequencies come from SatNOGS DB's transmitter table under CC BY-SA 4.0 (README.md#L4986-L5034); the same database supplies the picker's alternative names (README.md#L5036-L5079). A live "tune" line gives receive and transmit frequencies to the hertz (README.md#L5186-L5235). See [[doppler-and-transmitters]] and [[satellite-aliases]].

## Staying current (L5348–L5441)

On load, on each change of spacecraft and every three hours, the page fetches the current element set for the one object on screen, from an optional cache API (which asks Space-Track's OMM first when it has an account), then CelesTrak's OMM, then CelesTrak's lines, then a mirror, then the embedded snapshot (README.md#L5354-L5364). See [[live-element-refresh]].

## OMM first, and Space-Track; the reader's own set (L5443–L5507)

Ledger row L97. An OMM is the same set written one field a value, epoch to the microsecond, room for six-digit numbers (README.md#L5443-L5449). The cache API asks Space-Track with its own account (one shared login, a 30-minute wait after a failed one, 20 requests a minute and 250 an hour), never the page; then CelesTrak's OMM before its lines; `shared/omm.ts` reads either spelling and writes the lines from it; SGP4 starts from the OMM with `json2satrec`; the embedded catalogue and the gate stay on the lines; 100000–339999 travel as Alpha-5 (README.md#L5451-L5483). Under the picker, one field takes a pasted TLE, a pasted OMM or a number to look up: a catalogue object's set is replaced for the visit, anything else joins *Added this visit*; nothing pasted is saved, and the live check confirms it against a source in three hours (README.md#L5485-L5507). See [[live-element-refresh]].

## When the object is no longer there (L5509–L5632)

SGP4 either refuses a re-entered object (error 6, or error 1 for STARLINK-2342) or propagates it to impossible altitudes; the page now handles both, marks *decayed now* rows in the picker, and has three special refresh answers (README.md#L5511-L5606). The section ends with a long list of what `verify-catalogue.js` types into the picker (README.md#L5610-L5632). See [[decayed-objects]].

## Running it (L5634–L5879)

The Moon pages open from disk; the Earth console is a Svelte 5 + TypeScript app bundled by Vite 8 and must be served (README.md#L5636-L5645). A fresh clone needs `npm ci` and `npx playwright install chromium`, on Node `^20.19.0 || >=22.12.0`, with every dependency pinned exactly (README.md#L5651-L5659). `npm run dev`, `build`, `preview` and `serve` start the dev server, production build, preview and cache API (README.md#L5661-L5672). `?tle=embedded` gives the assignment snapshot from which the README's figures are computed (README.md#L5674-L5676; see [[assignment-snapshot-tle-embedded]]). `test:fast` and `test:all` run the checks through `verification/run.js`, which stops early only when the numbers move (README.md#L5678-L5697). The section lists every suite and what it checks (README.md#L5710-L5802), how to run a suite against the old page at the `legacy-earth-console` tag (README.md#L5810-L5823; see [[legacy-earth-console]]), the offline network profile the suites use (README.md#L5825-L5834), and that the lunar checks are kept out of `test:all` because they depend on JPL Horizons (README.md#L5855-L5863). No CI runs on the repository (README.md#L5865-L5872). The harness itself is described in [[verification-harness]]; the bit-identical comparison in [[regression-gate]].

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
