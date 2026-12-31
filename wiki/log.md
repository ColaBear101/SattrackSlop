# Wiki Log

Append-only chronological record of operations on the wiki. Each entry begins with `## [YYYY-MM-DD] <op> | <description>` so it's parseable with `grep "^## \[" log.md | tail -N`.

Operations:
- `ingest` — a source was processed into the wiki.
- `query` — a question was answered against the wiki (typically only logged when the answer was filed back as synthesis).
- `lint` — a health check was run.
- `schema` — the schema was modified.
- `shard` — an index was sharded.

---

## [2026-11-24] schema | Wiki initialised with the llm-wiki skill; schema tailored to SattrackSlop
- Replaced an earlier unstructured draft (6 pages, 2026-11-22: no frontmatter, broken anchor links, an incorrect Kozai explanation). It is retired, not migrated.
- SCHEMA.md: project files are the raw layer, read in place and cited by line; 14-tag taxonomy; "no physics from memory", "numbers quoted not recomputed", re-ingest on change.
- raw/llm-wiki-idea-file.md added as the founding pattern document.
- CLAUDE.md gained a `## Project wiki` stanza pointing future sessions at index.md and SCHEMA.md.

## [2026-11-24] ingest | SattrackSlop README.md (L1-L4106), CHANGES-FROM-LEGACY.md, CLAUDE.md, LLM Wiki idea file
- snapshot: 4ce1719 + uncommitted working-tree edits.
- Sources (9): sattrackslop-readme (parent), readme-overview-and-assignment, readme-globe-and-views, readme-ar-and-architecture, readme-decay-and-planner, readme-moon-data-and-radio, changes-from-legacy, claude-md-project-instructions, llm-wiki-idea-file.
- Entities (8) and concepts (39) created; see index.md.
- Open flags (listed in index.md): KNACKSAT-2 "within a day" date mismatch; ledger row Q vs the 92 KB entry budget; --write-baseline vs --write; "10 milliarcseconds" for a time total; PA–ME 875 m vs 860 m; "about 3,600 lines" label.
- Suggested next pages: pass-exports (CSV/iCalendar), spacecraft-picker-and-watchlist, cache-api-server, verify-visitor, mutation-testing, osculating-vs-mean-elements, maidenhead-grid-locator, saved-orbits-store.

## [2026-11-24] ingest | ledger row L86: the flat map follows the Layers panel and has its own Layers and full screen
- Sources: changes-from-legacy (row L86), readme-globe-and-views (README "More room for the globe"), claude-md-project-instructions (map-chunk, entry figure).
- Updated: ground-track (new section), globe-scene, catalogue-colouring, lazy-chunks-and-entry-budget (map-chunk row, entry 91.74 → 89.31 kB, the import rule as measured), change-ledger (range to L86).

## [2026-11-24] ingest | ledger row L87: the realistic clouds go dark where the night is, and come sharper
- Sources: changes-from-legacy (row L87), readme-globe-and-views (README "The realistic globe", the cloud bullet).
- Updated: realistic-globe (the Clouds bullet: lit to 3.4° past the terminator and fading out past it, so no dark band on the night limb; the 16384 map from NASA's full-resolution halves on a capable desktop), change-ledger (range to L87).

## [2026-11-24] ingest | ledger rows L88-L89: POV hides the orbit's path; the onboard camera
- Sources: changes-from-legacy (rows L88, L89), readme-globe-and-views (README "The view from the spacecraft", "The onboard camera").
- Updated: globe-scene (six positions; the path hidden in POV), close-up-camera (new section: the onboard camera, KNACKSAT-2's 17° lens on its marked side, turning with the craft), change-ledger (range to L89).

## [2026-12-06] ingest | ledger rows V, L21, L26 and L89 revised after a review of the onboard camera
- Sources: changes-from-legacy (rows V, L21, L26, L89), readme-globe-and-views (README "The onboard camera", the captions bullet), claude-md-project-instructions (the `closeup` chunk's trigger, the entry figure, the test surface's switches).
- Updated: close-up-camera (a pinch does nothing either; it flies a reader's kept model; the hold among the stars, kept into the close-up; the view before its aim is in; the entry claim corrected: orbit3d is in the lazy scene chunk, the entry gains the button, its words and the controller's branch, 89.31 → 89.47 kB), readme-globe-and-views (six positions, the path in POV, a section for the onboard camera), lazy-chunks-and-entry-budget (the `closeup` trigger, the entry figure), test-facade (the orbit's path in POV among the old page's switches), changes-from-legacy (Look and interface range to L89, rows L86–L89 themed), index (range to L89).
- Not done: the README line citations across the wiki have drifted with L86–L89 (README sections from L757 on sit 4 to about 40 lines later than cited); this entry's new citations are to the current README.

## [2026-12-07] ingest | the onboard camera's second review, and every README citation re-based
- Sources: changes-from-legacy (rows L21, L26, L89, P and V), readme-globe-and-views (README "The onboard camera", the captions bullet), claude-md-project-instructions (the entry figure).
- Updated: close-up-camera (at an instant SGP4 refuses the free camera stands in with no FOV line; the hold among the stars goes when the model is set any other way, even in another tab, and is taken again from where it is then; the card stops below the globe's controls wherever it reaches under them; the entry figure), readme-globe-and-views (the same three, the onboard section now L1039–L1057, and "More room for the globe" to L820 with the flat map's switches, ledger row L86, which that section had missed), page-navigation-and-accessibility (the captions bullet as it now stands: the camera's caption only, none from 901 to 1124 px with the drawer open, the controls under the clock up to 1024 px and the key's trim there, the card, Onboard among the buttons that name themselves), globe-scene (the Onboard and AR sentences cited, the path in POV cited at README.md#L782-L783), verbatim-ports (the `CHANGED (L88)` and `CHANGED (L89)` rows in orbit3d.ts), change-ledger and changes-from-legacy (cite CHANGES-FROM-LEGACY.md#L137-L138; raw to L138; verify-planner-ui 682 → 698 on the rebuilt page, the full run with group 9b), lazy-chunks-and-entry-budget (the entry re-measured, 89.47 → 89.51 kB, still 2.5 kB under the budget), index (the README ranges; the onboard camera).
- Re-based every README line citation to the current README (13d5ccd plus this branch's working tree), settling the drift the 2026-12-06 entry left. Each wiki line's citations were mapped through `git diff` from the README of the commit that last changed the line: the wiki's own 9a59386 for nearly all, 793b18c for the two L86 lines; realistic-globe's clouds bullet, reworded in 13d5ccd, kept its 9a59386 citation and was mapped from there. 866 `README.md#L` citations moved and 251 were already right; 41 bare follow-on spans (", L3846-L3848") and source-page section ranges moved the same way; the 21 on lines written in this branch, or inside a changed stretch of the README, were read and set by hand. The README source pages' `snapshot:` is now `13d5ccd + uncommitted working-tree edits (2026-12-07)`, the parent's line-range table and size follow, and `updated` is bumped on the 47 pages touched. Checked by the numbers each citation's clause quotes: found at the cited README lines for 42.9 % of 424 citations before, 97.7 % of 427 after, against 97.6 % when the wiki was written; the ten misses are the same ten as then.

## [2026-12-07] ingest | ledger row L90: AR on a desktop, the sky looked round with the mouse
- Sources: changes-from-legacy (row L90), readme-ar-and-architecture (README "The AR view", the paragraph "Under a mouse (L90)").
- Updated: ar-sky-view ("Where it is offered": the desktop's mouse-look sky, its chunk fetched at the press, Radar a phone's), change-ledger and changes-from-legacy (range to L90, the row's theme line), index (range to L90).
- Not done: the README's AR section grew by seven lines at L1245, so wiki citations into README.md after L1244 are now seven lines early.

## [2026-12-07] ingest | ledger row L91: a drawn sky behind the AR view when there is no camera's picture
- Sources: changes-from-legacy (row L91), readme-ar-and-architecture (README "The AR view": the refusal sentence, the new paragraph "The drawn sky (L91)", and Snap's no-camera picture).
- Updated: ar-sky-view (the refusal sentence; new section "The drawn sky"), change-ledger and changes-from-legacy (range to L91, the theme line), index (range to L91).
- Not done: the README grew by about eight more lines at L1294, so wiki citations into README.md after it drift further (see the L90 entry).

## [2026-12-07] ingest | ledger row L92: the drawn sky's Moon, and no mask line in the AR view
- Sources: changes-from-legacy (row L92), readme-ar-and-architecture (README "The AR view": what is drawn, and the drawn sky's Moon), claude-md-project-instructions (the `moon` chunk in the lazy-chunk list).
- Updated: ar-sky-view (the mask no longer drawn; the Moon in the drawn sky), lazy-chunks-and-entry-budget (`moon` a chunk of its own, shared by `realism` and the AR view), change-ledger and changes-from-legacy (range to L92, the theme line), index (range to L92).

## [2026-12-07] ingest | ledger row L93: no mask ring on the radar
- Sources: changes-from-legacy (rows L92, L93), readme-ar-and-architecture (README "The radar": what is on it; "The AR view": what is drawn).
- Updated: ar-radar (the drawn list: no mask ring), ar-sky-view (the radar's ring gone too), change-ledger and changes-from-legacy (range to L93, the theme line), index (range to L93).

## [2026-12-07] ingest | the mission planner merged (ledger rows L69, L70), and every README citation re-based again
- Sources: readme-mission-planner (new: README "The mission planner", L2756–L3865), changes-from-legacy (rows L69, L70), claude-md-project-instructions (the intro, the planner's Layout bullet, Commands), readme-moon-data-and-radio (README "The Earth–Moon system page", now the record of a folded page, and its corrected L1/L2 distances).
- Created: readme-mission-planner (source), mission-planner (entity; four open questions from the sources).
- Updated: earth-moon-page (a stub to `mission.html#lagrange` since L70; `lunar.js` kept in `verification/reference/`), libration-points (L1/L2 now 58,019 and 64,515 km from the Moon, the table having quoted μ from kilogrammes; shown by the planner), sattrackslop-readme (six section pages, 5,318 lines, the header's links), readme-moon-data-and-radio (range L3866–L5318, the Earth–Moon section), changes-from-legacy and change-ledger (L69–L70 present, L62–L65 still elsewhere; the themed table's file lines from L71 on moved by two), claude-md-project-instructions (snapshot 34a23be; the planner's bullet, server route and build commands), layer-dependency-rule, regression-gate, verbatim-ports, lazy-chunks-and-entry-budget, verification-harness (a planner section each), index (ranges, the two new pages, open flags).
- Re-based every README, ledger and CLAUDE.md line citation through the merge. The README citations had been written against 13d5ccd plus the L88–L89 edits, not the L90–L93 AR growth (the drift the L90 and L91 entries left, 21 lines after L1244), so they were mapped from that reconstructed README to 34a23be's through `git diff -U0`, which settles both drifts at once; citations on the six lines the L90–L93 ingests wrote were read and set by hand (three in ar-sky-view moved). 1,222 citations moved, 234 were already right. The quoted-number check (a number in a citation's clause found at its cited lines) reads 279 of 312 before and 347 of 391 after, the misses on the pages that existed before being the same 33 plus one.
- Not done: the near-misses that check finds (a line or two off, or a number written differently, as in libration-points' Hill-radius figure) are older than this ingest and are left as they were.

## [2026-12-07] ingest | ledger row L94: the globe's key in a few words a row
- Sources: changes-from-legacy (row L94), readme-globe-and-views (README "Reading the globe": the key's rows and hint; the catalogue colouring's "Other satellites").
- Updated: globe-scene (the key's short rows and hint, the 5° mask said elsewhere), catalogue-colouring ("Other satellites", "Rest of the catalogue" until L94), change-ledger and changes-from-legacy (range to L94, the theme line, raw to L145), sattrackslop-readme and index (section ranges and size: the README grew by two lines at L774).
- Re-based the README citations after L774 by two lines through `git diff -U0`, the two mission pages included; the quoted-number check reads 347 of 391, as before.

## [2026-12-07] ingest | ledger row L95: the globe's key follows the Layers panel
- Sources: changes-from-legacy (row L95), readme-globe-and-views (README "Reading the globe").
- Updated: globe-scene (each row with its switch; hidden, not removed), catalogue-colouring (the catalogue's row with its switch), change-ledger and changes-from-legacy (range to L95, the theme line, raw to L146), sattrackslop-readme and index (ranges and size: the README grew by two more lines at L776).
- Re-based the README citations after L776 by two lines; the quoted-number check reads 347 of 391, as before.

## [2026-12-07] ingest | ledger row L96: the globe's view in the link
- Sources: changes-from-legacy (row L96), readme-overview-and-assignment (README "Try it": the new example link and the paragraph on `layers=`, `trail=`, `cam=`, `surface=`, `colour=`), claude-md-project-instructions (the entry figure, 90.73 kB).
- Updated: globe-scene (new section "The view in the link"), lazy-chunks-and-entry-budget (the entry 90.01 after the merge and L94, 90.73 with L96, 1.3 KB under the budget), change-ledger and changes-from-legacy (range to L96, the address-bar theme line, raw to L147), sattrackslop-readme and index (every section range and the size: the README grew by seven lines at L48 and L51).
- Re-based every README citation after L47 by seven lines through `git diff -U0`; the quoted-number check reads 347 of 391, as before.

## [2026-12-07] ingest | ledger row L97: element sets as an OMM first, Space-Track through the cache API, the picker's paste
- Sources: changes-from-legacy (row L97), readme-moon-data-and-radio (README "Staying current": the source list, and the new "OMM first, and Space-Track" and "Your own element set, in the picker"), readme-overview-and-assignment (README "Data and privacy": CelesTrak's OMM first, Space-Track by the cache API only), claude-md-project-instructions (the intro's OMM sentence, the ledger range L66-L97, the entry at 91.36 kB, the `direct` and `AddSet` chunks).
- Updated: live-element-refresh (five sources; new sections "OMM first (L97)" and "A set of the reader's own (L97)"; verify-refresh's phase 3b), data-provenance (Space-Track at run time through the cache API), lazy-chunks-and-entry-budget (`direct`, `AddSet`; the entry 91.36, 0.6 KB under), readme-moon-data-and-radio (a section for the two new README parts), change-ledger and changes-from-legacy (range to L97, a theme line, raw to L148), claude-md-project-instructions (the server's OMM order, the row ranges), sattrackslop-readme and index (section ranges and size: 5,399 lines).
- Re-based every README citation through `git diff -U0` of the README before and after (one line at L157, three at L4880, 66 at L4962): 1,276 of 1,580 single citations moved, then 24 continuation ranges (`README.md#L…, L…`) and the section pages' plain `(L…–L…)` headings, which the first pass had not caught. Ledger citations past L147 moved by one.
- Not done: the quoted-number check was not re-run.

## [2026-12-07] ingest | ledger row L99: the realistic sky's Milky Way under a narrow lens; the realistic surface's short note and credit
- Sources: changes-from-legacy (row L99), readme-globe-and-views (README "The realistic globe": the Milky Way's line, L943), the README's sources ("The realistic surface's maps", L4308).
- Updated: realistic-globe (the Milky Way softened and dimmed past 3 CSS pixels a texel; the note's two sentences and the short credit), change-ledger (the table's range reaches L99; L98 is the parallel row that makes Realistic the default surface).
- The README was edited in place, line for line, so no citation moved.
- Not done: CLAUDE.md's "rows L1-L61 and L66-L97" was not moved to L99 (this session may not edit it), so change-ledger's quotation of it stands as quoted.

## [2026-12-07] ingest | ledger row L100: the realistic sky's fainter stars under a narrow lens
- Sources: changes-from-legacy (row L100), readme-globe-and-views (README "The realistic globe": the stars' line, L971), the README's sources ("The realistic surface's maps", L4333).
- Updated: realistic-globe (38,617 HYG v4.4 stars to V 8.0, `stars-faint.bin`, fetched and faded in with L99's softening; the credit adds the HYG database), change-ledger (the table's range reaches L100).
- The README was edited in place, line for line, so no citation moved.

## [2026-12-07] ingest | ledger row L98: the globe opens on Realistic; the plain Blue Marble gone; a note where the device may not afford it
- Sources: changes-from-legacy (row L98, CHANGES-FROM-LEGACY.md#L149, inserted between L97 and the parallel L99), readme-globe-and-views (README "The realistic globe": the section's opening paragraph and the new "Where the device may not afford it (L98)"), readme-overview-and-assignment (README "What you can do" and "Data and privacy": the globe opens on Realistic, which asks nobody for anything at the opening view).
- Updated: realistic-globe (the default and the list; new section on the test and the note), globe-scene (a plain address now leaves out `surface=real`), lazy-chunks-and-entry-budget (`realism` on the first screen, `RealNote`; the entry 91.63 kB; the first screen over both ceilings, left to the owner), changes-from-legacy (L98's theme line; ranges to L151 and L100, taking in the parallel L99 and L100 rows).
- Re-based every README citation after L883 through a line map of the README before and after this row's edits (+5 lines from L884, +26 from L912), the section pages' `(L…–L…)` headings and `raw:` ranges, and index's and sattrackslop-readme's section table (5,425 lines).
- Not done: CLAUDE.md's figures (the entry ~91.4 KB, the first screen's ceiling) were not moved; the ceilings wait on the owner.

## [2026-12-07] update | ledger row L98: the realistic look's maps sized to the view
- Sources: changes-from-legacy (row L98's new *Maps sized to the view* part, CHANGES-FROM-LEGACY.md#L149), readme-globe-and-views (README "The realistic globe": the map-sizes paragraph, now README.md#L949-L956, and the Moon's line).
- Updated: realistic-globe ("Map sizes and slow connections" rewritten: the narrowest rung the view needs, sharper after 400 ms still, never coarser; relief and sea past the 4096; the Moon's 1024 first), lazy-chunks-and-entry-budget (the entry 91.64 kB; the first screen 355.99 kB of JavaScript and 6.07 MB in all, was 17.6 MB).
- Re-based every README citation after L913 by +3 and after L976 by +4 (the map-sizes paragraph grew three lines, the Moon's one), with the section ranges in index and sattrackslop-readme (to L5429).

## [2026-12-08] update | CLAUDE.md brought up to L94-L100; the citations checked
- Sources: claude-md-project-instructions (the ledger's range now "L66-L100"; the entry ~91.6 KB with L98's 91.64; `realism` on the first screen since L98, `scene/afford.ts`, the `RealNote` chunk and `stars-faint.bin`, L100).
- Updated: change-ledger and claude-md-project-instructions (the quoted range, L66-L100), lazy-chunks-and-entry-budget (the bullet's "~91.6 KB").
- The quoted-number check, rebuilt (a number in a README, ledger or CLAUDE.md citation's clause found at its cited lines, now counting all three files), reads 463 of 488 at HEAD and 468 of 493 in the working tree: no citation that held at HEAD misses now, and every one L94-L100 added holds. This settles the L97 entry's "not re-run".
- Still open: verify-visitor's two first-screen ceilings (355.99 kB of JavaScript over 344.3; 6,066 kB in all over 1,390.5), which wait on the owner.
- Fixed with it, from the browser run: Forget kept L96's view in the address (`searchAfterForget` dropped only `site` and `tab`), so verify-catcolour's reload after Forget came back "By purpose" from `colour=purpose`. It now drops `layers`, `trail`, `cam`, `surface` and `colour` too. Updated: forget-data (the second press's address); the README's Forget paragraph and ledger row L96 say it, edited in place, so no citation moved.

## [2026-12-08] ingest | ledger row L101: the realistic look's opening view trimmed
- Sources: changes-from-legacy (row L101, CHANGES-FROM-LEGACY.md#L152), readme-globe-and-views (README "The realistic globe": the map-sizes paragraph and the Milky Way's line, edited in place).
- Updated: realistic-globe (the Milky Way's 2048 first and its 4096 with the relief; the ground's city lights until the view needs more than a 2048 of the night; L99's softening reckoned on the texels each device drew with before), lazy-chunks-and-entry-budget (the first screen 6,066 to 2,733.5 kB, the JavaScript unchanged at 356.1 kB, both ceilings still over), change-ledger and claude-md-project-instructions (the range to L101).
- The README was edited line for line, so no citation moved.
- Still open: verify-visitor's two ceilings, which wait on the owner.

## [2026-12-08] update | verify-visitor's first-screen ceilings re-measured on the trimmed view (L101)
- Sources: changes-from-legacy (row L101, CHANGES-FROM-LEGACY.md#L152: the owner had the ceilings re-measured once the trims were in), claude-md-project-instructions (CLAUDE.md#L16: 356.1 kB of JavaScript since L101, 327.9 with L71-L73, and 2,733.5 kB in all).
- Updated: lazy-chunks-and-entry-budget (the ceilings' bullet and a history row for L101), index (the page's line).
- Closes what the two entries above left open: `verify-visitor.js`'s `MEASURED` is total 356120 and all 2733481 bytes; the entry keeps 89992, the 92 KB budget binding.

## [2026-12-08] update | README states the first screen's weight (L101)
- Sources: readme-globe-and-views (README "The realistic globe": the map-sizes paragraph now gives the first screen's 2,733.5 kB, 356.1 kB of it JavaScript, and verify-visitor's 5 % ceilings over each), README "Running it" (`npm run visitor`'s line names L101).
- Edited line for line, so no citation moved; the quoted-number check reads 468 of 493 as before.

## [2026-12-08] update | main merged in: the code under MIT, the README's Licences section
- Sources: sattrackslop-readme (README "Licences", README.md#L138-L152, from main's 92bdf91), changes-from-legacy (row L49: the repository states the code's licence, MIT, since 2026-11-07).
- Updated: sattrackslop-readme (a Licences bullet; the section map, the front page's span and the line count moved by the section's 14 lines), data-provenance and page-navigation-and-accessibility (the code is MIT, no longer unlicensed).
- Every README citation re-based through the merge (1,302 of 1,371 moved by 14, mapped line for line from the diff); the quoted-number check reads 468 of 493 as before.

## [2026-12-18] update | the close-up's Earth glow from the day side in view, dark in the shadow
- Sources: sattrackslop-readme (README "The close-up", README.md#L1051-L1053: the Earth's light from the day side it can see), changes-from-legacy (row L72, the same words).
- Updated: close-up-camera (the earthshine and the Earth's reflection follow `earthGlow`, so the craft no longer keeps a day-lit glow from below in the Earth's shadow).

## [2026-12-18] ingest | the embed: one spacecraft on the globe or the map in another page (L102)
- Sources: changes-from-legacy (row L102, CHANGES-FROM-LEGACY.md#L153), readme-moon-data-and-radio (README "Embedding a view in another page", README.md#L4471-L4533), sattrackslop-readme (README "Embed it in another page", README.md#L57-L79, and `build:site` in "Run it yourself"), claude-md-project-instructions (the embed's layout bullet, CLAUDE.md#L17; the commands; the entry at 91.85 KB).
- Created: embed (the builder, the four link words, its own build sharing the console's assets, the in-memory storage, the host page's wheel, the deploy's framing, the checks; open questions: no browser suite drives it, no postMessage interface).
- Updated: index (the page; the README's section ranges and the ledger's row range), sattrackslop-readme (an Embedding bullet; the section map, the front page's span and the line count), readme-moon-data-and-radio (a section for the embed; every section heading's range, stale since before this change, set to the README's lines now), claude-md-project-instructions (the embed bullet, the section ranges, the line count, the ledger's range), changes-from-legacy (the row range, a theme row for L102), change-ledger, lazy-chunks-and-entry-budget (the `EmbedBuilder` chunk, the entry, a history row, the embed as a build of its own), layer-dependency-rule (`eapp`), globe-scene (the Embed button), forget-data (an embed stores nothing).
- Citations re-based through the inserted lines (README: +23 after line 56, +87 after line 4447, +88 after line 5234; CLAUDE.md: +1 after line 16), mapped line for line from the diff: 1,399 moved in 60 files, and 21 continuation groups such as "(README.md#L118, L1229-L1266)".

## [2026-12-18] update | the embed's reader choices, each on its own (L102)
- Sources: changes-from-legacy (row L102, CHANGES-FROM-LEGACY.md#L153: `ui=` now `name`, `clock`, `key`, `readouts`, then the reader's `views`, `layers`, `tabs`, `full`, in place of one `controls`), README "Embed it in another page" and "Embedding a view in another page" (README.md#L59-L78, L4479-L4481, L4497, L4518-L4521).
- Updated: embed (the builder's two groups, the address table, the wheel goes with `views`), readme-moon-data-and-radio (the embed section's summary).
- The README was edited line for line, so no citation moved.

## [2026-12-18] update | the embed sets how the close-up's model flies, and its card is a reader's choice (L102)
- Sources: changes-from-legacy (row L102, CHANGES-FROM-LEGACY.md#L153: `point=`, `face=`, `turn=`, `spin=`, `src/embed/flight.ts`, the `card` choice, the builder's copies of `lib/models` and why), README "Embed it in another page" and "Embedding a view in another page" (README.md#L60-L78, L4480-L4482, L4492-L4497, L4516, L4523, L4529-L4531), claude-md-project-instructions (CLAUDE.md#L17).
- Updated: embed (a section on how the model flies; the address table's four rows; the card among the reader's choices; an open question on the card's "As you set it"), readme-moon-data-and-radio (the embed section's summary).
- The README was edited line for line, so no citation moved.

## [2026-12-19] update | Embed moves to the header, the card's description leaves the embed, KNACKSAT-2's logos are a choice (L102)
- Sources: changes-from-legacy (row L102, CHANGES-FROM-LEGACY.md#L153), README "Embed it in another page" and "Embedding a view in another page" (README.md#L59-L66, L4476-L4479, L4497, L4523, L4530), claude-md-project-instructions (CLAUDE.md#L16-L17).
- Updated: embed (the button's place, `logos` among what is shown, the card without `card` not shown and without its description with it, Tiangong's credit in the slim bar), globe-scene, lazy-chunks-and-entry-budget (the builder's opener), readme-moon-data-and-radio and sattrackslop-readme (the button's place).
- On a phone the button is the icon beside Plan (the layout suite's 8 px clearance and the age chip's room ruled out the line of ids); the entry is 91.91 KB of its 92 KB budget.
- The README was edited line for line, so no citation moved.

## [2026-12-19] update | the embed's observer can be any place, found by name or typed in (L102)
- Sources: changes-from-legacy (row L102, CHANGES-FROM-LEGACY.md#L153), readme-moon-data-and-radio (README "Embedding a view in another page", the observer bullet, README.md#L4483-L4484), claude-md-project-instructions (the embed bullet, CLAUDE.md#L17).
- Updated: embed (the Observer field's third choice, *Another place*: Open-Meteo's search copied into `src/lib/embed/place.ts`, since `lib/places` is the entry's, coordinates typed in, the name shown; its test), readme-moon-data-and-radio, claude-md-project-instructions.
- The entry's growth from L102 is 285 bytes, not 281: the builder's new file name, which the entry imports by name, gzips 4 bytes larger; still 91.91 KB of 92.
- The README was edited line for line, so no citation moved.

## [2026-12-19] update | the README and the page's sentences without em dashes or softeners (stop-slop, L103)
- Sources: changes-from-legacy (row L103, CHANGES-FROM-LEGACY.md#L154), the README from line 160 on (edited line for line, 5,533 lines kept, so no citation moved), claude-md-project-instructions (the ledger's range, CLAUDE.md#L3).
- Updated: changes-from-legacy (the range, the themed map, the prose-parity bullet), change-ledger (the range quoted from CLAUDE.md, `golden-rewrites.json`), claude-md-project-instructions (the range), lazy-chunks-and-entry-budget (L103's row: 91.88 kB), index (L1–L103).
- Quotes brought into step with the reworded README and page: brouwer-vs-kozai-mean-motion ("SGP4 does not use", README.md#L526-L527), central-body-seam ("could not port", README.md#L1962), live-element-refresh ("No live source reachable, so the page shows the embedded snapshot.").
- The prose-parity stage now rewrites single sentences of the old page's words before comparing (`verification/gate/golden-rewrites.json`, 22 rewrites), and fails on a rewrite that matches nothing.

## [2026-12-20] update | several spacecraft at once: the ones shown with the one on screen (L104)
- Sources: changes-from-legacy (row L104, CHANGES-FROM-LEGACY.md#L155), readme-globe-and-views (the new README section "Several spacecraft at once", README.md#L917-L946, and the front page's three mentions, edited in place on lines 21, 55 and 78), claude-md-project-instructions (the ledger's range and the lazy-chunk bullet's `also-chunk`, `also3d` and entry figure, edited in place, CLAUDE.md#L3, #L16, #L17).
- Created: spacecraft-shown-together (the dialog, the globe's overlay and its one hook in orbit3d, the map, fresh element sets, `also=`, the embed and its builder, what each choice cost the entry).
- Updated: embed (the builder's *Other spacecraft*, `also=` after `sat=`), lazy-chunks-and-entry-budget (the entry 91,989 bytes, L104's row), change-ledger and changes-from-legacy (the range to L104, the raw range to L155, the themed map), claude-md-project-instructions, readme-globe-and-views (the section), index (the new page; the ledger's range; the README section ranges).
- README citations re-based through the section's 31 inserted lines (before old line 917, every later line +31), in the citation groups, the source pages' `raw:` ranges and plain `(L…–L…)` headings, and the index's README ranges: 2,196 numbers in 44 files. The plain headings of readme-globe-and-views were already behind the README before this (its "The view from the spacecraft (L713–L773)" is at L752); they moved by the same rule and are left as found otherwise. log.md was not re-based.

## [2026-12-20] update | the embed's reader zooms from + and − buttons; the builder starts with full screen and zoom (L105)
- Sources: changes-from-legacy (row L105, CHANGES-FROM-LEGACY.md#L156), readme-moon-data-and-radio and readme-overview-and-assignment (README "Embed it in another page" and "Embedding a view in another page", edited in place on lines 59, 66, 76, 4512, 4528 and 4550, so no citation moved), claude-md-project-instructions (the ledger's range, the entry figure and the embed bullet's `ui=`, edited in place, CLAUDE.md#L3, #L16, #L17).
- Updated: embed (the reader's choices, the `ui=` table, a section *Zoom from buttons*, the builder's start, the checks), lazy-chunks-and-entry-budget (the entry 91,991 bytes, L105's row), change-ledger and changes-from-legacy (the range to L105, the raw range to L156, the themed map), claude-md-project-instructions, readme-moon-data-and-radio, index (L1–L105; the embed's line).
- The buttons turn the globe's own wheel (two notches a press), so `orbit3d.ts` is unchanged and the gate stays BIT-IDENTICAL; the entry's 2 bytes are the builder chunk's new hashed name.

## [2026-12-23] update | uplinks and transponders, the Professor's link, the tables as files (L62–L65) on the main line
- Sources: changes-from-legacy (rows L62–L65, CHANGES-FROM-LEGACY.md#L117-L120), readme-moon-data-and-radio (README "Uplinks and transponders, from the same table", README.md#L5004-L5108, "Working a transponder", README.md#L5160-L5270, and the downlink table as a file, README.md#L4915), claude-md-project-instructions (CLAUDE.md#L3, #L14, #L16).
- Updated: doppler-and-transmitters (a section, *Working a transponder*), satellite-aliases, forget-data (`gt.xpdr`), data-provenance, lazy-chunks-and-entry-budget (`xpdr`, the tables as files, the entry 91,546 bytes), change-ledger, changes-from-legacy (the four rows, the themed map), claude-md-project-instructions, index.
- README and ledger citations re-based through the inserted lines (1,517 numbers in 59 files), with a script that reads the line map from the diff. log.md was not re-based.

## [2026-12-23] update | the embed has a browser suite (`verify-embed.js`)
- Sources: readme-moon-data-and-radio (README "Embedding a view in another page", its checks, README.md#L4584-L4593, and "Running it", README.md#L5722-L5723), claude-md-project-instructions (CLAUDE.md#L17, the embed's bullet, edited in place).
- The suite found two faults, corrected with it: the lighter-surface note over every embed on a slow device, and controls out of a small frame (README.md#L4567-L4572, CHANGES-FROM-LEGACY.md#L157).
- Updated: embed (a section, *In a small frame*; how it is checked; the open question "No browser suite drives `embed.html` yet" answered), verification-harness (the stage).
- README citations re-based through the inserted lines. log.md was not re-based.

## [2026-12-23] update | a free return round the Moon and home (L106)
- Sources: changes-from-legacy (row L106, CHANGES-FROM-LEGACY.md#L161), readme-mission-planner (the new section "Round the Moon and home: a free return", README.md#L3537-L3576; the step in Simple mode, README.md#L2978-L2979; its tests, README.md#L3768), claude-md-project-instructions (CLAUDE.md#L3, #L19).
- Updated: mission-planner (the bullet, the checks' counts, the layout states' open question answered: the state the README does not name is the page as it opens), readme-mission-planner, changes-from-legacy, change-ledger, claude-md-project-instructions, index.
- README and ledger citations re-based through the inserted lines. log.md was not re-based.

## [2026-12-23] update | the orbit wanted about the planets and their moons (L107)
- Sources: changes-from-legacy (row L107, CHANGES-FROM-LEGACY.md#L162), readme-mission-planner ("The orbit you want", its part on the planets, README.md#L3130-L3154; "Not yet built" gone, both its items being built), claude-md-project-instructions (CLAUDE.md#L3, #L19).
- Updated: mission-planner, readme-mission-planner, changes-from-legacy, change-ledger, claude-md-project-instructions, index.
- README and ledger citations re-based through the inserted lines. log.md was not re-based. The README pages' own section headings (their line ranges, 49 of 62 off since before this change) were set again from the README's headings.

## [2026-12-27] update | the realistic surface's clouds sharper (L108)
- Sources: changes-from-legacy (row L108, CHANGES-FROM-LEGACY.md#L163), readme-globe-and-views ("The realistic globe", README.md#L970-L977, #L990), claude-md-project-instructions (CLAUDE.md#L3).
- Updated: realistic-globe, changes-from-legacy, change-ledger, index. No README line moved, so no citation was re-based.

## [2026-12-27] update | the realistic surface's clouds as tiles close up (L109)
- Sources: changes-from-legacy (row L109, CHANGES-FROM-LEGACY.md#L164), readme-globe-and-views ("The realistic globe", README.md#L970-L977, #L990), claude-md-project-instructions (CLAUDE.md#L3, #L16).
- Updated: realistic-globe, changes-from-legacy, change-ledger, claude-md-project-instructions, index. No README line moved, so no citation was re-based.

## [2026-12-28] update | the realistic surface's clouds without the straight cut at longitude 0 (L108, L109)
- Sources: changes-from-legacy (rows L87, L108 and L109, CHANGES-FROM-LEGACY.md#L142, #L163-L164), readme-globe-and-views ("The realistic globe", README.md#L991; the maps' sources, README.md#L4563).
- Updated: realistic-globe (also its sentence on the first screen's ceilings, which contradicted itself).

## [2026-12-28] update | a year half typed into the window's start (L110)
- Sources: changes-from-legacy (row L110, CHANGES-FROM-LEGACY.md#L165), claude-md-project-instructions (CLAUDE.md#L3).
- Updated: page-navigation-and-accessibility. The pages that name the ledger's range of rows were brought up to L111 with the next entry.

## [2026-12-28] update | the re-entry forecast's fit mended and measured again (L111)
- Sources: changes-from-legacy (row L111, CHANGES-FROM-LEGACY.md#L166), readme-decay-and-planner ("Orbital decay and remaining life", README.md#L2143-L2242, #L2386-L2407), claude-md-project-instructions (CLAUDE.md#L15).
- Updated: orbital-decay-forecast, knacksat-2 (its open question about 2027-06-09 is closed), readme-decay-and-planner, verification-harness (the backtest tool), changes-from-legacy, change-ledger, claude-md-project-instructions, index.
- README citations re-based through the inserted lines, and with them the README pages' section headings, the index's ranges and the parent page's map, which was older still. The second of two citations in one bracket, where it was written without its `#`, had been skipped by earlier moves: fourteen that pointed to other text were traced to their passages and mended. log.md was not re-based.

## [2026-12-28] update | the realistic surface's cloud tiles at 1 km a pixel, from NASA's halves (L109)
- Sources: changes-from-legacy (rows L87, L108 and L109, CHANGES-FROM-LEGACY.md#L142, #L163-L164), readme-globe-and-views ("The realistic globe", README.md#L991, #L1080; the maps' sources, README.md#L4563).
- Updated: realistic-globe. No README line moved, so no citation was re-based.

## [2026-12-28] update | the realistic surface's fine cloud without grain in the close-up (L108)
- Sources: changes-from-legacy (row L108, CHANGES-FROM-LEGACY.md#L163).
- Updated: realistic-globe. No README line moved, so no citation was re-based.

## [2026-12-28] update | the realistic surface from low orbit brighter and clearer, no lines between tiles (L112)
- Sources: changes-from-legacy (row L112, CHANGES-FROM-LEGACY.md#L167), readme-globe-and-views ("The realistic globe", README.md#L977-L991).
- Updated: realistic-globe; the pages that name the ledger's range of rows were brought up to L112. No README line moved, so no citation was re-based.

## [2026-12-28] update | the AR view as a sky atlas (L115, L116, L117)
- Sources: changes-from-legacy (rows L115-L117, CHANGES-FROM-LEGACY.md#L170-L172), readme-ar-and-architecture ("The sky atlas", README.md#L1562-L1668), claude-md-project-instructions (CLAUDE.md#L3, #L11, #L16, #L23, #L27).
- Created: ar-sky-atlas.
- Updated: ar-sky-view, ar-radar, forget-data, lazy-chunks-and-entry-budget, data-provenance, celestrak, verification-harness, project-working-rules, change-ledger, changes-from-legacy, claude-md-project-instructions, readme-ar-and-architecture, index.
- README citations re-based through the inserted lines, with the README pages' section headings. Citations that were already on the wrong line before this change were moved with the rest and not traced. L113 and L114 are rows of two branches of their own and are not in this ledger yet.

## [2026-12-28] update | the globe and the map fill the stage on a wide screen (L113)
- Sources: changes-from-legacy (row L113, CHANGES-FROM-LEGACY.md#L168), readme-globe-and-views ("Finding your way round the page", README.md#L1221), claude-md-project-instructions (CLAUDE.md#L3).
- Updated: page-navigation-and-accessibility, ground-track, globe-scene; the pages that name the ledger's range of rows were brought up to L113. No README line moved, so no citation was re-based.

## [2026-12-28] update | country borders on the globe and the map (L114)
- Sources: changes-from-legacy (row L114, CHANGES-FROM-LEGACY.md#L169), readme-globe-and-views ("More room for the globe", README.md#L893, #L897), readme-moon-data-and-radio ("Data provenance", README.md#L4673), claude-md-project-instructions (CLAUDE.md#L3, #L14, #L16).
- Updated: globe-scene, ground-track, data-provenance, lazy-chunks-and-entry-budget, verification-harness, readme-globe-and-views, changes-from-legacy, change-ledger, claude-md-project-instructions, index.
- README citations past the three lines added to its list of suites (README.md#L6016) and ledger citations past row L114 re-based. log.md was not re-based.

## [2026-12-30] update | the README split into a front page and docs/
- Sources: sattrackslop-readme and the six readme-* pages (README.md, docs/), claude-md-project-instructions (CLAUDE.md#L3, #L23, #L35).
- README.md kept its front page, with an answer to the assignment and an index; the "full technical README" under it moved, text unchanged, to fifteen pages in docs/. The Python scripts that baked the pictures moved from scripts/ to scripts/bake/.
- Every README citation was re-based by a line-by-line map from the old file to the new ones, which was checked against the text. Citations that were already on the wrong line were moved with the rest and not traced. log.md was not re-based: its earlier entries cite the old README.
- Updated: SCHEMA, index, sattrackslop-readme; citations only on the rest.

## [2026-12-31] update | a device's position stays out of links when renamed (L118)
- Sources: changes-from-legacy (row L118, CHANGES-FROM-LEGACY.md#L173), docs/observer-and-naked-eye.md#L68-L69.
- Updated: observer-value; the pages that name the ledger's range of rows were brought up to L118. No line moved, so no citation was re-based.

## [2026-12-31] update | the embed builder sends no grid square to the place search (L119)
- Sources: changes-from-legacy (row L119, CHANGES-FROM-LEGACY.md#L174).
- Updated: embed; the pages that name the ledger's range of rows were brought up to L119. No line moved, so no citation was re-based.
