import { counterSeats } from './Seating'
import { pi, random, type Draw } from './kit'
const black = '#312f2a'
function tray(b: Draw, x: number, z: number, h: number) {
  b.at(x, 0.019, z, 0, () => {
    b.shade(0, 0, 0, 1.282, 1.137)
    b.shape('polishedPost', [0, h, 0], [0.591, 0.047, 0.591], '#f8ddd2', 'matte', [0, 0, 0], true)
    b.shape('ring', [0, h + 0.031, 0], [0.63, 0.63, 0.112], '#e9cfc1', 'matte', [pi / 2, 0, 0])
    for (let j = 0; j < 3; j++)
      b.at(0, 0, 0, (j * pi * 2) / 3, () => b.beam([0, 0.01, 0.233], [0, h, 0.124], 0.023, '#c89560', 'wood'))
  })
}
export function indoorPlant(b: Draw, x: number, z: number, h: number) {
  const r = random(Math.abs(Math.round(x * 283 + z * 431)))
  const pot = h * 0.212
  b.shade(x, 0.005, z, h * 0.89, h * 0.87)
  b.cyl(x, pot * 0.48, z, pot * 0.61, pot, '#a3a29b', 'stone', true)
  b.cyl(x, pot, z, pot * 0.598, 0.019, '#443c32')
  for (let j = 0; j < 18; j++) {
    b.at(x, 0, z, j * 2.4, () => {
      const y = pot + h * (0.04 + r() * 0.39),
        d = h * (0.04 + 0.103 * r()),
        tilt = 0.12 + r() * 0.94
      const l = h * (0.29 + 0.194 * r())
      b.beam([0, pot * 0.98, 0], [0, y, d], 0.009, '#43682c', 'matte')
      b.shape(
        'blade',
        [0, y + l * 0.44 * Math.cos(tilt), d + l * 0.42 * Math.sin(tilt)],
        [l * 0.382, l, l * 0.34],
        ['#517530', '#466428', '#729547', '#265128'][j % 4],
        'botanical',
        [tilt, 0, 0.145],
      )
    })
  }
}
function canopy(b: Draw) {
  // Exposed painted slab, insulated drops, return grilles and round sound absorbers.
  b.box(20, 3.744, 15, 10.08, 0.18, 10.02, '#b3b1a3', 'stone')
  b.box(15, 3.203, 15, 0.123, 0.926, 10.04, '#d5d2c8')
  b.box(20, 3.203, 10, 10, 0.94, 0.141, '#d5d2c8')
  for (const s of [-1, 1]) {
    const x = 20 + s * 2.35
    b.beam([x, 3.41, 10], [x, 3.41, 19.81], 0.18, '#e9e6db', 'matte')
    b.beam([x + 0.78, 3.49, 10], [x + 0.78, 3.49, 19.8], 0.033, '#912f26', 'matte')
    for (let j = 0; j < 20; j++) b.cyl(x + 0.79, 3.574, 10.2 + j * 0.49, 0.008, 0.171, '#878a85', 'metal')
    for (const z of [12.51, 17.61]) {
      b.cyl(x + 0.78, 3.205, z, 0.021, 0.57, '#982d21')
      b.cyl(x + 0.78, 2.913, z, 0.051, 0.039, '#8f4336', 'metal')
      b.box(x, 3.16, z, 0.876, 0.398, 0.896, '#d4d1c4')
      b.box(x, 2.952, z, 0.815, 0.024, 0.812, black)
      for (let j = 0; j < 4; j++)
        b.box(x, 2.94 - j * 0.024, z, 0.793 - 0.135 * j, 0.02, 0.793 - 0.135 * j, '#dedbd1')
      b.box(x + 0.91, 2.82, z, 0.398, 0.048, 1.39, '#8b9293', 'steel')
      b.box(x + 0.91, 2.787, z, 0.36, 0.023, 1.34, 'white', 'lit#fffef5')
      for (const k of [-1, 1]) b.cyl(x + 0.91, 3.249, z + 0.593 * k, 0.008, 0.82, '#949391')
    }
  }
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 3; j++) {
      const x = 16 + i * 2.374,
        z = 11.3 + j * 3.15,
        h = 2.69 + 0.09 * Math.cos(13 * x - z)
      const radius = (i + j) % 3 === 0 ? 0.54 : 0.83
      b.shape(
        'polishedPost',
        [x, h, z],
        [radius * 2, 0.096, radius * 2],
        (i + j) % 3 === 0 ? '#6bc9cc' : '#e3e1d9',
        'fabric',
      )
      for (const s of [-1, 1]) b.cyl(x + 0.32 * s, (3.71 + h) * 0.5, z, 0.006, 3.71 - h, '#8a9092')
      b.cyl(x + 0.84, h + 0.152, z + 1.057, 0.109, 0.228, '#e9e6df', 'metal')
      b.cyl(x + 0.84, h + 0.033, z + 1.057, 0.08, 0.016, 'white', 'lit#ffedc9')
    }
  for (let j = 0; j < 5; j++) {
    for (const s of [0, 1])
      b.at(s ? 24.96 : 16 + j * 2, 0, s ? 11 + j * 2 : 19.96, s ? -pi / 2 : 0, () => {
        b.box(0, 3.17, 0, 2.012, 0.873, 0.046, '#b7d8e1', 'glass')
        b.box(0.98, 3.196, 0, 0.072, 0.935, 0.135, black, 'metal')
        b.box(0, 3.53, 0, 2, 0.26, 0.2, black, 'metal')
      })
  }
}
export function windowLounge(b: Draw, cut: boolean) {
  if (!cut) canopy(b)
  const red = '#ff5b37'
  b.at(20.98, 0, 15.82, -pi * 0.75, () => {
    b.shape('polishedPost', [0, 0.011, 0], [4.482, 0.022, 4.482], '#a3a427', 'fabric')
    b.at(-1.093, 0, 1.273, -0.816, () => {
      b.shade(0, 0.021, 0, 3.88, 1.935)
      b.shape('arcSeat', [0, 0.284, 0], [1, 1, 1], red, 'fabric', [0, 0, 0], true)
      b.shape('arcBack', [0, 0.472, 0], [1, 1, 1], '#e9442d', 'fabric')
      for (const x of [-0.862, 0.862]) b.cyl(x, 0.126, -0.251, 0.047, 0.247, '#382a22', 'metal', true)
      for (const i of [-1, 1]) b.cyl(i * 0.906, 0.088, -0.163, 0.048, 0.176, black)
    })
    for (const [x, z, a, c] of [
      [1.636, -0.39, -0.87, '#ffa724'],
      [0.14, -1.561, 0.69, '#a7a79d'],
    ] as const) {
      b.shade(x, 0.023, z, 1.798, 1.845)
      b.shape('beanbag', [x, 0.022, z], [1.04, 1.03, 1.087], c, 'fabric', [0, a, 0], true)
    }
    b.at(-1.26, 0.023, -0.96, 0.56, () => {
      b.shade(0, 0, 0, 1.672, 1.582)
      for (const x of [-0.293, 0.293])
        for (const z of [-0.26, 0.26]) b.beam([x, 0.016, z], [x * 0.76, 0.364, z * 0.79], 0.018, black)
      b.shape('cushion', [0, 0.394, 0], [0.812, 0.234, 0.779], '#e9dfcb', 'fabric', [0, 0, 0], true)
      b.shape('cushion', [0, 0.693, -0.296], [0.792, 0.694, 0.269], '#e4dac9', 'fabric', [-0.17, 0, 0])
    })
    b.shade(1.095, 0.022, 1.311, 1.14, 1.22)
    for (const dx of [-0.208, 0.208])
      for (const dz of [-0.208, 0.208]) b.cyl(1.095 + dx, 0.073, 1.311 + dz, 0.022, 0.133, black)
    b.shape('cushion', [1.095, 0.251, 1.311], [0.655, 0.347, 0.642], red, 'fabric', [0, 0.21, 0], true)
    tray(b, -0.677, -0.184, 0.478)
    tray(b, 0.27, 0.213, 0.363)
  })
  b.at(24.15, 0, 19.165, -0.75 * pi, () => {
    b.wall(0, 1.813, 0, 1.417, 3.626, 0.846, '#e2dccd')
    b.box(0, 0.077, 0.428, 1.427, 0.154, 0.037, '#635b52', 'metal')
    b.shape('bevel', [0, 1.721, 0.518], [1.55, 0.895, 0.095], '#141415', 'shiny')
    b.shape('plane', [0, 1.721, 0.569], [1.51, 0.856, 1], 'white', 'welcome')
    for (let j = 0; j < 14; j++) {
      const x = (i: number) => 0.287 + 0.047 * Math.sin(i * 0.85)
      b.beam(
        [x(j), 1.31 - j * 0.046, 0.479],
        [x(j + 1), 1.31 - (j + 1) * 0.046, 0.479],
        0.006,
        black,
        'matte',
      )
    }
  })
  indoorPlant(b, 22.25, 19.13, 1.56)
  b.at(24.216, 0, 14.521, -pi / 2, () => {
    b.wall(0, 1.046, 0, 6.225, 0.096, 0.626, '#c69f74', 'wood')
    for (const s of [-1, 1]) b.box(s * 3.041, 0.524, 0, 0.128, 1.051, 0.626, '#c69f74', 'wood')
    for (let i = -3; i <= 3; i++) {
      const x = i * 0.859,
        c = i % 2 ? '#ecad40' : '#50595b'
      if (counterSeats.includes(i)) {
        b.box(x, 1.103, 0.08, 0.39, 0.017, 0.268, '#9b9f9d', 'metal')
        b.box(x, 1.114, 0.11, 0.337, 0.006, 0.132, '#27303b')
        b.shape('bevel', [x, 1.236, -0.083], [0.39, 0.256, 0.014], '#282627', 'matte', [-0.16, 0, 0])
        b.shape(
          'plane',
          [x, 1.237, -0.074],
          [0.368, 0.228, 1],
          'white',
          i === 1 ? 'design' : 'code',
          [-0.16, 0, 0],
        )
        b.cyl(x - 0.307, 1.156, 0.057, 0.043, 0.123, '#eeebdf')
        b.cyl(x - 0.307, 1.22, 0.057, 0.04, 0.005, '#4b2b19')
        b.shape('ring', [x - 0.354, 1.156, 0.057], [0.044, 0.069, 0.082], '#eeebdf')
        b.shade(x, 0, 0.55, 1.354, 1.42)
      }
      b.shade(x, 0, 0.673, 0.9, 1)
      b.shape('cushion', [x, 0.758, 0.711], [0.425, 0.103, 0.431], c, 'fabric', [0, 0, 0], true)
      b.soft(x, 0.94, 0.899, 0.439, 0.348, 0.102, c, 'fabric', 0.112)
      for (const sx of [-1, 1])
        for (const sz of [-1, 1])
          b.beam(
            [x + 0.224 * sx, 0, 0.711 + 0.225 * sz],
            [x + sx * 0.146, 0.709, 0.711 + 0.143 * sz],
            0.015,
            '#b5925f',
          )
      b.beam([x - 0.198, 0.288, 0.525], [x + 0.198, 0.288, 0.525], 0.017, '#c7a267')
    }
  })
}
