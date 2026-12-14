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
  b.box(10, 0.02, -27.04, 85, 0.036, 4.7, grey, 'pavers')
  b.box(44, 0.02, -1.4, 6.6, 0.036, 57, grey, 'pavers')
  strip([-42.35, -19], [-43.54, 16.7], 7.15, 0.025, 0.05, '#d9ccba')
  strip([-35.3, -26.6], [-43, -19.1], 6.4, 0.025, 0.05, '#d9ccba')
  strip([-41.7, 19], [-46.8, 80.5], 9.4, 0.019, 0.038, '#cdc1ad')
  strip([-47.7, 81], [-57.4, 129], 9.3, 0.02, 0.04, grey)
  // The R12 apron runs out to the curved corner in the oblique photograph.
  strip([-37.4, -26.4], [-43.7, -19.8], 8, 0.018, 0.034, '#c6c3bb')
  strip([-41.8, -20.7], [-43, 16], 7.62, 0.019, 0.035, '#cbc6bf')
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
      strip([a, z], [d, z], 1.58, 0.12, 0.21, grey)
      strip([a, z], [d, z], 1.35, 0.31, 0.33, '#516831', 'leaf')
    }
  }
  observation.rows.forEach((row, i) => {
    // Prefer the seven canopy bases visible in the perpendicular panorama
    // where the first five oblique measurements refer to the same trees.
    const bases = i === 0 ? [...calibration.frontage, ...row.slice(5)] : row
    for (const [x, z] of bases) {
      if (i !== 4) {
        b.cyl(x, 1.61, z, 0.103, 3.04, '#806b4d')
        b.shade(x, 0.482, z, 3.62, 2.91)
      }
      if (i === 4) b.box(x, 0.39, z, 2.4, 0.78, 2.3, '#746c5a', 'stone')
      tree(b, x, i === 4 ? 0.7 : 0.15, z, i === 4 ? 3.4 : 6.1, false)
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
