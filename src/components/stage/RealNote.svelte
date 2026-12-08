<script lang="ts">
  import { NOTE_KEEP, NOTE_LABEL, NOTE_OFFER, NOTE_SWITCH, noteWhy, type AffordReason } from '../../lib/text/realnote';

  /* The note that suggests a lighter surface (CHANGES-FROM-LEGACY.md, L98): shown over the globe, under its controls, while the Realistic
     surface is on and the device did not pass scene/afford.ts's test. It says why, offers "Blue Marble & city lights" in one press, and
     goes when either button is pressed; either is remembered (`gt.realnote`), so a reader who has answered is not asked again. A chunk of
     its own, fetched only when the test fails: it imports nothing from the entry, so the surface is switched through `onswitch`. */
  let { reason, n, onswitch }: { reason: AffordReason; n: number; onswitch: () => void } = $props();

  const KEY = 'gt.realnote';
  let gone = $state((() => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } })());
  function answered(): void {
    gone = true;
    try { localStorage.setItem(KEY, '1'); } catch { /* private window: for this visit */ }
  }
</script>

{#if !gone}
  <div class="realnote" id="realnote" role="status" aria-label={NOTE_LABEL}>
    <p>{noteWhy(reason, n)} {NOTE_OFFER}</p>
    <div class="rnb">
      <button type="button" class="rnbtn go" id="realnote-switch" onclick={() => { answered(); onswitch(); }}>{NOTE_SWITCH}</button>
      <button type="button" class="rnbtn" id="realnote-keep" onclick={answered}>{NOTE_KEEP}</button>
    </div>
  </div>
{/if}

<style>
  .realnote {
    max-width: 300px; padding: 10px 12px; border-radius: 4px; background: rgba(10, 16, 20, .88); border: 1px solid rgba(180, 200, 212, .28);
    backdrop-filter: blur(6px); color: #DCE8EE; text-align: left;
  }
  p { margin: 0; font-size: var(--fs-1); line-height: 1.45; }
  .rnb { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 9px; }
  .rnbtn {
    flex: 1 1 auto; min-height: 32px; padding: 0 10px; border-radius: 3px; border: 1px solid rgba(180, 200, 212, .35); background: transparent;
    color: #DCE8EE; font-family: var(--font-mono); font-size: var(--fs-0); cursor: pointer;
  }
  .rnbtn:hover { background: rgba(180, 200, 212, .16); }
  .rnbtn:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }
  /* the pass list's ink on this orange: white on the light theme's, the panel's own dark on the dark theme's, 4.5:1 on both (axe) */
  .rnbtn.go { background: var(--contact); border-color: var(--contact); color: var(--sel-ink); }
  @media (pointer: coarse) { .rnbtn { min-height: var(--tap); } }
  /* a phone: the controls are a strip along the bottom of the globe; the note goes across it, above the cameras */
  @media (max-width: 719px) { .realnote { grid-column: 1 / -1; order: -1; max-width: none; } }
</style>
