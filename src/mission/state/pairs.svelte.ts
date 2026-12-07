/* The pair of bodies whose Lagrange points the page shows, and whose frame the view can turn with (src/lib/mission/lpoints.ts): one
   of the pairs the sky the view is in holds. The one chosen if that sky holds it, else the Earth and Moon, else the Sun and Earth,
   else none (the Earth alone holds no pair). */
import { view } from './view.svelte';
import { solar } from './sky.svelte';
import { moonAt } from '../../lib/mission/ephem';
import { earthMoonSky, type Sky } from '../../lib/mission/sky';
import { pairKey, pairsIn, type Pair } from '../../lib/mission/lpoints';

/** the Earth and Moon's own sky, as the planner flies it with the Sun cleared */
const EARTH_MOON = earthMoonSky(moonAt) as unknown as Sky<string>;

class PairStore {
  /** the sky the view is in, as far as its pairs go: the Sun's once its decades are loaded, else the Earth and Moon's; none with the
   *  Moon and the Sun both cleared */
  sky = $derived<Sky<string> | null>(view.sky === 'solar' ? solar.sky : view.moon ? EARTH_MOON : null);
  list = $derived<Pair[]>(this.sky ? pairsIn(this.sky) : []);
  pair = $derived.by<Pair | null>(() => {
    const l = this.list, k = view.pair;
    return l.find(p => pairKey(p) === k) ?? l.find(p => pairKey(p) === 'earth/moon') ?? l.find(p => pairKey(p) === 'sun/earth') ?? l[0] ?? null;
  });
  /** the view turned with the pair: asked for, and a pair to turn with */
  turning = $derived(view.turning && this.pair !== null);
}

export const pairs = new PairStore();
