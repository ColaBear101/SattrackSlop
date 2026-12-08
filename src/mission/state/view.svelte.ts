/* What the map view looks at, which bodies the plan is flown among, and which of the view's layers are drawn. */
/** the Earth (and its Moon) alone, as the planner has always flown them, or the Sun's sky too (JPL's DE440, fetched when the Sun is
 *  first checked): which, from the check marks */
export type SkyChoice = 'earth-moon' | 'solar';
/** a body of the sky by its id ('earth', 'moon', 'sun', 'mars', …), or the craft */
export type Focus = string;
/** the panel's tabs (Mission.svelte): Simple mode's steps; the burns, the craft; Full mode's orbit wanted, trip, Lagrange points */
export type PanelTab = 'steps' | 'burns' | 'craft' | 'target' | 'trip' | 'lagrange';
/** how the plan is seen and edited: Full, the 3D view and every handle; Simple, a flat map in one plane, the burns in it, and steps
 *  that put them in (src/lib/mission/simple.ts). The plan is the same either way */
export type Mode = 'full' | 'simple';
/** each mode's tabs, in order: the first opens when a mode is chosen */
export const MODE_TABS: Readonly<Record<Mode, readonly PanelTab[]>> = {
  full: ['burns', 'craft', 'target', 'trip', 'lagrange'],
  simple: ['steps', 'burns', 'craft']
};

class ViewStore {
  /** the check marks: the Sun in, and with it the planets and their moons; and the bodies left out, by id (a planet, which takes
   *  its moons with it, a catalogue moon, the Moon). The Earth is always in: the craft's home */
  sun = $state(false);
  off = $state.raw<ReadonlySet<string>>(new Set());
  sky = $derived<SkyChoice>(this.sun ? 'solar' : 'earth-moon');
  /** the Moon in the plan */
  moon = $derived(!this.off.has('moon'));
  focus = $state<Focus>('earth');
  /** the Lagrange points (LagrangePanel.svelte): the pair chosen, by its key ('earth/moon'; null: the first the sky holds, pairs.pair),
   *  whether they are drawn, and whether the view turns with that pair */
  pair = $state<string | null>(null);
  lpoints = $state(false);
  turning = $state(false);
  /** whether WebGL could be started */
  webgl = $state(true);
  /** the panel's tab shown: the burns first; a link opens the tab of what it carries (state/link.svelte.ts) */
  tab = $state<PanelTab>('burns');
  /** Full or Simple; a link carries it */
  mode = $state<Mode>('full');
  simple = $derived(this.mode === 'simple');

  /** A mode chosen: Simple opens on its steps; Full keeps the tab shown where it has it, and opens on the burns where it does not. */
  setMode(m: Mode): void {
    if (m === this.mode) return;
    this.mode = m;
    if (m === 'simple' || !MODE_TABS[m].includes(this.tab)) this.tab = MODE_TABS[m][0]!;
  }

  /** The Sun's sky, or the Earth's own: the Sun's check mark. */
  setSky(s: SkyChoice): void {
    this.sun = s === 'solar';
    /* a planet's focus has no place in the Earth's own sky */
    if (s === 'earth-moon' && !['earth', 'moon', 'craft'].includes(this.focus)) this.focus = 'earth';
  }

  /** A body's check mark set or cleared. Checked, a body brings in what it goes round (a moon its planet, a planet the Sun);
   *  cleared, a planet takes its moons out with it. The Earth stays in. */
  check(id: string, on: boolean, parentOf: (id: string) => string | null): void {
    if (id === 'earth') return;
    if (id === 'sun') { this.setSky(on ? 'solar' : 'earth-moon'); return; }
    const off = new Set(this.off);
    if (on) {
      for (let b: string | null = id; b && b !== 'sun' && b !== 'earth'; b = parentOf(b)) off.delete(b);
      if (id !== 'moon') this.sun = true;
    } else {
      off.add(id);
      if (this.focus === id || parentOf(this.focus) === id) this.focus = 'earth';
    }
    this.off = off;
  }
}

export const view = new ViewStore();
