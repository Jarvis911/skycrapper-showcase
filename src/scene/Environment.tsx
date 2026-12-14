import { District } from './District'
import { streets } from './Boulevard'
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
import { Model, nightLights, paint, pi, random } from './kit'

import { Traffic } from './Traffic'
import { BaSonBridge } from './BaSonBridge'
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
vec3 col=mix(vec3(.075,.14,.121)*(1.-.9*night),mix(horizon,air,ray.y)*vec3(.74,.83,.91),.115+fres*.48);
float bridge=(-44.-v.z)/ray.z;
if(bridge>0.&&bridge*ray.y<15.) col*=.54;
float py=bridge*ray.y-1.85;
float px=v.x+ray.x*bridge;
if(bridge>0.&&py>12.&&py<114.&&abs(px-(351.-29.*pow((py-12.)/97.,2.)))<4.) col=mix(col,vec3(.53,.64,.71),.43);
if(bridge>0.&&abs(py-11.)<2.) col+=night*vec3(.05,.36,.68);
col+=pow(max(0.,dot(ray,sun)),220.)*vec3(2.,1.55,.9)*(1.-night);
float bank=(655.-v.x)/ray.x;
float sx=v.z+ray.z*bank+22.*(a-.68);
float silhouette=18.+n(vec2(floor(sx*.027),1.))*104.;
if(abs(sx-85.)<31.)silhouette=238.;
if(abs(sx+667.)<28.)silhouette=186.;
if(bank>0.&&bank*ray.y<silhouette){
  col*=.61;
  col+=vec3(.86,.52,.22)*night*smoothstep(.61,.91,n(vec2(floor(sx*.17),floor(a*8.))))*.67;
}
if(v.x>312.&&v.x<737.)col+=vec3(.07,.17,.21)*night*exp(-abs(v.z+44.)*.098)*(.1+1.4*a);
col*=.77+.25*a;col+=pow(max(0.,a-.38),9.)*vec3(.37,.47,.53)*(1.-night);
col=mix(col,horizon,smoothstep(410.,1840.,distance(cameraPosition,v)));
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
        // Three's CSM replaces onBeforeCompile. Keep the site texture
        // detail pass on desktop GPUs as well as on the lightweight path.
        const terrain = o.material.userData.groundShader
        if (terrain) {
          const cascades = o.material.onBeforeCompile
          o.material.onBeforeCompile = function (shader, renderer) {
            cascades.call(this, shader, renderer)
            terrain.call(this, shader, renderer)
          }
        }
        if (o.material.userData.room) addIndoorLighting(o.material)
        used.add(o.material)
      }
    })
    return () => {
      csm.remove()
      csm.dispose()
      for (const mat of used) {
        if (mat.userData.room) addIndoorLighting(mat)
        if (mat.userData.groundShader) mat.onBeforeCompile = mat.userData.groundShader
      }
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
  const interior = useRef<T.Object3D | undefined>(undefined)
  useEffect(() => {
    interior.current = scene.getObjectByName('hallmarkInterior')
  }, [scene, v.mode, v.floor])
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
      const sx = pos.x + 9,
        sz = pos.z + 17
      const inside = walk && v.floor === 1 && Math.abs(sx) < 13.97 && sz > 59.82 && sz < 81
      camera.getWorldDirection(look)
      const half = Math.tan(T.MathUtils.degToRad((camera as T.PerspectiveCamera).fov * 0.5))
      const cone = half * Math.hypot(1, (camera as T.PerspectiveCamera).aspect)
      const enclosed = inside && look.z >= cone / Math.hypot(1, cone)
      // Project each corner to the shop plane. Keep street and river visible
      // when even a sliver of the view can extend past the building.
      let covered = walk && v.floor === 1 && sz >= 48.3 && sz <= 59.82 && Math.abs(sx) < 13.7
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
            Math.abs(sx + (look.x * (59.82 - sz)) / look.z) > 13.8 ||
            pos.y + (look.y * (59.82 - sz)) / look.z > 18
          ) {
            covered = false
            break
          }
        }
      if (interior.current) interior.current.visible = !covered && !enclosed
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
      <fogExp2 attach="fog" args={[horizon, 0.00068 - 0.00018 * switches]} />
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
          <group ref={podium} position={[-9, 0, -17]}>
            <Model make={(b) => mettPodium(b, switches > 0.4)} deps={[switches > 0.4]} />
          </group>
          <group ref={exterior}>
            <mesh position={[0, -1.85, 0]} rotation-x={-pi / 2}>
              <planeGeometry args={[4500, 4500]} />
              <shaderMaterial
                ref={river}
                uniforms={uniform}
                vertexShader={
                  'varying vec3 v;void main(){v=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);}'
                }
                fragmentShader={riverFS}
              />
            </mesh>
            <District night={switches} fog={horizon} />
            <Model make={streets} />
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
