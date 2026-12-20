---
type: source
title: "CLAUDE.md: the project's agent instructions"
authors: ["SattrackSlop project"]
raw: "CLAUDE.md"
snapshot: "34a23be (2026-12-07)"
ingested: 2026-11-24
created: 2026-11-24
updated: 2026-12-20
tags: [meta, architecture, verification]
entities: [legacy-earth-console, verification-harness, mission-planner]
concepts: [regression-gate, layer-dependency-rule, lazy-chunks-and-entry-budget, test-facade, verbatim-ports, change-ledger, project-working-rules]
---

# CLAUDE.md: the project's agent instructions

`CLAUDE.md` is the short (35-line) instruction file read by coding agents working on SattrackSlop. It compresses the project into one rule, a map of the code, the commands, and a list of working rules "learned the hard way" (CLAUDE.md#L25). It points to the README as the long account and to `CHANGES-FROM-LEGACY.md` as the ledger of intentional differences from the old page (CLAUDE.md#L3; see [[changes-from-legacy]]).

## What the project is (L1–L3)

An Earth satellite ground-track console built with Svelte 5, TypeScript and Vite 8; the [[mission-planner]] (`mission.html`, a second page with a build of its own, in testing); the [[embed]] (`embed.html`, a third, L102: one spacecraft on the console's globe or map for another page's `<iframe>`); and the lunar track console, plain scripts served from `public/` beside `moon.html`, the old Earth–Moon page's address and now a stub to the planner (CLAUDE.md#L3). Everything is computed in the browser; the Elysia server in `server/` only caches element sets and decay histories, and the page works without it (CLAUDE.md#L3). Element sets are asked for as an OMM first (L97): the server asks Space-Track when it has an account, never the page, then both ask CelesTrak's OMM before its lines; `shared/omm.ts` writes the lines from the OMM, SGP4 starts from it with `json2satrec`, and the embedded catalogue and the gate stay on the lines (CLAUDE.md#L3; see [[live-element-refresh]]). The ledger's row ranges are given as L1–L61 and L66–L104 plus the numbered rows, with L62–L65 on other branches (CLAUDE.md#L3).

## The one rule (L5–L7)

The computed numbers must not move. `npm run gate` builds the production bundle, compares 67,488 values against `verification/gate/baseline.json` with `===`, and must print `BIT-IDENTICAL`; tolerances and regenerating the frozen references from the new code are forbidden, because those references are written only from the old page (CLAUDE.md#L7). "If the gate moves, the code is wrong" (CLAUDE.md#L7). See [[regression-gate]] and [[legacy-earth-console]].

## Layout (L9–L19)

- `src/lib`: pure TypeScript with no DOM or globals, runnable in the browser, Node and Vitest, divided into `core`, `analysis`, `catalogue`, `planner`, `text`, `net`, `ar`, `export` (CLAUDE.md#L11). Planner code is verbatim ports behind factories with `CHANGED` markers, and `core/moon` is a bit-for-bit copy of the Moon pages' ephemeris (CLAUDE.md#L11). See [[verbatim-ports]].
- `src/state` rune stores, then `src/components` and `src/scene`; the dependency direction `lib <- state <- components` is enforced by `npm run check:deps` (CLAUDE.md#L12). See [[layer-dependency-rule]].
- `server/` + `shared/`: the Elysia cache API, with a client fallback to direct fetches; it also serves the mission planner's probes from JPL Horizons (`/api/horizons/:probe`), which have no fallback (CLAUDE.md#L13).
- `data/`: catalogue, world map, transmitters, aliases, satcat and WMM, some baked by scripts under `verification/tools/` (CLAUDE.md#L14).
- `verification/`: CommonJS test apparatus with `run.js`, `gate/`, `suites/`, `reference/`, `fixtures/`, `tools/`, `lib/` (CLAUDE.md#L15). See [[verification-harness]].
- One long bullet lists every lazy chunk with what triggers it, the rule that a lazy chunk must import nothing from the entry, and the entry and first-screen budgets (CLAUDE.md#L16); the entry is given as ~92.0 KB, 91.99 with L104's button and 2 bytes more with L105 (the builder chunk's new name), 9 bytes under the budget, and `also-chunk` with `also3d` are the spacecraft shown with the one on screen (see [[spacecraft-shown-together]]). See [[lazy-chunks-and-entry-budget]].
- The embed (L102): `embed.html` + `src/embed/` + `src/lib/embed/place.ts` (the builder's copy of the console's place search) + `src/lib/embed/link.ts`, a build of its own (`vite.embed.config.ts`) run after the planner's, writing only `dist/embed.html` and `dist/embed/assets/` (scripts only: every asset the console's build wrote is addressed at `/assets/`); an in-memory `localStorage` so it reads and writes nothing of the reader's; a stub for the Doppler store; `check-deps` layer `eapp`; its builder the console's `EmbedBuilder` chunk; `frame-ancestors *` in `vercel.json` (CLAUDE.md#L17). See [[embed]].
- The test facade (`window.__gt`, `Orbit3D`, …) is a lazy chunk installed only under `window.__GT_TEST__` and must not be in the entry chunk (CLAUDE.md#L18). See [[test-facade]].
- The mission planner (L69): `mission.html` + `src/mission/` + `src/lib/mission/`, a build of its own (`vite.mission.config.ts`) run after the console's, which must never become an input of `vite.config.ts`; the console's `dist/index.html` and `dist/assets/` must stay byte-identical with and without it. The bullet also records its `check-deps` layers, its maths, its baked data (Moon map, GCAT, DE440, moons, small bodies) each held to a fixture record, its probes through the server only, and its checks (`gate:mission`, `verify-mission.js`, `verify-mission-ui.js`, `mission-layout`, `mission-axe`, `mutate:mission`) (CLAUDE.md#L19). See [[mission-planner]].

## Commands (L21–L23)

Development, build and preview scripts (`npm run build` the console alone, which the gate builds; `build:mission`; `build:embed`; `build:site` the three, in that order, as the deploy and `test:fast`/`test:all` build); `test:fast` and `test:all`; single suites by name; `GT_TARGET=new|legacy` to choose which page a suite drives (the old page is the git tag `legacy-earth-console`, checked out with `git worktree add`); and `GT_DIST` to choose the build folder (CLAUDE.md#L23).

## Working rules (L25–L31)

Five rules: do not run other browsers during a full run because several suites are timing-sensitive; record new page facts in `src/lib/text`, differences in the ledger, and changed suite expectations in the same commit; edit verbatim ports only at `CHANGED` lines; do not push, deploy, merge or install system software unasked, and stage specific paths; write files containing backslashes with editor tools, not shell heredocs (CLAUDE.md#L27-L31). See [[project-working-rules]] and [[change-ledger]].

## Where this fits

- [[project-working-rules]] — the rules and commands, gathered
- [[regression-gate]] — the one rule's mechanism
- [[layer-dependency-rule]] — the `lib <- state <- components` direction
- [[lazy-chunks-and-entry-budget]] — the chunk list and budgets
- [[test-facade]] — `window.__gt` and the test-only boot path
- [[verbatim-ports]] — ported files edited only at marked lines
- [[change-ledger]] and [[changes-from-legacy]] — the ledger it points to
- [[legacy-earth-console]], [[verification-harness]]
- [[mission-planner]] — the second page its Layout section describes
- [[sattrackslop-readme]] — the long account it defers to
