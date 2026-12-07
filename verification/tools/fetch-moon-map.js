/* Bake the Moon the mission planner draws.
 *
 * The surface is the LROC Wide Angle Camera global morphology mosaic, 100 m per pixel (the LROC Team, Arizona State
 * University; credit NASA/GSFC/Arizona State University; archived in NASA's PDS and in the public domain, USGS
 * Astrogeology's record says, "please cite authors"), as NASA Moon Trek tiles it: the layer
 * LRO_WAC_Mosaic_Global_303ppd_v02, the one the lunar track console fetches at level 1 each time it opens
 * (public/moon/moon3d.js). This fetches level 2 ONCE and the planner ships the result, because the planner loads nothing
 * from anyone else and the map never changes.
 *
 * The grid is Moon Trek's (WMTSCapabilities.xml, tile matrix set default028mm): level n is 2^(n+1) x 2^n tiles of 256 px
 * with the top-left corner at longitude -180, latitude +90. That is an equirectangular whole Moon, north up, longitude 0 in
 * the middle, east to the right, which is the planner's sphere's own layout (three's SphereGeometry puts u = 0.5 on the
 * mesh's +x axis, which the scene makes the prime meridian). Level 2 is 8 x 4 tiles, 2048 x 1024, the size of the Earth
 * the planner draws.
 *
 * The tiles are held in memory, never written: each must be a 256 x 256 JPEG. Node has no JPEG codec, so the 32 are drawn
 * on one canvas in Chromium (Playwright, a dev dependency already) from data: URLs, on a blank page that loads nothing,
 * and encoded once. The same page measures the map: the maria make the near side darker than the far side, and its north
 * (Imbrium, Serenitatis, Frigoris) darker than its south, and its west (Oceanus Procellarum) darker than its east. A map
 * that fails any of the three is upside down, turned or mirrored, and is refused before anything is written.
 *
 * It writes src/assets/mission/moon-lroc-wac-2048.jpg and verification/fixtures/moon-map.json: the source, the instant,
 * every tile's size and SHA-256, the result's and the measurements. tests/mission/moon-map.test.ts holds the shipped file
 * to that record, so the image cannot change without the record that says where it came from.
 *
 *   node verification/tools/fetch-moon-map.js        (npm run moon:map)
 */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const H = require('../lib/harness');

const LAYER = 'LRO_WAC_Mosaic_Global_303ppd_v02';
const TREK = 'https://trek.nasa.gov/tiles/Moon/EQ/' + LAYER + '/1.0.0/default/default028mm';
const LEVEL = 2, COLS = 2 ** (LEVEL + 1), ROWS = 2 ** LEVEL, TILE = 256, W = COLS * TILE, HT = ROWS * TILE;
const QUALITY = 0.86;
const OUT = path.join(H.ROOT, 'src', 'assets', 'mission', 'moon-lroc-wac-2048.jpg');
const RECORD = path.join(H.ROOT, 'verification', 'fixtures', 'moon-map.json');

const sha = b => crypto.createHash('sha256').update(b).digest('hex');

/** a JPEG's size from its first frame header (SOFn), or null when the bytes are not a JPEG */
function jpegSize(b) {
  if (b.length < 4 || b[0] !== 0xFF || b[1] !== 0xD8) return null;
  for (let i = 2; i + 9 < b.length;) {
    if (b[i] !== 0xFF) return null;
    const m = b[i + 1];
    if (m >= 0xC0 && m <= 0xCF && m !== 0xC4 && m !== 0xC8 && m !== 0xCC) return { w: b.readUInt16BE(i + 7), h: b.readUInt16BE(i + 5) };
    i += 2 + b.readUInt16BE(i + 2);
  }
  return null;
}

async function tile(row, col) {
  const url = `${TREK}/${LEVEL}/${row}/${col}.jpg`;
  for (let k = 1; ; k++) {
    try {
      const r = await fetch(url);
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const b = Buffer.from(await r.arrayBuffer());
      const s = jpegSize(b);
      if (!s || s.w !== TILE || s.h !== TILE) throw new Error(`not a ${TILE} x ${TILE} JPEG (${s ? s.w + ' x ' + s.h : 'unreadable'})`);
      return { row, col, b };
    } catch (e) {
      if (k === 3) throw new Error(url + ': ' + e.message);
      console.log(`  tile ${row}/${col}: ${e.message}, retrying`);
    }
  }
}

(async () => {
  const fetched = new Date();
  const tiles = [];
  /* one at a time: thirty-two small files, and no reason to lean on a public server */
  for (let row = 0; row < ROWS; row++) for (let col = 0; col < COLS; col++) tiles.push(await tile(row, col));
  const down = tiles.reduce((a, t) => a + t.b.length, 0);
  console.log(`fetched ${tiles.length} tiles of level ${LEVEL}, ${(down / 1024).toFixed(0)} KB`);

  const { chromium } = H.playwright({ testFlag: false });
  const browser = await chromium.launch();
  const encoder = 'Chromium ' + browser.version() + ', canvas.toDataURL';
  let res;
  try {
    const page = await browser.newPage();
    await page.route('**/*', r => r.abort());                  // the page fetches nothing: the tiles arrive as data
    res = await page.evaluate(async ({ tiles, W, HT, TILE, q }) => {
      const c = document.createElement('canvas');
      c.width = W; c.height = HT;
      const g = c.getContext('2d');
      for (const t of tiles) {
        const img = new Image();
        img.src = 'data:image/jpeg;base64,' + t.b64;
        await img.decode();
        if (img.naturalWidth !== TILE || img.naturalHeight !== TILE) throw new Error(`tile ${t.row}/${t.col} decodes to ${img.naturalWidth} x ${img.naturalHeight}`);
        g.drawImage(img, t.col * TILE, t.row * TILE);
      }
      /* mean brightness (Rec. 709 luma, 0-255) of a band of longitudes and latitudes; the poles (beyond 60°) are left out,
         where the mosaic's long shadows say more about the Sun than about the surface */
      const d = g.getImageData(0, 0, W, HT).data;
      const x = lon => Math.round((lon + 180) / 360 * W), y = lat => Math.round((90 - lat) / 180 * HT);
      const mean = (lon0, lon1, lat0, lat1) => {
        let s = 0, n = 0;
        for (let py = y(lat1); py < y(lat0); py++) for (let px = x(lon0); px < x(lon1); px++) {
          const k = 4 * (py * W + px);
          s += 0.2126 * d[k] + 0.7152 * d[k + 1] + 0.0722 * d[k + 2]; n++;
        }
        return s / n;
      };
      const r1 = v => Math.round(v * 10) / 10;
      const stats = {
        nearSide: r1(mean(-90, 90, -60, 60)),
        farSide: r1((mean(-180, -90, -60, 60) + mean(90, 180, -60, 60)) / 2),
        nearNorth: r1(mean(-90, 90, 0, 60)), nearSouth: r1(mean(-90, 90, -60, 0)),
        nearWest: r1(mean(-90, 0, -60, 60)), nearEast: r1(mean(0, 90, -60, 60))
      };
      const url = c.toDataURL('image/jpeg', q);
      return { b64: url.slice(url.indexOf(',') + 1), stats };
    }, { tiles: tiles.map(t => ({ row: t.row, col: t.col, b64: t.b.toString('base64') })), W, HT, TILE, q: QUALITY });
  } finally { await browser.close(); }

  const s = res.stats;
  console.log('mean brightness: near side ' + s.nearSide + ', far side ' + s.farSide + '; near side north ' + s.nearNorth +
    ', south ' + s.nearSouth + '; west ' + s.nearWest + ', east ' + s.nearEast);
  const wrong = [
    !(s.nearSide < s.farSide) && 'the near side is not darker than the far side (turned by 180° in longitude?)',
    !(s.nearNorth < s.nearSouth) && 'the near side\'s north is not darker than its south (upside down?)',
    !(s.nearWest < s.nearEast) && 'the near side\'s west is not darker than its east (mirrored?)'
  ].filter(Boolean);
  if (wrong.length) { console.error('REFUSED: ' + wrong.join('; ')); process.exit(1); }

  const out = Buffer.from(res.b64, 'base64');
  const size = jpegSize(out);
  if (!size || size.w !== W || size.h !== HT) { console.error('REFUSED: the encoded map is not ' + W + ' x ' + HT); process.exit(1); }
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, out);
  const record = {
    about: 'The Moon the mission planner draws, as verification/tools/fetch-moon-map.js baked it. tests/mission/moon-map.test.ts holds the shipped file to this record.',
    product: 'LROC Wide Angle Camera global morphology mosaic, 100 m per pixel (the LROC Team, Arizona State University)',
    credit: 'NASA/GSFC/Arizona State University',
    licence: 'public domain (archived in NASA PDS; USGS Astrogeology: "please cite authors")',
    source: { service: 'NASA Moon Trek WMTS', layer: LAYER, tileMatrixSet: 'default028mm', level: LEVEL, cols: COLS, rows: ROWS, tile: TILE,
      url: TREK + '/{level}/{row}/{col}.jpg', grid: 'equirectangular, top-left corner at longitude -180, latitude +90' },
    fetched: fetched.toISOString(),
    downloaded: down,
    tiles: tiles.map(t => ({ row: t.row, col: t.col, bytes: t.b.length, sha256: sha(t.b) })),
    output: { file: path.relative(H.ROOT, OUT).replace(/\\/g, '/'), width: W, height: HT, quality: QUALITY, encoder, bytes: out.length, sha256: sha(out) },
    orientation: { note: 'mean brightness, Rec. 709 luma 0-255, latitudes within 60°', ...s }
  };
  fs.writeFileSync(RECORD, JSON.stringify(record, null, 2) + '\n');
  console.log(`wrote ${record.output.file} (${W} x ${HT}, ${(out.length / 1024).toFixed(0)} KB) and ${path.relative(H.ROOT, RECORD).replace(/\\/g, '/')}`);
})().catch(e => { console.error(e && e.stack || e); process.exit(1); });
