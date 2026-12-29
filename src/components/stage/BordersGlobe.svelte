<script lang="ts">
  import { untrack } from 'svelte';
  import { loadBorders } from '../../lib/data/borders';
  import { BORDERS_NOTE } from '../../lib/text/borders';
  import type { Borders3D } from '../../scene/borders3d';
  import type { globe as Globe } from './globe-state.svelte';

  /* The globe's part of the country borders (CHANGES-FROM-LEGACY.md, L114): nothing on the page, only an effect, mounted once by
     ./borders-chunk.ts as the layer is first switched on. While it is on, the borders of the scale the surface wants are handed to the
     scene (scene/borders3d.ts): the 1:110m ones on the drawn coastlines, which they end on, and the 1:10m ones on the photographs. The globe
     is handed in, so that this chunk imports nothing of the entry's. A file that did not come is asked for again when the globe is next shown,
     as the map asks again when it is. */
  let { globe, lost }: { globe: typeof Globe; lost: () => void } = $props();

  let o3: Borders3D | null = null;
  let seq = 0;

  $effect(() => {
    const on = globe.layers.borders, shown = globe.showing, load = globe.surface === 'vector' ? loadBorders.coarse : loadBorders.fine, s = ++seq;
    if (globe.status !== 'ready' || !globe.scene) return;
    const g = globe.scene;
    if (!on) { o3?.set(null); globe.wake(); return; }
    if (!shown) return;
    if (untrack(() => globe.borderNote) !== BORDERS_NOTE) globe.borderNote = '';      // the last failure's words, while it is asked for again
    Promise.all([load(), import('../../scene'), import('../../scene/borders3d')]).then(([lines, m, b]) => {
      if (s !== seq) return;                       // switched off, or to another surface, while they were on their way
      o3 ??= b.makeBorders3D({ THREE: m.THREE, orbit3d: g.raw });
      o3.set(lines);
      globe.borderNote = BORDERS_NOTE;
      globe.wake();
    }, () => { if (s === seq) { o3?.set(null); lost(); globe.wake(); } });
  });
</script>
