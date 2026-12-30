# The Moon pages

[Back to the README](../README.md#documentation)

## The Earth–Moon system page

Folded into the mission planner (`CHANGES-FROM-LEGACY.md`, L70; the planner's [*The Lagrange points, and the frame turning with a
pair*](mission-planner.md#the-lagrange-points-and-the-frame-turning-with-a-pair)). `public/moon.html` is now a stub with no script that sends the reader to `mission.html#lagrange`, where the points are
shown; the console's links that went to it go to the planner. Its ephemeris, `lunar.js`, is kept as it was in
`verification/reference/lunar.js`, where `tests/lib/lunar-equivalence.test.ts` holds the planner's port of it,
`src/lib/core/lunar.ts`, to the bit; its three.js scene, `moonviz.js`, is gone. What follows is the page's record, written while
it stood; its numbers are the planner's now.

It was a geocentric view of the Moon's orbit with the five Earth–Moon libration points marked and moving with it, linked from the
Earth console at the right of the report's sticky sub-navigation and again in its footer. The lunar track console and the scripts
it loads (`public/core/`, `public/moon/`) are plain files that the Vite build does not process: it copies them to `dist/` as they
are.

### The Moon's position

Truncated ELP-2000/82B: the standard 60-term longitude and radius tables plus the 60-term
latitude table, with nutation in longitude and true obliquity for the apparent place. Not a
circle and not a fixed ellipse: the evection term alone swings the Moon ±1.27° and the
variation another ±0.66°, so anything simpler is wrong by degrees.

Checked against JPL Horizons over **731 daily samples spanning 2026–2028**:

| | median | p90 | worst |
|---|---|---|---|
| Angular separation | 1.9″ | 4.6″ | 9.5″ |
| Geocentric distance | 27.0 km | — | 44.9 km |

The lunar disc is 1865″ across, so the worst case is about 1/200 of a diameter. Calls cost
8.5 µs, which matters because the scene asks for a position every frame.

### The libration points

Solved, not approximated. L1, L2 and L3 are roots of a quintic in the circular restricted
three-body problem, found by bracketed bisection to machine precision (residual gradient
~10⁻¹⁶). L4 and L5 are the exact equilateral vertices, placed in the Moon's *instantaneous*
orbit plane from its position and velocity rather than a fixed ecliptic, since the nodes
regress over 18.6 years.

Cross-checked against an independently written solver: agreement to **0.000 km** on all five
points, L4/L5 exactly R from both bodies, barycentre at 4 671 km.

At mean separation:

| Point | From Earth | From Moon |
|---|---|---|
| L1 | 326 381 km | 58 019 km |
| L2 | 448 915 km | 64 515 km |
| L3 | 381 675 km | 766 075 km |
| L4 / L5 | 384 400 km | 384 400 km |

Two things the numbers settle:

- The familiar `R(μ/3)^⅓` Hill-radius shortcut puts L1 and L2 at 61 275 km from the Moon. The
  true roots are 58 019 and 64 515 km, so it is **wrong by about 3 250 km in opposite directions**. A
  decent mnemonic, a poor answer, so it is not used.
- This table once gave L1 and L2 at 58 024 and 64 521 km from the Moon, the roots of the μ from
  kilogrammes below, and so did the Moon page's text: the code had moved to μ from GM, and the
  numbers quoted had not. `tests/mission/lpoints.test.ts` now holds these, and an independent
  solver in 40 digits agrees with them to the metre.
- The points sit at fixed *fractions* of the instantaneous separation, which runs 356 400 –
  406 700 km. So they breathe: **L1 moves 42 600 km in and out every month**, L2 about 58 600.
  "Fixed point" is the wrong mental model before you even reach the instability.

### μ comes from GM, not from kilogrammes

Nobody measures the mass of the Earth. Spacecraft tracking measures the *product* GM, and DE440
carries GM_earth and GM_moon to about one part in 10¹¹. Converting to kilogrammes means dividing
by G (the worst-known constant in physics, at ~2.2×10⁻⁵ relative), so a mass in kg throws away
six orders of magnitude before you start. The CR3BP only ever wants the ratio, so the division
is pure loss.

It matters: μ from kg came out **0.0253 % high**, which moved L2 by 5.7 km and the
barycentre by 1.2 km, visible at the resolution this page quotes.

### Three defects found while verifying the scene

- **The default camera sat in the orbit plane.** Elevation was measured from the *equator*, but
  the Moon's orbit is inclined 18.3°–28.6° to the equator depending on where the nodes have
  regressed to, so the camera could land within a degree of the orbit plane. The orbit collapsed
  to a sliver and L4/L5 appeared collinear with L1/L2/L3, the one thing the view exists to
  disprove. Raised to 58°, which clears the plane by 37°–83° at every azimuth.
- **A label widened the document.** `place()` allows anchors up to 6 % outside the frustum, and
  nothing clipped them, so the "to Sun" tag pushed `scrollWidth` to 443 px at a 390 px viewport.
  Labels are now clamped and the viewport clips.
- **The barycentre tag landed on the Earth's**, rendering as "Earthcentre", which is inevitable at true
  scale, since the two are 4 671 km apart. It gets its own line.

### Facts that needed correcting

Written from sources rather than memory, and three claims did not survive:

- **Queqiao-2 is not an EML2 spacecraft.** It flies a frozen elliptical lunar orbit, about
  200 × 16 000 km with a 24-hour period as CNSA announced it, **retrograde at ~118°** to the lunar
  equator per the mission's VLBI team (independent amateur tracking found 119.25°). The 62.4°
  quoted before launch was a prograde plan it did not fly. Only **Queqiao-1** holds a halo about
  EML2, which it has done since 2018, and it is
  the only long-duration operational libration-point spacecraft in the Earth–Moon system.
  CAPSTONE flew an NRHO *about* EML2, which is an orbit around the point rather than the point,
  and its mission ended in June 2026.
- **The "23 days" instability timescale is the Sun–Earth figure**, repeated almost everywhere as
  if it were universal. Running the CR3BP linearisation
  (`λ⁴ + (2−c)λ² + (1+c−2c²) = 0`, time unit 1/n = 4.348 d) gives:

  | | L1 | L2 | L3 |
  |---|---|---|---|
  | Earth–Moon e-folding | **1.48 d** | **2.01 d** | 24.4 d |
  | Sun–Earth e-folding | 23.0 d | 23.4 d | — |

  Twelve times faster. It is why ARTEMIS station-kept roughly weekly, for only ~15 m/s total.

- **L4/L5 are stable only in the idealised problem.** The Routh criterion (μ < 0.0385) is
  satisfied comfortably at μ = 0.0122, and most summaries stop there. But the Sun pulls on the
  Moon **2.20× harder than the Earth does**, and that perturbation destroys the strict
  equilibrium: what survives near L4/L5 are a few periodic *substitute* orbits, with test
  particles wandering chaotically and many escaping. The page says "in theory" and explains why.
  The Kordylewski dust clouds reported there since 1961 remain unconfirmed.

### Two checkable claims the page makes

Both computed rather than repeated:

- **The Moon's orbit is not a visibly squashed ellipse.** At e = 0.0549 the semi-minor axis is
  0.99849 of the semi-major: 0.15 % off round, 580 km on 384 400, which no eye will catch. What
  is visible is that the Earth sits **21 104 km** from the ellipse's centre, 3.3 Earth radii. The
  shape reads as a circle; the off-centre focus is the part that shows.
- **The Moon's path around the Sun is always concave toward the Sun.** Integrating the
  heliocentric path over a year, the minimum of (path acceleration · Sun direction) is **+0.889**,
  positive everywhere, so it never loops backwards. The reason is the 2.20 : 1 pull ratio above.

### Verified

Zero page errors in light and dark after exercising every control; no horizontal scroll at 390,
414, 768 and 1400 px; time controls advance the readouts; the scene renders with all nine labels
placed. The scale toggle defaults to **true scale** and always states which mode is showing, since
enlarging the bodies makes them visible but misrepresents a geometry where the Moon is 60 Earth
radii away.

## The lunar track console

`public/moon-track.html` is the same console pointed at the Moon. Same layout, same transport, same
palette; different central body, which is the point of [the split](architecture.md). "Same" means the old
Earth page's: the Earth console has since been rebuilt (`CHANGES-FROM-LEGACY.md`) and this page
has not.

Five objects, and the page's job is to say **how well each one is known**:

| Grade | Objects | What it means |
|---|---|---|
| **tracked** | LRO, Chandrayaan-2, Danuri | 740 daily osculating element sets baked from JPL Horizons trajectories, which are fit to the operating agencies' own tracking up to a date each record states and **predicted** after it; the page marks every anchor past that date |
| **published** | Queqiao-2 | no ephemeris exists publicly; the orbit is rebuilt from published mission parameters. Size, shape and inclination are right; the **phase** is not knowable |
| **schematic** | Queqiao-1 | a halo orbit is not a conic and cannot be drawn from orbital elements at all. Listed, not propagated |

That distinction exists because of a real gap. **JPL Horizons carries no Chinese lunar
spacecraft**: a name search for `Queqiao` returns "No matches found", and `Chang*` matches only
three spent boosters. CNSA publishes no machine-readable ephemeris. That is why trackers fed from
Horizons show an empty Moon where those spacecraft are.

Leaving them off would assert that three spacecraft are at the Moon, which is false. Showing them
as though tracked would be worse than either. So they are on the map with the grade stated on
every row.

### There are no lunar TLEs

The Earth console runs on SGP4, which exists only for Earth satellites described by two-line
elements. Celestrak's own catalogue record for LRO settles it:

```
LRO,2009-031A,35315,PAY,+,US,2009-06-18,AFETR,,,,,,,NEA,MO,ORB
```

`PERIOD`, `INCLINATION`, `APOGEE` and `PERIGEE` are blank; `DATA_STATUS_CODE = NEA` is *No
Elements Available*; `ORBIT_CENTER = MO` is the Moon. Requesting its elements returns `No GP data
found`. Celestrak's documentation explains why: the SGP4 assumptions "are completely invalid when
applied to other celestial bodies."

### Why daily anchors, not one element set

The Moon's gravity field is dominated by mascons rather than a smooth J2 term, so the quantities a
Keplerian propagator holds constant do not stay constant. Measured from Horizons, LRO's argument
of periapsis moves about **3.1°/day** and its period grows about **1.7 s every four hours**.
Period error integrates into along-track error, so one element set puts the spacecraft on the
wrong side of the Moon within weeks.

Adding J2 does not rescue it: J2 captures nodal regression and misses the mascon-driven evolution
of ω and e, which is the part that hurts. A fresh anchor does. Checked against Horizons at the
same UTC instants, 289 samples at 30-minute spacing over 14–20 September 2026 (`npm run
moon:chain`, on the element sets the page ships):

| Hours from anchor | LRO on the ground | LRO in space | Chandrayaan-2 in space | Danuri in space |
|---|---|---|---|---|
| 0 – 2 | 1.4 km | 1.3 km | 1.6 km | 1.5 km |
| 2 – 4 | 4.7 km | 5.0 km | 8.7 km | 6.0 km |
| 4 – 6 | 8.2 km | 8.5 km | 15.5 km | 10.5 km |
| 6 – 8 | 12.3 km | 13.1 km | 22.1 km | 15.5 km |
| 8 – 10 | 16.2 km | 17.4 km | 28.5 km | 20.4 km |
| 10 – 12 | 20.2 km | 21.2 km | 35.1 km | 24.9 km |

"On the ground" is the sub-spacecraft point against Horizons' own sub-observer point, so it
includes the rotation model; "in space" is the position against Horizons' state vectors. Against
**32–57 km** for a single element set held for days. Chandrayaan-2's orbit loosens faster between
anchors than LRO's, and the single LRO curve that used to stand in for all three said 17 km at ten
to twelve hours where Chandrayaan-2 is at 35. Each craft now carries its own fit, and the chain
check fails if the panel's figure strays from the measured one by more than 20 % (or 1 km). The
panel shows the anchor epoch, the hours since it, and the error that implies, rather than printing
a position as if it were exact.

**This table once read 1.0 km near an anchor while the page was 113 km out.** Horizons gives
osculating elements in TDB only (asking for `TIME_TYPE='UT'` is refused), and the bake turned
those Julian dates into Unix milliseconds as if they were UTC. The page's clock is UTC, so every
anchor sat 69.184 s late (37 leap seconds, plus TT − TAI = 32.184 s), and LRO covers 3.5° of orbit
in that time. The checks missed it because they fetched their reference in TT and compared it with
TDB epochs: consistent with each other to 2 ms, and blind to the one conversion the page
makes. The bake now converts (TAI − UTC is 37 s through June 2027 by IERS Bulletin C 72, and it
warns past that) and writes `public/moon/moondata.js` itself, so there is no hand-copied step
between Horizons and the page. Both checks run in UTC, and the chain check fails above 3 km near an
anchor: on the old data it reads 107 km.

### Fit, then prediction

All of the above is agreement **with Horizons**. A Horizons spacecraft trajectory is fit to the
operating agency's tracking up to some date and is a prediction after it, and a prediction cannot
know about the next manoeuvre or orbit determination. Each record's header says where the join is,
in wording that differs by mission, and the bake keeps it:

| | Record header | Anchors past it, as baked 25 Sep 2026 |
|---|---|---|
| LRO | "prediction after 2026-Aug-04" | 487 of 487 |
| Chandrayaan-2 | "tracking data through 2026-Sep-13" | 26 of 40 |
| Danuri | "Tag-up w/data through September 21" | 191 of 213 |

How far a prediction wanders is not published, but it can be measured after the fact. The anchors
baked on 14 September, set against Horizons' later fits to tracking, had drifted **104 km** for
Chandrayaan-2 by 13 September, twelve days after that record was revised, and **21 km** for Danuri
by 21 September, thirteen days after its revision. So
the page grades those anchors *tracked · predicted*, says how many days past the data the instant
is, and labels the ± "error vs Horizons" rather than calling it the error.

### The rotation, and why libration is not optional

Earth's GMST is a smooth polynomial. The Moon's orientation is a polynomial **plus a 13-term
libration series**, applied to the pole's right ascension and declination *and* to the prime
meridian. Leave it out and the sub-spacecraft point is wrong by **44 km**. With it, **0.17 km**
against Horizons over 289 epochs in UTC (max 0.45 km), a factor of about 260.

Three traps, each found by measurement rather than by reading:

- **The NAIF `NUT_PREC` rates are per Julian *century*** while every other term in the model is
  per day. The check that settles it: E₁ is the lunar node, and −1935.5364525 / 36525 =
  −0.052992 °/day, exactly the 18.6-year nodal regression. Read as a daily rate it advances the
  arguments 36,525× too fast and puts the pole 1.9° out. What identified it was the error's
  *shape*: latitude depends only on the pole, longitude on W, so a latitude-only error pointed
  straight at the pole.
- **Horizons' `VECTORS` defaults to the ecliptic plane** while the IAU rotation wants ICRF
  equatorial. `REF_PLANE='FRAME'` is required; without it everything tilts by the obliquity.
- **`VECTORS` and `ELEMENTS` epochs are TDB, `OBSERVER` epochs are UT**, 69 s apart, and LRO
  covers 3.5° of orbit in 69 s, enough to swamp the error being measured. The rotation check first
  lined the two up in TT, which hid the same trap in the bake (above). It now asks for both tables
  with `TIME_TYPE='UT'`, which `VECTORS` accepts and `ELEMENTS` does not.

A fourth, about the API rather than the physics: **date parameters must not be quoted while
`STEP_SIZE` must be**, and a wrongly-quoted parameter is *silently ignored* rather than rejected.
The first validation run returned a year of defaults instead of the range asked for, and looked
entirely plausible.

### The globe

A 3D view, in `public/moon/moon3d.js`, with the flat map kept as a toggle.

It differs from `src/scene/orbit3d.ts` in one deliberate way: the Earth globe draws the
**inertial** frame and spins the planet under a fixed orbit, while this one is **body-fixed**:
the Moon holds still and the orbit sweeps around it. That is the right choice for a tidally
locked body. The near side permanently faces the Earth, so holding it still is how anyone
pictures the Moon, and it keeps the near/far boundary (the thing that decides whether
a lander can call home) fixed on screen instead of rotating away. The cost is that the orbit
plane visibly turns over a month, which is true and worth seeing.

The surface is the real **LRO Wide Angle Camera global mosaic**, pulled from NASA Moon Trek's
WMTS tiles. Level 1 is a 4×2 grid of 256 px tiles (1024×512 for about 400 KB), and it is the
one imagery source that sends `Access-Control-Allow-Origin: *`, which is the only reason a page
with no backend can use it at all.

three.js itself comes from cdnjs pinned by version **and** by a sha512 subresource-integrity
hash, so a changed file is refused rather than run. A refusal leaves `THREE` undefined, which the
page already treats as "no WebGL" and answers with the flat map.

Tiles are painted to a **second** canvas rather than the live one. Drawing a cross-origin image
taints a canvas, and a tainted canvas throws at texture-upload time rather than at draw time,
which would take out the whole scene rather than the imagery alone. Painting elsewhere and testing
readability first means a blocked tile costs nothing: the procedurally painted fallback, where
the maria are drawn from the feature list, stays in place.

### Working it like the Earth console

Same affordances, because it is the same instrument:

- **Every object is drawn at once**, not the selected one alone: there has to be something to
  click. Hovering names it; clicking switches to it.
- A **layers panel** built from the scene's own layer list, so adding a layer to
  `public/moon/moon3d.js` puts a checkbox on the page without touching the page.
- **Follow** swings the camera to hold the selected spacecraft's sub-point beneath it, the lunar
  equivalent of the Earth console's satellite camera.

Two details that are not obvious until they bite:

**The click follows the hover label, not a fresh raycast.** Those look equivalent and are not.
LRO and Chandrayaan-2 both fly ~100 km polar orbits, so their hit spheres overlap on screen and
the two picks can resolve to different objects one frame apart. A test saw it happen, with the
label reading Chandrayaan-2 while the click selected LRO. Using the hovered index makes the rule
simple and true: you get what the label says.

**The click target is a separate, invisible sphere**, larger than the marker. At normal zoom the
visible dot is about nine pixels across: findable by eye, a coin-toss to hit with a mouse, and
hopeless on a phone. The hit sphere is about twenty-six. Keeping them apart lets the marker stay
small without punishing anyone. It has to stay `visible: true`, since three.js raycasts
invisible objects without complaint, so hiding it would leave a ghost target behind, a bug already
paid for once on the Earth console's catalogue cloud.

Site labels are **de-cluttered** by a fixed priority (the selected spacecraft, the sub-Earth
point, then sites in catalogue order), and a label that would overlap one already placed is
dropped for that frame; its pin stays and the surface table names it. On a 390 px phone the near
side otherwise printed fourteen overlapping pairs, "Chang'e-6Chang'e-3" among them.

And the drag guard measures **displacement from pointerdown**, not the sum of the moves. Summing
every delta lets ordinary hand jitter exceed any sane threshold and kills the click without a sign, a bug
also already paid for once.

### Engineering readouts

Sub-point, altitude and altitude rate, inertial and ground speed, the radial/transverse velocity
split, live osculating elements recovered from the state vector rather than read off the stored
anchor, period, apsis altitudes, specific orbital energy, specific angular momentum, Earth range
and one-way light time, Earth elevation from the spacecraft, the sub-Earth point, solar elevation
and shadow state.

The elements are referred to the **lunar equator of date** (Z along the IAU pole, X at its
ascending node on the ICRF equator), and so is the fleet table. The baked sets are in ICRF, the
Earth's mean equator, because that is what the rotation model takes, and the two poles are 22–25°
apart. Quoted in ICRF on 25 September, LRO reads 104.4° where it is 83.9° to the lunar equator,
Danuri 103.1° for 90.2°, Chandrayaan-2 96.5° for 91.2°: a polar lunar orbit looks retrograde there.
The page used to show the ICRF values under a lunar-equator label, and to hand Queqiao-2's
published elements straight to the ICRF propagator, which drew that orbit at 40° to the lunar
equator. Those elements are now stored as lunar-equatorial, and the propagated state is rotated
out to ICRF at each instant.

And for every landing site, **whether the Earth is above its horizon at all**. From a far-side
site the Earth never rises: the elevation is negative at every instant. Chang'e-4 and
Chang'e-6 both landed there and neither could have returned a single bit directly, which is the
entire reason Queqiao exists. The table computes it rather than asserting it.

### Frames, and why they agree

Landing-site coordinates are published in the **mean Earth / polar axis** (ME) frame, the
cartographic standard. The IAU/WGCCRE series implemented here approximates that same frame:
`pck00011.tpc` calls it "a trigonometric polynomial approximation yielding the orientation of the
lunar Mean Earth/Polar Axis (ME) reference frame", valid to about **150 m** (Archinal et al.
2011). Sites and rotation therefore share a frame, which fits the 0.17 km agreement with Horizons
above. The **principal axis** (PA) frame, the one lunar ephemerides integrate in, differs from ME
by about 0.029°, roughly **875 m** (NAIF lunar frame kernels), and this page does not use it. An
earlier version of this section had that backwards and called the 860 m an accepted error.

One more difference from Earth worth knowing: the Moon's surface rotates beneath an orbiter at
only about **4.6 m/s** against about **1.56 km/s** of orbital ground speed (0.3 %), where a LEO
satellite sees about 6 %. So lunar ground tracks are nearly great circles, LRO's equator crossings
shift west by only **1.07°** (~32 km) per revolution, and global coverage takes a month rather
than a day.
