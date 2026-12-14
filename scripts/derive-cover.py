"""Extract coarse field observations from the reference frames described in README.

Inputs are 1024×1024 map frames in one directory. A vegetation sample denotes
the centre of a vegetation patch. It is not a count, tree position, species,
or measured height. Retain no pixels or textures. The public Hallmark photo
provides independent open-water observations where the dates disagree.
"""

from pathlib import Path
from math import cos, sin
from site_frame import frames, ground, to_photo, pixels
import json, sys
from trace_wetland import observations
import numpy as np
from scipy.ndimage import gaussian_filter, maximum_filter
from scipy.spatial import cKDTree
import shapely as sh
from shapely.geometry import Point, Polygon, LineString

dest = Path(__file__).resolve().parents[1] / "src/scene"
source = Path(sys.argv[1])
site = json.loads((dest / "mapped.json").read_text())
district = json.loads((dest / "saigon.json").read_text())
shore = json.loads((dest / "waterfront.json").read_text())
photo = json.loads((dest / "photography.json").read_text())["tower"]


def base(u, v):
    x, y, z, t, f, h = photo["camera"]
    d = f * y / (v - h)
    l = (u - photo["width"] / 2 - photo["shift"]) * d / f
    return (x + cos(t) * d - sin(t) * l, z + sin(t) * d + cos(t) * l)


def check():
    # Visual cross-check of pier extents on the fitted image, at grid scale.
    # Compare the outer bounds at the reference resolution, rounded to pixels.
    checks = {
        605133467: (80, 666, 106, 693),
        1007850436: (256, 141, 316, 193),
        1062750099: (158, 231, 218, 277),
        1375774494: (40, 361, 73, 394),
    }
    for key, limits in checks.items():
        p = np.array([to_photo(frames[0], *q) for q in shore["piers"][str(key)]])
        assert np.max(np.abs(np.r_[p.min(0), p.max(0)] - limits)) < 3


def basins():
    # Visible boundaries on 0323.jpg, clipped at its right edge.
    traces = [
        (
            1221967506,
            [
                (1498, 816),
                (1457, 811),
                (1419, 805),
                (1368, 796),
                (1347, 800),
                (1359, 813),
                (1405, 836),
                (1420, 851),
                (1466, 865),
                (1498, 884),
            ],
        ),
        (
            1221967506,
            [
                (1498, 894),
                (1461, 875),
                (1407, 876),
                (1382, 891),
                (1391, 909),
                (1449, 928),
                (1498, 948),
            ],
        ),
        (
            1222153995,
            [
                (1499, 724),
                (1456, 722),
                (1409, 713),
                (1365, 701),
                (1320, 694),
                (1304, 685),
                (1366, 693),
                (1403, 699),
                (1450, 704),
                (1498, 714),
            ],
        ),
    ]
    lots = {
        area["id"]: Polygon(area["ring"])
        for area in site["areas"]
        if area["kind"] == "brownfield"
    }
    water = []
    for lot, coords in traces:
        outline = Polygon([base(*q) for q in coords]).intersection(lots[lot])
        assert outline.area > 10
        water.append(outline)
    # Very dark standing water is restricted to existing OSM reedbeds.
    # The bank and extent change with the capture date.
    frame = frames[0]
    a = pixels(frame, source)
    red, green, blue = a.transpose((2, 0, 1))
    wet = (red < 13) & (green < 21) & (blue < 15) & (blue > 2)
    reeds = sh.union_all(
        [Polygon(r["ring"]) for r in site["areas"] if r["kind"] == "reedbed"]
    )
    yy, xx = np.where(wet & (gaussian_filter(wet.astype(float), 1.1) > 0.62))
    x, z = ground(frame, xx + 0.5, yy + 0.5)
    i = sh.contains_xy(reeds.buffer(3), x, z)
    print("Dark patches in reedbeds", np.count_nonzero(i))
    patches = sh.union_all(sh.buffer(sh.points(x[i], z[i]), 1.63, quad_segs=3))
    for part in sh.get_parts(patches):
        if part.area > 68:
            water.append(part)
    # Small transition at the edge of a clipped observation. Do not create
    # inferred water across a road or the boundary of a parcel.
    joined = (
        sh.union_all(water)
        .buffer(1.39)
        .buffer(-1.39)
        .intersection(sh.union_all(list(lots.values())))
    )
    coarse = [p.simplify(0.68) for p in sh.get_parts(joined) if p.area > 40]
    return observations(sys.argv[2], lots, coarse, base, photo)


def shape(row):
    return list(zip(row[::2], row[1::2]))


def plants(water):
    land = sh.union_all(
        [
            Polygon(shape(p[0]), [shape(h) for h in p[1:]]).buffer(0)
            for p in district["land"]
        ]
    )
    roofs = [Polygon(g["ring"]) for g in site["shapes"].values()]
    roofs.extend(Polygon(shape(p[1:])).buffer(0) for p in district["buildings"])
    roofs.extend(Polygon(shape(p)).buffer(0) for p in district["footprints"])
    rd = [
        LineString(a["path"]).buffer(a["lanes"] * 1.47 if a["lanes"] else 2.41)
        for a in site["lines"]
        if a["kind"] != "tree_row"
    ]
    rd.extend(
        LineString(shape(row[1:])).buffer(0.41 * row[0])
        for row in district["roads"]
        if row[0] >= 5
    )
    excluded = sh.union_all(roofs + rd + water)
    logged = cKDTree(np.array([a[1:] for a in site["tree"]]))
    field = sh.union_all(
        [
            Polygon(r["ring"])
            for r in site["areas"]
            if r["kind"] in ("reedbed", "brownfield", "construction")
        ]
    )
    trees = []
    scrub = []
    for obj in (land, excluded, field):
        sh.prepare(obj)
    for frame in frames:
        im = pixels(frame, source)
        r, g, b = im.transpose(2, 0, 1)
        green = (g > 19) & (g > 1.17 * r) & (g > 1.18 * b) & (2 * g - r - b > 22)
        foliage = green & (r < 56) & (g < 94) & (b < 51)
        shade = np.clip((112 - g) / 79, 0, 1)
        score = gaussian_filter(foliage * (0.55 + shade * 0.45), 1.14)
        texture = gaussian_filter(g * g, 2.8) - gaussian_filter(g, 2.8) ** 2
        # Discard large uniform lawns. Select local peaks only, never scatter
        # points in an area of unknown vegetation.
        strength = score * (0.5 + 0.5 * np.clip(texture / 455, 0, 1))
        for near, size in [(True, 4), (False, 7)]:
            peaks = (maximum_filter(strength, size) == strength) & (
                score > (0.41 if near else 0.56)
            )
            v, u = np.where(peaks & (strength > (0.32 if near else 0.42)))
            x, z = ground(frame, u + 0.5, v + 0.5)
            d = np.hypot(x, z)
            good = sh.contains_xy(land, x, z) & ~sh.contains_xy(excluded, x, z)
            good &= d < 525 if near else (d >= 525) & (d < 2160)
            good &= logged.query(np.stack((x, z), axis=1))[0] > 4.7
            in_lot = sh.contains_xy(field, x, z)
            for n in np.where(good)[0]:
                q = round(float(x[n])), round(float(z[n]))
                if not land.contains(Point(q)) or excluded.contains(Point(q)):
                    continue
                width = int(round(4.4 + float(score[v[n], u[n]]) * 6.9))
                trees.append([*q, -width if in_lot[n] else width])
        # Aggregate into 4 m cells, within the mapped vacant lots.
        # Keep continuous foliage distinct from the discrete canopy samples.
        if frame[0] != "E01_S00":
            continue
        x, z = np.meshgrid(np.arange(-447, -89, 4), np.arange(-248, 283, 4))
        x, z = x.flatten(), z.flatten()
        u, v = to_photo(frame, x, z)
        u, v = np.floor(u).astype(int), np.floor(v).astype(int)
        active = sh.contains_xy(field, x, z) & (~sh.contains_xy(excluded, x, z))
        mass = gaussian_filter(green.astype(float), 1.0)[v, u]
        dense = gaussian_filter(foliage.astype(float), 1.0)[v, u]
        for n in np.where(active & (mass > 0.4))[0]:
            scrub.append(
                [int(x[n]), int(z[n]), round(float(2 * mass[n] + 5 * dense[n]))]
            )
    return sorted(trees), scrub


def outline(p):
    return [[round(x, 3), round(z, 3)] for x, z in p.exterior.coords[:-1]]


check()
water, shoots, bank = basins()
patches, scrub = plants(water)

# The cap's corner is the point with the largest horizontal radius.
# Save a fourth scale only where the sample's full width could cover
# open water. Round down, including a margin for coordinate precision.
shore = sh.union_all([Polygon(outline(p)) for p in water])
for cells, size in [(patches, 0), (scrub, 1), (shoots, 0.375)]:
    x, z, d = np.asarray(cells).T
    r = (
        np.abs(d) * 0.635
        if not size
        else size * (0.56 * np.sqrt(2)) * (5 + 2.65 * d / 7)
    )
    gap = sh.distance(sh.points(np.stack([x, z], axis=1)), shore)
    for i in np.where(gap < r)[0]:
        cells[i].append(float(np.floor(1000 * gap[i] / r[i]) / 1000))
print("Cells in fallow lots", len(scrub))
print("Basins", len(water), [round(p.area) for p in water])
print(
    "Vegetation samples",
    len(patches),
    "including",
    sum(row[2] < 0 for row in patches),
    "in undeveloped lots",
)
(dest / "cover.json").write_text(
    json.dumps(
        dict(
            basins=[outline(p) for p in water],
            patches=patches,
            scrub=scrub,
            shoots=shoots,
            bank=bank,
        ),
        separators=(",", ":"),
    )
    + "\n"
)
