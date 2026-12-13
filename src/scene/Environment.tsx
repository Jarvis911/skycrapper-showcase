import * as T from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { CSM } from 'three/addons/csm/CSM.js'
import { Bloom, EffectComposer, N8AO, ToneMapping } from '@react-three/postprocessing'
import { ToneMappingMode, Effect } from 'postprocessing'
import { Draw, Model, nightLights, paint, pi, random } from './kit'
import { tree } from './FurnitureLibrary'
import { lamp, BaSonBridge, StreetTraffic } from './BaSonBridge'
import type { View } from '../model'
const skyVS = `varying vec3 dir;
void main(){dir=position;vec4 p=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);gl_Position=p.xyww;}`
const skyFS = `uniform vec3 air; uniform vec3 horizon; uniform sampler2D noiseMap;uniform float night;
uniform vec3 sun;varying vec3 dir;
float n(vec2 p){return texture2D(noiseMap,p/256.).r;}
void main(){
vec3 d=normalize(dir);float h=max(0.,d.y);
vec2 uv=vec2(1.,1.5)*d.xz/(h+.035);
float f=.5*n(uv*2.)+.25*n(uv*4.)+.125*n(uv*9.)+.065*n(uv*20.)+.035*n(uv*48.);
float cloud=smoothstep(.48,.72,f)*smoothstep(.015,.18,h);
float s=max(0.,dot(d,sun));
vec3 col=mix(horizon,air,1.-exp(-6.*h));
col=mix(col,horizon*1.34,cloud*.8);
col+=(1.-night)*vec3(1.,.83,.54)*(.64*pow(s,12.)+3.*pow(s,600.)+13.*smoothstep(.9998,.99996,s));
gl_FragColor=vec4(col,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`
const riverFS = `varying vec3 v;uniform float t;uniform vec3 air;uniform vec3 horizon;uniform float night;uniform sampler2D noiseMap;
float n(vec2 p){return texture2D(noiseMap,p/256.).r;}
void main(){
vec2 p=v.xz; vec3 eye=normalize(cameraPosition-v);
float a=n(p*vec2(.15,1.05)+t*.61)+.45*n(p*vec2(.6,3.)-t*.77);
vec3 norm=normalize(vec3((a-.69)*.21,1.,.08*sin(p.y*3.+a*9.+t)));
vec3 ray=reflect(-eye,norm);
float fres=pow(1.-max(0.,dot(eye,norm)),3.);
vec3 col=mix(vec3(.041,.205,.221)*(1.-.9*night),mix(horizon,air,ray.y),.11+fres*.55);
float bridge=(-85.-v.z)/ray.z;
if(bridge>0.&&bridge*ray.y<11.) col*=.57;
float bank=(306.-v.x)/ray.x;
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
  for (let i = 0; i < 430; i++) {
    const x = r() * 1760 - 880,
      z = r() * 1760 - 880
    if ((x > 64 && x < 312) || (Math.abs(x) < 280 && Math.abs(z) < 340)) continue
    const h = 10 + r() ** 3 * 96,
      w = r() * 28 + 13,
      d = r() * 19 + 18
    b.at(x, 0, z, (r() - 0.5) * 0.25, () => {
      const c = ['#9ba6a8', '#cfcebe', '#91a2ac', '#a7b5b9', '#648093', '#9ca3a0'][i % 6]
      b.box(0, h * 0.5, 0, w, h, d, c)
      b.box(0, h + 1, 0, w * 0.56, 3, d * 0.7, '#88979b')
      for (let y = 4; y < h; y += 4) {
        b.box(0, y, 0, w + 0.1, 1.8, d + 0.1, '#536875')
        if (night && r() > 0.45)
          b.box((r() - 0.5) * w * 0.5, y, 0, w * 0.36, 1.3, d + 0.2, 'white', 'lit#ffda82')
      }
      for (const s of [-1, 1]) b.box(s * w * 0.44, h / 2, 0, 1.4, h, d + 0.32, c)
    })
  }
  for (let i = 0; i < 3; i++) {
    const x = [-390, 330, 368][i],
      z = [-602, -183, 71][i],
      h = [177, 194, 210][i]
    for (let j = 0; j < h; j += 4) {
      if (!i) {
        const radius = 14 + 12 * Math.sin(j * 0.014)
        b.cyl(x, j, z, radius, 4, '#407388', 'shiny')
        b.cyl(x, j + 2, z, radius + 0.25, 0.46, '#d2d6d5')
        if (j === 176) b.cyl(x + 19, j, z, 19, 3, '#8198a4')
      } else {
        b.box(x, j, z, 39, 4, 34, '#396278', 'shiny')
        b.box(x, j + 1.9, z, 39.5, 0.32, 34.5, '#b7c1ba')
      }
    }
  }
}
function streets(b: Draw) {
  const r = random(121)
  b.box(-458, -2, 0, 1060, 3.8, 2000, '#607845')
  b.box(670, -2, 0, 740, 3.8, 2000, '#8a9b78')
  b.box(-38, -0.12, 0, 151, 0.22, 128, '#d4cfc2', 'stone')
  b.wall(71, -0.79, 0, 1, 2, 1000, '#bdb8ae')
  const road = (x: number, z: number, a: number, len: number) =>
    b.at(x, 0, z, a, () => {
      b.box(0, -0.06, 0, 19, 0.131, len, '#495258')
      b.box(0, 0.09, 0, 1.56, 0.2, len, '#617337')
      for (const s of [-1, 1]) {
        b.box(s * 9.66, 0.07, 0, 0.29, 0.23, len, '#babeb9')
        b.box(s * 8.91, 0.023, 0, 0.09, 0.025, len, '#fbf6da')
        for (let j = -len / 2; j < len / 2; j += 7) b.box(s * 4.96, 0.021, j, 0.13, 0.024, 3.2, 'white')
      }
    })
  road(47, 0, 0, 985)
  road(-111, 0, 0, 800)
  road(-110, 59, pi / 2, 292)
  road(-110, -60, pi / 2, 292)
  for (const z of [-48, 48]) for (let x = 38; x < 57; x++) b.box(x, 0.03, z, 0.48, 0.04, 4, '#e4e2d8')
  for (let i = -300; i < 350; i += 12) {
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
        Math.abs(z - 58) < 10 ||
        Math.abs(z + 60) < 10 ||
        Math.abs(x + 111) < 9 ||
        (Math.abs(z) < 46 && x > -103 && x < 33)
      )
        continue
      if (r() < 0.66) tree(b, x + r() * 4, 0, z + r() * 4, 5 + r() * 9, false)
    }
  for (let i = 0; i < 120; i++) tree(b, 307 + r() * 56, 0, r() * 850 - 425, 7 + r() * 12, false)
  for (let j = 0; j < 115; j++) {
    const x = r() * 235 - 206,
      z = r() * 528 - 264
    if (
      (Math.abs(z) < 93 && x > -124) ||
      Math.abs(x + 111) < 13 ||
      Math.abs(z - 59) < 12 ||
      Math.abs(z + 60) < 12
    )
      continue
    const h = r() * 18 + 6
    b.box(x, h / 2, z, 14, h, 13, iColor(j))
    for (let k = 3; k < h; k += 3) b.box(x, k, z, 14.2, 1.5, 13.2, '#597585')
    b.box(x, h, z, 14.7, 0.46, 13.5, '#b1aba3')
  }
  b.box(-42, 0.002, 36, 147, 0.019, 10, '#777978')
  for (let i = -102; i < 33; i += 8) b.box(i, 0.017, 36, 4, 0.011, 0.14, '#ded8be')
  for (let x = -88; x < 29; x += 8) {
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
        used.add(o.material)
      }
    })
    return () => {
      csm.remove()
      csm.dispose()
      csm.lights.forEach((l) => l.dispose())
    }
  }, [csm, scene, variant])
  useFrame(() => {
    csm.lightDirection
      .set(-Math.cos((hour / 24) * pi), -Math.max(0.22, Math.sin(((hour - 5) / 14) * pi)), -0.48)
      .normalize()
    for (const l of csm.lights) {
      l.color.set(hour > 15 ? '#ffd098' : '#fff3da')
      l.intensity = hour > 18 ? 0.22 : 2.15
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
  const air = mix('#1f66b0', '#856597', '#05132b'),
    horizon = mix('#b0d0e6', '#ffc981', '#27395a')
  const sky = useRef<T.ShaderMaterial>(null),
    river = useRef<T.ShaderMaterial>(null)
  const uniform = useMemo(() => {
    const m = skyTexture()
    m.colorSpace = T.NoColorSpace
    m.minFilter = T.LinearFilter
    return {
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
  uniform.sun.value.set(-0.3, Math.max(0.065, Math.sin(((hour - 5) / 13) * pi)), -0.91).normalize()
  useFrame(({ clock }) => {
    for (const shader of [sky.current, river.current]) {
      if (!shader) continue
      shader.uniforms.t.value = clock.elapsedTime
      shader.uniforms.air.value = air
      shader.uniforms.horizon.value = horizon
      shader.uniforms.night.value = night
      shader.uniforms.sun.value = uniform.sun.value
    }
  })
  useEffect(() => {
    nightLights(night)
  }, [night, v.mode, v.floor, v.layout])
  useEffect(() => {
    const map = paint(512, 256, (c) => {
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
    scene.environmentIntensity = 0.57
    return () => {
      map.dispose()
      rt.dispose()
      gen.dispose()
    }
  }, [hour, gl])
  useEffect(() => {
    gl.shadowMap.autoUpdate = quality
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
      <fogExp2 attach="fog" args={[horizon, 0.00165]} />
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
      <hemisphereLight args={['#f4f8ff', '#d4cabb', walk ? 2.17 : 1.58 - night * 1.05]} />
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
          intensity={2.1 - night * 1.96}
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
          <mesh position={[187, -1.85, 0]} rotation-x={-pi / 2}>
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
            <Model make={streets} />
          ) : (
            <Model
              make={(b) => {
                b.box(-458, -2, 0, 1060, 3.8, 2000, '#718f56')
                b.box(670, -2, 0, 740, 3.8, 2000, '#889577')
                b.box(-38, -0.12, 0, 151, 0.22, 128, '#d4cfc2', 'stone')
                b.box(47, 0, 0, 19, 0.03, 985, '#48505b')
                b.box(-110, 0, 59, 292, 0.03, 19, '#48505b')
                for (let i = -300; i < 350; i += 14) tree(b, 62, 0, i, 8, false)
              }}
            />
          )}
          <Model make={(b) => skyline(b, night > 0.38)} deps={[night > 0.38]} />
          <BaSonBridge night={night > 0.38} />
          <StreetTraffic />
        </>
      )}
      {quality && (
        <EffectComposer multisampling={2}>
          <N8AO aoRadius={walk ? 0.43 : 1.7} intensity={1.35} quality="low" halfRes />
          <primitive object={reflection} />
          <Bloom mipmapBlur luminanceThreshold={1.13} intensity={0.57} radius={0.55} />
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        </EffectComposer>
      )}
    </>
  )
}
