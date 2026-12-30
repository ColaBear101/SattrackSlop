# Orbital decay and remaining life

[Back to the README](../README.md#documentation)

KNACKSAT-2 is falling. The drag term in its TLE is three orders of magnitude larger than a
sun-synchronous imager's, and CelesTrak's record shows the mean altitude going **418.6 km → 362.9 km between
5 Feb and 13 Sep 2026**: 55.7 km in 220 days, and accelerating. The page estimates when it runs
out of altitude.

## Where the history comes from

`celestrak.org/NORAD/elements/graph-orbit-data.php?CATNR=<id>` returns an HTML page with the whole
run of mean elements embedded in one `plotData` string: date, RAAN, inclination, argument of
perigee, SMA, eccentricity, for every element set CelesTrak has held. For KNACKSAT-2 that is 534
rows. The "SMA" column is the mean **altitude** a − Rₑ, not the semi-major axis. The page keeps
each row's date, mean altitude and eccentricity, and its inclination and RAAN for the comparison
below; not the argument of perigee. It sends `Access-Control-Allow-Origin: *`, so the browser can
read it without a backend.

The page asks its own cache API first, `/api/history/<id>`, if one answers as itself ([*Staying
current*](staying-current.md#staying-current) says how that is judged), and CelesTrak directly when none does, or when the one that does
cannot reach CelesTrak itself. Both read the page with one function (`shared/plot.ts`), so the
bounds and the answers below are the same either way. Neither the direct request nor that function
is in the code every visit downloads: the request is a small chunk of its own, fetched at the first
history it has to ask CelesTrak for, and the function comes with the decay model's chunk, which the
first screen fetches anyway (`CHANGES-FROM-LEGACY.md`, L68). The cache keeps a history for twelve hours,
and if it reports that CelesTrak did not answer inside its own 70 seconds, that is the answer: the
page does not wait a second time.

Rows are read between 80 km and 400,000 km of mean altitude, bounds meant to throw out garbage
rather than orbits. The ceiling was 60,000 km, which threw out every row of every high eccentric
orbit (XMM-NEWTON's mean altitude is 60,550 km, the Cluster II spacecraft's about 65,600), and the
page then said CelesTrak had returned no history or could not be reached. It now says which of six
things happened: no answer inside 75 seconds, a request that failed outright, an HTTP error, an
answer with no history in it, a history with no rows, or rows that all fell outside those bounds.
The first four offer a retry; the last two are answers, and do not.

It is also **slow, and not predictably so**, because the archive is rebuilt on each request. The
first measurement was about 35 seconds per object. On 25 September 2026 the ISS and
KNACKSAT-2 took 25 s and more than 90 s; on 27 September the same two took 24 s and 2 s, and 6 s
and 2 s when asked again a minute later. The page gives up at 75 s. So the fetch
does not fire when you pick a spacecraft: clicking through the catalogue could queue a dozen
minute-long requests against someone else's server. There is a button, one shared request per
object, and a 12-hour cache, and the page quotes the range rather than a typical time.

## Why not extrapolate the line

A straight line through the observed drop always over-estimates the remaining life, because decay
accelerates: the object falls into denser air, so it falls faster. For a near-circular orbit

```
da/dt = -rho(h) * B * sqrt(mu*a),    B = Cd*A/m
```

The **shape** of rho(h) comes from the standard piecewise-exponential atmosphere (US Standard 1976
+ CIRA-72, Vallado Table 8-4); the **amplitude** and the unknown ballistic coefficient are
calibrated from the object's own history. Only the ratio rho(h)/rho(h_now) is taken from the model,
and that ratio is far better known than absolute density, which matters because density at 400 km
swings by an order of magnitude over a solar cycle.

That has a consequence worth stating plainly: **the absolute density scale cancels out.** Multiply
rho by *k* and the calibration divides B by *k*, leaving the forecast identical. An "uncertainty
band" built by scaling density up and down is therefore exactly zero wide. The first version of
this printed such a band, 85 to 341 days, before that was checked. It was meaningless.

Three implementation details that each changed the answer:

- **Integrate in altitude, not time.** The last 40 km are covered at hundreds of km/day, so a fixed
  time step overshoots the surface and the integration blows up mid-plunge. Marching down in
  altitude is unconditionally stable and lands exactly on the threshold. It also needs a floor
  guard: once the remaining gap falls below the ULP of the radius (~1e-12 km in LEO), subtracting
  the step is absorbed by floating point and the loop spins forever.
- **Calibrate exactly, not by a mean-altitude rate.** Time is inversely proportional to B, so one
  integration at B = 1 and a divide reproduces the observed drop with its curvature intact. Pinning
  a straight-line rate to the window's mean altitude is fine while the curve is flat and wrong once
  it steepens, which is when the forecast matters. This cut the 30-day-out mean error from
  **108 days to 3**.
- **Fit the solar trend.** A second parameter, a log-linear density trend standing in for the solar
  cycle, read off the object's own record. KNACKSAT-2's fit says the atmosphere is thinning at
  0.32 %/day (cycle 25 is past maximum), so its observed decay rate has risen only
  ×1.21 over 220 days where a fixed atmosphere predicts ×2.15. Until L111 the fit had two slips of
  arithmetic: it took the drop between the middles of the record's first and last eighths as the
  drop over the whole of it, and read the model's curve at the next stored point, up to 4 km low,
  not at the element set's own time. On a made-up record without noise, 180 days from its end, the
  date came out five to six weeks early. It is now within two days there out to a year
  (`tests/lib/lifetime-trend.test.ts`).

Re-entry is called at 120 km. The exact threshold barely matters: 100 km and 150 km move a 170-day
answer by 0.16 days, because by then the object has hours left.

## How well it works

Validated against objects that **have re-entered**, with decay dates from the CelesTrak SATCAT.
The history is truncated at a fixed lead time, the predictor is run on what remains, and the answer
is compared with what happened:

| Lead time | One fortnight: n | Median error | Half-IQR | Other dates: n | Median error | Half-IQR |
|---|---|---|---|---|---|---|
| 30 d | 22 | +7 d | 2 d | 8 | +4 d | 12 d |
| 60 d | 22 | +10 d | 5 d | 9 | +12 d | 19 d |
| 90 d | 21 | +22 d | 7 d | 9 | −6 d | 24 d |
| 120 d | 22 | 0 d | 6 d | 8 | −13 d | 27 d |
| 180 d | 22 | **−45 d** | 10 d | 8 | **−49 d** | 32 d |
| 270 d | 21 | **−157 d** | 10 d | 7 | **−131 d** | 60 d |
| 365 d | 21 | +30 d | 47 d | 6 | −133 d | 97 d |

The first set is the 24 objects this was first measured on, which all came down between 28 August
and 12 September 2026. The second is eleven pieces of debris, the first eleven of 42 drawn at random
from the SATCAT's debris and rocket bodies that came down between April 2025 and December 2026 (then
CelesTrak began to take over half a minute to answer, and was left alone). Both were run on
28 December 2026 with the mended fit (L111). Two of the 24 are too eccentric to get a date, and two
of the eleven never got one: their records show no decay to measure, or end months before it. At 365
days the fitted trend gave no date for 20 of the 21 in the first set and 3 of the 6 others, since its
projection never comes down, so that row is mostly the still-air model's.

**What mending the fit changed, and what it did not.** On the same records the old fit's medians
for the first set were +12, +11, +6, −20, −66, −146 and +45 days. The middle error, early or late,
over both sets, with the still-air date's beside it (the page prints both, and headlines the trend's):

| Lead time | Old fit | Mended fit | Atmosphere held still |
|---|---|---|---|
| 30 d | 11 d | 7 d | 2 d |
| 60 d | 16 d | 14 d | 11 d |
| 90 d | 16 d | 24 d | 10 d |
| 120 d | 22 d | 15 d | 25 d |
| 150 d | 50 d | 29 d | 53 d |
| 180 d | 68 d | 50 d | 60 d |
| 225 d | 112 d | 113 d | 69 d |
| 270 d | 145 d | 155 d | 108 d |

At four to six months out the mended fit is nearer than the old one for 20 to 24 of the 30 objects.
At three months it is further off, and at nine no nearer. What is left is not arithmetic: the density
goes on changing, but not at the rate of the last 220 days. Up to three months out, and again at
seven and a half to nine, holding the atmosphere still did better than fitting its trend; only at
four to six months did the trend earn its place in the headline. That choice is left as it was.

A table by lead time tells a reader nothing they can use, because the lead is what they do not know:
nine months out the method gives a date some four months away. So the page now goes by the length
of the forecast it is showing. Over leads of 15 to 600 days, in steps of 15, the same 31 objects gave:

| The forecast is for | Half of them came down | The middle one |
|---|---|---|
| under 60 days | 7 days before the date to 15 after | 3 days before |
| 60 to 90 days | 12 days before to 75 after | 2 days before |
| 90 to 220 days | 20 to 148 days after | 84 days after |
| 220 to 330 days | 49 to 265 days after | 165 days after |
| 330 days or more | not a forecast: half are wrong by more than 112 days, one way or the other | |

Usable to about two months. From three months on it runs **months early**, and past eleven it is not
a forecast at all. The page says which of those regimes it is in rather than printing one number and
leaving the reader to assume it means the same thing at every range. For three to seven months it
also gives the months those figures move the date to. The headline stays the model's own figure, and
a month is as fine as so few objects will bear. For 220 to 330 days it gives the direction alone (147
of those 171 forecasts were early), because the size is set by where the leads stop: the middle one
came down 57 days after its date with leads to 450 days, 66 with leads to 500, 96 to 550 and 165 to
600.

The two models are named on the page, fixed atmosphere and fitted trend, with the headline the
second. It used to say both "bracket" the date and label the band between them on the chart
"estimator spread", which reads as an uncertainty band. It is how far the two models disagree, and
the chart now says so: for a forecast of three to seven months the backtest put the truth 84 days
past the headline in the middle, outside that band whenever the atmosphere is thinning.

**The validation set's own limitation, since it bounds everything above:** 22 of the 31 objects
re-entered within one fortnight, so they met the same solar weather on the way down. Their errors are
correlated, the tight half-IQRs in the first set are an artefact of that rather than evidence of
precision, and the measured bias partly reflects one phase of one solar cycle. The other nine are
too few to settle it, and all debris. CelesTrak's page holds a history from the end of June 2024 at
the earliest, so a decay in the last months of 2024 can be tried only at short leads. `npm run
backtest:decay` prints these tables from history pages saved in a folder; it fetches nothing. The
run of that day is in `verification/fixtures/decay-backtest.txt`, object by object, and a unit test
holds the page's words to it.

One thing the tables deliberately leave out, because it would flatter the method: running the
predictor on each object's **full** history reproduces its real decay date to ±1 day. That is not a
forecast: those histories run to within a day of re-entry, when the object is already near 150 km
and falling fast. It confirms the endgame integration, nothing more.

## What it refuses to answer

A drag model applied to a spacecraft under thrust produces fiction, so the estimator checks first:

- **Boosted**: sustained rises in the record. PROGRESS-MS 33 climbed 271 → 420 km before its
  deorbit burn and is declined outright: its re-entry was a decision, not a deadline.
- **No measurable decay**: station-kept, or too high for drag to bite.
- **Too little history**: under ~25 element sets or 45 days, TLE scatter swamps the trend.
- **Eccentric**: a median eccentricity above 0.02 over the last 45 days. The model applies drag at
  the mean altitude, where a near-circular orbit spends its time; an eccentric one loses its energy
  at perigee, a·e lower, which at e = 0.02 is about 135 km down in low orbit, where the air is ten
  to twenty times denser. Eccentricity was read with every row and never used: ION SCV-016 (e 0.057,
  perigee 303 km, mean altitude 711 km) got a date, and SLS DEB (e 0.15) and OV3-3 (e 0.10), whose
  mean altitude sits above the 1,000 km top of the density table, were "no measurable decay", SLS
  DEB with 25 km of mean altitude gone in its last 45 days. The page now gives the perigee instead,
  from the latest element sets: under 120 km it says the object is re-entering, above 1,000 km that
  drag is not what is moving the orbit, and between the two that a circular-orbit date would answer
  the wrong question. The eccentricity it quotes for that refusal is the 45-day median it was made
  on, not the latest set's, which for an orbit rounding out can already be under 0.02. KNACKSAT-2,
  at e 0.0008, and every near-circular object take the same path as before, to the bit.

  How an eccentric orbit comes down depends on its apogee, and the page says which case it is in.
  With a low one, drag shapes it: it comes down apogee first, perigee holding nearly still until it
  is close to circular, and forecasting that means integrating on perigee height, which is not done
  here. ION SCV-016, OV3-3 and SLS DEB, apogees 1,100 to 2,800 km, each kept perigee within 3 km
  over their last 180 days while apogee fell by 30 to 250 km. With a high one it does not hold. The
  Moon and the Sun pull harder on a larger orbit while the J2 precession that averages their pull
  away slows, so the swing they give perigee grows roughly as the sixth power of the semi-major axis:
  CLUSTER II-FM8's perigee fell 1,340 km in its last 180 days, to below the surface, and a dead
  high orbit usually comes down when they lower perigee into the air. The first version said
  "apogee first" for every eccentric orbit with a perigee between 120 and 1,000 km, including
  ARKTIKA-M 1 on a Molniya orbit (perigee 789 km, apogee 39,572 km); it now says it only below a
  5,000 km apogee, where the swing is a few km, and above that says the Moon and the Sun move
  perigee as well, which a drag model does not see. The same split applies above 1,000 km, where
  every such orbit was told the Moon and the Sun were moving its perigee. The line between the two
  cases is not sharp (near the critical inclination of 63.4°, where perigee stands still, their
  pull accumulates even on a smaller orbit), and 5,000 km sits on the low side of it.

And one answer it will not give: a date already past. The forecast runs from the last element set
in CelesTrak's record, and CelesTrak publishes none for an object once it is down, so a record that
ends before its own forecast date is most likely the record of one that has come down. ICEYE-X34's
panel read "2026-09-14", "0 days from the last element set", eleven days after that date, over the
within-three-weeks backtest line. It now reads **Probably re-entered**, with the forecast date and
how long ago it was, and no accuracy claim: the backtest measured dates still to come.

## Comparing with other spacecraft

Under the chart and its panel, which stay as they are, **Compare with other spacecraft** opens a
panel with a chart of its own: the selected spacecraft and the ones you add, each one's mean
altitude history and its forecast to 120 km, on one time axis. The button is a disclosure (Tab
reaches it, Space or Enter opens and shuts it, and it says whether the panel is open); shutting the
panel keeps the list.

**Add spacecraft** opens a search of the catalogue, the picker's own (words in any order or a NORAD
number, the spacecraft you watch first when nothing is typed; not the other names, L61). Enter or a
click adds the highlighted row and leaves the search open with what you typed, so several can be
added from one search; a row already in the comparison, or the selected one, says so and is not
added twice. **Add watched (10)** adds every watched spacecraft not yet listed. The list keeps up to
50.

Up to seven are drawn in colour, besides the selected one in the page's cyan, a heavier line drawn
last; the rest are thin grey lines, there for context. A row's square turns its colour on or off;
the eighth is refused with a sentence that says to turn one off first. A spacecraft keeps its colour
until you turn it off or remove it, and a freed colour goes to the next one turned on, so the lines
already drawn never change colour. Nothing above 2,000 km of mean altitude is drawn (drag does not
matter there, and one such line would flatten the others), nor a history too short or with nothing
in it to fit; the row says which. The chart is fitted to the lines in colour: it shows at least a
year of their past, or as much past as it shows future, and runs to the latest re-entry drawn; the
grey ones are cut at its edges.
With four or fewer lines in colour (the selected one's included) and room for them, each is named at
its last element set, unless two names would sit too close, in which case none is. Under the
pointer, a line across the chart and a box beside it give the date and each coloured line's
value there (the altitude, or what **Show** below picks), highest first.

**Range** picks what the chart spans: Auto (the fitted frame above, the default), the last 30 or 90
days or year of history up to the newest element set, or All. **Show** picks what it plots: mean
altitude, mean perigee or apogee altitude (from the mean elements), the decay rate (the section's
45-day measure at each element set), eccentricity, orbital period, mean motion, inclination, or the
RAAN offset from the selected spacecraft: each element set's right ascension of the ascending node
less the selected one's at the same instant (read between its two nearest element sets, when they
are ten days apart or less), wrapped to ±180°, so the selected spacecraft is the line at 0 and two
planes drifting apart show as lines leaving it; a line breaks where its offset wraps. Only mean
altitude, period and mean motion have the dashed forecast. A history your browser cached before
the page kept inclination and RAAN has neither: while Show is either, its row says it is not in
that cached history, and nothing is fetched for it; its next fetch, once its twelve hours in the
cache are up, has them. The line over the chart names the
quantity, its unit and the dates shown. On a desktop, drag across the chart or double-click it to
zoom, and Reset zoom to go back. On a phone, tap the chart (or the slider under it) to pin the
reading, slide sideways to move it, and tap anywhere else to let it go; a scroll or a pinch that
starts on the chart leaves no reading. The slider under the chart reads every coloured line's value
at a date from the keyboard, with plus and minus to zoom (the line over the chart says so while the
slider has the focus, and the slider says the dates then drawn). Range and Show are kept with the
list, but are this tab's: another tab of the page keeps its own. A zoom is not kept.

The list under the chart is the table of the same thing, the selected spacecraft first: each row has
the re-entry date or the verdict (the section's own words, from the same history and code), the mean
altitude and the decay rate, and what is happening to its history (*Queued, 2nd*, *Fetching… 12 s*,
*Not received* with *Try again*). Eight rows show; the rest fold under *Show the other 5*, and
*Show only the first 8* folds them again.

Histories are fetched only when you ask, by the rule above: adding one spacecraft asks for its
history, turning a colour on asks for that one's, and **Fetch 7 more** or **Fetch the rest (3)**
asks for the rows that wait. *Add watched* asks only for the ones it puts in colour, and goes once
the list holds 50. No press starts more than seven requests, the selected spacecraft's own among
them when it has not been estimated (the same request as the panel's *Estimate* button, and the
panel above paints from it), and a double-click is one press (its second click would land on
whatever came under the pointer: the next row's remove button, another *Fetch*). They go one
at a time, and with the cache API answering, at least seven seconds apart (it allows ten a minute);
a history cached in the last twelve hours is drawn at once. The comparison and the panel above ask
through one history source, so the panel's *Estimate* for a spacecraft the comparison is already
fetching (one you listed, then picked) waits for that same request instead of sending a second;
its row says *Fetching… 12 s* meanwhile. A request cannot be called back: a spacecraft removed
while its history is on the way still fills the cache, and the next request waits for it (the line
under the toolbar says so, also for one added meanwhile). A line under the toolbar says what each
press did and, once the queue is through, what came in ("6 fetched, 1 not received"). Before its
first request of a run, the comparison takes the cached histories past their twelve hours out of
your browser's storage: they would not be used, and a long list asked for over many visits would
otherwise fill the storage your orbits, stars and choices share.

With a planned orbit selected the panel says only that the comparison is put away (a planned orbit
has no history and its forecast has no dates) and comes back with a catalogue spacecraft.

The list, which ones are in colour and whether the panel is open are kept in your browser under
`gt.decaycmp`, written only when you change them; reading it back fetches nothing, and a spacecraft
not in the cache waits for *Fetch*. Another tab of the page follows a change to the list. The panel
is a chunk of its own (24.0 KB gzipped), asked for at the first press, or when the section comes
near if you left the panel open; a visit that never opens it does not download it. If it does not
arrive, a line beside the button says so and asks for a reload: the browser keeps a failed download
for the rest of the page, so another press would not bring it.

`npm run decay-compare` drives all of this in a browser with CelesTrak faked per spacecraft,
counting each one's requests and how many are out at once: nothing asked for on a fresh visit, on a
reload or for a planned orbit, one request per add, never two at once, seven at most per press (a
double-click too), the colours on the canvas, the readout, the keyboard's focus, *Clear*, a failure,
a listed spacecraft picked while its history is on the way, a list nearly full, a phone (a tap, a
sideways finger and a vertical swipe on the chart), the chart's view (each range and quantity,
the zoom, the reading slider, and what is kept) and the inclination and RAAN offset (read off each
made-up plane, and a history cached before the page kept them) (about a minute).
`npm run layout` and `npm run axe` look at the panel too, open with nine rows, with its search open,
with its chart zoomed in on another quantity, and at the RAAN offset with one row's history cached
before the page kept it, on a page of their own whose storage alone holds the list and its histories.

## KNACKSAT-2

| | |
|---|---|
| Mean altitude | 362.9 km |
| Decay rate | −0.289 km/day |
| Fitted density trend | −0.32 %/day (halving every 217 days) |
| Fit residual | 0.4 km rms, over the middle seven eighths of the sets of its last 220 days |
| Fixed-atmosphere estimate | 2027-02-11 |
| **With the solar trend** | **2027-05-02** |

Those are from its record up to 13 September 2026: roughly seven and a half months. (Before L111 the
trend read −0.24 %/day, the residual 2.7 km and the date 2027-04-16.) The trend is searched in steps
of 0.04 % a day, and one step moves a date this far out by five weeks. An independent check:
propagating the TLE forward with SGP4's own B* drag term until it reaches 120 km gives 2027-06-09, a
different method, from a different input.

All three were late. By 27 December 2026 the record had KNACKSAT-2 at 288.0 km and falling 0.97 km a
day, over three times as fast as in September, and from there the two models put it down on 19 and
21 January 2027. The September date is then over three months late, while the backtest's objects
mostly came down later than a forecast of that length, not earlier: that is what the limitation above
means.
