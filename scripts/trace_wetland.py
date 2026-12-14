"""Estimate visible near-bank water and ground cover on the January dusk frame.

All masks below are transient. Export metric vertices, patch centres and
aggregate brightness samples only. The green and blue thresholds describe
appearance on this one date. They are not species or hydrology classifiers.
"""

from pathlib import Path
import hashlib
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, label
from shapely.geometry import Polygon, box
import shapely as sh


def observations(path, lots, coarse, base, lens):
    path = Path(path)
    assert (
        hashlib.sha256(path.read_bytes()).hexdigest()
        == "225b4634b9aaab37e8df3e8ce5872ff569e20cc4e22dc8500425a7b49cb6f98a"
    )
    image = np.asarray(Image.open(path).convert("RGB"), dtype=np.float32)
    parcel = 1221967506
    field = lots[parcel]
    u, v = np.meshgrid(np.arange(950, 1500) + 0.5, np.arange(615, 1071) + 0.5)
    x, z = base(u, v)
    r, g, b = image[615:, 950:].transpose(2, 0, 1)
    region = sh.contains_xy(field, x, z)
    sky = region & (b > 30) & (b - r > 8) & (b - g > 6) & (r < 155)
    # The contiguous light streak in this window crosses the reflection.
    # Its centre and average tint are measured independently of the water.
    shine = (
        region
        & (u > 1470)
        & (v > 793)
        & (v < 821)
        & (r >= 151)
        & (g > 125)
        & (b > 72)
        & (r > g)
        & (r > b)
    )
    assert 59 < shine.sum() < 142
    colour = np.stack([r[shine], g[shine], b[shine]], 1)
    centre = base(u[shine].mean(), v[shine].mean())
    warm = dict(
        centroid=list(np.round(centre, 3)),
        colour="#%02x%02x%02x" % tuple(np.rint(colour.mean(0)).astype(int)),
        count=int(shine.sum()),
    )
    patches, n = label(gaussian_filter((sky | shine).astype(float), 1.38) > 0.42)
    counts = np.bincount(patches.ravel())
    winners = np.where(counts[1:] > 900)[0] + 1
    assert len(winners) == 2
    # March horizontal chords across each closed reflection. The local
    # metre scale changes significantly between the two pools.
    water = []
    for k in winners:
        yy = np.where((patches == k).any(1))[0]
        chips = []
        for y in yy:
            spans = np.flatnonzero(np.diff(np.r_[0, patches[y] == k, 0])).reshape(-1, 2)
            for i, j in spans:
                chips.append(box(i + 950, y + 615, j + 950, y + 616))
        shape = sh.union_all(chips)
        assert shape.geom_type == "Polygon"
        trace = Polygon(shape.exterior).simplify(1.75)
        assert trace.is_valid
        q = Polygon([base(*p) for p in trace.exterior.coords]).intersection(field)
        water.append(q)
    # Keep the aerial survey outside this camera's cone.
    visible = Polygon(
        [base(950, 615), base(1500, 615), base(1500, 1071), base(950, 1071)]
    ).intersection(field)
    before = sh.union_all(coarse)
    joined = (
        sh.union_all([before.difference(visible), *water]).buffer(0.16).buffer(-0.16)
    )
    refined = []
    for p in sh.get_parts(joined):
        if p.area < 30:
            continue
        clean = Polygon(p.exterior).simplify(0.13)
        assert clean.is_valid
        refined.append(clean)
    after = sh.union_all(refined)

    def overlap(q):
        readback = sh.contains_xy(q, x, z) & region
        return dict(
            pixels=int(readback.sum()),
            intersection=int((readback & sky).sum()),
            iou=round(float((readback & sky).sum() / (readback | sky).sum()), 4),
        )

    def ring(p):
        return [[round(a, 3), round(b, 3)] for a, b in p.exterior.coords[:-1]]

    metrics = dict(
        parcel=parcel,
        visible=ring(visible),
        overhead=[
            ring(p) for p in sh.get_parts(before.intersection(field)) if p.area > 0
        ],
        window=[950, 615, 1500, 1071],
        blue=int(sky.sum()),
        before=overlap(before),
        after=overlap(after),
        traces=[len(p.exterior.coords) - 1 for p in water],
        bright=warm,
    )
    assert metrics["after"]["iou"] > 0.88

    # Smaller ground-cover cells are resolved in this frame than in the
    # overhead tiles. Sample at metre centres only on vegetated ground.
    # Confidence is a small ordinal value. Height is deliberately absent.
    a, y, c, t, f, h = lens["camera"]
    x, z = np.meshgrid(np.arange(-207.5, -88, 1.5), np.arange(-27.5, 122, 1.5))
    d = (x - a) * np.cos(t) + (z - c) * np.sin(t)
    U = (
        lens["width"] / 2
        + lens["shift"]
        + f * ((z - c) * np.cos(t) - (x - a) * np.sin(t)) / d
    )
    V = h + f * y / d
    ok = sh.contains_xy(visible.buffer(-0.5), x, z) & ~sh.contains_xy(
        after.buffer(0.13), x, z
    )
    mixed = region & (g > 10) & (g - b > 3) & (g - r > 1)
    texture = gaussian_filter(mixed.astype(float), 2.4)
    # Distant objects occluding this parcel are excluded by the lower
    # image bound. Very bright crowns and near-black holes are omitted.
    shoots = []
    signal = []
    for j, i in zip(*np.where(ok & (V > 752))):
        row, col = int(V[j, i] - 615), int(U[j, i] - 950)
        if not (0 <= row < texture.shape[0] and 0 <= col < texture.shape[1]):
            continue
        density = texture[row, col]
        if density < 0.29 or g[row, col] > 90:
            continue
        shoots.append([float(x[j, i]), float(z[j, i]), int(round(7 * density))])
        signal.append(g[row, col])
    # The colour is a median of water reflections, never an object colour.
    metrics["median"] = [round(float(np.median(channel[sky]))) for channel in [r, g, b]]
    metrics["shoots"] = len(shoots)
    metrics["green"] = round(float(np.median(signal)), 2)
    print(
        "Near bank",
        {k: v for k, v in metrics.items() if k not in ("visible", "overhead")},
    )
    return refined, shoots, metrics
