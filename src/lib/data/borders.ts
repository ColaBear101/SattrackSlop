/* The land borders between countries, baked from Natural Earth (data/borders-110m.json and data/borders-10m.json, written by
 * verification/tools/fetch-borders.js; CHANGES-FROM-LEGACY.md, L114).
 *
 * Two scales, for the two ways the page draws the ground: `coarse`, 1:110m, ends on the 1:110m coast the flat map and the globe's
 * "Coastlines" surface are drawn from (data/world.json); `fine`, 1:10m thinned to 300 m, is for the photographs, where a border has
 * to lie on its river. Natural Earth is in the public domain, and its policy is to draw who controls the ground; these are its 5.1.2, of
 * May 2022, and it is not current everywhere (it has no front line in Ukraine). The lines it calls disputed, indefinite, or a line of
 * control are kept apart, to be drawn dashed. Files of the page's own (assets/borders-<scale>-<hash>.json,
 * the same bytes), fetched the first time the layer is switched on where they are wanted, never at boot, and asked for again after a
 * failure (../net/file.ts). */

import COARSE_URL from '../../../data/borders-110m.json?url';
import FINE_URL from '../../../data/borders-10m.json?url';
import { fetchTable, retrying } from '../net/file';

export interface BorderFile {
  source: string;
  /** the steps in a degree */
  q: number;
  /** each line's first longitude and latitude, then the step to each next point: the settled borders, and the disputed */
  b: readonly (readonly number[])[]; d: readonly (readonly number[])[];
}
export interface Border {
  /** disputed or unsettled: drawn dashed */
  dashed: boolean;
  /** longitude, latitude, longitude, latitude, ... in degrees */
  at: Float32Array;
}

export function unpackBorders(f: BorderFile): Border[] {
  const line = (dashed: boolean) => (l: readonly number[]): Border => {
    const at = new Float32Array(l.length);
    let x = 0, y = 0;                             // summed in whole steps, so the sum is exact
    for (let i = 0; i + 1 < l.length; i += 2) { x += l[i]!; y += l[i + 1]!; at[i] = x / f.q; at[i + 1] = y / f.q; }
    return { dashed, at };
  };
  return [...f.b.map(line(false)), ...f.d.map(line(true))];
}

const loader = (url: string) => retrying(() => fetchTable(url, 'b').then(d => unpackBorders(d as BorderFile)));
export const loadBorders = { coarse: loader(COARSE_URL), fine: loader(FINE_URL) };
