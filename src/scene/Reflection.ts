import type * as T from 'three'

export function reflectedLens(source: T.Camera, mirror: T.PerspectiveCamera) {
  // Reflection in the river surface changes handedness. Flip the local X
  // axis as well, and mirror the lens's off-axis horizontal centre. This
  // preserves roll and the asymmetric crops in the photographic cameras.
  mirror.matrixWorld.copy(source.matrixWorld)
  const m = mirror.matrixWorld.elements
  m[1] *= -1
  m[5] *= -1
  m[9] *= -1
  m[13] = -3.7 - m[13]
  m[0] *= -1
  m[1] *= -1
  m[2] *= -1
  mirror.matrixWorld.decompose(mirror.position, mirror.quaternion, mirror.scale)
  mirror.updateMatrixWorld()
  mirror.projectionMatrix.copy(source.projectionMatrix)
  const lens = mirror.projectionMatrix.elements
  lens[8] *= -1
  // Allow a few percent of border for refraction by small waves.
  for (const k of [0, 5, 8, 9]) lens[k] *= 0.948
  mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert()
}

// Off-axis projection of the glass rectangle at the level of R12.
// Its plane is the near clip. Objects behind the glass cannot reappear.
export function wallCamera(lens: T.PerspectiveCamera, eye: T.Vector3, plane: number) {
  const d = plane - eye.z
  lens.position.set(eye.x, eye.y, plane + d)
  lens.quaternion.identity()
  lens.near = d + 0.09
  lens.far = d + 380
  const factor = lens.near / d
  lens.projectionMatrix.makePerspective(
    (-42 - eye.x) * factor,
    (42 - eye.x) * factor,
    (125 - eye.y) * factor,
    (-1 - eye.y) * factor,
    lens.near,
    lens.far,
  )
  lens.projectionMatrixInverse.copy(lens.projectionMatrix).invert()
  lens.updateMatrixWorld()
}
