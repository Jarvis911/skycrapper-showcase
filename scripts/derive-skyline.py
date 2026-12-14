"""Resolve view-dependent tile simplification and separate landmark parts.
Run with the same nine z14 MVTs as derive-site.py and the Skyscraper
Center city HTML, after derive-site.py and derive-waterfront.py.
Geometry: © OpenStreetMap contributors, OpenFreeMap / OpenMapTiles, ODbL.
"""

from collections import defaultdict
from pathlib import Path
from math import atan, degrees, hypot, pi, sinh
import json
import sys
import mapbox_vector_tile as mvt
import shapely
from shapely import geometry as g, affinity, ops

dest = Path(__file__).resolve().parents[1] / "src/scene"
site = json.loads((dest / "saigon.json").read_text())
water = json.loads((dest / "waterfront.json").read_text())
ctbuh = json.JSONDecoder().raw_decode(
    Path(sys.argv[2]).read_text().split("let buildings = ")[1]
)[0]
by_id = {b["id"]: b for b in ctbuh}


def project(lon, lat):
    e = (lon - 106.713826) * 109380
    n = (lat - 10.777996) * 110615
    return -0.873 * e + 0.488 * n, 0.488 * e + 0.873 * n


coverage = []


def features():
    for i in range(13047, 13050):
        for j in range(7697, 7700):

            def at(x, y):
                return project(
                    (i + x / 4096) / 16384 * 360 - 180,
                    degrees(atan(sinh(pi * (1 - 2 * (j + 1 - y / 4096) / 16384)))),
                )

            x, z = at(0, 0)
            u, v = at(1, 0)
            s, t = at(0, 1)
            matrix = (u - x, s - x, v - z, t - z, x, z)
            coverage.append(affinity.affine_transform(g.box(0, 0, 4096, 4096), matrix))
            tile = mvt.decode((Path(sys.argv[1]) / f"{i}-{j}.pbf").read_bytes())
            for layer in ("building", "landcover", "water", "landuse"):
                for f in tile.get(layer, {}).get("features", []):
                    group = affinity.affine_transform(g.shape(f["geometry"]), matrix)
                    for poly in rings(group):
                        yield layer, f["properties"], f["id"], poly


def rings(poly):
    if hasattr(poly, "geoms"):
        for item in poly.geoms:
            yield from rings(item)
    elif poly.geom_type == "Polygon" and not poly.is_empty and poly.area > 16:
        yield poly


def line(poly, decimals=1):
    return [
        round(c, decimals) if decimals else round(c)
        for pt in poly.exterior.coords[:-1]
        for c in pt
    ]


def outline(xy):
    return g.Polygon(list(zip(xy[::2], xy[1::2]))).buffer(0)


def record(key):
    b = by_id[key]
    result = dict(
        id=key,
        name=b["name_intl"],
        lat=float(b["latitude"]),
        lon=float(b["longitude"]),
        height=float(b["height_architecture"]) if b["height_architecture"] else None,
        floors=b.get("floors_above"),
        use=b.get("main_use_01"),
        status=b["status"],
    )
    if b.get("estimate_floors_above"):
        result["estimatedFloors"] = True
    if b.get("height_tip") and b.get("height_roof"):
        result.update(roof=float(b["height_roof"]), tip=float(b["height_tip"]))
    return result


def getpoint(b):
    return g.Point(project(b["lon"], b["lat"]))


# Keep tiny offsets explicit when a point falls outside a generalised polygon.
# Do not silently snap any locations to a different high-rise.
def anchor_records():
    docs = []
    shapes = [outline(row[1:]) for row in site["buildings"]]
    for key in (13028, 25321, 25331, 25315, 25319, 25313):
        b = record(key)
        p = getpoint(b)
        indices = [
            i
            for i, q in enumerate(shapes)
            if q.distance(p) < 4
            and q.centroid.distance(p) < 33
            and site["buildings"][i][0] > 90
        ]
        assert len(indices) == 1 and b["status"] == "COM", (b, indices)
        i = indices[0]
        assert i not in [j for _, j in site["registered"]]
        assert abs(site["buildings"][i][0] / b["height"] - 1) < 0.32
        b.update(index=i, offset=round(shapes[i].distance(p), 2))
        docs.append(b)
    for key, way in [(38899, 1082497108), (38901, 1082497109), (38902, 1082497110)]:
        b = record(key)
        part = water["parts"][str(way)]
        q = g.Polygon(part["ring"])
        assert b["name"].split()[1] in part["name"] and getpoint(b).distance(q) < 36
        b.update(way=way, offset=round(getpoint(b).distance(q), 2))
        docs.append(b)
    return docs


def extract():
    building = defaultdict(list)
    land = defaultdict(list)
    parts = {}
    bases = {}
    river = []
    for layer, t, fid, poly in features():
        x, z = poly.centroid.coords[0]
        distance = hypot(x, z)
        if (
            layer == "water"
            and t.get("class") in ["river", "lake", "canal", "dock"]
            and poly.area > 1400
        ):
            river.append(poly.buffer(0))
        if layer == "building":
            if fid in [
                12222418712,
                12222418722,
                12222418732,
                12222418742,
                6222966162,
                6222966172,
                6222966150,
            ]:
                if fid != 6222966150 or poly.area < 500:
                    if fid not in parts or poly.area > parts[fid].area:
                        parts[fid] = poly
            if fid in [10410892632, 11015197132]:
                # Parent volumes for the Điện Biên Phủ cluster. The current
                # tile also has taller, separately mapped building parts.
                assert t.get("hide_3d")
                bases[fid] = [t["render_height"], *line(poly)]
            if t.get("hide_3d"):
                continue
            h = int(t.get("render_height", 0))
            if h < 3 or (h == 5 and distance > 4500):
                continue
            if (abs(x) < 165 and -205 < z < 200) or (
                abs(x - 82) < 42 and abs(z + 305) < 42
            ):
                continue
            if h > 145 and (
                hypot(x - 580, z + 1110) < 39
                or hypot(x - 797, z - 85) < 32
                or hypot(x - 165, z - 2050) < 66
            ):
                continue
            if distance > 4600:
                continue
            if h == 5 and distance < 1950:
                continue
            building[h].append(poly.buffer(0))
        elif distance < 2300:
            kind = t.get("subclass") or t.get("class")
            if layer == "water" and t.get("class") in ["swimming_pool", "pond", "lake"]:
                if poly.area < 1400:
                    land[t["class"]].append(poly.buffer(0))
            if layer == "landcover" and kind in [
                "forest",
                "wood",
                "scrub",
                "shrubbery",
                "wetland",
                "orchard",
                "flowerbed",
            ]:
                land[kind].append(poly.buffer(0))
            if layer == "landuse" and t["class"] in [
                "commercial",
                "retail",
                "school",
                "hospital",
                "industrial",
                "university",
            ]:
                land["urban"].append(poly.buffer(0))
    assert len(parts) == 7
    region = ops.unary_union(coverage).buffer(0.1).buffer(-0.1)
    edge = region.difference(g.box(-2249, -2249, 2249, 2249))
    outerland = edge.difference(ops.unary_union(river)).simplify(3.2)
    ground = [
        [
            line(poly, 0),
            *[
                line(g.Polygon(h), 0)
                for h in poly.interiors
                if g.Polygon(h).area > 1000
            ],
        ]
        for poly in rings(outerland)
        if poly.area > 1000
    ]
    assert len(bases) == 2
    return building, land, parts, ground, bases


def additional(building, docs):
    # Retain every existing 3D match. Detailed outlines replace the simplified
    # source only if overlap is unambiguous and covers at least 82% of the union.
    rings3 = [outline(row[1:]) for row in site["buildings"]]
    tree = shapely.STRtree(rings3)
    finer = {}
    far = []
    flat = []
    for h, polys in sorted(building.items()):
        if h == 5:
            flat = polys
            continue
        for poly in rings(ops.unary_union(polys)):
            x, z = poly.centroid.coords[0]
            d = hypot(x, z)
            if poly.area < 44 or d > 4460 or h < 30 and d > 2140 or h < 70 and d > 3560:
                continue
            overlaps = []
            for i in tree.query(poly, predicate="intersects"):
                other = rings3[i]
                area = other.intersection(poly).area
                ratio = area / (other.area + poly.area - area)
                if ratio > 0.82:
                    overlaps.append(int(i))
            if len(overlaps) == 1:
                i = overlaps[0]
                if h >= 45 and abs(site["buildings"][i][0] / h - 1) < 0.27:
                    finer[i] = line(poly.simplify(0.34))
                continue
            if (
                d < 2170
                and poly.area >= 65
                and (h >= 30 or d < 2020 and poly.area >= (56 if d < 1500 else 158))
            ):
                continue
            if d < 2170 and h >= 30 and poly.area < 290 and d < 930:
                continue
            if d < 2170 and any(
                poly.intersection(rings3[i]).area > poly.area * 0.33
                for i in tree.query(poly)
            ):
                continue
            far.append((h, poly))
    far.sort(key=lambda t: (t[0], t[1].bounds))
    # Completed records beyond the original 2.17km catchment. Use a unique
    # containing envelope and reject ambiguous matches, including tile seams.
    for t in ctbuh:
        if (
            t.get("status") != "COM"
            or not t.get("height_architecture")
            or not t.get("latitude")
            or not t.get("longitude")
        ):
            continue
        b = record(t["id"])
        q = getpoint(b)
        if not 2180 < hypot(q.x, q.y) < 4350:
            continue
        matches = [i for i, (h, p) in enumerate(far) if p.contains(q) and h > 35]
        if len(matches) == 1:
            i = matches[0]
            h, p = far[i]
            if p.centroid.distance(q) > 24 or abs(h / b["height"] - 1) > 0.25:
                continue
            far[i] = (b["height"], p)
            b["outer"] = i
            docs.append(b)
        elif not matches:
            candidate = [p for p in flat if p.contains(q)]
            if len(candidate) != 1:
                continue
            p = candidate[0]
            if p.area > 2500 or p.area < 280 or p.centroid.distance(q) > 18:
                continue
            b["outer"] = len(far)
            b["direct"] = True
            far.append((b["height"], p))
            docs.append(b)
    return finer, [
        [h, *line(poly.simplify(0.65 if h >= 80 else 1.65))] for h, poly in far
    ]


docs = [record(i) for i in (18192, 736, 45226)] + anchor_records()
building, land, parts, ground, bases = extract()
finer, far = additional(building, docs)
assert len(set(r.get("index") for r in docs if "index" in r)) == 6
assert len(set(r["outer"] for r in docs if "outer" in r)) == sum(
    "outer" in r for r in docs
)
context = {
    "records": docs,
    "land": ground,
    "parents": bases,
    "parts": {fid: line(p) for fid, p in sorted(parts.items())},
    "finer": dict(sorted(finer.items())),
    "outer": far,
    "cover": {
        key: [
            line(p.simplify(1.15), 0)
            for p in rings(ops.unary_union(rows))
            if p.area > 60 and len(p.exterior.coords) > 3
        ]
        for key, rows in sorted(land.items())
    },
}
print(
    {key: len(v) for key, v in context.items()},
    {k: len(v) for k, v in context["cover"].items()},
)
(dest / "skyline.json").write_text(
    json.dumps(context, separators=(",", ":"), ensure_ascii=False) + "\n"
)
