<script lang="ts">
  import { onMount } from 'svelte';
  import {
    HOME_NAME, EMBED_CAMS, EMBED_LAYERS, EMBED_SPEEDS, EMBED_TRAILS, EMBED_UI_SHOWN, EMBED_UI_READER, EMBED_UI_START, LOGOS_SAT, PLACE_MAX,
    KEPT_FLIGHT_KEY, MAX_SPIN, MAX_TURN, POINTINGS, ALSO_HUES, alsoNums, embedModel, keptAttitude,
    embedUrl, iframeCode, type EmbedChoice, type EmbedFlight, type EmbedLayer, type EmbedSize, type EmbedTheme, type EmbedUi
  } from '../../lib/embed/link';
  import { gridShaped, placeSearch, readCoords, type EmbedPlace } from '../../lib/embed/place';
  import * as W from '../../lib/text/embed';
  /* types only: the close-up's modules are its chunks', and lib/embed/link.ts carries what the builder needs of them */
  import type { Attitude, Axis, Pointing } from '../../lib/models/attitude';

  /* The embed's builder (CHANGES-FROM-LEGACY.md, L102), a chunk of its own fetched at the first press of Embed in the page's header:
     what the embed shows, a preview of it (the embed page itself, in a frame on this page) and the code to paste into another page.
     It opens on the view on screen: the spacecraft, the observer, the window, the layers, the trail, the camera, the surface and the
     colouring. It is handed the console's stores, as the close-up is (L72): a lazy chunk imports nothing from the entry, so their types
     only are named here. */
  type App = typeof import('../../state/app.svelte')['app'];
  type GlobeS = typeof import('../stage/globe-state.svelte')['globe'];
  let { app, globe, tab: from, onclose }: { app: App; globe: GlobeS; tab: 'globe' | 'map'; onclose: () => void } = $props();

  /* the globe's state in the link's words (state/url.ts, L96) */
  const LAYER_KEY: Record<EmbedLayer, string> =
    { earth: 'earth', catalogue: 'catalogue', pin: 'site', footprint: 'footprint', frame: 'frame', elements: 'elements', constellations: 'constellations', borders: 'borders' };
  const TRAIL_WORD: Record<string, EmbedChoice['trail']> = { off: 'off', '1800000': '30m', orbit: 'orbit', '21600000': '6h', all: '24h' };
  const GLOBE_ONLY: EmbedLayer[] = ['earth', 'frame', 'elements', 'constellations'];

  function seed() {
    const e = app.entry;
    const custom = !!e && !!(e as { custom?: unknown }).custom;
    /* the console's address carries the observer unless it is the page's own or this device's (app.svelte.ts, syncUrl) */
    const s = app.site;
    const linked = !s.device && new URLSearchParams(location.search).has('site');
    const L = globe.layers as unknown as Record<string, boolean>;
    return {
      sat: e && !custom ? e.satnum : '', name: e?.name ?? '',
      site: linked ? { lat: s.lat, lon: s.lon, name: s.name, zone: s.zone ?? null } : null,
      device: !!s.device,
      layers: EMBED_LAYERS.filter(l => L[LAYER_KEY[l]]),
      trail: TRAIL_WORD[globe.trail] ?? 'off',
      cam: (EMBED_CAMS as readonly string[]).includes(globe.mode) ? globe.mode as EmbedChoice['cam'] : 'sat',
      surface: globe.surface, colour: globe.catColour as EmbedChoice['colour'], span: app.hours, from,
      surfaces: globe.surfaces.length ? globe.surfaces.map(m => [m.key, m.label] as [string, string]) : W.EMBED_SURFACE_WORDS
    };
  }
  /* what the builder opens on: read once, when it opens */
  const S = seed();
  const surfaces = S.surfaces;

  let tab = $state<'globe' | 'map'>(S.from);
  let layers = $state<EmbedLayer[]>(S.layers);
  /* the map draws no track with the trail off (it draws a trail), so a map opens on the whole window */
  let trail = $state<EmbedChoice['trail']>(S.from === 'map' && S.trail === 'off' ? '24h' : S.trail);
  let cam = $state<EmbedChoice['cam']>(S.cam);
  let surface = $state(S.surface);
  let colour = $state<EmbedChoice['colour']>(S.colour);
  /* what the embed opens with, and the reader's full screen and zoom: an embed made now offers both unless its author takes them out */
  let ui = $state<EmbedUi[]>([...EMBED_UI_START]);
  let theme = $state<EmbedTheme>('auto');
  let speed = $state(1);
  let fit = $state(true);
  let ratio = $state<'16/9' | '4/3' | '1/1' | '2/1'>(S.from === 'map' ? '2/1' : '16/9');
  let width = $state(640);
  let height = $state(400);
  let said = $state('');

  /* How the model flies in the close-up and the onboard camera (L77): an embed without the card cannot be set by its reader, so its author
     sets it here, all of it: the pointing, the face, the three turns and the three rates. It starts from how the model flies on this page
     (the reader's setting, kept in gt.attitude, or the model's own), for the page's own model of this spacecraft; there is none for most. */
  const model = S.sat ? embedModel(S.sat) : null;
  const ownRate: [number, number, number] = model ? [model.spin[0], model.spin[1], model.spin[2]] : [0, 0, 0];
  function keptFlight(id: string): Attitude | null {
    try { return keptAttitude(localStorage.getItem(KEPT_FLIGHT_KEY), id); } catch { return null; }
  }
  const startA = model ? keptFlight(model.id) : null;
  const startRate = startA ? startA.spin?.rate ?? [0, 0, 0] : ownRate;
  let point = $state<Pointing>(startA?.pointing ?? 'track');
  let face = $state<Axis>(startA?.face ?? '+Z');
  let turn = $state<[number, number, number]>(startA ? [startA.ypr[0], startA.ypr[1], startA.ypr[2]] : [0, 0, 0]);
  let spin = $state<[number, number, number]>([startRate[0], startRate[1], startRate[2]]);
  const tenth = (v: number, lim: number): number => Math.max(-lim, Math.min(lim, Math.round(v * 10) / 10)) || 0;
  function setTurn(i: number, v: number) { if (Number.isFinite(v)) turn[i] = tenth(v, MAX_TURN); }
  function setSpin(i: number, v: number) { if (Number.isFinite(v)) spin[i] = tenth(v, MAX_SPIN); }
  function flyOwn() {
    point = 'track'; face = '+Z'; turn = [0, 0, 0]; spin = [...ownRate];
  }
  /* the close-up can be reached: it is the camera, or the reader may choose it */
  const flies = $derived(!!model && (cam === 'close' || cam === 'onboard' || ui.includes('views')));
  const sameRate = (a: readonly number[], b: readonly number[]) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
  const flight = $derived<EmbedFlight | null>(flies ? {
    point, face: point === 'stars' ? '+Z' : face, turn: [turn[0], turn[1], turn[2]],
    spin: sameRate(spin, ownRate) ? null : [spin[0], spin[1], spin[2]]
  } : null);
  const globeOff = $derived(tab === 'map' && !ui.includes('tabs'));

  /* The observer: the one on screen when the console's link names it, the page's own, or another place, found by its name or typed in as a
     latitude and a longitude (lib/embed/place.ts, the builder's copy of the console's search, asked a quarter of a second after the last
     key, as the observer's chip asks it). A place picked keeps its name, which the author may change, and its zone. */
  let siteMode = $state<'page' | 'home' | 'other'>(S.site ? 'page' : 'home');
  let other = $state.raw<EmbedPlace | null>(null);
  let otherName = $state('');
  let hits = $state.raw<EmbedPlace[]>([]);
  let placeSaid = $state<{ text: string; warn: boolean } | null>(null);
  let fFind: HTMLInputElement | undefined = $state();
  let findTimer: ReturnType<typeof setTimeout> | undefined;
  let findCtl: AbortController | null = null;
  let finds = 0;
  function find(text: string) {
    text = text.trim();
    const n = ++finds;
    findCtl?.abort(); findCtl = null;
    if (text.length < 2) { hits = []; placeSaid = null; return; }
    /* coordinates ask nobody: they are the one answer */
    const c = readCoords(text);
    if (c) { hits = [{ name: '', where: W.EMBED_PLACE_COORDS, lat: c.lat, lon: c.lon, zone: null }]; placeSaid = null; return; }
    /* nor does a grid square, which says where a station stands (L119) */
    if (gridShaped(text)) { hits = []; placeSaid = { text: W.embedPlaceGrid(text), warn: false }; return; }
    const ctl = findCtl = new AbortController();
    placeSearch(text, 6, ctl.signal).then(list => {
      if (n !== finds) return;
      hits = list;
      placeSaid = { text: list.length ? W.EMBED_PLACE_CREDIT : W.embedPlaceNone(text), warn: false };
    }, err => {
      if (n !== finds || (err && err.name === 'AbortError')) return;   // typed over
      hits = []; placeSaid = { text: W.EMBED_PLACE_DOWN, warn: true };
    });
  }
  function typed(text: string) { clearTimeout(findTimer); findTimer = setTimeout(() => find(text), 250); }
  function findKey(e: KeyboardEvent & { currentTarget: HTMLInputElement }) {
    if (e.key === 'Enter') { e.preventDefault(); clearTimeout(findTimer); find(e.currentTarget.value); }
    /* Escape takes the list away first, and closes the builder only when there is none */
    if (e.key === 'Escape' && hits.length) { e.preventDefault(); hits = []; }
  }
  function pickPlace(p: EmbedPlace) {
    other = p; otherName = p.name; hits = []; placeSaid = null; siteMode = 'other';
    if (fFind) fFind.value = '';
  }
  const site = $derived<EmbedChoice['site']>(siteMode === 'page' ? S.site
    : siteMode === 'other' && other ? { lat: other.lat, lon: other.lon, name: otherName, zone: other.zone } : null);

  function pickTab(t: 'globe' | 'map') {
    tab = t;
    if (t === 'map' && trail === 'off') trail = '24h';
  }
  const toggle = <T,>(list: T[], v: T, on: boolean): T[] => on ? (list.includes(v) ? list : [...list, v]) : list.filter(x => x !== v);

  /* The spacecraft drawn with it on this page (L104), the address's `also=` read as the console reads it, each kept in the embed or left
     out; kept in the page's order, so each is drawn in the colour its swatch shows (the colours go by place in the list). */
  const others = alsoNums(new URLSearchParams(location.search).getAll('also')).filter(n => n !== S.sat)
    .map(n => ({ n, name: app.embedded(n)?.name ?? n }));
  let kept = $state<string[]>(others.map(o => o.n));
  const keep = (n: string, on: boolean) => { kept = others.map(o => o.n).filter(x => (x === n ? on : kept.includes(x))); };

  const choice = $derived<EmbedChoice>({
    sat: S.sat, tab, layers, trail, cam, surface, colour, span: S.span, site, ui, theme, speed, flight, also: kept
  });
  const url = $derived(S.sat ? embedUrl(location.origin, choice) : '');
  const size = $derived<EmbedSize>(fit ? { fit: true, ratio } : { fit: false, width: clamp(width, 200, 4000), height: clamp(height, 150, 4000) });
  const code = $derived(url ? iframeCode(url, W.embedTitle(S.name, tab), size) : '');
  const shape = $derived(fit ? ratio : clamp(width, 200, 4000) + '/' + clamp(height, 150, 4000));
  function clamp(n: number, lo: number, hi: number): number { return Number.isFinite(n) ? Math.max(lo, Math.min(hi, Math.round(n))) : lo; }

  /* The preview is the embed page itself, on this origin: loaded again a moment after the last change, not at every keystroke. It keeps
     nothing, so it cannot change what this page opens on (src/embed/memory.ts). */
  let preview = $state('');
  $effect(() => {
    const u = url;
    const t = setTimeout(() => { preview = u; }, preview ? 450 : 0);
    return () => clearTimeout(t);
  });

  async function copy(text: string) {
    try { await navigator.clipboard.writeText(text); said = W.EMBED_COPIED; }
    catch {
      const r = document.createRange(), sel = getSelection(), el = document.getElementById('embedcode');
      if (el && sel) { r.selectNodeContents(el); sel.removeAllRanges(); sel.addRange(r); }
      said = W.EMBED_COPY_FAILED;
    }
  }

  let dlg: HTMLDialogElement;
  onMount(() => {
    dlg.showModal();
    return () => { clearTimeout(findTimer); findCtl?.abort(); };
  });
</script>

<!-- the console's keys (the clock's Space and arrows, g and m for the tabs) are not for a press inside the builder -->
<dialog bind:this={dlg} class="embedbld" id="embedbuilder" aria-labelledby="embedhead" onclose={() => onclose()} onkeydown={e => e.stopPropagation()}>
  <header>
    <h2 id="embedhead">{W.EMBED_HEAD}</h2>
    <button type="button" class="x" aria-label={W.EMBED_CLOSE} title={W.EMBED_CLOSE} onclick={() => dlg.close()}>×</button>
  </header>
  {#if !S.sat}
    <p class="lead">{W.EMBED_NONE}</p>
  {:else}
    <p class="lead">{W.embedLead(S.name)}</p>
    <div class="cols">
      <div class="opts">
        <fieldset class="seg">
          <legend>{W.EMBED_VIEW}</legend>
          {#each W.EMBED_VIEWS as [k, l] (k)}
            <label><input type="radio" name="eb-tab" value={k} checked={tab === k} onchange={() => pickTab(k as 'globe' | 'map')}> {l}</label>
          {/each}
        </fieldset>

        <fieldset id="embedalso">
          <legend>{W.EMBED_ALSO}</legend>
          {#each others as o (o.n)}
            {@const at = kept.indexOf(o.n)}
            <label><input type="checkbox" checked={at >= 0} onchange={e => keep(o.n, e.currentTarget.checked)}>
              <i class="sw" style:--c={at >= 0 ? ALSO_HUES[at % ALSO_HUES.length] : 'transparent'}></i> {o.name}</label>
          {/each}
          <p class="note hint">{others.length ? W.EMBED_ALSO_NOTE : W.EMBED_ALSO_NONE}</p>
        </fieldset>

        <fieldset>
          <legend>{W.EMBED_SHOW}</legend>
          {#each EMBED_UI_SHOWN.filter(k => k !== 'logos' || S.sat === LOGOS_SAT) as k (k)}
            <label><input type="checkbox" checked={ui.includes(k)} onchange={e => { ui = toggle(ui, k, e.currentTarget.checked); }}> {W.EMBED_UI_WORDS[k]}</label>
          {/each}
        </fieldset>

        <!-- what the reader may change in the embed, each on its own; the camera row is the globe's -->
        <fieldset id="embedreader">
          <legend>{W.EMBED_READER}</legend>
          {#each EMBED_UI_READER as k (k)}
            <label class:off={(k === 'views' || k === 'card' || k === 'zoom') && globeOff}>
              <input type="checkbox" checked={ui.includes(k)} onchange={e => { ui = toggle(ui, k, e.currentTarget.checked); }}>
              <span>{W.EMBED_UI_WORDS[k]}{#if k === 'views' || k === 'zoom'}<span class="only"> · {W.EMBED_GLOBE_ONLY}</span>{:else if k === 'card'}<span class="only"> · {W.EMBED_CLOSE_ONLY}</span>{/if}</span>
            </label>
          {/each}
          <p class="note hint">{W.EMBED_READER_NOTE}</p>
          {#if cam === 'close' && !ui.includes('card')}<p class="note hint">{W.EMBED_CARD_NOTE}</p>{/if}
        </fieldset>

        <fieldset>
          <legend>{W.EMBED_LAYERS_HEAD}</legend>
          {#each EMBED_LAYERS as k (k)}
            <label class:off={tab === 'map' && !ui.includes('tabs') && GLOBE_ONLY.includes(k)}>
              <input type="checkbox" checked={layers.includes(k)} onchange={e => { layers = toggle(layers, k, e.currentTarget.checked); }}>
              {W.EMBED_LAYER_WORDS[k]}{#if GLOBE_ONLY.includes(k)}<span class="only"> · {W.EMBED_GLOBE_ONLY}</span>{/if}
            </label>
          {/each}
        </fieldset>

        <fieldset class="seg">
          <legend>{W.EMBED_TRAIL}</legend>
          {#each EMBED_TRAILS as k (k)}
            <label><input type="radio" name="eb-trail" value={k} checked={trail === k} onchange={() => { trail = k; }}> {W.EMBED_TRAIL_WORDS[k]}</label>
          {/each}
        </fieldset>

        <fieldset class="seg" disabled={layers.includes('catalogue') ? undefined : true}>
          <legend>{W.EMBED_COLOUR}</legend>
          {#each W.EMBED_COLOUR_WORDS as [k, l] (k)}
            <label><input type="radio" name="eb-colour" value={k} checked={colour === k} onchange={() => { colour = k as EmbedChoice['colour']; }}> {l}</label>
          {/each}
        </fieldset>

        <fieldset class="seg" disabled={tab === 'map' && !ui.includes('tabs') ? true : undefined}>
          <legend>{W.EMBED_CAM} <span class="only">· {W.EMBED_GLOBE_ONLY}</span></legend>
          {#each EMBED_CAMS as k (k)}
            <label><input type="radio" name="eb-cam" value={k} checked={cam === k} onchange={() => { cam = k; }}> {W.EMBED_CAM_WORDS[k]}</label>
          {/each}
        </fieldset>

        {#if flies}
          <!-- how the model flies (L77), all of it, for an embed whose reader has no card to set it with -->
          <fieldset class="fly" id="embedfly" disabled={globeOff ? true : undefined}>
            <legend>{W.EMBED_FLY} <span class="only">· {W.EMBED_FLY_ONLY}</span></legend>
            <div class="seg">
              {#each POINTINGS as p (p)}
                <label><input type="radio" name="eb-point" value={p} checked={point === p} onchange={() => { point = p; }}> {W.EMBED_POINT_WORDS[p]}</label>
              {/each}
            </div>
            {#if point === 'stars'}
              <p class="note hint">{W.EMBED_STARS_NOTE}</p>
            {:else}
              <p class="sublabel">{W.EMBED_FACE_HEAD[point]}</p>
              <div class="seg">
                {#each W.EMBED_FACE_ORDER as f (f)}
                  <label><input type="radio" name="eb-face" value={f} checked={face === f} onchange={() => { face = f; }}> {W.EMBED_FACE_NAMES[f]}</label>
                {/each}
              </div>
            {/if}
            <p class="sublabel">{W.EMBED_TURN}</p>
            {#each W.EMBED_TURN_LABELS as l, i (l)}
              <div class="turn">
                <label for={'eb-turn-' + i}>{l}</label>
                <input id={'eb-turn-' + i} type="range" min={-MAX_TURN} max={MAX_TURN} step="1" value={turn[i]} oninput={e => setTurn(i, e.currentTarget.valueAsNumber)}>
                <input type="number" min={-MAX_TURN} max={MAX_TURN} step="0.1" value={turn[i]} aria-label={W.embedField(l, 'degrees')}
                       oninput={e => setTurn(i, e.currentTarget.valueAsNumber)}>
              </div>
            {/each}
            <p class="note hint">{W.EMBED_TURN_SIGNS}</p>
            <p class="sublabel">{W.EMBED_SPIN}</p>
            {#each W.EMBED_SPIN_LABELS as l, i (l)}
              <div class="turn">
                <label for={'eb-spin-' + i}>{l}</label>
                <input id={'eb-spin-' + i} type="range" min={-MAX_SPIN} max={MAX_SPIN} step="0.1" value={spin[i]} oninput={e => setSpin(i, e.currentTarget.valueAsNumber)}>
                <input type="number" min={-MAX_SPIN} max={MAX_SPIN} step="0.1" value={spin[i]} aria-label={W.embedField(l, 'degrees a second')}
                       oninput={e => setSpin(i, e.currentTarget.valueAsNumber)}>
              </div>
            {/each}
            <p class="note hint">{W.EMBED_SPIN_SIGNS}</p>
            <div class="flyacts">
              <button type="button" id="eb-spin-own" onclick={() => { spin = [...ownRate]; }}>{W.EMBED_SPIN_OWN}</button>
              <button type="button" id="eb-spin-stop" onclick={() => { spin = [0, 0, 0]; }}>{W.EMBED_SPIN_STOP}</button>
              <button type="button" id="eb-fly-own" onclick={flyOwn}>{W.EMBED_FLY_RESET}</button>
            </div>
          </fieldset>
        {:else if !model && (cam === 'close' || cam === 'onboard')}
          <p class="note">{W.embedNoModel(S.name)}</p>
        {/if}

        <fieldset class="seg" disabled={tab === 'map' && !ui.includes('tabs') ? true : undefined}>
          <legend>{W.EMBED_SURFACE} <span class="only">· {W.EMBED_GLOBE_ONLY}</span></legend>
          {#each surfaces as [k, l] (k)}
            <label><input type="radio" name="eb-surface" value={k} checked={surface === k} onchange={() => { surface = k; }}> {l}</label>
          {/each}
        </fieldset>

        <fieldset id="embedobserver">
          <legend>{W.EMBED_OBSERVER}</legend>
          <div class="seg">
            {#if S.site}
              <label><input type="radio" name="eb-site" checked={siteMode === 'page'} onchange={() => { siteMode = 'page'; }}> {W.embedObserver(S.site.name, true)}</label>
            {/if}
            <label><input type="radio" name="eb-site" checked={siteMode === 'home'} onchange={() => { siteMode = 'home'; }}> {W.embedObserver(HOME_NAME, false)}</label>
            <label><input type="radio" name="eb-site" id="eb-site-other" checked={siteMode === 'other'} onchange={() => { siteMode = 'other'; }}> {W.EMBED_PLACE_OTHER}</label>
          </div>
          {#if S.device}<p class="note hint">{W.EMBED_DEVICE}</p>{/if}
          {#if siteMode === 'other'}
            <div class="place sub">
              <label for="eb-place">{W.EMBED_PLACE_FIND}</label>
              <input id="eb-place" type="search" autocomplete="off" spellcheck="false" aria-describedby="eb-place-hint" bind:this={fFind}
                     oninput={e => typed(e.currentTarget.value)} onkeydown={findKey}>
              <p class="note hint" id="eb-place-hint">{W.EMBED_PLACE_HINT}</p>
              {#if hits.length}
                <ul class="hits" id="eb-place-hits">
                  {#each hits as h, i (i)}
                    <li><button type="button" onclick={() => pickPlace(h)}><b>{h.name || W.embedCoords(h.lat, h.lon)}</b>{#if h.where}<span>{h.where}</span>{/if}</button></li>
                  {/each}
                </ul>
              {/if}
              <p class="note hint" class:warn={placeSaid?.warn} aria-live="polite">{placeSaid?.text ?? ''}</p>
              {#if other}
                <p class="at" id="eb-place-at">{W.embedPlaceAt(other.lat, other.lon, other.zone)}</p>
                <label class="pname">{W.EMBED_PLACE_NAME}
                  <input type="text" id="eb-place-name" maxlength={PLACE_MAX} value={otherName} aria-describedby="eb-place-name-hint"
                         oninput={e => { otherName = e.currentTarget.value; }}></label>
                <p class="note hint" id="eb-place-name-hint">{W.EMBED_PLACE_NAME_HINT}</p>
              {/if}
            </div>
          {/if}
        </fieldset>

        <fieldset class="seg">
          <legend>{W.EMBED_THEME}</legend>
          {#each W.EMBED_THEME_WORDS as [k, l] (k)}
            <label><input type="radio" name="eb-theme" value={k} checked={theme === k} onchange={() => { theme = k; }}> {l}</label>
          {/each}
        </fieldset>

        <fieldset class="seg">
          <legend>{W.EMBED_SPEED}</legend>
          {#each EMBED_SPEEDS as k (k)}
            <label><input type="radio" name="eb-speed" value={k} checked={speed === k} onchange={() => { speed = k; }}> {W.embedSpeed(k)}</label>
          {/each}
        </fieldset>

        <fieldset class="seg">
          <legend>{W.EMBED_SIZE}</legend>
          <label><input type="radio" name="eb-fit" checked={fit} onchange={() => { fit = true; }}> {W.EMBED_SIZE_FIT}</label>
          <label><input type="radio" name="eb-fit" checked={!fit} onchange={() => { fit = false; }}> {W.EMBED_SIZE_FIXED}</label>
        </fieldset>
        {#if fit}
          <fieldset class="seg sub">
            <legend>{W.EMBED_RATIO}</legend>
            {#each W.EMBED_RATIOS as [k, l] (k)}
              <label><input type="radio" name="eb-ratio" value={k} checked={ratio === k} onchange={() => { ratio = k as typeof ratio; }}> {l}</label>
            {/each}
          </fieldset>
        {:else}
          <div class="dims sub">
            <label>{W.EMBED_WIDTH} <input type="number" min="200" max="4000" step="10" value={width} oninput={e => { width = e.currentTarget.valueAsNumber; }}> px</label>
            <label>{W.EMBED_HEIGHT} <input type="number" min="150" max="4000" step="10" value={height} oninput={e => { height = e.currentTarget.valueAsNumber; }}> px</label>
          </div>
        {/if}
      </div>

      <div class="out">
        <p class="eyebrow">{W.EMBED_PREVIEW}</p>
        <div class="pv" style="aspect-ratio:{shape}">
          {#if preview}<iframe src={preview} title={W.embedTitle(S.name, tab)} allow="fullscreen" allowfullscreen></iframe>{/if}
        </div>
        <p class="eyebrow" id="embedcodelabel">{W.EMBED_CODE}</p>
        <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
        <!-- the code scrolls when it is long: a region that scrolls is reached from the keyboard -->
        <pre class="code" id="embedcode" tabindex="0" aria-labelledby="embedcodelabel">{code}</pre>
        <div class="acts">
          <button type="button" class="primary" id="embedcopy" onclick={() => copy(code)}>{W.EMBED_COPY}</button>
          <button type="button" id="embedcopylink" onclick={() => copy(url)}>{W.EMBED_COPY_LINK}</button>
          <a href={url} target="_blank" rel="noopener">{W.EMBED_OPEN}</a>
        </div>
        <p class="said" role="status">{said}</p>
      </div>
    </div>
  {/if}
</dialog>

<style>
  .embedbld {
    width: min(1000px, calc(100vw - 24px)); max-height: calc(100dvh - 24px); padding: 0; border: 1px solid var(--rule); border-radius: var(--r-3);
    background: var(--panel); color: var(--ink); box-shadow: 0 24px 64px -24px rgba(0, 0, 0, .5); overflow: auto; font-size: var(--fs-1);
  }
  .embedbld::backdrop { background: rgba(5, 9, 12, .55); }
  header { position: sticky; top: 0; z-index: 1; display: flex; align-items: center; justify-content: space-between; padding: var(--space-3) var(--space-4); background: var(--panel); border-bottom: 1px solid var(--rule); }
  h2 { margin: 0; font: 600 var(--fs-3) var(--font-head); }
  .x { width: 32px; height: 32px; border: 0; border-radius: var(--r-2); background: transparent; color: var(--ink2); font-size: 22px; line-height: 1; cursor: pointer; }
  .x:hover { background: var(--hover); color: var(--ink); }
  .lead { margin: var(--space-3) var(--space-4) 0; color: var(--ink2); line-height: var(--lh-body); max-width: 72ch; }
  .cols { display: grid; gap: var(--space-4); padding: var(--space-3) var(--space-4) var(--space-4); }
  @media (min-width: 820px) { .cols { grid-template-columns: minmax(0, 1fr) minmax(0, 1.25fr); align-items: start; } .out { position: sticky; top: 64px; } }
  fieldset { margin: 0 0 var(--space-3); padding: 0; border: 0; min-width: 0; }
  fieldset[disabled] { opacity: .5; }
  legend { padding: 0; margin-bottom: 4px; font-family: var(--font-mono); font-size: var(--fs-0); letter-spacing: .08em; text-transform: uppercase; color: var(--muted); }
  label { display: flex; align-items: center; gap: var(--space-2); min-height: 28px; cursor: pointer; }
  label.off { color: var(--muted); }
  .seg { display: flex; flex-wrap: wrap; gap: 0 var(--space-3); }
  .seg legend { width: 100%; }
  .sub { margin-left: var(--space-4); }
  .only { color: var(--muted); font-size: var(--fs-0); text-transform: none; letter-spacing: 0; }
  .sw { display: inline-block; flex: none; width: 9px; height: 9px; border-radius: 50%; background: var(--c); box-shadow: 0 0 0 1px var(--rule); }
  .dims { display: flex; flex-wrap: wrap; gap: var(--space-3); margin-bottom: var(--space-3); }
  .dims input { width: 6em; padding: 4px 6px; border: 1px solid var(--rule); border-radius: var(--r-1); background: var(--sunk); color: var(--ink); font: inherit; }
  .note { margin: 0 0 var(--space-3); color: var(--ink2); }
  .note.hint { margin: 2px 0 0; max-width: 52ch; font-size: var(--fs-0); line-height: 1.45; color: var(--muted); }
  /* how it flies: a slider and a number for each turn and each rate, as on the close-up's card */
  .fly .seg { display: flex; flex-wrap: wrap; gap: 0 var(--space-3); }
  .sublabel { margin: var(--space-2) 0 2px; font-size: var(--fs-0); color: var(--ink2); }
  .turn { display: grid; grid-template-columns: 4.2em minmax(0, 1fr) 5em; align-items: center; gap: var(--space-2); min-height: 28px; }
  .turn label { min-height: 0; font-size: var(--fs-0); }
  .turn input[type='range'] { width: 100%; min-width: 0; margin: 0; accent-color: var(--track); }
  .turn input[type='number'] {
    width: 100%; min-width: 0; box-sizing: border-box; padding: 3px 6px; border: 1px solid var(--rule); border-radius: var(--r-1);
    background: var(--sunk); color: var(--ink); font: var(--fs-0) var(--font-mono);
  }
  .flyacts { display: flex; flex-wrap: wrap; gap: var(--space-2); margin-top: var(--space-2); }
  .flyacts button {
    min-height: 28px; padding: 0 var(--space-3); border: 1px solid var(--rule); border-radius: var(--r-2); background: transparent; color: var(--ink);
    font: 500 var(--fs-0) var(--font-sans); cursor: pointer;
  }
  .flyacts button:hover { background: var(--hover); }
  /* another place for the observer: a search, its answers as buttons, and the place picked with the name it is shown by */
  .place { display: grid; gap: 2px; max-width: 52ch; }
  .place input { box-sizing: border-box; width: 100%; padding: 4px 6px; border: 1px solid var(--rule); border-radius: var(--r-1); background: var(--sunk); color: var(--ink); font: inherit; }
  .hits { list-style: none; margin: 4px 0 0; padding: 0; border: 1px solid var(--rule); border-radius: var(--r-2); overflow: hidden; }
  .hits li + li { border-top: 1px solid var(--rule); }
  .hits button {
    display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 var(--space-2); width: 100%; min-height: 32px; padding: 4px var(--space-2);
    border: 0; background: transparent; color: var(--ink); font: inherit; text-align: left; cursor: pointer;
  }
  .hits button:hover, .hits button:focus-visible { background: var(--hover); }
  .hits span { color: var(--muted); font-size: var(--fs-0); }
  .note.hint.warn { color: var(--warn); }
  .at { margin: var(--space-2) 0 0; font: var(--fs-0) var(--font-mono); color: var(--ink2); }
  .pname { display: grid; gap: 2px; margin-top: var(--space-2); font-size: var(--fs-0); color: var(--ink2); }
  .eyebrow { margin: 0 0 4px; font-family: var(--font-mono); font-size: var(--fs-0); letter-spacing: .08em; text-transform: uppercase; color: var(--muted); }
  .pv { width: 100%; max-height: 52dvh; margin-bottom: var(--space-3); border-radius: var(--r-2); background: var(--void); overflow: hidden; border: 1px solid var(--rule); }
  .pv iframe { display: block; width: 100%; height: 100%; border: 0; }
  .code {
    margin: 0 0 var(--space-2); padding: var(--space-2) var(--space-3); max-height: 9em; overflow: auto; white-space: pre-wrap; word-break: break-all;
    font: var(--fs-0)/1.5 var(--font-mono); background: var(--sunk); border: 1px solid var(--rule); border-radius: var(--r-2); user-select: all;
  }
  .acts { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-2); }
  .acts button {
    min-height: 32px; padding: 0 var(--space-3); border: 1px solid var(--chromerule); border-radius: var(--r-2); background: var(--chrome2); color: var(--chromeink);
    font: 500 var(--fs-1) var(--font-sans); cursor: pointer;
  }
  .acts button.primary { background: var(--track); border-color: var(--track); color: #fff; }
  .acts a { margin-left: var(--space-2); color: var(--link); }
  .said { min-height: 1.5em; margin: var(--space-2) 0 0; color: var(--ink2); }
  @media (pointer: coarse) { label, .acts button, .x, .hits button { min-height: var(--tap); } .x { min-width: var(--tap); } }
</style>
