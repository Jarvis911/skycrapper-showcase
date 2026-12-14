import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { Vector3, Ray } from 'three'
const server = await createServer({
  configFile: false,
  appType: 'custom',
  server: { middlewareMode: true, hmr: false },
  optimizeDeps: { noDiscovery: true },
})
try {
  const { pickBuilding } = await server.ssrLoadModule('/src/controls/selection.ts')
  const { frames, framing } = await server.ssrLoadModule('/src/controls/framing.ts')
  for (const [key, photo] of Object.entries(frames)) {
    const {
      width,
      height,
      camera: [x, y, z, t, f, h],
    } = photo
    assert.deepEqual(framing(key, width, height), { scale: 1, left: 0, top: 0, offset: 0 })
    const eye = new Vector3(x, y, z)
    function pick(u, v) {
      const dx = (u - width / 2 - (photo.shift || 0)) / (f * (photo.stretch || 1))
      return pickBuilding(
        new Ray(
          eye,
          new Vector3(
            Math.cos(t) - dx * Math.sin(t),
            (h - v) / f,
            Math.sin(t) + dx * Math.cos(t),
          ).normalize(),
        ),
      )
    }
    if (key === 'front' || key === 'diagonal') {
      assert.equal(pick(562, 430)?.id, '1518796651')
      assert.equal(pick(909, 490)?.id, '1518796654')
    }
    if (key === 'tower') {
      assert.equal(pick(426, 710).id, '1159237477')
      assert.equal(pick(938, 511).id, '1518796656')
      const high = pick(656, 438)
      assert.equal(high.id, '1518796651')
      assert.ok(high.floor >= 17 && high.floor <= 29)
      assert.equal(pick(585, 758).id, '1518796652')
      assert.equal(pick(1095, 435), null)
      assert.equal(pick(852, 472).id, '1518796654')
    }
    if (key === 'corner') {
      assert.equal(pick(710, 668).id, '1518796652')
      assert.equal(pick(1155, 289).id, '1518796656')
    }
    if (key === 'elevation') {
      assert.equal(pick(737, 301).id, '1518796652')
      assert.equal(pick(737, 149).id, '1518796651')
      assert.equal(pick(741, 544), null)
    }
    console.log('Envelope checks passed', key)
  }
} finally {
  await server.close()
}
