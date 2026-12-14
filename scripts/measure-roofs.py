"""Estimate upper edges on mapped walls from calibrated cameras.

These are additional observations, not reused in register-photos.py.
All ordinates are read at 1500 px for gallery and 1200 px for Maison Office. Residuals are
projective observations. They are not survey or construction tolerances.
"""

import json
from math import cos, sin
from statistics import median
from pathlib import Path

folder = Path(__file__).resolve().parents[1] / "src/scene"
frames = json.loads((folder / "photography.json").read_text())
frames.update(json.loads((folder / "facade-photos.json").read_text()))
shapes = json.loads((folder / "mapped.json").read_text())["shapes"]
readings = {
    "1347034687": (2, [("diagonal", 405, 389), ("front", 69, 379)]),
    "1347034688": (3, [("tower", 49, 294), ("front", 282, 361)]),
    "1518796656": (10, [("tower", 954, 412), ("corner", 1183, 140)]),
    "1159237480": (
        31,
        [("tower", 449, 548), ("corner", 475, 365), ("elevation", 161, 2)],
    ),
}
measurements = {}
for way, (vertex, marks) in readings.items():
    x, z = shapes[way]["ring"][vertex]
    estimates = []
    for camera, u, v in marks:
        frame = frames[camera]
        a, b, c, yaw, f, h = frame["camera"]
        d = (x - a) * cos(yaw) + (z - c) * sin(yaw)
        predicted = (
            frame["width"] / 2
            + frame.get("shift", 0)
            + frame.get("stretch", 1)
            * f
            * ((z - c) * cos(yaw) - (x - a) * sin(yaw))
            / d
        )
        height = b + (h - v) * d / f
        estimates.append(
            dict(
                camera=camera,
                u=u,
                v=v,
                du=round(predicted - u, 2),
                height=round(height, 2),
            )
        )
    observations = [r["height"] for r in estimates]
    print(way, estimates)
    measurements[way] = dict(
        vertex=vertex, observations=estimates, height=round(median(observations))
    )
(folder / "roof-observations.json").write_text(
    json.dumps(measurements, indent=2) + "\n"
)
