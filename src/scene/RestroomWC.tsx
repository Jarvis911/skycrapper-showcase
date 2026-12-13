import { type Draw, pi } from './kit'
import { faucet } from './FurnitureLibrary'
const white = '#fffefa',
  chrome = '#b0bbc3'
function vanity(b: Draw, x: number, z: number, count: number) {
  b.at(x, 0, z, 0, () => {
    b.wall(0, 0.81, 0, count * 1.3, 0.19, 0.65, 'white', 'marble')
    for (let i = 0; i < count; i++) {
      const a = (i - (count - 1) / 2) * 1.28
      b.orb(a, 0.91, 0.055, 0.59, 0.15, 0.41, white, 'shiny')
      b.orb(a, 0.978, 0.06, 0.44, 0.017, 0.29, '#b9c9ce')
      faucet(b, a, 0.91, -0.19)
      b.cyl(a + 0.44, 1.04, 0.028, 0.061, 0.247, '#809f9d', 'shiny')
      b.box(a + 0.44, 1.19, 0.056, 0.028, 0.057, 0.123, chrome, 'metal')
      b.box(a, 1.69, -0.26, 1.21, 1.17, 0.063, 'white', 'lit#fff2bd')
      b.box(a, 1.69, -0.22, 1.148, 1.11, 0.049, '#94a8af', 'shiny')
    }
    b.box(count * 0.65 + 0.41, 1.14, -0.17, 0.41, 0.58, 0.28, chrome, 'metal')
    b.orb(count * 0.65 + 0.41, 1.28, -0.035, 0.31, 0.275, 0.092, '#243037')
  })
}
function cubicle(b: Draw, x: number, z: number, wide: boolean) {
  const w = wide ? 2.43 : 1.48
  b.at(x, 0, z, pi, () => {
    for (const s of [-1, 1]) b.wall((s * w) / 2, 1.04, 0, 0.055, 1.95, 2.21, '#9faca9')
    b.at(-w / 2, 0, 1.07, 1.13, () => {
      b.wall(w * 0.43, 1.07, 0, w * 0.86, 1.9, 0.045, '#799293')
      b.orb(w * 0.78, 1.09, 0.04, 0.076, 0.076, 0.02, 'white', 'lit#5ce8a1')
      b.cyl(0.21, 1.72, -0.066, 0.022, 0.098, chrome, 'metal')
    })
    b.wall(0, 0.53, -0.9, 0.47, 0.93, 0.231, white, 'shiny')
    b.orb(0, 0.36, -0.52, 0.46, 0.27, 0.68, white, 'shiny')
    b.cyl(0, 0.191, -0.59, 0.157, 0.35, white, 'shiny', true)
    b.orb(0, 0.49, -0.49, 0.304, 0.04, 0.47, '#aec0c3')
    b.shape('ring', [0, 0.5, -0.5], [0.47, 0.63, 0.51], white, 'shiny', [pi / 2, 0, 0])
    b.box(0, 1.24, -1, 0.24, 0.14, 0.06, chrome, 'metal')
    b.shape('tube', [-w * 0.5 + 0.15, 0.75, -0.12], [0.133, 0.159, 0.133], white, 'matte', [0, 0, pi / 2])
    b.cyl(w * 0.5 - 0.21, 0.21, -0.42, 0.14, 0.44, chrome, 'metal')
    if (wide) b.beam([-0.43, 0.81, -0.85], [-0.43, 0.81, 0.16], 0.034, chrome)
  })
}
export function restroomWC(b: Draw) {
  for (let j = 0; j < 3; j++) {
    const z = -19.7 + j * 7.73
    b.at(20, 0, z, 0, () => {
      for (let x = -4; x <= 4; x += 2)
        for (let k = 1; k <= 7; k += 2) b.box(x, 0.026, k, 2, 0.036, 2, 'white', 'tile')
      b.wall(0, 1.36, 0, 10, 2.72, 0.14, 'white', 'tile')
      b.wall(4.88, 1.36, 3.86, 0.16, 2.72, 7.73, 'white', 'tile')
      b.wall(-4.87, 1.36, 1.04, 0.15, 2.72, 2.08, 'white', 'tile')
      b.wall(-4.87, 1.36, 5.82, 0.15, 2.72, 3.89, 'white', 'tile')
      b.sign(
        ['WOMEN', 'MEN', 'ACCESSIBLE'][j],
        -4.963,
        1.66,
        4.83,
        1.28,
        0.38,
        undefined,
        undefined,
        -pi / 2,
      )
      vanity(b, -1.53, 0.46, j === 2 ? 1 : 3)
      for (let i = 0; i < (j === 2 ? 2 : 5); i++)
        cubicle(b, -2.5 + i * (j === 2 ? 3.15 : 1.48), 6.51, j === 2)
      if (j === 1)
        for (let k = 0; k < 3; k++) {
          b.orb(4.63, 0.68, 1.24 + k * 1.17, 0.48, 0.88, 0.44, white, 'shiny')
          b.orb(4.43, 0.81, 1.24 + k * 1.17, 0.126, 0.47, 0.28, '#b9c6cb')
          b.wall(4.45, 1.03, 1.82 + k * 1.17, 0.78, 1.42, 0.063, '#96a19f')
        }
    })
  }
  b.wall(20, 1.36, 3.5, 10, 2.72, 0.14, 'white', 'tile')
}
