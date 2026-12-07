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
- Updated: close-up-camera (at an instant SGP4 refuses the free camera stands in with no FOV line; the hold among the stars goes when the model is set any other way, even in another tab, and is taken again from where it is then; the card stops below the globe's controls wherever it reaches under them; the entry figure), readme-globe-and-views (the same three, the onboard section now L1039–L1057, and "More room for the globe" to L820 with the flat map's switches, ledger row L86, which that section had missed), page-navigation-and-accessibility (the captions bullet as it now stands: the camera's caption only, none from 901 to 1124 px with the drawer open, the controls under the clock up to 1024 px and the key's trim there, the card, Onboard among the buttons that name themselves), globe-scene (the Onboard and AR sentences cited, the path in POV cited at README.md#L742-L743), verbatim-ports (the `CHANGED (L88)` and `CHANGED (L89)` rows in orbit3d.ts), change-ledger and changes-from-legacy (cite CHANGES-FROM-LEGACY.md#L137-L138; raw to L138; verify-planner-ui 682 → 698 on the rebuilt page, the full run with group 9b), lazy-chunks-and-entry-budget (the entry re-measured, 89.47 → 89.51 kB, still 2.5 kB under the budget), index (the README ranges; the onboard camera).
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
