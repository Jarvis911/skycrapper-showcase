"""Build the optional OpenStreetMap extract used by District.tsx.

Run from the repository root with Python 3.12, mapbox-vector-tile 2.3.0 and
Shapely 2.1. This tool is independent of the frontend and Vercel build.
Data © OpenStreetMap contributors via OpenFreeMap and OpenMapTiles, ODbL 1.0.
https://www.openstreetmap.org/copyright
"""

from pathlib import Path
import sys
from math import atan, degrees, hypot, pi, sinh
import json
from urllib.request import urlopen
from tempfile import TemporaryDirectory
import mapbox_vector_tile as v
from shapely import geometry as g, affinity as a, ops

EDITION = "20261122_124456_pt"
BASE = "https://tiles.openfreemap.org/planet"
OUTPUT = Path(__file__).resolve().parents[1] / "src/scene/saigon.json"


def xyz(a, b):
    # Rotate the longitude and latitude offsets onto the bridge axis.
    dx = (a - 106.713826) * 109380
    dy = (b - 10.777996) * 110615
    return (-0.873 * dx + 0.488 * dy, 0.488 * dx + 0.873 * dy)


def fetch(folder):
    for i in range(13047, 13050):
        for j in range(7697, 7700):
            with urlopen(f"{BASE}/{EDITION}/14/{i}/{j}.pbf", timeout=45) as response:
                (folder / f"{i}-{j}.pbf").write_bytes(response.read())


def tiles(folder):
    for fn in sorted(folder.glob("1304[789]-769[789].pbf")):
        i, j = map(int, fn.stem.split("-"))

        def pos(x, y):
            return xyz(
                (i + x / 4096) / 16384 * 360 - 180,
                degrees(atan(sinh(pi * (1 - 2 * (j + 1 - y / 4096) / 16384)))),
            )

        sp = pos(0, 0)
        dx = pos(1, 0)
        dy = pos(0, 1)

        def trans(poly):
            return a.affine_transform(
                poly, [dx[0] - sp[0], dy[0] - sp[0], dx[1] - sp[1], dy[1] - sp[1], *sp]
            )

        if trans(g.box(0, 0, 4096, 4096)).distance(g.Point(0, 0)) > 2200:
            continue
        tile = v.decode(fn.read_bytes())
        for k in ["water", "building", "transportation", "landcover"]:
            for f in tile.get(k, {}).get("features", []):
                geo = trans(g.shape(f["geometry"]))
                if geo.distance(g.Point(0, 0)) < 2200:
                    yield k, f["properties"], geo


def flat(s):
    if hasattr(s, "geoms"):
        for sub in s.geoms:
            yield from flat(sub)
    elif not s.is_empty:
        yield s


with TemporaryDirectory() as directory:
    folder = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(directory)
    if len(sys.argv) == 1:
        fetch(folder)
    data = list(tiles(folder))

region = g.box(-2250, -2250, 2250, 2250)
origin = g.Point(0, 0)


def coords(seq):
    return [round(n) for pt in seq for n in pt]


def rings(s, tol, amin):
    return [
        [coords(p.exterior.coords[:-1])]
        + [coords(r.coords[:-1]) for r in p.interiors if g.Polygon(r).area > amin]
        for p in flat(s.simplify(tol))
        if p.area > amin
    ]


wet = ops.unary_union(
    [
        s.buffer(0)
        for k, t, s in data
        if k == "water"
        and t.get("class") in ["river", "lake", "canal", "dock"]
        and s.area > 1400
    ]
)
land = rings(region.difference(wet.buffer(1).buffer(-1)), 3, 440)
green = []
roads = []
earthworks = []
sites = []
for k, t, s in data:
    if k == "landcover" and s.area > 1600:
        green.extend(rings(s.intersection(region), 4, 1300))
    if k == "transportation" and t.get("brunnel") != "tunnel":
        construction = t["class"].endswith("_construction")
        width = {
            "primary": 11,
            "secondary": 10,
            "tertiary": 9,
            "minor": 7,
            "service": 5,
            "path": 2,
            "trunk": 13,
            "pier": 4,
            "bridge": 15,
        }.get(t["class"].removesuffix("_construction"))
        if not width:
            continue
        for p in flat(s.intersection(region)):
            if p.geom_type != "LineString" or p.length < 14:
                continue
            d = p.distance(origin)
            if d > 1750 or (d > 690 and width < 7) or (d > 420 and width <= 2):
                continue
            rows = earthworks if construction else roads
            rows.append([width, *coords(p.simplify(1 if d < 350 else 4).coords)])
    if k == "building":
        for q in flat(s.buffer(0)):
            x, z = q.centroid.coords[0]
            d = hypot(x, z)
            if (
                (abs(x) < 165 and -205 < z < 200)
                or d > 2170
                or t.get("hide_3d")
                or (abs(x - 82) < 42 and abs(z + 305) < 42)
            ):
                continue
            h = int(t.get("render_height", 0))
            if h > 145 and (
                hypot(x - 580, z + 1110) < 39
                or hypot(x - 797, z - 85) < 32
                or hypot(x - 165, z - 2050) < 66
            ):
                continue
            if h < 30 and (d > 2020 or q.area < (56 if d < 1500 else 158)):
                continue
            if q.area < 52:
                continue
            if h < 3:
                continue
            if q.area < 290 and d < 930 and h > 25:
                continue
            sites.append((h, q))
# Union tile overlaps at the same height. Keep stepped footprints.
buildings = []
footprints = []
for h in sorted(set(h for h, p in sites)):
    union = ops.unary_union([p for y, p in sites if y == h])
    for p in flat(union):
        if p.area < 65:
            continue
        r = p.simplify(1.65 if p.distance(origin) < 910 else 3.35)
        if len(r.exterior.coords) < 4:
            continue
        outline = coords(r.exterior.coords[:-1])
        # 5 m is the vector tile fallback, not a measured building height.
        if h == 5:
            footprints.append(outline)
        else:
            buildings.append([h, *outline])
# Architectural heights from the CTBUH Ho Chi Minh City register.
# Match by containment, never by list position or the nearest tower.
shapes = [g.Polygon(list(zip(row[1::2], row[2::2]))) for row in buildings]
towers = json.loads(OUTPUT.with_name("tower-heights.json").read_text())
flat_shapes = [g.Polygon(list(zip(row[::2], row[1::2]))) for row in footprints]
adopted = set()
registered = []
for tower in towers:
    point = g.Point(xyz(tower["lon"], tower["lat"]))
    candidates = [
        i for i, q in enumerate(shapes) if buildings[i][0] > 50 and q.contains(point)
    ]
    if tower.get("direct"):
        # No usable tile height. Exclude merged complexes and locations with
        # competing outlines. Only use documented, completed towers.
        matches = [i for i, q in enumerate(flat_shapes) if q.contains(point)]
        if len(matches) != 1 or any(q.contains(point) for q in shapes):
            raise ValueError(tower["name"])
        i = matches[0]
        if (
            i in adopted
            or flat_shapes[i].area > 2500
            or point.distance(flat_shapes[i].centroid) >= 20
        ):
            raise ValueError(tower["name"])
        adopted.add(i)
        registered.append([tower["id"], len(buildings)])
        buildings.append([tower["height"], *footprints[i]])
        continue
    if len(candidates) != 1:
        continue
    i = candidates[0]
    if (
        point.distance(shapes[i].centroid) >= 24
        or abs(buildings[i][0] / tower["height"] - 1) >= 0.25
    ):
        continue
    buildings[i][0] = tower["height"]
    registered.append([tower["id"], i])
# Three District 4 ways use a decimal comma in building:levels. A tile
# elevation of 275 m on a 7,5-level bank is a parsing artefact. Address
# the geometries by containment and retain source and display values.
adjustments = []
for wid, x, z, levels, old in (
    (682692496, 47, -1614, "5,5", 202),
    (683697190, -10, -1610, "7,5", 275),
    (683697158, 19, -1569, "2,5", 33),
):
    match = [
        i
        for i, s in enumerate(shapes)
        if s.contains(g.Point(x, z)) and buildings[i][0] == old
    ]
    if len(match) != 1:
        raise ValueError("Recheck source way " + str(wid))
    i = match[0]
    assert not any(k == i for _, k in registered)
    projected = round(float(levels.replace(",", ".")) * 3.66, 2)
    buildings[i][0] = projected
    adjustments.append(
        dict(way=wid, index=i, levels=levels, tile=old, estimate=projected)
    )
doc = {
    "adjustments": adjustments,
    "registered": registered,
    "footprints": [p for i, p in enumerate(footprints) if i not in adopted],
    "land": land,
    "green": green,
    "roads": roads,
    "earthworks": earthworks,
    "buildings": buildings,
}

OUTPUT.write_text(json.dumps(doc, separators=(",", ":")) + "\n")
print({key: len(value) for key, value in doc.items()})
