<script lang="ts">
  import meta from '../../../data/catalogue.meta.json';
  import { app, PINNED } from '../../state/app.svelte';
  import { isCustom } from '../../lib/planner/custom';
  import { session } from '../planner/session.svelte';
  import { live } from '../../state/live.svelte';
  import { wall } from '../../state/wall.svelte';
  import { iso } from '../../lib/text/fmt';
  import { ages } from '../../lib/text/provenance';
  import Picker from './Picker.svelte';
  import ObserverChip from './ObserverChip.svelte';
  import ThemeToggle from './ThemeToggle.svelte';
  import Button from '../ui/Button.svelte';
  import { PINNED_SENTENCE } from '../../lib/text/planner';
  import Icon from '../ui/Icon.svelte';
  import { watch } from '../../state/watch.svelte';
  import { WATCH_LABEL } from '../../lib/text/watch';
  import { globe } from '../stage/globe-state.svelte';
  import { prefs } from '../../state/prefs.svelte';
  import { EMBED_BUTTON, EMBED_BUTTON_TITLE } from '../../lib/text/embed-open';

  const E = $derived(app.analysis?.E);
  /* A snapshot of the entry's fields, new on every load: an orbit the reader designed is edited in place, and a view that read its name
     off an object whose identity did not change would never hear of it. */
  const entry = $derived.by(() => {
    void app.rev;
    const e = app.entry;
    return e ? { name: e.name, l1: e.l1, l2: e.l2, satnum: e.satnum, custom: isCustom(e) } : null;
  });
  const built = new Date(meta.fetched);
  /* how old the element set is, against the real time of day (the transport's clock can be anywhere) */
  const A = $derived(entry && E ? ages({
    custom: entry.custom, prov: live.provOf(entry.satnum), embedded: app.isEmbedded(entry),
    now: wall.now, epoch: E.epoch, name: entry.name, satnum: entry.satnum, fetched: built, source: meta.source, pinned: PINNED
  }) : null);

  /* The watchlist's star (CHANGES-FROM-LEGACY.md, L60): whether the spacecraft on screen is watched is read here, and a press is a
     chunk of its own (state/watch-press.ts), asked for at the first one, for the one on screen when it was pressed. */
  const watched = $derived(!!entry && watch.list.includes(entry.satnum));
  function star() {
    const e = entry;
    if (e) import('../../state/watch-press').then(m => m.press(e), () => {});
  }

  /* L102: the embed's builder, a chunk of its own fetched at the first press of Embed, beside the star: it puts the spacecraft on screen
     in another page, on the stage's tab (globe or map) as it is. It is handed the stores, as the close-up is. */
  let Embed = $state.raw<typeof import('../share/EmbedBuilder.svelte').default | null>(null);
  const embed = () => import('../share/EmbedBuilder.svelte').then(m => { Embed = m.default; }, () => {});
</script>

<header class="bar bar-top">
  <!-- The star (L60) is a toggle: its name stays "Watch", aria-pressed says whether it is on. A spacecraft is starred by its number, so
       an orbit of the reader's own has none: the star is hidden for it. It is drawn in one of two places, and only one is ever displayed:
       from 720 px beside the name (#watchstar), on the name's row, which is taller than it, so the header is no taller and the line of
       ids under the name, nearly full at some widths, wraps no sooner; on a phone, where the name wraps in its own column and a star
       beside it would cost a long name a line, at the end of that line of ids, after the age chip, as the two wrap together. -->
  {#snippet starButton(id: string | undefined)}
    <button type="button" {id} class="star" hidden={entry?.custom} aria-pressed={watched} aria-label={WATCH_LABEL}
            title={WATCH_LABEL} onclick={star}><Icon name="star" size={14} /></button>
  {/snippet}
  <!-- Embed (L102): from 720 px beside the name, after the star, with its word, as small as the star; on a phone, where the line of ids has
       no room for another target 8 px clear of the star, in the header's second row beside Plan, a full-size button with the icon alone
       (#embedphone). Only one is ever displayed, and its name is its word either way. -->
  {#snippet embedButton(id: string)}
    <button type="button" {id} class="emb" aria-haspopup="dialog" aria-label={EMBED_BUTTON} title={EMBED_BUTTON_TITLE} onclick={embed}><Icon
            name="code" size={id === 'embedbtn' ? 14 : 18} /><span aria-hidden="true">{EMBED_BUTTON}</span></button>
  {/snippet}
  <div class="id">
    <div class="nameln">
      <Picker />
      {#if entry}{@render starButton('watchstar')}{@render embedButton('embedbtn')}{/if}
    </div>
    {#if E && A && entry}
      <p class="ids mono">
        <!-- An orbit the reader designed has no catalogue number, and a made-up one beside a real label is the thing to avoid: the two
             numbers and their separators are hidden for it and the chip, which opens it in the planner, is shown in their place. The nodes
             stay, and say what they are, so nothing reads a number that is not there. -->
        <button type="button" class="chip custom-chip" id="customchip" hidden={!entry.custom}><span class="dot"></span>Custom orbit · edit</button>
        <span hidden={entry.custom}><abbr title="NORAD catalogue number, the US Space Force's number for this object">NORAD</abbr> <b id="idnorad">{entry.custom ? 'none · custom' : E.satnum}</b></span><span class="sep" hidden={entry.custom}>·</span>
        <span hidden={entry.custom}><abbr title="COSPAR ID, the international designator: launch year, launch of that year, piece">COSPAR</abbr> <b id="idcospar">{entry.custom ? '—' : E.cospar}</b></span><span class="sep wide-only" hidden={entry.custom}>·</span>
        <span class="wide-only">Epoch <b id="idepoch">{iso(E.epoch)}</b></span>
        <span class="agegrp"><span class="chip" id="agechip" class:stale={A.chip.stale} title={A.chip.title}><span id="agetext">{A.chip.text}</span></span>{@render starButton(undefined)}</span>
        {#if PINNED}
          <span class="chip snapshot" title="The embedded element sets, each window opening at its set's epoch: the figures in the README">assignment snapshot</span>
        {/if}
      </p>
    {/if}
  </div>
  <div class="tools">
    <div class="t-obs"><ObserverChip /></div>
    <!-- The planner is a chunk of its own: this opens it, bringing it in first if it is not yet here. Once it is, its own listener takes the
         click, and under the assignment snapshot the button says why it does nothing. The controller owns aria-expanded. -->
    <div class="t-plan" hidden={session.failed}>
      <Button variant="default" id="planopen" aria-expanded="false" aria-controls="planner" aria-label="Plan an orbit"
              aria-disabled={PINNED ? 'true' : undefined} title={PINNED ? PINNED_SENTENCE : undefined}
              onclick={() => { if (!PINNED && !session.enabled) void session.open('pill'); }}>
        <svg viewBox="0 0 10 10" width="10" height="10" aria-hidden="true"><path d="M5 1v8M1 5h8" stroke="currentColor" stroke-width="1.6" fill="none"/></svg><span>Plan<span class="pl-more">{' '}an orbit</span></span>
      </Button>
    </div>
    <div class="t-emb">{#if entry}{@render embedButton('embedphone')}{/if}</div>
    <div class="t-theme"><ThemeToggle /></div>
  </div>
</header>
{#if Embed}<Embed {app} {globe} tab={prefs.tab} onclose={() => { Embed = null; }} />{/if}
<p class="plannote" id="plannote" hidden={!PINNED}>{#if PINNED}{PINNED_SENTENCE}{' '}<a href="?">Back to the live element sets</a>.{/if}</p>

<style>
  .bar {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--space-2) var(--space-4);
    min-height: var(--bar-h); padding: var(--space-2) var(--space-4);
    background: var(--chrome); color: var(--chromeink); border-bottom: 1px solid var(--chromerule);
  }
  .id { min-width: 0; flex: 1 1 340px; }
  .ids { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 var(--space-2); margin: 0; color: var(--muted); font-size: var(--fs-0); }
  .ids b { font-weight: 500; color: var(--ink2); }
  .sep { opacity: .5; }
  .chip {
    display: inline-flex; align-items: center; padding: 0 var(--space-2); border: 1px solid var(--chromerule);
    border-radius: var(--r-pill); font-size: var(--fs-0); color: var(--muted); margin-left: var(--space-1);
  }
  .chip[hidden] { display: none; }
  .custom-chip { background: none; font-family: inherit; color: var(--ink2); border-color: var(--track); cursor: pointer; }
  .custom-chip:hover { color: var(--ink); }
  .custom-chip .dot { width: 8px; height: 8px; margin-right: var(--space-1); border-radius: 50%; background: var(--observer); }
  .plannote { margin: 0; padding: var(--space-1) var(--space-4); background: var(--sunk); border-bottom: 1px solid var(--rule); color: var(--ink2); font-size: var(--fs-1); }
  .plannote[hidden] { display: none; }
  .chip.stale { border-color: var(--warn); color: var(--warn); }
  /* the name's row: the picker's title, then the star, 8 px clear of it (a 24 px target needs that much room where the pointer is a
     finger). The title gives way to it (its name ends in an ellipsis), so the star stays inside the row with the longest names */
  .nameln { display: flex; align-items: center; gap: var(--space-2); min-width: 0; }
  .nameln > :global(.pop) { min-width: 0; }
  /* the star: 20 px, 24 px where the pointer is a finger (inside the 40 px of the title's row; on a phone's line of ids, 8 px clear of
     the title above it and the observer below); outlined, and filled in the link colour while it is on */
  .agegrp { display: inline-flex; align-items: center; gap: var(--space-1); white-space: nowrap; }
  .star {
    flex: none; display: inline-flex; align-items: center; justify-content: center; width: 20px; height: 20px; padding: 0;
    border: 0; border-radius: var(--r-1); background: none; color: var(--muted); cursor: pointer;
  }
  .star[hidden], .ids .star { display: none; }
  /* the ring inside the star's own box, as the segmented controls draw theirs (on the line of ids it is as tall as the line) */
  .star:focus-visible { outline-offset: -2px; }
  @media (hover: hover) { .star:hover { color: var(--ink); background: var(--hover); } }
  .star[aria-pressed='true'] { color: var(--link); }
  .star[aria-pressed='true'] :global(svg) { fill: currentColor; }
  @media (pointer: coarse) { .star { width: 24px; height: 24px; } }
  .chip.snapshot { border-color: var(--link); color: var(--link); }
  /* Embed beside the name: the star's size and look, with its word (a phone's is #embedphone, beside Plan) */
  .emb {
    flex: none; display: inline-flex; align-items: center; justify-content: center; gap: var(--space-1); min-width: 20px; height: 20px;
    padding: 0 var(--space-1); border: 0; border-radius: var(--r-1); background: none; color: var(--muted); font: inherit;
    font-size: var(--fs-0); cursor: pointer;
  }
  .emb:focus-visible { outline-offset: -2px; }
  @media (hover: hover) { .emb:hover { color: var(--ink); background: var(--hover); } }
  @media (pointer: coarse) { .emb { min-width: 24px; height: 24px; } }
  .t-emb { display: none; }
  /* a phone's, beside Plan: the icon alone, as large and as framed as Plan */
  .t-emb .emb {
    width: var(--tap); height: var(--tap); border: 1px solid var(--chromerule); border-radius: var(--r-2); background: var(--chrome2);
    color: var(--chromeink);
  }
  .t-emb .emb span { display: none; }
  /* after the age chip, so that where the row is tight the snapshot label goes first: the age chip is the stale flag, and the note under the bar says the same */
  @media (min-width: 1100px) and (max-width: 1239px) { .chip.snapshot { display: none; } }
  .tools { display: flex; align-items: center; gap: var(--space-2); flex-wrap: wrap; }
  /* The pill says "Plan" alone where the header is tight (its name for a screen reader is "Plan an orbit" either way): it is the one cell
     that grows with its words, and the header must be as tall with it as without it. The old page's rule, at the old page's width. */
  @media (max-width: 1080px) { .pl-more { display: none; } }
  /* one line of ids still about 900 px, where the row is tightest, once a set is 100 days old ("epoch 101.7 days old") */
  @media (min-width: 861px) and (max-width: 960px) { .ids { column-gap: var(--space-1); } }

  /* narrow: the name and the theme toggle share a row, the observer, Embed and the planner sit under them, and the
     ids shrink to NORAD and the age chip, so the first screen is mostly the map */
  @media (max-width: 719px) {
    .bar { display: grid; grid-template-columns: minmax(0, 1fr) auto auto; grid-template-areas: 'id id theme' 'obs emb plan'; align-items: center; padding: var(--space-2) var(--space-3); }
    .id { grid-area: id; flex: none; }
    .tools { display: contents; }
    .t-theme { grid-area: theme; justify-self: end; }
    .t-obs { grid-area: obs; justify-self: start; min-width: 0; }
    .t-plan { grid-area: plan; justify-self: end; }
    .t-emb { display: block; grid-area: emb; justify-self: end; }
    .wide-only { display: none; }
    /* the star after the age chip, not beside the name, which here wraps in its own column */
    .nameln .star, .nameln .emb { display: none; }
    .ids .star:not([hidden]) { display: inline-flex; }
  }
  /* wide: one row of fixed height, because the console below is sized to what is left of the screen */
  @media (min-width: 1100px) {
    .bar { flex-wrap: nowrap; height: var(--bar-h); }
    .ids { flex-wrap: nowrap; white-space: nowrap; overflow: hidden; }
  }
</style>
