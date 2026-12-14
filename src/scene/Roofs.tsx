import * as T from 'three'
import { useMemo } from 'react'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import plan from './roof-plan.json'
import { hall, mett, cap, perimeter, hallTop, mettTop, type Way, mapHeight } from './Footprints'
import { type Draw, Model, pi } from './kit'
import { volumes } from './ThuThiem'
import { maps } from './Atmosphere'

type Tower = keyof typeof plan.offsets
const towers = Object.keys(plan.offsets) as Tower[]
const height = (id: Way) => (id === hall ? hallTop : id === mett ? mettTop : mapHeight(id))
// All relief is kept within the architectural envelope. The measured
// information is the footprint of a change in finish, never its height.
export const roofLevel = (id: Way, top: number) => (id in plan.offsets ? top - 1.28 : top)

function slabs(orbit: boolean) {
  const parts: T.BufferGeometry[] = []
  function add(shape: T.Shape, y: number, h: number, top: string, side = top) {
    const g = h
      ? new T.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false })
      : new T.ShapeGeometry(shape).toNonIndexed()
    g.rotateX(-pi / 2).translate(0, y, 0)
    const a = new T.Color(top),
      b = new T.Color(side)
    const colors: number[] = []
    for (let i = 0; i < g.attributes.position.count; i++) {
      const c = g.attributes.normal.getY(i) > 0.7 ? a : b
      colors.push(c.r, c.g, c.b)
    }
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    parts.push(g)
  }
  const make = (p: number[][]) => new T.Shape(p.map(([x, z]) => new T.Vector2(x, -z)))
  for (const [id, base] of volumes) {
    const y = roofLevel(id, mapHeight(id))
    add(cap(id), y, 0, base ? (id.startsWith('11592') ? '#66907d' : '#96948b') : '#b5aa97')
  }
  for (const [key, zones] of Object.entries(plan.features)) {
    const id = key as Tower
    if (!orbit && id === hall) continue
    const y = roofLevel(id, height(id))
    for (const q of zones.light) add(make(q), y, 0.112, '#a9a89e', '#8e8e88')
    for (const q of zones.blue) add(make(q), y, 0.126, '#778787', '#62726c')
  }
  for (const [key, plots] of Object.entries(plan.gardens)) {
    const y = mapHeight(key as Way)
    for (const p of plots) {
      add(make(p), y, 0.32, '#4e6536', '#ada287')
    }
  }
  const merged = mergeGeometries(parts)
  for (const p of parts) p.dispose()
  return merged
}

function coping(b: Draw, id: Tower) {
  const top = height(id)
  const galleria = id.startsWith('11592')
  const glass = id === hall || id === mett
  const panel = glass ? '#606e73' : galleria ? '#ece6d3' : '#d6cfc2'
  for (const { x, z, span, a } of perimeter(id)) {
    b.at(x, top, z, a, () => {
      b.box(0, -0.68, -0.14, span + 0.14, 1.33, 0.26, panel)
      b.box(0, -0.055, -0.13, span + 0.19, 0.11, 0.46, glass ? '#a7afb0' : '#f9f6eb')
      b.box(0, -1.23, -0.43, span + 0.07, 0.095, 0.57, '#606964')
      if (glass && span > 4) {
        const n = Math.ceil(span / 3.2)
        for (let i = 1; i < n; i++) b.box(span * (i / n - 0.5), -0.69, -0.283, 0.064, 1.12, 0.1, '#9caaa8')
      }
    })
  }
}

// Central screen, divided runs and pale returns visible in Maison Office's
// view down the approach. Extents are clipped to the narrow spine of each
// mapped wing. Green is the roof finish and does not imply vegetation.
function screens(b: Draw) {
  const runs: [Tower, number, number, number, number][] = [
    ['1159237480', 105.7, 2.29, 53.1, -0.012],
    ['1159237481', 103, 72.66, 36.4, -0.056],
    ['1159237479', 92.4, 140.89, 47.6, -0.19],
  ]
  for (const [id, x, z, w, angle] of runs) {
    b.at(x, roofLevel(id, mapHeight(id)), z, angle, () => {
      b.box(0, 0.073, 0, w, 0.14, 4.78, '#4c605e')
      for (const s of [-1, 1]) {
        b.box(0, 0.302, 2 * s, w, 0.59, 0.18, '#dfdbcd')
        b.box(0, 0.59, 2 * s, w, 0.05, 0.26, '#f5efe1')
      }
      const n = Math.round(w / 7.8)
      for (let j = 0; j < n; j++) {
        const length = w / n
        const u = (j + 0.5) * length - w / 2
        b.box(u, 0.595, 0, length - 0.84, 1.036, 3.35, '#939a97')
        b.box(u, 1.14, 0, length - 0.69, 0.097, 3.53, j === 1 ? '#9fa29e' : '#c7c8c3')
        for (const i of [-1, 1]) {
          b.box(u, 0.777, i * 1.71, length - 0.94, 0.7, 0.125, '#687778')
          for (let k = 0; k < 4; k++)
            b.box(u, 0.514 + k * 0.164, i * 1.79, length - 0.85, 0.065, 0.125, '#c6c9c0')
        }
        if (j === 0 || j === n - 1)
          for (let k = -3; k < 4; k++) b.box(u + k * 0.74, 1.206, 0, 0.085, 0.062, 3.4, '#f6f0e3')
      }
    })
  }
}

function gardens(b: Draw) {
  for (const [key, zones] of Object.entries(plan.gardens)) {
    const y = mapHeight(key as Way)
    for (const area of zones) {
      // Cover only the green return. Sample inside the actual polygon.
      const points = area.map(([x, z]) => new T.Vector2(x, z))
      const triangles = T.ShapeUtils.triangulateShape(points, [])
      for (const [a, c, d] of triangles) {
        const pa = points[a],
          pc = points[c],
          pd = points[d]
        const size = Math.sqrt(
          Math.abs((pc.x - pa.x) * (pd.y - pa.y) - (pc.y - pa.y) * (pd.x - pa.x)) * 0.5,
        )
        if (size < 1.87) continue
        const x = (pa.x + pc.x + pd.x) / 3,
          z = (pa.y + pc.y + pd.y) / 3
        const w = Math.min(4.1, size * 0.93)
        b.shape('plane', [x, y + 0.12, z], [w, Math.min(w * 1.17, 3.91), 1], '#cbdb92', 'grove')
      }
    }
  }
  for (const [key, q] of Object.entries(plan.pools)) {
    const [x, z, width, length, angle] = q
    const y = mapHeight(key as Way)
    b.at(x, y, z, angle, () => {
      b.box(0, 0.09, 0, width + 0.66, 0.18, length + 0.69, '#ded9c4')
      b.box(0, 0.196, 0, width + 0.23, 0.05, length + 0.23, '#517977')
      for (const s of [-1, 1]) {
        if (key === plan.poolRecord.way && s > 0) {
          // The long river-facing edge sits just under the water surface.
          b.box(width / 2 + 0.023, 0.172, 0, 0.123, 0.115, length, '#8bbdb6')
          b.box(width / 2 + 0.174, 0.119, 0, 0.18, 0.063, length, '#3a666a')
        } else b.box(s * (width / 2 + 0.188), 0.256, 0, 0.24, 0.13, length + 0.65, '#f5eee0')
        b.box(0, 0.256, s * (length / 2 + 0.188), width, 0.13, 0.24, '#f5eee0')
      }
    })
  }
}

function rimDetails(b: Draw, orbit: boolean) {
  for (const id of towers) if (orbit || id !== hall) coping(b, id)
  screens(b)
  gardens(b)
}

export function Roofs({ orbit, night }: { orbit: boolean; night: number }) {
  const surfaces = useMemo(() => slabs(orbit), [orbit])
  const uniforms = useMemo(() => ({ ripples: { value: maps.grass }, night: { value: night } }), [])
  uniforms.night.value = night
  return (
    <>
      <mesh
        ref={(m) => {
          m?.layers.enable(7)
        }}
        geometry={surfaces}
        receiveShadow
        castShadow
      >
        <meshLambertMaterial vertexColors />
      </mesh>
      <Model facingR12 make={(b) => rimDetails(b, orbit)} deps={[orbit]} />
      {Object.entries(plan.pools).map(([id, [x, z, w, d, theta]]) => (
        <group key={id} position={[x, mapHeight(id as Way) + 0.232, z]} rotation-y={theta}>
          <mesh rotation-x={-pi / 2}>
            <planeGeometry args={[w, d]} />
            <shaderMaterial
              uniforms={uniforms}
              vertexShader={`varying vec3 v; varying vec2 st;
          void main(){
           st=uv;
           v=(modelMatrix*vec4(position,1.)).xyz;
           gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);
          }`}
              fragmentShader={`varying vec3 v; varying vec2 st;
          uniform sampler2D ripples;
          uniform float night;
          void main(){
            float a=texture2D(ripples,v.zx*vec2(.35,.16)).g;
            float b=texture2D(ripples,v.xz*vec2(.43,.28)).r;
            float f=1.-abs(normalize(cameraPosition-v).y);
            vec2 border=min(st,1.-st);
            float rim=smoothstep(.0,.13,min(border.x,border.y*5.));
            vec3 water=mix(vec3(.043,.31,.304),vec3(.16,.68,.76),rim);
            water+=vec3(.53,.44,.32)*f*f;
            water*=.8+a+b*.75;
            water=mix(water,vec3(.012,.13,.172)*(.5+rim*.35+a),night);
            gl_FragColor=vec4(water,1.);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`}
            />
          </mesh>
        </group>
      ))}
    </>
  )
}
