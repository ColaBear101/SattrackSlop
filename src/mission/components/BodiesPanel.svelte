<script lang="ts">
  /* Which bodies the plan is flown among: a check mark for each. The Earth is always in, the craft's home; the Moon; the Sun, which
     brings in the planets (JPL's DE440, fetched the first time it is checked); each planet, with its catalogue moons under it; and
     a small body picked with the search box. Checked, a body brings in what it goes round; cleared, a planet takes its moons with
     it. With the Sun out this is the Earth and its Moon as the planner has always flown them. */
  import Popover from '../../components/ui/Popover.svelte';
  import { view } from '../state/view.svelte';
  import { solar } from '../state/sky.svelte';
  import { PLANET_LIST } from '../../lib/mission/solar';
  import { smallName } from '../../lib/mission/small';
  import * as W from '../../lib/text/mission/words';

  let open = $state(false);
  $effect(() => { if (open) solar.loadMoonList(); });
  const moonsOf = (planet: string) => (solar.moonList ?? []).filter(m => m.parent === planet);
  const parentOf = (id: string): string | null => {
    if (id === 'moon') return 'earth';
    if (id === 'sun' || id === 'earth') return null;
    if (PLANET_LIST.some(p => p.id === id)) return 'sun';
    return solar.moonList?.find(m => m.id === id)?.parent ?? null;
  };
  const isIn = (id: string): boolean => {
    if (id === 'earth') return true;
    if (id === 'moon') return view.moon;
    if (!view.sun) return false;
    const up = parentOf(id);
    return !view.off.has(id) && (!up || up === 'sun' || !view.off.has(up));
  };
  const set = (id: string, e: Event) => view.check(id, (e.currentTarget as HTMLInputElement).checked, parentOf);
  const say = $derived(view.sun ? W.BODIES_SAY.solar : view.moon ? W.BODIES_SAY.earthMoon : W.BODIES_SAY.earth);
</script>

<Popover bind:open label={W.BODIES_DIALOG} width={300} boundary=".map">
  {#snippet trigger(t)}
    <button type="button" class="pick" id="mvbodies" {...t}><span class="k">{W.SKY}</span> {say}</button>
  {/snippet}
  <fieldset class="list" id="mvbodylist">
    <legend>{W.BODIES_DIALOG}</legend>
    <label><input type="checkbox" id="mvbody-earth" checked disabled /> {W.FOCUS_NAMES.earth} <span class="dim">{W.BODIES_EARTH}</span></label>
    <label class="in"><input type="checkbox" id="mvbody-moon" checked={view.moon} onchange={e => set('moon', e)} /> {W.FOCUS_NAMES.moon}</label>
    <label><input type="checkbox" id="mvbody-sun" checked={view.sun} onchange={e => set('sun', e)} /> {W.BODIES_SUN} <span class="dim">{W.BODIES_SUN_NOTE}</span></label>
    {#each PLANET_LIST.filter(p => p.id !== 'earth') as p (p.id)}
      <label class="in"><input type="checkbox" id="mvbody-{p.id}" checked={isIn(p.id)} onchange={e => set(p.id, e)} /> {p.name}</label>
      {#each moonsOf(p.id) as m (m.id)}
        <label class="in2"><input type="checkbox" id="mvbody-{m.id}" checked={isIn(m.id)} onchange={e => set(m.id, e)} /> {m.name}</label>
      {/each}
    {/each}
    {#if solar.picked}
      <label class="in"><input type="checkbox" id="mvbody-small" checked onchange={() => solar.unpick()} /> {smallName(solar.picked)}</label>
    {/if}
  </fieldset>
</Popover>

<style>
  .pick {
    min-height: 30px; padding: 0 var(--space-2); border: 1px solid rgba(180, 200, 212, .28); border-radius: var(--r-2);
    background: rgba(10, 16, 20, .72); color: #DCE8EE; font: inherit; font-size: var(--fs-1); cursor: pointer;
  }
  .pick .k { color: #9DB0BA; }
  .list { display: grid; gap: 2px; margin: 0; padding: 0; border: 0; max-height: 60vh; overflow-y: auto; font-size: var(--fs-1); }
  legend { padding: 0 0 var(--space-1); font-weight: 600; }
  label { display: flex; flex-wrap: wrap; align-items: center; gap: 0 var(--space-2); min-height: 28px; }
  .in { padding-left: var(--space-4); }
  .in2 { padding-left: calc(2 * var(--space-4)); }
  /* a note under its label's text, not beside it */
  .dim { flex-basis: 100%; padding-left: calc(13px + var(--space-2)); color: var(--muted); font-size: var(--fs-0); line-height: 1.3; }
  @media (pointer: coarse) { .pick, label { min-height: var(--tap); } }
</style>
