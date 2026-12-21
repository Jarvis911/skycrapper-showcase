import { chairOffset } from './Seating'
import { Draw, pi, random, type V } from './kit'
const black = '#242c32',
  steel = '#bbc2c2',
  tan = '#bd8960',
  cloth = '#67888b'
export function tree(
  b: Draw,
  x: number,
  y: number,
  z: number,
  h: number,
  solid = true,
  palm = false,
  width?: number,
) {
  const r = random(Math.abs(Math.round(x * 711 + z * 943 + h * 142)))
  b.at(x, y, z, 0, () => {
    if (palm || solid) b.cyl(0, h * 0.28, 0, 0.024 * h, h * 0.56, '#64503a', 'matte', solid)
    if (h > 1) b.shade(0, 0.005, 0, h * 1.2, h * 0.89)
    if (palm) {
      for (let j = 0; j < 19; j++) {
        const tilt = -0.2 + j * 0.076 + r() * 0.16
        const length = h * (0.35 + r() * 0.19)
        b.at(0, h * 0.56, 0, 2.4 * j, () => {
          b.shape(
            'blade',
            [0, Math.sin(tilt) * length * 0.5, Math.cos(tilt) * length * 0.5],
            [0.34 * length, length, length],
            j % 3 ? '#d5e9b9' : '#ffedb0',
            'frond',
            [pi / 2 - tilt, 0, 0],
          )
        })
      }
      return
    }

    const colors = ['#dbefc0', '#ffe2a9', '#bed4b2', '#e4f9c1', '#b2d7c1']
    const hue = colors[Math.floor(r() * colors.length)]
    b.shape('plane', [0, 0, 0], [width ? width * 1.22 : h * (0.92 + r() * 0.34), h * 1.14, 1], hue, 'grove')
    if (solid) {
      // Genuine branching and overlapping layers on the walkable frontage.
      for (let j = 0; j < 4; j++) {
        const a = j * 2.4,
          dx = Math.cos(a) * h * 0.18,
          dz = Math.sin(a) * h * 0.18
        b.beam([0, 0.32 * h, 0], [dx, 0.59 * h, dz], h * 0.011, '#685140', 'matte')
        b.shape('plane', [dx, 0.66 * h, dz], [0.46 * h, 0.41 * h, 1], hue, 'canopy', [0.3, a, 0])
      }
    }
  })
}
export function planter(b: Draw, x: number, y: number, z: number, w: number, d: number) {
  b.wall(x, y + 0.32, z, w, 0.64, d, '#bdb7a9', 'stone')
  b.box(x, y + 0.65, z, w - 0.2, 0.07, d - 0.2, '#4c3928')
  const r = random(133)
  for (let i = 0; i < w * 6; i++)
    b.shape(
      'plane',
      [x + (r() - 0.5) * (w - 0.5), y + 0.82, z + (r() - 0.5) * (d - 0.35)],
      [0.9, 0.74 + r() * 0.68, 1],
      i % 2 ? '#eef3bb' : '#daddc2',
      'canopy',
      [r() * 0.7, r() * pi, r() * 0.3],
    )
}
export function chair(b: Draw, x: number, z: number, a = 0, leather = false) {
  b.at(x, 0, z, a, () => {
    for (let j = 0; j < 5; j++)
      b.at(0, 0, 0, j * pi * 0.4, () => {
        b.beam([0, 0.18, 0], [0, 0.09, 0.31], 0.024, black)
        b.orb(0, 0.052, 0.31, 0.082, 0.105, 0.1, black)
      })
    b.shade(0, 0, 0, 1.32, 1.2)
    b.shade(0, 0.005, 0, 0.82, 0.79)
    b.cyl(0, 0.216, 0, 0.066, 0.118, black)
    b.cyl(0, 0.29, 0, 0.045, 0.33, steel, 'metal')
    b.shape('bevel', [0, 0.435, 0], [0.49, 0.073, 0.45], black, 'matte', [0, 0, 0], true)
    b.soft(0, 0.489, 0.018, 0.538, 0.105, 0.505, leather ? tan : '#536063', leather ? 'shiny' : 'fabric')
    if (leather) {
      b.soft(0, 0.81, -0.24, 0.516, 0.667, 0.123, tan, 'shiny', -0.115)
      for (let k = 0; k < 6; k++)
        b.soft(0, 0.593 + 0.091 * k, -0.16 - k * 0.011, 0.46, 0.088, 0.055, '#b68159', 'shiny', -0.11)
    } else {
      b.shape('bevel', [0, 0.836, -0.254], [0.48, 0.545, 0.023], '#676e70', 'mesh', [-0.13, 0, 0])
      for (const k of [-1, 1]) {
        b.beam([k * 0.21, 0.541, -0.21], [k * 0.245, 0.837, -0.252], 0.017, black)
        b.beam([k * 0.245, 0.837, -0.252], [k * 0.195, 1.113, -0.293], 0.017, black)
        b.beam([0, 0.58, -0.312], [k * 0.225, 0.86, -0.289], 0.016, black)
      }
      b.beam([-0.193, 1.11, -0.293], [0.193, 1.11, -0.293], 0.018, black)
      b.soft(0, 0.667, -0.21, 0.397, 0.095, 0.097, '#303937')
      b.beam([0, 0.398, -0.2], [0, 0.83, -0.33], 0.033, black)
      b.beam([0, 1.06, -0.31], [0, 1.2, -0.314], 0.027, black)
      b.soft(0, 1.205, -0.283, 0.356, 0.15, 0.103, '#424747', 'fabric', -0.21)
    }
    for (const s of [-1, 1]) {
      b.beam([s * 0.2, 0.45, -0.16], [s * 0.29, 0.68, -0.07], 0.025, steel)
      b.orb(s * 0.286, 0.7, 0, 0.088, 0.055, 0.35, black)
    }
  })
}
export function station(b: Draw, x: number, z: number, a = 0, reception = false, occupied = false) {
  b.at(x, 0, z, a, () => {
    if (!reception) {
      b.shade(0, 0, 0, 2.9, 1.68)
      b.wall(0, 0.74, 0, 1.72, 0.06, 0.85, '#ffefdb', 'wood')
      for (const s of [-1, 1]) b.box(0.79 * s, 0.35, 0, 0.07, 0.7, 0.064, '#525d5f', 'metal')
      for (const side of [-1, 1]) {
        for (const j of [-1, 1]) {
          b.box(side * 0.79, 0.36, j * 0.317, 0.06, 0.72, 0.06, '#4e595a', 'metal')
          b.shade(side * 0.79, 0.001, j * 0.317, 0.31, 0.28)
        }
        b.box(side * 0.79, 0.054, 0, 0.064, 0.056, 0.685, '#4e595a', 'metal')
      }
      b.soft(0, 0.94, -0.39, 1.69, 0.42, 0.042, Math.abs(x) < 6 ? '#729992' : '#827866')
      b.box(0, 0.711, 0.419, 1.709, 0.024, 0.027, '#976948', 'wood')
      for (const q of [-1, 1]) b.box(q * 0.796, 0.69, 0, 0.089, 0.032, 0.732, '#292b2b', 'metal')
      b.box(0, 0.61, -0.23, 1.29, 0.07, 0.13, black)
      b.cyl(0.55, 0.776, -0.22, 0.045, 0.012, black)
      b.cyl(-0.73, 0.79, 0.13, 0.073, 0.03, black)
      b.beam([-0.73, 0.8, 0.13], [-0.73, 1.3, 0.04], 0.015, black)
      b.beam([-0.73, 1.3, 0.04], [-0.46, 1.28, 0.15], 0.014, black)
      b.box(0.28, 0.514, -0.21, 0.67, 0.054, 0.14, black)
      b.cyl(-0.46, 1.218, 0.15, 0.063, 0.012, 'white', 'lit#ffeda8')
      b.shape('cone', [-0.46, 1.27, 0.15], [0.145, 0.1, 0.145], black)
    }
    b.cyl(0, 0.778, -0.23, 0.075, 0.022, black)
    b.cyl(0, 0.94, -0.23, 0.023, 0.4, steel, 'metal')
    for (const s of [-1, 1]) {
      b.beam([0, 1, -0.23], [0.314 * s, 1.09, -0.16], 0.025, black)
      b.at(
        0.312 * s,
        1.113 + 0.018 * Math.cos(x * 2),
        -0.11,
        -s * (0.13 + 0.065 * Math.sin(x * 2 + z)),
        () => {
          b.box(0, 0, 0, 0.597, 0.351, 0.04, black)
          const mode = Math.abs(Math.round(x * 13 + z * 7 + s * 3)) % 10
          b.shape(
            'plane',
            [0, 0, 0.022],
            [0.572, 0.33, 1],
            'white',
            mode < 2 && !occupied
              ? 'standby'
              : s > 0
                ? mode < 5
                  ? 'monitor'
                  : mode < 8
                    ? 'design'
                    : 'code'
                : mode < 6
                  ? 'code'
                  : 'document',
          )
          b.box(0.242, -0.17, 0.022, 0.012, 0.002, 0.003, 'white', 'lit#75da91')
        },
      )
    }
    if (!reception && Math.abs(Math.round(x * 329 + z * 39)) % 3) {
      b.box(
        0.079,
        0.773,
        0.203,
        0.718,
        0.004,
        0.327,
        Math.round(Math.abs(x) * 11) % 2 ? '#374849' : '#937659',
      )
    }
    b.shape('bevel', [0, 0.786, 0.206], [0.43, 0.022, 0.144], black)
    for (let j = 0; j < 5; j++)
      for (let i = 0; i < 15; i++)
        b.box((i - 7) * 0.026, 0.803, 0.15 + j * 0.027, 0.022, 0.011, 0.017, '#7f878b')
    b.orb(0.35, 0.8, 0.22, 0.066, 0.052, 0.11, black)
    const r = random(Math.abs(Math.floor(x * 937 + z * 273)))
    if (!reception) {
      // Hanging service loop under the worktop and patch leads at each arm.
      const sag = 0.09 + r() * 0.188
      for (let j = 0; j < 8; j++) {
        const cable = (i: number): [number, number, number] => [
          0.023 + 0.069 * i,
          0.69 - sag * Math.sin((i * pi) / 8),
          -0.21 + 0.029 * Math.cos(i * 0.7),
        ]
        b.beam(cable(j), cable(j + 1), 0.006, '#19191b', 'matte')
      }
      for (const s of [-1, 1]) {
        b.beam([s * 0.312, 1.02, -0.154], [s * 0.134, 0.923, -0.193], 0.004, '#282727', 'matte')
        b.beam([s * 0.134, 0.923, -0.193], [s * 0.018, 0.91, -0.228], 0.004, '#282727', 'matte')
      }
      if (r() < 0.27) {
        b.at(-0.433, 0, 0.192, r() * 0.29, () => {
          b.box(0, 0.779, 0, 0.291, 0.017, 0.207, '#bdc3c2', 'metal')
          b.box(0, 0.79, 0, 0.286, 0.006, 0.203, '#9ba3a6', 'metal')
          b.box(0, 0.796, 0, 0.032, 0.004, 0.032, '#494949')
        })
      } else if (r() < 0.46)
        b.at(-0.45, 0, 0.153, r() * 0.41 - 0.196, () => {
          b.box(0, 0.776, 0, 0.216, 0.007, 0.272, '#faf7ec')
          b.box(-0.032, 0.78, -0.088, 0.118, 0.001, 0.013, '#365263')
          for (let j = 0; j < 11; j++)
            b.box(0, 0.78, -0.052 + j * 0.014, 0.111 + 0.065 * r(), 0.001, 0.003, '#74797b')
          b.box(0.081, 0.784, 0.065, 0.064, 0.003, 0.062, '#ffdb8a', 'matte', false, 0.13)
        })
      b.shade(0, 0.767, 0.21, 0.73, 0.32)
      b.shade(-0.7, 0.767, 0.13, 0.22, 0.22)
      if (r() < 0.52) {
        b.cyl(0.569, 0.838, 0.204, 0.051, 0.127, r() > 0.5 ? '#faf3e3' : '#235354', 'shiny')
        b.cyl(0.569, 0.903, 0.204, 0.045, 0.003, '#341d11', 'shiny')
        b.shape('ring', [0.624, 0.84, 0.204], [0.058, 0.085, 0.1], '#ede7da')
        b.shade(0.57, 0.771, 0.204, 0.22, 0.18)
      } else {
        b.box(0.62, 0.781, 0.19, 0.239, 0.018, 0.3, '#d4c59e', 'matte', false, -0.15)
        b.box(0.62, 0.793, 0.19, 0.234, 0.006, 0.3, '#40534b', 'matte', false, -0.15)
        b.beam([0.56, 0.804, 0.22], [0.643, 0.804, 0.095], 0.006, '#dbb889')
      }
      if (r() < 0.34) {
        b.cyl(0.744, 0.843, -0.16, 0.079, 0.146, '#d2d5cc', 'stone')
        tree(b, 0.744, 0.91, -0.16, 0.247, false, true)
      }
      if (r() < 0.38) b.box(-0.45, 0.809, 0.197, 0.08, 0.016, 0.159, '#28292a', 'shiny', false, 0.21)
    }
    if (occupied) chair(b, 0, chairOffset, pi)
    else chair(b, r() * 0.12 - 0.06, 0.793 + r() * 0.309, pi + (r() - 0.5) * 0.71)
  })
}
export function stool(b: Draw, x: number, z: number) {
  b.shade(x, 0.001, z, 0.97, 0.79)
  b.cyl(x, 0.03, z, 0.22, 0.05, black)
  b.cyl(x, 0.39, z, 0.035, 0.74, steel, 'metal')
  b.cyl(x, 0.735, z, 0.23, 0.049, '#ac8858', 'metal', true)
  b.orb(x, 0.776, z, 0.492, 0.138, 0.492, '#3b5a53', 'fabric')
  b.shape('ring', [x, 0.34, z], [0.38, 0.38, 0.31], steel, 'metal', [pi / 2, 0, 0])
}
export function sofa(b: Draw, x: number, z: number, a = 0, n = 3, col = tan) {
  b.at(x, 0, z, a, () => {
    b.shade(0, 0, 0, n * 1.36 + 0.82, 1.68)
    for (const side of [-1, 1])
      for (const end of [-1, 1])
        b.cyl(side * (n * 0.39 - 0.03), 0.094, end * 0.32, 0.036, 0.188, '#955e34', 'metal')
    b.wall(0, 0.26, 0, n * 0.78 + 0.26, 0.37, 0.88, black)
    for (let j = 0; j < n; j++) {
      const t = (j - (n - 1) / 2) * 0.78
      b.soft(t, 0.43, 0.06, 0.765, 0.18, 0.75, col, 'shiny')
      b.shape('cushion', [t, 0.7, -0.35], [0.767, 0.61, 0.21], col, 'shiny', [-0.18, 0, 0])
    }
    if (n > 1)
      for (const s of [-1, 1])
        b.shape(
          'cushion',
          [s * 0.837, 0.737, -0.114],
          [0.44, 0.48, 0.19],
          s === 1 ? '#3c5a56' : '#f1dfba',
          'fabric',
          [-0.24, 0.13, s * 0.29],
        )
    for (const s of [-1, 1]) b.soft(s * (n * 0.39 + 0.05), 0.49, 0, 0.18, 0.45, 0.92, col)
  })
}
export function lounge(b: Draw, x: number, z: number) {
  b.shade(x, 0, z, 2.4, 2.25)
  b.box(x + 0.366, 0.514, z, 0.34, 0.04, 0.234, '#464b45', 'matte', false, 0.29)
  b.box(x + 0.348, 0.556, z, 0.315, 0.04, 0.22, '#e6dac6', 'matte', false, 0.42)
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
    b.shape('bevel', [0, 0.45, 0.06], [0.69, 0.17, 0.48], steel, 'steel')
    b.box(0, 0.462, 0.301, 0.632, 0.118, 0.01, '#23302e', 'shiny')
    b.box(0, 0.109, 0.11, 0.639, 0.008, 0.374, '#484d4b')
    for (let j = -11; j <= 11; j++) b.box(j * 0.026, 0.117, 0.112, 0.007, 0.007, 0.36, steel, 'metal')
    for (const i of [-1, 1]) {
      b.cyl(i * 0.15, 0.33, 0.16, 0.05, 0.09, black)
      b.cyl(i * 0.15, 0.179, 0.16, 0.064, 0.118, 'white', 'shiny')
      b.shape('ring', [i * 0.214, 0.178, 0.16], [0.068, 0.074, 0.113], 'white', 'shiny')
      b.cyl(i * 0.15, 0.239, 0.16, 0.059, 0.004, '#51341c')
      b.beam([i * 0.15, 0.336, 0.16], [i * 0.24, 0.364, 0.345], 0.017, '#292527')
      b.cyl(i * 0.15, 0.536, 0.08, 0.132, 0.027, black)
      b.cyl(i * 0.15, 0.756, 0, 0.131, 0.023, black)
      b.cyl(i * 0.15, 0.64, 0, 0.133, 0.21, '#8d98a5', 'glass')
      for (let j = 0; j < 3; j++)
        b.box(i * (0.046 + 0.038 * j), 0.466, 0.309, 0.021, 0.029, 0.011, '#b6af9b', 'metal')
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
