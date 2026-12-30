---
type: concept
title: "Magnetic declination (WMM2025)"
tags: [ar]
sources: [readme-ar-and-architecture]
created: 2026-11-24
updated: 2026-12-07
---

# Magnetic declination (WMM2025)

**Magnetic declination** is the correction the [[ar-sky-view]] applies to turn the magnetic heading every phone platform reports into a true azimuth. The README defines it as true azimuth = magnetic azimuth + D, with D positive east of true north (docs/ar-sky-view.md#L138). Every platform gives magnetic north and none corrects it, so without this step the drawn sky would be rotated away from the real one by D (docs/ar-sky-view.md#L100).

## Source of D

D comes from the **World Magnetic Model 2025** evaluated at the observer for today, using the wall clock rather than the console's clock, because it corrects the compass in the reader's hand now (docs/ar-sky-view.md#L138-L140). The implementation is `src/lib/ar/wmm.ts` (docs/ar-sky-view.md#L140).

## Validation against NOAA

`wmm.ts` reproduces all 100 rows of NOAA's test file to within 0.005° in declination and inclination (the file itself prints them to 0.01°), and the twelve rows of NOAA's separate table to the 0.01° given there (docs/ar-sky-view.md#L140-L142). This comparison is part of the maths phase of the AR suite (docs/ar-sky-view.md#L620-L622).

## Example values

At the end of September 2026 (decimal year 2026.74), at sea level, the README gives (docs/ar-sky-view.md#L143-L151):

| Site | D |
|---|---|
| Bangkok | 0.66° W |
| London | 1.20° E |
| New York | 12.46° W |
| Seattle | 14.88° E |
| Cape Town | 26.80° W |

In Bangkok, the default observer, the correction is smaller than the spacecraft's marker — which the README notes is exactly why omitting it would be easy to miss when testing from there (docs/ar-sky-view.md#L153-L154).

## The Cape Town check

The AR suite moves the observer to Cape Town, aims the phone, and finds that without the correction the view faces 26.8° away from the spacecraft (docs/ar-sky-view.md#L154-L155). Because an azimuth offset on screen shrinks by the cosine of the elevation, the suite sets its own clock and advances along the pass until the spacecraft is about 35° up (or to culmination if the pass never gets that high), so the measured displacement does not depend on the day the suite runs (docs/ar-sky-view.md#L155-L159). In the last run the marker was then 335 px off centre — off a 34.6°-wide portrait frame altogether (docs/ar-sky-view.md#L159-L160). Before the suite fixed its clock, the result depended on the day: one run hit a 77° culmination and measured only 85 px (docs/ar-sky-view.md#L160-L162).

A fault-injection run that flipped the declination's sign failed 10 checks (docs/ar-sky-view.md#L629-L630).

## Limits

- **Expiry.** The model expires at 2030.0; after that the view still uses it and says so (docs/ar-sky-view.md#L162).
- **Magnetic poles.** Where the horizontal field is under 2000 nT — NOAA's "blackout zone" — a compass is no guide, and the view says so instead of applying a figure (docs/ar-sky-view.md#L163-L164). In the radar view the corresponding sentence tells the reader to use Align and turn the crosshair onto something of known bearing (docs/ar-sky-view.md#L439-L440; see [[ar-radar]]).
- **Compass error dominates.** Typical compass error after calibration is 5°–10° outdoors and 20° is common, larger than D in many places; the hand turn in the view handles that separately (docs/ar-sky-view.md#L175-L179).

## Where it sits in the pipeline

The declination is applied to the pose before drawing; the radar's crosshair uses the same pose "after the declination, the hand turn and the smoothing", so picture and radar cannot disagree (docs/ar-sky-view.md#L317-L318). The readout shows the declination applied (docs/ar-sky-view.md#L33), though held sideways, or upright on screens up to 700 px tall in the radar view, the Declination row is dropped for room (docs/ar-sky-view.md#L36-L37, docs/ar-sky-view.md#L433-L434).

## Related

- [[ar-sky-view]] — the view that uses it, and its north-finding.
- [[ar-radar]] — the radar shares the corrected pose.
- [[observer-value]] — D is evaluated at the observer, not the phone.
