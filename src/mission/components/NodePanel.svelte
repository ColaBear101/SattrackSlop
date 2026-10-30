<script lang="ts">
  /* The plan's manoeuvre nodes: the list in time order; the selected node's burn typed exactly (prograde, normal and radial out, in
     m/s, and its instant, UTC); what it costs (the Δv, the burn time centred on the node, the propellant, the mass and the Δv left)
     and the orbit it leaves, with a warning when the tank cannot give it, when it is long enough to bend the path, or when the plan
     never reaches it; and the quick nodes. Everything the handles in the map view do can be done here from the keyboard. In Simple
     mode a burn is its two parts in the plane, in plain words, and the quick nodes are the Steps tab's. */
  import { plan } from '../state/plan.svelte';
  import { view } from '../state/view.svelte';
  import { clock } from '../state/clock.svelte';
  import { dvMag, type Dv } from '../../lib/mission/node';
  import { orbitSummary, type QuickKind, type QuickRefusal } from '../../lib/mission/nodes';
  import * as W from '../../lib/text/mission/words';
  import { HANDLE_COLORS as COLORS } from './palette';
  import How from './How.svelte';
  import { dur, endSay, km, n0, tplus as tp, utc } from './say';

  const KINDS: QuickKind[] = ['circularize-apo', 'circularize-peri', 'apo-to', 'peri-to', 'equator', 'moon-plane'];
  /* the parts of a burn typed: all three, or Simple mode's two in the plane */
  const axes = $derived(view.simple ? (['p', 'r'] as const) : (['p', 'n', 'r'] as const));
  const fields = $derived(view.simple ? W.SIMPLE_DV_FIELDS : W.DV_FIELDS);
  const legend = $derived(view.simple ? W.SIMPLE_LEGEND : W.LEGEND);
  const afterRead = $derived(view.simple ? W.SIMPLE_AFTER_READ : W.AFTER_READ);
  const tplus = (t: number) => tp(t, clock.start);

  const sel = $derived(plan.ordered.find(o => o.node.id === plan.selected) ?? null);
  /* the orbit a burn leaves, about its own body as the plan's sky has it */
  const afterBody = $derived(sel?.row.after ? plan.trajectory?.sky.bodies[sel.row.after.body] ?? null : null);
  const after = $derived(sel?.row.after ? orbitSummary(sel.row.after, afterBody ?? undefined) : null);
  const period = $derived(sel?.row.before && sel.row.before.el.e < 1 ? sel.row.before.el.period : NaN);
  const spent = $derived(plan.ordered.reduce((a, o) => a + (o.row.applied ? dvMag(o.node.dv) : 0), 0));
  const why = $derived(plan.trajectory ? endSay(plan.trajectory) : '');

  let timeText = $state('');
  let timeBad = $state(false);
  $effect(() => { timeText = sel ? utc(sel.node.t) : ''; timeBad = false; });

  let refusal = $state<QuickRefusal | null>(null);
  let apH = $state(35786), peH = $state(200);

  function setPart(k: keyof Dv, e: Event): void {
    if (!sel) return;
    const v = parseFloat((e.currentTarget as HTMLInputElement).value);
    if (!Number.isFinite(v)) return;
    plan.setDv(sel.node.id, { ...sel.node.dv, [k]: v });
  }
  function setTime(): void {
    if (!sel) return;
    const t = Date.parse(timeText.trim().replace(' ', 'T') + 'Z');
    timeBad = !Number.isFinite(t);
    if (!timeBad) plan.setTime(sel.node.id, t);
  }
  function shift(ms: number): void { if (sel && Number.isFinite(ms)) plan.setTime(sel.node.id, Math.max(clock.start, sel.node.t + ms)); }
  function goTo(): void { if (!sel) return; clock.pause(); clock.seek(Math.max(clock.start, sel.row.startT ?? sel.node.t)); }
  function quick(k: QuickKind): void { refusal = plan.quick(k, k === 'apo-to' ? apH : k === 'peri-to' ? peH : undefined); }
</script>

<section class="nodes" aria-labelledby="mvnodes-h">
  <h2 id="mvnodes-h">{W.NODES}</h2>
  <p class="note">{view.simple ? W.SIMPLE_NODES_LEAD : W.NODES_LEAD}</p>
  <ul class="legend">
    {#each legend as l (l.axis)}<li><span class="sw" style:background={COLORS[l.axis]}></span>{l.text}</li>{/each}
  </ul>
  <div class="bar">
    <button type="button" id="mvaddnode" title={W.ADD_NODE_TITLE} onclick={() => plan.add(clock.now)}>{W.ADD_NODE}</button>
    <label class="check" title={W.FINE_TITLE}><input type="checkbox" id="mvfine" bind:checked={plan.fine} /> {W.FINE}</label>
    {#if plan.nodes.length}<button type="button" class="quiet" onclick={() => plan.clear()}>{W.CLEAR_NODES}</button>{/if}
  </div>

  {#if !plan.ordered.length}
    <p class="note dim">{W.NODES_NONE}</p>
  {:else}
    <ol class="list" aria-label={W.NODES}>
      {#each plan.ordered as o (o.node.id)}
        <li><button type="button" class="row" aria-current={o.node.id === plan.selected ? 'true' : undefined} onclick={() => plan.select(o.node.id)}>
          <span>{W.nodeName(o.number)}</span>
          <span class="mono dim">{tplus(o.node.t)}</span>
          <span class="mono" class:bad={!o.row.applied || (o.row.entry?.short ?? 0) > 0}>{n0(dvMag(o.node.dv))} m/s</span>
        </button></li>
      {/each}
    </ol>
    <p class="note mono" class:bad={spent > plan.available + 1e-6}>{W.total(spent, plan.available)}</p>
  {/if}

  {#if sel}
    <div class="editor" aria-label={W.nodeName(sel.number)} role="group">
      <div class="dv" class:two={view.simple}>
        {#each axes as k (k)}
          {@const f = (fields as Record<string, { label: string; unit: string; title: string }>)[k]!}
          <label class="field" title={f.title}>
            <span><span class="sw" style:background={COLORS[k]}></span>{f.label}, {f.unit}</span>
            <input id={'mvdv-' + k} type="number" step="0.1" value={sel.node.dv[k].toFixed(1)} onchange={e => setPart(k, e)} />
          </label>
        {/each}
      </div>
      {#if view.simple && Math.abs(sel.node.dv.n) >= 0.05}<p class="note" id="mvoutofplane">{W.outOfPlane(sel.node.dv.n)}</p>{/if}
      <label class="field wide"><span>{W.NODE_TIME} · {tplus(sel.node.t)}</span>
        <input id="mvnodetime" type="text" inputmode="numeric" spellcheck="false" bind:value={timeText} onchange={setTime} aria-invalid={timeBad} /></label>
      {#if timeBad}<p class="note bad" role="alert">{W.NODE_TIME_BAD}</p>{/if}
      <div class="bar">
        <button type="button" onclick={() => shift(-60_000)}>{W.SHIFT.minus}</button>
        <button type="button" onclick={() => shift(60_000)}>{W.SHIFT.plus}</button>
        <button type="button" disabled={!Number.isFinite(period)} onclick={() => shift(-period * 1000)}>{W.SHIFT.minusOrbit}</button>
        <button type="button" disabled={!Number.isFinite(period)} onclick={() => shift(period * 1000)}>{W.SHIFT.plusOrbit}</button>
      </div>

      {#if sel.row.applied && sel.row.entry}
        {@const e = sel.row.entry}
        <dl class="sums">
          <div><dt>{W.BURN.dv}</dt><dd class="mono" id="mvnodedv">{n0(e.dv)} m/s</dd></div>
          <div><dt>{W.BURN.time}</dt><dd class="mono" id="mvburn">{W.burnTime(e.seconds)}</dd></div>
          <div><dt>{W.BURN.fuel}</dt><dd class="mono">{W.fuelSay(e.fuelUsed, e.fuelLeft)}</dd></div>
          <div><dt>{W.BURN.mass}</dt><dd class="mono">{n0(e.massAfter)} kg</dd></div>
          <div><dt>{W.BURN.left}</dt><dd class="mono" id="mvdvleft">{n0(e.dvLeft)} m/s</dd></div>
        </dl>
        {#if e.short > 0}<p class="note bad" role="alert" id="mvshort">{W.short(e.short)}</p>{/if}
        {#if Number.isFinite(period) && e.seconds > period / 10}<p class="note">{W.LONG_BURN}</p>{/if}
        {#if after}
          <h3>{W.BURN.after}</h3>
          <dl class="sums">
            <div><dt>{afterRead.pe}</dt><dd class="mono" id="mvafterpe">{km(after.pe)}</dd></div>
            <div><dt>{afterRead.ap}</dt><dd class="mono" id="mvafterap">{km(after.ap)}</dd></div>
            {#if !view.simple}<div><dt>{afterBody ? W.incName(afterBody, true) : W.AFTER_READ.inc}</dt><dd class="mono">{(after.inc * 180 / Math.PI).toFixed(2)}°</dd></div>{/if}
            <div><dt>{afterRead.period}</dt><dd class="mono">{dur(after.period)}</dd></div>
          </dl>
        {/if}
      {:else}
        <p class="note bad" id="mvnotreached">{sel.node.t < clock.start ? W.NOT_REACHED.before : W.NOT_REACHED.after(why)}</p>
      {/if}
      <div class="bar">
        <button type="button" title={W.GO_TO_BURN_TITLE} onclick={goTo}>{W.GO_TO_BURN}</button>
        <button type="button" class="quiet" onclick={() => sel && plan.remove(sel.node.id)}>{W.DELETE_NODE}</button>
      </div>
    </div>
  {/if}

  {#if !view.simple}
  <h3>{W.QUICK}</h3>
  <p class="note">{W.QUICK_NOTE}</p>
  <div class="quick">
    {#each KINDS as k (k)}
      <div class="q" class:wide={k === 'apo-to' || k === 'peri-to'}>
        <button type="button" id={'mvq-' + k} title={k === 'equator' || k === 'moon-plane' ? W.QUICK_TITLES[k] : undefined} onclick={() => quick(k)}>{W.QUICK_KINDS[k]}</button>
        {#if k === 'apo-to'}<input type="number" min="0" step="10" bind:value={apH} aria-label={W.QUICK_KINDS[k] + ', km'} /><span class="u">km</span>{/if}
        {#if k === 'peri-to'}<input type="number" min="0" step="10" bind:value={peH} aria-label={W.QUICK_KINDS[k] + ', km'} /><span class="u">km</span>{/if}
      </div>
    {/each}
  </div>
  <p class="note bad" aria-live="polite" id="mvquickmsg">{refusal ? W.QUICK_REFUSED[refusal] : ''}</p>
  {/if}
  <How><p class="note">{view.simple ? W.SIMPLE_NODES_HINT : W.NODES_HINT}</p></How>
</section>

<style>
  section { display: grid; gap: var(--space-2); padding: var(--space-4); border-bottom: 1px solid var(--rule); }
  h2 { margin: 0; font: 600 var(--fs-2)/1.3 var(--font-head); }
  h3 { margin: var(--space-2) 0 0; font: 600 var(--fs-1)/1.3 var(--font-head); color: var(--ink2); }
  .note { margin: 0; font-size: var(--fs-1); color: var(--ink2); line-height: var(--lh-body); }
  .note:empty { display: none; }
  .bad { color: var(--bad); }
  .dim { color: var(--muted); }
  .mono { font-family: var(--font-mono); }
  .legend { display: flex; flex-wrap: wrap; gap: 2px var(--space-3); margin: 0; padding: 0; list-style: none; font-size: var(--fs-0); color: var(--ink2); }
  .sw { display: inline-block; width: 9px; height: 9px; margin-right: 5px; border-radius: 50%; vertical-align: 1px; }
  .bar { display: flex; flex-wrap: wrap; gap: var(--space-2); align-items: center; }
  button { min-height: 32px; padding: 0 var(--space-3); border: 1px solid var(--rule); border-radius: var(--r-2); background: var(--panel); color: var(--ink); font: inherit; font-size: var(--fs-1); cursor: pointer; }
  button:hover:not(:disabled) { background: var(--hover); }
  button:disabled { opacity: .5; cursor: default; }
  .quiet { border-color: transparent; color: var(--ink2); }
  .check { display: inline-flex; align-items: center; gap: 4px; font-size: var(--fs-1); color: var(--ink2); }
  .list { list-style: none; margin: 0; padding: 0; border: 1px solid var(--rule); border-radius: var(--r-1); }
  .row { display: grid; grid-template-columns: 1fr auto auto; gap: var(--space-3); width: 100%; min-height: 32px; padding: 4px 8px; border: 0; border-radius: 0; background: none; text-align: left; }
  .row[aria-current='true'] { background: var(--sel-bg); color: var(--sel-ink); }
  .row[aria-current='true'] .dim { color: inherit; }
  /* a burn the tank cannot give, on the selected row, whose ground is the ink's (dark in the light theme, light in the dark): the other
     theme's red, which reads on it (6.4:1 and 5.6:1, where the theme's own gave 2.7:1 and 2.4:1) */
  .row[aria-current='true'] .bad { color: #F2776B; }
  :global(:root[data-theme='dark']) .row[aria-current='true'] .bad { color: #B3261E; }
  .editor { display: grid; gap: var(--space-2); padding: var(--space-3); border: 1px solid var(--rule); border-radius: var(--r-2); }
  .dv { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--space-2); }
  .dv.two { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .field { display: grid; gap: 2px; font-size: var(--fs-0); color: var(--muted); }
  .field input { font: inherit; font-size: var(--fs-2); font-family: var(--font-mono); color: var(--ink); background: var(--panel); border: 1px solid var(--rule); border-radius: var(--r-1); padding: 4px 6px; min-height: 32px; min-width: 0; }
  .field input[aria-invalid='true'] { border-color: var(--bad); }
  .sums { display: grid; grid-template-columns: 1fr 1fr; gap: var(--space-2); margin: 0; }
  dt { font-size: var(--fs-0); color: var(--muted); text-transform: uppercase; letter-spacing: .06em; font-family: var(--font-mono); }
  dd { margin: 2px 0 0; font-size: var(--fs-1); }
  /* two by two; the two that take a height have a row each, their field beside them */
  .quick { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-2); }
  .q { display: flex; align-items: center; gap: var(--space-2); min-width: 0; }
  .q > button { flex: 1; min-width: 0; }
  .q.wide { grid-column: 1 / -1; }
  .q.wide > button { flex: none; }
  .q input { width: 96px; font: inherit; font-size: var(--fs-1); font-family: var(--font-mono); color: var(--ink); background: var(--panel); border: 1px solid var(--rule); border-radius: var(--r-1); padding: 2px 6px; min-height: 32px; }
  .u { font-size: var(--fs-0); color: var(--muted); }
  @media (pointer: coarse) { button, .row, .check, .field input, .q input { min-height: var(--tap); } }
</style>
