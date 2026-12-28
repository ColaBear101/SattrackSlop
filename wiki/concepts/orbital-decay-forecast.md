---
type: concept
title: "Orbital decay forecast"
tags: [decay, orbital-mechanics, earth-console, verification]
sources: [readme-decay-and-planner]
created: 2026-11-24
updated: 2026-12-28
---

# Orbital decay forecast

The **orbital decay forecast** is the Earth console's estimate of when a spacecraft runs out of altitude and re-enters, called at 120 km mean altitude (README.md#L2153). For a catalogue spacecraft it is a drag model calibrated against the object's own history of mean element sets from [[celestrak]]; for an orbit designed in the [[orbit-planner]], which has no history, it is an assumed range from three uncalibrated runs and is never stated as a date (README.md#L2711-L2720). The worked example throughout is [[knacksat-2]].

## Input: the element-set history

The history comes from CelesTrak's `graph-orbit-data.php` page, whose embedded `plotData` string holds date, RAAN, inclination, argument of perigee, "SMA" and eccentricity for every element set CelesTrak has held; the "SMA" column is the mean altitude a − Rₑ, not the semi-major axis (README.md#L2077-L2080). The page keeps date, mean altitude and eccentricity, plus inclination and RAAN for the [[decay-comparison]] (README.md#L2080-L2082). Rows outside 80–400,000 km mean altitude are discarded as garbage (README.md#L2095-L2096).

The fetch is button-triggered rather than automatic because CelesTrak rebuilds the archive per request and response times ranged from 2 s to more than 90 s in the project's measurements; the page gives up at 75 s and caches a history for 12 hours (README.md#L2103-L2109, README.md#L2091-L2093). It tries its own cache API, `/api/history/<id>`, before CelesTrak directly (README.md#L2085-L2087).

## The model (catalogue spacecraft)

The README states the near-circular drag equation as

```
da/dt = -rho(h) * B * sqrt(mu*a),    B = Cd*A/m
```

(README.md#L2114-L2118). The **shape** of the density profile rho(h) comes from a piecewise-exponential atmosphere (US Standard 1976 + CIRA-72, Vallado Table 8-4); the **amplitude** and the ballistic coefficient B are calibrated from the object's history, so only the ratio rho(h)/rho(h_now) is taken from the table (README.md#L2120-L2124).

**The density scale cancels.** Multiplying rho by k divides the calibrated B by k and leaves the forecast unchanged, so an "uncertainty band" built by scaling density is exactly zero wide; an early version printed such a band (85 to 341 days) and the README calls it meaningless (README.md#L2126-L2129).

The README lists three implementation details that each changed the answer (README.md#L2131-L2151):

- **Integrate in altitude, not time** — a fixed time step overshoots during the final plunge; an altitude march is stable and lands on the threshold, with a floor guard against a floating-point infinite loop near the radius's ULP.
- **Calibrate exactly** — since time is inversely proportional to B, one integration at B = 1 and a divide reproduces the observed drop including its curvature; this cut the 30-day-out mean error from 108 days to 3 (README.md#L2138-L2142).
- **Fit the solar trend** — a second parameter, a log-linear density trend read from the object's own record. For KNACKSAT-2's record to 13 September 2026 it is −0.32 %/day, which the README links to solar cycle 25 being past maximum (README.md#L2143-L2146). Until ledger row L111 the fit had two slips of arithmetic (the drop's instants, and the model read up to 4 km low), which put a noise-free made-up record's date five to six weeks early at 180 days; it is now within two days there out to a year, held by `tests/lib/lifetime-trend.test.ts` (README.md#L2146-L2151, CHANGES-FROM-LEGACY.md#L166).

The page names two models, *fixed atmosphere* and *fitted trend*, with the fitted trend as the headline. The band between them on the chart is labelled as model disagreement, not as an uncertainty band (README.md#L2223-L2227).

The 120 km re-entry threshold barely matters: moving it to 100 or 150 km shifts a 170-day answer by 0.16 days (README.md#L2153-L2154).

## Accuracy: the backtest

The forecast was validated on objects that actually re-entered, with decay dates from the CelesTrak SATCAT, by truncating each history at a fixed lead time (README.md#L2158-L2160). Run again with the mended fit on 28 December 2026, on the 24 objects of the first set, which came down within one fortnight, and on eleven more:

| Lead time | One fortnight: n | Median error | Half-IQR | Other dates: n | Median error | Half-IQR |
|---|---|---|---|---|---|---|
| 30 d | 22 | +7 d | 2 d | 8 | +4 d | 12 d |
| 60 d | 22 | +10 d | 5 d | 9 | +12 d | 19 d |
| 90 d | 21 | +22 d | 7 d | 9 | −6 d | 24 d |
| 120 d | 22 | 0 d | 6 d | 8 | −13 d | 27 d |
| 180 d | 22 | −45 d | 10 d | 8 | −49 d | 32 d |
| 270 d | 21 | −157 d | 10 d | 7 | −131 d | 60 d |
| 365 d | 21 | +30 d | 47 d | 6 | −133 d | 97 d |

(README.md#L2162-L2170). The 365-day row is mostly the still-air model's: the fitted trend's projection never came down for 23 of those 27 (README.md#L2177-L2179).

Over both sets the middle error, early or late, of the old fit, the mended fit and the atmosphere held still was 22, 15 and 25 days at 120 days out, 68, 50 and 60 at 180, 16, 24 and 10 at 90, and 145, 155 and 108 at 270. So the mended fit is better than the old at four to six months out, worse at three and no better at nine; and up to three months out, and again at seven and a half to nine, holding the atmosphere still did better than fitting its trend. The headline is still the trend's (README.md#L2181-L2200).

The page's note goes by the length of the forecast shown, not by the lead, which a reader cannot know (README.md#L2202-L2212). Half of the forecasts were: under 60 days, 7 days too late to 15 too early; 60 to 90 days, 12 too late to 75 too early; 90 to 220 days, 20 to 148 too early (the middle one 84), and the page gives the months that moves the date to. For 220 to 330 days the page gives the direction alone, since the size is set by where the backtest's leads end (the middle one 57 days early with leads to 450 days, 165 with leads to 600). From 330 days it is called no forecast. The README's reading: usable to about two months, months early from three (README.md#L2214-L2221). `npm run backtest:decay` prints the tables from saved history pages; the run is kept in `verification/fixtures/decay-backtest.txt`, and a unit test holds the page's words to it (README.md#L2234-L2237).

**Validation limitation.** 22 of the 31 objects that got a date re-entered between 28 Aug and 12 Sep 2026, so their errors are correlated by shared solar weather; the first set's tight half-IQRs are called an artefact, and the bias partly reflects one phase of one solar cycle (README.md#L2229-L2233). [[knacksat-2]] itself went the other way: its September 2026 date will have been over three months late (README.md#L2403-L2407). Running on full histories reproduces real decay dates to ±1 day, but the README excludes this from the table as it only confirms the endgame integration (README.md#L2239-L2242).

## Refusals

The estimator declines to give a date when (README.md#L2246-L2287):

- **Boosted** — sustained rises in the record (e.g. PROGRESS-MS 33, which climbed 271 → 420 km before a deorbit burn).
- **No measurable decay** — station-kept or too high for drag.
- **Too little history** — under about 25 element sets or 45 days.
- **Eccentric** — median eccentricity above 0.02 over the last 45 days. The model applies drag at mean altitude, but an eccentric orbit loses energy at perigee. The page instead reports perigee: under 120 km it says re-entering; above 1,000 km that drag is not what moves the orbit; in between that a circular-orbit date would answer the wrong question. It further distinguishes low-apogee orbits (below 5,000 km; drag brings apogee down first while perigee holds) from high-apogee ones, where lunar and solar perturbations move perigee — a split the README says is not sharp near the 63.4° critical inclination (README.md#L2252-L2280). Near-circular objects, KNACKSAT-2 included (e 0.0008), take the same path as before, "to the bit" (README.md#L2262-L2263).
- **A date already past** — CelesTrak stops publishing element sets once an object is down, so a record ending before its own forecast date reads **Probably re-entered**, with no accuracy claim (README.md#L2282-L2287).

## Planned orbits: an assumed band

For a planned orbit there is no history and the Decay section makes no request. It runs the page's own atmosphere three times using the [[drag-area-over-mass]] as typed: drag ×1, ×3 and ×⅓ (README.md#L2711-L2714). The README contrasts this explicitly with the calibrated case: there a density-scaled band is zero wide; here B is a guess, "so the band is the point" (README.md#L2716-L2718). The factor of 3 is an assumed range covering air density and the craft guess together; the README notes a solar cycle alone swings density at 400 km by about ten (README.md#L2714-L2716).

The output is a duration and a range after the epoch, never a calendar date (README.md#L2720-L2724). For the typical satellite (area over mass 0.0043, circular, 51.6°) (README.md#L2727-L2733):

| Height | Drag ×3 | Middle | Drag ×⅓ |
|---|---|---|---|
| 300 km | 14 days | 41 days | 4.0 months |
| 400 km | 3.6 months | 10.7 months | 2.7 years |
| 500 km | 1.8 years | 5.4 years | 16.2 years |
| 600 km | 9.2 years | 27.5 years | 82.5 years |
| 700 km | 40.7 years | more than a century | more than a century |

The circular model (`Lifetime.integrate`, e under 0.002) hands over to an orbit-averaged perigee march for 0.002 ≤ e ≤ 0.3 with apogee up to 5,000 km and perigee 120–1,000 km; the two agree within 1 % at the boundary (README.md#L2735-L2738). Outside that domain the section gives no estimate and says why: period ≥ 225 minutes, perigee above 1,000 km, apogee past 5,000 km or e above 0.3, perigee under 120 km (*Re-entering*), or zero area over mass (*No drag*) (README.md#L2738-L2742).

The globe's SGP4 propagation and this model agree on the decay rate at the epoch but then diverge; see [[drag-area-over-mass]] for the comparison tables. The README lists among its limits that the lifetime is "an assumed band, not a forecast", with no solar-cycle model (README.md#L2889-L2895).

## Related

- [[decay-comparison]] — several spacecraft's forecasts on one chart.
- [[knacksat-2]] — the worked example.
- [[sgp4-propagation]] — the independent B*-based check and the globe's own decay.
- [[decayed-objects]] — how the console handles objects that are already down.
- [[readme-decay-and-planner]] — source summary.
