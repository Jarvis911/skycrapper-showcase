import { bridgeZ, riseAt, boulevardX, d6X } from './Alignment'
import { vehicles } from './Traffic'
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
   if(a<.1)center.y+=12.35*clamp((center.x-12.)/287.,0.,1.);
   else if(center.x<0.)center.x-=.00083*(center.z+33.)*(center.z+33.);
   else center.x-=.059*center.z+.0003*center.z*center.z;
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
 else if(mode>.5)core=exp(-d2*5.)*.162;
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
  for (let z = -222; z < 240; z += 14) {
    if (Math.abs(z + 44) < 16) continue
    for (const x of [boulevardX(z), d6X(z) - 6.2]) {
      light(x + 1.5, 7.44, z, amber, 2.68, 11)
      light(x + 2.2, 0.257, z, amber, 0.97, 31, 32, 0, 1)
    }
  }
  for (let x = -350; x < 851; x += 30) {
    if (x > -94 && x < -38) continue
    for (const s of [-1, 1]) {
      const y = 0.04 + riseAt(x)
      light(x, y + 10.31, bridgeZ + s * 5.24, '#ffdc9c', 2.6, 10)
      light(x, y + 0.15, bridgeZ + s * 6.74, amber, 1.19, 66, 25, 0, 1)
    }
  }
  for (const { x: px, z: pz, a, len, speed, offset: off, bike } of vehicles) {
    const color = speed < 0 ? '#fff0bb' : '#ff4018'
    for (const side of bike ? [0] : [-0.59, 0.59]) {
      const X = px - side * Math.sin(a),
        Z = pz + side * Math.cos(a)
      light(X, 0.764, Z, color, 2.03, 5.2, 5.2, a, 0, speed, len, off)
      light(X, 0.739, Z, color, 1.45, 9 + r() * 9, 0.54, a, 2, speed, len, off)
    }
    light(px, 0.122, pz, color, 0.89, 26, 5, a, 1, speed, len, off)
  }
  for (let j = -30; j < 33; j += 3)
    for (const s of [-1, 1]) {
      light(j, 5.84, 26.45 * s, '#ffd698', 1.21, 6)
      light(j, 0.128, 27 * s, amber, 1.63, 10, 14, 0, 1)
      light(s * 32.3, 5.91, j * 0.78, '#ffd8a5', 1.68, 8)
      light(s * 33.2, 0.125, j * 0.78, '#ffcb92', 1.64, 14, 11, 0, 1)
      if (j % 6 === 0) light(j, 22.07, s * 25.64, amber, 1.67, 6)
    }
  for (let i = 0; i < 1050; i++) {
    const x = 698 + 395 * r(),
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
