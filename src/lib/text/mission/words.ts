/* Every sentence the mission planner (mission.html) says, as data. New with the planner (CHANGES-FROM-LEGACY.md, L69); it travels
   in the planner's own build and the console never imports it. The voice is the Professor's: "is" for what this page computes,
   "about" for a closed form, "usually" for a convention, "this page does not model" for a stated limit. */
import type { MissionBody } from '../../mission/bodies';
import type { EndKind } from '../../mission/patched';
import { downTo, lowHeight, type PresetId } from '../../mission/wanted';

export const TITLE = 'Mission planner';
export const TESTING = 'testing';
export const BACK_TO_CONSOLE = 'Ground Track Console';
/** the same link on a phone's header */
export const BACK_SHORT = 'Console';
export const BACK_TITLE = 'Back to the ground-track console';

/* ---- the plan in the link (src/lib/mission/link.ts) ------------------------------------------------------------------------------ */
export const LINK_COPY = 'Copy link';
export const LINK_COPY_TITLE = 'Copy a link to this plan. The address carries the plan as it is edited (the craft, its start, ' +
  'its burns, the bodies it is flown among), so a bookmark or a reload opens it too.';
export const LINK_COPIED = 'Link copied';
export const LINK_COPY_FAILED = 'Copy the address instead: it carries this plan.';
export const LINK_DISMISS = 'Dismiss';
/** the part of a link that could not be read, as the note names it */
export const LINK_PARTS = {
  version: 'its version', start: 'its start', source: 'its craft', craft: 'its mass and engine', horizon: 'how far it is flown',
  nodes: 'its burns', bodies: 'its bodies', wanted: 'its orbit wanted'
} as const;
/** what the page does with a link it cannot read: opened with it, it starts as it always does; given it in the address bar, it
 *  keeps the plan it has */
const linkThen = (typed: boolean) => (typed ? 'the plan is left as it was' : 'the page starts as it always does');
export const linkNewer = (typed: boolean) => `This link was made by a newer mission planner than this page, which cannot read its ` +
  `plan, so ${linkThen(typed)}.`;
export const linkBad = (part: keyof typeof LINK_PARTS, typed: boolean) => `This link’s plan could not be read (${LINK_PARTS[part]} ` +
  `is not one the planner can fly), so ${linkThen(typed)}.`;
export const linkSmall = (id: string, failed: boolean) => failed
  ? `The asteroids and comets could not be loaded, so the link’s ${id} is not in the plan. Reload the page to try again.`
  : `The link’s asteroid or comet, ${id}, is not among the page’s, so the plan is flown without it.`;
export const linkLunar = (key: string) => `The link’s lunar orbiter, ${key}, is not among the page’s.`;

/* ---- the panel's tabs, and the plan at a glance (PlanSummary.svelte, src/lib/mission/summary.ts) -------------------------- */
export const PANEL_TABS = 'The plan, by its parts';
export const TABS = { steps: 'Steps', burns: 'Burns', craft: 'Craft', target: 'Target', trip: 'Trip', lagrange: 'Lagrange' } as const;

/* ---- Simple mode: the flat map, the burns in its plane (src/lib/mission/simple.ts, state/simple.svelte.ts) ---------------------- */
export const MODE_LABEL = 'How you plan';
export const MODES = { simple: 'Simple · 2D', full: 'Full · 3D' } as const;
export const MODE_TITLES = {
  simple: 'A flat map seen from above, burns that speed the craft up or slow it down, and steps that put them in for you',
  full: 'The 3D view you turn, every handle (prograde, normal, radial), the orbit wanted, trips and the Lagrange points'
} as const;
export const VIEW_LABEL_FLAT = 'Flat map: the Earth, the Moon and the craft’s path seen from above the Moon’s orbit. Drag to move it, ' +
  'scroll or pinch to zoom.';
export const SIMPLE_NODES_LEAD = 'Tap your orbit to put a burn there, then pull its handles out, or type how much to speed up or slow down.';
export const SIMPLE_NODES_HINT = 'On the flat map a burn has two parts. Speeding up along the path (prograde) raises the far side of the ' +
  'orbit and slowing down (retrograde) lowers it; pushing out or in (radial) swings the orbit round. Pull a handle out and the burn ' +
  'grows the longer and further you hold it; Fine, or Shift, gives a tenth of the rate. A burn dragged slides along the orbit.';
export const SIMPLE_LEGEND = [
  { axis: 'p', text: 'speed up ● and slow down ○' },
  { axis: 'r', text: 'out ● and in ○' }
] as const;
export const SIMPLE_DV_FIELDS = {
  p: { label: 'Speed up (prograde)', unit: 'm/s', title: 'Along the path; negative slows the craft down (retrograde)' },
  r: { label: 'Out (radial)', unit: 'm/s', title: 'Away from the body the craft goes round; negative is in' }
} as const;
export const outOfPlane = (n: number) => `This burn also pushes ${Math.round(Math.abs(n)).toLocaleString('en-US')} m/s out of the ` +
  'plane (normal): Full mode edits that part.';
export const SIMPLE_AFTER_READ = { pe: 'Low point', ap: 'High point', period: 'One lap' } as const;
/** an orbit's periapsis and apoapsis as the view labels them: KSP's words, or Simple mode's */
export const APSIS = { pe: 'Pe', ap: 'Ap' } as const;
export const APSIS_FLAT = { pe: 'Low', ap: 'High' } as const;
export const SIMPLE_READ = { pe: 'Low point', ap: 'High point', period: 'One lap' } as const;
export const ownInMoonPlane = (i: number, raan: number) => `In Simple mode your orbit lies in the Moon’s plane, the map’s ` +
  `(inclination ${i.toFixed(1)}°, node ${raan.toFixed(1)}° at the plan’s start).`;
export const OWN_FLAT_NOTE = 'Heights are above the surface; the low point’s direction and the craft’s place are angles in the plane.';

/* ---- Simple mode's steps (StepsPanel.svelte, state/steps.svelte.ts) ----------------------------------------------------------- */
export const STEPS = 'Steps';
export const STEPS_LEAD = 'Pick what the craft does next: the page works out the burn and puts it in after your last one.';
export const STEPS_HINT = 'Each step works on the orbit the craft is on after the plan’s last burn, and puts in ordinary burns: the ' +
  'Burns tab shows them, to drag or type, and Full mode shows them in 3D. A burn that speeds the craft up raises the far side of its ' +
  'orbit; one that slows it down lowers it; so a change of the high point is made at the low point, and of the low point at the ' +
  'high point. Undo takes out the last step’s burns.';
export const STEP_TITLES = {
  apo: 'Change the high point (apoapsis) to',
  peri: 'Change the low point (periapsis) to',
  round: 'Make the orbit round',
  'round-at': 'Move to a round orbit at',
  down: 'Come down through the air',
  turn: 'Turn into the Moon’s plane',
  'moon-go': 'Go to the Moon, passing above it at',
  'moon-stay': 'Stay at the Moon',
  home: 'Come home',
  'moon-round': 'Go round the Moon and home, passing above it at'
} as const;
export const STEP_ABOUT = {
  apo: 'One burn at the next low point.',
  peri: 'One burn at the next high point.',
  round: 'One burn, at the high point or the low point.',
  'round-at': 'Two burns: out or in to the height, then round there.',
  down: 'Slows the craft at its next high point so its low point is 50 km up, in the air: the plan ends as it comes down.',
  turn: 'A burn where the two planes cross, out of the map’s plane (normal): the one step that is not flat, and costly low down.',
  'moon-go': 'One burn at the cheapest time in the next two days, aimed so the craft flies past the Moon at that height.',
  'moon-stay': 'One burn as the craft passes closest, slowing it into a round orbit at that height.',
  home: 'One burn that leaves the Moon against its motion, so the craft falls back into the Earth’s air (a 50 km perigee).',
  'moon-round': 'One burn in the next two days (a free return): the craft swings behind the Moon and falls back into the Earth’s air with no other burn.'
} as const;
export const MOON_STEPS = 'The Moon';
export const STEP_BUSY = 'Working out the way to the Moon…';
export const ROUND_AT = { apo: 'at the high point', peri: 'at the low point' } as const;
export const STEP_ADD = 'Add';
export const STEP_UNDO = 'Undo';
export const STEP_UNDONE = 'Taken out: the plan is as it was before that step.';
export const STEP_HEIGHT = (title: string) => title + ', km';
const n0s = (x: number) => Math.round(x).toLocaleString('en-US');
/** a burn as a step says it: which way, how much, when */
export const burnSaid = (p: number, dv: number, when: string) => `${p >= 0 ? 'speed up' : 'slow down'} ${n0s(dv)} m/s at ${when}`;
export const turnSaid = (dv: number, when: string) => `a turn of ${n0s(dv)} m/s out of the plane (normal) at ${when}`;
export const stepAdded = (burns: readonly string[]) => burns.length === 1 ? `Added: ${burns[0]}.` : `Added ${burns.length} burns: ${burns.join(', then ')}.`;
/** the orbit after a step, about its body (named when it is not the Earth) */
export const nowSaid = (pe: number, ap: number, about = 'Earth') => {
  const of = about === 'Earth' ? '' : ' above ' + theBody(about);
  return !Number.isFinite(ap) ? `Now: low point ${n0s(pe)} km${of}, and no high point: the craft leaves.`
    : Math.abs(ap - pe) < 1 ? `Now: round at ${n0s(pe)} km${of}.` : `Now: low point ${n0s(pe)} km, high point ${n0s(ap)} km${of}.`;
};
/** the Moon reached on the way there: when the craft enters its sphere, and how high it passes (or that it hits it) */
export const moonSaid = (when: string, h: number) => h > 0 ? `It reaches the Moon’s sphere at ${when} and passes ${n0s(h)} km above the Moon.`
  : `It reaches the Moon’s sphere at ${when} and hits the Moon.`;
export const homeSaid = (when: string) => `It falls back to the Earth and comes down through its air at ${when}.`;
/** a free return, as it is flown: how high it passes behind the Moon and when, and when it is home */
export const freeSaid = (alt: number, pass: string, back: string) =>
  `It passes ${n0s(alt)} km above the far side of the Moon at ${pass} and comes home at ${back}, with no other burn.`;
/** no free return at the height asked, and the nearest height that has one */
export const freeNone = (alt: number, nearest: number | null | undefined) => nearest === null || nearest === undefined
  ? `No free return passes the Moon at ${n0s(alt)} km from this orbit in the next two days, and none was found at other heights.`
  : `No free return passes the Moon at ${n0s(alt)} km from this orbit in the next two days. The nearest height that has one is ${n0s(nearest)} km.`;
/** how far patched conics are off for one, measured by verify-mission.js (section 7) */
const FREE_OFF = 'Patched conics let one body pull at a time. With the Earth and the Moon pulling together, a craft planned to pass at ' +
  '1,000 to 10,000 km passes about 600 to 1,100 km lower, and one planned at 500 km or less hits the Moon: a real flight corrects its ' +
  'course on the way. ';
export const FREE_OFF_TRIP = FREE_OFF + 'Every body’s pull, below, flies it that way.';
export const FREE_OFF_STEP = FREE_OFF + 'Every body’s pull, under Trip in Full mode, flies it that way.';
export const MOON_MISSED = 'It does not reach the Moon’s sphere.';
/** the tank short of the plan's burns, said under a step's result: what the Craft tab can do about it */
export const stepsShort = (short: number) => `The tank is ${n0s(short)} m/s short of the plan’s burns. The Craft tab sets the craft’s ` +
  'mass and propellant: more propellant, or a lighter craft, gives it more. (A real craft leaves a low orbit for the Moon on a rocket ' +
  'stage of its own.)';
export const downSaid = (when: string) => `It comes down through the air at ${when}.`;
export const FLAT_NOW = 'Now: in the Moon’s plane, flat on the map.';
/** why a step is not offered now, or could not be taken */
export const stepWhy = (why: string, body: string): string => {
  switch (why) {
    case 'none': return 'No plan is flown yet.';
    case 'open': return `The orbit after your last burn leaves ${theBody(body)}: it has no high point to work from.`;
    case 'no-moon': return 'The Moon is not in the plan: its check mark is cleared.';
    case 'not-earth': return `The orbit after your last burn is about ${theBody(body)}, not the Earth.`;
    case 'flat': case 'in-plane': return 'The orbit after your last burn lies in the Moon’s plane already.';
    case 'no-air': return `${theBody(body).replace(/^t/, 'T')} has no air to come down through.`;
    case 'down-already': return 'The orbit after your last burn comes down through the air already.';
    case 'there': return 'The orbit is round at that height already.';
    case 'bad-height': return 'A height is 0 km or more.';
    case 'tilted': return 'The orbit after your last burn is tilted to the Moon’s plane: turn into it first.';
    case 'no-arrival': return 'The plan does not reach the Moon: go there first.';
    case 'in-orbit': return 'The craft goes round the Moon already.';
    case 'leaving': return 'The craft leaves the Moon after your last burn.';
    case 'not-moon': return 'Come home starts from an orbit round the Moon: stay there first.';
    case 'square': return 'This orbit’s plane is too far from the Moon’s motion to leave against it.';
    case 'no-return': return 'No way home was found from this orbit.';
    case 'no-orbit': case 'no-cell': case 'no-departure': case 'beyond': case 'failed': return 'The way to the Moon could not be worked out from this orbit.';
    default: return 'No such point lies on the plan after its last burn, before the plan ends.';
  }
};
export const tiltSaid = (deg: number) => `The orbit after your last burn is tilted ${deg.toFixed(1)}° to the Moon’s plane, the map’s, so it ` +
  'is drawn as seen from above that plane. Turn into the plane (below) to reach the Moon on the map.';
export const SUMMARY_LABEL = 'The plan at a glance';
export const SUMMARY_CRAFT_TITLE = 'Where the craft starts, and its mass and engine (the Craft tab)';
/** the craft a plan starts from, as the summary names it: an orbit of the reader's own, or the spacecraft's name */
export const SUMMARY_OWN = 'Your own orbit';
const n0w = (x: number) => Math.round(x).toLocaleString('en-US');
export const summaryDv = (spent: number, tank: number) => `${n0w(spent)} of ${n0w(tank)} m/s`;
export const summaryShort = (short: number) => `${n0w(short)} m/s short`;
export const summaryBurns = (n: number) => (n === 0 ? 'no burns yet' : n === 1 ? '1 burn' : `${n} burns`);
/** when the plan ends and how, in the end's own words (ENDS): "Ends at T+2 d 03:12:00: enters the atmosphere (120 km)" */
export const summaryEnd = (ends: string, when: string) => `Ends at ${when}: ${ends}`;
export const SUMMARY_NONE = 'No plan is flown yet.';
/** each tab's long explanation, folded under its one-sentence lead */
export const HOW = 'How it works';
export const ABOUT = 'About this page';

/** where the two pictures come from: both ship with the page, so drawing them asks nobody for anything */
export const IMAGERY = 'The Earth is NASA’s Blue Marble. The Moon is the LRO Wide Angle Camera’s global mosaic, 100 m a pixel ' +
  '(NASA/GSFC/Arizona State University), as NASA Moon Trek tiles it.';

/** the model, said once near the view: what the drawn path is and what it leaves out */
export const MODEL_NOTE = 'Patched conics, as Kerbal Space Program flies them: one body’s pull at a time, switched where the Moon’s ' +
  'sphere of influence begins. Burns are instantaneous. This page does not model the Earth’s bulge, drag above the ' +
  're-entry line, the Sun’s pull or sunlight pressure.';

/* ---- the craft ------------------------------------------------------------------------------------------------------------------ */
export const CRAFT = 'Craft';
export const SOURCES = { catalogue: 'Satellite', own: 'Your own', designed: 'Designed', lunar: 'Lunar orbiter', probe: 'Probe' } as const;
export const SOURCE_LABEL = 'Where the craft starts';
export const SEARCH_LABEL = 'Search the catalogue';
export const SEARCH_PLACEHOLDER = 'Name or NORAD number';
export const SEARCH_LOADING = 'Loading the catalogue…';
export const SEARCH_NONE = 'Nothing in the catalogue matches.';
export const SEARCH_FAILED = 'The catalogue could not be loaded. Reload the page to try again.';
/** a probe from JPL Horizons, through the page's own server (JPL asks that its APIs are not called from web pages) */
export const PROBES_ASKING = 'Asking the page’s own server…';
export const PROBES_ABSENT = 'Probes come from JPL Horizons, which the page asks through its own server: JPL asks that its interfaces are not called from web pages. That server is not running here, so there is no probe to start from.';
export const PROBES_NOTE = 'Each probe starts from its state about the Sun, from JPL Horizons, at the hour the plan starts in, and is flown among the planets.';
export const probeLoading = (name: string) => `Asking JPL Horizons for ${name}’s state…`;
export const probeFrom = (name: string, when: string) => `${name}: JPL Horizons’s state of ${when}, about the Sun. The plan is flown among the planets from there.`;
export const probeNone = (name: string) => `JPL Horizons has no state of ${name} at the hour this plan starts in: it is before its launch, or past its predicts.`;
export const PROBE_FAILED = {
  server: 'The page’s own server is not here, so JPL Horizons cannot be asked.',
  upstream: 'The page’s server could not reach JPL Horizons. Try again in a while.',
  busy: 'Asked too often: try again in a minute.'
} as const;
/** a probe's start, about the Sun, chosen with the Earth and Moon's sky */
export const PROBE_EARTH_MOON = 'A probe from JPL Horizons is flown among the planets: check the Sun under Bodies.';
/** a start about a body whose check mark is cleared */
export const notInPlan = (body: string) => `The craft starts about ${body}, which is not checked: check it under Bodies.`;
export const fromSgp4 = (epochIso: string, live: boolean, linked = false) =>
  `Starts where SGP4 puts it at the plan’s start, from ${linked ? 'the element set the link carries, the one the plan was made on'
    : live ? 'its current element set' : 'the element set shipped with the page'} ` +
  `(epoch ${epochIso}). From there on it flies two-body arcs, so its drawn orbit drifts from the console’s: the Earth’s bulge ` +
  'turns a low orbit’s plane by a few degrees a day.';
export const SGP4_REFUSED = 'SGP4 has no position for this spacecraft at the plan’s start: it has decayed by then, or its element set is too old.';

export const OWN_BODY = 'Around';
export const BODY_NAMES = { earth: 'the Earth', moon: 'the Moon' } as const;
export const BODY_SHORT = { earth: 'Earth', moon: 'Moon' } as const;
export const OWN_FIELDS = {
  hp: { label: 'Periapsis height', unit: 'km' },
  ha: { label: 'Apoapsis height', unit: 'km' },
  i: { label: 'Inclination', unit: '°' },
  raan: { label: 'Ascending node (RAAN)', unit: '°' },
  argp: { label: 'Argument of periapsis', unit: '°' },
  nu: { label: 'Where on the orbit (true anomaly)', unit: '°' }
} as const;
export const OWN_NOTE = 'Heights are above the surface. Angles are referred to the Earth’s mean equator and equinox of the date, for the ' +
  'Moon too, as the console’s globe draws them.';
export const OWN_BAD = 'The periapsis has to be above the surface, and the apoapsis no lower than the periapsis.';

export const DESIGNED_NONE = 'No orbit designed in the console’s planner is stored in this browser. Plan one there and it is listed here.';
export const DESIGNED_NOTE = 'Read from the console’s planner in this browser, never changed. The planner’s mean elements are flown by SGP4 ' +
  'to the plan’s start, then by two-body arcs.';
/** a designed orbit a link carries: from the browser the link was made in, not this one's planner */
export const DESIGNED_LINKED = 'From the link: an orbit designed in the console’s planner where the link was made, as its element set. ' +
  'Its mean elements are flown by SGP4 to the plan’s start, then by two-body arcs.';
export const LUNAR_LOADING = 'Loading the lunar orbiters…';
export const LUNAR_FAILED = 'The lunar orbiters could not be loaded. Reload the page to try again.';
export const lunarAge = (hours: number, beyond: boolean) => beyond
  ? `The plan’s start is outside the element sets baked from JPL Horizons; the nearest is ${Math.abs(hours).toFixed(0)} h away, so its place is a guess.`
  : `From the daily element set baked from JPL Horizons nearest the plan’s start (${Math.abs(hours).toFixed(1)} h away).`;

/* ---- mass and engine ---------------------------------------------------------------------------------------------------------- */
export const MASS = 'Mass and engine';
export const PRESET_LABEL = 'Craft';
export const PRESET_NAMES = {
  cubesat: '3U CubeSat, cold gas',
  smallsat: 'Small satellite, hydrazine',
  probe: 'Lunar probe, bipropellant',
  apollo: 'Apollo-like service module',
  electric: 'Small satellite, electric (Hall thruster)',
  known: 'Its own, as GCAT has it',
  custom: 'Your own figures'
} as const;
export const ELECTRIC_NOTE = 'An electric thruster pushes for weeks, not minutes: an instantaneous burn is a poor picture of it, and the burn ' +
  'times show how poor.';
export const MASS_FIELDS = {
  dry: { label: 'Dry mass', unit: 'kg' },
  fuel: { label: 'Propellant', unit: 'kg' },
  isp: { label: 'Specific impulse', unit: 's' },
  thrust: { label: 'Thrust', unit: 'N' }
} as const;
export const MASS_NOTE = 'A spacecraft’s mass and engine are not published with its element set. Where GCAT has them, picking the craft ' +
  'fills them in; otherwise pick a craft like it, or type your own.';

/* what GCAT (src/lib/mission/known.ts) says of the craft picked */
const kg = (x: number) => `${Math.round(x).toLocaleString('en-US')} kg`;
const est = (unsure: boolean) => (unsure ? ' (GCAT’s estimate, good to about 20 %)' : '');
export const KNOWN_LOADING = 'Looking it up in GCAT…';
export const KNOWN_FAILED = 'The table of known masses could not be loaded: the mass and engine shown are kept.';
export const knownNone = (name: string) => `GCAT has no mass for ${name}: the mass and engine shown are kept.`;
export const knownMass = (satnum: string, name: string, dry: number, fuel: number | null, massUnsure: boolean, dryUnsure: boolean) =>
  fuel === null
    ? `GCAT knows ${satnum} as ${name}: ${kg(dry)} at launch${est(massUnsure)}, with no dry mass given, so all of it is taken as dry and no propellant is counted.`
    : fuel === 0
      ? `GCAT knows ${satnum} as ${name}: ${kg(dry)}${est(dryUnsure)}, dry and at launch alike, so no propellant is counted.`
      : `GCAT knows ${satnum} as ${name}: ${kg(dry + fuel)} at launch${est(massUnsure)}, ${kg(dry)} dry${est(dryUnsure)}, so ${kg(fuel)} of propellant then. What is left now is not known.`;
const times = (count: number) => (count > 1 ? ` (${count} of them)` : '');
const newtons = (x: number) => `${x.toLocaleString('en-US', { maximumFractionDigits: 3 })} N`;
export const knownEngine = (motor: string | null, e: { how: 'name' | 'family'; as: string; isp: number | null; thrust: number | null; count: number; unsure: boolean } | null,
  kept: { isp: number; thrust: number }) => {
  const last = `the last one chosen or typed (${kept.isp} s, ${newtons(kept.thrust)})`;
  if (motor === null) return `GCAT names no engine for it, so the engine shown is ${last}.`;
  if (!e) return `GCAT names its engine “${motor}”, which its engine table gives no figures for, so the engine shown is ${last}.`;
  const figures = [e.isp !== null ? `${e.isp} s` : null, e.thrust !== null ? newtons(e.thrust) : null].filter(Boolean).join(' and ');
  const missing = [e.isp === null ? `no specific impulse (${kept.isp} s, the last chosen or typed, is used)` : null,
    e.thrust === null ? `no thrust (${newtons(kept.thrust)}, the last chosen or typed, is used)` : null].filter(Boolean);
  return (e.how === 'name'
    ? `Its engine, “${motor}”${times(e.count)}, is ${figures} in GCAT’s engine table`
    : `GCAT names its engine “${motor}”${times(e.count)}; its engine table has the ${e.as} family, ${figures}, which stands for it`)
    + (missing.length ? `, and gives ${missing.join(' and ')}` : '')
    + (e.unsure ? '. GCAT is not sure that is its engine.' : '.');
};
/** where the masses and engines come from, as GCAT asks to be cited (beside IMAGERY) */
export const GCAT_CREDIT = 'Masses and engines: GCAT (J. McDowell, planet4589.org/space/gcat), CC-BY 4.0.';
export const dvAvailableSay = (dv: number) => `${Math.round(dv).toLocaleString('en-US')} m/s`;
export const DV_AVAILABLE = 'Δv in the tank';
export const WET = 'Mass at the start';

/* ---- the orbit readout ------------------------------------------------------------------------------------------------------ */
export const ORBIT = 'Orbit';
export const READ = {
  around: 'Around',
  pe: 'Periapsis',
  ap: 'Apoapsis',
  inc: 'Inclination',
  incMoon: 'Inclination to the lunar equator',
  period: 'Period',
  speed: 'Speed now',
  escape: 'escape',
  ends: 'Ends'
} as const;
/** a body as a sentence names it: the Earth, the Moon and the Sun with the article, any other by its name alone */
export const theBody = (name: string): string => (name === 'Earth' || name === 'Moon' || name === 'Sun' ? 'the ' + name : name);
type Said = Pick<MissionBody<string>, 'name' | 'R' | 'floor'>;
/** How an arc ends, said of the body it is about (`from`) and, for an entry into a sphere, the body entered (`to`): the end of a
 *  plan as its last arc gives it. */
export function ENDS(end: EndKind, from: Said, to?: Said | null): string {
  switch (end) {
    case 'horizon': return 'flown to the end of the plan';
    case 'reentry': {
      /* a giant's floor is its 1-bar level, its radius itself: no height to give */
      const h = Math.round(from.floor - from.R);
      return h > 0 ? `enters the atmosphere (${h} km)` : 'enters the atmosphere';
    }
    case 'ephemeris': return 'flown as far as the planets’ ephemeris goes';
    case 'impact': return `hits ${theBody(from.name)}`;
    case 'escape': return `leaves ${theBody(from.name)}’s sphere of influence` + (from.name === 'Sun' ? '' : '; the Sun is not modelled');
    case 'limit': return 'the planner stops after 12 arcs';
    case 'soi-in': return to ? `enters ${theBody(to.name)}’s sphere of influence` : 'enters a sphere of influence';
    case 'soi-out': return `leaves ${theBody(from.name)}’s sphere of influence`;
    case 'node': return 'a manoeuvre';
  }
}

/* ---- manoeuvre nodes -------------------------------------------------------------------------------------------------------- */
export const NODES = 'Manoeuvre nodes';
export const NODES_HINT = 'Click the orbit to put a node there, then drag its handles out: the further you pull, the faster the burn ' +
  'grows. Shift, or Fine, gives a tenth of the rate. A node dragged slides along its orbit. Every figure can be typed instead.';
export const NODES_LEAD = 'Click the orbit to put a node there, then pull its handles out to shape the burn.';
export const LEGEND = [
  { axis: 'p', text: 'prograde ● and retrograde ○' },
  { axis: 'n', text: 'normal ● and anti-normal ○' },
  { axis: 'r', text: 'radial out ● and in ○' }
] as const;
export const ADD_NODE = 'Add a node';
export const ADD_NODE_TITLE = 'A node at the instant on screen, with no burn yet';
export const FINE = 'Fine';
export const FINE_TITLE = 'Every handle at a tenth of its rate';
export const CLEAR_NODES = 'Delete all nodes';
export const NODES_NONE = 'No nodes yet: the path drawn is the orbit the craft is on.';
export const nodeName = (k: number) => `Node ${k}`;
export const nodeLabel = (k: number, dv: number) => `${nodeName(k)} · ${Math.round(dv).toLocaleString('en-US')} m/s`;
export const DV_FIELDS = {
  p: { label: 'Prograde', unit: 'm/s', title: 'Along the velocity; negative is retrograde' },
  n: { label: 'Normal', unit: 'm/s', title: 'Along the orbit’s angular momentum; negative is anti-normal' },
  r: { label: 'Radial out', unit: 'm/s', title: 'Away from the body, square to the velocity; negative is radial in' }
} as const;
export const NODE_TIME = 'At, UTC';
export const NODE_TIME_BAD = 'A time is written as 2026-10-28 14:05:00, in UTC.';
export const tPlus = (s: string) => `T+${s}`;
export const SHIFT = { minus: '−1 min', plus: '+1 min', minusOrbit: '−1 orbit', plusOrbit: '+1 orbit' } as const;
export const GO_TO_BURN = 'Go to the burn';
export const GO_TO_BURN_TITLE = 'Put the instant on screen where the burn starts';
export const DELETE_NODE = 'Delete this node';
export const BURN = {
  dv: 'Δv', time: 'Burn time', fuel: 'Propellant', mass: 'Mass after', left: 'Δv left', after: 'Orbit after the burn'
} as const;
export const burnTime = (s: number) => !Number.isFinite(s) ? 'never: the engine gives no thrust'
  : `${s < 100 ? s.toFixed(1) : Math.round(s).toLocaleString('en-US')} s, from ${s / 2 < 100 ? (s / 2).toFixed(1) : Math.round(s / 2).toLocaleString('en-US')} s before the node`;
export const fuelSay = (used: number, left: number) => `${Math.round(used).toLocaleString('en-US')} kg used, ${Math.round(left).toLocaleString('en-US')} kg left`;
export const short = (dv: number) => `The tank cannot give this burn: it is ${Math.round(dv).toLocaleString('en-US')} m/s short. ` +
  'The path drawn after it is the whole burn’s.';
export const LONG_BURN = 'This burn lasts more than a tenth of an orbit. A burn that long bends the path while it burns, which an ' +
  'instantaneous impulse leaves out.';
export const NOT_REACHED = {
  before: 'This node is before the plan starts, so it is not flown.',
  after: (why: string) => `The plan ends before this node (${why}), so it is not flown.`
};
export const total = (dv: number, tank: number) => `All burns: ${Math.round(dv).toLocaleString('en-US')} m/s, of ` +
  `${Math.round(tank).toLocaleString('en-US')} m/s in the tank.`;
export const AFTER_READ = { pe: 'Pe', ap: 'Ap', inc: 'Inclination', incMoon: 'Inclination to the lunar equator', period: 'Period' } as const;

/* ---- quick nodes ------------------------------------------------------------------------------------------------------------ */
export const QUICK = 'Quick nodes';
export const QUICK_NOTE = 'Each goes after the plan’s last node, on the first arc that reaches its point, about the Moon too.';
export const QUICK_KINDS = {
  'circularize-apo': 'Circularize at Ap',
  'circularize-peri': 'Circularize at Pe',
  'apo-to': 'At Pe, set Ap to',
  'peri-to': 'At Ap, set Pe to',
  equator: 'Match the equator',
  'moon-plane': 'Match the Moon’s orbit plane'
} as const;
export const QUICK_TITLES = {
  equator: 'At the next crossing of the equator of the body the orbit is about: the Earth’s, or the Moon’s',
  'moon-plane': 'At the next crossing of the plane of the Moon’s orbit, about the Earth'
} as const;
export const QUICK_REFUSED = {
  'none-ahead': 'No such point lies on the plan after its last node.',
  'in-plane': 'The orbit is in that plane already.',
  'bad-height': 'A height is 0 km or more.'
} as const;

/* ---- the orbit you want (mode B) -------------------------------------------------------------------------------------------- */
export const WANTED = 'The orbit you want';
export const WANTED_HINT = 'Drag the dashed orbit into the one you want, or type it: the page works out the burns that get there from ' +
  'the orbit the craft is on after the plan’s last node. Pe moves anywhere in the orbit’s plane (its distance is the height, its ' +
  'direction the line of the apsides), Ap along that line; the ring on the equator turns the node, the square tilts the orbit. ' +
  'Shift snaps heights to 10 km and angles to 1°.';
export const WANTED_LEAD = 'Drag the dashed orbit into the one you want, or type it, and the page finds the burns that get there.';
export const WANTED_SHOW = 'Drag the orbit you want';
export const WANTED_HIDE = 'Hide it';
export const WANTED_FROM_HERE = 'Start from the craft’s orbit';
export const WANTED_FIELDS = {
  hp: { label: 'Pe height', unit: 'km' },
  ha: { label: 'Ap height', unit: 'km' },
  i: { label: 'Inclination', unit: '°' },
  raan: { label: 'Ascending node', unit: '°' },
  argp: { label: 'Argument of periapsis', unit: '°' }
} as const;
export const WANTED_I_MOON = 'Inclination to the lunar equator';
export const WANTED_FRAME = {
  earth: 'Heights are above the surface; angles are to the Earth’s mean equator of the date.',
  moon: 'Heights are above the surface; angles are to the lunar equator, the node counted from where it crosses the Earth’s.'
} as const;
/** the inclination's words about a body other than the Earth, and what its heights and angles are counted from */
export const wantedI = (body: string) => body === 'moon' ? WANTED_I_MOON : 'Inclination to its equator';
type Named = { name: string; R: number; floor: number; floorKind: 'atmosphere' | 'surface' };
export const wantedFrame = (body: string, B: Named | undefined) => body === 'earth' || body === 'moon' ? WANTED_FRAME[body]
  : !B ? 'Heights are above the body; angles are to its own equator.'
  : `Heights are above ${B.floorKind === 'atmosphere' && B.floor === B.R ? 'the level where its air is at 1 bar' : 'the surface'}; angles are to ${B.name}’s equator, the node counted from ` +
    'where it crosses the Earth’s equator of J2000.';
export const PRESETS_LABEL = 'Presets';
const WANTED_PRESETS: Record<Exclude<PresetId, 'low-polar' | 'low-equatorial'>, string> = {
  geo: 'Geostationary', gto: 'Geostationary transfer', molniya: 'Molniya', sso: 'Sun-synchronous', deorbit: 'Bring it down',
  graveyard: 'Graveyard', 'lunar-polar': '100 km polar', 'lunar-equatorial': '100 km equatorial'
} as const;
const WANTED_PRESET_TITLES: Record<Exclude<PresetId, 'low-polar' | 'low-equatorial'>, string> = {
  geo: '35,786 km over the equator: a day a revolution',
  gto: 'The craft’s own periapsis and plane, the apoapsis lifted to geostationary height: one burn',
  molniya: '540 × 39,900 km at 63.4°, the apoapsis over the north',
  sso: 'A circle at the craft’s mean height, at the inclination whose node keeps pace with the Sun',
  deorbit: 'The periapsis lowered to 50 km, under the re-entry line: a de-orbit',
  graveyard: '300 km above geostationary, where spent satellites are parked',
  'lunar-polar': 'A 100 km circle over the Moon’s poles',
  'lunar-equatorial': 'A 100 km circle over the Moon’s equator'
} as const;
/** a preset's name and title about a body: low orbits by their height there, and how far down into its air a craft is brought */
export const presetName = (p: PresetId, B: MissionBody<string>): string => p === 'low-polar' ? `${n0s(lowHeight(B))} km polar`
  : p === 'low-equatorial' ? `${n0s(lowHeight(B))} km equatorial` : WANTED_PRESETS[p];
export const presetTitle = (p: PresetId, B: MissionBody<string>): string => {
  if (p === 'low-polar') return `A ${n0s(lowHeight(B))} km circle over ${B.name}’s poles`;
  if (p === 'low-equatorial') return `A ${n0s(lowHeight(B))} km circle over ${B.name}’s equator, going round the way it turns`;
  if (p !== 'deorbit' || B.id === 'earth') return WANTED_PRESET_TITLES[p];
  const h = downTo(B);
  return h < 0 ? `The periapsis lowered ${-h} km under the level heights are counted from, into ${B.name}’s air: the plan ends as the craft comes down`
    : `The periapsis lowered to ${n0s(h)} km, into ${B.name}’s air: the plan ends as the craft comes down`;
};
export const SSO_NONE = 'No orbit that high can be sun-synchronous.';
export const METHODS = {
  'one-burn': 'One burn',
  hohmann: 'Hohmann',
  bielliptic: 'Bi-elliptic',
  'plane-merged': 'Hohmann, the plane change shared between its two burns',
  'bielliptic-plane': 'Bi-elliptic, the plane turned at its far apoapsis',
  lambert: 'Two burns, by Lambert’s problem'
} as const;
/** a transfer named by what it does: one that comes down to one burn is one burn, whatever the solver reached it as */
export const methodName = (m: keyof typeof METHODS, burns: number) => burns <= 1 ? METHODS['one-burn'] : METHODS[m];
export const transferSay = (dv: number, burns: number, dur: string) =>
  `${Math.round(dv).toLocaleString('en-US')} m/s in ${burns === 1 ? 'one burn' : burns + ' burns'}` + (burns > 1 ? `, over ${dur}` : '');
export const burnSay = (k: number, when: string, dv: number) => `Burn ${k} · ${when} · ${Math.round(dv).toLocaleString('en-US')} m/s`;
export const ARRIVED = 'After the plan’s last node the craft is on this orbit already.';
export const NO_TRANSFER = 'No transfer the page knows reaches it from the orbit the craft is on.';
export const unfitSay = (n: number, body = 'earth') => `${n === 1 ? 'One more would' : n + ' more would'}, but a burn falls past the end of the arc it leaves from ` +
  `(a re-entry, ${body === 'earth' || body === 'moon' ? 'the Moon’s sphere' : 'the edge of a sphere'}, or the end of the plan).`;
export const OTHER_BODY = 'An orbit transfer is about one body, and after the plan’s last node the craft is about the other: a trip ' +
  'between the Earth and the Moon is not one.';
/** the same, when one of the two is neither the Earth nor the Moon; a body not in the sky has no name here */
export const otherBody = (want: string | undefined, now: string) => (want === 'Earth' || want === 'Moon') && (now === 'Earth' || now === 'Moon') ? OTHER_BODY
  : `An orbit transfer is about one body. ${want ? `The orbit you want is about ${theBody(want)}` : 'The orbit you want is about a body that is not in the plan'}, and after the plan’s ` +
    `last node the craft goes round ${theBody(now)}.`;
/** after the plan's last node the craft can go round the Sun or an asteroid, whose equator the planner does not know */
export const WANTED_NOT_HERE = (name: string) => `The orbit you want is about a planet or a moon, and after the plan’s last node the ` +
  `craft goes round ${theBody(name)}.`;
export const USE = 'Use these burns';
export const USE_TITLE = 'Put these burns into the plan as manoeuvre nodes, to fly as they are or to tune with their handles';
export const ALTERNATIVES = 'Other ways there';
export const flownReached = (body: string) => body === 'earth' || body === 'moon' ? FLOWN.reached
  : 'Flown with the whole plan (every sphere on the way, the atmosphere), these burns end on that orbit.';
export const FLOWN = {
  reached: 'Flown with the whole plan (the Moon’s sphere, the atmosphere), these burns end on that orbit.',
  reentry: 'The orbit dips under the re-entry line, so the craft then comes down, as a de-orbit does.',
  not: (why: string) => `Flown with the whole plan, these burns do not end on that orbit: ${why}.`,
  missed: 'it ends near it, not on it'
} as const;
export const tankSay = (need: number, have: number) => have + 0.5 >= need
  ? `The tank holds ${Math.round(have).toLocaleString('en-US')} m/s after the plan’s burns.`
  : `The tank holds ${Math.round(have).toLocaleString('en-US')} m/s after the plan’s burns: ${Math.round(need - have).toLocaleString('en-US')} m/s short.`;
export const TARGET_LABELS = {
  pe: (h: number) => `Pe ${Math.round(h).toLocaleString('en-US')} km`,
  ap: (h: number) => `Ap ${Math.round(h).toLocaleString('en-US')} km`,
  an: (deg: number) => `AN ${deg.toFixed(1)}°`,
  tilt: (deg: number) => `i ${deg.toFixed(1)}°`
} as const;

/* ---- a trip to another body (the porkchop, the departure, the aiming, the insertion, the visits) ---------------------------------- */
export const TRIP = 'A trip to another body';
export const TRIP_HINT = 'Pick a body and find the windows: each cell of the porkchop is a departure date and a time of flight, ' +
  'shaded by what it costs, the cheapest strongest. Choose one, put its departure into the plan, aim it at the periapsis you want there, ' +
  'and insert into orbit at it: each is a manoeuvre node like any other, to drag or type.';
export const TRIP_LEAD = 'Find the windows to the Moon or a planet, put a departure in, then aim it and insert into orbit.';
export const TRIP_TO = 'Go to';
export const TRIP_FIELDS = {
  alt: { label: 'Periapsis there', unit: 'km' },
  incl: { label: 'Inclination to its equator', unit: '°', blank: 'any' },
  apo: { label: 'Insert with apoapsis', unit: 'km', blank: 'a circle' }
} as const;
export const TRIP_PLANETS = 'Check the Sun under Bodies, above the view, to go to a planet as well.';
export const TRIP_FIND = 'Find the windows';
export const TRIP_FINDING = 'Working out the windows…';
export const TRIP_COLOUR = { label: 'Shade by', c3: 'C3', total: 'Departure + capture' } as const;
export const TRIP_AXES = { dep: 'Departure date', tof: 'Time of flight' } as const;
/** the porkchop's scale's two ends: the cheapest cell, and the cap past which every cell is shaded as faintly */
export const TRIP_SCALE = { cheap: (v: string) => `${v} cheapest`, dear: (v: string) => `${v} and more` } as const;
export const TRIP_CHOP_LABEL = 'Porkchop plot: departure date across, time of flight up, shaded by cost. Arrow keys move the chosen cell.';
export const TRIP_WINDOWS = 'The cheapest windows';
export const TRIP_COLS = { dep: 'Departs', tof: 'Flight', c3: 'C3', real: 'From this orbit', total: 'With capture' } as const;
/** the windows to a planet are listed by the burn from the craft's own orbit, which turns its plane where the way out leaves it */
export const TRIP_WINDOWS_NOTE = 'Listed by the burn from the craft’s own orbit, which turns its plane too where the way out leaves it; the shading is from an orbit in the way out’s plane.';
export const TRIP_CELL = 'Chosen';
/** a cell's figures: when it leaves and arrives, and what it costs (C3 between planets, the burns, the excess speed at arrival) */
export const tripCell = (o: { dep: string; tof: string; arrive: string; c3: string | null; dv1: string; vinf: string; capture: string; total: string }): string =>
  `Departs ${o.dep}, ${o.tof} of flight, arrives ${o.arrive}\n` + (o.c3 ? `C3 ${o.c3} km²/s², ` : '') +
  `departure ${o.dv1} m/s\narrival v∞ ${o.vinf} km/s, capture ${o.capture} m/s, total ${o.total} m/s`;
/** the departure put into the plan: its burn and when */
export const tripDeparted = (dv: string, when: string) => `Departure: ${dv} m/s at ${when}.`;
export const TRIP_USE = 'Put in the departure';
export const TRIP_USE_TITLE = 'Add the departure burn for the chosen cell as a node (in place of the trip’s last), and fly the plan far enough to arrive';
/** what the departure put in costs, and why it costs more than an orbit in the right plane would */
export const tripPlane = (deg: string, normal: string) => `The way out is ${deg}° out of the parking orbit’s plane: ${normal} m/s of the burn ` +
  'turns it. From an orbit in that plane the burn is along the orbit, and cheaper.';
/** the orbit that would hold the way out: the parking orbit's own inclination, with its ascending node moved; or, when no node will
 *  do, the least inclination that can (the way out's declination) */
export const tripHold = (i: string, node: string | null) => node !== null
  ? `An orbit at ${i}° with its ascending node at ${node}° holds it (your own orbit, in the craft panel).`
  : `No orbit at this inclination holds it: one inclined at least ${i}° can (your own orbit, in the craft panel).`;
export const tripOff = (deg: string) => `No point of the parking orbit leaves along the way out: the burn is along the orbit where it comes ` +
  `nearest, ${deg}° off it, and aiming takes up what it can.`;
export const tripAim = (name: string) => `Aim at ${name}`;
export const TRIP_AIM_TITLE = 'Work the departure burn so the craft passes the body at the periapsis (and inclination) asked';
export const TRIP_AIMING = 'Aiming…';
export const TRIP_AIMED = {
  ok: (alt: string, flights: number) => `Aimed: periapsis ${alt} km (${flights} ${flights === 1 ? 'flight' : 'flights'} of the plan).`,
  short: (flights: number) => `Not reached after ${flights} flights of the plan: the departure is as near as it came.`,
  reach: (lo: string, hi: string) => `This approach cannot give that inclination: only ${lo}° to ${hi}° to the equator.`
} as const;
export const TRIP_INSERT = 'Insert into orbit';
export const TRIP_INSERT_TITLE = 'Add the burn at the periapsis that captures the craft there (in place of the trip’s last)';
export const TRIP_REFUSALS = {
  'no-orbit': 'The plan has no closed orbit after its last node to leave from.',
  'no-cell': 'Find the windows and choose a cell first.',
  'no-departure': 'No departure from this orbit reaches that cell; put one in first.',
  'no-arrival': 'The plan does not reach the body yet: aim the departure at it first.',
  beyond: 'The planets’ ephemeris ends in 2100, before a transfer there could arrive.',
  failed: 'That could not be worked out; try again.'
} as const;
/* the free return, under a trip to the Moon */
export const FREE = 'Round the Moon and home';
export const FREE_LEAD = 'A free return: one burn that takes the craft behind the Moon, at the periapsis above, and back to the Earth with no other.';
export const FREE_FIELD = { label: 'Perigee at home', unit: 'km' } as const;
export const FREE_RUN = 'Put in a free return';
export const FREE_RUN_TITLE = 'Find the cheapest burn of the next two days that goes round the Moon at that height and comes home (in place of the trip’s last)';
export const FREE_RUNNING = 'Working out the way round…';
export const FREE_REFUSALS = {
  'bad-height': 'A free return needs a height above the Moon, and a perigee of 0 km or more.',
  'not-earth': 'A free return starts from an orbit about the Earth.',
  open: 'The orbit after the plan’s last burn leaves the Earth: a free return starts from a closed one.'
} as const;
export const VISITS = 'Each visit';
/** a visit's readout: where the craft passes, how fast it comes and goes, how far its course is turned, and the orbit after */
export const VISIT = {
  pass: (name: string, when: string, alt: string) => `${name}, ${when}: periapsis ${alt} km`,
  impact: (name: string, when: string) => `${name}, ${when}: hits it`,
  speeds: (vin: string, vout: string | null) => vout ? `v∞ ${vin} km/s in, ${vout} out` : `v∞ ${vin} km/s in; captured`,
  captured: 'captured from the start',
  turn: (deg: string) => `course turned ${deg}°`,
  after: (about: string, pe: string, ap: string) => `then about ${about}: ${pe} × ${ap}`
} as const;

/* ---- time ------------------------------------------------------------------------------------------------------------------ */
export const TIME = 'Time';
export const PLAY = 'Play';
export const PAUSE = 'Pause';
export const WARP = 'Time warp';
export const NOW = 'Now';
export const NOW_TITLE = 'Start the plan at the present moment';
export const SCRUB = 'Time in the plan';
export const START = 'Plan starts';
/** how far past its start the plan is flown: days for a trip about the Earth, years for one to the planets */
export const HORIZON = 'Plan for';
export const HORIZONS = [
  { days: 1, label: '1 day' }, { days: 3, label: '3 days' }, { days: 10, label: '10 days' }, { days: 30, label: '30 days' },
  { days: 100, label: '100 days' }, { days: 365.25, label: '1 year' }, { days: 1095.75, label: '3 years' }, { days: 3652.5, label: '10 years' }
] as const;

/* ---- the check with every body's pull (fullpull.ts) ------------------------------------------------------------------------------ */
export const FULL = 'Every body’s pull';
export const FULL_HINT = 'Patched conics, Kerbal Space Program’s model, let one body pull at a time. This flies the plan again with every body pulling at once, each as a point mass, integrated step by step (Dormand–Prince 5(4) at 10⁻¹²). Each burn is given at its instant, along the orbit the craft is on then.';
export const FULL_LEAD = 'Fly the plan again with every body pulling at once, to see what patched conics leave out.';
export const FULL_RUN = 'Fly it with every body’s pull';
export const FULL_RUNNING = 'Integrating…';
export const FULL_STALE = 'The plan has changed since: fly it again.';
export const FULL_FAILED = 'The integration did not finish: the plan may pass too near a body’s centre.';
/** the bodies pulling: the Earth and its Moon in their own sky; among the planets, all of them */
export const fullBodies = (n: number, solar: boolean) => solar
  ? `Pulled by ${n} bodies at once: the Sun, the planets, the Moon and the moons, as JPL’s ephemerides put them.`
  : 'Pulled by the Earth and the Moon at once, as in the Earth and Moon’s own sky: the Sun is left out there, as it is from the plan.';
/** a visit of the plan, as patched conics planned it and as it is flown with every body's pull */
export const FULL_VISIT = {
  planned: (name: string, when: string, alt: string) => `${name}, ${when}: ${alt} km planned.`,
  pass: (alt: string, d: string, when: string) => `With every body’s pull, ${alt} km (${d}), ${when}.`,
  impact: (name: string, when: string) => `With every body’s pull it hits ${name}, ${when}.`,
  outside: (d: string, when: string) => `With every body’s pull it passes ${d} km from its centre, ${when}: outside its sphere, a miss.`,
  none: 'With every body’s pull it does not come near.'
} as const;
/** how far off the planned instant: sooner or later, or the same to a second */
export const fullWhen = (s: number, span: string) => Math.abs(s) < 1 ? 'at the same instant' : `${span} ${s < 0 ? 'sooner' : 'later'}`;
export const FULL_END = {
  horizon: (when: string) => `It is flown to the plan’s horizon, ${when}`,
  ephemeris: (when: string) => `It is flown to the end of the planets’ ephemeris, ${when}`,
  limit: (when: string) => `It is flown as far as ${when}, the integration’s budget for the page`,
  impact: (name: string, when: string) => `It hits ${name}, ${when}`,
  reentry: (name: string, when: string) => `It comes down into ${name}’s atmosphere, ${when}`,
  escape: (when: string) => `It leaves the Earth’s sphere, ${when}, where the Sun this sky leaves out would take over`
} as const;
export const fullMiss = (km: string) => `, ${km} km from where patched conics put it then.`;
/** the speed the craft keeps beyond a body's pull as it leaves its sphere: patched conics keep its speed at the sphere's edge, as if
 *  the body stopped pulling there; with every body's pull the potential of the edge, 2μ/r_soi, is still to climb */
export const fullLeaving = (body: string, when: string, flown: string, planned: string, ms: string, less: boolean) =>
  `Leaving ${body}’s sphere, ${when}: the speed it keeps beyond ${body}’s pull is ${flown} km/s with every body’s pull; patched conics keep ${planned} km/s, its speed at the sphere’s edge, ${ms} m/s ${less ? 'more, as if ' + body + ' stopped pulling there' : 'less'}.`;
export const FULL_NOTE = 'A real mission is planned again in a model like this one, and corrected on the way; patched conics give its first draft.';

/* ---- the view ------------------------------------------------------------------------------------------------------------------ */
export const FOCUS = 'Look at';
export const FOCUS_NAMES = { earth: 'Earth', moon: 'Moon', craft: 'Craft' } as const;
/** which bodies the plan is flown among: the Earth and its Moon, or the Sun's planets too (JPL's DE440, fetched when first asked for) */
export const SKY = 'Bodies';
/** the check marks: which bodies the plan is flown among */
export const BODIES_DIALOG = 'Bodies the plan is flown among';
export const BODIES_SAY = { earthMoon: 'Earth and Moon', earth: 'Earth alone', solar: 'Solar system' } as const;
export const BODIES_EARTH = 'the craft’s home: always in';
export const BODIES_SUN = 'Sun and planets';
export const BODIES_SUN_NOTE = 'JPL DE440, fetched when first checked';
export const PLANETS_LOADING = 'Fetching the planets (JPL DE440)…';
export const PLANETS_FAILED = 'The planets could not be fetched. Clear the Sun under Bodies, or reload the page to try again.';
export const PLANETS_OUTSIDE = 'The planets’ ephemeris runs from 2000 to 2100: start the plan inside it, or clear the Sun under Bodies.';
/** the Lagrange points of a pair of the sky (LagrangePanel.svelte, src/lib/mission/lpoints.ts), and the view turning with the pair */
export const LP = 'Lagrange points';
export const LP_HINT = 'In the frame turning with a pair of bodies, five points where the two pulls and the frame’s own turning cancel: ' +
  'the circular restricted three-body problem’s, set at the pair’s separation now. A real orbit is not a circle, so they move in and out ' +
  'with it, and a real pair is not alone: the Sun spoils the Moon’s L4 and L5.';
export const LP_LEAD = 'Five points where a pair’s two pulls and its turning cancel, for any body and one that goes round it.';
export const LP_PAIR = 'Pair';
export const pairName = (a: string, b: string): string => `${a}–${b}`;
export const LP_SHOW = 'Show them in the view';
export const LP_TURN = 'Turn the view with the pair';
export const LP_TURN_NOTE = 'The frame the points stand still in. The plan is drawn as that frame sees it, each point where the craft is then; ' +
  'nodes and the orbit wanted are edited with the view still.';
export const LP_NONE = 'No pair to show: check the Moon, or the Sun, under Bodies.';
export const lpTable = (pair: string): string => `The five points of the ${pair} pair at the clock’s instant`;
export const LP_HEAD = { point: 'Point', from: (name: string): string => 'From ' + theBody(name), holds: 'Holds a craft?' } as const;
export const LP_HOLDS = {
  saddle: (t: string): string => `no: a saddle, e-folds in ${t}`,
  stable: 'yes, for the pair alone',
  unstable: (t: string): string => `no: past Routh’s limit, e-folds in ${t}`
} as const;
/** a growth time: minutes, hours, days or years */
export function lpTime(s: number): string {
  if (s < 2 * 3600) return `${Math.round(s / 60)} min`;
  if (s < 86400) return `${(s / 3600).toFixed(1)} h`;
  const d = s / 86400;
  if (d < 1000) return `${d < 10 ? d.toFixed(2) : d < 100 ? d.toFixed(1) : d.toFixed(0)} d`;
  return `${(d / 365.25).toFixed(1)} yr`;
}
export const lpMu = (mu: string, sep: string, bary: string, primary: string, inside: boolean): string =>
  `μ = ${mu}; ${sep} apart now; the barycentre ${bary} from ${theBody(primary)}’s centre${inside ? ', inside it' : ''}.`;
export const lpRange = (near: string, far: string): string => `On the pair’s orbit now the separation runs from ${near} to ${far}, and the points with it.`;
export const lpRouth = (mu: string, held: boolean): string =>
  `L4 and L5 hold a craft while μ is under Routh’s limit, 0.0385: ${held ? 'here it is' : 'here it is not, at'} ${mu}.`;
export const LP_BARY = 'barycentre';
export const lpTurning = (pair: string): string => `Turning with the ${pair} pair: nodes are edited with the view still`;
/** who has used a pair's points, for the pairs whose points are well known (the Moon page's own list, and two more) */
export const LP_USED: Readonly<Record<string, string>> = {
  'earth/moon': 'L1: ARTEMIS P1 and P2, 2010–11. L2: ARTEMIS P1, and Queqiao-1’s halo from 2018. L3: nothing; the hardest to reach. ' +
    'L4 and L5: nothing; the dust clouds reported there since 1961 are unconfirmed.',
  'sun/earth': 'SOHO watches the Sun from L1; JWST looks out from L2.',
  'sun/jupiter': 'The Trojan asteroids gather about L4 and L5; Lucy is on its way to them.'
};

/** the one box that finds any body: the Sun's sky's own by name, and JPL's asteroids and comets (fetched the first time it is used) */
export const FIND_BODY = 'Find a body';
export const FIND_PLACEHOLDER = 'Find a planet, moon, asteroid…';
export const FIND_LIST = 'Bodies found';
export const FIND_NONE = 'No body by that name.';
export const FIND_LOADING = 'Fetching the asteroids and comets…';
export const FIND_FAILED = 'The asteroids and comets could not be fetched: the planets and moons are still here.';
export const BODY_KINDS = {
  star: 'star', planet: 'planet', moon: (planet: string) => `moon of ${planet}`, asteroid: 'asteroid', nea: 'near-Earth asteroid', comet: 'comet'
} as const;
/** a small body picked: flown two-body from JPL's elements, the planets' pulls left out. The bake measured four against JPL's own
 *  ephemeris: 14 to 35 km off at the epoch, 32,000 to 101,000 km a year on, 0.2 to 6.1 million km ten years on
 *  (verification/fixtures/small-bodies.json). A comet's elements can be decades from the plan (Halley's are of 1968) */
export const SMALL_NOTE = (name: string, epoch: string, years: number) => years < 2
  ? `${name}: two-body from JPL’s elements of ${epoch}, without the planets’ pulls (a year on, 30,000 to 100,000 km off).`
  : `${name}: two-body from JPL’s elements of ${epoch}, ${Math.round(years)} years from this plan, without the planets’ pulls (ten years on, 0.2 to 6 million km off).`;
/** a body drawn faint where it will be as the craft gets there (its closest approach on the way in), with the time into the plan */
export const THEN = {
  arrival: (name: string, when: string) => `${name} on arrival · ${when}`,
  impact: (name: string, when: string) => `${name} at impact · ${when}`
} as const;
/** the Moon's, as the Earth and Moon's view has always said it */
export const MOON_THEN = {
  arrival: (when: string) => THEN.arrival('Moon', when),
  impact: (when: string) => THEN.impact('Moon', when)
} as const;
/** the inclination's name in a readout: to the frame's equator (the Earth's), the lunar equator, the ecliptic (about the Sun), or a
 *  planet's own equator */
export const incName = (b: Pick<MissionBody<string>, 'name' | 'pole'>, short = false): string =>
  b.pole === 'frame' ? READ.inc : b.pole === 'moon' ? (short ? AFTER_READ.incMoon : READ.incMoon)
    : b.pole === 'ecliptic' ? 'Inclination to the ecliptic' : `Inclination to ${theBody(b.name)}’s equator`;
export const NO_WEBGL = 'This browser cannot draw the 3D view (no WebGL). The figures in the panel are still worked out.';
export const VIEW_LABEL = 'Map view: the Earth, the Moon and the craft’s path. Drag to turn it, scroll or pinch to zoom.';
