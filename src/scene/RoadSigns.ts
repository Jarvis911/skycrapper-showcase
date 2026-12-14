import { type Draw, pi } from './kit'
import { bridgeLine } from './Alignment'

const ink = '#fcfcf5',
  steel = '#a6a8a6',
  blue = '#0871ab',
  red = '#b83028'
function panel(b: Draw, side: number, lane: number) {
  const x = -33.4,
    z = bridgeLine(x) + side * (2.06 + lane * 3.35)
  b.at(x, 7.13, z, (-side * pi) / 2, () => {
    function board(u: number, w: number, h: number) {
      b.box(u, 0, 0, w, h, 0.114, steel)
      b.box(u, 0, 0.075, w - 0.011, h - 0.013, 0.036, ink)
      b.box(u, 0, 0.103, w - 0.069, h - 0.076, 0.025, blue)
      for (const sign of [-1, 1]) {
        b.box(u, 0.286 * sign, -0.084, w - 0.034, 0.073, 0.092, '#6f766f')
        b.box(u + w * 0.345 * sign, 0, -0.112, 0.08, h + 0.094, 0.063, '#b2b9b4')
      }
    }
    // Only the arrow and lane pictograms can be resolved. Avoid supplying
    // unverified destination names where the lettering is sub-pixel.
    board(-0.428, 1.986, 1.01)
    b.box(-0.428, -0.04, 0.126, 0.116, 0.57, 0.032, ink)
    for (const s of [-1, 1])
      b.shape('box', [-0.428 + s * 0.103, 0.197, 0.129], [0.112, 0.36, 0.044], ink, 'matte', [
        0,
        0,
        s * 0.734,
      ])
    if (side === 1) {
      board(0.996, 0.807, 0.81)
      if (lane === 2) {
        for (const s of [-1, 1])
          b.shape('ring', [0.996 + s * 0.18, -0.111, 0.13], [0.194, 0.194, 0.331], ink, 'matte')
        b.box(0.996, 0.037, 0.125, 0.326, 0.104, 0.053, ink)
        b.shape('box', [1.127, 0.086, 0.121], [0.058, 0.312, 0.054], ink, 'matte', [0, 0, 0.354])
      } else {
        b.box(0.996, -0.035, 0.131, 0.526, 0.185, 0.034, ink)
        b.box(0.996, 0.108, 0.131, 0.353, 0.164, 0.042, ink)
        b.box(0.996, 0.102, 0.159, 0.287, 0.091, 0.019, blue)
        for (const s of [-1, 1]) b.box(0.996 + s * 0.174, -0.139, 0.13, 0.098, 0.102, 0.067, ink)
      }
    }
    b.box(-0.428, -0.77, 0.326, 1.374, 0.099, 0.183, '#46504f')
    for (let j = -1; j <= 1; j++) {
      b.box(-0.428 + j * 0.5, -0.73, 0.305, 0.39, 0.209, 0.18, '#586363')
      b.box(-0.428 + j * 0.5, -0.68, 0.415, 0.336, 0.109, 0.049, '#bcc7c1')
    }
  })
}

function discs(b: Draw, x: number, z: number, theta: number) {
  b.at(x, 0, z, theta, () => {
    b.cyl(0, 1.524, 0, 0.058, 3.048, steel)
    for (const s of [-1, 1]) {
      const h = 2.47 + s * 0.369
      b.shape('tube', [0, h, 0.114], [0.699, 0.064, 0.699], ink, 'matte', [pi / 2, 0, 0])
      b.shape('tube', [0, h, 0.152], [0.647, 0.048, 0.647], s === 1 ? red : blue, 'matte', [pi / 2, 0, 0])
      if (s === 1) b.box(0, h, 0.188, 0.469, 0.105, 0.046, ink)
      else {
        b.shape('box', [0, h, 0.187], [0.095, 0.434, 0.023], ink, 'matte', [0, 0, 0.878])
        b.box(0.136, h - 0.038, 0.188, 0.078, 0.224, 0.046, ink)
        b.box(0.071, h - 0.116, 0.188, 0.201, 0.078, 0.046, ink)
      }
    }
  })
}

function roadArrow(b: Draw, x: number, z: number, a: number, turn = 0) {
  b.at(x, 0.084, z, a, () => {
    b.box(0, 0, -0.18, 0.175, 0.017, 2.68, '#e7e4d9')
    function tip(u: number, v: number, dir: number) {
      b.at(u, 0, v, dir, () => {
        for (const s of [-1, 1])
          b.box(0.201 * s, 0, -0.354, 0.203, 0.02, 0.87, '#e7e4d9', 'matte', false, -s * 0.575)
      })
    }
    tip(0, 1.39, 0)
    if (turn) {
      b.box(0.42 * turn, 0, 0.41, 0.864, 0.015, 0.173, '#e7e4d9')
      tip(0.97 * turn, 0.41, (turn * pi) / 2)
    }
  })
}

export function gantry(b: Draw) {
  const x = -33.4,
    z = bridgeLine(x)
  for (const y of [6.96, 7.46]) b.beam([x, y, z - 13.8], [x, y, z + 13.8], 0.059, steel)
  for (const s of [-1, 0, 1]) {
    b.cyl(x, 3.73, z + 13.8 * s, 0.114, 7.46, steel)
    b.cyl(x, 0.47, z + 13.8 * s, 0.17, 0.94, '#747d80')
  }
  // Shallow arched lattice over both carriageways in the January 2024
  // photographs. One direction board aligned to each of the six lanes.
  for (let j = 0; j < 18; j++) {
    const u = z - 13.8 + ((j + 0.5) * 27.6) / 18
    b.box(x, 7.21, u, 0.068, 0.53, 0.071, steel)
    for (const s of [-1, 1])
      b.shape('box', [x, 7.124, u + s * 0.39], [0.071, 0.073, 0.861], steel, 'matte', [s * 0.469, 0, 0])
  }
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) panel(b, s, k)
  discs(b, x - 1.65, z, -pi / 2)
  discs(b, -55, -18.8, pi)
  for (const s of [-1, 1])
    for (let i = 0; i < 3; i++) {
      const x = s === 1 ? 20.8 : 82
      roadArrow(b, x, bridgeLine(x) + s * (2.06 + i * 3.35), (s * pi) / 2, i === 2 ? 1 : 0)
    }
  for (const [x, t] of [
    [-49, -1],
    [-52, 1],
    [-60.4, -1],
    [-63.67, 0],
  ])
    roadArrow(b, x, -9.73, pi - 0.067, t)
}

export function signalHeads(b: Draw, x: number, z: number, side: number) {
  b.at(x, 6.44, z, side < 0 ? 0 : pi, () => {
    b.box(0, 0, 0, 0.349, 1.013, 0.285, '#252d2b')
    b.box(0, 0.032, -0.121, 0.483, 1.16, 0.098, '#151b19')
    for (let i = 0; i < 3; i++) {
      const y = (1 - i) * 0.313
      b.shape('tube', [0, y, 0.175], [0.268, 0.067, 0.268], '#101411', 'matte', [pi / 2, 0, 0])
      b.shape('tube', [0, y, 0.21], [0.204, 0.054, 0.204], ['#751f17', '#534622', '#0c4537'][i], 'shiny', [
        pi / 2,
        0,
        0,
      ])
      b.box(0, y + 0.141, 0.231, 0.239, 0.044, 0.24, '#252b25')
    }
  })
}
