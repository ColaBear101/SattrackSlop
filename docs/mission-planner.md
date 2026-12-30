# The mission planner

[Back to the README](../README.md#documentation)

`mission.html`, marked *testing*: a page of its own that flies a craft the way Kerbal Space Program does, around the Earth and
the Moon. A craft starts from a catalogue spacecraft (SGP4 on its current element set), a lunar orbiter of the lunar track
console (its daily element sets from JPL Horizons), an orbit designed in the console's planner (read, never written) or an orbit
of the reader's own, dragged into shape with sliders; it is given a dry mass, propellant, an engine's specific impulse and
thrust (a real spacecraft's own, where GCAT has them), and the page draws its path and says what Δv the tank holds. Manoeuvre nodes are placed on the path and shaped with KSP's
handles or typed, and each says what its burn costs; or the orbit wanted is dragged into shape, and the page finds the burns that
reach it. A trip to the Moon, a planet or one of their moons is planned from a porkchop of its windows, and the plan can be flown
again with every body's pull. The Earth–Moon page is folded in: the Lagrange points of any pair of bodies, and the frame turning
with the pair (`CHANGES-FROM-LEGACY.md`, L69 and L70). The address carries the plan as it is edited, so a bookmark, a reload or a
link sent to someone opens the same plan.

## A page beside the console, not in it

It is a build of its own (`vite.mission.config.ts`), run after the console's (`npm run build:site`), into `dist/mission.html` and
`dist/mission/assets/`. A second input of the console's own build would have let the bundler share the Svelte runtime, satellite.js
and three between the pages and re-cut the console's chunks; as it is, the console's `dist/index.html` and `dist/assets/` are byte
for byte what they are without the planner (all 57 files hashed against a build of `main`). The planner imports the console's
maths, catalogue, element-set source, styles and UI pieces, and `npm run check:deps` refuses the other direction. It has a clock of
its own, and its 3D view (three r128, with three's own OrbitControls) draws a frame only when something moved.

The view draws the path as KSP's map view does, arc by arc in the colour of the body it is about, and after the first node in the
planned colour. A lunar orbit is drawn about the Moon. Drawn as flown (each point with the Moon where it is when the craft passes),
the Moon's own motion, 7,000 km in a low orbit's two hours, smears the loop into a coil beside the Moon. So a run of lunar orbits
joined by nodes is drawn about one Moon:
- where it is now, while the craft is in the run;
- where it is at the run's start, before then, so the run meets the flyby that brought the craft in;
- where it is at the run's end, after then.

A flyby is drawn as flown, so it meets the Earth arcs it joins.

**The Moon on arrival.** The Moon is drawn where it is at the instant on screen, so a flyby days ahead bends round empty space.
When the path enters the Moon's sphere, the Moon is drawn again, faint, where it will be as the craft gets there: at the closest
approach on the way in (`encounters` in `src/lib/mission/patched.ts`). That approach is one of these:
- the first periselene passed, through any nodes before it;
- the instant of a node that turns the craft away from the Moon, as an insertion at the periselene does;
- the surface, for an impact.

The flyby drawn as flown passes the faint Moon at its periselene height. A lunar orbit drawn about the Moon at its run's start
(above) is drawn round it. It is labelled with the time into the plan, *Moon on arrival · T+3 d 05:36:01* (or *Moon at impact*).
Far out, where it is a dot, it has a ring that keeps its size on screen. It goes once the clock reaches its instant, when the Moon
itself is there.

## The panel: the plan at a glance, and its parts in tabs

The panel beside the view (under it on a phone) opens with how the plan is seen and edited, *Simple · 2D* or *Full · 3D* (below),
then the plan at a glance (`PlanSummary.svelte`, `src/lib/mission/summary.ts`, its figures the plan's own accounts):
- the craft: an orbit of the reader's own or the spacecraft's name, and the preset of its mass and engine; pressed, it opens the
  Craft tab;
- the Δv the burns the plan reaches ask of the tank, and a bar of their share of it; past the tank, the bar and the words in red,
  with how far short;
- when and how the plan ends, in the words the readouts always used: *Ends at T+2 d 03:12:00: enters the atmosphere (120 km)*.

Then the orbit the craft is on, and the plan's parts in five tabs (the console's `Tabs.svelte`: the arrow keys between them, each
panel named by its tab, and every panel kept in the page, so a probe's request, a trip's answers and a link's restore run whichever
is shown): **Burns** (the nodes, their editor and the quick nodes; open first), **Craft**, **Target** (the orbit you want),
**Trip** (a trip to another body, and every body's pull) and **Lagrange**.
- A link opens the tab of what it carries (the Lagrange points shown, or the orbit wanted); a node put in or picked in the view
  opens Burns.
- Each tab opens with one sentence and its controls. The long explanation is folded under *How it works*, and the model's and the
  pictures' notes under *About this page*.
- Wide, the panel is a box that scrolls on its own, its tab row staying at its top. On a phone or a tablet 700 px tall or more, the
  view and its clock stay at the top of the screen while the panel scrolls under them, so what a burn typed does is in sight.
- In the view, a label that would lie over a more important one is not drawn: a body's name first, then the Lagrange points, the
  nodes, the orbit wanted, the Moon on arrival, the events, and an orbit's Pe and Ap last (a small orbit seen from far off kept
  its Pe and Ap over the Earth's name).

Before the tabs the panel was one scroll: 3,512 px in an 847 px window, on a phone a page of 4,470 px, the craft, where a plan
starts, three screens down, and about 900 words of explanation before the controls.

## Simple mode: a flat map, and steps in plain words

*Simple · 2D* (`view.mode`; a link carries `mode=2d`) is another way to see and edit the same plan, not other physics: the Moon is
the real one, and a plan flies the same in either mode. Its tabs are **Steps** (open first), **Burns** and **Craft**; Full mode's
Target, Trip and Lagrange keep their state, not drawn on the flat map.
- **The flat map** (`src/lib/mission/simple.ts`, `state/simple.svelte.ts`):
  - its plane is the Moon's orbit at the plan's start (its r × v) when the Moon is in the plan, else the start orbit's own;
  - it is seen from straight above, the north pole up it, so an orbit going round with the Moon goes anticlockwise. The scene's
    `setFlat` turns OrbitControls' turning off: a drag pans, and the wheel or a pinch zooms. Back in Full the view turns again from
    35° off the plane;
  - an orbit of the reader's own is kept in that plane: its inclination and node follow it as the mode is chosen and the start
    moves (from 2026-10-30 the Moon's plane turns 0.074° in nine days). A real satellite's flies as it is, drawn tilted, with how
    far.
- **Burns in the plane:**
  - the selected burn's four handles: speed up and slow down, out and in;
  - the Burns tab types the two parts. A normal part typed in Full is kept and said;
  - the orbit reads as its low point, high point and one lap, and the map labels Low and High where Full says Pe and Ap.
- **Steps** (`StepsPanel.svelte`, `state/steps.svelte.ts`): each is worked out on the orbit after the plan's last burn and put in
  as ordinary burns. It is said in plain words (*Added: speed up 2,426 m/s at T+01:30:31. Now: low point 300 km, high point
  35,786 km.*), with Undo:
  - change the high point (at the next low point) or the low point (at the next high point) to a height; make the orbit round at
    either;
  - move to a round orbit at a height: two quick nodes, the second on the plan flown with the first (`roundOrbit`), Hohmann's two
    for a circle;
  - come down through the air: the low point put 50 km up at the next high point (`comeDown`);
  - turn into the Moon's plane, offered only to an orbit tilted from the map: the one step out of the plane, said so;
  - the Moon: go there, passing above it at a height. That is the trip's porkchop and aiming in its worker, with the departure's
    normal part let go and the aiming done in the plane (`aimAt`'s `vars`, `['p', 'r']`);
  - go round the Moon and home (a free return, below), at a height of its own, 1,500 km as it stands: one burn in the plane, home to a
    perigee of 50 km;
  - stay there, in a round orbit at that height (the trip's insertion);
  - come home (`homeFrom`): one prograde burn that leaves the Moon against its motion. Beyond the Moon's pull the craft keeps
    v∞ = |V| − v_a along −V turned into the orbit's plane, V the Moon's velocity at the burn. The burn is θ∞ = acos(−1/e) before
    that asymptote, and its prograde part is then solved for a perigee of 50 km in the Earth's air. From a 100 km lunar orbit at
    four dates it is 775 to 796 m/s, and the perigee comes out at 49.7 to 50.0 km (the solve stops within a kilometre). Taking V
    as it is when the craft reaches the edge of the Moon's sphere instead cost 6 to 9 m/s more.

  A step that cannot be taken says why in place of what it does. A tank short of the plan's burns is said under the result: the
  default lunar probe's 2,831 m/s does not take it to the Moon, round it and home (about 4,700 m/s from 300 km).

## The craft's mass and engine

A craft has a dry mass, propellant, and an engine's specific impulse and thrust. Class presets stand in where a craft's own figures
are not known: a CubeSat on cold gas, a small satellite on hydrazine, a lunar probe, an Apollo-like service module, and an electric
small satellite. An element set carries no mass, so for a real spacecraft the page looks it up in GCAT, Jonathan McDowell's
General Catalog of Artificial Space Objects (planet4589.org/space/gcat). GCAT is CC-BY 4.0, and the page credits it as it asks.

**The bake.**
- `npm run gcat:bake` (`verification/tools/fetch-gcat.js`) fetched GCAT's satcat (18.4 MiB) and its engine table (146 KiB) once,
  into memory.
- It kept the rows of the spacecraft the planner can start from: 2,059 of the console's 2,158, and the three lunar orbiters.
- It wrote `data/known-craft.json`, beside the console's other baked tables: 133 KB, or 29 KB gzipped, fetched from the page's
  own server the first time a craft is picked.
- Its record, `verification/fixtures/gcat.json`, holds both sources' sizes and SHA-256 and the counts.
  `tests/mission/known.test.ts` holds the table to that record.

**The masses.**
- GCAT gives a mass "at initial orbital insertion, not including mass of attached objects", and a dry mass, "a reasonable proxy
  for the mass of the object after its active lifetime".
- The page therefore fills in the dry mass, and that mass less the dry mass as the propellant at launch. It says that what is left now
  is not known.
- GCAT marks 890 of these figures as estimates, "hopefully good to about 20 percent", and the page says so where one is.
- An object is named as GCAT names it. The catalogue's 25544 is Zarya alone, the station's first module, not the whole ISS.

**The engines.**
- 708 of the rows name an engine, in the satcat's own words ("R-4D-15-375", "S400 x2", "IHI BT-4", "XPS/PPS-5000"). The engine
  table names its rows another way ("R-4D-11", "S-400-12", "BT-4", "PPS-5000").
- `matchEngine` (`src/lib/mission/known.ts`) joins the two part by part, treating runs of letters and runs of digits as parts.
  It tries in this order:
  - the name itself, each name given with "/", and the name without its maker's word;
  - else the engine's family: the name cut back one part at a time, taken only when every engine of that name agrees within 3 %.
- The result: 163 are found by name and 248 by family.
  - The rest name a kind of system rather than an engine ("AOCS" 132 times, "LAE", "EP"), or an engine the table gives no figures
    for (the DFH-4's apogee engine, the PM200).
  - Those keep the engine last chosen or typed, and the page says so.
- The table gives thrust in kN to two decimal places, so a thruster under 5 N reads 0.00. Its thrust then counts as not given, and
  only its specific impulse is filled in. The Δv in the tank needs only that.

A class preset, or any figure typed, replaces GCAT's figures, and the preset list offers them again. As on the console,
`?tle=embedded` keeps a catalogue spacecraft on the element set shipped with the page and asks nobody for a current one. The
browser suite runs that way.

## Manoeuvre nodes

A node is a burn at an instant on the path, given in the frame of the orbit there, as KSP gives it: prograde along the velocity,
normal along the orbit's angular momentum, and radial out square to both, all in metres per second. A burn is instantaneous.

- **Placing one.** A click on the drawn path puts a node at the next time the craft passes that point after the instant on screen,
  so on an orbit drawn once and flown a hundred times it is the next pass. *Add a node* puts one at the instant on screen. A click
  is a press that moved less than 5 px from where it went down. A node dragged slides along its arc, a revolution at a time,
  between the node or event before it and the one after: it never jumps onto another body's arc or past another node.
- **The handles.** The selected node has six, in KSP's colours: prograde and retrograde (yellow-green), normal and anti-normal
  (violet), and radial out and in (cyan). The positive way is a disc and the negative a ring, each on a stalk 46 px long on screen
  however far away the camera is. They are picked on screen, within 16 px of the pointer (26 px with a finger).
  - Held out, a handle changes its component at a rate that grows as the square of the pull: nothing in the first 4 px, 100 m/s
    each second at 64 px, and at most 2,000 m/s each second. *Fine*, or Shift, gives a tenth of that.
  - A drag that starts on a handle or a node turns the camera controls off until the pointer is let go.
  - `verification/suites/verify-mission-ui.js` holds the handles with the mouse in Chromium. How much a held handle adds depends
    on the frames it is held for, so the suite checks what does not: the burn grows no faster than the law allows for the time
    held (one run added 155.4 m/s in 1.05 s at 80 px, against the law's 169), a pull inside the dead zone adds nothing, fine mode
    gives under a quarter, and the camera does not turn.
- **Typed.** Every component and the instant (UTC) can be typed, and the instant moved by a minute or an orbit. This is also the
  keyboard's way, since the handles are pointer only.
- **What it costs.** The tank is drawn on by the nodes the plan reaches, in the order it reaches them. Each node shows:
  - its Δv and its burn time, which starts half of it before the node, as KSP times a burn;
  - the propellant used and left, and the mass and the Δv left;
  - the orbit it leaves.

  It also warns:
  - a burn the tank cannot give says how many m/s short it is, and the path drawn after it is still the whole burn's;
  - a burn longer than a tenth of an orbit says that an instantaneous impulse is a poor picture of it;
  - a node before the plan's start, or past its end (a re-entry, an impact), is flown by nobody, and says so.
- **Quick nodes.** These are:
  - circularize at Ap or Pe;
  - set Ap at the next Pe, or Pe at the next Ap, to a height;
  - match the equator (the Earth's, or the Moon's about the Moon) or the Moon's orbit plane, at the next crossing.

  Each is worked out in closed form on the first arc after the plan's last node that reaches its point before it ends. So a craft
  sent to the Moon by a burn at perigee is circularized at its periselene. A quick node is never put at the very instant of the
  node before it: an arc that starts at its own apse has its next one a revolution on.

  Checked in the page, from the 300 km circle: *At Pe, set Ap to 35,786 km* then *Circularize at Ap* are 2,426 and 1,467 m/s,
  Hohmann's two burns to the m/s, and the lunar probe's tank falls 1,062 m/s short of the second.

## The orbit you want

The other way to plan: say where the craft is to end up, and the page finds the burns. *Drag the orbit you want* draws a ghost
orbit, dashed and in a colour of its own, that starts as the orbit the craft is on after the plan's last node. It is shaped by four
handles, or typed:
- **Pe** (a disc) moves anywhere in the orbit's plane. Its distance is the periapsis, and its direction the line of the apsides.
- **Ap** (a disc) moves along that line, out and in.
- **The node** (a ring) moves round the body's equator.
- **The tilt** (a square) sits 90° on from the node, where the inclination shows as height, and turns the plane about the node
  line, past 90° into a retrograde orbit.

A handle follows the point where the pointer's ray meets the plane it moves in: the orbit's plane for Pe and Ap, the equator for the
node, and the plane square to the node line for the tilt. Shift snaps heights to 10 km and angles to 1°.
- **Limits.** The periapsis is held between the surface and the apoapsis, and the apoapsis under a ceiling:
  - about the Earth, 277,439 km, short of where the Moon's sphere can come (the Moon is never nearer than 350,000 km), so a
    transfer there meets no Moon;
  - about the Moon, inside nine tenths of its sphere, 57,827 km.
- **Circles.** A circle has no apsides, so its Pe and Ap are drawn 45° on from the node and opposite, clear of the node's ring and
  the tilt's square. The first drag gives the circle the line of apsides it is dragged to, without a jump.
- **Frames.** Heights are above the body, and angles are to its own equator. So a polar lunar orbit is polar to the Moon, its node
  counted from where the lunar equator crosses the Earth's.
- **Presets.** They follow the body the craft is about after the plan's last node. About the Earth:
  - geostationary, 35,786 km over the equator;
  - its transfer orbit: the craft's own periapsis and plane, with the apoapsis lifted to that height, which is one burn;
  - Molniya, 540 × 39,900 km at 63.4°, with the apoapsis over the north;
  - sun-synchronous: a circle at the craft's mean height, at the inclination the console's planner finds with SGP4's own node rate;
  - *Bring it down*: the periapsis lowered to 50 km, under the re-entry line;
  - the graveyard, 300 km above geostationary.

  About the Moon, 100 km circles, polar and equatorial. About a planet or another moon, the ones below.
- **Framing.** When the ghost is shown or a preset is chosen, the view pulls back along its line of sight until the whole orbit is
  in sight. It never moves in, and does this only when the view is on that orbit's body.

**The transfer.** The solver (`src/lib/mission/transfer.ts`) tries:
- the closed forms: Hohmann's one or two burns, the bi-elliptic, the plane change shared between Hohmann's two burns, and the
  bi-elliptic that turns the plane at its far apoapsis;
- a two-burn Lambert search.

It flies each two-body and keeps those that land on the orbit wanted: within 1 km in the apsides, and a hundredth of a degree in the
plane and the line of apsides. It takes 2 to 9 ms a target (from the page's default craft, to
targets from geostationary to a tilted ellipse), so there is no estimate for the drag: the page runs the solver itself on every frame
of a drag, and the figure under the pointer is the answer. The page shows:
- the cheapest that fits, named by what it does, with its total, each burn (when, and how much) and how long it takes;
- whether the tank holds it after the plan's own burns, and if not, how many m/s short it is;
- whether the whole plan flown with it ends on that orbit: patched conics with the Moon's sphere and the atmosphere, not the
  solver's two-body flight;
- the other ways there, one of each, to choose instead. The solver can reach one twice: at either crossing of the two planes, or as
  a closed form and again as Lambert's answer;
- how many more would reach it but have a burn past the end of the arc they leave from: a re-entry, the Moon's sphere, or the end
  of the plan.

*Use these burns* puts the chosen transfer into the plan as manoeuvre nodes. They are then nodes like any other, to fly as they
are or to tune with their handles, and the page then says the craft is on the orbit wanted. A transfer is about one body. An
orbit wanted about another body than the craft's after the plan's last node would be a trip between the two, which is not an orbit
transfer, and the page says so.

**About the planets and their moons.** Among the planets, the orbit wanted is about whichever body the craft goes round after the
plan's last node: the Earth, the Moon, or any of the eight planets and fifteen moons the planner flies a craft about (Phobos, Deimos,
Enceladus and Miranda have no sphere to orbit in). It is not offered about the Sun, nor about an asteroid or a comet, whose equator
the planner does not know, and the panel says so.
- Its angles are to that body's equator, from its IAU pole, the node counted from where that equator crosses the Earth's of J2000.
  Heights are above the surface, or above the level where the air is at 1 bar about a giant.
- Its presets are a low circle over the poles and one over the equator, going round the way the body turns, and *Bring it down*
  where there is air:

  | Body | Low circle | Bring it down |
  |---|---|---|
  | Mercury, Pluto, and the moons but Titan | 100 km | not offered: no air |
  | Venus | 300 km | 130 km |
  | Mars | 225 km | 55 km |
  | Titan | 1,370 km | 1,200 km |
  | Jupiter, Saturn, Uranus, Neptune | 3,600, 3,000, 1,300 and 1,200 km | 70 km under the 1 bar level |

  A low circle is 100 km above the ground or the top of the air, and about a giant a twentieth of its radius. Coming down lowers the
  periapsis 70 km under the top of the air, as 50 km does under the Earth's 120. There is no stationary orbit: the planner holds no
  other body's turning.
- Its ceiling is reckoned as the Earth's and the Moon's are: 516,105 km about Mars, 340,697 km about Jupiter, short of Io, and
  9,956 km about Pluto, short of Charon.
- Shown, or a preset chosen, the view turns to that body. A link carries the orbit wanted with its body.

From a 300 km circle at 45° about Mars, the 225 km equatorial circle is 1,857 m/s in two burns, and coming down is 59 m/s in one.

Checked in the page from the 300 km circle at 28.5° (`verify-mission-ui.js`):
- **Geostationary:** 4,231 m/s in two burns over 5.28 h. That is the plane change shared between Hohmann's two burns, to the m/s
  of the suite's own scan of the split.
  - Flown with the plan, the burns end there.
  - The lunar probe's tank falls 1,401 m/s short, by the rocket equation.
  - *Use these burns* gives two nodes, and the second leaves a 35,786 × 35,786 km orbit.
- **Drags:** Ap dragged out from 35,786 km to 42,676 km makes the answer 4,187 m/s over 5.95 h. A drag of the tilt gives 13.67°.
  The camera does not move.
- **Sun-synchronous at 300 km:** 96.695°, 0.023° from J2's closed form; the page uses SGP4's node rate, not the closed form's.
  Three ways are listed.
- **From LRO about the Moon:** an orbit about the Earth is refused, and the page says why. 100 km polar is 181 m/s in two burns
  over 59.4 min, and flown it ends there.

## The Moon it draws

The surface is the LRO Wide Angle Camera's global morphology mosaic, 100 m a pixel (the LROC Team at Arizona State University;
NASA/GSFC/Arizona State University, as LROC asks to be credited). It is archived in NASA's PDS and is in the public domain. NASA Moon
Trek tiles it as the layer the lunar track console fetches each time it opens.

`npm run moon:map` (`verification/tools/fetch-moon-map.js`) fetched Moon Trek's level 2 once: 32 tiles of 256 px, 1.6 MB. It
stitched them in Chromium into one 2048 × 1024 equirectangular map, 745 KB, the size of the Earth the planner draws. It writes
`src/assets/mission/moon-lroc-wac-2048.jpg`, and `verification/fixtures/moon-map.json` records the source, every tile's size and
SHA-256, and the result's.

Before it writes anything, the tool measures the map's mean brightness within 60° of the equator, and it refuses a map that is turned,
upside down or mirrored. The maria make three halves darker:
- the near side, 72.1 against the far side's 88.9;
- the near side's north (Imbrium, Serenitatis, Frigoris), 64.8 against its south's 79.3;
- the near side's west (Oceanus Procellarum), 67.7 against its east's 76.5.

The map's own brightness is the Moon's, a reflectance of about 0.12, as dark as worn asphalt. The view lifts it as a photograph's
exposure would, by a factor in linear light, and leaves the map untouched.

The sphere is turned by the Moon's IAU rotation (`bodyFixedToModMatrix` in `src/lib/mission/frames.ts`, held to the lunar track
console's own `toFixed`). Over a year its sub-Earth point stays within the librations: at most 7.90° in longitude and 6.84° in
latitude, with a mean longitude of 0.01°. A screenshot checks the same thing by eye. The predicted places of the north pole, Mare
Crisium and Mare Smythii on the drawn disc are where they appear.

## The model

**Patched conics.** Two-body arcs about the Earth or the Moon, handed from one to the other at the Moon's sphere of influence, the
Laplace sphere a·(m/M)^(2/5): 66,183 km about the Moon, and 924,647 km about the Earth, beyond which the planner stops ("the Sun is
not modelled"). An arc ends at the 120 km re-entry line, at the Moon's surface or at a sphere's edge, each solved on the arc itself;
entering the Moon's sphere depends on where the Moon is, and is searched with a step that cannot pass over an entry (the gap to the
sphere can close no faster than the craft's speed and the Moon's allow, and its closing can quicken no faster than the pull on the
two allows; a straight path's distance from a point only curves up, so the motion's curvature can only open the gap), then halved
to a millisecond. An arc that starts on the sphere's edge on its way out, as the one after leaving it does, is not an entry. The
change of centre puts that start a hair inside the sphere half the time: 186 of 370 exits measured, by at most 0.1 mm. Read as an
entry, the craft went in and out in arcs of no length until the planner's limit of 12 cut the plan short; the search for the Moon
on arrival found it. The arcs are propagated in universal variables (Stumpff's functions, a Newton step kept inside a bracket that
always holds the root), one formulation for ellipses, parabolas and hyperbolas.

**A tree of bodies.** The Earth and the Moon are one sky of a tree (`src/lib/mission/sky.ts`), the sky of every plan that names no
other: each body but the root sits in its parent's sphere, with bounds on where it can be and how it moves about its parent (the
Moon's are the search's constants: never nearer the Earth than 350,000 km, slower than 1.2 km/s, its acceleration under
3.3·10⁻⁶ km/s²), and the arcs about a body search for each of its children on that child's own bounds, each only up to the
earliest entry found before it, so the earliest entry wins whichever child is searched first. A child searched before another's
entry cut the arc short is searched again to the arc's new end, for its closest approach on the arc as flown. Leaving a moon's
moon hands the craft back to the moon, and leaving the root's sphere is an escape. An Earth arc makes the one search it made
before there was a tree, in the same order on the same numbers, and the planner's gate holds every value to what it was. The tests
fly skies made for the purpose (`tests/mission/sky.test.ts`: a planet with two small moons on circles, so where each is is exact,
and a moon's own moon): grazes of each sphere, searched on its own bounds (the shallowest 6 km inside); two spheres on one arc,
entered in the order they are met whichever is searched first; a tie between mirror-image moons, met at one instant to the bit; and an arc
that comes down into a sphere from beyond its moon's orbit.

What the page says of a body comes from its record too, not from its name. Its pole (`poleOf` in `src/lib/mission/frames.ts`) is the
frame's own z for the Earth and the IAU pole for the Moon, and every inclination to a body's own equator, the orbit wanted's frame and
the plane-matching quick node read it. The orbit wanted's ceiling is the lower of nine tenths of the body's sphere and the nearest any
child's sphere can come: 277,439 km above the Earth, as before, because of the Moon. A visit is every arc inside a sphere, a moon's
moon met on the way in a visit of its own, and the moon's closest approach the periapsis about it after that. How a plan ends is said
of the bodies in it, word for word as before for the Earth and the Moon ("hits the Moon"), and of any other by its name ("hits Io").

**The frame edge.** The Earth and the Moon are reckoned, as they always were, in the Earth's mean equator and equinox of date, held
as fixed axes at an epoch: the plan's start, or the instant the craft came into the Earth's sphere from the Sun's. Every other body
is in ICRF, DE440's frame. Where the craft crosses between the two it is turned by the precession at that epoch, not at the
crossing: the arcs inside were flown in those axes as fixed ones. Turned at the crossing instead, a departure would be turned by the
precession since the epoch, about 50″ a year. Measured for a 3 km/s departure after half a year in orbit, in four directions: 92 to
113 km and 0.30 to 0.37 m/s off at the edge, and 1,457 to 33,930 km off after the 259 days a Hohmann transfer to Mars takes.
The Moon's place is still lunar.ts's, in the mean equator of its own instant: against axes held at an epoch that is off by the
precession since, about 0.26 km a day, which the planner has always left in. `craftIn` gives the craft about any body of a sky, in
that body's axes; about the Earth in the Earth's own sky it is the geocentric state the page has always drawn, to the bit. The tests
fly a sky about the Sun made up for the purpose (`tests/mission/solar.test.ts`: the Earth and a Mars on circles, and the planner's
own Moon). A plan that stays inside the Earth's sphere flies there exactly as in the Earth's own sky. Leaving the sphere is a
hand-over to the Sun turned at the plan's start, both straight out and after 120 days in orbit, when the crossing's turn would be
tens of km away. Coming back holds the Earth's axes from the entry, and going on into Mars, ICRF into ICRF, turns nothing.

**The planets.** The Sun and the planets are JPL's DE440 (R. S. Park et al., AJ 161:105, 2021), as its SPK file for 1849-2150,
de440s.bsp, holds them: Chebyshev records for the Sun and the barycentres of the nine planetary systems, in ICRF. `npm run
de440:bake` (`verification/tools/bake-de440.js`) fetched it once (31.2 MiB), with JPL's own test points for it (testpo.440) and
NAIF's GM values (gm_de440.tpc) and IAU rotation models (pck00011.tpc). It kept the records that cover 2000-2100, ten years a file:
`data/de440/de440-2000.bin` to `de440-2090.bin`, about 490 KB each and 4.8 MB in all. With them is `index.json`: where each body's
records are, its GM, radius and pole, and the bounds its search rests on, measured over the century. The page evaluates them as the
SPK does (`src/lib/mission/de440.ts`: Clenshaw's recurrence on each record's series for the position, and on its derivative's for
the velocity), at the planner's own clock (TDB taken for TT, by lunar.ts's ΔT). The bake held them to JPL's test points for
2000-2100, all 1,042, to 1.07·10⁻¹⁴ AU and 1.4·10⁻¹⁷ AU a day (JPL's own criterion is 10⁻¹³); to the SPK's own numbers, to the bit;
and at every join of two records, which meet to 4·10⁻¹⁶ of the body's distance (2 mm at Pluto's). The Earth's and the Moon's 4-day
records do not ship. The planner's Earth is the Earth–Moon barycentre less the Moon's share of the planner's own Moon (lunar.ts), as
DE440 places the Earth: over the century it comes out at most 0.331 km from DE440's own Earth, and lunar.ts's Moon at most 27.2 km
from DE440's. Each planet's pole is the IAU's, with its periodic terms: Mars's at J2000 comes out within 0.0006° of the 2009
model's, where its polynomial alone would be 1.55° off in declination. Venus and Uranus, which turn backwards, have their spin poles,
the opposite of the IAU's north. `tests/mission/de440.test.ts` holds the files to their record (`verification/fixtures/de440.json`)
and flies them against the 729 test points of the bodies they hold (`verification/fixtures/testpo-2000-2100.txt`).

**The sky about the Sun.** `solarSky` (`src/lib/mission/solar.ts`) builds the tree on those decades. The Sun is its root, and the
planets are its children, each the barycentre of its system, with the system's GM, the IAU radius and pole, Laplace's sphere from
its mean distance (Mars's about 577,000 km, Jupiter's about 48 million) and the bounds the bake measured. An arc down to Venus ends at
200 km above it (Pioneer Venus's entry interface), to Mars at 125 km, to a giant at its 1-bar level, and to Mercury or Pluto at the
ground. The Earth and the Moon are the planner's own records, the Earth's unchanged but for its parent and its bounds about the
Sun. `tests/mission/solar-sky.test.ts` holds it to this: flown in it, the families the planner's gate holds (the random TLIs, the
grazes, the flybys out of the Moon's sphere, the escape), 101 plans, are the Earth's own sky's to the bit, up to the arc that leaves
the Earth's sphere; that arc differs only in how it ends, a hand-over to the Sun where the Earth's own sky has an escape (3 of the
101 leave). A transfer aimed at a point 40,000 km off Mars 210 days on, from just outside the Earth's sphere on 2028-12-01, enters
Mars's sphere 1.1 days before that instant, as a sphere 577,000 km across is crossed at 6 km/s, and passes 35,000 km above it. A
plan flown past the decades it was given ends where they end, 'flown as far as the planets' ephemeris goes'. The page fetches a
decade from its own server the first time a plan needs it (`src/mission/state/sky.svelte.ts`), as the view among the planets asks
(below). The browser suite has the page fetch the 2030s and finds Mars and the Earth where the node build puts them from the same
files, to the bit.

**The moons.** Nineteen, in `data/moons.json` (17,930 bytes), baked once by `npm run moons:bake`
(`verification/tools/bake-moons.js`):
- Phobos and Deimos;
- Io, Europa, Ganymede and Callisto;
- Enceladus, Tethys, Dione, Rhea, Titan and Iapetus;
- Miranda, Ariel, Umbriel, Titania and Oberon;
- Triton and Charon.

Their GM values and radii are JPL's satellite physical parameters, and their poles the IAU's (pck00011).

*Why the bake fits its own ellipses.* Their orbits were to be JPL's mean orbital elements, flown as precessing ellipses. JPL says
those are not for computing ephemerides, and read against its own ephemerides the table showed why:
- its period is the mean anomaly's for Jupiter's moons and the sidereal one for Uranus's;
- its Saturnian rows are up to 157° of longitude from where the moons are at their own epoch;
- Triton's node turns once in 299 years, where JPL's ephemeris has about 688.

*How the fit is made.* The bake starts from the table, in the table's frames: a moon's Laplace plane, or its planet's equator at
J2000. It fits each moon's own precessing ellipse to JPL's satellite ephemerides through Horizons, one request at a time. The ellipse
is its size, shape and tilt, with its mean longitude, periapsis and node each turning at a rate. The data are an hour's states for a
month at J2000, then ten days' over 2000-2100. The span is widened in stages: a month, then a year, ten, thirty and a hundred. A fit
that misses by more than 5 % of the orbit's size is refused.

*How far off they are.* The largest misses over the century are 1 km for Charon, and a few hundred to a few thousand km for most.
The worst are 6,859 km for Ganymede, 10,133 km for Iapetus and 11,662 km for Tethys, which its resonance with Mimas swings back and
forth. In proportion, Phobos is the worst: 425 km, 4.5 % of its orbit. The page calls the moons approximate. The fitted mean motions
keep Laplace's resonance: n₁ − 3n₂ + 2n₃ = −3·10⁻⁶ °/day.

*In the sky about the Sun* (`src/lib/mission/moons.ts`, `solar.ts`), each moon is a child of its planet.
- The planet is then its own centre: its barycentre less its moons' shares of the system, with its own GM, the system's less theirs.
  Over 2026-2036 Jupiter's centre is up to 220 km from its barycentre, Saturn's 267 to 312 km, Neptune's 74 km and Pluto's 2,131 km.
  The planet's search bounds are widened by that swing.
- A moon whose sphere of influence is under twice its radius is drawn but not patched: Phobos, Deimos, Enceladus and Miranda. A craft
  passing one goes on as if it were not there.
- An arc down to Titan ends at its 1,270 km entry interface (Huygens's); an arc down to any other moon ends at the ground.

*What holds them.* The record `verification/fixtures/moons.json` keeps every source's size and SHA-256, and each fit's misses.
`verification/fixtures/moons-horizons.json` keeps Horizons's places every five years. `tests/mission/moons.test.ts` flies the moons
against those places.

**The small bodies.** 4,049 of JPL's, in `data/small-bodies.json` (509,294 bytes), baked once by `npm run small:bake`
(`verification/tools/bake-small-bodies.js`):
- the 2,542 numbered asteroids with an absolute magnitude H of 11 or brighter (about 20 km across and up) that are not near the Earth;
- the 1,010 numbered near-Earth asteroids, perihelion within 1.3 AU, with H of 18 or brighter (about 1 km across and up);
- the 497 numbered periodic comets, without their fragments (73P-B) and without the defunct ones (3D/Biela).

134340 Pluto, which JPL numbers as an asteroid, is left out: the sky has it from DE440.

*Where they come from.* JPL's files of osculating elements, `ELEMENTS.NUMBR` (38 MB gzipped, 895,911 asteroids) and
`ELEMENTS.COMET` (4,083 comets), fetched once. Each body's size and GM come from JPL's small-body database where it has them, in
three queries:
- 13 have a measured diameter and GM;
- 1,883 have a measured diameter, their GM taken at 2,000 kg/m³ (500 for a comet: 67P's is 533);
- 1,751 asteroids are sized from H and an albedo (JPL's, or 0.14);
- 402 comets are taken as 3 km across.

The table says which for each body.

*How they are flown.* Two-body about the Sun from their elements at their epoch (`src/lib/mission/small.ts`: heliocentric, the
ecliptic of J2000, turned into ICRF by its obliquity). The planets' pulls are left out. The bake measured what that costs against
JPL's own ephemeris through Horizons, which has every planet's pull:

| Body | At the epoch | 30 days on | A year on | Ten years on |
|---|---|---|---|---|
| 1 Ceres | 14 km | 342 km | 100,782 km | 6.1 million km |
| 433 Eros | 19 km | 383 km | 32,141 km | 319,876 km |
| 3200 Phaethon | 26 km | 219 km | 34,179 km | 203,016 km |
| 2P/Encke | 35 km | 426 km | 53,844 km | 2.0 million km |

At the epoch the difference is the elements' printed digits: angles to 10⁻⁵°, 36 km at Ceres. The asteroids' epoch is
2026-06-09. A comet's is its last apparition's, decades ago for some: Halley's elements are of 1968. So the page says, under a
small body picked, that it is flown two-body, from when, and what that cost those four a year on, or ten years on once the plan
is two years or more from the epoch.

*In the sky about the Sun.* Only the body picked joins the sky (`solarSky`'s last argument), as a child of the Sun, so the arcs
about the Sun search for one more body, not four thousand. Its sphere is Laplace's (Eros's 354 km, for a body 17 km across). It is
searched for on its ellipse's bounds, with a least step that crosses a tenth of its sphere at its top speed. Orbits about it are
read against the ecliptic, since its pole is not known for most. `tests/mission/small.test.ts` holds the table to its record
(`verification/fixtures/small-bodies.json`) and its rule, and the four to Horizons's places
(`verification/fixtures/small-bodies-horizons.json`). A transfer from just outside the Earth's sphere, sent at Eros, enters Eros's
sphere a few seconds before the instant it was aimed at.

**Constants and frames.** One pair of gravitational parameters for the page, the DE440 values the lunar ephemeris carries
(398,600.435507 and 4,902.800118 km³/s²), and the radii 6,378.137 and 1,737.4 km. The frame is the lunar ephemeris's: geocentric,
the mean equator and equinox of date. An SGP4 state is in TEME and is turned into it by the nutation (about 20″: 287 m at the
ISS); a lunar orbiter's element sets are referred to ICRF and are precessed (IAU 1976, 0.36° by 2026). The lunar ephemeris,
the Moon's IAU rotation and the two-body track are the Moon pages' own code, moved into TypeScript and held to the classic
scripts bit for bit by a permanent test, which also checks Meeus's Example 47.a to the printed digits.

**Lambert.** Izzo's method, written from the paper (D. Izzo, "Revisiting Lambert's problem", 2015). The JavaScript of
[influenceth/lambert-orbit](https://github.com/influenceth/lambert-orbit) was the reference for what to build (multiple
revolutions, both senses, both branches) and is not used: it credits a port of lamberthub, which is GPL-3.0, and it needs mathjs
and a WebAssembly build of cephes. It is checked against a solver of a different kind written for the purpose
(`verification/reference/lambert-uv.js`, universal variables by bisection, after Bate, Mueller and White): 10,000 transfers agree
to 1·10⁻⁸, and 20,000 solutions flown back land within 1·10⁻¹⁰ of where they were aimed.

**Aiming at the Moon.** A burn is aimed at a periselene height, and an inclination to the lunar equator, by Gauss–Newton with
Levenberg's damping on the burn's components, measured on the whole flown trajectory, with continuation for far goals and a
budget so a goal that cannot be met costs seconds, not minutes. An inclination is aimed at in the B-plane first (the plane through
the Moon square to the incoming asymptote), where the trajectory moves almost in proportion to the burn: with B at an angle θ, cos i
= cos θ·sin δ, δ being the asymptote's angle to the lunar pole. So an approach can give only the inclinations whose cosine is
within ±sin δ, and an equatorial lunar orbit straight from an approach near the lunar equator is a plane change after the
insertion, which the planner says.

## The view among the planets

**One sky, a check mark for each body.** Above the view, *Bodies* lists every body the planner knows, each with a check mark:
- the Earth, always in: the craft's home;
- the Moon;
- the Sun, and with it the planets, JPL's DE440, fetched the first time it is checked;
- each planet, with the catalogue's moons under it;
- a small body picked with the search box.

A body checked is in the plan: drawn, searched for by patched conics, and pulling in the check with every body's pull. Cleared, it
is gone. Checked, a body brings in what it goes round, a moon its planet and a planet the Sun. Cleared, a planet takes its moons
out with it.
- With the Sun cleared the planner is the Earth and Moon it always was: the planner's gate holds it, and nothing of DE440 is
  fetched.
- With the Moon cleared too it is the Earth alone, two-body out to the Earth's sphere, and the Moon is not drawn.
- A planet with none of its moons checked is its system's barycentre again, with the system's GM, as before the catalogue; with
  some, it is that less their shares.

The Sun checked, the plan is flown in the sky about the Sun, on the decades of DE440 its span needs, and a list in place of the
three focus buttons makes any of its bodies, or the craft, the focus. A plan started outside 2000-2100 is not flown there, and the
view says why. So is a start about a body whose check mark is cleared, a probe's about the Sun with the Sun out among them. Time warp goes to ×10M, a year in about three seconds, and the plan's horizon
to ten years; the time bar stops at the plan's end, so the instant on screen stays inside the decades loaded.

**Where an arc is drawn.** As in Kerbal Space Program, each arc is drawn about its own body, and what the view changes is where that
body is put (`src/lib/mission/drawn.ts`). The view is centred on its root, the focus's planet-level body: the Earth for the Earth,
the Moon or a craft near them, Mars for Mars, the Sun for the Sun.
- The root's own arcs are drawn as they are.
- An arc about a body in the root's tree has that body where it is: at each point's instant for a crossing, drawn as flown, and for
  a run of closed orbits about it at one instant, now, clamped to the run. So before the craft gets there, a lunar orbit meets the
  arc that brings it in.
- The arcs outside the root's tree are chained as one run, about the lowest body above them and the root, with the root where it
  was as the path left its tree. The leg after the Earth's sphere is drawn with the Sun at −E(t₁), so it starts where the
  departure drawn about the Earth ends, and Mars is drawn where it will be when the craft gets there.

`tests/mission/drawn.test.ts` holds the path unbroken at every crossing and burn, to 0.1 m, about the Earth, the Sun, Mars and the
Moon: an escape, a transfer to Mars, a pass through the Earth's sphere, and a trip into orbit about the Moon.

**Precision.** A single float holds 7 digits, so 1.5 AU from the root a vertex is good to 13 km, a jitter once the view is close.
Each body is a group placed in double precision, each line is cut into chunks of 24 points placed at their first, and the craft's
and the nodes' markers are placed by their objects with their one point at the origin; three.js forms every model-view matrix on the
CPU in doubles. Placed by its vertex, the craft's marker was 2.2 px off the centre of a view following it half a year out; now it
is on it to the pixel. The axes are ICRF, or the Earth's mean equator at the plan's epoch when the root is the Earth, so the Earth's
own view and the Sun's agree, and the orbit wanted's handles are where its maths puts them.

**Orbits through what they carry.** A planet's orbit is its osculating conic about the Sun. Sampled evenly, a chord a degree and a
half long passes 59,000 km, most of a Jupiter radius, off Jupiter. So the root's own orbit is sampled from its place now, both ways,
in steps growing as the cube, and drawn again once it has moved a twentieth of the camera's distance; every other orbit is redrawn
as the day changes. The arc the craft is on gets points closing in on the craft by halves of its even step, so the line passes
through the craft: an even chord a degree long, 1.5 AU from the Sun, passes 8,600 km off it. About a planet with moons, each
moon's osculating ellipse is drawn round it too, again each hour.

**One search box.** Beside the focus list, *Find a planet, moon, asteroid…* finds any body of the Sun's sky by name (the Sun, the
planets and the moons), and the asteroids and comets by name or designation. The 0.5 MB of them is fetched the first time the box
is used. The list puts a designation given whole first ("433", "1p"), then names that start with the words, then names that hold
them. The arrow keys move through it, Enter picks, Escape empties the box, as in the console's picker. A body picked is the view's
focus. A small body joins the sky first: one at a time, a second taking the first one's place. The note at the foot of the view
then says how it is flown.

**What is drawn small.** A body under 7 px across is a ring that keeps its size, as the Moon on arrival is, and a body within 12 px
of the one it goes round is drawn as that one's dot: seen from the Sun, the Moon puts no ring or name over the Earth's. The planets
are shaded spheres in their own colours, lit from the Sun, which lights itself. The orbit wanted is about any
planet or moon the craft goes round, and after a node on a cruise about the Sun the panel says it is not offered there.

**Found while checking it**, in the preview and the browser suite:
- the Earth's name, at its centre, was hidden by its own sphere, as a label behind it is;
- the page hands the scene a plan flown in the new sky a moment before the sky itself, and switching back to the Earth and Moon
  threw: the scene now draws a plan only once it is flown in the sky the view is in;
- the craft's marker and the planets' orbits off where they are (above);
- the orbit wanted, asked for about the Sun, would have thrown: its frames were the Earth's and the Moon's;
- a start moved to another decade asked the sky for places it does not have before that decade came: the planets now wait at the
  span's edge.

## The Lagrange points, and the frame turning with a pair

The Earth–Moon page's libration points, for any pair of bodies the plan is flown among (`src/lib/mission/lpoints.ts`,
`LagrangePanel.svelte`): a body and one that goes round it, the Earth and the Moon, the Sun and any planet, a planet and any of its
moons. The panel picks the pair (the Earth and Moon first, else the Sun and Earth), lists the five points at the clock's instant
with their distances from both bodies and how each holds a craft, and says the pair's mass ratio, its separation now and the range
of it on its orbit, the barycentre, and Routh's verdict on L4 and L5.
- **The points** are the circular restricted three-body problem's, set at the pair's separation and in its orbit's plane at the
  instant, as the Moon page set them: the three on the line through the pair are the Moon page's own roots (`Lunar.collinear`,
  bisection to adjacent doubles and Newton's polish) on the pair's mass ratio, L4 and L5 the equilateral vertices, L4 ahead. For
  the Earth and the Moon they are the Moon page's `lagrange()` to the bit, at 64 instants across the century.
- **The pair** is the secondary with whatever goes round it, as one body at their barycentre with their GM: the Earth and its
  Moon about the Sun at DE440's Earth–Moon barycentre (to 10⁻⁶ km), Jupiter with its moons at its system's. The primary is the
  body alone. With the Moon's check mark cleared, the Earth is the Earth alone, as the plan flies it.
- **How a point holds a craft**: the three on the line are saddles, e-folding in 1/(λn), λ from λ⁴ + (2 − c)λ² + (1 + c − 2c²) =
  0; L4 and L5 hold it while μ is under Routh's limit, 0.03852, and lose it above, at the growing root of λ⁴ + λ² + 27μ(1 − μ)/4
  = 0. Pluto and Charon are over it (μ = 0.1088): their L4 and L5 e-fold in 2.6 days. Each is held to the roots of the linearised
  problem worked out afresh from the potential's own gradient, for six pairs either side of the limit.
- **Shown**, the five are drawn as diamonds with their names, with the barycentre, the line the collinear three sit on and the two
  triangles, the view pulled back until all five are in sight. A point within a few pixels of either body on screen is drawn as
  that body's dot (the Sun and Earth's L1 and L2 seen from AU off), and the barycentre is not drawn while it is inside the primary
  (the Earth and Moon's, 4,671 km from the Earth's centre at the mean separation; the Sun and Earth's, about 450 km from the Sun's).

**Turning with the pair** puts the view in the frame those points stand still in. The scene is turned into the pair's axes now
(toward the secondary, ahead of it, above the pair's plane), so the Moon holds still on the line from the Earth as the clock runs,
and the plan is drawn as that frame sees it: each point turned by the frame at its own instant, not now's. A way out to the Moon
is the curve the textbooks draw; the Moon on arrival is on the line, at its distance then. The orbits of the bodies, the plan's arcs
as drawn in the fixed frame, the nodes and the orbit wanted belong to the fixed frame and are not drawn; nodes are edited with
the view still. Among the planets the Sun and Earth's frame holds their L4 still on screen over a month.

The points of the turning frame's line are spread along each arc by its true anomaly, three degrees apart, so a close pass is
drawn as finely as its arc, and by time, two degrees of the frame's own turn apart. The first draft spread them by anomaly alone,
and took an ellipse's end anomaly by its share of the period, as on a circle: a way out to the Moon was followed for its first
hours, then drawn as one chord, the craft a day on 15 px off the line drawn. The browser suite found it; two tests now hold the
spacing, by anomaly and by time, and the craft is on its line to 0.03 px.

`public/moon.html` sends the reader here (`mission.html#lagrange`, the points shown), and the console's links that went to it go
to the planner.

## A trip to another body

The panel *A trip to another body* plans the way there in four steps, each a manoeuvre node like any other once it is in the plan.
It leaves from the orbit the plan is on after its last node, and goes to a child of that orbit's body (the Moon, from the Earth;
Titan, from an orbit about Saturn) or, in the Sun's sky, to a body that goes round the same parent (a planet, from the Earth).

**The windows.** A porkchop: for each departure date and time of flight, the Lambert transfer and what it costs, worked out in a Web
Worker (`src/mission/workers/trip.worker.ts`, a check-deps layer of its own, `mworkers`, lib and shared only) so the page does not
stop for it.
- To the Moon, it is the planner's first porkchop: two days of departures from the craft's own orbit, 2.5 to 5.5 days of flight,
  each cell's burn from where the craft is, and the capture there.
- To another planet's moon, it is the same porkchop about that planet: 1.2 of the moon's periods of departures and a fifth to two
  thirds of its period of flight, the capture priced at the moon's own GM and radius.
- To a small body picked, it is a planet's porkchop about the Sun. Its pull is so slight that the capture is a rendezvous, a burn
  of the arrival's excess speed. To Eros, from the page's 300 km circle in late 2026, the cheapest window departs on 2028-02-17
  for 242 days. Its C3 is 16.5 km²/s², its excess speed at Eros 5.09 km/s, and it costs 10,198 m/s from the craft's own orbit.
  Aimed at 300 km above Eros, the trip gets there in one flight of the plan, sent off its centre by the impact parameter.
- To a planet (`transferPorkchop` in `porkchop.ts`), it runs between the two bodies about their parent, over a synodic period and a
  fifth of departures (so the next window is whole in it), and from half to one and a half of Hohmann's time of flight, within the
  ephemeris. Each cell's C3 is the square of the departure's excess speed. From a circular parking orbit of radius r the burn is
  √(v∞² + 2μ/r) − √(μ/r), and the capture into a circle at the periapsis asked is the same formula at the far end. The grid,
  120 × 60, takes 20 to 70 ms.
- The plot is shaded in one hue, the cheapest strongest, out to twice the least C3 (or half as much again of the least burns), and
  past that faintest. The cheapest windows are listed beside it as a table.

  To a planet the windows are listed by the burn from the craft's own orbit, since a way out far from its plane turns the plane
  too. From the page's 300 km, 28.5° circle in late 2026, the 2028 window, the least C3 of the two (9.00 km²/s² against 9.22),
  costs 11,495 m/s, because its way out lies far out of that orbit's plane. The 2026 window costs 3,601 m/s. The panel names the
  orbit of the same inclination that would hold the way out (its ascending node), which the craft panel's own orbit can be set to.

**The departure** (`src/lib/mission/trip.ts`).
- A hyperbola that leaves along Ŝ at v∞ has its periapsis ν∞ = arccos(−1/e) behind the asymptote, e = 1 + r·v∞²/μ. So the burn
  point is where the parking orbit's radius makes that angle with Ŝ. The hyperbola's plane is the one through that radius and Ŝ,
  and the burn gives its periapsis speed in that plane: along the orbit when the orbit's plane holds Ŝ, with a turn of the plane
  when it is a little out of it.
- No point will do when Ŝ is more than 180° − ν∞ out of the plane (about 30° at 3 km/s from 300 km). The burn is then along the
  orbit where the radius comes nearest, and the panel says how far off the way out is.
- Of the passes of that point, the burn takes the one whose hyperbola reaches the sphere's edge when the transfer, leaving the
  centre on its date, would be there: half a day after the transfer's date for the Earth, as a hyperbola outruns a straight line
  at v∞.

Given the transfer's own v∞, a cruise to Mars missed it by 4.4 million km. Patched at a sphere of finite size, the hyperbola keeps
some speed over v∞ there (3.14 km/s at the Earth's sphere for 3.0 at infinity), and the transfer leaves from the edge, days
later. So the excess velocity asked of the burn is corrected by what the craft has at the edge against what a Lambert transfer
from there needs, round by round, each about eight times closer, to 0.06 mm/s (`departureTo`).
The transfer is also sent at the right point:
- Aimed at the planet's centre, the craft comes in straight down. The periapsis then grows only as the square of the miss, so
  an aim solved from there cannot start: the first trial of this check stalled 14 km short after 191 flights.
- The transfer is therefore sent off the centre in the B-plane by the impact parameter of the periapsis asked, on the side that goes
  round the way the transfer does (`arrivalPoint`). It then arrives 70 to 102 km from the periapsis asked, for 300 km to 5,000 km.

**The aiming, the insertion, the visits.**
- `aimAt` and `insertionAt` (`target.ts`) are the Moon's aiming and insertion with the body as a parameter. The Moon's calls are
  the same arithmetic, and the planner's gate holds them to their record.
- A trip that does not enter the body's sphere is aimed in by its closest approach. Aimed at a 300 km periapsis above Mars, the
  departure converges in 8 to 15 flights of the plan (20 to 90 ms, in the worker).
- Each visit of the plan is read out (`visits`): its periapsis, the excess speed in and out (one for an unpowered flyby), the
  angle it turns the craft's course (2·arcsin(1/e) for one arc), and the orbit about the parent after it.

**An Earth–Mars Hohmann transfer against the closed form** (`verify-mission.js`, section 5). On a sky made for it, the Earth and
Mars on circles of 1 and 1.524 AU in one plane, the closed form says 258.9 days, v∞ 2.946 km/s out and 2.650 in, burns of 3,590.3
and 2,091.9 m/s from and to 300 km circles. Flown:
- The porkchop's least C3 is Hohmann's, 8.6793 km²/s², 0.25 days of flight off (its grid's step) and on the window's day.
- The departure from a parking orbit in that plane is along it.
- Aimed at a 300 km periapsis above Mars in 59 flights, the departure is 3,549.6 m/s and the capture 2,077.2 m/s. They are 40.7
  and 14.7 m/s under the textbook's: patched conics credit the planet's potential at the sphere's edge, 2μ/r_soi. With that
  term the closed form gives 3,552.2 and 2,078.4 m/s, 2.6 and 1.2 m/s from what is flown.
- The cruise is 1.00017 × 1.52395 AU, and it takes 0.8 days less than half its period from the burn to Mars's periapsis.

The suite holds these to the envelope measured, plus 20 %.

In the page, from its 300 km, 28.5° circle in the Earth and Moon's sky, the trip to the Moon departs at 3.9 km/s. That is more than
the 3.1 km/s from a circle in the Moon's plane: that circle is out of it, and the porkchop reckons from the craft's own orbit. Aimed
at 100 km in 33 flights, it inserts at 0.80 km/s.

## Round the Moon and home: a free return

One burn takes the craft behind the Moon and back to the Earth with no other, as Apollo's first flights went. *Round the Moon and
home*, under the Trip panel's Moon, asks for the height above the Moon (the trip's own field) and the perigee to come home to, 50 km
as it stands, in the Earth's air. Simple mode has it as a step (above). It leaves from the orbit after the plan's last burn, within
two days, and the burn found is a node like any other.

**How it is found** (`src/lib/mission/freereturn.ts`, in the trip worker).
- The craft passes ahead of the Moon and goes round it against the Moon's own motion, which takes speed from it.
- At one height above the Moon there is one time of flight that comes home. A slower flight is turned too little and passes the
  Earth wide on one side; a faster one is turned too much and passes wide on the other.
- The search is in that time, from 2 to 5 days. For each, it takes the cheapest Lambert departure of the two days to a point ahead
  of the Moon, and moves that point until the plan, flown as any plan is, passes at the height asked.
- What it brings to zero is signed: the square root of the return's perigee radius, + for a craft that comes back round the Earth
  the way it left, − for the other way. The perigee itself has a fold at zero, where the way back points at the Earth's centre, and
  the first trial of this search, which solved for it, stopped there.
- The aiming (`refine`) then meets both heights at once, the Moon's within half a kilometre and the perigee within one. In Simple
  mode the burn is kept in the map's plane.

**What it costs.** From the page's 300 km, 28.5° circle on 2026-11-01:

| Height above the Moon | Burn | To the Moon | Home |
|---|---|---|---|
| 100 km | 3,504 m/s | 2.82 days | 5.77 days |
| 1,500 km | 3,515 m/s | 3.10 days | 6.37 days |
| 10,000 km | 3,538 m/s | 3.90 days | 8.08 days |

About 1,450 to 1,660 m/s of each is a turn of the plane, since that circle lies out of the Moon's. A flight takes 0.2 to 0.4 s to find.

**A height with none** is refused with the nearest that has one. At 45,000 km the page names 23,700 km, which takes it a few seconds
to find: higher up, the Moon turns the craft too little to send it home. A free return is refused too from an orbit about another body
and from one that leaves the Earth.

**What patched conics leave out** (`verify-mission.js`, section 7: five heights at two dates, from a circle in the Moon's plane, flown
again with the Earth and the Moon pulling together).
- Planned at 1,000 to 10,000 km, the craft passes the Moon 668 to 1,063 km lower. Those planned at 1,000 and 3,000 km do
  not come home in the week flown.
- Planned at 100 or 500 km, it hits the Moon.
- The page says so under each free return it puts in ("about 600 to 1,100 km lower"), and points to *Every body's pull*, which flies
  the plan that way. A real flight corrects its course on the way, as Apollo's did.

## Probes from JPL Horizons

The craft panel's *Probe* starts the plan from a real spacecraft: one of eight, its state about the
Sun from JPL Horizons at the hour the plan starts in. The page asks for it through its own server
(`src/mission/state/probes.svelte.ts`, the server's `/api/horizons/:probe`, above), which asks
Horizons once an hour for each probe and keeps the answer. The page asks again when the plan's start
moves to another hour.
- The page checks first that its server is there: `/api/health`, answered with the API's own header.
  Without it (a static deploy, a page opened from a file) there is no probe to pick, and the panel
  says why.
- Picking one puts the view among the planets, where a start about the Sun can be flown. Asked for
  in the Earth and Moon's sky, it is not flown there, and the view says so.
- A probe inside a planet's sphere is handed to that planet at once. Juno, at 09:00 UT on
  2026-10-29, is 5.8 million km from Jupiter, and the planner flies it on a 32.7-day orbit with
  apojove at 5.8 million km and e = 0.973, as Juno flies its extended mission.
- Before a probe's launch, or past its predicts, Horizons has no state, and the panel says that: for
  Juno, after 2028-09-02.
- GCAT's masses and engines are for the console's catalogue and the lunar orbiters, so a probe keeps
  the preset chosen.

`tests/server/horizons.test.ts` holds the route to Horizons's own answers, recorded once
(`tests/server/fixtures`):
- the question asked, its User-Agent, and the hour;
- an hour's answer kept and an answer in flight shared;
- two probes asked together answered in turn;
- "no ephemeris" kept as an answer;
- refusals asking nobody;
- outages never kept;
- an answer it does not understand not read as a state.

`serve.test.ts` asks it through the Node adapter, and the browser suite works the panel both ways,
without the server and with it.

## The plan in the link

The address carries the plan (`src/lib/mission/link.ts`, `src/mission/state/link.svelte.ts`). Once the plan changes, the page
writes it into the address's fragment, so a bookmark, a reload or a link sent to someone opens the same plan. A browser never sends
the fragment to a server: the plan goes no further than the reader and whoever they send the link to.
- **What it holds:** the plan's start; the craft (an orbit of the reader's own; a catalogue spacecraft or an orbit designed in the
  console's planner, each with the element set the plan was made on, since the catalogue's next set, or the designer's browser, is
  not that one; a lunar orbiter or a probe by its name); its mass and engine and the preset they came from; every node; the
  horizon; the check marks and the asteroid or comet in the sky; the orbit wanted and the transfer chosen; and the view's focus
  and Lagrange pair, shown and turning. A plain plan is a short line:
  `#plan=1&t=20261030T120000Z&src=own&orbit=earth,300,300,28.5,0,0,0&craft=probe&mass=600,900,315,440&h=10`.
- **Exact.** Every number is the shortest decimal that reads back as the same double, −0 kept, so the plan read back is the plan
  written and flies the same trajectory to the last digit. A node's instant is milliseconds after the start, which comes back
  exactly for two instants within a factor of two of each other (Sterbenz); one that would not is written whole, after an @.
- **Read strictly.** A value the page could not fly refuses the link (a date that is none, an element set whose checksum fails, a
  horizon the page does not offer, an asteroid in the Earth and Moon's sky), and a note over the page names the part. The page
  then starts as it always does, or, for a link typed into the address of the open page, keeps the plan it has. A link from a
  newer planner is refused as such; a setting of the view it cannot read is dropped alone.
- **Written gently.** With `history.replaceState`, so the history gains no entry and Back leaves the page as it always did; once
  the plan has been still for 0.3 s, and never more than once a second (Safari refuses a page more than a hundred address changes in
  thirty seconds, and a held handle changes the plan every frame); and never for the plan the address holds already, so a page
  opened plain stays plain, a link opened stays as it was, and the Moon page's `#lagrange` stays until the plan changes. What a
  link names that comes later (the asteroids and comets, GCAT's table) holds the address as it is until it is here.
- **Copy link**, in the header, writes the plan to the address at once and copies it; where the clipboard refuses, the page says
  to copy the address instead.

## What patched conics cost, measured

KSP's model is a model. `verification/suites/verify-mission.js` flies the same trips again with a numerical integration of the
Earth and the Moon as point masses (Dormand–Prince 5(4) at 10⁻¹², the Moon on the same ephemeris, the indirect term in: written
apart from the planner, with a self-test of its own). Each trip leaves a 300 km circle, aimed by the planner:

| Departure | Planned periselene | Integrated | Difference | Periselene time |
|---|---|---|---|---|
| in the Moon's orbit plane | 100.1 km | −368.7 km (an impact) | −468.8 km | 153.1 min sooner |
| in the Moon's orbit plane | 500.4 km | −6.5 km (an impact) | −506.9 km | 153.7 min sooner |
| in the Moon's orbit plane | 2,000.0 km | 1,378.0 km | −622.0 km | 157.0 min sooner |
| in the Moon's orbit plane | 5,000.0 km | 4,198.7 km | −801.3 km | 160.7 min sooner |
| in the Moon's orbit plane, polar arrival | 100.0 km | 32.1 km | −67.9 km | 91.6 min sooner |
| 28.5° | 100.0 km | −464.1 km (an impact) | −564.1 km | 62.2 min sooner |
| 28.5°, polar arrival | 1,000.0 km | 836.5 km | −163.5 km | 54.6 min sooner |
| 51.6° | 300.0 km | −533.3 km (an impact) | −833.3 km | 183.5 min sooner |

The integrated periselene is always the lower and the sooner one: outside the sphere patched conics leave the Moon's pull out,
and over the last day or two of the approach it draws the craft in and speeds it up (from 200,000 km to the sphere's edge it adds
about 50 m/s to a 1 km/s approach). A low periselene planned with patched conics is an impact; a real mission is planned again in a
full force model and corrected on the way. The planner's own insertion burn, given blind at its planned instant to the integrated
craft, still captures it, but that instant is after the real periselene and the orbit it leaves meets the surface. A catalogue
spacecraft's two-body arc is 463 km from SGP4 a day later for the ISS and 1,056 km for KNACKSAT-2: SGP4 has the Earth's bulge and
drag, and the planner does not. The suite holds each of these inside its measured envelope plus 20 %.

**The page's own check.** The panel *Every body's pull* flies the plan again with every body of its sky pulling at once
(`src/lib/mission/fullpull.ts`, in the trip tools' worker):
- **Who pulls.** In the Earth and Moon's sky, the Earth and the Moon, as above. Among the planets, 30 bodies: the Sun, the
  planets, the Moon, the catalogue's moons and a small body picked, each a point mass where its ephemeris puts it.
- **The model.** The craft is integrated about the sky's root, with each body's pull less its pull on the root (the indirect
  term). The integrator is `src/lib/mission/dopri.ts`, the suite's Dormand–Prince 5(4) moved into the planner's maths operation
  for operation, and held to it bit for bit.
- **The burns.** Each burn is given at its instant, along the orbit the craft is on then: about the body whose sphere it is in.
- **What it finds.** Every closest approach, located to a millisecond. The bodies the plan visits are watched even outside their
  spheres, so a miss says how far off it passes.
- **What it reads out.** Each visit as planned beside how it comes out. Each departure's speed kept beyond the body's pull,
  √(v² − 2μ/r), beside the speed at the sphere's edge that patched conics keep. And how far from the patched craft the flight
  ends.

Flown from the same state after the burn, it gives the eight trips above exactly: the four periselenes above the ground to 0.0 mm
and 0.000 ms, and the four below it as impacts on the Moon (`verify-mission.js`, section 6). From the page's own 300 km, 28.5°
circle the trip to the Moon comes out differently from the table, since the check flies the hours in the parking orbit under the
Moon's tide too:
- planned for a 100 km periselene, it passes at 2,191 km, 153 minutes sooner;
- the insertion burn, given at its planned instant, then leaves an orbit that meets the Moon.

Among the planets the largest thing patched conics leave out is at the sphere's edge. They end a body's pull there, so the craft
keeps its speed at the edge for ever. Flown with every body's pull it still has the edge's potential, 2μ/r_soi, to climb. The
2028 trip to Mars, aimed by patched conics at 300 km above Mars:
- it keeps 2.833 km/s beyond the Earth's pull, where patched conics keep 2.990: 157 m/s;
- it passes Mars 13.4 million km out, 15.9 days late (`verify-mission.js` holds both to their envelope).

In Kerbal Space Program's own universe, where a body's pull does stop at its sphere, the plan is exact. In the solar system a plan
made with patched conics is a first draft, which a real mission aims again in a model like this one and corrects on the way. Juno,
from its Horizons state, passes perijove 8,592 km up with Jupiter's moons and the Sun pulling, against 8,212 km by patched
conics, 29 s sooner.

What it costs: a year's cruise is a few hundred steps, a tenth of a second. Ten days in a low orbit are 76,000 steps, about 3 s
in the Earth and Moon's sky and 7 s among the planets. The page gives the integration a budget of 150,000 steps, and a longer
flight says where it stopped.

## What is checked

`tests/mission/` (240 tests) and `tests/lib/lunar-equivalence.test.ts` (11):
- **Universal variables** against the two-body track's Kepler solver on 10,000 orbits, energy and angular momentum kept on
  hyperbolic and near-parabolic arcs, and two steps landing where one does.
- **Conics** there and back through elements, the singular cases included.
- **Lambert** flown back, and against the independent solver (above).
- **Patched conics:** arcs met exactly where the radius says. The Moon search is held to brute-force scans on 200 transfers
  aimed at the Moon and on 150 aimed at the sphere's edge, where a pass inside lasts hours or minutes. On 120 flybys, an exit is
  never read as an entry, though half of them land a hair inside.
- **Known masses and engines** (`tests/mission/known.test.ts`):
  - the engine table read in seconds and newtons;
  - engines found by name, by their other name, without the maker's word, among names given with "/", with a count, and as
    unsure;
  - families found only where their engines agree; never by a loose prefix; never for a word such as AOCS;
  - the propellant at launch and the estimate flags;
  - the shipped table against its record, and the credit on the page.
- **The Moon on arrival** (`encounters`): a flyby's closest approach is its periselene, against a scan each tenth of a second,
  and the Moon at that instant is that far from the craft. Also checked: an impact, an insertion at the periselene (the visit
  going on in the lunar orbit after it), a node before the periselene, and a node that turns the craft away. A plan that never
  enters the sphere, or starts about the Moon and stays there, has none.
- **The pieces:** the node frame, the rocket equation composing, and the burn time. The frames against the IAU 1976 angles
  and the nutation.
- **The transfer solver:** Hohmann to geostationary (3.89 km/s, the burns 5.3 h apart), the 28.5° plane change merged into
  the climb, the bi-elliptic turn, a Molniya-like target and 300 random ones, each flown to land on its target.
- **The quick nodes, and the aiming:** the B-plane identity, its refusal of an inclination the approach cannot give, and its
  budget counted from outside the solver.
- **The nodes** (`tests/mission/nodes.test.ts`):
  - the handles' rate law (the dead zone, the square, the ceiling, fine mode's tenth), and each handle's component and sign;
  - a click on an orbit flown many times (the next pass after the instant on screen), and a node dragged round and round (a
    revolution at a time, held inside its arc);
  - the quick nodes flown: circles, Hohmann, the equator and the Moon's plane, the refusals, the periselene after a TLI, and
    never the very instant of the node before;
  - the tank's account, taken in the order the plan reaches the nodes, each burn centred on its node.

- **The orbit wanted** (`tests/mission/wanted.test.ts`):
  - there and back through the body's frame, a polar lunar orbit polar to the lunar equator, and LRO's inclination read in it;
  - the handles where they are drawn, and dragged: to where they are, nothing changes; a point off the plane counts as its foot;
    the limits and the ceiling; a circle's handles apart, and its Ap dragged out without a jump; Shift's snapping;
  - the presets, sun-synchronous at 600 km among them (97.7° to 97.9°);
  - the shared plane change to geostationary against a scan of its split, the transfer orbit as one burn at the vis-viva Δv,
    and *Bring it down* reaching its orbit, then re-entering;
  - every way to the transfer orbit, flown, ending there. This includes a burn given at the plan's very start: its flight was
    once read off the arc of no length before the burn, the 300 km circle, so the page said those burns did not end there;
  - the drawn legs meeting the burns, a transfer whose burns fall past the plan's end never the one flown, and the transfer
    about the Moon.
- **The orbit wanted among the planets** (`tests/mission/wanted-elsewhere.test.ts`):
  - offered about the eight planets and fifteen moons, never about the Sun; its frame's pole each body's own, and the orbit a craft is
    on read back through it;
  - its presets' heights, above the ground, the air and under the ceiling; coming down only where there is air;
  - every preset about every one of them, reached: the plan flown to it, and the burns given again two-body in the test, end in the
    apsides and the inclination asked for;
  - its handles dragged about Mars to the ground and the ceiling, and about Jupiter under its 1 bar level.
- **The view among the planets** (`tests/mission/drawn.test.ts`): the path unbroken at every crossing and burn about four roots,
  the root's own arcs turned into ICRF, the leg after the Earth's sphere chained at −E(t₁), a lunar orbit about the Moon as the
  craft arrives until the clock is there, and a planet met on the way where it will be. About the Sun an inclination is to the
  ecliptic of J2000: the Earth's own path lies in it, and Mars's is 1.85° out of it (`solar-sky.test.ts`).
- **The moons** (`tests/mission/moons.test.ts`):
  - held to their record, and within their recorded misses of Horizons's places every five years over 2000-2100;
  - their velocity the derivative of their place, and Laplace's resonance kept;
  - in the sky about the Sun, each its planet's child, with the planet's own GM;
  - the system's centre of mass DE440's barycentre to 0.1 m, and the planet's search widened by its centre's swing;
  - a porkchop about Saturn priced on Saturn's GM and Titan's;
  - the bodies the check marks leave out: a planet with its moons, a moon by itself, the Moon, never the Earth; a planet with none
    of its moons its system's barycentre again; and the Earth alone flown as the Earth and Moon's sky until the Moon's sphere;
  - the four too small to patch drawn and never searched for;
  - a craft about Saturn, sent at Titan, entering its sphere.
- **The Lagrange points** (`tests/mission/lpoints.test.ts`): the Earth and Moon's the Moon page's `lagrange()` to the bit; the
  classic numbers at the mean separation; each point where the potential's gradient vanishes, in a tilted, eccentric pair; how each
  holds a craft against the linearised problem's roots, and Routh's limit, Pluto and Charon over it; the Sun and Earth's 1.5
  million km and 23 days; the pairs a sky holds, each secondary's system at its barycentre (DE440's Earth–Moon barycentre,
  Jupiter's, Saturn's and Pluto's); and the plan in the turning frame, its distances from both bodies the ones flown, its points
  three degrees of anomaly and two of the frame's turn apart, a closed orbit followed through every turn, and its budget kept.
- **The plan at a glance** (`tests/mission/summary.test.ts`): the burns the plan reaches counted at the tank's own figures, a node
  before the plan starts not; how far short the tank falls; and the end and its instant from the trajectory's last arc.
- **A free return** (`tests/mission/freereturn.test.ts`):
  - one burn and one pass, at the height asked, against the Moon's motion and behind it, then down through the Earth's air, going
    round the Earth the way it left, at 10,000 km too, where a faster flight comes home the other way round;
  - kept in the plane, with no normal part; from an orbit tilted to the Moon's, and from a long ellipse, at the cheapest departure of
    the two days against a scan of them;
  - within the two days from an orbit 3.9 days round (the first draft burned at its next periapsis, after them), a second after the
    plan's last burn where that is the cheapest, and to the perigee asked;
  - a height with none refused, and the one named flown; no height, an orbit about the Moon and one leaving the Earth refused.
- **Simple mode** (`tests/mission/simple.test.ts`):
  - the flat map's plane: the Moon's (normal to its r and v at four dates, 18 to 29 degrees from the equator), the start's with the
    Moon cleared, the equator's for a fall straight down; its up the pole seen in it; an orbit going round with the Moon
    anticlockwise on it;
  - an own orbit turned into the plane: its normal the plane's to 1e-12 for 200 planes and the Moon's, about either body, its
    heights and phase kept; and the tilt, in radians, the same either way round;
  - a round orbit at a height, out to 35,786 km and in to 300 km, for Hohmann's two within 0.1 m/s and half a transfer apart; from an
    ellipse and after a burn; refused under the surface and when round there already;
  - down through the air from three orbits, ending in re-entry; refused about the Moon and for an orbit coming down already;
  - home from a 100 km lunar orbit at four dates and four phases: in the plane, 700 to 900 m/s, within a lap, a perigee of 50 km to
    1 km, ending in re-entry; from a retrograde orbit and after a burn; refused for an orbit not about the Moon, leaving it, or
    square to its motion;
  - the aiming in the plane: 100 km above the Moon with the normal part left at 0, where Full mode's aiming moves it.
- **The plan in a link** (`tests/mission/link.test.ts`):
  - 3,000 seeded plans of every kind of start, their numbers' bits drawn at random, read back as the plans written, bit for bit
    (−0 among them), and written as the same text again;
  - a plain plan a short line of its own; nothing in a link that a fragment, or a Markdown link round it, chokes on; every
    spacecraft of the catalogue carried by its own element set and name; a plan read back flying the trajectory it flew;
  - a node's instant exact as milliseconds from the plan's start, or whole after an @ where that would not come back;
  - no plan read from another fragment (the Moon page's #lagrange among them); a link refused part by part where it holds what
    the page could not fly, and one from a newer planner as such; a setting of the view it cannot read dropped alone;
  - the address written once the plan is still and never more than once a second: once for a handle held two seconds, a change
    taken back not at all, and never for the link the page was opened with.
- **The small bodies** (`tests/mission/small.test.ts`):
  - held to their record, its rule and its counts, with Pluto left to DE440;
  - the four flown within their recorded misses of Horizons;
  - their velocity the derivative of their place, and their energy their orbit's;
  - found by the search box's words in the rule's order, wherever each is in the table;
  - one picked: the Sun's child where its elements put it, moving no planet, searched for on bounds that hold it, and met by a
    transfer sent at it.
- **The check with every body's pull** (`tests/mission/fullpull.test.ts`):
  - the integrator is the node suite's reference to the bit: forward, backward, a first step given, an event located;
  - the Earth's own sky flown as that reference flies it, burn and all, to the bit;
  - with nobody but the root pulling, Kepler's flight;
  - a closest approach where a scan of the flight puts it, to 5 cm;
  - each way a flight ends: a re-entry, an impact, the root's sphere left, the ephemeris's end, the budget;
  - a start in the mean equator of date turned at its epoch, and each burn along the orbit the craft is on;
  - the speed a departure keeps beyond the Earth's pull, √(v² − 2μ/r_soi) of the edge's;
  - a visit matched by its rules, and the marks leaving the flight as it is.
- **A trip to another body** (`tests/mission/trip.test.ts`):
  - the departure from a parking orbit leaves exactly along the excess velocity asked (200 seeded ways out within the plane's
    reach, to 10⁻⁹ rad and 10⁻⁹ of the speed); it is a burn along the orbit of √(v∞² + 2μ/r) − √(μ/r) when the plane holds the
    way out; out of reach, the burn is along the orbit and says how far off; it is given at a pass of the burn point, half a
    revolution at most from the right one;
  - corrected at the sphere's edge, a cruise in the 2028-29 window meets Mars, where one for the transfer's own v∞ passes
    millions of km off; sent at the arrival point, it comes within 125 km of the periapsis asked, round Mars the way the
    transfer goes, and is aimed in within twelve flights;
  - on circles in one plane, the porkchop's least C3 is Hohmann's, at its time of flight;
  - at Mars: a periapsis and a polar arrival aimed in its B-plane, where cos i = cos θ · sin δ; an insertion into a circle or
    the apoapsis asked; a flyby's excess speed in and out one, its turn 2·arcsin(1/e), and the arc it leaves on; a miss measured
    by the closest approach.

  In a browser, `verify-mission-ui.js` (186 checks) works the nodes, the orbit wanted, the Moon on arrival, GCAT's figures, the
  view among the planets, a trip to another body (from a start of its own, 2026-10-30 00:00 UTC: from 06:00 UTC that day on, the
  way to Mars passed through the Moon's sphere and its aiming ran out of flights), the Lagrange points, the plan in the link, the
  panel's tabs and Simple mode as a reader would, opening each tab before its controls:
  - GCAT's figures for a satellite and a lunar orbiter picked: a count of engines, Zarya, and a CubeSat with no engine. Then a
    preset and a typed figure in their place;
  - nodes added, typed, held by their handles, put on the orbit by a click and slid along it;
  - the quick nodes' Hohmann burns to the m/s, the tank's shortfall, and the keyboard's way;
  - the orbit wanted framed, its transfer to geostationary to the m/s, flown, short of the tank by the rocket equation, and put
    into the plan, landing there;
  - its handles dragged and a height typed, sun-synchronous against J2, and from a lunar orbit an Earth orbit refused and a lunar
    one reached;
  - the Moon on arrival, for a flyby the suite works out with the planner's own maths:
    - it is where the ephemeris puts the Moon at the closest approach, and its words give that time to the second;
    - it is a ring far out, and gone once the clock passes its instant;
    - after an insertion, the lunar orbit is drawn round it; aimed at the Moon's centre, it says impact;
    - there is none for a plan that never gets there;
  - the view among the planets:
    - the warp to ×10M and the ten-year horizon; Solar system flying the plan in the Sun's sky, any of its bodies the focus;
    - about the Earth, the Earth's own view with its name; Mars at the centre, drawn whole; from the Sun, every body in sight a
      ring, and the Moon the Earth's dot;
    - a departure drawn unbroken, to half a pixel from the Sun and 600 m about the Earth;
    - mid-cruise, the craft at the centre and on its line, and its marker there to the pixel, read back from the frame (placed by
      its vertex, it was 2.2 px off);
    - Jupiter at the centre for forty frames of ×10M; the orbit wanted not offered about the Sun; a start before 2000 not flown;
      and back to the Earth and Moon;
    - the check marks: the list as it opens, Jupiter cleared taking its moons out, Europa checked bringing Jupiter back while Io
      stays out, and the Moon cleared, the plan flown about the Earth alone;
    - the nineteen moons each a focus, and Io's view about Jupiter with the four Galilean moons in it;
  - the Lagrange points:
    - the Moon page's address sending the reader on to them, drawn;
    - the Earth and Moon's five in the table at the clock's instant, to the km of the planner's maths, and drawn, named and in
      sight, the barycentre inside the Earth not;
    - turned with the pair: the view saying so, the fixed frame's arcs, labels and nodes gone, the turning line as many points as
      the maths gives; the Moon still on screen over a day (62 px in the fixed frame), the craft on the line to the pixel a day
      into a flyby, the Moon on arrival on the line at its distance then; and back;
    - among the planets: every pair, each planet's moons after it; the Sun and Earth's L1 and L2 at 1.5 million km and 23 days,
      drawn as the Earth's dot from AU off; their L4 still on screen over a month when turned with them, 77 px off it when not;
  - a trip to another body:
    - to the Moon: the porkchop from the craft's own orbit, its cheapest cell chosen, a cell chosen by a click and moved by the
      arrow keys; the departure the cell said put in; aimed at a 100 km periselene in the worker; inserted into a 100 km circle
      at 0.8 km/s; the visit's readout;
    - to Mars: the porkchop over a synodic period and a fifth, its windows listed by the burn from the craft's own orbit; the
      departure put in, the plan reaching Mars's sphere, and "Mars on arrival" drawn there; aimed at a 300 km periapsis; the
      flyby's readout (its excess speed in and out one, its turn, the orbit about the Sun after); inserted into a 300 km circle;
    - from that circle, the orbit wanted about Mars: its three presets, the view turned to Mars with the four handles in sight, a
      transfer flown to 225 km over the poles, Ap dragged out, the link opened in a page of its own with the same orbit and the same
      transfer, its burns used, and coming down to 55 km;
    - each flown with every body's pull: the Moon's visit as planned and as flown; to Mars, the speed kept beyond the Earth's pull
      under patched conics' and Mars passed outside its sphere; and the check marked as flown for the plan before, once it
      changes;
  - the one search box:
    - a moon, an asteroid and a comet found, the box a combobox, and the asteroids and comets fetched once, when it is first used;
    - Halley picked by its designation with the keys, its note saying its elements are of 1968;
    - Eros by name, taking the comet's place in the sky, the view about it;
    - a trip to Eros found, put in, aimed and inserted about it;
  - a probe:
    - without the page's own server there is none to pick, and the panel says why;
    - with it, the eight listed, and Juno asked for the hour the plan starts in and flown about Jupiter on its 33-day orbit;
    - not flown in the Earth and Moon's sky;
  - the plan in the link:
    - a page opened plain left plain, and the plan written to its address once it changes, with no entry added to the history;
    - that link opened in a page of its own: the same start, nodes, horizon, orbit wanted and view, flown to the same trajectory to
      the last digit, the address left as it was opened;
    - a catalogue spacecraft's link starting the craft from the element set it carries, and saying so; among the planets with 433
      Eros, the decades and the asteroid fetched, the view on it, and the address not written while they come;
    - a link that cannot be read, opened or typed into the address, leaving the page as it was and saying which part; a newer
      planner's said so; a plan's link typed into the address of an open page opened there with no reload;
    - the Moon page's #lagrange left as it is until the plan changes; a handle held two seconds written once, after it is let go;
      Copy link putting the link on the clipboard, and saying to copy the address where the clipboard refuses;
  - the panel:
    - five tabs, Burns open first and its panel the one shown, each panel named by its tab; the arrow keys, End and Home between
      them, the focus with them;
    - the plan at a glance against the rocket equation worked out here: none of the tank asked with no burns, 1,000 m/s of its
      2,831 and the bar its share, and 3,300 m/s, 469 short in red, the end the escape the trajectory's last arc says; its craft
      opening the Craft tab;
    - "How it works" folded until pressed; a node put in by a click on the orbit opening Burns from another tab; a link opening the
      tab of what it carries;
  - Simple mode:
    - the flat map straight above the Moon's plane worked out here, the pole up it, turning off; a drag panning and the wheel
      zooming, nothing turning it; an own orbit turned into the plane, and again for a new start;
    - a burn tapped onto the orbit with four handles and two parts in plain words; a normal part typed in Full kept and said; Full's
      layers not drawn; the link reopening the plan in Simple to the bit, and Full in 3D again;
    - the steps against vis-viva worked out here (2,426 m/s to put the high point at 35,786 km, then round there), the map's Low and
      High, Undo, a round orbit at 2,000 km from the ellipse left, down through the air with the summary's end, a refusal and a step
      not offered, each saying why, and the ISS tilted to the Moon's plane and turned into it out of the plane;
    - to the Moon, round it and home from 2026-11-01: each burn in the plane, and the plan flown again here passing 100 km above the
      Moon, round at 100 km, and back to a 50 km perigee in the air; the tank's shortfall as the summary says it; Undo;
  - a free return:
    - under Trip, one burn that flown again here passes 2,000 km above the Moon and comes home to the 60 km perigee asked, with what
      it says of it; asked for again at 800 km, in the first one's place; at 45,000 km refused, with the nearest height;
    - Simple mode's step, in the plane, at 1,500 km as it stands and home to 50 km; Undo; and a height with none refused there too;
  - nothing fetched from anyone else.

  `verify-mission-layout.js` (`npm run mission-layout`, run.js's stage `mission-layout`, alone) asks the console's layout suite's
  questions of the planner (lib/layout-probe.js's sweeps) at ten sizes
  from 1440 x 900 to 320 x 568, in light and dark, in eighteen states (a node, a tab's "How it works", the Target tab's orbit
  wanted, the Lagrange tab turning, the Trip tab's porkchop, the Craft tab's catalogue searched, the note on a link, the list of
  bodies, the planets, the search box's list, and Simple mode's steps, a step said, the way to the Moon, its Burns and its Craft, and a free return in each mode): nothing scrolls sideways, every control is reached and none overlaps another, no
  text is under 12 px or cut off, every control on a touch screen is 44 px or 24 px with 8 px clear, the header is one row and the
  view no sliver, the plan at a glance over a tab row that fits, from 900 px the view and the panel share a screen and the tab row
  stays at the panel's top, and on a screen 700 px tall the view stays at its top as the page scrolls. It found, and the page was
  changed for: the clock's eight rates and the craft's five kinds wider than a phone (a list there now), the mass figures two by
  two wider than a 320 px panel, the porkchop taking its width from a box it widened itself, three kinds of control under a
  finger's size, a body's name not turned back at the view's edge, the Lagrange points framed by their distance from the centre,
  which left L2 at a phone view's edge (each now framed inside the view's middle four fifths, by its own depth), and the clock in
  two rows running over the panel on a short phone (the view now as tall as the map and the clock together). `axe-mission.js` (`npm run mission-axe`, the stage `mission-axe`, strict) runs axe-core's rules at five
  viewports in both schemes in the same states (180): none fails. It found
  the panel's headings starting at h3 under the page's h1, and the map view marked an image with its controls inside it, which
  hid them from a screen reader; and, once Simple mode put a burn the tank cannot give in the selected row, its red on that row's
  inverted ground at 2.7:1 and 2.4:1 (now the other theme's red, 6.4:1 and 5.6:1).
- **The Moon's face and its map:** the IAU rotation goes there and back through the classic `toFixed`, and its sub-Earth point
  stays within the librations for a year. The shipped map is held to its record (size, SHA-256, every tile once, the
  orientation measured at the bake) and to its credit on the page.

**The planner's own gate.** Every check above is a property held within a tolerance, so a change could move the planner's
numbers in their last bits and still pass them all. `npm run gate:mission` (`verification/gate/mission-golden.js`) holds them
exactly.
- **How it runs.** It flies a fixed set of plans in a blank Chromium page, the engine the numbers are asked of, as the console's
  lib-mode gate does. It compares every value with its record, `verification/gate/mission-golden.json` (278 KB), as text. JSON
  prints each double as the shortest decimal that reads back to it, and −0, NaN and the infinities are tagged, so equal texts mean
  equal bits.
- **What it flies** (`mission-golden-cases.js`): the plans of the tests and of the node suite.
  - The seeded scans, kept as SHA-256 digests.
  - An impact, a flyby, an insertion, a trim, a turn back, and the other ways a plan ends.
  - Every quick node, and the tank's account.
  - Every preset of the orbit wanted, with its transfers flown and its handles dragged.
  - The three kinds of start.
  - The Moon and the frames at 64 instants across 2000–2100.
  - The node suite's eight aimed trips.
- **What it says:** BIT-IDENTICAL, or each case that moved and the first value in it that did.
- **Shown to work:** one search constant nudged by a part in ten million moved 11 of the 27 cases. Among them an aimed TLI's
  prograde burn moved by 0.00004 m/s, which every tolerance passes.
- **When it was recorded:** at 330773f, before the body-tree refactor of the second plan, which must leave every value where it
  is.
  - `--write` records only from committed maths: each file's git blob is held to the named commit's.
  - Recording it again needs `--because` and a stated reason, which the record keeps.

**Faults put in.** `npm run mutate:mission` checks that an unmutated copy of the maths passes, then puts 212 faults into
copies of it, one at a time (`verification/fixtures/mutants-mission.json`). Among them:
- wrong constants and powers, and a Stumpff function without its factor;
- signs in Lambert and in the frames, radial out pointing in, g0 rounded, a frame change skipped, and the Moon's prime
  meridian turned the wrong way;
- the Moon search stepping too far, or taking an approach for a retreat;
- no budget, no continuation, no B-plane, and the bi-elliptic threshold typed in;
- handles that grow in proportion to the pull, creep at rest or push the wrong way, a node that jumps a revolution when dragged
  back, a quick node past its arc's end or at the very instant of the node before, a burn not centred, and the tank drawn on in
  the wrong order;
- an orbit wanted about the Moon held in the Earth's frame, or in the Moon's turned over; a Pe dragged off its plane taken as it
  is; an Ap with no ceiling; the tilt read from the wrong side; a circle's handles on top of each other; a transfer taken to fit
  wherever its burns fall; and Molniya's apoapsis over the south;
- an exit from the Moon's sphere read as an entry; and the Moon on arrival put at the entry, at a node before the periselene, at
  every lunar arc, or past a node that turns the craft away;
- GCAT's mass at launch taken as all propellant, kN read as newtons, an estimate's mark dropped, a family taken though its engines
  disagree, and families matched as loose prefixes;
- a transfer's flight read off the orbit before its last burn;
- in the tree: a child's sphere left unsearched, the one searched first entered, not the one met first, a moon's moon handed to
  the planet, a visit ended at the first exit from any sphere, and every pole taken for the Moon's;
- at the frame edge: the precession taken at the crossing, or not at all, and the axes still held at the plan's start;
- in DE440: a velocity left per unit of the record's time, Clenshaw's sum ended with 2τ, the record picked as the nearest start,
  the backward spinners given the IAU's north, the Earth taken for the barycentre, and a plan flown past the decades loaded;
- in the drawing: a transfer into the Moon's sphere taken for a closed orbit, a lunar orbit drawn about the Moon now before the
  craft gets there, the legs outside the view's tree chained one by one, an arc about the Earth or the Moon's place left in the
  mean equator among the planets, the ecliptic's pole mirrored, and inclinations about the Sun read to the Earth's equator;
- on a trip: the departure's burn point on the wrong side of the asymptote, its periapsis speed without the 2 in 2μ/r, the pass
  nearest the transfer's own date, the excess velocity never corrected at the sphere's edge, a transfer sent through the planet's
  centre or round it the wrong way, a visit's turn read off one asymptote, the orbit after a flyby read off the flyby, C3 taken as
  the speed, the parking orbit's speed added to its departure burn, a miss measured from the centre, and an insertion's apoapsis
  height taken as a radius;
- in the moons: the argument of periapsis taken with the node added, Kepler's equation's sign turned, the velocity at the mean
  longitude's rate, the node's turn the wrong way, and the frame's node mirrored;
- about a planet with moons: its centre on their side of the barycentre, its system's GM kept, its search not widened, a moon
  patched once its sphere clears its radius, Laplace's sphere by the square root, a moon's top speed under Kepler's or its nearest
  at its orbit's size, a moon not patched searched for all the same, and a porkchop to another moon priced at the Moon or solved
  on the Earth's GM;
- in the small bodies: the ecliptic turned the wrong way, the mean anomaly in hours, the axis from q over 1 + e, the velocity at
  the mean anomaly's rate, the ellipse mirrored, the search's order taken from the table, Laplace's sphere by the square root, the
  top speed under Kepler's, and the planets' least step of a minute;
- in the check with every body's pull:
  - a tableau coefficient mistyped, the step grown straight after a rejection, and an event's bisection keeping the wrong half;
  - the indirect term's sign, and a body left out;
  - a start left unturned, and a burn given about the root;
  - the farthest points taken for the closest, and a flight ended at the surface under an atmosphere;
  - a visit's window ten times wide, half the edge's potential, and a mark taken at its step's end;
- in the check marks: the Moon kept with its mark cleared, a planet's moons kept without it, and the outer planets kept whatever
  their marks say;
- in the Lagrange points: L5 put where L4 is, the collinear points reckoned from the barycentre, the barycentre on the far side,
  the quartic's middle sign turned, Routh's limit widened, the triangular rate from the imaginary part, a secondary weighed without
  its moons, the Moon's place added unturned; and in the turning frame, every point turned at the plan's start, an ellipse's end
  anomaly by its share of the period, the time steps left out, and the sky's root listed as a pair;
- in the link: −0 written as 0, a node's instant always as an offset, an element set read without its checksums, a newer link read
  as this one's, the 30th of February taken, the Earth left out by name, an asteroid in the Earth and Moon's sky, a horizon the
  page does not offer, the default focus written into every link; and the address written as soon as the plan is still however
  soon after the last, while a handle is still held, or over the link the page was opened with;
- in the plan at a glance: a shortfall never said, the tank's share capped at a full one, the end read off the first arc, and a
  node never reached counted as a burn;
- in Simple mode: the map seen from below, its up not the pole, an own orbit's node from atan2's arguments swapped, the tilt half
  a turn for an orbit going the other way or in degrees, a round orbit's second burn at the wrong point, the steps worked from the
  plan's first orbit, down to 150 km, the way home turned the wrong way, v∞ with the Moon's speed added, home to 150 km, no refusal
  for a plane square to the Moon's motion, and the aiming in the plane moving the normal part too;
- the free return's perigee without its sign, a flight round the Moon the wrong way, a burn at the instant of the one before it, one
  out of Simple mode's plane, a dear departure, and the height asked named as the nearest that works;
- the orbit wanted offered about the Sun, judged on the Earth's GM, low inside the air of Venus and Titan, brought down where there is
  no air or stopping above it, and one about Mars taken from a link in a sky with no Mars.

Each of the 210 is caught by a named test or suite check (all 212 put in again on 2026-12-23, in 12.5 minutes as four runs side by side). The two
marked equivalent go through, as they must: one inverts a first guess that the check after it corrects, the other takes out a guard
against flights round the Moon the wrong way, which the search never meets.

A run that fails without naming a test counts as missed too. vitest, stopped at its first failure, can write its report before
that failure is in it, and exit with an error over a report of tests passed and pending. So the runner then runs the tests again
to the end, and that report names the test, as it did for four faults in the run that first showed it.

A fault stopped only by the time limit counts as missed. The first full run "caught" one that way, and the hang behind it
was the planner's own. The Moon search halved a crossing with its midpoint rounded down to a whole millisecond. From a whole
millisecond, with a bracket between one and two milliseconds wide, the midpoint was the bracket's end, so the halving never
moved again; a dragged burn could have frozen the page. Now the midpoint is not rounded, the halvings are counted, and a test
calls the halving with that bracket. The same run showed one term of the search's step bound to be unneeded, because the
curvature of the craft's path only opens the gap to the sphere. It was taken out, and the search takes about 15 % fewer steps
(31 a flight against 37, over a far refinement's 4,100 flights): most of its steps are set by the craft's speed, not by the
bound's curve.
