import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { stripTypeScriptTypes } from 'node:module'
const require = createRequire(import.meta.url)
const poles = require('../src/scene/bridge-lamps.json')
const site = require('../src/scene/mapped.json')
const district = require('../src/scene/saigon.json')
const heights = require('../src/scene/tower-heights.json')
const photo = require('../src/scene/frontage.json')
const compile = (file) =>
  import(
    'data:text/javascript;base64,' +
      Buffer.from(
        stripTypeScriptTypes(readFileSync(new URL(file, import.meta.url), 'utf8'))
          .replace("import site from './mapped.json'", 'const site=' + JSON.stringify(site))
          .replace("import poles from './bridge-lamps.json'", 'const poles=' + JSON.stringify(poles)),
      ).toString('base64')
  )
const { floors, serves, spec } = await compile('../src/model.ts')
const { sections, start, bridgeLine } = await compile('../src/scene/Alignment.ts')
assert.equal(poles.bases.length, 6)
for (const [x, z] of poles.bases) assert.ok(Math.abs(bridgeLine(x) - z) < 0.33)
assert.equal(poles.top, [...poles.observations.map((q) => q[3])].sort((a, b) => a - b)[1])
assert.ok(poles.reach > 2 && poles.reach < 2.5)
const line = sections.slice(sections.indexOf(start))
const length = line
  .slice(1)
  .reduce((s, x, i) => s + Math.hypot(x - line[i], bridgeLine(x) - bridgeLine(line[i])), 0)
assert.ok(Math.abs(length - 885.7) < 0.01)
assert.deepEqual(floors.slice(-4), [1, -1, -2, -3])
assert.equal(floors[0], 29)
assert.ok(
  serves(0, 16) && !serves(0, 17) && !serves(8, 16) && serves(8, 17) && serves(8, 28) && !serves(8, 29),
)
for (const f of floors) for (const k of ['available', 'rent', 'area']) assert.ok(!(k in spec(f)))
const inside = ([x, z], ring) =>
  ring.reduce((result, [u, v], i) => {
    const [a, b] = ring[(i + 1) % ring.length]
    return v > z !== b > z && x < u + ((z - v) * (a - u)) / (b - v) ? !result : result
  }, false)
const point = site.GS25.find(([id]) => id === 10780370874).slice(1)
assert.ok(inside(point, site.shapes[1159237477].ring))
assert.ok(!inside(point, site.shapes[1518796654].ring))
assert.equal(Object.keys(site.shapes).length, 17)
for (const [type, count] of Object.entries({
  tree: 610,
  street_lamp: 208,
  traffic_signals: 238,
  GS25: 12,
})) {
  const rows = site[type]
  assert.equal(rows.length, count, type)
  assert.equal(new Set(rows.map((r) => r[0])).size, rows.length)
  for (const [id, x, z] of rows) assert.ok(id > 0 && Math.hypot(x, z) <= 2180)
}
assert.equal(photo.rows.flat().length, 35)
assert.equal(heights.length, 37)
assert.equal(new Set(district.registered.map(([, i]) => i)).size, heights.length)
for (const { id, lat, lon, height } of heights) {
  const [, i] = district.registered.find(([key]) => key === id)
  const [h, ...xy] = district.buildings[i]
  assert.equal(h, height)
  const east = (lon - 106.713826) * 109380,
    north = (lat - 10.777996) * 110615
  assert.ok(
    inside(
      [-0.873 * east + 0.488 * north, 0.488 * east + 0.873 * north],
      Array.from({ length: xy.length / 2 }, (_, k) => xy.slice(k * 2, k * 2 + 2)),
    ),
  )
}
assert.ok(district.buildings.every(([h]) => h !== 5))
console.log('Source checks passed', {
  length,
  trees: site.tree.length,
  lamps: site.street_lamp.length,
  matched: heights.length,
  flat: district.footprints.length,
})
const shots = require('../src/scene/photography.json')
assert.equal(shots.frontage.length, 7)
assert.equal(shots.verge.length, 22)
assert.equal(site.areas.filter((v) => v.kind === 'reedbed').length, 10)
assert.equal(site.areas.filter((v) => v.kind === 'pond').length, 2)
for (const key of ['tower', 'corner', 'elevation']) {
  const {
    camera: [x, y, z, theta, f, h],
    controls,
    median,
    maximum,
  } = shots[key]
  const offsets = controls
    .map(([a, b, c, u, v]) => {
      const depth = (a - x) * Math.cos(theta) + (c - z) * Math.sin(theta)
      assert.ok(depth > 0)
      return Math.hypot(
        750 + shots[key].shift + (f * ((c - z) * Math.cos(theta) - (a - x) * Math.sin(theta))) / depth - u,
        h + (f * (y - b)) / depth - v,
      )
    })
    .sort((a, b) => a - b)
  const m = offsets.length / 2
  assert.ok(Math.abs((offsets[Math.ceil(m) - 1] + offsets[Math.floor(m)]) / 2 - median) < 0.01)
  assert.ok(Math.abs(offsets.at(-1) - maximum) < 0.01)
  assert.ok(median <= 15 && maximum < 40)
  console.log(key, 'photo check', controls.length, median, maximum)
}
const arcade = require('../src/scene/apron.json')
const byHeight = arcade.lintel.map((q) => q[3]).sort((a, b) => a - b)
assert.equal(byHeight[3], arcade.soffit)
assert.equal(arcade.canopy.length, shots.frontage.length)
assert.equal(arcade.beds.length, 2)
assert.equal(arcade.tabs.length, 7)
for (const [x, z] of shots.frontage) {
  assert.ok(arcade.beds.some(([lo, hi]) => x >= lo && x <= hi))
  assert.ok(Math.abs(z - (-30.46 + 0.015 * x)) < 0.05)
}
for (const [name, i, v, h] of arcade.lintel) {
  const [x, z] = site.shapes[1518796652].ring[i]
  const [a, b, c, t, f, k] = shots[name].camera
  const row = k + (f * (b - h)) / ((x - a) * Math.cos(t) + (z - c) * Math.sin(t))
  assert.ok(Math.abs(v - row) < 0.12)
}
for (const [i, point] of photo.rows[4].slice(0, 3).entries()) {
  assert.ok(inside(point, arcade.corners[i ? 1 : 0]), 'tree outside planter ' + i)
}
assert.ok(arcade.sills.every(([, , x, z]) => Math.abs(arcade.recess - z) < 0.62 && Math.abs(x) < 34))
assert.ok(arcade.recess > -20.98 && arcade.recess < -19.76)
