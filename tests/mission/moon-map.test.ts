import { describe, expect, it } from 'vitest';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import * as W from '../../src/lib/text/mission/words';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
/* written by verification/tools/fetch-moon-map.js when it baked the map: the source, every tile, the result, the measurements */
const record = JSON.parse(fs.readFileSync(path.join(ROOT, 'verification', 'fixtures', 'moon-map.json'), 'utf8'));

/** a JPEG's size from its first frame header (SOFn): the reading the bake tool makes of every tile and of its result */
function jpegSize(b: Buffer): { w: number; h: number } | null {
  if (b.length < 4 || b[0] !== 0xFF || b[1] !== 0xD8) return null;
  for (let i = 2; i + 9 < b.length;) {
    if (b[i] !== 0xFF) return null;
    const m = b[i + 1]!;
    if (m >= 0xC0 && m <= 0xCF && m !== 0xC4 && m !== 0xC8 && m !== 0xCC) return { w: b.readUInt16BE(i + 7), h: b.readUInt16BE(i + 5) };
    i += 2 + b.readUInt16BE(i + 2);
  }
  return null;
}

describe('the Moon the planner draws (src/assets/mission/moon-lroc-wac-2048.jpg)', () => {
  it('is the file the bake wrote: a 2048 × 1024 JPEG whose size and SHA-256 are its record\'s', () => {
    const b = fs.readFileSync(path.join(ROOT, record.output.file));
    expect(record.output.file).toBe('src/assets/mission/moon-lroc-wac-2048.jpg');
    expect(jpegSize(b)).toEqual({ w: 2048, h: 1024 });
    expect(b.length).toBe(record.output.bytes);
    expect(crypto.createHash('sha256').update(b).digest('hex')).toBe(record.output.sha256);
  });

  it('is the whole of level 2 of Moon Trek\'s LROC WAC layer, every tile once, measured the right way round', () => {
    expect(record.source.layer).toBe('LRO_WAC_Mosaic_Global_303ppd_v02');
    expect([record.source.level, record.source.cols, record.source.rows, record.source.tile]).toEqual([2, 8, 4, 256]);
    expect(new Set(record.tiles.map((t: { row: number; col: number }) => t.row + '/' + t.col)).size).toBe(32);
    for (const t of record.tiles) {
      expect(t.row >= 0 && t.row < 4 && t.col >= 0 && t.col < 8).toBe(true);
      expect(t.sha256).toMatch(/^[0-9a-f]{64}$/);
    }
    /* what the bake measured on the stitched map, mean brightness within 60° of the equator: the maria darken the near side
       (not turned by 180°), its north (Imbrium, Serenitatis, Frigoris: not upside down) and its west (Oceanus Procellarum:
       not mirrored). The bake refuses a map that fails any of them; this keeps the record honest about it */
    const o = record.orientation;
    expect(o.nearSide).toBeLessThan(o.farSide);
    expect(o.nearNorth).toBeLessThan(o.nearSouth);
    expect(o.nearWest).toBeLessThan(o.nearEast);
  });

  it('is credited on the page as its makers ask, and is in the public domain', () => {
    expect(record.credit).toBe('NASA/GSFC/Arizona State University');
    expect(W.IMAGERY).toContain(record.credit);
    expect(W.IMAGERY).toContain('Moon Trek');
    expect(record.licence).toMatch(/^public domain/);
  });
});
