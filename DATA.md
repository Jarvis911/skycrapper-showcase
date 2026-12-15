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

Lighting follows [NOAA's solar position equations](https://gml.noaa.gov/grad/solcalc/calcdetails.html) at 10.777996° N, 106.713826° E, UTC+7. The three camera timestamps in the original files are treated as local civil time. At 07:42:26 and 07:46:12 on 20 January 2024 the geometric solar elevation is approximately 18.63° and 19.46°. At 18:15:46 on 23 January it is −6.12°. The undated façades use 23 January and the April 2022 photograph uses 15 April as a reference day. The 11:15 starting time for these views is an interface choice. Do not infer when the photographer was there. Sky colour, haze and artificial lighting are visual interpretations. The renderer retains a faint fill light near the horizon after sunset.

The point correspondences are transcribed in the scripts. Supply [0323.jpg](https://thehallmark.vn/wp-content/uploads/2025/10/0323.jpg), the original [April 2022 bridge photograph](https://commons.wikimedia.org/wiki/File:C%E1%BA%A7u_Ba_Son,_TP.HCM,_042022.jpg) as `bridge.jpg` and the [2019 panorama](https://commons.wikimedia.org/wiki/File:Ho_Chi_Minh_City_panorama_2019_(cropped).jpg) as `landmark.jpg`. The bank measurements also require the [overhead frames](#overhead-observations).

```sh
python scripts/project-frontage.py
python scripts/register-photos.py
python scripts/trace-apron.py
python scripts/register-facades.py
python scripts/measure-stays.py bridge.jpg
python scripts/measure-launch.py bridge.jpg
python scripts/register-bridge.py
python scripts/measure-river.py bridge.jpg
python scripts/read-east.py bridge.jpg
python scripts/read-bank.py bridge.jpg landmark.jpg ways.json aerial
python scripts/window-bands.py 0323.jpg
python scripts/register-street.py
python scripts/measure-roofs.py
python scripts/measure-metropole.py 0323.jpg
python scripts/measure-marina.py 0323.jpg DJI_20240120074226_0159_D.jpg
python scripts/sample-facades.py 0323.jpg bridge.jpg
```

Each camera stores `[x, y, z, yaw, f, h]`. For a point at local offset `[a, b, c]` from the camera, use `d = a cos(yaw) + c sin(yaw)`. The photo coordinates in pixels are

```text
u = width / 2 + shift + stretch × f × (c cos(yaw) − a sin(yaw)) / d
v = h − f × b / d
```

The default shift is zero and default stretch is one. The dusk and bridge cameras use an off-centre principal point. The two Maison Office views lack capture dates and GPS. The April 2022 image uses a scaled 1,350 × 900 grid and the bank line as an additional constraint. The [point table](https://the-hallmark-3d.vercel.app/?data=photos) recomputes the Euclidean offset against each annotation. These are fitting residuals in image coordinates. They do not measure the error at other points in 3D.

Paired or tripled roof observations retain each estimate before rounding. The two Opera towers use 98 m and 97 m, The Crest 94 m and a Galleria wing 49 m. The balcony lines and the stepped edges on the Opera end walls are sampled from the photographs. The street measurements include 22 daytime positions, 33 long-exposure traces and four other road positions. Vehicle shapes are estimates.

- **The Opera.** In the R12 direction the short glazed end of OSM 1347034688 finishes at column 49 of 0323.jpg. The nearest balcony tips extend to column 64. Intersecting these rays with the short wall gives a 2.17 m recess and 1.55 m projection. The rendered glass, roof cap and selection volume share this inset. The raw OSM ring stays on the map. Five vertical joints, 13 horizontal joints, three strips of warmer glass and the 19 visible balcony light returns were sampled separately. The measurements describe this view and date. They do not establish the use of the rooms behind the glass. At the corresponding near corner in the frontal Maison Office view the revised wall still differs by about 21 pixels. The far end in the morning shot is less certain.
- **R12.** Three streetlights in the R12 panorama give a median height of 12.29 m and a 2.30 m reach per arm. Their shape was traced in [a 2022 photograph on the bridge](https://commons.wikimedia.org/wiki/File:ThapCauThuThiem2.jpg). Six mapped pole positions constrain the spacing. Additional positions along the approaches are interpolated.
- **Marina Central Tower.** [measure-marina.py](scripts/measure-marina.py) checks both original files, including the [20 January image](https://thehallmark.vn/wp-content/uploads/2025/10/DJI_20240120074226_0159_D.jpg) and the [23 January image](https://thehallmark.vn/wp-content/uploads/2025/10/0323.jpg). Six pairs of readings on OSM part 1432358258 yield a central estimate of 194.86 m at the top slab, 212.93 m at the core and 244.45 m at the jib. Placing the edges at the front and rear of the footprint gives separate ranges. The crane position is fitted within part 1432358260. The end-on dusk direction uses the four-pixel apparent width around the local sight line. The morning direction assumes a jib parallel to the image plane. The light clusters are centres of connected bright regions in the dusk photograph. These are historical estimates, subject to camera and depth errors.
- **Completed Marina.** [Tower record 45226](https://www.skyscrapercenter.com/building/marina-central-tower/45226) lies in the mapped footprint. The [archived listing](https://github.com/cindicampa6281/landinvest2/blob/32fd0e14bf256801efb6d1deaa0d78b4814be882/detail_du_an/5166.json) confirms 55 storeys. [Hoài Phương's article](https://github.com/JuneNghia/irs-search-be/blob/5057555397a7b1fb4aab51cc54c1fd0806ca4b90/app/web-crawler-output/%28239%29-nhung-diem-nhan-cua-thap-thuong-mai-marina-central-tower-4784434.txt) and [a second project profile](https://github.com/Khactoan240/VNNewsCrawler_LLM/blob/97062deb104f87961cc8200ac6754210d4148139/result/bat-dong-san/url_033.txt) place the planted balcony levels from 36 to 44. Their span, setback depth, planting and grouping into three tiers are estimates. The mapped 236 m and 240 m roof levels remain unchanged.
- **Street arcade.** [trace-apron.py](scripts/trace-apron.py) intersects the marked garden edges, pavement and stair with the corner camera's ground plane. Across R12, five sill points at an assumed 0.71 m above street level place the recessed glass about 4.1 m inside the edge of the upper wall. Seven readings of the underside of the podium give a median of 4.93 m and a range of 4.44 to 6.57 m. The models keep the street and corner jambs separate. Four visible stone edges give a median height of 1.25 m. The surface behind the steps, tread depths, returns behind the walls and unobserved areas are estimates. The orientation follows the mapped footprint. Use the camera tab to inspect the plan and measurements.
- **Glass.** [window-bands.py](scripts/window-bands.py) uses ten wall outlines and row boundaries in the January 2024 dusk view. From the bottom up, 724 groups record apparent light levels from 0 to 8, including cool and warm categories. Another 187 groups record reflected sky from a to e. A dash marks each of 175 unresolved groups. These are appearance measurements at one instant. They cannot identify office occupancy.
- **Cable stays.** The line fit uses local brightness differences in the 3,120 × 2,080 source. Four families of 14 lines intersect in pairs at the pylon. The camera fit uses the 14 centres, bank and launch constraints and ten landmarks. The near and far measurements of deck stations differ by up to 4.04 m after scaling to the published 200 m main span. Refitting with one landmark omitted at a time gives a median error of 15.55 px and a maximum of 24.74 px on the omitted landmarks. These tests share observations and are not independent surveys.
- **Stay visibility.** There are 17,688 sampled cross sections over the sky along 36 of the 56 fitted lines. Each family has an average peak-to-trough separation of 0.75 reference px at a sample interval of 0.25 px. The material uses this spacing for subpixel visibility and the mean dip relative to local sky luminance to shade the underside of the cylinder. The measured contrast includes the camera response and compression. The 0.109 m model radius is an estimate.
- **Mooring and workboats.** [measure-river.py](scripts/measure-river.py) reads ten horizontal sections of the red marker and estimates the stripe transitions on its stem. The near rail, tires, white hull, window panels, adjacent barge and workboat silhouettes, three floats and eight small surface patches use hand-read image coordinates. Endpoints are projected to a horizontal water plane. Their widths are apparent transverse spans, not vessel lengths. The two-pixel sensitivity in the camera tab is a change in estimated camera depth only. It excludes errors from lens calibration, water level, occlusion and orientation. Distinct silhouettes may belong to a common vessel. The mooring runs out of frame. No navigational use.
- **Launch.** Thirteen measurements along the yellow rim, window dividers, rail points and the wake come from the historic photograph. The conversion assumes approximately equal depth along the visible side. The hidden beam and submerged hull are estimates. No vehicle speed or current boat position can be determined from these stills.
- **Điện Biên Phủ.** [read-east.py](scripts/read-east.py) clips two sight cones to the union of the western mapped footprint and parent volume 10410892632 in the OpenFreeMap tile. Horizontal and vertical brightness peaks give periods of 2.734 × 3.695 px on the pale façade. The 128.06 and 90.35 m results depend on the assumed depth. The positions of [Park View / CII](https://github.com/cindicampa6281/landinvest2/blob/32fd0e14bf256801efb6d1deaa0d78b4814be882/detail_du_an/6315.json), [Pearl Plaza](https://github.com/cindicampa6281/landinvest2/blob/32fd0e14bf256801efb6d1deaa0d78b4814be882/detail_du_an/11156.json) and [Cantavil](https://github.com/cindicampa6281/landinvest2/blob/32fd0e14bf256801efb6d1deaa0d78b4814be882/detail_du_an/8071.json) come from archived project listings. Cantavil falls inside OSM way 192289496. The two western façades remain unnamed. The listing reports apartment and office blocks of 27 and 23 storeys. Their assignment in the general model is tentative.
- **Sky gap.** The projected eastern towers would cross a clear section of the April sky. 3.06% of sampled pixels here fall below mean RGB 145/255, compared with 33.37% on the pale façade. The historic camera retains the enclosing base from tile feature 11015197132. All other viewpoints keep the complete mapped 111 and 153 m volumes. This discrepancy does not establish a date of construction. Three red roof arms on the Aqua group are measured by colour against the sky. Depth, support details, letterforms and the parapet carrying the readable Sunwah Pearl name are estimates.
- **Opposite bank.** [read-bank.py](scripts/read-bank.py) measures 16 bands on Landmark 81 and two silhouettes from different years. The 6 × 6 grid limits visible setbacks below the 396.8 m roof. It cannot establish floor plans. Window spacing on three riverside buildings comes from periodic changes in luminance in the bridge photograph. The two tentative Manor roof associations use [an OSM building](https://www.openstreetmap.org/way/193288959) and an overhead trace clipped to [a residential parcel](https://www.openstreetmap.org/way/193288939). The projected horizontal edges differ from their candidate observations by up to 59.7 and 13.1 px respectively. The parcel itself and [89 Nguyễn Hữu Cảnh](https://www.openstreetmap.org/way/186112059) are land records, with no height assigned.

## Overhead observations

Place the three [aerial frames](https://github.com/aiswavietnam-lab/hcmc-3d-digital-twin/tree/main/assets/gis) `T_E01_S00_satellite.jpg`, `T_E00_S00_satellite.jpg` and `T_E01_N01_satellite.jpg` in `aerial/` under their short names `E01_S00.jpg`, `E00_S00.jpg` and `E01_N01.jpg`. [site_frame.py](scripts/site_frame.py) checks the Git blob IDs and defines the transformation from each grid. These frames have no reliable capture date. Only numerical measurements are included.

```sh
python scripts/derive-cover.py aerial 0323.jpg
python scripts/derive-roofs.py aerial
python scripts/scan-skyline.py aerial
```

- The three images supply 6,010 vegetation samples. The fallow lots also use 3,755 four-metre cells. These samples describe visible canopy texture. They cannot identify individual trees, their species or heights. Open water in the reedbeds follows the visible dusk image clipped to the mapped areas.
- [Near-bank measurements](scripts/trace_wetland.py) on OSM way 1221967506 use the 23 January 2024 frame. Over the parcel, 14,437 pixels satisfy the blue-reflection thresholds. Two large connected components replace the earlier traced edge inside the frame. The intersection over union with the same mask goes from 0.5105 to 0.9472. This measures agreement with the input mask. Geographic accuracy remains uncertain. Trees, tides, dates and perspective can shift the apparent shoreline. The 88 warm samples constrain one reflected streak. An additional 1,178 ground-cover samples at 1.5 m pitch are kept outside the water. Twelve canopy patches and 142 ground cells have a fourth value. It limits their drawn width to the shortest distance to the traced bank.
- Eight nearby roof outlines are shifted independently to account for the oblique angle. Colour boundaries indicate 22 planted areas and two pools. The blue patches span about 8 × 46.5 m and 9 × 56 m. The [Galleria description](https://batdongsan.com.vn/du-an-can-ho-chung-cu-quan-2/the-galleria-residence-pj6096) specifies a 50 m infinity pool. We use this length and the observed centre, width and bearing. See the [archived project record](https://github.com/cindicampa6281/landinvest2/blob/32fd0e14bf256801efb6d1deaa0d78b4814be882/detail_du_an/5263.json). The registered image scale is about 1.95 m per pixel, so the reported precision of the fit exceeds the resolution of the source.
- The skyline check tests roof contrast on mapped outlines. Seventeen distant roofs have enough contrast for an additional upper outline. Lighter patches indicate changes in surface appearance. The image alone cannot establish their heights or functions.

Use `node tests/district.mjs`, `node tests/waterfront.mjs`, `node tests/sources.mjs` and `node tests/selection.mjs` to check the resulting data, camera projections and selection meshes. The [browser tests](README.md#testing) also verify the downloadable observations.
