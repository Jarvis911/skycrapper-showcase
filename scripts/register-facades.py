"""Fit two undated external photographs to mapped facade corners.

Upright verticals, off-axis horizon and independent horizontal scale allow
for the two edited photo aspect ratios. The deck intersection hidden behind
the mast and podium is not used as a photographic corner.
"""

from pathlib import Path
import json, numpy as np
from math import sin, cos
from scipy.optimize import least_squares

root = Path(__file__).resolve().parents[1] / "src/scene"
s = json.loads((root / "mapped.json").read_text())["shapes"]


def source(id, rows):
    return [
        [s[str(id)]["ring"][i][0], h, s[str(id)]["ring"][i][1], u, v]
        for i, h, u, v in rows
    ]


hall = 1518796651
base = 1518796652
mett = 1518796654
pod = 1518796657
pairs = (
    source(
        hall,
        [
            (6, 120, 491, 186),
            (7, 120, 552, 186),
            (8, 120, 553, 182),
            (9, 120, 696, 182),
            (6, 19, 490, 714),
            (9, 19, 696, 718),
        ],
    )
    + source(
        base,
        [
            (0, 19, 705, 725),
            (1, 19, 476, 725),
            (2, 19, 457, 720),
            (0, 0, 704, 813),
            (1, 0, 476, 811),
            (2, 0, 457, 805),
        ],
    )
    + source(
        mett,
        [
            (0, 97, 1037, 303),
            (1, 97, 844, 303),
            (0, 19, 1036, 719),
            (1, 19, 844, 718),
            (3, 97, 776, 337),
        ],
    )
    + source(
        pod,
        [(0, 19, 1104, 739), (1, 19, 795, 733), (0, 0, 1103, 834), (1, 0, 796, 828)],
    )
    + [[323.45, 113, -45.9, 481, 390]]
)
pairs2 = (
    source(
        hall,
        [
            (6, 120, 467, 205),
            (7, 120, 504, 200),
            (8, 120, 505, 196),
            (9, 120, 621, 181),
            (0, 120, 736, 245),
            (6, 19, 468, 690),
            (9, 19, 621, 718),
        ],
    )
    + source(
        base,
        [
            (0, 19, 608, 731),
            (1, 19, 454, 695),
            (2, 19, 439, 688),
            (0, 0, 608, 828),
            (1, 0, 454, 770),
            (2, 0, 439, 760),
        ],
    )
    + source(
        mett,
        [
            (0, 97, 949, 279),
            (1, 97, 745, 295),
            (0, 19, 947, 756),
            (1, 19, 745, 731),
            (6, 97, 979, 311),
        ],
    )
    + source(
        pod, [(0, 19, 997, 786), (1, 19, 683, 747), (0, 0, 997, 885), (1, 0, 684, 842)]
    )
)


def project(p, x, y, z):
    cx, cy, cz, t, f, h, *sx = p
    d = (x - cx) * cos(t) + (z - cz) * sin(t)
    return np.array(
        [
            600
            + f * (sx[0] if sx else 1) * ((z - cz) * cos(t) - (x - cx) * sin(t)) / d,
            h + f * (cy - y) / d,
        ]
    )


def fit(pairs, seed):
    def deltas(p):
        return np.array([project(p, x, y, z) - [u, v] for x, y, z, u, v in pairs])

    r = least_squares(lambda p: deltas(p).ravel(), seed, loss="soft_l1", f_scale=8)
    norm = np.linalg.norm(deltas(r.x), axis=1)
    print(
        len(pairs), "points, median / max", float(np.median(norm)), float(np.max(norm))
    )
    return dict(
        width=1200,
        height=900,
        camera=np.round(r.x[:6], 7).tolist(),
        stretch=round(float(r.x[6]), 7),
        controls=pairs,
        median=round(float(np.median(norm)), 2),
        maximum=round(float(np.max(norm)), 2),
    )


path = "https://maisonoffice.vn/en/wp-content/uploads/2023/01/"
result = {}
for name, file, points, seed in [
    (
        "front",
        "the-hallmark-tran-bach-dang-thu-thiem.jpg",
        pairs,
        [-176, 67, 0, 0, 773, 459, 1.0],
    ),
    (
        "diagonal",
        "toa-nha-van-phong-the-hallmark.jpg",
        pairs2,
        [-214, 63, 118, -0.5, 970, 447, 1.0],
    ),
]:
    print(name)
    result[name] = {"image": path + file, **fit(points, seed)}
(root / "facade-photos.json").write_text(
    json.dumps(result, separators=(",", ":")) + "\n"
)
