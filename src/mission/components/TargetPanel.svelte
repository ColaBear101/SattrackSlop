<script lang="ts">
  /* Mode B, the orbit you want: shown or not; its five figures, typed (heights above its body, angles to that body's own equator);
     the presets about its body; and the transfer to it from the orbit the craft is on after the plan's last node. The one chosen
     (the cheapest at first) shows its burns, whether the tank holds them after the plan's own, and whether the whole plan flown with
     it ends there; the other ways there can be chosen instead. Use these burns puts it into the plan as manoeuvre nodes. */
  import { target } from '../state/target.svelte';
  import { plan } from '../state/plan.svelte';
  import { clock } from '../state/clock.svelte';
  import { presetsFor, type PresetId, type Wanted } from '../../lib/mission/wanted';
  import { dvMag } from '../../lib/mission/node';
  import { BODIES } from '../../lib/mission/bodies';
  import * as W from '../../lib/text/mission/words';
  import How from './How.svelte';
  import { dur, n0, tplus } from './say';

  const DEG = 180 / Math.PI;
  const FIELDS = ['hp', 'ha', 'i', 'raan', 'argp'] as const;
  const angle = (k: (typeof FIELDS)[number]) => k === 'i' || k === 'raan' || k === 'argp';

  const body = $derived(target.wanted?.body ?? target.departure?.body ?? 'earth');
  const at = $derived(target.sky?.bodies[target.departure?.body ?? 'earth'] ?? BODIES.earth);
  const presets = $derived(presetsFor(at));
  const about = $derived(target.sky?.bodies[body]);
  /* the Sun, or an asteroid: the body the arc after the last node goes round, when the orbit wanted is not offered about it */
  const elsewhere = $derived(target.elsewhere
    ? (plan.trajectory?.sky.bodies as Readonly<Record<string, { name: string }>> | undefined)?.[target.elsewhere]?.name ?? target.elsewhere : null);
  /* the Δv the tank still holds after the plan's own burns */
  const tankLeft = $derived.by(() => {
    let left = plan.available;
    for (const o of plan.ordered) if (o.row.applied && o.row.entry) left = o.row.entry.dvLeft;
    return left;
  });
  const chosenIndex = $derived(Math.min(target.chosen, Math.max(0, target.usable.length - 1)));
  let ssoNone = $state(false);

  const shown = (w: Wanted, k: (typeof FIELDS)[number]) => angle(k) ? (w[k] * DEG).toFixed(2) : Math.round(w[k]).toString();
  function setField(k: (typeof FIELDS)[number], e: Event): void {
    const v = parseFloat((e.currentTarget as HTMLInputElement).value);
    if (!Number.isFinite(v)) return;
    target.set({ [k]: angle(k) ? v / DEG : v });
  }
  async function choose(id: PresetId): Promise<void> { ssoNone = !(await target.preset(id)) && id === 'sso'; }
</script>

<section class="wanted" aria-labelledby="mvwanted-h">
  <h2 id="mvwanted-h">{W.WANTED}</h2>
  <p class="note">{W.WANTED_LEAD}</p>
  <div class="bar">
    {#if !target.on && elsewhere}
      <p class="note" id="mvwantednot">{W.WANTED_NOT_HERE(elsewhere)}</p>
    {:else if !target.on}
      <button type="button" id="mvwanted" onclick={() => target.start()}>{W.WANTED_SHOW}</button>
    {:else}
      <button type="button" id="mvwanted" onclick={() => target.stop()}>{W.WANTED_HIDE}</button>
      <button type="button" class="quiet" onclick={() => target.start()}>{W.WANTED_FROM_HERE}</button>
    {/if}
  </div>
  <div class="presets" role="group" aria-label={W.PRESETS_LABEL}>
    {#each presets as p (p)}
      <button type="button" id={'mvwp-' + p} title={W.presetTitle(p, at)} onclick={() => choose(p)}>{W.presetName(p, at)}</button>
    {/each}
  </div>
  {#if ssoNone}<p class="note bad">{W.SSO_NONE}</p>{/if}

  {#if target.on && target.wanted}
    {@const w = target.wanted}
    <div class="fields">
      {#each FIELDS as k (k)}
        <label class="field">
          <span>{k === 'i' && body !== 'earth' ? W.wantedI(body) : W.WANTED_FIELDS[k].label}, {W.WANTED_FIELDS[k].unit}</span>
          <input id={'mvw-' + k} type="number" step={angle(k) ? '0.1' : '10'} value={shown(w, k)} onchange={e => setField(k, e)} />
        </label>
      {/each}
    </div>
    <p class="note dim">{W.wantedFrame(body, about)}</p>

    {#if !target.result}
      {#if target.departure && target.departure.body !== w.body}<p class="note bad">{elsewhere ? W.WANTED_NOT_HERE(elsewhere) : W.otherBody(about?.name, at.name)}</p>{/if}
    {:else if target.arrived}
      <p class="note good" id="mvarrived">{W.ARRIVED}</p>
    {:else if !target.pick}
      <p class="note bad" id="mvnotransfer">{W.NO_TRANSFER}</p>
      {#if target.unfit.length}<p class="note">{W.unfitSay(target.unfit.length, body)}</p>{/if}
    {:else}
      {@const c = target.pick}
      <div class="result" aria-live="polite">
        <p class="best"><b>{W.methodName(c.method, c.burns.length)}</b></p>
        <p class="mono" id="mvtransfer">{W.transferSay(c.total, c.burns.length, dur(c.duration / 1000))}</p>
        <ol class="burns">
          {#each c.burns as b, k (k)}<li class="mono">{W.burnSay(k + 1, tplus(b.t, clock.start), dvMag(b.dv))}</li>{/each}
        </ol>
        <p class="note" class:bad={tankLeft + 0.5 < c.total} id="mvtank">{W.tankSay(c.total, tankLeft)}</p>
        {#if target.flown}
          {#if target.flown.reached}
            <p class="note" id="mvflown">{W.flownReached(body)}{target.flown.ended === 'reentry' ? ' ' + W.FLOWN.reentry : ''}</p>
          {:else}
            <p class="note bad" id="mvflown">{W.FLOWN.not(target.flown.allBurned ? W.FLOWN.missed : W.ENDS(target.flown.ended, target.sky?.bodies[target.flown.about] ?? BODIES.earth))}</p>
          {/if}
        {/if}
        <div class="bar"><button type="button" class="primary" id="mvuse" title={W.USE_TITLE} onclick={() => target.use()}>{W.USE}</button></div>
      </div>
      {#if target.usable.length > 1}
        <h3>{W.ALTERNATIVES}</h3>
        <ul class="list">
          {#each target.usable as a, k (k)}
            <li><button type="button" class="row" aria-current={k === chosenIndex ? 'true' : undefined} onclick={() => { target.chosen = k; }}>
              <span>{W.methodName(a.method, a.burns.length)}</span>
              <span class="mono">{n0(a.total)} m/s{a.burns.length > 1 ? ' · ' + dur(a.duration / 1000) : ''}</span>
            </button></li>
          {/each}
        </ul>
      {/if}
      {#if target.unfit.length}<p class="note dim">{W.unfitSay(target.unfit.length, body)}</p>{/if}
    {/if}
  {/if}
  <How><p class="note">{W.WANTED_HINT}</p></How>
</section>

<style>
  section { display: grid; gap: var(--space-2); padding: var(--space-4); border-bottom: 1px solid var(--rule); }
  h2 { margin: 0; font: 600 var(--fs-2)/1.3 var(--font-head); }
  h3 { margin: var(--space-2) 0 0; font: 600 var(--fs-1)/1.3 var(--font-head); color: var(--ink2); }
  .note { margin: 0; font-size: var(--fs-1); color: var(--ink2); line-height: var(--lh-body); }
  .bad { color: var(--bad); }
  .good { color: var(--good, var(--ink)); }
  .dim { color: var(--muted); }
  .mono { font-family: var(--font-mono); }
  .bar, .presets { display: flex; flex-wrap: wrap; gap: var(--space-2); align-items: center; }
  button { min-height: 32px; padding: 0 var(--space-3); border: 1px solid var(--rule); border-radius: var(--r-2); background: var(--panel); color: var(--ink); font: inherit; font-size: var(--fs-1); cursor: pointer; }
  button:hover { background: var(--hover); }
  .quiet { border-color: transparent; color: var(--ink2); }
  .primary { background: var(--sel-bg); color: var(--sel-ink); border-color: var(--sel-bg); }
  .primary:hover { background: var(--sel-bg); filter: brightness(1.1); }
  .fields { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: var(--space-2); }
  .field { display: grid; gap: 2px; font-size: var(--fs-0); color: var(--muted); }
  .field input { font: inherit; font-size: var(--fs-2); font-family: var(--font-mono); color: var(--ink); background: var(--panel); border: 1px solid var(--rule); border-radius: var(--r-1); padding: 4px 6px; min-height: 32px; min-width: 0; }
  .result { display: grid; gap: var(--space-1); padding: var(--space-3); border: 1px solid var(--rule); border-radius: var(--r-2); }
  .best { margin: 0; font-size: var(--fs-1); }
  .result > .mono { margin: 0; font-size: var(--fs-2); }
  .burns { margin: 0; padding-left: 1.2em; font-size: var(--fs-1); }
  .list { list-style: none; margin: 0; padding: 0; border: 1px solid var(--rule); border-radius: var(--r-1); }
  .row { display: flex; justify-content: space-between; gap: var(--space-3); width: 100%; min-height: 32px; padding: 4px 8px; border: 0; border-radius: 0; background: none; text-align: left; }
  .row[aria-current='true'] { background: var(--sel-bg); color: var(--sel-ink); }
  @media (pointer: coarse) { button, .row, .field input { min-height: var(--tap); } }
</style>
