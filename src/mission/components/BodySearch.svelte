<script lang="ts">
  /* One box to find any body the planner can show: the Sun's sky's own (the Sun, the planets, their moons) by name, and JPL's
     asteroids and comets (data/small-bodies.json, fetched the first time the box is used). A body of the sky picked is the view's
     focus; a small body picked joins the sky first (solar.pick), the one small body there, and is then the focus. The keys are the
     console's picker's: the arrows move through the list, Enter picks, Escape empties the box. */
  import { solar } from '../state/sky.svelte';
  import { view } from '../state/view.svelte';
  import { findSmall, smallId, smallName, type SmallBody } from '../../lib/mission/small';
  import { BODY_KINDS, FIND_BODY, FIND_FAILED, FIND_LIST, FIND_LOADING, FIND_NONE, FIND_PLACEHOLDER } from '../../lib/text/mission/words';

  interface Hit { key: string; label: string; note: string; small?: SmallBody }
  let query = $state(''), active = $state(0), open = $state(false);
  let field: HTMLInputElement;
  /** the list's height: what the view leaves below the box (the view clips what it holds; on a phone it is short) */
  let room = $state(256);
  function measure(): void {
    const view = field.closest('.map')?.getBoundingClientRect(), r = field.getBoundingClientRect();
    if (view) room = Math.max(88, Math.min(256, view.bottom - r.bottom - 12));
  }
  const fold = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim();

  const hits = $derived.by((): Hit[] => {
    const q = fold(query), sky = solar.sky;
    if (!q || !sky) return [];
    const starts: Hit[] = [], within: Hit[] = [];
    for (const b of Object.values(sky.bodies)) {
      /* a small body already in the sky is listed with the others, from the table */
      if (b.id.startsWith('sb-')) continue;
      const n = fold(b.name);
      if (!n.includes(q)) continue;
      const up = b.parent ? sky.bodies[b.parent] : undefined;
      const note = !up ? BODY_KINDS.star : up.parent === null ? BODY_KINDS.planet : BODY_KINDS.moon(up.name);
      (n.startsWith(q) ? starts : within).push({ key: b.id, label: b.name, note });
    }
    const small = findSmall(solar.small ?? [], query, 12).map(s => ({ key: smallId(s), label: smallName(s), note: BODY_KINDS[s.kind], small: s }));
    return [...starts, ...within, ...small].slice(0, 16);
  });
  $effect(() => { void hits; active = 0; });

  async function pick(h: Hit): Promise<void> {
    query = '';
    open = false;
    if (h.small) {
      try { await solar.pick(h.small); } catch { return; }
    }
    view.focus = h.key;
  }
  function key(e: KeyboardEvent): void {
    const last = hits.length - 1;
    if (e.key === 'ArrowDown') { e.preventDefault(); open = true; if (last >= 0) active = active >= last ? 0 : active + 1; }
    else if (e.key === 'ArrowUp') { e.preventDefault(); open = true; if (last >= 0) active = active <= 0 ? last : active - 1; }
    else if (e.key === 'Enter') { e.preventDefault(); const h = hits[active]; if (h) void pick(h); }
    else if (e.key === 'Escape') { if (query || open) { e.preventDefault(); query = ''; open = false; } }
  }
  const activeId = $derived(open && hits[active] ? 'bopt-' + hits[active]!.key : undefined);
  $effect(() => { if (activeId) document.getElementById(activeId)?.scrollIntoView({ block: 'nearest' }); });
  const listed = $derived(open && query.trim() !== '');
</script>

<div class="find">
  <input id="mvfind" type="search" role="combobox" aria-expanded={listed && hits.length > 0} aria-controls={listed && hits.length ? 'mvfindlist' : undefined}
         aria-autocomplete="list" aria-haspopup="listbox" aria-activedescendant={activeId} aria-label={FIND_BODY}
         autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder={FIND_PLACEHOLDER}
         bind:this={field} bind:value={query} onkeydown={key} oninput={() => { open = true; measure(); }} onfocus={() => { solar.loadSmall(); open = true; measure(); }}
         onblur={() => (open = false)}>
  {#if listed}
    <div class="drop">
      {#if hits.length}
        <!-- the keys are the field's (combobox): a press in the list must not take the focus out of it -->
        <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
        <ul id="mvfindlist" role="listbox" aria-label={FIND_LIST} tabindex="-1" style:max-height="{room}px" onmousedown={e => e.preventDefault()}>
          {#each hits as h, k (h.key)}
            <!-- svelte-ignore a11y_click_events_have_key_events -->
            <li role="option" id="bopt-{h.key}" aria-selected={k === active} class:on={k === active} onclick={() => void pick(h)} onpointermove={() => (active = k)}>
              <span class="nm">{h.label}</span> <span class="kd">{h.note}</span>
            </li>
          {/each}
        </ul>
      {:else if solar.smallStatus !== 'failed'}
        <p class="note" id="mvfindnote" role="status">{solar.smallStatus === 'loading' ? FIND_LOADING : FIND_NONE}</p>
      {/if}
      {#if solar.smallStatus === 'failed'}<p class="note" id="mvfindfailed" role="status">{FIND_FAILED}</p>{/if}
    </div>
  {/if}
</div>

<style>
  .find { position: relative; }
  input {
    width: 15rem; max-width: calc(100vw - 2 * var(--space-4)); min-height: 30px; padding: 0 var(--space-2); box-sizing: border-box;
    border: 1px solid rgba(180, 200, 212, .28); border-radius: var(--r-2); background: rgba(10, 16, 20, .72); color: #DCE8EE;
    font: inherit; font-size: var(--fs-1);
  }
  input::placeholder { color: #8FA3AD; }
  input:focus-visible { outline: 2px solid #7EC8E3; outline-offset: 1px; }
  .drop { position: absolute; z-index: 3; top: calc(100% + 4px); left: 0; width: max(100%, 17rem); max-width: calc(100vw - 2 * var(--space-4)); }
  ul {
    overflow-y: auto; margin: 0; padding: 4px 0; list-style: none;
    border: 1px solid rgba(180, 200, 212, .28); border-radius: var(--r-2); background: rgba(8, 13, 17, .94);
  }
  li { display: flex; justify-content: space-between; gap: var(--space-2); padding: 4px var(--space-2); cursor: pointer; color: #DCE8EE; font-size: var(--fs-1); }
  li.on { background: rgba(126, 200, 227, .18); }
  .nm { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .kd { flex: none; color: #9DB0BA; font-size: var(--fs-0); }
  .note { margin: 4px 0 0; padding: 2px 8px; border-radius: var(--r-1); color: #DCE8EE; background: rgba(5, 9, 12, .82); font-size: var(--fs-1); }
  @media (pointer: coarse) { input { min-height: var(--tap); } li { min-height: var(--tap); align-items: center; } }
</style>
