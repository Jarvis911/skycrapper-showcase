import { Draw, pi, random, type V } from './kit'
const black = '#253039',
  steel = '#bbc2c2',
  tan = '#bd8960',
  cloth = '#67888b'
export function tree(b: Draw, x: number, y: number, z: number, h: number, solid = true, palm = false) {
  const r = random(Math.abs(Math.round(x * 711 + z * 943 + h * 142)))
  b.at(x, y, z, 0, () => {
    b.cyl(0, h * 0.28, 0, 0.024 * h, h * 0.56, '#64503a', 'matte', solid)
    for (let j = 0; j < (palm ? 12 : solid ? 11 : 5); j++) {
      const a = j * 2.4,
        l = (0.11 + r() * 0.23) * h,
        xx = Math.sin(a) * l,
        zz = Math.cos(a) * l,
        yy = h * (0.57 + r() * 0.35)
      if (solid && j % 2 === 0) b.beam([0, h * 0.34, 0], [xx, yy, zz], h * 0.011, '#665643', 'matte')
      const c = ['#496c36', '#779538', '#28563a', '#547a31', '#779c46'][j % 5]
      if (palm)
        b.shape(
          'leaf',
          [xx * 0.6, h * 0.62 + r() * 0.25 * h, zz * 0.6],
          [h * 0.175, h * 0.068, h * 0.58],
          c,
          'leaf',
          [0.46, a, 0],
        )
      else b.shape('leaf', [xx, yy, zz], [h * 0.53, h * 0.51, h * 0.51], c, 'leaf', [r(), r(), r()])
    }
  })
}
export function planter(b: Draw, x: number, y: number, z: number, w: number, d: number) {
  b.wall(x, y + 0.32, z, w, 0.64, d, '#bdb7a9', 'stone')
  b.box(x, y + 0.65, z, w - 0.2, 0.07, d - 0.2, '#4c3928')
  const r = random(133)
  for (let i = 0; i < w * 6; i++)
    b.shape(
      'leaf',
      [x + (r() - 0.5) * (w - 0.5), y + 0.82, z + (r() - 0.5) * (d - 0.35)],
      [0.7, 0.45 + r() * 0.62, 0.63],
      i % 2 ? '#5b8131' : '#345932',
      'leaf',
      [r(), r(), r()],
    )
}
export function chair(b: Draw, x: number, z: number, a = 0, leather = false) {
  b.at(x, 0, z, a, () => {
    for (let j = 0; j < 5; j++)
      b.at(0, 0, 0, j * pi * 0.4, () => {
        b.beam([0, 0.18, 0], [0, 0.09, 0.31], 0.024, black)
        b.orb(0, 0.052, 0.31, 0.082, 0.105, 0.1, black)
      })
    b.cyl(0, 0.29, 0, 0.045, 0.33, steel, 'metal')
    b.wall(0, 0.47, 0, 0.51, 0.105, 0.49, black)
    b.orb(0, 0.52, 0, 0.54, 0.09, 0.5, leather ? tan : cloth)
    b.shape('box', [0, 0.82, -0.246], [0.48, 0.58, 0.066], leather ? tan : black, 'matte', [-0.12, 0, 0])
    if (!leather)
      for (let j = 0; j < 8; j++)
        b.box(0, 0.64 + j * 0.061, -0.18 - j * 0.007, 0.42, 0.012, 0.01, '#5a686e')
    b.orb(0, 1.17, -0.27, 0.36, 0.19, 0.115, black)
    for (const s of [-1, 1]) {
      b.beam([s * 0.2, 0.45, -0.16], [s * 0.29, 0.68, -0.07], 0.025, steel)
      b.orb(s * 0.286, 0.7, 0, 0.088, 0.055, 0.35, black)
    }
  })
}
export function station(b: Draw, x: number, z: number, a = 0, reception = false) {
  b.at(x, 0, z, a, () => {
    if (!reception) {
      b.wall(0, 0.74, 0, 1.72, 0.06, 0.85, '#ffefdb', 'wood')
      for (const s of [-1, 1]) b.box(0.79 * s, 0.35, 0, 0.07, 0.7, 0.67, steel, 'metal')
      b.box(0, 0.94, -0.39, 1.69, 0.42, 0.045, cloth)
      b.box(0, 0.61, -0.23, 1.29, 0.07, 0.13, black)
      b.cyl(0.55, 0.776, -0.22, 0.045, 0.012, black)
      b.cyl(-0.73, 0.79, 0.13, 0.073, 0.03, black)
      b.beam([-0.73, 0.8, 0.13], [-0.73, 1.3, 0.04], 0.015, black)
      b.beam([-0.73, 1.3, 0.04], [-0.46, 1.28, 0.15], 0.014, black)
      b.shape('cone', [-0.46, 1.27, 0.15], [0.145, 0.1, 0.145], black)
    }
    b.cyl(0, 0.94, -0.23, 0.023, 0.4, steel, 'metal')
    for (const s of [-1, 1]) {
      b.beam([0, 1, -0.23], [0.314 * s, 1.09, -0.16], 0.025, black)
      b.at(0.312 * s, 1.106, -0.11, -s * 0.13, () => {
        b.box(0, 0, 0, 0.597, 0.351, 0.04, black)
        if (s === 1) b.shape('plane', [0, 0, 0.022], [0.572, 0.33, 1], 'white', 'monitor')
        else b.box(0, 0, 0.021, 0.572, 0.33, 0.004, '#b8cada')
        if (s !== 1)
          for (let j = 0; j < 6; j++)
            b.box(
              -0.08,
              0.1 - 0.032 * j,
              0.025,
              0.31 - (j % 3) * 0.06,
              0.01,
              0.003,
              s === 1 ? '#80b7c9' : '#697890',
            )
      })
    }
    b.box(0, 0.789, 0.206, 0.43, 0.03, 0.144, black)
    for (let j = 0; j < 5; j++)
      for (let i = 0; i < 15; i++)
        b.box((i - 7) * 0.026, 0.808, 0.15 + j * 0.027, 0.023, 0.009, 0.018, '#51585d')
    b.orb(0.35, 0.8, 0.22, 0.066, 0.052, 0.11, black)
    chair(b, 0, 0.78, pi)
  })
}
export function stool(b: Draw, x: number, z: number) {
  b.cyl(x, 0.03, z, 0.22, 0.05, black)
  b.cyl(x, 0.39, z, 0.035, 0.74, steel, 'metal')
  b.cyl(x, 0.76, z, 0.23, 0.09, tan, 'wood', true)
  b.shape('ring', [x, 0.34, z], [0.38, 0.38, 0.31], steel, 'metal', [pi / 2, 0, 0])
}
export function sofa(b: Draw, x: number, z: number, a = 0, n = 3, col = tan) {
  b.at(x, 0, z, a, () => {
    b.wall(0, 0.26, 0, n * 0.78 + 0.26, 0.37, 0.88, black)
    for (let j = 0; j < n; j++) {
      const t = (j - (n - 1) / 2) * 0.78
      b.box(t, 0.43, 0.06, 0.765, 0.18, 0.75, col)
      b.shape('box', [t, 0.7, -0.35], [0.767, 0.61, 0.21], col, 'matte', [-0.18, 0, 0])
    }
    for (const s of [-1, 1]) b.box(s * (n * 0.39 + 0.05), 0.49, 0, 0.18, 0.45, 0.92, col)
  })
}
export function lounge(b: Draw, x: number, z: number) {
  sofa(b, x, z - 1.6)
  sofa(b, x + 2, z, -pi / 2, 1, cloth)
  sofa(b, x - 2, z, pi / 2, 1, cloth)
  b.cyl(x, 0.21, z, 0.29, 0.42, '#a68f63', 'metal')
  b.cyl(x, 0.45, z, 0.79, 0.08, 'white', 'marble', true)
  b.cyl(x, 0.59, z, 0.11, 0.25, cloth)
  tree(b, x, 0.7, z, 0.39, false, true)
}
export function espresso(b: Draw, x: number, y: number, z: number) {
  b.at(x, y, z, 0, () => {
    b.box(0, 0.27, -0.14, 0.65, 0.51, 0.28, black)
    b.box(0, 0.055, 0.08, 0.67, 0.07, 0.47, steel, 'metal')
    b.box(0, 0.45, 0.06, 0.69, 0.17, 0.48, steel, 'metal')
    for (const i of [-1, 1]) {
      b.cyl(i * 0.15, 0.33, 0.16, 0.05, 0.09, black)
      b.cyl(i * 0.15, 0.16, 0.16, 0.064, 0.125, 'white')
      b.orb(i * 0.15, 0.46, 0.31, 0.08, 0.08, 0.03, 'white', 'lit#90ffa9')
      b.cyl(i * 0.15, 0.64, 0, 0.128, 0.21, '#513b26', 'shiny')
    }
  })
}
export function microwave(b: Draw, x: number, y: number, z: number) {
  b.box(x, y + 0.19, z, 0.65, 0.38, 0.47, steel, 'metal')
  b.box(x - 0.055, y + 0.19, z + 0.24, 0.49, 0.29, 0.025, black, 'shiny')
  for (const t of [0.13, 0.26]) b.orb(x + 0.25, y + t, z + 0.26, 0.082, 0.082, 0.033, black)
}
export function faucet(b: Draw, x: number, y: number, z: number) {
  let last: V = [x, y, z]
  for (let j = 0; j <= 7; j++) {
    const p: V = [x, y + 0.14 + 0.116 * Math.sin((j * pi) / 7), z + 0.106 * (1 - Math.cos((j * pi) / 7))]
    b.beam(last, p, 0.017, steel)
    last = p
  }
}
