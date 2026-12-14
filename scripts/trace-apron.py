"""Measure the Hallmark's street arcade, corner gardens and stairs.

Run after register-photos.py. Points are in the image grids used by that
script. Survey dimensions are unavailable. The three images agree on
the distinct front and recessed planes but do not agree exactly on scale.
"""

import json
from math import sin, cos
from pathlib import Path
from statistics import median

root = Path(__file__).resolve().parents[1] / "src/scene"
photos = json.loads((root / "photography.json").read_text())
base = json.loads((root / "mapped.json").read_text())["shapes"]["1518796652"]["ring"]


def ground(name, u, v, y=0):
    photo = photos[name]
    x, h, z, t, f, k = photo["camera"]
    distance = f * (h - y) / (v - k)
    side = (u - photo["width"] / 2 - photo["shift"]) * distance / f
    return [
        round(x + distance * cos(t) - side * sin(t), 2),
        round(z + distance * sin(t) + side * cos(t), 2),
    ]


def height(name, x, z, v):
    a, b, c, t, f, k = photos[name]["camera"]
    return round(b - (v - k) * ((x - a) * cos(t) + (z - c) * sin(t)) / f, 2)


# Bottom edge of the continuous glass façade, not the soffit behind it.
edge = []
for view, points in [
    ("tower", [(3, 730), (2, 813), (1, 811)]),
    ("corner", [(2, 726), (1, 728)]),
    ("elevation", [(3, 355), (2, 356)]),
]:
    for i, v in points:
        edge.append([view, i, v, height(view, *base[i], v)])


def street(uv):
    return [ground("corner", *p) for p in uv]


# Four risers fit the repeated nosings near the centre of the landing.
# Their depth and rise are estimates, not measurements for access design.
riser_count = 4
landing = round(0.15 + riser_count * 0.14, 2)
# A sill is visible at v=396..399 in the panorama. Infer its setback
# with the height of the raised paving instead of the carriageway datum.
sills = [
    [u, v, *ground("elevation", u, v, landing)]
    for u, v in [(438, 398), (571, 399), (724, 397), (852, 398), (1018, 398)]
]
recess = round(median(r[3] for r in sills), 2)


# Short, separate runs of fascia below the high-level glazing.
# Record both edges of each run as a u-coordinate on the plane above.
def x_at(u, z):
    cx, _, cz, t, f, _ = photos["elevation"]["camera"]
    r = (u - 750) / f
    return round(cx + (z - cz) * (cos(t) - r * sin(t)) / (sin(t) + r * cos(t)), 2)


def span(points, z):
    return [[x_at(end, z), x_at(start, z)] for start, end in points]


tabs = span(
    [
        (431, 475),
        (524, 569),
        (617, 662),
        (710, 754),
        (803, 847),
        (896, 940),
        (985, 1028),
    ],
    -24.5,
)
# Across R12 the stone retaining wall is interrupted under two of
# these bays. The planting channel runs along its outside edge.
walls = span([(405, 693), (713, 754), (886, 924)], -24.8)
# Registration for the opposite curb uses the photographed trunk bases.
beds = span([(466, 815), (846, 1045)], -30.25)
# Visible crop across the street. The upper and lower foliage edges are
# less distinct than the pole bases and are only approximate.
canopy = []
for (x, z), u, top, base_v, width in zip(
    photos["frontage"],
    [524, 603, 678, 775, 855, 934, 1016],
    [360, 365, 377, 351, 360, 375, 371],
    [441, 441, 441, 440, 441, 440, 439],
    [51, 55, 42, 59, 54, 53, 53],
):
    m = abs(x_at(u + 1, z) - x_at(u - 1, z)) * 0.5
    canopy.append(
        [
            u,
            top,
            base_v,
            width,
            round(
                height("elevation", x, z, top) - height("elevation", x, z, base_v), 2
            ),
            round(m * width, 2),
        ]
    )
left = [
    (599, 750),
    (654, 800),
    (684, 817),
    (713, 818),
    (716, 807),
    (694, 793),
    (660, 787),
    (610, 743),
]
right = [
    (777, 818),
    (809, 819),
    (850, 792),
    (902, 756),
    (929, 741),
    (918, 734),
    (892, 747),
    (842, 781),
    (813, 796),
    (783, 803),
]
corner = [
    (597, 862),
    (633, 891),
    (669, 907),
    (715, 917),
    (754, 920),
    (794, 919),
    (836, 911),
    (876, 896),
    (912, 874),
    (949, 839),
]
# Elliptical bend fitted to the traced curb, constrained by the OSM
# service lane and the edge of the boulevard. Clip the two tails to
# avoid painting over traffic lanes where the views diverge.
bend = street(corner)
bend = [[max(x, -46.64), max(z, -31.06)] for x, z in bend]
steps = street([(714, 818), (776, 818)])
# Vertical stone faces. Include a lip of similar height along the arcade edge.
heights = []
for u, v, w in [(700, 818, 798), (797, 819, 801), (667, 807, 788), (910, 750, 736)]:
    x, z = ground("corner", u, v)
    heights.append(round(height("corner", x, z, w), 2))
# Only the observed ends are used. No guess about trees hidden by a wall.
# In the oblique shot the door jambs define a second, shallower
# plane at the chamfer. Its north return is obscured by the terrace.
jambs = [
    ground("corner", u, v, landing)
    for u, v in [(713, 774), (800, 775), (887, 722), (985, 662)]
]
return_x = round(median(x for x, z in jambs[1:]), 2)
# Infill between the visible jambs only. Retain the mapped back,
# which neither camera looks into.
store = [
    base[0],
    [return_x, jambs[-1][1]],
    [return_x, jambs[1][1]],
    jambs[0],
    [jambs[0][0], recess],
    [sills[0][2], recess],
    *base[4:],
]
result = dict(
    jambs=jambs,
    store=store,
    lintel=edge,
    soffit=round(median(r[-1] for r in edge), 2),
    sills=sills,
    recess=recess,
    tabs=tabs,
    walls=walls,
    beds=beds,
    canopy=canopy,
    landing=landing,
    risers=riser_count,
    steps=steps,
    rimSamples=heights,
    rim=round(median(heights), 2),
    corners=[street(left), street(right)],
    curb=bend,
    mast=ground("corner", 774, 909),
    cabinet=ground("corner", 590, 828),
)
(root / "apron.json").write_text(json.dumps(result, indent=2) + "\n")
