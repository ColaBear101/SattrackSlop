<script lang="ts">
  import { onMount } from 'svelte';
  import { app } from '../state/app.svelte';
  import { clock } from '../state/clock.svelte';
  import { prefs, type StageTab } from '../state/prefs.svelte';
  import { readUrl } from '../state/url';
  import { MASK } from '../state/engine';
  import { compass, iso } from '../lib/text/fmt';
  import { tzAt, tzLabelAt } from '../lib/places';
  import { latStr, lonStr } from '../lib/observer';
  import { KEY_TRACK, KEY_FOOT, keySite, keyView } from '../lib/text/view';
  import { readEmbed, consoleUrl, embedModel } from '../lib/embed/link';
  import {
    EMBED_CONSOLE, EMBED_CONSOLE_TITLE, EMBED_CREDITS, EMBED_MODEL, EMBED_LOADING, EMBED_NIGHT, EMBED_KEY, EMBED_TABS, EMBED_VIEWS, EMBED_READOUTS,
    EMBED_ZOOM, EMBED_ZOOM_IN, EMBED_ZOOM_OUT, embedLookTitle, embedReadoutsLabel
  } from '../lib/text/embed';
  import Globe from '../components/stage/Globe.svelte';
  import { globe } from '../components/stage/globe-state.svelte';
  import Icon from '../components/ui/Icon.svelte';

  /* The embed (CHANGES-FROM-LEGACY.md, L102): the console's own globe and map, filling the frame, for one spacecraft, and only what the
     embed's author chose around them (src/lib/embed/link.ts says the words of the address). The console's stores read the rest of the
     address as a link to the console is read: the spacecraft, the window, the site and the tab, and the globe's layers, trail, camera,
     surface and colouring (L96). Nothing is kept: src/embed/memory.ts gave this page a storage of its own before the stores started. */
  const own = readEmbed(location.search);
  const ui = new Set(own.ui);
  const linked = readUrl();
  if (own.theme !== 'auto') prefs.setTheme(own.theme);
  if (own.speed !== 1) clock.setRate(own.speed);
  /* the console names a linked position "Linked site"; the embed's author may name it, and give its zone for the local clock */
  if (linked.site && (own.place || own.zone)) {
    app.applySite({ lat: linked.site.lat, lon: linked.site.lon, name: own.place ?? 'Linked site', zone: own.zone }, { persist: false, reanalyze: false });
  }

  /* the map is the console's map chunk, fetched the first time it is shown, as the console fetches it */
  let M = $state.raw<typeof import('../components/stage/map-chunk') | null>(null);
  $effect(() => { if (prefs.tab === 'map' && !M) import('../components/stage/map-chunk').then(m => { M = m; }, () => {}); });
  /* the spacecraft shown with it (L104): `also=`, drawn on the globe by the console's own chunk (the map asks for it itself); their names
     are a picture here, as nothing else on the page changes which spacecraft is shown */
  if (/[?&]also=/.test(location.search)) import('../components/stage/also-chunk').then(m => m.attach(false, false), () => {});

  /* what the reader may choose, each on its own: the view (the camera row), the layers, the picture (the tabs), full screen and zoom */
  const tabs = ui.has('tabs');
  const views = ui.has('views');
  const lays = ui.has('layers');
  const full = ui.has('full');
  const card = ui.has('card');
  const zoom = ui.has('zoom');
  const ctl = views || lays || full;
  const tabIds: StageTab[] = ['globe', 'map'];
  function onTabKey(e: KeyboardEvent) {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight' && e.key !== 'Home' && e.key !== 'End') return;
    e.preventDefault();
    const next: StageTab = e.key === 'Home' ? 'globe' : e.key === 'End' ? 'map' : prefs.tab === 'globe' ? 'map' : 'globe';
    prefs.setTab(next);
    document.getElementById('etab-' + next)?.focus();
  }

  const entry = $derived(app.entry);
  /* the credit a model's licence asks for, at the foot while the close-up shows the model (the card's own credit is not shown here) */
  const credit = $derived.by(() => {
    if (globe.mode !== 'close' && globe.mode !== 'onboard') return null;
    const m = entry ? embedModel(entry.satnum) : null;
    return m ? EMBED_CREDITS[m.id] ?? null : null;
  });
  const nm = $derived(app.site.name);
  const cur = $derived(ui.has('readouts') ? app.sampleAt(clock.tick.ms) : null);
  const reads = $derived.by(() => {
    if (!cur) return [];
    const v: Record<string, string> = {
      lat: latStr(cur.lat), lon: lonStr(cur.lon), alt: cur.alt.toFixed(1) + ' km', el: cur.el.toFixed(2) + '°',
      az: cur.az.toFixed(1) + '° ' + compass(cur.az), rng: cur.rng.toFixed(0) + ' km'
    };
    return EMBED_READOUTS.map(([k, label]) => [k, label, v[k]!] as const);
  });

  /* the map's clock: the console shows the map's own only in full screen, where the timeline bar's are not, so the embed says it under the
     map, as the globe's says it over the globe */
  const mapClock = $derived.by(() => {
    if (!ui.has('clock') || prefs.tab !== 'map') return '';
    const ms = clock.tick.ms;
    return iso(new Date(ms)).replace('Z', '') + ' UTC · ' + iso(new Date(ms + tzAt(app.site, ms) * 3600000)).replace('Z', '').slice(11) + ' ' + tzLabelAt(app.site, ms);
  });

  /* The link to the whole console carries the address as it is when it is followed: the stores rewrite it as the reader changes the view */
  let href = $state('');
  const relink = (e: Event) => { (e.currentTarget as HTMLAnchorElement).href = consoleUrl(location.origin, location.search); };
  onMount(() => { href = consoleUrl(location.origin, location.search); });

  /* Without the choice of view the globe is a picture in somebody's page: the wheel scrolls that page, as it would over a picture, and
     only a pinch or a held Ctrl zooms the globe. With it, the wheel is the globe's, as on the console: how near is part of the view. */
  let through = false;
  function wheel(e: WheelEvent) { if (!views && !through && !e.ctrlKey) e.stopPropagation(); }

  /* The reader's zoom (ui=zoom): + and − turn the globe's own wheel, two notches a press, so the scene zooms as it zooms for a wheel (the
     range in the free and the satellite cameras, the close-up's distance, POV's lens; the onboard camera's lens is fixed, so there the
     buttons are hidden), and the console's scene is not changed for it. */
  function zoomBy(dir: 1 | -1) {
    const c = document.getElementById('globe');
    if (!c) return;
    through = true;
    try { for (let i = 0; i < 2; i++) c.dispatchEvent(new WheelEvent('wheel', { deltaY: dir * 100, bubbles: true, cancelable: true })); }
    finally { through = false; }
  }
  /* the buttons sit in the globe's own box, so they are there when the console's full-screen button shows that box alone */
  function intoView(node: HTMLElement) { node.parentElement?.querySelector('.viewport')?.appendChild(node); }
</script>

<div class="embed" class:noclock={!ui.has('clock')} class:nokey={!ui.has('key')} class:noctl={!ctl}
     class:noviews={!views} class:nolayers={!lays} class:nofull={!full} class:nocard={!card} class:nologos={!ui.has('logos')}>
  {#if tabs}
    <div class="tabs" role="tablist" aria-label={EMBED_TABS}>
      {#each EMBED_VIEWS as [id, label] (id)}
        <button type="button" role="tab" id={'etab-' + id} aria-controls={'epic-' + id} aria-selected={prefs.tab === id}
                tabindex={prefs.tab === id ? 0 : -1} onclick={() => prefs.setTab(id as StageTab)} onkeydown={onTabKey}>
          <Icon name={id === 'map' ? 'map' : 'globe'} size={14} />{label}
        </button>
      {/each}
    </div>
  {/if}

  <!-- the globe is made only where it can be shown: a map alone never fetches the scene -->
  {#if prefs.tab === 'globe' || tabs}
    <div class="pic" id="epic-globe" role={tabs ? 'tabpanel' : undefined} aria-labelledby={tabs ? 'etab-globe' : undefined}
         hidden={prefs.tab !== 'globe'} onwheelcapture={wheel}>
      <Globe />
      {#if zoom}
        <div class="zoom" role="group" aria-label={EMBED_ZOOM} hidden={globe.mode === 'onboard'} use:intoView>
          <button type="button" id="ezoomin" aria-label={EMBED_ZOOM_IN} title={EMBED_ZOOM_IN} onclick={() => zoomBy(-1)}>
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 5v14M5 12h14" /></svg>
          </button>
          <button type="button" id="ezoomout" aria-label={EMBED_ZOOM_OUT} title={EMBED_ZOOM_OUT} onclick={() => zoomBy(1)}>
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 12h14" /></svg>
          </button>
        </div>
      {/if}
    </div>
  {/if}
  {#if prefs.tab === 'map' || tabs}
    <div class="pic map" id="epic-map" role={tabs ? 'tabpanel' : undefined} aria-labelledby={tabs ? 'etab-map' : undefined}
         hidden={prefs.tab !== 'map'}>
      <div class="mapbox"><div class="mapin">{#if M}<M.MapView />{/if}</div></div>
      {#if mapClock}<p class="mclock mono" id="emapclock">{mapClock}</p>{/if}
      {#if ui.has('key')}
        <ul class="mkey" aria-label={EMBED_KEY}>
          {#if globe.trail !== 'off'}
            <li><i class="k track"></i>{KEY_TRACK}</li>
            <li><i class="k contact"></i>{keyView(nm)}</li>
          {/if}
          {#if globe.layers.site}<li><i class="k observer"></i>{keySite(nm)}</li>{/if}
          {#if globe.layers.footprint}<li><i class="k fov"></i>{KEY_FOOT}</li>{/if}
          <li><i class="k night"></i>{EMBED_NIGHT}</li>
          {#if M}<M.MapKey />{/if}
        </ul>
      {/if}
    </div>
  {/if}

  {#if !app.analysis}
    <p class="wait" role="status">{app.error ?? EMBED_LOADING}</p>
  {/if}

  {#if reads.length}
    <dl class="readouts" aria-label={embedReadoutsLabel(nm)}>
      {#each reads as [k, label, v] (k)}
        <div><dt title={k === 'el' || k === 'az' || k === 'rng' ? embedLookTitle(nm) : undefined}>{label}</dt><dd class="mono" class:hot={k === 'el' && !!cur && cur.el >= MASK}>{v}</dd></div>
      {/each}
    </dl>
  {/if}

  <footer class="foot">
    {#if ui.has('name') && entry}
      <span class="nm">{entry.name}</span><span class="id mono">NORAD {entry.satnum}</span>
    {/if}
    {#if app.note}<span class="note" role="status">{app.note}</span>{/if}
    {#if credit}
      <span class="credit">{EMBED_MODEL} <a href={credit.work[1]} target="_blank" rel="noopener">{credit.work[0]}</a> by {credit.by},
        <a href={credit.licence[1]} target="_blank" rel="noopener">{credit.licence[0]}</a></span>
    {/if}
    <a class="gtc" href={href || '/'} target="_blank" rel="noopener" title={EMBED_CONSOLE_TITLE}
       onpointerdown={relink} onfocus={relink} onclick={relink} onauxclick={relink}>{EMBED_CONSOLE}<Icon name="external" size={12} /></a>
  </footer>
</div>

<style>
  :global(html), :global(body) { height: 100%; margin: 0; overflow: hidden; }
  :global(body) { background: var(--void); }
  .embed { position: fixed; inset: 0; display: flex; flex-direction: column; background: var(--surface); color: var(--ink); }
  .pic { position: relative; flex: 1 1 auto; min-height: 0; }
  .pic[hidden] { display: none; }
  /* the globe fills its cell: the console sizes its box to the page around it, which an embed does not have */
  .pic :global(.viewport) { height: 100%; border-radius: 0; }
  /* the embed's own button (and the builder) belong to the console */

  /* the map: as large as its cell leaves room for at 2:1, its controls under it */
  .pic.map { display: flex; flex-direction: column; padding: var(--space-2) var(--space-2) 0; }
  .mapbox { flex: 1 1 auto; min-height: 0; container-type: size; display: flex; align-items: center; }
  .mapin { width: 100%; --map-max: min(100cqw, calc((100cqh - 40px) * 2)); }
  .nolayers.nofull .mapin { --map-max: min(100cqw, 200cqh); }
  .mclock { margin: var(--space-2) 0 0; text-align: center; font-size: var(--fs-0); font-variant-numeric: tabular-nums; color: var(--ink2); }
  .mclock + .mkey { margin-top: 2px; }
  .mkey { display: flex; flex-wrap: wrap; justify-content: center; gap: 2px var(--space-4); list-style: none; margin: var(--space-2) 0; padding: 0; font-size: var(--fs-0); color: var(--ink2); }
  .mkey :global(li) { display: flex; align-items: center; white-space: nowrap; }
  .k { display: inline-block; width: 16px; height: 3px; border-radius: 2px; margin-right: var(--space-2); }
  .k.track { background: var(--track); } .k.contact { background: var(--contact); height: 4px; }
  .k.observer { background: transparent; border-top: 2px dashed var(--observer); height: 0; }
  .k.fov { background: transparent; border-top: 2px solid var(--fov); height: 0; }
  .k.night { width: 14px; height: 10px; border-radius: 2px; background: linear-gradient(90deg, var(--swday) 50%, var(--swnight) 50%); border: 1px solid var(--rule); }

  /* what the embed's author left out (ui=): the globe's and the map's own pieces, hidden where they are drawn */
  .noclock :global(.hud .t1), .noclock :global(.hud .t2), .noclock :global(.mapwrap .hud) { display: none; }
  .nokey :global(.o3-key) { display: none; }
  /* Under 720 px the console lays the globe's controls along its foot, where the key is: with the controls, a narrow frame has no key, as a
     phone's page has none under 640 px. Without them the foot is free, and an embed that asks for the key shows it in a narrow frame too,
     still not over the minimap or in the close-up's or Onboard's views, as the console's own rules say. */
  @media (max-width: 719px) {
    .embed:not(.noctl) :global(.o3-key) { display: none; }
    .embed.noctl:not(.nokey) .pic :global(.viewport:not(.onboard):not(.closeup) .o3-mini[hidden] ~ .o3-key) { display: flex; bottom: var(--space-3); }
  }
  /* each of the reader's choices on its own: the camera row (and with it the drag hint and the card that loads a pressed dot), the Layers
     button, the full-screen button; a row, or the map's controls, left with nothing in it goes too */
  .noviews :global(.camseg), .noviews :global(.pickconfirm), .noviews :global(.hint-drag) { display: none; }
  .nolayers :global(#layerstoggle), .nolayers :global(#maplayers) { display: none; }
  .nofull :global(#fullscreen), .nofull :global(#mapfull) { display: none; }
  .nolayers.nofull :global(.layerseg), .nolayers.nofull :global(.mapctl) { display: none; }
  .noctl :global(.controls) { display: none; }
  /* The close-up's card (components/closeup/CloseupCard.svelte): without `card` it is not shown, and the model flies as the address says
     (./flight.ts); with it, it is the console's card less the model's description, and less "Your model…", since a reader's model is kept
     in the browser's IndexedDB and an embed keeps nothing. A credit the model's licence asks for is at the foot (Tiangong's, CC BY 4.0). */
  .embed :global(.closecard .credit), .embed :global(.closecard #mymodel), .nocard :global(.closecard) { display: none; }
  /* KNACKSAT-2's makers' logos (components/stage/Globe.svelte), shown unless the author took `logos` out */
  .nologos :global(#o3sponsor) { display: none; }

  /* the reader's zoom: at the globe's right edge, halfway down, clear of the controls at the top, the key, the hint and the logos at the
     foot (a small frame's place is at the end); the dark glass of the console's buttons over the globe */
  .zoom {
    position: absolute; right: var(--space-3); top: 50%; transform: translateY(-50%); z-index: 2; display: flex; flex-direction: column;
    border: 1px solid rgba(180, 200, 212, .28); border-radius: var(--r-2); overflow: hidden; backdrop-filter: blur(6px);
  }
  .zoom[hidden] { display: none; }
  .zoom button {
    display: grid; place-items: center; width: 32px; height: 32px; padding: 0; border: 0; background: rgba(10, 16, 20, .72); color: #DCE8EE; cursor: pointer;
  }
  .zoom button + button { border-top: 1px solid rgba(180, 200, 212, .28); }
  .zoom button:hover { background: rgba(40, 52, 60, .88); }
  .zoom button:focus-visible { outline: 2px solid var(--focus, #DCE8EE); outline-offset: -2px; }
  .zoom svg { width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 1.75; stroke-linecap: round; }
  @media (pointer: coarse) { .zoom button { width: var(--tap); height: var(--tap); } }
  @media (max-width: 719px) { .zoom { right: var(--space-2); } }

  .wait { position: absolute; inset: 40% var(--space-4) auto; margin: 0; text-align: center; font-size: var(--fs-1); color: #AFC3CE; pointer-events: none; }

  .tabs { flex: none; display: flex; gap: 2px; padding: 4px; background: var(--chrome); border-bottom: 1px solid var(--chromerule); }
  .tabs button {
    display: inline-flex; align-items: center; gap: 6px; min-height: 28px; padding: 0 var(--space-3); border: 0; border-radius: var(--r-2);
    background: transparent; color: var(--ink2); font: 500 var(--fs-1) var(--font-sans); cursor: pointer;
  }
  .tabs button:hover { background: var(--hover); color: var(--ink); }
  .tabs button[aria-selected='true'] { background: var(--sel-bg); color: var(--sel-ink); }
  @media (pointer: coarse) { .tabs button { min-height: var(--tap); } }

  .readouts {
    flex: none; display: grid; grid-template-columns: repeat(auto-fit, minmax(92px, 1fr)); gap: 4px var(--space-3); margin: 0;
    padding: 6px var(--space-3); background: var(--panel); border-top: 1px solid var(--rule);
  }
  .readouts dt { font-family: var(--font-mono); font-size: var(--fs-0); letter-spacing: .04em; color: var(--muted); white-space: nowrap; }
  .readouts dd { margin: 0; font-size: var(--fs-1); white-space: nowrap; }
  .readouts dd.hot { color: var(--contact); }

  .foot {
    flex: none; display: flex; align-items: center; gap: var(--space-2); min-height: 28px; padding: 0 var(--space-3);
    background: var(--chrome); border-top: 1px solid var(--chromerule); font-size: var(--fs-0); color: var(--ink2); white-space: nowrap; overflow: hidden;
  }
  .nm { font-weight: 600; color: var(--ink); overflow: hidden; text-overflow: ellipsis; }
  .id { color: var(--muted); }
  .note { overflow: hidden; text-overflow: ellipsis; color: var(--warn); }
  .credit { min-width: 0; overflow: hidden; text-overflow: ellipsis; color: var(--muted); }
  .credit a { color: var(--ink2); }
  .gtc { margin-left: auto; display: inline-flex; align-items: center; gap: 4px; flex: none; color: var(--link); text-decoration: none; font-weight: 500; }
  .gtc:hover { text-decoration: underline; }
  @media (pointer: coarse) { .gtc { min-height: var(--tap); } }
  @media (max-width: 360px) { .id { display: none; } }

  /* A small frame. Under 720 px the console's controls are a strip along the foot, and with them the pair lies down in the strip's last
     row, at its left, across from Full screen and Layers: halfway down it met the camera row in any frame under 300 px tall. */
  @media (max-width: 719px) {
    .embed:not(.noctl) .pic :global(.viewport .zoom) { flex-direction: row; top: auto; right: auto; left: var(--space-2); bottom: var(--space-2); transform: none; }
    .embed:not(.noctl) .zoom button + button { border-top: 0; border-left: 1px solid rgba(180, 200, 212, .28); }
  }
  /* the logos: just above the strip where the camera row is left out; without any control the key has the foot, and they go under the clock.
     The hint clears a finger's strip, which is taller */
  @media (max-width: 719px) { .noviews .pic :global(.viewport .sponsor) { bottom: 56px; } .noctl .pic :global(.viewport .sponsor) { top: 60px; bottom: auto; } }
  @media (pointer: coarse) and (max-width: 719px) { .pic :global(.viewport .hint-drag) { bottom: 112px; } }
  @media (pointer: coarse) and (max-width: 719px) and (max-height: 299px) { .pic :global(.viewport .hint-drag) { display: none; } }
  /* wide and short (a banner): it lies down in the foot's right corner, under the controls, the logos above it */
  @media (min-width: 720px) and (max-height: 239px) {
    .embed:not(.noctl) .pic :global(.viewport .zoom) { flex-direction: row; top: auto; bottom: var(--space-1); transform: none; }
    .embed:not(.noctl) .zoom button + button { border-top: 0; border-left: 1px solid rgba(180, 200, 212, .28); }
    .pic :global(.sponsor) { bottom: 44px; }
  }
  /* What does not fit goes, the picture and the reader's way to more of it (Full screen, zoom, Layers, the tabs, the console) last: the
     readouts first, then the camera row, whose six names need 320 px; the map's key, then its clock. Full screen has room for all. */
  @media (max-width: 719px) and (max-height: 319px), (max-height: 239px) { .readouts { display: none; } }
  @media (max-width: 319px), (max-width: 719px) and (max-height: 179px), (min-width: 720px) and (max-height: 199px) { .embed :global(.camseg) { display: none; } }
  @media (pointer: coarse) and (max-height: 239px) { .embed :global(.camseg) { display: none; } }   /* a finger's rows are taller */
  /* ...and there a banner's pair is beside Full screen and Layers, not under them */
  @media (pointer: coarse) and (min-width: 720px) and (max-height: 239px) { .embed:not(.noctl) .pic :global(.viewport .zoom) { top: var(--space-3); bottom: auto; right: 192px; } }
  @media (pointer: coarse) and (max-width: 319px) { .pic .zoom button { width: 36px; } }
  @media (max-height: 239px) { .mkey, .pic :global(.viewport .o3-key), .pic :global(.viewport .hint-drag) { display: none; } }
  @media (max-width: 719px) and (max-height: 239px) { .pic :global(.viewport .sponsor) { display: none; } }
  @media (pointer: coarse) and (max-width: 719px) and (max-height: 299px) { .noctl .pic :global(.viewport .sponsor) { display: none; } }
  @media (max-width: 719px) and (max-height: 199px) { .embed:not(.noctl) .pic :global(.hud .t2) { display: none; } }
  @media (pointer: coarse) and (max-width: 719px) and (max-height: 199px) { .embed:not(.noctl) .pic :global(.hud) { display: none; } }
  @media (max-height: 199px) { .mclock { display: none; } }
  @media (max-width: 319px) { .pic :global(.hud .t1) { font-size: var(--fs-1); } .pic :global(.hud) { left: var(--space-2); } }
</style>
