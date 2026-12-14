"""Fit the April 2022 Ba Son side view using the OSM water mask.

Requires scipy and numpy. The 1350x900 grid is a scaled reference, not
the native image size. Landmark associations and water level are estimates.
© OpenStreetMap contributors, ODbL. No photograph is copied to the output.
"""

from math import cos, sin, hypot
from pathlib import Path
import json
import numpy as np
from scipy.optimize import minimize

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


def project(p, x, y, z):
    cx, cy, cz, t, f, h = p
    d = (x - cx) * cos(t) + (z - cz) * sin(t)
    return np.array(
        [675 + f * ((z - cz) * cos(t) - (x - cx) * sin(t)) / d, h + f * (cy - y) / d]
    )


def waterline(p, u):
    x, y, z, t, f, h = p
    d = f * (y + 1.85) / (790 - h)
    lateral = (u - 675) * d / f
    return np.array(
        [x + cos(t) * d - sin(t) * lateral, z + sin(t) * d + cos(t) * lateral]
    )


def errors(p):
    return np.array([project(p, x, y, z) - [u, v] for x, y, z, u, v in controls])


def cost(p):
    # Equal pixel weights. The shore behind the launch is visible at
    # v=762..768, midway between the deck and the water under the hull.
    cam = p * scale
    shore = np.array([project(cam, x, -1.85, z) for x, z in near_bank])
    u, v = shore.T
    active = np.clip((1400 - u) / 50, 0, 1)
    edge = np.maximum(v - 768, 0) * active
    return np.sum(errors(cam) ** 2) + 2.5 * np.sum(edge**2)


def clearance(p):
    cam = p * scale
    distances = []
    # Both endpoints and centre of the traced waterline must lie on water.
    for u in (811, 891, 972):
        x, z = waterline(cam, u)
        for (a, b), (c, d) in zip(near_bank, near_bank[1:]):
            if (b > z) != (d > z):
                distances.append(x - a - (z - b) * (c - a) / (d - b))
    return min(distances, default=-1) - 3


scale = np.array([10, 10, 100, 0.01, 100, 25])
seed = np.array([320.0, 13.0, -688.0, 1.47, 2850.0, 685.0])
result = minimize(
    cost,
    seed / scale,
    method="SLSQP",
    constraints=({"type": "ineq", "fun": clearance},),
    options={"ftol": 1e-7, "maxiter": 400},
)
assert result.success and clearance(result.x) > -1e-5, result.message
cam = result.x * scale
assert 0 < cam[1] < 35
residuals = np.linalg.norm(errors(cam), axis=1)
shot = dict(
    image="https://upload.wikimedia.org/wikipedia/commons/a/a9/C%E1%BA%A7u_Ba_Son%2C_TP.HCM%2C_042022.jpg",
    source="https://commons.wikimedia.org/wiki/File:C%E1%BA%A7u_Ba_Son,_TP.HCM,_042022.jpg",
    width=1350,
    height=900,
    camera=cam.round(6).tolist(),
    median=round(float(np.median(residuals)), 2),
    maximum=round(float(max(residuals)), 2),
    controls=controls,
    hull=[waterline(cam, u).round(2).tolist() for u in [811, 972]],
)
print(shot["camera"], shot["median"], shot["maximum"], shot["hull"])
(dest / "bridge-photo.json").write_text(json.dumps(shot, indent=2) + "\n")
