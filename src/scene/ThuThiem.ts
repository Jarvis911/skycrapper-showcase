import { type Draw, pi, random } from './kit'
import { tree } from './FurnitureLibrary'
import { lamp } from './BaSonBridge'

const cream = '#d1c5b4',
  champagne = '#bca282',
  rail = '#34434e',
  frame = '#514b4a'
export function riverfront(b: Draw, night: boolean) {
  const r = random(527)
  const facade = (i: number) => 'skyline' + (night ? 'night' : '') + i
  const strip = night ? 'lit#ffcf87' : 'metal'
  // Continuous retail floors and a projecting pool terrace. The residential
  // cores above sit on pilotis set back from the edge of each deck.
  function deck(w: number, d: number, h: number, levels: number, col: string) {
    b.wall(0, h * 0.5, 0, w - 1, h, d - 1, '#e2dfdc', facade(2))
    b.shade(0, 0.022, 0, w * 1.48, d * 1.64)
    for (let j = 1; j <= levels; j++) {
      const y = (j * h) / levels
      b.box(0, y, 0, w, 0.45, d, col)
      b.box(0, y - 0.33, 0, w - 0.16, 0.18, d - 0.16, '#393a3c')
      if (night) b.box(0, y - 0.34, 0, w - 0.13, 0.083, d - 0.1, col, strip)
    }
    for (const s of [-1, 1]) {
      for (let x = -w / 2 + 4; x < w / 2 - 2; x += 8) {
        b.box(x, 3.33, s * (d * 0.5 + 0.42), 7.36, 0.17, 1.92, '#4d4846')
        b.box(x, 3.21, s * (d * 0.5 + 1.33), 7.19, 0.088, 0.11, cream, strip)
        if (night && r() > 0.28)
          b.box(
            x,
            1.66,
            s * (d * 0.5 - 0.45),
            3.38,
            2.98,
            0.05,
            '#d0bca7',
            'shopWindow' + Math.floor(r() * 4),
          )
      }
      for (let i = 1; i < w / 4; i++) b.box(i * 4 - w / 2, h * 0.5, s * (d / 2 - 0.4), 0.27, h, 0.67, col)
      for (let i = 1; i < d / 4; i++) b.box(s * (w / 2 - 0.4), h * 0.5, i * 4 - d / 2, 0.67, h, 0.27, col)
      for (let x = -w / 2 + 3; x < w / 2; x += 7)
        tree(b, x, h + 0.28, s * (d / 2 - 2.1), 2.1 + r() * 2.7, false)
    }
    b.box(0, h + 0.28, 0, w - 0.48, 0.12, d - 0.48, '#9d9886')
  }
  function roof(w: number, d: number, y: number) {
    const edge = '#b8aea0'
    b.box(0, y, 0, w, 0.22, d, '#898c8b')
    for (const side of [-1, 1]) {
      b.box(side * (w * 0.5 - 0.17), y + 0.45, 0, 0.34, 1.13, d, edge)
      b.box(0, y + 0.45, side * (d * 0.5 - 0.17), w, 1.13, 0.34, edge)
      for (let k = -3; k <= 3; k++) {
        b.box(k * 2.54, y + 1.07, side * 4.2, 2.32, 1.78, 2.65, '#9fa5a7')
        b.cyl(k * 2.54, y + 1.98, side * 4.2, 0.92, 0.14, '#3d4648')
      }
      b.box(side * (w * 0.5 - 5), y + 1.59, 0, 6.38, 3.14, 8.2, '#a09990')
      b.box(side * (w * 0.5 - 5), y + 3.21, 0, 6.7, 0.18, 8.42, '#cbc7bf')
      for (let j = -3; j <= 3; j++)
        b.box(
          side * (w * 0.5 - 5),
          y + 1.58 + j * 0.22,
          4.15,
          4.95,
          0.13,
          0.16,
          '#5e6060',
          'matte',
          false,
          0,
        )
    }
    for (const s of [-1, 1])
      for (let i = 0; i < 5; i++)
        b.box(
          s * (w / 2 - 7) + i * 1.59 - 3,
          y + 0.51,
          d * 0.38,
          1.6,
          0.92,
          2.2,
          i % 2 ? '#6b7642' : '#4b6033',
          'leaf',
        )
  }
  // Two wings of The Opera, aligned to the two different street frontages.
  // The scalloped, swept vertical fins are most visible from Trần Bạch Đằng.
  function opera(w: number, mirror: number) {
    const base = 16.1,
      h = 72
    b.box(0, base + h / 2, 0, w - 1, h, 21.9, '#d5dbdf', facade(1))
    b.box(0, base + h + 0.17, 0, w + 0.6, 0.53, 23.66, cream)
    roof(w - 1, 22, base + h + 0.49)
    for (const s of [-1, 1]) {
      for (let k = 0; k < 21; k++) {
        const y = base + (k * h) / 21
        b.box(0, y, s * 11.62, w + 0.33, 0.28, 1.65, champagne)
        b.box(0, y + 0.66, s * 12.34, w - 0.25, 0.88, 0.13, rail, 'shiny')
        b.box(0, y + 1.18, s * 12.46, w, 0.072, 0.12, '#a7a39c')
        for (let i = -3; i <= 3; i++) {
          const x = ((i + 0.5) * (w - 1)) / 9
          if (r() < 0.21) {
            b.box(x, y + 0.43, s * 11.87, 2.34, 0.62, 0.59, '#887764')
            b.shape('plane', [x, y + 0.61, s * 11.91], [2.73, 1.33, 1], '#b8d289', 'grove')
          }
        }
      }
      for (let i = -4; i <= 4; i++) {
        const x = (i * (w - 1)) / 9
        b.box(x, base + h * 0.5, s * 11.64, 1, h, 1.77, frame)
        b.box(x + 0.04, base + h * 0.5, s * 12.59, 0.35, h, 0.24, champagne)
      }
      b.at(s * w * 0.5, 0, 0, (s * pi) / 2, () => {
        const flip = mirror * s
        b.box(-5.2 * flip, base + h / 2, 0, 11.2, h, 0.75, '#dfdfdc', facade(4))
        b.box(5.2 * flip, base + h / 2, 0, 10.6, h, 1.47, '#c5c2bc', facade(4))
        b.box(7.42 * flip, base + h / 2, 0.83, 2.68, h, 0.54, '#a79a86')
        for (let i = 0; i < 7; i++)
          b.box((6.23 + i * 0.4) * flip, base + h / 2, 1.18, 0.12, h, 0.27, champagne)
        for (let i = 0; i <= 21; i++) {
          const y = base + (i * h) / 21
          b.box(5.2 * flip, y, 0.96, 10.7, 0.155, 0.36, cream)
          if (i % 3 === 0) b.box(7.44 * flip, y, 1.33, 2.72, 0.085, 0.2, frame)
        }
        for (const side of [-1, 1]) b.box(side * 10.54, base + h * 0.5, 0.78, 0.48, h, 1.16, cream)
        for (let j = 0; j < 6; j++) {
          const u = (j * 0.85 - 2.12) * flip
          for (const [x1, y1, x2, y2] of [
            [0.8, 0, 2.69, 9],
            [2.69, 9, 3.55, 16],
            [3.55, 16, 3.42, 21],
            [3.42, 21, 2.35, 28],
            [2.35, 28, -1.91, 49],
            [-1.91, 49, -2.97, 56],
            [-2.97, 56, -3.13, 62],
            [-3.13, 62, -3.18, 72],
          ]) {
            const slope = (x2 - x1) * flip
            b.shape(
              'box',
              [u + flip * (x2 + x1) * 0.5, base + (y1 + y2) * 0.5, 1.28],
              [0.66, Math.hypot(slope, y2 - y1) + 0.149, 1.62],
              j % 2 ? '#afa08e' : '#c6b39e',
              'matte',
              [0, 0, -Math.atan2(slope, y2 - y1)],
            )
          }
        }
        for (let j = -10; j <= 10; j += 5) b.box(j, base + h / 2, 0.99, 0.16, h, 0.23, frame)
        for (let j = 0; j < 21; j++)
          b.box(-7.67 * flip, base + (j * h) / 21, 1.14, 6.4, 0.193, 0.66, champagne)
        b.box(10.86, 52, 1.23, 0.25, 72, 0.15, cream, strip)
      })
    }
  }
  b.at(109.5, 0, -84, 0, () => {
    deck(86, 44, 15.9, 4, champagne)
    opera(74, 1)
  })
  b.at(101, 0, -166, 0.145, () => {
    deck(84, 43, 15.9, 4, champagne)
    opera(75, -1)
  })
  b.at(104, 0, -125, 0.078, () => {
    b.wall(0, 6.71, 0, 80, 13.42, 42, '#f9eee8', facade(2))
    b.box(0, 13.47, 0, 80, 0.32, 42, champagne)
    for (let i = 0; i <= 4; i++) b.box(0, 3.31 * i + 0.22, 0, 81, 0.28, 42.3, champagne)
    for (let i = -4; i < 5; i++) b.box(-40.26, 6.75, i * 4.56, 0.79, 13.5, 0.31, cream)
    b.box(13, 13.71, 0, 10, 0.21, 35, '#2cabae', 'shiny')
    for (let j = -3; j < 4; j++)
      for (const x of [-30, -15, 27]) tree(b, x + r() * 3, 13.6, j * 5.12, 3 + r() * 5, false)
  })
  // The Crest Residence, above the long swimming pool facing the river.
  b.at(-12.5, 0, 118, -0.193, () => {
    deck(80, 34, 18.4, 5, cream)
    b.box(33, 18.77, -0.4, 8, 0.25, 29, '#4ca9b6', 'shiny')
    b.box(1, 18.79, -13.7, 68, 0.22, 3.9, '#4ca9b6', 'shiny')
    for (const x of [-29, -16, 0, 16, 27])
      for (const s of [-1, 1]) b.box(x, 20, s * 8, 1.12, 4, 1.12, cream)
    b.box(-1, 55, 0, 60, 67, 19.5, '#c6d8e6', facade(3))
    for (const s of [-1, 1]) {
      for (const x of [-29, -18, -6, 6, 18, 27]) b.box(x, 54.7, s * 10.55, 1.28, 68.3, 2.92, cream)
      for (const x of [-23, -12, 0, 12, 23]) {
        for (let j = 0; j < 20; j++) {
          const y = 21.62 + j * 3.35
          b.box(x, y, s * 10.83, 10.67, 0.3, 2.2, cream)
          b.box(x, y + 0.62, s * 11.9, 10.54, 0.94, 0.122, rail, 'shiny')
          b.box(x, y + 1.14, s * 11.93, 10.57, 0.072, 0.139, '#c7c2bd')
          if (x === -12 || x === 12) {
            // Flush glazed winter gardens alternate with open terraces.
            b.box(x, y + 1.73, s * 11.7, 7.31, 3.03, 0.43, j % 3 ? '#475c68' : '#596e79', 'shiny')
            for (const k of [-3.62, 0, 3.62]) b.box(x + k, y + 1.73, s * 12.01, 0.13, 3.34, 0.21, cream)
          } else if (r() < 0.32)
            b.shape('plane', [x + 2, y + 0.59, s * 11.17], [2.8, 1.49, 1], '#c1c79a', 'grove')
        }
      }
      b.box(s * 30 - 1, 54.85, 0, 1.21, 67.62, 21, cream)
      b.box(s * 30.34 - 1, 55, 0.5, 1.19, 67, 11, '#daecfb', facade(4))
      for (let i = -2; i <= 2; i++) b.box(i * 12, 55, s * 12, 0.29, 67, 0.23, '#b3aca4', 'metal')
    }
    b.box(-1, 88.83, 0, 62, 0.56, 24, cream)
    roof(60, 22, 89.16)
  })
  // Galleria. Three shorter residences, a courtyard block between the
  // long north and south blocks and russet projecting shop surrounds.
  function galleria(w: number, d: number, long: boolean) {
    const n = long ? 8 : 6
    deck(w + 9, d + 10, 13.42, 4, '#9c6d57')
    b.box(0, 28.75, 0, w - 2, 30.5, d - 2, '#bfc9c9', facade(0))
    roof(w + 1, d + 1, 45.03)
    for (const side of [-1, 1]) {
      for (let j = 0; j <= n; j++) {
        const x = (j / n - 0.5) * w
        b.box(x, 29, side * (d / 2), 0.68, 31.2, 2.51, j % 3 ? '#e0d3be' : '#955a42')
        if (j === n) continue
        if (j % 3 === 1)
          b.box(x + w / (2 * n), 29, side * (d / 2), w / n - 0.21, 31, 1.8, '#adb7b9', facade(0))
        else
          for (let k = 0; k < 9; k++) {
            const y = 14.32 + 3.31 * k
            b.box(x + w / (2 * n), y, side * (d / 2 + 0.52), w / n - 0.12, 0.29, 2.85, cream)
            b.box(x + w / (2 * n), y + 0.62, side * (d / 2 + 1.82), w / n - 0.26, 0.9, 0.14, rail, 'shiny')
          }
      }
      for (let k = -2; k <= 2; k++) b.box((side * w) / 2, 29, k * d * 0.22, 2.6, 31.71, 0.64, '#a96a4b')
      for (let k = 0; k < 10; k++) b.box((side * w) / 2, 14.32 + 3.31 * k, 0, 2.45, 0.32, d, cream)
    }
    b.box(0, 44.5, 0, w + 3, 0.57, d + 3, cream)
    b.box(0, 44.84, 0, w + 2.59, 0.23, d + 2.58, frame)
    b.box(w * 0.5 + 2.78, 13.81, 0, 3.18, 0.15, d + 2, '#3ba59c', 'shiny')
  }
  for (const [x, z, a, w, d] of [
    [104, 5, 0, 65, 26],
    [101, 72, -0.097, 46, 28],
    [92, 140, -0.195, 63, 26],
  ]) {
    b.at(x, 0, z, a, () => galleria(w, d, w > 60))
  }
  b.box(103, -0.022, 74, 91, 0.11, 187, '#aea496', 'stone')
  for (let i = 0; i < 2; i++)
    b.at(67 - i * 6, 0, 45 + i * 51, -0.113, () => deck(12, 36, 13.3, 4, '#aa7559'))
  for (let i = 0; i < 2; i++) {
    const z = 37 + i * 66
    for (let j = 0; j < 7; j++) {
      b.box(84 + j * 8, 0.35, z, 5.16, 0.68, 3.1, cream)
      tree(b, 84 + j * 8, 0.71, z, 3.7 + r() * 4, false)
      lamp(b, 84 + j * 8, z + 2.49)
    }
    b.box(106, 0.115, z - 3, 54, 0.11, 1.86, '#87aa9d', 'shiny')
  }
  for (let i = 0; i < 19; i++) {
    const a = i * 9
    tree(b, 149 - a * 0.091, 0.07, a - 7, 5 + r() * 3, false)
    b.box(149 - a * 0.091, 0.14, a - 7, 3.64, 0.28, 7.4, '#788655', 'leaf', false, -0.091)
  }
  // Stepped glazed exhibition halls south of the bridge.
  b.at(75, 0, -306, 0.4, () => {
    b.box(0, 6.3, 0, 73, 12.6, 46, '#667481', facade(0))
    for (let i = 0; i < 3; i++) {
      b.box((i - 1) * 25, 14 + i * 1.48, 0, 25.2, 5, 50 + i * 3, '#b9c0bf')
      for (let j = -5; j <= 5; j++)
        b.box((i - 1) * 25 + j * 2.21, 16.55 + i * 1.48, 0, 0.41, 0.27, 50 + i * 3, '#8b9594')
    }
  })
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
