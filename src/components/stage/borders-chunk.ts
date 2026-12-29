import { mount } from 'svelte';
import BordersGlobe from './BordersGlobe.svelte';
import type { globe as Globe } from './globe-state.svelte';

/* The chunk of the country borders (CHANGES-FROM-LEGACY.md, L114), fetched the first time the layer is switched on, from the globe's panel or the
 * map's, or as a page opens on a link with it: the borders' loader, their words, and the globe's part, a component mounted once that draws
 * nothing and hands them to the scene (scene/borders3d.ts, fetched by it). */
export { loadBorders } from '../../lib/data/borders';
export { BORDERS_KEY, BORDERS_NOTE } from '../../lib/text/borders';

let on = false;
/** Draw the borders on the globe from now on, whenever the switch is on; `lost` says that they could not be had. */
export function attach(globe: typeof Globe, lost: () => void): void {
  if (!on) { on = true; mount(BordersGlobe, { target: document.createElement('div'), props: { globe, lost } }); }
}
