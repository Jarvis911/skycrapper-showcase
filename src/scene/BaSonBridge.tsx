import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import * as T from 'three'
import { Draw, Model, pi, random } from './kit'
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
const bridgeZ = -85
const deck = (x: number) =>
  0.04 + 9.36 * T.MathUtils.clamp(Math.min((x + 120) / 120, (550 - x) / 120), 0, 1)
export function BaSonBridge({ night }: { night: boolean }) {
  const flow = useRef<T.Group>(null!),
    boats = useRef<T.Group>(null!),
    lights = useRef<T.Mesh>(null!)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    flow.current.children.forEach((o, i) => {
      o.position.x = (((t * (i % 2 ? 11 : 14) + i * 93) % 540) - 270) * (i % 2 ? -1 : 1) + 155
      const theta = o.position.x < 0 ? Math.atan2(9.36, 120) : 0
      o.position.y = deck(o.position.x) - 9.42 * Math.cos(theta)
      o.rotation.z = theta
    })
    boats.current.children.forEach((o, i) => {
      o.position.z = (((t * 5 + 190 * i + 176) % 560) - 280) * (i % 2 ? -1 : 1)
      o.position.y = Math.sin(t + i) * 0.12
    })
    ;(lights.current.material as T.MeshBasicMaterial).color
      .setHSL(0.56 + Math.sin(t * 0.44) * 0.095, 0.95, 0.6)
      .multiplyScalar(2)
  })
  return (
    <group position-z={bridgeZ} position-x={90}>
      <Model
        deps={[night]}
        make={(b) => {
          const pearl = '#e7e4d9'
          // Keep the near approach at the level of the boulevard, then
          // follow the same grade as the traffic onto the main span.
          const grade = Math.atan2(9.36, 120)
          for (const [x, y, w, a] of [
            [-316, 0.04, 392, 0],
            [-60, 4.72, Math.hypot(120, 9.36), grade],
            [215, 9.4, 430, 0],
            [490, 4.72, Math.hypot(120, 9.36), -grade],
          ]) {
            const slab = (
              z: number,
              offset: number,
              width: number,
              h: number,
              color: string,
              k = 'matte',
            ) => b.shape('box', [x, y + offset, z], [w, h, width], color, k, [0, 0, a])
            slab(0, -1.29, 21, 2.38, '#929798')
            slab(0, -0.053, 20, 0.106, '#676a68')
            slab(0, 0.12, 0.45, 0.24, pearl)
            for (const s of [-1, 1]) {
              slab(9.7 * s, 0.09, 1.52, 0.192, '#b1b4ab')
              if (x !== -316) {
                for (let j = 0; j < 3; j++) slab(s * 10.4, 0.21 + j * 0.39, 0.09, 0.08, pearl)
                slab(10.57 * s, -1.56, 0.081, 0.176, '#98aeb1', night ? 'lit#7fe1ff' : 'metal')
              }
            }
          }
          for (let x = -76; x <= 508; x += 54) {
            if (x > 80 && x < 249) continue
            const h = deck(x) - 2.42
            b.box(x, (h - 3) * 0.5, 0, 5, h + 3, 13, '#9faaaa')
            b.box(x, h - 0.57, 0, 9, 1.24, 18, '#acb4b7')
          }
          for (const s of [-1, 1])
            for (let x = -416; x <= 544; x += 4) {
              const y = deck(x)
              if (x >= -120) b.box(x, y + 0.58, 10.38 * s, 0.089, 1.181, 0.09, pearl)
              b.shape('box', [x, y + 0.023, s * 4.5], [1.92, 0.031, 0.143], 'white', 'matte', [
                0,
                0,
                x < 0 && x >= -120 ? grade : x > 430 ? -grade : 0,
              ])
              if (x % 28 === 0) lamp(b, x, s * 9.3, y)
            }
          const p = (u: number) => [91 - 27 * u * u, 9 + 104 * u, 0] as [number, number, number]
          for (let j = 0; j < 32; j++) {
            const u = j / 32
            for (const side of [-1, 1]) {
              const leg = (u: number): [number, number, number] => [
                p(u)[0],
                p(u)[1],
                side * (1.32 + 13.19 * (1 - u) ** 0.8),
              ]
              b.beam(leg(u), leg((j + 1) / 32), 2.11 - 0.69 * u, pearl, 'matte')
              if (j > 5) {
                b.beam(
                  leg(u),
                  [85 + (j - 6) * 7.37, 9.4, 9.6 * side],
                  0.097,
                  '#e6e5df',
                  night ? 'lit#445264' : 'matte',
                )
                b.beam(
                  leg(u),
                  [91 - (j - 6) * 4.97, 9.4, 9.6 * side],
                  0.089,
                  '#e6e5df',
                  night ? 'lit#425264' : 'matte',
                )
              }
            }
            if (night) {
              const a = p(u),
                c = p((j + 1) / 32)
              a[2] = 1.32 + 13.19 * (1 - u) ** 0.8 + 2.12 - 0.69 * u
              c[2] = 1.32 + 13.19 * (1 - (j + 1) / 32) ** 0.8 + 2.12 - 0.69 * u
              b.beam(a, c, 0.186, 'white', 'lit#5b88af')
            }
          }
          b.beam([64, 113, -1.4], [64, 113, 1.4], 1.49, pearl, 'matte')
          for (const side of [-1, 1]) b.box(91, 3.5, side * 14.55, 8, 14, 6, '#9fa6a8')
          b.box(91, 3.4, 0, 8, 4, 31, '#a5a9a6')
          b.cyl(64, 113, 0, 0.54, 1, 'white', 'lit#ff4828')
        }}
      />
      <mesh ref={lights} position={[215, 8.5, 10.58]} visible={night}>
        <boxGeometry args={[430, 0.12, 0.08]} />
        <meshBasicMaterial />
      </mesh>
      <group ref={flow} name="traffic">
        {Array.from({ length: 22 }, (_, i) => (
          <Model
            key={i}
            make={(b) =>
              car(
                b,
                0,
                9.48,
                (i % 2 ? -1 : 1) * (2.45 + (i % 3 === 0 ? 4 : 0)),
                i % 2 ? -pi / 2 : pi / 2,
                i,
                i % 5 === 0,
              )
            }
          />
        ))}
      </group>
      <group ref={boats}>
        {[133, 196, 258].map((x, i) => (
          <Model
            key={x}
            make={(b) =>
              b.at(x, -1.87, 0, i % 2 ? pi : 0, () => {
                b.box(0, 0.23, 0, 5, 1.24, 19.7, '#db8b24')
                b.orb(0, 0.31, 9, 5, 1, 5, '#ebb136')
                b.box(0, 1.54, 0, 4.9, 1.69, 17, '#183b50')
                b.box(0, 2.53, 0, 5.1, 0.42, 17.4, '#f5edda')
                for (let j = -8; j <= 8; j += 2) b.box(0, 1.6, j, 5, 1.8, 0.16, 'white')
                for (let j = 1; j < 16; j++) b.box(0, 0.13, -11 - j, 5 + j * 0.52, 0.022, 0.22, '#b5d8d9')
              })
            }
          />
        ))}
      </group>
    </group>
  )
}
export function StreetTraffic() {
  const groups = useRef<T.Group>(null!)
  useFrame(({ clock }) =>
    groups.current.children.forEach(
      (o, i) =>
        (o.position.z = (((clock.elapsedTime * (7 + (i % 3)) + i * 71) % 345) - 172) * (i % 2 ? 1 : -1)),
    ),
  )
  return (
    <group ref={groups} name="traffic">
      {Array.from({ length: 10 }, (_, i) => (
        <Model
          key={i}
          make={(b) => {
            const r = random(i + 67)
            for (let j = 0; j < 4; j++)
              car(
                b,
                47 + (i % 2 ? -1 : 1) * (2.9 + 4 * Number(i % 3 === 0)),
                0.035,
                j * 8 + r() * 2,
                i % 2 ? 0 : pi,
                i + j,
                j === 3,
              )
          }}
        />
      ))}
    </group>
  )
}
