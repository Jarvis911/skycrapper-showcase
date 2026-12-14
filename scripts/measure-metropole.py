"""Fit the visible Metropole façades to the calibrated photograph grids.
No photographs are stored in the output. End wall traces are horizontal
scan-line locations of the glass / cement transition in the two Maison
Office images. Each visible face has its own local coordinate system. The
slab pitch counts visible repeats, not floors or units in a building.
"""

from pathlib import Path
from math import hypot, cos, sin
import json
import numpy as np

folder = Path(__file__).resolve().parents[1] / "src/scene"
site = json.loads((folder / "mapped.json").read_text())["shapes"]
photo = json.loads((folder / "facade-photos.json").read_text())


def normalized(values):
    return [round(float(v), 4) for v in values]


def contour(anchor, ground, roof, marks):
    x1, x2 = anchor
    return [
        [round((ground - v) / (ground - roof), 4), round((u - x1) / (x2 - x1), 4)]
        for v, u in reversed(marks)
    ]


# Northern wing at left of The Hallmark in the front elevation. The fixed
# edge of the grey return is at u=250, with a pale reveal at 253..262.
northern = contour(
    [206, 284],
    618,
    361,
    [
        (370, 232),
        (392, 231),
        (414, 230),
        (436, 226),
        (458, 222),
        (480, 219),
        (502, 215),
        (524, 211),
        (535, 210),
        (546, 210),
        (557, 211),
        (568, 213),
        (579, 216),
        (590, 217),
        (601, 219),
        (612, 221),
    ],
)
# The diagonal view shows the opposite hand on the other block. Here
# the fixed edge is at u=264, and the return starts closest to the river.
southern = contour(
    [250, 308],
    585,
    377,
    [
        (381, 289),
        (403, 289),
        (414, 290),
        (436, 293),
        (458, 296),
        (480, 300),
        (502, 303),
        (513, 305),
        (524, 305),
        (535, 304),
        (546, 303),
        (557, 301),
        (568, 302),
    ],
)

# The relative positions of the projecting balcony stacks are measured
# on the long elevation of 1347034687 facing the court. Invert perspective
# between its two ends using the calibrated camera depths.
a, b, c, t, f, h = photo["diagonal"]["camera"]
p = site["1347034687"]["ring"]


def depth(q):
    x, z = q
    return (x - a) * cos(t) + (z - c) * sin(t)


d0, d1 = map(depth, [p[3], p[2]])


def along(u):
    q = (u - 307) / (405 - 307)
    return q * d0 / ((1 - q) * d1 + q * d0)


def levels(bounds, marks):
    lo, hi = bounds
    step = float(np.median(np.diff(marks)))
    return dict(
        pitch=round(step, 2),
        slabs=normalized([(lo - v) / (lo - hi) for v in reversed(marks)]),
    )


opera = levels(
    (696, 294),
    [
        347,
        376,
        392,
        410,
        427,
        444,
        461,
        478,
        495,
        512,
        529,
        546,
        564,
        581,
        598,
        615,
        632,
        650,
        667,
    ],
)
crest = levels(
    (475, 140),
    [
        200,
        215,
        230,
        245,
        260,
        275,
        291,
        306,
        321,
        335,
        351,
        366,
        381,
        396,
        411,
        426,
        441,
        455,
    ],
)
result = {
    "north": dict(
        edge=northern, fixed=normalized([(u - 206) / 78 for u in (250, 253, 262)])
    ),
    "south": dict(
        edge=southern, fixed=normalized([(u - 250) / 58 for u in (274, 271, 264)])
    ),
    "opera": {
        **opera,
        "bays": [
            normalized([along(l), along(r)])
            for l, r in [(310, 326), (329, 344), (362, 380), (385, 402)]
        ],
    },
    "crest": {
        **crest,
        "end": normalized([(u - 1135) / 79 for u in [1149, 1164, 1175, 1198, 1203]]),
    },
}
(folder / "metropole-profiles.json").write_text(
    json.dumps(result, separators=(",", ":")) + "\n"
)
