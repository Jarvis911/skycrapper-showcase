import site from './mapped.json'
import spec from './bridge-lamps.json'
import { type Draw, type V } from './kit'
import { lamp } from './BaSonBridge'
import { riseAt, start, end, bridgeLine } from './Alignment'

export const onBridge = (x: number, z: number) =>
  x >= -39 && x <= end && Math.abs(z - bridgeLine(x)) < (x < start ? 3 : 10)
// The height and tip spacing come from the three calibrated R12 poles.
// The two paths are the profile of the luminaire photographed from the deck.
const k = spec.reach / (spec.tip[0] - spec.pole)
const origin = spec.arm.at(-1)!
export const luminaire = {
  reach: spec.reach - (k * (spec.tip[0] - origin[0])) / 2,
  height: spec.top - (k * (origin[1] - spec.tip[1])) / 2,
}
export const streetBearing = (x: number) => Math.atan2(bridgeLine(x + 1) - bridgeLine(x - 1), 2)
function bridgeLamp(b: Draw, x: number) {
  const white = '#dadbd6'
  const mastHeight = spec.top - k * (spec.arm[0][1] - spec.tip[1])
  b.at(x, riseAt(x), bridgeLine(x), -streetBearing(x), () => {
    b.cyl(0, 0.62, 0, 0.181, 1.24, white)
    b.cyl(0, mastHeight * 0.5, 0, 0.109, mastHeight, white)
    b.cyl(0, mastHeight - 0.05, 0, 0.121, 0.14, white)
    for (const s of [-1, 1]) {
      const pos = ([u, v]: number[]): V => [0, spec.top - k * (v - spec.tip[1]), s * k * (u - spec.pole)]
      for (const [idx, path] of [spec.brace, spec.arm].entries())
        for (let i = 1; i < path.length; i++)
          b.beam(pos(path[i - 1]), pos(path[i]), idx === 0 ? 0.042 : 0.055, white, 'matte')
      const tilt = -s * Math.atan2(origin[1] - spec.tip[1], spec.tip[0] - origin[0])
      b.shape('box', [0, luminaire.height, s * luminaire.reach], [0.29, 0.085, 0.546], white, 'matte', [
        tilt,
        0,
        0,
      ])
      b.shape(
        'box',
        [0, luminaire.height - 0.049, s * luminaire.reach],
        [0.233, 0.027, 0.461],
        'white',
        'lit#ffe7b0',
        [tilt, 0, 0],
      )
    }
  })
}

export function streets(b: Draw) {
  for (const line of site.lines) {
    if ([321564421, 321564423, 1531738346, 732231389, 886167519].includes(line.id)) continue
    for (let i = 1; i < line.path.length; i++) {
      const [x, z] = line.path[i - 1],
        [u, v] = line.path[i]
      const length = Math.hypot(u - x, v - z)
      if (length < 0.01) continue
      b.at((x + u) / 2, 0, (z + v) / 2, Math.atan2(u - x, v - z), () => {
        // Rows have line geometry only. A continuous band avoids inventing
        // individual positions and counts along them.
        if (line.kind === 'tree_row') {
          b.box(0, 0.1, 0, 3, 0.35, length, '#405737', 'leaf')
          for (const s of [-1, 1])
            b.shape('plane', [s * 0.51, 1.47, 0], [length, 3.1, 1], '#dce5aa', 'canopy', [
              0,
              (s * Math.PI) / 2,
              0,
            ])
          return
        }
        const lanes = line.lanes || 1
        const width = line.kind === 'service' ? 4.6 : line.lanes ? 3.3 * lanes : 9
        b.box(0, -0.063, 0, width, 0.144, length + 0.44, '#e1e3e2', 'asphalt')
        if (line.kind === 'service' || Math.abs((z + v) / 2 + 44) < 16) return
        for (const s of [-1, 1]) {
          b.box(s * (width * 0.5 - 0.27), 0.02, 0, 0.127, 0.014, length, '#e1ddce')
          b.box(s * (width * 0.5 + 0.28), 0.046, 0, 0.58, 0.12, length + 0.15, '#d6d0bf', 'pavers')
        }
        for (let j = 1; j < lanes; j++)
          for (let k = 0; k < length - 1; k += 6)
            b.box(
              (j / lanes - 0.5) * width,
              0.024,
              k + 1 - length * 0.5,
              0.118,
              0.012,
              Math.min(2.5, length - k),
              '#e9e4d8',
            )
      })
    }
  }
  for (const [, x, z] of site.tree) {
    // A single cartographic symbol size, never an inferred tree height.
    b.shape('plane', [x, 0, z], [7, 7, 1], '#d5e5b2', 'grove')
    b.shade(x, 0.024, z, 7, 5)
  }
  for (const [, x, z] of site.street_lamp) {
    if (onBridge(x, z)) bridgeLamp(b, x)
    else lamp(b, x, z)
  }
}
