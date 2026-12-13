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
export function BaSonBridge({ night }: { night: boolean }) {
  const flow = useRef<T.Group>(null!),
    boats = useRef<T.Group>(null!),
    lights = useRef<T.Mesh>(null!)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    flow.current.children.forEach((o, i) => {
      o.position.x = (((t * (i % 2 ? 11 : 14) + i * 93) % 540) - 270) * (i % 2 ? -1 : 1) + 155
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
    <group position-z={bridgeZ}>
      <Model
        deps={[night]}
        make={(b) => {
          const pearl = '#e7e4d9'
          b.box(155, 8, 0, 550, 2.5, 21, '#a1abae')
          b.box(155, 9.32, 0, 550, 0.17, 20, '#42484d')
          for (let x = -105; x <= 430; x += 54) {
            if (x > 80 && x < 249) continue
            b.box(x, 2, 0, 5, 12, 13, '#9faaaa')
            b.box(x, 5.8, 0, 9, 2, 18, '#acb4b7')
          }
          for (const s of [-1, 1]) {
            for (let j = 0; j < 3; j++) b.box(155, 9.54 + 0.42 * j, s * 10.4, 550, 0.08, 0.09, pearl)
            b.box(155, 9.36, s * 9.7, 550, 0.34, 1.54, '#b1b4ab')
            b.box(155, 7.9, s * 10.6, 550, 0.21, 0.11, 'white', 'lit#7fe1ff')
            for (let x = -116; x <= 428; x += 4) {
              b.box(x, 9.94, 10.38 * s, 0.089, 1.22, 0.09, pearl)
              b.box(x, 9.43, s * 4.5, 1.9, 0.035, 0.15, 'white')
              if (x % 24 === 0) lamp(b, x, 9.1 * s, 9.4)
            }
          }
          b.box(155, 9.47, 0, 550, 0.34, 0.44, pearl)
          const p = (u: number) => [91 - 27 * u * u, 9 + 104 * u, 0] as [number, number, number]
          for (let j = 0; j < 32; j++) {
            const u = j / 32
            b.beam(p(u), p((j + 1) / 32), 3.9 - 2.9 * u, pearl, 'matte')
            if (night) {
              const a = p(u),
                c = p((j + 1) / 32)
              a[2] = 3.9 - 2.9 * u
              c[2] = 3.9 - 2.9 * ((j + 1) / 32)
              b.beam(a, c, 0.37, 'white', 'lit#60a8ff')
            }
            if (j > 6) {
              b.beam(p(u), [85 + (j - 6) * 7.37, 9.4, 0], 0.126, '#f2f2e6', night ? 'lit#74aadd' : 'matte')
              b.beam(p(u), [91 - (j - 6) * 5.2, 9.4, 0], 0.114, '#f6f2df', night ? 'lit#67bbd6' : 'matte')
            }
          }
          b.box(91, 3.5, 0, 8, 14, 13, '#a5a9a6')
          b.cyl(64, 113, 0, 0.54, 1, 'white', 'lit#ff4828')
        }}
      />
      <mesh ref={lights} position={[155, 8.5, 10.58]}>
        <boxGeometry args={[550, 0.12, 0.08]} />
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
