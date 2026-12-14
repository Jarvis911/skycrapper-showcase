"""Read the yellow launch from the archived 3120 x 2080 Ba Son JPEG.
Only numerical observations leave this script. Coordinates below, like
the stayed bridge measurements, refer to a 1350 x 900 image grid.
"""

import hashlib
from pathlib import Path
import json, sys
import numpy as np
from PIL import Image

source = Path(sys.argv[1])
digest = hashlib.sha256(source.read_bytes()).hexdigest()
assert digest == "3469694ae833c14df24986abe3d5b45a51e75cd76f98831dc4802547c500a5df"
image = np.asarray(Image.open(source).convert("RGB"))
scale = image.shape[1] / 1350
dest = Path(__file__).resolve().parents[1] / "src/scene"


def region(x0, y0, x1, y1):
    return image[
        round(y0 * scale) : round(y1 * scale), round(x0 * scale) : round(x1 * scale)
    ].astype(float)


def gold(a):
    r, g, b = a.transpose(2, 0, 1)
    return (r > 156) & (r > 1.43 * b) & (g > 1.72 * b) & (g > 75) & (r > g * 0.95)


# Stations through the cabin side take their top edge from the exposed
# deck immediately in front of and behind it.
stations = [814, 819, 825, 835, 844, 868, 897, 923, 933, 942, 951, 958, 962]
rim = []
for u in stations:
    col = region(u - 0.9, 776.5, u + 0.9, 790)
    mask = gold(col).mean(axis=1)
    rows = np.where(mask >= 0.5)[0]
    if len(rows):
        rim.append([u, round(float((round(776.5 * scale) + rows[0]) / scale), 1)])


def rgb(a):
    return "#%02x%02x%02x" % tuple(np.median(a.reshape(-1, 3), axis=0).astype(int))


hull = region(824, 778, 938, 786)
panel = region(875, 764, 897, 772)
glass = panel[(panel[:, :, 1] > panel[:, :, 0] * 1.08) & (panel[:, :, 1] > 45)]
# The roof, rubber rubbing strake, glazing and the outline of the
# outboard cowl were traced by hand. The pale disturbed water in this
# frame continues right from the outboard until about column 1,265.
result = dict(
    rim=rim,
    rail=[[811, 783.2], [825, 784], [858, 785], [896, 786.5], [929, 787.5], [962, 789]],
    roof=[[855, 761], [859, 759], [917, 759], [916, 761]],
    windows=[[863, 880], [880.9, 892], [893, 908], [909, 915]],
    windscreen=[[848, 773], [861, 762], [863, 762], [853, 773]],
    motor=[
        [954, 778],
        [959, 774],
        [966, 774],
        [971, 778],
        [972, 783],
        [968, 790],
        [956, 790],
        [954, 787],
    ],
    wake=[972, 1265],
    hull=rgb(hull[gold(hull)]),
    glass=rgb(glass),
)
assert len(rim) >= 12 and len(glass) > 100
print(result)
(dest / "launch-profile.json").write_text(
    json.dumps(result, separators=(",", ":")) + "\n"
)
