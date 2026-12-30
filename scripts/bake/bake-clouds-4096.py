# The realistic globe's opening cloud map (CHANGES-FROM-LEGACY.md, L108): clouds-4096.webp, 4096 x 2048, shrunk from the sharpest rung,
# clouds-16384.jpg (scripts/bake/bake-clouds-full.py), with a Lanczos filter. WebP at quality 50 holds it in 0.93 MB, about what the 2048
# JPEG weighs (0.83 MB), where a JPEG of it was 2.47 MB, so the page's first view can have it. The map is data (an opacity) in one
# channel: nothing is done to its values.
#
#   python -I scripts/bake/bake-clouds-4096.py src/assets/globe
#
# Credit: NASA Goddard Space Flight Center; clouds by Reto Stoeckli (NASA Earth Observatory). NASA imagery is not under copyright.
import os
import sys

from PIL import Image

if len(sys.argv) != 2:
    sys.exit('usage: python -I scripts/bake/bake-clouds-4096.py <folder of clouds-16384.jpg>')
Image.MAX_IMAGE_PIXELS = None          # the project's own file of 134 million pixels, not a decompression bomb
im = Image.open(os.path.join(sys.argv[1], 'clouds-16384.jpg'))
if im.size != (16384, 8192):
    sys.exit('clouds-16384.jpg is %d x %d, not 16384 x 8192' % im.size)
dest = os.path.join(sys.argv[1], 'clouds-4096.webp')
im.convert('L').resize((4096, 2048), Image.LANCZOS).save(dest, 'WEBP', quality=50, method=6)
print('wrote', dest, os.path.getsize(dest), 'bytes')
