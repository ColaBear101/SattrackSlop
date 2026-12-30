---
type: concept
title: "Live element-set refresh"
tags: [data, earth-console, architecture]
sources: [readme-moon-data-and-radio, changes-from-legacy]
created: 2026-11-24
updated: 2026-12-19
---

# Live element-set refresh

The **live element-set refresh** is how the Earth console keeps the element set of the spacecraft on screen current instead of relying on the embedded catalogue. A TLE is a snapshot and the catalogue a snapshot of snapshots; at 360 km with `ndot = .00056` the [[knacksat-2]] set is described as worth about a day, so quoting a week-old set's pass times is "quoting fiction" (docs/staying-current.md#L5-L7). See [[tle-two-line-element-set]].

## When and where it fetches

On load, on every change of spacecraft, and every three hours the page stays open, it fetches the set for that one object only — a few hundred bytes (docs/staying-current.md#L9-L11). Sources in order (docs/staying-current.md#L13-L19):

1. the page's own cache API, `/api/tle/<id>`, if one answers as itself (it asks Space-Track's OMM first when it has an account);
2. [[celestrak]] `gp.php?CATNR=<id>&FORMAT=json`, the set as an OMM;
3. [[celestrak]] `gp.php?CATNR=<id>&FORMAT=tle`, the two lines, ~170 bytes;
4. the mirror `tle.ivanstanojevic.me/api/tle/<id>`, JSON;
5. the embedded snapshot.

The OMM steps are ledger row L97 (CHANGES-FROM-LEGACY.md#L152); before it the list began at CelesTrak's lines. See "OMM first" below.

Both live sources send `Access-Control-Allow-Origin: *`, which is what makes this possible for a static page; CelesTrak emits the header only when the request carries an `Origin`, so a bare `curl` misleadingly shows none (docs/staying-current.md#L21-L24). Nothing is fetched under `?tle=embedded` or for a designed orbit (docs/staying-current.md#L64-L65); see [[assignment-snapshot-tle-embedded]] and [[orbit-planner]].

## The optional cache API

`server/` is a small Elysia app (`GET /api/health`, `/api/tle/:norad`, `/api/history/:norad`, with shared types in `shared/`) that asks CelesTrak then the mirror and judges answers with the same functions the page uses (`shared/tle.ts`) (docs/staying-current.md#L26-L30). It keeps answers so N visitors cost CelesTrak one request, and computes nothing (docs/staying-current.md#L30-L31). A set is served for three hours from when it was fetched, not when asked; concurrent requests share one upstream call; a set older than the one held, or with an epoch more than three days ahead of the server clock, is refused; "No GP data found" is kept as an answer, failures are never kept, and a stale set is not served because a source is down (docs/staying-current.md#L31-L36). Decay histories use a twelve-hour life (docs/staying-current.md#L37); see [[orbital-decay-forecast]].

`npm run dev` starts it beside Vite; `npm run serve` starts it alone on 127.0.0.1:3001, optionally serving `dist/` with `SERVE_STATIC=1`; outside production it serves OpenAPI docs at `/api/docs`. The deploy in `vercel.json` is the frontend alone (docs/staying-current.md#L49-L53).

**The page does not take the API's word for it.** Only a reply with header `x-gt-api: 1` and a body matching the schema counts (`src/lib/net/api.ts`); a 404, app shell, captive portal, rate limit, timeout or failed connection is "no API here" (docs/staying-current.md#L55-L58). Such a failure opens a circuit breaker for ten minutes, except when the API itself reports its sources down (502 or 504) (docs/staying-current.md#L58-L63). `VITE_API=off` skips the probe; `VITE_API_BASE` points elsewhere (docs/staying-current.md#L63-L64).

## OMM first (L97)

An OMM (CCSDS Orbit Mean-Elements Message) is the same element set as a TLE written one field a value, the epoch to the microsecond, with room for a catalogue number past 99999 (docs/staying-current.md#L98-L104).

- **Space-Track, through the server only.** With `SPACETRACK_USER` and `SPACETRACK_PASS` the cache API logs in, keeps the cookie and asks `class/gp` for the newest OMM (`server/lib/spacetrack.ts`); a refused query logs in once more; a failed login waits 30 minutes, so a wrong password cannot lock the account; a budget of 20 requests a minute and 250 an hour. The page never asks Space-Track: no CORS, and the credentials are the server's (docs/staying-current.md#L106-L115).
- **Then CelesTrak's OMM, then its lines**, on the server and the page alike; once an OMM answers the lines are not asked for. `OMM_FIRST=0` keeps the server on the lines, which its own tests use (docs/staying-current.md#L116-L119).
- **The OMM is the set; the lines are written from it.** `shared/omm.ts` reads either source's spelling, refuses values a TLE's columns cannot hold, another number, or an ephemeris type other than 0, and writes the lines with fresh checksums. SGP4 starts from the OMM with `json2satrec` (a CHANGED line in `propagator.ts`, the epoch rounded to the millisecond); the page re-reads every OMM the API sends or the cache holds. The two starts agree within 50 m three hours on, and the embedded catalogue and the [[regression-gate]] stay on the lines (docs/staying-current.md#L120-L131). See [[tle-two-line-element-set]] and [[sgp4-propagation]].
- **Six digits.** 100000–339999 travel in the Alpha-5 form (`A0000`–`Z9999`, no I or O); past that a TLE cannot carry the number, and it is refused (docs/staying-current.md#L132-L135).

The provenance line names the source: "Updated live from Space-Track (OMM)", "…from CelesTrak (OMM)", or "…from CelesTrak" (docs/staying-current.md#L137-L138).

## A set of the reader's own (L97)

Under the picker's list, "Paste a TLE or OMM, or look up a NORAD number…" opens one field (a lazy chunk, `AddSet.svelte`) that takes a TLE (both checksums and one object checked), an OMM (one or a list; the newest taken) or a number to look up as any spacecraft is (docs/staying-current.md#L140-L152). A pasted set for a catalogue object replaces its set for the visit; anything else joins *Added this visit* above the catalogue. The live check treats it like any set, the provenance line saying "Pasted here as a TLE" until a source answers; nothing pasted is saved; a link to a number outside the catalogue is looked up on opening (docs/staying-current.md#L153-L162).

## Five rules

(docs/staying-current.md#L67-L90)

- **Only forward.** A mirror can serve a set older than the embedded one; epochs are compared and older sets refused.
- **Validate before believing.** A source without the object can answer 200 with an HTML page; line lengths and the NORAD ID are checked first.
- **Say which set is on screen**: "Updated live from CelesTrak", "Confirmed current against…", or "No live source reachable, so the page shows the embedded snapshot."
- **The clock stays put.** A swap re-runs the analysis without moving the window; results are cached per NORAD ID in `localStorage` for three hours (key `tle:<n>`; see [[forget-data]]).
- **Keep checking.** Once a check per object per session, it now re-arms on the three-hour cache beat, riding the existing 30 s timer (one request per 360 ticks), and also fires on returning to a throttled background tab; the provenance line says when it last checked, e.g. "checked 2.4 h ago".

## Special answers

Three refresh outcomes are not a fresher set (docs/staying-current.md#L244-L261): a newer set SGP4 cannot propagate is refused and the working set kept; CelesTrak's 404 "No GP data found" is read as a withdrawal (likely re-entry), not an outage, and the mirror is not asked; and the provenance result is kept per NORAD number so the line describes the spacecraft actually displayed. See [[decayed-objects]].

## The embedded baseline

The embedded catalogue remains the offline fallback and the source of the first answer, and the other 2,157 objects in the 3D cloud are drawn from it as context (docs/staying-current.md#L92-L94). Refreshing it means rebuilding `data/catalogue.txt` and its meta file together with `verification/fixtures/catalog.txt`, which a unit test holds equal (docs/staying-current.md#L94-L96). See [[data-provenance]].

## Checks

`npm run refresh` exercises the refresh against mocked sources; `run.js` also runs it as `refresh-api` with a mock cache API (docs/running-and-checks.md#L97-L98). Phase 3b adds a newer set served as an OMM, adopted with its lines written from it and the lines not asked for; every other phase refuses the OMM request uncounted (CHANGES-FROM-LEGACY.md#L152). Phases 6–8 of `verify-refresh.js` cover the three special answers (docs/staying-current.md#L267). The suites' offline profile answers anything under `/api/` with 503 so the client falls back to mocked paths (docs/running-and-checks.md#L210-L214). See [[verification-harness]].

## Related

- [[sgp4-propagation]]
- [[readme-moon-data-and-radio]]
