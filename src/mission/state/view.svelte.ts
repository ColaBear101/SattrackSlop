/* What the map view looks at, and which of its layers are drawn. */
export type Focus = 'earth' | 'moon' | 'craft';

class ViewStore {
  focus = $state<Focus>('earth');
  /** the Earth–Moon layer: the Moon's orbit, the Lagrange points (M6) */
  earthMoon = $state(true);
  /** whether WebGL could be started */
  webgl = $state(true);
}

export const view = new ViewStore();
