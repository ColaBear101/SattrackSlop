/* What the map view looks at, which bodies the plan is flown among, and which of the view's layers are drawn. */
/** the Earth and its Moon, as the planner has always flown them, or the Sun's sky (JPL's DE440, fetched when first chosen) */
export type SkyChoice = 'earth-moon' | 'solar';
/** a body of the sky by its id ('earth', 'moon', 'sun', 'mars', …), or the craft */
export type Focus = string;

class ViewStore {
  sky = $state<SkyChoice>('earth-moon');
  focus = $state<Focus>('earth');
  /** the Earth–Moon layer: the Moon's orbit, the Lagrange points (M6) */
  earthMoon = $state(true);
  /** whether WebGL could be started */
  webgl = $state(true);

  setSky(s: SkyChoice): void {
    this.sky = s;
    /* a planet's focus has no place in the Earth's own sky */
    if (s === 'earth-moon' && !['earth', 'moon', 'craft'].includes(this.focus)) this.focus = 'earth';
  }
}

export const view = new ViewStore();
