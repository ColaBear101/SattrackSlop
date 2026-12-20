import { mount } from 'svelte';
import AlsoGlobe from './AlsoGlobe.svelte';

/* The chunk of the spacecraft shown with the one on screen (CHANGES-FROM-LEGACY.md, L104): the store, the dialog that changes it, and the
 * globe's part. One module for every place that asks for it (the picker, at its button's first press or as the page opens on a link
 * with `also=`; the map, the first time it is drawn with some; the embed page), so the entry names one file for all of it. Its words, and
 * the dialog's styles (injected), are in it too. The globe's overlay (scene/also3d.ts) is fetched from here, only when there is one to draw. */

import AlsoPanel from '../shell/AlsoPanel.svelte';
import { also } from '../../state/also.svelte';

export { also };

let on = false, made = false;
/** Draw the list on the globe from now on, as it changes, whenever a globe is drawing (once; `press` false: a press on a name does
 *  nothing, as in the embed), and with `show`, open the dialog: it is made at the first, at the end of the page, and kept (its own state
 *  says whether it is open), so the picker holds no part of it. */
export function attach(show = false, press = true): void {
  if (!on) { on = true; mount(AlsoGlobe, { target: document.createElement('div'), props: { press } }); }
  if (!show) return;
  also.open = true;
  if (!made) { made = true; mount(AlsoPanel, { target: document.body }); }
}
