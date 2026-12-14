import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { createServer } from 'vite'

const require = createRequire(import.meta.url)
const site = require('../src/scene/saigon.json')
const district = require('../src/scene/district-plan.json')
const roof = require('../src/scene/skyline-roofs.json')
const profiles = require('../src/scene/metropole-profiles.json')
const street = require('../src/scene/street-observations.json')
const measurements = require('../src/scene/roof-observations.json')
const cover = require('../src/scene/cover.json')

const close = (x, y, limit = 1e-4) => assert.ok(Math.abs(x - y) < limit, JSON.stringify([x, y, limit]))
function checkRing(row) {
  assert.ok(row.length >= 6 && row.length % 2 === 0 && row.every(Number.isFinite))
  let area = 0
  for (let i = 0; i < row.length; i += 2)
    area += row[i] * row[(i + 3) % row.length] - row[i + 1] * row[(i + 2) % row.length]
  assert.ok(Math.abs(area) > 0.04)
  return Math.abs(area / 2)
}

assert.equal(Object.keys(district.refined).length, 291)
assert.equal(Object.keys(district.extra).length, 37)
assert.equal(Object.keys(district.detected).length, 462)
assert.equal(Object.keys(district.paths).length, 2402)
assert.equal(Object.keys(district.flat).length, 293)
assert.equal(Object.keys(district.surfaces).length, 355)
assert.equal(Object.values(district.extra).filter((e) => e.height).length, 11)
const direct = new Map()
for (const [k, entry] of Object.entries(district.refined)) {
  assert.ok(entry.overlap >= 0.81 && entry.overlap <= 1 && !direct.has(entry.way))
  if (entry.outline) checkRing(entry.outline)
  direct.set(entry.way, k)
}
for (const [k, entry] of Object.entries(district.extra)) {
  assert.ok(entry.height > 0 || entry.levels > 0)
  assert.ok(!direct.has(+k))
  checkRing(entry.outline)
}
for (const [confidence, ...row] of Object.values(district.detected)) {
  assert.ok(confidence >= 0.8 && confidence <= 1)
  checkRing(row)
}
for (const row of Object.values(district.flat)) checkRing(row)
for (const { ring } of Object.values(district.surfaces)) checkRing(ring)
for (const [width, ...path] of Object.values(district.paths)) {
  assert.ok(width > 0 && path.length >= 4 && path.length % 2 === 0 && path.every(Number.isFinite))
}
assert.equal(site.adjustments.length, 3)
for (const { way, index, tile, estimate, levels } of site.adjustments) {
  const record = district.refined['b' + index]
  assert.equal(record.way, way)
  close(record.levels, Number(levels.replace(',', '.')))
  close(estimate, record.levels * 3.66)
  close(site.buildings[index][0], estimate)
  assert.ok(tile > estimate * 3)
  assert.ok(!site.registered.some(([, i]) => i === index))
}
assert.equal(Object.keys(roof).length, 17)
for (const [id, r] of Object.entries(roof)) {
  assert.ok(r.score >= 0.445 && r.offset.every(Number.isFinite))
  const area = checkRing(r.shelf)
  const full = checkRing(site.buildings[+id].slice(1))
  assert.ok(area / full > 0.58 && area / full < 1.1)
  for (const q of r.cover) assert.ok(checkRing(q) < area)
}
for (const w of [profiles.north, profiles.south]) {
  assert.ok(
    w.edge.every(([t, x], i) => x > 0 && x < 1 && t > 0 && t < 1 && (i === 0 || t > w.edge[i - 1][0])),
  )
}
for (const [s, e] of profiles.opera.bays) assert.ok(e > s && s > 0 && e < 1)
assert.equal(profiles.opera.slabs.length, 19)
assert.equal(profiles.crest.slabs.length, 18)
for (const r of Object.values(measurements)) {
  assert.ok(r.observations.length >= 2)
  assert.ok(Math.max(...r.observations.map((o) => Math.abs(o.du))) < 30)
  assert.ok(Math.max(...r.observations.map((o) => Math.abs(o.height - r.height))) < 4)
}
for (const basin of cover.basins) checkRing(basin.flat())
assert.ok(cover.patches.every((q) => q.length === 3 && q.every(Number.isFinite) && q[2] !== 0))
assert.equal(street.day.filter((v) => v.kind === 'car').length, 2)
assert.equal(street.day.filter((v) => v.kind === 'bike').length, 19)
assert.equal(street.night.length, 23)
assert.equal(street.stationary.length, 4)

const server = await createServer({
  configFile: false,
  appType: 'custom',
  server: { middlewareMode: true, hmr: false },
  optimizeDeps: { noDiscovery: true },
})
try {
  const { bridgeLine, riseAt } = await server.ssrLoadModule('/src/scene/Alignment.ts')
  const { projectPoint } = await server.ssrLoadModule('/src/controls/framing.ts')
  const error = (name, x, y, z, u, v) => {
    const p = projectPoint(name, [x, y, z])
    return Math.hypot(p[0] - u, p[1] - v)
  }
  for (const { x, lane, error: e, uv } of street.day) {
    close(error('corner', x, riseAt(x) + 0.04, bridgeLine(x) + lane, ...uv), e, 1.05)
    assert.ok(e <= 22)
  }
  for (const { start: s, end: t, lane: a, error: e, uv } of street.night) {
    const dist = (x, u, v) => error('tower', x, riseAt(x) + 0.73, bridgeLine(x) + a, u, v)
    close(Math.max(dist(s, ...uv), dist(t, ...uv.slice(2))), e, 1.05)
    assert.ok(e <= 26)
  }
  for (const { x, z, uv, view, error: e } of street.stationary) {
    close(error(view, x, 0.1, z, ...uv), e, 0.02)
    assert.ok(e < 34)
  }
} finally {
  await server.close()
}
console.log(
  'District checks passed',
  Object.keys(roof).length,
  'rooflines,',
  street.night.length,
  'traffic traces,',
  Object.keys(district.detected).length,
  'ground detections',
)
