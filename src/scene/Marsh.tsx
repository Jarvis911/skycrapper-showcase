import * as T from 'three'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import local from './mapped.json'
import cover from './cover.json'
import photos from './photography.json'
import { atmosphere, maps, skies } from './Atmosphere'
import type { riverMirror } from './River'
import { type Draw } from './kit'

// Source classes are independent. OSM polygons delineate reedbeds and two
// ponds. The two small areas of open water come from dated observations.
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
  for (const [x, z, d, cap] of cover.patches) {
    const spread = Math.abs(d) * (cap ?? 1)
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
  const cells = [
    ...cover.scrub.map(([x, z, d, limit = 1]) => [x, z, d, limit]),
    ...cover.shoots.map(([x, z, d, limit = 1]) => [x, z, d, limit * 0.375]),
  ]
  g.setAttribute('cell', new T.InstancedBufferAttribute(new Float32Array(cells.flat()), 4))
  g.instanceCount = cells.length
  const bounds = new T.Box3()
  for (const [x, z] of cells) bounds.expandByPoint(new T.Vector3(x, 0.8, z))
  bounds.expandByScalar(6)
  g.boundingSphere = bounds.getBoundingSphere(new T.Sphere())
  return g
}

export function Marsh({
  night,
  mirror,
  noise,
  warmth,
}: {
  night: number
  mirror: ReturnType<typeof riverMirror>
  noise: T.Texture
  warmth: number
}) {
  const layer = useRef<T.ShaderMaterial>(null)
  const geo = useMemo(waterGeometry, [])
  const plants = useMemo(brushGeometry, [])
  const uniforms = useMemo(
    () => ({
      ...skies,
      ...mirror.uniforms,
      noiseMap: { value: noise },
      atlas: { value: maps.grove },
      night: { value: night },
      tick: { value: 0 },
      warmth: { value: warmth },
      pondTint: {
        value: new T.Color()
          .fromArray(cover.bank.median)
          .multiplyScalar(1 / 255)
          .convertSRGBToLinear(),
      },
      anchor: { value: new T.Vector2().fromArray(cover.bank.bright.centroid) },
      streak: { value: new T.Color(cover.bank.bright.colour) },
      photoEye: { value: new T.Vector3().fromArray(photos.tower.camera) },
    }),
    [mirror, noise],
  )
  uniforms.night.value = night
  uniforms.warmth.value = warmth
  useFrame(({ clock }) => {
    if (!layer.current) return
    const props = layer.current.uniforms
    props.tick.value = clock.elapsedTime
    props.mirrorVP.value = mirror.uniforms.mirrorVP.value
    props.skylineMap.value = mirror.uniforms.skylineMap.value
    props.night.value = night
    props.warmth.value = warmth
  })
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
          ref={layer}
          uniforms={uniforms}
          vertexShader={`
     varying vec3 v;
     void main(){
       v=(modelMatrix*vec4(position,1.)).xyz;
       gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);
     }`}
          fragmentShader={`
     ${atmosphere}
     varying vec3 v;
     uniform sampler2D noiseMap, skylineMap;
     uniform mat4 mirrorVP;
     uniform float night, warmth, tick;
     uniform vec3 pondTint, streak, photoEye;
     uniform vec2 anchor;
     float rough(vec2 uv){return texture2D(noiseMap,uv/256.).r-.5;}
     void main(){
       vec2 eyeLine=normalize(cameraPosition.xz-v.xz);
       vec3 eye=normalize(cameraPosition-v);
       float f=pow(1.-abs(eye.y),3.);
       vec2 flow=mat2(.978,-.207,.207,.978)*v.xz;
       float w=rough(flow*vec2(.78,2.72)+vec2(.18,.12)*tick);
       float a=rough(flow*vec2(2.28,6.35)+vec2(-.11,-.34)*tick);
       float b=rough(flow*.167+vec2(.062,-.041)*tick);
       vec2 perturb=vec2(.017*w+.012*a,.035*w+.031*a+.012*b);
       vec3 ray=reflect(-eye,normalize(vec3(perturb.x,1.,perturb.y)));
       vec3 colour=skyLight(ray,warmth,night);
       // The river mirror has a lower virtual eye. Shift the sample by
       // twice the water-level difference to reuse its distant sightline.
       vec4 q=mirrorVP*vec4(v-vec3(0.,3.614,0.),1.);
       vec2 uv=q.xy/max(.01,q.w)*.5+.5+perturb*vec2(.114,.39);
       vec4 reflected=texture2D(skylineMap,clamp(uv,.002,.998));
       float valid=step(.01,q.w)*step(.002,uv.x)*step(.002,uv.y)*step(uv.x,.998)*step(uv.y,.998);
       colour=mix(colour,colour*(1.-reflected.a)+reflected.rgb,valid);
       float dusk=smoothstep(.02,.425,night);
       float deep=smoothstep(.52,1.,night);
       vec3 bed=mix(vec3(.017,.043,.034),pondTint*vec3(2.188,1.458,1.046),dusk);
       vec3 water=bed+colour*vec3(.38,.42,.54)*(.045+.63*f);
       water*=.97+.13*w+.12*a+.24*b;
       water*=1.-deep*.68;
       // A streak of 88 warm samples interrupts the blue sky in 0323.
       // Register only its reflected footprint. No pole is inferred.
       vec2 delta=v.xz-anchor;
       vec2 span=vec2(dot(delta,vec2(eyeLine.y,-eyeLine.x)),dot(delta,eyeLine));
       float facing=smoothstep(.958,.997,dot(eye,normalize(photoEye-v)));
       float glint=exp(-pow(abs(span.x+1.85*w+.64*a)*1.45,1.72)-.11*span.y*span.y);
       water+=streak*glint*smoothstep(-.34,.52,a+.73*w)*dusk*facing*(1.-deep);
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
      attribute vec4 cell;
      varying vec2 st;
      varying vec3 shade;
      void main(){
       float a=fract(dot(sin(cell.xy*.072),vec2(19.717,3.912)));
       vec2 tile=vec2(step(.5,a),step(.5,fract(a*9.)));
       st=.5*(tile+vec2(.15+.7*uv.x,.34+.59*uv.y));
       float d=cell.z/7.;
       float angle=a*6.283185;
       vec2 off=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*position.xz;
       float h=.16+cell.w*(.15+d*d*(1.53+.85*a));
       vec3 world=vec3(cell.x+off.x*cell.w*(5.+2.65*d),position.y*h-.037,cell.y+off.y*cell.w*(5.+2.65*d));
       shade=vec3(.62,.93,.48)*(.46+.64*position.y)*(.73+.56*a);
       shade*=mix(vec3(1.25,.98,.8),vec3(1.),cell.w);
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
       color*=mix(vec3(1.18,1.13,.92),vec3(.205,.214,.392),smoothstep(.025,.54,night));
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
