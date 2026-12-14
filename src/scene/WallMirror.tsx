import { useFrame } from '@react-three/fiber'
import { useMemo, useEffect } from 'react'
import * as T from 'three'
import { hall, perimeter } from './Footprints'
import { ready } from './Atmosphere'
import { wallCamera } from './Reflection'

const centre = perimeter(hall).find((w) => w.fins && w.z < 0 && w.span > 40)!
export const referencePlane = centre.z

// The long R12 wall looks across the boulevard. Project the four
// corners of this wall into a rectangular render target from the
// reflected eye. Moving the orbit target alone does not invalidate it.
export function useWallMirror(active: boolean, hour: number) {
  const state = useMemo(() => {
    const target = new T.WebGLRenderTarget(512, 768, {
      minFilter: T.LinearMipmapLinearFilter,
      generateMipmaps: true,
    })
    const viewer = new T.PerspectiveCamera()
    viewer.layers.set(7)
    return {
      target,
      viewer,
      valid: new T.Vector2(0, referencePlane),
      origin: new T.Vector3(),
      stamp: -1,
      clear: new T.Color(),
    }
  }, [])
  useEffect(() => {
    let live = true
    ready.then(() => {
      if (live) state.stamp = -1
    })
    return () => {
      live = false
      state.target.dispose()
    }
  }, [state])
  useFrame(({ gl, scene, camera }) => {
    const { origin, viewer, target, valid, clear } = state
    const eye = camera.position
    if (!active || eye.z >= referencePlane - 1 || eye.lengthSq() > 360000) {
      valid.x = 0
      return
    }
    if (state.stamp === hour && valid.x === 1 && origin.distanceToSquared(eye) < 0.0025) return
    origin.copy(eye)
    state.stamp = hour
    wallCamera(viewer, eye, referencePlane)
    const saved = gl.getRenderTarget(),
      alpha = gl.getClearAlpha()
    const { autoUpdate, needsUpdate } = gl.shadowMap
    gl.getClearColor(clear)
    try {
      gl.shadowMap.autoUpdate = gl.shadowMap.needsUpdate = false
      gl.setRenderTarget(target)
      gl.setClearColor(0, 0)
      gl.clear()
      gl.render(scene, viewer)
      valid.x = 1
    } finally {
      gl.setRenderTarget(saved)
      gl.setClearColor(clear, alpha)
      gl.shadowMap.autoUpdate = autoUpdate
      gl.shadowMap.needsUpdate = needsUpdate
    }
  })
  return state
}
