---
type: source
title: "README — The mission planner"
authors: ["SattrackSlop project"]
raw: "README.md#L2798-L3907"
snapshot: "34a23be (2026-12-07)"
ingested: 2026-12-07
created: 2026-12-07
updated: 2026-12-07
tags: [moon, orbital-mechanics, architecture, verification]
entities: [mission-planner, earth-moon-page, lunar-track-console, orbit-planner]
concepts: [libration-points, regression-gate, layer-dependency-rule, verbatim-ports, data-provenance, assignment-snapshot-tle-embedded]
---

# README — The mission planner

One section of the project `README.md` (part of [[sattrackslop-readme]]), *The mission planner*, an introduction and fifteen subsections. It describes `mission.html`, a second page marked *testing* that flies a craft "the way Kerbal Space Program does" around the Earth and the Moon, starting from a catalogue spacecraft, a lunar orbiter, an orbit designed in the console's [[orbit-planner]] or an orbit of the reader's own (README.md#L2800-L2803). The craft has a dry mass, propellant, specific impulse and thrust; manoeuvre nodes are placed and shaped, or an orbit wanted is dragged into shape and the page finds the burns; trips to the Moon, a planet or a moon are planned from a porkchop and can be flown again with every body's pull; the [[earth-moon-page]] is folded in as the Lagrange points of any pair; and the address carries the plan (README.md#L2803-L2809). The ledger rows are L69 and L70 (README.md#L2808). See [[mission-planner]] for the entity page.

## Introduction (L2794–L2805)

- Starting points: SGP4 on a catalogue spacecraft's current element set, a lunar track console orbiter's daily element sets from JPL Horizons, a planner orbit (read, never written), or the reader's own orbit on sliders (README.md#L2800-L2803).
- Mass and engine come from GCAT where it has a real spacecraft's figures; the page says what Δv the tank holds (README.md#L2803-L2804).
- Nodes are shaped with KSP's handles or typed; or the orbit wanted is dragged and the burns found (README.md#L2804-L2806).
- The plan is carried in the address, so a bookmark, reload or sent link opens the same plan (README.md#L2808-L2809).

## A page beside the console, not in it (L2807–L2836)

- **Separate build.** `vite.mission.config.ts`, run after the console's by `npm run build:site`, into `dist/mission.html` and `dist/mission/assets/` (README.md#L2813-L2814). Making it a second input of the console's build would have let the bundler share the Svelte runtime, satellite.js and three and re-cut the console's chunks; as built, the console's `dist/index.html` and `dist/assets/` are byte for byte what they are without the planner, all 57 files hashed against a build of `main` (README.md#L2814-L2816).
- **Imports one way.** The planner imports the console's maths, catalogue, element-set source, styles and UI pieces; `npm run check:deps` refuses the other direction (README.md#L2816-L2817). See [[layer-dependency-rule]].
- **Clock and view.** It has its own clock; the 3D view is three r128 with OrbitControls and draws a frame only when something moved (README.md#L2817-L2818).
- **How the path is drawn.** Arc by arc in the colour of the body it is about, as KSP's map view; a run of lunar orbits is drawn about one Moon (where it is now while in the run, at the run's start before, at the run's end after), because drawn as flown the Moon's 7,000 km of motion in a low orbit's two hours smears the loop into a coil; a flyby is drawn as flown (README.md#L2820-L2828).
- **The Moon on arrival.** When the path enters the Moon's sphere, a faint Moon is drawn where it will be at the closest approach on the way in (`encounters` in `src/lib/mission/patched.ts`): the first periselene, the instant of a node that turns the craft away, or the surface for an impact (README.md#L2830-L2836). It is labelled with the time into the plan, keeps a fixed-size ring far out, and goes once the clock reaches its instant (README.md#L2837-L2840).

## The panel: the plan at a glance, and its parts in tabs (L2838–L2863)

- The panel opens with the mode switch (*Simple · 2D* or *Full · 3D*), then the plan at a glance (`PlanSummary.svelte`, `src/lib/mission/summary.ts`): the craft, the Δv the reached burns ask of the tank with a bar (red, with the shortfall, when past the tank), and when and how the plan ends (README.md#L2844-L2850).
- Five tabs built on the console's `Tabs.svelte`, every panel kept in the page: **Burns** (open first), **Craft**, **Target**, **Trip** and **Lagrange** (README.md#L2852-L2855).
- A link opens the tab of what it carries; each tab opens with one sentence and folds the long explanation under *How it works* (README.md#L2856-L2859). On a phone or tablet 700 px tall or more the view and clock stay at the top while the panel scrolls (README.md#L2860-L2861).
- Labels have a priority order, a body's name first and an orbit's Pe and Ap last (README.md#L2862-L2864).
- Before the tabs the panel was 3,512 px in an 847 px window, 4,470 px on a phone, with about 900 words before the controls (README.md#L2866-L2867).

## Simple mode: a flat map, and steps in plain words (L2865–L2901)

- *Simple · 2D* (`view.mode`, `mode=2d` in a link) is another view of the same plan, not other physics; its tabs are **Steps**, **Burns** and **Craft** (README.md#L2871-L2873).
- **The flat map** (`src/lib/mission/simple.ts`, `state/simple.svelte.ts`): the plane is the Moon's orbit at the plan's start when the Moon is in the plan, else the start orbit's; seen from above with north up, so an orbit going with the Moon is anticlockwise; `setFlat` turns OrbitControls' turning off; an own orbit is kept in that plane, a real satellite drawn tilted (README.md#L2874-L2881).
- **Burns in the plane:** four handles (speed up/down, out/in); the orbit reads as low point, high point and one lap (README.md#L2882-L2885).
- **Steps** (`StepsPanel.svelte`, `state/steps.svelte.ts`) are worked on the orbit after the last burn and put in as ordinary burns, said in plain words with Undo: change high or low point, make round, a round orbit at a height (`roundOrbit`), come down through the air (`comeDown`), turn into the Moon's plane, go to the Moon (the trip's porkchop and aiming in the plane), stay there, and come home (`homeFrom`) (README.md#L2886-L2898).
- `homeFrom` from a 100 km lunar orbit at four dates costs 775 to 796 m/s, with perigee 49.7 to 50.0 km (README.md#L2898-L2902).
- The default lunar probe's 2,831 m/s does not take it to the Moon, round it and home (about 4,700 m/s from 300 km) (README.md#L2904-L2905).

## The craft's mass and engine (L2903–L2943)

- Class presets: CubeSat on cold gas, small satellite on hydrazine, lunar probe, Apollo-like service module, electric small satellite (README.md#L2909-L2911). For real spacecraft the page looks up GCAT, Jonathan McDowell's catalogue, which is CC-BY 4.0 and credited (README.md#L2911-L2912).
- **The bake.** `npm run gcat:bake` (`verification/tools/fetch-gcat.js`) fetched GCAT's satcat (18.4 MiB) and engine table (146 KiB) once, kept 2,059 of the console's 2,158 spacecraft and the three lunar orbiters, and wrote `data/known-craft.json` (133 KB, 29 KB gzipped); `verification/fixtures/gcat.json` records sizes, SHA-256 and counts, held by `tests/mission/known.test.ts` (README.md#L2915-L2921). See [[data-provenance]].
- **Masses.** The dry mass is filled in, and GCAT's mass less dry mass as propellant at launch; 890 figures are GCAT estimates; 25544 is Zarya alone (README.md#L2924-L2929).
- **Engines.** 708 rows name an engine; `matchEngine` (`src/lib/mission/known.ts`) matches by name, then by family only when every engine of that name agrees within 3 %; 163 found by name and 248 by family; the rest keep the engine last chosen (README.md#L2932-L2941). Thrust under 5 N reads 0.00 kN and counts as not given (README.md#L2942-L2943).
- A preset or typed figure replaces GCAT's; `?tle=embedded` keeps catalogue spacecraft on shipped element sets, and the browser suite runs that way (README.md#L2945-L2947). See [[assignment-snapshot-tle-embedded]].

## Manoeuvre nodes (L2945–L2985)

- A node is an instantaneous burn in prograde, normal and radial-out components, m/s (README.md#L2951-L2952).
- **Placing.** A click puts a node at the next pass of that point after the instant on screen; a dragged node slides along its arc a revolution at a time, never past a neighbour (README.md#L2954-L2957).
- **Handles.** Six, in KSP's colours, on 46 px stalks, picked within 16 px (26 px by finger) (README.md#L2958-L2960). Rate grows as the square of the pull: nothing in the first 4 px, 100 m/s per second at 64 px, at most 2,000 m/s per second; *Fine* or Shift gives a tenth (README.md#L2961-L2962). `verify-mission-ui.js` checks the bound, not exact values (one run: 155.4 m/s in 1.05 s at 80 px against the law's 169) (README.md#L2964-L2967).
- **Typed** components and instant are the keyboard's way (README.md#L2968-L2969).
- **Cost.** The tank is drawn on in the order the plan reaches nodes; each node shows Δv, a centred burn time, propellant, mass and Δv left, and the orbit it leaves, with warnings for short tanks, long burns (over a tenth of an orbit) and nodes outside the plan (README.md#L2970-L2978).
- **Quick nodes:** circularize, set Ap/Pe, match the equator or the Moon's plane, in closed form on the first arc that reaches the point (README.md#L2979-L2986). From the 300 km circle, the two Hohmann burns to 35,786 km are 2,426 and 1,467 m/s, and the lunar probe falls 1,062 m/s short of the second (README.md#L2988-L2989).

## The orbit you want (L2987–L3054)

- A dashed ghost orbit shaped by four handles (Pe, Ap, node, tilt) or typed; Shift snaps to 10 km and 1° (README.md#L2993-L3003).
- **Limits.** Apoapsis ceiling 277,439 km about the Earth and 57,827 km (nine tenths of the sphere) about the Moon (README.md#L3004-L3007). Heights are above the body and angles to its own equator (README.md#L3010-L3011).
- **Presets.** About the Earth: geostationary, its transfer, Molniya (540 × 39,900 km at 63.4°), sun-synchronous, *Bring it down*, graveyard; about the Moon, 100 km polar and equatorial circles (README.md#L3012-L3020).
- **The transfer** (`src/lib/mission/transfer.ts`): closed forms (Hohmann, bi-elliptic, shared plane change, bi-elliptic with far-apoapsis turn) and a two-burn Lambert search; each is flown two-body and kept if within 1 km and 0.01° (README.md#L3024-L3030). It takes 2 to 9 ms a target, so it runs on every frame of a drag (README.md#L3030-L3032). The page shows the cheapest, tank fit, whether the whole plan ends there under patched conics, alternatives and rejected counts; *Use these burns* inserts nodes (README.md#L3032-L3043). A target about the other body is refused (README.md#L3043-L3045).
- **Checked in the page** from 300 km at 28.5°: geostationary 4,231 m/s in two burns over 5.28 h; Ap dragged to 42,676 km gives 4,187 m/s; sun-synchronous at 300 km is 96.695°, 0.023° from J2's closed form; from LRO, 100 km polar is 181 m/s (README.md#L3047-L3058).

## The Moon it draws (L3056–L3079)

- Surface: the LRO Wide Angle Camera global mosaic, 100 m a pixel, public domain, credited as LROC asks (README.md#L3062-L3064).
- `npm run moon:map` (`verification/tools/fetch-moon-map.js`) fetched Moon Trek's level 2 once (32 tiles, 1.6 MB) and stitched a 2048 × 1024 map, 745 KB, to `src/assets/mission/moon-lroc-wac-2048.jpg`, recorded in `verification/fixtures/moon-map.json` (README.md#L3066-L3069).
- The tool refuses a turned, upside-down or mirrored map by three brightness comparisons (near/far 72.1 vs 88.9; north/south 64.8 vs 79.3; west/east 67.7 vs 76.5) (README.md#L3071-L3075).
- Rotation by the Moon's IAU model (`bodyFixedToModMatrix` in `src/lib/mission/frames.ts`); over a year the sub-Earth point stays within 7.90° longitude and 6.84° latitude (README.md#L3080-L3083).

## The model (L3081–L3262)

- **Patched conics.** Two-body arcs handed over at the Laplace sphere: 66,183 km about the Moon, 924,647 km about the Earth (beyond which "the Sun is not modelled") (README.md#L3087-L3089). Arcs end at 120 km re-entry, the Moon's surface or a sphere edge; sphere entry is searched with a step that cannot pass over an entry, then halved to a millisecond (README.md#L3089-L3093). A start on the sphere's edge is not an entry: 186 of 370 measured exits started up to 0.1 mm inside (README.md#L3093-L3096). Arcs use universal variables (README.md#L3096-L3097).
- **A tree of bodies** (`src/lib/mission/sky.ts`): each child searched on its own bounds, the earliest entry winning; an Earth arc makes the same search as before the tree, which the planner's gate holds (README.md#L3099-L3110). Pole (`poleOf`), ceiling, visits and end words come from each body's record (README.md#L3112-L3117).
- **The frame edge.** The Earth and Moon in the mean equator and equinox of date held at an epoch; every other body in ICRF; crossings turned by the precession at that epoch (README.md#L3119-L3122). Turned at the crossing instead, a Mars transfer would be 1,457 to 33,930 km off (README.md#L3122-L3124). `craftIn` gives the craft about any body (README.md#L3126-L3128).
- **The planets.** JPL DE440 via `npm run de440:bake` (`verification/tools/bake-de440.js`): records for 2000–2100 in `data/de440/de440-2000.bin` to `de440-2090.bin`, about 4.8 MB, with `index.json` (README.md#L3133-L3138). Evaluated by Clenshaw's recurrence (`src/lib/mission/de440.ts`); all 1,042 JPL test points for 2000–2100 held to 1.07·10⁻¹⁴ AU (README.md#L3138-L3142). The planner's Earth is the barycentre less the Moon's share of lunar.ts's Moon, at most 0.331 km from DE440's Earth (README.md#L3143-L3145). Held by `tests/mission/de440.test.ts` (README.md#L3147-L3148).
- **The sky about the Sun.** `solarSky` (`src/lib/mission/solar.ts`): the Sun as root, planetary barycentres as children; arc end heights per body; 101 gate plans fly identically to the Earth's own sky up to the arc leaving the Earth's sphere (README.md#L3150-L3158). Decades are fetched from the page's own server when needed (`src/mission/state/sky.svelte.ts`) (README.md#L3160-L3163).
- **The moons.** Nineteen, in `data/moons.json` (17,930 bytes) via `npm run moons:bake` (README.md#L3165-L3171). JPL's mean elements do not hold as published, so the bake fits its own precessing ellipses to Horizons and refuses a fit missing by over 5 % (README.md#L3175-L3185). Worst misses: Ganymede 6,859 km, Iapetus 10,133 km, Tethys 11,662 km; Phobos 4.5 % of its orbit; the page calls the moons approximate (README.md#L3187-L3190). Phobos, Deimos, Enceladus and Miranda are drawn but not patched (README.md#L3196-L3197).
- **The small bodies.** 4,049 in `data/small-bodies.json` (509,294 bytes) via `npm run small:bake`: 2,542 asteroids, 1,010 near-Earth asteroids, 497 comets; Pluto left to DE440 (README.md#L3204-L3210). Flown two-body about the Sun (`src/lib/mission/small.ts`), with a table of drift against Horizons (Ceres 100,782 km a year on) (README.md#L3222-L3231). Only the body picked joins the sky (README.md#L3238-L3239).
- **Constants and frames.** GMs 398,600.435507 and 4,902.800118 km³/s²; radii 6,378.137 and 1,737.4 km; SGP4 states turned from TEME by the nutation, lunar orbiters' ICRF sets precessed (README.md#L3246-L3249). The lunar ephemeris, IAU rotation and two-body track are the Moon pages' code moved into TypeScript and held bit for bit (README.md#L3249-L3251). See [[verbatim-ports]].
- **Lambert.** Izzo's method written from the paper; influenceth/lambert-orbit was the reference and is not used (it credits a GPL-3.0 port); checked against `verification/reference/lambert-uv.js` on 10,000 transfers to 1·10⁻⁸ (README.md#L3253-L3258).
- **Aiming at the Moon.** Gauss–Newton with Levenberg damping, continuation and a budget; inclination aimed in the B-plane, cos i = cos θ·sin δ (README.md#L3260-L3266).

## The view among the planets (L3264–L3334)

- *Bodies* gives a check mark per body: the Earth always, the Moon, the Sun with the planets, each planet with its moons, a small body picked (README.md#L3270-L3275). With the Sun cleared the planner is the Earth and Moon as always and the gate holds it; with the Moon cleared too, the Earth alone (README.md#L3280-L3282).
- With the Sun checked, time warp goes to ×10M and the horizon to ten years; a start outside 2000–2100 is not flown (README.md#L3286-L3289).
- **Where an arc is drawn** (`src/lib/mission/drawn.ts`): each arc about its own body, the view centred on its root; held unbroken to 0.1 m by `tests/mission/drawn.test.ts` (README.md#L3291-L3303).
- **Precision.** Bodies and 24-point line chunks placed in double precision; the craft's marker was 2.2 px off and is now on centre to the pixel (README.md#L3305-L3310).
- Orbits sampled so lines pass through the bodies they carry (README.md#L3312-L3317); one search box finds planets, moons, asteroids and comets, fetching the 0.5 MB on first use (README.md#L3319-L3324); small bodies are rings under 7 px (README.md#L3326-L3329); a list of bugs found while checking (README.md#L3331-L3338).

## The Lagrange points, and the frame turning with a pair (L3336–L3373)

- The Earth–Moon page's libration points for any pair the plan is flown among (`src/lib/mission/lpoints.ts`, `LagrangePanel.svelte`), with distances, stability, mass ratio, separation, barycentre and Routh's verdict (README.md#L3342-L3346). See [[libration-points]].
- The collinear points are the Moon page's own roots (`Lunar.collinear`); for the Earth and Moon they equal the Moon page's `lagrange()` to the bit at 64 instants (README.md#L3347-L3350). The secondary is taken with its moons at their barycentre (README.md#L3351-L3353).
- Stability: Routh's limit 0.03852; Pluto–Charon (μ = 0.1088) is over it, their L4 and L5 e-folding in 2.6 days (README.md#L3354-L3357).
- **Turning with the pair** draws the plan in the frame the points stand still in; fixed-frame items are not drawn and nodes are edited with the view still (README.md#L3363-L3368). Points are spaced by true anomaly (3°) and by time (2° of frame turn) after a first draft left the craft 15 px off its line (README.md#L3370-L3374).
- `public/moon.html` sends the reader to `mission.html#lagrange`; the console's links go to the planner (README.md#L3376-L3377). See [[earth-moon-page]].

## A trip to another body (L3375–L3452)

- Four steps, each an ordinary node once in the plan; destinations are a child of the orbit's body or, in the Sun's sky, a sibling (README.md#L3381-L3383).
- **Windows.** A porkchop in a Web Worker (`src/mission/workers/trip.worker.ts`, check-deps layer `mworkers`, lib and shared only) (README.md#L3385-L3387): to the Moon two days of departures and 2.5 to 5.5 days of flight; to a moon, scaled to its period; to a small body, a rendezvous (Eros: 10,198 m/s); to a planet, `transferPorkchop` in `porkchop.ts` over a synodic period and a fifth, a 120 × 60 grid in 20 to 70 ms (README.md#L3388-L3400). From 300 km at 28.5° the 2028 Mars window costs 11,495 m/s and the 2026 window 3,601 m/s (README.md#L3404-L3407).
- **Departure** (`src/lib/mission/trip.ts`): burn point ν∞ behind the asymptote; excess velocity corrected at the sphere's edge by `departureTo` (uncorrected, a Mars cruise missed by 4.4 million km); sent off-centre by the impact parameter (`arrivalPoint`) (README.md#L3409-L3428).
- **Aiming, insertion, visits.** `aimAt` and `insertionAt` (`target.ts`) generalise the Moon's, which the gate holds; `visits` reads out each visit (README.md#L3430-L3436).
- **Earth–Mars Hohmann against the closed form** (`verify-mission.js`, section 5): least C3 8.6793 km²/s²; flown burns 3,549.6 and 2,077.2 m/s, within 2.6 and 1.2 m/s of the closed form once the sphere-edge potential term is added; held to envelope plus 20 % (README.md#L3438-L3448).
- Not yet built: a free return; the orbit wanted about the Sun or a planet (README.md#L3454-L3456).

## Probes from JPL Horizons (L3454–L3485)

- *Probe* starts from one of eight real spacecraft, its state about the Sun from Horizons through the page's own server (`src/mission/state/probes.svelte.ts`, `/api/horizons/:probe`) (README.md#L3460-L3464). Without the server (`/api/health`) there is no probe to pick (README.md#L3465-L3467).
- Juno at 09:00 UT on 2026-10-29 is flown on a 32.7-day orbit with e = 0.973 (README.md#L3470-L3472). A probe keeps the chosen preset; GCAT is not used (README.md#L3475-L3476).
- `tests/server/horizons.test.ts` holds the route to recorded answers in `tests/server/fixtures` (README.md#L3478-L3486).

## The plan in the link (L3487–L3511)

- `src/lib/mission/link.ts` and `src/mission/state/link.svelte.ts` write the plan into the address's fragment, which a browser never sends to a server (README.md#L3493-L3495).
- It holds the start, craft (element set carried for catalogue and planner orbits), mass and engine, nodes, horizon, check marks, orbit wanted and transfer, and view focus and Lagrange pair (README.md#L3496-L3501).
- **Exact:** shortest round-tripping decimals, −0 kept; node instants as milliseconds after the start, or whole after `@` (README.md#L3502-L3504). **Read strictly:** an unflyable value refuses the link with a note naming the part (README.md#L3505-L3508). **Written gently:** `history.replaceState`, after 0.3 s still and at most once a second (Safari's limit) (README.md#L3509-L3513). *Copy link* in the header (README.md#L3514-L3515).

## What patched conics cost, measured (L3513–L3572)

- `verify-mission.js` re-flies eight aimed trips with a Dormand–Prince 5(4) Earth–Moon integration written apart from the planner (README.md#L3519-L3521). Integrated periselenes are always lower and sooner, by −67.9 to −833.3 km and 54.6 to 183.5 min; four are impacts (README.md#L3523-L3536). Two-body arcs are 463 km from SGP4 a day later for the ISS and 1,056 km for KNACKSAT-2 (README.md#L3538-L3540).
- **Every body's pull** (`src/lib/mission/fullpull.ts`, in the trip worker): 30 bodies among the planets, indirect term, `dopri.ts` held bit for bit to the suite's integrator; reads out visits, kept departure speed and end miss (README.md#L3542-L3554). It reproduces the eight trips exactly (section 6) (README.md#L3556-L3557).
- The 2028 Mars trip keeps 2.833 km/s beyond the Earth's pull against 2.990 under patched conics and passes Mars 13.4 million km out, 15.9 days late (README.md#L3563-L3567). Juno's perijove: 8,592 km against 8,212 km by patched conics (README.md#L3571-L3572). Budget: 150,000 steps (README.md#L3574-L3576).

## What is checked (L3574–L3902)

- **Unit tests.** `tests/mission/` (225 tests) and `tests/lib/lunar-equivalence.test.ts` (11), covering universal variables, conics, Lambert, patched conics, GCAT, the Moon on arrival, nodes, the orbit wanted, drawing, moons, Lagrange points, the summary, Simple mode, the link, small bodies, full pull and trips (README.md#L3580-L3696).
- **Browser.** `verify-mission-ui.js` (170 checks) works every feature as a reader would, including "nothing fetched from anyone else" (README.md#L3698-L3783).
- **Layout and accessibility.** `verify-mission-layout.js` (`npm run mission-layout`) at ten sizes, light and dark, sixteen states; listed fixes (README.md#L3785-L3797). `axe-mission.js` (`npm run mission-axe`, strict) at five viewports, both schemes, 160 runs, none failing; listed fixes (README.md#L3797-L3801).
- **Moon map** held to its record and credit (README.md#L3802-L3804).
- **The planner's own gate.** `npm run gate:mission` (`verification/gate/mission-golden.js`) flies fixed plans in blank Chromium and compares with `verification/gate/mission-golden.json` (278 KB) as text, printing BIT-IDENTICAL or the first moved value (README.md#L3806-L3821). Cases in `mission-golden-cases.js` (README.md#L3813-L3820). A search constant nudged by 10⁻⁷ moved 11 of the 27 cases (README.md#L3822-L3823). Recorded at 330773f before the body-tree refactor; `--write` only from committed maths, re-recording needs `--because` (README.md#L3824-L3827). See [[regression-gate]].
- **Faults put in.** `npm run mutate:mission` checks the unmutated copy passes, then 200 faults (`verification/fixtures/mutants-mission.json`) (README.md#L3829-L3890). Each of the 199 is caught in 27.4 minutes; one marked equivalent goes through (README.md#L3892-L3893). Failures without a named test, and time-limit stops, count as missed; a time-limit stop exposed an endless halving in the Moon search, now fixed, and a removed step-bound term cut search steps about 15 % (README.md#L3895-L3906).

## Where this fits

- [[mission-planner]] — the page as an entity.
- [[earth-moon-page]], [[libration-points]] — the page folded in (L70) and its points.
- [[lunar-track-console]] — source of the lunar orbiters and the Moon pages' code.
- [[orbit-planner]] — the console's own planner, a different feature whose orbits this page reads.
- [[regression-gate]], [[layer-dependency-rule]], [[verbatim-ports]], [[data-provenance]].
