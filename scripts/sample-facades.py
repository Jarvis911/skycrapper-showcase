"""Collect aggregate colour measurements, not source image pixels.
Give 0323.jpg and Cầu Ba Son, TP.HCM, 042022.jpg as the two arguments.
Coordinates below refer to the calibrated image grids in framing.ts.
Requires Pillow and NumPy. Original image licences remain with publishers.
"""

from pathlib import Path
import json
import sys
import numpy as np
from PIL import Image


def sample(file, grid, rects):
    im = Image.open(file).convert("RGB")
    result = {}
    for key, (x, y, u, v) in rects.items():
        x, u = [round(a * im.width / grid[0]) for a in [x, u]]
        y, v = [round(a * im.height / grid[1]) for a in [y, v]]
        region = np.asarray(im)[y:v, x:u].reshape((-1, 3))
        tones = [
            "#%02x%02x%02x" % tuple(c)
            for c in np.percentile(region, [12, 50, 90, 99], axis=0).round().astype(int)
        ]
        result[key] = dict(
            dark=tones[0],
            mid=tones[1],
            light=tones[2],
            peak=tones[3],
            brightPercent=round(float(np.mean(region.mean(axis=1) > 154)) * 100, 2),
        )
    return result


dusk = sample(
    sys.argv[1],
    (1500, 1071),
    dict(
        sky=(803, 30, 1033, 165),
        horizon=(1211, 393, 1490, 503),
        river=(1330, 545, 1400, 587),
        marina=(274, 457, 308, 558),
        landmark=(1095, 456, 1099, 493),
        pearl=(1012, 510, 1062, 563),
        crest=(935, 430, 982, 608),
        galleria=(391, 565, 468, 638),
        marsh=(1110, 833, 1290, 1020),
        reeds=(1215, 868, 1329, 972),
        asphalt=(697, 934, 793, 985),
    ),
)
day = sample(
    sys.argv[2],
    (1350, 900),
    dict(
        aqua=(24, 338, 93, 476),
        aqua4=(323, 495, 412, 586),
        sunwah=(1240, 518, 1322, 580),
        pearl=(887, 553, 997, 640),
        landmark=(1122, 310, 1136, 399),
        pylon=(830, 566, 847, 610),
        water=(347, 799, 662, 887),
        sky=(475, 216, 706, 406),
    ),
)
dest = Path(__file__).resolve().parents[1] / "src/scene/facade-samples.json"
dest.write_text(json.dumps(dict(day=day, dusk=dusk), indent=2) + "\n")
