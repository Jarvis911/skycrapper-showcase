import { type Draw } from './kit'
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
    for (const [x, z] of row) {
      if (i === 4) b.box(x, 0.39, z, 2.4, 0.78, 2.3, '#746c5a', 'stone')
      tree(b, x, i === 4 ? 0.7 : 0.15, z, i === 4 ? 3.4 : 6.1, false)
    }
  })
  // Stop lines, paired pedestrian crossings and median signal masts.
  b.box(-66.81, 0.016, -42.7, 43, 0.024, 34, '#e2e3e4', 'asphalt')
  for (const z of [-61, -24]) {
    for (let i = 0; i < 32; i++) b.box(-86.1 + 1.26 * i, 0.055, z, 0.56, 0.016, 3.8, '#e4e0d5')
  }
  for (const x of [-90, -41]) {
    for (let i = 0; i < 20; i++) b.box(x, 0.064, -54.7 + i * 1.25, 3.65, 0.016, 0.55, '#e4e0d5')
  }
  for (const [x, z, s] of [
    [-55, -22, -1],
    [-79, -64, 1],
  ]) {
    b.cyl(x, 3.56, z, 0.14, 7.12, '#8e9691', 'metal')
    b.beam([x, 6.8, z], [x + 13.6 * s, 6.8, z], 0.088, '#999a8d')
    for (const j of [1.1, 5.6, 10.1, 13.3]) {
      b.box(x + j * s, 6.41, z, 0.38, 1.09, 0.39, '#202626')
    }
  }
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
    [-36, -7],
    [-36, 1],
    [-12, -22],
    [-4, -22],
    [9, -22],
    [-41, 47],
    [-41, 60],
  ])
    tree(b, x, 19.5, z, 3.43, false)
}
