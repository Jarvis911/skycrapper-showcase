import { chromium } from 'playwright'
import { existsSync } from 'node:fs'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args: ['--no-sandbox', '--disable-webgl'],
})
try {
  for (const width of [375, 1100]) {
    const page = await browser.newPage({ viewport: { width, height: 800 } })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.goto((process.env.BASE || 'http://localhost:3000/') + '?data=site')
    await page.locator('.siteMap').waitFor()
    assert.equal(await page.locator('canvas').count(), 0)
    await page.locator('[aria-label="GS25 point"] circle').click()
    assert.match(await page.locator('.facts a').getAttribute('href'), /node\/10780370874$/)
    await page.locator('[aria-label="OSM 1518796654"]').click()
    assert.match(await page.locator('.facts a').getAttribute('href'), /way\/1518796654$/)
    for (const tab of ['Floor plan', 'Towers', 'Sources', 'Site map']) {
      await page.getByRole('button', { name: tab, exact: true }).click()
      assert.ok(await page.locator('.recordsPage').evaluate((el) => el.scrollWidth <= el.clientWidth))
      if (tab === 'Towers') {
        assert.equal(await page.locator('option').count(), 32)
        await page.locator('select').selectOption({ label: 'Times Square' })
        assert.equal(await page.locator('.facts strong').innerText(), '164.9 m')
      }
      if (tab === 'Sources') assert.equal(await page.locator('[download]').count(), 2)
    }
    assert.deepEqual(errors, [])
    console.log('Records passed', width)
    await page.close()
  }
} finally {
  await browser.close()
}
