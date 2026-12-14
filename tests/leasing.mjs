import { chromium } from 'playwright'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
import { monthly, viewingText, mailDraft } from '../src/leasing.ts'

for (const v of [-3, 0, Infinity, NaN, 54500.01]) assert.equal(monthly(v), null)
assert.deepEqual(monthly(800), { fee: 6000, base: [37600, 40800], total: [43600, 46800] })
assert.deepEqual(monthly(1800).total, [98100, 105300])
const sample = new FormData()
sample.append('Email', 'test+23@example.org')
sample.append('Name', 'Trần Hà & Anh')
const sampleDraft = new URL(mailDraft('Floor 23', viewingText(sample)))
assert.equal(sampleDraft.pathname, 'info@thehallmark.vn')
assert.match(sampleDraft.searchParams.get('body'), /Trần Hà & Anh/)
assert.doesNotMatch(sampleDraft.searchParams.get('body'), /Requested area/)
assert.equal(sampleDraft.searchParams.size, 2)
console.log('Listing calculations and text encoding passed')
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
  const page = await browser.newPage({ viewport: { width: 375, height: 795 } })
  const failures = []
  const snap = async (name) => {
    if (process.env.CAPTURES)
      await page.screenshot({ path: resolve(process.env.CAPTURES, name + '.jpg'), quality: 96 })
  }
  page.setDefaultTimeout(Number(process.env.TEST_TIMEOUT || 180000))
  page.on('pageerror', (e) => failures.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') failures.push(m.text().slice(0, 450))
  })
  page.on('request', (r) => {
    if (r.method() !== 'GET') failures.push('Unexpected request ' + r.method())
  })
  await page.goto((process.env.BASE || 'http://localhost:3000/') + '?mode=cutaway&floor=23')
  await page.locator('#arrival').waitFor({ state: 'detached' })
  const find = (s) => page.locator(s)
  const click = async (s) => {
    await find(s).waitFor()
    await find(s).click()
  }
  const fits = async (s) =>
    assert.ok(await find(s).evaluate((e) => e.scrollWidth <= e.clientWidth + 1), s + ' overflow')
  await click('.reopen')
  await fits('.leasing')
  await snap('leaseMobile')
  assert.match(await find('.costLink').innerText(), /\$47–\$51 USD/)
  await click('.costLink')
  await fits('dialog')
  assert.match(await find('.costView').innerText(), /Floor 23/)
  assert.equal(
    await find('.costSource a').getAttribute('href'),
    'https://maisonoffice.vn/en/ho-chi-minh/district-2/the-hallmark/',
  )
  for (const val of ['-2', '54501', '0']) {
    await find('#area').fill(val)
    assert.equal(await find('.costView .cta').isDisabled(), true)
  }
  await find('#area').fill('800')
  assert.match(await find('.costTotal').innerText(), /\$43,600–\$46,800/)
  await snap('quoteMobile')
  await click('.costView .cta')
  assert.equal(await find('[name="Area"]').inputValue(), '800')
  assert.match(await find('[name="Location"]').inputValue(), /Floor 23/)
  await find('[name="Name"]').fill('Trần Hà & Anh')
  await find('[name="Email"]').fill('test+23@example.org')
  await find('[name="Date"]').fill('2035-05-03')
  await click('form .cta')
  await fits('dialog')
  const link = async () => new URL(await find('.draft a.cta').getAttribute('href'))
  const draft = await link()
  assert.equal(draft.protocol, 'mailto:')
  assert.equal(draft.pathname, 'info@thehallmark.vn')
  assert.match(draft.searchParams.get('body'), /test\+23@example.org/)
  assert.match(draft.searchParams.get('body'), /800 m²/)
  assert.equal(
    decodeURIComponent((await find('.draftActions [download]').getAttribute('href')).split(',')[1]),
    draft.searchParams.get('body'),
  )
  await snap('draftMobile')
  await click('.draftActions button')
  assert.equal(await find('[name="Name"]').inputValue(), 'Trần Hà & Anh')
  await find('[name="Area"]').fill('950')
  await click('form .cta')
  assert.match((await link()).searchParams.get('body'), /950 m²/)
  await page.keyboard.press('Escape')
  await page.setViewportSize({ width: 1100, height: 755 })
  await fits('.leasing')
  await snap('leaseDesktop')
  await click('.costLink')
  assert.equal(await find('#area').inputValue(), '950')
  await fits('dialog')
  await snap('quoteDesktop')
  await page.keyboard.press('Escape')
  assert.deepEqual(failures, [])
  console.log('Viewing draft, source, area, edits and responsive layout passed. No email sent.')
} finally {
  await browser.close()
}
