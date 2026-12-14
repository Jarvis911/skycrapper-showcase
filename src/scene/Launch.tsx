import { useMemo } from 'react'
import * as T from 'three'
import photo from './bridge-photo.json'
import shape from './launch-profile.json'
import { Ribbon, type Point3 } from './Ribbon'

// Intersect the two ends with the same local waterline. The vertical
// and horizontal pixel scales differ on this cropped photograph.
const [[x0, z0], [x1, z1]] = photo.hull
const length = Math.hypot(x1 - x0, z1 - z0)
const unit = length / 161
const vertical = unit * photo.stretch
export const launchFrame = new T.Vector4(x1, z1, (x1 - x0) / length, (z1 - z0) / length)
export const wakeLength = (shape.wake[1] - shape.wake[0]) * unit

// Beam is estimated. Coordinates along and above the water are read
// from the April 2022 reference. All parts share one draw call.
export function craft() {
  const g = new Ribbon()
  const yellow = shape.hull,
    ink = '#1d2628',
    glass = shape.glass,
    trim = '#c7c5b9'
  const at = (u: number, v: number, w: number): Point3 => [(u - 811) * unit, (790 - v) * vertical, w]
  function tube(a: Point3, b: Point3, r: number, col: string) {
    const from = new T.Vector3(...a),
      to = new T.Vector3(...b)
    const q = new T.Quaternion().setFromUnitVectors(
      new T.Vector3(0, 1, 0),
      to.clone().sub(from).normalize(),
    )
    function radial(n: number, p: T.Vector3): Point3 {
      const t = (n * Math.PI) / 4
      return new T.Vector3(r * Math.cos(t), 0, r * Math.sin(t)).applyQuaternion(q).add(p).toArray()
    }
    for (let n = 0; n < 8; n++)
      g.quad(radial(n, from), radial(n + 1, from), radial(n + 1, to), radial(n, to), col)
  }
  function solid(profile: number[][], w: number, col: string) {
    const center = profile.reduce(
      ([a, b], [u, v]) => [a + u / profile.length, b + v / profile.length],
      [0, 0],
    )
    for (let i = 0; i < profile.length; i++) {
      const [u, v] = profile[i],
        [t, r] = profile[(i + 1) % profile.length]
      g.quad(at(u, v, -w), at(t, r, -w), at(t, r, w), at(u, v, w), col)
      for (const s of [-1, 1])
        g.quad(at(u, v, s * w), at(t, r, s * w), at(center[0], center[1], s * w), at(u, v, s * w), col)
    }
  }
  const rub = (x: number) => {
    const rail = shape.rail
    const idx = Math.max(
      1,
      rail.findIndex(([u]) => x <= u),
    )
    const [u, v] = rail[idx - 1],
      [t, r] = rail[idx]
    return v + ((r - v) * (x - u)) / (t - u)
  }
  // Flared bow, hard chine, lower strake and rubber gunwale.
  const frames = [[811, 782.5], ...shape.rim].map(([u, v]) => {
    const width =
      0.045 + 2.06 * (1 - Math.exp(-(u - 811) / 12.3)) * (1 - 0.09 * Math.max(0, (u - 919) / 43))
    const h = rub(u)
    return [
      at(u, v, -width * 0.94),
      at(u, v, width * 0.94),
      at(u, h - 0.55, width),
      at(u, h + 0.57, width),
      at(u + 1.1, h + 2.7, width * 0.91),
      at(u + 2, h + 3.8, width * 0.79),
      at(u + 4, 795.1, 0),
      at(u + 2, h + 3.8, -width * 0.79),
      at(u + 1.1, h + 2.7, -width * 0.91),
      at(u, h + 0.57, -width),
      at(u, h - 0.55, -width),
    ]
  })
  const colors = ['#ffcd3e', yellow, ink, '#c38a27', ink, '#77736a', '#77736a', ink, '#c38a27', ink, yellow]
  for (let i = 1; i < frames.length; i++) {
    const a = frames[i - 1],
      b = frames[i]
    for (let j = 0; j < a.length; j++) {
      const k = (j + 1) % a.length
      g.quad(a[j], a[k], b[k], b[j], colors[j])
    }
  }
  const last = frames.at(-1)!
  for (let j = 0; j < 5; j++) g.quad(last[j], last[j + 1], last[10 - j], last[(11 - j) % 11], colors[j])
  solid(
    [
      [845, 777],
      [860, 760],
      [916, 760],
      [922, 777],
    ],
    1.57,
    yellow,
  )
  solid(shape.roof, 1.79, '#ffd157')
  const pane = (u: number, v: number, s: number) => at(u, v, s * 1.595)
  for (const s of [-1, 1]) {
    const [a, b, c, d] = shape.windscreen.map(([u, v]) => pane(u, v, s))
    g.quad(a, b, c, d, ink)
    for (const [lo, hi] of shape.windows) {
      const l = lo - 1.6,
        r = hi - 1.6
      g.quad(pane(lo, 762, s), pane(hi, 762, s), pane(r, 774, s), pane(l, 774, s), ink)
      g.quad(
        at(lo + 0.33, 763.6, s * 1.61),
        at(hi - 0.33, 763.6, s * 1.61),
        at(r - 0.25, 773, s * 1.61),
        at(l + 0.25, 773, s * 1.61),
        glass,
      )
      tube(at(lo + 0.23, 763.6, 1.621 * s), at(hi - 0.23, 763.6, 1.621 * s), 0.017, '#bbd1c6')
    }
    tube(at(873, 763, 1.628 * s), at(871.9, 773.5, 1.628 * s), 0.035, ink)
    // Forward safety rail and the open stern beneath the arched cover.
    const rail = [
      [812, 778, 0.06],
      [818, 770, 0.92],
      [836, 768, 1.56],
      [849, 768, 1.62],
    ]
    for (let i = 1; i < rail.length; i++) {
      const [u, v, w] = rail[i],
        [t, r, bw] = rail[i - 1]
      tube(at(t, r, s * bw), at(u, v, s * w), 0.026, trim)
      tube(at(u, v, s * w), at(u + 1, 777.9, s * w), 0.024, trim)
    }
    for (const u of [921, 935]) tube(at(u, 777, s * 1.56), at(u - 1, 760, s * 1.56), 0.038, ink)
    for (const y of [766, 772, 775]) tube(at(920, y, s * 1.56), at(937, y, s * 1.56), 0.04, ink)
    tube(at(915, 759, s * 1.58), at(937, 759, s * 1.58), 0.064, ink)
    for (let j = 0; j < 3; j++)
      tube(at(956, 779 + j * 2, s * 0.766), at(966, 776.5 + j * 2, s * 0.766), 0.054, '#6e7166')
  }
  solid(
    [
      [915, 758],
      [935, 758],
      [940, 760],
      [915, 760],
    ],
    1.69,
    ink,
  )
  solid(shape.motor, 0.755, ink)
  tube(at(901, 758, 0), at(901, 746, 0), 0.043, trim)
  tube(at(899, 756, 0), at(907, 756, 0), 0.099, '#eeeade')
  tube(at(928, 759, -1.57), at(928, 759, 1.57), 0.081, ink)
  return g.finish()
}
export function Launch({ night }: { night: number }) {
  const hull = useMemo(craft, [])
  const daylight = 1 - night * 0.92
  const wash = new T.Color(daylight, daylight, daylight)
  return (
    <mesh
      name="Ba Son · April 2022"
      ref={(m) => {
        m?.layers.enable(6)
      }}
      geometry={hull}
      position={[x0, -1.85, z0]}
      rotation-y={Math.atan2(z0 - z1, x1 - x0)}
    >
      <meshBasicMaterial color={wash} side={T.DoubleSide} vertexColors />
    </mesh>
  )
}
