<script lang="ts">
  /* The planner's clock: play and pause, time warp up to ×10,000,000 (a year in three seconds, for the planets), the instant on
     screen, a scrubber over the plan, how far the plan is flown, and Now. */
  import Segmented from '../../components/ui/Segmented.svelte';
  import { clock, RATES, type Rate } from '../state/clock.svelte';
  import { plan } from '../state/plan.svelte';
  import * as W from '../../lib/text/mission/words';

  const label = (r: number) => r >= 1e6 ? '×' + (r / 1e6) + 'M' : r >= 1000 ? '×' + (r / 1000) + 'k' : '×' + r;
  const WARPS = RATES.map(r => ({ value: r, label: label(r) }));
  const iso = (ms: number) => new Date(ms).toISOString().slice(0, 19).replace('T', ' ') + ' UTC';
  const end = $derived(Math.max(plan.end, clock.start + 60_000));
  const pastEnd = $derived(clock.now > end);
  $effect(() => { if (pastEnd && clock.playing) { clock.pause(); clock.seek(end); } });
</script>

<div class="timebar" role="group" aria-label={W.TIME}>
  <button type="button" class="play" id="mvplay" aria-label={clock.playing ? W.PAUSE : W.PLAY} aria-pressed={clock.playing} onclick={() => clock.toggle()}>
    {#if clock.playing}<svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M3 2h2v8H3zM7 2h2v8H7z" fill="currentColor"/></svg>
    {:else}<svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M3 2l7 4-7 4z" fill="currentColor"/></svg>{/if}
  </button>
  <span class="warps"><Segmented options={WARPS} value={clock.rate} label={W.WARP} tone="space" size="sm" onchange={v => clock.setRate(v as Rate)} /></span>
  <!-- on a phone the eight rates as a list: as buttons they are wider than the screen -->
  <select class="warp" id="mvwarp" aria-label={W.WARP} value={clock.rate} onchange={e => clock.setRate(parseFloat((e.currentTarget as HTMLSelectElement).value) as Rate)}>
    {#each WARPS as w (w.value)}<option value={w.value}>{w.label}</option>{/each}
  </select>
  <output class="when mono" id="mvtime">{iso(clock.now)}</output>
  <input class="scrub" id="mvscrub" type="range" min={clock.start} max={end} step="1000" value={Math.min(clock.now, end)} aria-label={W.SCRUB}
    oninput={e => clock.seek(parseFloat((e.currentTarget as HTMLInputElement).value))} />
  <select class="horizon" id="mvhorizon" aria-label={W.HORIZON} title={W.HORIZON} value={plan.horizonDays}
    onchange={e => { plan.horizonDays = parseFloat((e.currentTarget as HTMLSelectElement).value); }}>
    {#each W.HORIZONS as h (h.days)}<option value={h.days}>{h.label}</option>{/each}
  </select>
  <button type="button" class="now" id="mvnow" title={W.NOW_TITLE} onclick={() => { clock.pause(); clock.setStart(Date.now()); }}>{W.NOW}</button>
</div>

<style>
  .timebar {
    display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-2); padding: var(--space-2) var(--space-3);
    background: rgba(5, 9, 12, .78); color: #DCE8EE; backdrop-filter: blur(6px);
  }
  .play, .now {
    min-width: 32px; min-height: 32px; border: 1px solid rgba(180, 200, 212, .28); border-radius: var(--r-2);
    background: rgba(10, 16, 20, .72); color: #DCE8EE; font: inherit; font-size: var(--fs-1); cursor: pointer;
  }
  .now { padding: 0 var(--space-3); }
  .play:hover, .now:hover { background: rgba(180, 200, 212, .16); }
  .horizon, .warp {
    min-height: 32px; padding: 0 var(--space-2); border: 1px solid rgba(180, 200, 212, .28); border-radius: var(--r-2);
    background: rgba(10, 16, 20, .72); color: #DCE8EE; font: inherit; font-size: var(--fs-1); cursor: pointer;
  }
  .warp { display: none; }
  @media (max-width: 479px) { .warps { display: none; } .warp { display: inline-block; } }
  .when { font-size: var(--fs-1); min-width: 17ch; }
  /* small to start with (and no wider minimum, which a range input has, about 129 px), so the time, the scrubber and Now share
     a row on a phone */
  .scrub { flex: 1 1 64px; min-width: 0; accent-color: #17A3CC; }
  .mono { font-family: var(--font-mono); }
  @media (pointer: coarse) { .play, .now, .horizon, .warp { min-width: var(--tap); min-height: var(--tap); } }
</style>
