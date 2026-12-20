<svelte:options css="injected" />

<script lang="ts">
  import { app } from '../../state/app.svelte';
  import { also } from '../../state/also.svelte';
  import { rank } from '../../lib/catalogue/rank';
  import { ALSO_MAX, alsoColour } from '../../lib/catalogue/also';
  import { isCustom } from '../../lib/planner/custom';
  import * as W from '../../lib/text/also';

  /* The spacecraft shown with the one on screen (CHANGES-FROM-LEGACY.md, L104): a dialog of its own chunk, opened by the picker's Show
     other spacecraft with it, made once at the end of the page (../stage/also-chunk.ts) and shown while the store says it is open. The ones
     shown with it, each with its colour, a button that analyses it instead and one that takes it off; under them a search over the
     catalogue, as the picker's (rank()), whose answers are ticked to be shown. The list is the store's, which writes it into the address
     as it changes. Its styles are injected with it (css="injected"), so the chunk is one file the entry names. */

  const LISTED = 40;
  let query = $state('');
  let said = $state('');
  let dlg: HTMLDialogElement;
  let find: HTMLInputElement;

  const on = $derived.by(() => { void app.rev; return app.entry; });
  const onNum = $derived(on && !isCustom(on) ? on.satnum : null);
  const hits = $derived(rank(app.catalogue, query));
  const shown = $derived(hits.slice(0, LISTED));
  const more = $derived(hits.length - shown.length);
  const rows = $derived(also.list.map((n, i) => ({ n, i, e: app.embedded(n) })).filter(r => !!r.e));

  function tick(n: string, v: boolean) { said = ''; if (v) also.add(n); else also.drop(n); }
  function swap(n: string) {
    const name = app.embedded(n)?.name ?? n;
    said = also.swap(n) ? '' : W.alsoRefused(name);
  }

  $effect(() => { if (also.open && !dlg.open) { query = ''; said = ''; dlg.showModal(); find.focus(); } });
</script>

<!-- the console's keys (the clock's Space and arrows, g and m for the tabs) are not for a press inside the dialog -->
<!-- closed, the focus goes back to the picker's button (the picker the dialog was opened from has closed) -->
<dialog bind:this={dlg} class="alsodlg" id="alsodialog" aria-labelledby="alsohead" onclose={() => { also.open = false; (document.getElementById('satname')?.closest('button') as HTMLElement | null)?.focus(); }} onkeydown={e => e.stopPropagation()}>
  <header>
    <h2 id="alsohead">{W.ALSO_HEAD}</h2>
    <button type="button" class="x" aria-label={W.ALSO_CLOSE} title={W.ALSO_CLOSE} onclick={() => dlg.close()}>×</button>
  </header>
  <div class="body">
    <p class="lead">{onNum && on ? W.alsoLead(on.name) : W.ALSO_CUSTOM_LEAD}</p>

    <h3 id="alsoshown">{W.ALSO_SHOWN} <span class="count mono">{rows.length} / {ALSO_MAX}</span></h3>
    {#if rows.length}
      <ul class="shown" aria-labelledby="alsoshown">
        {#each rows as r (r.n)}
          <li data-satnum={r.n}>
            <i class="sw" style="--c:{alsoColour(r.i)}"></i>
            <span class="nm">{r.e!.name}</span><span class="id mono">{r.n}</span>
            {#if r.n === onNum}
              <span class="here">{W.ALSO_HERE}</span>
            {:else}
              <button type="button" class="act" title={W.alsoScreenTitle(r.e!.name, on?.name ?? '')} onclick={() => swap(r.n)}>{W.ALSO_SCREEN}</button>
            {/if}
            <button type="button" class="rm" aria-label={W.alsoRemove(r.e!.name)} title={W.alsoRemove(r.e!.name)} onclick={() => tick(r.n, false)}>×</button>
          </li>
        {/each}
      </ul>
      <button type="button" class="act clear" onclick={() => { said = ''; also.clear(); }}>{W.ALSO_CLEAR}</button>
    {:else}
      <p class="note">{W.ALSO_NONE_YET}</p>
    {/if}
    <p class="said" role="status">{said}</p>

    <label class="find" for="alsofind">{W.ALSO_FIND}</label>
    <input id="alsofind" type="search" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" aria-describedby="alsofindhint"
           bind:this={find} bind:value={query}>
    <p class="hint" id="alsofindhint">{W.ALSO_FIND_HINT}</p>
    {#if shown.length}
      <ul class="hits" id="alsohits" aria-label={W.ALSO_RESULTS}>
        {#each shown as idx (idx)}
          {@const c = app.catalogue[idx]!}
          {@const has = also.has(c.satnum)}
          <li>
            <label class:off={c.satnum === onNum || (!has && also.full)}>
              <input type="checkbox" value={c.satnum} checked={has || c.satnum === onNum} disabled={c.satnum === onNum || (!has && also.full)}
                     onchange={e => tick(c.satnum, e.currentTarget.checked)}>
              <span class="nm">{c.name}</span>{#if c.satnum === onNum}<span class="here">{W.ALSO_HERE}</span>{/if}<span class="id mono">{c.satnum}</span>
            </label>
          </li>
        {/each}
      </ul>
    {:else}
      <p class="note">{W.ALSO_NOTHING}</p>
    {/if}
    {#if more > 0}<p class="note">{W.alsoMore(more)}</p>{/if}
    {#if also.full}<p class="note" id="alsofull">{W.ALSO_FULL}</p>{/if}
  </div>
  <footer>
    <button type="button" class="primary" onclick={() => dlg.close()}>{W.ALSO_DONE}</button>
  </footer>
</dialog>

<style>
  .alsodlg {
    width: min(560px, calc(100vw - 24px)); max-height: calc(100dvh - 24px); padding: 0; border: 1px solid var(--rule); border-radius: var(--r-3);
    background: var(--panel); color: var(--ink); box-shadow: 0 24px 64px -24px rgba(0, 0, 0, .5); font-size: var(--fs-1);
    display: flex; flex-direction: column;
  }
  .alsodlg:not([open]) { display: none; }
  .alsodlg::backdrop { background: rgba(5, 9, 12, .55); }
  header { flex: none; display: flex; align-items: center; justify-content: space-between; padding: var(--space-3) var(--space-4); border-bottom: 1px solid var(--rule); }
  h2 { margin: 0; font: 600 var(--fs-3) var(--font-head); }
  .x { width: 32px; height: 32px; border: 0; border-radius: var(--r-2); background: transparent; color: var(--ink2); font-size: 22px; line-height: 1; cursor: pointer; }
  .x:hover { background: var(--hover); color: var(--ink); }
  .body { flex: 1 1 auto; min-height: 0; overflow: auto; padding: var(--space-3) var(--space-4); }
  .lead { margin: 0 0 var(--space-3); color: var(--ink2); line-height: var(--lh-body); }
  h3 { margin: 0 0 var(--space-2); font-family: var(--font-mono); font-size: var(--fs-0); font-weight: 500; letter-spacing: .08em; text-transform: uppercase; color: var(--muted); }
  .count { letter-spacing: 0; }
  ul { list-style: none; margin: 0; padding: 0; }
  .shown li { display: flex; align-items: center; gap: var(--space-2); min-height: 32px; padding: 2px 0; border-bottom: 1px solid var(--rule); }
  .sw { flex: none; width: 10px; height: 10px; border-radius: 50%; background: var(--c); }
  .nm { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .id { color: var(--muted); font-size: var(--fs-0); }
  .shown .id { margin-right: auto; }
  .here { flex: none; padding: 0 var(--space-2); border: 1px solid var(--track); border-radius: var(--r-pill); color: var(--ink2); font-size: var(--fs-0); }
  .act {
    flex: none; min-height: 28px; padding: 0 var(--space-3); border: 1px solid var(--rule); border-radius: var(--r-2); background: transparent; color: var(--ink);
    font: 500 var(--fs-0) var(--font-sans); cursor: pointer;
  }
  .act:hover { background: var(--hover); }
  .rm { flex: none; width: 28px; height: 28px; border: 0; border-radius: var(--r-2); background: transparent; color: var(--ink2); font-size: 18px; line-height: 1; cursor: pointer; }
  .rm:hover { background: var(--hover); color: var(--ink); }
  .clear { margin-top: var(--space-2); }
  .said { min-height: 1.4em; margin: var(--space-2) 0 0; color: var(--warn); font-size: var(--fs-0); }
  .find { display: block; margin-top: var(--space-2); font-family: var(--font-mono); font-size: var(--fs-0); letter-spacing: .08em; text-transform: uppercase; color: var(--muted); }
  #alsofind {
    box-sizing: border-box; width: 100%; height: 36px; margin-top: 4px; padding: 0 var(--space-3); border: 1px solid var(--rule); border-radius: var(--r-2);
    background: var(--sunk); color: var(--ink); font-size: var(--fs-2);
  }
  #alsofind:focus { outline: none; border-color: var(--focus); box-shadow: 0 0 0 1px var(--focus); }
  .hint { margin: 2px 0 var(--space-2); font-size: var(--fs-0); color: var(--muted); }
  .hits label { display: flex; align-items: center; gap: var(--space-2); min-height: 32px; padding: 0 var(--space-2); border-radius: var(--r-2); cursor: pointer; }
  .hits label:hover { background: var(--hover); }
  .hits label.off { color: var(--muted); cursor: default; }
  .hits .id { margin-left: auto; }
  .hits input { flex: none; margin: 0; width: 14px; height: 14px; accent-color: var(--track); }
  .note { margin: var(--space-2) 0 0; color: var(--muted); font-size: var(--fs-1); }
  footer { flex: none; display: flex; justify-content: flex-end; padding: var(--space-3) var(--space-4); border-top: 1px solid var(--rule); }
  .primary {
    min-height: 32px; padding: 0 var(--space-4); border: 1px solid var(--track); border-radius: var(--r-2); background: var(--track); color: #fff;
    font: 500 var(--fs-1) var(--font-sans); cursor: pointer;
  }
  @media (pointer: coarse) { .x, .rm { min-width: var(--tap); min-height: var(--tap); } .act, .primary, .hits label, .shown li { min-height: var(--tap); } #alsofind { height: var(--tap); } }
</style>
