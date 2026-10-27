<script lang="ts">
  /* The map view: the canvas the scene draws in, the labels over it, and the focus switch. The scene is made once the canvas is
     in the page and fed the trajectory whenever the plan changes; it draws on demand. */
  import { onMount } from 'svelte';
  import Segmented from '../../components/ui/Segmented.svelte';
  import { MissionScene, type SceneColors } from '../scene/scene';
  import { plan } from '../state/plan.svelte';
  import { clock } from '../state/clock.svelte';
  import { view, type Focus } from '../state/view.svelte';
  import { dvMag } from '../../lib/mission/node';
  import * as W from '../../lib/text/mission/words';
  import { HANDLE_COLORS, NODE_COLOR } from './palette';

  let canvas: HTMLCanvasElement;
  let overlay: HTMLDivElement;
  let scene: MissionScene | null = null;

  function colors(): SceneColors {
    const s = getComputedStyle(document.documentElement);
    const v = (n: string, f: string) => s.getPropertyValue(n).trim() || f;
    /* the console's palette over its globe: cyan is the track; the Moon's arcs and the planned path take the observer's and the
       contact colours, which read on the dark view in both themes */
    /* the handles in KSP's colours (palette.ts); the nodes in the planned path's orange */
    return {
      earthArc: '#17A3CC', moonArc: '#E2557E', planned: '#CE801A', marker: '#F2F7FA', soi: v('--ink2', '#AEBFC8'), moonOrbit: '#8096A1',
      node: NODE_COLOR, handleP: HANDLE_COLORS.p, handleN: HANDLE_COLORS.n, handleR: HANDLE_COLORS.r
    };
  }

  onMount(() => {
    try {
      scene = new MissionScene(canvas, overlay, () => clock.exact(), colors());
    } catch (e) {
      console.error(e);
      view.webgl = false;
      return;
    }
    /* the gizmo's clicks and drags are the plan's edits */
    scene.setNodeEvents({
      select: id => plan.select(id),
      add: t => plan.add(t),
      dv: id => plan.node(id)?.dv ?? null,
      setDv: (id, dv) => plan.setDv(id, dv),
      setTime: (id, t) => plan.setTime(id, t),
      patch: id => plan.patch(id),
      fine: () => plan.fine
    });
    /* the browser tests' way in, only when they ask for it before the page loads (as the console's __GT_TEST__) */
    const w = window as unknown as { __MISSION_TEST__?: boolean; __mission?: unknown };
    if (w.__MISSION_TEST__) w.__mission = { scene, plan, clock };
    const mo = new MutationObserver(() => scene?.setColors(colors()));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => { mo.disconnect(); scene?.dispose(); scene = null; };
  });

  $effect(() => { const tr = plan.trajectory; scene?.setTrajectory(tr); });
  /* the nodes, numbered in time order as the panel lists them */
  $effect(() => {
    const number = new Map(plan.ordered.map(o => [o.node.id, o.number]));
    scene?.setNodes(plan.nodes.map((n, i) => ({ id: n.id, index: i, label: W.nodeLabel(number.get(n.id) ?? i + 1, dvMag(n.dv)) })), plan.selected);
  });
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
  /* a node's label below its marker, where the orbit it starts has its Pe or Ap label above (a burn at an apse puts both there) */
  .labels :global(.mlabel-node) { margin: 7px 0 0 10px; color: #F0A040; }
  .focus { position: absolute; top: var(--space-2); left: var(--space-2); }
  .nogl { position: absolute; inset: auto var(--space-4) var(--space-4); margin: 0; color: #DCE8EE; font-size: var(--fs-1); }
</style>
