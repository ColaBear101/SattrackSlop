---
type: source
title: "README — Moon pages, data provenance, observer, optics, radio, freshness and running it"
authors: ["SattrackSlop project"]
raw: "README.md#L3924-L5445"
snapshot: "34a23be (2026-12-07)"
ingested: 2026-11-24
created: 2026-11-24
updated: 2026-12-07
tags: [moon, data, radio, orbital-mechanics, earth-console, verification]
entities: [earth-moon-page, lunar-track-console, knacksat-2, celestrak, verification-harness, legacy-earth-console]
concepts: [libration-points, data-provenance, forget-data, observer-value, eclipse-shadow-cone, sunlit-visibility, doppler-and-transmitters, satellite-aliases, live-element-refresh, decayed-objects, assignment-snapshot-tle-embedded, regression-gate]
---

# README — Moon pages, data provenance, observer, optics, radio, freshness and running it

The final stretch of the project `README.md` (L3866 to the end of the file, L5318), a child of [[sattrackslop-readme]]. It covers the Moon pages kept from the old project (the Earth–Moon page now as the record of a page folded into the [[mission-planner]], and the lunar track console), where every embedded dataset comes from, the two export formats, the editable observer, the difference between radio and naked-eye visibility, Doppler and transmitter frequencies, the live element-set refresh and its handling of re-entered objects, and finally how to build, serve and test the project. The [[forget-data]] page also draws on README.md#L81-L99 and #L1191-L1228, outside this range, because the button it describes is only cross-referenced here.

## The Earth–Moon system page (L3904–L4040)

`public/moon.html` is now a stub that sends the reader to `mission.html#lagrange`: the page was folded into the [[mission-planner]] (ledger row L70), its ephemeris kept in `verification/reference/lunar.js` and its scene gone, and the section is the page's record as written while it stood (README.md#L3926-L3931). It was a geocentric view of the Moon's orbit with the five Earth–Moon libration points moving with it (README.md#L3933-L3934). The Moon's position is a truncated ELP-2000/82B series, checked against JPL Horizons over 731 daily samples with a worst angular error of 9.5″ (README.md#L3940-L3950). L1–L3 are solved as roots of the circular restricted three-body quintic and L4/L5 placed in the instantaneous orbit plane; μ is taken from GM rather than masses (README.md#L3957-L3997). The section also records three scene defects found during verification, three factual corrections (Queqiao-2's orbit, the Earth–Moon instability timescale, L4/L5 stability), and two computed claims about the orbit's shape (README.md#L3999-L4052). See [[earth-moon-page]] and [[libration-points]].

## The lunar track console (L4042–L4269)

`public/moon-track.html` is the old Earth console's layout pointed at the Moon, not rebuilt with the Earth console (README.md#L4064-L4067). It grades five spacecraft as *tracked*, *published* or *schematic* (README.md#L4071-L4075), explains why there are no lunar TLEs (README.md#L4086-L4098), and replaces a single element set with daily osculating anchors baked from Horizons, with measured error growth per craft (README.md#L4100-L4129). It documents a 69.184 s TDB/UTC bake bug, the fit-versus-prediction boundary in each Horizons record, the 13-term libration series in the Moon's rotation model, a 3D body-fixed globe, engineering readouts in the lunar-equator frame, and the ME/PA frame question (README.md#L4131-L4289). See [[lunar-track-console]].

## Data provenance (L4271–L4341)

The embedded catalogue is 2,158 satellites in 319 KB, from SatNOGS DB (1,437) and CelesTrak groups (721), validated and de-duplicated, with epochs 2026-07-14 → 2026-09-14 (README.md#L4293-L4315). It also names the sources of the satellite-type table, the WMM2025 magnetic model, the NASA imagery for the realistic surface, and states that planner orbits are never added to the catalogue (README.md#L4321-L4361). See [[data-provenance]].

## Taking the answer away (L4343–L4426)

Two export formats are built in the browser and handed over as a Blob: a full-precision **CSV** of the pass table and an **iCalendar** file with one `VEVENT` per pass and a 10-minute alarm (README.md#L4365-L4374). A single selected pass can be written to its own calendar file, sharing the full file's `UID` scheme, and on a coarse-pointer device is offered to the share sheet before falling back to a download (README.md#L4376-L4399). Passes clipped by the window edge are flagged in both formats (`aos_clipped`, `los_clipped`, `X-GT-CLIPPED`) (README.md#L4401-L4407). Eight provenance columns close every CSV row so an export can be reproduced (README.md#L4409-L4422) — see [[data-provenance]]. Re-parsing the files found two bugs invisible on screen: a doubled `Z` in timestamps and line folding by characters instead of 75 octets (README.md#L4428-L4437); `verify-export.js` now parses both formats back, including a site name containing a comma and quotes (README.md#L4439-L4446).

## The observer is a value now (L4428–L4524)

The observing site, formerly fixed at Bangkok, is editable, persisted and has four entry routes: place search, Maidenhead grid square, device location and raw coordinates (README.md#L4450-L4515). The timezone is resolved per instant, and the regression baseline still pins Bangkok (README.md#L4465-L4467, L4499-L4510). See [[observer-value]].

## Radio visibility is not naked-eye visibility (L4526–L4721)

All pass figures in the README are radio visibility above a 5° mask (README.md#L4548). Naked-eye visibility adds lighting conditions and a magnitude estimate, with four verdicts (README.md#L4551-L4645); see [[sunlit-visibility]]. Earth's shadow is modelled as a cone with umbra and penumbra (README.md#L4647-L4663); see [[eclipse-shadow-cone]]. A NaN at the sub-solar point was found and clamped (README.md#L4665-L4675), one duplicated solar-position copy is kept on purpose (README.md#L4677-L4685), and a rail block reports sunlight state, range rate, speed and sub-satellite grid square at the clock's instant (README.md#L4687-L4741).

## Doppler, and where the frequency comes from (L4723–L4895)

Range rate is taken in the body-fixed frame with the transport term included, and checked against a numerical derivative whose noise floor is explained by Julian-date quantisation (README.md#L4745-L4778). Frequencies come from SatNOGS DB's transmitter table under CC BY-SA 4.0 (README.md#L4780-L4821); the same database supplies the picker's alternative names (README.md#L4823-L4864). A live "tune" line gives receive and transmit frequencies to the hertz (README.md#L4866-L4915). See [[doppler-and-transmitters]] and [[satellite-aliases]].

## Staying current (L4897–L4990)

On load, on each change of spacecraft and every three hours, the page fetches the current element set for the one object on screen, from an optional cache API (which asks Space-Track's OMM first when it has an account), then CelesTrak's OMM, then CelesTrak's lines, then a mirror, then the embedded snapshot (README.md#L4923-L4933). See [[live-element-refresh]].

## OMM first, and Space-Track; the reader's own set (L4992–L5057)

Ledger row L97. An OMM is the same set written one field a value, epoch to the microsecond, room for six-digit numbers (README.md#L5012-L5018). The cache API asks Space-Track with its own account (one shared login, a 30-minute wait after a failed one, 20 requests a minute and 250 an hour), never the page; then CelesTrak's OMM before its lines; `shared/omm.ts` reads either spelling and writes the lines from it; SGP4 starts from the OMM with `json2satrec`; the embedded catalogue and the gate stay on the lines; 100000–339999 travel as Alpha-5 (README.md#L5020-L5052). Under the picker, one field takes a pasted TLE, a pasted OMM or a number to look up: a catalogue object's set is replaced for the visit, anything else joins *Added this visit*; nothing pasted is saved, and the live check confirms it against a source in three hours (README.md#L5054-L5076). See [[live-element-refresh]].

## When the object is no longer there (L5058–L5181)

SGP4 either refuses a re-entered object (error 6, or error 1 for STARLINK-2342) or propagates it to impossible altitudes; the page now handles both, marks *decayed now* rows in the picker, and has three special refresh answers (README.md#L5080-L5175). The section ends with a long list of what `verify-catalogue.js` types into the picker (README.md#L5179-L5201). See [[decayed-objects]].

## Running it (L5183–L5423)

The Moon pages open from disk; the Earth console is a Svelte 5 + TypeScript app bundled by Vite 8 and must be served (README.md#L5205-L5214). A fresh clone needs `npm ci` and `npx playwright install chromium`, on Node `^20.19.0 || >=22.12.0`, with every dependency pinned exactly (README.md#L5220-L5228). `npm run dev`, `build`, `preview` and `serve` start the dev server, production build, preview and cache API (README.md#L5230-L5240). `?tle=embedded` gives the assignment snapshot from which the README's figures are computed (README.md#L5242-L5244; see [[assignment-snapshot-tle-embedded]]). `test:fast` and `test:all` run the checks through `verification/run.js`, which stops early only when the numbers move (README.md#L5246-L5265). The section lists every suite and what it checks (README.md#L5278-L5368), how to run a suite against the old page at the `legacy-earth-console` tag (README.md#L5376-L5389; see [[legacy-earth-console]]), the offline network profile the suites use (README.md#L5391-L5400), and that the lunar checks are kept out of `test:all` because they depend on JPL Horizons (README.md#L5421-L5429). No CI runs on the repository (README.md#L5431-L5438). The harness itself is described in [[verification-harness]]; the bit-identical comparison in [[regression-gate]].

## Where this fits

- [[earth-moon-page]] — the geocentric Earth–Moon view.
- [[lunar-track-console]] — the lunar ground-track console.
- [[libration-points]] — L1–L5 as the Moon page computes them.
- [[data-provenance]] — where the catalogue and other embedded data come from, and the CSV's provenance columns.
- [[forget-data]] — what the page stores and the button that removes it.
- [[observer-value]] — the editable observing site.
- [[sunlit-visibility]] — naked-eye verdicts and the magnitude estimate.
- [[eclipse-shadow-cone]] — the umbra/penumbra shadow model.
- [[doppler-and-transmitters]] — range rate, Doppler and the transmitter table.
- [[satellite-aliases]] — the picker's other names from SatNOGS DB.
- [[live-element-refresh]] — keeping the element set current.
- [[decayed-objects]] — handling objects that have re-entered.
- [[verification-harness]], [[regression-gate]], [[assignment-snapshot-tle-embedded]] — how the figures are checked.
- [[knacksat-2]], [[celestrak]], [[sgp4-propagation]], [[tle-two-line-element-set]], [[pass-prediction]] — the Earth-side objects and methods these sections build on.
