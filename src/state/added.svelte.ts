import type { CatalogueEntry } from '../lib/catalogue/parse';

/* The objects the reader brought in from the picker that the catalogue does not have (CHANGES-FROM-LEGACY.md, L97): a TLE or an OMM
 * pasted for another number, or a number looked up (one past 99999 among them). Real objects, unlike the reader's own orbits: each is
 * its NORAD number, is checked for a newer set as a catalogue spacecraft is, and can be linked to. For this visit only: nothing is
 * stored, and a link to one looks it up again (state/addset.ts). In the entry, because the picker lists them; what changes the list
 * is addset.ts, a chunk of its own. */
class Added {
  readonly list: CatalogueEntry[] = [];
  rev = $state(0);
  get count(): number { void this.rev; return this.list.length; }
  find(satnum: string): CatalogueEntry | undefined { return this.list.find(e => e.satnum === satnum); }
  /** one entry a number: a second for the same number takes its place */
  put(e: CatalogueEntry): void {
    const k = this.list.findIndex(x => x.satnum === e.satnum);
    if (k >= 0) this.list[k] = e; else this.list.push(e);
    this.rev++;
  }
  drop(e: CatalogueEntry): void {
    const k = this.list.indexOf(e);
    if (k >= 0) { this.list.splice(k, 1); this.rev++; }
  }
}

export const added = new Added();
