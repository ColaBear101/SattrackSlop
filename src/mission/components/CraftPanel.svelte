<script lang="ts">
  /* The craft: where it starts (a catalogue spacecraft, an orbit of the reader's own with sliders to drag, an orbit designed in
     the console's planner, a lunar orbiter, a probe's state from JPL Horizons), and its mass and engine. Every slider has a number
     box beside it for an exact figure. */
  import { untrack } from 'svelte';
  import Segmented from '../../components/ui/Segmented.svelte';
  import { craft, DEFAULT_OWN, SAT, type Source } from '../state/craft.svelte';
  import { catalogue, type LunarCraft } from '../state/catalogue.svelte';
  import { clock } from '../state/clock.svelte';
  import { plan } from '../state/plan.svelte';
  import { probes } from '../state/probes.svelte';
  import { view } from '../state/view.svelte';
  import { simple } from '../state/simple.svelte';
  import { hourOf, type Probe } from '../../../shared/probes';
  import { PRESET_ORDER, type PresetId } from '../../lib/mission/presets';
  import type { OwnOrbit } from '../../lib/mission/sources';
  import type { CatalogueEntry } from '../../lib/catalogue/parse';
  import * as W from '../../lib/text/mission/words';

  type Kind = Source['kind'];
  let kind = $state<Kind>(craft.source.kind);
  let query = $state('');
  const results = $derived(catalogue.list ? catalogue.find(query) : []);
  let designed = $state<{ cid: string; name: string; l1: string; l2: string }[] | null>(null);
  let designedFailed = $state(false);

  const KINDS = (['catalogue', 'own', 'designed', 'lunar', 'probe'] as const).map(k => ({ value: k, label: W.SOURCES[k] }));

  /** a kind's list, made ready: the catalogue, the lunar orbiters, this browser's designed orbits, whether the server has probes */
  function ready(k: Kind) {
    if (k === 'catalogue') void catalogue.ensure();
    if (k === 'lunar') void catalogue.ensureLunar();
    if (k === 'designed' && designed === null && !designedFailed) void loadDesigned();
    if (k === 'probe') probes.check();
  }
  function pickKind(k: Kind) {
    kind = k;
    ready(k);
    if (k === 'own' && craft.source.kind !== 'own') { craft.source = { kind: 'own', orbit: { ...DEFAULT_OWN } }; craft.forgetKnown(); }
  }
  /* a craft put in from elsewhere (a link opened, or typed into the address) is shown under its own kind, its list made ready;
     a change within a kind (a probe's state come) leaves the kind the reader is looking at alone */
  let shownKind = craft.source.kind;
  ready(shownKind);
  $effect(() => {
    const k = craft.source.kind;
    if (k === shownKind) return;
    shownKind = k;
    untrack(() => { kind = k; ready(k); });
  });

  async function pickSat(e: CatalogueEntry) {
    craft.source = { kind: 'catalogue', satnum: e.satnum, name: e.name, l1: e.l1, l2: e.l2, live: false };
    void craft.useKnown({ satnum: e.satnum }, e.name);
    const live = await catalogue.live(e.satnum);
    const s = craft.source;
    if (live && 'l1' in live && s.kind === 'catalogue' && s.satnum === e.satnum) craft.source = { ...s, l1: live.l1, l2: live.l2, live: true };
  }

  async function loadDesigned() {
    try {
      const [{ Planner }, { readStore, CUSTOM_KEY }] = await Promise.all([import('../../lib/planner/planner'), import('../../lib/planner/custom')]);
      let raw: string | null = null;
      try { raw = window.localStorage.getItem(CUSTOM_KEY); } catch { raw = null; }
      const got = readStore(Planner as never, SAT, raw);
      designed = got.entries.map(e => ({ cid: e.cid, name: e.name, l1: e.l1, l2: e.l2 }));
    } catch (e) { console.error(e); designedFailed = true; }
  }

  function pickLunar(c: LunarCraft) {
    craft.source = { kind: 'lunar', key: c.key, name: c.name, sets: c.sets };
    void craft.useKnown({ lunar: c.key }, c.name);
  }

  /* ---- a probe, from JPL Horizons: its state at the hour the plan starts in, flown among the planets ------------------ */
  function pickProbe(p: Probe) {
    craft.source = { kind: 'probe', id: p.id, name: p.name, at: { hour: hourOf(clock.start), status: 'loading' } };
    craft.forgetKnown();
    view.setSky('solar');
    view.focus = 'craft';
  }
  /* asked for once for each hour the plan starts in: the first time, and again when the start moves to another hour (the question
     in flight, by probe and hour, is not asked twice) */
  let asking = '';
  $effect(() => {
    const s = craft.source, hour = hourOf(clock.start);
    if (s.kind !== 'probe') return;
    const key = s.id + '@' + hour;
    if ((s.at.hour === hour && s.at.status !== 'loading') || asking === key) return;
    const id = s.id, p = probes.list.find(x => x.id === id);
    if (!p) return;
    asking = key;
    if (s.at.hour !== hour) craft.source = { ...s, at: { hour, status: 'loading' } };
    void probes.state(p, hour).then(a => {
      if (asking === key) asking = '';
      const now = craft.source;
      if (now.kind !== 'probe' || now.id !== id || now.at.hour !== hour) return;
      const at = a.status === 'ok' ? { hour, status: 'ok' as const, r: { x: a.r[0], y: a.r[1], z: a.r[2] }, v: { x: a.v[0], y: a.v[1], z: a.v[2] } }
        : a.status === 'none' ? { hour, status: 'none' as const } : { hour, status: 'failed' as const, why: a.why };
      craft.source = { ...now, at };
    });
  });

  /* ---- an orbit of the reader's own ---------------------------------------------------------------------------------- */
  const own = $derived(craft.source.kind === 'own' ? craft.source.orbit : null);
  /** heights on a logarithmic slider: 100 km to 400,000 km about the Earth, 10 km to 60,000 km about the Moon */
  const span = (body: 'earth' | 'moon') => body === 'earth' ? { lo: 100, hi: 400000 } : { lo: 10, hi: 60000 };
  const toSlider = (h: number, body: 'earth' | 'moon') => { const s = span(body); return Math.round(1000 * Math.log(Math.max(s.lo, h) / s.lo) / Math.log(s.hi / s.lo)); };
  const fromSlider = (v: number, body: 'earth' | 'moon') => { const s = span(body); const h = s.lo * Math.pow(s.hi / s.lo, v / 1000); return h < 1000 ? Math.round(h) : h < 10000 ? Math.round(h / 10) * 10 : Math.round(h / 100) * 100; };
  function setOwn(patch: Partial<OwnOrbit>) {
    if (craft.source.kind !== 'own') return;
    let o = { ...craft.source.orbit, ...patch };
    /* dragging one apse past the other carries the other along, as KSP's do */
    if (patch.hp !== undefined && o.ha < o.hp) o = { ...o, ha: o.hp };
    if (patch.ha !== undefined && o.hp > o.ha) o = { ...o, hp: o.ha };
    if (patch.body && patch.body !== craft.source.orbit.body) {
      const s = span(patch.body);
      o = { ...o, hp: Math.min(Math.max(o.hp, s.lo), s.hi), ha: Math.min(Math.max(o.ha, s.lo), s.hi) };
      if (patch.body === 'moon' && o.hp > 5000) o = { ...o, hp: 100, ha: 100 };
    }
    craft.source = { kind: 'own', orbit: o };
  }
  const num = (e: Event) => parseFloat((e.currentTarget as HTMLInputElement).value);
  const ANGLES = ['i', 'raan', 'argp', 'nu'] as const;
  /* in Simple mode an own orbit lies in the Moon's plane (state/simple.svelte.ts): its plane is not the reader's to set there */
  const angles = $derived(simple.aligned ? (['argp', 'nu'] as const) : ANGLES);
  const angleMax = (k: (typeof ANGLES)[number]) => k === 'i' ? 180 : 360;

  /* ---- mass ----------------------------------------------------------------------------------------------------------- */
  const PRESETS = $derived([...(craft.hasKnown ? ['known' as const] : []), ...PRESET_ORDER, 'custom' as const]);
  const knownSay = $derived.by((): string[] => {
    const k = craft.known;
    if (!k) return [];
    if (k.status === 'loading') return [W.KNOWN_LOADING];
    if (k.status === 'failed') return [W.KNOWN_FAILED];
    if (k.status === 'none') return [W.knownNone(k.name)];
    const g = k.known;
    return [W.knownMass(k.satnum, g.name, g.dry, g.fuel, g.massUnsure, g.dryUnsure), W.knownEngine(g.motor, g.engine, k.kept)];
  });
  const kg = (x: number) => x < 100 ? x.toFixed(2) : Math.round(x).toLocaleString('en-US');

  const iso = (ms: number) => new Date(ms).toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
  const info = $derived(craft.info);
</script>

<section class="craft" aria-labelledby="mvcraft-h">
  <h2 id="mvcraft-h">{W.CRAFT}</h2>
  <span class="kinds"><Segmented options={KINDS} value={kind} label={W.SOURCE_LABEL} size="sm" onchange={v => pickKind(v as Kind)} /></span>
  <!-- on the smallest phones the five kinds as a list: as buttons they are wider than the panel -->
  <select class="kind" id="mvkind" aria-label={W.SOURCE_LABEL} value={kind} onchange={e => pickKind((e.currentTarget as HTMLSelectElement).value as Kind)}>
    {#each KINDS as k (k.value)}<option value={k.value}>{k.label}</option>{/each}
  </select>

  {#if kind === 'catalogue'}
    <label class="field wide"><span>{W.SEARCH_LABEL}</span>
      <input id="mvsearch" type="search" autocomplete="off" placeholder={W.SEARCH_PLACEHOLDER} bind:value={query} onfocus={() => catalogue.ensure()} />
    </label>
    {#if catalogue.failed}<p class="note bad">{W.SEARCH_FAILED}</p>
    {:else if !catalogue.list}<p class="note">{W.SEARCH_LOADING}</p>
    {:else if query.trim()}
      {#if results.length}
        <ul class="list" aria-label={W.SEARCH_LABEL}>
          {#each results as e (e.satnum)}
            <li><button type="button" class="row" aria-current={craft.source.kind === 'catalogue' && craft.source.satnum === e.satnum ? 'true' : undefined}
              onclick={() => pickSat(e)}><span>{e.name}</span><span class="mono dim">{e.satnum}</span></button></li>
          {/each}
        </ul>
      {:else}<p class="note">{W.SEARCH_NONE}</p>{/if}
    {/if}
    {#if craft.source.kind === 'catalogue'}
      <p class="picked"><b>{craft.source.name}</b> <span class="mono dim">{craft.source.satnum}</span></p>
      {#if info.start && info.epoch !== null}<p class="note" id="mvsgp4">{W.fromSgp4(iso(info.epoch), craft.source.live, craft.source.linked)}</p>
      {:else if !info.start}<p class="note bad">{W.SGP4_REFUSED}</p>{/if}
    {/if}
  {:else if kind === 'own' && own}
    <Segmented options={[{ value: 'earth', label: W.BODY_SHORT.earth }, { value: 'moon', label: W.BODY_SHORT.moon }]} value={own.body}
      label={W.OWN_BODY} size="sm" onchange={v => setOwn({ body: v as 'earth' | 'moon' })} />
    {#each ['hp', 'ha'] as const as k (k)}
      <div class="slider">
        <label for={'mv-' + k}>{W.OWN_FIELDS[k].label}</label>
        <input id={'mv-' + k + '-r'} type="range" min="0" max="1000" step="1" value={toSlider(own[k], own.body)} aria-label={W.OWN_FIELDS[k].label}
          oninput={e => setOwn({ [k]: fromSlider(num(e), own.body) })} />
        <input id={'mv-' + k} class="n" type="number" min="0" step="1" value={own[k]} onchange={e => { const v = num(e); if (Number.isFinite(v)) setOwn({ [k]: v }); }} />
        <span class="u">{W.OWN_FIELDS[k].unit}</span>
      </div>
    {/each}
    {#if simple.aligned}<p class="note" id="mvownplane">{W.ownInMoonPlane(own.i, own.raan)}</p>{/if}
    {#each angles as k (k)}
      <div class="slider">
        <label for={'mv-' + k}>{W.OWN_FIELDS[k].label}</label>
        <input id={'mv-' + k + '-r'} type="range" min="0" max={angleMax(k)} step="0.1" value={own[k]} aria-label={W.OWN_FIELDS[k].label}
          oninput={e => setOwn({ [k]: num(e) })} />
        <input id={'mv-' + k} class="n" type="number" min="0" max={angleMax(k)} step="0.1" value={own[k]} onchange={e => { const v = num(e); if (Number.isFinite(v)) setOwn({ [k]: v }); }} />
        <span class="u">{W.OWN_FIELDS[k].unit}</span>
      </div>
    {/each}
    {#if !info.start}<p class="note bad">{W.OWN_BAD}</p>{/if}
    <p class="note">{simple.aligned ? W.OWN_FLAT_NOTE : W.OWN_NOTE}</p>
  {:else if kind === 'designed'}
    {#if craft.source.kind === 'designed' && craft.source.cid === ''}
      <p class="picked" id="mvdesigned-linked"><b>{craft.source.name}</b></p>
      {#if info.start && info.epoch !== null}<p class="note">{W.DESIGNED_LINKED} (epoch {iso(info.epoch)})</p>{:else}<p class="note bad">{W.SGP4_REFUSED}</p>{/if}
    {/if}
    {#if designedFailed}<p class="note bad">{W.SEARCH_FAILED}</p>
    {:else if designed === null}<p class="note">{W.SEARCH_LOADING}</p>
    {:else if !designed.length}<p class="note">{W.DESIGNED_NONE}</p>
    {:else}
      <ul class="list">
        {#each designed as d (d.cid)}
          <li><button type="button" class="row" aria-current={craft.source.kind === 'designed' && craft.source.cid === d.cid ? 'true' : undefined}
            onclick={() => { craft.source = { kind: 'designed', cid: d.cid, name: d.name, l1: d.l1, l2: d.l2 }; craft.forgetKnown(); }}><span>{d.name}</span></button></li>
        {/each}
      </ul>
      <p class="note">{W.DESIGNED_NOTE}</p>
    {/if}
  {:else if kind === 'lunar'}
    {#if catalogue.lunarFailed}<p class="note bad">{W.LUNAR_FAILED}</p>
    {:else if !catalogue.lunar}<p class="note">{W.LUNAR_LOADING}</p>
    {:else}
      <ul class="list">
        {#each catalogue.lunar as c (c.key)}
          <li><button type="button" class="row" aria-current={craft.source.kind === 'lunar' && craft.source.key === c.key ? 'true' : undefined}
            onclick={() => pickLunar(c)}><span>{c.name}</span></button></li>
        {/each}
      </ul>
      {#if craft.source.kind === 'lunar' && info.ageHours !== null}<p class="note">{W.lunarAge(info.ageHours, info.beyond)}</p>{/if}
    {/if}
  {:else if kind === 'probe'}
    {#if probes.server === 'absent'}<p class="note" id="mvprobes-absent">{W.PROBES_ABSENT}</p>
    {:else if probes.server !== 'here'}<p class="note">{W.PROBES_ASKING}</p>
    {:else}
      <ul class="list" id="mvprobes">
        {#each probes.list as p (p.id)}
          <li><button type="button" class="row" aria-current={craft.source.kind === 'probe' && craft.source.id === p.id ? 'true' : undefined}
            onclick={() => pickProbe(p)}><span>{p.name}</span></button></li>
        {/each}
      </ul>
      {#if craft.source.kind === 'probe'}
        {@const a = craft.source.at}
        <p class="note" class:bad={a.status === 'none' || a.status === 'failed'} id="mvprobe-say" aria-live="polite">
          {a.status === 'loading' ? W.probeLoading(craft.source.name) : a.status === 'ok' ? W.probeFrom(craft.source.name, iso(a.hour))
            : a.status === 'none' ? W.probeNone(craft.source.name) : W.PROBE_FAILED[a.why]}
        </p>
      {/if}
      <p class="note">{W.PROBES_NOTE}</p>
    {/if}
  {/if}
</section>

<section class="mass" aria-labelledby="mvmass-h">
  <h3 id="mvmass-h">{W.MASS}</h3>
  <label class="field wide"><span>{W.PRESET_LABEL}</span>
    <select id="mvpreset" value={craft.preset} onchange={e => craft.setPreset((e.currentTarget as HTMLSelectElement).value as PresetId | 'known' | 'custom')}>
      {#each PRESETS as p (p)}<option value={p}>{W.PRESET_NAMES[p]}</option>{/each}
    </select>
  </label>
  {#if knownSay.length}<div class="known" id="mvknown" aria-live="polite">{#each knownSay as s, k (k)}<p class="note">{s}</p>{/each}</div>{/if}
  <div class="grid">
    <label class="field"><span>{W.MASS_FIELDS.dry.label}, {W.MASS_FIELDS.dry.unit}</span>
      <input id="mvdry" type="number" min="0.01" step="any" value={craft.mass.dry} onchange={e => { const v = num(e); if (v > 0) craft.setMass({ dry: v }); }} /></label>
    <label class="field"><span>{W.MASS_FIELDS.fuel.label}, {W.MASS_FIELDS.fuel.unit}</span>
      <input id="mvfuel" type="number" min="0" step="any" value={craft.mass.fuel} onchange={e => { const v = num(e); if (v >= 0) craft.setMass({ fuel: v }); }} /></label>
    <label class="field"><span>{W.MASS_FIELDS.isp.label}, {W.MASS_FIELDS.isp.unit}</span>
      <input id="mvisp" type="number" min="1" step="any" value={craft.mass.engine.isp} onchange={e => { const v = num(e); if (v > 0) craft.setMass({ isp: v }); }} /></label>
    <label class="field"><span>{W.MASS_FIELDS.thrust.label}, {W.MASS_FIELDS.thrust.unit}</span>
      <input id="mvthrust" type="number" min="0.001" step="any" value={craft.mass.engine.thrust} onchange={e => { const v = num(e); if (v > 0) craft.setMass({ thrust: v }); }} /></label>
  </div>
  <dl class="sums">
    <div><dt>{W.WET}</dt><dd class="mono">{kg(craft.mass.dry + craft.mass.fuel)} kg</dd></div>
    <div><dt>{W.DV_AVAILABLE}</dt><dd class="mono" id="mvdvavail">{W.dvAvailableSay(plan.available)}</dd></div>
  </dl>
  {#if craft.preset === 'electric' || craft.mass.engine.thrust < 1}<p class="note">{W.ELECTRIC_NOTE}</p>{/if}
  <p class="note">{W.MASS_NOTE}</p>
  <p class="note dim">{W.START} {iso(clock.start)}</p>
</section>

<style>
  section { display: grid; gap: var(--space-2); padding: var(--space-4); border-bottom: 1px solid var(--rule); }
  h2, h3 { margin: 0; font: 600 var(--fs-3)/1.25 var(--font-head); }
  h3 { font-size: var(--fs-2); }
  .field { display: grid; gap: 2px; min-width: 0; font-size: var(--fs-0); color: var(--muted); }
  .field input, .field select { font: inherit; font-size: var(--fs-2); color: var(--ink); background: var(--panel); border: 1px solid var(--rule); border-radius: var(--r-1); padding: 4px 6px; min-height: 32px; }
  /* the figures two by two, each box as wide as its column, so a 320 px phone's panel holds them */
  .grid .field input { width: 100%; min-width: 0; box-sizing: border-box; }
  .grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-2); }
  .kind { display: none; justify-self: start; font: inherit; font-size: var(--fs-1); color: var(--ink); background: var(--panel); border: 1px solid var(--rule); border-radius: var(--r-1); padding: 4px 6px; min-height: 32px; }
  @media (max-width: 419px) { .kinds { display: none; } .kind { display: block; } }
  .list { list-style: none; margin: 0; padding: 0; max-height: 220px; overflow: auto; border: 1px solid var(--rule); border-radius: var(--r-1); }
  .row { display: flex; justify-content: space-between; gap: var(--space-2); width: 100%; min-height: 32px; padding: 4px 8px; border: 0; background: none; color: var(--ink); font: inherit; font-size: var(--fs-1); text-align: left; cursor: pointer; }
  .row:hover { background: var(--hover); }
  .row[aria-current='true'] { background: var(--sel-bg); color: var(--sel-ink); }
  .slider { display: grid; grid-template-columns: 1fr 88px 24px; grid-template-areas: 'l l l' 'r n u'; align-items: center; gap: 2px var(--space-2); }
  .slider label { grid-area: l; font-size: var(--fs-0); color: var(--muted); }
  .slider input[type='range'] { grid-area: r; width: 100%; accent-color: var(--track); }
  .slider .n { grid-area: n; font: inherit; font-size: var(--fs-1); font-family: var(--font-mono); color: var(--ink); background: var(--panel); border: 1px solid var(--rule); border-radius: var(--r-1); padding: 2px 4px; min-height: 28px; width: 100%; }
  .slider .u { grid-area: u; font-size: var(--fs-0); color: var(--muted); }
  .sums { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-2); margin: 0; }
  dt { font-size: var(--fs-0); color: var(--muted); text-transform: uppercase; letter-spacing: .06em; font-family: var(--font-mono); }
  dd { margin: 2px 0 0; font-size: var(--fs-2); }
  .note { margin: 0; font-size: var(--fs-1); color: var(--ink2); line-height: var(--lh-body); }
  .bad { color: var(--bad); }
  .dim { color: var(--muted); }
  .mono { font-family: var(--font-mono); }
  .picked { margin: 0; font-size: var(--fs-2); }
  .known { display: grid; gap: var(--space-1); padding: var(--space-2) var(--space-3); border-left: 2px solid var(--track); }
  @media (pointer: coarse) { .row, .kind, .field input, .field select { min-height: var(--tap); } .slider .n { min-height: var(--tap); } }
</style>
