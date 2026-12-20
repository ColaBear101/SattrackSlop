<script lang="ts">
  import { sgp4Track } from '../../lib/core/propagator';
  import type { Tle, Track } from '../../lib/types';
  import { alsoLabelTitle } from '../../lib/text/also';
  import { also } from '../../state/also.svelte';
  import { app } from '../../state/app.svelte';
  import { BODY, MASK, getObs, satellite } from '../../state/engine';
  import type { Also3D, AlsoSat } from '../../scene/also3d';
  import { globe } from './globe-state.svelte';

  /** a press on a name puts it on screen (the console); the embed's names are a picture */
  let { press = true }: { press?: boolean } = $props();

  /* The globe's part of the spacecraft shown with the one on screen (CHANGES-FROM-LEGACY.md, L104): nothing on the page, only an effect.
     The store's list, flown, handed to the scene's overlay (scene/also3d.ts) whenever it changes, once a globe is drawing; the overlay's
     module is fetched only when there is one to draw. A component that is mounted once and draws nothing (./also-chunk.ts attach), since
     an effect of its own outside one ($effect.root) would put that part of Svelte in the runtime the entry carries. */

  let o3: Also3D | null = null;
  let loading: Promise<void> | null = null;
  /* one propagator a set: the same lines are the same track, so a list that only grew keeps the ones it had */
  const tracks = new Map<string, { key: string; track: Track }>();
  function trackOf(e: Tle): Track {
    const key = e.l1 + e.l2, had = tracks.get(e.satnum);
    if (had && had.key === key) return had.track;
    const track = sgp4Track(BODY, e, satellite);
    tracks.set(e.satnum, { key, track });
    return track;
  }
  let latest: AlsoSat[] = [];

  $effect(() => {
    const items = also.items, on = app.current?.name ?? '';
    if (globe.status !== 'ready' || !globe.scene) return;
    latest = items.map(it => ({ satnum: it.satnum, name: it.name, colour: it.colour, title: press ? alsoLabelTitle(it.name, on) : '', track: trackOf(it.entry) }));
    if (o3) { o3.set(latest); globe.wake(); return; }
    if (!latest.length) return;
    const g = globe.scene;
    /* three.js is the scene's (its chunk is in by now), handed to the overlay so that it imports nothing of the scene's */
    loading ??= Promise.all([import('../../scene'), import('../../scene/also3d')]).then(([s, m]) => {
      o3 = m.makeAlso3D({
        THREE: s.THREE, orbit3d: g.raw, body: BODY, obs: getObs, mask: MASK,
        inView: '#CE801A',                         // the scene's own in-view orange: the globe keeps its palette in both themes (orbit3d's SPACE)
        onPress: press ? n => { also.swap(n); } : null
      });
    }, () => { loading = null; });
    void loading.then(() => { if (o3) { o3.set(latest); globe.wake(); } });
  });
</script>
