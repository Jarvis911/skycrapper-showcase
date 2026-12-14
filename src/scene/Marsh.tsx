import * as T from 'three'
import { useMemo } from 'react'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import local from './mapped.json'
import { maps } from './Atmosphere'
import { type Draw } from './kit'

// Wetland edges use the stored polygons. Hatching inside the rings is
// surface texture, independent of the individual OSM tree point layer.
function marshGeometry() {
  const parts = local.areas
    .filter((a) => a.kind === 'reedbed' || a.kind === 'pond')
    .map((a) => {
      const shape = new T.Shape(a.ring.map(([x, z]) => new T.Vector2(x, -z)))
      const geometry = new T.ShapeGeometry(shape)
      const n = geometry.getAttribute('position').count
      geometry.setAttribute(
        'pond',
        new T.BufferAttribute(new Float32Array(n).fill(a.kind === 'pond' ? 1 : 0), 1),
      )
      return geometry
    })
  const combined = mergeGeometries(parts)
  parts.forEach((p) => p.dispose())
  return combined
}
export function Marsh({ night }: { night: number }) {
  const geo = useMemo(marshGeometry, [])
  const uniforms = useMemo(() => ({ reeds: { value: maps.grass }, night: { value: night } }), [])
  uniforms.night.value = night
  return (
    <mesh geometry={geo} rotation-x={-Math.PI / 2} position-y={-0.038}>
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={`
 attribute float pond;
 varying float water;
 varying vec2 meters;
 void main(){
   meters=position.xy;water=pond;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`}
        fragmentShader={`
 varying float water;
 varying vec2 meters;
 uniform sampler2D reeds;
 uniform float night;
 void main(){
   vec3 t=texture2D(reeds,meters*.081).rgb;
   float m=texture2D(reeds,meters.yx*.019).g;
   vec3 foliage=vec3(.027,.061,.028)+t*vec3(.4,.57,.22);
   vec3 wet=mix(vec3(.012,.041,.055),vec3(.18,.27,.31),clamp(m*3.+t.g*.7,0.,1.));
   vec3 color=mix(foliage,wet,max(water,smoothstep(.16,.31,m+t.g*.29)));
   color*=mix(vec3(1.33),vec3(.31,.34,.57),night);
   gl_FragColor=vec4(color,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }`}
      />
    </mesh>
  )
}
export function boundaries(b: Draw) {
  for (const { id, kind, fence, ring } of local.areas) {
    if (!fence && kind !== 'reedbed' && kind !== 'brownfield') continue
    for (let i = 0; i < ring.length; i++) {
      const [x, z] = ring[i],
        [u, v] = ring[(i + 1) % ring.length]
      const length = Math.hypot(u - x, v - z)
      if (length < 0.2) continue
      b.at((x + u) / 2, 0, (z + v) / 2, Math.atan2(z - v, u - x), () => {
        if (fence) {
          b.box(0, 0.95, 0, length + 0.05, 2.1, 0.108, '#686b66', 'metal')
          b.box(0, 2.04, 0, length + 0.04, 0.095, 0.19, '#adaca1', 'metal')
          for (let j = -length / 2; j < length / 2; j += 3)
            b.box(j, 0.98, 0, 0.088, 2.16, 0.19, '#a6a7a4', 'metal')
        } else if (kind === 'brownfield') {
          // Continuous thicket along the vacant parcel opposite the lobby.
          // Other brownfield sites have no verified edge planting.
          if (id !== 1221967506) return
          const count = Math.ceil(length / 3.8)
          for (let j = 0; j < count; j++) {
            const dx = length * ((j + 0.5) / count - 0.5)
            b.shape('plane', [dx, 1.15, 0], [6.2, 3.74, 1], '#90ac66', 'canopy', [0.19, 0, 0])
            b.shape('plane', [dx, 1.04, 1.03], [7.57, 3.66, 1], '#749858', 'canopy', [-0.21, Math.PI, 0])
            b.shade(dx, 0.01, 0, 7.5, 4.4)
          }
        } else {
          b.box(0, 0.09, 0, length, 0.36, 1.33, '#384a23', 'leaf')
          for (const s of [-1, 1])
            b.shape('plane', [0, 0.59, s * 0.31], [length + 1, 1.7, 1], '#87a25c', 'canopy', [
              0.18,
              s < 0 ? Math.PI : 0,
              0,
            ])
        }
      })
    }
  }
}
