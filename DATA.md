# Rebuilding the site evidence

[Inspect the site](https://the-hallmark-3d.vercel.app/?data=site) · [Camera control points](https://the-hallmark-3d.vercel.app/?data=photos) · [Downloads](https://the-hallmark-3d.vercel.app/?data=sources)

The app reads compact JSON in [src/scene](src/scene). It needs no GIS server or Python installation. This guide is for checking how those files were derived. The snapshots have different dates. A comparison can show a completed tower where an earlier photograph shows construction, particularly at Marina Central. The scene cannot establish present occupancy, current traffic or as-built dimensions.

## Distribution

The adapted geographic databases are available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). They include [local outlines](src/scene/mapped.json), [district geometry](src/scene/saigon.json), [tower geometry](src/scene/skyline.json), [streets](src/scene/district-plan.json), [waterfront](src/scene/waterfront.json), [cover](src/scene/cover.json) and [roof plan](src/scene/roof-plan.json). The Sources page offers these seven files and a combined file of observations. The source photographs are excluded. Links to the originals are in the photo records and [README](README.md).

- © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), via [OSM API](https://wiki.openstreetmap.org/wiki/API_v0.6#Retrieving_map_data_by_bounding_box), [Geofabrik](https://download.geofabrik.de/asia/vietnam.html), [OpenFreeMap](https://openfreemap.org/) and [OpenMapTiles](https://openmaptiles.org/).
- [Open Buildings v3](https://sites.research.google/gr/open-buildings/) © Google LLC, tile 317, under ODbL 1.0. The capture date is unknown. The [archived District 1 extracts](https://github.com/0xabys/saigon-rush-hour/tree/main/data/osm) contain OSM Overpass responses and a subset of the Google detections.
- Architectural heights, floor counts and identifiers are attributed to the [Skyscraper Center city register](https://www.skyscrapercenter.com/city/ho-chi-minh-city). See the Towers page for the individual associations. Material asset licenses are in [THIRD-PARTY-NOTICES.txt](THIRD-PARTY-NOTICES.txt).

## Geographic inputs

Use Python 3.12 with osmium 4.4.0, numpy 2.5.5, scipy 1.17.0, shapely 2.2.0, mapbox-vector-tile 2.3.0 and pillow 13.0.0. Run the commands from the repository root. Use a separate checkout for a new epoch. Scripts write to `src/scene` and some rely on stable indices from the original edition. Recheck the control points, exceptional footprints, rendering indices and tests on an update.

The grid is a local horizontal approximation centred on The Hallmark. Use degrees for longitude and latitude. Set `E = 109380 (lon − 106.713826)` and `N = 110615 (lat − 10.777996)`. Then `X = −0.873 E + 0.488 N` and `Z = 0.488 E + 0.873 N` in metres. Height is Y. Street grade is the local zero. The river surface level is an approximation.

Save four XML responses from `https://api.openstreetmap.org/api/0.6/map?bbox=`, appending each box below. This service changes over time.

| Input file | West, south, east, north |
| --- | --- |
| north.osm | 106.707,10.776,106.717,10.786 |
| southeast.osm | 106.714,10.771,106.724,10.781 |
| west.osm | 106.703,10.774,106.709,10.782 |
| central.osm | 106.708,10.773,106.720,10.783 |

1. Regional input `region.osm.pbf` comes from [Vietnam, 13 December 2026](https://download.geofabrik.de/asia/vietnam/vietnam-261213.osm.pbf). The available file was partial. One damaged block beginning at byte 34637245 was excluded. The usable subset has SHA-256 `f2156af416a33a84e86aa04a9b73211f0ae7add0659bcdf4520c0c272bfaa52b`. Coverage ends among the ways. The ID limit below keeps a full input within the same way range. A clean complete file can also recover nodes from the missing block.
2. In `tiles/` use `{x}-{y}.pbf` from `https://tiles.openfreemap.org/planet/20261122_124456_pt/14/{x}/{y}.pbf` for x = 13047…13049 and y = 7697…7699. Save the Skyscraper Center city page as `city.html` for its embedded building register. The 37 base associations are in [tower-heights.json](src/scene/tower-heights.json).
3. In `district/` keep `raw-q1.json`, `raw-q1-extra.json` and `raw-q1-gob.json` from the District 1 archive. The OSM snapshots are dated 6 and 7 October 2026. The third file is a cache of the Google layer. The code checks all three Git blob IDs before reading them.

```sh
python scripts/extract-local.py region.osm.pbf north.osm southeast.osm central.osm
python scripts/derive-site.py tiles
python scripts/derive-waterfront.py southeast.osm north.osm west.osm central.osm
python scripts/derive-skyline.py tiles city.html
python scripts/collect-ways.py region.osm.pbf ways.json 848418741
python scripts/derive-district.py ways.json district
```

The waterfront step also updates `saigon.json`. Relation [3850169](https://www.openstreetmap.org/relation/3850169) supplies both bank lines. The waterfront layer includes seven pier footprints, two ramps, four ferry terminals and two ferry alignments. Deck profiles, vertical clearances and cable attachments are estimates. The route lines document map records and carry no timetable.

The district join requires at least 81% intersection over union for each of 291 matching polygons. It adds 37 buildings, 11 with mapped heights and 26 displayed at 3.66 m per recorded level. Decimal commas on ways 682692496, 683697190 and 683697158 had produced anomalous tile heights. The adjustments preserve the old values, raw strings and derived heights. Other tile heights may also be inferred. The renderer keeps the 5 m fallback outlines flat. It also retains 293 additional OSM outlines and 462 Google detections at ground level. Of 4,918 detections, those with confidence below 0.80, area below 30 m² or substantial overlap with mapped buildings or road centres are excluded. They do not determine building heights.

## Photographs

The point correspondences are transcribed in the scripts. For the aggregate colour check, supply [0323.jpg](https://thehallmark.vn/wp-content/uploads/2025/10/0323.jpg) and the original [April 2022 bridge photograph](https://commons.wikimedia.org/wiki/File:C%E1%BA%A7u_Ba_Son,_TP.HCM,_042022.jpg) as `bridge.jpg`.

```sh
python scripts/project-frontage.py
python scripts/register-photos.py
python scripts/register-facades.py
python scripts/register-bridge.py
python scripts/register-street.py
python scripts/measure-roofs.py
python scripts/measure-metropole.py
python scripts/sample-facades.py 0323.jpg bridge.jpg
```

Each camera stores `[x, y, z, yaw, f, h]`. For a point at local offset `[a, b, c]` from the camera, use `d = a cos(yaw) + c sin(yaw)`. The photo coordinates in pixels are

```text
u = width / 2 + shift + stretch × f × (c cos(yaw) − a sin(yaw)) / d
v = h − f × b / d
```

The default shift is zero and default stretch is one. The dusk camera uses an off-centre principal point. The two Maison Office views lack capture dates and GPS. The April 2022 image uses a scaled 1,350 × 900 grid and the bank line as an additional constraint. The [point table](https://the-hallmark-3d.vercel.app/?data=photos) recomputes the Euclidean offset against each annotation. These are fitting residuals in image coordinates. They do not measure the error at other points in 3D.

Paired or tripled roof observations retain each estimate before rounding. The two Opera towers use 97 m, The Crest 94 m and a Galleria wing 49 m. The balcony lines and the stepped edges on the Opera end walls are sampled from the photographs. Vehicles use 21 daytime locations, 23 long-exposure traces and four other road positions. Their shapes are estimates. The yellow launch is located from its visible ends in the historic bridge view. No vehicle speed or current boat position can be determined from these stills.

## Overhead observations

Place the three [aerial frames](https://github.com/aiswavietnam-lab/hcmc-3d-digital-twin/tree/main/assets/gis) `T_E01_S00_satellite.jpg`, `T_E00_S00_satellite.jpg` and `T_E01_N01_satellite.jpg` in `aerial/` under their short names `E01_S00.jpg`, `E00_S00.jpg` and `E01_N01.jpg`. [site_frame.py](scripts/site_frame.py) checks the Git blob IDs and defines the transformation from each grid. These frames have no reliable capture date. Only numerical measurements are included.

```sh
python scripts/derive-cover.py aerial
python scripts/derive-roofs.py aerial
python scripts/scan-skyline.py aerial
```

- The three images supply 6,009 vegetation samples. The fallow lots also use 3,756 four-metre cells. These samples describe visible canopy texture. They cannot identify individual trees, their species or heights. Open water in the reedbeds follows the visible dusk image clipped to the mapped areas.
- Eight nearby roof outlines are shifted independently to account for the oblique angle. Colour boundaries indicate 22 planted areas and two visible pools. The water spans about 8 × 46.5 m and 9 × 56 m. The registered image scale is about 1.95 m per pixel, so the reported precision of the fit exceeds the resolution of the source.
- The skyline check tests roof contrast on mapped outlines. Seventeen distant roofs have enough contrast for an additional upper outline. Lighter patches indicate changes in surface appearance. The image alone cannot establish their heights or functions.

Use `node tests/district.mjs`, `node tests/waterfront.mjs`, `node tests/sources.mjs` and `node tests/selection.mjs` to check the resulting data, camera projections and selection meshes. The [browser tests](README.md#testing) also verify the downloadable observations.
