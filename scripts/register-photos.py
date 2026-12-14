"""Calibrate three level-camera photographs published in the Hallmark gallery.
Coordinates of visible architectural control points were read at the image
sizes below. These are photo estimates. No source pixels are redistributed.
Use numpy and scipy. Run after extract-local.py.
"""

from pathlib import Path
from math import cos, sin
import json
import numpy as np
from scipy.optimize import least_squares

dest = Path(__file__).resolve().parents[1] / "src/scene"
site = json.loads((dest / "mapped.json").read_text())
origin = "https://thehallmark.vn/wp-content/uploads/2025/10/"
pairs = [
    # Hallmark high roof, podium corners and street
    (-29.52, 120, -18.72, 643, 127),
    (-32.56, 120, 16.59, 783, 226),
    (32.18, 120, -17.29, 488, 243),
    (-32.84, 0, -24.66, 613, 839),
    (-38.84, 0, -18.92, 665, 837),
    (34.1, 0, -24.48, 450, 741),
    (-39.68, 0, 16.59, 810, 755),
    (-38.84, 19, -18.92, 669, 738),
    (-32.84, 19, -24.66, 614, 735),
    (34.1, 19, -24.48, 450, 680),
    (-39.68, 19, 16.59, 810, 693),
    (-34.7, 97, 42.26, 851, 363),
    (-34.78, 97, 74, 906, 393),
    (323.45, 113, -45.9, 161, 449),
    (351, 12.52, -46, 153, 591),
    (163, 469.5, 2068, 1095, 435),
    # East end of the northern Opera tower where it meets the podium. The
    # far-left anchor constrains the optical centre of this asymmetric crop.
    (72.84, 19, -72.17, 49, 700),
]


def project(p, x, y, z):
    cx, cy, cz, t, f, h, *offset = p
    d = (x - cx) * cos(t) + (z - cz) * sin(t)
    return np.array(
        [
            750
            + (offset[0] if offset else 0)
            + f * ((z - cz) * cos(t) - (x - cx) * sin(t)) / d,
            h + f * (cy - y) / d,
        ]
    )


def invert(p, u, v, y=0):
    cx, cy, cz, t, f, h, *offset = p
    d = f * (cy - y) / (v - h)
    lateral = (u - 750 - (offset[0] if offset else 0)) * d / f
    return np.array(
        [cx + cos(t) * d - sin(t) * lateral, cz + sin(t) * d + cos(t) * lateral]
    )


def solve(pairs, seed):
    def residual(p):
        r = np.ravel([project(p, x, y, z) - [u, v] for x, y, z, u, v in pairs])
        # Narrow lamp arms are less precisely identifiable than corners.
        # Aerials use square pixels. Only allow a crop, as the adjustable
        # image width worsened independent roof measurements.
        for i, (_, y, *_) in enumerate(pairs):
            if y == 11.49:
                r[2 * i : 2 * i + 2] *= 0.75
        return r

    return least_squares(
        residual,
        seed,
        loss="soft_l1",
        f_scale=9 if len(seed) == 7 else 8,
    ).x


entry = [
    (-32.84, 0, -24.66, 682, 772),
    (-38.84, 0, -18.92, 810, 780),
    (34.1, 0, -24.48, 447, 585),
    (-39.68, 0, 16.59, 1028, 641),
    (-38.84, 19, -18.92, 810, 545),
    (-32.84, 19, -24.66, 683, 540),
    (34.1, 19, -24.48, 447, 502),
    (-39.68, 19, 16.59, 1028, 520),
    (-34.7, 97, 42.26, 1065, -5),
    (323.45, 113, -45.9, 277, 345),
    (351, 12.52, -46, 278, 485),
]


def register(name, controls, seed, height, image):
    cam = solve(controls, seed)
    residuals = [
        np.linalg.norm(project(cam, x, y, z) - [u, v]) for x, y, z, u, v in controls
    ]
    print(name, "median / maximum pixel residual", np.median(residuals), max(residuals))
    return dict(
        image=origin + image,
        width=1500,
        height=height,
        camera=cam[:6].round(6).tolist(),
        shift=round(float(cam[6]), 6) if len(cam) > 6 else 0,
        median=round(float(np.median(residuals)), 2),
        maximum=round(float(max(residuals)), 2),
        controls=controls,
    )


# Centre of the upper fork. Its level is read from the R12/deck
# measurements (12.29 - 38 * 2.30 / 109). The nearest standard is partly
# obstructed by the gantry and is excluded from both sets.
poles = {i: (x, z) for i, x, z in site["street_lamp"]}


def standards(uv):
    for j, (u, v) in enumerate(uv):
        x, z = poles[10837913630 - j]
        yield (x, 11.49, z, u, v)


pairs.extend(standards([(416, 759), (355, 727), (311, 702), (281, 686), (256, 673)]))
entry.extend(standards([(308, 608), (300, 558), (292, 536), (290, 524)]))
tower = register("tower", pairs, [-108, 49, -72, 1.0, 500, 540, 110], 1071, "0323.jpg")
corner = register(
    "corner",
    entry,
    [-67, 23, -49, 0.717, 551, 475, 0],
    966,
    "DJI_20240120074226_0159_D.jpg",
)

# The centre median is partly bare. Only tree crowns distinguishable from
# the asphalt in 0323.jpg are used. Snap lateral offsets to the curbs.
rows = [
    (
        732223025,
        5.5,
        [
            (921, 924),
            (942, 895),
            (953, 873),
            (984, 843),
            (1014, 825),
            (1035, 807),
            (1050, 789),
            (1078, 776),
            (1096, 760),
            (1119, 742),
            (1141, 728),
            (1174, 709),
        ],
    ),
    (
        732223025,
        -4.6,
        [
            (1010, 1001),
            (1021, 951),
            (1047, 912),
            (1064, 875),
            (1087, 836),
            (1103, 813),
            (1122, 793),
            (1144, 769),
            (1161, 749),
            (1189, 717),
        ],
    ),
]
trees = []
for way, offset, marks in rows:
    lane = next(line["path"] for line in site["lines"] if line["id"] == way)
    for u, v in marks:
        _, z = invert(tower["camera"] + [tower["shift"]], u, v)
        x = np.interp(z, [p[1] for p in lane], [p[0] for p in lane]) + offset
        trees.append([round(float(x), 2), round(float(z), 2)])
# Third view looks across R12. Visible tree base abscissas at 1500x669.
# Use the two podium chamfers as horizontal anchors. The interval is
# shortened slightly on the closer plane of the tree row.
side = [
    (34.1, 19, -24.48, 402, 238),
    (-32.84, 19, -24.66, 1050, 238),
    (34.1, 0, -24.48, 403, 399),
    (-32.84, 0, -24.66, 1049, 400),
    (30.27, 0, -44.37, 251, 523),
    (-2.64, 0, -44.11, 775, 523),
    (-31.03, 0, -44.14, 1204, 523),
    (33, 0, -31, 354, 449),
    (-33, 0, -31, 1091, 447),
]
elevation = register(
    "elevation",
    side,
    [0, 17, -86, 1.57, 590, 243],
    669,
    "DJI_20240120074546_0170_D-Panorama.jpg",
)
frontage = [
    [
        round(float(invert(elevation["camera"], u, 440)[0]), 2),
        round(float(invert(elevation["camera"], u, 440)[1]), 2),
    ]
    for u in [524, 603, 678, 775, 855, 934, 1016]
]
out = dict(
    tower=tower, corner=corner, elevation=elevation, verge=trees, frontage=frontage
)
(dest / "photography.json").write_text(json.dumps(out, separators=(",", ":")) + "\n")
