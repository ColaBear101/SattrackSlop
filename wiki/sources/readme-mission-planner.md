---
type: source
title: "README — The mission planner"
authors: ["SattrackSlop project"]
raw: "README.md#L2937-L4138"
snapshot: "34a23be (2026-12-07)"
ingested: 2026-12-07
created: 2026-12-07
updated: 2026-12-23
tags: [moon, orbital-mechanics, architecture, verification]
entities: [mission-planner, earth-moon-page, lunar-track-console, orbit-planner]
concepts: [libration-points, regression-gate, layer-dependency-rule, verbatim-ports, data-provenance, assignment-snapshot-tle-embedded]
---

# README — The mission planner

One section of the project `README.md` (part of [[sattrackslop-readme]]), *The mission planner*, an introduction and sixteen subsections. It describes `mission.html`, a second page marked *testing* that flies a craft "the way Kerbal Space Program does" around the Earth and the Moon, starting from a catalogue spacecraft, a lunar orbiter, an orbit designed in the console's [[orbit-planner]] or an orbit of the reader's own (README.md#L2939-L2942). The craft has a dry mass, propellant, specific impulse and thrust; manoeuvre nodes are placed and shaped, or an orbit wanted is dragged into shape and the page finds the burns; trips to the Moon, a planet or a moon are planned from a porkchop and can be flown again with every body's pull; the [[earth-moon-page]] is folded in as the Lagrange points of any pair; and the address carries the plan (README.md#L2942-L2948). The ledger rows are L69 and L70 (README.md#L2947). See [[mission-planner]] for the entity page.

## Introduction (L2937–L2948)

- Starting points: SGP4 on a catalogue spacecraft's current element set, a lunar track console orbiter's daily element sets from JPL Horizons, a planner orbit (read, never written), or the reader's own orbit on sliders (README.md#L2939-L2942).
- Mass and engine come from GCAT where it has a real spacecraft's figures; the page says what Δv the tank holds (README.md#L2942-L2943).
- Nodes are shaped with KSP's handles or typed; or the orbit wanted is dragged and the burns found (README.md#L2943-L2945).
- The plan is carried in the address, so a bookmark, reload or sent link opens the same plan (README.md#L2947-L2948).

## A page beside the console, not in it (L2950–L2979)

- **Separate build.** `vite.mission.config.ts`, run after the console's by `npm run build:site`, into `dist/mission.html` and `dist/mission/assets/` (README.md#L2952-L2953). Making it a second input of the console's build would have let the bundler share the Svelte runtime, satellite.js and three and re-cut the console's chunks; as built, the console's `dist/index.html` and `dist/assets/` are byte for byte what they are without the planner, all 57 files hashed against a build of `main` (README.md#L2953-L2955).
- **Imports one way.** The planner imports the console's maths, catalogue, element-set source, styles and UI pieces; `npm run check:deps` refuses the other direction (README.md#L2955-L2956). See [[layer-dependency-rule]].
- **Clock and view.** It has its own clock; the 3D view is three r128 with OrbitControls and draws a frame only when something moved (README.md#L2956-L2957).
- **How the path is drawn.** Arc by arc in the colour of the body it is about, as KSP's map view; a run of lunar orbits is drawn about one Moon (where it is now while in the run, at the run's start before, at the run's end after), because drawn as flown the Moon's 7,000 km of motion in a low orbit's two hours smears the loop into a coil; a flyby is drawn as flown (README.md#L2959-L2967).
- **The Moon on arrival.** When the path enters the Moon's sphere, a faint Moon is drawn where it will be at the closest approach on the way in (`encounters` in `src/lib/mission/patched.ts`): the first periselene, the instant of a node that turns the craft away, or the surface for an impact (README.md#L2969-L2975). It is labelled with the time into the plan, keeps a fixed-size ring far out, and goes once the clock reaches its instant (README.md#L2976-L2979).

## The panel: the plan at a glance, and its parts in tabs (L2981–L3006)

- The panel opens with the mode switch (*Simple · 2D* or *Full · 3D*), then the plan at a glance (`PlanSummary.svelte`, `src/lib/mission/summary.ts`): the craft, the Δv the reached burns ask of the tank with a bar (red, with the shortfall, when past the tank), and when and how the plan ends (README.md#L2983-L2989).
- Five tabs built on the console's `Tabs.svelte`, every panel kept in the page: **Burns** (open first), **Craft**, **Target**, **Trip** and **Lagrange** (README.md#L2991-L2994).
- A link opens the tab of what it carries; each tab opens with one sentence and folds the long explanation under *How it works* (README.md#L2995-L2998). On a phone or tablet 700 px tall or more the view and clock stay at the top while the panel scrolls (README.md#L2999-L3000).
- Labels have a priority order, a body's name first and an orbit's Pe and Ap last (README.md#L3001-L3003).
- Before the tabs the panel was 3,512 px in an 847 px window, 4,470 px on a phone, with about 900 words before the controls (README.md#L3005-L3006).

## Simple mode: a flat map, and steps in plain words (L3008–L3046)

- *Simple · 2D* (`view.mode`, `mode=2d` in a link) is another view of the same plan, not other physics; its tabs are **Steps**, **Burns** and **Craft** (README.md#L3010-L3012).
- **The flat map** (`src/lib/mission/simple.ts`, `state/simple.svelte.ts`): the plane is the Moon's orbit at the plan's start when the Moon is in the plan, else the start orbit's; seen from above with north up, so an orbit going with the Moon is anticlockwise; `setFlat` turns OrbitControls' turning off; an own orbit is kept in that plane, a real satellite drawn tilted (README.md#L3013-L3020).
- **Burns in the plane:** four handles (speed up/down, out/in); the orbit reads as low point, high point and one lap (README.md#L3021-L3024).
- **Steps** (`StepsPanel.svelte`, `state/steps.svelte.ts`) are worked on the orbit after the last burn and put in as ordinary burns, said in plain words with Undo: change high or low point, make round, a round orbit at a height (`roundOrbit`), come down through the air (`comeDown`), turn into the Moon's plane, go to the Moon (the trip's porkchop and aiming in the plane), stay there, and come home (`homeFrom`) (README.md#L3025-L3039).
- `homeFrom` from a 100 km lunar orbit at four dates costs 775 to 796 m/s, with perigee 49.7 to 50.0 km (README.md#L3039-L3043).
- The default lunar probe's 2,831 m/s does not take it to the Moon, round it and home (about 4,700 m/s from 300 km) (README.md#L3045-L3046).

## The craft's mass and engine (L3048–L3088)

- Class presets: CubeSat on cold gas, small satellite on hydrazine, lunar probe, Apollo-like service module, electric small satellite (README.md#L3050-L3052). For real spacecraft the page looks up GCAT, Jonathan McDowell's catalogue, which is CC-BY 4.0 and credited (README.md#L3052-L3053).
- **The bake.** `npm run gcat:bake` (`verification/tools/fetch-gcat.js`) fetched GCAT's satcat (18.4 MiB) and engine table (146 KiB) once, kept 2,059 of the console's 2,158 spacecraft and the three lunar orbiters, and wrote `data/known-craft.json` (133 KB, 29 KB gzipped); `verification/fixtures/gcat.json` records sizes, SHA-256 and counts, held by `tests/mission/known.test.ts` (README.md#L3056-L3062). See [[data-provenance]].
- **Masses.** The dry mass is filled in, and GCAT's mass less dry mass as propellant at launch; 890 figures are GCAT estimates; 25544 is Zarya alone (README.md#L3065-L3070).
- **Engines.** 708 rows name an engine; `matchEngine` (`src/lib/mission/known.ts`) matches by name, then by family only when every engine of that name agrees within 3 %; 163 found by name and 248 by family; the rest keep the engine last chosen (README.md#L3073-L3082). Thrust under 5 N reads 0.00 kN and counts as not given (README.md#L3083-L3084).
- A preset or typed figure replaces GCAT's; `?tle=embedded` keeps catalogue spacecraft on shipped element sets, and the browser suite runs that way (README.md#L3086-L3088). See [[assignment-snapshot-tle-embedded]].

## Manoeuvre nodes (L3090–L3130)

- A node is an instantaneous burn in prograde, normal and radial-out components, m/s (README.md#L3092-L3093).
- **Placing.** A click puts a node at the next pass of that point after the instant on screen; a dragged node slides along its arc a revolution at a time, never past a neighbour (README.md#L3095-L3098).
- **Handles.** Six, in KSP's colours, on 46 px stalks, picked within 16 px (26 px by finger) (README.md#L3099-L3101). Rate grows as the square of the pull: nothing in the first 4 px, 100 m/s per second at 64 px, at most 2,000 m/s per second; *Fine* or Shift gives a tenth (README.md#L3102-L3103). `verify-mission-ui.js` checks the bound, not exact values (one run: 155.4 m/s in 1.05 s at 80 px against the law's 169) (README.md#L3105-L3108).
- **Typed** components and instant are the keyboard's way (README.md#L3109-L3110).
- **Cost.** The tank is drawn on in the order the plan reaches nodes; each node shows Δv, a centred burn time, propellant, mass and Δv left, and the orbit it leaves, with warnings for short tanks, long burns (over a tenth of an orbit) and nodes outside the plan (README.md#L3111-L3119).
- **Quick nodes:** circularize, set Ap/Pe, match the equator or the Moon's plane, in closed form on the first arc that reaches the point (README.md#L3120-L3127). From the 300 km circle, the two Hohmann burns to 35,786 km are 2,426 and 1,467 m/s, and the lunar probe falls 1,062 m/s short of the second (README.md#L3129-L3130).

## The orbit you want (L3132–L3225)

- A dashed ghost orbit shaped by four handles (Pe, Ap, node, tilt) or typed; Shift snaps to 10 km and 1° (README.md#L3134-L3144).
- **Limits.** Apoapsis ceiling 277,439 km about the Earth and 57,827 km (nine tenths of the sphere) about the Moon (README.md#L3145-L3148). Heights are above the body and angles to its own equator (README.md#L3151-L3152).
- **Presets.** About the Earth: geostationary, its transfer, Molniya (540 × 39,900 km at 63.4°), sun-synchronous, *Bring it down*, graveyard; about the Moon, 100 km polar and equatorial circles (README.md#L3153-L3161).
- **The transfer** (`src/lib/mission/transfer.ts`): closed forms (Hohmann, bi-elliptic, shared plane change, bi-elliptic with far-apoapsis turn) and a two-burn Lambert search; each is flown two-body and kept if within 1 km and 0.01° (README.md#L3165-L3171). It takes 2 to 9 ms a target, so it runs on every frame of a drag (README.md#L3171-L3173). The page shows the cheapest, tank fit, whether the whole plan ends there under patched conics, alternatives and rejected counts; *Use these burns* inserts nodes (README.md#L3173-L3184). A target about the other body is refused (README.md#L3184-L3212).
- **Among the planets** (README.md#L3188-L3212): about the eight planets and fifteen moons with a sphere to orbit in, not the Sun or a small body. Low circles at 100 km above the ground or the top of the air (Mars 225 km, Venus 300, Titan 1,370), a twentieth of a giant's radius (Jupiter 3,600 km); *Bring it down* 70 km under the top of the air. Ceilings: 516,105 km about Mars, 340,697 about Jupiter (short of Io), 9,956 about Pluto (short of Charon).
- **Checked in the page** from 300 km at 28.5°: geostationary 4,231 m/s in two burns over 5.28 h; Ap dragged to 42,676 km gives 4,187 m/s; sun-synchronous at 300 km is 96.695°, 0.023° from J2's closed form; from LRO, 100 km polar is 181 m/s (README.md#L3214-L3225).

## The Moon it draws (L3227–L3250)

- Surface: the LRO Wide Angle Camera global mosaic, 100 m a pixel, public domain, credited as LROC asks (README.md#L3229-L3231).
- `npm run moon:map` (`verification/tools/fetch-moon-map.js`) fetched Moon Trek's level 2 once (32 tiles, 1.6 MB) and stitched a 2048 × 1024 map, 745 KB, to `src/assets/mission/moon-lroc-wac-2048.jpg`, recorded in `verification/fixtures/moon-map.json` (README.md#L3233-L3236).
- The tool refuses a turned, upside-down or mirrored map by three brightness comparisons (near/far 72.1 vs 88.9; north/south 64.8 vs 79.3; west/east 67.7 vs 76.5) (README.md#L3238-L3242).
- Rotation by the Moon's IAU model (`bodyFixedToModMatrix` in `src/lib/mission/frames.ts`); over a year the sub-Earth point stays within 7.90° longitude and 6.84° latitude (README.md#L3247-L3250).

## The model (L3252–L3433)

- **Patched conics.** Two-body arcs handed over at the Laplace sphere: 66,183 km about the Moon, 924,647 km about the Earth (beyond which "the Sun is not modelled") (README.md#L3254-L3256). Arcs end at 120 km re-entry, the Moon's surface or a sphere edge; sphere entry is searched with a step that cannot pass over an entry, then halved to a millisecond (README.md#L3256-L3260). A start on the sphere's edge is not an entry: 186 of 370 measured exits started up to 0.1 mm inside (README.md#L3260-L3263). Arcs use universal variables (README.md#L3263-L3264).
- **A tree of bodies** (`src/lib/mission/sky.ts`): each child searched on its own bounds, the earliest entry winning; an Earth arc makes the same search as before the tree, which the planner's gate holds (README.md#L3266-L3277). Pole (`poleOf`), ceiling, visits and end words come from each body's record (README.md#L3279-L3284).
- **The frame edge.** The Earth and Moon in the mean equator and equinox of date held at an epoch; every other body in ICRF; crossings turned by the precession at that epoch (README.md#L3286-L3289). Turned at the crossing instead, a Mars transfer would be 1,457 to 33,930 km off (README.md#L3289-L3291). `craftIn` gives the craft about any body (README.md#L3293-L3295).
- **The planets.** JPL DE440 via `npm run de440:bake` (`verification/tools/bake-de440.js`): records for 2000–2100 in `data/de440/de440-2000.bin` to `de440-2090.bin`, about 4.8 MB, with `index.json` (README.md#L3300-L3305). Evaluated by Clenshaw's recurrence (`src/lib/mission/de440.ts`); all 1,042 JPL test points for 2000–2100 held to 1.07·10⁻¹⁴ AU (README.md#L3305-L3309). The planner's Earth is the barycentre less the Moon's share of lunar.ts's Moon, at most 0.331 km from DE440's Earth (README.md#L3310-L3312). Held by `tests/mission/de440.test.ts` (README.md#L3314-L3315).
- **The sky about the Sun.** `solarSky` (`src/lib/mission/solar.ts`): the Sun as root, planetary barycentres as children; arc end heights per body; 101 gate plans fly identically to the Earth's own sky up to the arc leaving the Earth's sphere (README.md#L3317-L3325). Decades are fetched from the page's own server when needed (`src/mission/state/sky.svelte.ts`) (README.md#L3327-L3330).
- **The moons.** Nineteen, in `data/moons.json` (17,930 bytes) via `npm run moons:bake` (README.md#L3332-L3338). JPL's mean elements do not hold as published, so the bake fits its own precessing ellipses to Horizons and refuses a fit missing by over 5 % (README.md#L3342-L3352). Worst misses: Ganymede 6,859 km, Iapetus 10,133 km, Tethys 11,662 km; Phobos 4.5 % of its orbit; the page calls the moons approximate (README.md#L3354-L3357). Phobos, Deimos, Enceladus and Miranda are drawn but not patched (README.md#L3363-L3364).
- **The small bodies.** 4,049 in `data/small-bodies.json` (509,294 bytes) via `npm run small:bake`: 2,542 asteroids, 1,010 near-Earth asteroids, 497 comets; Pluto left to DE440 (README.md#L3371-L3377). Flown two-body about the Sun (`src/lib/mission/small.ts`), with a table of drift against Horizons (Ceres 100,782 km a year on) (README.md#L3389-L3398). Only the body picked joins the sky (README.md#L3405-L3406).
- **Constants and frames.** GMs 398,600.435507 and 4,902.800118 km³/s²; radii 6,378.137 and 1,737.4 km; SGP4 states turned from TEME by the nutation, lunar orbiters' ICRF sets precessed (README.md#L3413-L3416). The lunar ephemeris, IAU rotation and two-body track are the Moon pages' code moved into TypeScript and held bit for bit (README.md#L3416-L3418). See [[verbatim-ports]].
- **Lambert.** Izzo's method written from the paper; influenceth/lambert-orbit was the reference and is not used (it credits a GPL-3.0 port); checked against `verification/reference/lambert-uv.js` on 10,000 transfers to 1·10⁻⁸ (README.md#L3420-L3425).
- **Aiming at the Moon.** Gauss–Newton with Levenberg damping, continuation and a budget; inclination aimed in the B-plane, cos i = cos θ·sin δ (README.md#L3427-L3433).

## The view among the planets (L3435–L3505)

- *Bodies* gives a check mark per body: the Earth always, the Moon, the Sun with the planets, each planet with its moons, a small body picked (README.md#L3437-L3442). With the Sun cleared the planner is the Earth and Moon as always and the gate holds it; with the Moon cleared too, the Earth alone (README.md#L3447-L3449).
- With the Sun checked, time warp goes to ×10M and the horizon to ten years; a start outside 2000–2100 is not flown (README.md#L3453-L3456).
- **Where an arc is drawn** (`src/lib/mission/drawn.ts`): each arc about its own body, the view centred on its root; held unbroken to 0.1 m by `tests/mission/drawn.test.ts` (README.md#L3458-L3470).
- **Precision.** Bodies and 24-point line chunks placed in double precision; the craft's marker was 2.2 px off and is now on centre to the pixel (README.md#L3472-L3477).
- Orbits sampled so lines pass through the bodies they carry (README.md#L3479-L3484); one search box finds planets, moons, asteroids and comets, fetching the 0.5 MB on first use (README.md#L3486-L3491); small bodies are rings under 7 px (README.md#L3493-L3496); a list of bugs found while checking (README.md#L3498-L3505).

## The Lagrange points, and the frame turning with a pair (L3507–L3544)

- The Earth–Moon page's libration points for any pair the plan is flown among (`src/lib/mission/lpoints.ts`, `LagrangePanel.svelte`), with distances, stability, mass ratio, separation, barycentre and Routh's verdict (README.md#L3509-L3513). See [[libration-points]].
- The collinear points are the Moon page's own roots (`Lunar.collinear`); for the Earth and Moon they equal the Moon page's `lagrange()` to the bit at 64 instants (README.md#L3514-L3517). The secondary is taken with its moons at their barycentre (README.md#L3518-L3520).
- Stability: Routh's limit 0.03852; Pluto–Charon (μ = 0.1088) is over it, their L4 and L5 e-folding in 2.6 days (README.md#L3521-L3524).
- **Turning with the pair** draws the plan in the frame the points stand still in; fixed-frame items are not drawn and nodes are edited with the view still (README.md#L3530-L3535). Points are spaced by true anomaly (3°) and by time (2° of frame turn) after a first draft left the craft 15 px off its line (README.md#L3537-L3541).
- `public/moon.html` sends the reader to `mission.html#lagrange`; the console's links go to the planner (README.md#L3543-L3544). See [[earth-moon-page]].

## A trip to another body (L3546–L3619)

- Four steps, each an ordinary node once in the plan; destinations are a child of the orbit's body or, in the Sun's sky, a sibling (README.md#L3548-L3550).
- **Windows.** A porkchop in a Web Worker (`src/mission/workers/trip.worker.ts`, check-deps layer `mworkers`, lib and shared only) (README.md#L3552-L3554): to the Moon two days of departures and 2.5 to 5.5 days of flight; to a moon, scaled to its period; to a small body, a rendezvous (Eros: 10,198 m/s); to a planet, `transferPorkchop` in `porkchop.ts` over a synodic period and a fifth, a 120 × 60 grid in 20 to 70 ms (README.md#L3555-L3567). From 300 km at 28.5° the 2028 Mars window costs 11,495 m/s and the 2026 window 3,601 m/s (README.md#L3571-L3574).
- **Departure** (`src/lib/mission/trip.ts`): burn point ν∞ behind the asymptote; excess velocity corrected at the sphere's edge by `departureTo` (uncorrected, a Mars cruise missed by 4.4 million km); sent off-centre by the impact parameter (`arrivalPoint`) (README.md#L3576-L3595).
- **Aiming, insertion, visits.** `aimAt` and `insertionAt` (`target.ts`) generalise the Moon's, which the gate holds; `visits` reads out each visit (README.md#L3597-L3603).
- **Earth–Mars Hohmann against the closed form** (`verify-mission.js`, section 5): least C3 8.6793 km²/s²; flown burns 3,549.6 and 2,077.2 m/s, within 2.6 and 1.2 m/s of the closed form once the sphere-edge potential term is added; held to envelope plus 20 % (README.md#L3605-L3615).

## Round the Moon and home: a free return (L3621–L3660)

- One burn behind the Moon and home, under Trip at the trip's height above the Moon, perigee 50 km unless set (README.md#L3623-L3626); Simple mode's step, in the map's plane, at 1,500 km as it stands (README.md#L3036-L3037).
- **Search** (`freereturn.ts`): in the time of flight, each flight aimed at a point ahead of the Moon, for the signed root of the return's perigee radius; finished by the aiming on both heights (README.md#L3628-L3638).
- **Cost** from 300 km at 28.5°: 3,504 to 3,538 m/s for 100 to 10,000 km above the Moon, home in 5.77 to 8.08 days, 1,450 to 1,660 m/s of it turning the plane (README.md#L3640-L3648).
- A height with none is refused with the nearest that has one: 23,700 km for 45,000 (README.md#L3650-L3652).
- **Patched conics** leave out what lowers the pass by 668 to 1,063 km; planned at 500 km or less, the craft hits the Moon (README.md#L3654-L3660).

## Probes from JPL Horizons (L3662–L3693)

- *Probe* starts from one of eight real spacecraft, its state about the Sun from Horizons through the page's own server (`src/mission/state/probes.svelte.ts`, `/api/horizons/:probe`) (README.md#L3664-L3668). Without the server (`/api/health`) there is no probe to pick (README.md#L3669-L3671).
- Juno at 09:00 UT on 2026-10-29 is flown on a 32.7-day orbit with e = 0.973 (README.md#L3674-L3676). A probe keeps the chosen preset; GCAT is not used (README.md#L3679-L3680).
- `tests/server/horizons.test.ts` holds the route to recorded answers in `tests/server/fixtures` (README.md#L3682-L3690).

## The plan in the link (L3695–L3719)

- `src/lib/mission/link.ts` and `src/mission/state/link.svelte.ts` write the plan into the address's fragment, which a browser never sends to a server (README.md#L3697-L3699).
- It holds the start, craft (element set carried for catalogue and planner orbits), mass and engine, nodes, horizon, check marks, orbit wanted and transfer, and view focus and Lagrange pair (README.md#L3700-L3705).
- **Exact:** shortest round-tripping decimals, −0 kept; node instants as milliseconds after the start, or whole after `@` (README.md#L3706-L3708). **Read strictly:** an unflyable value refuses the link with a note naming the part (README.md#L3709-L3712). **Written gently:** `history.replaceState`, after 0.3 s still and at most once a second (Safari's limit) (README.md#L3713-L3717). *Copy link* in the header (README.md#L3718-L3719).

## What patched conics cost, measured (L3721–L3780)

- `verify-mission.js` re-flies eight aimed trips with a Dormand–Prince 5(4) Earth–Moon integration written apart from the planner (README.md#L3723-L3725). Integrated periselenes are always lower and sooner, by −67.9 to −833.3 km and 54.6 to 183.5 min; four are impacts (README.md#L3727-L3740). Two-body arcs are 463 km from SGP4 a day later for the ISS and 1,056 km for KNACKSAT-2 (README.md#L3742-L3744).
- **Every body's pull** (`src/lib/mission/fullpull.ts`, in the trip worker): 30 bodies among the planets, indirect term, `dopri.ts` held bit for bit to the suite's integrator; reads out visits, kept departure speed and end miss (README.md#L3746-L3758). It reproduces the eight trips exactly (section 6) (README.md#L3760-L3761).
- The 2028 Mars trip keeps 2.833 km/s beyond the Earth's pull against 2.990 under patched conics and passes Mars 13.4 million km out, 15.9 days late (README.md#L3767-L3771). Juno's perijove: 8,592 km against 8,212 km by patched conics (README.md#L3775-L3776). Budget: 150,000 steps (README.md#L3778-L3780).

## What is checked (L3782–L4137)

- **Unit tests.** `tests/mission/` (240 tests) and `tests/lib/lunar-equivalence.test.ts` (11), covering universal variables, conics, Lambert, patched conics, GCAT, the Moon on arrival, nodes, the orbit wanted, drawing, moons, Lagrange points, the summary, Simple mode, a free return, the link, small bodies, full pull and trips (README.md#L3784-L3915).
- **Browser.** `verify-mission-ui.js` (186 checks) works every feature as a reader would, including "nothing fetched from anyone else" (README.md#L3917-L4009).
- **Layout and accessibility.** `verify-mission-layout.js` (`npm run mission-layout`) at ten sizes, light and dark, eighteen states; listed fixes (README.md#L4011-L4023). `axe-mission.js` (`npm run mission-axe`, strict) at five viewports, both schemes, 180 runs, none failing; listed fixes (README.md#L4023-L4027).
- **Moon map** held to its record and credit (README.md#L4028-L4030).
- **The planner's own gate.** `npm run gate:mission` (`verification/gate/mission-golden.js`) flies fixed plans in blank Chromium and compares with `verification/gate/mission-golden.json` (278 KB) as text, printing BIT-IDENTICAL or the first moved value (README.md#L4032-L4047). Cases in `mission-golden-cases.js` (README.md#L4039-L4046). A search constant nudged by 10⁻⁷ moved 11 of the 27 cases (README.md#L4048-L4049). Recorded at 330773f before the body-tree refactor; `--write` only from committed maths, re-recording needs `--because` (README.md#L4050-L4053). See [[regression-gate]].
- **Faults put in.** `npm run mutate:mission` checks the unmutated copy passes, then 212 faults (`verification/fixtures/mutants-mission.json`) (README.md#L4055-L4120). Each of the 210 is caught (all 212 run on 2026-12-23, 12.5 minutes in four parts); two marked equivalent go through (README.md#L4122-L4124). Failures without a named test, and time-limit stops, count as missed; a time-limit stop exposed an endless halving in the Moon search, now fixed, and a removed step-bound term cut search steps about 15 % (README.md#L4126-L4137).

## Where this fits

- [[mission-planner]] — the page as an entity.
- [[earth-moon-page]], [[libration-points]] — the page folded in (L70) and its points.
- [[lunar-track-console]] — source of the lunar orbiters and the Moon pages' code.
- [[orbit-planner]] — the console's own planner, a different feature whose orbits this page reads.
- [[regression-gate]], [[layer-dependency-rule]], [[verbatim-ports]], [[data-provenance]].
