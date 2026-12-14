import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Group } from 'three'
import { motion } from '../controls/CameraRig'
import { Curtain } from './HallmarkExterior'
import { espresso, microwave, stool, planter } from './FurnitureLibrary'
import { Model, pi, random, type Draw } from './kit'
const ink = '#25282e',
  blue = '#205b8e',
  edge = '#4c5055'
function print(b: Draw, key: string, x: number, y: number, z: number, w: number, h: number, a = 0) {
  b.shape('plane', [x, y, z], [w, h, 1], 'white', 'retail:' + key, [0, a, 0])
}
// Product silhouettes, price rails and three kinds of warm food. Keep
// the stock instanced even at the eye-level checkout.
function impulseRack(b: Draw, x: number, y: number, section: number) {
  const r = random(293 + section)
  for (let i = 0; i < 10; i++) {
    const cx = x + (i - 4.5) * 0.115
    const flavor = Math.floor((i + section) / 3) % 6
    const h = 0.123 + 0.037 * r()
    if (section % 2) {
      b.shape('bevel', [cx, y + 0.024 + h / 2, 0.566], [0.102, h, 0.097], '#fff6dc', 'snack' + flavor, [
        0,
        (r() - 0.5) * 0.11,
        0,
      ])
    } else {
      const color = ['#b42b2a', '#ce8a38', '#126755', '#196397', '#742f4e', '#d65228'][flavor]
      b.cyl(cx, y + 0.097, 0.585, 0.047, 0.139, color, 'shiny')
      b.cyl(cx, y + 0.166, 0.585, 0.043, 0.008, '#d2d1c8', 'steel')
      b.cyl(cx, y + 0.041, 0.585, 0.048, 0.008, '#f7edcf', 'steel')
      b.cyl(cx, y + 0.136, 0.585, 0.0475, 0.012, '#fcdeb3')
      b.shape('plane', [cx, y + 0.09, 0.633], [0.078, 0.054, 1], 'white', 'retail:logo')
    }
  }
}
function warmCase(b: Draw, x: number, y: number, kind: number, row: number) {
  const r = random(436 + kind * 7 + row)
  b.box(x, y + 0.029, 0.057, 0.965, 0.016, 0.497, '#e7d2aa')
  b.box(x, y + 0.052, 0.303, 0.984, 0.056, 0.026, '#a9a195', 'steel')
  const label = ['BÁNH BAO  ·  18K', 'GÀ RÁN  ·  25K', 'HOT DOG  ·  22K'][kind]
  b.sign(label, x, y + 0.043, 0.388, 0.46, 0.088, '#882b1b', '#fff1b6')
  for (let k = -2; k <= 2; k++) {
    if (k === 2 && row === 1 && kind !== 0) continue
    b.at(x + k * 0.179 + (r() - 0.5) * 0.021, y + 0.038, 0.092 + r() * 0.05, (r() - 0.5) * 0.38, () => {
      b.shade(0, 0.001, 0, 0.201, 0.222)
      if (kind === 0) {
        b.orb(0, 0.056, 0, 0.148, 0.114, 0.146, '#ffe8bc')
        for (let i = 0; i < 6; i++)
          b.at(0, 0, 0, (i * pi) / 3, () => b.orb(0, 0.083, 0.032, 0.045, 0.067, 0.07, '#fff4da'))
        b.orb(0, 0.113, 0, 0.026, 0.012, 0.025, row === 2 ? '#ce7560' : '#e6b970')
      } else if (kind === 1) {
        b.beam([-0.054, 0.12, 0], [0.037, 0.049, 0.038], 0.014, '#fae0b2', 'matte')
        b.orb(-0.058, 0.126, 0, 0.057, 0.032, 0.052, '#fff0bd')
        b.orb(0.017, 0.053, 0.021, 0.129, 0.093, 0.139, '#bd5712')
        for (let l = 0; l < 14; l++)
          b.shape(
            'leaf',
            [(r() - 0.36) * 0.102, 0.063 + 0.031 * r(), (r() - 0.29) * 0.113],
            [0.042, 0.038, 0.047],
            l % 2 ? '#f2aa42' : '#df7819',
            'leaf',
          )
      } else {
        for (const s of [-1, 1]) b.orb(s * 0.032, 0.043, 0, 0.076, 0.087, 0.224, '#fab953')
        b.orb(0, 0.075, 0, 0.054, 0.051, 0.237, '#a5351a')
        for (let i = 0; i < 7; i++)
          b.box(
            0,
            0.1,
            0.028 * (i - 3),
            0.049,
            0.009,
            0.009,
            '#ffe077',
            'matte',
            false,
            i % 2 ? 0.54 : -0.54,
          )
      }
    })
  }
}

function checkout(b: Draw) {
  b.at(-5.52, 0, 4.62, 0, () => {
    // Wet prep area and blue slatted wall behind the hot food service.
    b.wall(0, 1.94, -2.14, 6.86, 3.88, 0.12, '#568fb9')
    for (let i = -13; i <= 13; i++) b.box(i * 0.25, 1.94, -2.072, 0.008, 3.88, 0.02, '#b8d8e9')
    b.sign('HOME MADE KITCHEN & TASTY', -1.91, 2.06, -2.034, 2.48, 0.23, 'transparent', 'white')
    print(b, 'logo', 2.39, 2.17, -2.033, 1.21, 0.54)
    b.sign('Lifestyle Platform', 2.39, 1.816, -2.034, 1.17, 0.194, 'transparent', 'white')
    for (const s of [-1, 1]) {
      b.box(s * 0.97, 2.875, -1.3, 1.935, 1.005, 0.105, ink)
      b.cyl(s * 0.97, 3.684, -1.3, 0.026, 0.721, ink)
      print(b, s < 0 ? 'kitchen' : 'menu', s * 0.97, 2.875, -1.234, 1.882, 0.95)
    }
    b.wall(0, 0.448, -1.707, 6.5, 0.897, 0.754, '#77777a', 'steel')
    b.box(0, 0.921, -1.707, 6.52, 0.05, 0.78, 'white', 'marble')
    espresso(b, -2.65, 0.95, -1.62)
    microwave(b, 0.72, 0.95, -1.6)
    for (let i = 0; i < 8; i++)
      b.cyl(1.34 + i * 0.163, 1.162, -1.6, 0.065, 0.417, i % 2 ? '#faf8f1' : '#925331')
    b.shade(0, 0.023, 0, 8.77, 2.72)
    b.wall(0, 0.5, 0, 6.25, 1, 0.91, '#163353')
    b.box(0, 1.008, 0, 6.342, 0.066, 1.014, 'white', 'marble')
    for (let i = -2; i <= 2; i++) {
      const x = i * 1.237
      b.box(x - 0.61, 0.509, 0.513, 0.037, 0.926, 0.211, edge, 'steel')
      for (let j = 0; j < 4; j++) {
        const y = 0.105 + j * 0.219
        b.box(x, y, 0.557, 1.209, 0.028, 0.233, edge)
        b.box(x, y + 0.034, 0.656, 1.21, 0.044, 0.021, '#a9afae', 'steel')
        if (j >= 2) impulseRack(b, x, y, 2 * i + 6 + j)
        else print(b, 'goods' + ((j + i + 6) % 5), x, y + 0.13, 0.616, 1.187, 0.162)
        for (let k = -3; k < 4; k++) b.box(x + k * 0.157, y + 0.033, 0.672, 0.082, 0.033, 0.01, '#f5e9bc')
      }
    }
    for (const x of [-2.4, -1.12]) {
      b.box(x, 1.146, 0, 0.124, 0.22, 0.137, ink)
      b.shape('bevel', [x, 1.364, 0.049], [0.55, 0.365, 0.077], ink, 'shiny')
      print(b, 'logo', x, 1.366, 0.092, 0.382, 0.175)
      b.box(x, 1.201, 0.202, 0.151, 0.172, 0.15, '#eae5e2')
      b.sign('QR PAY', x, 1.239, 0.281, 0.13, 0.038, '#003f67', 'white')
      b.shape('plane', [x, 1.174, 0.282], [0.084, 0.084, 1], 'white', 'retail:scan')
      b.box(x + 0.42, 1.125, 0.11, 0.139, 0.182, 0.24, '#212026', 'shiny')
      b.box(x + 0.42, 1.154, 0.232, 0.084, 0.017, 0.012, 'white', 'lit#fa3026')
    }
    b.box(-0.47, 1.526, -0.04, 0.018, 0.97, 0.83, '#dfeee9', 'glass')
    for (const s of [-1, 1]) b.cyl(-0.47, 1.52, s * 0.38, 0.012, 0.98, edge, 'metal')
    for (let j = 0; j < 3; j++) {
      const x = 0.27 + j * 1.075
      b.box(x, 1.439, 0.012, 1.032, 0.8, 0.69, '#f7f8f5', 'glass')
      for (const s of [-1, 1]) b.box(x + s * 0.508, 1.443, 0.342, 0.023, 0.81, 0.032, edge, 'metal')
      for (let i = 0; i < 4; i++) {
        const y = 1.064 + i * 0.255
        b.box(x, y, 0.016, 1.048, 0.032, 0.72, '#77736c', 'steel')
        if (i === 3) continue
        b.box(x, y + 0.222, 0.335, 1.004, 0.015, 0.042, 'white', 'lit#ffe3a1')
        warmCase(b, x, y, (j + 2 - i) % 3, i)
      }
      for (const s of [-1, 1]) b.box(x + s * 0.498, 1.44, -0.303, 0.026, 0.814, 0.045, ink)
      b.box(x, 1.85, 0.029, 1.053, 0.086, 0.73, ink)
      b.box(x, 1.854, 0.401, 1.026, 0.009, 0.011, 'white', 'lit#ffe7ab')
    }
    for (let j = 0; j < 5; j++) b.cyl(-0.282, 1.198 + j * 0.035, -0.084, 0.078, 0.178, '#e6c79e')
  })
}
function shopfront(b: Draw) {
  // Dark fascia, blue returns, individually mounted face-lit letters.
  b.box(0, 5.46, 18.39, 28, 0.532, 2.166, '#514e51', 'metal')
  b.box(0, 4.473, 17.704, 28, 1.38, 0.46, '#362e32', 'metal')
  for (const x of [-9.24, 0, 9.24]) {
    b.box(x, 4.486, 17.974, 8.28, 0.313, 0.116, '#171c27', 'metal')
    print(b, 'logo', x, 4.49, 18.122, 2.24, 1.17)
    for (const s of [-1, 1]) {
      b.box(x + s * 2.949, 4.662, 18.062, 2.385, 0.127, 0.152, 'white', 'lit#0da9cf')
      b.box(x + s * 4.079, 4.416, 18.062, 0.126, 0.519, 0.152, 'white', 'lit#0da9cf')
    }
    b.sign('Lifestyle Platform', x - 2.91, 4.437, 18.047, 1.993, 0.214, 'transparent', '#dbdddd')
    b.sign('CONVENIENCE STORE', x + 2.94, 4.443, 18.047, 2.095, 0.206, 'transparent', '#dbdddd')
  }
  b.box(0, 5.245, 18.3, 28.4, 0.124, 1.94, edge, 'steel')
  for (const s of [-1, 1]) {
    b.box(0, 4.48 + s * 0.691, 17.947, 28, 0.041, 0.132, ink, 'metal')
    b.box(s * 1.856, 1.87, 17.62, 0.124, 3.74, 0.145, ink, 'metal')
    b.box(s * 7.9, 0.128, 17.581, 12.12, 0.213, 0.112, ink, 'metal')
    b.box(s * 7.9, 2.999, 17.583, 12.12, 0.067, 0.071, ink, 'metal')
    b.box(s * 7.9, 1.024, 17.568, 12.12, 0.025, 0.016, '#e6e6de')
    b.box(s * 7.9, 1.104, 17.57, 12.12, 0.041, 0.015, '#0fa8c4')
    print(b, s === 1 ? 'coffee' : 'offer', s * 2.95, 1.688, 17.595, 1.04, 1.282)
    b.box(s * 12.93, 1.98, 17.68, 0.332, 3.96, 0.53, ink, 'steel')
    b.shade(s * 8, 0.032, 18.28, 13.4, 3.27)
    planter(b, s * 10.12, 0.043, 21.31, 5.24, 1.23)
    for (let i = 0; i < 3; i++) {
      const x = s * (4.83 + 2.79 * i)
      b.shade(x, 0.028, 19.53, 2.71, 2.08)
      b.cyl(x, 0.719, 19.53, 0.43, 0.043, ink, 'metal', true)
      b.cyl(x, 0.374, 19.53, 0.048, 0.71, ink, 'metal')
      b.cyl(x, 0.054, 19.53, 0.266, 0.048, ink)
      for (const end of [-1, 1])
        b.at(x + end * 0.722, 0.021, 19.53, (end * pi) / 2, () => {
          b.wall(0, 0.436, 0, 0.47, 0.055, 0.44, ink)
          b.box(0, 0.701, -0.21, 0.459, 0.408, 0.031, '#29272a', 'mesh')
          for (const sx of [-1, 1])
            for (const sz of [-1, 1]) b.cyl(0.187 * sx, 0.216, sz * 0.17, 0.018, 0.432, ink)
        })
    }
  }
  b.box(0, 3.328, 17.62, 3.68, 0.966, 0.14, '#252731', 'steel')
  b.box(0, 2.892, 17.721, 3.63, 0.026, 0.046, 'white', 'lit#fff4dd')
  b.sign('OPEN  24 / 7', 0, 3.358, 17.71, 1.59, 0.353, 'transparent', 'white')
  for (let x = -13; x <= 13; x += 2) {
    b.cyl(x, 5.16, 18.39, 0.081, 0.058, edge, 'metal')
    b.cyl(x, 5.123, 18.39, 0.059, 0.02, 'white', 'lit#ffdfaf')
  }
}

function stock(b: Draw) {
  const rand = random(3248)
  const colors = ['#f5b529', '#ac2d23', '#47944f', '#d3633c', '#f8da78', '#7dc7e6', '#5b4b84', '#dcdfe4']
  for (let j = -6; j <= 6; j++) {
    b.at(j * 1.88, 0, -6.21, 0, () => {
      b.wall(0, 1.24, 0, 1.86, 2.48, 0.98, '#243841')
      b.box(0, 2.64, 0, 1.872, 0.32, 0.94, blue)
      if (j % 3 === 0)
        b.sign(j === 0 ? 'FRESH FOOD' : 'COLD DRINKS', 0, 2.64, 0.491, 1.71, 0.22, 'transparent', 'white')
      b.box(0, 1.28, 0.71, 1.7, 2.1, 0.06, 'white', 'glass')
      b.box(0.7, 1.1, 0.77, 0.04, 0.75, 0.06, '#565d62', 'metal')
      for (const s of [-1, 1]) b.box(0.84 * s, 1.24, 0.52, 0.047, 2.14, 0.06, 'white', 'lit#bdedff')
      for (let k = 0; k < 6; k++) {
        b.box(0, 0.22 + k * 0.34, 0.48, 1.7, 0.038, 0.36, '#d2d5d4')
        print(b, 'goods' + ((j + k + 8) % 5), 0, 0.39 + 0.34 * k, 0.64, 1.68, 0.276)
        b.box(0, 0.231 + 0.34 * k, 0.663, 1.733, 0.046, 0.043, '#c8ccca')
        for (let q = -4; q <= 4; q++)
          b.box(q * 0.18, 0.237 + 0.34 * k, 0.693, 0.085, 0.033, 0.015, q % 3 ? 'white' : '#eabc49')
      }
    })
  }
  for (let j = -3; j <= 3; j++) {
    if (!j) continue
    b.at(j * 3, 0, -1.33, pi / 2, () => {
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
      b.shade(side * i * 3, 0.02, -1.33, 2.24, 8.61)
      b.at(side * i * 3, 0, 1.16, 0, () => {
        for (let tier = 0; tier < 5; tier++) {
          b.box(0, 0.15 + tier * 0.309, 0.175, 1.155, 0.032, 0.38, '#3b4653')
          print(b, 'goods' + ((i + tier) % 5), 0, 0.299 + tier * 0.309, 0.314, 1.092, 0.241)
          b.box(0, 0.154 + tier * 0.309, 0.362, 1.15, 0.041, 0.032, '#e3e5d6')
        }
        b.box(0, 1.84, 0, 0.053, 0.62, 0.05, '#899da8', 'metal')
        b.sign(['SNACKS', 'NOODLES', 'BISCUITS'][i - 1], 0, 2.08, 0.04, 0.99, 0.26, '#087ca5', 'white')
      })
    }
  checkout(b)
  b.wall(7.66, 0.941, 8.88, 8.91, 0.095, 0.613, '#e6d1ab', 'wood')
  for (let j = 4; j <= 11; j++) {
    stool(b, j, 8.19)
    b.cyl(j, 3.274, 8.56, 0.01, 1.524, ink)
    b.orb(j, 2.528, 8.56, 0.233, 0.236, 0.233, 'white', 'lit#ffdfad')
  }
  for (let j = -6; j <= 6; j++) {
    b.box(2 * j, 3.925, 1.84, 0.027, 0.124, 14.87, '#bbc3c9')
    if (j % 2 === 0) b.box(j * 2, 3.773, 1.8, 0.239, 0.022, 14.97, 'white', 'lit#f8fdff')
  }
  for (let z = -5; z <= 9; z += 2) {
    b.box(0, 3.842, z, 27.95, 0.163, 1.996, '#e7e8e9')
    b.box(0, 3.712, z, 26, 0.047, 0.112, 'white', 'lit#f5fcff')
    for (const x of [-9.1, 0, 9.1]) {
      b.box(x, 3.73, z - 0.61, 1.283, 0.093, 0.77, '#cccfca')
      for (let j = -3; j <= 3; j++) b.box(x, 3.675, z - 0.61 + j * 0.08, 1.12, 0.032, 0.027, '#4f5b61')
    }
  }
  for (const s of [-1, 1]) {
    b.box(s * 13.915, 1.933, 1.75, 0.135, 3.866, 15.5, '#efeee8')
    for (let j = 0; j < 6; j++)
      b.at(s * 13.354, 0, -4.65 + j * 2.31, (-s * pi) / 2, () => {
        b.wall(0, 1.157, 0, 2.27, 2.312, 0.567, '#dedfdc')
        for (let i = 0; i < 6; i++) {
          print(b, 'goods' + ((j + i) % 5), 0, 0.36 + 0.33 * i, 0.31, 2.218, 0.292)
          b.box(0, 0.195 + 0.33 * i, 0.325, 2.26, 0.043, 0.182, edge)
        }
      })
  }
}
export function TheMettAndGS25({ time, walk }: { time: number; walk: boolean }) {
  const doors = useRef<Group>(null!),
    steam = useRef<Group>(null!)
  useFrame(({ clock }) => {
    steam.current?.children.forEach((p, i) => {
      const age = (clock.elapsedTime * 0.64 + i * 0.197) % 1
      p.position.set(-5.25 + Math.sin(age * 4 + i) * 0.115, 1.85 + age * 0.39, 12.62)
      p.scale.setScalar(0.05 + 0.12 * age)
    })
  })
  useFrame(() =>
    doors.current.children.forEach((o, i) => (o.position.x = (i ? 1 : -1) * (0.91 + motion.store * 1.68))),
  )
  return (
    <group position={[-9, 0, 60]} rotation-y={Math.PI}>
      <Curtain mett time={time} />
      <Model
        make={(b) => {
          b.wall(0, 2.8, -10.8, 44, 5.6, 13.5, '#385260')
          b.box(0, 5.16, 6.8, 44, 2.21, 21.5, '#a6b4b6', 'metal')
          for (const s of [-1, 1]) {
            b.wall(18 * s, 2, 6.8, 8, 4, 21.5, '#466474', 'shiny')
            b.wall(s * 7.88, 1.98, 17.5, 12.18, 3.94, 0.07, '#d6ebf4', 'shopGlass')
            for (let j = 2; j < 15; j += 2) b.box(j * s, 2, 17.52, 0.064, 4, 0.07, '#526570', 'metal')
          }
          shopfront(b)
          for (let x = -13; x < 14; x += 2)
            for (let z = -3; z < 17; z += 2) b.box(x, 0.006, z + 1, 2, 0.024, 2, '#c6c5c0', 'tile')
          if (walk) {
            for (let x = -14; x < 14; x++)
              for (let z = 18; z < 27; z += 2)
                b.box(x + 0.5, 0.007, z + 0.5, 0.997, 0.027, 1.995, '#b7b5ae', 'stone')
            b.at(0, 0, 8, 0, () => stock(b))
          }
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
              b.box(0, 1.439, 0, 1.8, 2.878, 0.08, '#9bbed1', 'shopGlass')
              b.box(-i * 0.86, 1.439, 0, 0.07, 2.878, 0.09, '#334656')
              b.box(0, 1.104, 0.058, 1.793, 0.041, 0.018, '#0fa8c4')
              b.box(0, 0.079, 0.053, 1.79, 0.148, 0.088, ink, 'metal')
              b.box(0, 1.542, 0.066, 0.814, 0.412, 0.025, ink)
              print(b, 'logo', 0, 1.542, 0.091, 0.68, 0.319)
            }}
          />
        ))}
      </group>
    </group>
  )
}
