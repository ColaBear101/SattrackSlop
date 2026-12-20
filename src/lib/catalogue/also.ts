/* The spacecraft shown with the one on screen (CHANGES-FROM-LEGACY.md, L104): the address's word, its limits and its colours.
 *
 *   also=25544&also=48274   up to ALSO_MAX catalogue numbers, one word each, in the order they were added, each drawn on the globe and the
 *                           map with the spacecraft on screen, in a colour of its own (ALSO_COLOURS, by its place in the list)
 *
 * One word a number, so the address never escapes anything in it (a comma in a query is written %2C, and the console unescapes only its
 * layers'); a list written with commas, `also=25544,48274`, is read too. Read only when it is NORAD numbers: a number is taken as the
 * catalogue writes it (five digits, zero-padded), a second copy of one is dropped, and what is past the limit is passed over, as the
 * console's other words pass over what they do not read. Written only when the list is not empty, so a plain address stays plain. Pure:
 * no DOM and no store, so the console's store and the tests share it (lib/embed/link.ts writes the embed's own, held equal by the tests). */

/** the most spacecraft shown with the one on screen */
export const ALSO_MAX = 8;

/** One colour each, by place in the list: apart from the track's cyan, the in-view orange and the observer's magenta, and readable on
 *  the dark globe and on the map in both themes. */
export const ALSO_COLOURS = ['#8F6FE8', '#3FA34D', '#C99A1E', '#4A73D9', '#A8734A', '#84A83A', '#B260C9', '#6F8594'] as const;

/** the catalogue's spelling of a NORAD number: five digits, zero-padded (state/url.ts reads `sat=` the same way, up to 99999) */
function norad(s: string): string | null {
  if (!/^\d{1,5}$/.test(s)) return null;
  const n = Number(s);
  return n > 0 ? String(n).padStart(5, '0') : null;
}

/** The numbers an address carries in `also=`, at most ALSO_MAX, each once, in its order. */
export function readAlso(search: string): string[] {
  const out: string[] = [];
  for (const w of new URLSearchParams(search).getAll('also')) {
    for (const s of w.split(',')) {
      const n = norad(s.trim());
      if (n && !out.includes(n) && out.length < ALSO_MAX) out.push(n);
    }
  }
  return out;
}

/** `search` with the list in it as `also=` words, after every other word, kept as it was; none for an empty list. */
export function withAlso(search: string, list: readonly string[]): string {
  const p = new URLSearchParams(search);
  p.delete('also');
  for (const n of list.map(norad).filter((n, i, a): n is string => !!n && a.indexOf(n) === i).slice(0, ALSO_MAX)) p.append('also', n);
  return p.toString().replace(/(^|&)layers=[^&]*/, m => m.replace(/%2C/g, ','));   // as state/url.ts writes the layers
}

/** The colour of the spacecraft at place `i` of the list. */
export const alsoColour = (i: number): string => ALSO_COLOURS[((i % ALSO_COLOURS.length) + ALSO_COLOURS.length) % ALSO_COLOURS.length]!;
