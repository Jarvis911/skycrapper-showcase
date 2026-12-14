"""Rebuild the riverfront layer from four OSM XML map responses.

Usage from the repository root:
  python3 scripts/derive-waterfront.py southeast.osm north.osm west.osm centre.osm
See README for the bounds. Coordinates use the same local metre grid as mapped.json.
© OpenStreetMap contributors, ODbL 1.0.
"""

from math import hypot
from pathlib import Path
from xml.etree.ElementTree import parse
import json
import sys


def project(node):
    e = (float(node.get("lon")) - 106.713826) * 109380
    n = (float(node.get("lat")) - 10.777996) * 110615
    return [round(-0.873 * e + 0.488 * n, 2), round(0.488 * e + 0.873 * n, 2)]


def attributes(e):
    return {t.get("k"): t.get("v") for t in e.findall("tag")}


def collect(paths):
    ways, points, banks = {}, {}, set()
    for path in paths:
        root = parse(path).getroot()
        vertices = {}
        for n in root.findall("node"):
            i = int(n.get("id"))
            xy = vertices[i] = project(n)
            t = attributes(n)
            if t.get("amenity") in ("ferry_terminal", "fountain", "bench") and (
                hypot(*xy) < 1400 or i == 5333120735
            ):
                points[i] = dict(point=xy, kind=t["amenity"], name=t.get("name", ""))
        for r in root.findall("relation"):
            if r.get("id") == "3850169":
                banks.update(
                    int(m.get("ref"))
                    for m in r.findall("member")
                    if m.get("role") == "outer"
                )
        for w in root.findall("way"):
            tags = attributes(w)
            path = [vertices[int(n.get("ref"))] for n in w.findall("nd")]
            ways[int(w.get("id"))] = (tags, path)
    assert banks == {289854266, 1028834653}, banks
    return ways, points, {i: ways[i][1] for i in sorted(banks)}


def extract(ways, points, banks, site):
    ramps, piers, paths, vegetation, roads, crossings, edges, parts = (
        {},
        {},
        {},
        {},
        {},
        {},
        {},
        {},
    )
    # Exclude DEMO-WATERBUS (route=river). These two ways carry route=ferry.
    routes = {
        i: dict(name=t["name"], path=p)
        for i, (t, p) in sorted(ways.items())
        if i in (1021945200, 1517503282) and t.get("route") == "ferry"
    }
    existing = {p["id"] for p in site["lines"] + site["areas"]}
    for i, (t, pts) in sorted(ways.items()):
        if i in existing:
            continue
        near = min(hypot(*p) for p in pts)
        far = max(hypot(*p) for p in pts)
        ring = pts[0] == pts[-1]
        if i in (945317489, 945317490):
            assert t["bridge"] == "yes" and t["lanes"] == "2"
            ramps[i] = pts
        if t.get("man_made") == "pier" and ring:
            piers[i] = pts[:-1]
        if i in (
            1082497108,
            1082497109,
            1082497110,
            1151026868,
            1432358258,
            1432358259,
            1432358260,
            409004246,
            1151129911,
            820801081,
            1116582923,
            1116582924,
            1435251318,
            1435251319,
            402859385,
            1151203205,
            1151203206,
            1151203207,
            1151203208,
            1151203209,
            1151203210,
            193085711,
            193141998,
            781472132,
        ):
            assert ring
            parts[i] = dict(
                name=t.get("name", ""),
                levels=int(t.get("building:levels", 0)),
                height=float(t.get("height", 0)),
                colour=t.get("building:colour", ""),
                ring=pts[:-1],
            )
        kind = t.get("landuse") or t.get("leisure") or t.get("natural")
        if (
            ring
            and far < 1650
            and kind
            in ("heath", "forest", "grass", "park", "garden", "pitch", "greenfield")
        ):
            vegetation[i] = dict(kind=kind, ring=pts[:-1])
        if near >= 1210 or far > 1460:
            continue
        edge = t.get("barrier")
        if edge in ("kerb", "hedge", "wall") or (
            edge == "fence" and not t.get("building")
        ):
            edges[i] = dict(kind=edge, path=pts, height=float(t.get("height", 0)))
        road = t.get("highway")
        if road in ("footway", "path", "pedestrian", "steps") and not t.get("tunnel"):
            if t.get("footway") == "crossing":
                if t.get("crossing:markings") in ("yes", "zebra"):
                    crossings[i] = pts
            elif t.get("area") != "yes":
                paths[i] = pts
        if (
            near < 560
            and road in ("residential", "secondary", "tertiary", "service", "primary")
            and t.get("area") != "yes"
            and not t.get("bridge")
            and not t.get("tunnel")
        ):
            roads[i] = dict(kind=road, lanes=int(t.get("lanes", 0)), path=pts)
    return dict(
        banks=banks,
        routes=routes,
        ramps=ramps,
        piers=piers,
        paths=paths,
        crossings=crossings,
        roads=roads,
        vegetation=vegetation,
        edges=edges,
        parts=parts,
        points=dict(sorted(points.items())),
    )


def replace_banks(district, banks):
    # Each pair of tie points occurs in one tile outline and one OSM way,
    # within 1.5 m. Retain canal mouths and island contours outside them.
    for way, start, end in (
        (289854266, (7, 798), (26, -887)),
        (1028834653, (371, -922), (498, 783)),
    ):

        def nearest(points, target):
            j = min(
                range(len(points)),
                key=lambda i: hypot(points[i][0] - target[0], points[i][1] - target[1]),
            )
            assert hypot(points[j][0] - target[0], points[j][1] - target[1]) < 1.5
            return j

        shoreline = banks[way]
        i, j = nearest(shoreline, start), nearest(shoreline, end)
        center = shoreline[min(i, j) : max(i, j) + 1]
        if i > j:
            center.reverse()
        matches = 0
        for poly in district["land"]:
            points = list(zip(poly[0][::2], poly[0][1::2]))
            if not any(hypot(x - start[0], z - start[1]) < 1.5 for x, z in points):
                continue
            i, j = nearest(points, start), nearest(points, end)
            assert i < j
            poly[0] = [v for xy in points[:i] + center + points[j + 1 :] for v in xy]
            matches += 1
        assert matches == 1


if __name__ == "__main__":
    dest = Path(__file__).resolve().parents[1] / "src/scene"
    out = extract(
        *collect(sys.argv[1:]), json.loads((dest / "mapped.json").read_text())
    )
    assert len(out["ramps"]) == 2 and len(out["piers"]) == 7
    print({k: len(v) for k, v in out.items()})
    (dest / "waterfront.json").write_text(
        json.dumps(out, separators=(",", ":"), ensure_ascii=False) + "\n"
    )

    path = dest / "saigon.json"
    district = json.loads(path.read_text())
    replace_banks(district, out["banks"])
    path.write_text(
        json.dumps(district, separators=(",", ":"), ensure_ascii=False) + "\n"
    )
