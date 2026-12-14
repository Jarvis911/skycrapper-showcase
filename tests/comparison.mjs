// Optional real JPEGs in PHOTO_DIR, named after each camera (tower.jpg
// etc.). With no fixtures, test the offline overlay for every camera.
// No requests to third-party hosts leave this test.
import { chromium } from 'playwright'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { createRequire } from 'node:module'
import assert from 'node:assert/strict'

const require = createRequire(import.meta.url)
const frames = {
  ...require('../src/scene/photography.json'),
  ...require('../src/scene/facade-photos.json'),
  profile: require('../src/scene/bridge-photo.json'),
}
const options = [
  ['tower', 'The Hallmark', 22],
  ['corner', 'Trần Bạch Đằng', 15],
  ['elevation', 'R12 frontage', 9],
  ['front', 'Twin façades', 22],
  ['diagonal', 'Podium gardens', 22],
  ['profile', 'Ba Son', 66],
]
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
  const errors = []
  const base = process.env.BASE || 'http://localhost:3000/'
  const page = await browser.newPage({ viewport: { width: 910, height: 650 } })
  page.setDefaultTimeout(Number(process.env.TEST_TIMEOUT || 150000))
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error' && !m.text().includes('ERR_FAILED')) errors.push(m.text().slice(0, 400))
  })
  let offline = !process.env.PHOTO_DIR
  await page.route('**/*', (route) => {
    const u = new URL(route.request().url())
    if (u.protocol === 'data:' || u.protocol === 'blob:' || u.origin === new URL(base).origin)
      return route.continue()
    const key = options.find(([name]) => decodeURI(frames[name].image) === decodeURI(u.href))?.[0]
    if (!key) errors.push('Unexpected request ' + u.hostname)
    if (!key || offline) return route.abort()
    return route.fulfill({
      path: resolve(process.env.PHOTO_DIR, key + '.jpg'),
      contentType: 'image/jpeg',
      headers: { 'cache-control': 'no-store' },
    })
  })
  await page.goto(base + '?compare=1')
  await page.locator('#arrival').waitFor({ state: 'detached' })
  const click = (locator) => locator.evaluate((el) => el.click())
  const photo = page.locator('.photoWindow img')
  const select = async ([key, name, count]) => {
    const button = page.locator('.frames').getByRole('button', { name, exact: true })
    if ((await button.getAttribute('aria-pressed')) !== 'true') await click(button)
    await page.locator('.frames [aria-pressed=true]').filter({ hasText: name }).waitFor()
    assert.equal(await photo.getAttribute('src'), frames[key].image)
    if (offline) {
      await page.getByText(/Original photo unavailable/).waitFor()
      assert.equal(await page.locator('.swipe').count(), 0)
    } else {
      await page.locator('.swipe').waitFor()
      const [w, h] = await photo.evaluate((e) => [e.naturalWidth, e.naturalHeight])
      assert.ok(w > 900 && Math.abs(w / h - frames[key].width / frames[key].height) < 0.02)
      await page.locator('.swipe').press('ArrowRight')
      assert.equal(await page.locator('.swipe').inputValue(), '51')
      await click(page.getByTitle('Control points'))
    }
    assert.equal(await page.locator('.marks line').count(), count)
    console.log('Compared', key, count, offline ? 'without original' : 'with source image')
  }
  for (const option of options) await select(option)
  if (!offline) {
    // Start a fresh document. The browser may keep already decoded JPEGs
    // alive within an open document, even with network caching disabled.
    offline = true
    await page.goto(base + '?view=corner&compare=1')
    await page.locator('#arrival').waitFor({ state: 'detached' })
  }
  await select(options[1])
  await select(options[0])
  await click(page.getByRole('button', { name: 'Explore Marina · Jan 2024' }))
  const completed = page.getByTitle('Show completed Marina Central Tower')
  await completed.waitFor()
  await click(completed)
  await completed.waitFor({ state: 'detached' })
  await click(page.getByRole('button', { name: 'Compare photos' }))
  await page.getByRole('button', { name: 'Exit comparison' }).waitFor()
  await page.keyboard.press('Escape')
  await page.locator('.compareTrigger').waitFor()
  if (process.env.PICK_TEST === '1') {
    // Use the same known image coordinates as tests/selection.mjs.
    const project = (u, v) => [455 + ((u - 750) * 650) / 1071, (v * 650) / 1071]
    await page.mouse.click(...project(938, 511))
    await page.locator('dialog .facts a').waitFor()
    assert.match(await page.locator('dialog .facts a').getAttribute('href'), /way\/1518796656$/)
    await page.keyboard.press('Escape')
    await page.mouse.click(...project(852, 472))
    await page.locator('dialog .facts a').waitFor()
    assert.match(await page.locator('dialog .facts a').getAttribute('href'), /way\/1518796654$/)
    await page.keyboard.press('Escape')
    await page.mouse.click(...project(656, 438))
    await page.locator('.leasing').waitFor()
    console.log('Selected The Crest, The METT and The Hallmark from the street view')
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
