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
     chosen hidden, so the globe keeps its place and the map's key and readouts are there to be read. The readouts under the map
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
        <!-- the map's figure, which its full screen shows (L86) -->
        <div class="mapfig">
        {#if M}<M.MapView />{:else}<div class="mapwait"></div>{/if}
        <ul class="legend" aria-label="Key">
          <li><i class="k track"></i> Sub-satellite track</li>
          <li><i class="k contact"></i> <span id="lbl-inview">In view from {nm} (el ≥ {MASK}°)</span></li>
          <li><i class="k dot"></i> <span id="lbl-sitepos">{nm} {pos}</span></li>
          <li><i class="k observer"></i> <span id="lbl-sitering">{nm} {MASK}° access circle</span></li>
          <li><i class="k fov"></i> Spacecraft footprint (ground above {MASK}°)</li>
          <li><i class="k night"></i> Sunlit / night side at the shown instant</li>
          {#if M}<M.MapKey />{/if}
        </ul>
        </div>
        <dl class="readouts">
          {#each items as [id, lid, k, v] (id)}<div><dt class="eyebrow" id={lid || undefined}>{k}</dt><dd class="mono" class:hot={id === 'r-el' && !!cur && cur.el >= MASK} {id}>{v}</dd></div>{/each}
        </dl>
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
  /* wide: the stage sits between the bar and the transport, so the map is as large as leaves room for its legend
     and readouts (about 250 px of them, the tabs and the padding) without the stage having to scroll */
  @media (min-width: 1100px) { .stage { --map-max: max(420px, calc((100dvh - var(--bar-h) - var(--transport-h) - 250px) * 2)); } }
  .mapwait { width: 100%; max-width: var(--map-max, calc(66dvh * 2)); margin-inline: auto; aspect-ratio: 2 / 1; border-radius: var(--r-2); background: var(--ocean); }
  /* the map's figure full screen (L86): the map as large as the screen leaves it over its controls, its key and the timeline bar (--tbar) */
  .mapfig:fullscreen {
    display: flex; flex-direction: column; justify-content: center; padding: var(--space-4) var(--space-4) calc(var(--space-3) + var(--tbar, 0px));
    background: var(--surface); overflow: auto; --map-max: max(320px, calc((100dvh - var(--tbar, 0px) - 150px) * 2));
  }
  /* a short screen (a phone on its side): the map and its controls take the height, and the key is scrolled to under them */
  @media (max-height: 520px) { .mapfig:fullscreen { justify-content: flex-start; --map-max: max(320px, calc((100dvh - var(--tbar, 0px) - 70px) * 2)); } }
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
</style>
