/* The panels' ways of writing a figure: whole numbers with thousands marks, heights in km (an escape has none), spans in the unit
   that reads best, instants in UTC, and times into the plan (T+). */
import { hhmmss } from '../../lib/text/fmt';
import * as W from '../../lib/text/mission/words';
import { BODIES } from '../../lib/mission/bodies';
import type { Trajectory } from '../../lib/mission/patched';

export const n0 = (x: number): string => Math.round(x).toLocaleString('en-US');
export const km = (x: number): string => Number.isFinite(x) ? n0(x) + ' km' : W.READ.escape;
export const dur = (s: number): string => !Number.isFinite(s) ? '—'
  : s < 3 * 3600 ? (s / 60).toFixed(1) + ' min' : s < 3 * 86400 ? (s / 3600).toFixed(2) + ' h' : (s / 86400).toFixed(2) + ' d';
export const utc = (ms: number): string => new Date(ms).toISOString().slice(0, 19).replace('T', ' ');
/** how a plan ends, said of the body its last arc is about */
export const endSay = (tr: Trajectory): string => {
  const g = tr.segments[tr.segments.length - 1];
  return g ? W.ENDS(tr.ended, BODIES[g.body], g.to ? BODIES[g.to] : null) : '';
};
/** time into the plan from its start, days and then hours, minutes and seconds */
export const tplus = (t: number, start: number): string => {
  const d = Math.max(0, t - start), day = Math.floor(d / 86400_000);
  return W.tPlus((day ? day + ' d ' : '') + hhmmss(d - day * 86400_000));
};
