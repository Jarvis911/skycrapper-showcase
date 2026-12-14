"""Fit observed road users and light streaks to the mapped approach.

Use 1500px-wide originals at their reference resolution. Endpoints are
image observations, not counts or positions of present-day traffic.
"""

from pathlib import Path
from math import sin, cos, hypot, atan2
import json
import numpy as np
from scipy.optimize import minimize_scalar, least_squares

root = Path(__file__).resolve().parents[1] / "src/scene"
site = json.loads((root / "mapped.json").read_text())
frames = json.loads((root / "photography.json").read_text())
lines = {j["id"]: j["path"] for j in site["lines"]}


def axis(keys):
    a, b = zip(*sorted(q for j in keys for q in lines[j]))
    return lambda x: np.interp(x, a, b)


north = axis([732231389, 321564423])
south = axis([886167519, 1531738346, 321564421])


def midpoint(x):
    return (north(x) + south(x)) / 2


# The street centre follows the line of lamp poles. Carriageway ways
# diverge at the intersection and do not bisect the physical median.
bases = [[x, z] for i, x, z in site["street_lamp"] if 10837913626 <= i <= 10837913631]
fit = np.polyfit(*np.array(bases).T, 1)
assert len(bases) == 6 and max(abs(np.polyval(fit, x) - z) for x, z in bases) < 0.32
median = [[x, round(float(np.polyval(fit, x)), 4)] for x in (-49, 52)]
approach = [(-101, midpoint(-101)), *median, (133.165, midpoint(133.165))]


def mid(x):
    if -101 < x < 133.165:
        return np.interp(x, *zip(*approach))
    return midpoint(x)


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


def residual(frame, x, y, z, u, v):
    cx, cy, cz, t, f, h = frames[frame]["camera"]
    dx = x - cx
    dz = z - cz
    d = dx * cos(t) + dz * sin(t)
    if d < 1:
        return 9999, 9999
    return (
        750 + frames[frame]["shift"] + f * (dz * cos(t) - dx * sin(t)) / d - u,
        h + f * (cy - y) / d - v,
    )


def error(*args):
    return hypot(*residual(*args))


def locate(frame, u, v, offset, y):
    def score(x):
        return error(frame, x, deck(x) + y, mid(x) + offset, u, v)

    result = minimize_scalar(score, method="bounded", bounds=(-95, 500))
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


# Only the carriageway is unambiguous in several parts of the long
# exposure. Fit both endpoints to one lateral offset in each possible
# lane. Give a weak preference to the visually assigned lane. Keep a
# half-car clearance to the median and the outside kerb.
def fit_trace(uv, reading):
    sign = 1 if reading > 0 else -1

    def xy(x, offset, u, v):
        return residual("tower", x, deck(x) + 0.69, mid(x) + offset, u, v)

    choices = []
    for j in range(1, 4):
        a = lane(sign * j)

        def cost(params):
            x, y, w = params
            return [
                *xy(x, w, *uv[:2]),
                *xy(y, w, *uv[2:]),
                (w - a) * 3.0,
                2.5 * (j - abs(reading)),
            ]

        seed = [locate("tower", *pair, a, 0.69)[0] for pair in [uv[:2], uv[2:]]]
        best = least_squares(
            cost, [*seed, a], bounds=([-95, -95, a - 0.79], [500, 500, a + 0.79])
        )
        choices.append((best.cost, best.x))
    _, p = min(choices, key=lambda q: q[0])
    x, y, w = (round(float(p[0]), 1), round(float(p[1]), 1), round(float(p[2]), 2))
    e = max(hypot(*xy(x, w, *uv[:2])), hypot(*xy(y, w, *uv[2:])))
    return dict(uv=uv, start=x, end=y, lane=w, error=round(e, 1))


night = []
for *uv, i in dusk:
    obs = fit_trace(uv, i)
    if obs["error"] <= 26 and 0.5 < abs(obs["start"] - obs["end"]) < 60:
        night.append(obs)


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

# Compare the arm endpoints in the R12 panorama. At the centre pole
# the arms point along the view, so only the height is useful there.
poles = {i: (x, z) for i, x, z in site["street_lamp"]}
cx, cy, cz, t, f, h = frames["elevation"]["camera"]
readings = []
for node, bottom, top in [
    (10837913629, 523, 333),
    (10837913630, 523, 333),
    (10837913631, 523, 335),
]:
    x, z = poles[node]
    d = (x - cx) * cos(t) + (z - cz) * sin(t)
    readings.append([node, bottom, top, round(float(d * (bottom - top) / f), 2)])
x, z = poles[10837913629]


def lateral(u):
    q = (u - 750) / f
    return cz + (x - cx) * (q * cos(t) + sin(t)) / (cos(t) - q * sin(t))


height = round(float(np.median(np.array(readings)[:, 3])), 2)
half = round(abs(lateral(222) - lateral(291)) * 0.5, 2)
assert 11 < height < 13 and 1.8 < half < 2.6
# Centre of the fixture to the far tip. The trace is in the 788 x 1050
# reference grid of ThapCauThuThiem2.jpg. Mirror the right arm.
arm = dict(
    median=median,
    bases=bases,
    observations=readings,
    top=height,
    reach=half,
    row=[222, 291],
    tip=[670, 445],
    pole=561,
    brace=[[561, 527], [568, 509], [577, 491], [588, 476], [601, 462], [616, 453]],
    arm=[[561, 483], [577, 472], [596, 461], [616, 453], [646, 448]],
)
print("Median lamps", arm)
(root / "bridge-lamps.json").write_text(json.dumps(arm, separators=(",", ":")) + "\n")
