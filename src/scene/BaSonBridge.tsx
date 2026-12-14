import { bridgeLine, sections, start, riseAt } from './Alignment'
import { Draw, Model, pi } from './kit'
export function lamp(b: Draw, x: number, z: number, y = 0) {
  b.cyl(x, y + 3.45, z, 0.084, 6.9, '#545e63', 'metal')
  b.beam([x, y + 6.9, z], [x + 1.5, y + 7.3, z], 0.055, '#879399')
  b.orb(x + 1.5, y + 7.28, z, 0.95, 0.19, 0.32, 'white', 'lit#fff3bf')
}
export function car(b: Draw, x: number, y: number, z: number, a: number, i: number, bike = false) {
  b.at(x, y, z, a, () => {
    const col = ['#ddddde', '#384858', '#a92d2b', '#c7c4bb', '#24272b', '#548598', '#ecede9'][i % 7]
    if (bike) {
      for (const t of [-0.57, 0.57])
        b.shape('ring', [0, 0.29, t], [0.62, 0.62, 0.8], '#20232b', 'matte', [0, pi / 2, 0])
      b.box(0, 0.56, 0, 0.36, 0.37, 1.27, col)
      b.orb(0, 1, 0, 0.42, 0.69, 0.33, col)
      b.orb(0, 1.41, 0.08, 0.29, 0.3, 0.3, 'white')
      b.orb(0, 0.8, 0.68, 0.22, 0.19, 0.12, 'white', 'lit#fff6bd')
      return
    }
    b.wall(0, 0.61, 0, 1.83, 0.63, 4.24, col, 'shiny')
    b.orb(0, 0.96, -0.17, 1.81, 1.14, 3.52, '#223542', 'shiny')
    b.box(0, 1.41, -0.25, 1.52, 0.12, 1.91, col, 'shiny')
    for (const s of [-1, 1]) {
      b.box(0.89 * s, 0.99, -0.27, 0.06, 0.57, 0.11, col)
      b.box(0.58 * s, 0.68, 2.133, 0.49, 0.21, 0.055, 'white', 'lit#fffbd9')
      b.box(0.58 * s, 0.68, -2.133, 0.51, 0.21, 0.055, 'white', 'lit#ff3322')
      for (const t of [-1, 1]) {
        b.shape('tube', [s * 0.88, 0.33, t * 1.35], [0.68, 0.23, 0.68], '#162127', 'matte', [0, 0, pi / 2])
        b.shape('tube', [s * 1, 0.33, t * 1.35], [0.39, 0.04, 0.39], '#b1b9be', 'metal', [0, 0, pi / 2])
      }
    }
  })
}
export function BaSonBridge({ night }: { night: boolean }) {
  return (
    <Model
      reflect
      deps={[night]}
      make={(b) => {
        const pearl = '#e7e4d9'
        const deck = (x: number) => riseAt(x) + 0.039
        for (let i = 1; i < sections.length; i++) {
          const lo = sections[i - 1],
            hi = sections[i],
            a = bridgeLine(lo),
            d = bridgeLine(hi)
          const length = Math.hypot(hi - lo, d - a)
          const slope = Math.atan2(deck(hi) - deck(lo), length)
          b.at((lo + hi) / 2, (deck(hi) + deck(lo)) / 2, (a + d) / 2, -Math.atan2(d - a, hi - lo), () => {
            const slab = (z: number, dy: number, w: number, h: number, col: string, k = 'matte') =>
              b.shape('box', [0, dy, z], [Math.hypot(length, deck(hi) - deck(lo)) + 0.2, h, w], col, k, [
                0,
                0,
                slope,
              ])
            // Carry the level intersection through without raised sidewalks.
            if (lo === -101) {
              slab(0, -0.178, 26.3, 0.35, '#ebeae7', 'asphalt')
              return
            }
            slab(0, -1.39, 23.6, 2.44, '#93989a')
            slab(0, -0.178, 26.3, 0.35, '#ebeae7', 'asphalt')
            slab(0, 0.204, 0.86, 0.41, pearl)
            for (const s of [-1, 1]) {
              slab(s * 11.9, 0.111, 2.68, 0.22, '#b4b5ab')
              slab(s * 10.3, 0.021, 0.119, 0.018, pearl)
              if (hi <= start) continue
              for (const dy of [0.31, 0.79, 1.27]) slab(s * 13.1, dy, 0.092, 0.084, pearl)
              slab(s * 13.15, -0.58, 0.19, 0.37, '#a7b7bf', night ? 'lit#77adba' : 'metal')
            }
            for (let u = 3; u < length; u += 6) {
              const v = u - length / 2,
                y = v * Math.tan(slope)
              for (const s of [-1, 1]) {
                if (lo >= start) b.box(v, y + 0.7, 13.08 * s, 0.133, 1.18, 0.151, pearl)
                for (const z of [3.78, 7.1])
                  b.shape('box', [v, y + 0.025, z * s], [2.69, 0.024, 0.15], pearl, 'matte', [0, 0, slope])
              }
            }
          })
        }
        const h = deck(551) - 2.2
        b.box(551, h / 2 - 1.4, bridgeLine(551), 4.96, h + 2.8, 12.88, '#a5a59e')
        b.box(551, h - 0.85, bridgeLine(551), 7.24, 1.98, 21.3, pearl)
        const z = bridgeLine(351)
        b.at(0, 0, z, 0, () => {
          // Single curved inverted Y with a rounded portal. The shorter
          // back stays land towards Thủ Thiêm and the main span faces Ba Son.
          const leg = (u: number, s: number): [number, number, number] => [
            351 - 29 * u * u,
            12.35 + 95.15 * u,
            s * (3.86 + 11.63 * (1 - u)),
          ]
          for (const s of [-1, 1]) {
            b.box(351, 4.2, s * 15.5, 9.3, 17, 5.74, '#b2aea2')
            for (let j = 0; j < 24; j++) {
              const a = leg(j / 24, s),
                d = leg((j + 1) / 24, s)
              b.beam(a, d, 2.35 - j * 0.032, pearl, 'matte')
              if (night)
                b.beam(
                  [a[0], a[1], a[2] + s * (2.3 - j * 0.032)],
                  [d[0], d[1], d[2] + s * (2.27 - j * 0.032)],
                  0.172,
                  pearl,
                  'lit#93d9fa',
                )
            }
            const arc = (a: number): [number, number, number] => [
              322 - 2.1 * Math.sin(a),
              107.5 + 3.86 * Math.sin(a),
              s * 3.86 * Math.cos(a),
            ]
            for (let j = 0; j < 8; j++) b.beam(arc((j * pi) / 16), arc(((j + 1) * pi) / 16), 1.641, pearl)
            for (let i = 0; i < 14; i++) {
              const a = leg(0.28 + i * 0.054, s)
              for (const x of [383 + 12.28 * i, 323 - i * 7.45]) {
                b.beam(
                  a,
                  [x, deck(x) + 0.3, 11.72 * s + bridgeLine(x) - z],
                  0.117,
                  '#ebebe6',
                  night ? 'lit#44677c' : 'matte',
                )
                b.box(x, deck(x) + 0.63, 11.72 * s + bridgeLine(x) - z, 1.68, 0.99, 0.87, '#999d99')
              }
            }
          }
          b.box(351, 3.73, 0, 12.43, 6.7, 37.31, '#aaa99e')
          b.cyl(320, 113.36, 0, 0.31, 0.74, 'white', 'lit#ff412a')
        })
      }}
    />
  )
}
