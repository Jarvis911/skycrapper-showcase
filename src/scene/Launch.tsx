import { useMemo } from 'react'
import * as T from 'three'
import photo from './bridge-photo.json'
import { Ribbon, type Point3 } from './Ribbon'

// The yellow launch seen under the pylon in the April 2022 photograph.
// Hull ends are intersections of two image rays with the water plane.
// Cabin and gunwale profiles use the same image scale, beam is an estimate.
const [[x0, z0], [x1, z1]] = photo.hull
const length = Math.hypot(x1 - x0, z1 - z0)
const unit = length / 161
function craft() {
  const g = new Ribbon()
  type Strake = [number, number, number, number]
  function skin(rows: Strake[], colours: string[]) {
    const contours = rows.map(([u, v, hw, depth]) => {
      const x = (u - 811) * unit
      const y = (790 - v) * unit
      return [
        [x, y, -hw],
        [x, y, hw],
        [x, y - depth, hw * 0.78],
        [x, y - depth, -hw * 0.78],
      ] as Point3[]
    })
    const n = contours.length
    for (let i = 1; i < n; i++)
      for (let j = 0; j < 4; j++) {
        const a = contours[i - 1],
          b = contours[i],
          k = (j + 1) % 4
        g.quad(a[j], a[k], b[k], b[j], colours[j])
      }
    g.quad(...(contours[0] as [Point3, Point3, Point3, Point3]), colours[1])
    g.quad(...(contours.at(-1)! as [Point3, Point3, Point3, Point3]), colours[1])
  }
  const yellow = '#efb42b',
    ink = '#212f35',
    glass = '#264752'
  skin(
    [
      [811, 779, 0.06, 0.17],
      [826, 783, 1.76, 1.09],
      [849, 783, 2.25, 1.42],
      [938, 783, 2.36, 1.48],
      [963, 783, 2.14, 1.32],
    ],
    ['#6d7572', '#343839', '#293638', '#343839'],
  )
  skin(
    [
      [811, 777, 0.06, 0.39],
      [826, 776, 1.83, 1.12],
      [849, 776, 2.29, 1.24],
      [938, 776, 2.37, 1.22],
      [963, 780, 2.22, 0.65],
    ],
    ['#e6b041', yellow, ink, yellow],
  )
  skin(
    [
      [835, 775, 1.39, 0.16],
      [854, 759, 1.69, 2.54],
      [907, 759, 1.82, 2.5],
      [942, 777, 1.92, 0.1],
    ],
    ['#e0a32c', yellow, '#bc8a28', yellow],
  )
  skin(
    [
      [846, 762, 1.3, 0.22],
      [854, 757, 1.72, 0.32],
      [907, 757, 1.84, 0.32],
      [917, 762, 1.78, 0.24],
    ],
    ['#f9d462', yellow, ink, yellow],
  )
  for (const s of [-1, 1]) {
    const p = (u: number, v: number, w: number): Point3 => [(u - 811) * unit, (790 - v) * unit, s * w]
    g.quad(p(841, 774, 1.72), p(855, 761, 1.8), p(862, 761, 1.82), p(858, 774, 1.79), ink)
    for (let j = 0; j < 4; j++) {
      const u = 863 + j * 10.9,
        w = 1.85 + j * 0.022
      g.quad(p(u, 761, w), p(u + 9.7, 761, w + 0.026), p(u + 9.7, 772, w + 0.024), p(u, 772, w), glass)
    }
    g.quad(p(907, 761, 1.94), p(916, 764, 1.96), p(929, 772, 2), p(907, 772, 1.94), ink)
    for (let j = 0; j < 3; j++) {
      const u = 927 + j * 10
      g.quad(p(u, 780, 2.4), p(u + 5.4, 780, 2.4), p(u + 5.4, 781.9, 2.4), p(u, 781.9, 2.4), ink)
    }
  }
  skin(
    [
      [956, 773, 1.18, 1.96],
      [965, 772, 1.32, 2.26],
      [972, 779, 0.85, 1.17],
    ],
    [ink, ink, ink, ink],
  )
  return g.finish()
}
export function Launch() {
  const hull = useMemo(craft, [])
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
      <meshLambertMaterial side={T.DoubleSide} vertexColors />
    </mesh>
  )
}
