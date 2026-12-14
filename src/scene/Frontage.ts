import apron from './apron.json'
import { gantry, signalHeads } from './RoadSigns'
import { type Draw } from './kit'
import calibration from './photography.json'
import observation from './frontage.json'
import site from './mapped.json'
import { tree } from './FurnitureLibrary'

// See scripts/project-frontage.py. Pavement, planters and traffic furniture
// follow the January 2024 approach photograph. No generated scatter.
export function frontage(b: Draw) {
  const grey = '#b4b2a6'
  function strip(
    a: number[],
    d: number[],
    width: number,
    y: number,
    h: number,
    colour: string,
    material = 'pavers',
  ) {
    const [x, z] = a,
      [u, v] = d
    b.at((x + u) / 2, y, (z + v) / 2, Math.atan2(u - x, v - z), () => {
      b.box(0, 0, 0, width, h, Math.hypot(u - x, v - z) + 0.04, colour, material)
    })
  }
  // The street between the two office buildings and the main drop-off.
  b.box(2, 0.005, 29.35, 86, 0.006, 25.5, '#ccc2af', 'pavers')
  b.box(10, 0.073, -27.77, 85, 0.146, 6.65, '#cdc6bc', 'pavers')
  b.box(44, 0.02, -1.4, 6.6, 0.036, 57, grey, 'pavers')
  strip([-42.35, -19], [-43.54, 16.7], 7.15, 0.025, 0.05, '#d9ccba')
  strip([-41.7, 19], [-46.8, 80.5], 9.4, 0.019, 0.038, '#cdc1ad')
  strip([-47.7, 81], [-57.4, 129], 9.3, 0.02, 0.04, grey)
  // The R12 apron runs out to the curved corner in the oblique photograph.
  b.shape('cornerPavers', [0, 0, 0], [1, 0.15, 1], '#d2ccc0', 'pavers')
  for (let i = 1; i < apron.curb.length; i++) {
    strip(apron.curb[i - 1], apron.curb[i], 0.173, 0.103, 0.199, '#aaa598', 'stone')
  }
  const [left, right] = apron.steps,
    dx = right[0] - left[0],
    dz = right[1] - left[1]
  b.at((left[0] + right[0]) / 2, 0.149, (left[1] + right[1]) / 2, Math.atan2(-dz, dx), () => {
    const w = Math.hypot(dx, dz),
      rise = (apron.landing - 0.149) / apron.risers
    const tread = 1.12 / apron.risers
    for (let i = 0; i < apron.risers; i++) {
      const h = (i + 1) * rise
      b.box(0, h / 2, -(i + 0.5) * tread, w + 0.008, h, tread + 0.004, '#d6cfc6', 'stone')
      b.box(0, h - 0.021, -i * tread, w + 0.018, 0.041, 0.055, '#e4dbca')
    }
  })
  for (const [i, shape] of (['leftGarden', 'rightGarden'] as const).entries()) {
    const pts = apron.corners[i]
    b.shape(shape, [0, 0.1, 0], [1, apron.rim - 0.1, 1], '#a69e90', 'stone')
    b.shape(shape, [0, apron.rim - 0.012, 0], [1, 0.054, 1], '#546333', 'leaf')
    for (let j = 0; j < pts.length; j++) {
      const a = pts[j],
        d = pts[(j + 1) % pts.length]
      strip(a, d, 0.157, apron.rim + 0.041, 0.122, '#bbb4a7', 'stone')
      for (const y of [0.52, 0.849]) strip(a, d, 0.011, y, 0.015, '#736c63', 'matte')
    }
  }
  for (const [from, to] of apron.walls) {
    const x = (from + to) / 2
    const width = to - from
    b.box(x, 0.68, -25.02, width, 1.071, 1.38, '#a59c8d', 'stone')
    b.box(x, 1.18, -25.02, width + 0.142, 0.128, 1.486, '#d4cbb8', 'stone')
    b.box(x, 1.28, -25.02, width - 0.17, 0.183, 1.095, '#576b30', 'leaf')
    const joints = Math.round(width / 0.893)
    for (let i = 1; i < joints; i++)
      b.box(from + (width * i) / joints, 0.669, -25.717, 0.016, 0.956, 0.018, '#665f51')
    for (const y of [0.497, 0.828]) b.box(x, y, -25.719, width, 0.012, 0.024, '#716a5d')
  }
  // Narrow service cabinet and a separate single-head corner light at
  // the outside of the bend. The gantry post is on the far side.
  const [mx, mz] = apron.mast
  b.cyl(mx, 0.444, mz, 0.204, 0.875, '#565954', 'metal')
  b.cyl(mx, 5.583, mz, 0.085, 11.161, '#646c66', 'metal')
  b.beam([mx, 11.08, mz], [mx - 0.191, 11.32, mz - 0.157], 0.052, '#70766b')
  b.box(mx - 0.286, 11.34, mz - 0.279, 0.38, 0.111, 0.597, '#7f847a', 'metal', false, 0.657)
  b.box(mx - 0.287, 11.29, mz - 0.279, 0.279, 0.047, 0.456, 'white', 'lit#f9e5b7', false, 0.657)
  const [cx, cz] = apron.cabinet
  b.box(cx, 1.03, cz, 0.855, 1.656, 0.58, '#949d9c', 'metal')
  b.box(cx, 1.852, cz, 0.942, 0.102, 0.691, '#c0c7c2', 'metal')
  b.box(cx, 0.204, cz, 1.066, 0.387, 0.796, '#afa99e', 'stone')
  b.box(cx, 1.037, cz - 0.3, 0.708, 1.341, 0.043, '#c6c9c9', 'metal')
  // Two separate runs of planting on the panorama. Retain the break
  // and the slight angle of the bases instead of a continuous hedge.
  const verge = (x: number) => -30.46 + x * 0.015
  for (const [a, d] of apron.beds) {
    strip([a, verge(a)], [d, verge(d)], 1.426, 0.195, 0.158, '#c1b9ae')
    strip([a, verge(a)], [d, verge(d)], 1.21, 0.361, 0.304, '#576234', 'leaf')
    for (let x = a + 0.43; x < d; x += 0.807)
      b.shape('leaf', [x, 0.572, verge(x)], [1.336, 0.427, 1.11], '#698134', 'leaf')
  }
  // Channel at the perimeter of the apron and the thin parallel bands
  // of contrasting paving along the glass.
  for (const [z, w] of [
    [-28.423, 0.18],
    [-28.722, 0.09],
    [-29.391, 0.122],
  ]) {
    b.box(0.35, 0.155, z, 62.36, 0.017, w, '#9f9587', 'pavers')
  }
  for (const x of [-2.28, -12, -23.89]) {
    b.box(x, 0.154, -27.58, 0.135, 0.014, 3.5, '#a3998f', 'pavers')
  }
  strip([-41.8, -20.7], [-43, 16], 7.62, 0.071, 0.142, '#cbc6bf')
  // Roadside planted strips, with breaks at the driveway and the crossing.
  const service = site.lines.find((l) => l.id === 1242125860)!.path
  for (let i = 1; i < service.length; i++) {
    const [x, z] = service[i - 1],
      [u, v] = service[i]
    if (z < -18) continue
    for (const offset of [-4.5, 4.6]) {
      if (offset > 0 && z > 25 && v < 40) continue
      strip([x + offset, z], [u + offset, v], 1.73, 0.124, 0.22, grey)
      strip([x + offset, z], [u + offset, v], 1.51, 0.255, 0.27, '#536532', 'leaf')
    }
  }
  for (const z of [-57, -28.9]) {
    for (const [a, d] of [
      [-34, 36],
      [59, 131],
    ]) {
      if (z === -28.9 && a === -34) continue
      strip([a, z], [d, z], 1.58, 0.12, 0.21, grey)
      strip([a, z], [d, z], 1.35, 0.31, 0.33, '#516831', 'leaf')
    }
  }
  observation.rows.forEach((row, i) => {
    // Prefer the seven canopy bases visible in the perpendicular panorama
    // where the first five oblique measurements refer to the same trees.
    if (i === 0)
      for (const [j, [x, z]] of calibration.frontage.entries()) {
        const [, , , , height, width] = apron.canopy[j]
        tree(b, x, 0.226, z, height, false, false, width)
        b.cyl(x, height * 0.251 + 0.2, z, 0.082, height * 0.502, '#8c7250')
        b.shade(x, 0.52, z, width * 0.91, 1.53)
        for (const side of [-1, 1])
          b.beam([x + side * 0.604, 0.362, z - 0.12], [x, height * 0.33, z], 0.032, '#928467', 'matte')
      }
    const bases = i === 0 ? row.slice(5) : row
    for (const [x, z] of bases) {
      if (i !== 4) {
        b.cyl(x, 1.61, z, 0.103, 3.04, '#806b4d')
        b.shade(x, 0.482, z, 3.62, 2.91)
      }
      if (i === 4 && z > 0) b.box(x, 0.39, z, 2.4, 0.78, 2.3, '#746c5a', 'stone')
      tree(b, x, i === 4 ? (z > 0 ? 0.74 : apron.rim) : 0.15, z, i === 4 ? 3.22 : 6.1, false)
    }
  })
  // In the second photo the far verge and the outer median are visible.
  for (const [x, z] of calibration.verge) tree(b, x, 0.1, z, 6.45, false)
  const outer = site.lines.find((l) => l.id === 732223025)!.path
  for (let i = 1; i < outer.length; i++) {
    const [x, z] = outer[i - 1],
      [u, v] = outer[i]
    if (z > 136) break
    for (const delta of [5.5, -4.6]) {
      strip([x + delta, z], [u + delta, v], delta < 0 ? 2.65 : 3, 0.098, 0.18, '#99958a')
      strip([x + delta, z], [u + delta, v], delta < 0 ? 2.1 : 2.45, 0.237, 0.24, '#344528', 'leaf')
    }
  }
  // Sight lines along the crossing show three raised divider islands.
  for (const x of [-55, -66.4, -78.8]) {
    b.box(x, 0.084, -11.2, 1.64, 0.168, 15.77, '#968e83', 'pavers')
    b.cyl(x, 0.086, -19.08, 0.82, 0.17, '#968e83')
    b.box(x, 0.18, -11.2, 1.38, 0.16, 15.77, '#474e30', 'leaf')
    if (x !== -55) b.cyl(x, 1.52, -18.7, 0.057, 3, '#909396', 'metal')
  }
  gantry(b)
  // Stop lines, paired pedestrian crossings and median signal masts.
  b.box(-66.81, 0.016, -42.7, 43, 0.024, 34, '#e2e3e4', 'asphalt')
  // West, north and south crossings use the OSM lines in Waterfront.
  // The fourth crossing appears in the dusk photograph just beyond the gantry.
  for (let i = 0; i < 20; i++) b.box(-41, 0.075, -54.7 + i * 1.25, 3.65, 0.016, 0.55, '#dedacd')
  for (const [x, z, w] of [
    [-60.3, -18.74, 9.6],
    [-72.7, -66.04, 9.5],
    [-84.5, -65.8, 6.32],
    [-50, -18.6, 6.4],
  ])
    b.box(x, 0.088, z, w, 0.015, 0.32, '#e0ddd0')
  for (const [x, z, s] of [
    [-55, -22, -1],
    [-79, -64, 1],
  ]) {
    b.cyl(x, 3.56, z, 0.14, 7.12, '#8e9691', 'metal')
    b.beam([x, 6.8, z], [x + 13.6 * s, 6.8, z], 0.088, '#999a8d')
    for (const j of [1.1, 5.6, 10.1, 13.3]) {
      signalHeads(b, x + j * s, z, s)
    }
  }
  shades(b)
  // Planter parapets visible on the level-five terrace.
  for (const [x, z, u, v] of [
    [-38.84, -18.92, -39.68, 16.59],
    [-32.84, -24.66, 34.1, -24.48],
    [-38.84, -18.92, -32.84, -24.66],
    [-41.08, 33.29, -46.8, 80.89],
  ]) {
    strip([x, z], [u, v], 1.3, 19.29, 0.58, '#c1b9a4', 'stone')
    strip([x, z], [u, v], 1.19, 19.72, 0.45, '#536537', 'leaf')
  }
  for (const [x, z] of [
    [-36, -17],
    [-36, -4],
    [-36, 1],
    [-36, 7],
    [-12, -22],
    [-4, -22],
    [9, -22],
    [-41, 47],
    [-41, 60],
  ])
    tree(b, x, 19.5, z, 3.43, false)
}

// Folded white shades over the two podiums. Visible in both Maison Office
// facade images and in the 2024 view from the intersection. Dimensions
// are scaled to the corresponding podium edge, not to a drawing.
function shades(b: Draw) {
  for (const [x, z, w, d, a] of [
    [-35.95, -11.29, 9.15, 4.26, -1.548],
    [-40.98, 74.43, 10.32, 5.41, -1.451],
  ]) {
    b.at(x, 19, z, a, () => {
      const cloth = '#eee9dc',
        frame = '#c8c5bf'
      for (const s of [-1, 1]) {
        b.shape(
          'box',
          [s * w * 0.25, 2.922, 0],
          [Math.hypot(w * 0.5, 0.246) + 0.02, 0.115, d],
          cloth,
          'matte',
          [0, 0, s * 0.052],
        )
        for (const t of [-1, 1]) {
          b.beam(
            [s * (0.5 * w - 0.57), 0.02, t * (d / 2 - 0.16)],
            [s * (0.5 * w - 0.12), 2.99, t * (d / 2 - 0.11)],
            0.055,
            frame,
          )
          b.beam(
            [s * (0.5 * w - 0.57), 0.02, t * (d / 2 - 0.16)],
            [s * w * 0.28, 2.88, t * (d / 2 - 0.11)],
            0.044,
            frame,
          )
        }
        b.box(s * (w / 2 - 0.1), 3.016, 0, 0.137, 0.157, d + 0.07, frame)
        b.box(0, 2.769, s * d * 0.46, 0.117, 0.11, 0.25, frame)
      }
      b.box(0, 2.741, 0, 0.118, 0.103, d, frame)
    })
  }
  // Small white enclosure at the opposite end of the Hallmark terrace.
  b.box(-35.87, 20.52, 12.96, 3.64, 3.04, 3.73, '#dbd9ce')
  b.box(-35.87, 22.09, 12.96, 3.83, 0.19, 3.96, '#e7e6de')
  b.box(-37.73, 20.34, 13.15, 0.093, 2.46, 1.28, '#343b3f')
  // Narrow vertical blades on two sections of the deck balustrade.
  for (const [x, z, u, v] of [
    [-26.5, -24.73, 7.3, -24.64],
    [-45.61, 67.9, -43.79, 52.9],
  ]) {
    const n = Math.round(Math.hypot(x - u, z - v) / 0.56)
    for (let i = 0; i <= n; i++)
      b.box(x + ((u - x) * i) / n, 20.21, z + ((v - z) * i) / n, 0.129, 2.36, 0.192, '#afada2')
  }
  // The coffee-shop name on the Galleria ground floor is readable on R12.
  // OSM node 10780370911 lies inside the podium at [68.98, -12.83].
  b.at(71.48, 0, -16.46, Math.PI - 0.008, () => {
    b.box(0, 3.521, 0.842, 10.68, 0.462, 1.426, '#442d26')
    b.sign('HIGHLANDS COFFEE', 0, 3.77, 1.57, 7.66, 0.743, 'transparent', '#fff5da')
    for (let i = 0; i <= 7; i++) b.box(-5 + i * 1.426, 1.81, 0.535, 0.093, 3.57, 0.133, '#313333', 'metal')
    b.box(0, 1.762, 0.422, 10.083, 3.24, 0.041, '#233133', 'shiny')
    b.box(0, 0.362, 1.15, 10.2, 0.675, 0.998, '#6b5d52')
    b.box(0, 0.778, 1.15, 10.1, 0.356, 0.858, '#455c2c', 'leaf')
  })
}
