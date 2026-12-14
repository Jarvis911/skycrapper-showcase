"""Fit the April 2022 Ba Son side view using the OSM water mask.

Requires scipy and numpy. The 1350x900 grid is a scaled reference, not
the native image size. Landmark associations and water level are estimates.
© OpenStreetMap contributors, ODbL. No photograph is copied to the output.
"""

from math import cos, sin, hypot
from pathlib import Path
import json
import numpy as np
from scipy.optimize import least_squares, brentq

dest = Path(__file__).resolve().parents[1] / "src/scene"
district = json.loads((dest / "saigon.json").read_text())
waterfront = json.loads((dest / "waterfront.json").read_text())
near_bank = [
    xy
    for xy in waterfront["banks"]["289854266"]
    if -630 < xy[1] < 60 and 130 < xy[0] < 400
]
controls = [
    # Pylon foundation at the water, deck and crown
    [351, -1.85, -46, 826, 764],
    [351, 12.52, -46, 826, 695],
    [323.4, 113, -46, 950, 242],
    # Landmark 81 mast and roof
    [163, 469.5, 2068, 1129, 211],
    [163, 396.8, 2068, 1128, 286],
]
for i, u, v in [
    (365, 365, 461),
    (374, 242, 407),
    (381, 121, 336),
    (389, 15, 330),
    (378, 1291, 477),
]:
    roof, *xy = district["buildings"][i]
    controls.append([round(np.mean(xy[0::2])), roof, round(np.mean(xy[1::2])), u, v])


traces = json.loads((dest / "bridge-stays.json").read_text())
line = np.array(traces["lines"])
middle = line[:, :, :2].mean(0)
ratios = (705 - middle[:, 1]) / (705 - 250)
# These construction points regularise the fit. Report errors only for
# the ten manually chosen controls, never as independent measurements.
legs = np.array(
    [
        351 - (middle[:, 0] - 826) * 94.98 / 455,
        12.52 + 94.98 * ratios,
        np.full(14, -46.0),
    ]
)
bank = np.array(near_bank)
marks = np.array(controls)


def project(cam, x, y, z):
    a, b, c, yaw, f, h, shift, scale = cam
    dx = x - a
    dz = z - c
    d = dx * cos(yaw) + dz * sin(yaw)
    return np.array(
        [
            675 + shift + scale * f * (dz * cos(yaw) - dx * sin(yaw)) / d,
            h + f * (b - y) / d,
        ]
    )


def waterline(cam, u):
    x, y, z, t, f, h, shift, stretch = cam
    d = f * (y + 1.85) / (790 - h)
    lateral = (u - 675 - shift) * d / (f * stretch)
    return np.array(
        [x + cos(t) * d - sin(t) * lateral, z + sin(t) * d + cos(t) * lateral]
    )


def clearance(cam):
    distances = []
    for u in (811, 891, 972):
        x, z = waterline(cam, u)
        for (a, b), (c, d) in zip(near_bank, near_bank[1:]):
            if (b > z) != (d > z):
                distances.append(x - a - (z - b) * (c - a) / (d - b))
    return min(distances, default=-1) - 3


def solve(rows):
    def residual(cam):
        points = project(cam, *rows[:, :3].T).T - rows[:, 3:]
        controls = project(cam, *legs).T - middle
        u, v = project(cam, bank[:, 0], -1.85, bank[:, 1])
        # Limit lens corrections and preserve the visible water behind
        # the launch. The lens terms describe the published image crop.
        shore = np.maximum(v - 768, 0) * np.clip((1400 - u) / 50, 0, 1)
        return np.r_[
            points.ravel(),
            0.5 * controls.ravel(),
            cam[6] / 26,
            (cam[7] - 1) * 125,
            min(0, clearance(cam)) * 5,
            0.91 * shore,
        ]

    seed = [319, 7, -738, 1.473, 2960, 695, 0, 1]
    result = least_squares(residual, seed, ftol=1e-10, xtol=1e-10)
    assert result.success and 0 < result.x[1] < 35 and clearance(result.x) > 0
    return result.x


cam = solve(marks)
residuals = np.linalg.norm(project(cam, *marks[:, :3].T).T - marks[:, 3:], axis=1)
held_out = []
for i, point in enumerate(marks):
    fit = solve(np.delete(marks, i, axis=0))
    held_out.append(
        round(float(np.linalg.norm(project(fit, *point[:3]) - point[3:])), 2)
    )

# Invert each fitted deck intercept on the corresponding mapped
# carriageway edge. Average the near and far sides of each anchor pair.
site = json.loads((dest / "mapped.json").read_text())


def road(ids):
    x, z = zip(*sorted(q for r in site["lines"] if r["id"] in ids for q in r["path"]))
    return lambda a: np.interp(a, x, z)


north = road([732231389, 321564423])
south = road([886167519, 1531738346, 321564421])


def station(j, u):
    def target(x):
        z = (north(x) + south(x)) * 0.5 + (-11.72 if j % 2 == 0 else 11.72)
        return project(cam, x, 0, z)[0] - u

    return brentq(target, 165, 625)


deck = np.array([[station(j, q[2]) for q in seq] for j, seq in enumerate(line)])
# Scale the west run to the documented 200 m span. This preserves the
# differences between successive measured spacings and prevents the
# outermost fitting from overshooting the far support.
main_scale = 200 / (np.mean(deck[:2, 0]) - 351)
stations = []
for i, r in enumerate(ratios):
    west, east = np.mean(deck[:, i].reshape(2, 2), axis=1)
    west = 351 + (west - 351) * main_scale
    stations.append([round(float(r), 6), round(float(west), 2), round(float(east), 2)])
print(
    "stays",
    stations,
    "largest separation between sides",
    np.max(np.abs(deck[::2] - deck[1::2])),
)
shot = dict(
    image="https://upload.wikimedia.org/wikipedia/commons/a/a9/C%E1%BA%A7u_Ba_Son%2C_TP.HCM%2C_042022.jpg",
    source="https://commons.wikimedia.org/wiki/File:C%E1%BA%A7u_Ba_Son,_TP.HCM,_042022.jpg",
    width=1350,
    height=900,
    camera=cam[:6].round(7).tolist(),
    shift=round(float(cam[6]), 5),
    stretch=round(float(cam[7]), 7),
    stations=stations,
    mainScale=round(float(main_scale), 6),
    maxDisagreement=round(float(np.max(np.abs(deck[::2] - deck[1::2]))), 2),
    heldOut=held_out,
    median=round(float(np.median(residuals)), 2),
    maximum=round(float(max(residuals)), 2),
    controls=controls,
    hull=[waterline(cam, u).round(2).tolist() for u in [811, 972]],
)
print(shot["camera"], shot["median"], shot["maximum"], shot["hull"])
(dest / "bridge-photo.json").write_text(json.dumps(shot, indent=2) + "\n")
