"""Fit the visible Metropole façades to the calibrated photograph grids.
No photographs are stored in the output. End wall traces are horizontal
scan-line locations of the glass / cement transition in the two Maison
Office images. Each visible face has its own local coordinate system. The
slab pitch counts visible repeats, not floors or units in a building.
"""

from pathlib import Path
from math import hypot, cos, sin
import json, sys, hashlib
from PIL import Image
from scipy.signal import find_peaks
import numpy as np

folder = Path(__file__).resolve().parents[1] / "src/scene"
site = json.loads((folder / "mapped.json").read_text())["shapes"]
photo = json.loads((folder / "facade-photos.json").read_text())


def normalized(values):
    return [round(float(v), 4) for v in values]


def contour(anchor, ground, roof, marks):
    x1, x2 = anchor
    return [
        [round((ground - v) / (ground - roof), 4), round((u - x1) / (x2 - x1), 4)]
        for v, u in reversed(marks)
    ]


# Northern wing at left of The Hallmark in the front elevation. The fixed
# edge of the grey return is at u=250, with a pale reveal at 253..262.
northern = contour(
    [206, 284],
    618,
    361,
    [
        (370, 232),
        (392, 231),
        (414, 230),
        (436, 226),
        (458, 222),
        (480, 219),
        (502, 215),
        (524, 211),
        (535, 210),
        (546, 210),
        (557, 211),
        (568, 213),
        (579, 216),
        (590, 217),
        (601, 219),
        (612, 221),
    ],
)
# The diagonal view shows the opposite hand on the other block. Here
# the fixed edge is at u=264, and the return starts closest to the river.
southern = contour(
    [250, 308],
    585,
    377,
    [
        (381, 289),
        (403, 289),
        (414, 290),
        (436, 293),
        (458, 296),
        (480, 300),
        (502, 303),
        (513, 305),
        (524, 305),
        (535, 304),
        (546, 303),
        (557, 301),
        (568, 302),
    ],
)

# The relative positions of the projecting balcony stacks are measured
# on the long elevation of 1347034687 facing the court. Invert perspective
# between its two ends using the calibrated camera depths.
a, b, c, t, f, h = photo["diagonal"]["camera"]
p = site["1347034687"]["ring"]


def depth(q):
    x, z = q
    return (x - a) * cos(t) + (z - c) * sin(t)


d0, d1 = map(depth, [p[3], p[2]])


def along(u):
    q = (u - 307) / (405 - 307)
    return q * d0 / ((1 - q) * d1 + q * d0)


def levels(bounds, marks):
    lo, hi = bounds
    step = float(np.median(np.diff(marks)))
    return dict(
        pitch=round(step, 2),
        slabs=normalized([(lo - v) / (lo - hi) for v in reversed(marks)]),
    )


opera = levels(
    (696, 294),
    [
        347,
        376,
        392,
        410,
        427,
        444,
        461,
        478,
        495,
        512,
        529,
        546,
        564,
        581,
        598,
        615,
        632,
        650,
        667,
    ],
)
crest = levels(
    (475, 140),
    [
        200,
        215,
        230,
        245,
        260,
        275,
        291,
        306,
        321,
        335,
        351,
        366,
        381,
        396,
        411,
        426,
        441,
        455,
    ],
)

def return_glass(filename):
    """Intersect visible joints with the short wall, without moving the map."""
    image=Path(filename)
    assert hashlib.sha256(image.read_bytes()).hexdigest()=="225b4634b9aaab37e8df3e8ce5872ff569e20cc4e22dc8500425a7b49cb6f98a"
    pixel=np.asarray(Image.open(image).convert('RGB'),float)
    record=json.loads((folder/'photography.json').read_text())['tower']
    eye,y,z,angle,lens,horizon=record['camera']
    block=site['1347034688']['ring']
    A,B=np.array(block[0]), np.array(block[3])
    axis=(B-A)/np.linalg.norm(B-A)
    length=np.linalg.norm(B-A)
    def plane(u):
        t=(u-750-record['shift'])/lens
        ray=np.array([cos(angle)-t*sin(angle),sin(angle)+t*cos(angle)])
        return np.linalg.solve(np.stack([axis,-ray],axis=1),np.array([eye,z])-A)
    # Edge under the roof trim, then the outer balcony noses. Both coordinates
    # are read at the nearest end. Repeat the offset along the parallel face.
    edge,depth=plane(49)
    rail=plane(64)[0]-edge
    inset=length-edge
    assert 1<inset<3 and 1<rail<inset
    outline=block[:2]+[
      [round(float(a),4) for a in np.array(p)-inset*axis] for p in block[2:]
    ]
    # Minima of the mean luminance profile across the upper glass. The
    # bright row below this strip contains a reflection and is excluded.
    strip=pixel[305:513,:51].mean((0,2))
    joints=find_peaks(-strip,distance=6,prominence=2.6)[0].tolist()
    assert len(joints)==5
    offsets=[round(float(edge-plane(u)[0]),3) for u in joints]
    # Derive the horizontal joints separately. A visible lit balcony can
    # be offset vertically from the line across the adjacent glass.
    lows=find_peaks(-pixel[308:680,:42].mean((1,2)),distance=12,prominence=6.5)[0]+308
    seams=[int(q) for q in lows if q<=546 or q>=593]
    # Grades of amber light, without assigning rooms or inferring occupancy.
    panels=[]
    for top,bottom in [(531,545),(620,636),(639,654)]:
        grades=[]
        for l,r in zip(joints,joints[1:]):
            red,green,blue=np.median(pixel[top:bottom,l+2:r-1],(0,1))
            grade=0 if red<63 or red-blue<19 else np.searchsorted([92,128,166],red)+1
            grades.append(int(grade))
        panels.append(dict(top=top,bottom=bottom,glow=grades))
    # Convert image rows to relative heights between the two observed ends.
    # The roof heights are independent readings in roof-observations.json.

    # The first balcony stack turns towards the camera. Its illuminated
    # return cuts across the sightline. Read the 19 regular maxima and
    # the vertical falloff over the repeated lower group. Exclude the
    # extra lights between 349 and 373 where the top bay has two lines.
    scan=pixel[:,51:64,0].mean(axis=1)
    marks=np.rint(696-(696-294)*np.array(opera['slabs'])).astype(int)
    peaks=np.array([i-2+int(scan[i-2:i+3].argmax()) for i in marks])
    assert len(peaks)==19 and np.all(abs(peaks-marks)<=2)
    P=outline[3]
    Q=outline[2]
    direction=np.subtract(Q,P)
    rail_centre=np.array(P)+direction*along(310)+axis*rail/2
    reach=(rail_centre[0]-eye)*cos(angle)+(rail_centre[1]-z)*sin(angle)
    grades=np.median(pixel[peaks[1:-2],53:61],axis=(0,1))
    bleed=np.median(pixel[peaks[1:-2]-2,53:61],axis=(0,1))
    floor_height=y+(horizon-peaks)*reach/lens
    projection=dict(
        u=[49,64], v=peaks.tolist(),
        levels=np.round(floor_height,3).tolist(),
        colour=np.rint(grades).astype(int).tolist(),
        spill=np.rint(bleed).astype(int).tolist(),
    )
    def heightAt(row):
        return round(float(y+(horizon-row)*depth/lens),3)
    for band in panels:
        band['heights']=[heightAt(band['bottom']),heightAt(band['top'])]


    return dict(
        projection=projection,
        seamLevels=[heightAt(row) for row in seams],
        outline=outline,
        inset=round(float(inset),3),rail=round(float(rail),3),joints=joints,offsets=offsets,
        seams=seams,panels=panels,
        top=294,bottom=700,
        sky=[int(n)for n in np.median(pixel[305:392,:45],(0,1))],
        horizon=[int(n)for n in np.median(pixel[456:513,:45],(0,1))],
        low=[int(n)for n in np.median(pixel[585:618,:45],(0,1))],
    )



result = {
    "north": dict(
        glass=return_glass(sys.argv[1]),
        edge=northern, fixed=normalized([(u - 206) / 78 for u in (250, 253, 262)])
    ),
    "south": dict(
        edge=southern, fixed=normalized([(u - 250) / 58 for u in (274, 271, 264)])
    ),
    "opera": {
        **opera,
        "bays": [
            normalized([along(l), along(r)])
            for l, r in [(310, 326), (329, 344), (362, 380), (385, 402)]
        ],
    },
    "crest": {
        **crest,
        "end": normalized([(u - 1135) / 79 for u in [1149, 1164, 1175, 1198, 1203]]),
    },
}
(folder / "metropole-profiles.json").write_text(
    json.dumps(result, separators=(",", ":")) + "\n"
)
