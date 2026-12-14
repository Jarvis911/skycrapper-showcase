import { bridgeZ, riseAt } from './Alignment'
import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import * as T from 'three'
import { Draw, Model, pi } from './kit'
export function lamp(b: Draw, x: number, z: number, y = 0) {
  b.cyl(x, y + 3.45, z, 0.084, 6.9, '#545e63', 'metal')
  b.beam([x, y + 6.9, z], [x + 1.5, y + 7.3, z], 0.055, '#879399')
  b.orb(x + 1.5, y + 7.28, z, 0.95, 0.19, 0.32, 'white', 'lit#fff3bf')
}
export function car(b: Draw, x: number, y: number, z: number, a: number, i: number, bike = false) {
  b.at(x, y, z, a, () => {
    const col = ['#ddddde', '#384858', '#a92d2b', '#c7c4bb', '#24272b', '#548598', '#ecede9'][i % 7]
    if (bike) {
      for (const t of [-0.57, 0.57])
        b.shape('ring', [0, 0.29, t], [0.62, 0.62, 0.8], '#20232b', 'matte', [0, pi / 2, 0])
      b.box(0, 0.56, 0, 0.36, 0.37, 1.27, col)
      b.orb(0, 1, 0, 0.42, 0.69, 0.33, col)
      b.orb(0, 1.41, 0.08, 0.29, 0.3, 0.3, 'white')
      b.orb(0, 0.8, 0.68, 0.22, 0.19, 0.12, 'white', 'lit#fff6bd')
      return
    }
    b.wall(0, 0.61, 0, 1.83, 0.63, 4.24, col, 'shiny')
    b.orb(0, 0.96, -0.17, 1.81, 1.14, 3.52, '#223542', 'shiny')
    b.box(0, 1.41, -0.25, 1.52, 0.12, 1.91, col, 'shiny')
    for (const s of [-1, 1]) {
      b.box(0.89 * s, 0.99, -0.27, 0.06, 0.57, 0.11, col)
      b.box(0.58 * s, 0.68, 2.133, 0.49, 0.21, 0.055, 'white', 'lit#fffbd9')
      b.box(0.58 * s, 0.68, -2.133, 0.51, 0.21, 0.055, 'white', 'lit#ff3322')
      for (const t of [-1, 1]) {
        b.shape('tube', [s * 0.88, 0.33, t * 1.35], [0.68, 0.23, 0.68], '#162127', 'matte', [0, 0, pi / 2])
        b.shape('tube', [s * 1, 0.33, t * 1.35], [0.39, 0.04, 0.39], '#b1b9be', 'metal', [0, 0, pi / 2])
      }
    }
  })
}
export function BaSonBridge({ night }: { night: boolean }) {
  const boats = useRef<T.Group>(null!),
    lights = useRef<T.Mesh>(null!)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    boats.current.children.forEach((o, i) => {
      o.position.z = (((t * 5 + 190 * i + 176) % 560) - 280) * (i % 2 ? -1 : 1)
      o.position.y = Math.sin(t + i) * 0.12
    })
    ;(lights.current.material as T.MeshBasicMaterial).color
      .setHSL(0.56 + Math.sin(t * 0.44) * 0.095, 0.95, 0.6)
      .multiplyScalar(2)
  })
  return (
    <group position-z={bridgeZ} position-x={0}>
      <Model
        deps={[night]}
        make={(b) => {
          const pearl = '#e7e4d9'
          // Physical road coordinates are shared with the car instances and light trails.
          const deck = (x: number) => riseAt(x) + 0.039
          for (const [lo, hi] of [
            [-475, -91],
            [-42, 12],
            [12, 299],
            [299, 715],
            [715, 1000],
          ]) {
            const slope = Math.atan2(deck(hi) - deck(lo), hi - lo)
            const x = (hi + lo) / 2,
              y = (deck(hi) + deck(lo)) / 2
            const slab = (z: number, dy: number, w: number, h: number, col: string, k = 'matte') =>
              b.shape('box', [x, y + dy, z], [Math.hypot(hi - lo, deck(hi) - deck(lo)), h, w], col, k, [
                0,
                0,
                slope,
              ])
            slab(0, -1.39, 23.6, 2.44, '#93989a')
            slab(0, -0.178, 26.3, 0.35, '#ebeae7', 'asphalt')
            slab(0, 0.204, 0.86, 0.41, pearl)
            for (const s of [-1, 1]) {
              slab(s * 11.9, 0.111, 2.68, 0.22, '#b4b5ab')
              slab(s * 10.3, 0.021, 0.119, 0.018, pearl)
              if (hi <= 12) continue
              for (const dy of [0.31, 0.79, 1.27]) slab(s * 13.1, dy, 0.092, 0.084, pearl)
              slab(s * 13.15, -0.58, 0.19, 0.37, '#a7b7bf', night ? 'lit#77adba' : 'metal')
            }
          }
          for (const x of [89, 145, 201, 257, 302, 557, 624, 691, 758, 825, 892]) {
            const h = deck(x) - 2.2
            b.box(x, h / 2 - 1.4, 0, 4.96, h + 2.8, 12.88, '#a5a59e')
            b.box(x, h - 0.85, 0, 7.24, 1.98, 21.3, pearl)
          }
          for (let x = -410; x < 956; x += 6) {
            if (x > -94 && x < -38) continue
            const y = deck(x)
            for (const s of [-1, 1]) {
              if (x >= 12) b.box(x, y + 0.7, 13.08 * s, 0.133, 1.18, 0.151, pearl)
              for (const z of [3.78, 7.1])
                b.shape('box', [x, y + 0.025, z * s], [2.69, 0.024, 0.15], pearl, 'matte', [
                  0,
                  0,
                  Math.atan2(deck(x + 2) - deck(x - 2), 4),
                ])
            }
            if ((x + 410) % 30 === 0 && x > -370) {
              b.cyl(x, y + 4.75, 0, 0.14, 9.52, '#717a7e', 'metal')
              for (const s of [-1, 1]) {
                b.beam([x, y + 7.48, 0], [x, y + 9.32, s * 1.64], 0.097, '#737a80')
                b.beam([x, y + 9.32, s * 1.64], [x, y + 10.33, s * 5.24], 0.085, '#737a80')
                b.box(x, y + 10.31, s * 5.24, 0.39, 0.13, 1.46, 'white', 'lit#ffe7b0')
              }
            }
          }
          // Single curved inverted Y with a rounded portal. The shorter
          // back stays land towards Thủ Thiêm and the main span faces Ba Son.
          const leg = (u: number, s: number): [number, number, number] => [
            351 - 29 * u * u,
            12.35 + 97 * u,
            s * (3.86 + 11.63 * (1 - u)),
          ]
          for (const s of [-1, 1]) {
            b.box(351, 4.2, s * 15.5, 9.3, 17, 5.74, '#b2aea2')
            for (let j = 0; j < 24; j++) {
              const a = leg(j / 24, s),
                d = leg((j + 1) / 24, s)
              b.beam(a, d, 2.35 - j * 0.032, pearl, 'matte')
              if (night)
                b.beam(
                  [a[0], a[1], a[2] + s * (2.3 - j * 0.032)],
                  [d[0], d[1], d[2] + s * (2.27 - j * 0.032)],
                  0.172,
                  pearl,
                  'lit#93d9fa',
                )
            }
            const arc = (a: number): [number, number, number] => [
              322 - 2.1 * Math.sin(a),
              109.35 + 3.86 * Math.sin(a),
              s * 3.86 * Math.cos(a),
            ]
            for (let j = 0; j < 8; j++) b.beam(arc((j * pi) / 16), arc(((j + 1) * pi) / 16), 1.641, pearl)
            for (let i = 0; i < 14; i++) {
              const a = leg(0.28 + i * 0.054, s)
              for (const x of [383 + 12.28 * i, 323 - i * 7.45]) {
                b.beam(a, [x, deck(x) + 0.3, 11.72 * s], 0.117, '#ebebe6', night ? 'lit#44677c' : 'matte')
                b.box(x, deck(x) + 0.63, 11.72 * s, 1.68, 0.99, 0.87, '#999d99')
              }
            }
          }
          b.box(351, 3.73, 0, 12.43, 6.7, 37.31, '#aaa99e')
          b.cyl(320, 114.97, 0, 0.31, 0.74, 'white', 'lit#ff412a')
        }}
      />
      <mesh ref={lights} position={[478, 11.94, 13.26]} visible={night}>
        <boxGeometry args={[354, 0.12, 0.08]} />
        <meshBasicMaterial />
      </mesh>
      <group ref={boats}>
        {[411, 482, 555].map((x, i) => (
          <Model
            key={x}
            make={(b) =>
              b.at(x, -1.87, 0, i % 2 ? pi : 0, () => {
                b.box(0, 0.23, 0, 5, 1.24, 19.7, '#db8b24')
                b.orb(0, 0.31, 9, 5, 1, 5, '#ebb136')
                b.box(0, 1.54, 0, 4.9, 1.69, 17, '#183b50')
                b.box(0, 2.53, 0, 5.1, 0.42, 17.4, '#f5edda')
                for (let j = -8; j <= 8; j += 2) b.box(0, 1.6, j, 5, 1.8, 0.16, 'white')
                b.box(0, 2.84, 4.2, 3.92, 0.24, 4.37, '#dfb64e')
                b.box(0, 1.49, 8.54, 4.62, 1.23, 0.16, '#254356')
                b.box(0, 1.34, 8.65, 0.13, 1.58, 0.12, '#efe4d4')
                for (const side of [-1, 1]) {
                  b.box(side * 2.51, 0.77, 0, 0.11, 0.24, 19.6, '#323338')
                  b.box(side * 2.53, 0.98, 0, 0.07, 0.22, 19.2, '#ffca37')
                  b.box(side * 1.97, 1.16, 9.51, 0.11, 0.12, 2.18, '#fffada')
                  b.cyl(side * 1.97, 0.86, 10.5, 0.061, 0.66, '#fffada')
                }
                b.shape('plane', [0, 0.16, -22.7], [17, 29, 1], 'white', 'wake', [-pi / 2, 0, 0])
              })
            }
          />
        ))}
      </group>
    </group>
  )
}
