import { RiverTraffic } from './RiverTraffic'
import { StreetTraffic } from './StreetTraffic'
import { Launch } from './Launch'
import { Waterfront } from './Waterfront'
import { Marsh, boundaries, patchCanopy } from './Marsh'
import { frontage } from './Frontage'
import { atmosphere, skies } from './Atmosphere'
import { riverFS, riverMirror } from './River'
import { District } from './District'
import { streets } from './Boulevard'
import { roomProbe } from './RoomProbe'
import { CityLights } from './CityLights'
import { Roofs } from './Roofs'
import { riverfront } from './ThuThiem'
import { shopFront, shopZ } from './Footprints'
import { updateField, addIndoorLighting } from './LightField'
import { nightAmount, siteSun, directLight, solarUniform } from './SunPosition'
import * as T from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { CSM } from 'three/addons/csm/CSM.js'
import { Bloom, EffectComposer, ToneMapping } from '@react-three/postprocessing'
import { N8AOPostPass } from 'n8ao'
import { ToneMappingMode, Effect } from 'postprocessing'
import { Model, nightLights, paint, pi, random } from './kit'

import { BaSonBridge } from './BaSonBridge'
import { height, type View } from '../model'
const skyVS = `varying vec3 dir;
void main(){dir=position;vec4 p=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);gl_Position=p.xyww;}`
const skyFS = `
${atmosphere}
uniform vec3 horizon;
uniform float night,warmth;
varying vec3 dir;
void main(){
vec3 d=normalize(dir);
vec3 col=mix(horizon,skyLight(d,warmth,night),smoothstep(-.032,.028,d.y));
gl_FragColor=vec4(col,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`
function skyTexture() {
  const r = random(403)
  return paint(256, 256, (c) => {
    const pixels = c.createImageData(256, 256)
    for (let i = 0; i < pixels.data.length; i += 4) {
      pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = r() * 255
      pixels.data[i + 3] = 255
    }
    c.putImageData(pixels, 0, 0)
  })
}
// Mount a plain pass. The optional N8AO group wrapper in R3PP 3.2
// appends an unencoded CopyPass after ACES. That writes linear values to
// the display and crushes the shadows. Finish on the sRGB EffectPass.
function Occlusion({ walk }: { walk: boolean }) {
  const { scene, camera } = useThree()
  const ao = useMemo(() => {
    const pass = new N8AOPostPass(scene, camera)
    pass.configuration.halfRes = true
    pass.configuration.gammaCorrection = false
    pass.setQualityMode('Low')
    return pass
  }, [scene, camera])
  useLayoutEffect(() => {
    ao.configuration.aoRadius = walk ? 0.43 : 1.7
    ao.configuration.intensity = walk ? 1.06 : 1.35
  }, [ao, walk])
  useEffect(() => () => ao.dispose(), [ao])
  return <primitive object={ao} />
}
function Sun({
  source,
  walk,
  variant,
}: {
  source: ReturnType<typeof directLight>
  walk: boolean
  variant: string
}) {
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
    csm.lightDirection.copy(source.light).negate()
    for (const l of csm.lights) {
      l.color.set(source.color)
      l.intensity = source.intensity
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
  const sun = siteSun(hour, v.viewpoint)
  const source = directLight(sun, hour)
  const night = nightAmount(hour),
    gold = T.MathUtils.smoothstep(hour, 14, 17.5) * (1 - night)
  const mix = (a: string, b: string, c: string) =>
    new T.Color(a).lerp(new T.Color(b), gold).lerp(new T.Color(c), night)
  const air = mix('#166cc2', '#2459a7', '#06142b'),
    horizon = mix('#c0d5e5', '#ffca98', '#27395a')
  const dusk = T.MathUtils.smoothstep(night, 0.025, 0.39) * (1 - T.MathUtils.smoothstep(night, 0.51, 0.99))
  const switches = T.MathUtils.smoothstep(night, 0.025, 0.36)
  horizon.lerp(new T.Color('#696a7e'), dusk)
  air.lerp(new T.Color('#4f6b96'), dusk)
  const interior = useRef<T.Object3D | undefined>(undefined)
  useEffect(() => {
    interior.current = scene.getObjectByName('hallmarkInterior')
  }, [scene, v.mode, v.floor])
  const exterior = useRef<T.Group>(null!)

  const look = useMemo(() => new T.Vector3(), [])
  const sky = useRef<T.ShaderMaterial>(null),
    river = useRef<T.ShaderMaterial>(null)
  const stage =
    (v.compare || v.marina2024) &&
    v.mode === 'City Orbit' &&
    (v.viewpoint === 'tower' || v.viewpoint === 'corner')
      ? v.viewpoint
      : 'complete'
  const launch = v.viewpoint === 'profile' && v.mode === 'City Orbit'
  const mirror = useMemo(riverMirror, [])
  useEffect(() => () => mirror.dispose(), [mirror])
  const uniform = useMemo(() => {
    const m = skyTexture()
    m.colorSpace = T.NoColorSpace
    m.minFilter = T.LinearMipmapLinearFilter
    return {
      ...skies,
      ...mirror.uniforms,
      warmth: { value: gold },
      air: { value: air },
      horizon: { value: horizon },
      noiseMap: { value: m },
      showWake: { value: 0 },
      night: { value: night },
      sun: { value: new T.Vector3() },
      t: { value: 0 },
    }
  }, [])
  uniform.showWake.value = Number(launch)
  uniform.air.value = air
  uniform.horizon.value = horizon
  uniform.night.value = night
  uniform.sun.value.copy(sun)
  useFrame(({ clock }) => {
    // The back and side walls of the store are opaque. Skip city batches
    // while the entire view cone faces away from the street.
    if (exterior.current) {
      const pos = camera.position
      const inside =
        walk &&
        v.floor === 1 &&
        Math.abs(pos.z - shopZ) < 13.97 &&
        pos.x > shopFront &&
        pos.x < shopFront + 21.4
      camera.getWorldDirection(look)
      const half = Math.tan(T.MathUtils.degToRad((camera as T.PerspectiveCamera).fov * 0.5))
      const cone = half * Math.hypot(1, (camera as T.PerspectiveCamera).aspect)
      const enclosed = inside && look.x >= cone / Math.hypot(1, cone)
      if (interior.current) interior.current.visible = !enclosed

      exterior.current.visible = !enclosed
    }
    if (river.current && exterior.current?.visible && (!walk || v.floor > 1)) {
      mirror.update(gl, scene, camera, hour, launch)
      river.current.uniforms.showWake.value = Number(launch)
      river.current.uniforms.mirrorVP.value = mirror.uniforms.mirrorVP.value
      river.current.uniforms.skylineMap.value = mirror.uniforms.skylineMap.value
    }
    // Both render paths apply the same exposure before the sRGB transfer.
    gl.toneMappingExposure = 1
    solarUniform.value.copy(sun)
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
    // Layer six is isolated from water and from the postprocessing pass.
    scene.traverse((o) => {
      if (o instanceof T.Light) {
        o.layers.enable(6)
        o.layers.enable(7)
      }
    })
    nightLights(walk ? 0.12 : switches)
  }, [night, v.mode, v.floor, v.layout, quality, scene])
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
  }, [quality, v.time, v.mode, v.floor, v.layout, v.viewpoint, v.occupants])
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
        <mesh renderOrder={3} frustumCulled={false} raycast={() => null}>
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
      <hemisphereLight args={['#f4f8ff', '#d4cabb', walk ? 2.26 : 1.86 - switches * 1.22 + dusk * 1.16]} />
      {quality ? (
        <Sun
          key={v.mode + v.layout + v.floor}
          source={source}
          walk={walk}
          variant={v.mode + v.layout + v.floor}
        />
      ) : (
        <directionalLight
          position={source.light.clone().multiplyScalar(185)}
          color={source.color}
          intensity={source.intensity}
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
          <group ref={exterior}>
            <mesh renderOrder={2} position={[0, -1.85, 0]} rotation-x={-pi / 2}>
              <planeGeometry args={[10300, 10300]} />
              <shaderMaterial
                ref={river}
                uniforms={uniform}
                vertexShader={
                  'varying vec3 v;void main(){v=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);}'
                }
                fragmentShader={riverFS}
              />
            </mesh>
            <District night={switches} fog={horizon} historical={launch} stage={stage} />
            <Waterfront />
            {launch && (
              <>
                <Launch night={night} />
                <RiverTraffic night={night} />
              </>
            )}
            <Model make={streets} facingR12 />
            <StreetTraffic evening={switches > 0.45} />
            <Marsh night={night} mirror={mirror} noise={uniform.noiseMap.value} warmth={gold} />
            <Model make={patchCanopy} reflect facingR12 />
            <Model make={boundaries} facingR12 />
            <Model make={frontage} facingR12 />
            <Model
              reflect
              facingR12
              make={(b) => riverfront(b, switches > 0.4, walk && v.floor === 1)}
              deps={[switches > 0.4, walk && v.floor === 1]}
            />
            <Roofs orbit={!walk} night={night} />
            <BaSonBridge night={switches > 0.4} />
          </group>
        </>
      )}
      {quality && (
        <EffectComposer multisampling={2}>
          <Occlusion walk={walk} />
          <primitive object={reflection} />
          <Bloom mipmapBlur luminanceThreshold={1.13} intensity={0.57} radius={0.55} />
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        </EffectComposer>
      )}
    </>
  )
}
