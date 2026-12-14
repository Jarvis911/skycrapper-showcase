import { chromium } from 'playwright'
import { existsSync } from 'node:fs'
import assert from 'node:assert/strict'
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
const errors = []
// Pixel coordinates in the 1500 × 1071 January dusk frame. Compare medians
// to ignore individual light streaks, leaf edges and changing water ripples.
const patches = {
  sky: [954, 219, 1184, 341],
  glass: [679, 272, 753, 404],
  marsh: [1130, 850, 1260, 970],
  water: [1438, 817, 1480, 835],
}
async function sample(quality) {
  const page = await browser.newPage({ viewport: { width: 1080, height: 771 } })
  page.setDefaultTimeout(Number(process.env.TEST_TIMEOUT || 240000))
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.addInitScript(() => {
    const proto = WebGL2RenderingContext.prototype
    const draw = proto.drawArrays
    window.finalPasses = 0
    proto.drawArrays = function (mode, first, count) {
      if (mode === this.TRIANGLES && count === 3 && !this.getParameter(this.DRAW_FRAMEBUFFER_BINDING))
        window.finalPasses++
      return draw.call(this, mode, first, count)
    }
  })
  await page.goto(base + '?view=tower&quality=' + quality)
  await page.locator('#arrival').waitFor({ state: 'detached' })
  if (quality === 'high') await page.waitForFunction(() => window.finalPasses > 0, null, { polling: 150 })
  const capture = await page.screenshot({ timeout: Number(process.env.TEST_TIMEOUT || 240000) })
  const colours = await page.evaluate(
    async ([encoded, samples]) => {
      const img = new Image()
      img.src = 'data:image/png;base64,' + encoded
      await img.decode()
      const canvas = document.createElement('canvas')
      canvas.width = img.width
      canvas.height = img.height
      const ctx = canvas.getContext('2d', { willReadFrequently: true })
      ctx.drawImage(img, 0, 0)
      const s = img.height / 1071,
        left = img.width / 2 - 750 * s
      return Object.fromEntries(
        Object.entries(samples).map(([key, [x, y, u, v]]) => {
          const data = ctx.getImageData(left + x * s, y * s, (u - x) * s, (v - y) * s).data
          const rgb = [0, 1, 2].map((channel) => {
            const series = data.filter((_, i) => i % 4 === channel)
            series.sort()
            return series[Math.floor(series.length / 2)]
          })
          return [key, rgb]
        }),
      )
    },
    [capture.toString('base64'), patches],
  )
  await page.close()
  console.log(quality, colours)
  return colours
}
try {
  const basic = await sample('low'),
    high = await sample('high')
  assert.deepEqual(errors, [])
  for (const key of Object.keys(patches)) {
    const diffs = high[key].map((c, i) => Math.abs(c - basic[key][i]))
    assert.ok(Math.max(...diffs) <= 14, key + ' channel drift ' + diffs)
  }
  for (const frame of [basic, high]) {
    assert.ok(frame.sky[1] > 80 && frame.sky[2] > 120 && frame.sky[2] < 184)
    assert.ok(frame.water[2] > 52 && frame.water[2] > frame.water[1] + 18)
    assert.ok(frame.marsh[1] > 11 && frame.marsh[1] > frame.marsh[0])
    assert.ok(frame.glass[2] > 60 && frame.glass[2] < 117)
  }
} finally {
  await browser.close()
}
