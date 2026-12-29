import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import coarseRaw from '../../data/borders-110m.json';
import fineRaw from '../../data/borders-10m.json';
import { unpackBorders, type Border, type BorderFile } from '../../src/lib/data/borders';
import { borderQuads } from '../../src/scene/borders3d';

/* The borders between countries (CHANGES-FROM-LEGACY.md, L114): the two files verification/tools/fetch-borders.js bakes from Natural Earth
   5.1.2, how the page reads them, and the quads the globe draws them with. Where they are drawn, on the globe and on the map, is
   verify-borders.js's. */
const ROOT = path.resolve(import.meta.dirname, '..', '..');
const require = createRequire(import.meta.url);
type Pt = [number, number];
const baker = require('../../verification/tools/fetch-borders.js') as {
  thin(pts: Pt[], t: number): Pt[]; join(pieces: Pt[][]): Pt[][]; pack(pts: Pt[]): number[];
  finder(lines: ['b' | 'd', Pt[]][]): (p: Pt) => { km: number; to: 'b' | 'd' | null };
  alongside(own: 'b' | 'd', pts: Pt[], nearest: (p: Pt) => { km: number; to: 'b' | 'd' | null }): ['b' | 'd', Pt[]][];
  CLASS: Record<string, 'b' | 'd' | null>;
};
const RAW = { coarse: coarseRaw as BorderFile, fine: fineRaw as BorderFile };
const LINES = { coarse: unpackBorders(RAW.coarse), fine: unpackBorders(RAW.fine) };

/** kilometres from a point to the nearest border, and whether that one is dashed */
function nearest(lines: readonly Border[], lon: number, lat: number): { km: number; dashed: boolean } {
  let best = { km: Infinity, dashed: false };
  const k = Math.cos(lat * Math.PI / 180);
  for (const { at, dashed } of lines) for (let i = 0; i + 3 < at.length; i += 2) {
    const ax = (at[i]! - lon) * k, ay = at[i + 1]! - lat, dx = (at[i + 2]! - at[i]!) * k, dy = at[i + 3]! - at[i + 1]!, q = dx * dx + dy * dy;
    const u = q ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / q)) : 0, km = Math.hypot(ax + u * dx, ay + u * dy) * 111.195;
    if (km < best.km) best = { km, dashed };
  }
  return best;
}

describe('the baked borders', () => {
  it('are Natural Earth 5.1.2 at the two scales, the settled and the disputed apart', () => {
    expect(RAW.coarse.source).toBe('Natural Earth 5.1.2, 1:110m admin 0 boundary lines (land)');
    expect(RAW.fine.source).toBe('Natural Earth 5.1.2, 1:10m admin 0 boundary lines (land)');
    expect([RAW.coarse.b.length, RAW.coarse.d.length, RAW.fine.b.length, RAW.fine.d.length]).toEqual([304, 33, 443, 66]);
    expect(LINES.coarse.filter(l => l.dashed)).toHaveLength(33);
    expect(LINES.fine.filter(l => l.dashed)).toHaveLength(66);
  });

  it('are lines of two points or more, on the Earth, none of them crossing it the long way round', () => {
    for (const lines of Object.values(LINES)) for (const { at } of lines) {
      expect(at.length).toBeGreaterThanOrEqual(4);
      expect(at.length % 2).toBe(0);
      for (let i = 0; i < at.length; i += 2) {
        expect(Math.abs(at[i]!)).toBeLessThanOrEqual(180); expect(Math.abs(at[i + 1]!)).toBeLessThanOrEqual(90);
        if (i) expect(Math.abs(at[i]! - at[i - 2]!)).toBeLessThan(30);
      }
    }
  });

  it('at 1:110m, end on the coast the map is drawn with, or on another border', () => {
    const world = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'world.json'), 'utf8')) as { features: { geometry: { coordinates: unknown } }[] };
    const coast: Border[] = [];
    const walk = (c: unknown): void => { const a = c as Pt[] & unknown[]; if (typeof (a[0] as unknown[])[0] === 'number') coast.push({ dashed: false, at: Float32Array.from(a.flat() as number[]) }); else (a as unknown[]).forEach(walk); };
    world.features.forEach(f => walk(f.geometry.coordinates));
    const loose: string[] = [];
    LINES.coarse.forEach((l, i) => {
      if (l.at[0] === l.at.at(-2) && l.at[1] === l.at.at(-1)) return;         // a ring (Lesotho) has no ends
      for (const k of [0, l.at.length - 2]) {
        const lon = l.at[k]!, lat = l.at[k + 1]!;
        if (nearest(coast, lon, lat).km > 2.5 && nearest(LINES.coarse.filter((_, j) => j !== i), lon, lat).km > .2) loose.push(lon.toFixed(1) + ',' + lat.toFixed(1));
      }
    });
    /* two gaps in Natural Earth's own file: 34 km where Bolivia, Brazil and Paraguay meet, 7 km where Kenya, South Sudan and Ethiopia do */
    expect(loose).toEqual(['-57.9,-20.0', '35.9,4.6']);
  });

  it('call the same borders disputed at both scales, to within 50 km', () => {
    /* along each 1:110m line in steps of 5 km: how long it goes on saying other than the 1:10m line beside it */
    const pairs = (l: Border): Pt[] => Array.from({ length: l.at.length / 2 }, (_, i) => [l.at[i * 2]!, l.at[i * 2 + 1]!]);
    const beside = baker.finder(LINES.fine.map(l => [l.dashed ? 'd' : 'b', pairs(l)]));
    let longest = 0, walked = 0;
    for (const l of LINES.coarse) {
      let run = 0;
      const pts = pairs(l);
      for (let i = 1; i < pts.length; i++) {
        const [a, b] = [pts[i - 1]!, pts[i]!], km = Math.hypot((b[0] - a[0]) * Math.cos((a[1] + b[1]) / 2 * Math.PI / 180), b[1] - a[1]) * 111.195, n = Math.ceil(km / 5) || 1;
        for (let k = 0; k < n; k++) {
          const m = beside([a[0] + (b[0] - a[0]) * (k + .5) / n, a[1] + (b[1] - a[1]) * (k + .5) / n]);
          run = m.km < 40 && m.to !== (l.dashed ? 'd' : 'b') ? run + km / n : 0;
          longest = Math.max(longest, run); walked += km / n;
        }
      }
    }
    expect(walked).toBeGreaterThan(150000);
    expect(longest).toBeLessThan(55);
    for (const [where, lon, lat] of [['Halaib', 35.5, 22], ['Belize', -89.15, 17], ['Syria and Lebanon', 36.4, 34.1], ['Kenya and South Sudan', 34.9, 4.61]] as const) {
      expect(nearest(LINES.coarse, lon, lat).dashed, where).toBe(true);
      expect(nearest(LINES.fine, lon, lat).dashed, where).toBe(true);
    }
    for (const [where, lon, lat] of [['Egypt and Sudan west of Halaib', 27, 22], ['the west end of Kenya and South Sudan', 34.2, 4.43]] as const) {
      expect(nearest(LINES.coarse, lon, lat).dashed, where).toBe(false);
      expect(nearest(LINES.fine, lon, lat).dashed, where).toBe(false);
    }
    /* none at sea: the Kerch Strait, Juan de Fuca, and between Hokkaido and Kunashir */
    for (const lines of Object.values(LINES)) for (const [lon, lat] of [[36.65, 45.3], [-124.2, 48.4], [145.6, 44]] as const) expect(nearest(lines, lon, lat).km).toBeGreaterThan(40);
  });

  it('are where the borders are: on the Mekong, the Rhine and the 49th parallel, and dashed in Kashmir and Korea', () => {
    for (const [lon, lat, dashed] of [[102.61, 17.955, false], [7.80, 48.58, false], [-110, 49, false], [74.0, 34.6, true], [127.3, 38.3, true]] as const) {
      const n = nearest(LINES.fine, lon, lat);
      expect(n.km, lon + ',' + lat).toBeLessThan(8);
      expect(n.dashed, lon + ',' + lat).toBe(dashed);
    }
    expect(nearest(LINES.fine, 134, -25).km).toBeGreaterThan(1000);          // the middle of Australia has none
  });
});

describe('the baker', () => {
  it('joins a border\'s pieces end to end, whichever way each runs, and leaves a point where three meet', () => {
    const joined = baker.join([[[0, 0], [1, 0]], [[2, 0], [1, 0]], [[2, 0], [3, 1]]]);
    expect(joined).toHaveLength(1);
    expect(joined[0]!.map(p => p.join()).sort()).toEqual(['0,0', '1,0', '2,0', '3,1']);
    expect(baker.join([[[0, 0], [1, 0]], [[1, 0], [2, 0]], [[1, 0], [1, 1]]])).toHaveLength(3);
  });
  it('thins a line only where it stays within the distance given', () => {
    const line: Pt[] = [[0, 0], [1, .001], [2, 0], [3, .5], [4, 0]];
    expect(baker.thin(line, .01)).toEqual([[0, 0], [2, 0], [3, .5], [4, 0]]);
    expect(baker.thin(line, 0)).toEqual(line);
  });
  it('packs steps of a thousandth of a degree that unpack to the points, with none of nothing', () => {
    const packed = baker.pack([[10.1234, -5], [10.12341, -5], [10.2, -4.5]]);
    expect(packed).toEqual([10123, -5000, 77, 500]);
    const [l] = unpackBorders({ source: '', q: 1000, b: [], d: [packed] });
    expect(l!.dashed).toBe(true);
    expect([...l!.at]).toEqual([10.123, -5, 10.2, -4.5].map(Math.fround));
  });
  it('gives a coarse line the standing of the fine one beside it, for each stretch of 50 km or more, and leaves the rest', () => {
    const near = baker.finder([['b', [[0, .1], [2, .1]]], ['d', [[2, .1], [4, .1]]], ['b', [[4, .1], [4.2, .1]]], ['d', [[4.2, .1], [6, .1]]]]);
    const cut = baker.alongside('b', [[0, 0], [6, 0]], near);
    expect(cut.map(([to]) => to)).toEqual(['b', 'd']);                       // the 22 km of settled border within the disputed go with it
    expect(cut[0]![1][0]).toEqual([0, 0]); expect(cut[1]![1].at(-1)).toEqual([6, 0]);
    expect(cut[0]![1].at(-1)).toEqual(cut[1]![1][0]);
    expect(cut[1]![1][0]![0]).toBeCloseTo(2, 1);
    expect(baker.alongside('d', [[0, 0], [1, 0]], near)).toEqual([['b', [[0, 0], [1, 0]]]]);     // the other way about too
    /* a degree here is 111 km: 45 km of dispute is not taken, 60 km is */
    const broken = (deg: number) => baker.finder([['b', [[0, .1], [2, .1]]], ['d', [[2, .1], [2 + deg, .1]]], ['b', [[2 + deg, .1], [6, .1]]]]);
    expect(baker.alongside('b', [[0, 0], [6, 0]], broken(.4)).map(([to]) => to)).toEqual(['b']);
    expect(baker.alongside('b', [[0, 0], [6, 0]], broken(.54)).map(([to]) => to)).toEqual(['b', 'd', 'b']);
    /* and a line 33 km off is the same border, one 55 km off is another */
    const off = (deg: number) => baker.finder([['d', [[0, deg], [6, deg]]]]);
    expect(baker.alongside('b', [[0, 0], [6, 0]], off(.3)).map(([to]) => to)).toEqual(['d']);
    expect(baker.alongside('b', [[0, 0], [6, 0]], off(.5)).map(([to]) => to)).toEqual(['b']);
  });
  it('gives every class of line Natural Earth has its place: settled, dashed or left out', () => {
    expect(baker.CLASS).toEqual({
      'International boundary (verify)': 'b', 'Disputed (please verify)': 'd', 'Indefinite (please verify)': 'd', 'Indeterminant frontier': 'd', 'Unrecognized': 'd',
      'Line of control (please verify)': 'd', 'Claim boundary': 'd', 'Lease limit': null, 'Overlay limit': null
    });
  });
});

describe('the quads on the globe', () => {
  const border = (dashed: boolean, ...at: number[]): Border => ({ dashed, at: Float32Array.from(at) });
  const vec = (a: Float32Array, i: number) => [a[i * 3]!, a[i * 3 + 1]!, a[i * 3 + 2]!] as const;

  it('are on the unit sphere, in the scene\'s axes: the pole up, 90 degrees east away from the eye', () => {
    const q = borderQuads([border(false, 0, 0, .5, 0), border(false, 90, 0, 90, .5)]);
    expect(q.n).toBe(2);
    vec(q.position, 0).forEach((v, i) => expect(v).toBeCloseTo([1, 0, 0][i]!, 6));
    vec(q.position, 4).forEach((v, i) => expect(v).toBeCloseTo([0, 0, -1][i]!, 6));
    for (let i = 0; i < q.n * 4; i++) { expect(Math.hypot(...vec(q.position, i))).toBeCloseTo(1, 6); expect(Math.hypot(...vec(q.other, i))).toBeCloseTo(1, 6); }
  });
  it('cut a long piece into degrees along its own parallel, so the 49th stays on 49', () => {
    const q = borderQuads([border(false, -123, 49, -95, 49)]);
    expect(q.n).toBe(28);
    for (let i = 0; i < q.n * 4; i++) expect(q.position[i * 3 + 1]).toBeCloseTo(Math.sin(49 * Math.PI / 180), 6);
  });
  it('carry how far along its border each dashed piece is, without a break, and -1 for a settled one', () => {
    const q = borderQuads([border(true, 0, 0, 0, 1.5, 0, 2), border(false, 0, 0, 0, 1)]);
    expect(q.n).toBe(4);
    const along = (s: number, c: number) => q.k[(s * 4 + c) * 2 + 1]!;
    expect(along(0, 0)).toBe(0);
    expect(along(1, 0)).toBe(along(0, 2)); expect(along(2, 0)).toBe(along(1, 2));
    expect(along(2, 2)).toBeCloseTo(2 * Math.PI / 180, 4);
    for (const c of [0, 1, 2, 3]) expect(along(3, c)).toBe(-1);
  });
  it('index only the corners there are, for the whole of the fine file', () => {
    const q = borderQuads(LINES.fine);
    expect(q.n).toBeGreaterThan(40000);
    expect(q.position).toHaveLength(q.n * 12); expect(q.index).toHaveLength(q.n * 6);
    expect(q.index.reduce((m, v) => Math.max(m, v), 0)).toBe(q.n * 4 - 1);
    expect(q.position.every(Number.isFinite)).toBe(true);
  });
});
