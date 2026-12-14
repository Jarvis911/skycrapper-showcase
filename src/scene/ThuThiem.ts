import { type Draw, pi, random } from './kit'
import { tree } from './FurnitureLibrary'
import { lamp } from './BaSonBridge'

// Stepped residential podiums flank the bridge approach. Use separate
// balcony slabs, rails, service cores and projecting sun screens close by.
export function riverfront(b: Draw, night: boolean) {
  const rand = random(883)
  function apartment(x: number, z: number, a: number, levels: number, style: number) {
    b.at(x, 0, z, a, () => {
      const h = levels * 3.27
      const shell = ['#b8bab2', '#dad8ce', '#b6aaa1'][style]
      const panel = 'skyline' + (night ? 'night' : '') + 2
      b.box(0, h / 2 + 3.6, 0, 30, h, 19, '#bbd6da', panel)
      b.box(0, 4.1, 0, 35, 8.2, 23, '#7a736f', panel)
      b.box(0, 8.3, 0, 35, 0.44, 23.1, shell)
      if (night && style !== 1) {
        b.box(0, h + 3.57, 0, 30.59, 0.124, 19.69, '#d5bd96', 'lit#ffdfac')
        for (const s of [-1, 1])
          b.box(15.061 * s, h * 0.5 + 6, -9.513, 0.092, h - 5, 0.115, '#b5a083', 'lit#fbd598')
      }
      b.box(0, h + 4, 0, 30.5, 0.85, 19.6, shell)
      b.box(-1, h + 5.7, 1, 17, 3.2, 11, '#84817e')
      b.box(-3, h + 7.63, 0, 11, 0.69, 9, '#605d5a')
      b.box(0, h * 0.5, 0, 4.18, h + 8, 20.21, '#88776d', 'stone')
      for (const side of [-1, 1]) {
        b.at(0, 0, 0, side === -1 ? pi : 0, () => {
          for (const u of [-14.85, -8.62, -2.17, 2.17, 9.04, 14.84])
            b.box(u, h * 0.5 + 6, 10, 0.43, h - 4, 1.9, shell)
          for (let i = 0; i < 4; i++)
            b.box(i * 0.48 - 0.72, h * 0.5 + 6, 10.21, 0.25, h - 4, 0.31, '#594942', 'metal')
          for (let k = 0; k <= levels - 2; k++) {
            const y = 8.53 + k * 3.27
            for (const s of [-1, 1]) {
              const t = 8.54 * s
              b.box(t, y, 10, 12.87, 0.243, 1.99, shell)
              b.box(t, y + 0.584, 10.86, 12.78, 0.93, 0.078, '#354352', 'shiny')
              b.box(t, y + 1.075, 10.86, 12.78, 0.066, 0.107, '#d6d7d3', 'metal')
              b.box(t, y + 0.567, 10.99, 0.093, 1.018, 0.127, '#839195')
              if (rand() < 0.31)
                b.box(t + rand() * 6 - 3, y + 0.81, 10.23, 1.22, 1.56, 0.7, '#547245', 'leaf')
            }
            b.box(15.32, y, 0, 1.23, 0.235, 19.28, shell)
            b.box(15.64, y + 0.55, 0, 0.24, 1.09, 18.87, '#38424b', 'shiny')
          }
          for (let j = -4; j <= 4; j++) b.box(15.64, h * 0.5 + 6, j * 2.26, 0.67, h - 4, 0.21, shell)
        })
      }
    })
  }
  for (let i = 0; i < 12; i++) {
    const x = 66 + rand() * 71,
      z = rand() * 146 - 67
    if (Math.abs(z) < 24 && x < 103) continue
    const h = 6 + rand() * 21
    b.box(x, h * 0.5, z, 13, h, 14, '#afa9a1', 'skyline0')
    b.box(x, h + 0.22, z, 13.14, 0.422, 14.16, '#a8a09b')
  }
  for (let i = 0; i < 43; i++) {
    const z = rand() * 154 - 54,
      x = 62 + rand() * 72
    tree(b, x, 0, z, rand() * 6 + 5, false)
  }
  apartment(91, -122, -0.14, 23, 1)
  apartment(126, -121, -0.14, 22, 2)
  apartment(11, 139, pi * 0.5, 29, 1)
  apartment(-14, 142, pi * 0.5, 28, 0)
  apartment(112, 100, -pi * 0.24, 23, 1)
  apartment(127, 130, -pi * 0.24, 23, 0)
  apartment(93, 7, -pi * 0.5, 12, 1)
  b.box(78, 1, -2, 43, 2, 86, '#93a180', 'stone')
  for (let i = -165; i < 260; i += 11) {
    if (Math.abs(i + 85) < 20) continue
    for (let j = 0; j < 3; j++) tree(b, 143 + j * 7 + rand() * 3, 0, i + rand() * 8, 5 + rand() * 10, false)
  }
  for (let i = 0; i < 4; i++) {
    const x = -25 + i * 16
    tree(b, x, 0.04, -37, 6 + rand() * 3, true)
    b.box(x, 0.21, -37, 9.4, 0.39, 2.11, '#938c7f', 'stone')
    b.box(x, 0.541, -37, 9.25, 0.43, 1.92, '#536c37', 'leaf')
    lamp(b, x - 6, -44)
  }
  for (let j = -4; j <= 4; j++) {
    if (j !== 0) tree(b, j * 7, 0.01, 51, 5.98 + rand() * 1.82, false)
    if (Math.abs(j) > 2) tree(b, j * 7, 0.02, 31.3, 6 + rand() * 3, false)
  }
}

export function mettPodium(b: Draw, night: boolean) {
  const rand = random(218)
  b.box(-0.1, 3.21, 86, 51, 6.42, 19.78, '#3c5059', 'shiny')
  b.box(0, 13.14, 77, 52, 13.63, 39, night ? '#d3cdc1' : '#648793', night ? 'skylinenight0' : 'skyline1')
  for (let i = 0; i < 4; i++)
    b.at([0, 26, 0, -26][i], 0, [96.5, 77, 57.5, 77][i], (i * pi) / 2, () => {
      const w = i % 2 ? 39 : 52
      for (let x = -w / 2; x <= w / 2; x += 1.6) {
        b.box(x, 13.32, 0.195, 0.147, 13.5, 0.44, '#474749', 'metal')
        if (i !== 2 || Math.abs(x) > 15) {
          b.box(x, 3.2, -1.87, 0.091, 6.4, 0.19, '#a9a6a1', 'metal')
          if (x < w / 2 - 1.25)
            b.box(
              x + 0.8,
              3.12,
              -2.04,
              1.575,
              5.84,
              0.021,
              '#b1b0ab',
              'shopWindow' + Math.floor(rand() * 5),
            )
        }
      }
      for (const y of [6.03, 10.74, 15.28, 19.92]) {
        b.box(0, y, 0.081, w, 0.148, 0.24, '#b4b2a7', 'metal')
        if (night) b.box(0, y - 0.106, 0.17, w, 0.061, 0.11, '#d9b99e', 'lit#ffdfaa')
      }
      for (const y of [6.29, 20.31]) b.box(0, y, 0.043, w + 0.52, 0.53, 0.812, '#aaa99f', 'metal')
      b.box(0, 20.38, -1.5, w, 0.43, 3.4, '#a19f91', 'stone')
      for (let i = -w / 2 + 2; i < w / 2; i += 5) tree(b, i, 20.49, -1.4, 2.47 + rand(), false)
    })
}
