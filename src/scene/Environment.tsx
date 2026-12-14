import { roomProbe } from './RoomProbe'
import { CityLights } from './CityLights'
import { riverfront, mettPodium } from './ThuThiem'
import { updateField, addIndoorLighting } from './LightField'
import { sunVector } from './CurtainGlass'
import * as T from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { CSM } from 'three/addons/csm/CSM.js'
import { Bloom, EffectComposer, N8AO, ToneMapping } from '@react-three/postprocessing'
import { ToneMappingMode, Effect } from 'postprocessing'
import { Draw, Model, nightLights, paint, pi, random } from './kit'
import { tree } from './FurnitureLibrary'
import { Traffic } from './Traffic'
import { lamp, BaSonBridge } from './BaSonBridge'
import { height, type View } from '../model'
const skyVS = `varying vec3 dir;
void main(){dir=position;vec4 p=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);gl_Position=p.xyww;}`
const skyFS = `uniform vec3 air; uniform vec3 horizon; uniform sampler2D noiseMap;uniform float night;
uniform float warmth;uniform vec3 sun;varying vec3 dir;
float n(vec2 p){return texture2D(noiseMap,p/256.).r;}
void main(){
vec3 d=normalize(dir);float h=max(0.,d.y);
vec2 uv=vec2(1.,1.5)*d.xz/(h+.091);
float f=.5*n(uv*2.)+.25*n(uv*4.)+.125*n(uv*9.)+.065*n(uv*20.)+.035*n(uv*48.);
float cloud=smoothstep(.425,.655,f)*smoothstep(.015,.18,h);
float s=max(0.,dot(d,sun));
vec3 col=mix(horizon,air,1.-exp(-8.*h));
col=mix(col,horizon*1.34,cloud*.8);
col+=warmth*(1.-night)*vec3(.98,.34,.095)*pow(s,5.)*exp(-4.*abs(h-.095));
col*=1.-.12*smoothstep(.06,.3,h);
col+=(1.-night)*vec3(1.,.83,.54)*(.25*pow(s,15.)+1.6*pow(s,490.)+18.*smoothstep(.99991,.99996,s));
float dusk=smoothstep(.025,.39,night)*(1.-smoothstep(.51,.99,night));
float west=.43+.57*max(-d.z,0.);
vec3 twilight=mix(vec3(.308,.217,.214),vec3(.183,.281,.519),smoothstep(-.048,.255,h));
twilight=mix(twilight,vec3(.076,.128,.277),smoothstep(.21,.73,h));
twilight*=.81+.38*west+.15*cloud;
twilight+=vec3(.07,.038,.024)*pow(max(.0,d.x),14.)*exp(-12.*h);
col=mix(col,twilight,dusk);
gl_FragColor=vec4(col,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`
const riverFS = `varying vec3 v;uniform vec3 sun;uniform float t;uniform vec3 air;uniform vec3 horizon;uniform float night;uniform sampler2D noiseMap;
float n(vec2 p){return texture2D(noiseMap,p/256.).r;}
void main(){
vec2 p=v.xz; vec3 eye=normalize(cameraPosition-v);
float a=n(p*vec2(.15,1.05)+t*.61)+.45*n(p*vec2(.6,3.)-t*.77);
vec3 norm=normalize(vec3((a-.69)*.21,1.,.08*sin(p.y*3.+a*9.+t)));
vec3 ray=reflect(-eye,norm);
float fres=pow(1.-max(0.,dot(eye,norm)),3.);
vec3 col=mix(vec3(.041,.205,.221)*(1.-.9*night),mix(horizon,air,ray.y),.11+fres*.55);
float bridge=(-85.-v.z)/ray.z;
if(bridge>0.&&bridge*ray.y<12.) col*=.54;
float py=bridge*ray.y-1.85;
float px=v.x+ray.x*bridge;
if(bridge>0.&&py>9.&&py<113.&&abs(px-(181.-27.*pow((py-9.)/104.,2.)))<4.) col=mix(col,vec3(.53,.64,.71),.43);
if(bridge>0.&&abs(py-8.)<2.) col+=night*vec3(.05,.36,.68);
col+=pow(max(0.,dot(ray,sun)),220.)*vec3(2.,1.55,.9)*(1.-night);
float bank=(396.-v.x)/ray.x;
if(bank>0.&&bank*ray.y<n(vec2(floor((v.z+ray.z*bank)*.067),1.))*91.)col*=.78;
col*=.77+.25*a;col+=pow(max(0.,a-.38),9.)*vec3(.37,.47,.53)*(1.-night);
col=mix(col,horizon,smoothstep(230.,920.,distance(cameraPosition,v)));
gl_FragColor=vec4(col,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`
function skyTexture() {
  const r = random(403)
  return paint(256, 256, (c) => {
    for (let i = 0; i < 65536; i++) {
      const k = r() * 255
      c.fillStyle = 'rgb(' + k + ',' + k + ',' + k + ')'
      c.fillRect(i % 256, Math.floor(i / 256), 1, 1)
    }
  })
}
function skyline(b: Draw, night: boolean) {
  const r = random(112)
  for (let i = 0; i < 840; i++) {
    const x = r() * 1760 - 880,
      z = r() * 1760 - 880
    if (Math.abs(z + 85) < 26 || (x > 156 && x < 402) || (Math.abs(x) < 280 && Math.abs(z) < 340)) continue
    const h = 10 + r() ** 3 * (x > 400 ? 77 : 94),
      w = r() * 28 + 13,
      d = r() * 19 + 18
    b.at(x, 0, z, (r() - 0.5) * 0.25, () => {
      const n = h > 83 ? 3 : h > 51 ? 2 : h > 29 ? 1 : 0
      const color = ['#f9e6da', '#fef7e8', '#c9dadb', '#d2d8d9', '#cee3f3'][i % 5]
      const k = 'skyline' + (night ? 'night' : '') + n
      b.box(0, h / 2, 0, w, h, d, color, k)
      if (i % 2 === 0) b.box(-w * 0.15, h * 0.41, d * 0.12, w * 0.51, h * 0.82, d * 1.21, color, k)
      b.box(0, h + 0.1, 0, w + 0.1, 0.64, d + 0.1, '#aaa9a2')
      b.box(w * 0.12, h + 1, 0, w * 0.5, 2 + r() * 3, d * 0.63, '#757d80')
      if (i % 3 === 0) b.cyl(0, h + 4, 0, 0.17, 9, '#8e9496')
      if (night && h > 43) {
        if (i % 4 === 0) b.cyl(0, h + 8.51, 0, 0.36, 0.67, 'white', 'lit#ff5842')
        if (i % 5 === 0)
          b.box(0, h - 0.1, 0, w + 0.22, 0.39, d + 0.24, 'white', i % 2 ? 'lit#ffa14f' : 'lit#87b8ff')
        if (i % 7 === 0)
          for (const s of [-1, 1])
            b.box(w * 0.5 * s, h * 0.52, -d * 0.5, 0.28, h * 0.93, 0.28, '#d1b591', 'lit#ffd491')
      }
    })
  }
  for (let i = 0; i < 1600; i++) {
    const x = r() * 868 - 806,
      z = r() * 1310 - 655
    if ((x > -230 && Math.abs(z) < 183) || Math.abs(x - 47) < 19 || Math.abs(z + 85) < 13) continue
    const w = 8 + r() * 19,
      h = 5 + r() ** 2 * 31,
      d = r() * 15 + 10
    b.box(x, h * 0.5, z, w, h, d, iColor(i), 'skyline' + (night ? 'night' : '') + '0')
    b.box(x, h + 0.21, z, w + 0.6, 0.58, d + 0.6, iColor(i))
    b.box(x + 1, h + 1, z, w * 0.43, 1.8, d * 0.34, '#949188')
  }
  for (let i = 0; i < 3; i++) {
    const x = [-390, 469, 502][i],
      z = [-602, -82, 164][i],
      h = [177, 141, 136][i]
    for (let j = 0; j < h; j += 4) {
      if (!i) {
        const radius = 14 + 12 * Math.sin(j * 0.014)
        b.cyl(x, j, z, radius, 4, '#407388', 'shiny')
        b.cyl(x, j + 2, z, radius + 0.25, 0.46, '#d2d6d5')
        if (j === 176) b.cyl(x + 19, j, z, 19, 3, '#8198a4')
      } else {
        if (j === 0) b.box(x, h * 0.5, z, 39, h, 34, '#94a4b3', night ? 'skylinenight3' : 'skyline3')
        if (j % 20 === 0) b.box(x, j + 1.9, z, 39.5, 0.22, 34.5, '#69707b')
      }
    }
  }
}
function streets(b: Draw) {
  const r = random(121)
  b.box(-413, -2, 0, 1150, 3.8, 2000, '#e1e2dc', 'streets')
  b.box(715, -2, 0, 650, 3.8, 2000, '#e1e2dc', 'streets')
  b.box(-2, -0.12, 28, 80, 0.22, 161, '#c7bda9', 'stone')
  b.wall(161, -0.79, 0, 1, 2, 1000, '#bdb8ae')
  const road = (x: number, z: number, a: number, len: number) =>
    b.at(x, 0, z, a, () => {
      b.box(0, -0.06, 0, 19, 0.131, len, '#6c706b')
      b.box(0, 0.09, 0, 1.56, 0.2, len, '#617337')
      for (const s of [-1, 1]) {
        b.box(s * 9.66, 0.07, 0, 0.29, 0.23, len, '#babeb9')
        b.box(s * 8.91, 0.023, 0, 0.09, 0.025, len, '#fbf6da')
        for (let j = -len / 2; j < len / 2; j += 7) b.box(s * 4.96, 0.021, j, 0.13, 0.024, 3.2, 'white')
      }
    })
  road(47, 0, 0, 985)
  road(-51, 0, 0, 800)
  road(-110, 119, pi / 2, 292)
  road(-110, -60, pi / 2, 292)
  for (const z of [-48, 48]) for (let x = 38; x < 57; x++) b.box(x, 0.03, z, 0.48, 0.04, 4, '#e4e2d8')
  for (let i = -300; i < 350; i += 12) {
    if (Math.abs(i + 85) < 13) continue
    lamp(b, 37, i)
    if (i % 24 === 0) lamp(b, -101, i)
    tree(b, 47, 0.15, i, 5 + r() * 2, false, true)
    tree(b, 62, 0, i, 6 + r() * 4)
    b.box(34, 0.03, i, 0.48, 0.04, 11.8, '#e2b65b')
    if (Math.abs(i) > 64) continue
    for (let j = 0; j < 4; j++) b.box(32, 0.49, i + j * 0.18, 2, 0.08, 0.151, '#b58b67', 'wood')
    for (const x of [31.3, 32.7]) b.box(x, 0.24, i + 0.24, 0.12, 0.48, 0.61, '#444748')
  }
  for (let z = -170; z < 300; z += 10)
    for (let x = -226; x < 40; x += 10) {
      if (
        Math.abs(z + 85) < 18 ||
        Math.abs(z - 119) < 10 ||
        Math.abs(z + 60) < 10 ||
        Math.abs(x + 51) < 9 ||
        (z > -46 && z < 110 && x > -44 && x < 33)
      )
        continue
      if (r() < 0.54) tree(b, x + r() * 4, 0, z + r() * 4, 5 + r() * 9, false)
    }
  for (let i = 0; i < 120; i++) tree(b, 397 + r() * 56, 0, r() * 850 - 425, 7 + r() * 12, false)
  for (let j = 0; j < 185; j++) {
    const x = r() * 235 - 206,
      z = r() * 528 - 264
    if (
      (Math.abs(z) < 170 && x > -124) ||
      Math.abs(x + 51) < 13 ||
      Math.abs(z + 85) < 22 ||
      Math.abs(z - 119) < 12 ||
      Math.abs(z + 60) < 12
    )
      continue
    const h = r() ** 2 * 22 + 5
    b.box(x, h / 2, z, 14, h, 13, iColor(j), 'skyline0')
    b.box(x + 1, h + 0.8, z, 7, 1.6, 6, '#a6a39b')
    b.box(x, h, z, 14.7, 0.46, 13.5, '#b1aba3')
  }
  for (const x of [-63, -38])
    for (let i = 0; i < 11; i++) b.box(x, 0.03, -69.1 + i * 1.78, 4, 0.04, 0.71, '#dddac9')
  for (const z of [-72, -48])
    for (let i = 0; i < 11; i++) b.box(-60 + i * 1.78, 0.03, z, 0.71, 0.04, 4, '#dddac9')
  for (let j = 0; j < 4; j++)
    b.at(-51, 0, -60, pi * 0.5 * j, () => {
      b.cyl(-12.5, 4, -12.5, 0.109, 8, '#4b5454', 'metal')
      b.beam([-12.5, 6.2, -12.5], [-12.5, 6.2, -3], 0.079, '#454f4f')
      b.box(-12.5, 6.15, -4, 0.43, 0.58, 1.74, '#22282b')
      b.orb(-12.74, 6.15, -4, 0.036, 0.327, 0.327, 'white', j % 2 ? 'lit#fb4735' : 'lit#44ec84')
    })
  for (let j = 0; j < 6; j++) {
    b.shade(-25 + j * 10, 0.015, 25, 17, 7)
    b.shade(-25 + j * 10, 0.015, -25, 17, 7)
  }
  for (let j = 0; j < 8; j++) {
    tree(b, -97 + j * 7, 0, 21, 6 + r() * 3, true)
    tree(b, -97 + j * 7, 0, -37, 7 + r() * 4, true)
  }
  for (let j = -4; j < 4; j++) {
    b.box(-37, 0.33, j * 6, 3, 0.75, 5.8, '#b7ae9a', 'stone')
    tree(b, -38, 0.71, j * 6, 7 + r() * 2, true)
  }
  b.shade(0, 0.04, 0, 114, 94)
  b.shade(0, 0.04, 77, 82, 69)
  b.box(-2, 0.002, 42, 79, 0.019, 10, '#777978')
  for (let i = -36; i < 33; i += 8) b.box(i, 0.017, 42, 4, 0.011, 0.14, '#ded8be')
  for (let x = -36; x < 29; x += 8) {
    if (Math.abs(x + 60) < 9 || Math.abs(x) < 12) continue
    tree(b, x, 0, 43, r() * 3 + 6, true, true)
  }
}
const iColor = (j: number) => ['#d4cec1', '#bfb297', '#d9d8d6', '#a7b2b8'][j % 4]
function Sun({ hour, walk, variant }: { hour: number; walk: boolean; variant: string }) {
  const { scene, camera, size } = useThree()
  const csm = useMemo(
    () =>
      new CSM({
        camera: camera as T.PerspectiveCamera,
        parent: scene,
        cascades: 2,
        mode: 'practical',
        shadowMapSize: 1536,
        maxFar: walk ? 82 : 385,
        lightIntensity: 2,
        shadowBias: -0.00018,
        lightMargin: 280,
      }),
    [walk],
  )
  useEffect(() => {
    csm.updateFrustums()
    previous.identity()
  }, [size, csm])
  useEffect(() => {
    const used = new Set<T.Material>()
    scene.traverse((o) => {
      if (
        o instanceof T.Mesh &&
        (o.material instanceof T.MeshStandardMaterial || o.material instanceof T.MeshLambertMaterial) &&
        !used.has(o.material)
      ) {
        csm.setupMaterial(o.material)
        if (o.material.userData.room) addIndoorLighting(o.material)
        used.add(o.material)
      }
    })
    return () => {
      csm.remove()
      csm.dispose()
      for (const mat of used) if (mat.userData.room) addIndoorLighting(mat)
      csm.lights.forEach((l) => l.dispose())
    }
  }, [csm, scene, variant])
  // Road traffic has no shadow casters. Reuse the two cascades while
  // orbit is parked, and follow animated doors and lifts in walk mode.
  const previous = useMemo(() => new T.Matrix4(), [csm])
  useFrame(({ gl }) => {
    camera.updateMatrixWorld()
    if (!walk && !gl.shadowMap.needsUpdate && previous.equals(camera.matrixWorld)) return
    previous.copy(camera.matrixWorld)
    gl.shadowMap.needsUpdate = true
    csm.lightDirection
      .set(-Math.cos((hour / 24) * pi), -Math.max(0.22, Math.sin(((hour - 5) / 14) * pi)), -0.48)
      .normalize()
    for (const l of csm.lights) {
      l.color.set(hour > 15 ? '#ffd098' : '#fff3da')
      l.intensity = 2.15 - 1.95 * T.MathUtils.smoothstep(hour, 17.65, 18.38)
      l.shadow.normalBias = 0.075
    }
    csm.update()
  })
  return null
}
const ssr = `uniform float slab; uniform mat4 worldCam; uniform mat4 invProj; uniform mat4 proj;
 void mainImage(const in vec4 src,const in vec2 uv,out vec4 result){
 result=src;
 float z=-getViewZ(readDepth(uv));
 vec4 pos=invProj*vec4(uv*2.-1.,1.,1.);
 vec3 ray=(worldCam*vec4(pos.xyz/(-pos.z),0.)).xyz;
 float y=cameraPosition.y+ray.y*z;
 if(abs(y-slab)>.055&&abs(y+1.85)>.07)return;
 vec3 p=ray*z;ray.y*=-1.;
 for(int i=1;i<=14;i++){
 vec3 q=p+ray*float(i)*max(.18,z*.026);
 vec4 s=proj*vec4(transpose(mat3(worldCam))*q,1.);
 vec2 at=s.xy/s.w*.5+.5;
 float dz=s.w+getViewZ(readDepth(at));
 if(dz>=0.&&dz<max(.3,z*.035)&&all(greaterThan(at,vec2(0.)))&&all(lessThan(at,vec2(1.)))){result.rgb=mix(src.rgb,texture2D(inputBuffer,at).rgb,.15*(1.-float(i)/15.));break;}
 }
 }`
export function Environment({ view: v, quality }: { view: View; quality: boolean }) {
  const { scene, gl, camera } = useThree(),
    walk = v.mode === 'Walkthrough',
    hour = v.time
  const night = T.MathUtils.smoothstep(hour, 17.5, 19.8),
    gold = T.MathUtils.smoothstep(hour, 14, 17.5) * (1 - night)
  const mix = (a: string, b: string, c: string) =>
    new T.Color(a).lerp(new T.Color(b), gold).lerp(new T.Color(c), night)
  const air = mix('#166cc2', '#2459a7', '#06142b'),
    horizon = mix('#c0d5e5', '#ffca98', '#27395a')
  const dusk = T.MathUtils.smoothstep(night, 0.025, 0.39) * (1 - T.MathUtils.smoothstep(night, 0.51, 0.99))
  const switches = T.MathUtils.smoothstep(night, 0.025, 0.36)
  horizon.lerp(new T.Color('#937e88'), dusk)
  air.lerp(new T.Color('#4f6b96'), dusk)
  const exterior = useRef<T.Group>(null!)
  const podium = useRef<T.Group>(null!)
  const look = useMemo(() => new T.Vector3(), [])
  const sky = useRef<T.ShaderMaterial>(null),
    river = useRef<T.ShaderMaterial>(null)
  const uniform = useMemo(() => {
    const m = skyTexture()
    m.colorSpace = T.NoColorSpace
    m.minFilter = T.LinearFilter
    return {
      warmth: { value: gold },
      air: { value: air },
      horizon: { value: horizon },
      noiseMap: { value: m },
      night: { value: night },
      sun: { value: new T.Vector3() },
      t: { value: 0 },
    }
  }, [])
  uniform.air.value = air
  uniform.horizon.value = horizon
  uniform.night.value = night
  uniform.sun.value.copy(sunVector(hour))
  useFrame(({ clock }) => {
    // The back and side walls of the store are opaque. Skip city batches
    // while the entire view cone faces away from the street.
    if (exterior.current) {
      const pos = camera.position
      const inside = walk && v.floor === 1 && Math.abs(pos.x) < 13.97 && pos.z > 59.82 && pos.z < 81
      camera.getWorldDirection(look)
      const half = Math.tan(T.MathUtils.degToRad((camera as T.PerspectiveCamera).fov * 0.5))
      const cone = half * Math.hypot(1, (camera as T.PerspectiveCamera).aspect)
      const enclosed = inside && look.z >= cone / Math.hypot(1, cone)
      // Project each corner to the shop plane. Keep street and river visible
      // when even a sliver of the view can extend past the building.
      let covered = walk && v.floor === 1 && pos.z >= 48.3 && pos.z <= 59.82 && Math.abs(pos.x) < 13.7
      if (covered)
        for (let i = 0; i < 4; i++) {
          look
            .set(
              (i & 1 ? 1 : -1) * half * (camera as T.PerspectiveCamera).aspect,
              (i & 2 ? 1 : -1) * half,
              -1,
            )
            .applyQuaternion(camera.quaternion)
          if (
            look.z < 0.12 ||
            Math.abs(pos.x + (look.x * (59.82 - pos.z)) / look.z) > 13.8 ||
            pos.y + (look.y * (59.82 - pos.z)) / look.z > 18
          ) {
            covered = false
            break
          }
        }
      if (podium.current) podium.current.visible = !enclosed
      exterior.current.visible = !enclosed && !covered
    }
    // Compensate for daylight lost in the occlusion and HDR passes.
    gl.toneMappingExposure = quality && v.mode === 'City Orbit' ? 1.62 - night * 0.46 : 1
    updateField(v)
    for (const shader of [sky.current, river.current]) {
      if (!shader) continue
      shader.uniforms.t.value = clock.elapsedTime
      shader.uniforms.air.value = air
      shader.uniforms.horizon.value = horizon
      shader.uniforms.warmth.value = gold
      shader.uniforms.night.value = night
      shader.uniforms.sun.value = uniform.sun.value
    }
  })
  useEffect(() => {
    nightLights(walk ? 0.12 : switches)
  }, [night, v.mode, v.floor, v.layout])
  useEffect(() => {
    const inside = walk && v.floor !== 5 && v.floor > 0
    const map = inside
      ? roomProbe(v.floor === 1, 1 - night)
      : paint(512, 256, (c) => {
          const g = c.createLinearGradient(0, 0, 0, 256)
          g.addColorStop(0, air.getStyle())
          g.addColorStop(0.49, horizon.getStyle())
          g.addColorStop(0.55, '#6b7877')
          g.addColorStop(1, '#444b55')
          c.fillStyle = g
          c.fillRect(0, 0, 512, 256)
          c.fillStyle = '#ffecc9'
          c.fillRect(120, 55, 34, 36)
        })
    map.mapping = T.EquirectangularReflectionMapping
    const gen = new T.PMREMGenerator(gl),
      rt = gen.fromEquirectangular(map)
    scene.environment = rt.texture
    scene.environmentIntensity = inside ? 0.67 : 0.57
    return () => {
      map.dispose()
      rt.dispose()
      gen.dispose()
    }
  }, [hour, gl, walk, v.floor])
  useEffect(() => {
    gl.shadowMap.autoUpdate = quality && walk
    gl.shadowMap.needsUpdate = true
  }, [quality, v.time, v.mode, v.floor, v.layout])
  const reflection = useMemo(
    () =>
      new Effect('Reflections', ssr, {
        attributes: 1,
        uniforms: new Map<string, T.Uniform>([
          ['slab', new T.Uniform(walk && v.floor === 1 ? 0 : -999)],
          ['worldCam', new T.Uniform(camera.matrixWorld)],
          ['invProj', new T.Uniform(camera.projectionMatrixInverse)],
          ['proj', new T.Uniform(camera.projectionMatrix)],
        ]),
      }),
    [walk, v.floor],
  )
  return (
    <>
      {v.mode === 'City Orbit' && <CityLights power={switches} />}
      {walk && v.floor > 0 && v.floor !== 5 && (
        <>
          <pointLight
            position={[0, v.floor === 1 ? 3.55 : height(v.floor) + 2.52, 15.3]}
            intensity={v.floor === 1 ? 11 : 8}
            color="#fff0d3"
            distance={11}
          />
          {v.floor === 1 && (
            <pointLight position={[1.65, 3.48, 13.97]} intensity={15} color="#ffdaa4" distance={10} />
          )}
        </>
      )}
      <fogExp2 attach="fog" args={[horizon, 0.00131 - 0.00042 * switches]} />
      {v.mode !== 'Cutaway' && v.floor > 0 ? (
        <mesh frustumCulled={false} raycast={() => null}>
          <sphereGeometry args={[1, 40, 24]} />
          <shaderMaterial
            ref={sky}
            uniforms={uniform}
            vertexShader={skyVS}
            fragmentShader={skyFS}
            depthWrite={false}
            side={T.BackSide}
          />
        </mesh>
      ) : (
        <color attach="background" args={['#536778']} />
      )}
      <hemisphereLight args={['#f4f8ff', '#d4cabb', walk ? 2.26 : 1.58 - switches * 0.94 + dusk * 1.16]} />
      {quality ? (
        <Sun
          key={v.mode + v.layout + v.floor}
          hour={hour}
          walk={walk}
          variant={v.mode + v.layout + v.floor}
        />
      ) : (
        <directionalLight
          position={[Math.cos((hour / 24) * pi) * 180, 150, 85]}
          color={gold > 0.4 ? '#ffc184' : '#fff4df'}
          intensity={2.1 - switches * 1.96}
          castShadow
          shadow-mapSize={[1536, 1536]}
          shadow-normalBias={0.14}
          shadow-camera-left={-160}
          shadow-camera-right={160}
          shadow-camera-top={160}
          shadow-camera-bottom={-160}
        />
      )}
      {v.mode !== 'Cutaway' && v.floor > 0 && (
        <>
          <group ref={podium}>
            <Model make={(b) => mettPodium(b, switches > 0.4)} deps={[switches > 0.4]} />
          </group>
          <group ref={exterior}>
            <mesh position={[277, -1.85, 0]} rotation-x={-pi / 2}>
              <planeGeometry args={[232, 2300]} />
              <shaderMaterial
                ref={river}
                uniforms={uniform}
                vertexShader={
                  'varying vec3 v;void main(){v=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);}'
                }
                fragmentShader={riverFS}
              />
            </mesh>
            {v.mode === 'City Orbit' || v.floor === 1 ? (
              <Model key="street-level" make={streets} />
            ) : (
              <Model
                make={(b) => {
                  b.box(-413, -2, 0, 1150, 3.8, 2000, '#e1e2dc', 'streets')
                  b.box(715, -2, 0, 650, 3.8, 2000, '#e1e2dc', 'streets')
                  b.box(-2, -0.12, 28, 80, 0.22, 161, '#c7bda9', 'stone')
                  b.box(47, 0, 0, 19, 0.03, 985, '#48505b')
                  b.box(-110, 0, 119, 292, 0.03, 19, '#48505b')
                  for (let i = -300; i < 350; i += 14) tree(b, 62, 0, i, 8, false)
                }}
              />
            )}
            <Model make={(b) => skyline(b, switches > 0.4)} deps={[switches > 0.4]} />
            <Model make={(b) => riverfront(b, switches > 0.4)} deps={[switches > 0.4]} />
            <BaSonBridge night={switches > 0.4} />
            <Traffic />
          </group>
        </>
      )}
      {quality && (
        <EffectComposer multisampling={2}>
          <N8AO aoRadius={walk ? 0.43 : 1.7} intensity={walk ? 1.06 : 1.35} quality="low" halfRes />
          <primitive object={reflection} />
          <Bloom mipmapBlur luminanceThreshold={1.13} intensity={0.57} radius={0.55} />
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        </EffectComposer>
      )}
    </>
  )
}
