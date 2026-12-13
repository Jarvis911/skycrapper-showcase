import * as T from 'three'

// Radiance seen from the middle of an occupied bay. Retain the high dynamic
// range of the strip lights and sky through PMREM filtering for rough metals.
export function roomProbe(lobby: boolean, day: number) {
  const w = 512,
    h = 256
  const data = new Float32Array(w * h * 4)
  for (let j = 0; j < h; j++) {
    const slope = Math.tan(((j + 0.5) / h - 0.5) * Math.PI)
    for (let i = 0; i < w; i++) {
      const a = ((i + 0.5) / w - 0.5) * 2 * Math.PI
      const x = Math.cos(a),
        z = Math.sin(a)
      const span = 1 / Math.max(Math.abs(x), Math.abs(z))
      const y = span * slope
      const u = (Math.abs(x) > Math.abs(z) ? z : x) * span
      let v = 0.13,
        red = 1,
        blue = 1
      const top = lobby ? 0.484 : 0.294
      if (y > top) {
        const gx = (x * top) / slope,
          gz = (z * top) / slope
        const gap = Math.abs(Math.cos(gx * 13))
        v = 0.39 + 0.1 * Math.sin(gz * 11)
        if (gap < 0.13) v = 0.022
        if (gap < 0.083 && Math.cos(gz * 11) > 0.07) v = lobby ? 23 : 17
        if (y < top + 0.019) v = 5.1
        red = lobby ? 1.24 : 1
        blue = lobby ? 0.71 : 1.05
      } else if (y < -0.239) {
        v = (lobby ? 0.21 : 0.105) + 0.39 * day * Math.pow(Math.max(z, 0), 4)
        red = lobby ? 1.25 : 0.99
        blue = lobby ? 0.75 : 0.96
      } else if (z > 0.65 || (!lobby && x < -0.72)) {
        const frame = Math.abs(Math.sin(u * 21))
        v = (0.122 + day * (2.61 + 2.1 * y)) * (0.67 + 0.33 * Math.sin(11 * u))
        if (y < -0.095) v *= 0.36
        if (frame < 0.117 || Math.abs(y - 0.179) < 0.008 || y < -0.218) v = 0.022
        red = 0.78
        blue = 1.24
      } else {
        const fins = Math.sin(91 * u),
          panel = Math.cos(12 * u)
        v = (0.081 + 0.062 * fins) * (1.39 + panel)
        if (lobby && z < -0.65) v *= 1.83
        if (panel > 0.993) v = 2.85
        if (y > top - 0.017) v = 5.6
        red = 1.42
        blue = 0.57
      }
      const index = 4 * (i + j * w)
      data[index] = v * red
      data[index + 1] = v
      data[index + 2] = v * blue
      data[index + 3] = 1
    }
  }
  const tex = new T.DataTexture(data, w, h, T.RGBAFormat, T.FloatType)
  tex.needsUpdate = true
  return tex
}
