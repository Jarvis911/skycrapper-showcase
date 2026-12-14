"""Derive the local OSM layer. Supply a Geofabrik Vietnam .osm.pbf file
and OSM XML map extracts covering the boxes recorded in the README.
Requires osmium 4.4. © OpenStreetMap contributors, ODbL 1.0.
"""

import json
import sys
from math import hypot
from pathlib import Path
from xml.etree.ElementTree import parse
import osmium


def xy(lon, lat):
    east, north = (lon - 106.713826) * 109380, (lat - 10.777996) * 110615
    return (
        round(-0.873 * east + 0.488 * north, 2),
        round(0.488 * east + 0.873 * north, 2),
    )


def points(path):
    tags = osmium.filter.TagFilter(
        ("natural", "tree"),
        ("highway", "street_lamp"),
        ("highway", "traffic_signals"),
        ("shop", "convenience"),
    )
    for n in osmium.FileProcessor(path, osmium.osm.NODE).with_filter(tags):
        if abs(n.lon - 106.713826) > 0.024 or abs(n.lat - 10.777996) > 0.024:
            continue
        x, z = xy(n.lon, n.lat)
        if hypot(x, z) > 2180:
            continue
        if n.tags.get("shop") and "GS25" not in n.tags.get("name", "").upper():
            continue
        yield n.id, x, z, n.tags.get("natural") or n.tags.get(
            "highway"
        ) or "GS25", n.tags.get("height")


def local(paths):
    result = {}
    for path in paths:
        xml = parse(path).getroot()
        coords = {
            n.get("id"): xy(float(n.get("lon")), float(n.get("lat")))
            for n in xml.findall("node")
        }
        for w in xml.findall("way"):
            tags = {t.get("k"): t.get("v") for t in w.findall("tag")}
            result[int(w.get("id"))] = (
                tags,
                [coords[n.get("ref")] for n in w.findall("nd")],
            )
    return result


def package(nodes, ways):
    # Keep IDs for direct checks against the original map. No random filling.
    areas = []
    shapes = {}
    lines = []
    for i, (t, p) in sorted(ways.items()):
        # Preserve distinct OSM land-cover classes and their way IDs.
        category = (
            t.get("wetland") or t.get("water") or t.get("leisure") or t.get("landuse")
        )
        if (
            category
            in (
                "reedbed",
                "pond",
                "park",
                "garden",
                "grass",
                "brownfield",
                "construction",
                "pitch",
                "fairground",
                "recreation_ground",
            )
            and p[0] == p[-1]
            and min(hypot(x, z) for x, z in p) < 450
            and max(hypot(x, z) for x, z in p) < 640
        ):
            areas.append(
                dict(
                    id=i, kind=category, ring=p[:-1], fence=t.get("barrier") == "fence"
                )
            )
        if (
            i in (1082491359, 1347034687, 1347034688, 732223036)
            or 1159237476 <= i <= 1159237481
            or i
            in (
                1518796651,
                1518796652,
                1518796654,
                1518796655,
                1518796656,
                1518796657,
                1518796658,
            )
        ):
            assert p[0] == p[-1]
            shapes[str(i)] = {
                "levels": int(t.get("building:levels", 0)),
                "ring": p[:-1],
            }
        if t.get("natural") == "tree_row" or i in (
            321564421,
            321564423,
            1531738346,
            1271910144,
            1518796653,
            1042767841,
            1065495434,
            454227961,
            732220096,
            732223025,
            1055778745,
            1055778746,
            1055778747,
            1242125860,
            732231389,
            886167519,
            1221967487,
            1221967488,
            1221967489,
            1221967490,
            1288251425,
            1288251426,
            1288251427,
            1288251428,
            1314325948,
        ):
            lines.append(
                {
                    "id": i,
                    "kind": t.get("natural") or t.get("highway"),
                    "lanes": int(t.get("lanes", 0)),
                    "path": p,
                }
            )
    output = {"shapes": shapes, "lines": lines, "areas": areas}
    # The PBF reader yields a single pass. Materialise the filtered nodes once
    # so later classes see the same input as the first (trees).
    ordered = sorted(nodes)
    for k in ("tree", "street_lamp", "traffic_signals", "GS25"):
        output[k] = [[i, x, z] for i, x, z, tag, h in ordered if tag == k]
    return output


if __name__ == "__main__":
    data = package(points(sys.argv[1]), local(sys.argv[2:]))
    target = Path(__file__).resolve().parents[1] / "src/scene/mapped.json"
    target.write_text(json.dumps(data, separators=(",", ":")) + "\n")
