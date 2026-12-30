---
type: entity
kind: page
title: "Earth–Moon system page"
tags: [moon, orbital-mechanics]
sources: [readme-moon-data-and-radio, readme-mission-planner, changes-from-legacy]
created: 2026-11-24
updated: 2026-12-07
---

# Earth–Moon system page

**Folded into the [[mission-planner]] (ledger row L70).** `public/moon.html` is now a stub with no script that sends the reader to `mission.html#lagrange`, where the planner shows the Earth and Moon's Lagrange points; the console's two links that went to it, in the report's sub-navigation and footer, say "Mission planner" and go to `mission.html` (docs/moon-pages.md#L7-L9; CHANGES-FROM-LEGACY.md#L125). Its ephemeris `lunar.js` is kept as it was in `verification/reference/lunar.js`, where `tests/lib/lunar-equivalence.test.ts` holds the planner's port, `src/lib/core/lunar.ts`, to it bit for bit; its three.js scene, `moonviz.js`, is gone (docs/moon-pages.md#L9-L11). The README keeps the page's record as written while it stood, and says its numbers are the planner's now (docs/moon-pages.md#L11-L12). The rest of this page summarises that record.

The page was a geocentric three.js view of the Moon's orbit with the five Earth–Moon libration points marked and moving with it, linked from the Earth console's report sub-navigation and footer (docs/moon-pages.md#L14-L15).

## The Moon's position

The position is a truncated ELP-2000/82B lunar theory: 60-term longitude and radius tables and a 60-term latitude table, with nutation in longitude and true obliquity for the apparent place (docs/moon-pages.md#L21-L22). The README argues that simpler models fail by degrees, since the evection term alone moves the Moon ±1.27° and the variation ±0.66° (docs/moon-pages.md#L23-L24).

Checked against JPL Horizons over 731 daily samples in 2026–2028 (docs/moon-pages.md#L26-L31):

| | median | p90 | worst |
|---|---|---|---|
| Angular separation | 1.9″ | 4.6″ | 9.5″ |
| Geocentric distance | 27.0 km | — | 44.9 km |

The worst case is stated as about 1/200 of the 1865″ lunar disc, and a call costs 8.5 µs, which matters because the scene requests a position every frame (docs/moon-pages.md#L33-L34).

## Libration points

The page solves L1–L3 numerically and places L4/L5 geometrically; the method, distances, the GM-based mass ratio and the stability corrections are on [[libration-points]].

## Defects found while verifying the scene

Three are recorded (docs/moon-pages.md#L80-L91):

- **Camera in the orbit plane.** Elevation was measured from the equator, but the orbit is inclined 18.3°–28.6° to it, so the default camera could sit within a degree of the orbit plane and make L4/L5 look collinear with L1–L3. The default was raised to 58°, clearing the plane by 37°–83° at every azimuth.
- **A label widened the document.** Labels anchored up to 6 % outside the frustum pushed `scrollWidth` to 443 px at a 390 px viewport; labels are now clamped and the viewport clips.
- **Barycentre and Earth labels collided**, reading "Earthcentre", because the two are 4,671 km apart at true scale; the barycentre label now has its own line.

## Facts corrected and claims computed

The page's text was written from sources, and three claims were corrected (docs/moon-pages.md#L93-L121): Queqiao-2 flies a frozen elliptical, retrograde lunar orbit rather than an EML2 orbit; the "23 days" libration-point instability figure belongs to the Sun–Earth system; and L4/L5 are stable only in the idealised problem. Details are on [[libration-points]] and [[lunar-track-console]].

Two claims the page makes are computed rather than repeated (docs/moon-pages.md#L123-L133):

- The Moon's orbit does not look like a squashed ellipse: at e = 0.0549 the semi-minor axis is 0.99849 of the semi-major, 580 km short on 384,400 km. What is visible is that the Earth sits 21,104 km (3.3 Earth radii) from the ellipse's centre.
- The Moon's path around the Sun is always concave toward the Sun: the minimum of path acceleration · Sun direction over a year is +0.889, attributed to the Sun pulling on the Moon 2.20× harder than the Earth does.

## Verified behaviour and scale

The README reports zero page errors in light and dark themes after exercising every control, no horizontal scroll at 390, 414, 768 and 1400 px, working time controls, and all nine labels placed (docs/moon-pages.md#L137-L139). The scale toggle defaults to true scale and always says which mode is showing, because enlarged bodies misrepresent a geometry in which the Moon is 60 Earth radii away (docs/moon-pages.md#L139-L141).

While it stood, the page loaded three.js r128 from cdnjs pinned by a subresource-integrity hash; since L70 the stub fetches nothing, and only the [[lunar-track-console]] still depends on cdnjs, which is one reason the README suggests a scheduled check run (docs/running-and-checks.md#L266-L271). `tests/moon/moon-assets.test.ts` now holds the stub, and the moved ephemeris to its hash (CHANGES-FROM-LEGACY.md#L125).

## Related

- [[mission-planner]] — where its Lagrange points went (L70).
- [[lunar-track-console]] — the other Moon page, still standing.
- [[libration-points]]
- [[central-body-seam]] — the split that lets the console be pointed at another body.
- [[readme-moon-data-and-radio]]
