import { useFrame } from '@react-three/fiber'
import { useMemo, useEffect } from 'react'
import * as T from 'three'
import { random, pi } from './kit'

// The bright core and the lens halo have different falloff curves. Ground
// illumination uses oriented quads so it stays on the road during an orbit.
const optical = `
uniform float power;
uniform float t;
attribute vec3 positionWorld;
attribute vec3 tint;
attribute vec4 footprint;
attribute vec3 travel;
varying vec3 radiance;
varying vec2 radial;
varying float mode;
void main(){
 mode=footprint.w;
 float a=footprint.z;
 vec3 longitudinal=vec3(cos(a),0.,sin(a));
 vec3 lateral=vec3(-sin(a),0.,cos(a));
 vec3 center=positionWorld;
 if(travel.y>.5) {
   center+=(mod(t*travel.x+travel.z,travel.y)-travel.y*.5)*longitudinal;
   if(center.z< -74. && center.z> -96.)center.y+=9.36*clamp((center.x+30.)/120.,0.,1.);
 }
 vec4 p=viewMatrix*vec4(center,1.);
 radial=position.xy*2.;
 vec2 d=position.xy*footprint.xy;
 if(mode<.5) p.xy+=d;
 else p.xyz+=mat3(viewMatrix)*(longitudinal*d.x+lateral*d.y);
 radiance=tint*power*exp(-.0000016*p.z*p.z);
 gl_Position=projectionMatrix*p;
}`
const falloff = `
varying vec3 radiance;
varying vec2 radial;
varying float mode;
void main(){
 float d2=dot(radial,radial);
 float core=.96*exp(-d2*990.)+.19*exp(-d2*95.)+.041*exp(-d2*9.);
 if(mode>1.5)core=(1.-smoothstep(.54,1.,abs(radial.x)))*(.63*exp(-radial.y*radial.y*47.)+.14*exp(-radial.y*radial.y*4.));
 else if(mode>.5)core=exp(-d2*5.)*.31;
 gl_FragColor=vec4(radiance*core,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`
function makeLights() {
  const anchors: number[] = [],
    tints: number[] = [],
    sizes: number[] = [],
    travel: number[] = []
  const r = random(594)
  function light(
    x: number,
    y: number,
    z: number,
    tint: string,
    gain: number,
    w: number,
    h = w,
    a = 0,
    mode = 0,
    speed = 0,
    len = 0,
    offset = 0,
  ) {
    anchors.push(x, y, z)
    sizes.push(w, h, a, mode)
    travel.push(speed, len, offset)
    tints.push(...new T.Color(tint).multiplyScalar(gain).toArray())
  }
  const amber = '#ffbd79'
  for (const x of [-51, 47])
    for (const s of [-1, 1]) {
      for (let i = -216; i <= 218; i += 18) {
        const j = x + 8.78 * s
        light(j, 7.23, i, amber, 3.3, 13)
        light(j - s * 2, 0.064, i, amber, 2.48, 21, 37, 0, 1)
      }
    }
  for (let x = -259; x < 386; x += 17)
    for (const s of [-1, 1]) {
      const y = 0.04 + 9.36 * T.MathUtils.clamp((x + 30) / 120, 0, 1)
      light(x, y + 7.34, -85 + s * 9.36, '#ffcf91', 2.43, 12)
      light(x, y + 0.093, -85 + s * 6.41, amber, 2.16, 39, 17, 0, 1)
    }
  for (const [x, z, a, len] of [
    [65, -85, 0, 547],
    [-51, 0, pi / 2, 431],
    [47, 0, pi / 2, 431],
    [0, -60, 0, 103],
  ]) {
    for (let j = 0; j < Math.floor(len * 0.166); j++) {
      const s = j % 2 === 0 ? 1 : -1,
        d = s * (j % 3 ? 3 : 6.57),
        speed = s * (8 + r() * 6),
        off = r() * len
      const color = s === -1 ? '#fff0bb' : '#ff4018'
      const px = x - Math.sin(a) * d,
        pz = z + Math.cos(a) * d
      for (const side of [-0.64, 0.64]) {
        const X = px - side * Math.sin(a),
          Z = pz + side * Math.cos(a)
        light(X, 0.764, Z, color, 2.03, 5.2, 5.2, a, 0, speed, len, off)
        light(X, 0.739, Z, color, 1.45, 9 + r() * 12, 0.54, a, 2, speed, len, off)
      }
      light(px, 0.122, pz, color, 0.89, 26, 5, a, 1, speed, len, off)
    }
  }
  for (let j = -30; j < 33; j += 3)
    for (const s of [-1, 1]) {
      light(j, 5.84, 26.45 * s, '#ffd698', 1.21, 6)
      light(j, 0.128, 27 * s, amber, 3.3, 9, 14, 0, 1)
      light(s * 32.3, 5.91, j * 0.78, '#ffd8a5', 1.68, 8)
      light(s * 33.2, 0.125, j * 0.78, '#ffcb92', 2.97, 14, 11, 0, 1)
      if (j % 6 === 0) light(j, 22.07, s * 25.64, amber, 1.67, 6)
    }
  for (let i = 0; i < 1050; i++) {
    const x = 402 + 395 * r(),
      z = (r() - 0.5) * 1180
    light(x, 4 + r() ** 2 * 43, z, r() < 0.5 ? '#ffeaa4' : '#ff9844', 3.6, 8 + 17 * r())
  }
  const g = new T.InstancedBufferGeometry()
  const plane = new T.PlaneGeometry()
  g.index = plane.index
  g.setAttribute('position', plane.attributes.position)
  for (const [key, arr, n] of [
    ['positionWorld', anchors, 3],
    ['tint', tints, 3],
    ['footprint', sizes, 4],
    ['travel', travel, 3],
  ] as const)
    g.setAttribute(key, new T.InstancedBufferAttribute(new Float32Array(arr), n))
  g.instanceCount = anchors.length / 3
  const material = new T.ShaderMaterial({
    uniforms: { power: { value: 1 }, t: { value: 0 } },
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    vertexShader: optical,
    fragmentShader: falloff,
  })
  const mesh = new T.Mesh(g, material)
  mesh.frustumCulled = false
  mesh.raycast = () => {}
  mesh.renderOrder = 5
  return mesh
}
export function CityLights({ power }: { power: number }) {
  const mesh = useMemo(makeLights, [])
  mesh.material.uniforms.power.value = power
  useFrame(({ clock }) => {
    mesh.material.uniforms.t.value = clock.elapsedTime
  })
  useEffect(
    () => () => {
      mesh.geometry.dispose()
      mesh.material.dispose()
    },
    [mesh],
  )
  return <primitive object={mesh} visible={power > 0.001} />
}
