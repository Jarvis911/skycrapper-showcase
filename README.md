# The Hallmark

Interactive architectural concept for 15 Tran Bach Dang, Thu Thiem, Ho Chi Minh City. The application bundles its geometry, image assets and fonts. No API keys are required.

[City orbit](https://the-hallmark-3d.vercel.app/) · [Reception](https://the-hallmark-3d.vercel.app/?mode=walk&room=Reception) · [Bare floor](https://the-hallmark-3d.vercel.app/?mode=walk&floor=18&layout=bare) · [Fitted concept](https://the-hallmark-3d.vercel.app/?mode=walk&floor=18) · [Boardroom](https://the-hallmark-3d.vercel.app/?mode=walk&room=Boardroom)

[Window lounge](https://the-hallmark-3d.vercel.app/?mode=walk&room=Window%20lounge) · [Workstations](https://the-hallmark-3d.vercel.app/?mode=walk&room=Workstations) · [GS25 entrance](https://the-hallmark-3d.vercel.app/?mode=walk&room=GS25) · [Aisles](https://the-hallmark-3d.vercel.app/?mode=walk&room=GS25%20aisles) · [Hot food counter](https://the-hallmark-3d.vercel.app/?mode=walk&room=Hot%20food%20counter)

## Thủ Thiêm and the river

Open Quick travel and choose City views. The model also supports [the bridge approach](https://the-hallmark-3d.vercel.app/?view=bridge&hour=10), [the aerial view](https://the-hallmark-3d.vercel.app/?view=aerial&hour=11), [The Metropole from the river](https://the-hallmark-3d.vercel.app/?view=river&hour=15), [District 1](https://the-hallmark-3d.vercel.app/?view=skyline&hour=15) and [the direction of Landmark 81](https://the-hallmark-3d.vercel.app/?view=east&hour=18.55).

The local origin is near 10.777996° N, 106.713826° E at The Hallmark. One unit represents one metre. The X axis follows the bridge toward District 1. The positive Z direction points toward The METT. The distant city is assembled from 1,408 simplified polygons. A height estimate is used where source height is absent. Overlapping parts at equal height may be combined. Very small buildings are omitted. Site trees, roof equipment, window patterns, ground finishes and lighting are illustrative. A simplified river crossing and approach replace individual engineering details.

| Area | Sources | Interpretation |
| --- | --- | --- |
| Trần Bạch Đằng and bridge approach | [The Hallmark photo](https://thehallmark.vn/wp-content/uploads/2025/08/banner-10-scaled.jpg), [location map](https://thehallmark.vn/location/), [OSM site](https://www.openstreetmap.org/#map=17/10.778/106.7138) | Four carriageways, median trees, access lanes, opposing tower groups and the bridge axis. The two office podiums keep clearance for the walkable lobby and shop. |
| The Metropole | [The Opera](https://themetropolethuthiem.vn/the-opera-residence/), [The Crest](https://themetropolethuthiem.vn/the-crest-residence/), [The Galleria](https://themetropolethuthiem.vn/the-galleria-residence/), [The METT](https://maisonoffice.vn/en/ho-chi-minh/district-2/the-mett/) | The paired Opera towers and their angled vertical screens, a residential tower over a pool deck at The Crest, and three shorter Galleria blocks. Developer illustrations and photographs informed finishes. |
| River and skyline | [Bridge profile](https://commons.wikimedia.org/wiki/File:C%E1%BA%A7u_Ba_Son,_TP.HCM,_042022.jpg), [pylon](https://commons.wikimedia.org/wiki/File:ThapCauThuThiem2.jpg), [Bitexco](https://en.wikipedia.org/wiki/Bitexco_Financial_Tower), [Landmark 81](https://en.wikipedia.org/wiki/Landmark_81) | Curved portal and asymmetric stays. Distinct shapes for the Bitexco helipad, Marina IFC crown and Landmark 81 setbacks. Most distant facades use shared shaders. |

### Map data

© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), via [OpenFreeMap](https://openfreemap.org/) and [OpenMapTiles](https://openmaptiles.org/). The adapted database in [src/scene/saigon.json](src/scene/saigon.json) is available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The Help panel also provides the data file. The application uses a bundled extract and needs no runtime map service.

The optional script `scripts/derive-site.py` documents the projection, source edition and simplification. With Python 3.12, Shapely and mapbox-vector-tile installed, run `python3 scripts/derive-site.py` to rebuild the file while that OpenFreeMap edition is available. The 6,202 background planting points in this edition use seeded clusters within mapped vegetation areas, banks and selected open land. The generator masks water, road buffers and mapped buildings. The `trees` array stores x, z and height in metres for each point. Other coordinate arrays contain alternating local x and z coordinates. Land and vegetation polygons contain an exterior ring followed by any holes. Road and construction line arrays start with a width. Building arrays start with height.

## Architectural references

The architectural reference photos guided the proportions, finishes and viewpoints. They are not redistributed in the app.

### Bundled surface and landscape assets

The two sky panoramas, asphalt, paving, oak, grass, soil and two tree models come from [Poly Haven under CC0](https://polyhaven.com/license). See [the credits and links](THIRD-PARTY-NOTICES.txt) for authors and individual sources. The panoramas provide atmospheric lighting references and do not depict the actual site. The upper halves of the panoramas, 512 px material maps and a four-view tree atlas rendered with Blender Cycles are bundled as WebP. The background trees use camera-facing instances. Foreground trees add modeled branches and overlapping foliage. Trees represent planting character and scale, with no claim of botanical identification or surveyed placement.

The Sài Gòn River mirrors the merged district mesh through a reflected camera and a cached 768 × 432 render target. The water shader adds ripples, sky reflection and an approximation of the bridge. Nearby vessels and individual street details are outside that reflection pass.

| Area | Sources | Changes in the model |
| --- | --- | --- |
| Tower and site | [Dusk reference](https://thehallmark.vn/wp-content/uploads/2025/10/0323.jpg), [official gallery](https://thehallmark.vn/media-room/), [aerial approach](https://thehallmark.vn/wp-content/uploads/2025/10/DJI_20240120074226_0159_D.jpg), [roof detail](https://thehallmark.vn/wp-content/uploads/2025/09/53436993461_0d62e21bbc_b.jpg) | Recessed glazed return, vertical fins, two-line metal sign with paired bars, roof screen, clipped podium corner and tree-lined terrace. The two towers stand beside the bridge approach. |
| Reception and arrival | [Official lobby view](https://thehallmark.vn/wp-content/themes/thehallmark/assets/images/lobby.jpg), [Maison Office gallery](https://maisonoffice.vn/en/ho-chi-minh/district-2/the-hallmark/) | Glazed canopy, backlit bronze fins, cream stone desk, warm veined floor, black lighting slots and two banks of gates. |
| Handover condition | [Unfurnished office](https://thehallmark.vn/wp-content/uploads/2025/09/52918809714_97c69621d3_b.jpg), [second view](https://thehallmark.vn/wp-content/uploads/2025/09/52918809869_1c1573a66b_b.jpg) | Exposed concrete, insulated ductwork, sprinkler branches, suspended lighting, grey modular floor and perimeter piers. Choose Bare Shell in Walkthrough to see the ceiling. |
| Lift lobby and bathrooms | [Official lift hall](https://thehallmark.vn/wp-content/uploads/2025/09/52919040715_11f1b9bff1_b.jpg), [building facilities](https://thehallmark.vn/facilities/) | Bronze surrounds, illuminated vertical reveals, warm stone walls, dark cabinets and taller mirrors. |
| Tenant lounge and workstations | [The Hallmark’s tenant lounge photo](https://thehallmark.vn/wp-content/uploads/2025/10/danone4.jpg), [facilities](https://thehallmark.vn/facilities/) | Window counter, curved seating, acoustic discs, exposed building services and a lime rug. The desk layout and furniture dimensions are illustrative. |
| GS25 | [GS25 Vietnam store gallery](https://gs25.com.vn/vi/store), [OPERA storefront](https://cms-web.gs25.com.vn/media/ho2hmlpa/vn0400.jpg), [service counter](https://cms-web.gs25.com.vn/media/cbuecubb/le-vang-luong.jpg), [The METT](https://maisonoffice.vn/en/ho-chi-minh/district-2/the-mett/) | Dark fascia with blue returns, seating and planters, a slatted blue kitchen wall, heated display, chilled cabinets and front counter shelving. The shop uses references from other branches. Its layout, product labels, offers and prices are illustrative. |

The [published floor plate](https://thehallmark.vn/floor-plate/) labels the low zone 1–16 and high zone 17–29. The interactive model keeps the 30 above-ground levels, three basements and lift service ranges specified in the original brief. Its exterior envelope, interior footprints and city distances are independently approximated. The fitted and co-working options are design proposals. The café, retail fit-out and GS25 are illustrative.

## Running the app

Use Node.js 22.12+ or 24 and npm. From this folder run

```sh
npm ci
npm run dev
```

Visit http://localhost:3000/ in a WebGL2 browser. Use `npm run build` for type checking and the optimized static files in `dist/`. To serve the optimized build, stop the dev server and use `npm run preview`.

Run `npm run standalone` to build `The-Hallmark.html` with the scripts, fonts, map data, images and styles embedded. This file needs a browser with WebGL2. If local HTML files are blocked, use the HTTP preview or the npm commands above.

## Exploring

- In City Orbit, drag to rotate, right-drag to pan, and pinch or scroll to zoom. Select a storey directly on the tower or open the floor menu at bottom right. Use the eye icon to reveal landmark and floor labels. Click the gold floor label to open a cutaway. The METT and bridge labels open nearby viewpoints.
- Cutaway isolates the floorplate. Change the layout, orbit, zoom, or click the ruler and select two surfaces for a straight-line distance. Select two more points for another reading. Escape turns measurement off.
- Walkthrough uses drag-to-look, WASD or arrow keys and Shift. Touch devices get a directional pad. Use the map pin for Quick travel to visit the shop, entry, lifts, furnished office rooms, café and EV chargers. The viewing height is 1.63 metres.
- On the ground level walk toward the turnstiles and use E or the prompt to scan. Approach a lift and use E or the prompt to enter and choose a floor. The low bank serves 1–15, the high bank connects 1 with 16–28, basement shuttles serve B1–B3 and the lobby, and the service car connects every level. Quick travel to Elevators places you in front of a car serving your floor.
- City Orbit starts at blue hour. Interiors start in daylight. Selecting a time keeps it across views. Open the sun menu for presets or move the slider between 06:00 and 22:00. Desktop GPUs enable cascaded shadows, contact shading, depth-based reflections and bloom. Mobile and software WebGL use a lighter path. The cutaway renders on demand.
- Walkthrough links can include a destination such as `?mode=walk&room=Boardroom&floor=23` or `?mode=walk&room=Reception`. The room determines the floor for fixed locations. Use `layout=bare` or `layout=cowork` on office links to change the fit-out. Other links accept `?mode=cutaway&floor=18`, `?mode=walk&floor=1`, and `?mode=walk&floor=-2`. Append `hour=18.58` for blue hour or specify any decimal hour from 6 to 22. Use `quality=high` or `quality=low` to override automatic graphics selection.

## Rendering

The glass shader combines a generated skyline and two panoramic skies with view-dependent reflection, interior parallax and animated sunlight. At dusk it simulates individual tenancies, desks and lights behind the glazing. The 28 moving vehicles share instanced geometry. Their light trails follow the same paths. The renderer reuses shadow maps when the orbit camera and lighting are still and skips outdoor scenery when the shop blocks the view. Interior finishes use photographic oak grain, procedural textures and a shared lighting shader for light pools, window shadows and bounced color. A generated HDR room environment supplies reflections of windows and ceiling lights on metal fixtures and foil insulation. The lobby floor, lift hall and vanity mirrors use planar render targets near the viewer. Small objects are instanced and culled by batch. The quality override also applies to direct room links.

## Testing

Start the server and run `npm test` in a second terminal. Playwright uses /usr/bin/chromium when present, or a Playwright Chromium install. Override with CHROME_PATH or set BASE to the server URL including the trailing slash. The test exercises the floor and layout selectors, viewing draft, measurement, lift trip, quick travel, café and lighting. For screenshots run `node tests/capture.mjs city cut walk`.

Use `MESA_EGL=1` for Chromium on a host with Mesa EGL. The smoke test accepts `TEST_TIMEOUT` in milliseconds for slow software renderers.

Run `node tests/profile.mjs` against the same server to sample WebGL draw calls and triangle counts for City Orbit, the river, the hot food counter, Floor 18, the shopfront and the aisles. Set `SCENES=Orbit,Office` to select views. The default viewport is 920 × 580. Compare runs using the same browser, renderer and viewport. Software WebGL timing is sensitive to other workloads.

## Scope and data

The site combines simplified mapped geometry with visual estimates. Materials, lift services, movement paths and floor plans are approximate. Office levels reuse a configurable design, retail galleries share a layout, and only the current interior is loaded at full detail. The lift ride simulates a transfer between floor scenes. Collisions use static footprints and proximity checks. The optical entry pass, traffic and café are simulations.

All leasing figures in `src/model.ts` are illustrative. Replace them with verified inventory before commercial use. The viewing form creates a downloadable text request in the browser. It does not send contact details, reserve a slot or connect to a leasing service. The model is unsuitable for construction measurements. Actual frame rates depend on the GPU, browser and display resolution.
