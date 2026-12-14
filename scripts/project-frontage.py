"""Ground registration of The Hallmark's January 2024 approach photo.
Run with Python 3 and NumPy. Coordinates are read at 1500 x 966 pixels.
The image itself is not distributed. Tree bases obscured by a hedge or
another tree are approximate. The final points follow the street verges.
"""

from pathlib import Path
import json
import numpy as np

root = Path(__file__).resolve().parents[1] / "src/scene"
site = json.loads((root / "mapped.json").read_text())
base = site["shapes"]["1518796652"]["ring"]
controls = [(682, 772, 2), (810, 780, 1), (447, 585, 3), (1028, 641, 0)]
a = []
b = []
for u, v, k in controls:
    x, z = base[k]
    a.extend([[x, z, 1, 0, 0, 0, -u * x, -u * z], [0, 0, 0, x, z, 1, -v * x, -v * z]])
    b.extend([u, v])
matrix = np.linalg.inv(np.append(np.linalg.solve(a, b), 1).reshape(3, 3))


def ground(u, v):
    x, z, w = matrix @ [u, v, 1]
    return float(x / w), float(z / w)


# Pixel positions on the approach, sidewalk, median and corner planters.
rows = [
    [
        (556, 784),
        (521, 729),
        (496, 693),
        (466, 665),
        (430, 636),
        (375, 580),
        (353, 560),
        (344, 545),
    ],
    [
        (968, 801),
        (1066, 723),
        (1105, 696),
        (1164, 650),
        (1200, 628),
        (1235, 611),
        (1263, 599),
        (1296, 583),
        (1332, 563),
    ],
    [(1188, 763), (1224, 702), (1274, 648), (1300, 626), (1333, 609), (1364, 589)],
    [
        (55, 839),
        (83, 776),
        (109, 704),
        (144, 673),
        (187, 599),
        (201, 577),
        (211, 558),
        (219, 538),
    ],
    [(685, 803), (798, 806), (908, 736), (1112, 634)],
]
lane = next(l["path"] for l in site["lines"] if l["id"] == 1242125860)


def snap(i, x, z):
    if i in [0, 3]:
        return x, np.clip(z, -29, -28) if i == 0 else np.clip(z, -58, -56.8)
    if i in [1, 2]:
        centre = np.interp(z, [p[1] for p in lane[::-1]], [p[0] for p in lane[::-1]])
        return centre + (4.6 if i == 1 else -4.5), z
    return x, z


out = {
    "image": "https://thehallmark.vn/wp-content/uploads/2025/10/DJI_20240120074226_0159_D.jpg",
    "rows": [
        [[round(float(k), 2) for k in snap(i, *ground(*p))] for p in row]
        for i, row in enumerate(rows)
    ],
}
(root / "frontage.json").write_text(json.dumps(out, indent=2) + "\n")
