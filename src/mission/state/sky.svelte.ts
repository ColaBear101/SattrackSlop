/* The planets as the page has them: JPL's DE440 for 2000-2100 (data/de440, baked by verification/tools/bake-de440.js), a file of
   Chebyshev records a decade, fetched from the page's own server the first time a plan needs that decade, and kept; and the sky
   about the Sun on the decades a plan needs (src/lib/mission/solar.ts). A plan flown past the decades it was given ends there
   ('ephemeris'), and is flown again once the next is here. The map view asks, among the planets, for the decades its plan and the
   instant on screen fall in (MapView); the browser suite holds what the page fetches to what the node build computes from the files. */
import indexUrl from '../../../data/de440/index.json?url';
import moonsUrl from '../../../data/moons.json?url';
import { moonAt } from '../../lib/mission/ephem';
import { solarSky } from '../../lib/mission/solar';
import type { De440Decade, De440Index } from '../../lib/mission/de440';
import type { MoonTable } from '../../lib/mission/moons';
import type { Sky } from '../../lib/mission/sky';
import type { SkyData } from '../workers/trip.worker';

/** every decade's file, by its path here, as the build emits it (ten files of about 490 KB, fetched one at a time when needed) */
const FILES = import.meta.glob('../../../data/de440/*.bin', { query: '?url', import: 'default', eager: true }) as Record<string, string>;
/** the start and the end of the ephemeris the page carries */
export const FIRST = Date.UTC(2000, 0, 1), LAST = Date.UTC(2100, 0, 1);

async function bytes(url: string): Promise<ArrayBuffer> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`);
  return r.arrayBuffer();
}

class SolarStore {
  /** what the last call found: nothing asked yet, fetching, the sky built, or a file that did not come */
  status = $state<'idle' | 'loading' | 'ready' | 'failed'>('idle');
  /** the sky the page flies plans in when the Sun's is chosen: the last built for what a plan asked (need) */
  sky = $state.raw<Sky<string> | null>(null);
  #index: Promise<De440Index> | null = null;
  #moons: Promise<MoonTable> | null = null;
  #decades = new Map<number, Promise<De440Decade>>();
  #asked = 0;
  /** the decades each sky was built on, for the trip tools' worker, which builds the same sky from them */
  #data = new WeakMap<Sky<string>, SkyData>();

  /** The sky for a plan from `from` to `to` (UTC ms): kept if the one built covers them (or all the ephemeris there is), else built
   *  again on the decades they need. Only the last asked is kept, so a horizon changed twice keeps the second. */
  need(from: number, to: number): void {
    const s = this.sky?.span, end = Math.min(to, LAST);
    if (s && from >= s.from && end <= s.to) return;
    const asked = ++this.#asked;
    this.ensure(from, to).then(sky => { if (asked === this.#asked) this.sky = sky; }, () => { /* status says so */ });
  }

  /** The sky about the Sun over every decade the span [from, to] (UTC ms) falls in, fetching those not yet here. A span past 2100
   *  gets the decades up to it, and a plan flown there ends at 2100. */
  async ensure(from: number, to: number): Promise<Sky<string>> {
    this.status = 'loading';
    try {
      const [index, table] = await Promise.all([this.#loadIndex(), this.#loadMoons()]);
      const years = index.decades.map(d => d.year).filter(y => Date.UTC(y + 10, 0, 1) > from && Date.UTC(y, 0, 1) <= to);
      if (!years.length) throw new Error('the planets’ ephemeris covers 2000 to 2100 only');
      const decades = await Promise.all(years.map(y => this.#decade(index, y)));
      this.status = 'ready';
      const sky = solarSky(index, decades, moonAt, table.moons);
      this.#data.set(sky, { key: years.join(','), index, decades, moons: table.moons });
      return sky;
    } catch (e) {
      this.status = 'failed';
      throw e;
    }
  }

  /** what a sky this store built was built on (null for any other: the Earth and its Moon's) */
  dataOf(sky: Sky<string>): SkyData | null { return this.#data.get(sky) ?? null; }

  /** the catalogue's moons (data/moons.json, 18 KB), with the index the first time */
  #loadMoons(): Promise<MoonTable> {
    if (!this.#moons) {
      const p = bytes(moonsUrl).then(b => JSON.parse(new TextDecoder().decode(b)) as MoonTable);
      p.catch(() => { if (this.#moons === p) this.#moons = null; });
      this.#moons = p;
    }
    return this.#moons;
  }

  #loadIndex(): Promise<De440Index> {
    if (!this.#index) {
      const p = bytes(indexUrl).then(b => JSON.parse(new TextDecoder().decode(b)) as De440Index);
      /* an index that did not come is asked for again next time */
      p.catch(() => { if (this.#index === p) this.#index = null; });
      this.#index = p;
    }
    return this.#index;
  }

  #decade(index: De440Index, year: number): Promise<De440Decade> {
    let p = this.#decades.get(year);
    if (!p) {
      const d = index.decades.find(x => x.year === year)!, url = FILES[`../../../data/de440/${d.file}`];
      if (!url) throw new Error(`${d.file} is not in the build`);
      p = bytes(url).then(ab => {
        if (ab.byteLength !== d.bytes) throw new Error(`${d.file}: ${ab.byteLength} bytes, not ${d.bytes}`);
        return { year, et0: d.et0, et1: d.et1, data: new Float64Array(ab), runs: d.runs };
      });
      /* a file that did not come is asked for again next time, not kept as a failure */
      p.catch(() => { if (this.#decades.get(year) === p) this.#decades.delete(year); });
      this.#decades.set(year, p);
    }
    return p;
  }
}

export const solar = new SolarStore();
