"""Relief of the skyline from two adjacent, approximately 1.95 m/pixel
reference frames. A mask qualifies only at well-separated roof edges.
Fit each OSM ring independently by contrast. Recover visible cut-ins and
lighter cover areas inside the ring. No heights are estimated here.
"""

import sys, json
from pathlib import Path
from site_frame import frames, pixels, to_photo, ground
import numpy as np
import shapely as sh
from shapely.geometry import Polygon
from scipy.ndimage import map_coordinates, gaussian_filter, label

root = Path(__file__).resolve().parents[1] / "src/scene"


def read(name):
    return json.loads((root / (name + ".json")).read_text())


city = read("saigon")
sky = read("skyline")
district = read("district-plan")
source = Path(sys.argv[1])
mosaic = np.concatenate([pixels(frames[i], source) for i in (2, 0)])
gray = (mosaic[:, :, 0] + mosaic[:, :, 1] * 2 + mosaic[:, :, 2]) * 0.25


def sample(x, z):
    u, v = to_photo(frames[2], x, z)
    return map_coordinates(gray, (v - 0.5, u - 0.5), order=1)


def pack(poly):
    return [round(float(a), 1) for q in list(poly.exterior.coords)[:-1] for a in q]


def fit(i):
    top, *arr = city["buildings"][i]
    book = next((r for r in sky["records"] if r.get("index") == i), {})
    top = book.get("height", top)
    arr = (
        district["refined"]
        .get("b" + str(i), {})
        .get("outline", sky["finer"].get(str(i), arr))
    )
    poly = Polygon(np.array(arr).reshape(-1, 2)).buffer(0)
    x, z = poly.centroid.coords[0]
    hull = np.asarray(poly.minimum_rotated_rectangle.exterior.coords)
    a, b = hull[0], hull[1]
    if np.linalg.norm(hull[2] - b) > np.linalg.norm(a - b):
        a, b = b, hull[2]
    axis = (b - a) / np.linalg.norm(b - a)
    cross = np.array([-axis[1], axis[0]])
    coords = np.asarray(poly.exterior.coords)
    u = (coords - [x, z]) @ axis
    v = (coords - [x, z]) @ cross
    low = u.min()
    high = u.max()
    near = v.min()
    far = v.max()
    w = high - low
    h = far - near
    s, t = np.meshgrid(
        np.arange(low - 4, high + 4, 2) + 1, np.arange(near - 4, far + 4, 2) + 1
    )
    r = x + axis[0] * s + cross[0] * t
    p = z + axis[1] * s + cross[1] * t
    classification = sh.contains_xy(poly, r, p)
    interior = classification & sh.contains_xy(poly.buffer(-2), r, p)
    exterior = ~classification & sh.contains_xy(poly.buffer(4), r, p)
    shifts = np.mgrid[-10:11:1, -12:13:1].reshape(2, -1)
    dx = shifts[0] - 0.126 * top
    dz = shifts[1] - 0.155 * top
    samples = sample(
        r[None, :, :] + dx[:, None, None], p[None, :, :] + dz[:, None, None]
    )
    A = np.clip((samples - 72) / 142, -0.25, 1)
    score = (
        A[:, interior].mean(1)
        - 0.66 * A[:, exterior].mean(1)
        - 0.001 * (shifts[0] ** 2 + shifts[1] ** 2)
    )
    k = np.argmax(score)
    frame = samples[k]
    if (
        score[k] < 0.445
        or np.median(frame[interior]) < 127
        or (frame[interior] > 112).mean() < 0.72
    ):
        return

    # Sample each side at approximately twice the ground sample distance.
    # A clipped interval never expands the mapped perimeter. A sample with
    # no reliable local contrast does not imply a cut in the building.
    def toWorld(u, v):
        return (
            float(x + u * axis[0] + v * cross[0]),
            float(z + u * axis[1] + v * cross[1]),
        )

    perimeter = []
    cuts = 0
    for inner, sign, reverse in [(near, 1, False), (far, -1, True)]:
        stops = np.linspace(low, high, max(4, round(w / 4)) + 1)
        seq = []
        for u0, u1 in zip(stops[:-1], stops[1:]):
            u, v = np.meshgrid(
                np.linspace(u0 + 0.65, u1 - 0.65, 3), inner + sign * np.arange(-3, 9)
            )
            vals = sample(
                x + axis[0] * u + cross[0] * v + dx[k],
                z + axis[1] * u + cross[1] * v + dz[k],
            ).mean(1)
            gradient = vals[3:] - vals[:-3]
            choices = np.arange(2, len(gradient))
            arg = int(choices[np.argmax(gradient[choices])])
            depth = 0
            if gradient[arg] > 58 and vals[arg + 3] > 119 and vals[arg] < 99:
                depth = max(0.0, min(h * 0.22, round((arg - 1.5) / 2) * 2))
            if depth > 0:
                cuts += 1
            seq += [toWorld(q, inner + sign * depth) for q in (u0, u1)]
        perimeter.extend(seq[::-1] if reverse else seq)
    shelf = Polygon(perimeter).intersection(poly).simplify(0.6)
    if (
        shelf.geom_type != "Polygon"
        or shelf.area < 0.695 * poly.area
        or not shelf.is_valid
        or cuts < 2
    ):
        return
    if not Polygon(np.asarray(pack(shelf)).reshape(-1, 2)).is_valid:
        return
    # The brighter central return is a roof-cover outline, not an HVAC type.
    cover = []
    mask = gaussian_filter(frame, 0.64) > max(138, np.percentile(frame[interior], 66))
    groups, count = label(mask & interior)
    for j in range(1, count + 1):
        ok = groups == j
        if ok.sum() < 11:
            continue
        us, vs = s[ok], t[ok]
        pts = [toWorld(a, b) for a, b in zip(us, vs)]
        region = sh.MultiPoint(pts).convex_hull
        if region.geom_type != "Polygon" or region.area > len(pts) * 6.5:
            continue
        result = region.minimum_rotated_rectangle.intersection(shelf.buffer(-0.81))
        if (
            result.geom_type != "Polygon"
            or result.area < 32
            or result.area > len(pts) * 9
        ):
            continue
        cover.append(pack(result.simplify(0.54)))
    return dict(
        offset=[round(float(dx[k]), 2), round(float(dz[k]), 2)],
        score=round(float(score[k]), 3),
        shelf=pack(shelf),
        cover=cover,
    )


candidates = [363, 365, 366, 369, 370, 371, 372, 374, 378, 380, *range(381, 399), 404]
observed = {str(i): a for i in candidates if (a := fit(i))}
print(
    "roof edges",
    len(observed),
    "of",
    len(candidates),
    ", top covers",
    sum(len(e["cover"]) for e in observed.values()),
)
print("indices", " ".join(observed))
(root / "skyline-roofs.json").write_text(
    json.dumps(observed, separators=(",", ":")) + "\n"
)
