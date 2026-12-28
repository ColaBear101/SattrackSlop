/* What the AR view can be asked for by name (CHANGES-FROM-LEGACY.md, L115): the Sun, the Moon, the planets, every star that has a name or
 * a letter, the constellations, the deep-sky objects and the meteor showers. The satellites are the page's own search (catalogue/rank.ts),
 * which the caller puts beside these. Pure. */
import { constellations, deepAlso, deepSky, deepTitle, designation, showers, starTitle, type StarRow } from './names';
import { PLANETS } from './planets';

export type Kind = 'sun' | 'moon' | 'planet' | 'star' | 'constellation' | 'deep' | 'shower' | 'satellite';
/** one thing in the sky: `key` names it for good ("p:mars", "s:0", "c:Ori", "d:M31", "m:GEM", "k:25544") */
export interface Thing { key: string; kind: Kind; title: string; sub: string; /** what a search is matched against, stripped */ words: string[]; rank: number }

/** The names a reader who knows no astronomy types, for things listed under another: what is typed, stripped, and what the list then says of
 *  the thing, so that the answer explains itself. By title. */
const COMMON: Record<string, readonly [readonly string[], string]> = {
  Polaris: [['north star', 'pole star', 'northern star'], 'the North Star'],
  Sirius: [['dog star'], 'the Dog Star'],
  Venus: [['morning star', 'evening star'], 'the morning or evening star'],
  Mars: [['red planet'], 'the red planet'],
  'Ursa Major': [['big dipper', 'plough', 'plow', 'great bear', 'saptarishi'], 'the Great Bear, with the Big Dipper or Plough'],
  'Ursa Minor': [['little dipper', 'little bear'], 'the Little Bear, or Little Dipper'],
  Crux: [['southern cross'], 'the Southern Cross'],
  Cygnus: [['northern cross', 'swan'], 'the Swan, or Northern Cross'],
  Orion: [['hunter', 'orions belt'], 'the Hunter, with Orion’s Belt'],
  Scorpius: [['scorpio', 'scorpion'], 'the Scorpion'],
  Capricornus: [['capricorn', 'sea goat'], 'the Sea Goat'],
  Sagittarius: [['archer', 'teapot', 'milky way', 'galactic centre', 'galactic center'], 'the Archer, or Teapot; the Milky Way’s centre is in it'],
  Leo: [['lion'], 'the Lion'],
  Taurus: [['bull'], 'the Bull'],
  Gemini: [['twins'], 'the Twins'],
  Cancer: [[], 'the Crab'],
  Aries: [['ram'], 'the Ram'],
  Virgo: [['virgin', 'maiden'], 'the Maiden'],
  Libra: [['scales'], 'the Scales'],
  Aquarius: [['water bearer'], 'the Water Bearer'],
  Pisces: [['fishes'], 'the Fishes'],
  Aquila: [['eagle'], 'the Eagle'],
  Lyra: [['harp', 'lyre'], 'the Lyre'],
  Pleiades: [['seven sisters', 'subaru'], 'the Seven Sisters']
};

/** Greek letters as they are typed. */
const GREEK: Record<string, string> = {
  α: 'alpha', β: 'beta', γ: 'gamma', δ: 'delta', ε: 'epsilon', ζ: 'zeta', η: 'eta', θ: 'theta', ι: 'iota', κ: 'kappa', λ: 'lambda', μ: 'mu',
  ν: 'nu', ξ: 'xi', ο: 'omicron', π: 'pi', ρ: 'rho', σ: 'sigma', τ: 'tau', υ: 'upsilon', φ: 'phi', χ: 'chi', ψ: 'psi', ω: 'omega'
};
/** lowercased, its accents gone, only letters, digits and single spaces: "Boötes" is "bootes", "β Tauri" is "beta tauri" */
export const plain = (s: string): string => s.toLowerCase().replace(/[α-ω]/g, c => (GREEK[c] ?? c) + ' ').normalize('NFKD').replace(/\p{M}/gu, '').replace(/['’]/g, '')
  .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

export function things(stars: readonly StarRow[]): Thing[] {
  const out: Thing[] = [
    { key: 'sun', kind: 'sun', title: 'Sun', sub: 'star', words: ['sun'], rank: 0 },
    { key: 'moon', kind: 'moon', title: 'Moon', sub: 'the Earth’s moon', words: ['moon'], rank: 0 }
  ];
  for (const p of PLANETS) out.push({ key: 'p:' + p.id, kind: 'planet', title: p.name, sub: 'planet', words: [plain(p.name)], rank: 1 });
  for (const c of constellations.values()) out.push({ key: 'c:' + c.abb, kind: 'constellation', title: c.name, sub: 'constellation', words: [plain(c.name), plain(c.genitive)], rank: 3 });
  for (const d of deepSky) {
    const also = deepAlso(d);
    out.push({ key: 'd:' + d.id, kind: 'deep', title: deepTitle(d), sub: d.type + (also ? ' · ' + also : ''),
      words: [d.name, d.id, d.ngc, d.id.replace(/^M(?=\d)/, 'Messier ')].filter(Boolean).map(plain), rank: 4 });
  }
  for (const s of showers) out.push({ key: 'm:' + s.code, kind: 'shower', title: s.name, sub: 'meteor shower', words: [plain(s.name), 'meteors ' + plain(s.name)], rank: 5 });
  for (const s of stars) {
    const d = designation(s);
    if (!s.name && !d) continue;
    out.push({ key: 's:' + s.i, kind: 'star', title: starTitle(s), sub: s.name && d ? 'star · ' + d : 'star',
      words: [s.name, d, d && s.bayer ? s.bayer + ' ' + s.con : '', s.flam ? s.flam + ' ' + (constellations.get(s.con)?.genitive ?? '') : ''].filter(Boolean).map(plain), rank: 2 + s.mag / 10 });
  }
  for (const t of out) {
    const c = COMMON[t.title];
    if (c && t.kind !== 'shower') { t.words.push(...c[0]); t.sub += ' · ' + c[1]; }
  }
  return out;
}

/** how a name answers a query: 0 the whole of it, 1 it starts with it, 2 a word of it does, 3 it is somewhere in it, 9 not at all */
export type Match = { t: Thing; k: number };
/** The things a query finds: those whose name starts with it, then those with a word that does, then those that hold it; the brighter and
 *  the better known first in each. Letters and digits run together are found apart too ("m31", "ngc224"). */
export const search = (all: readonly Thing[], query: string, max = 30): Thing[] => matches(all, query, max).map(g => g.t);
export function matches(all: readonly Thing[], query: string, max = 30): Match[] {
  const q = plain(query), tight = q.replace(/ /g, '');
  if (!q) return [];
  const got: Match[] = [];
  for (const t of all) {
    let k = 9;
    for (const w of t.words) {
      const s = w.replace(/ /g, '');
      k = Math.min(k, w === q || s === tight ? 0 : w.startsWith(q) || s.startsWith(tight) && /\d/.test(tight) ? 1 : (' ' + w).includes(' ' + q) ? 2 : q.length > 2 && w.includes(q) ? 3 : 9);
    }
    if (k < 9) got.push({ t, k });
  }
  return got.sort((a, b) => a.k - b.k || a.t.rank - b.t.rank).slice(0, max);
}
