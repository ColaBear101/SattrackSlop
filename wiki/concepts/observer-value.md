---
type: concept
title: "The observer as a value"
tags: [earth-console, data, architecture]
sources: [readme-moon-data-and-radio]
created: 2026-11-24
updated: 2026-12-07
---

# The observer as a value

**The observer as a value** names the change by which the Earth console's observing site, once a Bangkok constant, became an editable, persisted value with a UTC offset (README.md#L4392-L4394). The seam already existed — `lookAngles(site, rFixed)` took the site as an argument and the propagation adapters passed it — only the value was frozen (README.md#L4392-L4394). Every pass figure, look angle and local time depends on it; see [[pass-prediction]].

## Why it is safe

Two design points (README.md#L4396-L4409):

- **`OBS` is never held, only read.** The old page handed the 3D scene the observer object once and mutated it in place; replacing it would have left the globe pinned to the old site while every number moved. In the rebuild, moving the observer builds a new site object and a new engine around it (`setObserver`, `src/state/engine.ts`), and the globe receives a getter so it asks for the current site each time; the pin is rebuilt and the site camera re-aimed (README.md#L4398-L4405). A check reads the pin's geometry back out of the scene and compares it with the new coordinates (README.md#L4405-L4406). See [[globe-scene]].
- **Bangkok stays the default.** `verification/gate/baseline.json` records `obs = Bangkok`, and the snapshot runs in a fresh browser context with empty `localStorage` so a stored site cannot leak in; Reset restores the assignment's own total to the bit (README.md#L4407-L4409). See [[regression-gate]].

## Four ways in

(README.md#L4411-L4459)

- **Place-name search** — one request to Open-Meteo's geocoder (no key, CORS open), returning position, ground elevation and an IANA timezone; results show coordinates because names repeat (README.md#L4413-L4416).
- **Maidenhead grid square** — typed into the same box and decoded locally by `src/lib/maidenhead.ts`, written from the IARU definition; 4, 6 or 8 characters are accepted and the square's centre becomes the site, at sea level, with a solar-time offset (README.md#L4417-L4426). The note gives the worst-case distance from the centre: 5.1 km for a six-character square at Bangkok's latitude, 122 km for a four-character one (README.md#L4422-L4424). Partial or ten-character locators are sent nowhere; a four-character square that looks like a British postcode district offers an explicit place search instead (README.md#L4426-L4431). The current site's own six-character square is shown under the coordinates (Bangkok is OK03gs) (README.md#L4431-L4435). Text shaped like a locator waits for the decoding chunk rather than going to the geocoder, and is held back if that chunk cannot be fetched (README.md#L4442-L4447).
- **Use my location** — the browser's coordinates and accuracy, with the device's zone (README.md#L4453-L4454).
- **Coordinates** — folded behind a disclosure; the only path that works with no network (README.md#L4455-L4457).

The last few sites return as chips (README.md#L4459).

## Time zone per instant

The timezone follows the site and is not one number: a site with a zone is asked its offset at the instant displayed, so a 7-day window can straddle a summer-time change correctly; each pass time uses the offset in force at that pass, and its label now says so (README.md#L4461-L4465). For bare coordinates the offset field follows the typed longitude (nearest hour of solar time) until edited; it used to keep the previous site's offset, leaving London in UTC+7 (README.md#L4465-L4470). The note says whether the offset is a zone, a solar-time estimate, or as entered, and warns that solar time misleads in places such as Kashgar, India and Nepal (README.md#L4470-L4472). The window-start field also uses the observer's time, where it once used the browser's (README.md#L4474-L4477).

## Regime note and checks

A note under the form says whether the page is at the assignment's site, where the README's figures reproduce under the [[assignment-snapshot-tle-embedded]], or moved, where they no longer describe the screen (README.md#L4479-L4481). Moving to Svalbard (78.23°N) yields 0 passes, the correct answer because [[knacksat-2]]'s 51.6° orbit never reaches that latitude (README.md#L4485-L4486). `npm run site` checks moving the observer and that Bangkok remains the default (README.md#L5177). The saved site and recent places are stored as `obs-site` and `obs-recent`; see [[forget-data]].

## Related

- [[sunlit-visibility]] — depends on the Sun's elevation at the site.
- [[doppler-and-transmitters]] — range rate is measured from the site.
- [[readme-moon-data-and-radio]]
