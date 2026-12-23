<script lang="ts">
  /* A trip to another body: where to go and the periapsis (and inclination) to arrive at; the porkchop of its windows
     (Porkchop.svelte) and the cheapest of them listed; the chosen cell's departure put into the plan, aimed, and an insertion into
     orbit there; for the Moon, a free return round it and home in one burn; and what each visit of the plan does to the craft. The work is the trip store's (state/trip.svelte.ts), the heavy
     part in its worker. */
  import Segmented from '../../components/ui/Segmented.svelte';
  import Porkchop from './Porkchop.svelte';
  import { trip, type Colour } from '../state/trip.svelte';
  import { plan } from '../state/plan.svelte';
  import { clock } from '../state/clock.svelte';
  import { view } from '../state/view.svelte';
  import { dvMag } from '../../lib/mission/node';
  import { orbitSummary } from '../../lib/mission/nodes';
  import { AU } from '../../lib/mission/bodies';
  import * as W from '../../lib/text/mission/words';
  import How from './How.svelte';
  import { n0, tplus } from './say';

  const DEG = 180 / Math.PI;
  const c = $derived(trip.chop);
  const name = $derived(trip.target?.name ?? '');
  /* the scale: from the cheapest cell to twice its C3, or half as much again of its burns */
  const cap = $derived.by(() => {
    if (!c || !c.best) return { lo: 0, hi: 1 };
    const lo = trip.value(c, c.best.i * c.tofs.length + c.best.j);
    return { lo, hi: trip.colour === 'c3' ? Math.max(2 * lo, lo + 4) : 1.5 * lo };
  });
  /** a departure date, to the minute when the porkchop's departures span only days (the Moon's) */
  const day = (ms: number) => new Date(ms).toISOString().slice(0, c && c.deps[c.deps.length - 1]! - c.deps[0]! < 10 * 86400e3 ? 16 : 10).replace('T', ' ');
  function figures(x: { i: number; j: number }): string {
    if (!c) return '';
    const k = x.i * c.tofs.length + x.j, dep = c.deps[x.i]!, tof = c.tofs[x.j]!;
    if (!Number.isFinite(c.dv1[k]!)) return day(dep) + ', ' + (tof / 86400).toFixed(1) + ' d: —';
    return W.tripCell({
      dep: day(dep), tof: (tof / 86400).toFixed(1) + ' d', arrive: day(dep + tof * 1000), c3: c.c3 ? c.c3[k]!.toFixed(2) : null,
      dv1: n0(c.dv1[k]!), vinf: c.vinf[k]!.toFixed(3), capture: n0(c.capture[k]!), total: n0(c.dv1[k]! + c.capture[k]!)
    });
  }
  /* a new target: the periapsis a first trip there asks for (a hundred km above the Moon, three hundred above a planet's air) */
  let was = '';
  $effect(() => {
    const t = trip.target;
    if (!t || t.id === was) return;
    was = t.id;
    if (trip.to !== t.id) trip.to = t.id;
    trip.alt = t.kind === 'child' ? 100 : 300;
  });
  const mine = $derived(trip.depId !== null && plan.indexOf(trip.depId) >= 0);
  const COLOURS: { value: Colour; label: string }[] = [{ value: 'c3', label: W.TRIP_COLOUR.c3 }, { value: 'total', label: W.TRIP_COLOUR.total }];
  const num = (e: Event): number | null => { const v = parseFloat((e.currentTarget as HTMLInputElement).value); return Number.isFinite(v) ? v : null; };
  const nameOf = (id: string): string => (plan.trajectory?.sky.bodies as Readonly<Record<string, { name: string }>> | undefined)?.[id]?.name ?? id;
  /** an orbit after a visit, about its own body: heights above a planet, distances from the Sun in AU */
  function afterSay(k: number): string {
    const tr = plan.trajectory, g = tr?.segments[k];
    if (!tr || !g) return '';
    const B = tr.sky.bodies[g.body], o = orbitSummary(g, B);
    const span = (h: number) => !Number.isFinite(h) ? '∞' : g.body === ('sun' as never) ? ((h + B.R) / AU).toFixed(3) + ' AU' : n0(h) + ' km';
    return W.VISIT.after(W.theBody(B.name), span(o.pe), span(o.ap));
  }
</script>

<section class="trip" aria-labelledby="mvtrip-h">
  <h2 id="mvtrip-h">{W.TRIP}</h2>
  <p class="note">{W.TRIP_LEAD}</p>
  {#if trip.targets.length}
    <div class="fields">
      <label class="field"><span>{W.TRIP_TO}</span>
        <select id="mvtrip-to" value={trip.to} onchange={e => { trip.to = (e.currentTarget as HTMLSelectElement).value; }}>
          {#each trip.targets as t (t.id)}<option value={t.id}>{t.name}</option>{/each}
        </select>
      </label>
      <label class="field"><span>{W.TRIP_FIELDS.alt.label}, {W.TRIP_FIELDS.alt.unit}</span>
        <input id="mvtrip-alt" type="number" step="10" value={trip.alt} onchange={e => { const v = num(e); if (v !== null && v > 0) trip.alt = v; }} /></label>
      <label class="field"><span>{W.TRIP_FIELDS.incl.label}, {W.TRIP_FIELDS.incl.unit}</span>
        <input id="mvtrip-incl" type="number" step="1" min="0" max="180" placeholder={W.TRIP_FIELDS.incl.blank} value={trip.incl ?? ''} onchange={e => { trip.incl = num(e); }} /></label>
    </div>
  {/if}
  {#if view.sky === 'earth-moon'}<p class="note dim">{W.TRIP_PLANETS}</p>{/if}
  <div class="bar">
    <button type="button" id="mvtrip-find" disabled={trip.busy !== null || !trip.target} onclick={() => trip.find()}>{trip.busy === 'porkchop' ? W.TRIP_FINDING : W.TRIP_FIND}</button>
  </div>

  {#if c && c.best}
    {#if c.kind === 'sibling'}
      <Segmented options={COLOURS} value={trip.colour} label={W.TRIP_COLOUR.label} size="sm" onchange={v => trip.setColour(v as Colour)} />
    {/if}
    <Porkchop deps={c.deps} tofs={c.tofs} value={k => trip.value(c, k)} {cap} best={c.best} cell={trip.cell}
      onpick={x => { trip.cell = x; }} tip={figures} />
    <p class="scale mono"><span class="ramp" aria-hidden="true"></span>{W.TRIP_SCALE.cheap(trip.colour === 'c3' ? cap.lo.toFixed(2) + ' km²/s²' : n0(cap.lo) + ' m/s')} · {W.TRIP_SCALE.dear(trip.colour === 'c3' ? cap.hi.toFixed(2) : n0(cap.hi))}</p>
    {#if trip.cell}<p class="cell mono" id="mvtrip-cell" aria-live="polite">{figures(trip.cell)}</p>{/if}
    <table class="windows" id="mvtrip-windows">
      <caption>{W.TRIP_WINDOWS}</caption>
      <thead><tr><th>{W.TRIP_COLS.dep}</th><th>{W.TRIP_COLS.tof}</th>{#if c.c3}<th>{W.TRIP_COLS.c3}</th><th>{W.TRIP_COLS.real}</th>{/if}<th>{W.TRIP_COLS.total}</th></tr></thead>
      <tbody>
        {#each c.windows as w (w.i)}
          {@const k = w.i * c.tofs.length + w.j}
          <tr aria-current={trip.cell && trip.cell.i === w.i && trip.cell.j === w.j ? 'true' : undefined}>
            <td><button type="button" class="pick" onclick={() => { trip.cell = w; }}>{day(c.deps[w.i]!)}</button></td>
            <td class="mono">{(c.tofs[w.j]! / 86400).toFixed(1)} d</td>
            {#if c.c3}<td class="mono">{c.c3[k]!.toFixed(2)}</td><td class="mono">{c.real.has(k) ? n0(c.real.get(k)!) + ' m/s' : '—'}</td>{/if}
            <td class="mono">{n0((c.real.get(k) ?? c.dv1[k]!) + c.capture[k]!)} m/s</td>
          </tr>
        {/each}
      </tbody>
    </table>
    {#if c.kind === 'sibling'}<p class="note dim">{W.TRIP_WINDOWS_NOTE}</p>{/if}
    <div class="bar">
      <button type="button" class="primary" id="mvtrip-use" title={W.TRIP_USE_TITLE} disabled={!trip.cell || trip.busy !== null} onclick={() => trip.use()}>{W.TRIP_USE}</button>
    </div>
  {/if}

  {#if mine && trip.departed}
    {@const d = trip.departed}
    {@const dear = dvMag(d.dv) > d.inPlane + 50}
    <p class="note" id="mvtrip-departed">{W.tripDeparted(n0(dvMag(d.dv)), tplus(plan.node(trip.depId)?.t ?? d.dep, clock.start))}
      {#if !d.exact}{W.tripOff((d.off * DEG).toFixed(1))}{:else if dear}{W.tripPlane(Math.abs(d.outOfPlane * DEG).toFixed(1), n0(Math.abs(d.dv.n)))}{/if}
      {#if d.hold && (!d.exact || dear)}{W.tripHold((d.hold.i * DEG).toFixed(1), d.hold.node === null ? null : (d.hold.node * DEG).toFixed(1))}{/if}</p>
    <div class="bar">
      <button type="button" id="mvtrip-aim" title={W.TRIP_AIM_TITLE} disabled={trip.busy !== null} onclick={() => trip.aim()}>{trip.busy === 'aim' ? W.TRIP_AIMING : W.tripAim(name)}</button>
    </div>
    {#if trip.aimed}
      {@const a = trip.aimed}
      <p class="note" class:bad={!a.converged} id="mvtrip-aimed" aria-live="polite">
        {a.unreachable && a.reach ? W.TRIP_AIMED.reach((a.reach[0] * DEG).toFixed(1), (a.reach[1] * DEG).toFixed(1)) : a.converged ? W.TRIP_AIMED.ok(n0(a.periAlt), a.flights) : W.TRIP_AIMED.short(a.flights)}
      </p>
    {/if}
    <div class="fields">
      <label class="field"><span>{W.TRIP_FIELDS.apo.label}, {W.TRIP_FIELDS.apo.unit}</span>
        <input id="mvtrip-apo" type="number" step="100" min="0" placeholder={W.TRIP_FIELDS.apo.blank} value={trip.apo ?? ''} onchange={e => { trip.apo = num(e); }} /></label>
      <div class="bar end"><button type="button" id="mvtrip-insert" title={W.TRIP_INSERT_TITLE} onclick={() => trip.insert()}>{W.TRIP_INSERT}</button></div>
    </div>
  {/if}
  {#if trip.target?.id === 'moon'}
    <h3>{W.FREE}</h3>
    <p class="note">{W.FREE_LEAD}</p>
    <div class="fields">
      <label class="field"><span>{W.FREE_FIELD.label}, {W.FREE_FIELD.unit}</span>
        <input id="mvtrip-home" type="number" step="10" min="0" value={trip.home} onchange={e => { const v = num(e); if (v !== null && v >= 0) trip.home = v; }} /></label>
      <div class="bar end"><button type="button" id="mvtrip-free" title={W.FREE_RUN_TITLE} disabled={trip.busy !== null} onclick={() => trip.free()}>{trip.busy === 'free' ? W.FREE_RUNNING : W.FREE_RUN}</button></div>
    </div>
    <div aria-live="polite">
      {#if trip.freed && 'refused' in trip.freed}
        <p class="note bad" id="mvtrip-freed">{trip.freed.refused === 'none' ? W.freeNone(trip.freed.alt, trip.freed.nearest) : W.FREE_REFUSALS[trip.freed.refused]}</p>
      {:else if trip.freed && mine}
        <p class="note" id="mvtrip-freed">{W.tripDeparted(n0(dvMag(trip.freed.node.dv)), tplus(trip.freed.node.t, clock.start))}
          {W.freeSaid(trip.freed.alt, tplus(trip.freed.pass, clock.start), tplus(trip.freed.back, clock.start))}</p>
        <p class="note dim" id="mvtrip-free-off">{W.FREE_OFF_TRIP}</p>
      {/if}
    </div>
  {/if}
  {#if trip.refusal}<p class="note bad" id="mvtrip-refusal">{W.TRIP_REFUSALS[trip.refusal]}</p>{/if}

  {#if trip.visits.length}
    <h3>{W.VISITS}</h3>
    <ul class="visits" id="mvtrip-visits">
      {#each trip.visits as v, k (k)}
        <li>
          <span>{v.impact ? W.VISIT.impact(nameOf(v.body), tplus(v.t, clock.start)) : W.VISIT.pass(nameOf(v.body), tplus(v.t, clock.start), n0(v.alt))}</span>
          {#if v.vinfIn !== null}<span class="mono">{W.VISIT.speeds(v.vinfIn.toFixed(3), v.vinfOut === null ? null : v.vinfOut.toFixed(3))}</span>{/if}
          {#if v.turn !== null}<span>{W.VISIT.turn((v.turn * DEG).toFixed(1))}</span>{/if}
          {#if v.after !== null}<span>{afterSay(v.after)}</span>{/if}
        </li>
      {/each}
    </ul>
  {/if}
  <How><p class="note">{W.TRIP_HINT}</p></How>
</section>

<style>
  /* one column as wide as the panel: the porkchop takes its width from it, so its own width must not widen it */
  section { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--space-2); padding: var(--space-4); border-bottom: 1px solid var(--rule); }
  h2 { margin: 0; font: 600 var(--fs-2)/1.3 var(--font-head); }
  h3 { margin: var(--space-2) 0 0; font: 600 var(--fs-1)/1.3 var(--font-head); color: var(--ink2); }
  .note { margin: 0; font-size: var(--fs-1); color: var(--ink2); line-height: var(--lh-body); }
  .bad { color: var(--bad); }
  .dim { color: var(--muted); }
  .mono { font-family: var(--font-mono); }
  .bar { display: flex; flex-wrap: wrap; gap: var(--space-2); align-items: center; }
  .bar.end { align-self: end; }
  button { min-height: 32px; padding: 0 var(--space-3); border: 1px solid var(--rule); border-radius: var(--r-2); background: var(--panel); color: var(--ink); font: inherit; font-size: var(--fs-1); cursor: pointer; }
  button:hover { background: var(--hover); }
  button:disabled { opacity: .55; cursor: default; }
  .primary { background: var(--sel-bg); color: var(--sel-ink); border-color: var(--sel-bg); }
  .primary:hover { background: var(--sel-bg); filter: brightness(1.1); }
  .fields { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: var(--space-2); }
  .field { display: grid; gap: 2px; font-size: var(--fs-0); color: var(--muted); }
  .field input, .field select { font: inherit; font-size: var(--fs-2); color: var(--ink); background: var(--panel); border: 1px solid var(--rule); border-radius: var(--r-1); padding: 4px 6px; min-height: 32px; min-width: 0; }
  .field input { font-family: var(--font-mono); }
  .scale { display: flex; align-items: center; gap: var(--space-2); margin: 0; font-size: var(--fs-0); color: var(--muted); }
  .ramp { width: 64px; height: 8px; border-radius: 2px; background: linear-gradient(90deg, #0d366b, #3987e5, #cde2fb); }
  :global([data-theme='dark']) .ramp { background: linear-gradient(90deg, #cde2fb, #3987e5, #0d366b); }
  .cell { margin: 0; padding: var(--space-2) var(--space-3); border: 1px solid var(--rule); border-radius: var(--r-2); font-size: var(--fs-0); line-height: 1.5; white-space: pre-line; }
  .windows { width: 100%; border-collapse: collapse; font-size: var(--fs-0); }
  .windows caption { text-align: left; padding-bottom: 2px; color: var(--ink2); font-weight: 600; }
  .windows th { text-align: left; font-weight: 500; color: var(--muted); padding: 2px 4px; border-bottom: 1px solid var(--rule); }
  .windows td { padding: 1px 4px; }
  .windows tr[aria-current='true'] td { background: var(--sel-bg); color: var(--sel-ink); }
  .pick { min-height: 26px; padding: 0 6px; font-family: var(--font-mono); font-size: var(--fs-0); border-color: transparent; background: none; color: inherit; }
  .visits { display: grid; gap: var(--space-1); list-style: none; margin: 0; padding: 0; font-size: var(--fs-1); color: var(--ink2); }
  .visits li { display: flex; flex-wrap: wrap; gap: 2px var(--space-2); padding: 4px 0; border-top: 1px solid var(--rule); }
  .visits li > span:first-child { color: var(--ink); }
  @media (pointer: coarse) { button, .pick, .field input, .field select { min-height: var(--tap); } }
</style>
