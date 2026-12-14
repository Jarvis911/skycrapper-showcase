import { type Build, post, strip } from './BankDetails'
import stages from './marina-stages.json'
import shore from './waterfront.json'

export type MarinaDate = 'complete' | 'tower' | 'corner'
type Point = [number, number]
const body = shore.parts['1432358258']
const upper = shore.parts['1432358260']
const podium = shore.parts['1432358259']
const [rearRight, rearLeft, left, right] = body.ring
const length = Math.hypot(right[0] - left[0], right[1] - left[1])
const depth = Math.hypot(rearLeft[0] - left[0], rearLeft[1] - left[1])
// Fractions along the long river-facing edge and metres into the building.
function spot(u: number, setback: number): Point {
  return [0, 1].map(
    (i) =>
      left[i] +
      u * (right[i] - left[i]) +
      (setback / depth) * ((1 - u) * (rearLeft[i] - left[i]) + u * (rearRight[i] - right[i])),
  ) as Point
}
function zone(lo: number, hi: number, front: number, back: number) {
  return [spot(hi, back), spot(lo, back), spot(lo, front), spot(hi, front)]
}
const pitch = (body.height - 22) / (body.levels - podium.levels)
const level = (n: number) => 22 + (n - podium.levels) * pitch
const glass = body.colour
const concrete = '#b8b5a6'
const aluminium = '#86939a'
const charcoal = '#344b58'
const rim = (rise: Build, y: number, thickness: number, projection: number, colour: string) => {
  const q = zone(-projection / length, 1 + projection / length, -projection, depth + projection)
  rise(q, y - thickness, y, 12, 0.56, q, 4, colour)
}

// The mapped tower outline and cap determine both phases. The completed
// balconies occupy the published levels. Grouping and depths are estimates.
function completed(rise: Build) {
  const wall = body.ring as Point[],
    cap = upper.ring as Point[]
  const [first, last] = stages.terraces
  const start = level(first - 1),
    end = level(last)
  rise(wall, 22, start, 7, 0.35, wall, pitch, glass)
  for (let floor = first; floor <= last; floor++) {
    const h = level(floor),
      group = Math.floor((floor - first) / 3)
    const a = [0.02, 0.19, 0.42][group],
      b = [0.62, 0.86, 0.98][group]
    const d = [4.5, 5.7, 4.4][group]
    const q = [...wall.slice(0, 3), spot(a, 0), spot(a, d), spot(b, d), spot(b, 0), wall[3]]
    rise(q, h - pitch, h - 0.4, 7, 0.35, q, pitch, glass)
    rim(rise, h, 0.4, 0.21, aluminium)
    const rail = zone(a, b, 0.02, 0.21)
    rise(rail, h - pitch, h - pitch + 1.08, 20, 0.41, rail, 1, '#54888d')
    const bed = zone(a + 0.025, b - 0.025, 0.36, 1.63)
    rise(bed, h - pitch, h - pitch + 0.56, 12, 0.36, bed, 1, concrete)
    for (let k = 0; k < 8; k++) {
      const u = a + 0.045 + ((b - a - 0.09) * (k + 0.5)) / 8
      const tree = post(spot(u, 1.14), 1.34 + Math.sin(k * 45 + floor) * 0.29)
      const top = post(spot(u, 1.14), 0.94)
      rise(
        tree,
        h - pitch + 0.56,
        h - pitch + 1.38 + Math.cos(k + floor) * 0.37,
        20,
        0.53,
        top,
        3,
        '#517342',
      )
    }
  }
  for (let i = 0; i <= 6; i++) {
    const q = post(spot(i / 6, 0.31), 0.55)
    rise(q, start, end, 12, 0.55, q, pitch, aluminium)
  }
  rise(wall, end, body.height, 7, 0.35, wall, pitch, glass)
  rise(cap, body.height, upper.height, 7, 0.35, cap, pitch, upper.colour)
  for (const y of [24, start, end, body.height]) rim(rise, y, 0.66, 0.25, '#697b88')
}

function hoist(rise: Build, frame: Exclude<MarinaDate, 'complete'>) {
  const { crane, rows } = stages
  const [x, z] = crane.pivot
  const [a, b] = frame === 'corner' ? crane.heading : crane.endOn
  const base = rows.core.height - 0.75,
    crown = rows.crane.height
  const [short, long] = crane.arm
  const at = (u: number, d = 0): Point => [x + a * u - b * d, z + b * u + a * d]
  const spar = (p: Point, q: Point, y: number, h: number, r: number, colour: string) => {
    const foot = post(p, r),
      head = post(q, r)
    rise(foot, y, h, 12, 0.62, head, 3, colour)
  }
  const bar = (l: number, r: number, v: number, y: number, h: number, width: number, tint: string) => {
    const part = strip(at(l, v), at(r, v), width)
    rise(part, y, y + h, 12, 0.51, part, 3, tint)
  }
  const paint = '#ca783e',
    gold = '#d8aa65'
  const sides = [at(-0.94, -0.94), at(-0.94, 0.94), at(0.94, 0.94), at(0.94, -0.94)]
  for (let i = 0; i < 4; i++) {
    const p = sides[i],
      q = sides[(i + 1) % 4]
    spar(p, p, base, crown, 0.37, paint)
    for (let j = 0; j < 10; j++)
      spar(
        j % 2 ? p : q,
        j % 2 ? q : p,
        base + ((crown - base) * j) / 10,
        base + ((crown - base) * (j + 1)) / 10,
        0.19,
        gold,
      )
  }
  const motor = post(at(0), 3.12)
  rise(motor, crown - 2.6, crown + 0.21, 12, 0.58, motor, 3, paint)
  bar(-short, -short + 4.52, 0, crown - 2.47, 3.26, 2.25, '#845b42')
  bar(-short, long, 0, crown + 0.8, 0.38, 0.47, gold)
  for (const v of [-0.61, 0.61]) bar(-short, long, v, crown - 0.63, 0.45, 0.4, paint)
  for (let j = 0; j < 26; j++) {
    const l = -short + ((short + long) * j) / 26
    const r = l + (short + long) / 26
    spar(at(j % 2 ? l : r), at(j % 2 ? r : l), crown - 0.53, crown + 0.86, 0.27, paint)
  }
  const cabin = post(at(1.47, -1), 2.07)
  rise(cabin, crown - 3.15, crown - 0.88, 12, 0.62, cabin, 3, charcoal)
}

// Measured sheet, platform, top slab and core elevations. The visible
// construction lights are projected onto the front edge only.
function january(rise: Build, frame: Exclude<MarinaDate, 'complete'>) {
  const { rows, palette } = stages
  const [base, platform, screen, slab, top] = [
    rows.glazing,
    rows.gantry,
    rows.net,
    rows.slab,
    rows.core,
  ].map((x) => x.height)
  const wall = body.ring as Point[]
  rise(wall, 22, base, 21, 0.43, wall, pitch, palette.glass)
  const centre = zone(0.27, 0.78, 7, depth - 7)
  rise(centre, base, top, 19, 0.45, centre, pitch, palette.slab)
  const n = Math.round((screen - base) / pitch)
  for (let j = 0; j <= n; j++) {
    const y = base + (j * (screen - base)) / n
    rim(rise, y, 0.74, 0.16, palette.slab)
    if (j === n) continue
    const soffit = zone(0.012, 0.988, 1.4, depth - 0.9)
    rise(soffit, y, y + (screen - base) / n - 0.74, 19, 0.14, soffit, pitch, charcoal)
  }
  for (const v of [0.48, depth - 0.46]) {
    for (let j = 0; j <= 5; j++) {
      const col = post(spot(0.012 + (0.976 * j) / 5, v), 1.02)
      rise(col, base, screen, 12, 0.43, col, 4, concrete)
    }
  }
  const wrap = zone(-0.03, 1.03, -1.48, depth + 1.48)
  rise(wrap, screen, slab, 19, 0.86, wrap, pitch, palette.guard)
  const narrow = zone(0.261, 0.79, 6.15, depth - 6)
  rise(narrow, slab + 5, top, 19, 0.74, narrow, pitch, palette.screen)
  rim(rise, platform, 2.15, 4.06, palette.band)
  rim(rise, platform + 0.58, 0.58, 3.65, aluminium)
  rim(rise, slab + 0.46, 0.75, 1.58, palette.slab)
  for (let j = 0; j < 11; j++) {
    const q = post(spot(-0.02 + (1.04 * j) / 10, -1.72), 0.47)
    rise(q, screen, slab + 0.6, 12, 0.61, q, 4, '#64756c')
  }
  for (const entry of stages.lights) {
    const [u, y, w, colour] = entry as [number, number, number, string]
    const setback = y > slab + 1 ? 5.8 : Math.abs(y - platform) < 3 ? -4.26 : y > screen ? -1.92 : -0.39
    const lamp = strip(spot(u - w / length / 2, setback), spot(u + w / length / 2, setback), 0.44)
    rise(lamp, y - 0.54, y + 0.65, 18, 0.78, lamp, 3, colour)
  }
  hoist(rise, frame)
}
export function marina(rise: Build, frame: MarinaDate) {
  if (frame === 'complete') completed(rise)
  else january(rise, frame)
}
