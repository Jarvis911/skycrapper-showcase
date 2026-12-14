import * as T from 'three'
import { useMemo } from 'react'
import measurements from './river-observations.json'
import shot from './bridge-photo.json'
import { Ribbon, type Point3 } from './Ribbon'

type Frame = { a: number[]; b: number[]; water: number; limits: number[] }
const blueBlack = '#202c31'

// Recover an image-parallel metric section from two water contacts. The
// exact width into the image is hidden. Cross sections narrow below the
// water, and the two ends inherit the viewer's entire perspective.
function framed(g: Ribbon, frame: Frame) {
  const {
    a,
    b,
    limits: [u0, u1],
    water,
  } = frame
  const dx = b[0] - a[0],
    dz = b[1] - a[1],
    length = Math.hypot(dx, dz)
  const scale = length / (u1 - u0),
    vert = scale * shot.stretch
  // A positive transverse coordinate is away from the camera.
  const p = (u: number, v: number, depth = 0): Point3 => [
    a[0] + ((u - u0) * dx) / (u1 - u0) + (depth * dz) / length,
    -1.85 + (water - v) * vert,
    a[1] + ((u - u0) * dz) / (u1 - u0) - (depth * dx) / length,
  ]
  const path = (rows: number[][], w: number, col: string) => {
    for (let i = 1; i < rows.length; i++) {
      const [x, y] = rows[i - 1],
        [u, v] = rows[i]
      g.quad(p(x, y, -w), p(u, v, -w), p(u, v, w), p(x, y, w), col)
    }
  }
  function plate(rows: number[][], depth: number, tint: string) {
    const pts = rows.map(([u, v]) => p(u, v, depth))
    const polygon = rows.map(([u, v]) => new T.Vector2(u, v))
    for (const [a, b, c] of T.ShapeUtils.triangulateShape(polygon, []))
      g.triangle(pts[a], pts[b], pts[c], tint)
  }
  function prism(rows: number[][], w: number, tint: string) {
    for (const sign of [-1, 1]) plate(rows, sign * w, tint)
    path([...rows, rows[0]], w, new T.Color(tint).multiplyScalar(0.81).getStyle())
  }
  function block(x: number, y: number, u: number, v: number, w: number, tint: string) {
    prism(
      [
        [x, y],
        [u, y],
        [u, v],
        [x, v],
      ],
      w,
      tint,
    )
  }
  function rod(from: number[], to: number[], radius: number, col: string) {
    const [x, y, z] = from,
      [u, v, w] = to
    const start = new T.Vector3(...p(x, y, z)),
      end = new T.Vector3(...p(u, v, w))
    const axis = end.clone().sub(start).normalize()
    const first = new T.Vector3()
      .crossVectors(axis, Math.abs(axis.y) < 0.76 ? new T.Vector3(0, 1, 0) : new T.Vector3(1, 0, 0))
      .normalize()
    const second = new T.Vector3().crossVectors(axis, first)
    const edge = (center: T.Vector3, j: number): Point3 =>
      center
        .clone()
        .addScaledVector(first, radius * Math.cos((j * Math.PI) / 4))
        .addScaledVector(second, radius * Math.sin((j * Math.PI) / 4))
        .toArray()
    for (let j = 0; j < 8; j++)
      g.quad(edge(start, j), edge(start, j + 1), edge(end, j + 1), edge(end, j), col)
  }
  // Fenders have a hollow centre, sidewall, tread and inner edge.
  function fender(x: number, y: number, r: number, w: number, col: string) {
    const q = (i: number, s: number, k: number) =>
      p(
        x + Math.cos((i * Math.PI) / 10) * r * s,
        y + Math.sin((i * Math.PI) / 10) * r * s,
        w + k * vert * r,
      )
    const belt = [
      [0.61, 0.25],
      [0.69, -0.02],
      [0.92, -0.025],
      [1.105, 0.15],
      [1.105, 0.43],
      [0.91, 0.62],
      [0.61, 0.52],
    ]
    for (let j = 0; j < belt.length; j++) {
      const [s, c] = belt[j],
        [sv, cv] = belt[(j + 1) % belt.length]
      const tint = new T.Color(col)
        .lerp(new T.Color('#627172'), j === 2 ? 0.38 : j === 1 ? 0.14 : 0.028)
        .getStyle()
      for (let i = 0; i < 20; i++) g.quad(q(i, s, c), q(i + 1, s, c), q(i + 1, sv, cv), q(i, sv, cv), tint)
    }
  }
  return { p, block, path, plate, prism, rod, fender, scale, vert }
}

// Only the visible segment of the mooring is recoverable at the left crop.
function landing(g: Ribbon) {
  const data = measurements.landing
  const { block, prism, rod, fender, p } = framed(g, data)
  const { panels, stripes, red, white, ochre, dark } = data
  prism(
    [
      [-3, 800],
      [88, 800],
      [95, 803],
      [95, 829],
      [90, 838],
      [-3, 838],
    ],
    1.62,
    ochre,
  )
  block(-3, 797, 94, 805, 1.68, blueBlack)
  block(-3, 829, 94, 834, 1.67, dark)
  for (const [x, y, r] of data.rings) {
    fender(x, y, r, -1.99, dark)
    rod([x - 4, 798, -1.64], [x, 805, -1.89], 0.027, blueBlack)
  }
  for (const depth of [-1.54, 1.54]) {
    for (const x of data.poles) rod([x, 799, depth], [x, 761, depth], 0.049, white)
    for (const v of data.railRows) rod([-3, v, depth], [92, v, depth], 0.045, white)
  }
  // Diagonal braces and the cropped canopy behind the striped marker.
  for (const x of [1, 42, 65]) {
    rod([x, 770, 1.12], [x - 1, 734, 1.12], 0.051, blueBlack)
    rod([x, 734, 1.12], [x - 11, 764, 1.12], 0.045, blueBlack)
  }
  block(-3, 730, 65, 735, 0.94, '#f3f0dd')
  block(-3, 726, 51, 729, 0.83, '#c6d0c8')
  rod([0, 762, 0.28], [58, 762, 0.28], 0.072, blueBlack)
  // The slight tilt in the stem and each colour transition are read
  // directly from the source file, not repeated from a nominal spacing.
  const center = (v: number) => 39.4 - (v - 562) * 0.0174
  for (let j = 1; j < stripes.length; j++) {
    const y = stripes[j - 1],
      v = stripes[j]
    const tint = j === 1 ? '#77232a' : j % 2 === 0 ? red : white
    rod([center(y), y, 0], [center(v), v, 0], 0.155, tint)
  }
  for (let j = 1; j < panels.length; j++) {
    const [v, x, u] = panels[j - 1],
      [y, x1, u1] = panels[j]
    const width = (u - x) * 0.024,
      endWidth = (u1 - x1) * 0.024
    for (const side of [1, -1]) {
      const a = side > 0 ? u : x,
        d = side > 0 ? u1 : x1
      const tint = side > 0 ? '#c34340' : red
      g.quad(p(a, v, 0.12), p(d, y, 0.12), p(center(y), y, -endWidth), p(center(v), v, -width), tint)
      g.quad(p(a, v, 0.12), p(d, y, 0.12), p(center(y), y, endWidth), p(center(v), v, width), '#76242c')
    }
  }
  block(38, 501, 42, 507, 0.123, red)
  block(34, 505, 46, 507, 0.168, blueBlack)
}

function tender(g: Ribbon) {
  const data = measurements.tender
  const { p, plate, prism, block, rod } = framed(g, data)
  const glass = data.glazing,
    trim = data.trim
  const widths = [0.21, 0.56, 1.08, 1.18, 1.17, 1.08, 0.951]
  const sections = data.hull.map(([u, v, y], i) => {
    const w = widths[i]
    return [
      p(u, v, w),
      p(u, v, -w),
      p(u, v + 2, -w * 1.02),
      p(u, v + 5, -w),
      p(u - 1, y - 5, -w * 0.85),
      p(u - 2, y + 3, -w * 0.56),
      p(u - 2, y + 3, w * 0.56),
      p(u - 1, y - 5, w * 0.85),
      p(u, v + 5, w),
      p(u, v + 2, w * 1.02),
    ]
  })
  const swatches = [
    data.cabin,
    data.rubber,
    trim,
    data.gelcoat,
    '#798788',
    blueBlack,
    '#697976',
    data.gelcoat,
    trim,
    data.rubber,
  ]
  for (let i = 1; i < sections.length; i++) {
    const a = sections[i - 1],
      b = sections[i]
    for (let j = 0; j < b.length; j++) {
      const k = (j + 1) % b.length
      g.quad(a[j], a[k], b[k], b[j], swatches[j])
    }
  }
  for (const end of [0, sections.length - 1]) {
    const ring = sections[end]
    for (let i = 2; i < ring.length; i++)
      g.triangle(ring[0], ring[i - 1], ring[i], i <= 3 ? trim : data.gelcoat)
  }
  prism(
    [
      [101, 809],
      [113, 790],
      [121, 774],
      [159, 776],
      [200, 780],
      [202, 812],
      [159, 809],
    ],
    0.883,
    '#d7dfdd',
  )
  for (const side of [-1, 1])
    for (const [i, window] of data.glass.entries()) {
      const [x0, y0] = window[0],
        [x1, y1] = window[2]
      const surround = window.map(([x, y]) => [
        (x - (x0 + x1) / 2) * 1.14 + (x0 + x1) / 2,
        (y - (y0 + y1) / 2) * 1.081 + (y0 + y1) / 2,
      ])
      plate(surround, side * 0.894, blueBlack)
      plate(window, side * 0.902, i === 0 ? '#47585d' : i === 4 ? '#7c999b' : glass)
      const [u, v] = window[1]
      rod([x0, y0, side * 0.917], [u, v, side * 0.917], 0.02, '#58686b')
    }
  // The cabin roof is raked toward the bow. A shallow green stripe
  // follows the chine and a handrail returns at the visible stern.
  const roof = data.roof
  prism(
    [
      ...roof,
      ...roof
        .slice()
        .reverse()
        .map(([u, v]) => [u, v + 3.4]),
    ],
    1.08,
    data.cabin,
  )
  block(160, 805, 202, 807, 0.999, '#f1f6ee')
  for (const w of [-0.93, 0.93]) {
    rod([200, 811, w], [198, 777, w], 0.024, blueBlack)
    rod([176, 803, w], [184, 783, w], 0.023, blueBlack)
    rod([95, 808, w * 0.32], [106, 796, w * 0.62], 0.026, blueBlack)
    rod([106, 796, w * 0.62], [124, 796, w], 0.026, blueBlack)
  }
}

function freight(g: Ribbon) {
  const { barge, cargo } = measurements
  {
    const { prism, block, rod } = framed(g, barge)
    prism(
      [
        [572, barge.rail],
        [655, barge.rail],
        [653, 762],
        [575, 762],
      ],
      2.69,
      barge.deck,
    )
    barge.payload.forEach(([a, d, y], i) => {
      block(a, y, d, barge.rail, 2.45, barge.paint[i])
      for (let u = a + 2.1; u < d - 1; u += 1.72)
        rod([u, y, -2.46], [u, barge.rail, -2.46], 0.047, '#536160')
    })
    block(575, 750, 580, 755, 2.21, '#c35a3d')
    rod([576, 753, -2.63], [650, 753, -2.63], 0.092, '#762e1e')
  }
  {
    const { prism, rod, plate, block, fender } = framed(g, cargo)
    prism(
      [
        [653, 747],
        [718, 748],
        [747, 746],
        [741, 762],
        [662, 762],
      ],
      2.01,
      cargo.deck,
    )
    prism(cargo.house, 1.702, '#c9d0c8')
    block(678, 738, 719, 743, 1.735, cargo.accent)
    for (const [x, y, d] of cargo.windows)
      plate(
        [
          [x, y],
          [d, y],
          [d, y + 1.26],
          [x, y + 1.26],
        ],
        -1.779,
        cargo.shade,
      )
    for (const x of cargo.tires) fender(x, 752, 2.29, -2.52, '#252b32')
    rod([684, 732, 0], [684, 721, 0], 0.09, blueBlack)
    rod([660, 746, -1.92], [744, 746, -1.92], 0.073, '#a6c0ae')
    for (const x of [721, 728, 734, 741]) rod([x, 748, -1.92], [x, 741, -1.92], 0.061, '#a6c0ae')
    rod([721, 741, -1.92], [741, 741, -1.92], 0.054, '#cacec2')
  }
}
function floats(g: Ribbon) {
  for (const [i, q] of measurements.buoys.entries()) {
    const { prism, rod, vert } = framed(g, q)
    const [a, d] = q.limits,
      c = (a + d) / 2,
      y = q.water,
      r = q.width / 2
    const tint = i === 0 ? '#9b3127' : '#206551'
    const top = [745, 769, 754][i]
    prism(
      [
        [a, y],
        [a + 0.5, y - 3],
        [c - 2, y - 4],
        [c + 2, y - 4],
        [d, y - 2],
        [d, y + 1],
        [a, y + 1],
      ],
      r * 0.57,
      tint,
    )
    rod([c, y - 2, 0], [c, top, 0], vert * 0.87, tint)
    for (const u of [a + 1, d - 1]) rod([u, y - 2, 0], [c, top + 2, 0], vert * 0.42, tint)
  }
  for (const q of measurements.leaves) {
    const { p } = framed(g, q)
    const [u, v] = q.limits,
      diameter = q.width
    for (let i = 0; i < 10; i++) {
      const center = u + (v - u) * ((i + 0.5) / 10),
        z = diameter * ((i % 4) - 1.51) * 0.099
      const a = p(center, q.water + 0.32, z)
      const tip = p(
        center + Math.sin(i * 2.4) * 2,
        q.water - (1.82 + Math.cos(i * 5.7)) * Math.min(1.54, diameter),
        z + 0.102 * Math.cos(i * 2.4),
      )
      const b = p(center + 1.56, q.water - 0.81, z - 0.11),
        c = p(center - 1.34, q.water - 0.31, z + 0.121)
      g.quad(a, b, tip, c, i % 3 ? '#536324' : '#818728')
      g.triangle(a, c, tip, '#263f19')
    }
  }
}
export function trafficGeometry() {
  const g = new Ribbon()
  landing(g)
  tender(g)
  freight(g)
  floats(g)
  return g.finish()
}

export function RiverTraffic({ night }: { night: number }) {
  const mesh = useMemo(trafficGeometry, [])
  const level = 1 - night * 0.88
  return (
    <mesh
      geometry={mesh}
      name="Saigon River · April 2022"
      ref={(m) => {
        m?.layers.enable(6)
      }}
    >
      <meshBasicMaterial vertexColors side={T.DoubleSide} color={new T.Color(level, level, level)} />
    </mesh>
  )
}
