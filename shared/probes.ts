/* The spacecraft the mission planner can start from, by their JPL Horizons ids, for the server's route and the page alike. The
 * server passes no other id to Horizons: it keeps a list, it is not a proxy for whatever a request names. Each is asked for one
 * state an hour (the hour an instant falls in), so a plan started anywhere in an hour costs Horizons one request, which the server
 * keeps. Pure data and arithmetic, no runtime dependencies.
 */

export interface Probe {
  /** the route's name for it: /api/horizons/<id> */
  id: string;
  /** its NAIF id, Horizons's COMMAND */
  naif: number;
  name: string;
}

export const PROBES: readonly Probe[] = [
  { id: 'juno', naif: -61, name: 'Juno' },
  { id: 'europa-clipper', naif: -159, name: 'Europa Clipper' },
  { id: 'juice', naif: -28, name: 'JUICE' },
  { id: 'psyche', naif: -255, name: 'Psyche' },
  { id: 'lucy', naif: -49, name: 'Lucy' },
  { id: 'bepicolombo', naif: -121, name: 'BepiColombo' },
  { id: 'parker', naif: -96, name: 'Parker Solar Probe' },
  { id: 'new-horizons', naif: -98, name: 'New Horizons' }
];

export const probeById = (id: string): Probe | null => PROBES.find(p => p.id === id) ?? null;

export const HOUR_MS = 3_600_000;
/** the start of the hour an instant (UTC ms) falls in: the instant a probe's state is asked for */
export const hourOf = (ms: number): number => Math.floor(ms / HOUR_MS) * HOUR_MS;
/** the instants a state is asked for: inside the planner's ephemeris of the planets, 2000 to 2100 */
export const PROBE_FROM = Date.UTC(2000, 0, 1);
export const PROBE_TO = Date.UTC(2100, 0, 1);
/** an instant (UTC ms) as the Julian date Horizons is asked about, in UT */
export const jdUtOf = (ms: number): number => ms / 86_400_000 + 2_440_587.5;
