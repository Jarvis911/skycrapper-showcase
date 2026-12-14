import * as T from 'three'

export type Point3 = [number, number, number]
export type Section = (offset: number, height: number) => Point3

// Mapped polylines share vertices at mitred joins. A single material
// carries the colours of the fascia, concrete, stone and markings.
export class Ribbon {
  private positions: number[] = []
  private colors: number[] = []
  private indices: number[] = []
  private color = new T.Color()
  private regions: [number, number][] = []
  // Ranges let the deck, asphalt and pylon share one draw call.
  surface(id: number) {
    this.regions.push([this.positions.length / 3, id])
  }
  quad(a: Point3, b: Point3, c: Point3, d: Point3, tint: string) {
    const start = this.positions.length / 3
    this.positions.push(...a, ...b, ...c, ...d)
    const { r, g, b: blue } = this.color.set(tint)
    for (let i = 0; i < 4; i++) this.colors.push(r, g, blue)
    this.indices.push(start, start + 1, start + 2, start, start + 2, start + 3)
  }
  triangle(a: Point3, b: Point3, c: Point3, tint: string) {
    const first = this.positions.length / 3
    this.positions.push(...a, ...b, ...c)
    this.color.set(tint)
    for (let i = 0; i < 3; i++) this.colors.push(this.color.r, this.color.g, this.color.b)
    this.indices.push(first, first + 1, first + 2)
  }
  face(ring: number[][], y: number, tint: string) {
    const offset = this.positions.length / 3
    const path = ring.map(([x, z]) => new T.Vector2(x, z))
    this.color.set(tint)
    for (const [x, z] of ring) {
      this.positions.push(x, y, z)
      this.colors.push(this.color.r, this.color.g, this.color.b)
    }
    for (const [a, b, c] of T.ShapeUtils.triangulateShape(path, []))
      this.indices.push(offset + a, offset + c, offset + b)
  }
  finish() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.positions, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3))
    if (this.regions.length) {
      const attribute = new Float32Array(this.positions.length / 3)
      this.regions.forEach(([start, id], i) => attribute.fill(id, start, this.regions[i + 1]?.[0]))
      g.setAttribute('surfaceId', new T.BufferAttribute(attribute, 1))
    }
    g.setIndex(this.indices)
    g.computeVertexNormals()
    g.computeBoundingSphere()
    return g
  }
}

// Offset normal of each segment. Clip very acute corners at footway turns.
export function sectionsAlong(points: number[][], grade: (s: number, i: number) => number = () => 0) {
  const closed =
    points.length > 2 && points[0][0] === points.at(-1)![0] && points[0][1] === points.at(-1)![1]
  const normals = points.slice(1).map(([x, z], i) => {
    const u = x - points[i][0],
      v = z - points[i][1]
    const l = Math.hypot(u, v)
    return { x: -v / (l || 1), z: u / (l || 1), l }
  })
  let s = 0
  return points.map(([x, z], i) => {
    const a = normals[i - 1] ?? (closed ? normals.at(-1)! : normals[0])
    const b = normals[i] ?? (closed ? normals[0] : a)
    if (i > 0) s += a.l
    const denom = Math.max(0.58, 1 + a.x * b.x + a.z * b.z)
    const dx = (a.x + b.x) / denom,
      dz = (a.z + b.z) / denom
    const y = grade(s, i)
    const at: Section = (offset, h) => [x + offset * dx, y + h, z + offset * dz]
    return { at, x, z, s, y }
  })
}

export function ribbon(
  mesh: Ribbon,
  a: Section,
  b: Section,
  left: number,
  right: number,
  y: number,
  tint: string,
) {
  mesh.quad(a(left, y), a(right, y), b(right, y), b(left, y), tint)
}
