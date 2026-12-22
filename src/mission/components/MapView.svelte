<script lang="ts">
  /* The map view: the canvas the scene draws in, the labels over it, and the focus switch. The scene is made once the canvas is
     in the page and fed the trajectory whenever the plan changes; it draws on demand. */
  import { onMount, untrack } from 'svelte';
  import Segmented from '../../components/ui/Segmented.svelte';
  import BodySearch from './BodySearch.svelte';
  import BodiesPanel from './BodiesPanel.svelte';
  import { MissionScene, type SceneColors } from '../scene/scene';
  import { plan } from '../state/plan.svelte';
  import { clock } from '../state/clock.svelte';
  import { view, type Focus } from '../state/view.svelte';
  import { FIRST, LAST, solar } from '../state/sky.svelte';
  import { DAY } from '../state/plan.svelte';
  import { target } from '../state/target.svelte';
  import { trip } from '../state/trip.svelte';
  import { craft } from '../state/craft.svelte';
  import { pairs } from '../state/pairs.svelte';
  import { link } from '../state/link.svelte';
  import { simple } from '../state/simple.svelte';
  import { steps } from '../state/steps.svelte';
  import { dvMag } from '../../lib/mission/node';
  import { geometry, transferPath } from '../../lib/mission/wanted';
  import { smallName } from '../../lib/mission/small';
  import * as W from '../../lib/text/mission/words';
  import { HANDLE_COLORS, NODE_COLOR, TARGET_COLOR } from './palette';
  import { tplus } from './say';

  let canvas: HTMLCanvasElement;
  let overlay: HTMLDivElement;
  let scene: MissionScene | null = null;

  function colors(): SceneColors {
    const s = getComputedStyle(document.documentElement);
    const v = (n: string, f: string) => s.getPropertyValue(n).trim() || f;
    /* the console's palette over its globe: cyan is the track; the Moon's arcs and the planned path take the observer's and the
       contact colours, which read on the dark view in both themes */
    /* the handles in KSP's colours (palette.ts); the nodes in the planned path's orange; the orbit wanted in a colour of its own */
    return {
      earthArc: '#17A3CC', moonArc: '#E2557E', planned: '#CE801A', marker: '#F2F7FA', soi: v('--ink2', '#AEBFC8'), moonOrbit: '#8096A1',
      node: NODE_COLOR, handleP: HANDLE_COLORS.p, handleN: HANDLE_COLORS.n, handleR: HANDLE_COLORS.r, target: TARGET_COLOR
    };
  }

  onMount(() => {
    try {
      scene = new MissionScene(canvas, overlay, () => clock.exact(), colors());
    } catch (e) {
      console.error(e);
      view.webgl = false;
      return;
    }
    /* the gizmo's clicks and drags are the plan's edits; a node put in or picked in the view opens the Burns tab, where it is edited */
    scene.setNodeEvents({
      select: id => { plan.select(id); if (id !== null) view.tab = 'burns'; },
      add: t => { const id = plan.add(t); view.tab = 'burns'; return id; },
      dv: id => plan.node(id)?.dv ?? null,
      setDv: (id, dv) => plan.setDv(id, dv),
      setTime: (id, t) => plan.setTime(id, t),
      patch: id => plan.patch(id),
      fine: () => plan.fine
    });
    /* and the orbit wanted's drags are the target's */
    scene.setTargetEvents({ drag: (h, q, snap) => target.drag(h, q, snap), dragging: on => { target.dragging = on; } });
    /* the Moon on arrival says when, in time into the plan */
    scene.setEncounterWords((t, impact) => W.MOON_THEN[impact ? 'impact' : 'arrival'](tplus(t, clock.start)));
    /* and among the planets, any body on arrival */
    scene.setBodyWords((name, t, impact) => W.THEN[impact ? 'impact' : 'arrival'](name, tplus(t, clock.start)));
    /* the browser tests' way in, only when they ask for it before the page loads (as the console's __GT_TEST__) */
    const w = window as unknown as { __MISSION_TEST__?: boolean; __mission?: unknown };
    if (w.__MISSION_TEST__) {
      w.__mission = { scene, plan, clock, target, view, solar, trip, pairs, craft, link, simple, steps };
    }
    const mo = new MutationObserver(() => scene?.setColors(colors()));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => { mo.disconnect(); scene?.dispose(); scene = null; };
  });

  $effect(() => { const tr = plan.trajectory; scene?.setTrajectory(tr); });
  /* Simple mode: the flat map, above the plane the plan's start gives it (state/simple.svelte.ts), and the handles in that plane; the
     view turning with a pair, the Lagrange points and the orbit wanted are Full mode's */
  $effect(() => { const p = view.simple ? simple.plane : null; scene?.setFlat(p ? { n: p.n, up: p.up } : null); });
  $effect(() => { scene?.setNodeAxes(view.simple ? ['p', 'r'] : ['p', 'n', 'r']); });
  $effect(() => { scene?.setApsisWords(view.simple ? W.APSIS_FLAT : W.APSIS); });
  const turning = $derived(pairs.turning && !view.simple);
  /* the nodes, numbered in time order as the panel lists them; none while the view turns with a pair, whose frame they are not
     edited in */
  $effect(() => {
    if (turning) { scene?.setNodes([], null); return; }
    const number = new Map(plan.ordered.map(o => [o.node.id, o.number]));
    scene?.setNodes(plan.nodes.map((n, i) => ({ id: n.id, index: i, label: W.nodeLabel(number.get(n.id) ?? i + 1, dvMag(n.dv)) })), plan.selected);
  });
  /* the orbit wanted, about its body as the plan's last arc is at its start, and the chosen transfer's own path to it */
  $effect(() => {
    const w = target.wanted, g = target.departure, sky = target.sky;
    if (view.simple || !target.on || !w || !g || !sky?.bodies[w.body] || turning) { scene?.setTarget(null); return; }
    const c = target.pick;
    scene?.setTarget({
      body: w.body,
      geometry: geometry(w, g.t0, 256, sky),
      labels: { pe: W.TARGET_LABELS.pe(w.hp), ap: W.TARGET_LABELS.ap(w.ha), an: W.TARGET_LABELS.an(w.raan * 180 / Math.PI), tilt: W.TARGET_LABELS.tilt(w.i * 180 / Math.PI) },
      path: c && g.body === w.body ? transferPath(g.s0, g.t0, sky.bodies[g.body]!.mu, c) : null
    });
  });
  $effect(() => { void clock.now; scene?.request(); });
  $effect(() => { const f = view.focus; scene?.setFocus(f); });
  /* among the planets: the decades the plan's span needs (the time bar keeps the instant on screen inside the plan), fetched when
     first asked for, and the sky built on them drawn; a plan started outside the ephemeris is not flown, and the view says why */
  const outside = $derived(view.sky === 'solar' && (clock.start < FIRST || clock.start >= LAST));
  $effect(() => { if (view.sky === 'solar' && !outside) solar.need(clock.start, clock.start + plan.horizonDays * DAY); });
  $effect(() => { const sky = view.sky === 'solar' ? solar.sky : null; scene?.setSky(sky); });
  /* a preset, or the ghost shown afresh: the view pulls back until the whole of it is in sight. After the focus and the sky above, since
     an orbit about another planet turns the view to it; and again once the sky that holds its body is here (a link's) */
  const placed = $derived(!!target.wanted && !!target.sky?.bodies[target.wanted.body]);
  $effect(() => {
    if (!target.framed || !placed || untrack(() => view.simple)) return;
    const w = untrack(() => target.wanted), B = w ? untrack(() => target.sky?.bodies[w.body]) : null;
    if (w && B) scene?.frame(w.body, B.R + w.ha);
  });

  /* the check marks changed: the sky about the Sun built again without what they leave out; the Moon shown or not */
  $effect(() => { void view.off; untrack(() => solar.refresh()); });
  $effect(() => { const m = view.moon; scene?.setMoonShown(m); });
  /* the Lagrange points of the pair in effect, and the view turned with it */
  $effect(() => { const p = pairs.pair, show = view.lpoints && !view.simple, turn = turning; void solar.sky; scene?.setPair(p, show, turn, W.LP_BARY); });
  const pairSay = $derived(pairs.pair && pairs.sky ? W.pairName(pairs.sky.bodies[pairs.pair.primary]?.name ?? '', pairs.sky.bodies[pairs.pair.secondary]?.name ?? '') : '');
  /* every body of the Sun's sky, and the craft, once it is here */
  const solarFoci = $derived(solar.sky ? [...Object.values(solar.sky.bodies).map(b => ({ value: b.id, label: b.name })), { value: 'craft', label: W.FOCUS_NAMES.craft }] : []);

  /** a JD (TDB) as an instant and as the calendar date it falls on, as the note on a small body gives its elements' epoch */
  const msOfJd = (jd: number) => (jd - 2440587.5) * 86400e3;
  const dateOfJd = (jd: number) => new Date(msOfJd(jd)).toISOString().slice(0, 10);

  const FOCI: { value: Focus; label: string }[] = [
    { value: 'earth', label: W.FOCUS_NAMES.earth }, { value: 'moon', label: W.FOCUS_NAMES.moon }, { value: 'craft', label: W.FOCUS_NAMES.craft }
  ];
</script>

<div class="map">
  <!-- the picture is the canvas and its labels alone: the controls over it (the bodies, the focus, the search box) are controls, not
       part of an image, which would hide them -->
  <div class="pic" role="img" aria-label={view.simple ? W.VIEW_LABEL_FLAT : W.VIEW_LABEL}>
    <canvas bind:this={canvas} id="mvcanvas"></canvas>
    <div class="labels" bind:this={overlay}></div>
  </div>
  {#if !view.webgl}<p class="nogl">{W.NO_WEBGL}</p>{/if}
  <div class="focus">
    <BodiesPanel />
    {#if view.sky === 'solar' && solar.sky}
      <select class="bodies" id="mvfocus" aria-label={W.FOCUS} value={view.focus} onchange={e => (view.focus = (e.currentTarget as HTMLSelectElement).value as Focus)}>
        {#each solarFoci as f (f.value)}<option value={f.value}>{f.label}</option>{/each}
      </select>
      <BodySearch />
    {:else if view.sky === 'earth-moon'}
      <Segmented options={FOCI} value={view.focus} label={W.FOCUS} tone="space" size="sm" onchange={v => (view.focus = v as Focus)} />
    {/if}
    {#if turning}<p class="turning" id="mvturning">{W.lpTurning(pairSay)}</p>{/if}
  </div>
  {#if craft.info.start && !plan.flyable}<p class="planets" id="mvplanets" aria-live="polite">{craft.info.start.body === ('sun' as never) ? W.PROBE_EARTH_MOON
    : W.notInPlan(W.theBody(W.FOCUS_NAMES[craft.info.start.body as 'earth' | 'moon'] ?? craft.info.start.body))}</p>
  {:else if outside}<p class="planets" id="mvplanets" aria-live="polite">{W.PLANETS_OUTSIDE}</p>
  {:else if view.sky === 'solar' && !solar.sky}<p class="planets" id="mvplanets" aria-live="polite">{solar.status === 'failed' ? W.PLANETS_FAILED : W.PLANETS_LOADING}</p>{/if}
  {#if view.sky === 'solar' && solar.sky && solar.picked}
    <p class="small" id="mvsmall">{W.SMALL_NOTE(smallName(solar.picked), dateOfJd(solar.picked.epoch), Math.abs(clock.start - msOfJd(solar.picked.epoch)) / (365.25 * DAY))}</p>
  {/if}
</div>

<style>
  .map { position: relative; width: 100%; height: 100%; min-height: 240px; background: var(--void); overflow: hidden; }
  .pic { position: absolute; inset: 0; }
  canvas { display: block; width: 100%; height: 100%; touch-action: none; }
  .labels { position: absolute; inset: 0; pointer-events: none; }
  .labels :global(.mlabel) {
    position: absolute; left: 0; top: 0; transform-origin: 0 0; white-space: nowrap; pointer-events: none;
    margin: -8px 0 0 8px; padding: 1px 5px; border-radius: var(--r-1);
    font: 500 var(--fs-0)/1.3 var(--font-mono); color: #DCE8EE; background: rgba(5, 9, 12, .62);
  }
  .labels :global(.mlabel[hidden]) { display: none; }
  .labels :global(.mlabel-body) { color: #F2F7FA; font-family: var(--font-sans); font-weight: 600; }
  /* the Moon on arrival (scene.ts, #placeGhosts): as the Moon's own name, but quieter, as the Moon drawn there is */
  .labels :global(.mlabel-ghost) { color: #C5D2D9; font-family: var(--font-sans); font-weight: 500; margin: 26px 0 0 10px; }
  /* a node's label below its marker, where the orbit it starts has its Pe or Ap label above (a burn at an apse puts both there) */
  .labels :global(.mlabel-node) { margin: 7px 0 0 10px; color: #F0A040; }
  .labels :global(.mlabel-target) { color: #7EE0B0; }
  /* a Lagrange point's name, in its marker's gold (scene/lpoints.ts) */
  .labels :global(.mlabel-lpoint) { color: #F0C674; }
  /* a label near the view's right edge, put to the left of its point (labels.ts) */
  .labels :global(.mlabel.flip) { margin-left: -8px; }
  .labels :global(.mlabel-node.flip), .labels :global(.mlabel-ghost.flip) { margin-left: -10px; }
  /* as wide as its controls, and never wider than the view: what does not fit goes to a second row */
  .focus { position: absolute; top: var(--space-2); left: var(--space-2); max-width: calc(100% - 2 * var(--space-2)); display: flex; flex-wrap: wrap; gap: var(--space-2); align-items: center; }
  .bodies {
    min-height: 30px; padding: 0 var(--space-2); border: 1px solid rgba(180, 200, 212, .28); border-radius: var(--r-2);
    background: rgba(10, 16, 20, .72); color: #DCE8EE; font: inherit; font-size: var(--fs-1); cursor: pointer;
  }
  .turning { margin: 0; padding: 2px 8px; border: 1px solid rgba(240, 198, 116, .45); border-radius: var(--r-1); color: #F0C674; background: rgba(5, 9, 12, .72); font-size: var(--fs-0); }
  .planets { position: absolute; top: 48px; left: var(--space-2); margin: 0; padding: 2px 8px; border-radius: var(--r-1); color: #DCE8EE; background: rgba(5, 9, 12, .72); font-size: var(--fs-1); }
  /* the note on a small body picked: at the foot of the view, clear of the body at its centre and of the search box's list, and
     above the clock, which the page lays over the view's foot on a wide screen (Mission.svelte) and puts under it on a narrow one */
  .small {
    position: absolute; left: var(--space-2); bottom: 60px; max-width: min(34rem, calc(100% - 2 * var(--space-2))); margin: 0;
    padding: 2px 8px; border-radius: var(--r-1); color: #DCE8EE; background: rgba(5, 9, 12, .82); font-size: var(--fs-1);
  }
  @media (max-width: 899px) { .small { bottom: var(--space-2); } }
  @media (pointer: coarse) { .bodies { min-height: var(--tap); } }
  .nogl { position: absolute; inset: auto var(--space-4) var(--space-4); margin: 0; color: #DCE8EE; font-size: var(--fs-1); }
</style>
