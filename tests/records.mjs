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
    assert.match(await page.locator('.evidence p').innerText(), /50 m infinity pool.*9 m.*56 m/)
    assert.equal(await page.locator('[aria-label="Pool 1159237478"] rect').getAttribute('height'), '50')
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
          tower: 22,
          corner: 15,
          elevation: 9,
          front: 22,
          diagonal: 22,
          profile: 10,
        })) {
          await options.selectOption(key)
          assert.equal(
            await page
              .locator(
                '.pointTable:not([data-cables],[data-street],[data-waterline],[data-bank],[data-marina]) tbody tr',
              )
              .count(),
            count,
          )
          assert.equal(
            await page.locator('.facts a').first().getAttribute('href'),
            '?view=' + key + '&compare=1',
          )
          await page.locator('summary').first().click()
          if (['tower', 'corner', 'elevation'].includes(key)) {
            await page.locator('[data-street] summary').click()
            assert.equal(await page.locator('[data-street] tbody tr').count(), 7)
            assert.match(await page.locator('[data-street]').innerText(), /4.1 m behind/)
          }
          if (['tower', 'corner'].includes(key)) {
            await page.locator('[data-marina] summary').click()
            assert.equal(await page.locator('[data-marina] tbody tr').count(), 6)
            assert.match(await page.locator('[data-marina]').innerText(), /46 clusters/)
            assert.equal(await page.locator('[data-marina] a[href*="marina=2024"]').count(), 2)
          }
          assert.equal(await page.locator('[data-wetland]').count(), Number(key === 'tower'))
          if (key === 'tower') {
            const wetland = page.locator('[data-wetland]')
            await wetland.locator('summary').click()
            assert.equal(await wetland.locator('[data-aerial]').count(), 1)
            assert.match(await wetland.innerText(), /51[.]05% to 94[.]72%/)
            await wetland.getByRole('checkbox').uncheck()
            assert.equal(await wetland.locator('[data-aerial]').count(), 0)
            assert.equal(await wetland.locator('a[href*="1221967506"]').count(), 1)
          }
          if (key === 'profile') {
            await page.locator('[data-bank] summary').click()
            assert.equal(await page.locator('[data-bank] tbody tr').count(), 3)
            assert.match(await page.locator('[data-bank]').innerText(), /Cantavil Hoàn Cầu/)
            assert.equal(await page.locator('[data-bank] rect').count(), 5)
            await page.locator('[data-waterline] summary').click()
            assert.equal(await page.locator('[data-waterline] tbody tr').count(), 4)
            assert.match(await page.locator('[data-waterline]').innerText(), /35.2 m/)
            await page.locator('[data-cables] summary').click()
            assert.equal(await page.locator('[data-cables] tbody tr').count(), 14)
            assert.match(await page.locator('[data-cables]').innerText(), /200.0 m/)
          }
          assert.ok(await page.locator('.recordsPage').evaluate((el) => el.scrollWidth <= el.clientWidth))
        }
      }
      if (tab === 'Sources') {
        assert.equal(await page.locator('[download]').count(), 8)
        const download = await page.locator('[download="observations.json"]').getAttribute('href')
        const {
          frames,
          towerHeights,
          bridgeStays,
          bridgeLamps,
          launchProfile,
          windowBands,
          arcade,
          bankElevations,
          riverFacades,
          marinaStages,
        } = JSON.parse(decodeURIComponent(download.split(',')[1]))
        assert.equal(
          Object.values(frames).reduce((sum, f) => sum + f.controls.length, 0),
          100,
        )
        assert.equal(towerHeights.length, 37)
        assert.equal(bridgeStays.lines.flat().length, 56)
        assert.equal(bridgeLamps.observations.length, 3)
        assert.equal(riverFacades.arms.length, 3)
        assert.equal(marinaStages.lights.length, 46)
        assert.equal(arcade.corners.length, 2)
        assert.equal(launchProfile.rim.length, 13)
        assert.equal(bankElevations.landmark.bands.length, 16)
        assert.equal(
          Object.values(windowBands)
            .flatMap((f) => f.levels)
            .join('')
            .replaceAll('-', '').length,
          911,
        )
      }
    }
    assert.deepEqual(errors, [])
    console.log('Records passed', width)
    await page.close()
  }
} finally {
  await browser.close()
}
