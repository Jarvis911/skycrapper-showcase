import east from './river-facades.json'
import camera from './bridge-photo.json'
import sky from './skyline.json'
import fabric from './saigon.json'

type Point = [number, number]
export type Build = (
  base: Point[],
  floor: number,
  top: number,
  type: number,
  seed: number,
  end?: Point[],
  step?: number,
  colour?: string,
  cap?: boolean,
) => void
const [x0, , z0, t, f] = camera.camera
const column = ([x, z]: number[]) =>
  camera.width / 2 +
  camera.shift +
  (camera.stretch * f * ((z - z0) * Math.cos(t) - (x - x0) * Math.sin(t))) /
    ((x - x0) * Math.cos(t) + (z - z0) * Math.sin(t))
const distance = (a: number[], b: number[]) => Math.hypot(b[0] - a[0], b[1] - a[1])
function edge(a: number[], b: number[]) {
  const length = distance(a, b)
  const x = (b[0] - a[0]) / length,
    z = (b[1] - a[1]) / length
  const spot = (s: number, offset = 0): Point => [a[0] + s * x - offset * z, a[1] + s * z + offset * x]
  return { length, spot }
}
export function strip(a: number[], b: number[], d: number): Point[] {
  const { length, spot } = edge(a, b)
  return [spot(0, -d / 2), spot(length, -d / 2), spot(length, d / 2), spot(0, d / 2)]
}
function stroke(
  rise: Build,
  a: number[],
  b: number[],
  lo: number,
  hi: number,
  d: number,
  tint: string,
  kind = 12,
) {
  const w = strip(a, b, d)
  rise(w, lo, hi, kind, 0.46, w, 3, tint)
}
export function post(p: number[], w: number): Point[] {
  const [a, b] = p,
    d = w / 2
  return [
    [a - d, b - d],
    [a + d, b - d],
    [a + d, b + d],
    [a - d, b + d],
  ]
}

// The historic camera shows white ribs and a dark blue opening in the
// 435–493 px interval. The building identity is unconfirmed. Use ray
// intersections with the mapped block and keep the current map separate.
export function riverStudy(rise: Build) {
  for (const [i, q] of Object.values(sky.parents).entries()) {
    const ring: Point[] = []
    for (let j = 1; j < q.length; j += 2) ring.push([q[j], q[j + 1]])
    rise(ring, -0.2, q[0], 16, 3.8, ring, 3.55, i === 0 ? '#a5babc' : '#749498')
  }
  for (const tower of [east.grid, east.wing]) {
    const wall = tower.outline as Point[],
      h = tower.height
    const [dx, dy] = tower.metres,
      lattice = tower === east.grid
    const kind = lattice ? 15 : 16
    rise(wall, -0.23, h - 0.6, kind, dx, wall, dy, tower.mid)
    // Narrow reveal below a raised crown screen.
    rise(wall, h - 0.6, h, 12, 0.38, wall, dy, tower.light)
    for (let i = 0; i < wall.length; i++) {
      const a = wall[i],
        b = wall[(i + 1) % wall.length]
      const { length, spot } = edge(a, b)
      if (length < 7 || !lattice) continue
      const n = Math.max(1, Math.round(length / dx))
      for (let j = 0; j < n; j++) {
        const p = spot((j * length) / n)
        const q = post(p, j % 4 === 0 ? 0.53 : 0.32)
        rise(q, h - 11 * dy, h, 12, 0.45, q, dy, tower.light)
      }
      const panel = east.grid.panel
      const [left, top, right, bottom] = panel.box
      if (column(a) > left || column(b) < right) continue
      const along = (u: number) => (length * (u - column(a))) / (column(b) - column(a))
      const height = (v: number) => h - ((v - tower.top) * tower.depth) / f
      const pt = (u: number, r = 0.59) => spot(along(u), r)
      stroke(rise, pt(left), pt(right), height(bottom), height(top), 0.63, panel.blue)
      const [l, y, r] = panel.line
      stroke(rise, pt(l, 0.977), pt(r, 0.977), height(y + 0.84), height(y - 0.84), 0.18, panel.warm, 17)
    }
  }
  for (const arm of east.arms) {
    const h = arm.height
    const a = arm.a,
      b = arm.b,
      pin = arm.pin
    const { length, spot } = edge(a, b)
    const left = distance(a, pin)
    const plate = strip(spot(left - 0.85), spot(left + 0.85), 1.2)
    rise(plate, h - 0.1, h + 1.58, 12, 0.33, plate, 4, '#6c7876')
    stroke(rise, a, b, h + 1.34, h + 1.96, 0.68, arm.colour, 17)
    stroke(rise, spot(0.1), spot(length - 0.1), h + 1.99, h + 2.22, 0.29, '#dedbd0')
    const short = left < length * 0.5 ? 0 : length
    const stock = strip(spot(short), spot(short + (short ? -1.95 : 1.95)), 1.21)
    rise(stock, h + 0.86, h + 2.34, 12, 0.59, stock, 4, arm.colour)
    rise(post(pin, 0.49), h + 1.98, h + 2.9, 12, 0.56, post(pin, 0.36), 3, '#5a6c72')
    for (const foot of [spot(1.6), spot(length - 2)])
      rise(post(foot, 0.18), h + 2, h + 2.88, 12, 0.53, post(pin, 0.18), 4, '#657579')
  }
}

// Upright strokes on the long southwest parapet. Letter height and the
// field colour reference the small all-caps line in the river photograph.
// The typeface is a reading aid, not a reproduction of the operator's mark.
const glyphs: Record<string, number[][]> = {
  S: [
    [
      0.93, 0.97, 0.16, 0.97, 0.04, 0.84, 0.04, 0.64, 0.17, 0.53, 0.82, 0.48, 0.96, 0.37, 0.96, 0.16, 0.82,
      0.04, 0.06, 0.04,
    ],
  ],
  U: [[0.03, 1, 0.03, 0.19, 0.21, 0.035, 0.79, 0.035, 0.97, 0.19, 0.97, 1]],
  N: [[0.05, 0.02, 0.05, 0.98, 0.95, 0.02, 0.95, 0.98]],
  W: [[0, 1, 0.18, 0.04, 0.5, 0.68, 0.82, 0.04, 1, 1]],
  A: [
    [0, 0, 0.46, 1, 0.54, 1, 1, 0],
    [0.16, 0.34, 0.84, 0.34],
  ],
  H: [
    [0.05, 0, 0.05, 1],
    [0.95, 0, 0.95, 1],
    [0.05, 0.5, 0.95, 0.5],
  ],
  P: [[0.06, 0, 0.06, 0.97, 0.77, 0.97, 0.94, 0.87, 0.94, 0.63, 0.79, 0.51, 0.06, 0.51]],
  E: [
    [0.95, 0.97, 0.04, 0.97, 0.04, 0.03, 0.95, 0.03],
    [0.04, 0.5, 0.85, 0.5],
  ],
  R: [
    [0.06, 0, 0.06, 0.97, 0.77, 0.97, 0.94, 0.87, 0.94, 0.63, 0.79, 0.51, 0.06, 0.51],
    [0.47, 0.51, 0.95, 0],
  ],
  L: [[0.07, 1, 0.07, 0.03, 0.96, 0.03]],
}
export function sunwah(rise: Build) {
  const sign = east.sign
  const { length, spot } = edge(sign.left, sign.right)
  const { width, height, letter, back } = sign
  const base = fabric.buildings[sign.index][0] - 2.03
  const start = length - width - 1
  const label = 'SUNWAH PEARL',
    cell = width / label.length
  const point = (x: number, r = 0.97) => spot(start + x, r)
  stroke(rise, point(-0.68, 0.36), point(width + 0.68, 0.36), base - 0.6, base + height + 0.67, 1.02, back)
  stroke(rise, point(-0.68, 0.37), point(width + 0.68, 0.37), base - 0.8, base - 0.58, 1.32, '#bececd')
  for (let i = 0; i < label.length; i++)
    for (const run of glyphs[label[i]] ?? []) {
      for (let j = 2; j < run.length; j += 2) {
        const a = point((i + 0.1 + 0.8 * run[j - 2]) * cell),
          b = point((i + 0.1 + 0.8 * run[j]) * cell)
        const y = base + run[j - 1] * height,
          z = base + run[j + 1] * height
        if (Math.abs(y - z) < 0.03) {
          stroke(rise, a, b, y - 0.227, y + 0.227, 0.34, letter, 17)
        } else {
          const lo = post(y < z ? a : b, 0.43),
            hi = post(y < z ? b : a, 0.43)
          rise(lo, Math.min(y, z) - 0.14, Math.max(y, z) + 0.14, 17, 0.95, hi, 4, letter)
        }
      }
    }
}
