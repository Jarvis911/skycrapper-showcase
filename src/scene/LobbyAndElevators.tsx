import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import * as T from 'three'
import { motion } from '../controls/CameraRig'
import { level, liftX, zone } from '../model'
import { Model, pi, type Draw } from './kit'
import { lounge, tree, station, espresso, stool, planter } from './FurnitureLibrary'
import { sides } from './HallmarkExterior'
const metal = '#a7b0b5',
  dark = '#233544'
function liftBank(b: Draw, floor: number, cut: boolean) {
  b.wall(0, 1.37, 0, 26.6, 2.74, 2.3, dark)
  for (const s of [-1, 1])
    b.at(0, 0, 0, s > 0 ? 0 : pi, () => {
      b.wall(0, 1.33, 2.31, 26.6, 2.66, 0.16, '#c4c1bb', 'metal')
      for (let j = 0; j <= 10; j++) b.wall((j - 5) * 2.66, 1.34, 3.6, 0.14, 2.68, 2.72, '#938c80', 'metal')
      for (let j = 0; j < 10; j++) {
        const i = s === 1 ? j : 19 - j
        b.at(liftX(j), 0, 0, 0, () => {
          b.box(0, 1.53, 2.41, 2.27, 1.74, 0.041, '#8498a6', 'shiny')
          for (const side of [-1, 1]) {
            b.wall(side * 1.129, 1.31, 5, 0.402, 2.62, 0.35, '#dad7cd', 'marble')
            b.box(side * 0.928, 1.16, 5.06, 0.055, 2.32, 0.2, metal, 'metal')
            b.beam([side * 1.14, 0.96, 2.6], [side * 1.14, 0.96, 4.83], 0.027, metal)
          }
          b.beam([-1.13, 0.95, 2.61], [1.13, 0.95, 2.61], 0.035, metal)
          b.box(0, 2.5, 5, 2.65, 0.39, 0.34, '#ece9dd', 'marble')
          b.sign('▲   ' + level(floor), 0, 2.5, 5.19, 0.62, 0.23, '#12202a', '#ffd575')
          b.sign(zone(i), 1.14, 1.62, 5.184, 0.37, 0.18)
          b.box(1.12, 1.21, 5.21, 0.151, 0.31, 0.06, dark)
          b.orb(1.12, 1.23, 5.25, 0.074, 0.075, 0.02, 'white', 'lit#fbc27b')
          b.box(1.19, 1.31, 4.18, 0.1, 1.15, 0.61, '#777e85', 'metal')
          for (let t = 0; t < 33; t++)
            b.orb(
              1.13,
              1.72 - Math.floor(t / 4) * 0.105,
              3.99 + (t % 4) * 0.123,
              0.02,
              0.062,
              0.059,
              'white',
              t === floor ? 'lit#ffc782' : 'metal',
            )
          if (!cut) b.box(0, 2.6, 3.6, 2.41, 0.063, 2.26, 'white', 'lit#ffe7b9')
        })
      }
    })
}
export function Elevators({ floor, cut }: { floor: number; cut: boolean }) {
  const doors = useRef<T.InstancedMesh>(null!)
  useFrame(() => {
    const m = new T.Matrix4()
    for (let i = 0; i < 20; i++)
      for (let j = 0; j < 2; j++) {
        const x = liftX(i) + (j ? 1 : -1) * (0.46 + (motion.lift === i ? motion.door * 0.88 : 0))
        doors.current.setMatrixAt(i * 2 + j, m.makeTranslation(x, 1.158, i < 10 ? 4.94 : -4.94))
      }
    doors.current.instanceMatrix.needsUpdate = true
  })
  return (
    <>
      <Model make={(b) => liftBank(b, floor, cut)} deps={[floor, cut]} />
      <instancedMesh ref={doors} args={[undefined, undefined, 40]} frustumCulled={false}>
        <boxGeometry args={[0.907, 2.31, 0.09]} />
        <meshStandardMaterial color="#abb5bd" metalness={0.7} roughness={0.29} />
      </instancedMesh>
    </>
  )
}
export function glazing(b: Draw, w: number, d: number, h: number) {
  sides(
    w,
    d,
    (span, i) => {
      for (let j = 0; j < span; j += 2) {
        const x = j + 1 - span / 2
        if (h > 5 && i === 0 && Math.abs(x) < 4) continue
        b.wall(x, h / 2, 0, 2, h, 0.03, '#bccfda', 'glass')
        b.box(x - 1, h / 2, 0, 0.072, h, 0.12, dark, 'metal')
      }
      b.box(0, 0.12, 0, span, 0.24, 0.2, metal, 'metal')
      b.box(0, h - 0.09, 0, span, 0.18, 0.16, dark, 'metal')
    },
    b,
  )
}
function lobby(b: Draw, cut: boolean) {
  for (let i = -30; i <= 30; i += 4)
    for (let j = -24; j <= 24; j += 4)
      b.box(i, -0.06, j, 4, 0.12, 4, 'white', 'marble', false, i % 8 === 2 ? pi : 0)
  for (let i = -28; i <= 28; i += 4) b.box(i, 0.007, 0, 0.034, 0.014, 52, '#c9a762', 'metal')
  glazing(b, 64, 52, 6.85)
  if (!cut) {
    b.box(0, 6.83, 0, 64, 0.3, 52, '#dbcbb3')
    for (let x = -30; x <= 30; x += 3) b.box(x, 6.64, 0, 0.087, 0.09, 51, 'white', 'lit#ffdea4')
  }
  for (const s of [-1, 1]) {
    for (const z of [-16, 1, 17]) {
      lounge(b, s * 21, z)
      b.cyl(s * 25, 0.56, z, 0.81, 1.12, 'white', 'stone', true)
      tree(b, s * 25, 1.11, z, 4.5)
    }
    b.wall(18.6 * s, 1.45, 12, 26.8, 2.9, 0.18, '#889ba5', 'glass')
    for (let x = 6; x < 32; x += 2) b.box(s * x, 1.45, 12, 0.085, 2.9, 0.11, metal)
  }
  b.at(-10, 0, 16, 0, () => {
    b.wall(0, 0.58, 0, 6, 1.16, 0.8, 'white', 'marble')
    b.box(0, 0.26, 0.41, 6, 0.12, 0.055, '#b79754', 'metal')
    for (const s of [-1, 1]) {
      b.cyl(3 * s, 0.58, 0, 0.4, 1.16, 'white', 'marble', true)
      b.at(s * 1.37, 0, -0.67, pi, () => {
        station(b, 0, 0, 0, true)
        b.box(0, 0.74, 0, 1.97, 0.07, 0.71, tan)
        b.box(0.79, 0.83, 0, 0.19, 0.13, 0.24, dark)
        b.orb(0.84, 0.94, 0, 0.073, 0.07, 0.26, '#1d2e33')
      })
    }
    b.sign('T H E   H A L L M A R K', 0, 0.76, 0.418, 3.6, 0.4)
  })
  for (let j = -3; j <= 2; j++) {
    const x = j * 2 + 1
    b.wall(x, 0.53, 12, 0.36, 1.06, 1.93, metal, 'metal')
    b.box(x, 1.08, 12, 0.33, 0.06, 1.76, dark)
    b.box(x, 1.12, 12, 0.08, 0.036, 1.65, 'white', j === 2 ? 'lit#ff4525' : 'lit#26e695')
    b.sign('myPORT', x, 0.91, 12.98, 0.32, 0.13)
    for (let k = 0; k < 36; k++)
      if (Math.sin(k * 87) > 0.1)
        b.box(
          x + ((k % 6) - 2.5) * 0.034,
          1.126,
          12.6 + Math.floor(k / 6) * 0.034,
          0.03,
          0.015,
          0.03,
          'white',
        )
  }
  for (let j = -1; j <= 1; j += 2) {
    b.cyl(j * 3, 1.6, 26, 0.057, 3.2, metal, 'metal', true)
    b.cyl(j * 3, 3.26, 26, 1.11, 0.1, metal, 'metal')
  }
  b.sign('LOW ZONE     ↑     HIGH ZONE   →', 0, 3.4, 11.9, 6, 0.54)
}
const tan = '#b1906b'
export function Lobby({ cut }: { cut: boolean }) {
  const panes = useRef<T.Group>(null!),
    wings = useRef<T.Group>(null!)
  useFrame(({ clock }) => {
    panes.current.children.forEach((o) => (o.scale.x = 1 - motion.gate * 0.99))
    wings.current.children.forEach(
      (o, i) => (o.rotation.y = i < 2 ? clock.elapsedTime * 0.36 : (i === 2 ? 1 : -1) * motion.entry * 1.4),
    )
  })
  return (
    <>
      <Model make={(b) => lobby(b, cut)} deps={[cut]} />
      <group ref={panes} position-z={12}>
        {Array.from({ length: 5 }, (_, j) => (
          <mesh position={[j * 2 - 4, 0.88, 0]} key={j}>
            <boxGeometry args={[1.6, 0.82, 0.09]} />
            <meshStandardMaterial transparent opacity={0.42} color="#71a1b5" />
          </mesh>
        ))}
      </group>
      <group ref={wings} position-z={26}>
        {[-3, 3, -2, 2].map((x, j) => (
          <group key={j} position-x={x}>
            <Model
              make={(b) => {
                if (j < 2)
                  for (let i = 0; i < 3; i++)
                    b.at(0, 0, 0, (i * 2 * pi) / 3, () =>
                      b.box(0.51, 1.55, 0, 0.99, 3.1, 0.05, 'white', 'glass'),
                    )
                else {
                  b.box(j === 2 ? 1 : -1, 1.57, 0, 2, 3.14, 0.09, 'white', 'glass')
                  b.cyl(j === 2 ? 1.84 : -1.84, 1.42, 0.09, 0.039, 0.94, metal, 'metal')
                }
              }}
            />
          </group>
        ))}
      </group>
    </>
  )
}
export function Retail({ cut }: { cut: boolean }) {
  return (
    <Model
      deps={[cut]}
      make={(b) => {
        b.box(0, -0.1, 0, 64, 0.2, 52, 'white', 'marble')
        glazing(b, 64, 52, 4.25)
        if (!cut) b.box(0, 4.3, 0, 64, 0.15, 52, 'white')
        for (let j = 0; j < 2; j++)
          b.at(0, 0, 0, pi * j, () => {
            for (let i = -2; i <= 2; i++) {
              b.at(i * 11, 0, -18, pi, () => {
                b.wall(0, 1.35, 4, 9, 2.7, 0.16, '#ede6da')
                b.sign(
                  ['ATELIER', 'GALLERY', 'CAFE', 'STUDIO', 'MARKET'][i + 2],
                  0,
                  2.08,
                  3.88,
                  4,
                  0.61,
                  dark,
                  '#ffe6c1',
                  pi,
                )
                b.wall(0, 0.53, 1, 6, 1.06, 0.94, tan, 'wood')
                for (let k = -2; k <= 2; k++) {
                  stool(b, k, -0.16)
                  if (i !== 0) b.orb(k, 1.36, 1, 0.48, 0.57, 0.42, i % 2 ? '#7d998c' : '#9b7c55', 'shiny')
                }
                if (!i) espresso(b, 0, 1.06, 1)
              })
            }
            lounge(b, 21, 1)
            planter(b, 26, 0, 0, 3, 5)
          })
      }}
    />
  )
}
