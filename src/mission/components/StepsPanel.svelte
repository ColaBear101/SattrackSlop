<script lang="ts">
  /* Simple mode's steps: what the craft does next, in plain words, each put in after the plan's last burn as ordinary burns
     (state/steps.svelte.ts); what the last one did, said, with Undo; a step that cannot be taken now says why in place of what it
     does. The turn into the Moon's plane, the one step out of the plane, is offered only to an orbit tilted from the map. The Moon's
     four: there (its way worked out in the trip's worker, said while it is), staying, home, and round it and home with one burn. */
  import { steps, type StepKind } from '../state/steps.svelte';
  import { plan } from '../state/plan.svelte';
  import { clock } from '../state/clock.svelte';
  import { view } from '../state/view.svelte';
  import { simple } from '../state/simple.svelte';
  import { dvMag } from '../../lib/mission/node';
  import { orbitSummary } from '../../lib/mission/nodes';
  import { FLAT_TILT } from '../../lib/mission/simple';
  import { measure } from '../../lib/mission/target';
  import { atAGlance } from '../../lib/mission/summary';
  import { visits } from '../../lib/mission/trip';
  import * as W from '../../lib/text/mission/words';
  import How from './How.svelte';
  import { tplus as tp } from './say';

  const tplus = (t: number) => tp(t, clock.start);
  const why = (k: StepKind) => { const b = steps.bars[k]; return b ? W.stepWhy(b, steps.arc?.name ?? '') : null; };
  /* how far the tank falls short of the plan's burns (the plan at a glance's own figure) */
  const short = $derived(atAGlance(plan.rows, plan.available, plan.trajectory).short);
  const tilted = $derived(view.moon && steps.arc?.g.body === 'earth' && (simple.tilt ?? 0) >= FLAT_TILT ? simple.tilt! * 180 / Math.PI : null);

  /* what the last step did, as it stands in the plan now */
  const said = $derived.by((): string => {
    if (steps.undone) return steps.undone === plan.trajectory ? W.STEP_UNDONE : '';
    const r = steps.refused;
    if (r) return r.tr !== plan.trajectory ? '' : r.why === 'no-free' ? W.freeNone(r.alt ?? 0, r.nearest) : W.stepWhy(r.why, steps.arc?.name ?? '');
    const d = steps.done, tr = plan.trajectory;
    if (!d || !tr) return '';
    const os = d.ids.map(id => plan.ordered.find(o => o.node.id === id));
    if (os.some(o => !o)) return '';
    const burns = os.map(o => d.kind === 'turn' ? W.turnSaid(dvMag(o!.node.dv), tplus(o!.node.t)) : W.burnSaid(o!.node.dv.p, dvMag(o!.node.dv), tplus(o!.node.t)));
    const last = os[os.length - 1]!, after = last.row.after;
    let now = '';
    if (d.kind === 'turn') now = W.FLAT_NOW;
    else if (d.kind === 'moon-go') {
      /* the Moon reached after the burn: when its sphere is entered, and the least height passed (or the nearest a miss comes) */
      const g = tr.segments.find(x => x.body === 'moon' && x.t0 >= last.node.t);
      now = g ? W.moonSaid(tplus(g.t0), measure(tr, 'periselene', 'moon')) : W.MOON_MISSED;
    } else if (d.kind === 'moon-round') {
      const v = visits(tr).find(x => x.body === 'moon' && x.t > last.node.t);
      now = v && !v.impact && tr.ended === 'reentry' ? W.freeSaid(v.alt, tplus(v.t), tplus(plan.end)) : W.MOON_MISSED;
    } else if (d.kind === 'home' && tr.ended === 'reentry') now = W.homeSaid(tplus(plan.end));
    else if (after) { const B = tr.sky.bodies[after.body], o = orbitSummary(after, B); now = W.nowSaid(o.pe, o.ap, B.name); }
    if (d.kind === 'down' && tr.ended === 'reentry') now += ' ' + W.downSaid(tplus(plan.end));
    return W.stepAdded(burns) + (now ? ' ' + now : '');
  });
</script>

{#snippet add(k: StepKind, label: string = W.STEP_ADD)}
  <button type="button" id={'mvstep-' + k} disabled={!!steps.bars[k] || !!steps.busy} onclick={() => steps.run(k)}>{label}</button>
{/snippet}

<section class="steps" aria-labelledby="mvsteps-h" id="mvsteps">
  <h2 id="mvsteps-h">{W.STEPS}</h2>
  <p class="note">{W.STEPS_LEAD}</p>
  {#if tilted !== null}<p class="note warn" id="mvtilt">{W.tiltSaid(tilted)}</p>{/if}

  <div class="step" role="group" aria-labelledby="mvstep-apo-t">
    <div class="head">
      <span class="t" id="mvstep-apo-t">{W.STEP_TITLES.apo}</span>
      <span class="h"><input id="mvstep-apo-h" type="number" min="0" step="10" bind:value={steps.apoH} aria-label={W.STEP_HEIGHT(W.STEP_TITLES.apo)} /><span class="u">km</span></span>
      {@render add('apo')}
    </div>
    <p class="about" class:why={!!why('apo')}>{why('apo') ?? W.STEP_ABOUT.apo}</p>
  </div>

  <div class="step" role="group" aria-labelledby="mvstep-peri-t">
    <div class="head">
      <span class="t" id="mvstep-peri-t">{W.STEP_TITLES.peri}</span>
      <span class="h"><input id="mvstep-peri-h" type="number" min="0" step="10" bind:value={steps.periH} aria-label={W.STEP_HEIGHT(W.STEP_TITLES.peri)} /><span class="u">km</span></span>
      {@render add('peri')}
    </div>
    <p class="about" class:why={!!why('peri')}>{why('peri') ?? W.STEP_ABOUT.peri}</p>
  </div>

  <div class="step" role="group" aria-labelledby="mvstep-round-t">
    <div class="head">
      <span class="t" id="mvstep-round-t">{W.STEP_TITLES.round}</span>
      <span class="pair">{@render add('round-apo', W.ROUND_AT.apo)}{@render add('round-peri', W.ROUND_AT.peri)}</span>
    </div>
    <p class="about" class:why={!!why('round-apo')}>{why('round-apo') ?? W.STEP_ABOUT.round}</p>
  </div>

  <div class="step" role="group" aria-labelledby="mvstep-round-at-t">
    <div class="head">
      <span class="t" id="mvstep-round-at-t">{W.STEP_TITLES['round-at']}</span>
      <span class="h"><input id="mvstep-round-h" type="number" min="0" step="10" bind:value={steps.roundH} aria-label={W.STEP_HEIGHT(W.STEP_TITLES['round-at'])} /><span class="u">km</span></span>
      {@render add('round-at')}
    </div>
    <p class="about" class:why={!!why('round-at')}>{why('round-at') ?? W.STEP_ABOUT['round-at']}</p>
  </div>

  <div class="step" role="group" aria-labelledby="mvstep-down-t">
    <div class="head">
      <span class="t" id="mvstep-down-t">{W.STEP_TITLES.down}</span>
      {@render add('down')}
    </div>
    <p class="about" class:why={!!why('down')}>{why('down') ?? W.STEP_ABOUT.down}</p>
  </div>

  {#if !steps.bars.turn}
    <div class="step" role="group" aria-labelledby="mvstep-turn-t">
      <div class="head">
        <span class="t" id="mvstep-turn-t">{W.STEP_TITLES.turn}</span>
        {@render add('turn')}
      </div>
      <p class="about">{W.STEP_ABOUT.turn}</p>
    </div>
  {/if}

  <h3>{W.MOON_STEPS}</h3>
  <div class="step" role="group" aria-labelledby="mvstep-moon-go-t">
    <div class="head">
      <span class="t" id="mvstep-moon-go-t">{W.STEP_TITLES['moon-go']}</span>
      <span class="h"><input id="mvstep-pass-h" type="number" min="0" step="10" bind:value={steps.passH} aria-label={W.STEP_HEIGHT(W.STEP_TITLES['moon-go'])} /><span class="u">km</span></span>
      {@render add('moon-go')}
    </div>
    <p class="about" class:why={!!why('moon-go')}>{why('moon-go') ?? W.STEP_ABOUT['moon-go']}</p>
  </div>
  <div class="step" role="group" aria-labelledby="mvstep-moon-stay-t">
    <div class="head">
      <span class="t" id="mvstep-moon-stay-t">{W.STEP_TITLES['moon-stay']}</span>
      {@render add('moon-stay')}
    </div>
    <p class="about" class:why={!!why('moon-stay')}>{why('moon-stay') ?? W.STEP_ABOUT['moon-stay']}</p>
  </div>
  <div class="step" role="group" aria-labelledby="mvstep-home-t">
    <div class="head">
      <span class="t" id="mvstep-home-t">{W.STEP_TITLES.home}</span>
      {@render add('home')}
    </div>
    <p class="about" class:why={!!why('home')}>{why('home') ?? W.STEP_ABOUT.home}</p>
  </div>

  <div class="step" role="group" aria-labelledby="mvstep-moon-round-t">
    <div class="head">
      <span class="t" id="mvstep-moon-round-t">{W.STEP_TITLES['moon-round']}</span>
      <span class="h"><input id="mvstep-loop-h" type="number" min="0" step="100" bind:value={steps.loopH} aria-label={W.STEP_HEIGHT(W.STEP_TITLES['moon-round'])} /><span class="u">km</span></span>
      {@render add('moon-round')}
    </div>
    <p class="about" class:why={!!why('moon-round')}>{why('moon-round') ?? W.STEP_ABOUT['moon-round']}</p>
  </div>

  <div class="said" aria-live="polite">
    {#if steps.busy}<p class="note" id="mvstep-busy">{W.STEP_BUSY}</p>
    {:else if said}
      <p class="note" class:bad={!!steps.refused} id="mvstep-said">{said}</p>
      {#if steps.done}<button type="button" class="quiet" id="mvstep-undo" onclick={() => steps.undo()}>{W.STEP_UNDO}</button>{/if}
      {#if steps.done?.kind === 'moon-round'}<p class="note" id="mvstep-free-off">{W.FREE_OFF_STEP}</p>{/if}
      {#if steps.done && short > 0.5}<p class="note bad" id="mvstep-short">{W.stepsShort(short)}</p>{/if}
    {/if}
  </div>
  <How><p class="note">{W.STEPS_HINT}</p></How>
</section>

<style>
  section { display: grid; gap: var(--space-2); padding: var(--space-4); border-bottom: 1px solid var(--rule); }
  h2 { margin: 0; font: 600 var(--fs-2)/1.3 var(--font-head); }
  h3 { margin: var(--space-2) 0 0; font: 600 var(--fs-1)/1.3 var(--font-head); color: var(--ink2); }
  .note { margin: 0; font-size: var(--fs-1); color: var(--ink2); line-height: var(--lh-body); }
  .warn { padding-left: var(--space-2); border-left: 3px solid var(--warn); }
  .bad { color: var(--bad); }
  .step { display: grid; gap: 2px; padding: var(--space-2) var(--space-3); border: 1px solid var(--rule); border-radius: var(--r-2); }
  .head { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-2); }
  /* the step's words a line of their own, and what it takes (a height, Add) under them: Change the high point to / [35786] km [Add] */
  .t { flex: 1 0 100%; min-width: 0; font-size: var(--fs-1); font-weight: 600; color: var(--ink); }
  .h { display: inline-flex; align-items: center; gap: 4px; }
  .h input { width: 92px; font: inherit; font-size: var(--fs-1); font-family: var(--font-mono); color: var(--ink); background: var(--panel); border: 1px solid var(--rule); border-radius: var(--r-1); padding: 2px 6px; min-height: 32px; }
  .u { font-size: var(--fs-0); color: var(--muted); }
  .pair { display: inline-flex; flex-wrap: wrap; gap: var(--space-2); }
  .about { margin: 0; font-size: var(--fs-0); color: var(--muted); line-height: var(--lh-body); }
  .about.why { color: var(--ink2); }
  button { min-height: 32px; padding: 0 var(--space-3); border: 1px solid var(--rule); border-radius: var(--r-2); background: var(--panel); color: var(--ink); font: inherit; font-size: var(--fs-1); cursor: pointer; }
  button:hover:not(:disabled) { background: var(--hover); }
  button:disabled { opacity: .5; cursor: default; }
  .quiet { border-color: transparent; color: var(--ink2); }
  .said { display: grid; gap: var(--space-1); justify-items: start; }
  .said:empty { display: none; }
  @media (pointer: coarse) { button, .h input { min-height: var(--tap); } }
</style>
