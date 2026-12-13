import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Group } from 'three'
import { motion } from '../controls/CameraRig'
import { Curtain } from './HallmarkExterior'
import { espresso, microwave, stool } from './FurnitureLibrary'
import { Model, pi, random, type Draw } from './kit'
function stock(b: Draw) {
  const rand = random(3248)
  const colors = ['#f5b529', '#ac2d23', '#47944f', '#d3633c', '#f8da78', '#7dc7e6', '#5b4b84', '#dcdfe4']
  for (let j = -6; j <= 6; j++) {
    b.at(j * 1.88, 0, -3, 0, () => {
      b.wall(0, 1.24, 0, 1.86, 2.48, 0.98, '#243841')
      b.box(0, 1.28, 0.71, 1.7, 2.1, 0.06, 'white', 'glass')
      b.box(0.7, 1.1, 0.77, 0.04, 0.75, 0.06, '#565d62', 'metal')
      for (const s of [-1, 1]) b.box(0.84 * s, 1.24, 0.52, 0.047, 2.14, 0.06, 'white', 'lit#bdedff')
      for (let k = 0; k < 6; k++) {
        b.box(0, 0.22 + k * 0.34, 0.48, 1.7, 0.038, 0.36, '#d2d5d4')
        for (let i = 0; i < 10; i++) {
          const c = colors[(j + 8 + Math.floor(i / 5) + k) % 8],
            x = (i - 4.5) * 0.15,
            y = 0.37 + k * 0.34
          b.cyl(x, y, 0.55, 0.059, 0.231, c, 'shiny')
          b.cyl(x, y + 0.125, 0.55, 0.045, 0.019, '#e2dcca', 'metal')
          b.cyl(x, y, 0.55, 0.061, 0.044, '#ffe8c9')
        }
      }
    })
  }
  for (let j = -3; j <= 3; j++) {
    if (!j) continue
    b.at(j * 3, 0, 2.1, pi / 2, () => {
      b.wall(0, 0.78, 0, 5, 1.56, 0.62, '#edf0ed')
      for (const s of [-1, 1])
        for (let k = 0; k < 5; k++) {
          b.box(0, 0.16 + k * 0.31, 0.36 * s, 5, 0.057, 0.42, k % 2 ? '#23659c' : '#f69a27')
          for (let j = -3; j <= 3; j++)
            b.sign(
              '12.000',
              j * 0.706,
              0.16 + k * 0.31,
              0.575 * s,
              0.133,
              0.046,
              '#f3eee1',
              '#191c1a',
              s < 0 ? pi : 0,
            )
          for (let i = 0; i < 18; i++) {
            const c = colors[Math.floor(i / 3 + k + j + rand() + 8) % 8]
            if (k === 2)
              b.shape(
                'cone',
                [(i - 8.5) * 0.266, 0.3 + k * 0.31, 0.432 * s],
                [0.23, 0.228, 0.23],
                c,
                'matte',
                [pi, 0, 0],
              )
            else
              b.box(
                (i - 8.5) * 0.266,
                0.31 + k * 0.31,
                0.433 * s,
                0.236,
                0.24,
                0.169,
                'white',
                'snack' + ((Math.floor(i / 3) + k + j + 6) % 6),
                false,
                rand() * 0.085 - 0.042,
              )
            if (k === 2) b.cyl((i - 8.5) * 0.266, 0.424 + k * 0.31, 0.432 * s, 0.117, 0.012, '#f9d291')
          }
        }
    })
  }
  for (const side of [-1, 1])
    for (let i = 1; i <= 3; i++) {
      b.shade(side * i * 3, 0.02, 2.1, 2.24, 8.61)
      b.at(side * i * 3, 0, 4.59, 0, () => {
        b.box(0, 1.84, 0, 0.053, 0.62, 0.05, '#899da8', 'metal')
        b.sign(['SNACKS', 'NOODLES', 'BISCUITS'][i - 1], 0, 2.08, 0.04, 0.99, 0.26, '#087ca5', 'white')
      })
    }
  b.wall(-5, 0.52, 6.56, 5.5, 1.04, 0.96, '#c3b8a9', 'wood')
  b.box(-5, 1.05, 6.56, 5.7, 0.07, 1.07, 'white', 'marble')
  b.box(-3.7, 1.31, 6.55, 0.55, 0.39, 0.12, '#22323b')
  b.sign('GS25', -3.7, 1.31, 6.62, 0.45, 0.27, '#0a7eb2', 'white')
  b.box(-3.1, 1.14, 6.7, 0.17, 0.15, 0.21, '#172830')
  b.box(-4.33, 1.58, 6.8, 0.045, 1.1, 0.44, 'white', 'glass')
  espresso(b, -6.93, 1.1, 6.5)
  microwave(b, -5.96, 1.1, 6.53)
  b.box(-5, 1.52, 6.52, 0.78, 0.8, 0.68, '#ffce77', 'glass')
  for (let j = 0; j < 3; j++) {
    b.box(-5, 1.12 + 0.26 * j, 6.55, 0.77, 0.031, 0.65, '#8c958e', 'metal')
    for (let k = -1; k <= 1; k++) b.orb(-5 + k * 0.22, 1.21 + 0.26 * j, 6.65, 0.2, 0.15, 0.19, '#ffdfb6')
  }
  b.cyl(-7.55, 1.3, 6.6, 0.105, 0.42, 'white')
  b.wall(8, 0.94, 8.88, 9, 0.12, 0.6, '#e2c194', 'wood')
  for (let j = 4; j <= 12; j++) stool(b, j, 8.19)
  for (let z = -2; z < 9; z += 2) b.box(0, 3.86, z, 26, 0.08, 0.16, 'white', 'lit#eaf9ff')
}
export function TheMettAndGS25({ time, walk }: { time: number; walk: boolean }) {
  const doors = useRef<Group>(null!),
    steam = useRef<Group>(null!)
  useFrame(({ clock }) => {
    steam.current?.children.forEach((p, i) => {
      const age = (clock.elapsedTime * 0.64 + i * 0.197) % 1
      p.position.set(-5 + Math.sin(age * 4 + i) * 0.13, 1.93 + age * 0.48, 14.55)
      p.scale.setScalar(0.05 + 0.12 * age)
    })
  })
  useFrame(() =>
    doors.current.children.forEach((o, i) => (o.position.x = (i ? 1 : -1) * (0.91 + motion.store * 1.68))),
  )
  return (
    <group position={[0, 0, 77]} rotation-y={Math.PI}>
      <Curtain mett time={time} />
      <Model
        make={(b) => {
          b.wall(0, 2.8, -10.8, 44, 5.6, 13.5, '#385260')
          b.box(0, 5.16, 6.8, 44, 2.21, 21.5, '#a6b4b6', 'metal')
          for (const s of [-1, 1]) {
            b.wall(18 * s, 2, 6.8, 8, 4, 21.5, '#466474', 'shiny')
            b.wall(s * 7.88, 1.98, 17.5, 12.18, 3.94, 0.07, '#d6ebf4', 'glass')
            for (let j = 2; j < 15; j += 2) b.box(j * s, 2, 17.52, 0.064, 4, 0.07, '#526570', 'metal')
            b.sign('1 + 1', s * 2.95, 1.33, 17.56, 1.26, 0.83, '#f08b26', 'white')
          }
          b.box(0, 4.49, 17.6, 28, 1, 0.32, 'white', 'lit#0974bd')
          b.box(0, 3.93, 17.6, 28, 0.13, 0.32, 'white', 'lit#ff8824')
          b.sign('GS25', 0, 4.52, 17.8, 5.1, 1.12, '#0873b6', 'white')
          for (let x = -13; x < 14; x += 2)
            for (let z = -3; z < 17; z += 2) b.box(x, 0.006, z + 1, 2, 0.024, 2, 'white', 'tile')
          if (walk) b.at(0, 0, 8, 0, () => stock(b))
        }}
        deps={[walk]}
      />
      {walk && (
        <group ref={steam}>
          {[0, 1, 2, 3, 4].map((i) => (
            <mesh key={i}>
              <sphereGeometry args={[0.48, 8, 6]} />
              <meshBasicMaterial transparent depthWrite={false} opacity={0.12} color="white" />
            </mesh>
          ))}
        </group>
      )}
      <group ref={doors} position-z={17.6}>
        {[-1, 1].map((i) => (
          <Model
            key={i}
            make={(b) => {
              b.box(0, 1.92, 0, 1.8, 3.84, 0.08, '#9bbed1', 'glass')
              b.box(-i * 0.86, 1.92, 0, 0.07, 3.84, 0.09, '#334656')
              b.sign('GS25', 0, 1.36, 0.06, 1.1, 0.35, '#0873b6', 'white')
            }}
          />
        ))}
      </group>
    </group>
  )
}
