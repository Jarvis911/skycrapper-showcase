import * as T from 'three'
import { buildOffice, type Obstacle } from './architecture'
import { cityView, exteriorVertex, furnitureVertex, furniture } from './materials'
import liliesUrl from './lilies.webp'
import marbleUrl from './marble.webp'
import riverUrl from './river.webp'
import lightingUrl from './lighting.webp'
import oak from './natural_walnut_veneer.webp'
import herringbone from './herringbone_parquet.webp'
import fabric from './poly_wool_herringbone.webp'

const { PI, cos, sin } = Math
const clamp = T.MathUtils.clamp
const V = T.Vector3
const radius = 0.205
const actionName = (s: string) => s.replace(/(curtains|blinds)-?1/, '$1')
export async function makeOffice(scene: T.Scene, city: T.Texture, reflection: T.Texture, skyline: T.Texture) {
  const loader = new T.TextureLoader()
  const [lighting, walnut, parquet, wool, lilies, marble, river] = await Promise.all(
    [lightingUrl, oak, herringbone, fabric, liliesUrl, marbleUrl, riverUrl].map((s) => loader.loadAsync(s)),
  )
  for (const t of [walnut, parquet, wool, marble]) {
    t.wrapS = t.wrapT = T.RepeatWrapping
    t.anisotropy = 4
  }
  const { pieces, solids, fixtures } = buildOffice()
  const data = document.createElement('canvas')
  data.width = lighting.image.width
  data.height = lighting.image.height
  const ctx = data.getContext('2d')!
  ctx.drawImage(lighting.image, 0, 0)
  const values = ctx.getImageData(0, 0, data.width, data.height).data
  const u = {
    city: { value: city },
    skyline: { value: skyline },
    river: { value: river },
    marble: { value: marble },
    lilies: { value: lilies },
    probed: { value: false },
    loungeProbe: { value: null as T.CubeTexture | null },
    boardProbe: { value: null as T.CubeTexture | null },
    parquet: { value: parquet },
    wool: { value: wool },
    walnut: { value: walnut },
    reflection: { value: reflection },
    heading: { value: 0 },
    level: { value: 0 },
    lights: { value: 1 },
    opening: { value: 0 },
    second: { value: 0 },
    screen: { value: 0 },
    clock: { value: 0 },
  }
  const mat = new T.ShaderMaterial({
    uniforms: u,
    vertexShader: furnitureVertex,
    fragmentShader: furniture,
    side: T.DoubleSide,
  })
  const outside = new T.Mesh(
    new T.SphereGeometry(75, 40, 24),
    new T.ShaderMaterial({
      uniforms: u,
      vertexShader: exteriorVertex,
      fragmentShader: cityView,
      side: T.BackSide,
      depthWrite: false,
    }),
  )
  scene.add(outside)
  const meshes = new Map<string, T.Mesh>()
  const display = { value: 0 }
  let index = 0
  for (const { id, g } of pieces) {
    const valuesAtVertices = new Uint8Array(g.attributes.position.count * 3)
    for (let i = 0; i < valuesAtVertices.length; i += 3, index++) {
      for (let j = 0; j < 3; j++) valuesAtVertices[i + j] = values[4 * index + j]
    }
    g.setAttribute('irradiance', new T.BufferAttribute(valuesAtVertices, 3, true))
    g.computeBoundingBox()
    const obj = new T.Mesh(
      g,
      id === 'monitor'
        ? new T.ShaderMaterial({
            uniforms: { ...u, screen: display },
            vertexShader: furnitureVertex,
            fragmentShader: furniture,
            side: T.DoubleSide,
          })
        : mat,
    )
    obj.name = id
    scene.add(obj)
    meshes.set(id, obj)
  }
  if (Math.ceil(index / 1024) !== data.height) throw Error('Office geometry and light bake differ')
  lighting.dispose()
  function glass(name: string, z: number, w: number, y: number, h: number, x = 4) {
    const pane = new T.Mesh(
      new T.BoxGeometry(0.013, h, w),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: u,
        vertexShader: exteriorVertex,
        fragmentShader: `
        varying vec3 p;
        uniform samplerCube loungeProbe,boardProbe;
        uniform bool probed;
        uniform float lights;
        void main(){
          vec3 d=normalize(p-cameraPosition);
          bool left=cameraPosition.x<4.;
          vec3 r=vec3(-d.x,d.yz);
          vec3 bounce=probed?(left?textureLod(loungeProbe,r,1.25):textureLod(boardProbe,r,1.25)).rgb:vec3(.4);
          gl_FragColor=vec4(bounce*(.48+.52*lights)+vec3(.018,.056,.076),.135+.55*pow(1.-abs(d.x),4.));
        }`,
      }),
    )
    pane.position.set(x, y, z)
    pane.name = name
    scene.add(pane)
    return pane
  }
  glass('glass', -1.325, 4.25, 1.48, 2.945)
  glass('glass', 3.055, 0.79, 1.48, 2.945)
  glass('glass', 1.728, 1.79, 2.8, 0.28)
  const slider = glass('door', 1.73, 1.778, 1.33, 2.56, 4.06)
  // The two stationary probes capture this exact fit-out, once. Bind their
  // textures only after capture so neither cube samples its own render target.
  const probes: T.WebGLCubeRenderTarget[] = []
  function capture(renderer: T.WebGLRenderer) {
    if (u.probed.value) return
    for (const x of [0, 8]) {
      const probe = new T.WebGLCubeRenderTarget(256, {
        generateMipmaps: true,
        minFilter: T.LinearMipmapLinearFilter,
      })
      probes.push(probe)
      const cam = new T.CubeCamera(0.035, 95, probe)
      cam.position.set(x, 1.54, 0)
      cam.update(renderer, scene)
    }
    u.loungeProbe.value = probes[0].texture
    u.boardProbe.value = probes[1].texture
    u.probed.value = true
  }
  const ray = new T.Raycaster()
  // Cast against movable objects first, then check for a wall or other
  // obstruction only between the eye and the nearest actionable surface.
  const targets = scene.children.filter((obj) => fixtures.has(obj.name))
  const blockers = scene.children.filter((obj) => !fixtures.has(obj.name) && obj !== outside)
  const states = new Set<string>()
  const eye = new V()
  let seated = '',
    study = 0,
    door = 0,
    drawer = 0,
    chairView = 0
  const local = (id: string) => meshes.get(id)!
  function place(board: boolean, floor: number, angle: number) {
    eye.set(board ? 8 : 0, 1.56, 2.883)
    states.clear()
    seated = ''
    u.heading.value = 0.988 - angle / (PI * 2)
    u.level.value = floor / 29
    u.opening.value = u.second.value = u.screen.value = display.value = 0
    u.lights.value = 1
    study = door = drawer = 0
    u.clock.value = 0
    tick(0, true)
  }
  function tick(dt: number, instant: boolean) {
    u.clock.value += dt
    let changed = false
    const step = (v: number, on: boolean, rate: number) => {
      const next = instant ? +on : clamp(+on, v - dt * rate, v + dt * rate)
      if (next !== v) changed = true
      return next
    }
    u.lights.value = step(u.lights.value, !states.has('lamp'), 2.2)
    u.screen.value = step(u.screen.value, states.has('tv'), 4)
    display.value = step(display.value, states.has('monitor'), 4)
    u.opening.value = step(u.opening.value, states.has('curtains'), 0.72)
    u.second.value = step(u.second.value, states.has('blinds'), 0.72)
    for (const [id, t, x] of [
      ['curtains', u.opening.value, 0],
      ['blinds', u.second.value, 8],
    ] as const) {
      const scale = 1 - 0.918 * t * t * (3 - 2 * t)
      for (const s of [-1, 1]) {
        const curtain = local(id + s)
        curtain.scale.x = scale
        curtain.position.x = (x + s * 4) * (1 - scale)
      }
    }
    // Keep doors open if someone is standing in the threshold.
    if (door > 0.5 && Math.abs(eye.x - 4) < 0.34 && eye.z > 0.76 && eye.z < 2.7) states.add('door')
    if (study > 0.5 && Math.abs(eye.x) < 0.36 && eye.z > -5.16 && eye.z < -3.86) states.add('study')
    door = step(door, states.has('door'), 1.19)
    study = step(study, states.has('study'), 1.23)
    drawer = step(drawer, states.has('drawer'), 1.8)
    const slide = door * door * (3 - 2 * door)
    local('door').position.z = -1.854 * slide
    slider.position.z = 1.73 - 1.854 * slide
    local('drawer').position.x = drawer * 0.363
    const panel = local('study'),
      pivot = new V(0.045, 0, -5.126)
    panel.rotation.y = (-study * PI) / 2
    panel.position.copy(pivot).sub(pivot.clone().applyQuaternion(panel.quaternion))
    local('stream').visible = states.has('tap')
    return changed || states.has('tap') || states.has('tv') || states.has('monitor')
  }
  function collides(x: number, z: number) {
    const near = ([x0, z0, x1, z1, id]: Obstacle) => {
      if (id === 'door') {
        z0 -= 1.854 * door * door * (3 - 2 * door)
        z1 -= 1.854 * door * door * (3 - 2 * door)
      }
      if (id === 'study') {
        const a = (study * PI) / 2
        const xx = x - 0.045,
          zz = z + 5.126
        return (
          Math.abs(cos(a) * xx + sin(a) * zz) < radius + 0.05 &&
          -sin(a) * xx + cos(a) * zz > -0.1 &&
          -sin(a) * xx + cos(a) * zz < 1.22 + radius
        )
      }
      return x > x0 - radius && x < x1 + radius && z > z0 - radius && z < z1 + radius
    }
    return (
      x < -4 + radius ||
      x > 12 - radius ||
      z < -7 + radius ||
      z > 3.23 - radius ||
      solids.some(near) ||
      (x < -3.38 + drawer * 0.36 + radius && Math.abs(z) < 0.36 + radius)
    )
  }
  function walk(dx: number, dz: number) {
    if (seated) return
    const count = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.052))
    for (let i = 0; i < count; i++) {
      if (!collides(eye.x + dx / count, eye.z)) eye.x += dx / count
      if (!collides(eye.x, eye.z + dz / count)) eye.z += dz / count
    }
  }
  function pick(camera: T.PerspectiveCamera, x: number, y: number) {
    ray.setFromCamera(new T.Vector2(x, y), camera)
    ray.far = 8.25
    const hit = ray.intersectObjects(targets, false)[0]
    if (!hit) return ''
    ray.far = hit.distance - 0.001
    if (ray.intersectObjects(blockers, false).some((i) => i.object.visible)) return ''
    return hit.object.name
  }
  function describe(id: string) {
    const info = fixtures.get(id)
    if (!info) return ''
    if (info.seat !== undefined) return seated === id ? 'Stand up' : info.label
    if (id === 'meetingLamp') id = 'lamp'
    const key = actionName(id)
    const names: Record<string, string> = {
      door: 'Close door',
      curtains: 'Close curtains',
      blinds: 'Close curtains',
      study: 'Close study',
      drawer: 'Close drawer',
      tv: 'Turn screen off',
      lamp: 'Turn lights on',
      tap: 'Stop tap',
      monitor: 'Sleep display',
    }
    return states.has(key) ? names[key] : info.label
  }
  function toggle(id: string) {
    const item = fixtures.get(id)
    if (item?.seat !== undefined) {
      seated = seated === id ? '' : id
      if (seated) chairView = PI - item.seat
      return
    }
    if (id === 'meetingLamp') id = 'lamp'
    const key = actionName(id)
    if (states.has(key)) states.delete(key)
    else states.add(key)
  }
  function target(v: T.Vector3) {
    if (seated) {
      const [x, , z] = fixtures.get(seated)!.position
      return v.set(x, 1.118, z)
    }
    return v.copy(eye)
  }
  function viewKey() {
    return eye.x > 4 ? 'blinds' : 'curtains'
  }
  return {
    eye,
    capture,
    place,
    tick,
    walk,
    pick,
    describe,
    toggle,
    viewKey,
    target,
    states,
    sitAngle: () => chairView,
    seat: () => seated,
    stand: () => {
      seated = ''
    },
    dispose: () => {
      probes.forEach((t) => t.dispose())
      lilies.dispose()
      marble.dispose()
      river.dispose()
      walnut.dispose()
      parquet.dispose()
      wool.dispose()
    },
  }
}
