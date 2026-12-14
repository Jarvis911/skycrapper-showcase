"""Reconcile the OSM ways from collect-ways.py with the vector-tile layers.

Output references retain the original way IDs. No fallback height is
assigned to an outline without a height or a level count.
"""

from pathlib import Path
import numpy as np
import hashlib, json, re, shapely as sh, sys
from shapely.geometry import Polygon, Point, LineString

root = Path(__file__).resolve().parents[1] / "src/scene"


def load(name):
    return json.loads((root / (name + ".json")).read_text())


data = load("saigon")
sky = load("skyline")
local = load("mapped")
water = load("waterfront")
ways = json.loads(Path(sys.argv[1]).read_text())
origin = Point(0, 0)

# Keep the OSM snapshot and detected roof polygons separate. Use the
# original Overpass geometry and tags, not interpolated mesh elevations.
base = Path(sys.argv[2])


def source(file, expected):
    raw = (base / (file + ".json")).read_bytes()
    oid = hashlib.sha1(b"blob " + str(len(raw)).encode() + b"\0" + raw).hexdigest()
    if oid != expected:
        raise ValueError(f"Unexpected {file} revision {oid}")
    return json.loads(raw)


def metric(x, y):
    e = (x - 106.713826) * 109380
    n = (y - 10.777996) * 110615
    return [round(-0.873 * e + 0.488 * n, 2), round(0.488 * e + 0.873 * n, 2)]


snapshots = [
    source("raw-q1", "ced3dd2a87d37db9ed4d84958598b10007aaaadb"),
    source("raw-q1-extra", "5364a438d842946c5c6a6a17935d87d54003f50a"),
]
q1 = set()
for snapshot in snapshots:
    for feature in snapshot["osm"]["elements"]:
        if (
            feature["type"] != "way"
            or "geometry" not in feature
            or not feature.get("tags")
        ):
            continue
        coords = feature["geometry"]
        if not all(q and "lat" in q and "lon" in q for q in coords):
            continue
        points = [metric(q["lon"], q["lat"]) for q in coords]
        if len(points) < 2:
            continue
        i = str(feature["id"])
        ways[i] = [feature["tags"], points]
        q1.add(i)
fields = {
    "building:colour": "colour",
    "building:material": "material",
    "roof:colour": "roofColour",
    "roof:shape": "roof",
    "roof:height": "rise",
}


def finishes(tags):
    out = {v: tags[k] for k, v in fields.items() if tags.get(k)}
    if "rise" in out:
        out["rise"] = num(out["rise"])
    return out


def ring(xy):
    return Polygon(np.array(xy).reshape(-1, 2)).buffer(0)


def num(t):
    if not t:
        return 0
    m = re.fullmatch(r"(\d+\.?\d*)\s*(?:[mM])?", t.replace(",", "."))
    return float(m.group(1)) if m else 0.0


def outline(p, tol=0.5):
    q = p.simplify(tol)
    return [round(v, 1) for xy in q.exterior.coords[:-1] for v in xy]


def good():
    for i, (t, pts) in ways.items():
        if not {"building", "building:part"}.intersection(t):
            continue
        if pts[-1] != pts[0] or len(pts) < 4:
            continue
        p = Polygon(pts)
        if p.area < 10 or not p.is_valid:
            continue
        yield i, p, t, num(t.get("height")), num(t.get("building:levels"))


lookup = {}
for key, start, rows in [
    ("b", 1, data["buildings"]),
    ("o", 1, sky["outer"]),
    ("f", 0, data["footprints"]),
]:
    for i, p in enumerate(rows):
        row = p[start:]
        if key == "b":
            row = sky["finer"].get(str(i), row)
        lookup[key + str(i)] = ring(row)
for id, info in local["shapes"].items():
    lookup["l" + id] = Polygon(info["ring"])
keys = list(lookup.keys())
targets = list(lookup.values())
tree = sh.STRtree(targets)


def match(p):
    matches = []
    for j in tree.query(p, predicate="intersects"):
        q = targets[j]
        area = p.intersection(q).area
        ratio = area / (p.area + q.area - area)
        matches.append([ratio, keys[j], area / p.area, area / q.area])
    return max(matches, default=[0, "-", 0, 0])


def land(parts):
    return [
        Polygon(
            np.array(o).reshape(-1, 2), [np.array(h).reshape(-1, 2) for h in holes]
        ).buffer(0)
        for o, *holes in parts
    ]


ground = sh.union_all(land(data["land"]) + land(sky["land"]))
sh.prepare(ground)
padded = ground.buffer(2)
sh.prepare(padded)
# Geometry for these three landmarks is already built separately.
exceptions = [
    Point(163, 2068).buffer(80),
    Point(580, -1110).buffer(39),
    Point(797, 85).buffer(42),
]


def excluded(p):
    return any(q.contains(p.centroid) for q in exceptions)


extra = {}
refined = {}
flat = {}
for i, p, t, h, n in good():
    d = origin.distance(p)
    if d > 4760 or excluded(p) or not ground.contains(p.centroid):
        continue
    q, key, ix, iy = match(p)
    if key[0] == "l":
        continue
    if key[0] in ("b", "o") and q >= 0.81:
        # Replacing only outlines of a verified high-overlap single feature
        # avoids cutting pieces out of composite podiums.
        if key in refined and refined[key]["overlap"] >= q:
            continue
        if (
            not h
            and not n
            and len(p.exterior.coords) <= len(lookup[key].exterior.coords)
            and not finishes(t)
        ):
            continue
        record = dict(
            way=int(i),
            overlap=round(q, 4),
            type=t.get("building", "part"),
            **finishes(t),
        )
        if h:
            record["height"] = h
        if n:
            record["levels"] = n
        if t.get("name"):
            record["name"] = t["name"]
        if len(p.exterior.coords) > len(lookup[key].exterior.coords):
            record["outline"] = outline(p, 0.19)
        refined[key] = record
        continue
    if not h and not n:
        if d < 2220 and ix < 0.12 and p.area > 24:
            flat[i] = outline(p)
        continue
    if ix > 0.075 and not (key.startswith("f") and q > 0.77):
        continue
    if (h and h < 1.7) or p.area < 40 or (d > 3150 and max(n * 3.66, h) < 22):
        continue
    if t.get("building") in ("roof", "construction") or t.get("construction"):
        continue
    if not padded.contains(p):
        continue
    if any(
        p.intersection(ring(entry["outline"])).area > p.area * 0.06
        for entry in extra.values()
    ):
        continue
    record = dict(type=t.get("building", "part"), outline=outline(p), **finishes(t))
    if h:
        record["height"] = h
    if n:
        record["levels"] = n
    if t.get("name"):
        record["name"] = t["name"]
    if q > 0.77:
        record["footprint"] = int(key[1:])
    extra[i] = record

surfaces = {}
paths = {}
old_ids = {str(q["id"]) for q in local["areas"] + local["lines"]}
for key in ["edges", "vegetation", "paths", "roads", "ramps", "crossings"]:
    old_ids.update(water[key].keys())
widths = {
    "service": 4,
    "residential": 5.6,
    "unclassified": 5.7,
    "footway": 1.85,
    "path": 1.7,
    "cycleway": 2.55,
    "steps": 1.7,
    "pedestrian": 4.55,
    "living_street": 5.1,
    "primary": 10,
    "trunk": 12,
    "tertiary": 8.8,
    "secondary": 9.3,
    "primary_link": 6,
    "secondary_link": 5.5,
    "tertiary_link": 5.3,
    "trunk_link": 6,
}
core = sh.box(-2245, -2245, 2245, 2245)
known = [LineString(np.asarray(row[1:]).reshape(-1, 2)) for row in data["roads"]]
near = sh.STRtree(known)
for i, (t, p) in ways.items():
    if i in old_ids or len(p) < 2 or not core.contains(Point(p[0])):
        continue
    if t.get("tunnel") == "yes" or t.get("bridge") == "yes" or t.get("indoor") == "yes":
        continue
    if "building" in t or "building:part" in t:
        continue
    if p[0] == p[-1] and len(p) > 3:
        k = (
            t.get("leisure")
            or t.get("amenity")
            or t.get("natural")
            or t.get("landuse")
            or t.get("place")
        )
        if k in (
            "park",
            "pitch",
            "playground",
            "garden",
            "swimming_pool",
            "grass",
            "flowerbed",
            "parking",
            "fountain",
            "scrub",
            "residential",
            "commercial",
            "school",
            "industrial",
            "sports_centre",
            "construction",
            "brownfield",
            "square",
        ):
            poly = Polygon(p)
            if poly.area > 28 and poly.is_valid:
                surfaces[i] = dict(kind=k, ring=outline(poly, 0.6))
    kind = t.get("highway")
    if kind not in widths or t.get("area") == "yes":
        continue
    line = LineString(p)
    if line.length < 9:
        continue
    neighbors = near.query(line.buffer(4))
    if len(neighbors) and line.difference(
        sh.union_all([known[j] for j in neighbors]).buffer(2.36)
    ).length < max(6, line.length * 0.16):
        continue
    w = num(t.get("width")) or 3.2 * num(t.get("lanes")) or widths[kind]
    paths[i] = [
        round(min(w, 19.2), 1),
        *[round(v, 1) for xy in line.simplify(1.14).coords for v in xy],
    ]


# Buildings V3 is a horizontal detection layer only. Filter first by
# confidence, then reject overlaps with mapped buildings or carriageways.
# This is independent evidence of roof area, with no storey count assigned.
def observations():
    layer = source("raw-q1-gob", "2650ed57df0df27f005120e6b150230d6e74ecbc")
    osm = (
        targets
        + [ring(p) for p in flat.values()]
        + [ring(r["outline"]) for r in extra.values()]
    )
    osm.extend(
        Polygon(p).buffer(0)
        for t, p in ways.values()
        if "building" in t and len(p) >= 4 and p[0] == p[-1]
    )
    cached = sh.STRtree(osm)
    streets = [
        LineString(np.asarray(row[1:]).reshape(-1, 2)).buffer(row[0] * 0.37)
        for row in list(data["roads"]) + list(paths.values())
        if row[0] >= 4.1
    ]
    roads = sh.STRtree(streets)
    marked = {}
    for item in layer["rows"]:
        if item["conf"] < 0.80 or item["area"] < 30:
            continue
        p = Polygon([metric(x, z) for x, z in np.array(item["ring"]).reshape(-1, 2)])
        if not p.is_valid or p.area < 30 or not ground.contains(p) or excluded(p):
            continue
        if any(p.intersection(osm[k]).area > p.area * 0.075 for k in cached.query(p)):
            continue
        if any(p.intersection(streets[k]).area > p.area * 0.11 for k in roads.query(p)):
            continue
        marked[item["code"]] = [item["conf"], *outline(p, 0.7)]
    return marked


detected = observations()
print(
    "D1 crosswalk",
    sum(str(x["way"]) in q1 for x in refined.values()),
    "additional",
    len(q1 & set(extra)),
)
print(
    "OSM appearance",
    sum(
        bool(set(fields.values()) & set(r))
        for r in list(refined.values()) + list(extra.values())
    ),
)
# The outer way represents the shopping centre envelope. 461.2 m is the
# spire height and must not be applied to the entire retail podium.
podium = outline(Polygon(ways["622296615"][1]), 0.08)
out = dict(
    refined=refined,
    extra=extra,
    flat=flat,
    paths=paths,
    surfaces=surfaces,
    podium=podium,
    detected=detected,
)
print({k: len(v) for k, v in out.items()})
print("explicit heights", sum(1 for r in extra.values() if "height" in r))
print("finer rings", sum("outline" in r for r in refined.values()))
(root / "district-plan.json").write_text(
    json.dumps(out, ensure_ascii=False, separators=(",", ":")) + "\n"
)
