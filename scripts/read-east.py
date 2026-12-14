"""Trace visible April 2022 elevations on the north bank of the Sài Gòn.

Use after derive-skyline.py and register-bridge.py. Run with the original
April JPEG. Coordinates below are observations on the 1350 by 900 grid.
The two distant towers are anonymous. Their footprints use the overlap of
the viewing rays and mapped land occupied by the adjacent buildings.
The air gap on the right does not establish a construction date.
"""

from pathlib import Path
import sys
import json
import hashlib
from math import cos, sin, hypot
from shapely.geometry import Polygon, Point
from shapely.ops import unary_union
from PIL import Image
from scipy.ndimage import gaussian_filter1d
import numpy as np

out = Path(__file__).resolve().parents[1] / "src/scene"


def read(key):
    return json.loads((out / (key + ".json")).read_text())


image = Path(sys.argv[1])
assert (
    hashlib.sha256(image.read_bytes()).hexdigest()
    == read("bridge-stays")["sourceSHA256"]
)
photo = np.asarray(Image.open(image).convert("RGB"))
lens = read("bridge-photo")
scale = photo.shape[1] / lens["width"]
assert abs(scale * lens["height"] - photo.shape[0]) < 0.01
cx, cy, cz, angle, f, horizon = lens["camera"]
shift = lens["shift"] + lens["width"] / 2
horizontal = f * lens["stretch"]
c, s = cos(angle), sin(angle)
sky = read("skyline")
site = read("saigon")


def patch(box):
    a, b, x, y = [round(t * scale) for t in box]
    return photo[b:y, a:x].astype(float)


def colour(a):
    return "#%02x%02x%02x" % tuple(np.rint(np.median(a.reshape(-1, 3), 0)).astype(int))


def section(box, axis, period):
    """Strongest periodic component after removing the exposure gradient."""
    line = patch(box).mean(2).mean(axis)
    residual = line - gaussian_filter1d(line, 8)
    cycles = np.linspace(*period, 1401)
    l = np.arange(len(line))[:, None] / (scale * cycles)
    score = abs((np.exp(2j * np.pi * l) * residual[:, None]).mean(0))
    k = int(score.argmax())
    assert 0 < k < len(score) - 1 and score[k] > 2
    return [float(round(cycles[k], 3)), float(round(score[k], 2))]


def depth(x, z):
    return c * (x - cx) + s * (z - cz)


def screen(x, z):
    return shift + horizontal * (c * (z - cz) - s * (x - cx)) / depth(x, z)


def ray(u, d):
    l = d * (u - shift) / horizontal
    return cx + c * d - s * l, cz + s * d + c * l


def outline(row):
    return Polygon(np.array(row[1:]).reshape(-1, 2))


def vertices(q):
    return [[round(a, 3), round(b, 3)] for a, b in q.exterior.coords[:-1]]


def extent(q):
    u = [screen(*p) for p in q.exterior.coords]
    return [round(min(u), 2), round(max(u), 2)]


west = sky["parents"]["10410892632"]
east = sky["parents"]["11015197132"]
assert sky["outer"][207][0] == 99 and sky["outer"][210][0] == 103
assert sky["outer"][222][0] == 111 and sky["outer"][226][0] == 153
west_site = unary_union([outline(west), outline(sky["outer"][207])])
assert west_site.geom_type == "Polygon"


def intersect(a, b):
    # The near and far edges are taken from the map. Viewing rays give
    # the limiting planes and preserve the setback in the west footprint.
    cone = Polygon([ray(a, 2850), ray(b, 2850), ray(b, 3510), ray(a, 3510)])
    q = west_site.intersection(cone).simplify(0.18)
    assert q.is_valid and q.area > 300 and q.geom_type == "Polygon"
    assert np.max(np.abs(np.array(extent(q)) - [a, b])) < 0.02
    return q


def tower(u, v, box, col, row):
    q = intersect(*u)
    d = depth(*q.centroid.coords[0])
    width, cs = section(box, 0, col)
    pitch, rs = section(box, 1, row)
    values = patch(box)
    y = values.mean(2)
    area = float((y < 145).mean())
    return dict(
        limits=u,
        top=v,
        outline=vertices(q),
        depth=round(d, 2),
        height=round(cy + (horizon - v) * d / f, 2),
        cells=[width, pitch],
        contrast=[cs, rs],
        sample=box,
        metres=[round(width * d / horizontal, 3), round(pitch * d / f, 3)],
        mid=colour(values),
        light=colour(values[y > np.percentile(y, 78)]),
        dark=colour(values[y < np.percentile(y, 22)]),
        shade=round(area, 4),
    )


grid = tower([434.6, 492.8], 599, [437, 640, 489, 682], [1.8, 4.8], [2.5, 5.0])
wing = tower([493.1, 515.4], 638, [496, 645, 516, 686], [2.4, 5.6], [2.5, 5.1])
assert grid["contrast"][0] > 16 and grid["contrast"][1] > 10
# The dark opening contains an orange stroke. Measure it separately
# from the blue glass. No company name is inferred from the mark.
panel = patch([446, 615, 468, 634])
warm = (panel[:, :, 0] - panel[:, :, 2] > 14) & (panel[:, :, 0] > 136)
iy, ix = np.where(warm)
assert len(ix) > 64
grid["panel"] = dict(
    box=[446, 615, 468, 634],
    blue=colour(panel),
    line=[
        round(446 + ix.min() / scale, 2),
        round(615 + iy.mean() / scale, 2),
        round(446 + ix.max() / scale, 2),
    ],
    warm=colour(panel[warm]),
)
# Check how much of the predicted façade is sky and cables instead.
skyline_box = [550, 577, 613, 676]
blank = patch(skyline_box).mean(2)
fraction = float((blank < 145).mean())
assert fraction < 0.065 and grid["shade"] > 0.28
gap = dict(
    limits=extent(outline(east)),
    sample=skyline_box,
    shade=round(fraction, 4),
    parents=[10410892632, 11015197132],
    west=[207, 210],
    east=[222, 226],
)
# Put register coordinates in the same local metres. The listing points
# do not identify a tower façade or establish its height.
entries = []
for key, lat, lon in [
    (6315, 10.800372, 106.717717),
    (11156, 10.800350, 106.718220),
    (8071, 10.798806, 106.717223),
]:
    e, n = (lon - 106.713826) * 109380, (lat - 10.777996) * 110615
    x, z = -0.873 * e + 0.488 * n, 0.488 * e + 0.873 * n
    q = Point(x, z)
    entries.append(
        dict(
            record=key,
            lat=lat,
            lon=lon,
            column=round(screen(x, z), 1),
            distances=[
                round(q.distance(p), 1)
                for p in (west_site, outline(east), outline(sky["outer"][183]))
            ],
        )
    )

# Roof arms above the Aqua buildings. A cable can continue beyond the
# observed red segments. These are visible spans only.
arms = []
for i, box in [
    (381, [85, 332, 120, 337]),
    (374, [188, 401, 241, 407]),
    (365, [344, 453, 398, 460]),
]:
    a = patch(box)
    y, x = np.where((a[:, :, 0] - a[:, :, 1] > 25) & (a[:, :, 0] > 100))
    assert len(x) > 18
    u0, u1 = np.percentile(x, [1, 99]) / scale + box[0]
    d = depth(*outline(site["buildings"][i]).centroid.coords[0])
    centre = box[1] + float(np.median(y)) / scale
    height = next(
        (p["height"] for p in sky["records"] if p.get("index") == i),
        site["buildings"][i][0],
    )
    station = (u1 * 0.71 + u0 * 0.29) if i != 365 else (u1 * 0.26 + u0 * 0.74)
    center = ray(station, d)
    assert outline(site["buildings"][i]).distance(Point(*center)) < 2
    arms.append(
        dict(
            index=i,
            box=box,
            pixels=int(len(x)),
            colour=colour(a[y, x]),
            line=[round(u0, 2), round(centre, 2), round(u1, 2)],
            span=round((u1 - u0) * d / horizontal, 2),
            height=height,
            pin=[round(x, 3) for x in center],
            a=[round(a, 3) for a in ray(u0, d)],
            b=[round(b, 3) for b in ray(u1, d)],
        )
    )

# Sunwah Pearl parapet in the right-hand group. Resolve the long, visible
# edge of the front tower. The right edge of the sign stays on that edge.
q = Polygon(np.array(sky["finer"]["369"]).reshape(-1, 2))
p = list(q.exterior.coords)
l, r = sorted(
    min(
        (
            pair
            for pair in zip(p, p[1:])
            if abs(screen(*pair[1]) - screen(*pair[0])) > 52
        ),
        key=lambda e: sum(depth(*a) for a in e),
    ),
    key=lambda a: screen(*a),
)
d = 0.5 * (depth(*l) + depth(*r))
L = hypot(l[0] - r[0], l[1] - r[1])
w = 52 * L / (screen(*r) - screen(*l))
assert w < L and screen(*r) > 1260
visible = patch([1235, 494, 1287, 501])
intensity = visible.mean(2)
letter = colour(visible[intensity > np.percentile(intensity, 85)])
sign = dict(
    box=[1235, 494, 1287, 501],
    index=369,
    width=round(w, 2),
    height=round(6.5 * d / f, 2),
    letter=letter,
    back=colour(visible[intensity < np.percentile(intensity, 15)]),
    left=list(l),
    right=list(r),
    projected=[round(screen(*l), 1), round(screen(*r), 1)],
)
for spot, box in [("east", [1296, 515, 1338, 636]), ("west", [1236, 506, 1286, 616])]:
    sign[spot] = [section(box, 0, [4, 9])[0], section(box, 1, [4, 8])[0]]
result = dict(grid=grid, wing=wing, gap=gap, entries=entries, arms=arms, sign=sign)
(out / "river-facades.json").write_text(
    json.dumps(result, separators=(",", ":")) + "\n"
)
print("elevations", grid["height"], wing["height"], grid["cells"], "gap", gap["shade"])
print("arms", [(i["index"], i["span"]) for i in arms], "sign", sign)
