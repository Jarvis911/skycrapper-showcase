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
    await page.locator('[aria-label="Pool 1082491359"] rect').click()
    assert.match(await page.locator('.evidence p').innerText(), /47 × 8 m/)
    await page.locator('[aria-label="Pool 1159237478"] rect').click()
    assert.match(await page.locator('.evidence p').innerText(), /56 × 9 m/)
    await page.getByLabel('Roof observations').uncheck()
    assert.equal(await page.locator('.rooftopPool').count(), 0)
    for (const tab of ['Floor plan', 'Towers', 'River', 'Photos', 'Sources', 'Site map']) {
      await page.getByRole('button', { name: tab, exact: true }).click()
      assert.ok(await page.locator('.recordsPage').evaluate((el) => el.scrollWidth <= el.clientWidth))
      if (tab === 'Towers') {
        assert.equal(await page.locator('option').count(), 62)
        await page.locator('select').selectOption({ label: 'Times Square' })
        assert.equal(await page.locator('.facts strong').innerText(), '164.9 m')
        await page.locator('select').selectOption({ label: 'The Hudson Tower' })
        assert.equal(await page.locator('.facts strong').innerText(), 'Height unconfirmed')
        assert.match(await page.locator('.evidence').innerText(), /22 floors/)
        await page.locator('select').selectOption({ label: 'Vincom Landmark 81' })
        assert.match(await page.locator('.evidence').innerText(), /469.5 m/)
      }
      if (tab === 'River') {
        assert.equal(await page.locator('option').count(), 16)
        await page.locator('[aria-label="Bến Bạch Đằng"] circle').last().click()
        assert.match(await page.locator('.facts a').getAttribute('href'), /node\/5884373574$/)
        await page.locator('select').selectOption('1021945200')
        assert.ok(await page.getByText('Close-up', { exact: true }).isVisible())
        await page.locator('select').selectOption('945317489')
        assert.match(await page.locator('.evidence p').innerText(), /195.5 m/)
      }
      if (tab === 'Photos') {
        const options = page.locator('select')
        for (const [key, count] of Object.entries({
          tower: 17,
          corner: 11,
          elevation: 9,
          front: 22,
          diagonal: 22,
          profile: 10,
        })) {
          await options.selectOption(key)
          assert.equal(await page.locator('tbody tr').count(), count)
          assert.equal(
            await page.locator('.facts a').first().getAttribute('href'),
            '?view=' + key + '&compare=1',
          )
          await page.locator('summary').click()
          assert.ok(await page.locator('.recordsPage').evaluate((el) => el.scrollWidth <= el.clientWidth))
        }
      }
      if (tab === 'Sources') {
        assert.equal(await page.locator('[download]').count(), 8)
        const download = await page.locator('[download="observations.json"]').getAttribute('href')
        const { frames, towerHeights } = JSON.parse(decodeURIComponent(download.split(',')[1]))
        assert.equal(
          Object.values(frames).reduce((sum, f) => sum + f.controls.length, 0),
          91,
        )
        assert.equal(towerHeights.length, 37)
      }
    }
    assert.deepEqual(errors, [])
    console.log('Records passed', width)
    await page.close()
  }
} finally {
  await browser.close()
}
