"""Fit observed road users and light streaks to the mapped approach.

Use 1500px-wide originals at their reference resolution. Endpoints are
image observations, not counts or positions of present-day traffic.
"""

from pathlib import Path
from math import sin, cos, hypot, atan2
import json
import numpy as np
from scipy.optimize import minimize_scalar

root = Path(__file__).resolve().parents[1] / "src/scene"
site = json.loads((root / "mapped.json").read_text())
frames = json.loads((root / "photography.json").read_text())
lines = {j["id"]: j["path"] for j in site["lines"]}


def axis(keys):
    a, b = zip(*sorted(q for j in keys for q in lines[j]))
    return lambda x: np.interp(x, a, b)


north = axis([732231389, 321564423])
south = axis([886167519, 1531738346, 321564421])


def mid(x):
    return (north(x) + south(x)) / 2


def deck(x):
    e = 0.18
    r = max(0, min(1, (x - 133.165) / (331 - 133.165)))
    if r < e:
        q = r * r / (2 * e * (1 - e))
    elif r > 1 - e:
        q = 1 - (1 - r) ** 2 / (2 * e * (1 - e))
    else:
        q = (r - e / 2) / (1 - e)
    return 0.04 + 12.35 * q


def error(frame, x, y, z, u, v):
    cx, cy, cz, t, f, h = frames[frame]["camera"]
    dx = x - cx
    dz = z - cz
    d = dx * cos(t) + dz * sin(t)
    if d < 1:
        return 9999
    return hypot(
        750 + frames[frame]["shift"] + f * (dz * cos(t) - dx * sin(t)) / d - u,
        h + f * (cy - y) / d - v,
    )


def locate(frame, u, v, offset, y):
    def score(x):
        return error(frame, x, deck(x) + y, mid(x) + offset, u, v)

    result = minimize_scalar(score, method="bounded", bounds=(-95, 435))
    return [round(float(result.x), 1), round(float(result.fun), 1)]


# Lane numbers are observations, + on the carriageway to District 1.
# Retain only discernible, spatially separated vehicles.
corner = [
    (412, 645, 3),
    (396, 624, 3),
    (380, 589, 3),
    (329, 577, 2),
    (328, 566, 2),
    (348, 569, 3),
    (344, 559, 3),
    (330, 547, 3),
    (323, 542, 3),
    (312, 534, 3),
    (299, 514, 2),
    (297, 510, 2),
    (231, 579, -3),
    (230, 575, -3),
    (248, 530, -3),
    (244, 523, -3),
    (252, 513, -3),
    (252, 499, -3),
    (260, 524, -2, "car"),
    (230, 569, -3),
    (204, 607, -3),
    (273, 506, -1, "car"),
    (447, 793, 2),
]


def lane(i):
    return (1 if i > 0 else -1) * [0, 2.06, 5.42, 8.75][abs(i)]


day = []
for u, v, i, *vehicle in corner:
    a = lane(i)
    x, e = locate("corner", u, v, a, 0)
    if e > 22:
        continue
    day.append(dict(uv=[u, v], x=x, lane=a, error=e, kind="car" if vehicle else "bike"))

# Long exposures in 0323.jpg. Use the endpoints of a visible trace rather
# than an assumed speed or an invented animation loop. The fitted longitudinal
# extent is an optical streak, not a surveyed vehicle length.
dusk = [
    (423, 934, 443, 956, -3),
    (449, 966, 467, 984, -2),
    (446, 984, 471, 1012, -3),
    (511, 956, 549, 990, -1),
    (506, 998, 541, 1028, -2),
    (524, 1040, 554, 1070, -3),
    (409, 906, 423, 922, -3),
    (343, 828, 361, 849, -3),
    (336, 787, 356, 802, -1),
    (281, 751, 296, 765, -2),
    (278, 740, 292, 753, -1),
    (229, 733, 244, 747, -3),
    (223, 699, 235, 714, -2),
    (194, 663, 205, 676, -2),
    (174, 648, 181, 658, -2),
    (161, 633, 166, 640, -3),
    (153, 616, 158, 624, -2),
    (142, 613, 148, 620, -3),
    (140, 597, 145, 603, -2),
    (595, 960, 639, 990, 1),
    (559, 901, 591, 920, 2),
    (481, 841, 501, 854, 1),
    (450, 801, 473, 816, 2),
    (397, 796, 414, 808, 1),
    (309, 707, 321, 716, 3),
    (278, 696, 286, 701, 2),
    (254, 679, 263, 686, 3),
    (233, 651, 241, 656, 3),
    (213, 651, 219, 657, 1),
    (213, 635, 220, 641, 3),
    (193, 629, 202, 636, 2),
    (181, 621, 188, 625, 2),
    (156, 597, 162, 602, 3),
]
night = []
for u, v, j, k, i in dusk:
    a = lane(i)
    x, e = locate("tower", u, v, a, 0.69)
    y, r = locate("tower", j, k, a, 0.69)
    if max(e, r) > 26 or not 0.5 < abs(x - y) < 60:
        continue
    night.append(dict(uv=[u, v, j, k], start=x, end=y, lane=a, error=max(e, r)))


# Stationary cars on Trần Bạch Đằng and the crossing remain on the
# observed street. Minimise distance on each mapped polyline.
def nearest(view, u, v, key, side=0):
    options = []
    for (x, z), (r, s) in zip(lines[key], lines[key][1:]):
        a = atan2(z - s, r - x)

        def coords(t):
            return x + (r - x) * t + side * sin(a), z + (s - z) * t + side * cos(a)

        def score(t):
            X, Z = coords(t)
            return error(view, X, 0.1, Z, u, v)

        m = minimize_scalar(score, bounds=(0, 1), method="bounded")
        options.append([m.fun, *coords(m.x), a])
    return [round(float(q), 3) for q in min(options)]


stationary = []
for view, u, v, key, offset, color in [
    ("corner", 1299, 669, 732220096, 2.85, "#e1e1d9"),
    ("tower", 917, 900, 454227961, 2.9, "#222328"),
    ("tower", 832, 835, 1242125860, -1.45, "#37693d"),
    ("tower", 644, 914, 1288251426, 1.42, "#e5e4da"),
    ("tower", 1142, 692, 1242125860, 0.0, "#2b2930"),
]:
    e, x, z, a = nearest(view, u, v, key, offset)
    print(view, key, x, z, e)
    if e < 34:
        stationary.append(
            dict(
                view=view, uv=[u, v], way=key, x=x, z=z, heading=a, color=color, error=e
            )
        )

print(
    "vehicles",
    len(day),
    "median/max px",
    np.median([a["error"] for a in day]),
    max(a["error"] for a in day),
)
print(
    "streaks",
    len(night),
    "median/max px",
    np.median([a["error"] for a in night]),
    max(a["error"] for a in night),
)
(root / "street-observations.json").write_text(
    json.dumps(dict(day=day, night=night, stationary=stationary), separators=(",", ":"))
    + "\n"
)
