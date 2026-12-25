# The Hallmark

Interactive site atlas and architectural studies for 15 Tran Bach Dang, Thu Thiem, Ho Chi Minh City. The application bundles its geometry, image assets and fonts. No API keys are required.

[Site data](https://the-hallmark-3d.vercel.app/?data=site) · [Typical floor](https://the-hallmark-3d.vercel.app/?data=plan) · [Daytime bridge approach](https://the-hallmark-3d.vercel.app/?view=bridge&hour=11)

The data pages work with WebGL disabled. Select an outline or the GS25 point to inspect the original OpenStreetMap record. The Towers tab lists 59 architectural heights and three records with floor counts. [River](https://the-hallmark-3d.vercel.app/?data=river) identifies landings, ferry routes, piers and ramps. [Photos](https://the-hallmark-3d.vercel.app/?data=photos) gives the errors at 100 control points. [Sources](https://the-hallmark-3d.vercel.app/?data=sources) links to the references and eight downloads. See [rebuilding the data](DATA.md) for source editions, licenses, assumptions and scripts. Open the 3D view to explore architectural interpretations. Walkthrough and Design contain optional interior concepts.

[City orbit](https://the-hallmark-3d.vercel.app/?mode=orbit) · [Reception](https://the-hallmark-3d.vercel.app/?mode=walk&room=Reception) · [Bare floor](https://the-hallmark-3d.vercel.app/?mode=walk&floor=18&layout=bare) · [Fitted concept](https://the-hallmark-3d.vercel.app/?mode=walk&floor=18) · [Boardroom](https://the-hallmark-3d.vercel.app/?mode=walk&room=Boardroom)

[Window lounge](https://the-hallmark-3d.vercel.app/?mode=walk&room=Window%20lounge) · [Workstations](https://the-hallmark-3d.vercel.app/?mode=walk&room=Workstations) · [GS25 entrance](https://the-hallmark-3d.vercel.app/?mode=walk&room=GS25) · [Aisles](https://the-hallmark-3d.vercel.app/?mode=walk&room=GS25%20aisles) · [Hot food counter](https://the-hallmark-3d.vercel.app/?mode=walk&room=Hot%20food%20counter)

## Pick a window

Choose **Play 30s tour** for a continuous walkthrough of Floor 18. Click the scene or press Escape to take control. The tour uses the same WebGL scene and interactable furnishings as manual exploration.

[Open the interactive tour](https://the-hallmark-3d.vercel.app/). Drag to orbit and scroll or pinch to zoom. Choose a window to fly into the lounge or boardroom. Enter selects the center pane.

- Drag to look around. Walk with WASD, hold Shift to move faster or use the touch joystick. Arrow keys turn and tilt the camera.
- Point at a model and click, tap or press E to use it. Try the lamps, lounge TV, chairs, sofa, TV console drawer, sliding glass door, study door, desk display and kitchen tap. Stand with the button or start walking.
- Open the curtains on either side of the partition. C operates the curtains in your current room. Use **Window view** to turn toward the glass. Escape, Q or **Tower** returns to the exterior.
- Walk through the glass partition to reach the adjoining room. Both rear passages lead to the coffee bar and private study. **Explore** links to the selected floor plan, design studio, city model and sources.

This is one furnished office concept shared across the tower. The suite uses connected, full-size 3D geometry with collision detection. The window selection sets the entry point, level and viewing direction. The façade and surroundings combine illustrative imagery and photographs. The view through the front glazing is a Ho Chi Minh City photograph by News NH, used for atmosphere. The TV shows a riverfront photograph by Tran Van Ngoc. Neither photograph was taken from this suite. See the [asset credits](scripts/notices.mjs). They do not establish actual tenancy, exact views or availability. The simplified 55 × 35 m tower has 24 office floors above a five-level podium with equally spaced display rows. The studio remains available on systems without WebGL.

### Interior lighting and tests

The [office mesh](src/window/architecture.ts) is built deterministically in metres. Poly Haven supplied the CC0 parquet, marble, wool and walnut textures. The stored atlas encodes area-light irradiance, visible sky and ambient occlusion separately. Two local reflection probes capture the furnished rooms when you enter. The curtain controls blend in the daylight contribution. The runtime adds view-dependent highlights, animated screens, glazing and light controls. Moving furniture and doors do not rebake static shadows.

Run `npm run dev`, then `node tests/office.mjs` against the default dev server. Set `BASE` for a different local URL. This checks seat and screen actions, tap and drawer states, curtain independence, collision boundaries and walking routes between the rooms.

Geometry edits that change the vertex order require a fresh lighting bake. Use Node 24 with Embree 4, libwebp and an OpenMP-capable C++ compiler. The committed bake works without native dependencies.

```sh
g++ -O3 -fopenmp scripts/office-light.cpp -lembree4 -lwebp -o /tmp/office-light
node scripts/office-mesh.mjs | /tmp/office-light > src/window/lighting.webp
```

## Floor 18 interiors

The [studio comparison](https://the-hallmark-3d.vercel.app/?interior=studio) opens with an empty-to-furnished reveal. Drag the divider or focus it and use the arrow keys. Choose a thumbnail, swipe or use the arrows outside the slider to explore five scenes. Play cycles through the views. **Walk in 3D** opens the corresponding area in the interactive floor model. Select The Hallmark in the model to return to the site.

The people, fit-out and window views in these six images are original AI-generated concepts. They illustrate design ideas for Floor 18. Actual tenancies, layouts and sightlines may differ. The images do not use the map layers. Desktop pointer movement uses depth estimates from [Depth Anything V2 Small](https://huggingface.co/onnx-community/depth-anything-v2-small) projected onto a perspective mesh. Only the estimated depths and WebP images ship with the site. Touch devices, reduced motion and browsers without WebGL use the same compositions without camera movement.

## Floor 18 tour

[Open the floor reveal](https://the-hallmark-3d.vercel.app/?tour=18&mode=cutaway) to see the tower separate and an illustrative office fit-out appear. The opening uses a dusk render from this model projected onto the tower envelope. The separation illustrates the selected floor. It is not a construction drawing. Choose **Skip intro** or press Escape to go straight to Design. The intro is also skipped when reduced motion is preferred. Switch layouts in Design or enter Walkthrough to explore at eye level.

### Inside the office

[Visit the workstations](https://the-hallmark-3d.vercel.app/?mode=walk&floor=18&room=Workstations) or [see the window counter](https://the-hallmark-3d.vercel.app/?mode=walk&floor=18&room=Window%20lounge). The office walkthrough opens at 16:45 local time. Use the lighting menu to change the hour or turn on **Show people** to add schematic figures for scale. The bare floor and design view stay empty of people. Reduced motion keeps the figures still.

The occupants, poses and seating assignments illustrate possible use of the space. They do not represent tenants, occupancy or available desks. Lighting uses the site's reference sun position and approximate light falloff through the glazing.

## Comparing photographs and geometry

Use [Compare photos](https://the-hallmark-3d.vercel.app/?compare=1) or open the comparison from the 3D view. Choose a camera, including [the river view](https://the-hallmark-3d.vercel.app/?view=profile&compare=1) and [the boulevard](https://the-hallmark-3d.vercel.app/?view=front&compare=1). Drag the divider over the portion covered by the original photograph. The control-points button shows gold rings at the source landmarks and blue dots at the projected model coordinates. Escape or the 3D button returns to orbit. A comparison resets the view and time to the matching camera. Select the main tower to inspect a floor. Selecting a neighbouring envelope opens its mapped record.

The comparison loads the original JPEG directly from the publisher only on request. Site-data pages and the rest of the tour do not require the publisher's server. If the server is unreachable, the local control points remain visible over the model with the measured residuals.

| Camera and source | Control points | Reference size | Median offset | Largest offset |
| --- | ---: | ---: | ---: | ---: |
| [Dusk](https://thehallmark.vn/wp-content/uploads/2025/10/0323.jpg) | 22 | 1500 × 1071 | 10.43 px | 33.14 px |
| [Trần Bạch Đằng](https://thehallmark.vn/wp-content/uploads/2025/10/DJI_20240120074226_0159_D.jpg) | 15 | 1500 × 966 | 13.23 px | 38.51 px |
| [R12 panorama](https://thehallmark.vn/wp-content/uploads/2025/10/DJI_20240120074546_0170_D-Panorama.jpg) | 9 | 1500 × 669 | 6.58 px | 20.02 px |
| [Boulevard](https://maisonoffice.vn/en/wp-content/uploads/2023/01/the-hallmark-tran-bach-dang-thu-thiem.jpg) | 22 | 1200 × 900 | 5.28 px | 18.55 px |
| [Diagonal](https://maisonoffice.vn/en/wp-content/uploads/2023/01/toa-nha-van-phong-the-hallmark.jpg) | 22 | 1200 × 900 | 7.20 px | 31.71 px |
| [Ba Son profile](https://commons.wikimedia.org/wiki/File:C%E1%BA%A7u_Ba_Son,_TP.HCM,_042022.jpg) | 10 | 1350 × 900 | 10.85 px | 18.04 px |

The [camera scripts](DATA.md#photographs) use robust least squares to estimate eye location, yaw, focal length and vertical shift. The dusk view and bridge profile include a horizontal offset. The profile and two Maison Office photographs allow unequal image scales in X and Y. The offsets are in-sample reprojection errors at manually chosen control points. They do not measure physical accuracy, current site conditions or the fidelity of the areas between control points. A feature near the upper edge of the junction view is extrapolated slightly outside the frame.

## Thủ Thiêm and the river

Open Quick travel and choose City views. The model also supports [the bridge approach](https://the-hallmark-3d.vercel.app/?view=bridge&hour=10), [the aerial view](https://the-hallmark-3d.vercel.app/?view=aerial&hour=11), [The Metropole from the river](https://the-hallmark-3d.vercel.app/?view=river&hour=15), [District 1](https://the-hallmark-3d.vercel.app/?view=skyline&hour=15) and [the direction of Landmark 81](https://the-hallmark-3d.vercel.app/?view=east&hour=18.55).

The origin is near 10.777996° N, 106.713826° E at The Hallmark. One unit represents one metre. Positive X follows the bridge toward District 1. Positive Z points toward The METT. For local east and north metre offsets E and N, the projected coordinates are X = −0.873 E + 0.488 N and Z = 0.488 E + 0.873 N.

### Sources and limits

| Subject | Evidence and use |
| --- | --- |
| Hallmark | [Overview](https://thehallmark.vn/overview/), [floor selector](https://thehallmark.vn/floor-plate/), [brochure, printed pp. 31–32 and 43–48](https://thehallmark.vn/wp-content/uploads/2025/08/The-Hallmark-E-Brochure-Full_VN1.pdf). The 30 above-ground storeys in the brochure and the 29 selectable levels on the site are distinguished. No floor 30 listing is offered. The [reported 120 m height](https://en.wikipedia.org/wiki/List_of_tallest_buildings_in_Ho_Chi_Minh_City) comes from a secondary source. Floor heights and façade subdivisions are approximate. |
| Office floors | 68,000 m² gross and 54,500 m² net leasable. The average 1,800 m² and the 1,600–2,300 m² range describe the building. [Published reference diagram](https://thehallmark.vn/wp-content/uploads/2025/08/map-floor.png) used to trace a simplified plan of the lift core, corridors, stairs and columns. No surveyed dimensions or current tenant partitions are implied. |
| Leasing | [Maison Office](https://maisonoffice.vn/en/ho-chi-minh/district-2/the-hallmark/) listed office rent of USD 47–51 per m² per month plus USD 7.50 service charge when read on 14 December 2026, Vietnam time. This building-wide asking range excludes VAT. The estimate multiplies these rates by the visitor’s requested area. The [building brochure, last page](https://thehallmark.vn/wp-content/uploads/2025/08/The-Hallmark-E-Brochure-Full_VN1.pdf#page=27) gives the general enquiries address and phone number. |
| Local buildings | 17 OSM rings with way IDs. The 16 extruded parts include podiums and towers. The exhibition site is drawn at grade. [The METT listing](https://maisonoffice.vn/en/ho-chi-minh/district-2/the-mett/) reports 23 storeys vs OSM’s 30. Its approximate 97 m display height comes from comparing the two tower rooflines at similar depth in the [street elevation photograph](https://thehallmark.vn/wp-content/uploads/2025/08/banner-10-scaled.jpg). Matching corners in multiple views give roof estimates of 98 m and 97 m for the two Opera towers, 94 m for The Crest and 49 m for one Galleria wing. [Measurements](src/scene/roof-observations.json) retain every estimate and its horizontal error. Other unspecified heights use a 3.66 m per level display convention. |
| Street geometry | The [January 2024 street photograph](https://thehallmark.vn/wp-content/uploads/2025/10/DJI_20240120074226_0159_D.jpg) shows the terrace edge, trees, paving, crossings and planting beds. `scripts/project-frontage.py` uses four corners of way 1518796652 and NumPy to map 35 manually identified image locations to the ground and align them to the verges. The first five positions in the R12 row are replaced by seven observations from the perpendicular panorama. The dusk photograph adds 22 outer verge positions. The combined 59 ground positions are photo estimates, separate from the mapped tree inventory. The [arcade study](scripts/trace-apron.py) uses five sill sightings and seven edge heights to place the recessed ground floor. The corner gardens and kerb use separate outlines. Furniture dimensions and terrace planting are visual estimates. |
| GS25 | [OSM node 10780370874](https://www.openstreetmap.org/node/10780370874) falls inside [Galleria way 1159237477](https://www.openstreetmap.org/way/1159237477). This identifies a mapped point only. The entrance and retail layout are separate studies. |
| Ba Son | [Bridge specifications](https://vi.wikipedia.org/wiki/Cầu_Ba_Son), [profile](https://commons.wikimedia.org/wiki/File:C%E1%BA%A7u_Ba_Son,_TP.HCM,_042022.jpg) and [pylon](https://commons.wikimedia.org/wiki/File:ThapCauThuThiem2.jpg). The road follows the midpoint of both mapped carriageways. The model uses an 885.7 m horizontal run, a 200 m main span, six lanes, 56 stays and a 113 m pylon. The axes of 56 stays were measured in the profile. Their intersections constrain the 14 pairs of attachment levels. The dimensions of the supports and anchor hardware remain estimates. |
| Skyline | [Skyscraper Center](https://www.skyscrapercenter.com/city/ho-chi-minh-city) IDs 18192, 736 and 45226 provide height references for Landmark 81, Bitexco and Marina Central. 37 additional architectural heights in `src/scene/tower-heights.json` are spatially matched. For 32 records each coordinate is within one polygon over 50 m, less than 24 m from its centroid. Map height must differ by less than 25% of the documented height. Five additional catalogue points fall inside individual default-height footprints of at most 2,500 m², within 20 m of their centres, without competing outlines. These are Vietcombank Tower, Landmark Plus, E. Town Central, Centec Tower and Icon 56. The join and source IDs are retained in `registered`. These tests reduce spatial ambiguity and cannot establish survey accuracy. |

### Map data

© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) via the OSM API, [Geofabrik](https://download.geofabrik.de/asia/vietnam.html), [OpenFreeMap](https://openfreemap.org/) and [OpenMapTiles](https://openmaptiles.org/). Additional ground outlines © Google LLC via [Open Buildings](https://sites.research.google/gr/open-buildings/). The [adapted map databases](DATA.md#distribution) are distributed under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).

- `scripts/extract-local.py` takes a Vietnam OSM PBF followed by three OSM XML map responses. Use Python and osmium 4.4. The [first](https://api.openstreetmap.org/api/0.6/map?bbox=106.707,10.776,106.717,10.786), [second](https://api.openstreetmap.org/api/0.6/map?bbox=106.714,10.771,106.724,10.781) and [central](https://api.openstreetmap.org/api/0.6/map?bbox=106.708,10.773,106.720,10.783) extracts provide local ways. XML snapshots evolve.
- The 38 selected land-use and cover polygons include ten mapped reedbeds, two lotus ponds, the park and construction plots. Two connected reflections in the dusk photograph refine the near bank, with 1,178 smaller ground-cover cells in the visible lot. The far bank uses a manual water trace and mapped reedbeds. The edges depend on season and camera perspective.
- The bundled point layer uses the available node blocks of [Vietnam 2026-12-13](https://download.geofabrik.de/asia/vietnam/vietnam-261213.osm.pbf). One damaged block at byte 34637245 was excluded after a failed checksum. The partial extract contains 610 trees, 208 lamps, 238 signal nodes and 12 GS25 nodes within 2,180 m. All 194 overlapping selected XML points matched by ID, projected position and class. Coverage remains incomplete. The presentation uses cartographic tree and lamp sizes. It does not render every signal node or shop. Five tree rows use strips. No random tree points or moving traffic are added.
- `scripts/derive-site.py` uses Python 3.12, Shapely 2.1, mapbox-vector-tile 2.3.0 and the OpenFreeMap 20261122_124456_pt edition. It produces 408 simplified building polygons with display heights. 963 polygons at the 5 m fallback are retained as flat outlines. Other render heights can also be inferred. Small features are filtered, and adjacent polygons at the same height may merge.

## Architectural references

The architectural reference photos guided the proportions, finishes and viewpoints. The package contains annotations and source links. The original photos remain with the publishers. [Survey notes](DATA.md) distinguish observed features, derived dimensions and material choices.

### Bundled surface and landscape assets

The two sky panoramas, asphalt, paving, oak, grass, soil and two tree models come from [Poly Haven under CC0](https://polyhaven.com/license). See [the credits and links](THIRD-PARTY-NOTICES.txt) for authors and individual sources. The panoramas provide atmospheric lighting references and do not depict the actual site. The upper halves of the panoramas, 512 px material maps and a four-view tree atlas rendered with Blender Cycles are bundled as WebP. The background trees use camera-facing instances. Foreground trees add modeled branches and overlapping foliage. Trees represent planting character and scale, with no claim of botanical identification or surveyed placement.

The Sài Gòn River mirrors the merged district mesh, near residential façades and bridge geometry through a reflected camera and a cached 768 × 432 render target. The water shader adds ripples and sky reflection. Individual street details are outside that reflection pass.

| Area | Sources | Changes in the model |
| --- | --- | --- |
| Tower and site | [Dusk reference](https://thehallmark.vn/wp-content/uploads/2025/10/0323.jpg), [official gallery](https://thehallmark.vn/media-room/), [aerial approach](https://thehallmark.vn/wp-content/uploads/2025/10/DJI_20240120074226_0159_D.jpg), [roof detail](https://thehallmark.vn/wp-content/uploads/2025/09/53436993461_0d62e21bbc_b.jpg) | Recessed glazed return, vertical fins, two-line metal sign with paired bars, roof screen, clipped podium corner and tree-lined terrace. The two towers stand beside the bridge approach. |
| Reception and arrival | [Official lobby view](https://thehallmark.vn/wp-content/themes/thehallmark/assets/images/lobby.jpg), [Maison Office gallery](https://maisonoffice.vn/en/ho-chi-minh/district-2/the-hallmark/) | Glazed canopy, backlit bronze fins, cream stone desk, warm veined floor, black lighting slots and two banks of gates. |
| Handover condition | [Unfurnished office](https://thehallmark.vn/wp-content/uploads/2025/09/52918809714_97c69621d3_b.jpg), [second view](https://thehallmark.vn/wp-content/uploads/2025/09/52918809869_1c1573a66b_b.jpg) | Exposed concrete, insulated ductwork, sprinkler branches, suspended lighting, grey modular floor and perimeter piers. Choose Bare Shell in Walkthrough to see the ceiling. |
| Lift lobby and bathrooms | [Official lift hall](https://thehallmark.vn/wp-content/uploads/2025/09/52919040715_11f1b9bff1_b.jpg), [building facilities](https://thehallmark.vn/facilities/) | Bronze surrounds, illuminated vertical reveals, warm stone walls, dark cabinets and taller mirrors. |
| Tenant lounge and workstations | [The Hallmark’s tenant lounge photo](https://thehallmark.vn/wp-content/uploads/2025/10/danone4.jpg), [facilities](https://thehallmark.vn/facilities/) | Window counter, curved seating, acoustic discs, exposed building services and a lime rug. The desk layout and furniture dimensions are illustrative. |
| GS25 | [GS25 Vietnam store gallery](https://gs25.com.vn/vi/store), [OPERA storefront](https://cms-web.gs25.com.vn/media/ho2hmlpa/vn0400.jpg), [service counter](https://cms-web.gs25.com.vn/media/cbuecubb/le-vang-luong.jpg) | Dark fascia with blue returns, seating and planters, a slatted blue kitchen wall, heated display, chilled cabinets and front counter shelving. The shop uses references from other branches. The interior and product graphics are illustrative. |

## Running the app

Use Node.js 22.12+ or 24 and npm. From this folder run

```sh
npm ci
npm run dev
```

Visit http://localhost:3000/ in a WebGL2 browser. Use `npm run build` for type checking and the optimized static files in `dist/`. To serve the optimized build, stop the dev server and use `npm run preview`.

Run `npm run standalone` to build `The-Hallmark.html` with the scripts, fonts, map data, images and styles embedded. This file needs a browser with WebGL2. If local HTML files are blocked, use the HTTP preview or the npm commands above.

## Exploring

- In City Orbit, drag to rotate, right-drag to pan, and pinch or scroll to zoom. Select a storey directly on the tower or open the floor menu at bottom right. Use the eye icon to reveal landmark and floor labels. Click the gold floor label to open a cutaway. The METT and GS25 labels open their source records. The bridge label opens the approach.
- Cutaway isolates the floorplate. Change the layout, orbit, zoom, or click the ruler and select two surfaces for a straight-line distance. Select two more points for another reading. Escape turns measurement off.
- Walkthrough uses drag-to-look, WASD or arrow keys and Shift. Touch devices get a directional pad. Use the map pin for Quick travel to visit the shop, entry, lifts, furnished office rooms, café and EV chargers. The viewing height is 1.63 metres.
- On the ground level walk toward the turnstiles and use E or the prompt to scan. Approach a lift and use E or the prompt to enter and choose a floor. The low bank serves 1–16, the high bank connects 1 with 17–28, basement shuttles serve B1–B3 and the lobby, and the design study assumes all-level service access. The brochure does not identify a passenger bank for floor 29. Quick travel to Elevators places you in front of a car serving your floor.
- City Orbit starts at blue hour. Interiors start in daylight. Selecting a time keeps it across views. Open the sun menu for presets or move the slider between 06:00 and 22:00. Desktop GPUs enable cascaded shadows, contact shading, depth-based reflections and bloom. Mobile and software WebGL use a lighter path. The cutaway renders on demand.
- Walkthrough links can include a destination such as `?mode=walk&room=Boardroom&floor=23` or `?mode=walk&room=Reception`. The room determines the floor for fixed locations. Use `layout=bare` or `layout=cowork` on office links to change the fit-out. Other links accept `?mode=cutaway&floor=18`, `?mode=walk&floor=1`, and `?mode=walk&floor=-2`. Append `hour=18.58` for blue hour or specify any decimal hour from 6 to 22. Use `quality=high` or `quality=low` to override automatic graphics selection.

### Dated views

In **Compare photos**, the 20 and 23 January 2024 views include Marina Central Tower during construction. Choose **Explore Marina · Jan 2024** to leave the photo overlay while keeping the crane. The dated badge restores the completed tower. Open `?view=corner&marina=2024` for the morning construction stage or `?view=tower&marina=2024` for dusk. This setting concerns the Marina site. Other parcels may use later data.

The Ba Son view (`?view=profile`) uses the river traffic and visible roofline from April 2022. Open `?data=photos&view=profile` for the map comparison, viewing rays, estimated vessel distances and uncertainties without WebGL. All three date-specific studies are included in the downloadable observations.

## Rendering

The glass shader combines a cylindrical projection of the mapped district, the local road plan and two panoramic skies with view-dependent reflection, interior parallax and animated sunlight. A second camera projects the opposite side of R12 onto the long glass wall. The dusk shader reads 911 grouped measurements of light and reflected sky. Furniture behind the glass is illustrative. Neither the readings nor the rendering establish office occupancy. The street lamps use mapped positions and visually measured proportions. The renderer reuses shadow maps when the orbit camera and lighting are still and skips outdoor scenery when the shop blocks the view. Interior finishes use photographic oak grain, procedural textures and a shared lighting shader for light pools, window shadows and bounced color. A generated HDR room environment supplies reflections of windows and ceiling lights on metal fixtures and foil insulation. The lobby floor, lift hall and vanity mirrors use planar render targets near the viewer. Small objects are instanced and culled by batch. The quality override also applies to direct room links.

## Testing

Run `node tests/sources.mjs` with Node 24 to check coordinates, height joins, bridge length, photo residuals and lift ranges. Run `node tests/selection.mjs` for ray selection against mapped building walls and roofs in every registered view. Run `node tests/district.mjs` and `node tests/waterfront.mjs` to verify street observations, distant outlines, waterfront geometry and the camera controls. Start the server and run `node tests/records.mjs` to check both data-page widths with WebGL disabled. Run `npm run test:smoke` in a second terminal. Playwright uses /usr/bin/chromium when present, or a Playwright Chromium install. Override with CHROME_PATH or set BASE to the server URL including the trailing slash. The test exercises the floor and layout selectors, viewing draft, measurement, lift trip, quick travel, café and lighting. For screenshots run `node tests/capture.mjs city cut walk`.

Run `node tests/leasing.mjs` to check the public rate calculation and the local-only viewing request. It validates percent-encoding, a mobile viewport, the requested area and the ability to edit a draft. It never sends a message.

The [comparison test](tests/comparison.mjs) uses all six registered cameras, including the state where the publisher cannot serve an image. Set `PHOTO_DIR` to a local directory containing the six original JPEGs, named `tower.jpg`, `corner.jpg`, `elevation.jpg`, `front.jpg`, `diagonal.jpg` and `profile.jpg`, to test the slider with original photos. No test images are distributed. Set `PICK_TEST=1` to include ray selection after leaving comparison mode.

Run `node tests/display.mjs` against the same build to compare sky, glass, marsh and water colours in the standard and HDR pipelines. This test checks pixels after the browser has composited the scene.

Run [the WebGL projection test](tests/projection.mjs) against the built app with `node tests/projection.mjs`. It projects six known water contacts from the perspective and view matrices sent to the GPU after initial pixel-density selection and two viewport changes. The 0.1 CSS pixel bound tests the correspondence of camera and on-screen overlay. It does not bound the error in the estimated boat distances or in the camera registration.

Use `MESA_EGL=1` for Chromium on a host with Mesa EGL. The smoke test accepts `TEST_TIMEOUT` in milliseconds for slow software renderers.

Run `node tests/profile.mjs` against the same server to sample WebGL draw calls and triangle counts for City Orbit, the river, the hot food counter, Floor 18, the shopfront and the aisles. Set `SCENES=Orbit,Office` to select views. The default viewport is 920 × 580. Compare runs using the same browser, renderer and viewport. Software WebGL timing is sensitive to other workloads.

## Scope and data

The map, architectural visualization and interior studies have different levels of detail. Measurements are model distances. Walkthrough and Cutaway reuse design layouts and assume circulation routes. No live tenancy, unit area, rent, stock, menu or traffic feed is provided. The viewing form creates a draft locally. Visitors can download a text copy or review a message in their own email client. The site does not send it or reserve a slot.

## Release

[Live application](https://the-hallmark-3d.vercel.app/)

Run `npm run release` on Node 24 to verify the scene, build the site and package the offline HTML and application ZIP in `dist/`. The full data preparation scripts and additional tests are in this repository.
