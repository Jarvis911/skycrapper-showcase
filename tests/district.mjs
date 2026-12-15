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

const bands = require('../src/scene/window-bands.json')
const { manor, landmark, river } = require('../src/scene/bank-elevations.json')

const close = (x, y, limit = 1e-4) => assert.ok(Math.abs(x - y) < limit, JSON.stringify([x, y, limit]))
function checkRing(row) {
  assert.ok(row.length >= 6 && row.length % 2 === 0 && row.every(Number.isFinite))
  let area = 0
  for (let i = 0; i < row.length; i += 2)
    area += row[i] * row[(i + 3) % row.length] - row[i + 1] * row[(i + 2) % row.length]
  assert.ok(Math.abs(area) > 0.04)
  return Math.abs(area / 2)
}

// Edge points can cross the boundary by a few mm when the records
// and the parcel are independently rounded to 2 decimal places.
function withinParcel([x, z], parcel) {
  let inside = false
  for (let i = 0; i < parcel.length; i++) {
    const [u, v] = parcel[i],
      [a, b] = parcel[(i + 1) % parcel.length]
    const dot = (x - u) * (a - u) + (z - v) * (b - v)
    const t = Math.min(1, Math.max(0, dot / ((a - u) ** 2 + (b - v) ** 2)))
    if (Math.hypot(u + t * (a - u) - x, v + t * (b - v) - z) < 0.03) return true
    if (v > z !== b > z && x < ((a - u) * (z - v)) / (b - v) + u) inside = !inside
  }
  return inside
}
assert.equal(manor[0].way, 193288959)
assert.equal(manor[1].way, 193288939)
assert.ok(manor[1].outline.every((p) => withinParcel(p, manor[1].parcel)))
assert.ok(checkRing(manor[1].outline.flat()) < checkRing(manor[1].parcel.flat()) * 0.85)
assert.equal(landmark.bands.length, 16)
assert.equal(landmark.caps.length, 6)
assert.ok(landmark.caps.every((row) => row.length === 6 && row.every((h) => h > 0 && h <= 396.8)))
close(Math.max(...landmark.caps.flat()), 396.8)
for (const { pitch, step } of Object.values(river)) {
  assert.ok(pitch > 5 && pitch < 8)
  assert.ok(step > 3.4 && step < 3.6)
}
assert.equal(Object.keys(bands).length, 10)
for (const { levels, bays, ends } of Object.values(bands)) {
  assert.ok(levels.every((row) => row.length === levels[0].length && /^[0-8a-e-]+$/.test(row)))
  assert.ok(levels[0].length <= bays)
  assert.ok(ends.every(([u, v, w]) => u >= 0 && u < 1500 && v >= 0 && v < w && w < 1071))
}
const cells = Object.values(bands)
  .flatMap((b) => b.levels)
  .join('')
assert.equal(cells.length, 1086)
assert.equal(cells.match(/[0-8]/g).length, 724)
assert.equal(cells.match(/[a-e]/g).length, 187)
assert.equal(cells.match(/-/g).length, 175)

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
const margin = cover.bank
const marsh = require('../src/scene/mapped.json').areas.find((a) => a.id === margin.parcel).ring
for (const row of [margin.before, margin.after]) {
  close(row.intersection / (margin.blue + row.pixels - row.intersection), row.iou, 0.00006)
}
assert.ok(margin.after.iou > 0.9 && margin.after.iou - margin.before.iou > 0.35)
assert.equal(margin.traces.length, 2)
assert.equal(cover.shoots.length, margin.shoots)
assert.ok(margin.shoots > 1000)
for (const point of cover.shoots) {
  assert(withinParcel(point, marsh))
  assert.ok(point[2] > 0 && point[2] <= 7)
  assert.ok(!cover.basins.some((q) => withinParcel(point, q)))
}
assert.ok(cover.basins.some((q) => withinParcel(margin.bright.centroid, q)))
assert.ok(cover.patches.every((q) => q.every(Number.isFinite) && q[2] !== 0))
// Include the top corners of crossed brush cells and the full rotating
// radius of each patch in the nearest-edge check.
function nearEdge(x, z, r, ring) {
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = ring[j],
      [c, d] = ring[i],
      u = c - a,
      v = d - b
    if (
      x + r < Math.min(a, c) ||
      x - r > Math.max(a, c) ||
      z + r < Math.min(b, d) ||
      z - r > Math.max(b, d)
    )
      continue
    const t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v)))
    assert.ok(Math.hypot(a + t * u - x, b + t * v - z) >= r - 1e-5)
  }
}
for (const [samples, step] of [
  [cover.patches, 0],
  [cover.scrub, 1],
  [cover.shoots, 0.375],
]) {
  for (const p of samples) {
    assert.ok(p.length === 3 || p.length === 4)
    const [x, z, d, s = 1] = p
    assert.ok(s > 0 && s <= 1)
    const r = s * (step ? step * 0.56 * Math.SQRT2 * (5 + (2.65 * d) / 7) : 0.635 * Math.abs(d))
    for (const q of cover.basins) {
      assert.ok(!withinParcel(p, q))
      nearEdge(x, z, r, q)
    }
  }
}

assert.equal(street.day.filter((v) => v.kind === 'car').length, 2)
assert.equal(street.day.filter((v) => v.kind === 'bike').length, 20)
assert.equal(street.night.length, 33)
assert.equal(street.stationary.length, 4)

const server = await createServer({
  configFile: false,
  appType: 'custom',
  server: { middlewareMode: true, hmr: false },
  optimizeDeps: { noDiscovery: true },
})
try {
  const { siteSun } = await server.ssrLoadModule('/src/scene/SunPosition.ts')
  const { viewTime } = await server.ssrLoadModule('/src/model.ts')
  // Geometric elevation and clockwise azimuth. Local time, UTC+7.
  // Check the site basis too, so east/west reversals cannot pass.
  for (const [key, alt, az] of [
    ['corner', 18.628, 115.869],
    ['elevation', 19.459, 116.185],
    ['tower', -6.116, 251.253],
    ['profile', 80.534, 95.396],
  ]) {
    const { x, y, z } = siteSun(viewTime(key), key)
    close((Math.asin(y) * 180) / Math.PI, alt, 0.012)
    close(
      ((Math.atan2(-0.873 * x + 0.488 * z, 0.488 * x + 0.873 * z) * 180) / Math.PI + 360) % 360,
      az,
      0.012,
    )
  }
  const { bridgeLine, riseAt } = await server.ssrLoadModule('/src/scene/Alignment.ts')
  const { projectPoint } = await server.ssrLoadModule('/src/controls/framing.ts')
  const {ring,perimeter}=await server.ssrLoadModule('/src/scene/Footprints.ts')
  const reading=profiles.north.glass
  const facade=ring('1347034688')
  const [lo,far,next,edge]=facade
  const axis=lo.map((c,i)=>edge[i]-c)
  const length=Math.hypot(...axis)
  const across=(r)=>edge.map((p,i)=>p+axis[i]*r/length)
  const col=([x,z])=>projectPoint('tower',[x,0,z])[0]
  assert.deepEqual(facade,reading.outline)
  assert.ok(checkRing(facade.flat())<checkRing(require('../src/scene/mapped.json').shapes['1347034688'].ring.flat()))
  assert.ok(reading.inset>reading.rail && reading.rail>1.4)
  close(col(edge),49,.01)
  close(col(across(reading.rail)),64,.02)
  assert.equal(reading.joints.length,5)
  for (const [i,distance] of reading.offsets.entries())close(col(across(-distance)),reading.joints[i],.01)
  const lit=reading.projection
  const middle=across(reading.rail/2).map((p,i)=>p+(next[i]-edge[i])*profiles.opera.bays[0][0])
  assert.equal(lit.levels.length,19)
  for(const [i,y] of lit.levels.entries()){
    const [x,z]=middle
    close(projectPoint('tower',[x,y,z])[1],lit.v[i],.014)
  }
  for(const {heights:[a,b],top,bottom,glow} of reading.panels){
    assert.ok(b>a && glow.length===4)
    close(projectPoint('tower',[edge[0],a,edge[1]])[1],bottom,.01)
    close(projectPoint('tower',[edge[0],b,edge[1]])[1],top,.01)
  }
  assert.ok(perimeter('1347034688').every(w=>w.span>21))
  const {observedLight}=await server.ssrLoadModule('/src/scene/ObservedLight.ts')
  for(const sample of [reading.sky,reading.low,lit.colour,lit.spill]){
    assert.ok(observedLight(sample).toArray().every(c=>Number.isFinite(c)&&c>0))
  }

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
    assert.ok(e <= 13)
    assert.ok(Math.abs(a) >= 1.27 && Math.abs(a) <= 9.55)
    assert.ok(Math.abs(s - t) > 0.5 && Math.abs(s - t) < 60)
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
