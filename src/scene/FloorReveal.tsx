import * as T from 'three'
import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { height } from '../model'
import { hall, base, cap, hallTop, ring, type Way } from './Footprints'
import facade from '../assets/hallmark-dusk.webp'

// A single calibrated view of this site's dusk model. Project it back onto
// the mapped envelope while the two sections travel away from the plate.
const half = Math.tan((33 * Math.PI) / 180)
const pitch = (hallTop - 19) / 26
const sill = 19 + 13 * pitch
const office = height(18)
const view = new T.PerspectiveCamera(66, 9 / 16, 0.05, 5350)
view.position.set(-130, 52, -95)
view.lookAt(0, 54, 0)
view.updateMatrixWorld()
const projector = view.projectionMatrix.clone().multiply(view.matrixWorldInverse)
const { smoothstep, mix } = { smoothstep: T.MathUtils.smoothstep, mix: T.MathUtils.lerp }
export const duration = 10.4
export function tourLens(t: number, aspect: number) {
  const open = smoothstep(t, 0.4, 2.85)
  const arc = smoothstep(t, 1, 6.8)
  const circle = smoothstep(t, 4.3, 10.4)
  const pitch =
    mix(-Math.atan2(2, Math.hypot(130, 95)), 0.56, open) +
    0.61 * arc -
    (1.17 - Math.atan2(69, Math.hypot(43, 65))) * circle
  const angle =
    Math.atan2(130, 95) - 0.39 * open - 0.91 * arc + (Math.atan2(43, 65) - Math.atan2(130, 95) + 1.3) * circle
  const target = mix(54 - sill, -0.5, open) + 1.1 * arc
  const zoom = 1 - 0.15 * smoothstep(t, 0, 1.5)
  const focus = smoothstep(t, 0.85, 3.93)
  const fov = mix(66, 36, focus)

  const halfFrame = mix(
    Math.hypot(130, 95, 2) * half * zoom * Math.max(1, 0.55 / aspect),
    Math.max(33, 35.5 / aspect),
    focus,
  )
  const dist = halfFrame / Math.tan((fov * Math.PI) / 360)
  return { angle, pitch, target, dist, fov }
}
const vertex = `
 uniform mat4 projector;varying vec4 vPhoto;varying float y;
 void main(){y=position.y;vPhoto=projector*vec4(position,1.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
`
const fragment = `
 uniform float join,lit,dark;uniform sampler2D photo;
 varying vec4 vPhoto;varying float y;
 void main(){
 vec2 p=vPhoto.xy/vPhoto.w*.5+.5;
 vec3 col=texture2D(photo,p).rgb;
 float d=abs(y-join);
 col*=1.-.65*dark;
 col+=vec3(1.,.59,.21)*lit*(.4*exp(-d*.67)+1.4*exp(-d*4.6));
 gl_FragColor=vec4(col,1.);
 }`
function walls(id: Way, lo: number, hi: number) {
  const outline = ring(id),
    verts = []
  for (let j = 0; j < outline.length; j++) {
    const [x, z] = outline[j],
      [u, v] = outline[(j + 1) % outline.length]
    verts.push(x, lo, z, u, lo, v, u, hi, v, x, lo, z, u, hi, v, x, hi, z)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
  return geometry
}
function Section({ upper, uniforms }: { upper: boolean; uniforms: Uniforms }) {
  const y = upper ? sill + pitch : sill
  const args = useMemo(() => ({ ...uniforms, join: { value: y } }), [uniforms, y])
  const mesh = useMemo(() => walls(hall, upper ? y : 19, upper ? 120 : y), [upper, y])
  const pod = useMemo(() => (upper ? null : walls(base, 0, 19)), [upper])
  const shape = useMemo(() => cap(hall), [])
  const props = { vertexShader: vertex, fragmentShader: fragment, side: T.DoubleSide as T.Side }
  return (
    <group rotation-y={Math.PI} position-y={office - sill}>
      <mesh geometry={mesh}>
        <shaderMaterial args={[{ uniforms: args }]} {...props} />
      </mesh>
      {pod && (
        <mesh geometry={pod}>
          <shaderMaterial args={[{ uniforms: args }]} {...props} />
        </mesh>
      )}
      <mesh rotation-x={-Math.PI / 2} position-y={y}>
        <shapeGeometry args={[shape]} />
        <meshBasicMaterial color="#172436" side={T.DoubleSide} toneMapped={false} />
      </mesh>
    </group>
  )
}
function createUniforms() {
  return {
    photo: { value: new T.TextureLoader().load(facade) },
    projector: { value: projector },
    lit: { value: 0 },
    dark: { value: 0 },
    aspect: { value: 1 },
    fade: { value: 0 },
  }
}
type Uniforms = ReturnType<typeof createUniforms>
export function FloorReveal({ done }: { done: () => void }) {
  const upper = useRef<T.Group>(null!),
    lower = useRef<T.Group>(null!)
  const uniforms = useMemo(createUniforms, [])
  const start = useRef<number | null>(null)
  const batches = useRef<{ mesh: T.InstancedMesh; original: Float32Array }[]>([])
  useEffect(
    () => () => {
      uniforms.photo.value.dispose()
      for (const { mesh, original } of batches.current) {
        mesh.instanceMatrix.array.set(original)
        mesh.instanceMatrix.needsUpdate = true
        mesh.visible = true
      }
    },
    [uniforms],
  )
  useFrame(({ camera, clock, invalidate, size, scene, gl }) => {
    const cam = camera as T.PerspectiveCamera
    const now = clock.elapsedTime
    const ready = uniforms.photo.value.image?.width
    if (!ready && now > 12 && start.current === null) {
      done()
      return
    }
    if (!ready) {
      invalidate()
      return
    }
    if (start.current === null) {
      start.current = now
      scene.getObjectByName('fitOut')?.traverse((o) => {
        if (o instanceof T.InstancedMesh)
          batches.current.push({ mesh: o, original: Float32Array.from(o.instanceMatrix.array) })
      })
    }
    // Use elapsed seconds so low frame rates never prolong the intro.
    const t = now - start.current
    const { dist, fov, pitch, angle, target } = tourLens(t, size.width / size.height)
    cam.fov = fov
    cam.near = 0.16
    cam.far = 5350
    cam.updateProjectionMatrix()
    cam.position.set(
      dist * Math.sin(angle) * Math.cos(pitch),
      office + target + dist * Math.sin(pitch),
      dist * Math.cos(angle) * Math.cos(pitch),
    )
    cam.lookAt(0, office + target, 0)
    cam.updateMatrixWorld()
    const spread = 26 * smoothstep(t, 0.49, 1.62) + 185 * smoothstep(t, 1.66, 3.75)
    upper.current.position.y = spread
    lower.current.position.y = -spread
    lower.current.visible = upper.current.visible = t < 3.6
    uniforms.lit.value = smoothstep(t, 0.03, 0.52) * (1 - smoothstep(t, 1.62, 2.85))
    uniforms.dark.value = smoothstep(t, 0.45, 2.45)
    uniforms.aspect.value = cam.aspect
    uniforms.fade.value = smoothstep(t, 0.06, 0.78)
    const off = smoothstep(t, 3.98, 5.68),
      on = smoothstep(t, 6.54, 9.48)
    if (t > 3.94) {
      for (const { mesh, original: a } of batches.current) {
        const m = mesh.instanceMatrix
        for (let j = 0; j < mesh.count; j++) {
          const k = 16 * j,
            cell = Math.floor(a[k + 12] / 2) * 2
          const phase =
            0.76 * T.MathUtils.clamp(((cell + 26) / 52) * 0.72 + ((a[k + 14] + 20) / 40) * 0.28, 0, 1)
          const amount = 1 - smoothstep(off, phase, phase + 0.22) + smoothstep(on, phase, phase + 0.22)
          const scale = Math.max(0.0001, amount)
          for (let i = 1; i < 16; i += 4) m.array[k + i] = a[k + i] * scale
          if (amount < 0.001) m.array[k + 13] -= 0.12
        }
        m.needsUpdate = true
        mesh.visible = off !== 1 || on > 0
      }
      gl.shadowMap.needsUpdate = true
    }
    if (t >= duration) {
      gl.shadowMap.needsUpdate = true
      done()
    } else invalidate()
  })
  return (
    <>
      <group ref={upper}>
        <Section upper uniforms={uniforms} />
      </group>
      <group ref={lower}>
        <Section upper={false} uniforms={uniforms} />
      </group>
      <mesh frustumCulled={false} renderOrder={-100}>
        <planeGeometry args={[2, 2]} />
        <shaderMaterial
          depthWrite={false}
          args={[{ uniforms }]}
          vertexShader={`varying vec2 p;void main(){p=uv;gl_Position=vec4(position.xy,.9999,1.);}`}
          fragmentShader={`varying vec2 p;uniform sampler2D photo;uniform float aspect,fade;
 void main(){
 vec2 uv=(p-.5)*vec2(aspect,1.)*min(1.,.5625/aspect);
 vec3 sky=vec3(.022,.057,.095)+vec3(.14,.181,.21)*exp(-7.*dot(uv,uv));
 vec2 q=(p-.5)*vec2(aspect/.5625,1.)*min(1.,aspect/.55)+.5;
 vec3 image=texture2D(photo,q).rgb;
 gl_FragColor=vec4(mix(image,sky,max(fade,smoothstep(.46,.50,abs(q.x-.5)))),1.);
 }`}
        />
      </mesh>
    </>
  )
}

export function DraftingBackdrop() {
  return (
    <mesh frustumCulled={false} renderOrder={-100}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial
        depthWrite={false}
        vertexShader={`varying vec2 q;void main(){q=uv-.5;gl_Position=vec4(position.xy,.9999,1.);}`}
        fragmentShader={`varying vec2 q;void main(){gl_FragColor=vec4(vec3(.022,.057,.095)+vec3(.14,.181,.21)*exp(-7.*dot(q,q)),1.);}`}
      />
    </mesh>
  )
}
