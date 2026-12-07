import { describe, expect, it } from 'vitest';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { engineRow, knownCraft, matchEngine, type EngineRow, type KnownTable } from '../../src/lib/mission/known';
import * as W from '../../src/lib/text/mission/words';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
/* written by verification/tools/fetch-gcat.js when it baked the table: both sources, the result, the counts */
const record = JSON.parse(fs.readFileSync(path.join(ROOT, 'verification', 'fixtures', 'gcat.json'), 'utf8'));
const tableText = fs.readFileSync(path.join(ROOT, 'data', 'known-craft.json'));
const table = JSON.parse(tableText.toString('utf8')) as KnownTable;

/** rows as GCAT's engine table writes them (Isp in s, Thrust in kN to two places, "-" none, "?" an estimate) */
const row = (Name: string, Isp: string, Thrust: string, extra: Record<string, string> = {}) =>
  engineRow({ Name, Alt_Name: '-', Family: '-', Isp, IspFlag: '', Thrust, TFlag: '', ...extra });
const ROWS: EngineRow[] = [
  row('R-4D-11', '315.5', '0.49', { Family: 'R-4D' }),
  row('S-400-12', '318.0', '0.44'), row('S-400-15', '321.0', '0.44'),
  row('BT-4', '329.6', '0.50', { Family: 'DMT' }),
  row('Leros 1', '314.0', '0.50'), row('Leros 1b', '318.0', '0.67'),
  row('ISRO-LAM', '-', '0.44', { Family: 'ISRO-LAM' }),
  row('PPS-5000', '2000.0', '0.00'),
  row('LAPSTAR', '-', '13.70'),
  row('MR-104', '239.0', '0.44', { Family: 'MR-104' }), row('MR-104H', '-', '0.89', { Family: 'MR-104' }),
  row('Star 48B', '292.1', '68.70', { Alt_Name: 'TE-M-711-18', TFlag: '?' })
];
const found = (motor: string) => { const m = matchEngine(motor, ROWS); return m.found ? [m.row.name, m.how, m.count, m.unsure] : ['none', m.count, m.unsure]; };
const as = (motor: string) => { const m = matchEngine(motor, ROWS); return m.found ? m.as : null; };

describe('GCAT\'s engine table, read', () => {
  it('in seconds and newtons: its kN to newtons, a thrust that reads 0.00 is none, "-" is none, "?" an estimate', () => {
    expect(row('R-4D-11', '315.5', '0.49')).toMatchObject({ isp: 315.5, thrust: 490 });
    expect(row('Star 48B', '292.1', '68.70', { TFlag: '?' })).toMatchObject({ thrust: 68700, thrustUnsure: true, ispUnsure: false });
    expect(row('PPS-5000', '2000.0', '0.00')).toMatchObject({ isp: 2000, thrust: null });
    expect(row('ISRO-LAM', '-', '0.44')).toMatchObject({ isp: null, thrust: 440 });
    expect(row('X', '300', '1', { Alt_Name: '-', Family: 'X-1' })).toMatchObject({ alt: null, family: 'X-1' });
  });
});

describe('the satcat\'s engine, found in the table', () => {
  it('by its own name, part by part: spaces, hyphens and case do not count, the other name does', () => {
    expect(found('BT-4')).toEqual(['BT-4', 'name', 1, false]);
    expect(found('ISRO LAM')).toEqual(['ISRO-LAM', 'name', 1, false]);
    expect(found('TE-M-711-18')).toEqual(['Star 48B', 'name', 1, false]);
    expect(found('leros 1B')).toEqual(['Leros 1b', 'name', 1, false]);
  });
  it('without its maker\'s word, among names given with "/", with a count, and unsure when GCAT says "?"', () => {
    expect(found('IHI BT-4')).toEqual(['BT-4', 'name', 1, false]);
    expect(found('XPS/PPS-5000')).toEqual(['PPS-5000', 'name', 1, false]);
    expect(found('BT-4/AJ-EP?')).toEqual(['BT-4', 'name', 1, true]);
    expect(found('S-400-12 x2')).toEqual(['S-400-12', 'name', 2, false]);
    expect(found('BT-4?')).toEqual(['BT-4', 'name', 1, true]);
  });
  it('as its family, cut back a part at a time, only where every engine of that name agrees within 3 %', () => {
    expect(found('R-4D-15-375')).toEqual(['R-4D-11', 'family', 1, false]);       // R 4 D 15 375, R 4 D 15, then R 4 D: the R-4D family
    expect(found('R-4D')).toEqual(['R-4D-11', 'family', 1, false]);
    expect(found('S400 x2')).toEqual(['S-400-12', 'family', 2, false]);           // S-400-12 and -15 agree: 318 and 321 s, 440 N
    expect(found('Leros 1C')).toEqual(['none', 1, false]);                       // Leros 1 and 1b do not: 500 and 670 N
    expect(found('MR-104')).toEqual(['MR-104', 'name', 1, false]);               // by name before any family (MR-104H is 890 N)
    /* and the family is said as the satcat writes it */
    expect([as('R-4D-15-375'), as('S400 x2'), as('IHI BT-4'), as('R-4D-11')]).toEqual(['R-4D', 'S400', 'BT-4', 'R-4D-11']);
  });
  it('never as a loose prefix, nor for a word that names a kind of system rather than an engine', () => {
    expect(found('LAPS-500?')).toEqual(['none', 1, true]);                       // not LAPSTAR, a solid motor
    for (const m of ['AOCS', 'LAE', 'EP', 'AOCS 20N', 'DFH-4 LAE', 'AOCS?']) expect(found(m)[0], m).toBe('none');
    expect(found('S4')).toEqual(['none', 1, false]);                              // S 4 is not S 400
  });
});

describe('what the table knows of a craft', () => {
  const t: KnownTable = {
    lunar: { lro: '35315' },
    craft: {
      '35315': ['Lunar Reconnaissance Orbiter', 1916, '', 1018, '', 'AOCS', null, null, null, 1, 0],
      '1': ['Sat A', 2200, '', 1400, '?', 'R-4D-15', 'R-4D-11', 'family', 'R 4 D', 1, 0],
      '2': ['Sat B', 3000, '?', null, '', 'S400 x2', 'S-400-12', 'family', 'S 400', 2, 1],
      '3': ['Sat C', 4, '', 4, '', null, null, null, null, 1, 0],
      '4': ['Sat D', 500, '', 400, '', 'PPS-5000', 'PPS-5000', 'name', 'PPS-5000', 1, 0]
    },
    engines: { 'R-4D-11': [315.5, 490, 0, 0], 'S-400-12': [318, 440, 0, 1], 'PPS-5000': [2000, null, 0, 0] }
  };
  it('dry is its dry mass, propellant at launch its mass less that, each with GCAT\'s flag', () => {
    expect(knownCraft(t, '35315')).toMatchObject({ name: 'Lunar Reconnaissance Orbiter', dry: 1018, fuel: 898, massUnsure: false, dryUnsure: false, motor: 'AOCS', engine: null });
    expect(knownCraft(t, '1')).toMatchObject({ dry: 1400, fuel: 800, dryUnsure: true });
    expect(knownCraft(t, '3')).toMatchObject({ dry: 4, fuel: 0, motor: null, engine: null });
    expect(knownCraft(t, '0001')?.name).toBe('Sat A');                           // the catalogue's zero-padded number
    expect(knownCraft(t, '99')).toBeNull();
  });
  it('with no dry mass, the mass stands as dry and the propellant is not known', () => {
    expect(knownCraft(t, '2')).toMatchObject({ dry: 3000, fuel: null, massUnsure: true });
  });
  it('its engine\'s figures, the thrust for all of a count, and what of them is missing or unsure', () => {
    expect(knownCraft(t, '1')!.engine).toMatchObject({ row: 'R-4D-11', how: 'family', isp: 315.5, thrust: 490, count: 1 });
    expect(knownCraft(t, '2')!.engine).toMatchObject({ isp: 318, thrust: 880, count: 2, unsure: true, thrustUnsure: true });
    expect(knownCraft(t, '4')!.engine).toMatchObject({ isp: 2000, thrust: null });
  });
});

describe('the table the planner ships (data/known-craft.json)', () => {
  it('is the file the bake wrote: its size and SHA-256 are its record\'s', () => {
    expect(record.output.file).toBe('data/known-craft.json');
    expect(tableText.length).toBe(record.output.bytes);
    expect(crypto.createHash('sha256').update(tableText).digest('hex')).toBe(record.output.sha256);
  });
  it('came from GCAT\'s satcat and engine table, which the record names with their sizes and SHA-256', () => {
    expect(record.sources.map((s: { url: string }) => s.url)).toEqual([
      'https://planet4589.org/space/gcat/tsv/cat/satcat.tsv', 'https://planet4589.org/space/gcat/tsv/tables/engines.tsv'
    ]);
    for (const s of record.sources) {
      expect(s.sha256).toMatch(/^[0-9a-f]{64}$/);
      expect(s.bytes).toBeGreaterThan(100_000);
      expect(s.updated[0]).toMatch(/^Updated \d{4} \w{3} \d{1,2}/);                 // GCAT's own stamp on the file
    }
    expect(record.licence).toBe('CC-BY 4.0');
  });
  it('holds what the record counts: every engine it names is in it, and the lunar orbiters are in it', () => {
    const rows = Object.values(table.craft);
    expect(rows.length).toBe(record.counts.kept);
    expect(rows.filter(r => r[7] === 'name').length).toBe(record.counts.engineByName);
    expect(rows.filter(r => r[7] === 'family').length).toBe(record.counts.engineByFamily);
    for (const r of rows) if (r[6] !== null) expect(table.engines[r[6]], r[0]).toBeDefined();
    for (const [key, n] of Object.entries(table.lunar)) expect(table.craft[n], key).toBeDefined();
    expect(knownCraft(table, table.lunar.lro!)!.name).toBe('Lunar Reconnaissance Orbiter');
  });
  it('is credited on the page as GCAT asks', () => {
    expect(record.credit).toBe('GCAT (J. McDowell, planet4589.org/space/gcat)');
    expect(W.GCAT_CREDIT).toContain(record.credit);
    expect(W.GCAT_CREDIT).toContain('CC-BY 4.0');
  });
});
