"""Measure roof features in a georeferenced overhead view at ~1.95 m/px.

Pass a directory containing E01_S00.jpg. Report displacements in site
metres. Never treat single-image displacement as a survey of height.
"""

from pathlib import Path
from math import cos, sin, atan2, ceil
import json, sys
import numpy as np
import shapely as sh
from shapely.geometry import Polygon, LineString, Point
from scipy.ndimage import map_coordinates, label, gaussian_filter
from site_frame import frames, pixels, to_photo

dest = Path(__file__).resolve().parents[1] / "src/scene"
site = json.loads((dest / "mapped.json").read_text())["shapes"]
plan = {k: Polygon(s["ring"]) for k, s in site.items()}
source = Path(sys.argv[1])
frame = frames[0]
rgb = pixels(frame, source)
tops = {k: ceil(s["levels"] * 3.66) for k, s in site.items()}
tops.update({"1518796651": 120, "1518796654": 97})
for k, s in json.loads((dest / "roof-observations.json").read_text()).items():
    tops[k] = s["height"]
towers = [
    "1518796651",
    "1518796654",
    "1518796656",
    "1347034687",
    "1347034688",
    "1159237479",
    "1159237480",
    "1159237481",
]


def sample(x, z):
    u, v = to_photo(frame, x, z)
    return np.stack(
        [
            map_coordinates(ch, [v - 0.5, u - 0.5], order=1)
            for ch in rgb.transpose(2, 0, 1)
        ],
        axis=-1,
    )


def measure_offset(k):
    # Initial lean measured on The Hallmark. Compare narrow strips across
    # each fitted perimeter. A contrast gradient is more stable across
    # sunlit roofs, green membranes and tower shadows than a white mask.
    p = plan[k]
    h = tops[k]
    q = []
    for u, v in zip(list(p.exterior.coords)[:-1], list(p.exterior.coords)[1:]):
        a, b = np.array(u), np.array(v)
        l = np.linalg.norm(b - a)
        if l < 5:
            continue
        N = np.array([-(b - a)[1], (b - a)[0]]) / l
        if not p.contains(Point((a + b) * 0.5 + N * 0.3)):
            N *= -1
        for t in np.arange(1.8, l - 1, 1.6):
            pt = a + (b - a) * t / l
            if not p.contains(Point(pt + N * 1.7)):
                continue
            q.append([*(pt + N * 1.7), *(pt - N * 1.7)])
    x1, z1, x2, z2 = np.array(q).T
    dx, dz = np.meshgrid(np.arange(-7, 7.1, 0.5), np.arange(-8, 8.1, 0.5))
    shift = np.stack([dx.flatten(), dz.flatten()], axis=1)
    a = shift[:, 0, None] - 0.126 * h
    b = shift[:, 1, None] - 0.155 * h
    delta = sample(x1 + a, z1 + b) - sample(x2 + a, z2 + b)
    contrast = np.minimum(np.linalg.norm(delta, axis=-1) / 1.73, 110)
    # Penalize displacements inconsistent with the measured view angle.
    score = np.mean(contrast, axis=-1) - 0.32 * np.sum(shift * shift, axis=1)
    i = int(np.argmax(score))
    return [round(float(a[i, 0]), 1), round(float(b[i, 0]), 1)]


offsets = {k: measure_offset(k) for k in towers}
for k in towers:
    print("roof", k, offsets[k])


def rectangle(x, z, w, d, a):
    return Polygon(
        [
            (x + i * cos(a) + j * sin(a), z - i * sin(a) + j * cos(a))
            for i, j in [
                (-w / 2, -d / 2),
                (w / 2, -d / 2),
                (w / 2, d / 2),
                (-w / 2, d / 2),
            ]
        ]
    )


# Coarse pool extents are picked from the two long cyan returns on the
# podiums. Fixed search windows exclude blue glass from the towers.
def podium_offset(k):
    return (-0.105 * tops[k], -0.156 * tops[k])


def search_pool(k, window):
    dx, dz = podium_offset(k)
    x0, x1, z0, z1 = window
    x, z = np.meshgrid(np.arange(x0, x1, 0.5), np.arange(z0, z1, 0.5))
    r, g, b = sample(x + dx, z + dz).transpose(2, 0, 1)
    space = plan[k].difference(sh.union_all([plan[j] for j in towers]))
    mask = (g - r > 20) & (b - r > 20) & sh.contains_xy(space, x, z) & (b > 44)
    centers = []
    for v in np.unique(z):
        # Median persists through the shadow of the Galleria's central wing.
        px = x[mask & (z == v)]
        if len(px) > 7:
            centers.append((v, float(np.median(px)), np.ptp(px)))
    q = np.array(centers)
    zlo, zhi = q[0, 0], q[-1, 0]
    mid = (zlo + zhi) / 2
    slope, x0 = np.polyfit(q[:, 0] - mid, q[:, 1], 1)
    angle = atan2(slope, 1)
    expected = np.median(q[:, 2])
    # Keep the water itself recessed inside the podium, clear of the block.
    best = -1e9
    found = None
    for rot in np.round(np.arange(angle - 0.05, angle + 0.051, 0.01), 4):
        for cx in np.arange(x0 - 2, x0 + 2.1, 0.25):
            for width in np.arange(expected, 4, -0.5):
                dims = [
                    round(float(cx), 1),
                    round(float(mid), 1),
                    float(width),
                    float(zhi - zlo),
                    float(rot),
                ]
                ring = rectangle(*dims)
                if not space.contains(ring.buffer(0.38)):
                    continue
                score = width - 2.1 * np.mean(
                    abs((q[:, 0] - mid) * np.tan(rot) + cx - q[:, 1])
                )
                if score > best:
                    found, best = dims, score
                break
    assert found and len(centers) > 50
    print("pool", k, found, len(centers), "cross sections")
    return found


pools = {
    "1082491359": search_pool("1082491359", (136, 151, -155, -102)),
    "1159237478": search_pool("1159237478", (120, 139, 42, 104)),
}
# The Galleria listing identifies a 50 m infinity pool. The longer
# cyan return can include the edge and neighbouring water or paving.
# Use the observed centre and width but retain both lengths for inspection.
pool_record = {
    "way": "1159237478",
    "observed": pools["1159237478"][3],
    "length": 50,
    "url": "https://batdongsan.com.vn/du-an-can-ho-chung-cu-quan-2/the-galleria-residence-pj6096",
    "archive": "https://github.com/cindicampa6281/landinvest2/blob/32fd0e14bf256801efb6d1deaa0d78b4814be882/detail_du_an/5263.json",
}
assert 0 <= pool_record["observed"] - pool_record["length"] < 10
pools[pool_record["way"]][3] = pool_record["length"]


def outline(p):
    return [[round(x, 1), round(z, 1)] for x, z in p.exterior.coords[:-1]]


def zones(poly, delta, kind):
    if poly.is_empty:
        return []
    x0, z0, x1, z1 = poly.bounds
    x, z = np.meshgrid(np.arange(x0, x1, 1), np.arange(z0, z1, 1))
    r, g, b = sample(x + delta[0], z + delta[1]).transpose(2, 0, 1)
    mask = sh.contains_xy(poly, x, z)
    if not np.any(mask):
        return []
    if kind == "garden":
        select = (g - r > 3) & (g - b > 11) & (r < 117)
    elif kind == "cyan":
        select = (g - r > 11) & (b - r > 4) & (r < 164)
    else:
        # Bright returns indicate changes in roof finish or covers. No
        # specific equipment, solar or HVAC type can be identified here.
        y = (r + g + b) / 3
        select = (y > np.percentile(y[mask], 73)) & (y > 139)
    selected = (gaussian_filter(select.astype(float), 0.9) > 0.43) & mask
    features = []
    labels, n = label(selected)
    for j in range(1, n + 1):
        take = labels == j
        if take.sum() < 16:
            continue
        px, pz = x[take], z[take]
        outline_group = (
            sh.union_all(sh.box(px - 0.5, pz - 0.5, px + 0.5, pz + 0.5))
            .buffer(1.1)
            .buffer(-1.1)
        )
        for part in sh.get_parts(outline_group.intersection(poly).simplify(0.9)):
            if part.area >= 16 and part.geom_type == "Polygon":
                points = outline(part)
                if Polygon(points).is_valid:
                    features.append(points)
    return features


surface = {}
for key in towers:
    if key.startswith("11592"):
        continue
    poly = plan[key].buffer(-1.95, join_style="mitre")
    surface[key] = dict(
        light=zones(poly, offsets[key], "light"), blue=zones(poly, offsets[key], "cyan")
    )
gardens = {}
for key in [
    "1082491359",
    "1159237478",
    "1159237476",
    "1159237477",
    "1518796655",
    "1518796657",
    "1518796658",
]:
    terrace = (
        plan[key]
        .buffer(-1.35)
        .difference(sh.union_all([plan[k].buffer(1.73) for k in towers]))
    )
    if key in pools:
        terrace = terrace.difference(rectangle(*pools[key]).buffer(1.2))
    gardens[key] = zones(terrace, podium_offset(key), "garden")
print("roof zones", [(k, len(v["light"]), len(v["blue"])) for k, v in surface.items()])
print("garden patches", [(k, len(v)) for k, v in gardens.items()])
(dest / "roof-plan.json").write_text(
    json.dumps(
        dict(
            pools=pools,
            poolRecord=pool_record,
            offsets=offsets,
            features=surface,
            gardens=gardens,
        ),
        separators=(",", ":"),
    )
    + "\n"
)
