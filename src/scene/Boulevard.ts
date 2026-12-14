import { type Draw, pi, random } from './kit'
import { tree } from './FurnitureLibrary'
import { lamp } from './BaSonBridge'

import { boulevardX, d6X } from './Alignment'
export function streets(b: Draw) {
  const rand = random(62)
  const white = '#e9e5d9',
    asphalt = '#515456',
    paving = '#bcb6a8'
  // The four carriageways of Trần Bạch Đằng bend around the site.
  function ribbon(f: (z: number) => number, width: number, median: number) {
    for (let z = -229; z < 240; z += 14) {
      const a = f(z),
        end = f(z + 14)
      const len = Math.hypot(end - a, 14)
      b.at((a + end) / 2, 0, z + 7, Math.atan2(end - a, 14), () => {
        b.box(0, -0.067, 0, width, 0.14, len + 0.98, asphalt)
        if (Math.abs(z + 51) < 18) return
        for (const s of [-1, 1]) {
          b.box(s * (width / 2 + 0.92), 0.029, 0, 1.84, 0.121, len + 0.26, paving)
          b.box(s * (width / 2 - 0.58), 0.013, 0, 0.147, 0.016, len, white)
          for (const l of [-3.6, 3.6]) b.box(s * (median ? 5.38 : 0.078), 0.02, l, 0.13, 0.025, 3.52, white)
          if (median) {
            b.box(s * 12, 0.078, 0, 1.55, 0.162, len + 0.3, '#918978')
            b.box(s * 12, 0.186, 0, 1.29, 0.215, len + 0.32, '#737b43')
            for (const l of [-3.6, 3.6]) b.box(s * 8.71, 0.02, l, 0.13, 0.025, 3.52, white)
            tree(b, s * 12, 0.22, 0, 3.8 + rand() * 2.7, false)
          }
        }
        if (median) {
          b.box(0, 0.07, 0, 4, 0.28, len + 0.24, paving)
          b.box(0, 0.21, 0, 3.63, 0.15, len + 0.24, '#576c37')
          tree(b, 0, 0.27, 0.2, 4 + rand() * 3, false)
          lamp(b, 0, 1, 0.13)
          for (const s of [-1, 1]) tree(b, s * 22, 0, 0, 4.7 + rand() * 3.35, false)
        } else {
          tree(b, 8.4, 0, 0, 5 + rand() * 2.6, false)
          lamp(b, -6.2, 0)
        }
      })
    }
  }
  ribbon(boulevardX, 43, 1)
  ribbon(d6X, 11, 0)
  // Bridge intersection, lane arrows, stop lines and cantilevered signals.
  b.box(-66, 0.009, -44, 49, 0.02, 26, asphalt)
  for (const s of [-1, 1]) {
    for (let j = -17; j < 18; j++) b.box(-66.5 + j * 1.16, 0.064, -44 + s * 14.5, 0.53, 0.024, 3.2, white)
    for (let j = -9; j < 10; j++) b.box(-66.5 + s * 26, 0.064, -44 + j * 1.14, 3.55, 0.023, 0.54, white)
    b.box(-66 + s * 10.5, 0.068, -44 + s * 17.3, 19, 0.03, 0.37, white)
    for (let i = 0; i < 4; i++)
      b.at(-66.5 + s * (3.77 + i * 4.21), 0, -44 + s * 23, s < 0 ? pi : 0, () => {
        b.box(0, 0.04, 0, 0.27, 0.024, 3.22, white)
        for (const side of [-1, 1])
          b.box(side * 0.36, 0.04, -1.19, 0.21, 0.027, 1.55, white, 'matte', false, side * 0.54)
      })
    for (const x of [-90, -43]) {
      const z = -44 + s * 12.8
      b.cyl(x, 3.92, z, 0.13, 7.84, '#5f6970', 'metal')
      b.beam([x, 7.75, z], [x, 7.75, z - s * 10.87], 0.12, '#616d70')
      b.beam([x, 6.45, z], [x, 7.75, z - s * 6.38], 0.064, '#616d70')
      b.box(x, 7.3, z - s * 7.96, 0.49, 0.66, 2.43, '#20272a')
      b.orb(x - 0.268, 7.33, z - s * 7.33, 0.06, 0.373, 0.371, white, 'lit#ee4132')
      b.box(x, 7.09, z - s * 3.97, 0.14, 1.18, 4.07, '#1d6288')
      b.sign('CẦU BA SON', x - 0.09, 7.11, z - s * 3.97, 3.67, 0.67, 'transparent', 'white', -pi / 2)
    }
  }
  b.box(0, -0.082, 29, 82, 0.15, 118, '#c1baad', 'stone')
  b.box(-1, -0.067, 34.73, 88, 0.16, 6.87, '#73736f')
  b.box(-3, -0.043, 87, 81, 0.08, 7.5, asphalt)
  for (let j = -4; j <= 4; j++) {
    b.box(j * 9, 0.022, 34.76, 3.2, 0.012, 0.105, white)
    if (Math.abs(j) > 1) tree(b, j * 9, 0.019, 30.15, 5.7 + rand() * 3, true)
  }
  for (let j = -4; j < 3; j++) {
    b.box(-37, 0.31, j * 7 + 4.8, 3.7, 0.65, 6.8, '#bab09f', 'stone')
    b.box(-37, 0.69, j * 7 + 4.8, 3.39, 0.24, 6.5, '#768348', 'leaf')
    tree(b, -37, 0.8, j * 7 + 4.8, 6.22 + rand() * 2, true)
    tree(b, 37, 0.03, j * 7 + 4.8, 5.3 + rand() * 2, true)
  }
  for (let x = -32; x <= 32; x += 8) {
    tree(b, x, 0.04, -28.93, 4.6 + rand() * 2.1, false)
    b.box(x, 0.27, -28.93, 6.82, 0.48, 2.21, '#8f907b')
    b.box(x, 0.56, -28.93, 6.63, 0.33, 2.09, '#607441')
  }
  b.shade(0, 0.027, 0, 108, 88)
  b.shade(-9, 0.025, 60, 78, 68)
  // Hoardings around the empty lot opposite the two offices. Keep sight
  // lines across it open and put the landscaping along the pavement.
  b.at(-1, 0, -147, 0.06, () => {
    b.box(0, -0.069, 0, 79, 0.103, 189, '#81905f')
    for (const side of [-1, 1]) {
      for (let j = 0; j < 31; j++) {
        const z = -90 + j * 6
        b.box(38 * side, 1.09, z, 0.13, 2.25, 5.96, j % 6 === 0 ? '#e5e1d7' : '#466957')
        b.box(38 * side, 1.09, z - 3, 0.18, 2.32, 0.102, '#b6c1c0')
        if (j % 2 === 0) tree(b, 34 * side, 0, z, 3.13 + rand() * 2.52, false)
      }
    }
    for (let j = -6; j <= 6; j++) b.box(j * 5.87, 1.08, 91, 5.81, 2.21, 0.12, j % 5 ? '#4c625a' : '#e2d9bc')
    for (let j = 0; j < 170; j++) {
      const h = rand() * 1.3 + 0.51
      b.shape(
        'leaf',
        [rand() * 68 - 34, 0.3, rand() * 175 - 86],
        [h * 3, h, h * 2.23],
        ['#4c6036', '#73783d', '#576936', '#87954e'][j % 4],
        'leaf',
      )
    }
  })
  for (let j = 0; j < 170; j++) {
    const x = -110 - rand() * 97,
      z = rand() * 320 - 137
    if (Math.abs(z + 44) < 24 || Math.abs(z - 125) < 14 || x > boulevardX(z) - 27) continue
    tree(b, x, 0, z, 1.8 + rand() * 4.2, false)
  }
  for (let i = 0; i < 4; i++) {
    const x = 166 + i * 4.82
    for (let j = 0; j < 24; j++) {
      const z = 16 + j * 6
      if (i === 0) lamp(b, x - 2, z)
      if (i % 2 === 0) tree(b, x, 0, z, 5.2 + rand() * 3.4, false)
    }
  }
  // Nguyễn Thiện Thành and the riverside parks. Leave the open plots open.
  for (let i = 0; i < 410; i++) {
    const z = rand() * 676 - 348
    const x = 177 + rand() * (z < -195 ? 89 : 148)
    if (Math.abs(z + 44) < 21 || (x > 298 && z < -170) || (z < -207 && x < 228)) continue
    tree(b, x, 0, z, 3 + rand() * 10, false)
  }
  for (let z = -340; z <= 280; z += 12) {
    if (Math.abs(z + 44) < 20) continue
    for (const x of [
      z < -160 ? 318 - (-160 - z) * 0.265 : 343 + z * 0.033,
      (z > 0 ? 684 : 665) + z * 0.22,
    ]) {
      tree(b, x, 0, z, 4.8 + rand() * 7, false)
      tree(b, x - 8, 0.03, z + 7, 5.2 + rand() * 8, false)
    }
  }
  for (let i = 0; i < 180; i++) {
    const x = rand() * 377 - 517,
      z = rand() * 556 - 278
    if (Math.abs(z + 44) > 24 && Math.abs(z - 130) > 12) tree(b, x, 0, z, 3.5 + rand() * 7, false)
  }
}
