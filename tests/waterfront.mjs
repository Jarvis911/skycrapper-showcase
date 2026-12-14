import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { createServer } from 'vite'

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
  const bridge = checkGeometry('Bridge', structures())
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
  console.log('OSM and building record checks passed', total.length, 'records')
} finally {
  await server.close()
}
