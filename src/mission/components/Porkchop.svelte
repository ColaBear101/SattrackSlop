<script lang="ts">
  /* The porkchop plot: departure date across, time of flight up, each cell shaded by its cost (the value the panel ranks by), the
     cheapest the strongest, a cell at or past the scale's cap the faintest, and no transfer left unshaded. The chosen cell is ringed,
     the cheapest marked; hovering a cell shows its figures; a click chooses it, and so do the arrow keys once the plot has the focus.
     Drawn a pixel a cell and scaled up without smoothing, so a cell is a crisp block. */
  import { onMount } from 'svelte';
  import { CHOP_RAMP } from './palette';
  import * as W from '../../lib/text/mission/words';

  let { deps, tofs, value, cap, best, cell, onpick, tip }: {
    deps: number[]; tofs: number[];
    /** a cell's value (NaN: no transfer), the cheapest's and the scale's cap */
    value: (k: number) => number; cap: { lo: number; hi: number };
    best: { i: number; j: number } | null; cell: { i: number; j: number } | null;
    onpick: (c: { i: number; j: number }) => void;
    /** a cell's figures, for the tooltip */
    tip: (c: { i: number; j: number }) => string;
  } = $props();

  let canvas: HTMLCanvasElement;
  let wrap: HTMLDivElement;
  let dark = $state(false);
  let hover = $state<{ i: number; j: number; x: number; y: number } | null>(null);
  let width = $state(320);
  const HEIGHT = 170;

  onMount(() => {
    const read = () => { dark = document.documentElement.getAttribute('data-theme') === 'dark'; };
    read();
    const mo = new MutationObserver(read);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    const ro = new ResizeObserver(() => { width = Math.max(160, Math.round(wrap.clientWidth) - 44); });
    ro.observe(wrap);
    return () => { mo.disconnect(); ro.disconnect(); };
  });

  /** a ramp step as RGB, the cheapest the strongest: dark on the light panel, light on the dark one */
  const rgb = (t: number): [number, number, number] => {
    const k = Math.round(Math.max(0, Math.min(1, t)) * (CHOP_RAMP.length - 1)), hex = CHOP_RAMP[dark ? CHOP_RAMP.length - 1 - k : k]!;
    return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
  };

  $effect(() => {
    const nD = deps.length, nT = tofs.length, w = width, ratio = window.devicePixelRatio || 1;
    void dark; void cell; void best;
    if (!canvas || !nD || !nT) return;
    /* the cells, a pixel each, time of flight up */
    const grid = document.createElement('canvas');
    grid.width = nD; grid.height = nT;
    const g = grid.getContext('2d')!, img = g.createImageData(nD, nT);
    for (let i = 0; i < nD; i++) for (let j = 0; j < nT; j++) {
      const v = value(i * nT + j), p = 4 * ((nT - 1 - j) * nD + i);
      if (!Number.isFinite(v)) continue;
      const [r, gg, b] = rgb((cap.hi - v) / (cap.hi - cap.lo));
      img.data[p] = r; img.data[p + 1] = gg; img.data[p + 2] = b; img.data[p + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    canvas.width = Math.round(w * ratio); canvas.height = Math.round(HEIGHT * ratio);
    const c = canvas.getContext('2d')!;
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    c.clearRect(0, 0, w, HEIGHT);
    c.imageSmoothingEnabled = false;
    c.drawImage(grid, 0, 0, w, HEIGHT);
    const ink = getComputedStyle(document.documentElement).getPropertyValue('--ink').trim() || '#111';
    const cx = (i: number) => (i + 0.5) * w / nD, cy = (j: number) => HEIGHT - (j + 0.5) * HEIGHT / nT;
    /* the cheapest, a dot; the chosen, a ring with the surface's own gap inside it */
    if (best) { c.fillStyle = ink; c.beginPath(); c.arc(cx(best.i), cy(best.j), 2.5, 0, 2 * Math.PI); c.fill(); }
    if (cell) {
      c.lineWidth = 2; c.strokeStyle = ink;
      c.beginPath(); c.arc(cx(cell.i), cy(cell.j), 7, 0, 2 * Math.PI); c.stroke();
    }
  });

  const at = (e: PointerEvent): { i: number; j: number; x: number; y: number } => {
    const b = canvas.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
    const i = Math.max(0, Math.min(deps.length - 1, Math.floor(x / b.width * deps.length)));
    const j = Math.max(0, Math.min(tofs.length - 1, Math.floor((b.height - y) / b.height * tofs.length)));
    return { i, j, x, y };
  };
  function key(e: KeyboardEvent): void {
    const c = cell ?? best ?? { i: 0, j: 0 };
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key] as [number, number] | undefined;
    if (e.key === 'Home' && best) { e.preventDefault(); onpick(best); return; }
    if (!d) return;
    e.preventDefault();
    onpick({ i: Math.max(0, Math.min(deps.length - 1, c.i + d[0])), j: Math.max(0, Math.min(tofs.length - 1, c.j + d[1])) });
  }
  /** a departure, to the day (to the hour for a window of a few days); a time of flight in days, whole past ten */
  const when = (ms: number) => new Date(ms).toISOString().slice(0, deps[deps.length - 1]! - deps[0]! < 10 * 86400e3 ? 13 : 10).replace('T', ' ') + (deps[deps.length - 1]! - deps[0]! < 10 * 86400e3 ? 'h' : '');
  const span = (s: number) => { const d = s / 86400; return (d >= 10 ? Math.round(d) : d.toFixed(1)) + ' d'; };
  /** the tooltip's lines as one, for a screen reader */
  const oneLine = (s: string) => s.split('\n').join('; ');
</script>

<div class="chop">
  <div class="plot" bind:this={wrap}>
    <span class="ylab hi">{span(tofs[tofs.length - 1]!)}</span>
    <span class="ylab name">{W.TRIP_AXES.tof} ↑</span>
    <span class="ylab lo">{span(tofs[0]!)}</span>
    <canvas bind:this={canvas} id="mvtrip-chop" tabindex="0" role="slider" aria-label={W.TRIP_CHOP_LABEL} aria-valuemin={0}
      aria-valuemax={deps.length - 1} aria-valuenow={(cell ?? best)?.i ?? 0} aria-valuetext={cell ? oneLine(tip(cell)) : undefined} style:width="{width}px" style:height="{HEIGHT}px"
      onpointermove={e => { hover = at(e); }} onpointerleave={() => { hover = null; }}
      onclick={e => { const h = at(e as unknown as PointerEvent); onpick({ i: h.i, j: h.j }); }} onkeydown={key}></canvas>
    {#if hover}
      <div class="tip" class:left={hover.x > width / 2} style:left="{hover.x}px" style:top="{hover.y}px">{tip(hover)}</div>
    {/if}
  </div>
  <div class="xaxis"><span>{when(deps[0]!)}</span><span class="name">{W.TRIP_AXES.dep} →</span><span>{when(deps[deps.length - 1]!)}</span></div>
</div>

<style>
  /* one column as wide as the panel: the canvas takes its width from the plot (the ResizeObserver), so it must not widen it */
  .chop { display: grid; grid-template-columns: minmax(0, 1fr); gap: 2px; }
  .plot { position: relative; padding-left: 44px; }
  canvas { display: block; border: 1px solid var(--rule); border-radius: var(--r-1); cursor: crosshair; touch-action: none; }
  canvas:focus-visible { outline: 2px solid var(--focus, var(--sel-bg)); outline-offset: 2px; }
  .ylab { position: absolute; left: 0; width: 40px; text-align: right; font: var(--fs-0)/1 var(--font-mono); color: var(--muted); }
  .ylab.hi { top: 2px; }
  .ylab.lo { bottom: 2px; }
  .ylab.name { top: 50%; transform: translateY(-50%); font-family: var(--font-sans); white-space: normal; line-height: 1.2; }
  .xaxis { display: flex; justify-content: space-between; gap: var(--space-2); padding-left: 44px; font: var(--fs-0)/1.3 var(--font-mono); color: var(--muted); white-space: nowrap; }
  .xaxis .name { font-family: var(--font-sans); }
  /* on a phone the two dates on a row and the axis's name under them */
  @media (max-width: 479px) { .xaxis { flex-wrap: wrap; row-gap: 0; } .xaxis .name { order: 3; flex-basis: 100%; text-align: center; } }
  .tip {
    position: absolute; z-index: 2; transform: translate(12px, -50%); max-width: 220px; padding: 4px 8px; border: 1px solid var(--rule);
    border-radius: var(--r-1); background: var(--panel); color: var(--ink); font: var(--fs-0)/1.35 var(--font-mono); white-space: pre-line; pointer-events: none;
    margin-left: 44px; box-shadow: 0 2px 8px rgba(0, 0, 0, .18);
  }
  .tip.left { transform: translate(calc(-100% - 12px), -50%); }
</style>
