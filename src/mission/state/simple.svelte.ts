/* Simple mode's flat map (src/lib/mission/simple.ts): the plane it lies in at the plan's start, how far the orbit after the plan's
   last burn is tilted from it, and an orbit of the reader's own kept in it. With the Moon in the plan the map is the Moon's orbit
   plane, so an own orbit is turned into that plane whenever Simple mode is on: as it is chosen, as the plan's start moves (from
   2026-10-30 the Moon's plane turns 0.007° in a day, 0.074° in nine, 0.28° in thirty), as the orbit is picked or put about the
   other body. The nodes are burns in the orbit's own
   frame, so a plan keeps its shape as its orbit is turned. Another craft flies as it is, tilted to the map. */
import { view } from './view.svelte';
import { clock } from './clock.svelte';
import { craft } from './craft.svelte';
import { plan } from './plan.svelte';
import { moonAt } from '../../lib/mission/ephem';
import { afterLastNode } from '../../lib/mission/nodes';
import { alignOwn, mapPlane, tiltTo, type MapPlane } from '../../lib/mission/simple';

class SimpleStore {
  /** the plane the map lies in: the Moon's at the plan's start, or (the Moon cleared) the craft's start orbit's */
  plane = $derived.by((): MapPlane => view.moon
    ? mapPlane(clock.start, null, moonAt)
    : mapPlane(clock.start, craft.info.start?.s ?? null, null));

  /** how far the orbit after the plan's last burn is tilted from the map, radians (null: no plan flown) */
  tilt = $derived.by((): number | null => {
    const tr = plan.trajectory;
    const g = tr ? tr.segments[afterLastNode(tr)] ?? tr.segments[tr.segments.length - 1] : undefined;
    return g ? tiltTo(g.el.h, this.plane.n) : null;
  });

  /** whether an orbit of the reader's own is kept in the Moon's plane now */
  aligned = $derived(view.simple && view.moon && craft.source.kind === 'own');

  /** Keep an own orbit in the Moon's plane while Simple mode is on; started once the page is up. Its figures are written only when
   *  they differ, so a link written in Simple mode reads back unchanged. */
  watch(): () => void {
    return $effect.root(() => {
      $effect(() => {
        if (!this.aligned) return;
        const s = craft.source;
        if (s.kind !== 'own') return;
        const o = alignOwn(s.orbit, this.plane.n);
        if (o.i !== s.orbit.i || o.raan !== s.orbit.raan) craft.source = { kind: 'own', orbit: o };
      });
    });
  }
}

export const simple = new SimpleStore();
