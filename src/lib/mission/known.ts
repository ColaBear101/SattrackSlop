/* What GCAT (J. McDowell's General Catalog of Artificial Space Objects, planet4589.org/space/gcat, CC-BY 4.0) knows of a
   spacecraft the planner can start from: its mass at launch ("at initial orbital insertion, not including mass of attached
   objects"), its dry mass, and its main engine's specific impulse and thrust, each with GCAT's flag (a "?" is an estimate,
   "hopefully good to about 20 percent").

   The satcat names an engine as its makers or the press do ("R-4D-15-375", "S400 x2", "IHI BT-4", "XPS/PPS-5000", "Leros 1C?"),
   the engine table as its own rows ("R-4D-11", "S-400-12", "BT-4", "PPS-5000", "Leros 1b"). matchEngine joins them: by the name
   itself (and each of the names given with "/", and the name without a maker's word before it), else by its family, the name
   cut back a part at a time, taken only when every engine of that name agrees within 3 %. Names are compared part by part
   (letters and digits apart), never as loose prefixes, so "LAPS-500" is not the "LAPSTAR" solid motor. Words for a kind of
   system rather than an engine ("AOCS", "LAE", "EP") are not engines and match nothing. The bake
   (verification/tools/fetch-gcat.js) runs this, and the page reads its result. */

export interface EngineRow {
  name: string;
  alt: string | null;
  family: string | null;
  /** s, and N; null where the table gives none (its thrust is in kN to two places, so a thruster under 5 N reads 0.00: none) */
  isp: number | null;
  thrust: number | null;
  ispUnsure: boolean;
  thrustUnsure: boolean;
}

/** a row of GCAT's engine table, from its text columns (Isp in s, Thrust in kN; "-" is none, a flag "?" an estimate) */
export function engineRow(f: Record<string, string>): EngineRow {
  const n = (s: string | undefined) => { const x = s === undefined || s === '' || s === '-' ? NaN : Number(s); return x > 0 ? x : null; };
  const kN = n(f.Thrust);
  const text = (s: string | undefined) => (s && s !== '-' ? s : null);
  return {
    name: f.Name ?? '', alt: text(f.Alt_Name), family: text(f.Family),
    isp: n(f.Isp), thrust: kN === null ? null : Math.round(kN * 1000 * 1000) / 1000,
    ispUnsure: f.IspFlag === '?', thrustUnsure: f.TFlag === '?'
  };
}

export type EngineMatch =
  | { found: true; row: EngineRow; how: 'name' | 'family'; as: string; count: number; unsure: boolean }
  | { found: false; count: number; unsure: boolean };

/** a name's parts: its runs of letters and of digits, upper case ("R-4D-15" is R 4 D 15, "S400" is S 400) */
const parts = (s: string): string[] => s.toUpperCase().match(/[A-Z]+|\d+/g) ?? [];
/** the name as written up to the end of its first k parts ("R-4D-15-375", 3: "R-4D") */
function upTo(s: string, k: number): string {
  const re = /[A-Za-z]+|\d+/g;
  let end = 0;
  for (let j = 0; j < k; j++) { const m = re.exec(s); if (!m) break; end = m.index + m[0].length; }
  return s.slice(0, end);
}
const GENERIC = new Set(['AOCS', 'LAE', 'EP', 'RCS', 'HALL', 'ION', 'NONE', 'UNKNOWN']);
const same = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((x, k) => x === b[k]);
const startsWith = (a: readonly string[], b: readonly string[]) => b.length <= a.length && b.every((x, k) => x === a[k]);

/** one engine standing for several: the one with the most figures (the first of those), when every one's specific impulse and
 *  thrust that is given agrees within 3 % */
function agree(rows: readonly EngineRow[]): EngineRow | null {
  if (!rows.length) return null;
  const ok = (v: (number | null)[]) => { const k = v.filter((x): x is number => x !== null); return k.every(x => Math.abs(x - k[0]!) <= 0.03 * k[0]!); };
  if (!ok(rows.map(r => r.isp)) || !ok(rows.map(r => r.thrust))) return null;
  const figures = (r: EngineRow) => (r.isp !== null ? 1 : 0) + (r.thrust !== null ? 1 : 0);
  return [...rows].sort((a, b) => figures(b) - figures(a))[0]!;
}

/** The engine table's row for the satcat's name of an engine, and how it was found; a trailing "?" (GCAT is not sure of it) and a
 *  count ("x2") are read off first. */
export function matchEngine(motor: string, rows: readonly EngineRow[]): EngineMatch {
  let m = motor.trim(), unsure = false, count = 1;
  if (m.endsWith('?')) { unsure = true; m = m.slice(0, -1).trim(); }
  const times = /\s*[x×]\s*(\d+)$/i.exec(m);
  if (times) { count = Number(times[1]); m = m.slice(0, times.index).trim(); }
  const names = m.split('/').map(s => s.trim().replace(/\?$/, '')).filter(Boolean);
  const generic = (p: readonly string[]) => !p.length || GENERIC.has(p[0]!);
  /* by its own name, or without the maker's word before it */
  for (const n of names) for (const c of [n, n.includes(' ') ? n.slice(n.indexOf(' ') + 1) : null]) {
    const p = c === null ? [] : parts(c);
    if (generic(p)) continue;
    const one = agree(rows.filter(r => same(parts(r.name), p) || (r.alt !== null && same(parts(r.alt), p))));
    if (one) return { found: true, row: one, how: 'name', as: c!, count, unsure };
  }
  /* as its family: cut back a part at a time, to two parts at least, and no further than the first name that has engines */
  for (const n of names) {
    const p = parts(n);
    if (generic(p)) continue;
    for (let k = p.length; k >= 2; k--) {
      const c = p.slice(0, k);
      const hit = rows.filter(r => startsWith(parts(r.name), c) || (r.family !== null && same(parts(r.family), c)));
      const one = agree(hit);
      if (one) return { found: true, row: one, how: 'family', as: upTo(n, k), count, unsure };
      if (hit.length) break;
    }
  }
  return { found: false, count, unsure };
}

/* ---- the baked table the page reads (data/known-craft.json) ------------------------------------------------------------------- */

/** a craft's row: [GCAT name, mass kg, its flag, dry mass kg, its flag, engine as the satcat names it, the engine table's row,
 *  how it was found, as what, how many, GCAT unsure of it (1)] */
export type KnownRow = [string, number | null, string, number | null, string, string | null, string | null, 'name' | 'family' | null, string | null, number, number];
/** an engine's row: [Isp s, thrust N, Isp an estimate (1), thrust an estimate (1)] */
export type KnownEngine = [number | null, number | null, number, number];
export interface KnownTable { lunar: Record<string, string>; craft: Record<string, KnownRow>; engines: Record<string, KnownEngine> }

export interface Known {
  /** GCAT's name for it, which may be a part (25544 is Zarya, the station's first module) */
  name: string;
  dry: number;
  /** propellant at launch: mass less dry mass; null when GCAT gives no dry mass */
  fuel: number | null;
  massUnsure: boolean;
  dryUnsure: boolean;
  /** the engine as the satcat names it, or null when it names none */
  motor: string | null;
  /** its figures, the thrust for all of them ("x2"), or null when the engine table has none */
  engine: { row: string; how: 'name' | 'family'; as: string; isp: number | null; thrust: number | null; count: number; unsure: boolean; ispUnsure: boolean; thrustUnsure: boolean } | null;
}

/** what the table knows of a catalogue number, or null */
export function knownCraft(t: KnownTable, satnum: string): Known | null {
  const r = t.craft[String(parseInt(satnum, 10))];
  if (!r) return null;
  const [name, mass, massFlag, dryMass, dryFlag, motor, eng, how, as, count, unsure] = r;
  const dry = dryMass ?? mass;
  if (dry === null || !(dry > 0)) return null;
  const e = eng !== null ? t.engines[eng] : undefined;
  return {
    name, dry, fuel: mass !== null && dryMass !== null ? Math.max(0, mass - dryMass) : null,
    massUnsure: massFlag === '?', dryUnsure: dryFlag === '?', motor,
    engine: e && how && as !== null
      ? { row: eng!, how, as, isp: e[0], thrust: e[1] === null ? null : e[1] * count, count, unsure: unsure === 1, ispUnsure: e[2] === 1, thrustUnsure: e[3] === 1 }
      : null
  };
}
