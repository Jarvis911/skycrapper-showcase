import { bridgeZ, riseAt, boulevardX, d6X } from './Alignment'
import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import * as T from 'three'
import { Draw, pi, random } from './kit'
import { car } from './BaSonBridge'

// Both geometry and dusk lights use the same lane, speed and phase.
function routes() {
  const r = random(623)
  const paths = []
  for (const [cx, cz, a, len, count] of [
    [234, bridgeZ, 0, 648, 12],
    [-66.5, 0, pi / 2, 345, 8],
    [51.5, 0, pi / 2, 345, 8],
  ]) {
    for (let i = 0; i < count; i++) {
      const s = i % 2 ? 1 : -1
      const lane = s * (a === 0 ? (i % 4 < 2 ? 2.18 : 5.42) : cx < 0 ? (i % 4 < 2 ? 4.1 : 8.1) : 2.51)
      const x = cx - Math.sin(a) * lane,
        z = cz + Math.cos(a) * lane
      const offset = (len * (i + 0.44 * r())) / count
      const speed = s * ((a === 0 ? 11 : 7) + (i % 4 < 2 ? 1.7 : 0))
      paths.push({ x, z, a, len, offset, speed, yaw: pi / 2 - a + (s < 0 ? pi : 0), bike: i % 5 === 2 })
    }
  }
  return paths
}
export const vehicles = routes()

// Share a single set of draw calls across all lanes. Each vehicle owns
// several rigid parts, whose local matrices are immutable.
function instances() {
  const builder = new Draw()
  const owners = new Map<string, number[]>()
  const poses = vehicles.map(({ yaw, bike }, i) => {
    car(builder, 0, 0, 0, yaw, i, bike)
    for (const [key, batch] of builder.batches) {
      const ids = owners.get(key) ?? []
      while (ids.length < batch.matrices.length) ids.push(i)
      owners.set(key, ids)
    }
    return new T.Matrix4()
  })
  const group = builder.build()
  group.userData.blocks = []
  const parts = Array.from(builder.batches, ([key, batch], i) => {
    const mesh = group.children[i] as T.InstancedMesh
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.castShadow = false
    mesh.frustumCulled = false
    mesh.raycast = () => {}
    return { mesh, local: batch.matrices, owner: owners.get(key)! }
  })
  return { group, parts, poses, scratch: new T.Matrix4() }
}

export function Traffic() {
  const { group, parts, poses, scratch } = useMemo(instances, [])
  useFrame(({ clock }) => {
    if (group.parent?.visible === false) return
    for (let i = 0; i < vehicles.length; i++) {
      const { x, z, a, len, speed, offset } = vehicles[i]
      const displacement = T.MathUtils.euclideanModulo(clock.elapsedTime * speed + offset, len) - len / 2
      const X = x + Math.cos(a) * displacement,
        Z = z + Math.sin(a) * displacement
      const road = x < 0 ? boulevardX : d6X
      const pose = poses[i]
      if (a === 0)
        pose.makeRotationZ(Math.atan2(riseAt(X + 1) - riseAt(X - 1), 2)).setPosition(X, 0.05 + riseAt(X), Z)
      else
        pose
          .makeRotationY(Math.atan2(road(Z + 1) - road(Z - 1), 2))
          .setPosition(X + road(Z) - (x < 0 ? -66.5 : 51.5), 0.05, Z)
    }
    for (const { mesh, local, owner } of parts) {
      for (let j = 0; j < local.length; j++)
        mesh.setMatrixAt(j, scratch.multiplyMatrices(poses[owner[j]], local[j]))
      mesh.instanceMatrix.needsUpdate = true
    }
  })
  useEffect(() => () => parts.forEach(({ mesh }) => mesh.dispose()), [parts])
  return <primitive object={group} name="traffic" />
}
