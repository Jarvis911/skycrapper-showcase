"""Read validated OSM blocks from a Geofabrik .osm.pbf regional extract.

Usage: python scripts/collect-ways.py region.osm.pbf ways.json
The full Vietnam file can also be used. Limit source way IDs to the last
complete way in the supplied partial snapshot for exact reproduction.
"""

import json, osmium, sys, math
from pathlib import Path


def local(x, y):
    e = (x - 106.713826) * 109380
    n = (y - 10.777996) * 110615
    return [round(-0.873 * e + 0.488 * n, 2), round(0.488 * e + 0.873 * n, 2)]


def extract(path, limit=None):
    ways = {}
    types = (
        "building",
        "building:part",
        "height",
        "building:levels",
        "highway",
        "landuse",
        "natural",
        "railway",
        "leisure",
        "sport",
        "water",
        "barrier",
        "amenity",
        "shop",
    )
    reader = (
        osmium.FileProcessor(path)
        .with_locations("flex_mem")
        .with_filter(osmium.filter.EntityFilter(osmium.osm.WAY))
        .with_filter(osmium.filter.KeyFilter(*types))
    )
    for w in reader:
        if limit and w.id > limit:
            break
        if not len(w.nodes) or not w.nodes[0].location.valid():
            continue
        p = w.nodes[0]
        if not (106.652 < p.lon < 106.774 and 10.722 < p.lat < 10.831):
            continue
        if not all(pt.location.valid() for pt in w.nodes):
            continue
        pts = [local(pt.lon, pt.lat) for pt in w.nodes]
        if min(math.hypot(x, z) for x, z in pts) > 5150:
            continue
        ways[w.id] = [dict(w.tags), pts]
    return ways


if __name__ == "__main__":
    result = extract(sys.argv[1], int(sys.argv[3]) if len(sys.argv) > 3 else None)
    print(len(result), "ways through", max(result))
    Path(sys.argv[2]).write_text(json.dumps(result, ensure_ascii=False))
