import waterfront from './waterfront.json'
import { Ribbon, sectionsAlong, ribbon, type Point3, type Section } from './Ribbon'
import { bridgeLine, start, end, grade, merge, riseAt, widthAt, mainPier } from './Alignment'

// The profile follows the middle of the concrete shaft in the 1350 x 900
// side photo Cầu Ba Son, TP.HCM, 042022.jpg (Wikimedia Commons).
// Tracing is proportional. It does not establish surveyed dimensions.
export const profile = [
  [826, 705],
  [830, 653],
  [837, 604],
  [848, 553],
  [860, 503],
  [874, 455],
  [890, 409],
  [906, 361],
  [920, 316],
  [937, 277],
  [949, 250],
]
const center = bridgeLine(mainPier)
const axis = (u: number) => {
  const y = 705 - u * (705 - 250)
  const i = Math.max(
    1,
    profile.findIndex((p) => p[1] <= y),
  )
  const [x0, y0] = profile[i - 1],
    [x1, y1] = profile[i]
  const x = x0 + (x1 - x0) * ((y - y0) / (y1 - y0))
  return mainPier - ((x - 826) * 94.98) / 455
}
export function leg(u: number, sign: number): Point3 {
  return [axis(u), 12.52 + 94.98 * u, center + sign * (3.68 + 11.69 * (1 - u))]
}

function pylon(g: Ribbon) {
  // Chamfered cross sections give the side profile its flat facets.
  // Carry the two outer surfaces continuously round the open crown.
  type Ring = Point3[]
  function section(pos: Point3, sign: number, a: number, dx: number, r: number) {
    const [x, y, z] = pos
    const ring: Ring = []
    for (const [s, t] of [
      [-0.83, -1],
      [0.83, -1],
      [1, -0.72],
      [1, 0.72],
      [0.83, 1],
      [-0.83, 1],
      [-1, 0.72],
      [-1, -0.72],
    ]) {
      ring.push([x + s * dx, y + Math.sin(a) * t * r, z + sign * Math.cos(a) * t * r])
    }
    return ring
  }
  function join(a: Ring, b: Ring) {
    const tones = ['#b3b1ad', '#c0bfb9', '#dedfd9', '#deded8', '#e2e2dc', '#d7d7cd', '#d3d1cc', '#c2c1be']
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8
      g.quad(a[i], a[j], b[j], b[i], tones[i])
    }
  }
  for (const sign of [-1, 1]) {
    let prev = section([mainPier, 2.3, center + sign * 15.46], sign, 0, 5.62, 2.55)
    for (let j = 0; j <= 40; j++) {
      const u = j / 40
      const next = section(leg(u, sign), sign, 0, 4.63 - 2.86 * u, 2.16 - 0.73 * u)
      join(prev, next)
      prev = next
    }
    for (let i = 1; i <= 14; i++) {
      const a = ((i / 14) * Math.PI) / 2
      const next = section(
        [axis(1) - 1.9 * Math.sin(a), 107.5 + 3.68 * Math.sin(a), center + sign * 3.68 * Math.cos(a)],
        sign,
        a,
        1.77,
        1.43 + 0.39 * Math.sin(a),
      )
      join(prev, next)
      prev = next
    }
  }
}

// Draw the two mapped polylines away from their common junction. The
// mapped links include their level run-outs, longer than the viaducts.
export const branchRuns = [195.5, 192.7]
export function rampPaths() {
  const a = waterfront.ramps[945317489].slice().reverse()
  const b = waterfront.ramps[945317490]
  return [a, b].map((line, i) => {
    const pts: number[][] = [line[0]]
    let run = 0
    for (let j = 1; j < line.length; j++) {
      const [x, z] = line[j - 1],
        [u, v] = line[j]
      const span = Math.hypot(u - x, v - z)
      const n = Math.ceil(span / 5)
      for (let k = 1; k <= n; k++) {
        const t = Math.min(k / n, (branchRuns[i] - run) / span)
        pts.push([x + (u - x) * t, z + (v - z) * t])
        if (t < k / n) break
      }
      run += span
      if (run >= branchRuns[i] - 1e-5) break
    }
    return sectionsAlong(pts, (s) => 0.055 + riseAt(merge) * grade(1 - s / branchRuns[i])).map(
      (r, j, rows) => ({
        ...r,
        // Undocumented pier spacing is schematic and excluded from the map layer.
        support:
          j > 0 &&
          r.s > 36 &&
          r.s < branchRuns[i] - 38 &&
          Math.floor(r.s / 51) !== Math.floor(rows[j - 1].s / 51),
      }),
    )
  })
}

function deck(mesh: Ribbon, rows: ReturnType<typeof sectionsAlong>, ramp = false) {
  for (let i = 1; i < rows.length; i++) {
    const a = rows[i - 1],
      b = rows[i]
    const ax = a.at,
      bx = b.at
    const w0 = ramp ? 3.88 : widthAt(a.x) / 2
    const w1 = ramp ? 3.88 : widthAt(b.x) / 2
    const x = (a.x + b.x) * 0.5
    const s = (b.s + a.s) * 0.5
    const color = ramp ? '#49494a' : '#414246'
    mesh.quad(ax(-w0, 0), ax(w0, 0), bx(w1, 0), bx(-w1, 0), color)
    const thickness = ramp ? 1.44 : 2.68
    const ha = -Math.min(thickness, a.y + 2),
      hb = -Math.min(thickness, b.y + 2)
    const taper = ramp ? 0.67 : 0.56
    mesh.quad(ax(w0 * taper, ha), ax(-w0 * taper, ha), bx(-w1 * taper, hb), bx(w1 * taper, hb), '#9b9c9b')
    const band = (side: number, offset: number, y: number, width: number, h: number, col: string) => {
      const u = (w0 - offset) * side,
        v = (w1 - offset) * side
      const u1 = u - width * side,
        v1 = v - width * side
      mesh.quad(ax(u, y), ax(u, y + h), bx(v, y + h), bx(v, y), col)
      mesh.quad(ax(u1, y + h), ax(u1, y), bx(v1, y), bx(v1, y + h), col)
      mesh.quad(ax(u, y + h), ax(u1, y + h), bx(v1, y + h), bx(v, y + h), col)
    }
    for (const side of [-1, 1]) {
      const m = w0 * side,
        n = w1 * side
      mesh.quad(ax(m, 0), ax(m, -0.74), bx(n, -0.74), bx(n, 0), '#bfc3be')
      mesh.quad(ax(m, -0.74), ax(m * taper, ha), bx(n * taper, hb), bx(n, -0.74), '#adb0ab')
      const gore = ramp ? s < (side < 0 ? 26 : 40) : x > merge - 7 && x < (side < 0 ? 664 : 696)
      if (!gore) {
        const walk = ramp ? 0.39 : x > merge ? 1.05 : 2.57
        band(side, 0, 0, walk, 0.18, '#a7a7a2')
        band(side, 0.04, 0.18, 0.19, 0.29, '#e6e5da')
        for (const y of [0.73, 1.18]) band(side, 0.03, y, 0.11, 0.094, '#d3d6ce')
        const d = side * (walk + 0.21)
        mesh.quad(
          ax(m - d, 0.025),
          ax(m - d - 0.145 * side, 0.025),
          bx(n - d - 0.145 * side, 0.025),
          bx(n - d, 0.025),
          '#faf3d9',
        )
      }
    }
    if (!ramp) {
      ribbon(mesh, ax, bx, -0.45, 0.45, 0.45, '#dddcd0')
      for (const side of [-1, 1])
        mesh.quad(
          ax(side * 0.56, 0),
          ax(side * 0.45, 0.45),
          bx(side * 0.45, 0.45),
          bx(side * 0.56, 0),
          '#a5a7a6',
        )
    }
    // Preserve dash lengths through bends and changes of gradient.
    const lanes = ramp ? [0] : x < merge ? [-7.1, -3.78, 3.78, 7.1] : [-3.81, 3.81]
    const at =
      (d: number): Section =>
      (o, h) => {
        const p = ax(o, h),
          q = bx(o, h),
          frac = (d - a.s) / (b.s - a.s)
        return [p[0] + (q[0] - p[0]) * frac, p[1] + (q[1] - p[1]) * frac, p[2] + (q[2] - p[2]) * frac]
      }
    for (let j = Math.floor(a.s / 6) * 6; j < b.s; j += 6) {
      const lo = Math.max(j, a.s),
        hi = Math.min(j + 2.66, b.s)
      if (hi <= lo) continue
      for (const z of lanes) ribbon(mesh, at(lo), at(hi), z - 0.068, z + 0.068, 0.022, '#e9e8da')
    }
  }
}
export function structures() {
  const mesh = new Ribbon()
  const steps = Math.ceil((end - start) / 5)
  const xs = Array.from({ length: steps + 1 }, (_, i) => start + (i / steps) * (end - start))
  const rows = sectionsAlong(
    xs.map((x) => [x, bridgeLine(x)]),
    (_, i) => riseAt(xs[i]) + 0.039,
  )
  pylon(mesh)
  deck(mesh, rows)
  for (const ramp of rampPaths()) deck(mesh, ramp, true)
  return mesh.finish()
}
