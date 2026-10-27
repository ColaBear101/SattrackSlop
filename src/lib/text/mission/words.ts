/* Every sentence the mission planner (mission.html) says, as data. New with the planner (CHANGES-FROM-LEGACY.md, L69); it travels
   in the planner's own build and the console never imports it. The voice is the Professor's: "is" for what this page computes,
   "about" for a closed form, "usually" for a convention, "this page does not model" for a stated limit. */

export const TITLE = 'Mission planner';
export const TESTING = 'testing';
export const BACK_TO_CONSOLE = 'Ground Track Console';
/** the same link on a phone's header */
export const BACK_SHORT = 'Console';
export const BACK_TITLE = 'Back to the ground-track console';

/** where the two pictures come from: both ship with the page, so drawing them asks nobody for anything */
export const IMAGERY = 'The Earth is NASA’s Blue Marble. The Moon is the LRO Wide Angle Camera’s global mosaic, 100 m a pixel ' +
  '(NASA/GSFC/Arizona State University), as NASA Moon Trek tiles it.';

/** the model, said once near the view: what the drawn path is and what it leaves out */
export const MODEL_NOTE = 'Patched conics, as Kerbal Space Program flies them: one body’s pull at a time, switched where the Moon’s ' +
  'sphere of influence begins. Burns are instantaneous. This page does not model the Earth’s bulge, drag above the ' +
  're-entry line, the Sun’s pull or sunlight pressure.';

/* ---- the craft ------------------------------------------------------------------------------------------------------------------ */
export const CRAFT = 'Craft';
export const SOURCES = { catalogue: 'Satellite', own: 'Your own', designed: 'Designed', lunar: 'Lunar orbiter' } as const;
export const SOURCE_LABEL = 'Where the craft starts';
export const SEARCH_LABEL = 'Search the catalogue';
export const SEARCH_PLACEHOLDER = 'Name or NORAD number';
export const SEARCH_LOADING = 'Loading the catalogue…';
export const SEARCH_NONE = 'Nothing in the catalogue matches.';
export const SEARCH_FAILED = 'The catalogue could not be loaded. Reload the page to try again.';
export const fromSgp4 = (epochIso: string, live: boolean) =>
  `Starts where SGP4 puts it at the plan’s start, from ${live ? 'its current element set' : 'the element set shipped with the page'} ` +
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
export const MASS_NOTE = 'A real spacecraft’s mass and engine are not published with its element set: pick a craft like it, or type your own.';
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
export const ENDS = {
  horizon: 'flown to the end of the plan',
  reentry: 'enters the atmosphere (120 km)',
  impact: 'hits the Moon',
  escape: 'leaves the Earth’s sphere of influence; the Sun is not modelled',
  limit: 'the planner stops after 12 arcs',
  'soi-in': 'enters the Moon’s sphere of influence',
  'soi-out': 'leaves the Moon’s sphere of influence',
  node: 'a manoeuvre'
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

/* ---- the view ------------------------------------------------------------------------------------------------------------------ */
export const FOCUS = 'Look at';
export const FOCUS_NAMES = { earth: 'Earth', moon: 'Moon', craft: 'Craft' } as const;
export const NO_WEBGL = 'This browser cannot draw the 3D view (no WebGL). The figures in the panel are still worked out.';
export const VIEW_LABEL = 'Map view: the Earth, the Moon and the craft’s path. Drag to turn it, scroll or pinch to zoom.';
