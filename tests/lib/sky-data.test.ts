import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { CONSTELLATIONS, DEEP_SKY, MILKY_WAY, ROMAN, SHOWERS, STAR_NAMES } from '../../src/lib/sky/atlas-data';
import { vecOf } from '../../src/lib/sky/frame';
import { constellationAt, showerAt, showerPeak, showers } from '../../src/lib/sky/names';
import { STAR_DATA } from '../../src/scene/sky-data';

/* The sky atlas's tables (L115), which scripts/bake/bake-sky-atlas.py writes, held to facts that do not come from the bake: the places of
   famous stars and objects (J2000), the counts of the catalogues, and the calendar. A name on the wrong row would be shown over the
   wrong star, and nothing else in the page would notice. */
const RAD = Math.PI / 180;
const sep = (a: number, b: number, c: number, d: number): number => {
  const h = Math.sin((d - b) * RAD / 2) ** 2 + Math.cos(b * RAD) * Math.cos(d * RAD) * Math.sin((c - a) * RAD / 2) ** 2;
  return 2 * Math.asin(Math.min(1, Math.sqrt(h))) / RAD;
};
const n = STAR_DATA.split(',').map(Number);
const stars = STAR_NAMES.split('|').map((r, i) => {
  const [name, bayer, flam, con, ly, sp] = r.split(',') as [string, string, string, string, string, string];
  return { i, ra: n[i * 4]! / 100, dec: n[i * 4 + 1]! / 100, v: n[i * 4 + 2]! / 10, name, bayer, flam, con, ly, sp, fields: r.split(',').length };
});
const cons = CONSTELLATIONS.split('|').map(r => r.split(','));
const abbr = new Set(cons.map(c => c[0]!));
const deep = DEEP_SKY.split('|').map(r => r.split(','));

/* name, right ascension, declination, V, letter, constellation */
const FAMOUS: [string, number, number, number, string, string][] = [
  ['Sirius', 101.287, -16.716, -1.46, 'α', 'CMa'], ['Canopus', 95.988, -52.696, -0.74, 'α', 'Car'], ['Arcturus', 213.915, 19.182, -0.05, 'α', 'Boo'],
  ['Rigil Kentaurus', 219.902, -60.834, -0.01, 'α¹', 'Cen'], ['Toliman', 219.896, -60.838, 1.33, 'α²', 'Cen'], ['Vega', 279.235, 38.784, 0.03, 'α', 'Lyr'],
  ['Capella', 79.172, 45.998, 0.08, 'α', 'Aur'], ['Rigel', 78.634, -8.202, 0.13, 'β', 'Ori'], ['Procyon', 114.826, 5.225, 0.34, 'α', 'CMi'],
  ['Betelgeuse', 88.793, 7.407, 0.5, 'α', 'Ori'], ['Achernar', 24.429, -57.237, 0.46, 'α', 'Eri'], ['Hadar', 210.956, -60.373, 0.61, 'β', 'Cen'],
  ['Acrux', 186.65, -63.099, 0.77, 'α¹', 'Cru'], ['Altair', 297.696, 8.868, 0.76, 'α', 'Aql'], ['Aldebaran', 68.98, 16.509, 0.86, 'α', 'Tau'],
  ['Spica', 201.298, -11.161, 0.97, 'α', 'Vir'], ['Antares', 247.352, -26.432, 1.0, 'α', 'Sco'], ['Pollux', 116.329, 28.026, 1.14, 'β', 'Gem'],
  ['Fomalhaut', 344.413, -29.622, 1.16, 'α', 'PsA'], ['Mimosa', 191.93, -59.689, 1.25, 'β', 'Cru'], ['Deneb', 310.358, 45.28, 1.25, 'α', 'Cyg'],
  ['Regulus', 152.093, 11.967, 1.39, 'α', 'Leo'], ['Castor', 113.65, 31.888, 1.58, 'α', 'Gem'], ['Gacrux', 187.791, -57.113, 1.63, 'γ', 'Cru'],
  ['Shaula', 263.402, -37.104, 1.62, 'λ', 'Sco'], ['Dubhe', 165.932, 61.751, 1.79, 'α', 'UMa'], ['Polaris', 37.955, 89.264, 1.98, 'α', 'UMi'],
  ['Alpheratz', 2.097, 29.09, 2.06, 'α', 'And'], ['Kochab', 222.676, 74.156, 2.08, 'β', 'UMi'], ['Algol', 47.042, 40.956, 2.12, 'β', 'Per'],
  ['Mizar', 200.981, 54.925, 2.23, 'ζ', 'UMa'], ['Alcor', 201.306, 54.988, 3.99, '', 'UMa'], ['Izar', 221.247, 27.074, 2.35, 'ε', 'Boo'],
  ['Alcyone', 56.871, 24.105, 2.87, 'η', 'Tau'], ['Albireo', 292.68, 27.96, 3.05, 'β¹', 'Cyg'], ['Thuban', 211.097, 64.376, 3.67, 'α', 'Dra'],
  ['Mesarthim', 28.383, 19.294, 3.88, 'γ', 'Ari'], ['Alula Australis', 169.546, 31.529, 4.33, 'ξ', 'UMa']
];

describe('the names of the stars', () => {
  it('are one entry a star of the page\'s own table, six fields each', () => {
    expect(n.length % 4).toBe(0);
    expect(stars.length).toBe(n.length / 4);
    expect(stars.filter(s => s.fields !== 6)).toEqual([]);
    expect(stars.filter(s => !abbr.has(s.con))).toEqual([]);
    expect(stars.filter(s => !/^(|\d{1,3})$/.test(s.flam) || !/^(|[α-ωA-Za-z][¹²³⁴⁵⁶⁷⁸⁹]?)$/.test(s.bayer))).toEqual([]);
    expect(stars.filter(s => !/^(|\d{1,2}\.\d|\d{3,5})$/.test(s.ly) || !/^(|W[CN]\d|[OBAFGKMCS]\d?)$/.test(s.sp))).toEqual([]);
  });

  it('sit on the star that is there: the star nearest each famous place, of its brightness, has its name and its letter', () => {
    expect(FAMOUS.length).toBeGreaterThanOrEqual(25);
    for (const [name, ra, dec, v, bayer, con] of FAMOUS) {
      /* the two stars of a close double are in one place, so the brightness (within 0.3) decides between them */
      const at = stars.filter(s => sep(s.ra, s.dec, ra, dec) < 0.03 && Math.abs(s.v - v) < 0.3);
      expect(at.map(s => s.name), name).toEqual([name]);
      /* Mesarthim's row is gamma1 or gamma2 by the catalogue: the letter is what is held, with or without its digit */
      expect(name === 'Mesarthim' ? at[0]!.bayer[0] : at[0]!.bayer, name).toBe(bayer);
      expect(at[0]!.con, name).toBe(con);
    }
  });

  it('are never given twice, not even to the second star of a double in the same place', () => {
    const names = stars.filter(s => s.name).map(s => s.name);
    expect(names.length).toBeGreaterThan(400);
    expect(new Set(names).size).toBe(names.length);
    for (const [ra, dec, v] of [[79.17, 46, 1], [113.65, 31.89, 2.9], [200.98, 54.92, 4]] as const) {     // Capella B, Castor B, Mizar B
      const s = stars.filter(q => sep(q.ra, q.dec, ra, dec) < 0.02 && Math.abs(q.v - v) < 0.15);
      expect(s.length).toBe(1); expect(s[0]!.name).toBe('');
    }
  });

  it('come with distances and classes that are known by heart', () => {
    const of = (name: string) => stars.find(s => s.name === name)!;
    for (const [name, ly] of [['Rigil Kentaurus', 4.3], ['Sirius', 8.6], ['Procyon', 11.5], ['Altair', 16.7], ['Vega', 25], ['Fomalhaut', 25.1], ['Pollux', 33.8], ['Arcturus', 36.7], ['Capella', 42.9], ['Regulus', 79.3]] as const)
      expect(Math.abs(+of(name).ly - ly), name).toBeLessThan(ly * 0.01 + 0.06);
    for (const [name, sp] of [['Sirius', 'A'], ['Rigel', 'B8'], ['Betelgeuse', 'M'], ['Capella', 'K0'], ['Rigil Kentaurus', 'G2'], ['Toliman', 'K1'], ['Almach', 'K3'], ['Dubhe', 'K0'], ['Izar', 'K0'], ['Procyon', 'F5']] as const)
      expect(of(name).sp.startsWith(sp), name + ' ' + of(name).sp).toBe(true);
  });
});

describe('the constellations', () => {
  it('are the 88, each with its name and its genitive', () => {
    expect(cons.length).toBe(88); expect(abbr.size).toBe(88);
    for (const c of cons) { expect(c.length).toBe(3); expect(c[0]).toMatch(/^[A-Z][A-Za-z]{2}$/); }
    const of = (a: string) => cons.find(c => c[0] === a)!.slice(1);
    expect(of('And')).toEqual(['Andromeda', 'Andromedae']); expect(of('CMa')).toEqual(['Canis Major', 'Canis Majoris']);
    expect(of('PsA')).toEqual(['Piscis Austrinus', 'Piscis Austrini']); expect(of('Cnc')).toEqual(['Cancer', 'Cancri']);
  });

  it('have Roman\'s 357 borders in the file\'s order, north to south, and every star is on its own side of them', () => {
    const rows = ROMAN.split('|').map(r => r.split(' '));
    expect(rows.length).toBe(357);
    expect(new Set(rows.map(r => r[3])).size).toBe(88);
    expect(rows[0]).toEqual(['0', '24', '88', 'UMi']); expect(rows[356]).toEqual(['0', '24', '-90', 'Oct']);
    for (let i = 0; i < rows.length; i++) {
      const [lo, hi, dec] = rows[i]!.slice(0, 3).map(Number) as [number, number, number];
      expect(lo).toBeLessThan(hi); expect(lo).toBeGreaterThanOrEqual(0); expect(hi).toBeLessThanOrEqual(24);
      if (i) expect(dec).toBeLessThanOrEqual(+rows[i - 1]![2]!);
    }
    /* places that are in no doubt, read through the page's own reader */
    for (const [ra, dec, con] of [[266.417, -29.008, 'Sgr'], [0, 90, 'UMi'], [0, -90, 'Oct'], [10.68, 41.27, 'And'], [83.82, -5.39, 'Ori'], [80.89, -69.76, 'Dor'], [192.86, 27.13, 'Com'], [12.86, -27.13, 'Scl'], [229.64, 2.08, 'Ser'], [274.7, -13.8, 'Ser']] as const)
      expect(constellationAt(vecOf(ra, dec)), con + ' at ' + ra).toBe(con);
    /* rho Aquilae stands on the border and has moved over it into Delphinus by its own motion; it keeps its letter in Aquila */
    expect(stars.filter(s => constellationAt(vecOf(s.ra, s.dec)) !== s.con).map(s => s.bayer + ' ' + s.con)).toEqual(['ρ Aql']);
  });
});

describe('the deep-sky objects', () => {
  const TYPES = ['galaxy', 'globular cluster', 'open cluster', 'nebula', 'planetary nebula', 'supernova remnant', 'cluster with nebula', 'star cloud', 'asterism', 'double star'];
  const of = (id: string) => deep.find(d => d[0] === id)!;

  it('are Messier\'s 110, each once, and about seventy more, with sound fields', () => {
    const m = deep.map(d => d[0]!).filter(i => /^M\d+$/.test(i)).map(i => +i.slice(1)).sort((a, b) => a - b);
    expect(m).toEqual(Array.from({ length: 110 }, (_, i) => i + 1));
    expect(deep.length).toBeGreaterThanOrEqual(160);
    expect(new Set(deep.map(d => d[0])).size).toBe(deep.length);
    for (const d of deep) {
      expect(d.length, d[0]).toBe(10);
      /* the way it lies: a galaxy longer than it is wide, and nothing else */
      if (d[9]) { expect(d[3], d[0]).toBe('galaxy'); expect(+d[9]!).toBeGreaterThanOrEqual(0); expect(+d[9]!).toBeLessThanOrEqual(180); expect(+d[8]!).toBeGreaterThan(0); }
      expect(TYPES, d[0]).toContain(d[3]);
      expect(d[4], d[0]).toMatch(/^\d+\.\d{3}$/); expect(+d[4]!).toBeLessThan(360);
      expect(d[5], d[0]).toMatch(/^-?\d+\.\d{3}$/); expect(Math.abs(+d[5]!)).toBeLessThanOrEqual(90);
      expect(d[6], d[0]).toMatch(/^(|\d+\.\d)$/);
      expect(+d[7]!, d[0]).toBeGreaterThan(0); if (d[8]) expect(+d[8], d[0]).toBeLessThan(+d[7]!);
      if (d[1]) { expect(d[0]).toMatch(/^M\d/); expect(d[1]).toMatch(/^(NGC|IC) \d+$/); }
    }
  });

  it('are where they are', () => {
    for (const [id, ngc, ra, dec, tol] of [
      ['M31', 'NGC 224', 10.685, 41.269, 0.02], ['M42', 'NGC 1976', 83.822, -5.391, 0.05], ['M13', 'NGC 6205', 250.423, 36.461, 0.02], ['M45', '', 56.75, 24.12, 0.2],
      ['M57', 'NGC 6720', 283.396, 33.029, 0.02], ['M51', 'NGC 5194', 202.47, 47.195, 0.02], ['M104', 'NGC 4594', 189.998, -11.623, 0.02], ['M4', 'NGC 6121', 245.897, -26.526, 0.02],
      ['M44', 'NGC 2632', 130.05, 19.67, 0.1], ['M102', 'NGC 5866', 226.623, 55.763, 0.02], ['M1', 'NGC 1952', 83.633, 22.015, 0.02], ['M22', 'NGC 6656', 279.1, -23.905, 0.02],
      ['NGC 5139', '', 201.697, -47.48, 0.02], ['NGC 104', '', 6.024, -72.081, 0.02], ['NGC 5128', '', 201.365, -43.019, 0.02], ['LMC', '', 80.894, -69.756, 0.1],
      ['NGC 869', '', 34.75, 57.13, 0.1], ['NGC 3372', '', 161.265, -59.866, 0.1], ['Mel 25', '', 66.75, 15.87, 0.2], ['NGC 253', '', 11.888, -25.288, 0.02]] as const) {
      const d = of(id);
      expect(d[1], id).toBe(ngc);
      expect(sep(+d[4]!, +d[5]!, ra, dec), id).toBeLessThan(tol);
    }
  });

  it('have the magnitudes the eye has, where the catalogues it came from do not', () => {
    for (const [id, v] of [['M31', 3.4], ['M13', 5.8], ['M22', 5.1], ['M10', 6.6], ['M14', 7.6], ['M19', 6.8], ['NGC 5139', 3.7], ['NGC 104', 4], ['NGC 6752', 5.4], ['NGC 6397', 5.7], ['M27', 7.4], ['M97', 9.9], ['M104', 8]] as const)
      expect(Math.abs(+of(id)[6]! - v), id).toBeLessThan(0.11);
    expect(+of('NGC 253')[6]!).toBeLessThan(8.1);                 // OpenNGC says 11.1
    expect(+of('M7')[7]!).toBeGreaterThan(60);                    // and 22 arcminutes for a cluster of 80
    expect(of('M101')[2]).toBe('Pinwheel Galaxy'); expect(of('M8')[2]).toBe('Lagoon Nebula');
  });
});

describe('the Milky Way', () => {
  const { w, h, data } = MILKY_WAY;
  const at = (ra: number, dec: number): number => {
    const c = data.charCodeAt(Math.floor((90 - dec) / 180 * h) * w + Math.floor(ra / 360 * w));
    return (c === 126 ? 92 : c === 125 ? 39 : c) - 35;
  };
  it('is 240 by 120 cells of level 0 to 63, with nothing a quoted string would have to escape', () => {
    expect([w, h, data.length]).toEqual([240, 120, 28800]);
    let min = 99, max = -1;
    for (let i = 0; i < data.length; i++) {
      const c = data.charCodeAt(i); expect(c === 39 || c === 92).toBe(false);
      const l = (c === 126 ? 92 : c === 125 ? 39 : c) - 35; min = Math.min(min, l); max = Math.max(max, l);
    }
    expect([min, max]).toEqual([0, 63]);
  });
  it('is bright to the galactic centre, in Cygnus and in Carina, brightest in the Sagittarius star cloud, faint in winter and nothing at the poles', () => {
    expect(at(266.4, -29.0)).toBeGreaterThanOrEqual(25);
    expect(at(305, 40)).toBeGreaterThanOrEqual(18);
    expect(at(160, -59)).toBeGreaterThanOrEqual(30);
    expect(at(270.9, -28.5)).toBeGreaterThanOrEqual(58);
    expect(at(86.4, 28.9)).toBeGreaterThanOrEqual(8); expect(at(86.4, 28.9)).toBeLessThan(at(305, 40));
    expect(at(192.9, 27.1)).toBeLessThanOrEqual(1); expect(at(12.9, -27.1)).toBeLessThanOrEqual(1);
  });
  it('has the dark rift in Aquila, lower than the band on either side of it', () => {
    /* at galactic longitude 40: 2 degrees north of the plane, and 4 south and 6 north of it */
    expect(at(284.3, 7.2)).toBeLessThan(Math.min(at(289.66, 4.44), at(280.7, 9.01)) - 5);
  });
  it('has no star left in it: Arcturus and Spica, far from the band, do not show', () => {
    expect(at(213.9, 19.2)).toBeLessThanOrEqual(1); expect(at(201.3, -11.2)).toBeLessThanOrEqual(2);
  });
});

describe('the meteor showers', () => {
  /* the Sun's longitude from J2000's equinox, by the usual low-precision series: a hundredth of a degree */
  const sun = (ms: number): number => {
    const T = (ms / 86400000 + 2440587.5 - 2451545) / 36525, M = (357.52911 + 35999.05029 * T) * RAD;
    return (((280.46646 + 36000.76983 * T + 1.914602 * Math.sin(M) + 0.019993 * Math.sin(2 * M) - 1.396971 * T) % 360) + 360) % 360;
  };
  /* the day of the greatest rate in 2027, as the International Meteor Organization's calendar prints it */
  const PEAK: Record<string, [number, number]> = {
    QUA: [1, 4], LYR: [4, 23], ETA: [5, 6], SDA: [7, 31], CAP: [7, 31], PER: [8, 13], DRA: [10, 9], ORI: [10, 22], STA: [11, 6], LEO: [11, 18], GEM: [12, 14], URS: [12, 23] };
  const rows = SHOWERS.split('|').map(r => r.split(','));

  it('are twelve, each with its peak on a day inside its own span', () => {
    expect(rows.map(r => r[0])).toEqual(Object.keys(PEAK));
    for (const r of rows) {
      expect(r.length, r[0]).toBe(11);
      const [code, , from, to, lon] = r as [string, string, string, string, string];
      expect(from).toMatch(/^\d{4}$/); expect(to).toMatch(/^\d{4}$/);
      let best = 400, when = 0;
      for (let t = Date.UTC(2027, 0, 1); t < Date.UTC(2028, 0, 1); t += 3600000) {
        const off = Math.abs((sun(t) - +lon + 540) % 360 - 180);
        if (off < best) { best = off; when = t; }
      }
      const d = new Date(when), k = (d.getUTCMonth() + 1) * 100 + d.getUTCDate();
      expect(+from <= +to ? k >= +from && k <= +to : k >= +from || k <= +to, code + ' peaks on ' + k).toBe(true);
      expect(Math.abs(when - Date.UTC(2027, PEAK[code]![0] - 1, PEAK[code]![1], 12)), code + ' peaks on ' + k).toBeLessThan(86400000);
    }
  });
  it('have their radiants in the constellation they are named after, or beside it', () => {
    const IN: Record<string, string[]> = { QUA: ['Boo'], LYR: ['Lyr', 'Her'], ETA: ['Aqr'], SDA: ['Aqr'], CAP: ['Cap'], PER: ['Per', 'Cas'], DRA: ['Dra'], ORI: ['Ori', 'Gem'], STA: ['Tau'], LEO: ['Leo'], GEM: ['Gem'], URS: ['UMi'] };
    for (const r of rows) {
      expect(IN[r[0]!], r[0]).toContain(constellationAt(vecOf(+r[5]!, +r[6]!)));
      expect(+r[7]!).toBeGreaterThan(0); expect(+r[8]!).toBeGreaterThan(10); expect(+r[8]!).toBeLessThan(72.8);
    }
  });
  it('have radiants that move east with the Earth, and stand at the calendar\'s place at the peak', () => {
    for (const s of showers) {
      const peak = showerPeak(s, Date.UTC(2027, Math.floor(s.from / 100) - 1, s.from % 100) + 86400000), at = showerAt(s, peak);
      const ang = (a: readonly number[], b: readonly number[]) => Math.acos(Math.min(1, a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!)) / RAD;
      expect(ang(at, vecOf(s.ra, s.dec)), s.code).toBeLessThan(0.01);
      /* a week earlier it is west of there, by some half a degree to a degree and a half of the sky a day; the Ursids are beside the pole */
      const was = showerAt(s, peak - 7 * 86400000), far = ang(at, was);
      expect(far, s.code).toBeGreaterThan(s.code === 'URS' || s.code === 'QUA' || s.code === 'DRA' ? 0.5 : 3); expect(far, s.code).toBeLessThan(12);
      if (Math.abs(s.dec) < 45) expect(at[1]! * was[0]! - at[0]! * was[1]!, s.code).toBeGreaterThan(0);
    }
  });
});

describe('the module', () => {
  it('names its sources and its licence, which is not the code\'s', () => {
    const f = path.resolve(import.meta.dirname, '..', '..', 'src', 'lib', 'sky', 'atlas-data.ts'), head = fs.readFileSync(f, 'utf8').split('*/')[0]!;
    for (const s of ['CC BY-SA 4.0', 'not MIT', 'David Nash', 'Mattia Verga', 'Olaf Frohn', 'Astropy Developers', 'IAU Working Group on Star Names', 'International Meteor Organization', 'NASA'])
      expect(head).toContain(s);
    expect(fs.statSync(f).size).toBeLessThan(180000);
  });
});
