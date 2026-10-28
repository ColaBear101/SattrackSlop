<script lang="ts">
  /* The orbit the craft is on at the instant shown: what it goes round, its apsides, plane, period and speed, and how the plan ends. */
  import { plan } from '../state/plan.svelte';
  import { clock } from '../state/clock.svelte';
  import { segmentAt, craftAt } from '../../lib/mission/patched';
  import { moonAt } from '../../lib/mission/ephem';
  import { BODIES } from '../../lib/mission/bodies';
  import { elements } from '../../lib/mission/conic';
  import { poleOf } from '../../lib/mission/frames';
  import * as W from '../../lib/text/mission/words';
  import { endSay } from './say';

  const km = (x: number) => Number.isFinite(x) ? Math.round(x).toLocaleString('en-US') + ' km' : W.READ.escape;
  const dur = (s: number) => {
    if (!Number.isFinite(s)) return '—';
    if (s < 3 * 3600) return (s / 60).toFixed(1) + ' min';
    if (s < 3 * 86400) return (s / 3600).toFixed(2) + ' h';
    return (s / 86400).toFixed(2) + ' d';
  };

  const now = $derived.by(() => {
    const tr = plan.trajectory, t = clock.now;
    if (!tr) return null;
    const g = segmentAt(tr, t) ?? tr.segments[tr.segments.length - 1] ?? null;
    if (!g) return null;
    const c = craftAt(tr, Math.min(Math.max(t, g.t0), g.t1), moonAt);
    if (!c) return null;
    const B = BODIES[g.body];
    const el = elements(c.s, B.mu);
    /* about a body whose pole is not the frame's z (the Moon), the inclination is to that body's own equator, as KSP gives it (a
       polar lunar orbiter reads 90°, not its 100-odd degrees to the Earth's equator) */
    let inc = el.i;
    if (B.pole !== 'frame') {
      const p = poleOf(B, clock.now), h = el.h, hm = Math.hypot(h.x, h.y, h.z);
      inc = Math.acos(Math.max(-1, Math.min(1, (h.x * p.x + h.y * p.y + h.z * p.z) / hm)));
    }
    return {
      body: g.body, pe: el.rp - B.R, ap: el.e < 1 ? el.ra - B.R : Infinity, inc: inc * 180 / Math.PI, period: el.period,
      speed: Math.hypot(c.s.v.x, c.s.v.y, c.s.v.z) * 1000
    };
  });
  const ended = $derived(plan.trajectory?.ended ?? null);
  const endWords = $derived(plan.trajectory ? endSay(plan.trajectory) : '');
</script>

<section class="readout" aria-labelledby="mvorbit-h">
  <h3 id="mvorbit-h">{W.ORBIT}</h3>
  {#if now}
    <dl>
      <div><dt>{W.READ.around}</dt><dd>{W.BODY_SHORT[now.body]}</dd></div>
      <div><dt>{W.READ.pe}</dt><dd class="mono" id="mvpe">{km(now.pe)}</dd></div>
      <div><dt>{W.READ.ap}</dt><dd class="mono" id="mvap">{km(now.ap)}</dd></div>
      <div><dt>{now.body === 'moon' ? W.READ.incMoon : W.READ.inc}</dt><dd class="mono">{now.inc.toFixed(2)}°</dd></div>
      <div><dt>{W.READ.period}</dt><dd class="mono">{dur(now.period)}</dd></div>
      <div><dt>{W.READ.speed}</dt><dd class="mono">{Math.round(now.speed).toLocaleString('en-US')} m/s</dd></div>
    </dl>
    {#if ended && ended !== 'horizon'}<p class="ends">{W.READ.ends}: {endWords}</p>{/if}
  {/if}
</section>

<style>
  h3 { margin: 0 0 var(--space-2); font: 600 var(--fs-2)/1.3 var(--font-head); }
  dl { display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: var(--space-2) var(--space-3); margin: 0; }
  dt { font-size: var(--fs-0); color: var(--muted); text-transform: uppercase; letter-spacing: .06em; font-family: var(--font-mono); }
  dd { margin: 2px 0 0; font-size: var(--fs-2); }
  .mono { font-family: var(--font-mono); }
  .ends { margin: var(--space-2) 0 0; font-size: var(--fs-1); color: var(--ink2); }
</style>
