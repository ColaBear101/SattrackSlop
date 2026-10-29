<script lang="ts">
  /* The mission planner: a header, the map view with its clock over it, and the panel. Wide: the panel beside the view; narrow:
     under it, and the clock under the view rather than over it, where its two rows would hide the bottom of the Earth. */
  import ThemeToggle from '../components/shell/ThemeToggle.svelte';
  import MapView from './components/MapView.svelte';
  import TimeBar from './components/TimeBar.svelte';
  import CraftPanel from './components/CraftPanel.svelte';
  import OrbitReadout from './components/OrbitReadout.svelte';
  import NodePanel from './components/NodePanel.svelte';
  import TargetPanel from './components/TargetPanel.svelte';
  import TripPanel from './components/TripPanel.svelte';
  import FullPullPanel from './components/FullPullPanel.svelte';
  import LagrangePanel from './components/LagrangePanel.svelte';
  import * as W from '../lib/text/mission/words';
</script>

<div class="mission">
  <header class="bar">
    <div class="id">
      <h1>{W.TITLE}</h1>
      <span class="chip">{W.TESTING}</span>
    </div>
    <nav class="tools">
      <a class="back" href="./" title={W.BACK_TITLE}><span class="long">{W.BACK_TO_CONSOLE}</span><span class="short">{W.BACK_SHORT}</span> →</a>
      <ThemeToggle />
    </nav>
  </header>
  <main class="body">
    <section class="view" aria-label={W.VIEW_LABEL}>
      <MapView />
      <div class="clock"><TimeBar /></div>
    </section>
    <aside class="panel">
      <div class="readout"><OrbitReadout /></div>
      <NodePanel />
      <TripPanel />
      <FullPullPanel />
      <LagrangePanel />
      <TargetPanel />
      <CraftPanel />
      <p class="model">{W.MODEL_NOTE}</p>
      <p class="model credit">{W.IMAGERY} {W.GCAT_CREDIT}</p>
    </aside>
  </main>
</div>

<style>
  .mission { display: grid; grid-template-rows: auto 1fr; height: 100dvh; background: var(--surface); color: var(--ink); }
  .bar {
    display: flex; align-items: center; justify-content: space-between; gap: var(--space-3); padding: var(--space-2) var(--space-4);
    background: var(--chrome); color: var(--chromeink); border-bottom: 1px solid var(--chromerule); min-height: 52px;
  }
  .id { display: flex; align-items: baseline; gap: var(--space-2); }
  h1 { margin: 0; font: 600 var(--fs-4)/1.2 var(--font-head); }
  .chip { padding: 0 var(--space-2); border: 1px solid var(--chromerule); border-radius: var(--r-pill); font-size: var(--fs-0); color: var(--muted); }
  .tools { display: flex; align-items: center; gap: var(--space-3); }
  .back { color: var(--link); font-size: var(--fs-1); text-decoration: none; white-space: nowrap; }
  .back:hover { text-decoration: underline; }
  .short { display: none; }
  .body { display: grid; grid-template-columns: minmax(0, 1fr) clamp(340px, 30vw, 420px); min-height: 0; }
  .view { position: relative; min-height: 0; display: grid; grid-template-rows: 1fr auto; }
  .clock { position: absolute; left: 0; right: 0; bottom: 0; }
  .panel { overflow: auto; background: var(--panel); border-left: 1px solid var(--rule); }
  .readout { padding: var(--space-4); border-bottom: 1px solid var(--rule); }
  .model { margin: 0; padding: var(--space-4); font-size: var(--fs-0); color: var(--muted); line-height: var(--lh-body); }
  .credit { padding-top: 0; }
  @media (max-width: 899px) {
    .mission { height: auto; min-height: 100dvh; }
    .body { grid-template-columns: minmax(0, 1fr); }
    .view { height: 58vh; min-height: 320px; }
    .clock { position: static; background: var(--void); }    /* the view's own black under it, in both themes */
    .panel { border-left: 0; overflow: visible; }
  }
  @media (max-width: 559px) {
    h1 { font-size: var(--fs-3); white-space: nowrap; }
    .long { display: none; }
    .short { display: inline; }
  }
</style>
