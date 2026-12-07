<script lang="ts">
  /* The plan at a glance, over the panel's tabs: the craft it starts from (a press opens the Craft tab), what the burns it reaches ask
     of the tank, said in red with how far short when the tank cannot give them, and how and when the plan ends (its figures the
     plan's own accounts, src/lib/mission/summary.ts). */
  import { plan } from '../state/plan.svelte';
  import { craft } from '../state/craft.svelte';
  import { clock } from '../state/clock.svelte';
  import { view } from '../state/view.svelte';
  import { atAGlance } from '../../lib/mission/summary';
  import * as W from '../../lib/text/mission/words';
  import { endSay, tplus } from './say';

  const g = $derived(atAGlance(plan.rows, plan.available, plan.trajectory));
  const name = $derived.by((): string => { const s = craft.source; return s.kind === 'own' ? W.SUMMARY_OWN : s.name; });
  /* half a m/s short is the tank's own rounding, not a shortfall */
  const over = $derived(g.short > 0.5);
  const end = $derived(plan.trajectory && g.endT !== null
    ? W.summaryEnd(endSay(plan.trajectory), tplus(g.endT, clock.start)) : W.SUMMARY_NONE);
</script>

<section class="summary" id="mvsummary" aria-label={W.SUMMARY_LABEL}>
  <button type="button" class="craft" id="mvsummary-craft" title={W.SUMMARY_CRAFT_TITLE} onclick={() => { view.tab = 'craft'; }}>
    <span class="name">{name}</span>
    <span class="kind">{W.PRESET_NAMES[craft.preset]}</span>
  </button>
  <p class="dv" id="mvsummary-dv">
    <span class="k">Δv</span> <span class="mono">{W.summaryDv(g.spent, g.tank)}</span>
    <span class="dim">{' · ' + W.summaryBurns(g.burns)}</span>{#if over}<span class="bad" id="mvsummary-short">{' · ' + W.summaryShort(g.short)}</span>{/if}
  </p>
  <div class="meter" aria-hidden="true"><span class:over style:width="{(Math.min(1, g.share) * 100).toFixed(1)}%"></span></div>
  <p class="end" id="mvsummary-end">{end}</p>
</section>

<style>
  .summary { display: grid; gap: 4px; padding: var(--space-3) var(--space-4); border-bottom: 1px solid var(--rule); }
  .craft {
    display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 var(--space-2); justify-self: start; max-width: 100%; min-height: 32px;
    padding: 2px var(--space-2); margin-left: calc(-1 * var(--space-2)); border: 1px solid transparent; border-radius: var(--r-2);
    background: none; color: var(--ink); font: inherit; text-align: left; cursor: pointer;
  }
  .craft:hover { border-color: var(--rule); background: var(--hover); }
  .name { font: 600 var(--fs-2)/1.3 var(--font-head); overflow-wrap: anywhere; }
  .kind { font-size: var(--fs-0); color: var(--muted); }
  p { margin: 0; font-size: var(--fs-1); color: var(--ink2); line-height: 1.4; }
  .k { font-family: var(--font-mono); font-size: var(--fs-0); color: var(--muted); letter-spacing: .06em; }
  .mono { font-family: var(--font-mono); color: var(--ink); }
  .dim { color: var(--muted); }
  .bad { color: var(--bad); }
  .meter { height: 6px; border-radius: 3px; background: var(--hover); overflow: hidden; }
  .meter span { display: block; height: 100%; border-radius: 3px; background: var(--track); }
  .meter span.over { background: var(--bad); }
  @media (pointer: coarse) { .craft { min-height: var(--tap); } }
</style>
