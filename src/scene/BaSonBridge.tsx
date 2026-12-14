import { bridgeLine, sections, start, riseAt, mainPier, westPier, widthAt, merge } from './Alignment'
import { useMemo } from 'react'
import * as T from 'three'
import { structures, leg, rampPaths } from './BridgeDeck'
import { type Draw, Model } from './kit'
import sideView from './bridge-photo.json'
import { bridgeMaterial } from './Landscape'
export function lamp(b: Draw, x: number, z: number, y = 0) {
  b.cyl(x, y + 3.45, z, 0.084, 6.9, '#545e63', 'metal')
  b.beam([x, y + 6.9, z], [x + 1.5, y + 7.3, z], 0.055, '#879399')
  b.orb(x + 1.5, y + 7.28, z, 0.95, 0.19, 0.32, 'white', 'lit#fff3bf')
}
export function BaSonBridge({ night }: { night: boolean }) {
  const mesh = useMemo(structures, [])
  const surface = useMemo(bridgeMaterial, [])
  return (
    <>
      <mesh
        ref={(m) => {
          m?.layers.enable(6)
          m?.layers.enable(7)
        }}
        geometry={mesh}
        material={surface}
        receiveShadow
        castShadow
      />
      <Model
        reflect
        facingR12
        deps={[night]}
        make={(b) => {
          const pearl = '#e7e4d9'
          const deck = (x: number) => riseAt(x) + 0.039
          for (let i = 1; i < sections.length; i++) {
            const lo = sections[i - 1],
              hi = sections[i],
              a = bridgeLine(lo),
              d = bridgeLine(hi)
            if (lo >= start) break
            const length = Math.hypot(hi - lo, d - a)
            const slope = Math.atan2(deck(hi) - deck(lo), length)
            b.at((lo + hi) / 2, (deck(hi) + deck(lo)) / 2, (a + d) / 2, -Math.atan2(d - a, hi - lo), () => {
              const slab = (z: number, dy: number, w: number, h: number, col: string, k = 'matte') =>
                b.shape('box', [0, dy, z], [Math.hypot(length, deck(hi) - deck(lo)) + 0.2, h, w], col, k, [
                  0,
                  0,
                  slope,
                ])
              // Carry the level intersection through without raised sidewalks.
              if (lo === -101) {
                slab(0, -0.178, 26.3, 0.35, '#ebeae7', 'asphalt')
                return
              }
              slab(0, -0.178, 26.3, 0.35, '#ebeae7', 'asphalt')
              slab(0, 0.204, 0.86, 0.41, pearl)
              for (const s of [-1, 1]) {
                slab(s * 11.9, 0.111, 2.68, 0.22, '#b4b5ab')
                slab(s * 10.3, 0.021, 0.119, 0.018, pearl)
              }
              for (let u = 3; u < length; u += 6) {
                const v = u - length / 2,
                  y = v * Math.tan(slope)
                for (const s of [-1, 1]) {
                  for (const z of [3.78, 7.1])
                    b.shape('box', [v, y + 0.025, z * s], [2.69, 0.024, 0.15], pearl, 'matte', [
                      0,
                      0,
                      slope,
                    ])
                }
              }
            })
          }
          // Reference profile and the main-span end supported by a hammerhead pier.
          const h = deck(westPier) - 2.2
          b.at(westPier, 0, bridgeLine(westPier), 0, () => {
            b.box(0, h / 2 - 1.4, 0, 4.96, h + 2.8, 12.88, '#a5a59e')
            b.box(0, h - 0.85, 0, 7.24, 1.98, 21.3, pearl)
            b.box(0, -1.55, 0, 10.4, 1.6, 18.8, '#94958e')
          })
          for (const ramp of rampPaths()) {
            for (const station of ramp) {
              if (!station.support) continue
              const { x, z, y } = station
              b.box(x, y * 0.5 - 1.1, z, 1.62, y + 0.44, 2.46, '#a8a49b')
              b.box(x, y - 1.78, z, 2.46, 0.99, 3.58, '#aaa89f')
            }
          }
          for (let x = start + 1; x < sections.at(-1)!; x += 4.1) {
            const w = widthAt(x) / 2,
              y = deck(x)
            for (const side of [-1, 1]) {
              if (x > merge - 7 && x < (side < 0 ? 664 : 696)) continue
              const z = bridgeLine(x) + side * (w - 0.13)
              b.box(x, y + 0.72, z, 0.12, 1.26, 0.115, pearl)
            }
          }
          for (const sign of [-1, 1]) {
            // 14 pairs per face. Stay heads sit below the portal as in
            // ThapCauThuThiem2.jpg. Use the centreline at each deck anchor.
            for (const [t, west, east] of sideView.stations) {
              const a = leg(t, sign)
              for (const x of [west, east]) {
                const z = 11.72 * sign + bridgeLine(x)
                b.beam(a, [x, deck(x) + 0.3, z], 0.109, '#fbfbf5', 'stay')
                b.box(x, deck(x) + 0.47, z, 1.68, 0.91, 0.78, '#999d99')
                const angle = Math.atan2(a[1] - deck(x) - 0.47, a[0] - x)
                b.shape(
                  'box',
                  [x + Math.cos(angle) * 0.64, deck(x) + 0.51 + Math.sin(angle) * 0.64, z],
                  [1.65, 0.46, 0.47],
                  pearl,
                  'metal',
                  [0, 0, angle],
                )
              }
            }
            if (night)
              for (let j = 1; j <= 30; j++) {
                const a = leg((j - 1) / 30, sign),
                  d = leg(j / 30, sign)
                a[2] += sign * (2.11 - (j - 1) * 0.022)
                d[2] += sign * (2.11 - j * 0.022)
                b.beam(a, d, 0.081, pearl, 'lit#9acdff')
              }
          }
          b.box(mainPier, 1.28, bridgeLine(mainPier), 12.43, 6.4, 37.31, '#a29e93')
          const [top, , z] = leg(1, 1)
          b.cyl(top, 113.51, z - 3.68, 0.071, 1.13, pearl)
          b.orb(top, 114.07, z - 3.68, 0.38, 0.26, 0.38, 'white', 'lit#ff412a')
        }}
      />
    </>
  )
}
