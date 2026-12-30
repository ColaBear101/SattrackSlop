# The sky through the phone

[Back to the README](../README.md#documentation)

The console says when a pass happens and where to look ("68° NE"), and outdoors that still
leaves the reader turning a compass bearing into a direction in the sky. On a phone or a tablet
the stage's row of tabs has one more button, **AR**, which does it for them: the rear camera's
picture, full screen, with the sky drawn over it where the phone points. It is offered that way
where the primary pointer is a finger, `(pointer: coarse)`. It is not a camera position of the globe, and sits at the right of the row of tabs
rather than among the camera buttons, so it is there on the Map tab too. Beside it a second
button, **Radar**, opens the same view with no camera (**The radar view**, below).

Under a mouse (L90) the same button opens the same view with no camera and no sensors: the sky,
the pass, the spacecraft and the radar drawn over a painted sky (L91, below), opening on the spacecraft
while it is up, else on the top of its next pass, else south. A drag turns the view, the wheel
fits the lens, the arrow keys turn it 5° (1° with Shift), and Escape closes it. North is true
north, with no compass to correct, so the North row says the view is turned by hand. Nothing is
asked for, so the view's chunk is fetched at the first press, never before. The Radar button,
which follows a phone, stays a phone's.

Drawn over the picture, back to front: the ground below the horizon, lightly shaded; elevation
rings every 15° and meridians every 30°; the horizon with a tick every 10° (the 5° mask, once drawn
dashed above it, is not drawn since L92, nor the radar's ring since L93; the Target row says when the spacecraft is under it);
the compass points; the Sun; the current or next pass, with a mark every minute (or as many
minutes as keep it to fifteen marks) on the observer's clock, its direction of travel and its
highest point; the spacecraft; and, when the thing to find is off the screen, an arrow on the edge
with the words "turn right 30° · up 12°", "turn round", or, looking nearly straight up, where
"right" means nothing, "face SW (226°) · 34° above the horizon". While the spacecraft is below the
horizon and a pass is coming, the arrow points at where it will rise instead: "KNACKSAT-2 rises
here at 18:36, in 00:05:03". The colours keep the globe's meanings (cyan the spacecraft, orange
in view from the site, pink the mask) and, over a camera picture, are the same in either theme.
The title says whose sky it is: "Sky over Bangkok". Under it the readout gives the view's
direction, where north came from, the declination applied, the clock, the target and the pass.
Held sideways, a phone's sky is 390 px tall, so the readout is a column a third of the width down
the left, clear of the middle (half the width, the first way it was tried, covered the spacecraft),
with only the rows that pointing needs; North and Declination are left to the phone held
upright. In the lower right a small radar shows all of the sky, and where the phone points in it
(**The radar**, below). Four tools, **Snap**, **Aim**, **Radar** and **Align**, are buttons in the
readout's row, which held sideways on a wide enough screen move up into the top bar (**The radar**
says where, and why). The view needs no WebGL, and stays offered when the globe falls back to the
flat map.

## Asking

Two permissions, the motion sensors and the camera, from one tap (the radar view asks for the first
alone), and the order is not free. On an iPhone `DeviceOrientationEvent.requestPermission()` asks
only while the tap is still the current user gesture, and WebKit carries that across an `await`
only for a few kinds of work, of which `getUserMedia` is not one: asking for the camera first and
then for motion loses the motion prompt. So the tap asks for motion first and the camera second, in
the same task, and only then waits for either, as WebKit's own engineers advise for two capture
requests. Starting the camera inside the tap has a second use: in WebKit that is what lets a camera
declined earlier be asked for again.

`requestPermission` existing does not mean iOS. Chrome 152 has it too, and answers "granted"
there while the motion-sensor setting stays at its default of Allow. Firefox and Samsung Internet
have none, and give events to anyone who listens. Nothing sniffs the browser.

Only a secure page gets either: Chrome delivers orientation events only to one, and Safari 26.4
does not even define `DeviceOrientationEvent` over http. An https page qualifies, and so does
localhost; `file://` did too, but the Earth console no longer opens from disk. A copy of the page
served over plain http from a laptop to a phone does not qualify, and says so, with the https
address. Every refusal has its sentence, and a refused camera is not fatal: a drawn sky stands in
for the picture and the view says why: declined, no rear camera, in use by another app, or only a front camera (whose
picture would be of the reader, under a sky drawn for the direction behind the phone).

The drawn sky (L91, `src/lib/ar/skypaint.ts`) is what the view paints behind its lines whenever there
is no camera's picture, on a phone and under a mouse alike: the air coloured for the Sun's height at
the observer and the instant shown (blue by day, deepest overhead, pale at the horizon and bright
round the Sun; the orange and violet of twilight, warm on the Sun's side; night), the ground below
the horizon lit to match, and once the Sun is well down the page's own star catalogue (the globe's
sky data, HYG to V 5.5, fetched the first time a dark enough sky is drawn), faded into the twilight
and the murk at the horizon. The atlas (below) places them, precession and all; should its chunk not
come, they are placed by sidereal time alone, a third of a degree out.
The Moon (L92) is drawn in it too, by day and by night: from the Moon pages' ephemeris
(`lib/core/moon`, fetched the first time a drawn sky is painted), seen from the observer with its
parallax (up to a degree), its disc at its true size, its phase the ephemeris's lit share, and its
lit side turned to the Sun as the screen shows it, with its name beside it.
It is a picture, not a measurement; Snap takes it with the rest. A declined
motion prompt on an iPhone comes back only once Safari has been closed and reopened, and the
sentence says that. A camera that answers after the view has been closed is stopped at once.

## Which way the camera points

The W3C angles are an intrinsic Z-X′-Y″ rotation, R = Rz(α)·Rx(β)·Ry(γ), from the device's axes to
East-North-Up, and the rear camera looks along the device's −z. The camera's direction is always
taken from the matrix, never from α: held upright, β is 90° and α and γ swing together through
180° for the smallest wobble, and two different triples describe one pose; the check proves
that (α, β, γ) and (α+180, 180−β, γ+180) agree to 1.6e-15 over 2000 poses.

Turning the phone sideways turns the picture, not the view. The screen's rotation comes from
`window.orientation` where there is one, because iOS 16.4 reported `screen.orientation.angle` in
the opposite sense to every other engine, and a home-screen app on iOS 26 has been reported stuck
at portrait; where the reported angle contradicts the window's own shape, the edge gravity says is
up is used. A marker in the middle of the screen is blind to all of this, since it is in the middle
whichever way the picture is turned, so the check holds the phone sideways both ways and measures
the horizon instead: level to within 0.01 px across 20°, with east to the right.

## Which way is north

Every platform gives **magnetic** north, and none corrects it.

| | Where the heading comes from | Accuracy reported |
|---|---|---|
| Chrome, Samsung Internet, Firefox 110+ (Android) | `deviceorientationabsolute`, from the rotation vector: magnetic | no |
| Safari and every browser on an iPhone | `webkitCompassHeading`, magnetic, beside an α whose zero is arbitrary | ± degrees, negative when invalid |
| No compass | α relative to wherever it started | — |

The iPhone is the awkward one. Its α comes from Core Motion's gyro-only frame, zeroed wherever the
phone happened to face when motion updates started, and drifting slowly after that; north arrives
separately, as the compass heading of the phone's portrait top edge. The two are tied by an
offset, heading − (360 − α), which is exact for the top edge whenever the phone is less than
upright. What Apple does not document is which axis that heading follows once the phone *is*
upright, or tipped back at the sky, which is how AR is used; one developer reports it
flipping towards the camera. The page samples the offset only where that cannot matter (within 60°
of flat, or at 60° to 85° of tilt where the top edge's and the camera's readings of the heading
agree to 2°) and holds it, without re-reading, while the phone points up. The cost is stated on screen: an
iPhone raised straight to the sky starts on "Finding north: tip the phone towards flat for a
moment", with only the horizon, the mask and the rings drawn, since those need no bearing.
Samples are averaged on the circle, refused while the phone turns faster than 20°/s (the compass
lags the gyro), and while the compass says it is uncalibrated or worse than ±25°; a reading that
disagrees by more than 20° is believed once it has held for 1.5 s of usable samples in a row. The
average runs in the time its own samples cover, so after half a minute with the phone held up, the
first sample taken on lowering it is one sample among many, not a new bearing. Coming back to the page starts
again, since Core Motion re-zeroes when its updates restart.

With no compass at all, the view turns with the phone and says it is not tied to north, and the
reader drags the drawn sky round until the drawn Sun sits on the real one. If a compass reading
arrives later it takes over and the hand turn is cleared.

A phone held still is silent: Chrome sends an orientation event only when an angle changes by
0.1°, and since Chrome 153 it suspends them whenever the page is hidden, covered or out of focus, and
possibly, though that is not measured here, while a permission prompt is showing.
That is why there is a timeout only for the *first* reading, started once both prompts have been answered,
and no alarm for silence after that.

## Declination

True azimuth = magnetic azimuth + D, with D east of true north positive. D comes from the World
Magnetic Model 2025 at the observer, for today by the wall clock, not the console's clock, since it
corrects the compass in the reader's hand now. `src/lib/ar/wmm.ts` reproduces all 100 rows of
NOAA's test file to within 0.005° in declination and inclination (the file prints them to 0.01°),
and the twelve rows of NOAA's separate table to the 0.01° it gives them to. At the end of
September 2026 (decimal year 2026.74), at sea level:

| | D |
|---|---|
| Bangkok | 0.66° W |
| London | 1.20° E |
| New York | 12.46° W |
| Seattle | 14.88° E |
| Cape Town | 26.80° W |

In Bangkok the correction is smaller than the spacecraft's marker, which is exactly why leaving it
out would be easy to miss from there. In Cape Town the check moves the observer, aims the phone,
and finds that without it the view faces 26.8° away from the spacecraft. How far that is on the
screen depends on how high the spacecraft is, since an azimuth offset shrinks by the cosine of the
elevation, so the check does not leave it to the day it runs: it sets its own clock and moves it
along the pass to where the spacecraft is about 35° up (the culmination, when the pass never gets
so high). There, in the last run, the marker was 335 px off centre, off a 34.6°-wide portrait frame
altogether. Before the suite set its own clock the pass it aimed at depended on the day: in the run
this was written from, a 77° culmination, 85 px off centre; at a low pass, off the frame
altogether. The model expires at 2030.0, after which the view still uses it and says so.
Near the magnetic poles, where the horizontal field is under 2000 nT (NOAA's "blackout zone"), a
compass is no guide at all, and the view says that instead of applying a figure.

## The lens

No web API reports a camera's field of view. Phone main cameras are 24 to 28 mm equivalent, 71.6°
to 63.4° across a 4:3 sensor's long side, and the view assumes 68°. Behind `object-fit: cover` on
a phone held upright the picture's height is the sensor's long side, so on a 390×844 screen a
1080×1440 stream gives a focal length of 625.6 px: a view 34.6° × 68.0°, 10.9 px per degree at
the centre. A 10° compass error is 110 px. A pinch, or the lens slider under *Align*, sets the
lens, which is kept for next time; the readout says "assumed" until it has been.

Compass error is the larger term: 5° to 10° outdoors after calibration is typical and 20° is
common, worse near a car, a steel desk or a magnetic phone case, so a sideways drag turns the drawn
sky by hand, divided by the cosine of the elevation so that the sky follows the finger, and the
*North* line says by how much ("turned +4.0° by hand"). The turn is forgotten on every open,
because the error changes with the place and with what metal is nearby.

## The sky atlas

Until L115 the view knew the sky as a backdrop: dots for stars, and the Moon. It is now an atlas a
reader can ask, drawn over the camera's picture at night and on the drawn sky at any time it is
dark: the page's 2,865 stars with their names (420 have one of their own, and the rest a letter or a
number), the 88 constellations with their figures and borders, the Sun, the Moon and seven planets,
the Milky Way, 184 galaxies, clusters and nebulae (Messier's 110 among them), the radiants of twelve
meteor showers while each is running, and every bright satellite overhead (below). Four buttons at the
left edge, five on a phone with a camera, work it, and the radar view has none of them. Over the live
camera by day nothing is added unless you ask for it: there is no star to match one to.

*Tapping* a thing says what it is, in a card that takes the readout's place: where it is now, when
it rises, stands highest and sets, how bright and what it takes to see it, and what is particular to
it (a planet's distance, disc and light time, Saturn's rings and which side of them shows, the
Moon's phase, a star's distance and class, a constellation's stars and deep-sky objects, a shower's
rate and peak). For a thing already past its highest that is the time it *was* highest, and a time on
another day there says so. A planet or a star beside the Sun is said to be too close to it to see. Within 30 px the nearest wins, a bright thing counting as nearer than a faint one;
where nothing is that near, the constellation the point is in answers, by Roman's table of the
borders. A finger that moves more than 8 px, or stays longer than 0.6 s, is a drag and chooses nothing.

*Find* looks anything up by name: a star by its name, its letter ("alpha lyrae", "α Lyr") or its
number, a constellation, a planet, an object by any of its names ("m31", "NGC 224", "Andromeda"), a
shower, and any spacecraft the page's own picker knows, by name, by number or by SatNOGS's other names
for it. What people call things works too: "north star", "big dipper", "southern cross", "seven
sisters", "hubble", and "iss" is the station first. With nothing typed it
lists what is up now, brightest first, the showers that are running, and the satellites that can be
seen from the site in the next 24 hours, in its own time. What is chosen is named on the sky, or pointed at with the same words as
the spacecraft ("turn left 40° · up 12°") when it is off the screen, and *Go to when it rises* moves
the clock there when it is down. Under a mouse *Centre* turns the view to it.

*Time* moves the page's one clock: ten minutes, an hour or a day at a press, twelve hours either way
on a slider, and 1×, 60× or 600×. *Go live* undoes it. *Layers* takes any of seven things off the
sky, and its eighth, *By day too*, draws the stars and the satellites in daylight, over the camera as
well; at its foot are the sky's sources, with a link to `public/sky-licences.txt`, their terms and
notices. *Night* turns the whole screen red, the camera's picture and the search with it, which keeps
the eye's dark adaptation; what is written is then in colours that are full of red, since through the
glass nothing else is left of them. *Camera* puts the drawn sky in the
picture's place and back. The layers and the red screen are kept in `gt.arsky`, written when the
reader changes one, and removed when all are as they came.

*Zoom in*, on the card of the Moon, a planet or a deep-sky object, narrows the lens until it can be
seen for what it is, up to 3,000 times, on the drawn sky: Jupiter with its belts and four moons,
Saturn with its rings, Venus as a crescent, the Moon with its own face, turned and lit as it is at
the instant (the page's map of it, `moon-1024.jpg`, fetched then), and the 38,617 fainter stars of the
realistic globe, to magnitude 8. On a phone the view is held on the thing while it is zoomed in,
since a hand cannot hold a twentieth of a degree, and a drag or *Zoom out* gives it back. The wheel
goes on narrowing past the lens's 45° the same way, and so does a pinch, which on a phone with a camera
changes the zoom alone: the lens setting belongs to the camera's picture. Over that picture there is no
zoom, since it has the camera's scale.

*Line up on it* mends the compass. A phone's heading is a few degrees out, and more beside a car or a
steel rail, and lining the sky up by dragging needs something to line it up with. Over the camera's
picture, choose the Moon, the Sun, or a planet or a star of magnitude 2.5 or brighter, hold the real one on the cross in the middle of the
screen, press *Set*, and the sky is turned by the difference: the same turn by hand as *Align*'s,
said on the North row, and forgotten at the next opening. It is offered between the horizon and 75°
up (nearer the zenith a sideways turn no longer moves the picture sideways), and says when the tilt is
out by 2° or more, which it does not change.

**The satellites (L116).** The console follows one spacecraft, and an evening shows many more. The
first time the sky in the view is dark, or *Find* is opened, the page asks CelesTrak for its *visual*
group, the 150 or so brightest objects, in one request (`src/lib/net/visual.ts`), and keeps it three
hours, in `gt.arsats`, after which it is asked for again if the view is still open. It is asked for by
the page itself, there being no route for it on the cache API; a refusal is not followed by another
request for ten minutes, and the copy kept before is used meanwhile. Under `?tle=embedded` the catalogue's own are used and nobody is asked. Each one above the
horizon is drawn where SGP4 has it, a dot with a tail while the Sun is on it and a hollow ring in the
Earth's shadow, by the console's own engine, shadow cone and magnitude estimate, so nothing here is a
second opinion about any of them. A set more than a fortnight from the instant shown is not run, but
the console's own spacecraft is shown where the console has it, with a word on how old its set is.
Tapping one says how bright, whether it is lit and until when, and when it sets; *Track it* puts it on
screen in the console, keeping the time, with the set the sky was drawn from where that is newer than
the console's, so nothing is asked for again, and the address then names it.

The passes *Find* lists are the stretches in which a satellite is at least 10° up, in sunlight, no
fainter than magnitude 6 by the estimate, and the observer's Sun at least 6° down: from when it comes
into sight to when it goes, and how it goes (sets, into the shadow, into the dawn). Ten are shown, the
brightest, in the order of time; a pass that the end of the 24 hours would cut in two is left out. The search is run 5 ms a frame while the list is open, so that the
sky keeps moving under it. Where the spacecraft on screen in the console goes into the Earth's shadow
on its pass while the sky is dark, the pass is marked with the time.

**Where things are drawn.** `src/lib/sky/frame.ts` turns a J2000 direction to the observer's east,
north and up by the IAU 1976 precession, the mean sidereal time and annual aberration. The planets are
Simon et al.'s mean orbits with their periodic terms (1994, as in ERFA's `plan94`), with light time and
the observer's parallax, and Mallama and Hilton's magnitudes (2018), as in the Astronomical Almanac;
Jupiter's moons are Meeus's short method; the Moon is the console's own (L75). A shower's radiant moves
east by about a degree a day, and is drawn where it is on the day.

| Against | What | Largest difference |
|---|---|---|
| Skyfield with JPL's DE421, three sites, six instants from 2012 to 2044 | four stars | 25″ |
| Skyfield, the same | Jupiter, Saturn, Uranus | 2′ |
| Skyfield, the same | the other planets | 45″ |
| Skyfield, the same | the planets' magnitudes | 0.04 |
| Skyfield's almanac, Bangkok and London | rising and setting of the Moon and the planets | 1 min |
| SGP4 at every instant | a satellite between two answers 5 s apart | 0.01° |

Left out: nutation (17″), UT1 less UTC (13″ at most), the stars' own motions, and refraction, which
lifts a star by half a degree at the horizon and a tenth of one 10° up. Nothing else the view draws has
refraction, and stars lifted past the horizon, the Sun and the spacecraft would be out of step with
all of them; the rising and setting times do have it, as an almanac's do, so a thing that has just
risen is drawn a little under the drawn horizon. All of this is far under what a phone's compass gets
wrong. The satellites' brightness is the console's estimate, which can be wrong by several magnitudes
([*Lit is not the same as bright*](observer-and-naked-eye.md#lit-is-not-the-same-as-bright)), so a listed pass is one worth looking for and not a promise.

The tables (`src/lib/sky/atlas-data.ts`, 104 kB) are baked by `scripts/bake/bake-sky-atlas.py` from files
kept outside the repository, each held to its sha256; its header says what is whose. With the
controller (`src/lib/ar/atlas.ts`) and the maths they are one lazy chunk, `atlas`, 65 kB compressed,
fetched when the view opens and never before. Should it not come, the view is the one it was.

## The radar

The picture shows a few tens of degrees of sky, 34.6° × 68.0° on a phone held upright, and the
spacecraft is often outside it. The pointer on the edge says which way to turn, but not how the
rest of the sky lies round the reader. So there is a **radar**: all of the sky as a small
polar plot, north up, the zenith at the centre and the horizon at the rim, with the spacecraft's dot
on it and, in blue, a crosshair at the azimuth and elevation the rear camera points to (or the
phone's top edge, by *Aim*, below). A reader who
has turned the wrong way sees the dot on the far side of the disc from the crosshair, and turns until
the crosshair is on it; the spacecraft is then in the middle of the picture. It is the plot the
console draws for the selected pass (`src/components/rail/draw-sky.ts`) with the same geometry, r = R
(90 − el) / 90 with east to the right, made smaller, so a pass reads on it as it does in the rail's
Passes tab.

What is on it: a disc of dark glass, so that it reads over a daylit sky and over a black one; rings
at 30° and 60°, spokes every 45°, the horizon as the rim (the mask's pink dashed ring is not drawn since L93), and N, E,
S and W round it. The pass is the one the picture draws, the current one or the next: its line in the
pass's colour (gold, `#E8BC5A`), the stretch already flown faint, its two ends at 5° up
labelled AOS and LOS, and its highest point a small ring. The spacecraft is a dot in the pass's
colour once it has cleared the mask and cyan between the mask and the horizon, and the only solid
dot on the plot, so that the ring is not taken for it; nothing is drawn for one below the horizon,
where the plot has no place for it. An end of the pass that the analysis window cut off, and not the
horizon, is starred, as the picture's own labels star it: AOS* or LOS*. A pass that is up for the
whole of the window of a spacecraft that hardly moves has both ends at nearly one point, and the two
labels sit on one another; that is accepted, and the console's own plot does the same. Pass and
spacecraft are at the view's clock, so on a rehearsed pass (see **The clock and the observer**) the
radar and the picture show the same moment. It leaves out the console's ring labels and what the
picture has besides: the Sun, the minute marks and the pointer. The crosshair is a ring with four arms in a dark casing, drawn last, so that
nothing covers it. It is not worked out again: it is the pose the picture has just been drawn for,
after the declination, the hand turn and the smoothing, so the two cannot disagree. Nor is it more
accurate than the picture: with no compass it is no more tied to north than the picture is (see
**Which way is north**), and a 10° compass error puts it 11 px out round the rim of a 156 px radar,
where it puts the sky 110 px out in the picture. Pointed below the horizon, it stays on the rim at
its azimuth, at 60% strength and with a broken ring. Pointed more than 85° below it, within 5° of
straight down, where the readout says "straight down" too, it is not drawn at all: the azimuth there
is only the direction of a small tilt, and swings right round the rim with the tremor of a hand, so
a crosshair would spin where the reader has nothing to follow.

It is two fifths of the screen's short side, from 112 px to 200 px: 156 px on a 390 px wide phone,
where the disc is 126 px across and a degree of elevation is 0.7 px, and 200 px on a tablet. Held
upright it sits at the right, 12 px in from the edge, with its foot 8 px above the top of the
readout, so it rises, at once, when the Align panel or a longer line makes the readout taller. It
does not come down with a readout that shrinks by a line or two, which is what happens when the
pointer's words leave the Target row or a pass's text wraps another way: a radar that dropped and
rose with every such change would bob under the eye of a reader who is bringing the crosshair onto
the spacecraft, so it stays at the height it had. A fall of more than 40 px, which is the Align panel
closing, is followed, and so is any that keeping the height would cost the radar its room. Held
sideways it sits at the foot of the screen at the right, where the Align panel is, and gives way
while that is open.

It is not drawn before the first reading, since there is no pose to show; not in the failed state,
where there is nothing to point with and the screen is for the reason; and not where there is no
room, which is when its top edge would come within 8 px of the foot of the title bar or of the
status line, whichever is lower. That is measured against where the bars end, however long
the status line is. On a short phone with Align open, and the three or four lines of the sentence
that says the phone is not where the observer is, the room for labels is so squeezed that they fall
back to the whole screen; the radar is then left out, and not drawn under the status line, where
there is least room for it. On an iPhone that is still *finding north* the camera's azimuth means
nothing, so the radar has no crosshair then, as the picture draws only the horizon and
the rings; the disc, the pass and the spacecraft are drawn all the same, since none of them depends
on where the phone points, and the reader can see where to look while tipping the phone towards
flat.

It takes no touch (`pointer-events: none`): a drag across it turns the sky by hand, as a drag
anywhere does, and a pinch across it still sets the lens. Its box is one of the places the view's
labels keep clear of, and the pointer on the edge of the screen, which when the spacecraft is off to
the lower right would end up under it, slides along the edge of the safe rectangle to whichever side
of the radar is nearer and stops 8 px clear of it, still pointing the way; if neither side has room
it stays where it was. The pointer's words, and the spacecraft's name, which are kept inside the
safe rectangle when nothing else fits, are not kept over the radar either: they are moved off its
box, along their own row to the left of it, else above it. Nothing else is moved for it, so with
the radar hidden the labels are placed as they were. The **Radar** button, one of the view's four
tools (below), hides and shows it, outlined in the crosshair's blue while it is on (`aria-pressed`
says so too). The choice is kept: hiding it writes `gt.arradar` = `0` to `localStorage` and showing
it again writes `1`, it is read at every opening, and a reader who has never pressed the button has
nothing written and gets the radar. Where storage is refused the radar is on at every opening.

The four tools are **Snap**, **Aim**, **Radar** and **Align**, in that order (the next three
subsections are about the first two and the radar view), and with *Go live*, when that is shown,
they are the readout's row of buttons. Held sideways, a column a third of the width has no room for
four, as it had for three, so on a screen 640 px wide or more, and under 541 px tall, they stand in
a row in the top bar, in the middle between the title block and *Close*, where nothing else is;
*Go live* stays in the column. The title block's width is held to 100% − 350 px to leave them
theirs, so that a long site name wraps its second line, the position and *Use my location*, and
does not go under them (the checks use a 24-character name). Under 640 px wide the tools stay in
the column, which cannot then also hold the whole readout: it is held below the title block, its
text scrolls under a cap, and the buttons stay where they are, closed up (a 4 px gap, 8 px of
padding at each side, no letter spacing) as the three were. In the radar view the Radar button is
not there, since that is the view, and there are three tools. Two limits are known and accepted.
The band the tools need in the top bar is sized for the default text size, and a large system font
can make them reach the title block. And in the radar view the plot can change size when a status
line comes or goes: it is never put under the status line, and the room it has is measured against
where the bars end.

The blue, `#3D8BFF`, is a colour the view had not used for anything else: cyan is the spacecraft
(`#55D1E7`), gold the pass, pink the mask. The crosshair is brought onto the dot, so when the two
overlap each must still be told from the other: the blue differs in hue from the gold the dot has
above the mask and is deeper and bluer than the cyan it has below it, the dot is solid where the
crosshair is a ring and arms (and the pass's own highest point is a ring, so that the dot is the one
solid thing on the plot), and the crosshair is drawn last.

Most of each frame is not drawn again. The radar is a canvas of its own, drawn in the view's loop
after the picture's sky, at the device pixel ratio the picture uses, capped at 2. The disc, its
rings, spokes, mask, horizon and letters are painted once, on a layer of their own, and laid down
with one `drawImage`, and painted again only if the size, the pixel ratio, the mask or the colours
change. The pass is a layer too, painted again when it changes or when another of its samples has
been flown. A frame that would come out as the last one is not drawn at all: the crosshair and the
spacecraft are compared to a tenth of a degree, which is at most 0.11 px on the screen at the rim of
a 156 px radar (0.14 px at 200 px), and while the phone is held still and the spacecraft has not
moved that far the canvas is left as it is.

## The radar view

The radar answers *which way do I turn*, and for that it needs the phone's pose and the
spacecraft's, not the camera's picture. So the view can be opened without the camera: a **Radar**
button, to the left of AR in the stage's row of tabs, offered on the same terms (a finger for the
primary pointer, the view's chunk brought in before the button is). It opens the same full-screen
view in a second mode. Only the motion sensors are asked for; the camera is not, by the tap or by
*Try again*, no stream is ever opened, and the video is not shown. Nothing is drawn over a picture:
the sky's canvas stays in the page, because the controller measures the screen by its box, and
stays empty. The title says *Radar over Bangkok*.

The radar is the page here, and not a corner of it. It takes the room between the foot of the top
bar and the top of the readout (beside the readout's column when the phone is held sideways, and
beside the Align panel while that is open), centred in it, and as large as the room allows up to
420 px: 366 px on a 390 × 844 phone, 351 on a 375 × 667, 190 on a 320 × 568. It is drawn in a unit
`u`, the side over 156 held between 1 and 2.2, which scales its lettering, lines and marks, and the
horizon is at R = side/2 − 15u: 150 px from the centre of the 366 px plot, where the corner inset's
is 63. (The inset is drawn in the same unit, so 1 from 112 to 156 px and 1.28 at a tablet's 200.) It
is there from the moment the view opens, with the pass and the spacecraft and no crosshair, since
neither needs the phone's pose; it is left out only when the view has failed or there are not 96 px
for it.

What is gone is what only a picture needs: the lens (no slider, no *Reset lens*), the drag that
turns the sky by hand and the pinch that fits the lens, and the hint that says so. The readout's
first row, which the AR view calls *View* and ends with the lens, is *Aim*, and says where the phone
is aimed and by what ("249° WSW · 20° up · camera"); the Target row ends with the words that steer,
"turn right 30° · up 12°", "turn round", and "on target" within 2° of the spacecraft in azimuth and
in elevation (2° of angle, looking steeply up). They are
what the AR view's pointer on the edge of the screen says, said about the aim, since there is no
edge to put an arrow on (with the spacecraft below the horizon and a pass coming they point at
where it will rise, and say nothing at that point itself). Align stays, for a compass that is off;
its pair of buttons, which move the drawn sky a degree in the AR view, turn the crosshair a degree
about the plot's centre, ↻ 1° clockwise and 1° ↺ anticlockwise, since there is no sky to move.
A phone held upright and no more than 700 px tall drops the North and Declination rows, as it does
held sideways, so that the plot has the room.

Where the AR view's sentences would be wrong here, the radar view has its own. A page that is not
secure says *The radar needs a secure page* and gives the https address; a device with no motion
sensor says the radar needs a phone or a tablet; a request that throws says to tap Radar again;
with no compass, or near a magnetic pole, it says to open Align and turn the crosshair until it is
on something whose bearing is known, where the AR view says to drag the drawn Sun onto the real
one. No sentence of a failed radar view sends the reader to the AR view, the AR button or the
camera, which are not what they opened.

**Why a mode of the same view, and not a second one.** Everything that makes the radar right is in
the controller: which of three streams of orientation to believe, the iPhone's compass and the
places its offset is sampled, the declination, the hand turn, the smoothing, the page's clock and
observer, the history entry that makes Back close the view, the inert page behind it, the globe
left undrawn, the screen kept awake. A second controller would carry a second copy of each, and a
difference between two copies is a fault that nobody sees until a phone is in a reader's hand. So
the radar view is `open({ mode: 'radar' })`: a `data-mode` on the view's root, which the style
sheet reads to hide the video, the lens and the corner inset's switch, and some two dozen lines of
`arview.ts` marked `CHANGED (radar view)`. Closing it puts the focus back on the Radar button, and
the checks open and close each of the two views between the other's to see that neither leaks
into it.

**The permission is still asked inside the tap.** One permission in place of two does not change
the iPhone's rule (**Asking**): `requestPermission()` is answered only while the tap is the current
user gesture. So the chunk is there, and the controller initialised, before the button is shown;
the tap only calls `open`; and the one request the radar view makes is made in the click itself,
synchronously, before anything is awaited; the check finds it in the log before `click()` has
returned. *Try
again* after a declined prompt asks again inside its own tap, and a browser with nothing to ask
for (Firefox, Samsung Internet) is asked for nothing and the view runs.

The Radar button is 44 px high and about 50 wide. Under `(pointer: coarse)` the stage's *Report ↓*
link gives up 60 px of its right to make room for it (56, with less padding, at 340 px and
narrower), so that at 320, 360, 390 and 768 px the link, the two buttons and the tabs cross
nothing and the page is no wider than the screen.

## Aim: the camera or the head

The crosshair shows where the rear camera points. That is right for a phone held up to the sky and
no use to one laid flat, which looks at the ground, where below −85° the crosshair is left out. A
phone held like a compass, or laid on a table, has another end that points somewhere useful: its
top edge. So there is a switch among the tools, **Aim: camera** or **Aim: head**, in the AR view
and the radar view alike, and the radar's crosshair follows what it says. In the radar view the
first row and the words that steer follow it too. In the AR view the picture and the sky drawn over
it stay the camera's, as they must, and the View row adds where the head points ("… · head 302°
WNW · 59° up").

The head is the phone's own top edge, the device's +y axis, whichever way the screen has turned,
and not the screen's up. Held upright the head points at the zenith and the camera at the horizon;
laid flat, face up, the head points along the horizon, at 360° − α, since α grows
counter-clockwise (α = 40 is a head at 320°, north-west), as a compass needle does. The screen's up
is a different edge of the phone each time the system turns the picture, which it does at a moment
of its own choosing, so a crosshair that followed it would jump by 90° with the phone where it was.
The head is the phone's, the same in all four rotations of the screen: the check takes one pose with
the screen turned through 0°, 90°, 180° and 270°, and wants the same head each time to 0.01°. The
floor of 85° below the horizon applies to the head as it does to the camera: a phone upside down,
its top edge at the ground, draws no crosshair, and the row says *straight down*. Near the zenith
the head has no azimuth, and the crosshair sits at the plot's centre (a phone held upright says
*straight up*), which is accepted.

The choice is kept in `gt.araim`, as `head` when the reader has chosen it and `camera` when they
have chosen it back; it is written on the press and by nothing else (opening, using and closing
the views writes nothing), and anything else found there is the camera. The button keeps the width
of its longer label, so that its neighbours do not move under a finger when it changes.

**The head has a smoother of its own.** The view smooths the pose before it draws it: the camera's
axis and the picture's up are blended, with a time constant that follows the speed of the vector
being held, 0.12 s below 20°/s and 0.03 s from 90°/s up, so that a still phone is steady and a
sweeping one does not lag. Taking the head out of that smoothed pose is wrong exactly where the
head matters: a phone laid flat and spun barely moves the camera's axis, which goes on pointing at
the ground, so the smoother takes the phone for still and uses its slowest constant while the head
sweeps the horizon. Measured in a model (the page's own smoother, stepped at 60 Hz, a phone laid
flat and turned about the vertical at 180°/s) the head taken from the camera's smoothed pose
trailed its true direction by about 20° and the camera's axis by nothing. So the head is smoothed on
its own, by a second smoother that holds the head, with the camera's axis (square to the head) for
its up, and takes its time constant from the head's own speed; in the same model it trails by about
4° at 180°/s. Both are snapped when the screen turns and reset wherever the pose is reset. The
suite settles each pose before it reads it and does not time a spin, so that figure is the
model's, not a check's. A phone laid flat and spun with Aim: head sweeps the crosshair round the
rim like a compass needle, and that is what it is for.

## Snap

**Snap**, the first of the tools, takes one picture of what the screen shows, without the buttons,
and hands it to the reader. It is in the AR view and in the radar view, and is dimmed until the
first reading arrives, since before it there is nothing to take a picture of; it is dimmed again
after a failure, and while a picture is being made, which includes the time the share sheet is
open, so that a double tap makes one file.

**What is in it.** With the camera live it is a JPEG, quality 0.92, of the screen's size at the
view's pixel ratio, which is the device's up to 2 (780 × 1688 on a 390 × 844 screen at a ratio of 2,
and the same at 3): the camera's picture laid as
`object-fit: cover` lays it, cropped to the screen's shape and not letterboxed, the sky over it and
the radar at its box. Without a camera picture (the radar view, or a camera that is declined or in
use) it is a PNG of the sky as drawn (in the AR view over the drawn sky, L91) and the radar, on the dark ground `#05090C` where nothing is painted. A strip
of three lines of light text on a dark band goes along the foot: the spacecraft and where it was
("KNACKSAT-2 · 122° ESE · 30.7° up · 670 km", or how far below the horizon); the observer's name,
coordinates and the view's instant in UTC ("Bangkok · 13.75° N 100.52° E · 09-13 08:00:40Z · sim
time", or *live*); and where the phone is aimed, by which aim ("Camera 122° ESE · 31° up", "Head
302° WNW · 59° up"). With no compass the aim line ends "· no compass": the status line that says
north is a guess is not in the picture, and the bearing would read as a fact. A line too wide for
the picture is set smaller, down to 72% of its size, and squeezed only after that. Held sideways
the radar stands 12 px up from the foot, where the strip would cover the plot, so the strip goes
along the top when the radar reaches into the foot and there is room above.

The file is `sattrack-sky-<site>-<yyyymmddThhmmssZ>.jpg`, or `sattrack-radar-<site>-….png` for the
radar view. The instant is the moment the picture is made, by the browser's clock (the caption's
is the view's own, which on a rehearsed pass is the pass's), and the site's name is cut down to what
a file name can hold: ASCII, lower case, single hyphens, 24 characters at most, *site* if nothing
is left, so that nothing a reader types into the observer's form can make a path
(`../../Etc/Passwd` is `etc-passwd`).

**JPEG or PNG.** A camera's picture is a photograph, which is what JPEG is for. The sky, the radar
and the words are thin lines and letters on a flat ground, which JPEG rings round and PNG keeps
exactly (the suite's pictures of that kind are about 130 KB at 780 × 1688). So the type follows
what the picture holds: a JPEG when there is a camera's picture in it, with the lines drawn over it
at its quality, and a PNG when there is not.

**Where it goes.** Where the browser has a share sheet that takes files (`navigator.share`, with
`canShare` saying yes to this file) the picture is handed to it, and what is chosen there, Save
Image, a message, a cloud drive, is the reader's: the page does not see it. A reader who closes the
sheet has cancelled, which is not an error and is not said. Where there is none, or the browser
refuses (a share that throws anything but a cancel, `canShare` saying no, or no `canShare`), the
picture is a download into the phone's own storage: a link made inside the view, since the rest of
the page is inert while the view is open, clicked and removed at once, and its address let go after
30 s. The status line says which, "Picture shared.", "Picture saved as <the name>. Look in this
phone's downloads." or "The picture could not be made (why).", in a place of its own above the
camera's standing message and *Use my location*'s answer, which a save must not hide behind. A
picture being made when the view is closed is dropped: nothing is handed over, and nothing is said
when the view is opened again. The focus comes back to the button afterwards, if it was on the
button when the picture was asked for, nothing has taken it since and the view is still open (a
disabled button drops it to the page, where Escape no longer reaches the view).

**What the page now says about the picture.** The view used to say that the camera's picture is
never drawn into a canvas, read back or captured. That is no longer true, and what is true is this.
The picture is drawn once, when the reader presses Snap, by one `drawImage` of the video into a
canvas that `snap.ts` makes for the purpose, which is never put in the page and is let go once the
picture is encoded. The view's own canvases, the sky's and the radar's, which are drawn every frame,
never hold it. Until Snap is pressed nothing draws, reads back or captures the picture, as before.
The page sends the file nowhere: it makes no request in the press (no fetch, XHR, beacon or socket)
and stores nothing (not in `localStorage`, session storage or a database), and the file is in the
page only as the blob it hands over and, for a download, the address of that blob, which is let go
after 30 s. What happens after that is the reader's choice, the share sheet's where there is one.
The caption carries the observer's name and coordinates, and the UTC instant, into the file the
reader keeps: after *Use my location* the coordinates are the phone's own, to a hundredth of a
degree, and Snap then puts them in every picture.

These claims are kept by `verification/suites/verify-ar-snap.js`, with a census of the ways a picture can
be used (**What is checked**, below), and `tests/lib/snap.test.ts` (17 tests) holds the file's
name, the cover rectangle, the order things are drawn in, where the strip goes, the 72%, the three
ways of handing over, and the aim vector.

## The clock and the observer

There is one clock. Opened on the present at 1×, the view stays on it: the console's clock is
capped at a quarter of a second a frame, so a phone locked and unlocked would otherwise come back
behind, and whenever the clock is more than a second from the present the view puts it back.
Opened on a scrubbed or sped-up clock, it
draws that instant, says "sim time · the sky at 09-30 01:54:51Z, 12h 47m ahead · not the sky
above you now", and offers *Go live*, which puts the clock on the present at real time, moving the
analysis window only if the present has left it; a pass can be rehearsed on the real sky that way.

The observer defaults to Bangkok, wherever the reader is. When the phone's time zone differs from
the observer's by an hour or more the view says so ("The sky is drawn from Bangkok, and this
phone keeps UTC+1. If you are not there, every direction here is wrong"), and *Use my location*
moves the observer to the phone through the same path as the console's own. It cannot tell two
cities in one zone apart, which is why the title always names the observer.

## What it costs

While the view is open the WebGL globe draws nothing and its labels are not laid out (the check
counts no render calls in 20 frames under the view, and some within 20 frames of closing), and the
screen is kept awake, since a phone held up to the sky is not being touched. Closing it, by
*Close*, Escape, the phone's Back or leaving the page, stops the camera and removes every listener
it added. The view never draws the camera's picture into the sky's canvas or the radar's, reads it
back or captures it; **Snap** draws it, once, for the one picture the reader asks for, into a
canvas of its own. The view keeps up to four choices in `localStorage`, each written only when the
reader makes it: the lens (`gt.arlens`, by a pinch, the slider or *Reset lens*), whether the radar
is shown (`gt.arradar`, by *Radar*), what its crosshair follows (`gt.araim`, by *Aim*) and what the
atlas draws (`gt.arsky`, by *Layers* and *Night*); beside them it keeps the bright satellites' element
sets it fetched (`gt.arsats`, used for three hours). *Use my
location* goes through the console's own path, which saves the observer there as well, and which
never writes it into the address bar.

## What is checked, and what is not

`GT_TARGET=new npm run ar` checks the maths in node (the frame against the spec's worked poses,
2000 random ones, the projection, the Sun against a separate derivation, the iPhone's compass
fusion, the ticks, and the magnetic model against NOAA) and then drives the production build,
served over http, in Chromium phone contexts with the permissions, the camera, the page's
visibility and the sensors mocked, on a clock of its own (see [**Running it**](running-and-checks.md#running-it)): the order the tap
asks in, the marker on the spacecraft to about 1e-12 px, the pointer's words, every refusal's
sentence, the phone held sideways, the globe paused, closing by *Close*, Escape and Back, an iPhone
finding north, the radar, the radar view with its aim switch and its four tools (below), a phone in
London with the observer in Bangkok, and a phone with no WebGL. Snap has a suite of its own, after
these. It was run against three deliberate faults, and each was caught: the declination's sign
flipped fails 10 of its checks, the camera asked for before the motion sensors fails the order check,
and the screen's rotation ignored fails both sideways horizons, 220 px out of level. Its events are
synthetic, so it proves the maths and the wiring, not a phone's sensors. What only a phone can show
is left to a checklist: on iPhone Safari, an iPhone home-screen app, Chrome for iOS, a Pixel's
Chrome, Samsung Internet and Firefox for Android, covering the first tap, a refusal and Try again, a
declined camera, locking and unlocking, turning sideways, pointing at the Sun and at a landmark of
known bearing, and, for the radar, whether it can be read in sunlight; for *Aim: head*, whether a
phone laid flat and turned follows a real compass's needle; for Snap, what each phone's own share
sheet offers for a file (the suite's is a stand-in that records the call, and its camera is one
colour); and what a notched iPhone's safe-area insets do to the tools held sideways (the suite's
phones have no insets).

The suite has 278 checks and takes about five minutes (5 min 21 s in its last run on its own, nearly
eight in one run of the whole set). 120 of them also run on the old page, which
has no radar: the maths in node (46), the phone (55), the iPhone (5), a phone in London (10), no
WebGL (2) and the desktop (2). The other 158 run on the rebuilt page alone, the radar's part (67)
and the radar view's (91). `GT_AR_ONLY=radar` runs the maths and the radar's part alone, in about
half the time, and `GT_AR_ONLY=radarview` the maths and the radar view's part. The radar's plot is
written out in the checks (its side, its transform, its colours), not read from the code, and what
is compared with it is the radar canvas's own pixels as well as where the page says it drew: the
disc, the crosshair and the spacecraft; the crosshair on the rim below the horizon and left out
within 5° of straight down; the highest point a ring and the spacecraft the one solid dot; AOS* and
LOS* on a pass the window cut off at its start and at its end; where the radar is held upright and
held both ways sideways, and that on a small phone, with Align open, and under a status of four or
five lines, it is clear of every bar and control or is not shown; its height as the readout grows
and shrinks; the pointer and its words off it; the *Radar* button and what it keeps; and that the
radar never reads the camera's picture. Seven of its rules were each taken out of a scratch copy of
the build in turn, and each was caught: the crosshair left out beside straight down, the starred
ends, the hollow ring, the room the bars leave, the height it holds, the words moved off it,
and the one row of buttons held sideways (when the three buttons were the column's; the same rule
for the four is one of the fifteen below).

The radar view's part (the button; the camera never asked for; the radar as the page; its states
and failures; the words; the aim; an iPhone; the four tools held sideways) is worked out in the
suite as well, and above all the head's direction, from the W3C angles themselves: the device's +y
axis for Rz(α)·Rx(β)·Ry(γ) is [−sin α cos β, cos α cos β, sin β], and the camera's is minus the
device's z. Those are compared with what the page aims along for eight poses (upright, laid flat at
two headings, tipped back 30° and 60° and forward 45°, rolled, and rolled the other way up),
and, for one pose, through the four turns of the screen; for a flat phone with a hand turn; and on an
iPhone before and after it has found north. The part holds that one tap on Radar asks for the motion sensors and never for the camera
(the call log, the streams, the video's source, every pixel of the sky's canvas, and a census of the
usual ways of using a picture, which stays empty), that opening, using, failing, retrying and
closing the radar view write nothing to storage, and that the AR view beside it is as it was. The tools are measured on the
screen: held sideways at 667 × 375, 844 × 390, 932 × 430 and 640 × 360 the four are one row in the
top bar between the title block and *Close*, each 40 px high or more and reachable, with *Go live*
in the column and the column neither grown up over the bar nor under a control; at 568 × 320 they
stay in the column. Fifteen faults were taken, one at a time, into a scratch copy of the build (the
head ignoring the screen's turn, the camera asked for in the radar view, the plot not scaled by its
unit, or filling 60% of the room, a drag taken, the focus sent back to AR, the hint said, the
opening writing `gt.araim`, the tools never going up into the top bar, the first row labelled
*View*, the words following the camera and not the aim, "on target" never said, the sky drawn in
the radar view, the head taken at a screen turn of 0, the radar's room ignoring Align), and each
was caught.

`npm run ar-snap` has 79 checks, takes about a minute (53 s in its last run on its own, 120 s in one
run of the whole set) and runs alone, and is the stage `ar-snap` of
`run.js` (in the quick set, for the rebuilt page only, since the old page has no Snap). It presses
Snap in the AR view with a live camera (A), with the camera declined and on an iPhone before it has
found north (B), in the radar view (C), and for the names, the live time, quick taps and closing
while a picture is being made (D); part E presses nothing, and wants a failed view's button dimmed.
It decodes each file in a blank page of its own, so that reading a picture's pixels is not
something the phone's page does, and what it asserts is written out and not read from `snap.ts`: the
name, the type and the first bytes (FF D8 FF, or 89 50 4E 47), the size in pixels, the colour at 197
points of the frame (the stream's, to every edge, or the dark ground), the blue crosshair at the
plot's own point for the aim, the gold of the pass on the sky and on the radar, three lines of light
text in the strip and none above it, and the words, caught at `fillText`. **The census** is what
holds the privacy statement above to what it says. It wraps the usual ways of using a picture:
drawing the video, reading the sky's canvas back, an ImageBitmap, ImageCapture, MediaRecorder, a
WebGL texture, an OffscreenCanvas, a VideoFrame, a callback for every frame, a track's frames. It
wants one press to be exactly one `drawImage` of the video and nothing else, a second press one
more, and a session that never presses Snap (the AR view with a live camera, the switches, Align,
the radar view, a failed view) to have an empty census, no download and no object URL. It wants the
page to make no request, to store no image and make no database, and the object URL of a download
to be made once and let go after 30 s. Nineteen faults were put into a scratch copy of the build in
turn (the video not drawn, the sky's canvas read back, the picture posted to a server, a wrong name,
the cover lost, the address revoked at once, the button never dimmed, a refused share dropped or a
cancel not taken for one, the sky or the radar left out of the picture, the aim ignored, ...) and
each was caught. It is a list of the usual ways, which a browser can add to, and not a proof; and
what it cannot show is what a phone does with the file.
