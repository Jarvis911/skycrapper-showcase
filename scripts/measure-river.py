"""Floating objects in the April 2022 Ba Son photograph.

Usage after register-bridge.py: python scripts/measure-river.py bridge.jpg
Measurements refer to the existing 1350 by 900 frame. Depth is conditional
on the fitted eye and a level water surface. No navigational use.
"""

import hashlib, json
from pathlib import Path
from math import cos, sin
import sys
import numpy as np
from PIL import Image
from scipy.ndimage import median_filter

dest = Path(__file__).resolve().parents[1] / "src/scene"
shot = json.loads((dest / "bridge-photo.json").read_text())
file = Path(sys.argv[1])
assert (
    hashlib.sha256(file.read_bytes()).hexdigest()
    == "3469694ae833c14df24986abe3d5b45a51e75cd76f98831dc4802547c500a5df"
)
a, b, c, r, f, h = shot["camera"]
stretch = shot["stretch"]
raw = np.asarray(Image.open(file).convert("RGB"))
unit = raw.shape[1] / shot["width"]


def region(x, y, u, v):
    return raw[
        round(y * unit) : round(v * unit), round(x * unit) : round(u * unit), :3
    ].astype(float)


def colour(x, y, u, v, q=50):
    med = np.percentile(region(x, y, u, v), q, axis=(0, 1))
    return "#%02x%02x%02x" % tuple(np.rint(med).astype(int))


# Identify the outside edges of both red flanges and the central stem.
panels = []
for v in [507, 510, 515, 525, 539, 548, 557, 562, 570, 580]:
    red, green, blue = region(0, v, 80, v + 1.6).mean(0).T
    mask = (red > 94) & (red > green * 1.42) & (red > blue * 1.28)
    indices = np.flatnonzero(mask) / unit
    assert len(indices) > 8
    panels.append([v, round(float(indices.min()), 2), round(float(indices.max()), 2)])

# The diagonal drift of the pole is about 4 pixels. Read only the centre
# of the narrow pole where it crosses cables and the parapet.
redRows = []
for v in range(562, 798):
    u = 39.4 - (v - 562) * 0.0174
    red, green, blue = np.median(region(u - 1.13, v, u + 1.13, v + 1), axis=(0, 1))
    redRows.append(red > 110 and red > 1.35 * green and red > 1.2 * blue)
mask = median_filter(np.array(redRows).astype("uint8"), size=5)
stripes = [562, *list(np.flatnonzero(np.diff(mask)).astype(int) + 563), 798]
stripes = [int(k) for k in stripes]
# Exclude any tiny gaps where a foreground rail masks the alternating pole.
stripes = [k for i, k in enumerate(stripes) if i == 0 or k - stripes[i - 1] > 4]
print("pole colour boundaries", stripes)


def depth(v):
    return f * (b + 1.85) / (v - h)


def source(u, v):
    d = depth(v)
    t = (u - 675 - shot["shift"]) * d / (f * stretch)
    return [
        round(a + cos(r) * d - sin(r) * t, 3),
        round(c + sin(r) * d + cos(r) * t, 3),
    ]


def frame(u1, u2, v):
    width = (u2 - u1) * depth(v) / (stretch * f)
    return dict(
        limits=[u1, u2],
        water=v,
        a=source(u1, v),
        b=source(u2, v),
        width=round(width, 2),
        depth=round(depth(v), 2),
        sensitivity=round(max(abs(depth(v + i) - depth(v)) for i in [-2, 2]), 2),
    )


# Port side and end panes on the moored white boat. The small visible
# fraction of the pontoon runs off the image. No estimate of its length.
tender = dict(
    frame(94, 207, 833),
    roof=[[111, 786], [119, 771], [127, 769], [151, 770], [202, 774], [205, 778]],
    hull=[
        [94, 811, 832],
        [104, 810, 832],
        [129, 808, 833],
        [151, 808, 834],
        [183, 811, 833],
        [199, 813, 832],
        [207, 813, 829],
    ],
    glass=[
        [[110, 792], [118, 781], [123, 782], [116, 798]],
        [[122, 797], [130, 781], [141, 782], [133, 799]],
        [[135, 799], [144, 782], [158, 783], [151, 801]],
        [[155, 801], [161, 784], [168, 785], [175, 803]],
        [[179, 804], [173, 785], [199, 786], [197, 806]],
    ],
    cabin=colour(134, 773, 152, 778),
    gelcoat=colour(167, 816, 186, 820),
    glazing=colour(144, 789, 152, 798),
    rubber=colour(134, 809, 174, 813, 12),
    trim=colour(198, 810, 203, 813),
)
landing = dict(
    frame(0, 94, 835),
    panels=panels,
    stripes=stripes,
    rings=[[-1, 818, 13], [38, 818, 13.2], [76, 817, 13.25]],
    railRows=[761, 772, 781, 798],
    poles=[1, 32, 61, 90],
    red=colour(22, 513, 51, 525),
    white=colour(35, 707, 38, 712),
    ochre=colour(15, 810, 22, 819),
    dark=colour(21, 812, 32, 822, 15),
)
# The dark red barge and green vessel meet at approximately u=654. Record
# separately so the two visible waterlines and scales do not get averaged.
barge = dict(
    frame(572, 655, 760),
    rail=753,
    deck=colour(598, 756, 622, 758),
    payload=[[580, 593, 748], [593, 627, 747], [627, 653, 747]],
    paint=[
        colour(579, 751, 583, 753),
        colour(604, 749, 622, 752),
        colour(632, 750, 643, 752),
    ],
)
cargo = dict(
    frame(653, 747, 761),
    rail=752,
    deck=colour(702, 756, 731, 759),
    house=[
        [663, 747],
        [663, 739],
        [658, 739],
        [658, 736],
        [665, 736],
        [665, 732],
        [673, 732],
        [673, 728],
        [682, 728],
        [682, 733],
        [687, 733],
        [687, 735],
        [714, 735],
        [714, 746],
    ],
    windows=[[667, 738, 675], [679, 738, 688], [692, 738, 701], [705, 738, 712]],
    tires=[661, 680, 692, 711, 723, 737],
    accent=colour(714, 739, 721, 743),
    shade=colour(672, 735, 688, 745, 12),
)
# Photographed patches and their apparent diameters. No distribution is
# generated outside the measured view. The green floats stand alone.
leaves = [
    frame(u1, u2, v)
    for u1, u2, v in [
        (457, 462, 793),
        (579, 586, 818),
        (611, 618, 821),
        (742, 769, 823),
        (1246, 1258, 823),
        (532, 544, 846),
        (593, 602, 859),
        (243, 247, 823),
    ]
]
buoys = [
    frame(u1, u2, v)
    for u1, u2, v in [(112, 123, 770), (640, 646, 774), (972, 985, 771)]
]
result = dict(
    tender=tender, landing=landing, barge=barge, cargo=cargo, leaves=leaves, buoys=buoys
)
for name in ["tender", "landing", "barge", "cargo"]:
    print(
        name, {k: result[name][k] for k in ["a", "b", "width", "depth", "sensitivity"]}
    )
(dest / "river-observations.json").write_text(
    json.dumps(result, separators=(",", ":")) + "\n"
)
