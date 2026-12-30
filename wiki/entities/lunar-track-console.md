---
type: entity
kind: page
title: "Lunar track console"
tags: [moon, orbital-mechanics, data]
sources: [readme-moon-data-and-radio]
created: 2026-11-24
updated: 2026-12-07
---

# Lunar track console

The **lunar track console** (`public/moon-track.html`) is the ground-track console pointed at the Moon: same layout, transport and palette, with a different central body (docs/moon-pages.md#L145-L147). "Same" refers to the *old* Earth page ([[legacy-earth-console]]); the Earth console has since been rebuilt and this page has not (docs/moon-pages.md#L147-L148). It is a plain script page under `public/` that opens from disk (docs/running-and-checks.md#L5-L14). Its stated job is to say how well each of its five objects is actually known (docs/moon-pages.md#L150).

## Grades of knowledge

| Grade | Objects | Meaning (docs/moon-pages.md#L152-L156) |
|---|---|---|
| tracked | LRO, Chandrayaan-2, Danuri | 740 daily osculating element sets baked from JPL Horizons, fit to agency tracking up to a stated date and predicted after it |
| published | Queqiao-2 | rebuilt from published mission parameters; size, shape and inclination right, phase unknowable |
| schematic | Queqiao-1 | a halo orbit is not a conic; listed, not propagated |

The grading exists because JPL Horizons carries no Chinese lunar spacecraft and CNSA publishes no machine-readable ephemeris (docs/moon-pages.md#L158-L161). Omitting them would wrongly imply only three spacecraft are at the Moon; showing them as tracked would be worse, so they appear with the grade on every row (docs/moon-pages.md#L163-L165). Queqiao-2 flies a frozen elliptical orbit of about 200 × 16,000 km, 24-hour period, retrograde at ~118° to the lunar equator; only Queqiao-1 holds a halo about EML2 (docs/moon-pages.md#L97-L104).

## No lunar TLEs

SGP4 exists only for Earth satellites. CelesTrak's catalogue record for LRO has blank period and orbit fields, `DATA_STATUS_CODE = NEA` (no elements available) and `ORBIT_CENTER = MO`, and a request for its elements returns "No GP data found" (docs/moon-pages.md#L169-L179). See [[sgp4-propagation]] and [[tle-two-line-element-set]] for the Earth case.

## Daily anchors

The lunar gravity field is dominated by mascons, so Keplerian elements drift: LRO's argument of periapsis moves about 3.1°/day and its period grows about 1.7 s every four hours, putting a single element set on the wrong side of the Moon within weeks (docs/moon-pages.md#L183-L187). Adding J2 does not help; a fresh daily anchor does (docs/moon-pages.md#L189-L190). Against Horizons, 289 samples over 14–20 September 2026 (`npm run moon:chain`) show error growing from about 1.3–1.6 km in the first two hours to 20.2–35.1 km at 10–12 hours, depending on craft, against 32–57 km for one set held for days (docs/moon-pages.md#L190-L205). Each craft carries its own error fit, which the chain check holds within 20 % (or 1 km) of measurement (docs/moon-pages.md#L205-L208). The panel shows the anchor epoch, hours since it, and the implied error rather than an exact-looking position (docs/moon-pages.md#L209-L210).

**A 113 km bug.** Horizons gives osculating elements in TDB only, and the bake treated those dates as UTC, so every anchor sat 69.184 s late (37 leap seconds plus 32.184 s), during which LRO covers 3.5° of orbit (docs/moon-pages.md#L212-L216). The checks missed it because they compared TT with TDB (docs/moon-pages.md#L216-L218). The bake now converts, using TAI − UTC = 37 s through June 2027 per IERS Bulletin C 72 and warning past that, and writes `public/moon/moondata.js` directly; the chain check fails above 3 km near an anchor (docs/moon-pages.md#L218-L221).

## Fit, then prediction

All agreement is with Horizons, whose trajectories are fits to tracking up to a date and predictions after it (docs/moon-pages.md#L225-L227). As baked on 25 September 2026: LRO 487 of 487 anchors past its join, Chandrayaan-2 26 of 40, Danuri 191 of 213 (docs/moon-pages.md#L230-L234). Measured afterwards, predictions had drifted 104 km for Chandrayaan-2 and 21 km for Danuri (docs/moon-pages.md#L236-L239), so such anchors are graded *tracked · predicted* and the ± is labelled "error vs Horizons" (docs/moon-pages.md#L240-L241).

## Rotation and libration

The Moon's orientation is a polynomial plus a 13-term libration series on the pole and prime meridian; omitting it moves the sub-spacecraft point 44 km, while with it agreement with Horizons is 0.17 km (max 0.45 km) over 289 epochs (docs/moon-pages.md#L245-L248). Traps found by measurement: NAIF `NUT_PREC` rates are per Julian century (misread, the pole is 1.9° out); Horizons `VECTORS` defaults to the ecliptic, requiring `REF_PLANE='FRAME'`; `VECTORS`/`ELEMENTS` epochs are TDB while `OBSERVER` epochs are UT; and date parameters must be unquoted while `STEP_SIZE` must be quoted, a wrong quote being silently ignored (docs/moon-pages.md#L250-L268).

## Globe and interaction

A 3D globe (`public/moon/moon3d.js`) is **body-fixed**, unlike the Earth globe's inertial frame, so the near/far-side boundary stays fixed on screen (docs/moon-pages.md#L272-L280; compare [[globe-scene]]). The surface is the LRO Wide Angle Camera mosaic from NASA Moon Trek WMTS tiles, chosen because it sends `Access-Control-Allow-Origin: *`; tiles are painted to a second canvas so a tainted image cannot break the scene (docs/moon-pages.md#L282-L295). three.js comes from cdnjs with a sha512 integrity hash; a refusal falls back to the flat map (docs/moon-pages.md#L287-L289). All objects are drawn and clickable, a layers panel is built from the scene's layer list, and *Follow* tracks the selected sub-point (docs/moon-pages.md#L301-L306). Clicks follow the hover label, not a fresh raycast, because LRO and Chandrayaan-2 overlap; hit spheres are about 26 px against a 9 px marker; labels are de-cluttered by priority; and the drag guard measures displacement from pointerdown (docs/moon-pages.md#L310-L330).

## Readouts and frames

Readouts include sub-point, altitude and rate, speeds, live osculating elements, energy, angular momentum, Earth range and light time, solar elevation and shadow state (docs/moon-pages.md#L334-L338). Elements are given in the lunar equator of date; baked sets are ICRF, and the two poles are 22–25° apart, so a polar lunar orbit looks retrograde in ICRF (LRO 104.4° vs 83.9°) (docs/moon-pages.md#L340-L345). Queqiao-2's published elements were once fed to the ICRF propagator and drawn at 40° to the lunar equator; they are now stored lunar-equatorial and rotated out (docs/moon-pages.md#L345-L348). Each landing site shows whether the Earth is ever above its horizon; from far-side sites (Chang'e-4, Chang'e-6) it never is (docs/moon-pages.md#L350-L353).

Site coordinates and the rotation model share the mean Earth/polar axis (ME) frame, valid to about 150 m; the principal-axis frame differs by about 875 m and is not used (docs/moon-pages.md#L357-L364). (Open question: the next sentence says an earlier version of the section "called the 860 m an accepted error". The 860 m is probably the earlier version's figure, but the README does not reconcile it with 875 m.) Lunar ground tracks are nearly great circles, since the surface turns at about 4.6 m/s under a ~1.56 km/s ground speed; LRO's equator crossings shift west 1.07° per revolution (docs/moon-pages.md#L366-L370).

## Checks

`npm run moon`, `moon:chain` and `moon:bake` are kept out of `test:all` because they fetch from JPL Horizons; responses are cached in a temporary directory, and `moon:chain` reads tables `npm run moon` fetches (docs/running-and-checks.md#L240-L276). See [[verification-harness]].

## Related

- [[earth-moon-page]] — the companion Moon page.
- [[central-body-seam]] — why the console can take another central body.
- [[readme-moon-data-and-radio]]
