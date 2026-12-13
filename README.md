# The Hallmark

Interactive architectural concept for 15 Tran Bach Dang, Thu Thiem, Ho Chi Minh City. All geometry, surface textures and illustrations are generated locally. Fonts are bundled. No API keys are required.

[City orbit](https://the-hallmark-3d.vercel.app/) · [Reception](https://the-hallmark-3d.vercel.app/?mode=walk&room=Reception) · [Office](https://the-hallmark-3d.vercel.app/?mode=walk&floor=18) · [Boardroom](https://the-hallmark-3d.vercel.app/?mode=walk&room=Boardroom)

## Running the app

Use Node.js 22.12+ or 24 and npm. From this folder run

```sh
npm ci
npm run dev
```

Visit http://localhost:3000/ in a WebGL2 browser. Use `npm run build` for type checking and the optimized static files in `dist/`. To serve the optimized build, stop the dev server and use `npm run preview`.

Run `npm run standalone` to build `The-Hallmark.html` with the scripts, fonts and styles embedded. This file needs a browser with WebGL2. If local HTML files are blocked, use the HTTP preview or the npm commands above.

## Exploring

- In City Orbit, drag to rotate, right-drag to pan, and pinch or scroll to zoom. Select a storey directly on the tower or open the floor menu at bottom right. Use the eye icon to reveal landmark and floor labels. Click the gold floor label to open a cutaway. The METT and bridge labels open nearby viewpoints.
- Cutaway isolates the floorplate. Change the layout, orbit, zoom, or click the ruler and select two surfaces for a straight-line distance. Select two more points for another reading. Escape turns measurement off.
- Walkthrough uses drag-to-look, WASD or arrow keys and Shift. Touch devices get a directional pad. Use the map pin for Quick travel to visit the shop, entry, lifts, furnished office rooms, café and EV chargers. The viewing height is 1.63 metres.
- On the ground level walk toward the turnstiles and use E or the prompt to scan. Approach a lift and use E or the prompt to enter and choose a floor. The low bank serves 1–15, the high bank connects 1 with 16–28, basement shuttles serve B1–B3 and the lobby, and the service car connects every level. Quick travel to Elevators places you in front of a car serving your floor.
- Open the sun menu for presets or move the slider between 06:00 and 22:00. Desktop GPUs enable cascaded shadows, contact shading, depth-based reflections and bloom. Mobile and software WebGL use a lighter path. The cutaway renders on demand.
- Walkthrough links can include a destination such as `?mode=walk&room=Boardroom&floor=23` or `?mode=walk&room=Reception`. The room determines the floor for fixed locations. Other links accept `?mode=cutaway&floor=18`, `?mode=walk&floor=1`, and `?mode=walk&floor=-2`. Use `quality=high` or `quality=low` to override automatic graphics selection.

## Rendering

The glass shader combines a generated skyline panorama with view-dependent reflection, interior parallax and animated sunlight. Interior finishes use procedural textures and a shared lighting shader for light pools, window shadows and bounced color. The lobby floor and vanity mirrors use planar render targets near the viewer. Small objects are instanced and culled by batch. The quality override also applies to direct room links.

## Testing

Start the server and run `npm test` in a second terminal. Playwright uses /usr/bin/chromium when present, or a Playwright Chromium install. Override with CHROME_PATH or set BASE to the server URL including the trailing slash. The test exercises the floor and layout selectors, viewing draft, measurement, lift trip, quick travel, café and lighting. For screenshots run `node tests/capture.mjs city cut walk`.

## Scope and data

The site, skyline, materials, lift service, movement paths and floor plans are procedural approximations based on the supplied brief. Office levels reuse a configurable design, retail galleries share a layout, and only the current interior is loaded at full detail. The lift ride simulates a transfer between floor scenes. Collisions use static footprints and proximity checks. The optical entry pass, traffic and café are simulations.

All leasing figures in `src/model.ts` are illustrative. Replace them with verified inventory before commercial use. The viewing form creates a downloadable text request in the browser. It does not send contact details, reserve a slot or connect to a leasing service. The model is unsuitable for construction measurements. Actual frame rates depend on the GPU, browser and display resolution.
