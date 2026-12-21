import { pickBuilding } from './selection'
import { frames, framing, frameFor, horizontalScale, lensShift } from './framing'
import { shopFront, shopZ, shopPoint, hallTop, mettTop } from '../scene/Footprints'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useThree, useFrame } from '@react-three/fiber'
import { OrbitControls, Line } from '@react-three/drei'
import { type OrbitControls as Controls } from 'three-stdlib'
import * as T from 'three'
import { act, actions, height, liftX, zone, serves, type View, type Patch } from '../model'
import { type Block, pi, type V } from '../scene/kit'
const points: Record<string, V> = {
  'Main entrance': [0, 38, 0],
  Reception: [-1.84, 24.37, 0],
  Elevators: [1.33, 7.45, 0],
  GS25: [shopFront - 10.78, shopZ - 1.37, -pi / 2 - 0.123],
  'GS25 aisles': [shopFront + 3.34, shopZ - 0.11, -pi / 2 - 0.045],
  'Hot food counter': [shopFront + 1.184, shopZ - 4.74, -pi / 2 + 0.191],
  'Window lounge': [18.417, 12.94, -2.415],
  'Ba Son Bridge': [158, -24, -1.4],
  'Sky Terrace Café': [1.5, 16.36, 0.288],
  Workstations: [0.56, 12.4, -pi / 2],
  Boardroom: [-15.1, -11.34, 0.23],
  'Phone booths': [-19, 7, pi / 2],
  Pantry: [-19, -5, pi / 2],
  Restrooms: [20.2, -8.9, 0.49],
  'EV charging': [16, 10, -pi / 2],
}
function destinationFloor(dest: string, floor: number) {
  return [
    'Main entrance',
    'Reception',
    'GS25',
    'GS25 aisles',
    'Hot food counter',
    'Ba Son Bridge',
  ].includes(dest)
    ? 1
    : dest === 'Sky Terrace Café'
      ? 5
      : dest === 'EV charging'
        ? -1
        : dest === 'Elevators'
          ? floor
          : floor >= 6
            ? floor
            : 18
}
export function goTo(dest: string, floor: number, patch: Patch, layout?: View['layout']) {
  const f = destinationFloor(dest, floor)
  const furnish = f >= 6 && dest !== 'Elevators' && dest !== 'Restrooms' && layout === 'Bare Shell'
  pending = dest
  patch({
    mode: 'Walkthrough',
    floor: f,
    panel: false,
    measure: false,
    serial: Date.now(),
    ...(furnish ? { layout: 'Fitted Office' } : {}),
  })
}
let pending = ''
export function startRoom(room: string | null, v: View) {
  if (v.mode === 'Walkthrough' && room && Object.hasOwn(points, room)) {
    v.floor = destinationFloor(room, v.floor)
    pending = room
  }
}
let arriving = -1
export const motion = { gate: 0, store: 0, door: 0, lift: -1, ride: false, entry: 0 }
export function CameraRig({ view: v, patch }: { view: View; patch: Patch }) {
  const { camera: raw, gl, size, scene, invalidate } = useThree(),
    camera = raw as T.PerspectiveCamera
  const orbit = useRef<Controls>(null!),
    walk = v.mode === 'Walkthrough',
    city = v.mode === 'City Orbit',
    base = city ? 0 : height(v.floor)
  const [dots, setDots] = useState<T.Vector3[]>([])
  const yaw = useRef(0),
    pitch = useRef(0),
    keys = useRef(new Set<string>()),
    touch = useRef([0, 0])
  const prompt = useRef(''),
    active = useRef<() => void>(() => {}),
    blocks = useRef<Block[]>([]),
    access = useRef(false)
  const goal = useRef(1)
  const lens = useRef(65)
  const frame = city ? frameFor(v.viewpoint) : null
  const photo = frame ? frames[frame] : null
  useLayoutEffect(() => {
    // The renderer may change pixel density after GPU detection. Fiber's
    // default resize would drop the horizontal correction while keeping the
    // off-axis shift. Own both components of the projection on every resize.
    Object.assign(camera, { manual: true, aspect: size.width / size.height })
    camera.fov = walk ? lens.current : city ? 55 : 36
    camera.near = walk ? 0.035 : 0.55
    camera.far = city ? 5350 : 3200
    camera.clearViewOffset()
    const panelOffset = !walk && size.width > 800 && v.panel ? Math.min(186, size.width * 0.134) : 0
    if (photo && frame) {
      // The source photos have upright verticals. Shift the optical centre
      // instead of pitching the camera. Reframe a portrait crop on the tower.
      const [, , , , focal, horizon] = photo.camera
      const { scale, offset } = framing(frame, size.width, size.height)
      camera.fov = T.MathUtils.radToDeg(2 * Math.atan(size.height / (2 * focal * scale)))
      camera.setViewOffset(
        size.width,
        size.height,
        offset + panelOffset - lensShift(frame) * scale,
        (photo.height / 2 - horizon) * scale,
        size.width,
        size.height,
      )
      // Adjust for the independent horizontal scale of edited verticals.
      camera.aspect /= horizontalScale(frame)
    } else if (panelOffset)
      camera.setViewOffset(size.width, size.height, panelOffset, 0, size.width, size.height)
    camera.updateProjectionMatrix()
    return () => {
      Object.assign(camera, { manual: false })
    }
  }, [walk, city, size, v.panel, photo, camera, frame])
  useEffect(() => {
    keys.current.clear()
    pitch.current = 0
    motion.lift = -1
    motion.door = 0
    access.current = false
    if (walk) {
      const selectedLift = v.floor < 0 ? 17 : v.floor > 28 ? 19 : v.floor > 16 ? 8 : 5
      const [x, z, a] =
        pending === 'Elevators'
          ? [liftX(selectedLift), selectedLift >= 10 ? -7.22 : 7.22, selectedLift >= 10 ? pi - 1.13 : 1.13]
          : points[pending] ||
            (v.floor < 0
              ? [0, 14, 0]
              : v.floor === 1
                ? points['Main entrance']
                : v.floor === 5
                  ? [0, 21, 0]
                  : v.layout === 'Bare Shell'
                    ? [-15.3, 12.47, -1.535]
                    : points.Workstations)
      lens.current =
        pending === 'Reception' && size.width >= size.height
          ? 45
          : pending === 'Window lounge' && size.width >= size.height
            ? 57
            : pending === 'GS25'
              ? // Frame the whole entrance without including the street beyond
                // the shop wall on a wide display.
                T.MathUtils.clamp(
                  T.MathUtils.radToDeg(2 * Math.atan((0.975 * size.height) / size.width)),
                  48,
                  65,
                )
              : 65
      camera.fov = lens.current
      camera.updateProjectionMatrix()
      const destination = pending
      pending = ''
      yaw.current = a
      pitch.current =
        destination === 'GS25'
          ? 0.077
          : destination === 'GS25 aisles'
            ? -0.062
            : destination === 'Window lounge'
              ? -0.201
              : v.floor === 1
                ? 0.003
                : v.layout === 'Bare Shell'
                  ? 0.012
                  : -0.105
      camera.position.set(x, base + 1.63, z)
      if (arriving !== -1) {
        const i = arriving
        arriving = -1
        motion.lift = i
        motion.door = 0
        camera.position.x = liftX(i)
        camera.position.z = i < 10 ? 3.68 : -3.68
        yaw.current = i < 10 ? pi : 0
        access.current = true
      }
      camera.rotation.set(0, yaw.current, 0, 'YXZ')
    } else if (orbit.current) {
      const target = orbit.current.target
      target.set(0, city ? 57.2 : base + 0.6, 0)
      const ratio = size.width / size.height
      const pos = city ? new T.Vector3(-195, 22, -88) : new T.Vector3(43, 69, 65)
      if (city) {
        const view = v.viewpoint
        if (view === 'bridge') {
          target.set(0, 48, -37)
          pos.set(-301, 7, -6)
        }
        if (view === 'river') {
          target.set(14, 43, 8)
          pos.set(370, 109, 168)
        }
        if (view === 'skyline') {
          target.set(666, 69, -258)
          pos.set(-448, 32, 451)
        }
        if (view === 'aerial') {
          target.set(180, 15, -10)
          pos.set(-445, 568, 285)
        }
        if (view === 'east') {
          target.set(0, 65, 74)
          pos.set(-186, 21, -269)
        }
      }
      const distance =
        !city && v.floor >= 6
          ? Math.max(33, 35.5 / ratio) / Math.tan(Math.PI / 10)
          : pos.length() * Math.max(1, (city ? 0.7 : 1.25) / ratio) * (size.width <= 800 ? 1.17 : 1)
      if (photo) {
        const [x, y, z, t] = photo.camera
        const radius = Math.hypot(x, z)
        camera.position.set(x, y, z)
        target.set(x + radius * Math.cos(t), y, z + radius * Math.sin(t))
        goal.current = radius
      } else {
        camera.position.copy(pos.setLength(distance)).add(target)
        goal.current = distance
      }
      camera.lookAt(target)
      orbit.current.update()
    }
    act('prompt', '')
    prompt.current = ''
  }, [v.mode, base, v.serial, size, photo])
  useEffect(() => {
    act(
      'distance',
      dots.length === 0
        ? ''
        : dots.length === 1
          ? 'Select the second point'
          : dots[0].distanceTo(dots[1]).toFixed(2) + ' m',
    )
  }, [dots])
  useEffect(() => {
    setDots([])
    act('distance', '')
  }, [v.measure, v.mode, v.floor, v.layout])
  useEffect(() => {
    const cvs = gl.domElement,
      down = new Map<number, number[]>(),
      ray = new T.Raycaster()
    function press(e: PointerEvent) {
      down.set(e.pointerId, [e.clientX, e.clientY, e.clientX, e.clientY])
      cvs.setPointerCapture(e.pointerId)
    }
    function move(e: PointerEvent) {
      const p = down.get(e.pointerId)
      if (!p || !walk || motion.ride) return
      yaw.current -= (e.clientX - p[0]) * 0.004
      pitch.current = T.MathUtils.clamp(pitch.current - (e.clientY - p[1]) * 0.004, -1.48, 1.48)
      p[0] = e.clientX
      p[1] = e.clientY
    }
    function release(e: PointerEvent) {
      const p = down.get(e.pointerId)
      down.delete(e.pointerId)
      if (!p || Math.hypot(p[2] - e.clientX, p[3] - e.clientY) > 5 || motion.ride) return
      if (!v.measure && !city) {
        if (walk) active.current()
        return
      }
      const r = cvs.getBoundingClientRect()
      ray.setFromCamera(
        new T.Vector2(((e.clientX - r.x) / r.width) * 2 - 1, 1 - (2 * (e.clientY - r.y)) / r.height),
        camera,
      )
      if (city && !v.measure) {
        const hit = pickBuilding(ray.ray)
        if (hit?.floor) patch({ floor: hit.floor, panel: true })
        else if (hit) act('building', hit.id)
        return
      }
      const hit = ray
        .intersectObjects(scene.children, true)
        .find(
          (h) =>
            h.object.visible &&
            h.object instanceof T.Mesh &&
            !h.object.userData.measure &&
            h.distance < 750,
        )
      if (hit) setDots((old) => (old.length === 1 ? [old[0], hit.point] : [hit.point]))
    }
    function key(e: KeyboardEvent) {
      if (e.type === 'keyup') {
        keys.current.delete(e.code)
        return
      }
      if (document.querySelector('dialog[open]') || e.target instanceof HTMLInputElement) return
      if (e.type === 'keydown') {
        keys.current.add(e.code)
        if (e.code === 'KeyE' && !e.repeat && walk) active.current()
        if (e.code === 'Escape') patch({ measure: false })
      }
    }
    function clear() {
      keys.current.clear()
      down.clear()
    }
    function command(e: Event) {
      const d = (e as CustomEvent).detail
      invalidate()
      if (d === 'reset') patch({ serial: Date.now() })
      else if (d === 'interact') active.current()
      else if (typeof d === 'number' && orbit.current) {
        goal.current = T.MathUtils.clamp(orbit.current.getDistance() * d, city ? 40 : 7, city ? 1120 : 230)
      } else if (Array.isArray(d)) touch.current = d
    }
    function wheel() {
      goal.current = 0
    }
    cvs.addEventListener('pointerdown', press)
    cvs.addEventListener('pointermove', move)
    cvs.addEventListener('pointerup', release)
    cvs.addEventListener('wheel', wheel)
    window.addEventListener('keydown', key)
    window.addEventListener('keyup', key)
    window.addEventListener('blur', clear)
    actions.addEventListener('camera', command)
    return () => {
      cvs.removeEventListener('pointerdown', press)
      cvs.removeEventListener('pointermove', move)
      cvs.removeEventListener('pointerup', release)
      cvs.removeEventListener('wheel', wheel)
      window.removeEventListener('keydown', key)
      window.removeEventListener('keyup', key)
      window.removeEventListener('blur', clear)
      actions.removeEventListener('camera', command)
    }
  }, [v.mode, v.measure, v.floor])
  useEffect(() => {
    if (!walk) return
    const list: Block[] = []
    scene.updateMatrixWorld(true)
    scene.traverse((o) => {
      if (o.userData.blocks && o.parent?.name !== 'traffic') {
        for (const [a, b, c, d] of o.userData.blocks) {
          const bounds = new T.Box3(new T.Vector3(a, 0, b), new T.Vector3(c, 0, d)).applyMatrix4(
            o.matrixWorld,
          )
          list.push([bounds.min.x, bounds.min.z, bounds.max.x, bounds.max.z])
        }
      }
    })
    blocks.current = list
  }, [walk, v.floor, v.layout, v.serial])
  useEffect(() => {
    const ride = (e: Event) => {
      const f = (e as CustomEvent).detail
      if (motion.lift < 0) return
      motion.ride = true
      const i = motion.lift
      camera.position.x = liftX(i)
      camera.position.z = i < 10 ? 3.68 : -3.68
      yaw.current = i < 10 ? pi : 0
      pitch.current = 0
      setTimeout(() => {
        motion.ride = false
        arriving = i
        pending = 'Elevators'
        patch({ floor: f, serial: Date.now(), panel: false })
        act('arrive', { f, i })
      }, 2500)
    }
    actions.addEventListener('ride', ride)
    return () => {
      actions.removeEventListener('ride', ride)
    }
  }, [])
  useFrame((_, dt) => {
    const delta = Math.min(dt, 0.25)
    function label(id: string, position: T.Vector3) {
      const el = document.getElementById(id)
      if (!el) return
      const point = position.project(camera)
      let x = (point.x + 1) * size.width * 0.5
      const y = (1 - point.y) * size.height * 0.5
      const floor = id === 'floor-tag'
      const right = size.width - (v.panel && size.width > 800 ? (size.width > 1120 ? 348 : 314) : 0)
      const hide =
        point.z > 1 || point.z < 0 || x < -8 || x > size.width + 8 || y < 65 || y > size.height - 35
      el.style.visibility = hide ? 'hidden' : 'visible'
      if (!hide) {
        x = T.MathUtils.clamp(x, 51, right - (floor ? 130 : 60))
        el.style.left = x + 'px'
        el.style.top = y + 'px'
      }
    }
    if (city && v.labels && !v.measure) {
      label('mett-tag', new T.Vector3(-9, mettTop, 60))
      label('shop-tag', new T.Vector3(shopPoint[1], 6, shopPoint[2]))
      label('bridge-tag', new T.Vector3(342, 72, -44))
      label(
        'floor-tag',
        new T.Vector3(
          v.floor < 5 ? -39 : -32.56,
          v.floor < 5 ? ((v.floor - 0.5) * 19) / 4 : 19 + ((v.floor - 4.5) * (hallTop - 19)) / 26,
          0,
        ),
      )
    }
    if (dots.length === 2) label('length-tag', dots[0].clone().lerp(dots[1], 0.5))
    if (!walk) {
      const o = orbit.current
      if (o && goal.current) {
        invalidate()
        const dist = o.getDistance(),
          next = T.MathUtils.damp(dist, goal.current, 15, delta)
        camera.position.sub(o.target).setLength(next).add(o.target)
        if (Math.abs(next - goal.current) < 0.06) goal.current = 0
      }
      return
    }
    const pos = camera.position
    camera.rotation.set(pitch.current, yaw.current, 0, 'YXZ')
    const f = v.floor
    let message = '',
      fn = () => {}
    const near = (x: number, z: number, r: number) => Math.hypot(pos.x - x, pos.z - z) < r
    if (f > 16 && Math.abs(pos.x) < 8 && pos.z > 5 && pos.z < 8.2) {
      message = 'Find a serving lift'
      fn = () => goTo('Elevators', f, patch)
    }
    if (f === 1) {
      motion.store = T.MathUtils.damp(motion.store, near(shopFront, shopZ, 4) ? 1 : 0, 6, delta)
      motion.entry = T.MathUtils.damp(motion.entry, near(0, 26, 5) ? 1 : 0, 6, delta)
      motion.gate = T.MathUtils.damp(motion.gate, access.current ? 1 : 0, 6, delta)
      if (
        !access.current &&
        Math.abs(pos.x) > 3.5 &&
        Math.abs(pos.x) < 7.89 &&
        Math.abs(pos.z - 13.24) < 3
      ) {
        message = 'Scan myPORT pass'
        fn = () => {
          access.current = true
          act('notice', 'Access granted')
        }
      }
    }
    if (f === 5 && near(0, 14, 3)) {
      message = 'View café menu'
      fn = () => act('cafe')
    }
    const sign = pos.z >= 0 ? 1 : -1
    const i = Math.round(pos.x / 2.66 + 4.5) + (sign < 0 ? 10 : 0)
    if (
      i >= 0 &&
      i < 20 &&
      serves(i, f) &&
      Math.abs(pos.x) < 13.3 &&
      Math.abs(Math.abs(pos.z) - 5) < 2.85
    ) {
      if (!motion.ride && (motion.lift === i || Math.abs(pos.z) >= 5.4)) motion.lift = i
      if (motion.lift === i && !motion.ride) {
        message = (Math.abs(pos.z) < 5 ? 'Choose floor' : 'Enter lift') + ' · ' + zone(i)
        fn = () => {
          if (Math.abs(pos.z) >= 5) {
            pos.x = liftX(i)
            pos.z = sign * 3.65
            yaw.current = sign > 0 ? pi : 0
            pitch.current = 0
          }
          act('lift', i)
        }
      }
    } else if (!motion.ride) motion.lift = -1
    motion.door = T.MathUtils.damp(motion.door, motion.lift !== -1 && !motion.ride ? 1 : 0, 7, delta)
    if (prompt.current !== message) {
      act('prompt', message)
      prompt.current = message
    }
    active.current = fn
    if (motion.ride || document.querySelector('dialog[open]')) return
    const k = (s: string) => Number(keys.current.has(s)),
      a = yaw.current
    const forward = k('KeyW') - k('KeyS') + k('ArrowUp') - k('ArrowDown') + touch.current[1],
      right = k('KeyD') - k('KeyA') + k('ArrowRight') - k('ArrowLeft') + touch.current[0]
    const speed =
      (delta * (k('ShiftLeft') || k('ShiftRight') ? 7.4 : 3.6)) / Math.max(1, Math.hypot(forward, right))
    const dx = (Math.cos(a) * right - Math.sin(a) * forward) * speed,
      dz = (-Math.sin(a) * right - Math.cos(a) * forward) * speed
    function valid(x: number, z: number) {
      if (f === 1) {
        if (Math.abs(z - 26) < 0.35 && Math.abs(x) > 1.9 && Math.abs(x) < 4.19) return false
        if (
          x < -104 ||
          x > 163 ||
          z < -55 ||
          (z < -30.95 && x > 35) ||
          z > 98 ||
          (Math.abs(x) < 8.1 && Math.abs(x) > 3.45 && Math.abs(z - 13.24) < 0.27 && motion.gate < 0.68) ||
          (Math.abs(z - 26) < 0.28 && Math.abs(x) < 2 && motion.entry < 0.56) ||
          (Math.abs(x - shopFront) < 0.23 && Math.abs(z - shopZ) < 1.8 && motion.store < 0.5)
        )
          return false
      } else if (Math.abs(x) > (f <= 5 ? 31.7 : 24.68) || Math.abs(z) > (f <= 5 ? 25.65 : 19.7))
        return false
      if (
        Math.abs(x) < 13.3 &&
        Math.abs(Math.abs(z) - 5) < 0.24 &&
        (motion.door < 0.65 || Math.abs(x - liftX(motion.lift)) > 0.71)
      )
        return false
      return !blocks.current.some(
        (b) => x > b[0] - 0.206 && z > b[1] - 0.206 && x < b[2] + 0.206 && z < b[3] + 0.206,
      )
    }
    if (dx || dz) {
      const n = Math.ceil(speed / 0.12)
      for (let j = 0; j < n; j++) {
        if (valid(pos.x + dx / n, pos.z)) pos.x += dx / n
        if (valid(pos.x, pos.z + dz / n)) pos.z += dz / n
      }
    }
  })
  return (
    <>
      {!walk && (
        <OrbitControls
          ref={orbit}
          enableDamping
          enablePan
          minDistance={city ? 38 : 6}
          maxDistance={city ? 1120 : 250}
          maxPolarAngle={city ? 1.76 : 1.54}
          makeDefault
        />
      )}
      {dots.map((p, i) => (
        <mesh key={i} position={p} userData={{ measure: true }}>
          <sphereGeometry args={[city ? 0.68 : walk ? 0.042 : 0.16]} />
          <meshBasicMaterial color="#ffb832" depthTest={false} />
        </mesh>
      ))}
      {dots.length === 2 && <Line points={dots} color="#ffc754" depthTest={false} lineWidth={3} />}
    </>
  )
}
