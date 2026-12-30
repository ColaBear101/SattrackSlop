# The map the realistic globe's opening clouds are shrunk from (CHANGES-FROM-LEGACY.md, L87): clouds-16384.jpg, 16384 x 8192 (2.4 km a
# pixel at the equator), from NASA's full-resolution Blue Marble cloud composite, two halves of 21600 x 21600 (0.93 km a pixel), which
# scripts/bake/cloud_halves.py names, checks and joins. The page no longer sends it (L109): scripts/bake/bake-clouds-4096.py makes the opening map
# of it, and close up the page asks for the tiles scripts/bake/bake-cloud-tiles.py cuts.
#
# Blender, which bakes the other rungs (scripts/bake/bake-clouds.py), would hold each half as 1.9 GB of pixels and more as it scaled them;
# Pillow and NumPy read them as one byte a pixel.
#
#   python -I scripts/bake/bake-clouds-full.py <cloud.W...png> <cloud.E...png> <cloud_combined_8192.tif or clouds-8192.jpg> src/assets/globe
#
# Credit: NASA Goddard Space Flight Center; clouds by Reto Stoeckli (NASA Earth Observatory). NASA imagery is not under copyright.
import os
import sys

from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))   # -I leaves the script's own folder out
from cloud_halves import whole

if len(sys.argv) != 5:
    sys.exit('usage: python -I scripts/bake/bake-clouds-full.py <cloud.W png> <cloud.E png> <cloud_combined_8192.tif or clouds-8192.jpg> <output folder>')
dest = os.path.join(sys.argv[4], 'clouds-16384.jpg')
whole(*sys.argv[1:4]).resize((16384, 8192), Image.LANCZOS).save(dest, 'JPEG', quality=82, optimize=True)
print('wrote', dest, os.path.getsize(dest), 'bytes')
