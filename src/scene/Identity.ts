import { type Draw } from './kit'
// Narrow, built-up metal lettering. The paired blocks and the two rows
// stand clear of the facade so their returns are visible from either side.
const letters: Record<string, number[][]> = {
  T: [
    [0, 1, 1, 1],
    [0.5, 1, 0.5, 0],
  ],
  H: [
    [0, 0, 0, 1],
    [1, 0, 1, 1],
    [0, 0.52, 1, 0.52],
  ],
  E: [
    [0, 0, 0, 1],
    [0, 0, 1, 0],
    [0, 0.52, 0.85, 0.52],
    [0, 1, 1, 1],
  ],
  A: [
    [0, 0, 0.5, 1],
    [0.5, 1, 1, 0],
    [0.17, 0.34, 0.83, 0.34],
  ],
  L: [
    [0, 0, 0, 1],
    [0, 0, 1, 0],
  ],
  M: [
    [0, 0, 0, 1],
    [0, 1, 0.5, 0.43],
    [0.5, 0.43, 1, 1],
    [1, 1, 1, 0],
  ],
  R: [
    [0, 0, 0, 1],
    [0, 1, 0.84, 1],
    [0.84, 1, 1, 0.91],
    [1, 0.91, 1, 0.62],
    [1, 0.62, 0.84, 0.53],
    [0.84, 0.53, 0, 0.53],
    [0.48, 0.53, 1, 0],
  ],
  K: [
    [0, 0, 0, 1],
    [0, 0.37, 1, 1],
    [0.39, 0.61, 1, 0],
  ],
}
export function identity(b: Draw, x: number, y: number, z: number, width: number, inside = false) {
  const h = width * 0.205,
    depth = h * 0.066,
    t = h * 0.072
  const key = inside ? 'lit#fff4dc' : 'gilt'
  const mat = inside ? '#fff2de' : '#edb466'
  b.at(x - width / 2, y - h * 1.12, z, 0, () => {
    for (const [i, word] of ['HALLMARK', 'THE'].entries()) {
      const base = i * h * 1.18
      b.box(h * 0.125, base + h * 0.5, 0, h * 0.25, h + t, depth, mat, key)
      for (const [j, l] of [...word].entries()) {
        const advance = (l === 'M' ? 0.435 : 0.361) * h
        const start = h * (0.454 + j * 0.557)
        for (const [x0, y0, x1, y1] of letters[l]) {
          const dx = (x1 - x0) * advance,
            dy = (y1 - y0) * h
          b.shape(
            'box',
            [start + (x0 + x1) * 0.5 * advance, base + (y0 + y1) * 0.5 * h, 0],
            [Math.hypot(dx, dy) + t, t, depth],
            mat,
            key,
            [0, 0, Math.atan2(dy, dx)],
          )
        }
      }
    }
  })
}
