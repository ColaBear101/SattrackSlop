# The realistic sky's fainter stars (CHANGES-FROM-LEGACY.md, L100): every star of the HYG catalogue fainter than the page's own
# catalogue (sky-data.ts, HYG v4.0 to V 5.5) and no fainter than V 8.0, packed for src/scene/realsky.ts, which draws them only under
# a narrow lens (src/assets/sky/stars-faint.bin).
#
# The source is HYG v4.4, kept outside the repository:
#   https://codeberg.org/astronexus/hyg/media/branch/main/data/hyg/CURRENT/hyg_v44.csv.gz   (13,636,362 bytes,
#   sha256 00b349893b9a53106dd488d8371e8d2fa586043e500bb3cdb8bff3931682197d)
#
#   python -I scripts/bake/bake-stars.py <hyg_v44.csv.gz> src/scene/sky-data.ts src/assets/sky/stars-faint.bin
#
# A star the page's own catalogue already has (within 0.03 degree and half a magnitude, the two releases differing a little at the
# V 5.5 edge) is left out, so none is drawn twice. The file is little-endian, six bytes a star, brightest first:
#   uint16  right ascension, J2000, as a share of the circle times 65536 (0.33 arcminute)
#   int16   declination, J2000, degrees times 32767 / 90 (0.16 arcminute)
#   uint8   V magnitude less 5.5, in hundredths (0 to 250)
#   uint8   B-V plus 0.5, in eightieths (-0.5 to 2.69; a star without one is given 0.65, a Sun-like colour)
#
# Credit: the HYG database (David Nash, astronexus), from Hipparcos, Yale and Gliese, CC BY-SA 4.0; so is the file baked from it.
import csv
import gzip
import math
import re
import struct
import sys

LIMIT = 8.0
FLOOR = 5.5

if len(sys.argv) != 4:
    sys.exit('usage: python -I scripts/bake/bake-stars.py <hyg_v44.csv.gz> <src/scene/sky-data.ts> <output .bin>')
src, skydata, out = sys.argv[1:]

# the page's own stars: right ascension and declination in hundredths of a degree, V in tenths, B-V in hundredths
text = open(skydata, encoding='utf-8').read()
m = re.search(r"export const STAR_DATA = '([^']*)'", text)
if not m:
    sys.exit('no STAR_DATA in ' + skydata)
d = [int(x) for x in m.group(1).split(',')]
own = [(d[i] / 100, d[i + 1] / 100, d[i + 2] / 10) for i in range(0, len(d) - 3, 4)]
print('the page\'s own catalogue:', len(own), 'stars')
# a coarse grid of them by declination, for the match
grid = {}
for ra, dec, v in own:
    grid.setdefault(int(math.floor(dec)), []).append((ra, dec, v))

def known(ra, dec, v):
    for k in (int(math.floor(dec)) - 1, int(math.floor(dec)), int(math.floor(dec)) + 1):
        for ra0, dec0, v0 in grid.get(k, ()):
            dra = (ra - ra0 + 180) % 360 - 180
            if abs(dec - dec0) < 0.03 and abs(dra * math.cos(math.radians(dec))) < 0.03 and abs(v - v0) < 0.5:
                return True
    return False

stars, dropped = [], 0
with gzip.open(src, 'rt', encoding='utf-8') as f:
    for s in csv.DictReader(f):
        if s['id'] == '0' or not s['mag']:
            continue                                   # the Sun
        v = float(s['mag'])
        if v > LIMIT or v <= FLOOR - 0.5:
            continue
        ra, dec = float(s['ra']) * 15.0, float(s['dec'])
        if v <= FLOOR or known(ra, dec, v):
            if v > FLOOR:
                dropped += 1
            continue
        bv = float(s['ci']) if s['ci'] else 0.65
        stars.append((v, ra, dec, bv))

stars.sort()
buf = bytearray()
for v, ra, dec, bv in stars:
    buf += struct.pack('<HhBB',
                       int(round(ra / 360 * 65536)) % 65536,
                       max(-32767, min(32767, int(round(dec / 90 * 32767)))),
                       max(0, min(250, int(round((v - FLOOR) * 100)))),
                       max(0, min(255, int(round((bv + 0.5) * 80)))))
open(out, 'wb').write(buf)
print('stars over V %.1f to V %.1f: %d (%d the page already has); %d bytes' % (FLOOR, LIMIT, len(stars), dropped, len(buf)))
