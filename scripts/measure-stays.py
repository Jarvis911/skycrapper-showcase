"""Measure the 56 bright lines in the archived side photograph of Ba Son.

The manual initial intercepts and slopes refer to the 1350 x 900 reference
grid used in bridge-photo.json. Sample the full photograph along each
candidate line. Save numerical fits only. Near and far lines meet the
same station on opposite sides of the deck.
"""

from pathlib import Path
import sys, json, hashlib
import numpy as np
from PIL import Image
from scipy.optimize import minimize
from scipy.ndimage import gaussian_filter1d, map_coordinates

path = Path(sys.argv[1])
digest = hashlib.sha256(path.read_bytes()).hexdigest()
assert digest == "3469694ae833c14df24986abe3d5b45a51e75cd76f98831dc4802547c500a5df"
raw = np.asarray(Image.open(path).convert("RGB"), dtype=np.float32)
assert raw.shape == (2080, 3120, 3)
fac = raw.shape[1] / 1350
# Normalise local luminance contrast across bright sky and shaded walls.
I = raw.mean(2)
light = gaussian_filter1d(I, 1.0, axis=0) - gaussian_filter1d(I, 4.2, axis=0)
high = np.clip(light / np.sqrt(gaussian_filter1d(light**2, 6, axis=0) + 1.6), -2.8, 2.8)

# Measured shaft centre points and upper edges of the approach deck.
deck = np.array(
    [
        [0, 697],
        [92, 693],
        [181, 691],
        [304, 689],
        [455, 688],
        [570, 689],
        [697, 693],
        [826, 695],
        [975, 700],
        [1110, 705],
        [1220, 710],
        [1330, 715],
        [1410, 720],
    ]
)
guide = np.array(
    [
        [826, 705],
        [830, 653],
        [837, 604],
        [848, 553],
        [860, 503],
        [874, 455],
        [890, 409],
        [906, 361],
        [920, 316],
        [937, 277],
        [949, 250],
    ]
)


def axis(v):
    return np.interp(v, guide[::-1, 1], guide[::-1, 0])


def cutline(left, m, b):
    x0 = 815 if left else 920
    y = 450
    for _ in range(31):
        x = axis(y)
        y = (x - x0) * m + b
    return float(axis(y)), float(y)


def sample(left, m, b, r=2.6):
    ref = 815 if left else 920
    x = np.arange(0 if left else 820, 970 if left else 1350, 0.77)
    y = (x - ref) * m + b
    valid = (y < 695 + (np.maximum(x - 670, 0) * 0.031)) & (
        (x < axis(y) - 21) if left else (x > axis(y) + 21)
    )
    x = x[valid]
    if not len(x):
        return [m, b, 0, 0]
    y = y[valid]
    cx = x.mean()
    width = np.ptp(x)

    def score(z):
        alt = y + ((x - cx) * z[0] / width * 2 + z[1])
        vals = map_coordinates(high, [alt * fac - 0.5, x * fac - 0.5], order=1)
        return -np.mean(vals) + np.dot(z, z) * 0.004

    opt = minimize(
        score,
        [0.0, 0.0],
        bounds=[(-r, r)] * 2,
        method="Powell",
        options={"maxiter": 60, "xtol": 0.005},
    )
    a, e = opt.x
    return [m + 2 * a / width, b + e + (ref - cx) * 2 * a / width, -score(opt.x), width]


L1 = [
    327.5,
    350.5,
    374,
    397.5,
    421,
    446,
    470.5,
    496,
    521,
    547.5,
    574,
    600.5,
    628,
    655.5,
]
L2 = [
    333.5,
    357,
    380.5,
    404,
    428.5,
    452.5,
    477.5,
    502,
    527.5,
    553,
    579,
    605.5,
    631.5,
    658.5,
]
R1 = [256.5, 299.5, 340, 379.5, 417.5, 454.5, 490.5, 526, 560, 593, 625, 656, 686, 715]
R2 = [
    263,
    307,
    348.5,
    388.5,
    427.5,
    465,
    501.5,
    536.5,
    570.5,
    603,
    634.5,
    664.5,
    693,
    721,
]
M1 = [
    0.986,
    0.968,
    0.953,
    0.938,
    0.926,
    0.911,
    0.899,
    0.881,
    0.866,
    0.851,
    0.836,
    0.821,
    0.803,
    0.791,
]
M2 = [
    1.03,
    1.013,
    0.995,
    0.977,
    0.959,
    0.941,
    0.923,
    0.905,
    0.887,
    0.869,
    0.851,
    0.837,
    0.815,
    0.796,
]


def fit(j, i, b):
    m = (
        (-0.433 if j == 0 else -0.447 + 0.0006 * i)
        if j < 2
        else (M1 if j == 2 else M2)[i]
    )
    m, b, s, n = sample(j < 2, m, b)
    x, y = cutline(j < 2, m, b)
    ref = 815 if j < 2 else 920
    u = ref + (697 - b) / m
    for _ in range(12):
        u = ref + (np.interp(u, deck[:, 0], deck[:, 1]) - b) / m
    assert s > 0.5 and n > 38 and 822 < x < 951 and 255 < y < 673
    return [
        round(float(k), p) for k, p in zip([x, y, u, m, b, s, n], [2, 2, 2, 5, 2, 2, 1])
    ]


lines = [
    [fit(j, i, b) for i, b in enumerate(rows)]
    for j, rows in enumerate([L1, L2, R1, R2])
]
out = dict(
    sourceSHA256=digest,
    shaft=guide.tolist(),
    deck=deck.tolist(),
    order=["westNear", "westFar", "eastNear", "eastFar"],
    referenceX=[815, 815, 920, 920],
    columns=[
        "shaftU",
        "shaftV",
        "deckU",
        "slope",
        "vAtReferenceX",
        "contrast",
        "sampleWidth",
    ],
    lines=lines,
)
target = Path(__file__).resolve().parents[1] / "src/scene/bridge-stays.json"
target.write_text(json.dumps(out, separators=(",", ":")) + "\n")
print(
    target,
    "sections",
    sum(map(len, lines)),
    "minimum normalised response",
    min(t[5] for seq in lines for t in seq),
)
