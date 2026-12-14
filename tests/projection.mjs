// Verify the matrices actually uploaded to WebGL, including the first
// pixel-density change on software rendering, then two very different crops.
import { chromium } from 'playwright'
import { existsSync } from 'node:fs'
import { createRequire } from 'node:module'
import assert from 'node:assert/strict'
import { Matrix4, Vector3 } from 'three'
const require = createRequire(import.meta.url)
const shot = require('../src/scene/bridge-photo.json')
const river = require('../src/scene/river-observations.json')
const base = process.env.BASE || 'http://localhost:3000/'
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args:
    process.env.MESA_EGL === '1'
      ? [
          '--use-gl=angle',
          '--use-angle=gl-egl',
          '--ignore-gpu-blocklist',
          '--disable-vulkan',
          '--no-sandbox',
        ]
      : ['--enable-unsafe-swiftshader', '--no-sandbox'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1350, height: 900 } })
  page.setDefaultTimeout(Number(process.env.TEST_TIMEOUT || 240000))
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.addInitScript(() => {
    const proto = WebGL2RenderingContext.prototype
    const standard = proto.getUniformLocation,
      upload = proto.uniformMatrix4fv
    const names = new WeakMap()
    window.lenses = []
    proto.getUniformLocation = function (program, name) {
      const handle = standard.call(this, program, name)
      if (handle) names.set(handle, name)
      return handle
    }
    proto.uniformMatrix4fv = function (handle, transpose, source, ...args) {
      const kind = names.get(handle)
      if (
        kind === 'projectionMatrix' &&
        source[11] === -1 &&
        source[5] > 3 &&
        Math.abs(source[14] + 1.1001) < 0.002
      ) {
        window.lenses.push({ projection: [...source] })
        if (window.lenses.length > 24) window.lenses.shift()
      } else if (kind === 'viewMatrix' && window.lenses.length && !window.lenses.at(-1).view) {
        const entry = window.lenses.at(-1)
        entry.view = [...source]
        // The river has a second camera with inverted up. Measure the main pass.
        if (source[5] > 0.99) entry.dimensions = [innerWidth, innerHeight]
      }
      return upload.call(this, handle, transpose, source, ...args)
    }
  })
  await page.goto(base + '?view=profile')
  await page.locator('#arrival').waitFor({ state: 'detached' })
  for (const [width, height] of [
    [1350, 900],
    [390, 844],
    [861, 543],
  ]) {
    await page.setViewportSize({ width, height })
    const scale = Math.min(height / 900, width / 630),
      offset = width / height < 0.96 ? 185 * scale : 0
    await page.waitForFunction(
      ([w, h, y]) =>
        window.lenses.some(
          (e) => e.dimensions?.[0] === w && e.dimensions[1] === h && Math.abs(e.projection[5] - y) < 0.0001,
        ),
      [width, height, (2 * shot.camera[4] * scale) / height],
      { polling: 200 },
    )
    const { projection, view } = await page.evaluate(() => window.lenses.filter((e) => e.dimensions).at(-1))
    const mvp = new Matrix4().fromArray(projection).multiply(new Matrix4().fromArray(view))
    const samples = [river.landing, river.tender, river.barge].flatMap((s) =>
      [s.a, s.b].map(([x, z], i) => [x, -1.85, z, s.limits[i], s.water]),
    )
    let worst = 0
    for (const [x, y, z, u, v] of samples) {
      const point = new Vector3(x, y, z).applyMatrix4(mvp)
      const delta = Math.hypot(
        (point.x * width) / 2 + offset - (u - 675) * scale,
        (-point.y * height) / 2 - (v - 450) * scale,
      )
      worst = Math.max(delta, worst)
    }
    console.log(width, height, 'max WebGL displacement', worst.toFixed(3), 'CSS px')
    assert(worst < 0.1)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
