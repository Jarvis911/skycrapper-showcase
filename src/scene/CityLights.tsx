import street from './street-observations.json'
import { bridgeLine, riseAt } from './Alignment'
import { onBridge } from './Boulevard'
import site from './mapped.json'

import { useMemo, useEffect } from 'react'
import * as T from 'three'

// The bright core and the lens halo have different falloff curves. Ground
// illumination uses oriented quads so it stays on the road during an orbit.
const optical = `
uniform float power;

attribute vec3 positionWorld;
attribute float slope;
attribute vec3 tint;
attribute vec4 footprint;

varying vec3 radiance;
varying vec2 radial;
varying float mode;
void main(){
 mode=footprint.w;
 float a=footprint.z;
 vec3 longitudinal=vec3(cos(a),slope,sin(a));
 vec3 lateral=vec3(-sin(a),0.,cos(a));
 vec3 center=positionWorld;
 vec4 p=viewMatrix*vec4(center,1.);
 radial=position.xy*2.;
 vec2 d=position.xy*footprint.xy;
 if(mode<.5) p.xy+=d;
 else {
  p.xyz+=mat3(viewMatrix)*(longitudinal*d.x+lateral*d.y);
  if(mode>1.5)p.y+=.203*d.y;
 }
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
 if(mode>1.5)core=(1.-smoothstep(.54,1.,abs(radial.x)))*(1.82*exp(-radial.y*radial.y*87.)+.24*exp(-radial.y*radial.y*5.));
 else if(mode>.5)core=exp(-d2*5.)*.162;
 gl_FragColor=vec4(radiance*core,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`
function makeLights() {
  const anchors: number[] = [],
    tints: number[] = [],
    sizes: number[] = [],
    pitches: number[] = []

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
    slope = 0,
  ) {
    anchors.push(x, y, z)
    pitches.push(slope)
    sizes.push(w, h, a, mode)

    tints.push(...new T.Color(tint).multiplyScalar(gain).toArray())
  }
  const amber = '#ffdbb6'
  for (const [, x, z] of site.street_lamp) {
    if (onBridge(x, z)) {
      for (const s of [-1, 1]) {
        light(x, riseAt(x) + 10.31, z + s * 5.24, '#ffdc9c', 2.6, 10)
        light(x, riseAt(x) + 0.176, z + s * 6.74, amber, 0.77, 76, 34, 0, 1)
      }
    } else {
      light(x + 1.5, 7.3, z, amber, 2.68, 11)
      light(x + 2.2, 0.158, z, amber, 1.11, 35, 30, 0, 1)
    }
  }
  // Paired traces measured on the two carriageways in 0323.jpg. Split
  // longer streaks on the ramp to follow the change of grade.
  for (const { start, end, lane } of street.night) {
    const length = Math.abs(end - start)
    const n = Math.ceil(length / 14)
    const tint = lane < 0 ? '#fff5de' : '#ff3c1e'
    for (let i = 0; i < n; i++) {
      const x = start + ((end - start) * (i + 0.5)) / n
      const z = bridgeLine(x) + lane
      const a = Math.atan2(bridgeLine(x + 1) - bridgeLine(x - 1), 2)
      const slope = (riseAt(x + 1) - riseAt(x - 1)) * 0.5
      for (const s of [-1, 1])
        light(x, riseAt(x) + 0.73, z + s * 0.642, tint, 0.8, (1.14 * length) / n, 1.04, a, 2, slope)
      light(x, riseAt(x) + 0.181, z, tint, 0.72, length / n + 9, 7, a, 1, slope)
    }
  }
  const g = new T.InstancedBufferGeometry()
  const plane = new T.PlaneGeometry()
  g.index = plane.index
  g.setAttribute('position', plane.attributes.position)
  for (const [key, arr, n] of [
    ['positionWorld', anchors, 3],
    ['slope', pitches, 1],
    ['tint', tints, 3],
    ['footprint', sizes, 4],
  ] as const)
    g.setAttribute(key, new T.InstancedBufferAttribute(new Float32Array(arr), n))
  g.instanceCount = anchors.length / 3
  const material = new T.ShaderMaterial({
    uniforms: { power: { value: 1 } },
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

  useEffect(
    () => () => {
      mesh.geometry.dispose()
      mesh.material.dispose()
    },
    [mesh],
  )
  return <primitive object={mesh} visible={power > 0.001} />
}
