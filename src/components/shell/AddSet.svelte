<script lang="ts">
  import { readPaste } from '../../lib/catalogue/addset';
  import { ADD_BUSY, ADD_FETCH, ADD_HOW, ADD_LABEL, ADD_PLACEHOLDER, ADD_SHOW } from '../../lib/text/addset';
  import { addFrom } from '../../state/addset';
  import Button from '../ui/Button.svelte';

  /* The picker's "Paste a TLE or OMM, or look up a NORAD number" (CHANGES-FROM-LEGACY.md, L97): a chunk of its own, made at the first
     press of the picker's button. One field takes all three; its button says which it will do. What it did, or why it would not, is
     said under it in a live region. `initial`: what was typed in the picker's search, when that was a number; `done`: the set is on
     screen, and the picker closes. */
  let { initial = '', done }: { initial?: string; done: () => void } = $props();

  // svelte-ignore state_referenced_locally
  let text = $state(initial);
  let busy = $state(false);
  let said = $state('');
  let bad = $state(false);
  const isNumber = $derived(readPaste(text).kind === 'number');

  async function go(e?: Event) {
    e?.preventDefault();
    if (busy) return;
    busy = true; said = isNumber ? ADD_BUSY : ''; bad = false;
    try {
      const r = await addFrom(text);
      said = r.said; bad = !r.ok;
      if (r.ok) done();
    } finally { busy = false; }
  }
  /* Ctrl+Enter or Cmd+Enter in the field: a plain Enter is a new line, which a TLE needs */
  function key(e: KeyboardEvent) { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) void go(e); }
</script>

<form class="add" onsubmit={go}>
  <label for="addset">{ADD_LABEL}</label>
  <textarea id="addset" rows="4" spellcheck="false" autocomplete="off" autocapitalize="off" placeholder={ADD_PLACEHOLDER}
            bind:value={text} onkeydown={key} aria-describedby="addset-said addset-how"></textarea>
  <div class="row">
    <Button type="submit" variant="primary" size="sm" disabled={busy || !text.trim()}>{isNumber ? ADD_FETCH : ADD_SHOW}</Button>
    <p id="addset-said" class="said" class:bad role="status" aria-live="polite">{said}</p>
  </div>
  <p id="addset-how" class="how">{ADD_HOW}</p>
</form>

<style>
  .add { display: grid; gap: var(--space-2); margin-top: var(--space-2); padding: var(--space-3); border-top: 1px solid var(--rule); }
  label { color: var(--ink2); font-size: var(--fs-1); }
  textarea {
    width: 100%; min-height: 84px; resize: vertical; padding: var(--space-2);
    border: 1px solid var(--rule); border-radius: var(--r-2); background: var(--sunk); color: var(--ink);
    font: var(--fs-0)/1.4 var(--mono, ui-monospace, monospace); white-space: pre; overflow-x: auto;
  }
  textarea:focus { outline: none; border-color: var(--focus); box-shadow: 0 0 0 1px var(--focus); }
  .row { display: flex; align-items: baseline; gap: var(--space-3); flex-wrap: wrap; }
  .said { flex: 1; min-width: 0; margin: 0; color: var(--ink2); font-size: var(--fs-1); overflow-wrap: anywhere; }
  .said.bad { color: var(--bad); }
  .how { margin: 0; color: var(--muted); font-size: var(--fs-0); line-height: 1.4; }
</style>
