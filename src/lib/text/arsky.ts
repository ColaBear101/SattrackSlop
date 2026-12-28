/* What the AR view says about the sky (CHANGES-FROM-LEGACY.md, L115-L116). The controller (lib/ar/atlas.ts) works the numbers out; these
 * are the words round them. */
import type { Kind } from '../sky/find';
import type { Lit } from '../sky/overhead';

const MINUS = '−';
const deg = (v: number, dp = 0): string => Math.abs(v).toFixed(dp) + '°';
const int = (v: number): string => Math.round(v).toLocaleString('en-US');

/* ---- the kinds ---- */
export const kindSaid: Record<Kind, string> = { sun: 'Star', moon: 'The Earth’s moon', planet: 'Planet', star: 'Star', constellation: 'Constellation',
  deep: 'Deep sky', shower: 'Meteor shower', satellite: 'Satellite' };
export const starKind = (designation: string, sp: string): string => ['Star', designation, sp && 'spectral type ' + sp].filter(Boolean).join(' · ');
export const deepKind = (type: string, also: string): string => type[0]!.toUpperCase() + type.slice(1) + (also ? ' · ' + also : '');
export const satKind = (satnum: string): string => 'Satellite · NORAD ' + Number(satnum);

/* ---- where ---- */
export const whereSaid = (el: number, az: number, compass: string): string =>
  (el >= 0 ? deg(el) + ' up' : deg(el) + ' below the horizon') + ' · ' + Math.round(az) % 360 + '° ' + compass;
/** a clock time, and which day's when it is not this one's: `days` from today by the observer's calendar */
export const dayed = (at: string, days: number): string => at + (days === 1 ? ' tomorrow' : days === -1 ? ' yesterday' : '');
export const kmSaid = (km: number): string => int(km) + ' km';
export interface Rises { always: 'up' | 'down' | null; up: boolean; rise: string | null; set: string | null; top: { at: string; el: number; /** it is behind it */ past: boolean } | null }
export function risesSaid(r: Rises): string {
  const top = r.top ? (r.top.past ? 'was highest ' : 'highest ') + r.top.at + ', ' + deg(r.top.el) + ' up' : '';
  if (r.always === 'down') return 'does not rise here today';
  if (r.always === 'up') return 'never sets here today' + (top ? ' · ' + top : '');
  const set = r.set && 'sets ' + r.set, rise = r.rise && 'rises ' + r.rise;
  return (r.up ? [top, set] : [rise, top, set]).filter(Boolean).join(' · ');
}

/* ---- how bright, how far, how big ---- */
export const magSaid = (m: number): string => 'magnitude ' + (m < 0 ? MINUS : '') + Math.abs(m).toFixed(1);
export const eyeSaid = (m: number): string => (m <= 1.5 ? 'among the brightest' : m <= 4 ? 'easy under a dark sky' : m <= 6 ? 'faint, for a dark sky' : m <= 9.5 ? 'needs binoculars' : 'needs a telescope');
export const nearSun = 'too close to the Sun to see now';
export const starFar = (ly: number): string => (ly < 100 ? ly.toFixed(1) : int(ly)) + ' light years';
export const planetFar = (au: number, minutes: number): string => au.toFixed(2) + ' au · its light takes ' + (minutes < 90 ? Math.round(minutes) + ' min' : (minutes / 60).toFixed(1) + ' h');
export const discSaid = (arcsec: number, lit: number): string => arcsec.toFixed(arcsec < 10 ? 1 : 0) + '″ across · ' + Math.round(lit * 100) + ' % lit';
export const ringsSaid = (tilt: number): string => (Math.abs(tilt) < 1 ? 'edge-on' : 'open ' + deg(tilt) + ', the ' + (tilt > 0 ? 'north' : 'south') + ' side towards you');
export const sizeSaid = (maj: number, min: number): string => (maj >= 60 ? (maj / 60).toFixed(1) + '° × ' + (min / 60).toFixed(1) + '°' : maj.toFixed(maj < 10 ? 1 : 0) + '′ × ' + min.toFixed(min < 10 ? 1 : 0) + '′') + ' across';
export const moonPhase = (lit: number, waxing: boolean): string => (lit < 0.02 ? 'new' : lit > 0.98 ? 'full' : (waxing ? 'waxing ' : 'waning ') + (lit < 0.48 ? 'crescent' : lit > 0.52 ? 'gibbous' : 'half')) + ' · ' + Math.round(lit * 100) + ' % lit';
export const darkSaid = (from: string | null, to: string | null): string => (from && to ? 'dark enough for stars ' + from + ' to ' + to : 'no dark sky here in the next day');

/* ---- showers ---- */
export const showerSaid = (zhr: number, kms: number): string => 'up to ' + zhr + ' an hour at the peak, seen overhead in a dark sky · ' + kms + ' km/s';
export const showerWhen = (peak: string, on: boolean): string => 'peak ' + peak + (on ? ' · running now' : ' · not running now');
export const radiantSaid = 'the point its meteors stream from: look anywhere, they cross the whole sky';

/* ---- constellations ---- */
export const inside = (names: readonly string[]): string => names.join(', ');

/* ---- satellites ---- */
export function lightSaid(lit: Lit | null, dark: boolean, next: { at: string; lit: Lit } | null): string {
  if (lit !== 'sun') return 'in the Earth’s shadow, so it cannot be seen' + (next && next.lit === 'sun' ? ' until ' + next.at : '');
  return 'in sunlight' + (next ? ' until ' + next.at + ', when it goes into the Earth’s shadow' : '') + (dark ? '' : ' · but the sky here is not dark');
}
export const satMag = (m: number, known: boolean): string => 'about ' + magSaid(m) + (known ? '' : ', taking it for a satellite a few metres across');
export const ageSaid = (age: string, from: string): string => 'element set ' + age + ' old · ' + from;
export const satsNone = 'CelesTrak did not answer, so the other satellites are not drawn.';
export const satsStale = 'The element sets here are more than two weeks from this time, so the other satellites are not drawn.';
/** by day over the drawn sky, where the layers are on and nothing of them shows */
export const byDay = 'It is not dark here now, so the stars and the satellites are not drawn. “By day too” draws them.';
export const satsAsk = 'Asking CelesTrak for the brightest satellites…';

/* ---- the passes of the night ---- */
export const passTitle = (name: string, at: string): string => at + '  ' + name;
export const passSaid = (mag: number, top: number, from: string, to: string, ends: 'shadow' | 'sets' | 'dawn', minutes: number): string =>
  magSaid(mag) + ' · up to ' + deg(top) + ' · ' + from + ' to ' + to + ' · ' + (minutes < 1 ? 'under a minute' : Math.round(minutes) + ' min') +
  (ends === 'shadow' ? ', then the Earth’s shadow' : ends === 'dawn' ? ', into the dawn' : '');
export const passSearching = (share: number): string => 'Looking for passes… ' + Math.round(share * 100) + ' %';
export const passNone = (site: string): string => 'No bright satellite can be seen from ' + site + ' in the next 24 hours.';
export const passHead = (site: string, zone: string): string => 'Satellites seen from ' + site + ' in the next 24 hours (' + zone + ')';

/* ---- the search ---- */
export const findHead = { up: 'Up now', showers: 'Meteor showers' };
export const findNone = (q: string): string => 'Nothing called “' + q + '”.';
export const notUp = 'below the horizon';

/* ---- the buttons and what they answer ---- */
export const guideSaid = (name: string, below: boolean): string => name + (below ? ', below the horizon' : '');
export const alignStart = (name: string): string => 'Hold the real ' + name + ' on the cross in the middle, then press Set.';
export const alignDone = (name: string, turned: number, tilt: number): string => 'Lined up on ' + name + ' by turning the sky ' + (turned < 0 ? MINUS : '+') + Math.abs(turned).toFixed(1) + '°' + (Math.abs(tilt) >= 2 ? '. It is still ' + deg(tilt, 1) + (tilt > 0 ? ' too high' : ' too low') + ', which is this phone’s own tilt.' : '.');
export const alignBtn = 'Line up on it', alignSet = 'Set', alignCancel = 'Cancel';
export const centreBtn = 'Centre', closeBtn = 'Close', whenPass = 'Go to its start', whenRise = 'Go to when it rises';
export const tapHint = 'Tap a star, a planet or a satellite to see what it is.';
export const dayHint = 'The stars come out when it is dark. Time moves the clock to the night, and “By day too”, under Layers, draws them now.';
export const speedSaid = (r: number): string => 'Speed ' + (r >= 1 ? Math.round(r) : r) + '×';
export const timeSaid = (at: string, zone: string, off: string): string => at + ' ' + zone + ' · ' + off;
export const timeNow = 'now';
export const ahead = (span: string): string => span + ' ahead', behind = (span: string): string => span + ' ago';
export const shadowMark = (at: string): string => 'into shadow ' + at;
export const lightMark = (at: string): string => 'into sunlight ' + at;

export const ownKind = 'An orbit of your own';
/** `stale`: old against the real present too, so there is a newer one to be had; otherwise it is the clock that is far off */
export const setOld = (days: number, stale: boolean): string => 'its element set here is ' + Math.round(days) + ' days from this time, too far to say where it is' + (stale ? '. Track it to fetch a newer one.' : ': set the clock nearer to now.');
export const setFar = 'too long from this time to be sure of where it is';
export const noPlace = 'no position at this time';
export const noRise = 'not in the next day';
export const fromConsole = 'the console’s';
export const zoomIn = 'Zoom in', zoomOut = 'Zoom out';
export const trackAsk = 'Asking for its latest element set…', trackFail = 'That did not work. Try again in a moment.';
