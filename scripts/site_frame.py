"""Fitted image coordinates for local land-cover and roof observations."""

from math import sin, cos
from PIL import Image
import numpy as np, hashlib

# Centrelines are fitted at five raster scales. The northern tile uses
# the same orientation and metres / pixel as its southern neighbour.
frames = [
    (
        "E01_S00",
        "7c8c822f293d313010426ea3fb36f49a51f5dc01",
        318.135,
        609.358,
        0.511815,
        0.512752,
        -0.005403,
    ),
    (
        "E00_S00",
        "209fa24a4f0df0d84923217965839160c3c2e124",
        1339.975,
        609.287,
        0.511651,
        0.510385,
        -0.004702,
    ),
    (
        "E01_N01",
        "c051fb59a840f02ca5dc8cdbd87d4ba0ac43635e",
        318.135,
        1633.358,
        0.511815,
        0.512752,
        -0.005403,
    ),
]


def pixels(frame, source):
    path = source / (frame[0] + ".jpg")
    raw = path.read_bytes()
    signature = hashlib.sha1(
        b"blob " + str(len(raw)).encode() + b"\0" + raw
    ).hexdigest()
    assert signature == frame[1]
    return np.asarray(Image.open(path).convert("RGB"), dtype="float32")


def ground(frame, u, v):
    _, _, u0, v0, sx, sy, t = frame
    a = (u - u0) / sx
    b = (v - v0) / sy
    east = a * cos(t) + b * sin(t)
    south = b * cos(t) - a * sin(t)
    return (-0.873 * east - 0.488 * south) / (0.873**2 + 0.488**2), (
        0.488 * east - 0.873 * south
    ) / (0.873**2 + 0.488**2)


def to_photo(frame, x, z):
    _, _, u0, v0, sx, sy, t = frame
    e = -0.873 * x + 0.488 * z
    s = -0.488 * x - 0.873 * z
    return u0 + sx * (cos(t) * e - sin(t) * s), v0 + sy * (sin(t) * e + cos(t) * s)
