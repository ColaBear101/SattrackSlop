---
type: source
title: "README — The mission planner"
authors: ["SattrackSlop project"]
raw: "docs/mission-planner.md#L1-L1203"
snapshot: "34a23be (2026-12-07)"
ingested: 2026-12-07
created: 2026-12-07
updated: 2026-12-23
tags: [moon, orbital-mechanics, architecture, verification]
entities: [mission-planner, earth-moon-page, lunar-track-console, orbit-planner]
concepts: [libration-points, regression-gate, layer-dependency-rule, verbatim-ports, data-provenance, assignment-snapshot-tle-embedded]
---

# README — The mission planner

One section of the project `README.md` (part of [[sattrackslop-readme]]), *The mission planner*, an introduction and sixteen subsections. It describes `mission.html`, a second page marked *testing* that flies a craft "the way Kerbal Space Program does" around the Earth and the Moon, starting from a catalogue spacecraft, a lunar orbiter, an orbit designed in the console's [[orbit-planner]] or an orbit of the reader's own (docs/mission-planner.md#L5-L8). The craft has a dry mass, propellant, specific impulse and thrust; manoeuvre nodes are placed and shaped, or an orbit wanted is dragged into shape and the page finds the burns; trips to the Moon, a planet or a moon are planned from a porkchop and can be flown again with every body's pull; the [[earth-moon-page]] is folded in as the Lagrange points of any pair; and the address carries the plan (docs/mission-planner.md#L8-L14). The ledger rows are L69 and L70 (docs/mission-planner.md#L13). See [[mission-planner]] for the entity page.

## Introduction (`docs/mission-planner.md` L1–L14)

- Starting points: SGP4 on a catalogue spacecraft's current element set, a lunar track console orbiter's daily element sets from JPL Horizons, a planner orbit (read, never written), or the reader's own orbit on sliders (docs/mission-planner.md#L5-L8).
- Mass and engine come from GCAT where it has a real spacecraft's figures; the page says what Δv the tank holds (docs/mission-planner.md#L8-L9).
- Nodes are shaped with KSP's handles or typed; or the orbit wanted is dragged and the burns found (docs/mission-planner.md#L9-L11).
- The plan is carried in the address, so a bookmark, reload or sent link opens the same plan (docs/mission-planner.md#L13-L14).

## A page beside the console, not in it (`docs/mission-planner.md` L16–L45)

- **Separate build.** `vite.mission.config.ts`, run after the console's by `npm run build:site`, into `dist/mission.html` and `dist/mission/assets/` (docs/mission-planner.md#L18-L19). Making it a second input of the console's build would have let the bundler share the Svelte runtime, satellite.js and three and re-cut the console's chunks; as built, the console's `dist/index.html` and `dist/assets/` are byte for byte what they are without the planner, all 57 files hashed against a build of `main` (docs/mission-planner.md#L19-L21).
- **Imports one way.** The planner imports the console's maths, catalogue, element-set source, styles and UI pieces; `npm run check:deps` refuses the other direction (docs/mission-planner.md#L21-L22). See [[layer-dependency-rule]].
- **Clock and view.** It has its own clock; the 3D view is three r128 with OrbitControls and draws a frame only when something moved (docs/mission-planner.md#L22-L23).
- **How the path is drawn.** Arc by arc in the colour of the body it is about, as KSP's map view; a run of lunar orbits is drawn about one Moon (where it is now while in the run, at the run's start before, at the run's end after), because drawn as flown the Moon's 7,000 km of motion in a low orbit's two hours smears the loop into a coil; a flyby is drawn as flown (docs/mission-planner.md#L25-L33).
- **The Moon on arrival.** When the path enters the Moon's sphere, a faint Moon is drawn where it will be at the closest approach on the way in (`encounters` in `src/lib/mission/patched.ts`): the first periselene, the instant of a node that turns the craft away, or the surface for an impact (docs/mission-planner.md#L35-L41). It is labelled with the time into the plan, keeps a fixed-size ring far out, and goes once the clock reaches its instant (docs/mission-planner.md#L42-L45).

## The panel: the plan at a glance, and its parts in tabs (`docs/mission-planner.md` L47–L72)

- The panel opens with the mode switch (*Simple · 2D* or *Full · 3D*), then the plan at a glance (`PlanSummary.svelte`, `src/lib/mission/summary.ts`): the craft, the Δv the reached burns ask of the tank with a bar (red, with the shortfall, when past the tank), and when and how the plan ends (docs/mission-planner.md#L49-L55).
- Five tabs built on the console's `Tabs.svelte`, every panel kept in the page: **Burns** (open first), **Craft**, **Target**, **Trip** and **Lagrange** (docs/mission-planner.md#L57-L60).
- A link opens the tab of what it carries; each tab opens with one sentence and folds the long explanation under *How it works* (docs/mission-planner.md#L61-L64). On a phone or tablet 700 px tall or more the view and clock stay at the top while the panel scrolls (docs/mission-planner.md#L65-L66).
- Labels have a priority order, a body's name first and an orbit's Pe and Ap last (docs/mission-planner.md#L67-L69).
- Before the tabs the panel was 3,512 px in an 847 px window, 4,470 px on a phone, with about 900 words before the controls (docs/mission-planner.md#L71-L72).

## Simple mode: a flat map, and steps in plain words (`docs/mission-planner.md` L74–L112)

- *Simple · 2D* (`view.mode`, `mode=2d` in a link) is another view of the same plan, not other physics; its tabs are **Steps**, **Burns** and **Craft** (docs/mission-planner.md#L76-L78).
- **The flat map** (`src/lib/mission/simple.ts`, `state/simple.svelte.ts`): the plane is the Moon's orbit at the plan's start when the Moon is in the plan, else the start orbit's; seen from above with north up, so an orbit going with the Moon is anticlockwise; `setFlat` turns OrbitControls' turning off; an own orbit is kept in that plane, a real satellite drawn tilted (docs/mission-planner.md#L79-L86).
- **Burns in the plane:** four handles (speed up/down, out/in); the orbit reads as low point, high point and one lap (docs/mission-planner.md#L87-L90).
- **Steps** (`StepsPanel.svelte`, `state/steps.svelte.ts`) are worked on the orbit after the last burn and put in as ordinary burns, said in plain words with Undo: change high or low point, make round, a round orbit at a height (`roundOrbit`), come down through the air (`comeDown`), turn into the Moon's plane, go to the Moon (the trip's porkchop and aiming in the plane), stay there, and come home (`homeFrom`) (docs/mission-planner.md#L91-L105).
- `homeFrom` from a 100 km lunar orbit at four dates costs 775 to 796 m/s, with perigee 49.7 to 50.0 km (docs/mission-planner.md#L105-L109).
- The default lunar probe's 2,831 m/s does not take it to the Moon, round it and home (about 4,700 m/s from 300 km) (docs/mission-planner.md#L111-L112).

## The craft's mass and engine (`docs/mission-planner.md` L114–L154)

- Class presets: CubeSat on cold gas, small satellite on hydrazine, lunar probe, Apollo-like service module, electric small satellite (docs/mission-planner.md#L116-L118). For real spacecraft the page looks up GCAT, Jonathan McDowell's catalogue, which is CC-BY 4.0 and credited (docs/mission-planner.md#L118-L119).
- **The bake.** `npm run gcat:bake` (`verification/tools/fetch-gcat.js`) fetched GCAT's satcat (18.4 MiB) and engine table (146 KiB) once, kept 2,059 of the console's 2,158 spacecraft and the three lunar orbiters, and wrote `data/known-craft.json` (133 KB, 29 KB gzipped); `verification/fixtures/gcat.json` records sizes, SHA-256 and counts, held by `tests/mission/known.test.ts` (docs/mission-planner.md#L122-L128). See [[data-provenance]].
- **Masses.** The dry mass is filled in, and GCAT's mass less dry mass as propellant at launch; 890 figures are GCAT estimates; 25544 is Zarya alone (docs/mission-planner.md#L131-L136).
- **Engines.** 708 rows name an engine; `matchEngine` (`src/lib/mission/known.ts`) matches by name, then by family only when every engine of that name agrees within 3 %; 163 found by name and 248 by family; the rest keep the engine last chosen (docs/mission-planner.md#L139-L148). Thrust under 5 N reads 0.00 kN and counts as not given (docs/mission-planner.md#L149-L150).
- A preset or typed figure replaces GCAT's; `?tle=embedded` keeps catalogue spacecraft on shipped element sets, and the browser suite runs that way (docs/mission-planner.md#L152-L154). See [[assignment-snapshot-tle-embedded]].

## Manoeuvre nodes (`docs/mission-planner.md` L156–L196)

- A node is an instantaneous burn in prograde, normal and radial-out components, m/s (docs/mission-planner.md#L158-L159).
- **Placing.** A click puts a node at the next pass of that point after the instant on screen; a dragged node slides along its arc a revolution at a time, never past a neighbour (docs/mission-planner.md#L161-L164).
- **Handles.** Six, in KSP's colours, on 46 px stalks, picked within 16 px (26 px by finger) (docs/mission-planner.md#L165-L167). Rate grows as the square of the pull: nothing in the first 4 px, 100 m/s per second at 64 px, at most 2,000 m/s per second; *Fine* or Shift gives a tenth (docs/mission-planner.md#L168-L169). `verify-mission-ui.js` checks the bound, not exact values (one run: 155.4 m/s in 1.05 s at 80 px against the law's 169) (docs/mission-planner.md#L171-L174).
- **Typed** components and instant are the keyboard's way (docs/mission-planner.md#L175-L176).
- **Cost.** The tank is drawn on in the order the plan reaches nodes; each node shows Δv, a centred burn time, propellant, mass and Δv left, and the orbit it leaves, with warnings for short tanks, long burns (over a tenth of an orbit) and nodes outside the plan (docs/mission-planner.md#L177-L185).
- **Quick nodes:** circularize, set Ap/Pe, match the equator or the Moon's plane, in closed form on the first arc that reaches the point (docs/mission-planner.md#L186-L193). From the 300 km circle, the two Hohmann burns to 35,786 km are 2,426 and 1,467 m/s, and the lunar probe falls 1,062 m/s short of the second (docs/mission-planner.md#L195-L196).

## The orbit you want (`docs/mission-planner.md` L198–L291)

- A dashed ghost orbit shaped by four handles (Pe, Ap, node, tilt) or typed; Shift snaps to 10 km and 1° (docs/mission-planner.md#L200-L210).
- **Limits.** Apoapsis ceiling 277,439 km about the Earth and 57,827 km (nine tenths of the sphere) about the Moon (docs/mission-planner.md#L211-L214). Heights are above the body and angles to its own equator (docs/mission-planner.md#L217-L218).
- **Presets.** About the Earth: geostationary, its transfer, Molniya (540 × 39,900 km at 63.4°), sun-synchronous, *Bring it down*, graveyard; about the Moon, 100 km polar and equatorial circles (docs/mission-planner.md#L219-L227).
- **The transfer** (`src/lib/mission/transfer.ts`): closed forms (Hohmann, bi-elliptic, shared plane change, bi-elliptic with far-apoapsis turn) and a two-burn Lambert search; each is flown two-body and kept if within 1 km and 0.01° (docs/mission-planner.md#L231-L237). It takes 2 to 9 ms a target, so it runs on every frame of a drag (docs/mission-planner.md#L237-L239). The page shows the cheapest, tank fit, whether the whole plan ends there under patched conics, alternatives and rejected counts; *Use these burns* inserts nodes (docs/mission-planner.md#L239-L250). A target about the other body is refused (docs/mission-planner.md#L250-L278).
- **Among the planets** (docs/mission-planner.md#L254-L278): about the eight planets and fifteen moons with a sphere to orbit in, not the Sun or a small body. Low circles at 100 km above the ground or the top of the air (Mars 225 km, Venus 300, Titan 1,370), a twentieth of a giant's radius (Jupiter 3,600 km); *Bring it down* 70 km under the top of the air. Ceilings: 516,105 km about Mars, 340,697 about Jupiter (short of Io), 9,956 about Pluto (short of Charon).
- **Checked in the page** from 300 km at 28.5°: geostationary 4,231 m/s in two burns over 5.28 h; Ap dragged to 42,676 km gives 4,187 m/s; sun-synchronous at 300 km is 96.695°, 0.023° from J2's closed form; from LRO, 100 km polar is 181 m/s (docs/mission-planner.md#L280-L291).

## The Moon it draws (`docs/mission-planner.md` L293–L316)

- Surface: the LRO Wide Angle Camera global mosaic, 100 m a pixel, public domain, credited as LROC asks (docs/mission-planner.md#L295-L297).
- `npm run moon:map` (`verification/tools/fetch-moon-map.js`) fetched Moon Trek's level 2 once (32 tiles, 1.6 MB) and stitched a 2048 × 1024 map, 745 KB, to `src/assets/mission/moon-lroc-wac-2048.jpg`, recorded in `verification/fixtures/moon-map.json` (docs/mission-planner.md#L299-L302).
- The tool refuses a turned, upside-down or mirrored map by three brightness comparisons (near/far 72.1 vs 88.9; north/south 64.8 vs 79.3; west/east 67.7 vs 76.5) (docs/mission-planner.md#L304-L308).
- Rotation by the Moon's IAU model (`bodyFixedToModMatrix` in `src/lib/mission/frames.ts`); over a year the sub-Earth point stays within 7.90° longitude and 6.84° latitude (docs/mission-planner.md#L313-L316).

## The model (`docs/mission-planner.md` L318–L499)

- **Patched conics.** Two-body arcs handed over at the Laplace sphere: 66,183 km about the Moon, 924,647 km about the Earth (beyond which "the Sun is not modelled") (docs/mission-planner.md#L320-L322). Arcs end at 120 km re-entry, the Moon's surface or a sphere edge; sphere entry is searched with a step that cannot pass over an entry, then halved to a millisecond (docs/mission-planner.md#L322-L326). A start on the sphere's edge is not an entry: 186 of 370 measured exits started up to 0.1 mm inside (docs/mission-planner.md#L326-L329). Arcs use universal variables (docs/mission-planner.md#L329-L330).
- **A tree of bodies** (`src/lib/mission/sky.ts`): each child searched on its own bounds, the earliest entry winning; an Earth arc makes the same search as before the tree, which the planner's gate holds (docs/mission-planner.md#L332-L343). Pole (`poleOf`), ceiling, visits and end words come from each body's record (docs/mission-planner.md#L345-L350).
- **The frame edge.** The Earth and Moon in the mean equator and equinox of date held at an epoch; every other body in ICRF; crossings turned by the precession at that epoch (docs/mission-planner.md#L352-L355). Turned at the crossing instead, a Mars transfer would be 1,457 to 33,930 km off (docs/mission-planner.md#L355-L357). `craftIn` gives the craft about any body (docs/mission-planner.md#L359-L361).
- **The planets.** JPL DE440 via `npm run de440:bake` (`verification/tools/bake-de440.js`): records for 2000–2100 in `data/de440/de440-2000.bin` to `de440-2090.bin`, about 4.8 MB, with `index.json` (docs/mission-planner.md#L366-L371). Evaluated by Clenshaw's recurrence (`src/lib/mission/de440.ts`); all 1,042 JPL test points for 2000–2100 held to 1.07·10⁻¹⁴ AU (docs/mission-planner.md#L371-L375). The planner's Earth is the barycentre less the Moon's share of lunar.ts's Moon, at most 0.331 km from DE440's Earth (docs/mission-planner.md#L376-L378). Held by `tests/mission/de440.test.ts` (docs/mission-planner.md#L380-L381).
- **The sky about the Sun.** `solarSky` (`src/lib/mission/solar.ts`): the Sun as root, planetary barycentres as children; arc end heights per body; 101 gate plans fly identically to the Earth's own sky up to the arc leaving the Earth's sphere (docs/mission-planner.md#L383-L391). Decades are fetched from the page's own server when needed (`src/mission/state/sky.svelte.ts`) (docs/mission-planner.md#L393-L396).
- **The moons.** Nineteen, in `data/moons.json` (17,930 bytes) via `npm run moons:bake` (docs/mission-planner.md#L398-L404). JPL's mean elements do not hold as published, so the bake fits its own precessing ellipses to Horizons and refuses a fit missing by over 5 % (docs/mission-planner.md#L408-L418). Worst misses: Ganymede 6,859 km, Iapetus 10,133 km, Tethys 11,662 km; Phobos 4.5 % of its orbit; the page calls the moons approximate (docs/mission-planner.md#L420-L423). Phobos, Deimos, Enceladus and Miranda are drawn but not patched (docs/mission-planner.md#L429-L430).
- **The small bodies.** 4,049 in `data/small-bodies.json` (509,294 bytes) via `npm run small:bake`: 2,542 asteroids, 1,010 near-Earth asteroids, 497 comets; Pluto left to DE440 (docs/mission-planner.md#L437-L443). Flown two-body about the Sun (`src/lib/mission/small.ts`), with a table of drift against Horizons (Ceres 100,782 km a year on) (docs/mission-planner.md#L455-L464). Only the body picked joins the sky (docs/mission-planner.md#L471-L472).
- **Constants and frames.** GMs 398,600.435507 and 4,902.800118 km³/s²; radii 6,378.137 and 1,737.4 km; SGP4 states turned from TEME by the nutation, lunar orbiters' ICRF sets precessed (docs/mission-planner.md#L479-L482). The lunar ephemeris, IAU rotation and two-body track are the Moon pages' code moved into TypeScript and held bit for bit (docs/mission-planner.md#L482-L484). See [[verbatim-ports]].
- **Lambert.** Izzo's method written from the paper; influenceth/lambert-orbit was the reference and is not used (it credits a GPL-3.0 port); checked against `verification/reference/lambert-uv.js` on 10,000 transfers to 1·10⁻⁸ (docs/mission-planner.md#L486-L491).
- **Aiming at the Moon.** Gauss–Newton with Levenberg damping, continuation and a budget; inclination aimed in the B-plane, cos i = cos θ·sin δ (docs/mission-planner.md#L493-L499).

## The view among the planets (`docs/mission-planner.md` L501–L571)

- *Bodies* gives a check mark per body: the Earth always, the Moon, the Sun with the planets, each planet with its moons, a small body picked (docs/mission-planner.md#L503-L508). With the Sun cleared the planner is the Earth and Moon as always and the gate holds it; with the Moon cleared too, the Earth alone (docs/mission-planner.md#L513-L515).
- With the Sun checked, time warp goes to ×10M and the horizon to ten years; a start outside 2000–2100 is not flown (docs/mission-planner.md#L519-L522).
- **Where an arc is drawn** (`src/lib/mission/drawn.ts`): each arc about its own body, the view centred on its root; held unbroken to 0.1 m by `tests/mission/drawn.test.ts` (docs/mission-planner.md#L524-L536).
- **Precision.** Bodies and 24-point line chunks placed in double precision; the craft's marker was 2.2 px off and is now on centre to the pixel (docs/mission-planner.md#L538-L543).
- Orbits sampled so lines pass through the bodies they carry (docs/mission-planner.md#L545-L550); one search box finds planets, moons, asteroids and comets, fetching the 0.5 MB on first use (docs/mission-planner.md#L552-L557); small bodies are rings under 7 px (docs/mission-planner.md#L559-L562); a list of bugs found while checking (docs/mission-planner.md#L564-L571).

## The Lagrange points, and the frame turning with a pair (`docs/mission-planner.md` L573–L610)

- The Earth–Moon page's libration points for any pair the plan is flown among (`src/lib/mission/lpoints.ts`, `LagrangePanel.svelte`), with distances, stability, mass ratio, separation, barycentre and Routh's verdict (docs/mission-planner.md#L575-L579). See [[libration-points]].
- The collinear points are the Moon page's own roots (`Lunar.collinear`); for the Earth and Moon they equal the Moon page's `lagrange()` to the bit at 64 instants (docs/mission-planner.md#L580-L583). The secondary is taken with its moons at their barycentre (docs/mission-planner.md#L584-L586).
- Stability: Routh's limit 0.03852; Pluto–Charon (μ = 0.1088) is over it, their L4 and L5 e-folding in 2.6 days (docs/mission-planner.md#L587-L590).
- **Turning with the pair** draws the plan in the frame the points stand still in; fixed-frame items are not drawn and nodes are edited with the view still (docs/mission-planner.md#L596-L601). Points are spaced by true anomaly (3°) and by time (2° of frame turn) after a first draft left the craft 15 px off its line (docs/mission-planner.md#L603-L607).
- `public/moon.html` sends the reader to `mission.html#lagrange`; the console's links go to the planner (docs/mission-planner.md#L609-L610). See [[earth-moon-page]].

## A trip to another body (`docs/mission-planner.md` L612–L685)

- Four steps, each an ordinary node once in the plan; destinations are a child of the orbit's body or, in the Sun's sky, a sibling (docs/mission-planner.md#L614-L616).
- **Windows.** A porkchop in a Web Worker (`src/mission/workers/trip.worker.ts`, check-deps layer `mworkers`, lib and shared only) (docs/mission-planner.md#L618-L620): to the Moon two days of departures and 2.5 to 5.5 days of flight; to a moon, scaled to its period; to a small body, a rendezvous (Eros: 10,198 m/s); to a planet, `transferPorkchop` in `porkchop.ts` over a synodic period and a fifth, a 120 × 60 grid in 20 to 70 ms (docs/mission-planner.md#L621-L633). From 300 km at 28.5° the 2028 Mars window costs 11,495 m/s and the 2026 window 3,601 m/s (docs/mission-planner.md#L637-L640).
- **Departure** (`src/lib/mission/trip.ts`): burn point ν∞ behind the asymptote; excess velocity corrected at the sphere's edge by `departureTo` (uncorrected, a Mars cruise missed by 4.4 million km); sent off-centre by the impact parameter (`arrivalPoint`) (docs/mission-planner.md#L642-L661).
- **Aiming, insertion, visits.** `aimAt` and `insertionAt` (`target.ts`) generalise the Moon's, which the gate holds; `visits` reads out each visit (docs/mission-planner.md#L663-L669).
- **Earth–Mars Hohmann against the closed form** (`verify-mission.js`, section 5): least C3 8.6793 km²/s²; flown burns 3,549.6 and 2,077.2 m/s, within 2.6 and 1.2 m/s of the closed form once the sphere-edge potential term is added; held to envelope plus 20 % (docs/mission-planner.md#L671-L681).

## Round the Moon and home: a free return (`docs/mission-planner.md` L687–L726)

- One burn behind the Moon and home, under Trip at the trip's height above the Moon, perigee 50 km unless set (docs/mission-planner.md#L689-L692); Simple mode's step, in the map's plane, at 1,500 km as it stands (docs/mission-planner.md#L102-L103).
- **Search** (`freereturn.ts`): in the time of flight, each flight aimed at a point ahead of the Moon, for the signed root of the return's perigee radius; finished by the aiming on both heights (docs/mission-planner.md#L694-L704).
- **Cost** from 300 km at 28.5°: 3,504 to 3,538 m/s for 100 to 10,000 km above the Moon, home in 5.77 to 8.08 days, 1,450 to 1,660 m/s of it turning the plane (docs/mission-planner.md#L706-L714).
- A height with none is refused with the nearest that has one: 23,700 km for 45,000 (docs/mission-planner.md#L716-L718).
- **Patched conics** leave out what lowers the pass by 668 to 1,063 km; planned at 500 km or less, the craft hits the Moon (docs/mission-planner.md#L720-L726).

## Probes from JPL Horizons (`docs/mission-planner.md` L728–L759)

- *Probe* starts from one of eight real spacecraft, its state about the Sun from Horizons through the page's own server (`src/mission/state/probes.svelte.ts`, `/api/horizons/:probe`) (docs/mission-planner.md#L730-L734). Without the server (`/api/health`) there is no probe to pick (docs/mission-planner.md#L735-L737).
- Juno at 09:00 UT on 2026-10-29 is flown on a 32.7-day orbit with e = 0.973 (docs/mission-planner.md#L740-L742). A probe keeps the chosen preset; GCAT is not used (docs/mission-planner.md#L745-L746).
- `tests/server/horizons.test.ts` holds the route to recorded answers in `tests/server/fixtures` (docs/mission-planner.md#L748-L756).

## The plan in the link (`docs/mission-planner.md` L761–L785)

- `src/lib/mission/link.ts` and `src/mission/state/link.svelte.ts` write the plan into the address's fragment, which a browser never sends to a server (docs/mission-planner.md#L763-L765).
- It holds the start, craft (element set carried for catalogue and planner orbits), mass and engine, nodes, horizon, check marks, orbit wanted and transfer, and view focus and Lagrange pair (docs/mission-planner.md#L766-L771).
- **Exact:** shortest round-tripping decimals, −0 kept; node instants as milliseconds after the start, or whole after `@` (docs/mission-planner.md#L772-L774). **Read strictly:** an unflyable value refuses the link with a note naming the part (docs/mission-planner.md#L775-L778). **Written gently:** `history.replaceState`, after 0.3 s still and at most once a second (Safari's limit) (docs/mission-planner.md#L779-L783). *Copy link* in the header (docs/mission-planner.md#L784-L785).

## What patched conics cost, measured (`docs/mission-planner.md` L787–L846)

- `verify-mission.js` re-flies eight aimed trips with a Dormand–Prince 5(4) Earth–Moon integration written apart from the planner (docs/mission-planner.md#L789-L791). Integrated periselenes are always lower and sooner, by −67.9 to −833.3 km and 54.6 to 183.5 min; four are impacts (docs/mission-planner.md#L793-L806). Two-body arcs are 463 km from SGP4 a day later for the ISS and 1,056 km for KNACKSAT-2 (docs/mission-planner.md#L808-L810).
- **Every body's pull** (`src/lib/mission/fullpull.ts`, in the trip worker): 30 bodies among the planets, indirect term, `dopri.ts` held bit for bit to the suite's integrator; reads out visits, kept departure speed and end miss (docs/mission-planner.md#L812-L824). It reproduces the eight trips exactly (section 6) (docs/mission-planner.md#L826-L827).
- The 2028 Mars trip keeps 2.833 km/s beyond the Earth's pull against 2.990 under patched conics and passes Mars 13.4 million km out, 15.9 days late (docs/mission-planner.md#L833-L837). Juno's perijove: 8,592 km against 8,212 km by patched conics (docs/mission-planner.md#L841-L842). Budget: 150,000 steps (docs/mission-planner.md#L844-L846).

## What is checked (`docs/mission-planner.md` L848–L1203)

- **Unit tests.** `tests/mission/` (240 tests) and `tests/lib/lunar-equivalence.test.ts` (11), covering universal variables, conics, Lambert, patched conics, GCAT, the Moon on arrival, nodes, the orbit wanted, drawing, moons, Lagrange points, the summary, Simple mode, a free return, the link, small bodies, full pull and trips (docs/mission-planner.md#L850-L981).
- **Browser.** `verify-mission-ui.js` (186 checks) works every feature as a reader would, including "nothing fetched from anyone else" (docs/mission-planner.md#L983-L1075).
- **Layout and accessibility.** `verify-mission-layout.js` (`npm run mission-layout`) at ten sizes, light and dark, eighteen states; listed fixes (docs/mission-planner.md#L1077-L1089). `axe-mission.js` (`npm run mission-axe`, strict) at five viewports, both schemes, 180 runs, none failing; listed fixes (docs/mission-planner.md#L1089-L1093).
- **Moon map** held to its record and credit (docs/mission-planner.md#L1094-L1096).
- **The planner's own gate.** `npm run gate:mission` (`verification/gate/mission-golden.js`) flies fixed plans in blank Chromium and compares with `verification/gate/mission-golden.json` (278 KB) as text, printing BIT-IDENTICAL or the first moved value (docs/mission-planner.md#L1098-L1113). Cases in `mission-golden-cases.js` (docs/mission-planner.md#L1105-L1112). A search constant nudged by 10⁻⁷ moved 11 of the 27 cases (docs/mission-planner.md#L1114-L1115). Recorded at 330773f before the body-tree refactor; `--write` only from committed maths, re-recording needs `--because` (docs/mission-planner.md#L1116-L1119). See [[regression-gate]].
- **Faults put in.** `npm run mutate:mission` checks the unmutated copy passes, then 212 faults (`verification/fixtures/mutants-mission.json`) (docs/mission-planner.md#L1121-L1186). Each of the 210 is caught (all 212 run on 2026-12-23, 12.5 minutes in four parts); two marked equivalent go through (docs/mission-planner.md#L1188-L1190). Failures without a named test, and time-limit stops, count as missed; a time-limit stop exposed an endless halving in the Moon search, now fixed, and a removed step-bound term cut search steps about 15 % (docs/mission-planner.md#L1192-L1203).

## Where this fits

- [[mission-planner]] — the page as an entity.
- [[earth-moon-page]], [[libration-points]] — the page folded in (L70) and its points.
- [[lunar-track-console]] — source of the lunar orbiters and the Moon pages' code.
- [[orbit-planner]] — the console's own planner, a different feature whose orbits this page reads.
- [[regression-gate]], [[layer-dependency-rule]], [[verbatim-ports]], [[data-provenance]].
