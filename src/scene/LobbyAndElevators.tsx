import { identity } from './Identity'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { useFrame } from '@react-three/fiber'
import { useRef, useMemo, useEffect } from 'react'
import * as T from 'three'
import { motion } from '../controls/CameraRig'
import { level, liftX, zone } from '../model'
import { Model, pi, random, paint, type Draw } from './kit'
import { lounge, tree, chair, espresso, stool, planter } from './FurnitureLibrary'
import { sides } from './HallmarkExterior'
const metal = '#a7b0b5',
  dark = '#233544'
function concourse(b: Draw, floor: number, cut: boolean) {
  const lobby = floor === 1
  const shell = '#d4bfb0'
  const bronze = '#41352f'
  for (let j = 0; j < 10; j++) {
    const x = liftX(j)
    b.box(x, 0.003, 6.65, 2.657, 0.016, 3.036, '#dfc9ba', 'travertine')
    if (!cut) {
      b.box(x, 2.693, 6.65, 2.653, 0.114, 3.04, '#f5e5d6')
      b.box(x, 2.632, 6.65, 0.164, 0.017, 2.91, '#291f19')
      for (let k = -1; k <= 1; k++) {
        b.cyl(x, 2.618, 6.65 + k * 0.814, 0.051, 0.016, '#cec3ab', 'metal')
        b.cyl(x, 2.608, 6.65 + k * 0.814, 0.031, 0.01, 'white', 'lit#ffefda')
      }
      for (const z of [5.28, 8.06]) b.box(x, 2.608, z, 2.663, 0.033, 0.061, 'white', 'lit#ffdfaf')
    }
    if ((lobby && Math.abs(Math.abs(x) - 5.32) < 2.1) || (!lobby && (Math.abs(x) < 2 || Math.abs(x) > 10)))
      continue
    b.wall(x, 1.315, 8.169, 2.658, 2.63, 0.136, shell, 'stone')
    for (const y of [0.847, 2.184]) b.box(x, y, 8.091, 2.654, 0.006, 0.022, '#867267')
    b.box(x, 0.068, 8.074, 2.65, 0.122, 0.056, bronze, 'steel')
    b.box(x, 2.338, 8.092, 2.65, 0.008, 0.014, '#9f8e79')
    for (const side of [-1, 1])
      b.box(x + side * 1.28, 1.311, 8.066, 0.03, 2.622, 0.042, 'white', 'lit#ffdea8')
    if (j === 2 || j === 7) {
      b.box(x, 1.291, 8.077, 1.176, 2.554, 0.085, bronze, 'metal')
      b.box(x, 1.219, 8.01, 1.003, 2.405, 0.121, '#5a453a', 'steel')
      b.cyl(x + 0.385, 1.123, 7.891, 0.024, 0.408, '#dbc9a7', 'metal')
    }
  }
}

function liftBank(b: Draw, floor: number, cut: boolean) {
  b.wall(0, 1.37, 0, 26.6, 2.74, 2.3, dark)
  for (const s of [-1, 1])
    b.at(0, 0, 0, s > 0 ? 0 : pi, () => {
      if (floor === 1 || floor > 5) concourse(b, floor, cut)
      b.box(0, 2.664, 5.009, 26.6, 0.142, 0.344, '#3b352e')
      b.box(0, 2.656, 5.187, 26.6, 0.027, 0.023, 'white', 'lit#ffdfac')
      for (let x = -13.1; x < 13.31; x += 2.66) {
        b.shade(x + 1.13, 0, 5.11, 4.47, 1.66)
        b.box(x, 0.082, 5.18, 0.412, 0.163, 0.04, '#645e54', 'metal')
        b.box(x, 1.388, 5.193, 0.022, 2.43, 0.04, '#c6a269', 'metal')
      }
      if (floor === 1) {
        for (let i = 0; i < 20; i++)
          b.box((i - 9.5) * 1.33, 4.674, 4.86, 1.319, 4.042, 0.58, '#b09c88', 'stone')
        b.box(0, 3.08, 5.18, 26.6, 0.14, 0.065, '#ae8d57', 'metal')
        b.box(0, 4.796, 5.18, 26.6, 0.04, 0.065, '#ae8d57', 'metal')
      }
      b.wall(0, 1.33, 2.31, 26.6, 2.66, 0.16, '#c4c1bb', 'metal')
      for (let j = 0; j <= 10; j++) b.wall((j - 5) * 2.66, 1.34, 3.6, 0.14, 2.68, 2.72, '#938c80', 'metal')
      for (let j = 0; j < 10; j++) {
        const i = s === 1 ? j : 19 - j
        b.at(liftX(j), 0, 0, 0, () => {
          b.box(0, 0.043, 4.94, 1.82, 0.075, 0.43, '#473f3c', 'metal')
          b.box(0, 1.53, 2.41, 2.27, 1.74, 0.041, '#8498a6', 'shiny')
          for (const side of [-1, 1]) {
            b.wall(side * 1.129, 1.31, 5, 0.402, 2.62, 0.35, '#d8beab', 'stone')
            b.box(side * 1.024, 1.324, 5.189, 0.041, 2.628, 0.017, 'white', 'lit#ffefcd')
            b.box(side * 0.949, 1.307, 5.183, 0.089, 2.62, 0.035, '#45372e', 'steel')
            b.box(side * 0.928, 1.16, 5.06, 0.055, 2.32, 0.2, '#524236', 'metal')
            b.beam([side * 1.14, 0.96, 2.6], [side * 1.14, 0.96, 4.83], 0.027, metal)
          }
          b.beam([-1.13, 0.95, 2.61], [1.13, 0.95, 2.61], 0.035, metal)
          b.box(0, 2.5, 5, 2.65, 0.39, 0.34, '#41372f', 'steel')
          b.sign('▲   ' + level(floor), 0, 2.5, 5.19, 0.62, 0.23, '#12202a', '#ffd575')
          b.sign(zone(i), 1.191, 1.62, 5.21, 0.274, 0.128)
          b.box(1.169, 0.586, 5.229, 0.153, 1.16, 0.135, '#685545', 'steel')
          b.shape('bevel', [1.164, 1.234, 5.273], [0.206, 0.377, 0.085], '#282321', 'shiny', [-0.232, 0, 0])
          b.shape('plane', [1.164, 1.239, 5.321], [0.17, 0.317, 1], 'white', 'code', [-0.232, 0, 0])
          b.box(1.16, 1.062, 5.32, 0.122, 0.009, 0.018, 'white', 'lit#3e9efa')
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
  const brushed = useMemo(
    () =>
      paint(256, 512, (c) => {
        const r = random(1045)
        const g = c.createLinearGradient(0, 0, 0, 512)
        for (const [offset, color] of [
          [0, '#67564c'],
          [0.08, '#e3dacf'],
          [0.23, '#c8c6c1'],
          [0.63, '#a4988c'],
          [0.84, '#f3eee6'],
          [1, '#c6beb4'],
        ] as const)
          g.addColorStop(offset, color)
        c.fillStyle = g
        c.fillRect(0, 0, 256, 512)
        for (let k = 0; k < 4800; k++) {
          c.fillStyle = r() > 0.5 ? '#ffffff11' : '#150f0912'
          c.fillRect(r() * 327 - 71, r() * 512, 16 + r() * 77, 0.69)
        }
      }),
    [],
  )
  useEffect(() => () => brushed.dispose(), [brushed])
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
      {!cut && floor >= 6 && <MarbleReflection corridor />}
      <Model make={(b) => liftBank(b, floor, cut)} deps={[floor, cut]} />
      <instancedMesh ref={doors} args={[undefined, undefined, 40]} frustumCulled={false}>
        <boxGeometry args={[0.907, 2.31, 0.09]} />
        <meshStandardMaterial
          map={brushed}
          color="#9f7b67"
          metalness={0.89}
          roughness={0.202}
          envMapIntensity={1.76}
        />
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
      const tallBay = h === 2.75 && i < 2
      b.box(
        tallBay ? (i === 0 ? -5 : 5) : 0,
        h - 0.09,
        0,
        tallBay ? span - 10 : span,
        0.18,
        0.16,
        dark,
        'metal',
      )
    },
    b,
  )
}
function lobby(b: Draw, cut: boolean) {
  const bronze = '#3b302a',
    armor = '#7d7064',
    darkBronze = '#211b18'
  for (let i = -30; i <= 30; i += 4)
    for (let j = -25; j <= 25; j += 2) {
      b.box(i, -0.07, j, 3.998, 0.14, 1.997, '#f8eee6', 'travertine', false, (i + j) % 4 ? 0 : pi)
    }
  glazing(b, 64, 52, 6.85)
  if (!cut) {
    b.box(0, 5.09, 0, 64, 0.26, 52, '#ebdfd0')
    for (let x = -30; x <= 30; x += 3) {
      b.box(x, 4.948, 0, 0.201, 0.032, 51.8, '#231f19')
      b.box(x + 1.48, 4.956, 0, 0.012, 0.013, 51.8, '#796b5f')
      for (let i = -23; i < 32; i += 3) {
        b.cyl(x, 4.932, i, 0.078, 0.043, armor, 'metal')
        b.cyl(x, 4.909, i, 0.049, 0.014, 'white', 'lit#ffdfaf')
      }
    }
    for (let x = -28; x <= 28; x += 8)
      for (let i = 0; i < 3; i++) b.box(x + i * 0.083, 4.943, 20, 0.047, 0.04, 8, '#423931')
  }
  for (const s of [-1, 1]) {
    for (const z of [-16, 0, 18]) {
      lounge(b, s * 22, z)
      b.cyl(s * 25, 0.5, z, 0.612, 1, '#433c38', 'stone', true)
      tree(b, s * 25, 1, z, 3.46)
    }
    b.wall(20 * s, 2.44, 12, 24, 4.88, 0.24, '#b3a08b', 'stone')
    for (let j = 0; j < 10; j++)
      for (let i = 0; i < 4; i++) {
        b.box(s * (9.2 + 2.4 * j), 0.6 + i * 1.2, 12.144, 2.392, 1.193, 0.048, '#fff4ec', 'stone')
      }
    b.box(s * 20, 4.855, 12.27, 24, 0.061, 0.155, 'white', 'lit#ffd49a')
    b.box(s * 20, 0.075, 12.182, 24, 0.15, 0.05, bronze, 'steel')
    b.sign(s < 0 ? 'L29' : 'L16', s * 8.5, 2.15, 12.19, 0.48, 0.288, 'transparent', '#29221b')
    b.sign(s < 0 ? 'L17' : 'L01', s * 8.5, 1.89, 12.19, 0.48, 0.288, 'transparent', '#29221b')
    for (const x of [3.45, 7.97]) {
      b.wall(s * x, 1.895, 12, 0.36, 3.79, 0.61, bronze, 'steel')
      b.shape('bevel', [s * x, 1.89, 12.323], [0.38, 3.78, 0.139], '#534339', 'steel')
      b.box(s * (x - 0.172), 1.89, 12.397, 0.013, 3.78, 0.018, '#cba579', 'metal')
      b.box(s * (x + 0.172), 1.89, 12.397, 0.011, 3.78, 0.017, '#a38764', 'metal')
    }
    b.at(9.25 * s, 0, 13.13, 0, () => {
      b.shade(0, 0, 0, 2.48, 2.54)
      b.cyl(0, 0.319, 0, 0.448, 0.638, '#36322d', 'stone', true)
      b.cyl(0, 0.65, 0, 0.451, 0.025, '#2b2722')
      const rng = random(412)
      for (let j = 0; j < 27; j++) {
        b.at(0, 0, 0, j * 2.4, () => {
          const h = 0.53 + rng() * 0.746,
            d = 0.18 + rng() * 0.55
          b.beam([0, 0.62, 0.01], [0, 0.62 + h * 0.53, d * 0.63], 0.012, '#434720', 'matte')
          b.shape(
            'blade',
            [0, 0.62 + h * 0.73, d * 0.78],
            [0.231, h * 0.8, d * 0.64],
            ['#4a6a31', '#607934', '#304a1c'][j % 3],
            'botanical',
            [0.19 + d * 0.89, 0, 0.22],
          )
        })
      }
    })
    b.box(s * 5.71, 3.739, 10.19, 4.3, 0.151, 4.11, '#40332c', 'metal')
    b.box(s * 5.71, 3.79, 12.27, 4.41, 0.18, 0.2, bronze, 'metal')
    for (const x of [3.78, 7.62]) b.box(s * x, 3.65, 10.2, 0.038, 0.055, 4.22, 'white', 'lit#ffdb9a')
    // Satin metal gates with sloping scanner housings and hinged glass leaves.
    for (let i = 0; i < 4; i++) {
      const x = s * (3.861 + i * 1.23)
      b.shade(x, 0, 13.2, 0.91, 3.7)
      for (const z of [12.36, 14.04]) {
        b.shape('polishedPost', [x, 0.512, z], [0.216, 1.024, 0.216], '#c7b7a3', 'chrome', [0, 0, 0], true)
        b.cyl(x, 0.984, z, 0.112, 0.021, '#aa9579', 'metal')
        b.cyl(x, 0.131, z, 0.111, 0.018, '#51463f', 'metal')
        b.cyl(x, 0.075, z, 0.121, 0.089, armor, 'metal')
        b.shape('bevel', [x, 1.03, z], [0.226, 0.085, 0.232], armor, 'steel', [0.22, 0, 0])
      }
      b.wall(x, 0.915, 13.2, 0.227, 0.21, 1.62, bronze, 'metal')
      b.box(x, 0.522, 13.2, 0.042, 0.605, 1.62, '#b8aaa1', 'glass')
      b.shape('bevel', [x, 1.056, 13.2], [0.242, 0.087, 1.59], darkBronze, 'shiny')
      b.shape('bevel', [x, 1.096, 13.85], [0.177, 0.027, 0.293], '#12262b', 'shiny', [0.094, 0, 0])
      b.box(x, 1.113, 13.733, 0.114, 0.005, 0.022, 'white', i === 0 ? 'lit#e64e32' : 'lit#77deb6')
      for (let k = 0; k < 36; k++)
        if (Math.sin(k * 87) > 0.1)
          b.box(
            x + ((k % 6) - 2.5) * 0.015,
            1.114,
            13.753 + Math.floor(k / 6) * 0.014,
            0.013,
            0.005,
            0.012,
            'white',
          )
    }
  }
  b.wall(0, 1.93, 12, 6.59, 3.86, 0.24, bronze)
  b.box(0, 1.89, 12.285, 6.43, 3.78, 0.075, 'white', 'goldWash')
  for (let j = -16; j <= 16; j++) {
    b.box(j * 0.197, 1.91, 12.403, 0.061, 3.82, 0.175, '#483e38', 'metal')
    b.box(j * 0.197, 1.91, 12.496, 0.046, 3.82, 0.019, '#756860', 'steel')
    b.box(j * 0.197 + 0.028, 1.91, 12.5, 0.009, 3.814, 0.01, '#c9aa81', 'metal')
  }
  if (!cut) {
    b.box(0, 4.376, 12.227, 16.28, 1.16, 0.48, 'white', 'goldWash')
    for (let j = -41; j <= 41; j++) b.box(j * 0.196, 4.391, 12.525, 0.068, 1.132, 0.123, '#705744', 'steel')
    b.box(0, 3.788, 12.528, 16.3, 0.175, 0.265, darkBronze, 'metal')
    b.box(0, 4.936, 12.58, 16.3, 0.031, 0.11, 'white', 'lit#fff4de')
    b.box(0, 3.858, 12.671, 16.3, 0.014, 0.015, '#caa984', 'metal')
    b.box(0, 4.92, 12.473, 16.3, 0.036, 0.12, 'white', 'lit#ffe1ad')
  }
  identity(b, 0, 2.31, 12.555, 1.93, true)
  for (const s of [-1, 1]) {
    b.at(2.585 * s, 0, 13.34, 0, () => {
      b.shade(0, 0, 0, 2.35, 2.22)
      b.cyl(0, 0.279, 0, 0.303, 0.558, '#2b2923', 'metal', true)
      b.cyl(0, 0.566, 0, 0.31, 0.04, '#312b24')
      const r = random(s === 1 ? 3933 : 814)
      for (let j = 0; j < 13; j++) {
        const x = (r() - 0.5) * 0.59,
          z = (r() - 0.5) * 0.54,
          h = 1.24 + r() * 0.92
        b.beam([x * 0.31, 0.56, z * 0.31], [x, h, z], 0.019, '#564636', 'matte')
        for (let i = 0; i < 32; i++) {
          const a = 2.4 * i + r(),
            tilt = (r() - 0.74) * 1.53,
            length = 0.26 + r() * 0.224
          b.at(x, h - i * 0.012, z, a, () =>
            b.shape(
              'blade',
              [0, Math.sin(tilt) * length * 0.5, Math.cos(tilt) * length * 0.5],
              [0.065, length, length * 0.91],
              ['#374723', '#788643', '#435b2f', '#6c7937'][i % 4],
              'botanical',
              [pi / 2 - tilt, 0, 0],
            ),
          )
        }
      }
    })
  }
  b.at(0, 0, 15.42, 0, () => {
    b.shade(0, 0, 0, 6.8, 2.22)
    b.shade(0, 0.001, 0, 5.5, 1.668)
    b.wall(0, 0.524, 0, 3.714, 0.935, 0.679, '#342e27')
    b.box(0, 0.045, 0.277, 3.68, 0.09, 0.175, '#30271f', 'steel')
    b.box(0, 0.082, 0.372, 3.64, 0.015, 0.018, 'white', 'lit#ffdd98')
    for (const [x, w, y, h] of [
      [-1.581, 0.613, 0.63, 1.083],
      [-0.796, 0.943, 0.79, 0.76],
      [-0.236, 0.157, 0.79, 0.76],
      [-0.716, 1.111, 0.247, 0.32],
      [0.488, 1.27, 0.548, 0.921],
      [1.515, 0.771, 0.63, 1.083],
    ]) {
      b.box(x, y, 0.327, w - 0.006, h - 0.006, 0.161, 'white', 'breccia')
    }
    b.box(0.49, 1.079, 0.318, 1.27, 0.129, 0.191, '#3c3430', 'steel')
    b.box(0.49, 1.158, 0.278, 1.3, 0.038, 0.31, bronze, 'metal')
    for (const s of [-1, 1]) {
      b.box(s * 1.812, 0.632, -0.24, 0.17, 1.088, 0.965, 'white', 'breccia')
      b.box(s * 1.815, 1.18, -0.19, 0.196, 0.036, 1.102, 'white', 'breccia')
      b.at(s * 0.569, 0, -0.54, pi, () => {
        b.box(0, 0.74, 0, 1.05, 0.067, 0.715, '#745944', 'wood')
        b.cyl(0, 0.936, -0.181, 0.024, 0.32, metal, 'metal')
        b.shape('bevel', [0, 1.151, -0.145], [0.55, 0.31, 0.062], '#242426', 'matte', [-0.072, 0, 0])
        b.shape('plane', [0, 1.151, -0.111], [0.523, 0.285, 1], 'white', 'document', [-0.072, 0, 0])
        b.box(0, 0.795, 0.133, 0.39, 0.031, 0.14, dark)
        chair(b, 0, 0.717, pi)
      })
    }
  })
  for (let j = -1; j <= 1; j += 2) {
    b.cyl(j * 3, 1.6, 26, 0.057, 3.2, metal, 'metal', true)
    b.cyl(j * 3, 3.26, 26, 1.11, 0.1, metal, 'metal')
  }
  b.box(0, 3.4, 26, 8, 0.34, 0.26, '#b18854', 'metal')
  for (const x of [-4, -2, 2, 4]) b.box(x, 3.26, 26, 0.093, 6.59, 0.13, '#48392d', 'metal')
  b.box(0, 5.04, 26, 7.96, 3.12, 0.059, 'white', 'glass')
  for (const j of [-1, 1]) b.wall(j * 3.05, 1.59, 25.31, 0.12, 3.18, 0.18, metal, 'metal')
}
const tan = '#b1906b'
function MarbleReflection({ corridor = false }: { corridor?: boolean }) {
  const plane = useMemo(() => {
    const m = new Reflector(new T.PlaneGeometry(corridor ? 26.5 : 63.94, corridor ? 3 : 51.92), {
      textureWidth: 768,
      textureHeight: 512,
      clipBias: 0.001,
      multisample: 0,
      color: 0xaaaaaa,
    })
    const mat = m.material as T.ShaderMaterial
    mat.transparent = true
    mat.depthWrite = false
    mat.fragmentShader = mat.fragmentShader
      .replace('blendOverlay( base.rgb, color ), 1.0', corridor ? 'base.rgb, .324' : 'base.rgb, .274')
      .replace(
        'vec4 base = texture2DProj( tDiffuse, vUv );',
        `
      vec2 uv=vUv.xy/vUv.w;
      float polish=.00068+.00185*smoothstep(2.,12.,abs(vUv.w));
      uv.x+=.000113*sin(uv.y*249.+uv.x*13.);
      vec4 base=texture2D(tDiffuse,uv)*.25;
      for(int i=0;i<8;i++){
        float a=float(i)*2.4;
        vec2 delta=vec2(.66*cos(a),1.48*sin(a))*polish;
        base+=texture2D(tDiffuse,uv+delta)*.09375;
      }`,
      )
    m.rotation.x = -pi / 2
    m.position.y = corridor ? 0.014 : 0.006
    m.raycast = () => {}
    return m
  }, [corridor])
  useEffect(
    () => () => {
      plane.geometry.dispose()
      plane.dispose()
    },
    [plane],
  )
  useFrame(({ camera }) => {
    const { x, z } = camera.position
    if (corridor) {
      plane.visible = Math.abs(x) < 14.75 && Math.abs(Math.abs(z) - 6.65) < 3.1
      plane.position.z = Math.sign(z) * 6.65
    } else plane.visible = Math.abs(x) < 36 && Math.abs(z) < 32
  })
  return <primitive object={plane} />
}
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
      {!cut && <MarbleReflection />}
      <Model make={(b) => lobby(b, cut)} deps={[cut]} />
      <group ref={panes} position-z={13.24}>
        {Array.from({ length: 6 }, (_, j) => (
          <mesh position={[(j < 3 ? 1 : -1) * (4.476 + (j % 3) * 1.23), 0.68, 0]} key={j}>
            <boxGeometry args={[1.03, 0.752, 0.046]} />
            <meshStandardMaterial
              transparent
              opacity={0.135}
              metalness={0.28}
              roughness={0.126}
              depthWrite={false}
              color="#a2c2be"
            />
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
