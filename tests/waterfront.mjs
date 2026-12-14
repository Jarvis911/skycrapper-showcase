import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { createServer } from 'vite'
import { PerspectiveCamera, Vector3 } from 'three'

const require = createRequire(import.meta.url)
const shore = require('../src/scene/waterfront.json')
const data = require('../src/scene/saigon.json')
const sky = require('../src/scene/skyline.json')
const heights = require('../src/scene/tower-heights.json')
const obs = require('../src/scene/roof-observations.json')
const inside = ([x, z], ring) =>
  ring.reduce((inArea, [u, v], i) => {
    const [a, b] = ring[(i + 1) % ring.length]
    return v > z !== b > z && x < u + ((z - v) * (a - u)) / (b - v) ? !inArea : inArea
  }, false)
const point = ({ lon, lat }) => {
  const u = (lon - 106.713826) * 109380,
    v = (lat - 10.777996) * 110615
  return [-0.873 * u + 0.488 * v, 0.488 * u + 0.873 * v]
}
const asPoints = (xy) => Array.from({ length: xy.length / 2 }, (_, i) => xy.slice(i * 2, i * 2 + 2))
function checkGeometry(name, g) {
  const a = g.getAttribute('position')
  assert.ok(a.count > 10)
  assert.ok(g.index.count % 3 === 0)
  for (const attr of Object.values(g.attributes))
    assert.ok(attr.array.every(Number.isFinite), name + ' contains invalid values')
  assert.ok(g.index.array.every((i) => i >= 0 && i < a.count))
  g.computeBoundingBox()
  g.computeBoundingSphere()
  assert.ok(Number.isFinite(g.boundingSphere.radius) && g.boundingSphere.radius > 0)
  console.log(name, a.count, 'vertices', g.index.count / 3, 'triangles')
  const bounds = g.boundingBox.clone()
  g.dispose()
  return bounds
}
const close = (a, b, tolerance = 0.0001) => assert.ok(Math.abs(a - b) < tolerance, [a, b].join(' vs '))
const server = await createServer({
  configFile: false,
  appType: 'custom',
  server: { middlewareMode: true, hmr: false },
  optimizeDeps: { noDiscovery: true },
})
try {
  const module = (name) => server.ssrLoadModule('/src/scene/' + name)
  const { leg, branchRuns, rampPaths, structures } = await module('BridgeDeck.ts')
  const { mainPier, westPier, riseAt, widthAt, start, end, bridgeLine } = await module('Alignment.ts')
  const { quayGeometry, streetscape } = await module('Waterfront.tsx')
  const { district, fine } = await module('Skyline.ts')
  const { mapHeight, ring } = await module('Footprints.ts')
  const { frames, projectPoint } = await server.ssrLoadModule('/src/controls/framing.ts')
  close(westPier - mainPier, 200)
  close(widthAt(start), 26.3)
  close(widthAt(end), 17.5)
  close(riseAt(mainPier), 12.35)
  close(riseAt(start), 0)
  close(riseAt(end), 0)
  close(leg(0, 1)[0], mainPier)
  for (let j = 0; j <= 100; j++) {
    const u = j / 100
    const [x, y, z] = leg(u, 1),
      [a, b, c] = leg(u, -1)
    close(x, a)
    close(y, b)
    close(z + c, 2 * bridgeLine(mainPier))
    if (j > 0) assert.ok(x < leg((j - 1) / 100, 1)[0])
  }
  const traces = require('../src/scene/bridge-stays.json')
  assert.deepEqual(traces.order, ['westNear', 'westFar', 'eastNear', 'eastFar'])
  assert.equal(traces.profiles.length, 4)
  assert.equal(
    traces.profiles.reduce((a, b) => a + b.count, 0),
    17688,
  )
  for (const record of traces.profiles) {
    assert(record.dip < record.sky - 20 && record.peak > record.sky + 8)
    close(record.separation, 0.75)
  }
  for (const [idx, line] of traces.lines.entries()) {
    assert.equal(line.length, 14)
    for (const [j, [u, v, d, slope, r, score, n]] of line.entries()) {
      close(v, r + slope * (u - traces.referenceX[idx]), 0.019)
      if (j) {
        assert.ok(line[j - 1][1] < v)
        assert.ok((d - line[j - 1][2]) * (idx < 2 ? 1 : -1) > 0)
      }
      const y = r + slope * (d - traces.referenceX[idx])
      assert.ok(y > 670 && y < 741 && score > 0.5 && n > 36)
    }
  }
  const profile = frames.profile
  assert.equal(profile.stations.length, 14)
  assert.equal(profile.heldOut.length, profile.controls.length)
  assert.ok(Math.max(...profile.heldOut) < 25)
  close(profile.stations[0][1], westPier)
  for (const [j, [r, w, e]] of profile.stations.entries()) {
    assert.ok(0 < r && r < 1 && w > mainPier && w <= westPier && e < mainPier && e > start)
    if (j) {
      const [a, b, c] = profile.stations[j - 1]
      assert.ok(a > r && b > w && c < e)
    }
  }
  const parts = structures()
  assert.deepEqual([...new Set(parts.getAttribute('surfaceId').array)].sort(), [0, 1, 2])
  const bridge = checkGeometry('Bridge', parts)
  close(bridge.max.y, 113, 0.05)
  assert.equal(branchRuns.length, 2)
  for (const [i, line] of rampPaths().entries()) {
    close(line.at(-1).s, branchRuns[i])
    close(line.at(-1).y, 0.055)
    assert.ok(line.every((q, k) => k === 0 || (q.s > line[k - 1].s && q.y <= line[k - 1].y)))
  }
  const [a, b] = Object.values(shore.banks)
  assert.deepEqual(a[0], b[0])
  assert.deepEqual(a.at(-1), b.at(-1))
  const river = [...a, ...b.slice().reverse()]
  assert.equal(Object.keys(shore.piers).length, 7)
  assert.equal(Object.keys(shore.paths).length, 155)
  assert.equal(Object.keys(shore.crossings).length, 54)
  assert.equal(Object.keys(shore.edges).length, 78)
  assert.equal(Object.keys(shore.roads).length, 56)
  const stations = Object.values(shore.points).filter((p) => p.kind === 'ferry_terminal')
  assert.equal(stations.length, 4)
  assert.deepEqual(Object.keys(shore.routes), ['1021945200', '1517503282'])
  for (const { path } of Object.values(shore.routes)) {
    for (const end of [path[0], path.at(-1)])
      assert.ok(stations.some((s) => s.point[0] === end[0] && s.point[1] === end[1]))
  }
  const [bow, stern] = frames.profile.hull
  for (let k = 0; k <= 100; k++)
    assert.ok(
      inside(
        bow.map((n, i) => n + ((stern[i] - n) * k) / 100),
        river,
      ),
    )
  const { craft, launchFrame, wakeLength } = await module('Launch.tsx')
  const envelope = checkGeometry('Yellow launch', craft())
  assert.ok(envelope.min.y < 0 && envelope.max.y > 3)
  close(launchFrame.x, stern[0])
  close(launchFrame.y, stern[1])
  close(Math.hypot(launchFrame.z, launchFrame.w), 1)
  assert.ok(wakeLength > 26 && wakeLength < 30)
  const { trafficGeometry } = await module('RiverTraffic.tsx')
  const features = require('../src/scene/river-observations.json')
  assert.equal(features.landing.panels.length, 10)
  assert.equal(features.landing.stripes.length, 14)
  assert.equal(features.tender.glass.length, 5)
  const brace = checkGeometry('Mooring and workboats', trafficGeometry())
  assert.ok(brace.max.y > 14 && brace.min.y < -1.85)
  for (const { a, b, water, limits, width } of [
    features.landing,
    features.tender,
    features.cargo,
    features.barge,
    ...features.buoys,
    ...features.leaves,
  ]) {
    close(Math.hypot(a[0] - b[0], a[1] - b[1]), width, 0.007)
    for (const [k, [x, z]] of [a, b].entries()) {
      const [u, v] = projectPoint('profile', [x, -1.85, z])
      close(limits[k], u, 0.03)
      close(water, v, 0.03)
      assert.ok(inside([x, z], river))
      assert.ok(Object.values(shore.piers).every((ring) => !inside([x, z], ring)))
    }
  }
  const { reflectedLens, wallCamera } = await module('Reflection.ts')
  for (const [a, y, z, bearing, f, h] of Object.values(frames).map((r) => r.camera)) {
    const lens = new PerspectiveCamera(35, 1.7, 0.25, 7500),
      mirror = new PerspectiveCamera()
    lens.position.set(a, y, z)
    lens.lookAt(a + Math.cos(bearing), y - 0.05, z + Math.sin(bearing))
    lens.rotateZ(0.131)
    lens.updateMatrixWorld()
    lens.projectionMatrix.elements[8] = 0.43
    lens.projectionMatrix.elements[9] = (h - 500) / f
    reflectedLens(lens, mirror)
    for (const [x, q] of [bow, stern, [mainPier, -46]]) {
      const p = new Vector3(x, -1.85, q),
        v = p.clone().project(lens),
        m = p.project(mirror)
      close(m.x, -v.x * 0.948)
      close(m.y, v.y * 0.948)
      close(m.z, v.z)
    }
  }
  for (const k of ['tower', 'corner', 'elevation']) {
    const [x, y, z] = frames[k].camera
    const lens = new PerspectiveCamera()
    wallCamera(lens, new Vector3(x, y, z), -18.71)
    for (const a of [-42, 0, 42])
      for (const b of [-1, 62, 125]) {
        const p = new Vector3(a, b, -18.71).project(lens)
        close(p.x, a / 42)
        close(p.y, (b - 62) / 63)
      }
    const q = new Vector3(86, 51, -72.25)
    const hit = lens.position.clone().lerp(q, (-18.71 - lens.position.z) / (q.z - lens.position.z))
    const before = hit.project(lens),
      after = q.project(lens)
    close(before.x, after.x)
    close(before.y, after.y)
    assert.ok(after.z > -1 && after.z < 1)
  }
  checkGeometry('Piers', quayGeometry())
  checkGeometry('Paths and crossings', streetscape())
  for (const [id, row] of Object.entries(obs)) {
    close(mapHeight(id), row.height)
    const [x, z] = ring(id)[row.vertex]
    for (const o of row.observations) {
      const [u, v] = projectPoint(o.camera, [x, o.height, z])
      close(v, o.v, 0.11)
      close(Math.abs(u - o.u), Math.abs(o.du), 0.15)
    }
  }
  let marks = 0
  for (const [frame, f] of Object.entries(frames)) {
    const deltas = f.controls
      .map((q) => {
        const [u, v] = projectPoint(frame, q)
        return Math.hypot(q[3] - u, q[4] - v)
      })
      .sort((a, b) => a - b)
    const m = deltas.length / 2
    marks += deltas.length
    close(f.median, (deltas[Math.floor(m)] + deltas[Math.ceil(m) - 1]) / 2, 0.011)
    close(f.maximum, deltas.at(-1), 0.011)
    assert.ok(f.median <= 15 && f.maximum < 40)
  }
  console.log('Photo checks', marks, 'points in', Object.keys(frames).length, 'views')
  assert.equal(heights.filter((h) => h.floors).length, 36)
  const total = [...heights, ...sky.records]
  assert.equal(new Set(total.map((r) => r.id)).size, total.length)
  assert.equal(total.filter((r) => r.height).length, 59)
  const additional = sky.records.filter((b) => b.outer !== undefined)
  assert.equal(additional.length, 13)
  for (const record of additional) {
    const [h, ...xy] = sky.outer[record.outer]
    close(h, record.height)
    assert.ok(inside(point(record), asPoints(xy)), record.name)
  }
  for (const b of sky.records.filter((b) => b.index !== undefined)) {
    const [h, ...xy] = data.buildings[b.index]
    assert.ok(Math.abs(h / b.height - 1) < 0.32 && b.offset < 4)
    if (b.offset === 0) assert.ok(inside(point(b), asPoints(xy)))
  }
  assert.deepEqual(
    sky.records.filter((r) => r.way).map((r) => r.floors),
    [22, 18, 12],
  )
  assert.equal(new Set(fine.values()).size, 11)
  for (const [i, id] of fine) {
    const q = shore.parts[id].ring
    const p = asPoints(data.buildings[i].slice(1))
    for (const axis of [0, 1]) {
      const bounds = (t) => [Math.min(...t.map((v) => v[axis])), Math.max(...t.map((v) => v[axis]))]
      const [lo, hi] = bounds(p),
        [a, b] = bounds(q)
      close(lo, a, 5.6)
      close(hi, b, 5.6)
    }
  }
  const city = checkGeometry('Skyline', district())
  close(city.max.y, 469.5)
  const history = district(true)
  const complete = district(false)
  const tagged = (mesh, tag) => {
    const attribute = mesh.getAttribute('style')
    let count = 0
    for (let i = 0; i < attribute.count; i++) if (attribute.getX(i) === tag) count++
    return count
  }
  assert.equal(tagged(complete, 15), 0)
  assert(tagged(history, 15) >= 16)
  assert(tagged(history, 17) > tagged(complete, 17))
  complete.dispose()
  close(checkGeometry('April 2022 skyline', history).max.y, 469.5)
  const stage = require('../src/scene/marina-stages.json')
  const { marina } = await module('Marina.ts')
  close(stage.offset, 0)
  assert.deepEqual(stage.terraces, [36, 44])
  for (const feature of Object.values(stage.rows)) {
    assert.ok(feature.height >= feature.limits[0] && feature.height <= feature.limits[1])
    assert.ok(Math.abs(feature.pair[0] - feature.pair[1]) < 6)
  }
  for (const date of ['tower', 'corner', 'complete']) {
    const parts = []
    marina((base, lo, hi, style) => parts.push({ base, lo, hi, style }), date)
    assert.ok(parts.every((p) => p.lo < p.hi && p.base.every((q) => q.every(Number.isFinite))))
    assert.equal(parts.filter((p) => p.style === 18).length, date === 'complete' ? 0 : stage.lights.length)
    close(Math.max(...parts.map((p) => p.hi)), date === 'complete' ? 240 : stage.rows.crane.height + 1.18)
    if (date !== 'complete') {
      const [x, z] = stage.crane.pivot
      const [u, v] = projectPoint(date, [x, stage.rows.crane.height, z])
      close(u, date === 'tower' ? 295 : 404, 3)
      close(v, date === 'tower' ? 385 : 310, 3)
      const [a, b] = date === 'tower' ? stage.crane.endOn : stage.crane.heading
      const at = (d) => projectPoint(date, [x + a * d, stage.rows.crane.height, z + b * d])[0]
      close(at(stage.crane.arm[1]) - at(-stage.crane.arm[0]), date === 'tower' ? 4 : 40, 0.03)
    }
  }
  const eastBank = require('../src/scene/river-facades.json')
  for (const { limits, top, height, outline } of [eastBank.grid, eastBank.wing]) {
    const v = outline.map(([x, z]) => projectPoint('profile', [x, height, z]))
    close(Math.min(...v.map((p) => p[0])), limits[0], 0.03)
    close(Math.max(...v.map((p) => p[0])), limits[1], 0.03)
    assert(v.every((p) => Math.abs(p[1] - top) < 0.86))
  }
  assert.ok(eastBank.gap.shade < 0.065 && eastBank.grid.shade > 0.28)
  assert.equal(eastBank.entries.find((q) => q.record === 8071).distances[2], 0)
  for (const arm of eastBank.arms) {
    assert(arm.span > 9 && arm.span < 24)
    assert(inside(arm.pin, asPoints(data.buildings[arm.index].slice(1))))
    for (const [key, j] of [
      ['a', 0],
      ['b', 2],
    ]) {
      close(projectPoint('profile', [arm[key][0], arm.height, arm[key][1]])[0], arm.line[j], 0.02)
    }
  }
  console.log('OSM and building record checks passed', total.length, 'records')
} finally {
  await server.close()
}
