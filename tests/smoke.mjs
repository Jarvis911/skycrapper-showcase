import { chromium } from 'playwright'
import { existsSync } from 'node:fs'
import assert from 'node:assert/strict'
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
const page = await browser.newPage({ viewport: { width: 960, height: 650 } })
page.setDefaultTimeout(Number(process.env.TEST_TIMEOUT || 90000))
const failures = []
page.on('response', (response) => {
  if (response.status() >= 400) failures.push(response.status() + ' ' + response.url())
})
page.on('pageerror', (e) => {
  failures.push(e.message)
  console.error(e)
})
page.on('console', (m) => {
  if (m.type() === 'error') {
    failures.push(m.text())
    console.error(m.text().slice(0, 500))
  }
})
const click = async (name) => {
  console.log('Click', name)
  const l = page.getByText(name, { exact: true }).last()
  await l.waitFor()
  await l.evaluate((el) => el.click())
}
const seen = async (name) => {
  await page.getByText(name, { exact: true }).first().waitFor()
}
const icon = async (title) => {
  console.log('Icon', title)
  await page.getByTitle(title, { exact: true }).evaluate((el) => el.click())
}
const jump = async (name) => {
  await icon('Quick travel')
  await click(name)
}
try {
  await page.goto((process.env.BASE || 'http://localhost:3000/') + '?mode=cutaway&floor=18')
  await page.locator('#arrival').waitFor({ state: 'detached' })
  await click('Floor 18')
  await click('Bare Shell')
  await click('Floor 18')
  await click('Co-working')
  await click('Floor 18')
  await click('Fitted Office')
  await click('Floor 18')
  await click('Floor 18')
  await click('23')
  await seen('Floor 23')
  await click('Book a private viewing')
  assert.match(await page.locator('input[name=Location]').inputValue(), /23/)
  await page.fill('[name=Name]', 'Test Visitor')
  await page.fill('[name=Email]', 'visitor@example.org')
  await page.fill('[name=Date]', '2035-02-01')
  await click('Prepare request')
  assert.match(
    decodeURIComponent(await page.getByText('Download request').getAttribute('href')),
    /visitor@example.org/,
  )
  await page.keyboard.press('Escape')
  await icon('Collapse panel')
  await icon('Measure')
  await seen('Select two points')
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true)))),
  )
  await page.mouse.click(341, 370)
  await seen('Select the second point')
  console.log(await page.locator('.hint').innerText())
  await page.mouse.click(416, 349)
  console.log(await page.locator('.hint').innerText())
  await page
    .locator('.hint')
    .filter({ hasText: /\d+\.\d+ m/ })
    .waitFor()
  console.log('Distance', await page.locator('.hint').innerText())
  await icon('Measure')
  await icon('Walkthrough')
  await jump('Elevators')
  await page.locator('.hint').filter({ hasText: 'Enter lift' }).waitFor()
  await page.keyboard.press('e')
  await page
    .getByText('01', { exact: true })
    .last()
    .evaluate((el) => el.click())
  await seen('Floor 01')
  await jump('GS25')
  await jump('Main entrance')
  await jump('Sky Terrace Café')
  await page.locator('.hint').filter({ hasText: 'View café menu' }).waitFor()
  await page.keyboard.press('e')
  await click('Coconut coffee')
  await jump('EV charging')
  await seen('Level B1')
  await icon('City Orbit')
  await page.locator('.daylight > button').evaluate((el) => el.click())
  await click('Night Mode')
  await page.getByTitle('Night Mode').waitFor()
  await icon('Show labels')
  await icon('Hide labels')
  await icon('Show labels')
  await page.waitForTimeout(3500)
  assert.deepEqual(failures, [])
  console.log('Checks passed')
} catch (error) {
  await page.screenshot({ path: '/tmp/hallmark-test-error.jpg', timeout: 30000 }).catch(() => {})
  throw error
} finally {
  await browser.close()
}
