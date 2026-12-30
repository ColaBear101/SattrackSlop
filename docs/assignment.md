# The assignment, worked for KNACKSAT-2

[Back to the README](../README.md#documentation)

## The assignment

Select a satellite from CelesTrak's Earth Resources group and build a web program that reports its
orbital elements, plots a day of ground track, and totals its visibility from Bangkok above a 5°
mask. Parts (a), (b) and (c) below work it for KNACKSAT-2, which is **not** in that group (see
**Satellite**).

## Satellite

**KNACKSAT-2** (NORAD 67683, international designator 1998-067XZ) is a Thai CubeSat. That
designator is the giveaway: `1998-067` is the ISS, so KNACKSAT-2 was deployed from the station
and shares its 51.63° orbit at roughly 360 km, not a sun-synchronous one.

**KNACKSAT-2 is outside the brief.** It is not in CelesTrak's Earth Resources group:
`verification/fixtures/resource.txt`, a copy of that group's 167 element sets, has no entry for it, and it
came into this catalogue from SatNOGS rather than from a CelesTrak group (see [**Data
provenance**](data-provenance.md#data-provenance)). The figures in (a) to (c) are correct for KNACKSAT-2, but they are not an answer
from the group the brief names. KNACKSAT-2 stays the page's default. The page no longer says so
over the answer (the old one did, in a note headed "Outside the brief"); this is where it is said,
and the glossary's entry "Earth Resources group, the brief" says it again.

```
KNACKSAT-2
1 67683U 98067XZ  26255.31192122  .00056149  00000-0  48789-3 0  9995
2 67683  51.6258 213.5681 0007959 152.6345 207.5073 15.68476422 33916
```

Epoch: **2026-09-12 07:29:09.993 UTC** (day 255.31192122 of 2026).

Every figure quoted on these pages is computed from *that* element set, with the window opening
at its epoch, so the numbers stay checkable. The live page does neither: it fetches a newer set on
load (see [**Staying current**](staying-current.md#staying-current)) and opens the window at the reader's clock, so what it shows
will differ, as it should. The line under the headline total says which window and which set it
used, so two readers an hour apart can see why their numbers disagree.

To reproduce those figures on the page, open it with `?tle=embedded`, the **assignment snapshot**
link in the answer rail's *Source* tab, under the element set's two lines. That keeps the embedded
element sets, asks no source for a newer one, and opens each spacecraft's window at its own epoch.
The observer has to be Bangkok too: a site you moved to is remembered, so press *Reset to Bangkok*
in the observer's panel (the chip in the header) first if you did. KNACKSAT-2 then reads
899.7 s over 2 passes ("15 min 00 s in view over 24 h from 2026-09-12 14:29 UTC+7 … Element set
epoch 2026-09-12 07:29Z, embedded").
`verification/suites/verify-refresh.js` checks it, with a newer set on offer that must not be asked for.

The picker is the page's title, at the top left: press the name and it opens a search over **2,158
spacecraft** by name or NORAD ID: type `knack`, `noaa`, `iss`, or `25544`. A name or number that
starts with what was typed comes first, then one that contains it elsewhere, as on the old page. After
them come the ones found word by word: each word typed, with everything but letters and digits taken
out, is looked for in the name taken apart the same way, so `iss zarya` finds ISS (ZARYA), `ao91`
AO-91 and `knacksat 2` KNACKSAT-2; a word of digits may also be the whole NORAD number without its
leading zeros, so `007530` and `oscar 7530` find OSCAR 7 (07530), and `landsat 9` does not list
LANDSAT 8 for the 9 in its 39084. A letter or digit of any script counts, and full-width letters
read as the plain ones: a Thai or Cyrillic word must be in the name like any other, so `ดาวเทียม 2`
finds nothing in the catalogue, whose names are all in Latin letters, and Enter opens the planner
with it as the orbit's name, while your own orbit ดาวเทียม-ไทย is found by `ดาวเทียม ไทย`. These
come in the same order as the rest: a name that starts with the first word before one that only
holds the words, so `iss.` lists the two ISS modules before AAC-AIS-SAT-1. Last come the ones
found by **another name**: many spacecraft are known by a name the catalogue does not carry, an
AMSAT designator or a mission's own (AO-7 is listed as OSCAR 7, SO-50 as SAUDISAT 1C, FO-29 as
JAS 2, and RS-44 under the rocket stage it rode on, BREEZE-KM R/B), and the picker also looks in
the names SatNOGS DB keeps for them, so `rs44`, `rs-44` or `RS 44` finds BREEZE-KM R/B and `so50`
SAUDISAT 1C. There, each word typed must begin a word of the name (`iss` is not looked for inside
*Mission*), and a name that is the whole query comes first, so `ao7` lists OSCAR 7 (AO-7) before
FUNCUBE 1 (AO-73). The row says which name matched, *matches RS-44*, in the option, after the
catalogue's name. The names are a file of the page's own (see [*Other names, from the same
database*](doppler-and-radio.md#other-names-from-the-same-database)), asked for the first time something is typed, and nobody else is asked anything. Until
they have come, a first query nothing else matches is not yet answered: the list does not say that
nothing matches, and does not offer the Plan row as the choice. Enter on it waits for them, and then
acts on that query only: if you have typed on, or closed the list, it does nothing, and your next
Enter decides. Rows they bring after a query has been answered come before the Plan row, which
stays chosen if you had chosen it. Your own orbits are found by name,
never by their placeholder number, and never by another name. A spacecraft
SGP4 has down at the clock's instant when the list is opened carries a mark beside its number,
*decayed now*; it is still listed, and still picked like any other (see [*When the object is no
longer there*](staying-current.md#when-the-object-is-no-longer-there)).
Everything on the page recomputes on selection.

The star beside the name (on a phone, at the end of the line under it, after the age chip) puts
the spacecraft on screen on your **watchlist**: press it (from the name, Tab reaches it, and Space
or Enter presses it), and the picker, opened with nothing typed, lists the spacecraft you watch
first, under *Watched*, in
the order you starred them, then your own orbits, then the catalogue without them. What you type
is still answered in the search's own order, with no group. The star is a toggle button named
*Watch*, so a screen reader says whether it is pressed; pressed again, it takes the spacecraft off.
Up to 50 are kept, and a press on a 51st puts nothing on and says so under the bar. Your own
orbits have no NORAD number, so they have no star. The list is kept in your browser under
`gt.watch`, as the NORAD numbers, written when you press the star and at no other time; the last
one taken off leaves nothing stored. Another tab of the page follows a change at once (the browser
tells it). Nothing is fetched for a watched spacecraft: the list only orders the picker. The
press is a chunk of its own, asked for at the first one; reading the list is in the entry.

## (a) Orbital elements at epoch

| Element | Symbol | Value | Where it comes from |
|---|---|---|---|
| Semi-major axis | a | **6741.908 km** | SGP4's Brouwer value, recovered from the Kozai mean motion |
| Eccentricity | e | **0.0007959** | line 2 cols 27–33 (leading decimal implied) |
| Inclination | i | **51.6258°** | line 2 cols 9–16 |
| RAAN | Ω | **213.5681°** | line 2 cols 18–25 |
| Argument of perigee | ω | **152.6345°** | line 2 cols 35–42 |
| Mean anomaly at epoch | M | **207.5073°** | line 2 cols 44–51 |

The TLE holds five of the six as they are. It does not hold the semi-major axis, and getting that
right takes more than one line of algebra. All six are SGP4 *mean* elements: the theory's averaged
orbit, with its periodic terms taken out. They are not the osculating elements of the instantaneous
two-body orbit, and that gap, 6 km in a here, outweighs the 512 m correction worked out next.

The obvious route is Kepler's third law applied to the TLE's mean motion:

```
n = 15.68476422 rev/day × 2π / 86400 = 1.140651e-3 rad/s
a = (μ / n²)^(1/3),  μ = 398600.4418 km³/s²   →   6741.396 km
```

**That is not the value SGP4 works with.** The mean motion in a TLE is a *Kozai* mean motion, and
SGP4's theory runs on Brouwer's mean elements. The two are different mean-element conventions, and
their mean motions differ by a term of order J2. SGP4 converts
the Kozai value to Brouwer's during initialisation and recovers the Brouwer semi-major axis from it,
and that is the value the page shows:

```
a = 6741.908 km            (SGP4's Brouwer mean value, on WGS-72 where the theory is defined)
naive form, against it:      −512 m
```

The difference depends on inclination through a (3cos²i − 1) term, so it nearly vanishes at 54.7°
and is largest for equatorial and polar orbits. KNACKSAT-2, at 51.63°, is a best case.
Across the 2158-satellite catalogue the median difference is **2.95 km**, the largest **6.38 km**.

Neither number is the semi-major axis of the ellipse the spacecraft is on at the epoch. Convert
SGP4's own position and velocity there to two-body elements (on its μ = 398 600.8 km³/s²) and the
osculating orbit has a = 6747.93 km, e = 0.0012452 and ω = 83.03°, against the mean 6741.908 km,
0.0007959 and 152.63°; its a moves 12.1 km over one revolution. The page lists these under the mean
elements. At an eccentricity this small ω and M are each poorly defined, and only their sum, the
argument of latitude, means much: the epoch sits 0.14° past the ascending node in the mean elements
and 0.00° in the osculating ones. The 512 m is a real correction, because SGP4 does not use the
naive form, but it is small beside the 6 km between the mean and osculating a.

Derived: nodal period 91.75 min, measured node-to-node rather than as 86400/n, which runs 3.7 s
long. Altitude 358.0–383.8 km over one revolution, taken from the propagation rather than from
a(1∓e) − Rₑ. The mean-element form gives a swing of 2ae = 10.7 km and misses two things of the same
size. The orbit radius itself varies 19.5 km, because SGP4's periodic terms move it: 8.3 km of the
excess is J3's long-period eccentricity term and under 1 km is J2's short-period one. And altitude
is height above the WGS-84 ellipsoid, whose surface under the track is 13.2 km lower at ±51.8° than
at the equator. The two combine, by phase, into the swing above. On a highly eccentric object the
mean-element form also returns a perigee altitude *below the surface*.

These figures are for a window starting at the epoch. The page measures the period and the apsis
altitudes over the first revolution of whatever window is set (by default one starting now), so
its figures move a little with the window, and it says so under them.

For a near-equatorial object in deep space the node-to-node period is not a usable number. At
i = 0.03° the latitude being timed never exceeds a few hundredths of a degree, and the Moon and Sun
move it by as much. With the window at the regression baseline's start, 2026-09-13 00:00 UTC, GEO
objects in the catalogue below 0.3° measured anywhere from 1307 to 1543 min against a sidereal day
of 1436.07 (GOES 18: 1461.4); started at each object's own epoch, the low end is 724 min (ASTRA 2G),
about half a revolution. LEO orbits are unaffected even at 0.23°, because J2 is symmetric about
the equator; SGP4 applies lunisolar terms only past 225 min. For deep-space orbits below 1°, and
wherever no two nodes are found, the page shows the Keplerian 2π√(a³/μ) from SGP4's a instead and
labels it "Kepler period": 1436.13 min for GOES 18. The apsis altitudes there are still sampled
over one node-to-node interval, because the regression baseline is built on it, so the page gives
that interval's length and the fraction of a revolution it covers instead of calling it one
revolution, and does not set a radius swing from half an orbit against 2ae.

The drag term `ndot = .00056149` is three orders of magnitude larger than a sun-synchronous imager's. At
360 km the atmosphere is still biting, and this element set goes stale fast.

## (b) Ground track

24 hours from the epoch, SGP4-propagated, sampled every 10 s (8641 points), drawn on an
equirectangular projection with Natural Earth 110 m coastlines. TEME → ECEF by Greenwich mean
sidereal time → geodetic sub-satellite point on WGS-84. The track breaks at the antimeridian.
Segments where Bangkok has the spacecraft above 5° are overdrawn thicker and in a second colour.
A time scrubber moves the spacecraft along the track and re-renders the day/night terminator.

At 51.63° inclination the track is a band between ±51.8° geodetic latitude: the orbit plane bounds
geocentric latitude at the inclination, and geodetic latitude runs about 0.2° higher up there.
Bangkok at 13.75°N sits well inside it, unlike a near-polar track that crosses the tropics
almost vertically.

The inclination card reads that reach off the drawn track and gives each reason it differs from i,
both measured on the same samples: geodetic against geocentric latitude, 0.18° here, and the actual
plane against the mean i, 0.02° here. At LEO the second is SGP4's periodic terms, which a mean
element averages out. In deep space there is more to it. The i in the element set is the mean
inclination *at the epoch*, and SGP4 moves the mean inclination itself at a steady rate under the
Moon's and Sun's pull, so a fortnight later the mean in force is a different number, and near the
equator that drift can be most of the inclination. In a 24 h window from 2026-09-27 00:00 UTC,
GOES 18's plane peaks at 0.008° against the element set's 0.035°. At that instant, 14.9 days after
the epoch, SGP4's own mean inclination is 0.007°, and the periodic terms put the plane 0.001°
above it. ASTRA 2G in the same window goes the other way: its mean has risen to 0.029°, and the
periodic terms hold the plane at 0.002°. At its epoch there is no drift yet, and its plane sits at
0.001° against a mean 0.024°. So the card works out the mean in force where the track peaks from
SGP4's own rate, and credits the periodic terms only with the rest: for MMS 1 over a week from the
same date, 0.9° of periodic terms on 0.1° of drift. The card reads the track only when the window
holds a whole revolution. MMS 1's period is 85 h, so a 24 h window holds about a quarter of one,
and the arc in it reached ±11.5° in the case that found this. For such a window the card gives the
plane's osculating tilt at the window start, about ±74° (a geocentric figure, as the plane's bound
is) and says how far the arc got, in geodetic latitude like the map.

## (c) Visibility from Bangkok (13.75°N, 100.52°E, 5° mask)

**Total cumulative time in view: 899.7 s = 14.99 minutes**, 1.04 % of the day, over **2 passes**.

| # | Date | AOS (UTC) | LOS (UTC) | Duration | Max elevation | Min range |
|---|---|---|---|---|---|---|
| 1 | 2026-09-12 | 09:02:12 | 09:09:47 | 7m 36s | 45.1° | 505 km |
| 2 | 2026-09-12 | 18:48:18 | 18:55:42 | 7m 24s | 40.0° | 538 km |

Fewer passes than a polar satellite but much better ones: both climb above 40°. The low orbit is the reason for both: a 14.5° access footprint means the
spacecraft must pass close overhead to be seen at all, but when it does, it is only ~500 km away.

Elevation is scanned every 4 s and each crossing of the 5° mask is then bracketed and bisected to
1 ms, so the total is not quantised by the scan. The scan has to be finer than the shortest pass
worth reporting: bisection only refines a crossing it has already bracketed, so at a 10 s step a
6-second pass is invisible.

The page dates each pass in UTC, as the table above does, and a local time that falls on another
calendar day carries that day. It used to tag times with "+Nd" counted in whole 24 h periods from
the window start, which begins at whatever the clock said, so a pass at 03:07Z the next morning
had no tag, and "+1d" could mean two calendar days on. A pass already above the mask when the
window opens, or still above it when the window closes, is marked `*`: its AOS or LOS there is the
window edge, not a horizon crossing, and its duration counts only the part inside the window. A
geostationary spacecraft is the whole-window case, and the countdown says it is still up at the
window end rather than that it sets. After the window's last pass the countdown searches the 48 h
beyond the window for the real next pass. It used to count down to the window's first pass as if
the ground track repeated every window, which in the case that found it was 66.6 minutes late and
promised 74.2° for a 19.7° pass.

In the rail the pass list is grouped by the observer's own calendar day of each pass's AOS, under
a header that stays at the top of the rail (or of a phone's sheet) while that day's passes scroll
under it. The rows still lead with the UTC date, so the header says it is the local date and names
the offset: "Thu 15 Oct local date, UTC+7". Each time under it is at the offset in force at that
time, so on the day a site's clock changes the header names both, with the wall time the second
starts: "UTC+0, then UTC+1 from 02:00" in London on 29 March. Where summer time starts at midnight,
as at Santiago, Havana or Beirut, the wall clock never reads 00:00 that night, and the day starts at
the change. Under it is the Sun at the site that day, "Dark until
05:47 · Sunrise 06:09 · Sunset 17:59 · Dark from 18:20" for Bangkok in mid-October. Dark means the
Sun 6° or more below the horizon, the end of civil twilight, which is where the naked-eye test below
calls the sky dark: a pass outside those hours is radio only whatever the spacecraft does, which is
most of any list, and the header shows why at a glance. Near the poles it says "Sun up all day",
"Sun down all day", "Dark all day" or "Never dark" rather than leave a gap. The times come from the
page's own Sun, the almanac model the shadow test uses: its elevation is read every 10 minutes and
each crossing of 0.833° below the horizon (sunrise and sunset, which allow for refraction and the
Sun's half-width) or of 6° below is bisected to a second. The Sun's highest and lowest points of the
day are found as well, so a Sun that dips through the horizon and back between two readings, as it
does at Svalbard in the days the midnight sun ends, is not missed. They are shown to the minute, for
a level horizon: against the NOAA Solar Calculator's equations they agree to within 11 s at Bangkok
and at Svalbard (78° N) on every date tested (`tests/lib/sun-times.test.ts` holds a table of NOAA's
values, and `verify-timeline.js` checks each day of a week against
`verification/reference/noaa-sun.js`, the same equations). The code and its words are a chunk of
their own, 1.5 KB gzipped, fetched once there are passes.

With the clock inside the window, the rows of passes already flown at the clock's instant are grey
and the pass in view at it has its number ringed, and a line under the list says what they mean.
The clock is the transport's, which can be scrubbed, sped up or paused, so unless it is running at
real time within 5 s of the wall clock (the live Doppler line's rule) the line says the grey rows
were "flown before the clock's instant" and "The clock is on sim time, not now." A paused clock is
never now, however close to it it stopped, since nothing repaints a paused page: the line turns at
the pause. A screen reader hears the same words on each grey or ringed row, as its description,
since the grey and the ring are colour and shape. A row given the focus under a day's header is
scrolled out from under it. Nothing in a row's own text, label or title changes, so the
old page's words are still compared as they were.

The list can be filtered. *Filter*, over it, opens a panel with three tests, each off until it is
chosen: the lowest peak shown (any, 10°, 20°, 30° or 45°, compared as the row shows the peak, to the
whole degree, so a row that reads 30° is kept by 30°), only the passes the naked eye can see
(the verdict the facts under the sky plot give the whole pass, "Naked eye: yes": fully sunlit
against a dark sky at magnitude +6 or brighter; a pass bright enough only in partial shadow is left
out), and only the passes that rise between two times of the site's day, or outside them. The hour
is the AOS at the site's offset at that instant, so it follows a change of summer time; the offset
printed beside the time fields names both when the site's clock changes inside the window ("UTC+1,
then UTC+0 from 10-25"). A span that ends earlier than it starts runs past midnight: 18:00 to 06:00
is the night. A time field left empty shows the time still in force once it is left. It filters the
list and nothing else. The mask stays at 5° and the analysis is the same one: the minutes in view,
the count, the countdown, the passes marked on the timeline, the report's table and the exports
still count every pass, and a row shown keeps its number and selects the same pass. The line under
the list speaks only of the grey and ringed rows that are shown. A line under the button says how
many passes are shown and by what ("Showing 6 of 25 passes: peaking at 30° or more."), and says so
when the selected pass is one of those hidden, whose sky plot and facts stay on screen. The choice
is kept in the browser, written only when it is changed; *Show every pass* removes it. On a phone
the panel opens inside the answer sheet, and Escape shuts the panel first and the sheet only at the
next press. The bar is a chunk of its own, 2.2 KB gzipped, fetched once there are passes, and the
panel another, 1.8 KB, fetched at the first press. `tests/lib/pass-filter.test.ts` holds the rows
kept to the peaks the rows show and the passes' own verdicts and hours, and `verify-timeline.js`
checks the rows on the page against the analysis for each test, by their own index.

The selected pass is drawn on a sky plot, in the rail under the pass list and beside the pass table
in the report: a polar plot, north up, the zenith at the centre and the horizon at the rim, with the
arc from AOS to LOS and a dot at its highest point. While the clock is inside that pass the plot
also shows where the spacecraft is, a dot in ink ringed as the map rings it, and draws the stretch
already flown faint, as the AR view's radar does. Press a pass in the list, which stops the clock at
its culmination, or scrub into one, and the dot is there; play the clock and it moves along the
arc. The dot is where the engine puts the spacecraft at the clock's instant: propagated to that
instant, as the "Elevation at … now" figure is, not read off the stored samples, which near the top
of a pass are degrees apart. The flown stretch is counted in the arc's 91 samples, so it grows a
ninetieth of the pass at a time, about every 5 s for a seven-minute pass at real time. Outside the
pass the plot is the old page's, pixel for pixel. Nothing is drawn that does not change: the plot is
drawn once and kept, and each tick of the clock (ten a second while it plays) lays it down again and
draws only the dot; it is drawn afresh only when the flown stretch grows by a sample. A plot out of
view, the report's copy below the fold or the rail's in a closed sheet or behind another tab, is not
drawn until it comes into view. The clock publishes no ticks while it is paused, so nothing is drawn
again while it stays paused: a paused plot is drawn once, when a pass is chosen or the clock is
moved, and again only when it comes into view or changes size or colours. The code is a
chunk of its own, under 1 KB gzipped, which the page fetches the first time the clock is inside the
pass on screen. `verify-timeline.js` stops the clock 60 % of the way through a pass and reads the
canvas: the dot's pixel in ink where the plot's projection puts the engine's azimuth and elevation,
the flown stretch no longer in the arc's colour, the stretch still to come unchanged, and no other
pixel different from the plot outside the pass, which it is again once the clock leaves (a pixel at
the edge of the stretch still to come may be up to 5 levels off: that stretch is drawn as a path of
its own, and its anti-aliasing can come out a level or three apart). It counts
the drawing calls too: none in a second paused, and playing at real time one laid-down picture and
one dot a tick, with the plot itself drawn only as the stretch grows and the report's copy, out of
view, not drawn at all. The old page drew the arc alone.

Geometry only: no refraction, terrain or link budget, and no daylight/eclipse condition (this is
radio visibility, not naked-eye). Refraction is the largest unmodelled term: at 5° it is about
9.9 arcminutes, which adds roughly **8.4 s (+0.93 %)** to the total and moves each horizon crossing
by about 2 s. Worth knowing when reading a figure quoted to 0.1 s.

## How the Earth numbers are checked

An independent second implementation (own WGS-84 ECEF→ENU elevation, own TLE column parsing,
own Kepler-third-law semi-major axis, own Kozai-to-Brouwer conversion) was cross-checked against
this one:

- The five elements read straight from the TLE agree to better than 1e-12 relative. The
  semi-major axis, the period and the apsis altitudes are now taken from SGP4 rather than from
  mean-element algebra, for the reasons in section (a), so they deliberately differ from the
  harness's naive values.
- The semi-major axis the page does show is checked on its own. The harness re-derives SGP4's
  un-Kozai step from Spacetrack Report #3 on WGS-72 and compares it with the value
  `src/lib/core/propagator.ts` hands the page (the harness reaches it through the library bundle
  that `npm run build:shims` makes): they agree to 2.7e-16 relative across all 167 element sets
  in `verification/fixtures/resource.txt`. Until that check existed, nothing independent looked at the
  number on the card; the naive-against-naive comparison above passed whatever SGP4 did.
- Topocentric elevation agrees with `satellite.js` look angles to 2.6e-10 degrees over 200
  samples across the day, and with a from-scratch WGS-84 topocentric implementation to 1.1e-9
  degrees over 24 h: floating-point noise, no systematic bias.
- The visibility total is stable to 10 milliarcseconds across scan steps of 10 s, 5 s, 1 s and
  0.25 s, and the culmination solver matches a 200 000-point brute force to 0 ms.
- A brute-force check, dumb on purpose, of 86 400 one-second samples, counting those above 5°:
  - KNACKSAT-2: **899 s in 2 runs** vs this program's **899.7 s in 2 passes**

  The gap is the expected quantisation of a 1 s counter against millisecond-precise AOS/LOS.
- Both sides run the same SGP4 bytes. The harness propagates with `verification/reference/satellite.min.js`,
  the `satellite.js` 6.0.1 file the old page loaded from cdnjs under an integrity hash. The
  rebuilt page loads nothing from a CDN: it bundles `satellite.js` 6.0.1 from npm, and the harness
  requires `package.json` and `package-lock.json` to name exactly that version and the sha512 of
  its tarball recorded in `verification/suites/verify.js` (check 5a; three.js r128, which the globe's
  palette is tuned to, is pinned the same way). `tests/lib/satellite-parity.test.ts` proves that
  the npm build and `verification/reference/satellite.min.js` give the same bits, on every element set in the
  catalogue and a spread of instants. A bumped version or a swapped tarball fails the check, and a
  build that gave other bits would fail the parity test, so the second implementation cannot drift
  onto a different build from the page it is checking. The gate, which loads the built page, would
  already notice a build that moved the numbers; the pin also refuses one that leaves them alone
  and does something else. The lunar track console, which still loads three.js r128 from cdnjs, is
  held to the hash of the bytes npm ships for it (check 5b).

Run it yourself, on the rebuilt page: `npm run build:shims` once, then
`GT_TARGET=new node verification/suites/verify.js`.
