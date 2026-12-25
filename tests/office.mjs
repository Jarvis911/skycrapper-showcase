// Run against a local Vite dev server. Exercise the same geometry, raycasts and
// collision controller as the production tour, independent of the frame rate.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { existsSync } from 'node:fs'
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
})
try {
  const page = await browser.newPage()
  const base = process.env.BASE || 'http://127.0.0.1:5173/'
  await page.route('**/tour-test.html', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Office test</title>' }),
  )
  await page.goto(new URL('tour-test.html', base).href)
  const results = await page.evaluate(async () => {
    const { makeOffice } = await import('/src/window/office.ts')
    const T = await import('/node_modules/three/build/three.module.js')
    const scene = new T.Scene()
    const suite = await makeOffice(scene, new T.Texture(), new T.Texture())
    const camera = new T.PerspectiveCamera(70, 1.5, 0.035, 1800)
    const { walk, eye, toggle, tick, states, place, pick } = suite
    const check = (condition, label) => {
      if (!condition) throw Error(label + ' at ' + eye.toArray())
    }
    const click = (x, y, z, id) => {
      scene.updateMatrixWorld(true)
      camera.position.copy(eye)
      camera.lookAt(x, y, z)
      camera.updateMatrixWorld()
      const hit = pick(camera, 0, 0)
      check(hit === id, 'expected ' + id + ', hit ' + hit)
      toggle(hit)
      tick(0, true)
    }
    place(false, 18, 0)
    walk(0, -12)
    check(eye.z > 0.7 && eye.z < 0.85, 'table collision')
    walk(0, 1.55)
    click(-1.61, 0.55, 0.727, 'chair')
    check(suite.seat() === 'chair', 'sit')
    suite.stand()
    click(1.69, 1.55, 1.797, 'lamp')
    check(states.has('lamp'), 'light')
    click(-3.76, 1.55, 0, 'tv')
    check(states.has('tv'), 'TV')
    walk(3.5, 0)
    check(eye.x > 3.4, 'clear aisle in front of window')
    walk(2, 0)
    check(eye.x < 4, 'door collision')
    click(4.06, 1.25, 2.24, 'door')
    walk(2, 0)
    check(eye.x > 5.5, 'passage to meeting room')
    click(6, 1.5, 3.204, 'blinds-1')
    check(states.has('blinds') && !states.has('curtains'), 'independent curtains')
    place(true, 19, 1.57)
    check(!states.size && eye.x === 8, 'reset boardroom')
    walk(2.15, 0)
    walk(0, -5.76)
    walk(1.1, 0)
    walk(0, -1.7)
    check(eye.z < -4, 'boardroom rear aisle')
    walk(-8, 0)
    check(eye.x < 3.5, 'pantry passage')
    click(3.5, 1.33, -6.72, 'tap')
    check(scene.getObjectByName('stream').visible, 'running water')
    walk(-4, 0)
    check(eye.x > 0, 'closed study')
    click(0.045, 1.1, -4.26, 'study')
    walk(-2.22, 0)
    check(eye.x < -1.7, 'study entrance')
    click(-2, 1.25, -6.55, 'monitor')
    check(states.has('monitor'), 'study display')
    walk(20, 0)
    check(eye.x < 12, 'external wall')
    place(false, 18, 0)
    walk(3.25, 0)
    walk(0, -7.34)
    check(eye.z < -4, 'lounge rear aisle')
    place(false, 18, 0)
    walk(-2.7, 0)
    walk(0, -2.883)
    click(-3.41, 0.52, 0, 'drawer')
    check(scene.getObjectByName('drawer').position.x > 0.3, 'drawer slides out')
    return { areas: 4, triangles: scene.children.reduce((n, m) => n + m.geometry.index.count / 3, 0) }
  })
  assert.ok(results.triangles > 200000)
  console.log('Office walkthrough verified', results)
} finally {
  await browser.close()
}
