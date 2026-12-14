import * as T from 'three'

// A dimensionless profile in local vehicle space, nose towards +Z.
// Stations contain height, half-width, front, rear, and corner bevel.
export function profileShell(stations: number[][]) {
  const p: number[] = [],
    tri: number[] = []
  for (const [y, w, front, rear, chamfer] of stations) {
    const i = p.length / 3
    for (const [x, z] of [
      [-w + chamfer, front],
      [w - chamfer, front],
      [w, front - chamfer * 1.4],
      [w, rear + chamfer * 1.22],
      [w - chamfer, rear],
      [-w + chamfer, rear],
      [-w, rear + chamfer * 1.22],
      [-w, front - chamfer * 1.4],
    ])
      p.push(x, y, z)
    if (!i) continue
    for (let j = 0; j < 8; j++) {
      const a = i + j,
        b = i + ((j + 1) % 8)
      tri.push(a - 8, b - 8, b, a - 8, b, a)
    }
  }
  const end = p.length / 3 - 8
  for (let j = 1; j < 7; j++) {
    tri.push(end, end + j, end + j + 1, 0, j + 1, j)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setIndex(tri)
  g.computeVertexNormals()
  return g
}
export const body = profileShell([
  [-0.5, 0.449, 0.479, -0.477, 0.078],
  [-0.41, 0.476, 0.496, -0.492, 0.066],
  [-0.02, 0.5, 0.5, -0.5, 0.051],
  [0.18, 0.488, 0.493, -0.497, 0.054],
  [0.28, 0.482, 0.467, -0.488, 0.071],
  [0.43, 0.474, 0.318, -0.478, 0.091],
  [0.5, 0.444, 0.221, -0.439, 0.074],
])
export const cabin = profileShell([
  [-0.5, 0.5, 0.5, -0.5, 0.047],
  [-0.34, 0.49, 0.469, -0.475, 0.06],
  [0.32, 0.427, 0.229, -0.312, 0.071],
  [0.47, 0.393, 0.157, -0.274, 0.07],
  [0.5, 0.367, 0.133, -0.255, 0.051],
])
export const fairing = profileShell([
  [-0.5, 0.41, 0.49, -0.408, 0.13],
  [-0.25, 0.46, 0.5, -0.456, 0.07],
  [0.14, 0.5, 0.24, -0.49, 0.107],
  [0.44, 0.418, 0.142, -0.5, 0.17],
  [0.5, 0.336, 0.072, -0.276, 0.095],
])
