# NASA's full-resolution cloud composite as one map, for scripts/bake/bake-clouds-full.py and scripts/bake/bake-cloud-tiles.py (CHANGES-FROM-LEGACY.md,
# L87, L109): the two halves of 21600 x 21600 (0.93 km a pixel) checked, their gaps mended, set side by side at 40960 x 20480 (0.98 km a
# pixel, the tiles' finest level), and the combined map blended in towards the poles.
#   cloud.W.2001210.21600x21600.png   longitudes -180 to 0
#   cloud.E.2001210.21600x21600.png   longitudes 0 to 180
# NASA Visible Earth record 57747 ("Blue Marble: Clouds", Terra MODIS, 29 July 2001; Reto Stoeckli, NASA Earth Observatory). NASA's own
# host no longer answers for them; the Internet Archive's copies of eoimages.gsfc.nasa.gov's files are the same bytes (the archive's
# payload SHA-1, the same in every complete capture from 2014 to 2023, which this checks). About 211 MB each, kept outside the repository.
#
# The gaps: the composite has lines and specks of exactly 0, one to four pixels across, straight through thick cloud (the edges of the
# satellite's passes, and dropped readings), which at 1 km a pixel show as dashed black lines. Cloud does not end so: a run of zeros up to
# four pixels long, down a column or along a row, with a value of 90 or more right at both its ends, is filled in between the two. The map
# is data (an opacity), and nothing else is done to its values.
#
# The poles: the halves are the visible-light composite alone; NASA's combined map (cloud_combined_8192.tif, or the project's own copy of
# it, clouds-8192.jpg) adds the polar clouds from the thermal infrared, which the halves lack (beyond 60 degrees they are nearly bare).
# North of the equator the halves are used to 55 degrees of latitude, the combined map, enlarged, beyond 65, and the two are blended
# between. South of it the blend is from 46 to 50 degrees: from 52 degrees south on, the halves do not match where they meet at longitude 0
# (a step of 56 to 145 levels of 255), and used to 55, blended to 65, as they first were, they left a straight cut there (L108;
# verify-realism.js looks for it). In the north they match to 72 degrees.
import base64
import hashlib
import sys

import numpy as np
from PIL import Image

Image.MAX_IMAGE_PIXELS = None          # 466 million pixels a half: NASA's files, checked below, not a decompression bomb
SIZE = (40960, 20480)
GAP, THICK = 4, 90


def mend(a):
    """fill the short runs of zeros in thick cloud, down the columns of a; the number filled"""
    filled = 0
    for x0 in range(0, a.shape[1], 1200):
        b = a[:, x0:x0 + 1200]
        rows, n = b.shape[0], 0
        for run in range(1, GAP + 1):
            top, end = b[:rows - run - 1], b[run + 1:]
            hit = (top >= THICK) & (end >= THICK)
            for k in range(1, run + 1):
                hit &= b[k:rows - run - 1 + k] == 0
            y, x = np.nonzero(hit)
            t, e = b[y, x].astype(np.int32), b[y + run + 1, x].astype(np.int32)
            for k in range(1, run + 1):
                b[y + k, x] = t + (e - t) * k // (run + 1)
            n += run * len(y)
        filled += n
    return filled


def half(path, digest):
    h = hashlib.sha1()
    with open(path, 'rb') as f:
        for block in iter(lambda: f.read(1 << 20), b''):
            h.update(block)
    got = base64.b32encode(h.digest()).decode()
    if got != digest:
        sys.exit('%s is not NASA\'s file: SHA-1 %s, wanted %s' % (path, got, digest))
    im = Image.open(path)
    if im.size != (21600, 21600):
        sys.exit('%s is %d x %d, not 21600 x 21600' % (path, im.size[0], im.size[1]))
    a = np.array(im.convert('L'))
    print('read', path, 'and filled', mend(a) + mend(a.T), 'pixels of gaps in its clouds')
    return Image.fromarray(a).resize((SIZE[0] // 2, SIZE[1]), Image.LANCZOS)


def whole(west, east, combined):
    """the one map, 40960 x 20480, a byte a pixel"""
    w, h = SIZE
    polar = Image.open(combined).convert('L')
    if polar.size != (8192, 4096):
        sys.exit('%s is %d x %d, not 8192 x 4096' % (combined, polar.size[0], polar.size[1]))
    full = Image.new('L', SIZE)
    full.paste(half(west, 'QQQKUDQLL56MHMZ2SFR6ITBUGQVP3NW2'), (0, 0))
    full.paste(half(east, 'ZEENS7QJIUHDDBZSPTP4JXSTMLZWUO34'), (w // 2, 0))
    mask = Image.new('L', (1, h))
    for y in range(h):
        lat = 90.0 - (y + 0.5) * 180.0 / h
        t = min(1.0, max(0.0, (lat - 55.0) / 10.0 if lat > 0 else (-lat - 46.0) / 4.0))
        mask.putpixel((0, y), round(255 * t * t * (3 - 2 * t)))
    full.paste(polar.resize(SIZE, Image.BICUBIC), (0, 0), mask.resize(SIZE))
    return full
