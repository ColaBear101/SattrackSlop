---
type: concept
title: "Forget what this page stored"
tags: [data, earth-console]
sources: [readme-moon-data-and-radio, sattrackslop-readme]
created: 2026-11-24
updated: 2026-12-28
---

# Forget what this page stored

**Forget what this page stored** is the Earth console's button for removing everything the page keeps in the reader's browser. It sits under the footer's credits (docs/globe-and-page.md#L557). The README describes it in the *Data and privacy* section and the footer section (README.md#L117, docs/globe-and-page.md#L557-L599), outside the range summarised by [[readme-moon-data-and-radio]], which only touches stored items such as the observer site, the uplink box and the element-set cache. Those line references are cited directly here.

## What the page stores

Everything the page keeps is in `localStorage` — nothing in session storage, cookies or a service worker — except the 3D models a reader gives the close-up camera, which are files kept in IndexedDB in the database `gt-models` (docs/globe-and-page.md#L557-L562). The `localStorage` keys fall under four namespaces (docs/globe-and-page.md#L562-L576):

- the old page's `obs-site` and `obs-recent` (the saved site and last six places; see [[observer-value]]);
- `gt.*`, the page's own preferences and records: theme and tab (`gt.prefs`), globe surface (`gt.surface`), own orbits (`gt.custom`, `gt.custom.bak`), AR lens, aim and radar settings, the AR view's layers and red screen (`gt.arsky`) and its bright satellites' element sets (`gt.arsats`, counted with the cached sets; L115, L116), the pass-list filter, the watchlist (`gt.watch`), the transponder offsets (`gt.xpdr`, L63, counted among the display choices), the decay comparison set, catalogue colouring, close-up model attitude, and the model list (`gt.models`);
- the element-set cache `tle:<n>` (see [[live-element-refresh]]);
- the decay-history cache `hist:<n>` (see [[orbital-decay-forecast]]).

Cached copies are used for three or twelve hours and kept until fetched again or forgotten, so the caches double as a list of the objects looked at (docs/globe-and-page.md#L573-L576). The *Data and privacy* summary states that nothing the page keeps leaves the browser, and that a reader's model is never uploaded (README.md#L117).

An [[embed]] (L102) stores nothing: `src/embed/memory.ts` gives it a `localStorage` in memory before any store starts, so it neither reads what the reader saved on the console nor writes over it (docs/exports-links-and-embeds.md#L164-L169).

Some state is deliberately not stored: the uplink frequency typed into the tuning line is held in memory for one spacecraft and forgotten on reload (docs/doppler-and-radio.md#L274-L275).

## How the button works

- **First press reads, writes nothing, and counts.** It states what the second press will remove, e.g. a saved site, recent places, display choices, own orbits and cached element sets, and warns that own orbits cannot be brought back (docs/globe-and-page.md#L577-L580).
- **The button re-labels** to *Forget and reload*; Escape, losing focus, or a press elsewhere stands it down. Escape is listened for wherever focus is, since Safari and Firefox on macOS do not focus a clicked button (docs/globe-and-page.md#L580-L582).
- **The second press must be its own press.** One within 0.6 s of the first, or a held Enter's repeats, is ignored, so the first press's text is always shown before anything is removed (docs/globe-and-page.md#L582-L585).
- **The second press removes every key in the four namespaces and no other key on the origin**, deletes the model database, and reopens the page without the `site` and `tab` query parameters, and without the globe's view in the link (`layers`, `trail`, `cam`, `surface`, `colour`, ledger row L96), so nothing held in memory survives and a forgotten surface or colouring does not come back from the address (docs/globe-and-page.md#L585-L589).
- With nothing stored it says so and arms nothing; where the browser refuses site data it says there is nothing to forget (docs/globe-and-page.md#L589-L591).

## Limits

The README names two (docs/globe-and-page.md#L591-L594): a live visit stores the element set fetched for the spacecraft on screen again as soon as the reloaded page fetches it (not under `?tle=embedded`, which fetches nothing; see [[assignment-snapshot-tle-embedded]]); and another open tab keeps what it holds in memory and stores it again when something changes there.

## Checks

`tests/lib/forget.test.ts` scans the source for every key passed to `getItem`, `setItem` and `removeItem`, and fails on a key `src/lib/forget.ts` does not cover or on a listed key the code no longer uses (docs/globe-and-page.md#L595-L597). `verify-visitor.js` (group 10) shows that a double-click and a held Enter only arm the button, and forgets a store holding one key of every kind plus one belonging to someone else (docs/globe-and-page.md#L597-L598). The `models` and `catcolour` suites also exercise Forget (docs/running-and-checks.md#L146-L150).

## Related

- [[reader-uploaded-models]] — the IndexedDB-stored models.
- [[data-provenance]]
- [[verification-harness]]
