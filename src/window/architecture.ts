import * as T from 'three'

// Metres. Looking in from the river, X runs from the lounge to the boardroom.
// Use the same deterministic, indexed geometry at bake time and at runtime.
type Point = [number, number, number]
export type Obstacle = [number, number, number, number, string?]
export type Fixture = { label: string; position: Point; seat?: number }
const { PI, sin, cos } = Math
const V = T.Vector3
export function buildOffice() {
  const solids: Obstacle[] = []
  const fixtures = new Map<string, Fixture>()
  const groups = new Map<
    string,
    {
      pos: number[]
      norm: number[]
      uv: number[]
      tint: number[]
      index: number[]
    }
  >()
  let key = 'structure',
    matrix = new T.Matrix4(),
    seed = 2451
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  function at(x: number, y: number, z: number, angle: number, fn: () => void) {
    const old = matrix
    matrix = matrix.clone().multiply(new T.Matrix4().makeRotationY(angle).setPosition(x, y, z))
    fn()
    matrix = old
  }
  function part(id: string, fn: () => void) {
    const old = key
    key = id
    fn()
    key = old
  }
  function control(
    id: string,
    label: string,
    x: number,
    y: number,
    z: number,
    fn: () => void,
    seat?: number,
  ) {
    const p = new V(x, y, z).applyMatrix4(matrix)
    fixtures.set(id, { label, position: p.toArray(), seat })
    part(id, fn)
  }
  function block(x: number, z: number, w: number, d: number, id?: string) {
    const a = new V(x - w / 2, 0, z - d / 2).applyMatrix4(matrix)
    const b = new V(x + w / 2, 0, z + d / 2).applyMatrix4(matrix)
    solids.push([Math.min(a.x, b.x), Math.min(a.z, b.z), Math.max(a.x, b.x), Math.max(a.z, b.z), id])
  }
  // Surface indices are shared with the material shader.
  const wood = 1,
    cloth = 2,
    stone = 3,
    bronze = 4,
    bulb = 5,
    floor = 6,
    screen = 7,
    shade = 8,
    drape = 9,
    art = 10,
    leaf = 11
  const oak = 0x925f40,
    walnut = 0x72452f,
    brass = 0xc19055,
    dark = 0x26201e,
    ivory = 0xeee0c8,
    ink = 0x171514,
    cream = 0xe5d7c0
  function add(g: T.BufferGeometry, c: number, m: number) {
    let batch = key
    if (key === 'structure') {
      // Keep furniture in spatial batches so the frustum can cull adjacent rooms.
      g.computeBoundingSphere()
      const center = g.boundingSphere!.center.applyMatrix4(matrix)
      batch += ':' + Math.floor(center.x / 2) + ':' + Math.floor(center.z / 2)
    }
    if (!groups.has(batch)) groups.set(batch, { pos: [], norm: [], uv: [], tint: [], index: [] })
    const data = groups.get(batch)!,
      n = data.pos.length / 3
    const a = g.attributes.position,
      b = g.attributes.normal
    const p = new V(),
      normal = new V()
    for (let i = 0; i < a.count; i++) {
      p.fromBufferAttribute(a, i).applyMatrix4(matrix)
      normal.fromBufferAttribute(b, i).transformDirection(matrix)
      data.uv.push(g.attributes.uv.getX(i), g.attributes.uv.getY(i))
      data.pos.push(p.x, p.y, p.z)
      data.norm.push(normal.x, normal.y, normal.z)
      data.tint.push((c >> 16) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255, m)
    }
    if (g.index) for (const i of g.index.array) data.index.push(i + n)
    else for (let i = 0; i < a.count; i++) data.index.push(i + n)
    g.dispose()
  }
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
    m = 0,
    r = 0,
    rx = 0,
    rz = 0,
    grid = 0.16,
  ) {
    const size = [w, h, d],
      seg = size.map((v) => Math.max(1, Math.ceil(v / grid)))
    r = Math.min(r, w * 0.485, h * 0.485, d * 0.485)
    const edge = r > 0 ? (r > 0.045 ? 4 : 2) : 0
    const g = new T.BoxGeometry(w, h, d, seg[0] + edge * 2, seg[1] + edge * 2, seg[2] + edge * 2)
    if (edge) {
      const pos = g.attributes.position,
        n = g.attributes.normal
      const p = new V(),
        q = new V()
      for (let i = 0; i < pos.count; i++) {
        p.fromBufferAttribute(pos, i)
        for (let j = 0; j < 3; j++) {
          const v = size[j],
            steps = seg[j] + 2 * edge,
            t = Math.round((p.getComponent(j) / v + 0.5) * steps)
          const a = Math.min(t, steps - t)
          const core = v * 0.5 - r
          const s =
            (a <= edge ? v * 0.5 - (a * r) / edge : core * (1 - (2 * (a - edge)) / seg[j])) *
            (t < steps * 0.5 ? -1 : 1)
          p.setComponent(j, s)
          q.setComponent(j, T.MathUtils.clamp(s, -core, core))
        }
        p.sub(q).normalize()
        n.setXYZ(i, p.x, p.y, p.z)
        q.addScaledVector(p, r)
        pos.setXYZ(i, q.x, q.y, q.z)
      }
    }
    if (rx) g.rotateX(rx)
    if (rz) g.rotateZ(rz)
    add(g.translate(x, y, z), c, m)
  }
  function plane(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    rx: number,
    ry: number,
    c: number,
    m: number,
    grid = 0.085,
  ) {
    add(
      new T.PlaneGeometry(w, h, Math.ceil(w / grid), Math.ceil(h / grid))
        .rotateX(rx)
        .rotateY(ry)
        .translate(x, y, z),
      c,
      m,
    )
  }
  function cyl(x: number, y: number, z: number, r: number, h: number, c: number, m = 0, top = r, n = 24) {
    add(new T.CylinderGeometry(top, r, h, n, Math.max(1, Math.ceil(h / 0.14))).translate(x, y, z), c, m)
  }
  function ball(x: number, y: number, z: number, w: number, h: number, d: number, c: number, m = 0, rz = 0) {
    add(new T.SphereGeometry(1, 18, 12).scale(w, h, d).rotateZ(rz).translate(x, y, z), c, m)
  }
  function rod(a: Point, b: Point, r: number, c: number, m = 0, top = r, n = 10) {
    const p = new V(...a),
      q = new V(...b),
      v = q.clone().sub(p),
      mid = p.lerp(q, 0.5)
    const g = new T.CylinderGeometry(top, r, v.length(), n)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new V(0, 1, 0), v.normalize()))
    add(g.translate(mid.x, mid.y, mid.z), c, m)
  }
  function ring(x: number, y: number, z: number, r: number, s: number, c: number, m: number) {
    add(new T.TorusGeometry(r, s, 8, 48).rotateX(PI / 2).translate(x, y, z), c, m)
  }
  function vase(x: number, y: number, z: number, r: number, c: number, m = 0) {
    const shape = [
      [0, 0],
      [0.64, 0],
      [0.76, 0.06],
      [0.94, 0.46],
      [1, 0.88],
      [0.95, 1.18],
      [0.72, 1.52],
      [0.38, 1.84],
      [0.32, 2.1],
      [0.35, 2.19],
      [0.25, 2.19],
      [0.24, 1.91],
      [0, 1.6],
    ]
    add(
      new T.LatheGeometry(
        shape.map(([u, v]) => new T.Vector2(u * r, v * r)),
        24,
      ).translate(x, y, z),
      c,
      m,
    )
  }
  function plant(x: number, y: number, z: number, scale: number, count = 24) {
    const s = scale
    cyl(x, y + 0.19 * s, z, 0.178 * s, 0.38 * s, 0x49413a, 3, 0.226 * s)
    cyl(x, y + 0.38 * s, z, 0.21 * s, 0.009, ink)
    ring(x, y + 0.38 * s, z, 0.221 * s, 0.009 * s, brass, bronze)
    for (let i = 0; i < count; i++) {
      const a = i * 2.4,
        b = 0.6 + rand() * 0.65,
        t = (0.17 + rand() * 0.33) * s
      const point: Point = [x + sin(a) * t * 0.55, y + s * (b - 0.14), z + cos(a) * t * 0.55]
      rod([x, y + 0.36 * s, z], point, 0.005 * s, 0x3a4729, 0, 0.003 * s, 5)
      at(...point, a, () => {
        const g = new T.PlaneGeometry(1, 1, 8, 14)
        const pos = g.attributes.position
        const w = (0.07 + 0.068 * rand()) * s,
          L = t * 0.95
        for (let j = 0; j < pos.count; j++) {
          const u = pos.getX(j) * 2,
            v = pos.getY(j) + 0.5
          pos.setXYZ(
            j,
            u * w * Math.pow(sin(PI * v), 0.68),
            L *
              (v * (1.7 - b) -
                0.96 * v * v +
                sin(PI * v) * (0.105 * Math.abs(u) + 0.054 * u * sin(9 * v + a))),
            L * v,
          )
        }
        g.computeVertexNormals()
        add(g, [0x486134, 0x354c28, 0x698149, 0x404f32][i % 4], leaf)
      })
    }
  }
  function books(x: number, y: number, z: number, count: number) {
    for (let i = 0; i < count; i++) {
      const width = 0.022 + rand() * 0.032,
        h = 0.19 + rand() * 0.1
      const c = [0x603732, 0xdeb987, 0x282522, 0xa48161, 0x314344, 0x845337, 0xc8bdb0][Math.floor(rand() * 7)]
      box(x + width / 2, y + h / 2, z, width, h, 0.172, c)
      for (const v of [0.18, 0.78])
        box(x + width / 2, y + h * v, z + 0.087, width * 0.84, 0.004, 0.003, brass, bronze)
      x += width + 0.003
    }
  }
  function stack(x: number, y: number, z: number) {
    for (let j = 0; j < 3; j++)
      at(x, y + j * 0.041, z, (rand() - 0.5) * 0.36, () => {
        box(0, 0.02, 0, 0.298, 0.038, 0.204, 0xd6c9af)
        box(0, 0.038, 0, 0.31, 0.006, 0.213, [ink, 0x865440, cream][j])
        box(0, 0.02, 0.104, 0.31, 0.039, 0.007, [ink, 0x865440, cream][j])
      })
  }
  // Continuous herringbone floor and ceiling rafts
  plane(4, 0, -1.75, 16, 10.5, -PI / 2, 0, 0xb68d71, floor, 0.063)
  plane(4, 3.24, -1.75, 16, 10.5, PI / 2, 0, ivory, 0, 0.11)
  for (const x of [0, 8]) {
    for (const z of [-3.2, 3.2]) {
      box(x, 3.08, z, 8, 0.26, 0.6, ivory)
      box(x, 3.213, z > 0 ? 2.85 : -2.85, 7, 0.034, 0.07, 0xffdd9d, bulb)
    }
    for (const dx of [-3.7, 3.7]) {
      box(x + dx, 3.08, 0, 0.6, 0.26, 5.8, ivory)
      box(x + dx * 0.77, 3.213, 0, 0.07, 0.034, 5.71, 0xffdd9d, bulb)
    }
    for (const dx of [-2.53, 2.53])
      for (const z of [-2.34, 0, 2.34]) {
        cyl(x + dx, 3.23, z, 0.092, 0.017, dark)
        cyl(x + dx, 3.216, z, 0.055, 0.014, 0xffedc8, bulb)
      }
    for (let i = 0; i < 8; i++) {
      box(x - 3.5 + i, 1.5, 3.47, 0.048, 3, 0.115, ink, bronze)
      box(x - 3.5 + i + 0.024, 1.5, 3.42, 0.008, 3, 0.015, 0x79695a, bronze)
    }
    box(x, 0.045, 3.45, 8, 0.09, 0.14, ink, bronze)
    for (const sign of [-1, 1]) {
      const id = x ? 'blinds' : 'curtains'
      const name = id + sign
      const make = () => {
        const g = new T.PlaneGeometry(4, 2.92, 320, 28)
        const p = g.attributes.position
        for (let i = 0; i < p.count; i++) {
          const t = (p.getX(i) + 2) / 4,
            v = p.getY(i) / 2.92 + 0.5,
            a = t * PI * 62 + 0.25 * sin(t * 31 + v * 4)
          p.setXYZ(
            i,
            x + sign * t * 3.999,
            0.028 + v * 2.92 + 0.013 * sin(a),
            3.204 + 0.063 * cos(a) + 0.012 * cos(2 * a) + 0.015 * (1 - v) * sin(67 * t),
          )
        }
        g.computeVertexNormals()
        if (sign < 0)
          for (let i = 0; i < p.count; i++)
            g.attributes.normal.setXYZ(
              i,
              -g.attributes.normal.getX(i),
              -g.attributes.normal.getY(i),
              -g.attributes.normal.getZ(i),
            )
        add(g, 0xc5b7a9, drape)
      }
      part(name, make)
      fixtures.set(name, {
        label: 'Open curtains',
        position: [x + sign * 0.32, 1.52, 3.15],
      })
    }
  }
  plane(-4, 1.62, -1.75, 10.5, 3.24, 0, PI / 2, cream, 0)
  plane(12, 1.62, -1.75, 10.5, 3.24, 0, -PI / 2, oak, wood)
  plane(4, 1.62, -7, 16, 3.24, 0, 0, cream, 0)
  // Back walls leave two open passages to the shared amenities.
  for (const [x, w] of [
    [-0.65, 6.7],
    [7.35, 6.7],
    [11.93, 0.14],
  ]) {
    box(x, 1.62, -3.46, w, 3.24, 0.14, walnut, wood)
    block(x, -3.46, w, 0.14)
  }
  for (const x of [3.35, 11.35]) box(x, 2.97, -3.46, 1.3, 0.54, 0.16, walnut, wood)
  for (const z of [-3.44, -2.38, -1.32, -0.26, 0.8, 2.66, 3.42]) box(4, 1.5, z, 0.081, 3, 0.052, dark, bronze)
  for (const y of [0.036, 2.64, 2.947]) box(4, y, 0, 0.08, 0.07, 7, dark, bronze)
  block(4, -1.32, 0.085, 4.36)
  block(4, 3.08, 0.085, 0.89)
  function sliding() {
    for (const z of [0.84, 2.61]) box(4.06, 1.33, z, 0.045, 2.64, 0.045, ink, bronze)
    for (const y of [0.07, 2.6]) box(4.06, y, 1.725, 0.048, 0.045, 1.81, ink, bronze)
    for (const dx of [-0.09, 0.09]) {
      cyl(4.06 + dx, 1.27, 2.47, 0.018, 0.68, brass, bronze)
      for (const y of [1, 1.54]) box(4.06 + dx / 2, y, 2.47, 0.09, 0.02, 0.026, brass, bronze)
    }
  }
  control('door', 'Slide door', 4.06, 1.28, 2.47, sliding)
  block(4.06, 1.73, 0.1, 1.77, 'door')
  // Built-in lounge library, fluted side panels, task lighting
  box(-0.72, 1.49, -3.32, 6.46, 2.97, 0.13, 0x4e2e22, wood)
  box(-0.6, 1.57, -3.185, 1.84, 2.77, 0.18, 0x58463b, stone)
  for (let i = 0; i < 20; i++) box(-3.94 + i * 0.041, 1.5, -3.21, 0.025, 2.99, 0.1, oak, wood)
  for (const x of [-2.34, 1.16]) {
    for (const dx of [-0.815, 0, 0.815]) box(x + dx, 1.52, -3.098, 0.038, 2.86, 0.38, oak, wood)
    for (let i = 0; i < 6; i++) {
      const y = 0.6 + i * 0.449
      box(x, y, -3.09, 1.64, 0.038, 0.41, oak, wood)
      if (i) box(x, y - 0.024, -2.965, 1.57, 0.009, 0.021, 0xffca7f, bulb)
      if (i === 5) continue
      for (const sign of [-1, 1]) {
        const xx = x + sign * 0.404
        const mode = (i + (x > 0 ? 3 : 0) + (sign > 0 ? 1 : 0)) % 4
        if (mode === 0) stack(xx, y + 0.022, -3.06)
        if (mode === 1) books(xx - 0.35, y + 0.022, -3.096, 13)
        if (mode === 2) {
          vase(xx - 0.08, y + 0.022, -3.083, 0.154, i % 2 ? ink : ivory, stone)
          vase(xx + 0.16, y + 0.022, -3.052, 0.078, brass, bronze)
        }
        if (mode === 3) {
          books(xx - 0.34, y + 0.022, -3.06, 5)
          if (i === 1) ball(xx + 0.14, y + 0.126, -3.04, 0.104, 0.104, 0.104, brass, bronze)
          else if (i === 2) plant(xx + 0.14, y + 0.023, -3.078, 0.291, 17)
          else if (sign === 1) vase(xx + 0.134, y + 0.022, -3.09, 0.136, 0x345256, stone)
          else stack(xx + 0.103, y + 0.022, -3.1)
        }
      }
    }
  }
  for (let i = 0; i < 9; i++) box(-2.82 + i * 0.558, 0.31, -3.04, 0.547, 0.54, 0.475, walnut, wood)
  block(-0.61, -3.07, 5.5, 0.65)
  plant(2.36, 0, -2.65, 1.5, 34)
  block(2.36, -2.65, 0.58, 0.6)
  function artwork(x: number, y: number, z: number, w: number, h: number) {
    box(x, y, z, w + 0.05, h + 0.05, 0.055, brass, bronze)
    box(x, y, z + 0.03, w + 0.03, h + 0.03, 0.025, ink)
    plane(x, y, z + 0.045, w, h, 0, 0, ivory, art)
  }
  artwork(-0.6, 1.79, -3.05, 1.27, 1.59)
  // Upholstery and lounge furniture
  // Two stitched faces meet along a pinched welt. The centre has a softer
  // crown, with short tension folds where the fabric meets the corners.
  function pillow(side: number, small: boolean) {
    const w = small ? 0.207 : 0.282,
      h = small ? 0.191 : 0.282
    const fabric = small ? 0x706352 : side > 0 ? 0xa24c2d : 0x957552
    const tilt = side * (small ? 0.26 : -0.19)
    for (const sign of [-1, 1]) {
      const shape = new T.PlaneGeometry(2, 2, 38, 38)
      const v = shape.attributes.position
      for (let j = 0; j < v.count; j++) {
        const a = v.getX(j) * sign,
          b = v.getY(j)
        const fill = Math.pow(Math.max(0, (1 - a * a) * (1 - b * b)), 0.58)
        const pleats =
          0.016 * sin(25 * a + 5 * b + side) * Math.pow(Math.abs(b), 5) +
          0.015 * sin(21 * b + 6 * a) * Math.pow(Math.abs(a), 6)
        const crown = (small ? 0.094 : 0.126) * fill + pleats * Math.sqrt(fill)
        v.setXYZ(
          j,
          w * a * (0.91 + 0.09 * b * b),
          h * b * (0.914 + 0.086 * a * a) - 0.021 * (1 - a * a) * b * b,
          sign * crown,
        )
      }
      shape.computeVertexNormals()
      shape
        .rotateX(-0.26)
        .rotateZ(tilt)
        .translate(side * (small ? 0.746 : 1.075), small ? 0.782 : 0.866, small ? 0.171 : 0.016)
      add(shape, fabric, cloth)
    }
  }
  function chair(id: string, x: number, z: number, angle: number, office = false) {
    at(x, 0, z, angle, () => {
      const w = office ? 0.54 : 0.755,
        c = office ? 0x4b3027 : 0xe8d4b4
      control(
        id,
        'Take a seat',
        0,
        0.6,
        0,
        () => {
          for (const sign of [-1, 1]) {
            for (const end of [-1, 1])
              rod(
                [sign * w * 0.48, 0.018, end * 0.32],
                [sign * w * 0.44, 0.43, end * 0.24],
                0.018,
                walnut,
                wood,
                0.031,
              )
            box(sign * w * 0.49, 0.54, 0.218, 0.041, 0.29, 0.04, oak, wood, 0.009, -0.17)
            box(sign * w * 0.49, 0.677, -0.036, 0.058, 0.058, 0.65, oak, wood, 0.018, 0.03)
          }
          box(0, 0.358, 0, w, 0.085, 0.618, walnut, wood, 0.024)
          box(0, 0.465, 0, w * 0.937, 0.156, 0.65, c, cloth, 0.07)
          box(0, 0.485, 0, w * 0.952, 0.009, 0.658, c, cloth, 0.004)
          box(0, 0.711, -0.29, w * 0.949, 0.537, 0.146, c, cloth, 0.071, -0.166)
          box(0, 0.686, -0.385, w, 0.463, 0.05, walnut, wood, 0.023, -0.166)
          if (!office) box(0, 0.606, -0.13, w * 0.74, 0.18, 0.161, 0xaf8a63, cloth, 0.074, -0.18)
        },
        angle,
      )
    })
    block(x, z, office ? 0.61 : 0.83, office ? 0.75 : 0.89)
  }
  box(-0.11, 0.012, -0.12, 4.69, 0.024, 3.72, 0xad9179, cloth)
  box(-0.11, 0.026, -0.12, 4.5, 0.006, 3.54, 0xe2cdb4, cloth, 0, 0, 0, 0.04)
  for (let j = 0; j < 3; j++)
    for (const s of [-1, 1]) box(-0.11, 0.031, s * (1.58 - j * 0.034) - 0.12, 4.5, 0.002, 0.007, 0x8a6d57)
  chair('chair', -1.61, 0.727, 1.96)
  chair('armchair', -1.61, -0.95, 1.17)
  at(1.39, 0, -0.14, -PI / 2, () => {
    control(
      'sofa',
      'Sit on sofa',
      0,
      0.65,
      0,
      () => {
        box(0, 0.166, 0, 2.97, 0.256, 0.89, walnut, wood, 0.05)
        box(0, 0.304, 0, 3.1, 0.28, 1.043, cream, cloth, 0.105)
        box(0, 0.646, -0.426, 3.065, 0.64, 0.247, cream, cloth, 0.114, -0.08)
        for (let i = -1; i <= 1; i++) {
          box(i * 0.889, 0.491, 0.073, 0.887, 0.203, 0.857, ivory, cloth, 0.098)
          box(i * 0.889, 0.514, 0.074, 0.883, 0.008, 0.864, cream, cloth, 0.004)
          box(i * 0.887, 0.816, -0.227, 0.886, 0.667, 0.247, cream, cloth, 0.119, -0.214)
        }
        for (const sign of [-1, 1]) {
          box(sign * 1.458, 0.538, 0, 0.228, 0.67, 1.025, cream, cloth, 0.105)
          pillow(sign, false)
          pillow(sign, true)
        }
      },
      -PI / 2,
    )
  })
  block(1.39, -0.14, 1.12, 3.13)
  cyl(-0.137, 0.201, -0.051, 0.463, 0.37, 0x44352f, stone, 0.565, 64)
  cyl(-0.137, 0.386, -0.051, 0.653, 0.072, 0x584c46, stone, 0.653, 80)
  ring(-0.137, 0.351, -0.051, 0.65, 0.006, brass, bronze)
  stack(-0.348, 0.423, 0.184)
  vase(0.012, 0.424, -0.216, 0.119, 0x504433, bronze)
  for (let j = 0; j < 29; j++) {
    const a = j * 2.37,
      r = 0.235 * rand(),
      p: Point = [r * sin(a), 0.741 + 0.22 * rand(), -0.216 + r * cos(a)]
    rod([0.012, 0.59, -0.216], p, 0.0022, 0x62553b, 0, 0.001, 5)
    for (let s = 0; s < 6; s++)
      ball(
        p[0] + 0.023 * sin(s * 1.047),
        p[1] + 0.023 * rand(),
        p[2] + 0.023 * cos(s * 1.047),
        0.02,
        0.011,
        0.016,
        j % 2 ? 0xdbc29a : ivory,
      )
  }
  cyl(0.128, 0.443, 0.176, 0.142, 0.046, brass, bronze, 0.169)
  cyl(0.128, 0.468, 0.176, 0.153, 0.003, 0x583c26, bronze)
  block(-0.14, -0.05, 1.214, 1.214)
  function lamp(x: number, z: number, id: string) {
    control(id, 'Dim lights', x, 1.52, z, () => {
      cyl(x, 0.034, z, 0.228, 0.068, brass, bronze)
      cyl(x, 0.872, z, 0.018, 1.71, brass, bronze)
      cyl(x, 1.563, z, 0.329, 0.471, ivory, shade, 0.274, 64)
      ring(x, 1.798, z, 0.275, 0.008, brass, bronze)
      ring(x, 1.328, z, 0.33, 0.008, brass, bronze)
    })
    block(x, z, 0.45, 0.45)
  }
  lamp(1.69, 1.797, 'lamp')
  at(-3.91, 0, 0, PI / 2, () => {
    box(0, 1.474, 0, 4.2, 2.944, 0.16, 0x544a45, stone)
    for (const s of [-1, 1]) box(s * 2.113, 1.46, 0.022, 0.025, 2.918, 0.093, 0xffdda6, bulb)
    control('tv', 'Turn screen on', 0, 1.52, 0.157, () => {
      box(0, 1.557, 0.107, 2.307, 1.31, 0.083, ink, 0, 0.027)
      plane(0, 1.557, 0.151, 2.278, 1.28, 0, 0, ink, screen)
    })
    box(0, 0.273, 0.264, 3.62, 0.048, 0.437, walnut, wood)
    box(0, 0.61, 0.264, 3.62, 0.046, 0.437, walnut, wood)
    for (const sign of [-1, 1]) box(sign * 1.789, 0.443, 0.264, 0.042, 0.368, 0.437, walnut, wood)
    box(0, 0.24, 0.369, 3.505, 0.024, 0.021, 0xffd593, bulb)
    for (let j = -2; j <= 2; j++) {
      const draw = () => {
        box(j * 0.715, 0.453, 0.496, 0.706, 0.34, 0.044, oak, wood)
        box(j * 0.715, 0.509, 0.526, 0.29, 0.018, 0.029, brass, bronze)
      }
      if (j === 0)
        control('drawer', 'Open drawer', 0, 0.463, 0.542, () => {
          draw()
          for (const s of [-1, 1]) box(s * 0.33, 0.455, 0.313, 0.037, 0.24, 0.34, walnut, wood)
          box(0, 0.339, 0.314, 0.67, 0.031, 0.34, walnut, wood)
          stack(0.044, 0.363, 0.338)
        })
      else draw()
    }
    vase(1.426, 0.635, 0.246, 0.155, cream, stone)
    stack(-1.3, 0.639, 0.29)
  })
  block(-3.683, 0, 0.56, 3.69)
  plant(-3.376, 0, 2.39, 1.48)
  block(-3.376, 2.39, 0.65, 0.65)
  // Meeting room
  box(8, 1.48, -3.29, 5.47, 2.944, 0.17, 0xccb699, stone)
  artwork(8, 1.586, -3.148, 2.74, 1.44)
  for (let j = 0; j < 31; j++) box(11.93, 1.5, -3.26 + 0.204 * j, 0.136, 3, 0.163, walnut, wood)
  box(11.68, 0.461, -0.08, 0.521, 0.905, 4.71, walnut, wood)
  box(11.67, 0.935, -0.08, 0.55, 0.062, 4.76, 0xbca790, stone)
  block(11.685, 0, 0.58, 4.82)
  for (let i = 0; i < 7; i++) box(11.412, 0.456, -2.079 + 0.667 * i, 0.034, 0.824, 0.655, oak, wood)
  plant(11.679, 0.966, 1.86, 0.834)
  stack(11.651, 0.966, -1.844)
  box(8, 0.011, 0, 4.58, 0.021, 5.11, 0xb19e8d, cloth)
  for (const s of [-1, 1]) {
    cyl(8, 0.39, 1.25 * s, 0.389, 0.74, walnut, wood, 0.35, 36)
    ring(8, 0.06, s * 1.25, 0.39, 0.012, brass, bronze)
    for (let i = -1; i <= 1; i++) chair('meeting' + s + ':' + i, 8 + 1.33 * s, i * 1.18, (-s * PI) / 2, true)
  }
  box(8, 0.757, 0, 1.834, 0.085, 4.36, 0xe3dace, stone, 0.04, 0, 0, 0.055)
  block(8, 0, 1.86, 4.41)
  for (let i = -1; i <= 1; i++) {
    for (const s of [-1, 1]) {
      box(8 + 0.586 * s, 0.812, 1.18 * i, 0.32, 0.019, 0.235, 0x58392b, wood, 0.006)
      box(8 + 0.586 * s, 0.826, 1.18 * i, 0.292, 0.008, 0.19, ivory)
      rod(
        [8 + 0.58 * s, 0.842, 1.18 * i + 0.072],
        [8 + 0.68 * s, 0.842, 1.18 * i + 0.072],
        0.006,
        brass,
        bronze,
      )
      cyl(8 + 0.69 * s, 0.858, 1.18 * i + 0.27, 0.044, 0.112, cream, 0, 0.048)
      cyl(8 + 0.69 * s, 0.916, 1.18 * i + 0.27, 0.042, 0.003, 0x381908)
    }
  }
  for (const z of [-1.18, 0, 1.18]) {
    for (const s of [-1, 1]) cyl(8 + 0.44 * s, 2.738, z, 0.004, 0.998, ink)
    ring(8, 2.245, z, 0.465, 0.035, brass, bronze)
    ring(8, 2.218, z, 0.465, 0.019, 0xffe5ba, bulb)
  }
  lamp(10.767, 2.354, 'meetingLamp')
  plant(5.052, 0, -2.431, 1.59)
  block(5.052, -2.431, 0.64, 0.64)
  // Service hall, coffee counter, tap and work alcove
  for (const x of [-2, 2, 6, 10]) {
    cyl(x, 3.225, -5.27, 0.11, 0.03, ink)
    cyl(x, 3.207, -5.27, 0.085, 0.013, ivory, bulb)
  }
  for (let i = 0; i < 8; i++) {
    box(1.1 + i * 0.8, 0.466, -6.68, 0.794, 0.9, 0.62, walnut, wood)
    box(1.1 + i * 0.8, 0.698, -6.343, 0.24, 0.018, 0.035, brass, bronze)
    box(1.1 + i * 0.8, 2.464, -6.78, 0.795, 1.013, 0.428, oak, wood)
  }
  box(3.9, 1.466, -6.976, 6.4, 1.15, 0.041, 0xcfc3a8, stone)
  box(3.9, 1.944, -6.608, 6.38, 0.021, 0.042, 0xffcd8a, bulb)
  box(3.9, 0.933, -6.647, 6.45, 0.055, 0.694, 0xd6bda7, stone)
  block(3.9, -6.65, 6.45, 0.72)
  box(3.5, 0.969, -6.64, 0.683, 0.019, 0.452, 0x574d47, bronze)
  box(3.5, 0.98, -6.64, 0.621, 0.014, 0.385, 0x221f1b)
  control('tap', 'Run tap', 3.5, 1.283, -6.67, () => {
    cyl(3.5, 1.152, -6.886, 0.021, 0.38, brass, bronze)
    rod([3.5, 1.336, -6.89], [3.5, 1.336, -6.633], 0.02, brass, bronze)
    cyl(3.5, 1.303, -6.633, 0.022, 0.079, brass, bronze)
    box(3.56, 1.13, -6.885, 0.115, 0.022, 0.028, brass, bronze)
  })
  part('stream', () => cyl(3.5, 1.124, -6.633, 0.009, 0.284, 0xa8cace, bronze))
  for (let i = 0; i < 5; i++) {
    cyl(4.246 + i * 0.159, 1.016, -6.65, 0.053, 0.108, cream)
    cyl(4.246 + i * 0.159, 1.071, -6.65, 0.047, 0.002, 0x896d55)
  }
  box(5.981, 1.23, -6.69, 0.694, 0.523, 0.382, ink, 0, 0.043)
  box(5.981, 1.362, -6.44, 0.695, 0.197, 0.203, 0x8c7865, bronze, 0.021)
  for (const x of [5.839, 6.126]) {
    cyl(x, 1.21, -6.433, 0.045, 0.116, ink, bronze)
    box(x, 1.369, -6.331, 0.081, 0.028, 0.01, ivory, bulb)
  }
  plant(1.125, 0.968, -6.614, 0.9)
  // Private study, accessible from the hall via a hinged walnut door
  box(0.045, 1.6, -6.067, 0.09, 3.2, 1.865, walnut, wood)
  box(0.045, 1.6, -3.696, 0.09, 3.2, 0.39, walnut, wood)
  box(0.045, 2.879, -4.512, 0.09, 0.72, 1.26, walnut, wood)
  block(0.045, -6.067, 0.09, 1.865)
  block(0.045, -3.696, 0.09, 0.39)
  control('study', 'Open study', 0.12, 1.112, -4.086, () => {
    box(0.045, 1.254, -4.515, 0.081, 2.503, 1.222, oak, wood)
    for (const s of [-1, 1]) box(0.045 + s * 0.073, 1.111, -4.095, 0.061, 0.037, 0.214, brass, bronze)
  })
  block(0.045, -4.515, 0.09, 1.22, 'study')
  box(-2.01, 0.755, -6.396, 2.841, 0.088, 0.956, oak, wood, 0.025)
  block(-2, -6.396, 2.84, 0.97)
  for (const s of [-1, 1]) box(-2.01 + s * 1.294, 0.355, -6.396, 0.119, 0.711, 0.74, walnut, wood)
  chair('studySeat', -2, -5.391, PI, true)
  box(-2, 1.048, -6.631, 0.063, 0.486, 0.079, ink, bronze)
  control('monitor', 'Wake display', -2, 1.239, -6.58, () => {
    box(-2, 1.244, -6.58, 0.93, 0.522, 0.05, ink, 0, 0.018)
    plane(-2, 1.244, -6.551, 0.899, 0.495, 0, 0, ink, screen)
  })
  box(-2, 0.82, -6.234, 0.435, 0.022, 0.166, ink)
  books(-3.31, 0.8, -6.521, 10)
  stack(-1.13, 0.799, -6.36)
  plant(-3.439, 0, -4.19, 1.56)
  block(-3.44, -4.19, 0.58, 0.58)
  artwork(9.516, 1.587, -6.944, 3, 1.611)
  box(9.47, 0.28, -6.62, 3.64, 0.56, 0.74, oak, wood)
  box(9.47, 0.608, -6.62, 3.64, 0.141, 0.74, cream, cloth, 0.057)
  block(9.47, -6.618, 3.64, 0.75)
  const pieces = Array.from(groups, ([id, data]) => {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(data.pos, 3))
    g.setAttribute('normal', new T.Float32BufferAttribute(data.norm, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(data.uv, 2))
    g.setAttribute('finish', new T.Float32BufferAttribute(data.tint, 4))
    g.setIndex(data.index)
    return { id, g }
  })
  return { pieces, solids, fixtures }
}
