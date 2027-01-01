# The observer, and what the naked eye can see

[Back to the README](../README.md#documentation)

## The observer is a value now

Bangkok was a constant. `lookAngles(site, rFixed)` had always taken the site as an argument, the
propagation adapters had always passed it, and `orbit3d` had always read `GT.OBS`, so the seam
existed; only the value was frozen. It is editable now, with a UTC offset, and it persists.

Two things make that safe:

- **`OBS` is never held, only read.** The old page handed `earth/orbit3d.js` the object once at
  init and mutated it in place: the scene read it every frame, and assigning a new object would
  have left the globe pinned to the old site while every number on the page moved, the worst
  kind of failure, because it looks fine. The rebuilt console goes the other way and removes the
  failure by a different route. Moving the observer builds a new site object and a new engine
  around it (`setObserver`, `src/state/engine.ts`), and the globe is given a getter, so it asks
  for the current site each time it needs it and keeps no reference to an old one; the pin is
  rebuilt and the site camera re-aimed when the site changes. The check is the same one: it reads
  the pin's own geometry back out of the scene and compares it against the new coordinates.
- **Bangkok stays the default.** `verification/gate/baseline.json` records `obs = Bangkok` in its meta,
  and `snapshot.js` runs in a fresh browser context with empty `localStorage`, so a stored site
  cannot leak into it. Reset restores the assignment's own total to the bit.

Four ways in, because the observer used to be five numbers you had to already know:

- **Search a place name.** One request to Open-Meteo's geocoder (no key, CORS open) returns the
  position, the *ground elevation*, and a real IANA timezone. Results carry their coordinates
  because two places share a name more often than not; searching "Chiang Mai" offers the city, the
  airport, and a village of the same name in Chiang Rai.
- **Type a grid square.** A Maidenhead locator, the square radio amateurs give for where a station
  stands, typed into the same box (`OK03gs`, in either case) is read on the page and asks nobody:
  `src/lib/maidenhead.ts`, written from the IARU's definition of the system (field A–R of 20° of
  longitude by 10° of latitude, square 0–9 of 2° by 1°, subsquare a–x of 5′ by 2.5′, extended
  square 0–9 of 0.5′ by 0.25′, longitude first in each pair). It takes 4, 6 or 8 characters and
  offers the square as the one result, with its size and the centre that will stand for it; the
  note says how far a station in a corner can be from that centre (5.1 km for a six-character
  square at Bangkok's latitude, 122 km for a four-character one). Picked, the centre is the site,
  at sea level, with the solar-time offset a bare coordinate gets; the height and the offset can be
  corrected under *Enter coordinates*. A locator half typed (`OK03g`) is sent nowhere either, nor
  is one with a fifth pair, a–x, which some loggers and GPS units give (`OK03gs01ab`, a square
  about 40 m by 20 m, and its nine-character half): the page reads 8 characters at most, and the
  note says to type the first eight. A four-character square has the shape of a British postcode
  district (BN11), so under it the list offers *Search places for “BN11” instead*, which asks the
  geocoder only when pressed. The head of the form names the current site's own six-character
  square, whichever way the site was set (Bangkok is OK03gs), on a line of its own under the
  coordinates; a site picked as a square, while it is still that square's centre, is named by the
  square as it was given (OK03, whose centre is the corner of four subsquares and would otherwise
  be named OK03mm, one of them). That line is there, blank, from the moment the form opens, so the
  fields and *Apply* under it do not move when the square arrives; and a field pressed or typed
  into before the form's first frame keeps the focus (the form, like every popover of the page,
  puts the focus in itself in that frame, but not when one of its own fields has it). The code and
  its words (`src/lib/text/grid.ts`, and
  `maidenhead.ts`, a chunk of its own that the rail's state now shares, below under "Sunlit or
  eclipsed now") are two chunks, about 1.7 KB gzipped together, fetched from the page's own origin
  when the form first opens (the locator's code may be there already, brought by the rail). The
  entry carries only a locator's shape (`src/lib/gridshape.ts`, two patterns), so that text with that shape waits
  for the chunk instead of going to the geocoder, and if the chunk cannot be fetched at all (a
  tab left open across a new release asks for one the server no longer has) it is held back
  under a note that says so, a four-character postcode district with it, until the page is
  reloaded. Anything else goes to the geocoder at once. A position is turned into a whole number
  of extended squares once, with one floor, and the characters are its digits, so a point on a
  cell's edge cannot fall in on one level and out on the next; 90° of latitude and 180° of
  longitude are counted in the last cell (R, 9, x, 9), since there is no nineteenth field. The
  size in the result is in whole metres under 100 m, so a square a few metres from a pole is not
  called nought wide.
- **Use my location.** The browser's own coordinates and accuracy, with the zone the device is set
  to, which for the device in your hand is the right answer and needs no request. Never in a link, renamed or not (L118).
- **Coordinates.** Folded away behind a disclosure, and kept: an arbitrary point on the Earth
  still has to be reachable, and it is the only path that works with no network at all. Its
  offset field now follows the longitude as you type (below).

The last few sites come back as chips, so returning to one is a click.

The timezone follows the site, and it is **not one number**. A site with a zone is asked for its
offset *at the instant being displayed*, so summer time is right on both sides of a transition;
a 7-day window of passes can straddle one. Each pass time is converted at the offset in force at
that pass, and the label beside it now says the same: it used to follow the clock, so after the
change London printed 03:14:51Z as "03:14:51 UTC+1". A site typed in as bare coordinates has no discoverable
zone, so the offset field follows the longitude being typed (the nearest hour of solar time)
until someone types in the field itself, and an offset typed there is taken as typed. It used to
keep the previous site's offset, and Apply passed that on: London entered by hand came out in
UTC+7, Bangkok's, under a note calling it solar time, and every local time was seven hours out.
The note now says which of the three is on screen: a zone, a solar-time estimate, or an offset as
entered. The estimate is worth replacing: China keeps one zone across sixty degrees of longitude,
so Kashgar came out three hours adrift, and India and Nepal are on half and quarter hours.

The window-start field is in the observer's time too, with its offset printed beside it. It was
in the browser's own zone, said only in its aria-label, while every other local time on the page
is the observer's: with the browser in London and the site in Bangkok it read 08:00 for a window
opening at 07:00Z, and typing 14:00 opened the window at 13:00Z, which is 14:00 nowhere the page shows.

A note under the form also says which regime the page is in: the assignment's site, where the
README's figures need the assignment snapshot to reproduce, or moved, in which case they no
longer describe what is on screen. The flat map's marker, the readout's elevation and azimuth and
the visibility section's hint follow the site as well; they were static, and said Bangkok wherever
the site had gone.

Moving to Svalbard (78.23°N) returns **0 passes**, which is the right answer and a useful check:
KNACKSAT-2's 51.6° orbit never reaches that latitude, so a site there cannot see it at all.

## Radio visibility is not naked-eye visibility

Every pass figure on these pages is **radio** visibility: geometry above a 5° mask, day or night.
The page used to say so in a disclaimer. It computes the difference now.

Seeing a pass needs two more conditions that pull against each other (the spacecraft lit while the
observer is not) and a third that the first version left out: it has to be bright enough. The
first two are why satellites are watched in the hour after dusk and before dawn, and why most radio
passes are not watchable at all. KNACKSAT-2's two highest passes in the regression baseline's
72-hour window from 2026-09-13 00:00 UTC are both radio-only, for opposite reasons: the 68.1° pass
at 18:12Z on 14 September has the sun 67° below Bangkok's horizon but the spacecraft **in
eclipse**; the 50.1° pass at 07:20Z on 15 September has it sunlit and the sun **55.8° up**.

### Lit is not the same as bright

The first version stopped at geometry, and said "naked eye: yes" whenever part of a pass was lit
against a dark sky. At LEO that is most of the answer. Further out it is none of it: an object
fades by 5·log₁₀(range) magnitudes, ten between 1,000 km and 100,000 km, and the page was calling
CLUSTER II-FM8 at 124,000 km, INTELSAT 36 at 37,000 km and MERIDIAN 10 at 12,000 km visible to the
eye, and writing "— visible" into their calendar events.

The verdict now rests on an estimated magnitude, in the usual convention. A **standard magnitude**
is an object's brightness at 1,000 km with half its face lit (the Sun 90° away, as seen from it).
The estimate scales that by range and by the phase function of a diffusely reflecting sphere,
normalised to 1 at 90°:

```
m = m_std + 5·log10(range / 1000 km) − 2.5·log10 F(φ)
F(φ) = (π − φ)·cos φ + sin φ        π face-on to the Sun (1.24 mag brighter), 0 backlit
```

φ is the phase angle, at the spacecraft between the observer and the Sun. Range and phase are taken
in the body-fixed frame, where the site is a constant vector and the Sun rotates like anything
else. **Yes** means fully sunlit, the Sun below −6° at the site, and magnitude +6 or brighter.

**The standard magnitude is the weak term.** A TLE carries no size and the catalogue carries
nothing else, so an object gets **5.0** (an intact satellite a few metres across) unless its
figure is published. Heavens-Above quotes an "intrinsic brightness" in exactly this convention, and
the page uses it for the ISS (**−1.8**), HST (**2.2**) and the Chinese station (**0.0**). Before
those went in, 5.0 called the ISS too faint on a low pass at 1,800 km, where it is around
magnitude 0. Only the convention is shared, not the phase law: Heavens-Above's own "maximum
brightness" figures (−5.6, −1.1 and −4.1, at perigee and fully lit) imply, taking the range as the
perigee height, a gain of 1.7 to 2.0 magnitudes from half lit to fully lit, where the diffuse sphere
gives 1.24. Near full phase the estimate here is the fainter of the two, by about half a magnitude.

A station is more than one catalogue entry. Each module and each visiting vehicle keeps its own
NORAD number, and while attached is published on the station's own element set: in this catalogue
ISS (NAUKA), POISK, CREW DRAGON 12, CYGNUS NG-24 and PROGRESS-MS 34 are on the ISS's, and CSS
(WENTIAN), CSS (MENGTIAN), SHENZHOU-23 and TIANZHOU-10 on Tianhe's. Looked up by number, all but the
other two CSS modules got 5.0, and ISS (NAUKA), which is what typing "ISS" and pressing Enter
loads, read **too faint** at magnitude 6.2 on the 2026-09-29 12:30Z pass that ISS (ZARYA) called
**yes** at −0.5. The figure now goes by element set. An entry with the same epoch and the same six
elements as a station's, each to within one unit in its last printed digit, is that station: the
copies are close but not byte-identical (POISK and the three vehicles carry the ISS eccentricity as
0004952 against ZARYA's 0004953), and the revolution count is each object's own.

The comparison is made on the sets as they stand and again on the embedded snapshot, where every
set was fetched together. The second is what survives a live refresh, which replaces the set of the
spacecraft on screen and no other: a docked Dragon refreshed to this week's set no longer matches
the station's snapshot copy, because the two are of different days, though it has not left. The
cost is the opposite case. A vehicle that has undocked since the snapshot keeps the station's
figure, since telling a departure from a refresh would need a current copy of the station's set as
well, and the page fetches only the spacecraft on screen.

The assumption can be wrong by several magnitudes either way, which is why it is printed beside
every estimate: "std mag 5.0 assumed", "std mag −1.8, Heavens-Above", or for a docked entry
"std mag −1.8, Heavens-Above · docked to ISS (ZARYA)". KNACKSAT-2 is itself a CubeSat, several
magnitudes fainter than 5.0 and a binocular object at best, so its "yes" passes are optimistic, and
the label is the only thing on screen that says so.

What the estimate does get right is the dependence on range and phase, and that is what separates
the cases above. Over the week from 2026-09-15, as `verification/suites/verify-optical.js` computes it:

| | Standard magnitude | Brightest estimate, lit against a dark sky | Verdicts |
|---|---|---|---|
| INTELSAT 36 | 5.0 assumed | **11.6** at 37,082 km | too faint on its one (window-long) pass |
| MERIDIAN 10 | 5.0 assumed | **8.6** at 7,567 km | too faint on all 7 |
| CLUSTER II-FM8 | 5.0 assumed | **7.0** at 3,399 km | too faint on the 9 lit ones |
| NOAA 15 | 5.0 assumed | **4.0** at 895 km | yes on 3, too faint on 6 |
| HST | 2.2 published | **1.0** at 888 km | yes on 10 of 53 |

The GEO verdict does not hang on the assumption: to reach +6 from 37,000 km INTELSAT 36 would need a
standard magnitude of −0.6, brighter than the Chinese station. MERIDIAN 10 and CLUSTER II-FM8 are
closer calls: they would need 2.4 and 4.0. NOAA 15 is the case a range term exists for: the same
spacecraft, yes on some passes and too faint on others.

Penumbra is reported on its own. A satellite in it is dimmed by an amount this does not model, so a
penumbral sample never counts towards yes, and its undimmed estimate is only a ceiling. That makes
four verdicts: **yes**, **penumbra only** (bright enough only while partly shadowed), **too faint**
and **radio only**, the same words on screen, in the CSV's `naked_eye` column and in the calendar
description. The estimate travels with them: a Brightness row on screen, an `est_magnitude` column,
and a calendar summary that ends "— naked eye (est. mag 3.1)" on yes passes and on no others.

+6 is the eye's limit under a dark rural sky. From a city, or in the civil twilight that the −6°
cut admits, the practical limit is two or three magnitudes brighter, so yes is the best case, and
the number is printed for a reader to hold against their own sky.

The row below the estimate gives the Sun's elevation and the spacecraft's illumination at mid-pass,
and is labelled **At mid-pass** to say so. It was "Sun at site", and read "spacecraft eclipsed"
directly under a yes whenever the lit stretch of the pass fell before or after its middle.

### The shadow is a cone

The Sun is not a point. At 696,000 km radius and 1.496×10⁸ km away it subtends about half a degree,
so Earth's shadow tapers and is wrapped in a penumbra that widens with distance. A cylinder is the
usual shortcut, and it is wrong in the direction that matters: it reports full shadow where there is
only partial shading.

Measured rather than asserted: walking down the anti-sun axis, the umbra closes at **1.3916×10⁶ km**,
matching `Re·d/(Rs−Re)` to within 0.000 %. A cylinder never closes at all. At 40,000 km behind the
Earth the umbra radius is 6194.8 km and the penumbra 6564.9 km, bracketing Earth's own 6378.1 km.

Umbra and penumbra are reported separately rather than collapsed. At LEO the penumbra crossing lasts
seconds (**0.25 %** of KNACKSAT-2's orbit), but it is a real state, and a satellite in it is dimmed
rather than dark.

The same code has to produce both extremes, which is the check worth having: a 51.6° LEO orbit is
sunlit **60.5 %** of the day, a sun-synchronous METOP-B **71.4 %**.

### One bug this found, which was not hypothetical

Solar elevation comes from `asin` of the cosine of the zenith angle. With the site *at* the
sub-solar point that expression is sin² + cos², which rounds to 1.0000000000000002 and takes `asin`
straight to **NaN**. Not a corner case: the sub-solar point crosses Bangkok's latitude twice a year.
It is clamped, and the check that caught it (the Sun must be exactly overhead at its own sub-point)
is kept.

What survives is 8.54×10⁻⁷ degrees, and that is the formulation, not the code: `asin` has a diverging
derivative at ±1, which is precisely where that test sits, so a double's 2×10⁻¹⁶ becomes √(4×10⁻¹⁶)
≈ 1.1×10⁻⁶ degrees. Three milliarcseconds, at the one point on Earth where it is worst.

### One duplication deliberately kept

`src/scene/orbit3d.ts` (the old `earth/orbit3d.js`) carries its own copy of the solar position for
the directional light, one that leaves out the obliquity's slow drift, about 0.004°. It is a
standalone renderer that has to work without the page, and the two are used for different things.
The library's own copy, `src/lib/core/sun.ts`, is stated once, as `sunEci`, with `subsolar`
expressed in terms of it. Merging the two was planned for the rewrite and declined
(`CHANGES-FROM-LEGACY.md`, row 2): the globe is held to the old page's pixels, and its light is
part of them.

### Sunlit or eclipsed now

The pass facts give the shadow at mid-pass. The answer rail gives it at any instant: under
*Elevation at Bangkok now* and the countdown, the rail's "now" section has a block of four figures
at the clock's instant (`#nowstate`, `src/components/rail/NowState.svelte`), each with a word on
what it is:

- **Sunlight**: *Sunlit*, the whole Sun in view; *Penumbra*, part of the Sun hidden; or
  *Eclipsed*, in the Earth's shadow. This is what explains a spacecraft that fades in the middle
  of a pass and is gone before it sets: it has gone into the umbra.
- **Range rate**: how fast the distance from the observer is growing, *+3.982 km/s receding*, or
  shrinking, *−0.188 km/s approaching*. It is the figure the Doppler shift is worked out from.
- **Speed**: the length of the velocity SGP4 gives, in its own inertial frame (TEME), *7.700 km/s
  relative to the stars*: the figure the globe's orbital elements layer draws as v, which a reader
  without WebGL now has too. It is not the speed relative to the turning Earth, which is lower for a prograde
  orbit and higher for a retrograde one by up to the frame's own speed there, ωr, 0.49 km/s at
  400 km over the equator.
- **Below it**: the Maidenhead grid square of the sub-satellite point, six characters, with its
  latitude and longitude (*CI53rl, 6.51° S 128.55° W*).

Nothing in it is new arithmetic (`src/lib/analysis/live-state.ts`). The engine propagates once,
with `fix`, and every figure is read from that state by code the page already runs: the
sub-satellite point by the engine's `subPoint` (what `sampleMs` does after the same `fix`), the
range rate by its `rangeRateAt` (what `rangeRateMs` does), the grid square by the observer form's
`toLocator`, and the shadow by the optical code's `sunlitState`, which is what `opticalAt` asks of
the same state. While the clock plays, the shadow is tested at most once a second of the clock: at
real time, once a second, while the figures beside it follow every tick. A LEO spacecraft takes 8 s
or more to cross the penumbra (the Sun is half a degree across, and the orbit turns about 0.065° a
second), so a second is finer than the state changes; a seek of a second or more, or another
spacecraft, tests it again at once. A paused clock's instant is always tested itself: what a pause
shows stays on the page for as long as the pause lasts, and a student who stops the clock to see the
moment a spacecraft fades must not be shown the shadow of up to a second before it. Like the
elevation beside it, the block is repainted on the clock's tick, ten times a second while the clock
plays and never while it is paused.

The block, its words (`src/lib/text/now-state.ts`) and its code are a chunk of their own, 1.1 KB
gzipped with 0.2 KB of stylesheet, which shares the grid square's code (`maidenhead.ts`, 0.7 KB)
with the observer form. It is asked for when its place in the rail first comes into view: at once
on a desktop, when the sheet is first opened on a phone. Its height is kept while it is on its
way, so nothing under it moves when it comes. The entry grew by under 0.2 KB gzipped, for the place
and the request.

`verify-optical.js` puts the clock, to the millisecond, in the middle of the longest umbra in the
window, of the longest sunlit stretch and of a penumbra crossing (found at 10 s and then 0.25 s
steps; the test surface's `seek`), and the block must name the state `opticalAt` gives there, in
its words, tested at the clock's own instant. Its range rate and speed are worked out again from the
test surface at that instant, and its grid square by a Maidenhead encoder written in the suite. The
shadow test is counted through the optics the page calls (the test surface hands out the live
object, `__gt.optics`): none while the clock is paused, and no more than one a second of the clock
while it plays at real time, with the figures following the ticks. A pause pressed while it plays,
and a scrub of a third of a second while it is paused, must each leave the shadow tested at the
paused instant itself, the state `opticalAt` gives there. The block's own code is not on
the test surface: imported there as well, it would be split into a chunk of its own, one more
request for every visitor. `tests/lib/live-state.test.ts` holds it to the engine's and the optics'
own calls instead.
