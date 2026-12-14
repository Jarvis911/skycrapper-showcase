"""Classify visible glow by groups of bays in the 23 Jan 2024 photograph.
This is a record of illumination at 18:15. It does not describe occupants
or lease status. No pixel values, source image or individual office plan
are distributed. Run after extract-local.py and register-photos.py.
"""

import hashlib, json, sys
from pathlib import Path
from math import sin, cos
import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates

root = Path(__file__).resolve().parents[1] / "src/scene"
image = Path(sys.argv[1])
assert (
    hashlib.sha256(image.read_bytes()).hexdigest()
    == "225b4634b9aaab37e8df3e8ce5872ff569e20cc4e22dc8500425a7b49cb6f98a"
)
raw = np.asarray(Image.open(image).convert("RGB"))
assert raw.shape == (1071, 1500, 3)
site = json.loads((root / "mapped.json").read_text())["shapes"]
camera = json.loads((root / "photography.json").read_text())["tower"]
cx, _, cz, yaw, _, _ = camera["camera"]


def edges(id):
    q = site[str(id)]["ring"]
    return (
        q[::-1]
        if sum(x * b - z * a for (x, z), (a, b) in zip(q, q[1:] + q[:1])) > 0
        else q
    )


hall, base, mett = 1518796651, 1518796652, 1518796654
# End jambs in the photo. Each row runs along the corresponding OSM
# perimeter edge. Use the two limits on the illuminated glass, excluding
# the parapet and planters screening the base of the upper wall.
panes = [
    (hall, 3, [487, 243, 666], [510, 225, 676]),
    (hall, 5, [507, 225, 676], [643, 127, 719]),
    (hall, 6, [643, 127, 719], [691, 164, 702]),
    (hall, 8, [702, 165, 707], [783, 226, 680]),
    (base, 4, [450, 680, 741], [614, 735, 839]),
    (base, 5, [614, 735, 839], [669, 738, 837]),
    (base, 6, [669, 738, 837], [810, 693, 755]),
    (mett, 3, [718, 393, 692], [841, 365, 719]),
    (mett, 4, [841, 365, 719], [851, 363, 721]),
    (mett, 5, [851, 363, 721], [906, 393, 693]),
]


def measure(way, i, start, end):
    q = edges(way)
    a, b = np.asarray(q[i]), np.asarray(q[(i + 1) % len(q)])
    rows = {hall: 26, base: 4, mett: 23}[way]
    bays = round(np.linalg.norm(b - a) / 1.51)

    def depth(p):
        return (p[0] - cx) * cos(yaw) + (p[1] - cz) * sin(yaw)

    # Average groups at least three bays wide when the projection allows.
    groups = max(1, round(bays / 3))
    marks = []
    for j in range(rows):
        labels = []
        for g in range(groups):
            tx, ty = np.meshgrid(
                (g + np.linspace(0.035, 0.965, 19)) / groups,
                (j + np.linspace(0.16, 0.989, 21)) / rows,
            )
            scale = tx * depth(b) / ((1 - tx) * depth(a) + tx * depth(b))
            u = start[0] + scale * (end[0] - start[0])
            v = ((1 - ty) * start[2] + ty * start[1]) * (1 - scale) + (
                (1 - ty) * end[2] + ty * end[1]
            ) * scale
            # Remove overlap with the upper Hallmark, podium roof and
            # signage. Unobserved bays retain a negative classification.
            if (
                way == mett
                and (u.mean() < 787 or v.mean() > 665)
                or way == hall
                and i == 6
                and v.mean() < 185
            ):
                labels.append("-")
                continue
            block = np.stack(
                [map_coordinates(raw[:, :, c], [v, u], order=1) for c in range(3)],
                axis=2,
            ).astype(float)
            lum = block @ np.array([0.262, 0.661, 0.077])
            # Clear skyline above the reflected roof edge on R12. Hue
            # and brightness in this region are mostly reflected sky.
            sky = (
                way == hall
                and i in [3, 5]
                and v.mean() < 468 - 0.337 * (u.mean() - 487)
            )
            bright = lum >= 155
            if bright.mean() < 0.018 or np.percentile(lum, 87) < 83:
                labels.append("a" if sky else "0")
                continue
            amount = (
                1
                + int(bright.mean() >= 0.081)
                + int(bright.mean() >= 0.185)
                + int(bright.mean() >= 0.33)
            )
            if sky:
                labels.append("abcde"[amount])
                continue
            warm = np.median(block[:, :, 0][bright] - block[:, :, 2][bright]) > 28
            labels.append(str(amount + (4 if warm else 0)))
        marks.append("".join(labels))
    return dict(bays=bays, ends=[start, end], levels=marks)


out = {}
for way, i, l, r in panes:
    rec = measure(way, i, l, r)
    out[str(way) + "/" + str(i)] = rec
    print(way, i, " ".join(rec["levels"][:9]))
(root / "window-bands.json").write_text(json.dumps(out, separators=(",", ":")) + "\n")
