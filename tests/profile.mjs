import { chromium } from 'playwright'
import { existsSync } from 'node:fs'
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
  for (const [name, query] of Object.entries({
    Orbit: '',
    River: '?view=skyline&hour=15',
    Counter: '?mode=walk&room=Hot%20food%20counter',
    Office: '?mode=walk&floor=18',
    GS25: '?mode=walk&room=GS25',
    Shop: '?mode=walk&room=GS25%20aisles',
  })) {
    if (process.env.SCENES && !process.env.SCENES.split(',').includes(name)) continue
    const p = await browser.newPage({
      viewport: { width: Number(process.env.W || 920), height: Number(process.env.H || 580) },
    })
    p.setDefaultTimeout(180000)
    p.on('pageerror', (e) => console.error(name, e))
    p.on('console', (m) => {
      if (m.type() === 'error') console.error(name, m.text().slice(0, 1200))
    })
    await p.addInitScript(() => {
      // Count actual draws, including reflected views, across consecutive frames.
      const gl = WebGL2RenderingContext.prototype
      let calls = 0,
        triangles = 0,
        last
      window.framesDrawn = []
      function record(now) {
        if (calls > 0) {
          window.framesDrawn.push({
            calls,
            triangles: Math.round(triangles),
            ms: last ? Math.round(now - last) : 0,
          })
          last = now
          calls = triangles = 0
        }
        requestAnimationFrame(record)
      }
      requestAnimationFrame(record)
      for (const method of ['drawElements', 'drawElementsInstanced', 'drawArrays', 'drawArraysInstanced']) {
        const draw = gl[method]
        gl[method] = function (...args) {
          calls++
          if (args[0] === this.TRIANGLES)
            triangles +=
              (args[method.includes('Elements') ? 1 : 2] *
                (method.endsWith('Instanced') ? args.at(-1) : 1)) /
              3
          return draw.apply(this, args)
        }
      }
    })
    await p.goto((process.env.BASE || 'http://127.0.0.1:3000/') + query)
    await p.waitForFunction(() => window.framesDrawn.length >= 4)
    console.log(name, JSON.stringify(await p.evaluate(() => window.framesDrawn.slice(-3))))
    if (process.env.CAPTURE)
      await p.screenshot({ path: '/tmp/' + process.env.CAPTURE + name + '.jpg', quality: 90 })
    await p.close()
  }
} finally {
  await browser.close()
}
