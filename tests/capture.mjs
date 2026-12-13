import { chromium } from 'playwright'
const browser = await chromium.launch({
  executablePath: '/usr/bin/chromium',
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
})
const page = await browser.newPage({
  viewport: { width: Number(process.env.W || 1440), height: Number(process.env.H || 900) },
})
page.on('pageerror', (e) => console.log(e))
page.on('console', (m) => {
  if (m.type() !== 'debug') console.log(m.text().slice(0, 2400))
})
await page.goto((process.env.BASE || 'http://localhost:3000/') + (process.env.URL || ''))
await page.waitForTimeout(4200)
for (const name of process.argv.slice(2)) {
  if (name === 'cut' || name === 'walk')
    await page.getByText(name === 'cut' ? 'Cutaway' : 'Walkthrough', { exact: true }).click()
  if (name === 'night' || name === 'gold') {
    await page.getByText('Morning Sun').first().click()
    await page.getByText(name === 'night' ? 'Night Mode' : 'Saigon Golden Hour').click()
  }
  await page.waitForTimeout(2200)
  await page.screenshot({ path: '/tmp/' + name + '.jpg', quality: 90, timeout: 40000 })
  console.log(name)
}
await browser.close()
