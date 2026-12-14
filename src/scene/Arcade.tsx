import apron from './apron.json'
import { wallSegments } from './Footprints'
import type { Draw } from './kit'

// sills and jambs are registered separately from the high curtain wall.
// The shop bays are historical observations, not a tenant directory.
export const storefront = wallSegments(apron.store).map((w) => ({
  ...w,
  fins: false,
  observed:
    w.z === apron.recess
      ? '1518796652/4'
      : w.z < -19 && w.x < -34
        ? '1518796652/5'
        : w.x < -37 && w.span > 30
          ? '1518796652/6'
          : undefined,
}))
const steel = '#4c5251'
const stone = '#e3ddcc'
const top = apron.soffit
const height = top - apron.landing
export function arcade(b: Draw, highlight?: number) {
  b.shape('arcadeSoffit', [0, top - 0.19, 0], [1, 0.21, 1], '#868583', 'metal')
  b.shape('raisedPavers', [0, 0.08, 0], [1, apron.landing - 0.08, 1], '#ece7df', 'pavers')
  for (const w of storefront)
    b.at(w.x, apron.landing, w.z, w.a, () => {
      for (let i = 0; i <= w.n; i++) {
        const x = w.span * (i / w.n - 0.5)
        b.box(x, height / 2, 0.055, 0.062, height, 0.097, steel, 'metal')
      }
      b.box(0, 0.11, 0.041, w.span, 0.22, 0.079, '#5e5f59', 'metal')
      b.box(0, height - 0.99, 0.061, w.span, 0.081, 0.09, steel, 'metal')
      if (w.observed === '1518796652/5') {
        // The two centre door leaves and the two fixed sidelights.
        for (const side of [-1, 1]) {
          b.box(side * 0.103, 1.5, 0.174, 0.034, 0.92, 0.044, '#cec2a8', 'steel')
          b.box(side * 1.37, 1.5, 0.155, 0.1, 3, 0.17, '#b5a99b', 'metal')
          b.box(side * 2.15, 1.54, 0.067, 1.23, 2.7, 0.022, '#8aaca6', 'frost')
        }
        b.box(0, 2.96, 0.162, 2.81, 0.13, 0.211, '#c4beb4', 'metal')
      }
      if (highlight === 0) b.box(0, 0.2, 0.27, w.span, 0.166, 0.132, 'white', 'lit#e9ba6f')
    })

  // Seven pale fascias and the shorter gap at either side of the arcade
  // are visible across R12. The signage under the first two bays has an
  // orange disc and a green field. The names are too small to confirm.
  const z = -24.39
  for (const [i, [a, d]] of apron.tabs.entries()) {
    const x = (a + d) * 0.5
    b.box(x, top - 0.635, z, d - a, 1.04, 0.42, '#c8c3b7', 'metal')
    b.box(x, top - 1.158, z, 0.99 * (d - a), 0.064, 0.523, '#727169', 'metal')
    for (const side of [-1, 1]) {
      b.box(
        x + side * ((d - a) / 2 - 0.225),
        top - 0.651,
        z - 0.221,
        0.025,
        0.801,
        0.026,
        '#756f65',
        'metal',
      )
    }
    if (i < 2) {
      b.shape('tube', [x + 0.862, top - 0.642, z - 0.267], [0.629, 0.115, 0.629], '#f1ae31', 'matte', [
        Math.PI / 2,
        0,
        0,
      ])
      b.shape('tube', [x + 0.862, top - 0.642, z - 0.327], [0.293, 0.016, 0.293], '#c96418', 'matte', [
        Math.PI / 2,
        0,
        0,
      ])
      b.box(x - 0.37, top - 0.662, z - 0.273, 1.61, 0.462, 0.107, '#147a50')
    }
    // The shadow under each fascia separates it from the storefront.
    b.box(
      x,
      top - 0.244,
      (apron.recess + z) / 2,
      d - a - 0.1,
      0.13,
      z * -1 + apron.recess,
      '#9a9687',
      'metal',
    )
    b.box(x, top - 0.33, apron.recess - 0.33, d - a - 0.45, 0.044, 0.137, 'white', 'lit#fff1c7')
    if (i < 6) {
      const u = (a + apron.tabs[i + 1][1]) * 0.5
      b.box(u, apron.landing + height * 0.5, apron.recess - 0.627, 1.34, height, 1.49, '#948c80', 'stone')
      b.box(u, apron.landing + 0.415, apron.recess - 1.389, 1.33, 0.83, 0.054, '#636059', 'metal')
    }
  }
  // The stone fins only occupy the far part of the short façade.
  {
    const x = -39.56
    for (const z of [-7.47, 1.68, 10.75]) {
      b.box(x + 1.43, apron.landing + height * 0.5, z, 1.48, height, 1.09, '#b4afa4', 'stone')
      b.box(x + 0.647, top - 0.55, z, 0.312, 0.844, 4.92, stone, 'metal')
    }
  }
  for (const w of storefront) {
    if (!w.observed) continue
    b.at(w.x, 0, w.z, w.a, () => {
      b.box(0, top - 0.32, 0.427, w.span, 0.046, 0.102, 'white', 'lit#ffe2b2')
    })
  }
}
