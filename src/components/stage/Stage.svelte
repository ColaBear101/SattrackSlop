<script lang="ts">
  import { app } from '../../state/app.svelte';
  import { clock } from '../../state/clock.svelte';
  import { prefs, type StageTab } from '../../state/prefs.svelte';
  import { MASK } from '../../state/engine';
  import { compass } from '../../lib/text/fmt';
  import { latStr, lonStr } from '../../lib/observer';
  import { tzLabelAt } from '../../lib/places';
  import Tabs from '../ui/Tabs.svelte';
  import Button from '../ui/Button.svelte';
  import { ar } from '../ar/session.svelte';
  import { view } from '../../state/view.svelte';
  import Icon from '../ui/Icon.svelte';
  import { AR_DESK_LABEL, AR_DESK_TITLE, RAIL_HIDE, RAIL_SHOW } from '../../lib/text/view';
  import Globe from './Globe.svelte';

  /* The stage: the 3D globe, and the flat map of the ground track beside it as a tab. Both stay in the page, the one not
     chosen hidden, so the globe keeps its place and the map's key and readouts are there to be read. The readouts under the map (or beside it, L113)
     are the spacecraft's position and the look from the observer at the instant on the clock. */
  /* The map itself, its controls and its key's rows for the catalogue are a chunk of their own (L86), fetched the first time the tab is
     shown; a fetch that fails is tried again the next time. Until it is in, the map's box holds its place. */
  let M = $state.raw<typeof import('./map-chunk') | null>(null);
  $effect(() => { if (prefs.tab === 'map' && !M) import('./map-chunk').then(m => { M = m; }, () => {}); });
  const cur = $derived(app.sampleAt(clock.tick.ms));
  const nm = $derived(app.site.name);
  const pos = $derived(latStr(app.site.lat) + ' ' + lonStr(app.site.lon));
  /* [id of the value, id of the label, label, value] - the ids are the old page's */
  const items = $derived(!cur ? [] : [
    ['r-lat', '', 'Latitude', latStr(cur.lat)],
    ['r-lon', '', 'Longitude', lonStr(cur.lon)],
    ['r-alt', '', 'Altitude', cur.alt.toFixed(1) + ' km'],
    ['r-el', 'lbl-roel', 'Elevation @ ' + nm, cur.el.toFixed(2) + '°'],
    ['r-az', 'lbl-roaz', 'Azimuth @ ' + nm, cur.az.toFixed(1) + '° ' + compass(cur.az)],
    ['r-rng', '', 'Slant range', cur.rng.toFixed(0) + ' km']
  ] as [string, string, string, string][]);
</script>

<section class="stage" aria-label="Spacecraft position">
  <!-- The sky through the phone's camera: offered where the primary pointer is a finger, once the view is up (it is brought in before it is
       offered, never on the tap, so the tap can ask for the camera and the motion sensors itself). It sits in the row of the stage's tabs,
       so it is there on the map as well, and where there is no WebGL. The node is always in the page, hidden where it is not offered. -->
  <!-- the old page's first screen said that the written analysis is below ("Below ↓ Elements ... Terms"): a link to it here, in the stage's own row -->
  <a class="below" class:desk={ar.desk} href="#report">Report ↓</a>
  <div class="ar-slot">
    <!-- the answer panel folded away and back (L78): only where it sits beside the stage, 1100 px and wider -->
    <button type="button" class="railtoggle" aria-expanded={!view.railHidden} aria-controls="answer-body" aria-label={view.railHidden ? RAIL_SHOW : RAIL_HIDE}
            title={view.railHidden ? RAIL_SHOW : RAIL_HIDE} onclick={() => (view.railHidden = !view.railHidden)}>
      <Icon name={view.railHidden ? 'chevron-left' : 'chevron-right'} size={18} />
    </button>
    <!-- The radar on its own: the same sensors and the same plot as the AR view, with no camera asked for and no sky drawn over a picture. -->
    <Button id="radarbtn" size="sm" hidden={!ar.offered} aria-haspopup="dialog" aria-controls="arview" aria-label="Radar: where this phone points, with no camera"
            onclick={() => ar.openRadar()}>Radar</Button>
    <!-- on a desktop (L90) the same button opens the sky drawn on the screen, looked round with the mouse -->
    <Button id="arbtn" size="sm" hidden={!ar.offered && !ar.desk} aria-haspopup="dialog" aria-controls="arview"
            aria-label={ar.desk ? AR_DESK_LABEL : 'AR: the sky through the camera'}
            onclick={() => (ar.desk ? ar.openDesk() : ar.open())}><abbr title={ar.desk ? AR_DESK_TITLE : "augmented reality: the sky drawn over this phone's camera, where it points"}>AR</abbr></Button>
  </div>
  <Tabs tabs={[{ id: 'globe', label: 'Globe' }, { id: 'map', label: 'Map' }]} value={prefs.tab} label="View"
        variant="pill" keepMounted onchange={id => prefs.setTab(id as StageTab)}>
    {#snippet children(id)}
      {#if id === 'map'}
        <!-- the map's figure, which its full screen shows (L86), without the readouts -->
        <div class="mapfig">
        {#if M}<M.MapView />{:else}<div class="mapwrap"><div class="mapwait"></div></div>{/if}
        <ul class="legend" aria-label="Key">
          <li><i class="k track"></i> Sub-satellite track</li>
          <li><i class="k contact"></i> <span id="lbl-inview">In view from {nm} (el ≥ {MASK}°)</span></li>
          <li><i class="k dot"></i> <span id="lbl-sitepos">{nm} {pos}</span></li>
          <li><i class="k observer"></i> <span id="lbl-sitering">{nm} {MASK}° access circle</span></li>
          <li><i class="k fov"></i> Spacecraft footprint (ground above {MASK}°)</li>
          <li><i class="k night"></i> Sunlit / night side at the shown instant</li>
          {#if M}<M.MapKey />{/if}
        </ul>
        <dl class="readouts">
          {#each items as [id, lid, k, v] (id)}<div><dt class="eyebrow" id={lid || undefined}>{k}</dt><dd class="mono" class:hot={id === 'r-el' && !!cur && cur.el >= MASK} {id}>{v}</dd></div>{/each}
        </dl>
        </div>
      {:else}
        <Globe />
      {/if}
    {/snippet}
  </Tabs>
</section>

<style>
  .stage { position: relative; padding: var(--space-4); min-width: 0; }
  .ar-slot { position: absolute; top: var(--space-4); right: var(--space-4); z-index: 3; display: flex; gap: var(--space-2); }
  .below { position: absolute; top: var(--space-4); right: calc(var(--space-4) + 56px); z-index: 3; display: inline-flex; align-items: center; min-height: 32px; padding: 0 var(--space-3); border-radius: var(--r-2); color: var(--ink2); font-size: var(--fs-1); font-weight: 500; text-decoration: none; }
  .below:hover { background: var(--hover); color: var(--ink); }
  /* where a finger is the pointer the Radar button is offered beside AR (src/components/ar/session.svelte.ts), and the link makes room for it */
  @media (pointer: coarse) { .below { min-height: var(--tap); right: calc(var(--space-4) + 56px + 60px); } }
  .ar-slot :global(abbr) { text-decoration: none; cursor: inherit; }
  .railtoggle {
    display: none; align-items: center; justify-content: center; width: 32px; height: 32px; padding: 0; border-radius: var(--r-2);
    border: 1px solid var(--rule); background: var(--panel); color: var(--ink2); cursor: pointer;
  }
  .railtoggle:hover { background: var(--hover); color: var(--ink); }
  @media (min-width: 1100px) { .railtoggle { display: inline-flex; } }
  /* a desktop's AR button (L90) sits beside the panel's toggle, and the link makes room for both */
  @media (min-width: 1100px) { .below.desk { right: calc(var(--space-4) + 56px + 52px); } }
  .ar-slot :global(.btn[hidden]) { display: none; }
  .mapwait { width: 100%; max-width: var(--map-max, calc(66dvh * 2)); margin-inline: auto; aspect-ratio: 2 / 1; border-radius: var(--r-2); background: var(--ocean); }
  /* the map's figure full screen (L86): the map as large as the screen leaves it over its controls, its key and the timeline bar (--tbar) */
  .mapfig:fullscreen {
    display: flex; flex-direction: column; justify-content: center; padding: var(--space-4) var(--space-4) calc(var(--space-3) + var(--tbar, 0px));
    background: var(--surface); overflow: auto; --map-max: max(320px, calc((100dvh - var(--tbar, 0px) - 150px) * 2));
  }
  /* a short screen (a phone on its side): the map and its controls take the height, and the key is scrolled to under them */
  @media (max-height: 520px) { .mapfig:fullscreen { justify-content: flex-start; --map-max: max(320px, calc((100dvh - var(--tbar, 0px) - 70px) * 2)); } }
  .mapfig:fullscreen .readouts { display: none; }
  .legend { display: flex; flex-wrap: wrap; gap: var(--space-2) var(--space-5); list-style: none; margin: var(--space-3) 0; padding: 0; font-size: var(--fs-1); color: var(--ink2); }
  .k { display: inline-block; width: 18px; height: 3px; border-radius: 2px; vertical-align: middle; margin-right: var(--space-2); }
  .k.track { background: var(--track); } .k.contact { background: var(--contact); height: 4px; }
  .k.observer { background: transparent; border-top: 2px dashed var(--observer); height: 0; }
  .k.fov { background: transparent; border-top: 2px solid var(--fov); height: 0; }
  .k.dot { width: 10px; height: 10px; border-radius: 50%; background: var(--observer); }
  .k.night { width: 14px; height: 10px; border-radius: 2px; background: linear-gradient(90deg, var(--swday) 50%, var(--swnight) 50%); border: 1px solid var(--rule); }
  .readouts dd.hot { color: var(--contact); }
  .readouts {
    display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: var(--space-3) var(--space-4); margin: 0;
    padding: var(--space-4); border: 1px solid var(--rule); border-radius: var(--r-3); background: var(--panel);
  }
  .readouts dd { margin: 2px 0 0; font-size: var(--fs-2); }
  @media (max-width: 719px) {
    .stage { padding: var(--space-3); }
    .ar-slot { top: var(--space-3); right: var(--space-3); }
    .below { top: var(--space-3); right: calc(var(--space-3) + 52px); }
    @media (pointer: coarse) { .below { right: calc(var(--space-3) + 52px + 60px); } }
    /* on a 320 px phone the link is a little narrower and a little nearer to the buttons, to keep clear of the Map tab */
    @media (pointer: coarse) and (max-width: 340px) { .below { padding: 0 var(--space-2); right: calc(var(--space-3) + 52px + 56px); } }
    .readouts { grid-template-columns: repeat(3, minmax(0, 1fr)); padding: var(--space-3); gap: var(--space-3) var(--space-2); }
    .readouts .eyebrow { letter-spacing: .06em; }
  }

  /* The stage in a cell of a set size (L113): the wide layout, and any width beside the planner's drawer (App.svelte makes the cell the
     container named "stage"; there is none in one column, and none of this applies). What is under the tabs takes all the cell has left,
     whatever the tabs' height (they are taller under a finger), so the globe ends at the stage's padding above the transport. */
  @container stage (min-width: 0) {
    .stage { height: 100%; padding-bottom: 0; display: flex; flex-direction: column; }
    .stage > :global(.tabs) { flex: 1; min-height: 0; display: flex; flex-direction: column; }
    .stage > :global(.tabs > .panel) { flex: 1; min-height: 0; display: grid; grid-template: minmax(0, 1fr) / minmax(0, 1fr); }
    /* two limits: the scene's lens is fixed up and down, so in a globe over 1.5 times as tall as wide (a monitor on its end) the Earth's sides
       would be cut off; and in a window under 600 px tall, where the console is taller than the window, the globe still ends inside it */
    .stage :global(.viewport) { height: auto; min-height: 340px; max-height: max(340px, min(140cqw, calc(100dvh - var(--bar-h) - 64px))); margin-bottom: var(--space-4); }

    /* The map is 2:1, so it is as wide as the stage or as tall as what is left over its key and readouts, whichever comes first: its cell is
       measured (a container of its own) and the picture is the largest that fits it. The cell is never taller than the map at the stage's
       width (what is over goes to the rows under it), and when the key grows long it is not less than --least: the stage's height less the tabs
       and the padding (64 px) and 176 for the rows under it. Past that the stage scrolls, and the last row, an empty box, is the stage's padding
       under what is scrolled to. The key and the controls share a row. */
    .mapfig:not(:fullscreen) {
      --wide: calc(50cqw - var(--space-4)); --least: calc(100cqh - 240px); display: grid; gap: var(--space-2) var(--space-4);
      grid-template: 'map map' minmax(min(var(--wide), var(--least)), var(--wide)) 'key ctl' auto 'read read' auto 'end end' var(--space-2) / minmax(0, 1fr) auto;
    }
    .mapfig:not(:fullscreen)::after { content: ''; grid-area: end; }
    .mapfig:not(:fullscreen) > :global(.mapwrap) { grid-area: map; max-width: none; container-type: size; }
    .mapfig:not(:fullscreen) > :global(.mapwrap > canvas), .mapfig:not(:fullscreen) .mapwait { width: min(100cqw, 200cqh); max-width: none; margin-inline: auto; }
    .mapfig:not(:fullscreen) > :global(.mapctl) { grid-area: ctl; align-items: center; width: auto; max-width: none; margin: 0; }
    .mapfig:not(:fullscreen) .legend { grid-area: key; margin: 0; gap: var(--space-1) var(--space-4); align-content: center; }
    .mapfig:not(:fullscreen) .readouts { grid-area: read; align-content: center; padding: var(--space-2) var(--space-4); }
    .mapfig:not(:fullscreen) .readouts dt { overflow-wrap: anywhere; }   /* an observer's name of one long word stays in its column */
    /* beside the drawer of a narrow window the map has the stage's whole width, as it always had, and the stage scrolls to what is under it */
    @media (max-width: 1099px) { .mapfig:not(:fullscreen) { --least: var(--wide); } }
  }
  /* the six side by side, each as wide as its words */
  @container stage (min-width: 700px) { .mapfig:not(:fullscreen) .readouts { grid-template-columns: repeat(6, auto); justify-content: space-between; } }
  /* a stage taller than wide: what is over stays under the readouts, or the key would stand far from its map */
  @container stage (max-aspect-ratio: 1/1) { .mapfig:not(:fullscreen) { align-content: start; } }
  /* a stage about twice as wide as tall (the answer panel folded away, mostly) has room at the map's side: the controls, the readouts and the
     key go there, in what the map at its full height leaves, and the map has the height. The key is last and may run past its row: the map
     keeps its size, and the stage scrolls to the key's end */
  @container stage (min-aspect-ratio: 39/20) and (min-height: 520px) {
    .mapfig:not(:fullscreen) { grid-template: 'map ctl' auto 'map read' auto 'map key' minmax(0, 1fr) 'end end' var(--space-2) / minmax(0, 1fr) clamp(200px, calc(100cqw - 200cqh + 80px), 300px); }
    .mapfig:not(:fullscreen) > :global(.mapctl) { padding-top: var(--space-2); }
    .mapfig:not(:fullscreen) .legend { flex-direction: column; flex-wrap: nowrap; align-content: normal; align-self: start; padding-bottom: var(--space-4); }
    .mapfig:not(:fullscreen) .readouts { grid-template-columns: repeat(2, minmax(0, 1fr)); justify-content: normal; padding: var(--space-3); }
    .mapfig:not(:fullscreen) .readouts .eyebrow { letter-spacing: .06em; }
    .mapfig:not(:fullscreen) .readouts dd { white-space: nowrap; }       /* "101.3° ESE" is 5 px wider than its column, and the gap takes it */
  }
</style>
