import site from './mapped.json'
import { type Draw } from './kit'
import { lamp } from './BaSonBridge'
import { riseAt, start, end, bridgeLine } from './Alignment'

export const onBridge = (x: number, z: number) =>
  x >= -39 && x <= end && Math.abs(z - bridgeLine(x)) < (x < start ? 3 : 10)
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
    if (onBridge(x, z)) {
      const y = riseAt(x)
      b.cyl(x, y + 4.75, z, 0.14, 9.52, '#696e72', 'metal')
      for (const s of [-1, 1]) {
        b.beam([x, y + 7.48, z], [x, y + 9.32, z + s * 1.64], 0.097, '#737a80')
        b.beam([x, y + 9.32, z + s * 1.64], [x, y + 10.33, z + s * 5.24], 0.085, '#737a80')
        b.box(x, y + 10.31, z + s * 5.24, 0.39, 0.13, 1.46, 'white', 'lit#ffe7b0')
      }
    } else lamp(b, x, z)
  }
}
