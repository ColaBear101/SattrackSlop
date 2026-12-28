/* The satellites bright enough to see without a telescope (CHANGES-FROM-LEGACY.md, L116): CelesTrak's "visual" group, about 150 objects,
 * asked for by the AR view the first time its sky is dark enough to see one, or the reader looks for one, so that it can show every one
 * overhead and not only the spacecraft on screen.
 *
 * One request for the whole group, as OMM records (shared/omm.ts), never one an object: that is how CelesTrak asks for a group to be
 * fetched. It is kept for three hours in the browser (`gt.arsats`), as a single element set is. After a request that fails the copy kept
 * from before is used, up to two weeks old, since that is how long the view trusts a set at all (overhead.ts), and the view does not ask
 * again for ten minutes. Under ?tle=embedded nothing is asked for: the caller does not call this. Pure but for the arguments. */
import { ommFrom, ommToTle, satnumOf, type Omm } from '../../../shared/omm';
import { tleOkForNorad } from '../../../shared/tle';
import { TLE_TTL, type FetchLike, type Store } from './types';

export interface GroupSet { name: string; satnum: string; l1: string; l2: string; omm?: Omm }
export interface Group { sets: GroupSet[]; at: number }

export const VISUAL_URL = 'https://celestrak.org/NORAD/elements/gp.php?GROUP=visual&FORMAT=json';
export const VISUAL_KEY = 'gt.arsats';
/** how old a kept copy may be when there is nothing newer to be had */
export const VISUAL_KEEP = 14 * 86400000;

/** The group's records, those that are element sets this page would run: null when none is (an error page, another answer). */
export function readGroup(text: string): GroupSet[] | null {
  let j: unknown;
  try { j = JSON.parse(text); } catch { return null; }
  if (!Array.isArray(j)) return null;
  const out: GroupSet[] = [], seen = new Set<string>();
  for (const x of j) {
    const omm = ommFrom([x]), lines = omm && ommToTle(omm);
    if (!omm || !lines) continue;
    const satnum = satnumOf(omm.NORAD_CAT_ID);
    if (seen.has(satnum)) continue;
    seen.add(satnum);
    out.push({ name: omm.OBJECT_NAME || 'NORAD ' + omm.NORAD_CAT_ID, satnum, ...lines, omm });
  }
  return out.length ? out : null;
}

function kept(storage: Store | null): Group | null {
  try {
    const r = JSON.parse(storage?.getItem(VISUAL_KEY) ?? 'null') as { at?: unknown; s?: unknown } | null;
    if (!r || typeof r.at !== 'number' || !Array.isArray(r.s)) return null;
    const sets = (r.s as unknown[]).flatMap((x): GroupSet[] => {
      if (!Array.isArray(x) || x.length !== 4 || !x.every(v => typeof v === 'string')) return [];
      const [name, satnum, l1, l2] = x as [string, string, string, string];
      return /^\d{5,6}$/.test(satnum) && tleOkForNorad({ l1, l2 }, satnum) ? [{ name: name.slice(0, 40), satnum, l1, l2 }] : [];
    });
    return sets.length ? { sets, at: r.at } : null;
  } catch { return null; }
}

/** The group: the copy kept if it is under three hours old, else CelesTrak's, else an older copy, else null. Never throws. */
export async function fetchGroup(ctx: { fetch: FetchLike; now: () => number; storage: Store | null; timeoutMs?: number }): Promise<Group | null> {
  const have = kept(ctx.storage), age = have ? ctx.now() - have.at : Infinity;
  if (have && age >= 0 && age < TLE_TTL) return have;
  const ctl = new AbortController(), bail = setTimeout(() => ctl.abort(), ctx.timeoutMs ?? 12000);
  try {
    const r = await ctx.fetch(VISUAL_URL, { signal: ctl.signal, cache: 'no-store' });
    const sets = r.ok ? readGroup(await r.text()) : null;
    if (sets) {
      const at = ctx.now();
      try { ctx.storage?.setItem(VISUAL_KEY, JSON.stringify({ at, s: sets.map(s => [s.name, s.satnum, s.l1, s.l2]) })); } catch { /* full or blocked: used for this visit */ }
      return { sets, at };
    }
  } catch { /* offline, refused, timed out: the older copy */ } finally { clearTimeout(bail); }
  return have && age >= 0 && age < VISUAL_KEEP ? have : null;
}
