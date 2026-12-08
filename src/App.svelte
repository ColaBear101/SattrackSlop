<script lang="ts">
  import AppBar from './components/shell/AppBar.svelte';
  import LoadNote from './components/shell/LoadNote.svelte';
  import Stage from './components/stage/Stage.svelte';
  import RailShell from './components/rail/RailShell.svelte';
  import AnswerRail from './components/rail/AnswerRail.svelte';
  import Transport from './components/transport/Transport.svelte';
  import ReportHost from './components/report/ReportHost.svelte';
  import PlannerHost from './components/planner/PlannerHost.svelte';
  import { onKey } from './state/shortcuts';
  import { view } from './state/view.svelte';
</script>

<svelte:window onkeydown={onKey} />

<a class="skip" href="#main">Skip to the page</a>
<a class="skip" href="#report">Skip to the written analysis</a>
<AppBar />
<LoadNote />

<!-- class "app" is what the orbit planner's controller looks for: it sets data-planning on this element while the planner is open -->
<main id="main" class="app" tabindex="-1" data-railhidden={view.railHidden || undefined}>
  <div class="console">
    <div class="stage-zone"><Stage /></div>
    <div class="planner-zone"><PlannerHost place="zone" /></div>
    <div class="rail-zone"><RailShell><AnswerRail /></RailShell></div>
    <div class="transport-zone"><Transport /></div>
  </div>
  <ReportHost />
</main>
<!-- the planner's body-level pieces (#pl-live, the glyph sprite): direct children of the mount node, outside <main> -->
<PlannerHost place="root" />

<style>
  .skip {
    position: absolute; left: var(--space-3); top: -48px; z-index: var(--z-dialog); padding: var(--space-2) var(--space-3);
    background: var(--sel-bg); color: var(--sel-ink); border-radius: var(--r-2); font-weight: 500; text-decoration: none;
  }
  .skip:focus { top: var(--space-2); }
  main { display: block; outline: none; }

  /* narrow and middle: everything in one column, in reading order. The rail's own shell decides whether it is
     a folded panel (middle) or a fixed sheet that takes no room here (narrow). */
  .console { display: grid; grid-template-columns: minmax(0, 1fr); }
  .transport-zone { order: 2; }            /* the controls sit under the picture they drive, ahead of the rail's panel */
  .rail-zone { order: 3; }
  /* the answer sheet is fixed along the bottom edge: the page leaves room for it at its end, and whatever the browser scrolls into view
     (a focused field, the planner's Undo under its list) lands above it, not under it */
  @media (max-width: 719px) { main { padding-bottom: 72px; } :global(html) { scroll-padding-bottom: 72px; } }

  /* wide: the console fills the screen under the bar, stage and rail side by side, the transport docked below */
  @media (min-width: 1100px) {
    .console {
      height: calc(100dvh - var(--bar-h)); min-height: 600px;
      grid-template-columns: minmax(0, 1fr) var(--rail-w); grid-template-rows: minmax(0, 1fr) auto;
      grid-template-areas: 'stage rail' 'transport transport';
    }
    .stage-zone { grid-area: stage; min-height: 0; overflow: auto; }
    .rail-zone { grid-area: rail; min-height: 0; overflow: hidden; }
    .transport-zone { grid-area: transport; }
    /* the answer panel folded away (L78): the stage takes the width; the planner's drawer, below, still takes the rail's cell when open */
    .app[data-railhidden] .console { grid-template-columns: minmax(0, 1fr); grid-template-areas: 'stage' 'transport'; }
    .app[data-railhidden] .rail-zone { display: none; }
  }

  /* The orbit planner's cell. It is nothing while the planner is shut: the controller sets data-planning on <main> when it opens
     and takes it off when it closes. Open, it has three presentations (components/planner/planner.css says what is inside),
     chosen by the media queries the controller reads in mode(), which are written here in the same words:
       flow    <= 900 px wide: a panel in the one column, between the stage and the transport; the rail is still there below
       drawer  >= 901 wide and >= 561 tall: the console becomes the wide layout whatever its width, and the planner takes the
               rail's cell, wider than the rail was (the rail is hidden while it is open)
       sheet   >= 901 wide and <= 560 tall: the planner is fixed over the whole screen and takes no cell; the stage keeps the
               width and the rail is hidden */
  .planner-zone { display: none; }
  .app:global([data-planning]) .planner-zone { display: grid; grid-template: minmax(0, 1fr) / minmax(0, 1fr); min-width: 0; min-height: 0; order: 1; }

  @media (min-width: 901px) and (min-height: 561px) {
    .app:global([data-planning]) .rail-zone { display: none; }
    .app:global([data-planning]) .console {
      height: calc(100dvh - var(--bar-h)); min-height: 0;     /* the planner's Add bar stays in view: the console is what is left of the screen */
      grid-template-columns: minmax(0, 1fr) clamp(372px, 31vw, 456px); grid-template-rows: minmax(0, 1fr) auto;
      grid-template-areas: 'stage planner' 'transport transport';
    }
    .app:global([data-planning]) .stage-zone { grid-area: stage; min-height: 0; overflow: auto; }
    .app:global([data-planning]) .planner-zone { grid-area: planner; overflow: hidden; }
    .app:global([data-planning]) .transport-zone { grid-area: transport; }
    /* below 1100 px the globe is sized for a one-column page; here it is in a cell, so it takes the wide layout's height */
    .app:global([data-planning]) .stage-zone :global(.viewport) { height: clamp(340px, calc(100dvh - var(--bar-h) - var(--transport-h) - 132px), 880px); }
    /* The stage keeps its gutters, so the narrowest drawer (901 px) leaves the globe 497 px, and the clock on its left meets the camera row on its
       right ("UTC" ran into "CAMERA"). The fifth camera (Close-up, L72) made the row 66 px longer, and the observer's button is as long as the
       observer's name (up to 24 letters). So, in the drawer: up to 1100 px the captions go, as they do on a phone (the buttons say what they
       are), and the observer's button is at most 6em wide, its sides included (an ellipsis ends a longer name; GlobeControls holds it to 9em from 760 px up, 7em below); up to
       1000 px the camera buttons also draw in their sides, 8 px to 4, and give up the 44 px least width a touch screen gives them (they keep
       its height), or Free and POV stay 44 px wide whatever their sides. Then the longest five-camera row cleared the clock by 6 px at 901 ("Bangkok" by 22),
       by about 70 at 1001 and at 1101 with its caption back, touch or not. The sixth camera (Onboard, L89) took 64 px of that, and a
       classic scrollbar, which takes up to 17 px of the page that a media query still counts, the rest: with the longest name the row met
       the clock at 1001 and 1101 (measured with 15 px scrollbars, -2.6 and +0.9 px). So the captions now go up to 1124 px, and the
       controls go under the clock up to 1024 px; past each the row clears it by 21 px or more (19 with 17 px scrollbars). */
    @media (max-width: 1124px) {
      .app:global([data-planning]) .stage-zone :global(.seglabel) { display: none; }
      .app:global([data-planning]) .stage-zone :global(#lbl-camsite) { max-width: 6em; }
    }
    @media (max-width: 1000px) { .app:global([data-planning]) .stage-zone :global(.camseg .cam) { padding: 0 var(--space-1); min-width: 0; } }
    /* the sixth camera (Onboard, L89) made the row 64 px longer again, more than it cleared the clock by up to 1024 px (a scrollbar
       counted): there the controls go under the clock, clear of it with the two lines it adds in POV (the lens and the ground's resolution) */
    @media (max-width: 1024px) { .app:global([data-planning]) .stage-zone :global(.controls) { top: calc(var(--space-3) + 104px); } }
    /* ...where the key, which grows up from the globe's foot, met them in a window up to 800 px tall (the globe is 340 to 524 px there)
       with Orbital elements or a colouring on: there it keeps only the rows of the layer that asked for it, the elements' five or else
       the catalogue's colours, as a short screen's key does (Globe.svelte) */
    @media (max-width: 1024px) and (max-height: 800px) {
      .app:global([data-planning]) .stage-zone :global(.o3-key.kel-on > li:not(.kel)) { display: none; }
      .app:global([data-planning]) .stage-zone :global(.o3-key:has(.kcc) > li:not(.kcc):not(.kel)) { display: none; }
    }
    /* a touch screen's taller buttons bring the Layers row down to 214 px, and in a window up to 640 px tall the elements' five rows
       still reach under it where the globe is narrowest: there the key is not shown while they are drawn */
    @media (max-width: 1024px) and (max-height: 640px) and (pointer: coarse) {
      .app:global([data-planning]) .stage-zone :global(.o3-key.kel-on) { display: none; }
    }
  }
  @media (min-width: 901px) and (max-height: 560px) {
    .app:global([data-planning]) .rail-zone { display: none; }
    .app:global([data-planning]) .console { grid-template-columns: minmax(0, 1fr); grid-template-areas: 'stage' 'transport'; }
    .app:global([data-planning]) .planner-zone { display: contents; }
  }
</style>
