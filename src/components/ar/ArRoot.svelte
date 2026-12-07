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
     first time it did). Every selector begins with .arview or an ar- name. */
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
  <div class="ar-read">
    <dl class="ar-dl">
      <div><dt>View</dt><dd id="ar-view">—</dd></div>
      <div class="ar-more"><dt>North</dt><dd id="ar-north">—</dd></div>
      <div class="ar-more"><dt>Declination</dt><dd><span id="ar-decl">—</span>{' '}·{' '}<abbr title="World Magnetic Model 2025: the model of the Earth’s magnetic field that NOAA and the British Geological Survey publish for 2025 to 2030">WMM2025</abbr></dd></div>
      <div class="ar-clockrow"><dt>Clock</dt><dd id="ar-clock">—</dd></div>
      <div><dt>Target</dt><dd id="ar-target">—</dd></div>
      <div><dt>Pass</dt><dd id="ar-pass">—</dd></div>
    </dl>
    <div class="ar-actions">
      <button class="btn" id="ar-live" type="button" hidden>Go live</button>
      <button class="btn" id="ar-retry" type="button" hidden>Try again</button>
      <!-- the tools: in the row with Go live where the screen is upright; in the top bar's free middle where it is held sideways -->
      <div class="ar-tools">
        <button class="btn" id="ar-snap" type="button" title="Save a picture of what this view shows" disabled>Snap</button>
        <button class="btn" id="ar-aimbtn" type="button" aria-label="Aim: camera — the crosshair follows the camera on the back of the phone; press to follow the phone’s head, its top edge, instead">Aim: camera</button>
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
    .ar-sub { margin: 3px 0 0; font-size: 11px; color: #AFC3CE; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .ar-status {
      position: absolute; left: 12px; right: 12px; top: calc(env(safe-area-inset-top) + 74px); margin: 0 auto; max-width: 34em;
      padding: 9px 12px; background: rgba(10,16,20,.88); border-left: 3px solid #D69A5C; border-radius: 0 3px 3px 0;
      font-size: 12.5px; line-height: 1.5; color: #CFE3EE; pointer-events: none;
    }
    .ar-status.info { border-left-color: #8AA0AC; }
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
    .ar-dl dt { font-size: 11px; letter-spacing: .12em; text-transform: uppercase; color: #8AA0AC; }
    .ar-dl dd { margin: 0; color: #DCE8EE; overflow-wrap: anywhere; }
    .ar-dl abbr[title] { pointer-events: auto; }
    .ar-actions, .ar-align { display: flex; flex-wrap: wrap; gap: 6px; justify-content: flex-end; }
    .ar-tools { display: contents; }
    .ar-align {
      padding: 8px; background: rgba(10,16,20,.86); border: 1px solid rgba(180,200,212,.28); border-radius: 3px;
      backdrop-filter: blur(6px); font-size: 11.5px; color: #C6D6DE; pointer-events: auto;
    }
    .ar-lens { display: flex; align-items: center; gap: 8px; flex: 1 1 100%; }
    .ar-lens input { flex: 1; accent-color: #55D1E7; }
    /* the buttons: the dark glass the globe's own buttons wear */
    .arview .btn {
      min-height: 40px; pointer-events: auto; padding: 0 12px; border: 1px solid rgba(180,200,212,.28); border-radius: 3px;
      background: rgba(10,16,20,.72); color: #DCE8EE; backdrop-filter: blur(6px); font: 500 12px "IBM Plex Mono", ui-monospace, monospace; letter-spacing: .02em;
    }
    .arview .btn:hover:not(:disabled) { background: rgba(180,200,212,.16); }
    .arview .btn:disabled { opacity: .5; }
    /* the Aim switch keeps the width of its longer label (11 characters), so the buttons beside it do not move under a finger */
    #ar-aimbtn { min-width: calc(11 * (1ch + .02em) + 26px); }
    .arview .btn:focus-visible, .arview input:focus-visible { outline: 2px solid #EAF2F6; outline-offset: 2px; }
    #ar-alignbtn[aria-expanded="true"] { background: #E8EFF2; border-color: #E8EFF2; color: #0A1016; }
    #ar-radarbtn[aria-pressed="true"] { border-color: var(--ar-aim); box-shadow: inset 0 0 0 1px var(--ar-aim); }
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
