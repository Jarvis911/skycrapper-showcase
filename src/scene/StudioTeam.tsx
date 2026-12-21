import { banks, chairOffset, counterSeats, deskX } from './Seating'
import * as T from 'three'
import { useMemo, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import { addIndoorLighting } from './LightField'
import type { Layout } from '../model'

// These are occupants of the illustrative fit-out only. Build the clothing
// and faces in chair space, with +Z toward the screen. Each part uses one
// indexed mesh so the hands and head can move without a separate skeleton.
type Point = [number, number, number]
type Ring = [number, number, number, number] // height, half width, half depth, centre Z
const tau = Math.PI * 2
class Surface {
  xyz: number[] = []
  colors: number[] = []
  indices: number[] = []
  ring(rows: Ring[], color: string, dx = 0, folds = 0) {
    const n = 20,
      base = this.xyz.length / 3,
      c = new T.Color(color)
    rows.forEach(([y, w, d, z], j) => {
      for (let k = 0; k < n; k++) {
        const a = (k * tau) / n,
          r = 1 + folds * (Math.sin(a * 6 + j) * 0.027 + Math.sin(a * 11 + j * 0.6) * 0.021)
        const v = 0.84 + 0.12 * Math.cos(a - 1.4) + 0.04 * Math.sin(a * 8 + j * 0.31) * folds
        this.xyz.push(dx + w * Math.sin(a) * r, y, z + d * Math.cos(a) * r)
        this.colors.push(c.r * v, c.g * v, c.b * v)
        if (j) {
          const i = base + j * n + k,
            h = base + j * n + ((k + 1) % n)
          this.indices.push(i - n, h - n, h, i - n, h, i)
        }
      }
    })
  }
  oval(p: Point, r: Point, col: string, rot: Point = [0, 0, 0]) {
    const base = this.xyz.length / 3,
      c = new T.Color(col)
    const m = new T.Matrix4().compose(
      new T.Vector3(...p),
      new T.Quaternion().setFromEuler(new T.Euler(...rot)),
      new T.Vector3(...r),
    )
    for (let j = 0; j <= 8; j++)
      for (let k = 0; k < 12; k++) {
        const a = (k * tau) / 12,
          e = ((j - 4) * tau) / 16
        const q = new T.Vector3(
          Math.sin(a) * Math.cos(e),
          Math.sin(e),
          Math.cos(a) * Math.cos(e),
        ).applyMatrix4(m)
        this.xyz.push(q.x, q.y, q.z)
        const v = 0.82 + 0.18 * Math.sin(e)
        this.colors.push(c.r * v, c.g * v, c.b * v)
        if (j) {
          const i = base + 12 * j + k,
            h = base + 12 * j + ((k + 1) % 12)
          this.indices.push(i - 12, h - 12, h, i - 12, h, i)
        }
      }
  }
  mesh(mat: T.Material) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.xyz, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3))
    g.setIndex(this.indices)
    g.computeVertexNormals()
    const m = new T.Mesh(g, mat)
    m.castShadow = m.receiveShadow = true
    return m
  }
}
function employee(id: number, bar: boolean, mat: T.Material) {
  const jacket = ['#e6d8bd', '#37506a', '#64847b', '#b77548', '#f0eee5', '#344351'][id % 6]
  const skin = ['#cc906c', '#b47854', '#e3ab88', '#b47550'][id % 4]
  const hair = ['#281b19', '#161618', '#382523', '#141518'][id % 4]
  const slacks = id % 2 ? '#32383f' : '#273446',
    ink = '#17191c'
  const b = new Surface(),
    h = new Surface(),
    root = new T.Group()
  const length = bar ? 0.256 : 0
  b.ring(
    [
      [0.491, 0.001, 0.001, 0],
      [0.514, 0.174, 0.122, 0],
      [0.584, 0.189, 0.137, 0.005],
      [0.67, 0.16, 0.117, 0.013],
    ],
    slacks,
  )
  b.ring(
    [
      [0.59, 0.157, 0.12, 0.011],
      [0.62, 0.197, 0.147, 0.02],
      [0.655, 0.185, 0.138, 0.033],
      [0.681, 0.184, 0.144, 0.035],
      [0.765, 0.156, 0.123, 0.043],
      [0.847, 0.172, 0.123, 0.053],
      [0.917, 0.189, 0.137, 0.066],
      [1.018, 0.212, 0.122, 0.074],
      [1.059, 0.19, 0.113, 0.081],
      [1.083, 0.131, 0.1, 0.09],
      [1.112, 0.05, 0.055, 0.087],
      [1.11, 0.001, 0.001, 0.09],
    ],
    jacket,
    0,
    1,
  )
  b.ring(
    [
      [1.055, 0.061, 0.071, 0.088],
      [1.15, 0.054, 0.061, 0.113],
      [1.204, 0.048, 0.052, 0.124],
    ],
    skin,
  )
  b.ring(
    [
      [1.064, 0.09, 0.086, 0.082],
      [1.115, 0.074, 0.079, 0.09],
      [1.116, 0.059, 0.063, 0.095],
    ],
    jacket,
  )
  for (const s of [-1, 1]) {
    b.oval([s * 0.104, 0.554, 0.204], [0.086, 0.089, 0.298], slacks, [0.066, s * 0.05, 0])
    b.oval([s * 0.129, 0.315, 0.43], [0.064, 0.268, 0.068], slacks, [-0.07, s * 0.06, 0])
    b.oval([s * 0.13, 0.078, 0.471], [0.065, 0.065, 0.139], ink, [0, s * 0.13, 0])
    b.oval([s * 0.13, 0.041, 0.47], [0.067, 0.02, 0.143], '#bfb4a2', [0, s * 0.13, 0])
    b.oval([s * 0.199, 0.902, 0.124], [0.069, 0.183, 0.077], jacket, [-0.27, 0, s * 0.09])
    b.oval(
      [s * 0.203, bar ? 0.814 : 0.79, bar ? 0.346 : 0.287],
      [0.055, 0.057, bar ? 0.252 : 0.196],
      jacket,
      [bar ? -0.19 : -0.115, -s * 0.26, 0],
    )
    b.oval([s * 0.165, bar ? 0.854 : 0.801, bar ? 0.55 : 0.44], [0.048, 0.046, 0.039], jacket, [0.2, 0, 0])
  }
  // The brow and cheek rings narrow into the jaw, with a separate hair cap.
  h.ring(
    [
      [-0.073, 0.002, 0.002, 0.048],
      [-0.064, 0.036, 0.035, 0.046],
      [-0.041, 0.059, 0.064, 0.027],
      [0.018, 0.078, 0.089, 0.006],
      [0.049, 0.079, 0.097, -0.005],
      [0.108, 0.074, 0.089, -0.009],
      [0.138, 0.054, 0.068, -0.011],
      [0.158, 0.001, 0.001, -0.016],
    ],
    skin,
  )
  h.oval([0, 0.009, 0.094], [0.014, 0.027, 0.014], skin, [-0.37, 0, 0])
  h.oval([0, -0.024, 0.089], [0.021, 0.003, 0.002], '#94554a')
  h.oval([0, 0.094, -0.025], [0.091, 0.094, 0.11], hair)
  h.oval([0, 0.048, -0.058], [0.086, 0.093, 0.071], hair)
  for (const s of [-1, 1]) {
    h.oval([s * 0.077, 0.015, 0.002], [0.014, 0.028, 0.016], skin)
    h.oval([s * 0.073, 0.071, -0.004], [0.016, 0.05, 0.052], hair, [0.66, 0, 0])
    h.oval([s * 0.033, 0.025, 0.087], [0.014, 0.003, 0.004], ink, [0, s * 0.42, 0])
    h.oval([s * 0.033, 0.039, 0.086], [0.022, 0.004, 0.004], hair, [0, s * 0.36, 0])
  }
  for (let j = -4; j <= 4; j++)
    h.oval([j * 0.014, 0.127 - 0.002 * j * j, 0.022], [0.028, 0.065, 0.069], hair, [-0.43, 0.12, 0.44])
  if (id % 3 === 0) {
    h.oval([0, 0.067, -0.133], [0.064, 0.063, 0.065], hair)
    h.oval([0, 0.072, -0.171], [0.053, 0.043, 0.039], hair)
  } else if (id % 3 === 2) {
    h.oval([0, -0.017, -0.086], [0.097, 0.163, 0.067], hair, [0.17, 0, 0])
    for (let s of [-1, 1]) h.oval([s * 0.081, -0.012, -0.021], [0.026, 0.125, 0.072], hair, [0.17, 0, 0])
  }
  if (id % 3 !== 2) {
    for (let s of [-1, 1]) {
      h.oval([s * 0.091, 0.018, 0.003], [0.025, 0.051, 0.045], ink)
      h.oval([s * 0.108, 0.018, 0.003], [0.014, 0.043, 0.039], id % 2 ? '#636f7b' : '#c9b8a3')
      h.oval([s * 0.092, 0.096, -0.01], [0.008, 0.085, 0.023], ink, [0, 0, s * 0.16])
    }
    h.oval([0, 0.176, -0.01], [0.084, 0.019, 0.025], ink)
  }
  const head = h.mesh(mat)
  head.position.set(0, 1.18, 0.119)
  root.add(b.mesh(mat), head)
  const hands = [-1, 1].map((s) => {
    const hand = new Surface()
    hand.oval([0, 0, 0], [0.042, 0.026, 0.074], skin, [0, -s * 0.26, 0])
    for (let f = 0; f < 4; f++)
      hand.oval([0.016 * f - 0.024, -0.009, 0.061], [0.009, 0.011, 0.038], skin, [0.18, 0, 0])
    const mesh = hand.mesh(mat)
    mesh.position.set(s * 0.125, bar ? 0.878 : 0.833, bar ? 0.61 : 0.505)
    root.add(mesh)
    return mesh
  })
  root.position.y = length
  return { root, head, hands, id, bar }
}
export function StudioTeam({ layout }: { layout: Layout }) {
  const team = useMemo(() => {
    const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.79 })
    addIndoorLighting(mat)
    const staff: ReturnType<typeof employee>[] = []
    function seat(x: number, z: number, yaw: number, bar = false) {
      const a = employee(staff.length, bar, mat)
      a.root.position.x = x
      a.root.position.z = z
      a.root.rotation.y = yaw
      staff.push(a)
    }
    for (const side of [-1, 1]) {
      const offset = 0.44 + chairOffset
      for (const { z, front, back } of banks.slice(0, layout === 'Fitted Office' ? 2 : 1)) {
        for (const i of front) seat(side * deskX(i), z + offset, Math.PI)
        for (const i of back) seat(side * deskX(i), z - offset, 0)
      }
    }
    for (const i of counterSeats) seat(23.505, 14.521 + i * 0.859, Math.PI / 2, true)
    return { staff, mat }
  }, [layout])
  const reduced = useMemo(() => matchMedia('(prefers-reduced-motion: reduce)').matches, [])
  useFrame(({ clock, camera }) => {
    if (reduced) return
    for (const { head, hands, id, bar, root } of team.staff) {
      const p = root.position
      if ((p.x - camera.position.x) ** 2 + (p.z - camera.position.z) ** 2 > 225) continue
      const t = clock.elapsedTime + id * 3.47
      head.rotation.y = 0.19 * Math.sin(t * 1.23) + 0.075 * Math.cos(t * 2.12)
      head.rotation.x = 0.096 + 0.128 * Math.cos(t * 1.66)
      head.position.y = 1.18 + 0.004 * Math.sin(t * 2.73)
      hands.forEach((m, k) => {
        m.position.y = (bar ? 0.876 : 0.834) + 0.006 * Math.sin(22 * t + 3 * k)
        m.rotation.y = 0.12 * Math.sin(3 * t + k)
      })
    }
  })
  useEffect(
    () => () => {
      team.mat.dispose()
      for (const a of team.staff)
        a.root.traverse((m) => {
          if (m instanceof T.Mesh) m.geometry.dispose()
        })
    },
    [team],
  )
  return (
    <group name="Studio team">
      {team.staff.map((a) => (
        <primitive key={a.id} object={a.root} />
      ))}
    </group>
  )
}
