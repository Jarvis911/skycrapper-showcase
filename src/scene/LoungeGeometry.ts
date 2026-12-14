import * as T from 'three'

// A radiused, continuous seat and a matching curved back with a small rake.
export function arcSeat(back: boolean) {
  const width = back ? 2.57 : 2.44,
    depth = back ? 0.239 : 0.88,
    h = back ? 0.692 : 0.315
  // Keep subdivisions across the long flat part before bending it.
  const g = new T.BoxGeometry(1, 1, 36, 12, 12)
  const round = back ? 0.112 : 0.143
  const core = new T.Vector3(14 / 36, 2 / 12, 2 / 12)
  const size = new T.Vector3(width / 2 - round, h / 2 - round, depth / 2 - round)
  const p = new T.Vector3(),
    base = new T.Vector3(),
    weights = new T.Vector3(3, 1, 1)
  const v = g.attributes.position
  for (let i = 0; i < v.count; i++) {
    p.fromBufferAttribute(v, i)
    base.x = T.MathUtils.clamp(p.x, -core.x, core.x)
    base.y = T.MathUtils.clamp(p.y, -core.y, core.y)
    base.z = T.MathUtils.clamp(p.z, -core.z, core.z)
    p.sub(base).multiply(weights).normalize().multiplyScalar(round)
    p.add(base.divide(core).multiply(size))
    v.setXYZ(i, p.x, p.y, p.z)
    const a = (v.getX(i) * 1.63) / width
    const radius = 1.435 + (back ? 0.379 : 0) + v.getZ(i) + (back ? v.getY(i) * 0.123 : 0)
    v.setXYZ(i, radius * Math.sin(a), v.getY(i), radius * Math.cos(a) - 1.435)
  }
  g.computeVertexNormals()
  return g
}
export function floorCushion() {
  const g = new T.SphereGeometry(1, 48, 32)
  const v = g.attributes.position
  for (let i = 0; i < v.count; i++) {
    const a = Math.atan2(v.getZ(i), v.getX(i)),
      t = (v.getY(i) + 1) / 2
    const folds =
      0.037 * Math.sin(13 * a + 2 * t) + 0.024 * Math.cos(19 * a - 7 * t) + 0.035 * Math.sin(5 * a + t)
    const r = Math.pow(4 * t * (1 - t), 0.337) * (0.691 - 0.362 * t + folds * (0.45 + t))
    const y =
      t -
      0.305 * Math.pow(t, 2) * Math.cos(2 * a + 0.83) * r -
      0.246 * Math.pow(t, 12) +
      0.061 * Math.sin(9 * a + 1.2) * r
    v.setXYZ(i, r * Math.cos(a), Math.max(0, y), r * Math.sin(a) - 0.228 * t * t)
  }
  g.computeVertexNormals()
  return g
}
