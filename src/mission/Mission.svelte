<script lang="ts">
  /* The mission planner: a header, the map view with its clock over it, and the panel: the plan at a glance and the orbit now, then
     the plan's parts in tabs. Wide: the panel beside the view; narrow: under it, and the clock under the view rather than over it,
     where its two rows would hide the bottom of the Earth; on a tall phone the view stays at the top of the screen as the panel
     scrolls, so what a burn typed does is in sight. At the panel's top, how the plan is seen and edited: Simple mode's flat map, its
     burns in one plane and its steps, or Full mode's 3D view and every tool. */
  import { onMount } from 'svelte';
  import ThemeToggle from '../components/shell/ThemeToggle.svelte';
  import Tabs from '../components/ui/Tabs.svelte';
  import Segmented from '../components/ui/Segmented.svelte';
  import PlanSummary from './components/PlanSummary.svelte';
  import MapView from './components/MapView.svelte';
  import TimeBar from './components/TimeBar.svelte';
  import CraftPanel from './components/CraftPanel.svelte';
  import OrbitReadout from './components/OrbitReadout.svelte';
  import NodePanel from './components/NodePanel.svelte';
  import StepsPanel from './components/StepsPanel.svelte';
  import TargetPanel from './components/TargetPanel.svelte';
  import TripPanel from './components/TripPanel.svelte';
  import FullPullPanel from './components/FullPullPanel.svelte';
  import LagrangePanel from './components/LagrangePanel.svelte';
  import { link } from './state/link.svelte';
  import { MODE_TABS, view, type Mode, type PanelTab } from './state/view.svelte';
  import { simple } from './state/simple.svelte';
  import * as W from '../lib/text/mission/words';

  /* a link's plan, before the panels are made (state/link.svelte.ts); once the page is up, the address follows the plan */
  link.open(location.hash);
  onMount(() => { const a = link.watch(), b = simple.watch(); return () => { a(); b(); }; });

  let copied = $state<'idle' | 'copied' | 'failed'>('idle');
  let shown = 0;
  async function copy(): Promise<void> {
    copied = (await link.copy()) ? 'copied' : 'failed';
    clearTimeout(shown);
    shown = window.setTimeout(() => { copied = 'idle'; }, copied === 'copied' ? 2500 : 6000);
  }
  /* every tab's panel is kept in the page (keepMounted): a probe's request, a trip's answers and a link's restore run whichever is
     shown; each mode its own tabs (view.svelte.ts, MODE_TABS) */
  const TABS = $derived(MODE_TABS[view.mode].map(id => ({ id, label: W.TABS[id] })));
  const MODES = (['simple', 'full'] as const).map(m => ({ value: m, label: W.MODES[m], title: W.MODE_TITLES[m], id: 'mvmode-' + m }));

  const noteSay = $derived.by((): string => {
    const n = link.note;
    if (!n) return '';
    return n.kind === 'newer' ? W.linkNewer(n.typed) : n.kind === 'bad' ? W.linkBad(n.part, n.typed) : n.kind === 'small' ? W.linkSmall(n.id, n.failed) : W.linkLunar(n.key);
  });
</script>

<div class="mission">
  <header class="bar">
    <div class="id">
      <h1>{W.TITLE}</h1>
      <span class="chip">{W.TESTING}</span>
    </div>
    <nav class="tools">
      <button type="button" class="copy" id="mvcopy" title={W.LINK_COPY_TITLE} aria-label={copied === 'copied' ? W.LINK_COPIED : W.LINK_COPY} onclick={copy}>
        {#if copied === 'copied'}<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M3 8.5l3.2 3L13 4.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
        {:else}<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M6.6 9.4l2.8-2.8M7.2 4.6l1.1-1.1a2.6 2.6 0 0 1 3.7 3.7l-1.1 1.1M8.8 11.4l-1.1 1.1a2.6 2.6 0 0 1-3.7-3.7l1.1-1.1" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>{/if}
        <span class="long">{copied === 'copied' ? W.LINK_COPIED : W.LINK_COPY}</span>
      </button>
      <a class="back" href="./" title={W.BACK_TITLE}><span class="long">{W.BACK_TO_CONSOLE}</span><span class="short">{W.BACK_SHORT}</span> →</a>
      <ThemeToggle />
    </nav>
  </header>
  <p class="sr" aria-live="polite" id="mvcopy-say">{copied === 'copied' ? W.LINK_COPIED : copied === 'failed' ? W.LINK_COPY_FAILED : ''}</p>
  {#if copied === 'failed'}<p class="strip" id="mvcopy-failed">{W.LINK_COPY_FAILED}</p>{/if}
  {#if link.note}
    <div class="strip note" id="mvlink-note" role="status">
      <p>{noteSay}</p>
      <button type="button" onclick={() => link.dismiss()}>{W.LINK_DISMISS}</button>
    </div>
  {/if}
  <main class="body">
    <section class="view" aria-label={W.VIEW_LABEL}>
      <MapView />
      <div class="clock"><TimeBar /></div>
    </section>
    <aside class="panel">
      <div class="mode"><Segmented options={MODES} value={view.mode} label={W.MODE_LABEL} onchange={m => view.setMode(m as Mode)} /></div>
      <PlanSummary />
      <div class="readout"><OrbitReadout /></div>
      <div class="tabs">
        <Tabs tabs={TABS} value={view.tab} label={W.PANEL_TABS} variant="pill" keepMounted onchange={id => { view.tab = id as PanelTab; }}>
          {#snippet children(id)}
            {#if id === 'steps'}<StepsPanel />
            {:else if id === 'burns'}<NodePanel />
            {:else if id === 'craft'}<CraftPanel />
            {:else if id === 'target'}<TargetPanel />
            {:else if id === 'trip'}<TripPanel /><FullPullPanel />
            {:else}<LagrangePanel />{/if}
          {/snippet}
        </Tabs>
      </div>
      <details class="about">
        <summary>{W.ABOUT}</summary>
        <p class="model">{W.MODEL_NOTE}</p>
        <p class="model credit">{W.IMAGERY} {W.GCAT_CREDIT}</p>
      </details>
    </aside>
  </main>
</div>

<style>
  /* a column: the header, the note on a link when there is one, and the view and its panel in the rest of the screen */
  .mission { display: flex; flex-direction: column; height: 100dvh; background: var(--surface); color: var(--ink); }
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
  .copy {
    display: inline-flex; align-items: center; gap: var(--space-1); min-height: 32px; padding: 0 var(--space-2);
    border: 1px solid var(--chromerule); border-radius: var(--r-2); background: none; color: var(--chromeink); font: inherit; font-size: var(--fs-1);
    cursor: pointer; white-space: nowrap;
  }
  .copy:hover { background: var(--hover); }
  .short { display: none; }
  .strip { margin: 0; padding: var(--space-2) var(--space-4); font-size: var(--fs-1); line-height: var(--lh-body); color: var(--ink2); background: var(--panel); border-bottom: 1px solid var(--rule); }
  .note { display: flex; align-items: center; gap: var(--space-3); border-left: 3px solid var(--warn); }
  .note p { margin: 0; flex: 1; }
  .note button { flex: none; min-height: 32px; padding: 0 var(--space-3); border: 1px solid var(--rule); border-radius: var(--r-2); background: none; color: var(--ink); font: inherit; font-size: var(--fs-1); cursor: pointer; }
  .sr { position: absolute; width: 1px; height: 1px; margin: -1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  .body { flex: 1; display: grid; grid-template-columns: minmax(0, 1fr) clamp(340px, 30vw, 420px); min-height: 0; }
  .view { position: relative; min-height: 0; display: grid; grid-template-rows: 1fr auto; }
  .clock { position: absolute; left: 0; right: 0; bottom: 0; }
  .panel { overflow: auto; background: var(--panel); border-left: 1px solid var(--rule); }
  .readout { padding: var(--space-3) var(--space-4); border-bottom: 1px solid var(--rule); }
  .mode { padding: var(--space-3) var(--space-4) 0; }
  /* the tab row: five short names that fit the narrowest panel, scrolling in their own box where they cannot */
  .tabs :global([role='tablist']) { padding: var(--space-2) var(--space-3); background: var(--panel); border-bottom: 1px solid var(--rule); overflow-x: auto; scrollbar-width: none; }
  .tabs :global([role='tab']) { flex: none; padding: 0 var(--space-2); }
  .about { padding: var(--space-3) var(--space-4) var(--space-4); }
  .about summary { width: max-content; min-height: 28px; display: flex; align-items: center; font-size: var(--fs-1); color: var(--link); cursor: pointer; }
  .model { margin: var(--space-2) 0 0; font-size: var(--fs-0); color: var(--muted); line-height: var(--lh-body); }
  /* wide, the panel scrolls on its own: the tab row stays at its top as a tab's content scrolls under it */
  @media (min-width: 900px) { .tabs :global([role='tablist']) { position: sticky; top: 0; z-index: 1; } }
  @media (pointer: coarse) { .copy, .note button { min-height: var(--tap); min-width: var(--tap); justify-content: center; } .back { display: inline-flex; align-items: center; min-height: var(--tap); } .about summary { min-height: var(--tap); } }
  @media (max-width: 899px) {
    .mission { height: auto; min-height: 100dvh; }
    .body { flex: none; grid-template-columns: minmax(0, 1fr); }
    /* the map a row of its own height and the clock under it as tall as its rows wrap: the view as tall as both, so a clock in
       two rows never runs over the panel under it */
    .view { height: auto; min-height: 0; grid-template-rows: max(240px, 46vh) auto; }
    .clock { position: static; background: var(--void); }    /* the view's own black under it, in both themes */
    .panel { border-left: 0; overflow: visible; }
  }
  /* a tall phone or a tablet: the view and its clock stay at the top of the screen while the panel scrolls under them (svh: the
     screen's height with the browser's bars shown, so the view does not change size as they come and go) */
  @media (max-width: 899px) and (min-height: 700px) {
    .view { position: sticky; top: 0; z-index: 2; grid-template-rows: max(240px, 34svh) auto; }
  }
  @media (max-width: 559px) {
    h1 { font-size: var(--fs-3); white-space: nowrap; }
    .long { display: none; }
    .short { display: inline; }
    .tools { gap: var(--space-2); }
  }
  /* the smallest phones: the chip under the name, so the name, Copy link, the console's link and the theme share the row */
  @media (max-width: 420px) {
    .bar { padding: var(--space-1) var(--space-3); gap: var(--space-2); }
    .id { flex-direction: column; align-items: flex-start; gap: 0; }
    .chip { line-height: 1.3; }
    .tools { gap: 6px; }
  }
</style>
