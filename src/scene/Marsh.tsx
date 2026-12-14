import * as T from 'three'
import { useMemo } from 'react'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import local from './mapped.json'
import cover from './cover.json'
import { maps } from './Atmosphere'
import { type Draw } from './kit'

// Source classes are independent. OSM polygons delineate reedbeds and two
// ponds. The three small areas of open water come from dated observations.
function waterGeometry() {
  const shapes = [...local.areas.filter((a) => a.kind === 'pond').map((a) => a.ring), ...cover.basins]
  const parts = shapes.map(
    (ring) => new T.ShapeGeometry(new T.Shape(ring.map(([x, z]) => new T.Vector2(x, -z)))),
  )
  const geo = mergeGeometries(parts)
  parts.forEach((p) => p.dispose())
  return geo
}

export function patchCanopy(b: Draw) {
  // Negative diameter denotes vegetation within a vacant lot. Neither
  // individual trunk counts nor plant species are recoverable from this grid.
  for (const [x, z, d] of cover.patches) {
    const spread = Math.abs(d)
    const shrub = d < 0
    b.shape(
      'plane',
      [x, shrub ? -0.45 : -0.1, z],
      [spread * 1.27, spread * (shrub ? 0.435 : 0.993), 1],
      shrub ? '#adca86' : '#cfdfac',
      'grove',
    )
  }
}

// Three crossed planes per sampled cell, plus a cap for the aerial view.
// Use the canopy portion of the local foliage atlas without its trunk.
function brushGeometry() {
  const p: number[] = [],
    uv: number[] = [],
    indices: number[] = []
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI) / 3,
      x = Math.cos(a) * 0.57,
      z = Math.sin(a) * 0.57
    const q = p.length / 3
    p.push(-x, -0.11, -z, x, -0.11, z, x * 0.78, 1, z * 0.78, -x * 0.78, 1, -z * 0.78)
    uv.push(0, 0, 1, 0, 1, 1, 0, 1)
    indices.push(q, q + 1, q + 2, q, q + 2, q + 3)
  }
  p.push(-0.56, 0.55, -0.56, 0.56, 0.55, -0.56, 0.56, 0.55, 0.56, -0.56, 0.55, 0.56)
  uv.push(0, 0, 1, 0, 1, 1, 0, 1)
  indices.push(12, 13, 14, 12, 14, 15)
  const g = new T.InstancedBufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  g.setAttribute('cell', new T.InstancedBufferAttribute(new Float32Array(cover.scrub.flat()), 3))
  g.instanceCount = cover.scrub.length
  const bounds = new T.Box3()
  for (const [x, z] of cover.scrub) bounds.expandByPoint(new T.Vector3(x, 0.8, z))
  bounds.expandByScalar(6)
  g.boundingSphere = bounds.getBoundingSphere(new T.Sphere())
  return g
}

export function Marsh({ night }: { night: number }) {
  const geo = useMemo(waterGeometry, [])
  const plants = useMemo(brushGeometry, [])
  const uniforms = useMemo(
    () => ({ reeds: { value: maps.grass }, atlas: { value: maps.grove }, night: { value: night } }),
    [],
  )
  uniforms.night.value = night
  return (
    <>
      <mesh
        ref={(m) => {
          m?.layers.enable(7)
        }}
        geometry={geo}
        rotation-x={-Math.PI / 2}
        position-y={-0.043}
      >
        <shaderMaterial
          uniforms={uniforms}
          vertexShader={`
     varying vec3 v;
     void main(){
       v=(modelMatrix*vec4(position,1.)).xyz;
       gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);
     }`}
          fragmentShader={`
     varying vec3 v;
     uniform sampler2D reeds;
     uniform float night;
     void main(){
       float w=texture2D(reeds,v.xz*vec2(.18,.057)).g;
       float a=texture2D(reeds,v.zx*vec2(.12,.073)).r;
       float f=pow(1.-abs(normalize(cameraPosition-v).y),3.);
       vec3 water=mix(vec3(.021,.059,.054),vec3(.24,.36,.45),f);
       water=mix(water,vec3(.009,.024,.082)+f*vec3(.051,.11,.184),smoothstep(.0,.44,night));
       water*=.82+.7*w+.4*a;
       gl_FragColor=vec4(water,1.);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
     }`}
        />
      </mesh>
      <mesh
        ref={(m) => {
          m?.layers.enable(7)
        }}
        geometry={plants}
        raycast={() => {}}
      >
        <shaderMaterial
          uniforms={uniforms}
          side={T.DoubleSide}
          vertexShader={`
      attribute vec3 cell;
      varying vec2 st;
      varying vec3 shade;
      void main(){
       float a=fract(dot(sin(cell.xy*.072),vec2(19.717,3.912)));
       vec2 tile=vec2(step(.5,a),step(.5,fract(a*9.)));
       st=.5*(tile+vec2(.15+.7*uv.x,.34+.59*uv.y));
       float d=cell.z/7.;
       float angle=a*6.283185;
       vec2 off=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*position.xz;
       float h=.21+d*d*(1.6+.85*a);
       vec3 world=vec3(cell.x+off.x*(5.+2.65*d),position.y*h-.037,cell.y+off.y*(5.+2.65*d));
       shade=vec3(.62,.93,.48)*(.46+.64*position.y)*(.73+.56*a);
       gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`}
          fragmentShader={`
      varying vec2 st;
      varying vec3 shade;
      uniform sampler2D atlas;
      uniform float night;
      void main(){
       vec4 cluster=texture2D(atlas,st);
       if(cluster.a<.34)discard;
       vec3 color=shade*(.018+cluster.rgb*.88);
       color*=mix(vec3(1.18,1.13,.92),vec3(.14,.15,.24),smoothstep(.025,.54,night));
       gl_FragColor=vec4(color,1.);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
      }`}
        />
      </mesh>
    </>
  )
}

export function boundaries(b: Draw) {
  for (const { ring, fence } of local.areas) {
    if (!fence) continue
    for (let i = 0; i < ring.length; i++) {
      const [x, z] = ring[i],
        [u, v] = ring[(i + 1) % ring.length]
      const length = Math.hypot(u - x, v - z)
      if (length < 0.2) continue
      b.at((x + u) / 2, 0, (z + v) / 2, Math.atan2(z - v, u - x), () => {
        b.box(0, 0.95, 0, length + 0.05, 2.1, 0.108, '#686b66', 'metal')
        b.box(0, 2.04, 0, length + 0.04, 0.095, 0.19, '#adaca1', 'metal')
        for (let j = -length / 2; j < length / 2; j += 3)
          b.box(j, 0.98, 0, 0.088, 2.16, 0.19, '#a6a7a4', 'metal')
      })
    }
  }
}
