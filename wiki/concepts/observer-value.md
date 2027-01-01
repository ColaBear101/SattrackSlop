---
type: concept
title: "The observer as a value"
tags: [earth-console, data, architecture]
sources: [readme-moon-data-and-radio]
created: 2026-11-24
updated: 2026-12-31
---

# The observer as a value

**The observer as a value** names the change by which the Earth console's observing site, once a Bangkok constant, became an editable, persisted value with a UTC offset (docs/observer-and-naked-eye.md#L7-L9). The seam already existed — `lookAngles(site, rFixed)` took the site as an argument and the propagation adapters passed it — only the value was frozen (docs/observer-and-naked-eye.md#L7-L9). Every pass figure, look angle and local time depends on it; see [[pass-prediction]].

## Why it is safe

Two design points (docs/observer-and-naked-eye.md#L11-L24):

- **`OBS` is never held, only read.** The old page handed the 3D scene the observer object once and mutated it in place; replacing it would have left the globe pinned to the old site while every number moved. In the rebuild, moving the observer builds a new site object and a new engine around it (`setObserver`, `src/state/engine.ts`), and the globe receives a getter so it asks for the current site each time; the pin is rebuilt and the site camera re-aimed (docs/observer-and-naked-eye.md#L13-L20). A check reads the pin's geometry back out of the scene and compares it with the new coordinates (docs/observer-and-naked-eye.md#L20-L21). See [[globe-scene]].
- **Bangkok stays the default.** `verification/gate/baseline.json` records `obs = Bangkok`, and the snapshot runs in a fresh browser context with empty `localStorage` so a stored site cannot leak in; Reset restores the assignment's own total to the bit (docs/observer-and-naked-eye.md#L22-L24). See [[regression-gate]].

## Four ways in

(docs/observer-and-naked-eye.md#L26-L74)

- **Place-name search** — one request to Open-Meteo's geocoder (no key, CORS open), returning position, ground elevation and an IANA timezone; results show coordinates because names repeat (docs/observer-and-naked-eye.md#L28-L31).
- **Maidenhead grid square** — typed into the same box and decoded locally by `src/lib/maidenhead.ts`, written from the IARU definition; 4, 6 or 8 characters are accepted and the square's centre becomes the site, at sea level, with a solar-time offset (docs/observer-and-naked-eye.md#L32-L41). The note gives the worst-case distance from the centre: 5.1 km for a six-character square at Bangkok's latitude, 122 km for a four-character one (docs/observer-and-naked-eye.md#L37-L39). Partial or ten-character locators are sent nowhere; a four-character square that looks like a British postcode district offers an explicit place search instead (docs/observer-and-naked-eye.md#L41-L46). The current site's own six-character square is shown under the coordinates (Bangkok is OK03gs) (docs/observer-and-naked-eye.md#L46-L50). Text shaped like a locator waits for the decoding chunk rather than going to the geocoder, and is held back if that chunk cannot be fetched (docs/observer-and-naked-eye.md#L57-L62).
- **Use my location** — the browser's coordinates and accuracy, with the device's zone (docs/observer-and-naked-eye.md#L68-L69). The site carries a mark, `device`, that a rename keeps, and is never written into the address or an embed's code (row L118, CHANGES-FROM-LEGACY.md#L173).
- **Coordinates** — folded behind a disclosure; the only path that works with no network (docs/observer-and-naked-eye.md#L70-L72).

The last few sites return as chips (docs/observer-and-naked-eye.md#L74).

## Time zone per instant

The timezone follows the site and is not one number: a site with a zone is asked its offset at the instant displayed, so a 7-day window can straddle a summer-time change correctly; each pass time uses the offset in force at that pass, and its label now says so (docs/observer-and-naked-eye.md#L76-L80). For bare coordinates the offset field follows the typed longitude (nearest hour of solar time) until edited; it used to keep the previous site's offset, leaving London in UTC+7 (docs/observer-and-naked-eye.md#L80-L85). The note says whether the offset is a zone, a solar-time estimate, or as entered, and warns that solar time misleads in places such as Kashgar, India and Nepal (docs/observer-and-naked-eye.md#L85-L87). The window-start field also uses the observer's time, where it once used the browser's (docs/observer-and-naked-eye.md#L89-L92).

## Regime note and checks

A note under the form says whether the page is at the assignment's site, where the README's figures reproduce under the [[assignment-snapshot-tle-embedded]], or moved, where they no longer describe the screen (docs/observer-and-naked-eye.md#L94-L96). Moving to Svalbard (78.23°N) yields 0 passes, the correct answer because [[knacksat-2]]'s 51.6° orbit never reaches that latitude (docs/observer-and-naked-eye.md#L100-L101). `npm run site` checks moving the observer and that Bangkok remains the default (docs/running-and-checks.md#L105). The saved site and recent places are stored as `obs-site` and `obs-recent`; see [[forget-data]].

## Related

- [[sunlit-visibility]] — depends on the Sun's elevation at the site.
- [[doppler-and-transmitters]] — range rate is measured from the site.
- [[readme-moon-data-and-radio]]
