"""Estimate Marina's construction stage from the two January 2024 photos.

Usage: python scripts/measure-marina.py 0323.jpg DJI_20240120074226_0159_D.jpg
The finished roof is independent of these measurements. OSM and the
Skyscraper Center give the finished footprints and architectural height.
"""

import hashlib
import json
import sys
from math import atan2, cos, sin
from pathlib import Path

from PIL import Image
from scipy.ndimage import label
from scipy.optimize import brentq
import numpy as np
from shapely.geometry import Point, Polygon

root = Path(__file__).resolve().parents[1] / "src/scene"


def load(name):
    return json.loads((root / (name + ".json")).read_text())


parts = load("waterfront")["parts"]
towers = load("skyline")["records"]
record = next(row for row in towers if row["id"] == 45226)
frames = load("photography")
body = parts["1432358258"]
cap = parts["1432358260"]
assert body["levels"] == 54 and cap["levels"] == record["floors"] == 55
assert cap["height"] == record["height"] == 240
footprint = Polygon(body["ring"])
x, z = footprint.centroid.coords[0]
e, n = (record["lon"] - 106.713826) * 109380, (record["lat"] - 10.777996) * 110615
offset = footprint.distance(Point(-0.873 * e + 0.488 * n, 0.488 * e + 0.873 * n))


def camera(key):
    frame = frames[key]
    a, b, c, r, f, h = frame["camera"]
    lens = frame.get("stretch", 1) * f

    def depth(x, z):
        return (x - a) * cos(r) + (z - c) * sin(r)

    def column(x, z):
        return (
            frame["width"] / 2
            + frame.get("shift", 0)
            + lens * ((z - c) * cos(r) - (x - a) * sin(r)) / depth(x, z)
        )

    return b, h, f, depth, column


def photo(path, sha, day):
    assert hashlib.sha256(path.read_bytes()).hexdigest() == sha
    img = Image.open(path)
    assert img.getexif().get_ifd(34665)[36867].startswith(day)
    return np.asarray(img.convert("RGB"), dtype=float)


dusk = photo(
    Path(sys.argv[1]),
    "225b4634b9aaab37e8df3e8ce5872ff569e20cc4e22dc8500425a7b49cb6f98a",
    "2024:01:23",
)
morning = photo(
    Path(sys.argv[2]),
    "78112d4bd655d078b75710ecbc2b7cec93ae5e8812f224564c5874eea3e8101c",
    "2024:01:20",
)
# Elevations along the central rib of the photographed face. Its
# actual depth lies within the mapped footprint. Report that spread.
observed = {
    "glazing": [473, 387],
    "gantry": [461, 378],
    "net": [436, 361],
    "slab": [425, 347],
    "core": [411, 333],
    "crane": [385, 310],
}
rows = {}
for name, uv in observed.items():
    estimates = []
    limits = []
    for key, v in zip(("tower", "corner"), uv):
        b, h, f, depth, _ = camera(key)
        estimates.append(float(b + (h - v) * depth(x, z) / f))
        limits.extend(b + (h - v) * depth(*p) / f for p in body["ring"])
    assert abs(estimates[1] - estimates[0]) < 6
    rows[name] = dict(
        v=uv,
        pair=[round(q, 2) for q in estimates],
        height=round(float(np.mean(estimates)), 2),
        limits=[round(min(limits), 1), round(max(limits), 1)],
    )


def median(image, x, y, w, h):
    rgb = image[y:h, x:w].reshape(-1, 3)
    return "#%02x%02x%02x" % tuple(np.rint(np.median(rgb, 0)).astype(int))


# The jib projects at full length in the morning. It appears almost
# end-on at dusk. No speed or construction schedule can be inferred.
pins = [(295, "tower"), (404, "corner")]
# A point on the long axis of the roof, within the OSM cap.
p = np.array(cap["ring"])
lo, hi = p[2:].mean(0), p[:2].mean(0)
line = np.linspace(lo, hi, 801)
scores = np.array([sum((camera(k)[4](*pt) - u) ** 2 for u, k in pins) for pt in line])
pivot = line[scores.argmin()]
assert Polygon(p).covers(Point(*pivot))
b, h, f, d, u = camera("corner")
# Convert the two apparent lengths with the local change in perspective
# under a one-metre translation parallel to the image.
r = frames["corner"]["camera"][3]
scale = u(*(pivot + np.array([-sin(r), cos(r)]))) - u(*pivot)
arm = (11 / scale, 29 / scale)
assert 40 < sum(arm) < 72
# The optical axis of the dusk image is not the line from the eye to
# the pivot. Solve for the small residual span about that local sight line.
a, _, c = frames["tower"]["camera"][:3]
q = atan2(pivot[1] - c, pivot[0] - a)
du = camera("tower")[4]


def apparent(angle):
    axis = np.array([cos(angle), sin(angle)])
    return du(*(pivot + arm[1] * axis)) - du(*(pivot - arm[0] * axis))


end_on = brentq(lambda value: apparent(value) - 4, q, q + 0.21)
crane = dict(
    pivot=pivot.round(3).tolist(),
    projection=[round(camera(k)[4](*pivot), 2) for _, k in pins],
    arm=[round(q, 2) for q in arm],
    image=[393, 404, 433],
    heading=[round(-sin(r), 7), round(cos(r), 7)],
    duskImage=[293, 297],
    endOn=[round(cos(end_on), 7), round(sin(end_on), 7)],
)

# Keep only centres of coherent lights on the river-facing edge.
# The other faces have no recovered lighting pattern.
u0, u1, v0, v1 = 263, 322, 412, 569
region = dusk[v0:v1, u0:u1]
luma = region.mean(2)
labels, count = label(luma > 157, structure=np.ones((3, 3)))
lights = []
for idx in range(1, count + 1):
    yy, xx = np.where(labels == idx)
    if len(xx) < 2:
        continue
    v = float(yy.mean() + v0 + 0.5)
    if v < 421 and (xx.mean() < 19 or xx.mean() > 44):
        continue
    u = float(xx.mean() + u0 + 0.5)
    b, h, f, depth, col = camera("tower")
    y = b + (h - v) * depth(x, z) / f
    if not 24 < y < rows["core"]["height"]:
        continue
    rgb = region[yy, xx].mean(0)
    lights.append(
        [
            round((u - 261) / 63, 4),
            round(y, 2),
            round(float(min(6, 1 + np.ptp(xx) * 0.79)), 1),
            "#%02x%02x%02x" % tuple(np.rint(rgb).astype(int)),
        ]
    )
assert len(lights) > 15
palette = dict(
    guard=median(morning, 383, 352, 423, 358),
    slab=median(morning, 381, 364, 424, 377),
    glass=median(morning, 383, 390, 410, 432),
    screen=median(dusk, 266, 430, 318, 435),
    upper=median(dusk, 270, 438, 316, 454),
    band=median(dusk, 264, 458, 319, 462),
)
result = dict(
    record=record["id"],
    offset=round(offset, 2),
    rows=rows,
    palette=palette,
    crane=crane,
    lights=lights,
    terraces=[36, 44],
    sources=[1432358258, 1432358259, 1432358260],
)
(root / "marina-stages.json").write_text(
    json.dumps(result, separators=(",", ":")) + "\n"
)
print(rows, crane, palette, len(lights), offset)
