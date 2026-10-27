<script lang="ts">
  /* The map view: the canvas the scene draws in, the labels over it, and the focus switch. The scene is made once the canvas is
     in the page and fed the trajectory whenever the plan changes; it draws on demand. */
  import { onMount } from 'svelte';
  import Segmented from '../../components/ui/Segmented.svelte';
  import { MissionScene, type SceneColors } from '../scene/scene';
  import { plan } from '../state/plan.svelte';
  import { clock } from '../state/clock.svelte';
  import { view, type Focus } from '../state/view.svelte';
  import * as W from '../../lib/text/mission/words';

  let canvas: HTMLCanvasElement;
  let overlay: HTMLDivElement;
  let scene: MissionScene | null = null;

  function colors(): SceneColors {
    const s = getComputedStyle(document.documentElement);
    const v = (n: string, f: string) => s.getPropertyValue(n).trim() || f;
    /* the console's palette over its globe: cyan is the track; the Moon's arcs and the planned path take the observer's and the
       contact colours, which read on the dark view in both themes */
    return { earthArc: '#17A3CC', moonArc: '#E2557E', planned: '#CE801A', marker: '#F2F7FA', soi: v('--ink2', '#AEBFC8'), moonOrbit: '#8096A1' };
  }

  onMount(() => {
    try {
      scene = new MissionScene(canvas, overlay, () => clock.exact(), colors());
    } catch (e) {
      console.error(e);
      view.webgl = false;
      return;
    }
    const mo = new MutationObserver(() => scene?.setColors(colors()));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => { mo.disconnect(); scene?.dispose(); scene = null; };
  });

  $effect(() => { const tr = plan.trajectory; scene?.setTrajectory(tr); });
  $effect(() => { void clock.now; scene?.request(); });
  $effect(() => { const f = view.focus; scene?.setFocus(f); });

  const FOCI: { value: Focus; label: string }[] = [
    { value: 'earth', label: W.FOCUS_NAMES.earth }, { value: 'moon', label: W.FOCUS_NAMES.moon }, { value: 'craft', label: W.FOCUS_NAMES.craft }
  ];
</script>

<div class="map" role="img" aria-label={W.VIEW_LABEL}>
  <canvas bind:this={canvas} id="mvcanvas"></canvas>
  <div class="labels" bind:this={overlay}></div>
  {#if !view.webgl}<p class="nogl">{W.NO_WEBGL}</p>{/if}
  <div class="focus">
    <Segmented options={FOCI} value={view.focus} label={W.FOCUS} tone="space" size="sm" onchange={v => (view.focus = v as Focus)} />
  </div>
</div>

<style>
  .map { position: relative; width: 100%; height: 100%; min-height: 240px; background: var(--void); overflow: hidden; }
  canvas { display: block; width: 100%; height: 100%; touch-action: none; }
  .labels { position: absolute; inset: 0; pointer-events: none; }
  .labels :global(.mlabel) {
    position: absolute; left: 0; top: 0; transform-origin: 0 0; white-space: nowrap; pointer-events: none;
    margin: -8px 0 0 8px; padding: 1px 5px; border-radius: var(--r-1);
    font: 500 var(--fs-0)/1.3 var(--font-mono); color: #DCE8EE; background: rgba(5, 9, 12, .62);
  }
  .labels :global(.mlabel[hidden]) { display: none; }
  .labels :global(.mlabel-body) { color: #F2F7FA; font-family: var(--font-sans); font-weight: 600; }
  .focus { position: absolute; top: var(--space-2); left: var(--space-2); }
  .nogl { position: absolute; inset: auto var(--space-4) var(--space-4); margin: 0; color: #DCE8EE; font-size: var(--fs-1); }
</style>
