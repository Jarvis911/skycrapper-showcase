import { PlaneGeometry } from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { useMemo, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import { type Draw, pi } from './kit'
import { faucet } from './FurnitureLibrary'
const white = '#fffefa',
  chrome = '#b0bbc3'
function vanity(b: Draw, x: number, z: number, count: number) {
  b.at(x, 0, z, 0, () => {
    b.wall(0, 0.788, 0.307, count * 1.3, 0.145, 0.036, 'white', 'marble')
    b.box(0, 0.704, 0.286, count * 1.3, 0.019, 0.053, 'white', 'lit#ffd484')
    b.box(0, 0.811, -0.26, count * 1.3, 0.127, 0.09, 'white', 'marble')
    b.shade(0, 0.046, 0, count * 2.72, 1.96)
    for (let i = 0; i < count; i++) {
      const a = (i - (count - 1) / 2) * 1.3
      b.shape('vanityTop', [a, 0.855, 0], [1, 1, 1], 'white', 'marble')
      b.shape('basin', [a, 0.856, 0.042], [1, 1, 0.67], '#dcdfdc', 'shiny')
      b.cyl(a, 0.727, 0.042, 0.035, 0.008, '#676f73', 'metal')
      b.cyl(a, 0.917, -0.19, 0.036, 0.024, '#898d8e', 'metal')
      b.cyl(a + 0.44, 1.158, 0.028, 0.046, 0.053, '#4c5352', 'metal')
      b.cyl(a + 0.44, 1.043, 0.028, 0.062, 0.092, '#e4d6b8')
      if (count > 1)
        for (const side of [-1, 1]) {
          b.wall(a + side * 0.325, 0.506, -0.014, 0.643, 0.396, 0.562, '#332821', 'wood')
          b.box(a + side * 0.325, 0.636, 0.281, 0.265, 0.019, 0.025, '#ab8d56', 'metal')
        }
      b.box(a, 1.058, -0.281, 1.288, 0.31, 0.055, '#74655a', 'stone')
      b.box(a, 2.558, -0.225, 1.29, 0.035, 0.144, '#a38951', 'metal')
      faucet(b, a, 0.91, -0.19)
      b.cyl(a + 0.44, 1.04, 0.028, 0.061, 0.247, '#809f9d', 'shiny')
      b.box(a + 0.44, 1.19, 0.056, 0.028, 0.057, 0.123, chrome, 'metal')
      b.box(a, 1.806, -0.26, 1.299, 1.489, 0.063, 'white', 'lit#fff2bd')
      b.box(a, 1.806, -0.22, 1.281, 1.428, 0.049, '#94a8af', 'shiny')
    }
    b.box(count * 0.65 + 0.693, 1.14, -0.241, 0.41, 0.58, 0.28, chrome, 'steel')
    b.orb(count * 0.65 + 0.693, 1.097, -0.106, 0.27, 0.052, 0.092, '#243037')
  })
}
function cubicle(b: Draw, x: number, z: number, wide: boolean) {
  const w = wide ? 2.43 : 1.48
  b.at(x, 0, z, pi, () => {
    for (const s of [-1, 1]) b.wall((s * w) / 2, 1.04, 0, 0.055, 1.95, 2.21, '#63544c')
    b.at(-w / 2, 0, 1.07, 1.13, () => {
      b.wall(w * 0.43, 1.07, 0, w * 0.86, 1.9, 0.045, '#46392e')
      b.orb(w * 0.78, 1.09, 0.04, 0.076, 0.076, 0.02, 'white', 'lit#5ce8a1')
      b.cyl(0.21, 1.72, -0.066, 0.022, 0.098, chrome, 'metal')
    })
    b.wall(0, 0.53, -0.9, 0.47, 0.93, 0.231, white, 'shiny')
    b.orb(0, 0.36, -0.52, 0.46, 0.27, 0.68, white, 'shiny')
    b.cyl(0, 0.191, -0.59, 0.157, 0.35, white, 'shiny', true)
    b.orb(0, 0.49, -0.49, 0.304, 0.04, 0.47, '#aec0c3')
    b.shape('ring', [0, 0.5, -0.5], [0.47, 0.63, 0.51], white, 'shiny', [pi / 2, 0, 0])
    b.box(0, 1.24, -1, 0.24, 0.14, 0.06, chrome, 'metal')
    b.shape('tube', [-w * 0.5 + 0.15, 0.75, -0.12], [0.133, 0.159, 0.133], white, 'matte', [0, 0, pi / 2])
    b.cyl(w * 0.5 - 0.21, 0.21, -0.42, 0.14, 0.44, chrome, 'metal')
    if (wide) b.beam([-0.43, 0.81, -0.85], [-0.43, 0.81, 0.16], 0.034, chrome)
  })
}
export function restroomWC(b: Draw) {
  for (let j = 0; j < 3; j++) {
    const z = -19.7 + j * 7.73
    b.at(20, 0, z, 0, () => {
      for (let x = -4; x <= 4; x += 2)
        for (let k = 1; k <= 7; k += 2)
          b.box(x, 0.026, k, 1.997, 0.036, 1.997, '#aaa89e', 'breccia', false, (((x + k) % 3) * pi) / 2)
      for (const side of [-1, 1]) {
        const x = -1.53 + side * (j === 2 ? 0.82 : 2.157)
        b.wall(x, 1.37, 0.468, 0.293, 2.74, 0.758, '#c8c2b5', 'marble')
        b.box(x, 1.358, 0.851, 0.289, 0.012, 0.01, '#7d766a', 'steel')
        b.box(x, 0.081, 0.851, 0.299, 0.092, 0.04, '#655c54', 'steel')
        b.shade(x, 0.046, 0.758, 1.6, 1.87)
      }
      b.box(-1.53, 2.648, 0.499, j === 2 ? 1.34 : 4.24, 0.128, 0.79, '#cec5b6')
      b.box(-1.53, 2.584, 0.829, j === 2 ? 1.34 : 4.23, 0.018, 0.045, 'white', 'lit#fff2d7')
      for (const x of [-3, -1.53, -0.06, 1.41, 2.88]) {
        b.cyl(x, 2.723, 1.314, 0.069, 0.042, '#342d28', 'metal')
        b.cyl(x, 2.696, 1.314, 0.046, 0.012, 'white', 'lit#fff7ed')
      }
      b.wall(0, 1.36, 0, 10, 2.72, 0.14, '#bcaa97', 'stone')
      b.wall(4.88, 1.36, 3.86, 0.16, 2.72, 7.73, '#c2af9f', 'stone')
      b.wall(-4.87, 1.36, 1.04, 0.15, 2.72, 2.08, '#776f64', 'marble')
      b.wall(-4.87, 1.36, 5.82, 0.15, 2.72, 3.89, '#55463b', 'stone')
      b.sign(
        ['WOMEN', 'MEN', 'ACCESSIBLE'][j],
        -4.963,
        1.66,
        4.83,
        1.28,
        0.38,
        undefined,
        undefined,
        -pi / 2,
      )
      vanity(b, -1.53, 0.46, j === 2 ? 1 : 3)
      for (let i = 0; i < (j === 2 ? 2 : 5); i++)
        cubicle(b, -2.5 + i * (j === 2 ? 3.15 : 1.48), 6.51, j === 2)
      if (j === 1)
        for (let k = 0; k < 3; k++) {
          b.orb(4.63, 0.68, 1.24 + k * 1.17, 0.48, 0.88, 0.44, white, 'shiny')
          b.orb(4.43, 0.81, 1.24 + k * 1.17, 0.126, 0.47, 0.28, '#b9c6cb')
          b.wall(4.45, 1.03, 1.82 + k * 1.17, 0.78, 1.42, 0.063, '#96a19f')
        }
    })
  }
  b.wall(20, 1.36, 3.5, 10, 2.72, 0.14, '#bcaa97', 'stone')
}

// All vanity panels face the same way. Share one render target across the
// panes and only render the reflection in the occupied washroom.
export function VanityMirrors() {
  const mirror = useMemo(() => {
    const panels = [-1, 0, 1].map((i) => new PlaneGeometry(1.278, 1.425).translate(i * 1.3, 0, 0))
    const geometry = mergeGeometries(panels)
    panels.forEach((p) => p.dispose())
    const m = new Reflector(geometry, {
      textureWidth: 1024,
      textureHeight: 680,
      multisample: 0,
      color: 0x787f81,
      clipBias: 0.001,
    })
    m.raycast = () => {}
    m.visible = false
    return m
  }, [])
  useFrame(({ camera }) => {
    const z = camera.position.z,
      x = camera.position.x
    const i = Math.floor((z + 19.7) / 7.73)
    mirror.visible = x > 15 && x < 25 && i >= 0 && i <= 2
    if (mirror.visible) {
      mirror.position.set(18.47, 1.806, -19.7 + i * 7.73 + 0.267)
      mirror.geometry.setDrawRange(i === 2 ? 6 : 0, i === 2 ? 6 : 18)
    }
  })
  useEffect(
    () => () => {
      mirror.geometry.dispose()
      mirror.dispose()
    },
    [mirror],
  )
  return <primitive object={mirror} />
}
