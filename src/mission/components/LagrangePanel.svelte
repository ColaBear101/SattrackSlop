<script lang="ts">
  /* The Lagrange points of a pair of the sky the plan is flown in (src/lib/mission/lpoints.ts): the Moon page's table, for any pair.
     The pair, whether its points are drawn in the view and whether the view turns with it (the frame they stand still in), and the
     five at the clock's instant: how far each is from the two bodies, and how it holds a craft. */
  import { onMount } from 'svelte';
  import { view } from '../state/view.svelte';
  import { pairs } from '../state/pairs.svelte';
  import { clock } from '../state/clock.svelte';
  import { elements } from '../../lib/mission/conic';
  import { L_NAMES, lagrangeOf, pairKey, pairState, ROUTH, stabilityOf } from '../../lib/mission/lpoints';
  import { AU } from '../../lib/mission/bodies';
  import * as W from '../../lib/text/mission/words';
  import { n0 } from './say';

  let section: HTMLElement;
  /* the Earth–Moon page's own address sends the reader here (public/moon.html, to #lagrange): the points shown in the view (the
     link's store does that, state/link.svelte.ts), and on a wide screen the panel beside it scrolled to them (on a narrow one the
     view comes first, as the Moon page's did) */
  onMount(() => {
    if (location.hash === '#lagrange' && matchMedia('(min-width: 900px)').matches) section.scrollIntoView({ block: 'nearest' });
  });

  const nameOf = (id: string): string => pairs.sky?.bodies[id]?.name ?? id;
  /* the pairs in the order of their bodies: each about the Sun, and its own moons after it */
  const listed = $derived.by(() => {
    const l = pairs.list, top = l.filter(p => !l.some(q => q.secondary === p.primary));
    return top.flatMap(p => [p, ...l.filter(q => q.primary === p.secondary)]);
  });
  const now = $derived.by(() => {
    const p = pairs.pair, sky = pairs.sky;
    if (!p || !sky) return null;
    let t = clock.now;
    if (sky.span) t = Math.min(Math.max(t, sky.span.from), sky.span.to);
    const s = pairState(sky, p, t), lp = lagrangeOf(s.s, s.gm1, s.gm2);
    return { p, lp, el: elements(s.s, s.gm1 + s.gm2), R1: sky.bodies[p.primary]!.R, name: W.pairName(nameOf(p.primary), nameOf(p.secondary)) };
  });
  /** a distance: km, or AU past a hundred million km */
  const far = (x: number): string => x >= 1e8 ? (x / AU).toFixed(3) + ' AU' : n0(x) + ' km';
  const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  /** a mass ratio: five figures, or a power of ten under a thousandth */
  const muSay = (mu: number): string => {
    if (mu >= 1e-3) return mu.toPrecision(5);
    const e = Math.floor(Math.log10(mu));
    return `${(mu / 10 ** e).toFixed(3)} × 10⁻${String(-e).split('').map(d => SUP[+d]).join('')}`;
  };
</script>

<section class="lp" id="mvlp" aria-labelledby="mvlp-h" bind:this={section}>
  <h2 id="mvlp-h">{W.LP}</h2>
  <p class="note">{W.LP_HINT}</p>
  {#if !now}
    <p class="note dim" id="mvlp-none">{W.LP_NONE}</p>
  {:else}
    <div class="bar">
      <label class="pick"><span>{W.LP_PAIR}</span>
        <select id="mvlp-pair" value={pairKey(now.p)} onchange={e => (view.pair = (e.currentTarget as HTMLSelectElement).value)}>
          {#each listed as p (pairKey(p))}<option value={pairKey(p)}>{W.pairName(nameOf(p.primary), nameOf(p.secondary))}</option>{/each}
        </select>
      </label>
    </div>
    <label class="mark"><input type="checkbox" id="mvlp-show" checked={view.lpoints} onchange={e => (view.lpoints = (e.currentTarget as HTMLInputElement).checked)} /> {W.LP_SHOW}</label>
    <label class="mark"><input type="checkbox" id="mvlp-turn" checked={view.turning} onchange={e => (view.turning = (e.currentTarget as HTMLInputElement).checked)} /> {W.LP_TURN}
      <span class="dim">{W.LP_TURN_NOTE}</span></label>
    <table id="mvlp-table">
      <caption>{W.lpTable(now.name)}</caption>
      <thead><tr><th scope="col">{W.LP_HEAD.point}</th><th scope="col">{W.LP_HEAD.from(nameOf(now.p.primary))}</th>
        <th scope="col">{W.LP_HEAD.from(nameOf(now.p.secondary))}</th><th scope="col">{W.LP_HEAD.holds}</th></tr></thead>
      <tbody>
        {#each L_NAMES as k (k)}
          {@const st = stabilityOf(now.lp, k)}
          <tr><th scope="row">{k}</th><td>{far(now.lp.d[k])}</td><td>{far(now.lp.fromSecond[k])}</td>
            <td class="holds">{st.kind === 'stable' ? W.LP_HOLDS.stable : W.LP_HOLDS[st.kind](W.lpTime(st.efold))}</td></tr>
        {/each}
      </tbody>
    </table>
    <p class="note" id="mvlp-mu">{W.lpMu(muSay(now.lp.mu), far(now.lp.R), far(Math.hypot(now.lp.bary.x, now.lp.bary.y, now.lp.bary.z)), nameOf(now.p.primary),
      Math.hypot(now.lp.bary.x, now.lp.bary.y, now.lp.bary.z) < now.R1)}
      {#if now.el.e < 1}{' ' + W.lpRange(far(now.el.rp), far(now.el.ra))}{/if}
      {' ' + W.lpRouth(muSay(now.lp.mu), now.lp.mu < ROUTH)}</p>
    {#if W.LP_USED[pairKey(now.p)]}<p class="note dim" id="mvlp-used">{W.LP_USED[pairKey(now.p)]}</p>{/if}
  {/if}
</section>

<style>
  section { display: grid; gap: var(--space-2); padding: var(--space-4); border-bottom: 1px solid var(--rule); }
  h2 { margin: 0; font: 600 var(--fs-2)/1.3 var(--font-head); }
  .note { margin: 0; font-size: var(--fs-1); color: var(--ink2); line-height: var(--lh-body); }
  .dim { color: var(--muted); }
  .bar { display: flex; flex-wrap: wrap; gap: var(--space-2); align-items: center; }
  .pick { display: flex; align-items: center; gap: var(--space-2); font-size: var(--fs-1); color: var(--ink2); }
  select { min-height: 32px; padding: 0 var(--space-2); border: 1px solid var(--rule); border-radius: var(--r-2); background: var(--panel); color: var(--ink); font: inherit; font-size: var(--fs-1); }
  .mark { display: flex; flex-wrap: wrap; align-items: center; gap: 0 var(--space-2); min-height: 28px; font-size: var(--fs-1); }
  .mark .dim { flex-basis: 100%; padding-left: calc(13px + var(--space-2)); font-size: var(--fs-0); line-height: 1.3; }
  table { width: 100%; border-collapse: collapse; font-size: var(--fs-1); font-variant-numeric: tabular-nums; }
  caption { text-align: left; padding-bottom: var(--space-1); color: var(--muted); font-size: var(--fs-0); }
  th, td { padding: 4px 6px 4px 0; border-top: 1px solid var(--rule); text-align: right; vertical-align: top; }
  th:first-child { text-align: left; }
  thead th { color: var(--muted); font-weight: 500; font-size: var(--fs-0); border-top: 0; }
  td.holds, thead th:last-child { text-align: left; padding-left: var(--space-2); color: var(--ink2); }
  @media (pointer: coarse) { select, .mark { min-height: var(--tap); } }
</style>
