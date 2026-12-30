# The realistic globe's cloud tiles (CHANGES-FROM-LEGACY.md, L109): public/clouds/<level>/<row>/<column>.webp, 512 x 512, one channel, on the
# grid the ground's tiles from NASA GIBS come on (EPSG:4326 "500m": rows from the north pole, columns from longitude -180):
#   level 5    9 degrees a tile,   20 x 40 tiles,  20480 x 10240 in all, 1.96 km a pixel
#   level 6    4.5 degrees a tile, 40 x 80 tiles,  40960 x 20480 in all, 0.98 km a pixel
#
# From NASA's full-resolution cloud composite, two halves of 21600 x 21600 (0.93 km a pixel), which scripts/bake/cloud_halves.py names, checks
# and joins. A tile is written even where it is all clear sky, so the page never asks for one that is not there.
#
#   python -I scripts/bake/bake-cloud-tiles.py <cloud.W...png> <cloud.E...png> <cloud_combined_8192.tif or clouds-8192.jpg> public/clouds
#
# Credit: NASA Goddard Space Flight Center; clouds by Reto Stoeckli (NASA Earth Observatory). NASA imagery is not under copyright.
import os
import sys
from concurrent.futures import ThreadPoolExecutor

from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))   # -I leaves the script's own folder out
from cloud_halves import whole

if len(sys.argv) != 5:
    sys.exit('usage: python -I scripts/bake/bake-cloud-tiles.py <cloud.W png> <cloud.E png> <cloud_combined_8192.tif or clouds-8192.jpg> <output folder>')
out = sys.argv[4]
TILE = 512


def cut(im, level):
    cols, rows = 40 << (level - 5), 20 << (level - 5)
    if im.size != (cols * TILE, rows * TILE):
        im = im.resize((cols * TILE, rows * TILE), Image.LANCZOS)

    def row(r):
        size = 0
        os.makedirs(os.path.join(out, str(level), str(r)), exist_ok=True)
        for c in range(cols):
            dest = os.path.join(out, str(level), str(r), '%d.webp' % c)
            im.crop((c * TILE, r * TILE, (c + 1) * TILE, (r + 1) * TILE)).save(dest, 'WEBP', quality=60, method=6)
            size += os.path.getsize(dest)
        return size
    with ThreadPoolExecutor(os.cpu_count()) as pool:
        print('level', level, rows * cols, 'tiles', sum(pool.map(row, range(rows))), 'bytes')


full = whole(*sys.argv[1:4])
cut(full, 6)
cut(full, 5)
