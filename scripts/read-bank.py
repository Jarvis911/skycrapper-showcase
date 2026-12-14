"""Measure two silhouettes, façade rhythms, roof edges and visible eaves.

Run with the April 2022 Ba Son JPEG, 2019 Landmark 81 panorama, the way
export and the folder of image frames. Only geometry and aggregate
measurements are written. The residential roof association is tentative.
"""

from pathlib import Path
import json, hashlib, sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter1d
from shapely.geometry import Polygon, Point
from site_frame import frames, pixels, ground

root = Path(__file__).resolve().parents[1] / "src/scene"


def load(name):
    return json.loads((root / (name + ".json")).read_text())


shot = load("bridge-photo")
sky = load("skyline")


def read(path, sig):
    path = Path(path)
    assert hashlib.sha256(path.read_bytes()).hexdigest() == sig
    return np.asarray(Image.open(path).convert("RGB"))


image = read(sys.argv[1], load("bridge-stays")["sourceSHA256"])
opposite = read(
    sys.argv[2], "25769cd5a1746f20b8228f58c8d86a349b11667de320bf7c98835db189a9d605"
)
ways = json.loads(Path(sys.argv[3]).read_text())
overhead = pixels(frames[2], Path(sys.argv[4]))
k = image.shape[1] / 1350


def patch(box):
    x, y, r, s = [round(t * k) for t in box]
    return image[y:s, x:r].astype(float)


def colour(a):
    return "#%02x%02x%02x" % tuple(np.rint(np.median(a.reshape(-1, 3), 0)).astype(int))


def pitch(box, axis):
    A = patch(box).mean(2).mean(axis)
    signal = A - gaussian_filter1d(A, 8)
    count = np.arange(len(signal))
    test = np.linspace(2, 9.5, 1001)
    score = abs(
        (np.exp(2j * np.pi * count[:, None] / (k * test)) * signal[:, None]).mean(
            axis=0
        )
    )
    return round(float(test[score.argmax()]), 3)


def widths(y):
    cols = patch([1080, y - 1, 1170, y + 1]).mean(0)
    marked = np.where((cols[:, 0] < 142) & (cols[:, 1] < 186) & (cols[:, 2] < 209))[0]
    return [y, *[round(float(1080 + p / k), 2) for p in [min(marked), max(marked)]]]


contour = [
    widths(y) for y in [278, 287, 295, 303, 310, 345, 371, 382, 395, 404, 412, 435, 465]
]
assert contour[-1][2] - contour[-1][1] > 50 and contour[0][2] - contour[0][1] < 10

# The two sides have different exposure and pixel scales. Detect bright
# spandrels on the evening view and dark bands in the river view.
rows = patch([1119, 286, 1133, 475]).mean((1, 2))
contrast = gaussian_filter1d(rows, 10) - gaussian_filter1d(rows, 1.65)
bands = []
for y in [
    299,
    325,
    332,
    341,
    350,
    357,
    366,
    375,
    384,
    393,
    402,
    411,
    425,
    439,
    448,
    461,
]:
    lo, hi = [round((u - 286) * k) for u in (y - 2.5, y + 2.5)]
    j = lo + np.argmax(contrast[lo:hi])
    if contrast[j] < 7:
        continue
    v = 286 + j / k
    h = (shot["camera"][5] - v) * 396.8 / (shot["camera"][5] - 286)
    bands.append([round(float(v), 2), round(float(h), 2), round(float(contrast[j]), 2)])
# Fit the evening envelope in the 702 x 1050 grid. Select the first dark
# row over the pink sky at each visible tube. Lower ends are blended
# with the apartment blocks and use the traced transition.
scale = opposite.shape[0] / 1050
edges = []
for u, v in [(322, 423), (337, 242), (352, 205), (367, 205), (381, 393), (396, 607)]:
    cols = opposite[:, round((u - 3) * scale) : round((u + 3) * scale)]
    edges.append([u, v])
    if u not in (352, 396):
        r = cols[:, :, 0].mean(1)
        ix = np.where(r[round((v - 7) * scale) : round((v + 7) * scale)] < 119)[0]
        if len(ix):
            edges[-1][1] = round(float((ix[0] + round((v - 7) * scale)) / scale), 1)
landmark = dict(
    profile=contour, evening=edges, bands=bands, base=946, roof=205, spans=[315, 402]
)
cx, cy, cz, theta, f, axis = shot["camera"]


def depth(x, z):
    return (x - cx) * np.cos(theta) + (z - cz) * np.sin(theta)


def p(x, z):
    return (
        675
        + shot["shift"]
        + shot["stretch"]
        * f
        * ((z - cz) * np.cos(theta) - (x - cx) * np.sin(theta))
        / depth(x, z)
    )


# Use the six modules read across the evening silhouette. Intersect the
# independently measured river silhouette with each module's projection.
# At the 300 m step, allow at most one module of clearance around the
# generalised map part. Hidden returns are upper bounds.
pole = np.array(sky["parts"]["6222966150"]).reshape(-1, 2)
mx, mz = pole.mean(0)
a = pole[0] - pole[1]
a /= np.linalg.norm(a)
b = np.array([-a[1], a[0]])
upper = Polygon(np.array(sky["parts"]["6222966172"]).reshape(-1, 2))
step = (402 - 315) * 396.8 / (946 - 205) / 6


def cap(i, j):
    x, z = np.array([mx, mz]) + ((i - 2) * a + (j - 2) * b) * step
    corners = np.array(
        [[x, z] + (h * a + k * b) * step * 0.5 for h in [-1, 1] for k in [-1, 1]]
    )
    span = np.array([1129 + p(x, z) - p(mx, mz) for x, z in corners])
    height = min(396.8, (946 - edges[i][1]) * 396.8 / 741)
    acceptable = [
        v for v, lo, hi in contour[1:] if min(span) >= lo - 3 and max(span) <= hi + 3
    ]
    if acceptable:
        height = min(height, 396.8 * min(1, (axis - acceptable[0]) / (axis - 286)))
    else:
        height = min(height, 150.0)
    if upper.distance(Point(x, z)) > step:
        height = min(height, 300.0)
    if upper.distance(Point(x, z)) > step * 1.7:
        height = min(height, 150.0)
    return round(float(height), 2)


landmark["caps"] = [[cap(i, j) for j in range(6)] for i in range(6)]
landmark["caps"][2][2] = 396.8


def entry(box, x, z):
    d = depth(x, z)
    v = pitch(box, 1)
    return dict(
        box=box, pitch=v, step=round(float(v * d / f), 3), mid=colour(patch(box))
    )


walls = {}
city = load("saigon")
for i, box in [
    (365, [309, 473, 420, 607]),
    (381, [113, 352, 174, 611]),
    (378, [1244, 505, 1290, 578]),
]:
    x, z = np.array(city["buildings"][i][1:]).reshape(-1, 2).mean(0)
    walls[i] = entry(box, x, z)


# The land-use polygons do not describe the shape of a building. Use
# the separately mapped building at 91. At the second wing take only
# the area of the high-contrast roof inside the named residential parcel.
def building(i, outline, box, span, ridges, eaves):
    x, z = Polygon(outline).centroid.coords[0]

    def height(v):
        return round(float(cy + (axis - v) * depth(x, z) / f), 2)

    bounds = [round(float(p(a, b)), 1) for a, b in outline]
    return dict(
        way=i,
        outline=outline,
        observed=span,
        projection=[min(bounds), max(bounds)],
        elevation=entry(box, x, z),
        eaves=height(eaves),
        tops=[[a, b, height(v)] for a, b, v in ridges],
    )


def osm(i):
    t, pts = ways[str(i)]
    assert pts[0] == pts[-1] and t.get("name") == "The Manor 1"
    return t, pts[:-1]


tags, outline = osm(193288959)
assert tags.get("building") == "yes"
main = building(
    193288959,
    outline,
    [630, 625, 725, 683],
    [626, 728],
    [[642, 679, 607], [689, 722, 609]],
    621,
)
tags, parcel = osm(193288939)
assert tags["landuse"] == "residential" and "building" not in tags
# A long white roof is visible behind the pair of ridges. Follow the
# bounding contrast in each section. Infer the plumb-line displacement
# from other tall buildings on the same image (scan-skyline.py).
gray = overhead.mean(axis=2)
left = []
right = []
for v in range(716, 764, 3):
    row = np.median(gray[v : v + 3, 535:551], axis=0)
    col = np.flatnonzero(row > 120) + 535
    if len(col) < 4:
        continue
    gaps = np.split(col, np.where(np.diff(col) > 1)[0] + 1)
    span = max(gaps, key=len)
    if len(span) >= 4 and span.mean() >= 539:
        left.append((int(span[0]), v + 1))
        right.append((int(span[-1]), v + 1))
wing_height = cy + (axis - 596) * depth(*Polygon(parcel).centroid.coords[0]) / f


def footprint(u, v):
    x, z = ground(frames[2], u, v)
    return x + 0.11 * wing_height, z + 0.151 * wing_height


section = (
    Polygon([footprint(u, v) for u, v in left + right[::-1]])
    .buffer(0)
    .intersection(Polygon(parcel))
    .simplify(1.42)
)
assert section.geom_type == "Polygon" and section.area > 380
outline = [[round(x, 2), round(z, 2)] for x, z in section.exterior.coords[:-1]]
wing = building(
    193288939,
    outline,
    [782, 615, 801, 680],
    [777, 834],
    [[782, 802, 597], [805, 833, 595]],
    610,
)
wing.update(roofTrace=left + right[::-1], parcel=parcel)
main["tile"] = "E01_N01"
wing["tile"] = "E01_N01"
facades = dict(landmark=landmark, river=walls, manor=[main, wing])
print(
    "Manor",
    [
        (a["projection"], a["tops"], a["eaves"], a["elevation"]["step"])
        for a in [main, wing]
    ],
)
print("Aqua and Sunwah", [(key, q["step"]) for key, q in walls.items()])
print("Landmark", edges, len(bands))
(root / "bank-elevations.json").write_text(
    json.dumps(facades, separators=(",", ":")) + "\n"
)
