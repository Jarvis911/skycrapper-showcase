import * as T from 'three'
import { base, hall, hallTop, mett, mettTop, mapHeight, ring, type Way } from '../scene/Footprints'
import { volumes } from '../scene/ThuThiem'

// Raycasts on the mapped envelopes ignore decorative fins, doors and
// vegetation. The nearest wall or roof determines the selected building.
type Envelope = { id: Way; vertices: T.Vector3[]; faces: number[][] }
function shell(id: Way, low: number, high: number): Envelope {
  const outline = ring(id).map(([x, z]) => new T.Vector2(x, z))
  const vertices = [low, high].flatMap((y) => outline.map((v) => new T.Vector3(v.x, y, v.y)))
  const n = outline.length
  const faces = T.ShapeUtils.triangulateShape(outline, []).map((f) => f.map((i) => i + n))
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n
    faces.push([i, j, i + n], [j, j + n, i + n])
  }
  return { id, vertices, faces }
}
const shells = [
  shell(hall, 19, hallTop),
  shell(base, 0, 19),
  shell(mett, 0, mettTop),
  ...volumes.map(([id, bottom]) => shell(id, bottom, mapHeight(id))),
]
export function pickBuilding(ray: T.Ray) {
  let distance = Infinity,
    nearest: { id: Way; y: number } | null = null
  const point = new T.Vector3()
  for (const { id, vertices, faces } of shells)
    for (const [i, j, k] of faces) {
      if (!ray.intersectTriangle(vertices[i], vertices[j], vertices[k], false, point)) continue
      const d = point.distanceToSquared(ray.origin)
      if (d < distance) {
        nearest = { id, y: point.y }
        distance = d
      }
    }
  if (!nearest) return null
  const { id, y } = nearest
  const floor =
    id === base
      ? Math.min(4, 1 + Math.floor((4 * y) / 19))
      : id === hall
        ? Math.min(29, 5 + Math.floor((26 * (y - 19)) / (hallTop - 19)))
        : null
  return { id, floor }
}
