<script lang="ts">
  /* The sky through the phone: the markup of the AR view, as the old page had it (legacy/index.html, the div.arview block, and its
     stylesheet), and nothing else.

     src/lib/ar/arview.ts finds every node here by id, writes its text and attributes, and attaches every listener (init()): so this
     component is deliberately inert - no handlers, nothing bound into a node the controller writes, no {#if} or {#each} around any
     of it. A node whose text the controller replaces is rendered once, with the words it starts with. The ids, roles, aria wiring,
     classes and static strings are the old page's on purpose: the controller, the stylesheet and the oracle suite key on them.

     It is mounted as a direct child of <body>, outside the app's mount node (src/components/ar/session.svelte.ts): opening the view
     makes every other child of <body> inert, so a root inside the app's own node would be made inert with its parent.

     The stylesheet is global because the controller sets the status line's class name wholesale (a scoped rule would stop matching the
     first time it did). Every selector begins with .arview or an ar- name.

     The sky atlas (L115, src/lib/ar/atlas.ts) has its nodes here too, on the same terms: the rail of buttons, the search, and the three
     panels that take the readout's place, all hidden until the atlas's chunk is in and shows them. */
</script>

<div class="arview" id="arview" role="dialog" aria-modal="true" aria-labelledby="ar-title" aria-describedby="ar-status" hidden>
  <video class="ar-video" id="ar-video" playsinline muted autoplay disablepictureinpicture aria-hidden="true"></video>
  <canvas class="ar-sky" id="ar-sky" aria-hidden="true"></canvas>
  <canvas class="ar-radar" id="ar-radar" aria-hidden="true" hidden></canvas>
  <div class="ar-top">
    <div>
      <h2 class="ar-title" id="ar-title"><span id="ar-kind">Sky</span> over <span id="ar-site">Bangkok</span></h2>
      <p class="ar-sub"><span id="ar-pos">—</span>{' '}<button class="btn" id="ar-here" type="button">Use my location</button></p>
    </div>
    <button class="btn" id="ar-close" type="button">Close</button>
  </div>
  <p class="ar-status" id="ar-status" role="status" aria-live="polite"></p>
  <!-- the atlas (L115): what a reader does with the sky -->
  <div class="ar-rail" id="ar-rail" role="toolbar" aria-label="The sky" aria-orientation="vertical" hidden>
    <button class="btn" id="ar-find" type="button" aria-expanded="false" aria-controls="ar-findbox"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5"/><path d="M12.3 12.3 17 17"/></svg>Find</button>
    <button class="btn" id="ar-time" type="button" aria-expanded="false" aria-controls="ar-timebox"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="M10 5.8V10l3 2"/></svg>Time</button>
    <button class="btn" id="ar-layers" type="button" aria-expanded="false" aria-controls="ar-layerbox"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="m10 3 7 3.6-7 3.6-7-3.6zM3.5 10.4 10 13.8l6.5-3.4M3.5 13.8 10 17.2l6.5-3.4"/></svg>Layers</button>
    <button class="btn" id="ar-night" type="button" aria-pressed="false" title="Turn the screen red, which keeps your eyes used to the dark"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M15.8 12.4A6.6 6.6 0 0 1 7.6 4.2a6.6 6.6 0 1 0 8.2 8.2z"/></svg>Night</button>
    <button class="btn" id="ar-cam" type="button" aria-pressed="true" title="Show the camera’s picture, or a drawn sky in its place" hidden><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 6.5h3l1.3-2h5.4l1.3 2h3v9H3z"/><circle cx="10" cy="10.8" r="2.7"/></svg>Camera</button>
  </div>
  <section class="ar-findbox" id="ar-findbox" aria-label="Find in the sky" hidden>
    <div class="ar-findtop">
      <input type="search" id="ar-q" aria-label="Find a star, a planet, a constellation or a satellite" placeholder="Star, planet, ISS…"
             autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go">
      <button class="btn" id="ar-findclose" type="button">Close</button>
    </div>
    <div class="ar-findlist" id="ar-findlist"></div>
  </section>
  <div class="ar-read">
    <dl class="ar-dl">
      <div><dt>View</dt><dd id="ar-view">—</dd></div>
      <div class="ar-more"><dt>North</dt><dd id="ar-north">—</dd></div>
      <div class="ar-more"><dt>Declination</dt><dd><span id="ar-decl">—</span>{' '}·{' '}<abbr title="World Magnetic Model 2025: the model of the Earth’s magnetic field that NOAA and the British Geological Survey publish for 2025 to 2030">WMM2025</abbr></dd></div>
      <div class="ar-clockrow"><dt>Clock</dt><dd id="ar-clock">—</dd></div>
      <div><dt>Target</dt><dd id="ar-target">—</dd></div>
      <div><dt>Pass</dt><dd id="ar-pass">—</dd></div>
    </dl>
    <!-- the atlas's three panels (L115), one at a time in the readout's place -->
    <section class="ar-panel ar-card" id="ar-card" aria-labelledby="ar-cardname" hidden>
      <h3 class="ar-cardname" id="ar-cardname" tabindex="-1">—</h3>
      <p class="ar-cardkind" id="ar-cardkind">—</p>
      <dl class="ar-rows" id="ar-cardrows"></dl>
      <p class="ar-cardnote" id="ar-cardnote" role="status"></p>
      <div class="ar-panelbtns">
        <button class="btn" id="ar-cardgo" type="button">Centre</button>
        <button class="btn" id="ar-cardzoom" type="button">Zoom in</button>
        <button class="btn" id="ar-cardtrack" type="button" title="Put it on screen in the console, with its passes and its ground track">Track it</button>
        <button class="btn" id="ar-cardwhen" type="button" title="Move the clock to when it comes into sight">Go to its start</button>
        <button class="btn" id="ar-cardclose" type="button">Close</button>
      </div>
    </section>
    <section class="ar-panel ar-timebox" id="ar-timebox" aria-label="Time" hidden>
      <p class="ar-timesaid" id="ar-timesaid">—</p>
      <div class="ar-steps">
        <button class="btn" type="button" data-step="-1440" aria-label="A day back">−1 d</button>
        <button class="btn" type="button" data-step="-60" aria-label="An hour back">−1 h</button>
        <button class="btn" type="button" data-step="-10" aria-label="Ten minutes back">−10 m</button>
        <button class="btn" type="button" data-step="10" aria-label="Ten minutes on">+10 m</button>
        <button class="btn" type="button" data-step="60" aria-label="An hour on">+1 h</button>
        <button class="btn" type="button" data-step="1440" aria-label="A day on">+1 d</button>
      </div>
      <div class="ar-timerow">
        <input type="range" id="ar-timeslide" min="-720" max="720" step="1" value="0" aria-label="Time, up to twelve hours either way">
        <button class="btn" id="ar-speed" type="button" title="How fast the time runs: real time, a minute a second, ten minutes a second">Speed 1×</button>
      </div>
    </section>
    <section class="ar-panel ar-layerbox" id="ar-layerbox" aria-label="Layers" hidden>
      <div class="ar-chips">
        <button class="btn" type="button" data-layer="stars" aria-pressed="true">Stars</button>
        <button class="btn" type="button" data-layer="lines" aria-pressed="true">Constellations</button>
        <button class="btn" type="button" data-layer="milky" aria-pressed="true">Milky Way</button>
        <button class="btn" type="button" data-layer="deep" aria-pressed="true">Deep sky</button>
        <button class="btn" type="button" data-layer="meteors" aria-pressed="true">Meteor showers</button>
        <button class="btn" type="button" data-layer="sats" aria-pressed="true">Satellites</button>
        <button class="btn" type="button" data-layer="grid" aria-pressed="true">Grid</button>
        <button class="btn" type="button" data-layer="day" aria-pressed="false" title="Draw the stars and the satellites by day as well">By day too</button>
      </div>
      <p class="ar-cardnote" id="ar-satsaid" role="status"></p>
      <p class="ar-credits">Sky data: HYG, OpenNGC, d3-celestial, the IAU and the IMO. <a href="/sky-licences.txt" target="_blank" rel="noopener">Sources and licences</a></p>
    </section>
    <div class="ar-actions">
      <button class="btn" id="ar-live" type="button" hidden>Go live</button>
      <button class="btn" id="ar-retry" type="button" hidden>Try again</button>
      <!-- the tools: in the row with Go live where the screen is upright; in the top bar's free middle where it is held sideways -->
      <div class="ar-tools">
        <button class="btn" id="ar-snap" type="button" title="Save a picture of what this view shows" disabled>Snap</button>
        <button class="btn" id="ar-aimbtn" type="button" aria-label="Aim: camera. The crosshair follows the camera on the back of the phone; press to follow the phone’s head, its top edge, instead">Aim: camera</button>
        <button class="btn" id="ar-radarbtn" type="button" aria-pressed="true">Radar</button>
        <button class="btn" id="ar-alignbtn" type="button" aria-expanded="false" aria-controls="ar-align">Align</button>
      </div>
    </div>
    <div class="ar-align" id="ar-align" hidden>
      <button class="btn" id="ar-left" type="button" aria-label="Move the drawn sky one degree left">◂ 1°</button>
      <button class="btn" id="ar-right" type="button" aria-label="Move the drawn sky one degree right">1° ▸</button>
      <button class="btn" id="ar-trim0" type="button">Reset heading</button>
      <label class="ar-lens"><span id="ar-lensv">Lens 68.0°</span>
        <input type="range" id="ar-fov" min="45" max="80" step="0.5" value="68"
               aria-label="Width of the camera’s view across its long side, in degrees"></label>
      <button class="btn" id="ar-fov0" type="button">Reset lens</button>
    </div>
  </div>
  <div class="ar-red" id="ar-red" aria-hidden="true" hidden></div>
</div>

<style>
  /* ---- the sky through the phone -------------------------------------------
   * The AR view covers the page. Over a camera's picture there is no light or dark theme to follow - the picture is whatever the sky
   * is - so the palette is fixed: the globe's on-screen colours, which are the ones a reader has learned (cyan the spacecraft,
   * orange in view from the site, pink the mask), cased in the HUD's dark halo so they hold up over a daylit sky. The canvas reads
   * them from these properties, which therefore live on the view itself. The radar's crosshair, where the phone points, is blue. */
  :global(:root.ar-open) { overflow: hidden; }
  :global {
    .arview {
      position: fixed; inset: 0; z-index: var(--z-ar, 200); background: #05090C; color: #EAF2F6; overflow: hidden;
      touch-action: none; overscroll-behavior: none; -webkit-user-select: none; user-select: none;
      -webkit-touch-callout: none; font-family: "IBM Plex Mono", ui-monospace, monospace;
      font-variant-numeric: tabular-nums;
      --ar-ink: #EAF2F6; --ar-ink2: #AFC3CE; --ar-halo: #05090C; --ar-grid: rgba(234,242,246,.30);
      --ar-horizon: rgba(234,242,246,.85); --ar-mask: #F29CBB; --ar-pass: #E8BC5A; --ar-craft: #55D1E7;
      --ar-sun: #FFE7A8; --ar-warn: #D69A5C; --ar-aim: #3D8BFF;
      --ar-text: #DCE8EE; --ar-soft: #CFE3EE; --ar-label: #C6D6DE; --ar-dim: #8AA0AC; --ar-lit: #E8EFF2;     /* L115: written out below until the night needed others */
    }
    /* the author rules below set display, and would otherwise beat [hidden] */
    .arview[hidden], .arview [hidden] { display: none; }
    .ar-video, .ar-sky { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
    .ar-video { object-fit: cover; object-position: 50% 50%; }
    /* The radar: the whole sky as a plot, in the corner. arview.ts sets its side and its height above the foot of the view (above the
       readout, whatever height that is). It takes no touch, so a drag across it still turns the sky. */
    .ar-radar { position: absolute; right: calc(env(safe-area-inset-right) + 12px); width: 156px; height: 156px; pointer-events: none; }
    .ar-top {
      position: absolute; top: 0; left: 0; right: 0; display: flex; justify-content: space-between; align-items: flex-start; gap: 10px;
      padding: calc(env(safe-area-inset-top) + 10px) calc(env(safe-area-inset-right) + 12px) 12px calc(env(safe-area-inset-left) + 12px);
      background: linear-gradient(rgba(5,9,12,.8), rgba(5,9,12,0)); pointer-events: none;
      text-shadow: 0 0 6px #05090C, 0 0 6px #05090C;
    }
    .ar-title { font: 600 13px/1.3 "IBM Plex Mono", ui-monospace, monospace; margin: 0; }
    .ar-sub { margin: 3px 0 0; font-size: 11px; color: var(--ar-ink2); display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .ar-status {
      position: absolute; left: 12px; right: 12px; top: calc(env(safe-area-inset-top) + 74px); margin: 0 auto; max-width: 34em;
      padding: 9px 12px; background: rgba(10,16,20,.88); border-left: 3px solid var(--ar-warn); border-radius: 0 3px 3px 0;
      font-size: 12.5px; line-height: 1.5; color: var(--ar-soft); pointer-events: none;
    }
    .ar-status.info { border-left-color: var(--ar-dim); }
    /* Empty, the box goes but the element stays: a live region taken out of the page while it is empty may not have what is then
       written into it read out. */
    .ar-status:empty { padding: 0; border: 0; background: none; }
    .ar-read {
      position: absolute; left: 0; right: 0; bottom: 0; display: flex; flex-direction: column; gap: 6px;
      padding: 12px calc(env(safe-area-inset-right) + 12px) calc(env(safe-area-inset-bottom) + 12px) calc(env(safe-area-inset-left) + 12px);
      background: linear-gradient(rgba(5,9,12,0), rgba(5,9,12,.82) 30%); pointer-events: none;
    }
    .ar-dl { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 2px 10px; margin: 0; font-size: 11.5px; line-height: 1.45; text-shadow: 0 0 6px #05090C; }
    .ar-dl div { display: contents; }
    .ar-dl dt { font-size: 11px; letter-spacing: .12em; text-transform: uppercase; color: var(--ar-dim); }
    .ar-dl dd { margin: 0; color: var(--ar-text); overflow-wrap: anywhere; }
    .ar-dl abbr[title] { pointer-events: auto; }
    .ar-actions, .ar-align { display: flex; flex-wrap: wrap; gap: 6px; justify-content: flex-end; }
    .ar-tools { display: contents; }
    .ar-align {
      padding: 8px; background: rgba(10,16,20,.86); border: 1px solid rgba(180,200,212,.28); border-radius: 3px;
      backdrop-filter: blur(6px); font-size: 11.5px; color: var(--ar-label); pointer-events: auto;
    }
    .ar-lens { display: flex; align-items: center; gap: 8px; flex: 1 1 100%; }
    .ar-lens input { flex: 1; accent-color: var(--ar-craft); }
    /* the buttons: the dark glass the globe's own buttons wear */
    .arview .btn {
      min-height: 40px; pointer-events: auto; padding: 0 12px; border: 1px solid rgba(180,200,212,.28); border-radius: 3px;
      background: rgba(10,16,20,.72); color: var(--ar-text); backdrop-filter: blur(6px); font: 500 12px "IBM Plex Mono", ui-monospace, monospace; letter-spacing: .02em;
    }
    .arview .btn:hover:not(:disabled) { background: rgba(180,200,212,.16); }
    .arview .btn:disabled { opacity: .5; }
    /* the Aim switch keeps the width of its longer label (11 characters), so the buttons beside it do not move under a finger */
    #ar-aimbtn { min-width: calc(11 * (1ch + .02em) + 26px); }
    .arview .btn:focus-visible, .arview input:focus-visible { outline: 2px solid var(--ar-ink); outline-offset: 2px; }
    #ar-alignbtn[aria-expanded="true"] { background: var(--ar-lit); border-color: var(--ar-lit); color: #0A1016; }
    #ar-radarbtn[aria-pressed="true"] { border-color: var(--ar-aim); box-shadow: inset 0 0 0 1px var(--ar-aim); }
    /* ---- the atlas (L115) ----
       The rail stands at the left, on the readout, as the radar does at the right; atlas.ts sets its height above the foot (--ar-foot, which the
       panels of a wide screen stand on too) and in how many rows it fits. */
    .ar-rail {
      position: absolute; left: calc(env(safe-area-inset-left) + 12px); bottom: var(--ar-foot, 220px); display: grid; grid-auto-flow: column;
      grid-template-rows: repeat(var(--ar-rows, 5), 46px); gap: 4px; pointer-events: none;
    }
    .arview .ar-rail .btn { width: 52px; height: 46px; padding: 3px 0 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; font-size: 11px; line-height: 1.2; letter-spacing: 0; }
    .ar-rail svg { width: 20px; height: 20px; fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linejoin: round; stroke-linecap: round; }
    .arview .ar-rail .btn[aria-expanded="true"]:not(:disabled), .arview .ar-rail .btn[aria-pressed="true"]:not(:disabled) { background: var(--ar-lit); border-color: var(--ar-lit); color: #0A1016; }
    .arview[data-mode="radar"] .ar-rail { display: none; }
    .arview[data-nocam] .ar-video { visibility: hidden; }
    .ar-panel, .ar-findbox {
      padding: 10px 12px; background: rgba(10,16,20,.9); border: 1px solid rgba(180,200,212,.28); border-radius: 3px; font-size: 12px; line-height: 1.45; color: var(--ar-text);
      pointer-events: auto; touch-action: pan-y;
    }
    .ar-panel { max-height: 46vh; overflow-y: auto; overscroll-behavior: contain; }
    .ar-cardname { margin: 0; font: 600 15px/1.3 "IBM Plex Mono", ui-monospace, monospace; color: #FFFFFF; overflow-wrap: anywhere; }
    .ar-cardname:focus { outline: none; }
    .ar-cardkind { margin: 1px 0 7px; font-size: 11.5px; color: var(--ar-ink2); }
    .ar-rows { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 2px 10px; margin: 0; }
    .ar-rows div { display: contents; }
    .ar-rows dt { font-size: 11px; letter-spacing: .1em; text-transform: uppercase; color: var(--ar-dim); line-height: 1.6; }
    .ar-rows dd { margin: 0; overflow-wrap: anywhere; }
    .ar-cardnote { margin: 8px 0 0; padding-left: 9px; border-left: 3px solid var(--ar-craft); color: var(--ar-soft); }
    .ar-cardnote:empty { margin: 0; padding: 0; border: 0; }
    .ar-panelbtns, .ar-chips { display: flex; flex-wrap: wrap; gap: 6px; }
    /* on a small phone the card is taller than its room and scrolls: its buttons stay in sight at its foot */
    .ar-panelbtns { position: sticky; bottom: -10px; margin: 5px -12px -10px; padding: 4px 12px 10px; background: rgba(10,16,20,.96); }
    .ar-panelbtns #ar-cardclose { margin-left: auto; }
    #ar-cardgo { border-color: var(--ar-craft); }
    .ar-timesaid { margin: 0 0 8px; font-weight: 600; }
    .ar-steps { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 5px; }
    .arview .ar-steps .btn { padding: 0; }
    .ar-timerow { display: flex; align-items: center; gap: 10px; margin-top: 8px; }
    .ar-timerow input { flex: 1; min-width: 0; height: 40px; accent-color: var(--ar-craft); }
    #ar-speed { min-width: calc(10ch + 26px); }
    .arview .ar-chips .btn { color: var(--ar-ink2); }
    .arview .ar-chips .btn[aria-pressed="true"] { border-color: var(--ar-craft); box-shadow: inset 0 0 0 1px var(--ar-craft); color: #FFFFFF; }
    .ar-credits { margin: 8px 0 0; font-size: 11px; color: var(--ar-dim); }
    .ar-credits a { display: inline-block; padding: 4px 0; color: var(--ar-text); }
    .ar-findbox { position: absolute; z-index: 2; left: calc(env(safe-area-inset-left) + 8px); right: calc(env(safe-area-inset-right) + 8px); top: calc(env(safe-area-inset-top) + 8px);
      max-height: calc(100% - 16px); display: flex; flex-direction: column; gap: 8px; box-sizing: border-box; background: rgba(10,16,20,.95); }
    .ar-findtop { display: flex; gap: 6px; }
    /* 16 px, or an iPhone zooms the page in on the field */
    .ar-findtop input { flex: 1; min-width: 0; height: 42px; box-sizing: border-box; padding: 0 10px; border: 1px solid rgba(180,200,212,.4); border-radius: 3px; background: #05090C; color: #FFFFFF;
      font: 500 16px "IBM Plex Mono", ui-monospace, monospace; -webkit-user-select: text; user-select: text; }
    .ar-findtop input::placeholder { color: var(--ar-dim); opacity: 1; }
    .ar-findlist { overflow-y: auto; overscroll-behavior: contain; touch-action: pan-y; min-height: 0; }
    .ar-listhead { margin: 10px 0 4px; font: 600 11px/1.4 "IBM Plex Mono", ui-monospace, monospace; letter-spacing: .1em; text-transform: uppercase; color: var(--ar-dim); }
    .ar-listhead:first-child { margin-top: 0; }
    .ar-listnote { margin: 2px 0 6px; color: var(--ar-ink2); }
    .ar-item { display: block; width: 100%; min-height: 44px; padding: 5px 8px; border: 0; border-top: 1px solid rgba(180,200,212,.16); background: none; color: inherit; text-align: left; font: inherit; }
    .ar-item:hover, .ar-item:focus-visible { background: rgba(180,200,212,.14); }
    .ar-item:focus-visible { outline: 2px solid var(--ar-ink); outline-offset: -2px; }
    .ar-itemname { display: block; font-weight: 600; color: #FFFFFF; white-space: pre-wrap; }
    .ar-itemsub { display: block; font-size: 11.5px; color: var(--ar-ink2); }
    /* a panel takes the readout's place, and not a second piece of the sky */
    .arview[data-panel] .ar-dl { display: none; }
    /* Night: everything on the screen, the camera's picture, the buttons and the search with it, through a red glass, and every colour that
       is written or drawn in given all the red there is, since the glass lets nothing else by: white through it is 5.0 to 1 on the panels'
       dark, and these are 4.8 and over. A layer over the page and no filter on it: a filter would make the panels' fixed places its own. */
    .ar-red { position: absolute; inset: 0; z-index: 3; pointer-events: none; background: #F0301C; mix-blend-mode: multiply; }
    .arview[data-night] {
      --ar-ink: #FFF2EE; --ar-ink2: #FFD0C4; --ar-grid: rgba(255,226,220,.26); --ar-horizon: rgba(255,236,230,.85); --ar-mask: #FFB4C8; --ar-pass: #FFC98A;
      --ar-craft: #FFC4B4; --ar-warn: #FFC090; --ar-aim: #FFAAA0; --ar-text: #FFE6DF; --ar-soft: #FFDCD2; --ar-label: #FFDCD2; --ar-dim: #FFC4B4; --ar-lit: #FFFFFF;
    }
    /* on a wide screen the readout is short and there is sky to spare: the panels stand on it, beside the rail */
    @media (min-width: 900px) and (min-height: 541px) {
      .ar-panel { position: fixed; left: calc(env(safe-area-inset-left) + 76px); bottom: var(--ar-foot, 220px); width: 27em; box-sizing: border-box; max-height: calc(100% - var(--ar-foot, 220px) - 90px); }
      .arview[data-panel] .ar-dl { display: grid; }
      .ar-findbox { right: auto; width: 29em; }
    }
    /* The radar view: the same page with no camera. The radar is the content (arview.ts sizes and places it), the picture and the sky drawn
       over it are not there, and what only they need - the lens, the inset's switch - is gone. The sky's canvas keeps its box, which the
       controller measures the screen by, and is not drawn on. */
    /* The desktop's mouse-look sky (L90): no camera's picture, a sky the hand drags round, and no phone whose head could be the aim */
    .arview[data-look="mouse"] .ar-video, .arview[data-look="mouse"] #ar-aimbtn { display: none; }
    .arview[data-look="mouse"] .ar-sky { cursor: grab; }
    .arview[data-look="mouse"] .ar-sky:active { cursor: grabbing; }
    .arview[data-mode="radar"] .ar-video { display: none; }
    .arview[data-mode="radar"] .ar-sky { visibility: hidden; }
    .arview[data-mode="radar"] .ar-lens, .arview[data-mode="radar"] #ar-fov0, .arview[data-mode="radar"] #ar-radarbtn { display: none; }
    /* On a short phone held upright the radar is what the screen is for, so the readout gives up its two rows about the compass (North,
       Declination), as it does held sideways, and the plot gets the room. */
    @media (orientation: portrait) and (max-height: 700px) { .arview[data-mode="radar"] .ar-dl .ar-more { display: none; } }
    /* A phone held sideways has a 390 px sky, and the whole readout across its foot would leave a band of it. Half the width, the first
       way this was tried, covered the middle, which is where the spacecraft is when the phone is on it. So the readout is a third of the
       width and keeps what pointing needs - the view, the target, the pass, and the clock while it is not the present - and North and
       Declination are left to the phone held upright. */
    @media (orientation: landscape) and (max-height: 540px) {
      .ar-read { right: auto; width: min(34%, 20em); }
      .ar-dl .ar-more { display: none; }
      /* The buttons are closed up a little: Go live, and the four tools where they stay in the column, have to fit its 203 px on a 667 px phone. */
      .ar-actions { gap: 4px; }
      .arview .ar-actions .btn { padding: 0 8px; letter-spacing: 0; }
      #ar-aimbtn { min-width: calc(11ch + 18px); }
      .ar-dl { line-height: 1.3; }
      .arview:not([data-sim]) .ar-dl .ar-clockrow { display: none; }
      .ar-status { top: calc(env(safe-area-inset-top) + 62px); max-width: 30em; }
      /* Opened in that column, Align made it taller than the screen and pushed its own button, and Use my location under it, off the
         top. It is a panel of its own in the lower right instead, scrolling if it has to. */
      .ar-align {
        position: fixed; right: calc(env(safe-area-inset-right) + 12px); bottom: calc(env(safe-area-inset-bottom) + 12px);
        width: min(46%, 26em); max-height: calc(100% - 96px); overflow-y: auto;
      }
      /* the atlas's panels (L115) are where Align is, for the same reason, and the readout keeps its place; the radar gives way */
      .ar-panel { position: fixed; right: calc(env(safe-area-inset-right) + 12px); bottom: calc(env(safe-area-inset-bottom) + 12px); width: min(46%, 27em); box-sizing: border-box; max-height: calc(100% - 78px); }
      .arview[data-panel] .ar-dl { display: grid; }
      .arview[data-panel] .ar-status { left: calc(env(safe-area-inset-left) + 12px); right: calc(46% + 24px); max-width: none; }
      .ar-findbox { left: auto; width: min(60%, 29em); }
      /* In the radar view the panel holds three buttons and no lens row: it is as wide as they are, and the radar keeps the room beside it. */
      .arview[data-mode="radar"] .ar-align { width: auto; }
    }
    /* Held sideways on a screen wide enough, the tools go up into the middle of the top bar, between the title and Close, which is empty;
       the column keeps Go live and the readout. Narrower, they stay in the column. */
    @media (orientation: landscape) and (max-height: 540px) and (min-width: 640px) {
      .ar-tools { position: fixed; top: calc(env(safe-area-inset-top) + 10px); right: calc(env(safe-area-inset-right) + 12px + 76px); display: flex; gap: 4px; }
      /* the title leaves them their width, wrapping its second line (the position, Use my location) when the site's name is long */
      .ar-top > div { max-width: calc(100% - 350px); }
    }
    /* Held sideways on a screen under 640 px wide the tools stay in the column, which cannot then hold the whole readout: it is held below the
       title block and its text scrolls, the buttons staying where they are. */
    @media (orientation: landscape) and (max-height: 540px) and (max-width: 639px) {
      .ar-read { max-height: calc(100% - env(safe-area-inset-top) - 78px); }
      .ar-dl { min-height: 0; overflow-y: auto; overscroll-behavior: contain; touch-action: pan-y; pointer-events: auto; }
    }
  }
</style>
