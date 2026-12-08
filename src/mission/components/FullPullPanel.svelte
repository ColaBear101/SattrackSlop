<script lang="ts">
  /* The check with every body's pull: the plan flown again with every body of its sky pulling at once (fullpull.ts, in the trip
     store's worker), each visit's periapsis as patched conics planned it beside what the integration finds, and where the flight
     ends against where the plan put the craft then. A result is kept for the plan it was flown for; once the plan changes, the
     panel says so. */
  import { trip } from '../state/trip.svelte';
  import { plan } from '../state/plan.svelte';
  import { clock } from '../state/clock.svelte';
  import { checkDepartures, checkVisits, endMiss } from '../../lib/mission/fullpull';
  import * as W from '../../lib/text/mission/words';
  import How from './How.svelte';
  import { dur, n0, tplus } from './say';

  const f = $derived(trip.full);
  const stale = $derived(!!f && f.tr !== (plan.trajectory as unknown));
  const checks = $derived(f ? checkVisits(f.tr, f.flight) : []);
  const leaving = $derived(f ? checkDepartures(f.tr, f.flight).filter(d => d.flown !== null) : []);
  const miss = $derived(f ? endMiss(f.tr, f.flight) : null);
  const nameOf = (id: string | null): string => (id && f ? f.tr.sky.bodies[id]?.name ?? id : '');
  const signed = (x: number) => (x < 0 ? '−' : '+') + n0(Math.abs(x)) + ' km';
  const when = (t: number) => tplus(t, clock.start);
  const endSay = $derived.by((): string => {
    if (!f) return '';
    const e = f.flight.ended, at = when(e.t);
    const lead = e.kind === 'impact' || e.kind === 'reentry' ? W.FULL_END[e.kind](W.theBody(nameOf(e.body)), at) : W.FULL_END[e.kind](at);
    return lead + (miss === null ? '.' : W.fullMiss(n0(miss)));
  });
</script>

<section class="full" aria-labelledby="mvfull-h">
  <h2 id="mvfull-h">{W.FULL}</h2>
  <p class="note">{W.FULL_LEAD}</p>
  <div class="bar">
    <button type="button" id="mvfull-run" disabled={!plan.trajectory || trip.busy !== null} onclick={() => trip.flyFull()}>
      {trip.busy === 'full' ? W.FULL_RUNNING : W.FULL_RUN}</button>
  </div>
  {#if trip.fullFailed}<p class="note bad" role="status">{W.FULL_FAILED}</p>{/if}
  {#if f}
    {#if stale}<p class="note dim" id="mvfull-stale">{W.FULL_STALE}</p>{/if}
    {#if checks.length}
      <ul class="visits" id="mvfull-visits">
        {#each checks as c, k (k)}
          {@const name = nameOf(c.body)}
          <li>
            <span>{W.FULL_VISIT.planned(name, when(c.planned.t), n0(c.planned.alt))}</span>
            {#if !c.flown}<span>{W.FULL_VISIT.none}</span>
            {:else if c.flown.impact}<span class="bad">{W.FULL_VISIT.impact(W.theBody(name), W.fullWhen((c.flown.t - c.planned.t) / 1000, dur(Math.abs(c.flown.t - c.planned.t) / 1000)))}</span>
            {:else if !c.flown.inside}<span class="bad">{W.FULL_VISIT.outside(n0(c.flown.alt! + f.tr.sky.bodies[c.body]!.R), W.fullWhen((c.flown.t - c.planned.t) / 1000, dur(Math.abs(c.flown.t - c.planned.t) / 1000)))}</span>
            {:else}<span>{W.FULL_VISIT.pass(n0(c.flown.alt!), signed(c.flown.alt! - c.planned.alt), W.fullWhen((c.flown.t - c.planned.t) / 1000, dur(Math.abs(c.flown.t - c.planned.t) / 1000)))}</span>{/if}
          </li>
        {/each}
      </ul>
    {/if}
    {#if leaving.length}
      <ul class="visits" id="mvfull-departures">
        {#each leaving as d, k (k)}<li>{W.fullLeaving(W.theBody(nameOf(d.body)), when(d.t), d.flown!.toFixed(3), d.planned.toFixed(3), n0(Math.abs(d.flown! - d.planned) * 1000), d.flown! < d.planned)}</li>{/each}
      </ul>
    {/if}
    <p class="note" id="mvfull-end">{endSay}</p>
    <p class="note dim">{W.fullBodies(f.flight.bodies.length, f.tr.sky.root !== ('earth' as never))} {W.FULL_NOTE}</p>
  {/if}
  <How><p class="note">{W.FULL_HINT}</p></How>
</section>

<style>
  section { display: grid; gap: var(--space-2); padding: var(--space-4); border-bottom: 1px solid var(--rule); }
  h2 { margin: 0; font: 600 var(--fs-2)/1.3 var(--font-head); }
  .note { margin: 0; font-size: var(--fs-1); color: var(--ink2); line-height: var(--lh-body); }
  .bad { color: var(--bad); }
  .dim { color: var(--muted); }
  .bar { display: flex; flex-wrap: wrap; gap: var(--space-2); align-items: center; }
  button { min-height: 32px; padding: 0 var(--space-3); border: 1px solid var(--rule); border-radius: var(--r-2); background: var(--panel); color: var(--ink); font: inherit; font-size: var(--fs-1); cursor: pointer; }
  button:hover { background: var(--hover); }
  button:disabled { opacity: .55; cursor: default; }
  .visits { display: grid; gap: var(--space-1); list-style: none; margin: 0; padding: 0; font-size: var(--fs-1); color: var(--ink2); }
  .visits li { display: flex; flex-wrap: wrap; gap: 2px var(--space-2); padding: 4px 0; border-top: 1px solid var(--rule); }
  @media (pointer: coarse) { button { min-height: var(--tap); } }
</style>
