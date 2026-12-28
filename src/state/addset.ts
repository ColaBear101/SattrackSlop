import type { CatalogueEntry } from '../lib/catalogue/parse';
import { readPaste, type Pasted } from '../lib/catalogue/addset';
import { fetchLiveTle } from '../lib/net/tle-source';
import { addGone, addNothing, addRefusal, addSgp4, addShown, addSnapshot } from '../lib/text/addset';
import type { Prov } from '../lib/text/provenance';
import { added } from './added.svelte';
import { app, PINNED } from './app.svelte';
import { getEngine } from './engine';
import { live, type LiveSet } from './live.svelte';
import { tleCtx } from './net';

/* What the picker's "Paste a TLE or OMM, or look up a NORAD number" does (CHANGES-FROM-LEGACY.md, L97): a chunk of its own, asked for
 * at the panel's first use (and by a link to a number the catalogue does not have).
 *
 *   a pasted set   for a catalogue number, it is taken as that spacecraft's set, as a live one would be (forward-only does not apply:
 *                  the reader chose it); for another number, the object is added for this visit (added.svelte.ts). Recorded as
 *                  pasted, not as fetched, and checked against a source three hours on, as after any set taken
 *   a number       a catalogue spacecraft is put on screen and checked for a newer set now; another is looked up as the page looks
 *                  up a newer set (an OMM first: Space-Track through the server, then CelesTrak; then the two lines), and added
 *
 * Nothing is committed until the analysis has run: an element set SGP4 cannot propagate in the window leaves the screen as it was,
 * and the panel says why. Nothing is stored: a reload is the catalogue again, and a link to an added number looks it up again. */

export type AddDone = { ok: boolean; said: string };

export async function addFrom(raw: string): Promise<AddDone> {
  if (PINNED) return { ok: false, said: addSnapshot };
  const p = readPaste(raw);
  if (p.kind === 'bad') return { ok: false, said: addRefusal(p.why) };
  if (p.kind === 'number') return lookUp(p.satnum);
  return showPasted(p);
}

function why(): string {
  const f = app.lastFailure, code = f && typeof f.sgp4 === 'number' ? f.sgp4 : null;
  return getEngine().sgp4Why(code);
}

/** Put `entry` on screen with `set` as its element set (null: its own lines), recorded as `prov`; or leave everything as it was. */
function put(entry: CatalogueEntry, set: LiveSet | null, prov: Prov, at: number, src: string): AddDone {
  const n = entry.satnum;
  const heldSet = live.sets.get(n), heldProv = live.provOf(n), heldAdded = entry.added ? added.find(n) : undefined;
  if (entry.added) added.put(entry);
  live.take(n, set, prov, at);
  if (app.select(entry)) return { ok: true, said: addShown(entry.name, src) };
  /* SGP4 cannot run it here: back as it was */
  const said = addSgp4(entry.name, why());
  if (entry.added) { if (heldAdded) added.put(heldAdded); else added.drop(entry); }
  if (heldProv) live.take(n, heldSet ?? null, heldProv, heldProv.at ?? at); else { live.sets.delete(n); live.prov.delete(n); live.makeDue(n); }
  return { ok: false, said };
}

function showPasted(p: Extract<Pasted, { kind: 'set' }>): AddDone {
  const at = Date.now();
  const set: LiveSet = p.omm ? { l1: p.l1, l2: p.l2, src: 'pasted', at, omm: p.omm } : { l1: p.l1, l2: p.l2, src: 'pasted', at };
  const prov: Prov = { pasted: p.fmt, at };
  const src = p.fmt === 'OMM' ? 'the OMM you pasted' : 'the TLE you pasted';
  const cat = app.embedded(p.satnum);
  if (cat) return put(cat, set, prov, at, src);
  const entry: CatalogueEntry = p.omm
    ? { name: p.name, satnum: p.satnum, l1: p.l1, l2: p.l2, omm: p.omm, added: true }
    : { name: p.name, satnum: p.satnum, l1: p.l1, l2: p.l2, added: true };
  return put(entry, null, prov, at, src);
}

/** Look a number up and put it on screen. `still` (a link being opened) says whether the reader is still where the link left them:
 *  if they have chosen something else meanwhile, what comes is added, but not put on screen. */
export async function lookUp(satnum: string, still: () => boolean = () => true): Promise<AddDone> {
  if (PINNED) return { ok: false, said: addSnapshot };
  const n = String(Number(satnum));
  const cat = app.embedded(satnum);
  if (cat) {
    live.makeDue(satnum);
    if (!app.select(cat)) return { ok: false, said: addSgp4(cat.name, why()) };
    return { ok: true, said: addShown(cat.name, 'the catalogue, checked for a newer set now') };
  }
  const got = await fetchLiveTle(satnum, tleCtx({ pinned: false, isCustom: false }));
  if (!got) return { ok: false, said: addNothing(n) };
  if ('gone' in got) return { ok: false, said: addGone(n, got.src) };
  const name = got.omm?.OBJECT_NAME || added.find(satnum)?.name || 'NORAD ' + n;
  const entry: CatalogueEntry = got.omm
    ? { name, satnum, l1: got.l1, l2: got.l2, omm: got.omm, added: true }
    : { name, satnum, l1: got.l1, l2: got.l2, added: true };
  const prov: Prov = { src: got.src, at: got.at };
  if (!still()) { added.put(entry); live.take(satnum, null, prov, got.at); return { ok: true, said: '' }; }
  return put(entry, null, prov, got.at, got.src);
}

/** Put on screen an object by a set the page already has and the store does not (L116: one of CelesTrak's bright satellites, which the AR
 *  view holds): for a catalogue spacecraft it is taken as its live set, as if the page had fetched it for that one; one the catalogue
 *  does not have is added for this visit, as a number looked up is. Nothing is asked for twice. */
export function showHeld(o: { name: string; satnum: string; l1: string; l2: string; omm?: CatalogueEntry['omm'] }, at: number): AddDone {
  const cat = app.embedded(o.satnum);
  if (cat) return put(cat, { l1: o.l1, l2: o.l2, src: 'CelesTrak', at, ...(o.omm ? { omm: o.omm } : {}) }, { src: 'CelesTrak', at, updated: true }, at, 'CelesTrak');
  const entry: CatalogueEntry = { name: o.name, satnum: o.satnum, l1: o.l1, l2: o.l2, ...(o.omm ? { omm: o.omm } : {}), added: true };
  return put(entry, null, { src: 'CelesTrak', at }, at, 'CelesTrak');
}
