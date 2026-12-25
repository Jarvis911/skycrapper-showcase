import * as T from 'three'
import cityUrl from './city.webp'
import glassUrl from './glass.webp'
import officeUrl from './office.webp'
import boardUrl from './board.webp'
import { makeOffice } from './office'
import { exteriorVertex, plaza, glass, skyline } from './materials'
import { height } from '../model'
const { PI, cos, sin, exp } = Math
const clamp = T.MathUtils.clamp
const V = T.Vector3
const ease = (x: number) => x * x * (3 - 2 * x)
const short = (angle: number) => Math.atan2(sin(angle), cos(angle))
const texture = new T.TextureLoader()
type Panel = {
  wall: T.Mesh<T.PlaneGeometry, T.ShaderMaterial>
  col: number
  row: number
  floor: number
  board: boolean
  point: T.Vector3
}
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches

export async function startTour(
  canvas: HTMLCanvasElement,
  setRoom: (name: string, floor: number) => void,
) {
  const el = (id: string) => document.getElementById(id)!
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false })
  const [city, windows, lounge, boardroom] = await Promise.all(
    [cityUrl, glassUrl, officeUrl, boardUrl].map((url) => texture.loadAsync(url)),
  )
  city.wrapS = windows.wrapS = T.RepeatWrapping
  windows.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy())
  const portal = new T.WebGLRenderTarget(1, 1)
  const pixels = new T.Vector2()
  const common = {
    portal: { value: portal.texture },
    pixels: { value: pixels },
    bearing: { value: 0 },
    city: { value: city },
    windows: { value: windows },
    room: { value: lounge },
    arrival: { value: 0 },
  }
  const outdoor = new T.Scene(),
    indoor = new T.Scene()
  const camera = new T.PerspectiveCamera(46, 1, 0.035, 1800)
  const sky = new T.Mesh(
    new T.SphereGeometry(800, 48, 28),
    new T.ShaderMaterial({
      uniforms: common,
      vertexShader: exteriorVertex,
      fragmentShader: skyline,
      side: T.BackSide,
      depthWrite: false,
    }),
  )
  outdoor.add(sky)
  const lawn = new T.Mesh(
    new T.PlaneGeometry(156, 156),
    new T.ShaderMaterial({
      uniforms: common,
      vertexShader: exteriorVertex,
      fragmentShader: plaza,
      transparent: true,
    }),
  )
  lawn.rotation.x = -PI / 2
  outdoor.add(lawn)
  const walls: Panel['wall'][] = []
  function box(w: number, y: number, d: number, h: number, color: string, x = 0, z = 0) {
    const item = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color }))
    item.position.set(x, y, z)
    outdoor.add(item)
  }
  const base = height(6),
    roof = height(29) + 4.2
  for (const podium of [false, true]) {
    const width = podium ? 68 : 55,
      depth = podium ? 46 : 35
    const y0 = podium ? 0 : base,
      rows = podium ? 5 : 24,
      h = podium ? base : roof - base
    for (let i = 0; i < 4; i++) {
      const angle = (i * PI) / 2,
        w = i % 2 ? depth : width,
        n = Math.round(w / 1.45)
      const uniforms = {
        ...common,
        wall: { value: new V(n, rows, angle) },
        focus: { value: new T.Vector2(-1, -1) },
      }
      const wall = new T.Mesh(
        new T.PlaneGeometry(w, h),
        new T.ShaderMaterial({
          uniforms,
          vertexShader: exteriorVertex,
          fragmentShader: glass,
        }),
      )
      wall.rotation.y = angle
      wall.position.set((sin(angle) * width) / 2, y0 + h / 2, (cos(angle) * depth) / 2)
      walls.push(wall)
      outdoor.add(wall)
    }
    box(width + 0.4, y0 + h + 0.04, depth + 0.4, 0.23, '#dec19b')
    box(width + 0.22, y0 + h + 0.44, depth + 0.22, 0.65, '#162336')
    box(width - 0.3, y0 + h + 0.79, depth - 0.3, 0.1, '#28323c')
    for (const sign of [-1, 1]) {
      box(width, y0 + h + 0.95, 0.11, 0.16, '#ffcb84', 0, sign * (depth / 2 - 0.3))
      box(0.12, y0 + h + 0.95, depth, 0.16, '#ffcb84', sign * (width / 2 - 0.3))
      if (podium)
        for (let n = 0; n < 17; n++) {
          box(2.6, base + 1.16, 1.2, 0.78, '#14231e', n * 3.9 - 31, sign * 21.5)
          box(2, base + 1.68, 1.1, 0.48, '#233126', n * 3.9 - 31, sign * 21.5)
        }
    }
  }
  box(39, roof + 1.8, 21, 2, '#273345')
  box(38, roof + 2.85, 20, 0.12, '#69717a')
  for (const side of [-1, 1]) {
    for (let i = 0; i <= 38; i++) {
      const x = -27.5 + (i * 55) / 38
      box(0.095, (base + roof) / 2, 0.44, roof - base, '#2b394b', x, side * 17.65)
    }
    for (const edge of [-1, 1]) {
      box(0.24, (base + roof) / 2, 0.27, roof - base, '#f3d3a4', edge * 27.54, side * 17.56)
    }
    if (side === 1) for (let i = 0; i < 4; i++) box(68.3, 5 * i + 4.98, 46.3, 0.19, '#a89171')
  }
  const office = await makeOffice(indoor, city, lounge)
  const ray = new T.Raycaster()
  let width = 0,
    h = 0,
    range = 0
  let orbit = 0.52,
    az = orbit,
    pitch = 0.185,
    tilt = pitch,
    zoom = 1,
    distance = 1
  let yaw = 0,
    look = 0,
    elev = -0.08,
    vertical = elev,
    stride = 0
  let entered = false,
    travel = 0,
    active: Panel | undefined,
    hover: Panel | undefined
  let view = false,
    hovered = '',
    hintDirty = true,
    portalDirty = true
  const stick = new T.Vector2(),
    hint = el('objectHint'),
    pad = el('pad'),
    knob = el('knob')
  let then = performance.now(),
    dirty = true
  const move = new Set<string>()
  const tip = el('windowHint'),
    hud = el('tourUI')
  const pointer = new T.Vector2(-2, -2)
  const offset = new V()
  const controller = new AbortController(),
    opts = { signal: controller.signal }
  function resize() {
    width = canvas.clientWidth
    h = canvas.clientHeight
    camera.aspect = width / h
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2, 2100 / Math.max(width, h)))
    renderer.setSize(width, h, false)
    renderer.getDrawingBufferSize(pixels)
    portal.setSize(pixels.x, pixels.y)
    portalDirty = true
    range = Math.max(211, 119 / camera.aspect)
    dirty = true
  }
  resize()
  window.addEventListener('resize', resize, opts)
  function panel(px: number, py: number): Panel | undefined {
    ray.setFromCamera(new T.Vector2((px / width) * 2 - 1, 1 - (py / h) * 2), camera)
    const hit = ray.intersectObjects(walls, false)[0]
    if (!hit?.uv) return
    const wall = hit.object as Panel['wall']
    const { x: n, y: rows } = wall.material.uniforms.wall.value
    const col = Math.min(n - 1, Math.floor(hit.uv.x * n)),
      row = Math.min(rows - 1, Math.floor(hit.uv.y * rows))
    const floor = row + (rows === 5 ? 1 : 6)
    const { width: w, height: wallHeight } = wall.geometry.parameters
    const point = wall.localToWorld(
      new V(((col + 0.5) / n - 0.5) * w, ((row + 0.5) / rows - 0.5) * wallHeight, 0),
    )
    return { wall, col, row, floor, board: (Math.floor(col / 6) + floor) % 2 === 1, point }
  }
  function mark(p?: Panel) {
    walls.forEach((m) => m.material.uniforms.focus.value.set(-1, -1))
    if (p) {
      p.wall.material.uniforms.focus.value.set(p.col + 0.5, p.row + 0.5)
      common.room.value = p.board ? boardroom : lounge
    }
    dirty = true
  }
  function label(p: Panel) {
    return p.board ? 'Boardroom' : 'Lounge'
  }
  function highlight() {
    const hit = pointer.x < 0 ? undefined : panel(pointer.x, pointer.y)
    if (hit?.wall !== hover?.wall || hit?.row !== hover?.row || hit?.col !== hover?.col) mark(hit)
    hover = hit
    tip.hidden = !hit
    canvas.style.cursor = hit ? 'pointer' : 'grab'
    if (hit) {
      tip.textContent = 'Floor ' + hit.floor + '   ·   ' + label(hit)
      tip.style.left = clamp(pointer.x + 16, 8, width - tip.offsetWidth - 8) + 'px'
      tip.style.top = Math.max(8, pointer.y - 42) + 'px'
    }
  }
  let area = ''
  function enter(p: Panel) {
    active = p
    entered = true
    mark(p)
    tip.hidden = true
    canvas.style.cursor = 'grab'
    hud.dataset.mode = 'flying'
    portalDirty = true
    office.place(p.board, p.floor, p.wall.rotation.y)
    area = label(p)
    setRoom(area, p.floor)
    yaw = look = 0
    elev = vertical = -0.119
    offset.copy(office.eye)
    view = false
    hintDirty = true
    stride = 0
  }
  function leave() {
    if (!active) return
    entered = false
    dirty = true
    move.clear()
    travel = Math.min(0.97, travel)
    office.place(active.board, active.floor, active.wall.rotation.y)
    stick.set(0, 0)
    hint.hidden = true
    hud.dataset.mode = 'flying'
    pointer.x = -1
  }
  function face(angle: number, v: number) {
    look = yaw + short(angle - yaw)
    vertical = v
    dirty = true
  }
  function act(id: string) {
    if (!id || !active || travel !== 1) return
    office.toggle(id)
    if (office.seat() === id) face(office.sitAngle(), -0.128)
    dirty = hintDirty = true
  }
  function pick(x: number, y: number) {
    return office.pick(camera, (2 * x) / width - 1, 1 - (2 * y) / h)
  }
  const touch = matchMedia('(pointer: coarse), (max-width: 710px)')
  const useObject = el('useObject')
  useObject.onclick = () => act(pick(width / 2, h / 2))
  function showObject() {
    const x = touch.matches || pointer.x < 0 ? width * 0.5 : pointer.x,
      y = touch.matches || pointer.x < 0 ? h * 0.5 : pointer.y
    hovered = pick(x, y)
    useObject.hidden = !hovered
    useObject.textContent = office.describe(hovered)
    hint.hidden = !hovered
    canvas.style.cursor = hovered ? 'pointer' : 'grab'
    if (hovered) {
      hint.textContent = office.describe(hovered)
      hint.style.left = clamp(x, 92, width - 92) + 'px'
      hint.style.top = clamp(y - 34, 72, h - 78) + 'px'
    }
    hintDirty = false
  }
  el('outside').onclick = leave
  el('stand').onclick = () => {
    office.stand()
    dirty = hintDirty = true
  }
  el('cityView').onclick = () => {
    if (!active) return
    office.stand()
    const id = office.viewKey()
    view = !view || !office.states.has(id)
    if (view) office.states.add(id)
    face(view ? PI : 0, view ? -0.2 : -0.119)
  }
  function steer(e: PointerEvent) {
    const r = pad.getBoundingClientRect()
    stick
      .set(e.clientX - r.left - r.width * 0.5, e.clientY - r.top - r.height * 0.5)
      .multiplyScalar(1 / 34)
      .clampLength(0, 1)
    knob.style.transform = 'translate(' + stick.x * 30 + 'px,' + stick.y * 30 + 'px)'
    dirty = true
  }
  pad.onpointerdown = (e) => {
    pad.setPointerCapture(e.pointerId)
    steer(e)
  }
  pad.onpointermove = (e) => {
    if (pad.hasPointerCapture(e.pointerId)) steer(e)
  }
  pad.onlostpointercapture = () => {
    stick.set(0, 0)
    knob.style.transform = ''
    dirty = true
  }
  el('enterTour').onclick = () => {
    const p = panel(width / 2, h / 2)
    if (p) enter(p)
  }
  const held = new Map<number, T.Vector2>()
  let drag = false,
    span = 0
  const pinch = () => {
    const [a, b] = [...held.values()]
    return a.distanceTo(b)
  }
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId)
    held.set(e.pointerId, new T.Vector2(e.clientX, e.clientY))
    drag = held.size > 1
    if (drag) span = pinch()
  }
  canvas.onpointermove = (e) => {
    const prev = held.get(e.pointerId)
    pointer.set(e.clientX, e.clientY)
    if (!prev) {
      if (!active) highlight()
      else if (travel === 1) {
        hintDirty = dirty = true
      }
      return
    }
    if (held.size > 1) {
      prev.copy(pointer)
      const next = pinch()
      if (!active) zoom = clamp((zoom * span) / Math.max(1, next), 0.315, 1.43)
      span = next
      dirty = true
      return
    }
    if (!drag && pointer.distanceTo(prev) < 4) return
    hint.hidden = useObject.hidden = true
    drag = true
    dirty = true
    tip.hidden = true
    const dx = pointer.x - prev.x,
      dy = pointer.y - prev.y
    if (!active) {
      mark()
      hover = undefined
      az -= (dx * 4) / width
      tilt = clamp(tilt + (dy * 1.16) / h, -0.14, 0.77)
    } else if (travel === 1) {
      look -= (dx * 2.15) / width
      vertical = clamp(vertical + (dy * 1.38) / h, -1.02, 0.95)
    }
    prev.copy(pointer)
  }
  canvas.onpointerleave = () => {
    pointer.x = -1
    if (!active) highlight()
    else if (travel === 1) {
      hintDirty = dirty = true
    }
  }
  canvas.onpointerup = (e) => {
    held.delete(e.pointerId)
    if (!drag && travel === 1) act(pick(e.clientX, e.clientY))
    if (!drag && !active) {
      const hit = panel(e.clientX, e.clientY)
      if (hit) enter(hit)
    }
    if (!held.size) {
      drag = false
      hintDirty = dirty = true
    }
  }
  canvas.onpointercancel = (e) => {
    held.delete(e.pointerId)
    drag = false
  }
  canvas.onwheel = (e) => {
    e.preventDefault()
    if (!active) zoom = clamp(zoom * exp(e.deltaY * 0.00092), 0.315, 1.43)
    else if (travel === 1) {
      office.walk(-sin(yaw) * clamp(e.deltaY * 0.003, -1, 1), cos(yaw) * clamp(e.deltaY * 0.003, -1, 1))
    }
    dirty = true
  }
  window.addEventListener(
    'keydown',
    (e) => {
      if (
        (e.target instanceof HTMLButtonElement || e.target instanceof HTMLAnchorElement) &&
        e.key === 'Enter'
      )
        return
      if (e.key === 'Escape' || e.key.toLowerCase() === 'q') leave()
      if (!active && e.key === 'Enter') el('enterTour').click()
      if (active && !e.repeat && travel === 1 && e.key.toLowerCase() === 'c') act(office.viewKey())
      if (travel === 1 && !e.repeat && e.key.toLowerCase() === 'e')
        act(hovered || pick(width / 2, h / 2))
      move.add(e.key.toLowerCase())
      dirty = true
    },
    opts,
  )
  window.addEventListener('keyup', (e) => move.delete(e.key.toLowerCase()), opts)
  window.addEventListener('blur', () => move.clear(), opts)
  const cameraStart = new V(),
    target = new V(),
    normal = new V()
  function exterior() {
    const r = range * distance
    cameraStart.set(
      r * cos(pitch) * sin(orbit),
      Math.max(11, 64 + r * sin(pitch)),
      r * cos(pitch) * cos(orbit),
    )
    target.set(0, 64, 0)
    common.bearing.value = orbit
    camera.fov = 43
    if (active) {
      if (portalDirty && travel > 0.32) {
        portalDirty = false
        camera.position.copy(office.eye)
        camera.rotation.set(-0.119, 0, 0, 'YXZ')
        camera.fov = camera.aspect < 1 ? 85 : 70
        camera.updateProjectionMatrix()
        renderer.setRenderTarget(portal)
        renderer.render(indoor, camera)
        renderer.setRenderTarget(null)
        camera.fov = 43
      }
      const t = ease(travel),
        p = active.point
      const a = active.wall.rotation.y
      normal.set(sin(a), 0, cos(a))
      // Approach the surface exponentially to maintain apparent speed across scales.
      const gap = Math.max(0.01, cameraStart.clone().sub(p).dot(normal))
      const standoff = gap * Math.pow(0.26 / gap, t)
      const lateral = cameraStart.sub(p).addScaledVector(normal, -gap)
      lateral.multiplyScalar((Math.pow(1 - t, 3) * standoff) / gap)
      cameraStart.add(p).addScaledVector(normal, standoff)
      target.lerp(p, 1 - Math.pow(1 - t, 6))
      camera.fov += t * 18
      common.arrival.value = t
    }
    camera.position.copy(cameraStart)
    camera.lookAt(target)
    sky.position.copy(camera.position)
  }
  const position = new V()
  function inside(dt: number, k: number, forward: number, right: number) {
    yaw += (look - yaw) * k
    elev += (vertical - elev) * k
    forward -= stick.y
    right += stick.x
    const amount = Math.hypot(right, forward)
    const pace = (dt * (move.has('shift') ? 3.3 : 1.66)) / Math.max(1, amount)
    if (amount) {
      office.stand()
      const x = office.eye.x,
        z = office.eye.z
      office.walk(
        pace * (right * cos(yaw) + forward * sin(yaw)),
        pace * (right * sin(yaw) - forward * cos(yaw)),
      )
      if (!reduced) stride += Math.hypot(x - office.eye.x, z - office.eye.z) * 8.55
    }
    const { x, z } = office.eye
    const next = z < -3.46 ? (x < 0 ? 'Study' : 'Coffee bar') : x > 4 ? 'Boardroom' : 'Lounge'
    if (next !== area) {
      area = next
      setRoom(area, active!.floor)
    }
    office.target(position)
    if (amount) position.y += 0.017 * sin(stride)
    offset.lerp(position, reduced ? 1 : k * 0.73)
    camera.position.copy(offset)
    camera.rotation.set(elev, -yaw, 0, 'YXZ')
    camera.fov = camera.aspect < 1 ? 85 : 70
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    const animating = office.tick(dt, reduced)
    dirty =
      animating ||
      amount > 0 ||
      Math.abs(look - yaw) + Math.abs(vertical - elev) + offset.distanceTo(position) > 0.0001
    el('stand').hidden = !office.seat()
    el('cityView').textContent = view ? 'Room view' : 'Window view'
    if (!drag && (hintDirty || !dirty || !!move.size || touch.matches)) showObject()
  }
  function frame(now: number) {
    const dt = clamp((now - then) / 1000, 0, 0.065)
    then = now
    if (!dirty && !move.size) return
    const k = reduced ? 1 : 1 - exp(-11 * dt)
    const axis = (a: string, b: string) => Number(move.has(a)) - Number(move.has(b))
    const right = axis('d', 'a'),
      fwd = axis('w', 's'),
      turn = axis('arrowright', 'arrowleft'),
      up = axis('arrowup', 'arrowdown')
    if (!active) {
      az += dt * (turn + right)
      zoom = clamp(zoom - dt * (up + fwd) * 0.55, 0.315, 1.43)
      orbit += (az - orbit) * k
      pitch += (tilt - pitch) * k
      distance += (zoom - distance) * k
    }
    if (active) {
      travel = reduced ? Number(entered) : clamp(travel + dt * (entered ? 0.39 : -0.76), 0, 1)
      if (travel === 0 && !entered) {
        common.arrival.value = 0
        active = hover = undefined
        mark()
        hud.dataset.mode = 'tower'
      }
    }
    if (travel === 1) {
      hud.dataset.mode = 'room'
      look += turn * dt * 1.45
      vertical = clamp(vertical + up * dt, -1.02, 0.95)
      inside(dt, k, fwd, right)
      renderer.render(indoor, camera)
    } else {
      exterior()
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
      if (!active && !drag) highlight()
      renderer.render(outdoor, camera)
      dirty =
        !!active || Math.abs(az - orbit) + Math.abs(tilt - pitch) + Math.abs(distance - zoom) > 0.00003
    }
    document.getElementById('arrival')?.remove()
  }
  renderer.setAnimationLoop(frame)
  return () => {
    controller.abort()
    renderer.setAnimationLoop(null)
    for (const scene of [outdoor, indoor])
      scene.traverse((m) => {
        if (m instanceof T.Mesh) {
          m.geometry.dispose()
          m.material.dispose()
        }
      })
    office.dispose()
    for (const t of [city, windows, lounge, boardroom]) t.dispose()
    portal.dispose()
    renderer.dispose()
  }
}
