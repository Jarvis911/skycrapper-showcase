import { riverStudy, sunwah as addRiverSign } from './BankDetails'
import east from './river-facades.json'
import observations from './bank-elevations.json'
import relief from './skyline-roofs.json'
import secondary from './district-plan.json'
import * as T from 'three'
import heights from './tower-heights.json'
import site from './saigon.json'
import shore from './waterfront.json'
import skyline from './skyline.json'
import samples from './facade-samples.json'
const pi = Math.PI
const roofScans = new Map(Object.entries(relief).map(([key, record]) => [Number(key), record]))
export const fine = new Map<number, keyof typeof shore.parts>([
  [152, '1432358259'],
  [303, '1082497109'],
  [341, '820801081'],
  [349, '1116582923'],
  [360, '409004246'],
  [364, '193085711'],
  [367, '1116582924'],
  [368, '1435251318'],
  [373, '1435251319'],
  [376, '781472132'],
  [403, '1151203205'],
])
type Level = (typeof skyline.records)[number]
const crosswalk = new Map<number, Level>()
const outer = new Map<number, Level>()
for (const record of skyline.records) {
  if (record.index !== undefined) crosswalk.set(record.index, record)
  if (record.outer !== undefined) outer.set(record.outer, record)
}
type WayObservation = {
  colour?: string
  material?: string
  roof?: string
  roofColour?: string
  rise?: number
  type: string
  outline?: number[]
  height?: number
  levels?: number
  name?: string
  way?: number
}
const linked: Record<string, WayObservation> = secondary.refined
const extras: Record<string, WayObservation & { outline: number[] }> = secondary.extra
export function observedHeights(way: WayObservation) {
  return way.height ?? (way.levels ?? 0) * 3.66
}
const detailed = new Map(Object.entries(skyline.finer).map(([k, v]) => [+k, v]))
const xyRing = (xy: number[]) =>
  Array.from({ length: xy.length / 2 }, (_, j): Point => [xy[j * 2], xy[j * 2 + 1]])
function mean(points: Point[]): Point {
  const n = points.length
  return points.reduce(([a, b], [x, z]) => [a + x / n, b + z / n] as Point, [0, 0] as Point)
}
function inset(base: Point[], f: number, shift = 0, offset = 0): Point[] {
  const [a, b] = mean(base)
  return base.map(([x, z]) => [a + shift + (x - a) * f, b + offset + (z - b) * f])
}

type Point = [number, number]
const circle = (x: number, z: number, w: number, d: number, angle: number, count = 32): Point[] =>
  Array.from({ length: count }, (_, i) => {
    const u = Math.cos((i * pi * 2) / count) * w,
      v = Math.sin((i * pi * 2) / count) * d
    return [x + u * Math.cos(angle) - v * Math.sin(angle), z + v * Math.cos(angle) + u * Math.sin(angle)]
  })
const block = (x: number, z: number, w: number, d: number, angle = 0, bevel = 0): Point[] => {
  const a = w / 2,
    b = d / 2,
    l = bevel
  const corners = l
    ? [
        [a - l, b],
        [-a + l, b],
        [-a, b - l],
        [-a, -b + l],
        [-a + l, -b],
        [a - l, -b],
        [a, -b + l],
        [a, b - l],
      ]
    : [
        [a, b],
        [-a, b],
        [-a, -b],
        [a, -b],
      ]
  return corners.map(([u, v]) => [
    x + u * Math.cos(angle) - v * Math.sin(angle),
    z + v * Math.cos(angle) + u * Math.sin(angle),
  ])
}
// One mesh for the whole distant district. The UV axis measures actual
// facade length, so no window is stretched to fill the bounding rectangle.
export function district(historical = false) {
  const pos: number[] = [],
    uv: number[] = [],
    ends: number[] = [],
    style: number[] = [],
    facade: number[] = [],
    index: number[] = []
  function rise(
    base: Point[],
    y: number,
    top: number,
    kind: number,
    seed: number,
    end = base,
    pitch = kind > 1.5 ? 4.1 : 3.35,
    colour = '#789cb1',
    cap = true,
  ) {
    const tint = new T.Color(colour)
    const attr = () => facade.push(tint.r, tint.g, tint.b, pitch)
    let run = 0
    for (let i = 0; i < base.length; i++) {
      const j = (i + 1) % base.length
      const [x, z] = base[i],
        [a, b] = base[j],
        [u, v] = end[i],
        [s, t] = end[j]
      const len = Math.hypot(x - a, z - b)
      if (len < 0.01) continue
      const start = pos.length / 3
      pos.push(x, y, z, a, y, b, s, top, t, u, top, v)
      uv.push(run, y, run + len, y, run + len, top, run, top)
      ends.push(0, len, len, 0, len, 0, 0, len)
      run += len
      for (let k = 0; k < 4; k++) {
        style.push(kind, seed, top)
        attr()
      }
      index.push(start, start + 1, start + 2, start, start + 2, start + 3)
    }
    if (!cap) return
    const start = pos.length / 3
    for (const [x, z] of end) {
      pos.push(x, top, z)
      uv.push(x, z)
      ends.push(0, 0)
      style.push(kind === 12 ? -2 : -1, seed, top)
      attr()
    }
    for (const [a, b, c] of T.ShapeUtils.triangulateShape(
      end.map(([x, z]) => new T.Vector2(x, z)),
      [],
    ))
      index.push(start + a, start + b, start + c)
  }
  // Only use pitched volumes when the map records a vertical dimension
  // for the roof. The ridge runs parallel to the longest measured eave.
  function observedRoof(p: Point[], top: number, way: WayObservation | undefined) {
    if (!way?.roof || !way.rise || way.rise >= top) return top
    const [cx, cz] = mean(p)
    const edges = p.map(([x, z], i) => {
      const [u, v] = p[(i + 1) % p.length]
      return { u: u - x, v: v - z, len: Math.hypot(u - x, v - z) }
    })
    const { u, v, len } = edges.sort((a, b) => b.len - a.len)[0]
    const a = u / len,
      b = v / len
    const dx = p.map(([x, z]) => (x - cx) * a + (z - cz) * b)
    const dz = p.map(([x, z]) => (x - cx) * b - (z - cz) * a)
    const half = (Math.max(...dz) - Math.min(...dz)) / 2
    const lo = Math.min(...dx) + half,
      hi = Math.max(...dx) - half
    const ridge = dx.map((d): Point => {
      const t = way.roof === 'pyramidal' || lo > hi ? 0 : Math.max(lo, Math.min(d, hi))
      return [cx + a * t, cz + b * t]
    })
    const tint = way.roofColour === 'orange' ? '#b46e45' : (way.roofColour ?? '#a9a297')
    rise(p, top - way.rise, top, 12, 0.4, ridge, way.rise, tint, false)
    return top - way.rise
  }
  const registered = new Map(site.registered.map(([id, i]) => [i, heights.find((item) => item.id === id)!]))

  // The ground plane beyond the 4.5 km square is clipped to the data
  // boundary. Do not extend roads or infer other bank outlines there.
  for (const [rim, ...holes] of skyline.land) {
    const loop = [rim, ...holes].map((a) => xyRing(a).map(([x, z]) => new T.Vector2(x, z)))
    const off = pos.length / 3
    const tris = T.ShapeUtils.triangulateShape(loop[0], loop.slice(1))
    for (const q of loop.flat()) {
      pos.push(q.x, -0.21, q.y)
      uv.push(q.x, q.y)
      ends.push(0, 0)
      style.push(-3, 0.4, 0)
      facade.push(0.14, 0.18, 0.12, 3)
    }
    for (const t of tris) index.push(t[0] + off, t[1] + off, t[2] + off)
  }
  if (historical) riverStudy(rise)
  addRiverSign(rise)
  const dated = new Set([...east.gap.east, ...east.gap.west])
  for (const [i, [height, ...xy]] of skyline.outer.entries()) {
    if (historical && dated.has(i)) continue
    const local = linked['o' + i]
    const q = xyRing(local?.outline ?? xy),
      [x, z] = q[0]
    const record = outer.get(i)
    // Retain the complete current volumes in every other view.
    if (dated.has(i)) {
      const residential = i === 207 || i === 222
      const step = i === 207 ? height / 27 : i === 210 ? height / 23 : 3.53
      const style = residential ? 6 : 2
      rise(q, -0.25, height - step, style, 0.51, q, step, residential ? '#9bb5bf' : '#49758b')
      const cap = inset(q, 0.86)
      rise(cap, height - step, height, style, 0.42, cap, step, '#b6c9c9')
      continue
    }
    const seed = Math.abs(Math.sin(x * 0.055 + z * 0.24))
    const kind =
      record?.use === 'residential' || local?.type === 'apartments'
        ? 6
        : record?.use === 'office' || local?.type === 'office'
          ? 2
          : height < 31
            ? 0
            : 1
    const top = record?.height ?? local?.height ?? height
    const levels = record?.floors ?? local?.levels
    rise(q, -0.25, observedRoof(q, top, local), kind, seed, q, levels ? top / levels : 3.48, local?.colour)
  }
  for (const way of Object.values(extras)) {
    const q = xyRing(way.outline),
      [x, z] = q[0]
    const h = observedHeights(way)
    const kind =
      way.type === 'apartments' || way.type === 'residential'
        ? 6
        : way.type === 'office'
          ? 2
          : h > 28
            ? 1
            : 0
    rise(
      q,
      -0.25,
      observedRoof(q, h, way),
      kind,
      Math.abs(Math.sin(x * 0.055 + z * 0.24)),
      q,
      way.levels ? h / way.levels : 3.58,
      way.colour,
    )
  }
  // A dark return between adjacent balcony stacks is visible on the long
  // faces of the four Aqua blocks in the April 2022 river photograph.
  function recesses(
    q: Point[],
    y: number,
    h: number,
    kind: number,
    step: number,
    seed: number,
    colour: string,
  ) {
    const [cx, cz] = mean(q)
    const skin: Point[] = []
    for (let i = 0; i < q.length; i++) {
      const [x, z] = q[i],
        [u, v] = q[(i + 1) % q.length]
      const length = Math.hypot(u - x, v - z)
      const sign = Math.sign((cx - x) * (z - v) + (cz - z) * (u - x))
      const add = (a: number, d: number) =>
        skin.push([
          x + (u - x) * a + (sign * (z - v) * d) / length,
          z + (v - z) * a + (sign * (u - x) * d) / length,
        ])
      add(0, 0)
      if (length < 15) continue
      const reps = Math.max(1, Math.round(length / (kind === 9 ? 10.6 : 14.4)))
      for (let j = 0; j < reps; j++) {
        const left = (j + 0.17) / reps,
          right = (j + 0.8) / reps
        const depth = kind === 9 ? 1.27 : 0.83
        add(left, 0)
        add(left, depth)
        add(right, depth)
        add(right, 0)
      }
    }
    rise(skin, y, h, kind, seed, skin, step, colour)
    return skin
  }
  // The Manor. Keep each mass on its own reference outline. The first
  // ring is the mapped building (not the whole apartment parcel). The
  // second follows the visible roof clipped to its residential boundary.
  for (const { outline, elevation, tops, eaves, observed } of observations.manor) {
    const walls = outline as Point[]
    const pitch = elevation.step
    const [a, b] = walls
    const dx = b[0] - a[0],
      dz = b[1] - a[1],
      length = Math.hypot(dx, dz)
    const along = ([x, z]: Point) => ((x - a[0]) * dx + (z - a[1]) * dz) / length
    // Cut roof hips normal to the long edge. Each slope follows the
    // corresponding range of columns on the 1350 px reference.
    const clip = (q: Point[], cut: number, sign: number) => {
      const out: Point[] = []
      for (let i = 0; i < q.length; i++) {
        const p = q[i],
          v = q[(i + 1) % q.length]
        const e = sign * (along(p) - cut),
          f = sign * (along(v) - cut)
        if (e >= 0) out.push(p)
        if (e * f < 0)
          out.push([p[0] + ((v[0] - p[0]) * e) / (e - f), p[1] + ((v[1] - p[1]) * e) / (e - f)])
      }
      return out
    }
    const q = walls.map(along)
    const lo = Math.min(...q),
      hi = Math.max(...q)
    const direction = a[0] > b[0] ? 1 : -1
    const station = (u: number) => {
      const frac = (u - observed[0]) / (observed[1] - observed[0])
      return direction > 0 ? lo + (hi - lo) * frac : hi - (hi - lo) * frac
    }
    const pale = '#e7e3cc'
    recesses(walls, -0.24, eaves, 13, pitch, 0.68, elevation.mid)
    for (const level of [eaves - 2 * pitch, eaves - 0.87]) {
      const hem = inset(walls, 1.014)
      rise(hem, level, level + 0.56, 12, 0.62, hem, pitch, pale)
    }
    for (const [l, r, h] of tops) {
      const edge = clip(clip(walls, station(l), direction), station(r), -direction)
      if (edge.length < 3) continue
      const base = inset(edge, 0.98),
        rail = inset(edge, 1.038)
      rise(base, eaves, eaves + pitch, 13, 0.38, base, pitch, pale)
      rise(rail, eaves + pitch - 0.37, eaves + pitch + 0.11, 12, 0.56, rail, pitch, pale)
      rise(base, eaves + pitch, h, 12, 0.71, inset(base, 0.52), pitch, '#397487')
    }
  }
  // Preserve the independent roof levels and separate podiums.
  for (const [i, [h, ...xy]] of site.buildings.entries()) {
    const id = fine.get(i)
    const part = id ? shore.parts[id] : null
    const record = crosswalk.get(i) ?? registered.get(i)
    const way = linked['b' + i]
    const footprint = part ? (part.ring as Point[]) : xyRing(way?.outline ?? detailed.get(i) ?? xy)
    const [x, z] = footprint[0]
    const seed = Math.abs(Math.sin(x * 0.055 + z * 0.24))
    const use = record?.use
    const dwelling =
      use === 'residential' ||
      way?.type === 'apartments' ||
      way?.type === 'residential' ||
      id === '1082497109' ||
      id === '781472132'
    const aqua = record?.name.startsWith('Vinhomes Golden River Aqua')
    // The two closest mapped blocks overlap the dark-blue/white elevations
    // at the right edge of the bridge photo. Their individual names and
    // heights are not identified by the Sunwah Pearl register point.
    const sunwah = record?.id === 28025 || i === 369 || i === 370
    const river = id === '1082497109'
    const glazed =
      part?.colour ||
      way?.material === 'glass' ||
      way?.type === 'office' ||
      use === 'office' ||
      use === 'hotel'
    const kind = aqua ? 9 : sunwah ? 11 : river ? 10 : dwelling ? 6 : glazed ? 2 : h < 26 ? 0 : 1
    const measured = record?.height || part?.height || way?.height || h
    const levels = record?.floors || part?.levels || way?.levels
    const sample = observations.river[String(i) as keyof typeof observations.river]
    const step = levels ? measured / levels : (sample?.step ?? (kind === 2 ? 3.98 : 3.45))
    let colour = part?.colour === 'green' ? '#729b90' : part?.colour || way?.colour || '#829cac'
    if (kind === 9) colour = record?.id === 25330 ? samples.day.aqua4.mid : samples.day.aqua.mid
    if (kind === 6) colour = samples.day.pearl.mid
    if (kind === 11) colour = samples.day.sunwah.mid
    if (kind === 10) colour = samples.dusk.river.mid
    const observation = roofScans.get(i)
    const bank =
      i === 366 ||
      i === 391 ||
      record?.name.startsWith('Saigon Pearl Tower') ||
      record?.name === 'Landmark Plus' ||
      record?.name === 'The Central 3'
    if (aqua || sunwah || observation || bank) {
      // The dark band is contained within the registered height. It includes
      // a setback at roof level, rather than one extra storey above the roof.
      const style = bank ? 6 : kind
      const shoulder = measured - (aqua ? 3.9 : sunwah ? 5.8 : step * 1.25)
      const shell = recesses(footprint, -0.22, shoulder, style, step, seed, colour)
      rise(shell, shoulder - 0.26, shoulder + 0.09, 12, 0.36, shell, step, aqua ? '#586876' : '#b3bfbe')
      const top = observation
        ? xyRing(observation.shelf)
        : inset(footprint, aqua ? 0.89 : sunwah ? 0.71 : 0.87)
      const roof = observation && observation.cover.length ? measured - step * 0.57 : measured
      rise(top, shoulder, roof, style, seed, top, step, colour)
      const lip = inset(top, 1.008)
      rise(lip, roof - 0.53, roof, 12, 0.34, lip, 4, aqua ? '#647a86' : '#c4cbc6')
      if (observation)
        for (const run of observation.cover) {
          const cap = xyRing(run)
          rise(cap, roof, measured, 12, 0.51, cap, 4, aqua ? '#859399' : '#dad7cb')
        }
      continue
    }
    if (record?.name === 'Vietcombank Tower') {
      // Each ring follows a distinct mapped building part, including
      // the short western return. Floor heights at the crown are inferred.
      const plinth = shore.parts['402859385'].ring as Point[]
      rise(plinth, -0.22, step * 3, 2, seed, plinth, step, '#42687a')
      const tiers = [
        '1151203205',
        '1151203206',
        '1151203207',
        '1151203208',
        '1151203209',
        '1151203210',
      ] as const
      let y = step * 3
      tiers.forEach((key, k) => {
        const p = shore.parts[key].ring as Point[]
        const top = measured - (tiers.length - 1 - k) * step * 0.7
        rise(p, y, top, 2, seed, p, step, '#638599')
        y = top
      })
      continue
    }
    rise(footprint, -0.22, observedRoof(footprint, measured, way), kind, seed, footprint, step, colour)
  }
  // The River has three named towers. The CTBUH records list distinct
  // floor counts but no metre heights. Thames is already in the district.
  for (const id of ['1082497108', '1082497110'] as const) {
    const ring = shore.parts[id].ring as Point[]
    const level = skyline.records.find((t) => t.way === +id)!.floors!
    const height = Math.ceil(level * 3.66)
    rise(ring, -0.22, height, 10, 0.64, ring, height / level, samples.dusk.river.mid)
  }
  const penthouse = shore.parts['1151129911']
  rise(penthouse.ring as Point[], 112, penthouse.height, 2, 0.67)
  for (const id of ['1432358258', '1432358260'] as const) {
    const { ring, height, levels, colour } = shore.parts[id]
    const podium = id === '1432358260' ? 236 : 22
    rise(ring as Point[], podium, height, 7, 0.35, ring as Point[], height / levels, colour)
  }
  // Bitexco. The mapped lower petal ends next to the 191 m helipad.
  // Preserve the three distinct outlines and the offset upper section.
  const petals = [12222418712, 12222418742, 12222418722] as const
  const pitch = 240.13 / 68
  for (const id of petals) {
    const rim = xyRing(skyline.parts[id])
    const wing = id === 12222418712
    const apex = id === 12222418722
    const top = wing ? 191.38 : apex ? 262.5 : 258.88
    // Top silhouette read at the 136 / 388 / 815 image rows in the
    // vertical DJI panorama. The neighbouring floor spans 314 to 355.
    function profile(h: number) {
      const d = Math.max(0, (h - 146) / (top - 146))
      if (wing) return inset(rim, 1 - 0.085 * d * d, -0.3 * d, 0)
      if (apex) return inset(rim, 1 - 0.53 * d * d, 1.32 * d, -0.21 * d)
      const cx = 596,
        cz = -1102
      const k = 1 - 0.53 * d * d
      return rim.map(([x, z]) => [cx + k * (x - cx), cz + k * (z - cz)] as Point)
    }
    let prior = rim
    const ys = [0, 127, 152, 174, 191.38, 201, 215, 228, 240.13, 249, 255, 258.88, 262.5].filter(
      (h) => h <= top,
    )
    for (let j = 1; j < ys.length; j++) {
      const upper = profile(ys[j])
      rise(prior, ys[j - 1], ys[j], 3, 0.56, upper, pitch, '#5a81a0', j === ys.length - 1)
      prior = upper
    }
    if (apex) rise(block(595, -1100, 0.8, 0.8), 262.5, 264, 12, 0.63)
  }
  // The cantilever projects to the right in DJI_0550-HDR-Pano. Its
  // plan diameter and supports are estimated from the visible rim.
  const pad = [541, -1121] as const
  rise(circle(555, -1117, 8.8, 9.3, 0), 182, 189.7, 12, 0.45, circle(...pad, 14.8, 14.8, 0), 4, '#5b7079')
  rise(
    circle(...pad, 15.7, 15.7, 0),
    189.7,
    191.38,
    12,
    0.71,
    circle(...pad, 16.45, 16.45, 0),
    4,
    '#b8c5cd',
  )
  rise(circle(...pad, 15.9, 15.9, 0), 191.38, 191.43, 12, 0.56, circle(...pad, 15.9, 15.9, 0), 4, '#6b7d82')
  const stripe = (u: number, w: number, d: number) =>
    rise(
      block(pad[0] + u, pad[1], w, d),
      191.44,
      191.48,
      12,
      0.82,
      block(pad[0] + u, pad[1], w, d),
      4,
      '#eee6c9',
    )
  stripe(-2, 0.67, 6.7)
  stripe(2, 0.67, 6.7)
  stripe(0, 4, 0.62)
  // The EXIF position in Ho Chi Minh City panorama 2019 (cropped)
  // gives a sightline 1.7° from normal to the modular grid. Six visible
  // strips occupy x=315..402, with the mast centred on the third one.
  const shaftRing = xyRing(skyline.parts[6222966150])
  const [mastX, mastZ] = mean(shaftRing)
  const axis = Math.atan2(shaftRing[0][1] - shaftRing[1][1], shaftRing[0][0] - shaftRing[1][0])
  const study = observations.landmark
  const metres = 396.8 / (study.base - study.roof)
  const shaftWidth = ((study.spans[1] - study.spans[0]) * metres) / 6
  const low = xyRing(skyline.parts[6222966162])
  function shaft(i: number, j: number, w: number) {
    const u = (i - 2) * shaftWidth,
      v = (j - 2) * shaftWidth
    return block(
      mastX + u * Math.cos(axis) - v * Math.sin(axis),
      mastZ + u * Math.sin(axis) + v * Math.cos(axis),
      w,
      w,
      axis,
      0.32,
    )
  }
  const base = 24.3
  const podium = xyRing(secondary.podium)
  rise(podium, -0.24, base - 1.3, 2, 0.4, podium, base / 5, '#49758a')
  rise(podium, base - 1.3, base - 0.6, 12, 0.47, podium, 1, '#d7cabc')
  rise(low, -0.24, base, 2, 0.4, low, base / 5, '#56788c')
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 6; j++) {
      const q = shaft(i, j, shaftWidth - 0.062)
      const h = study.caps[i][j]
      // Use the measured envelope in both directions. Only the outer
      // edges are visible in the sources. Inner setbacks are bounded
      // by those edges and the mapped 300 m section.
      const seed = 0.72 + 0.027 * i + 0.019 * j
      rise(q, base, h, 5, seed, q, 382.6 / 81, samples.day.landmark.mid)
      const edge = inset(q, 1.013)
      rise(edge, h - 0.8, h, 12, 0.48, edge, 4, '#4b6376')
      for (const [, elevation, contrast] of study.bands) {
        if (elevation >= h - 1.25) continue
        const width = Math.min(2.6, contrast * 0.102)
        rise(
          edge,
          elevation - width * 0.5,
          elevation + width * 0.5,
          14,
          contrast / 30,
          edge,
          width,
          contrast > 17 ? '#173950' : '#355b72',
          false,
        )
      }
    }
  const crown = shaft(2, 2, shaftWidth)
  // Nine horizontal openings are visible between the top occupied
  // volume (y=205 px) and the spire cap (y=85 px). Leave real gaps so
  // they transmit sky and neighbouring towers from any view.
  const bands = [205, 193, 179, 166, 152, 138, 125, 111, 97, 85].map(
    (v) => 396.8 + ((205 - v) * 64.4) / 120,
  )
  const support = (a: number, b: number, c: number, d: number, low: number, high: number, t: number) => {
    const centre = (u: number, v: number) =>
      [
        mastX + u * Math.cos(axis) - v * Math.sin(axis),
        mastZ + u * Math.sin(axis) + v * Math.cos(axis),
      ] as const
    const q = block(...centre(a, b), t, t, axis)
    rise(q, low, high, 8, 0.76, block(...centre(c, d), t, t, axis), 64.4 / 9, '#495d6a')
  }
  const w = shaftWidth / 2 - 0.31
  for (let i = 0; i < bands.length; i++) {
    const high = bands[i]
    rise(crown, high - 0.81, high, 8, 0.77, crown, 64.4 / 9, '#394c5a')
    if (!i) continue
    const low = bands[i - 1]
    for (const s of [-1, 1]) {
      support(-w, s * w, w, s * w, low, high, 0.23)
      support(s * w, -w, s * w, w, low, high, 0.23)
      support(w, s * w, -w, s * w, low, high, 0.21)
      support(s * w, w, s * w, -w, low, high, 0.21)
    }
  }
  for (const s of [-1, 1]) for (const t of [-1, 1]) support(s * w, t * w, s * w, t * w, 396.8, 461.2, 0.67)
  rise(crown, 461.2, 464, 4, 0.88, shaft(2, 2, 1.5))
  rise(circle(mastX, mastZ, 0.56, 0.56, 0, 8), 464, 469.5, 4, 0.88)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('edgeDistance', new T.Float32BufferAttribute(ends, 2))
  geo.setAttribute('style', new T.Float32BufferAttribute(style, 3))
  geo.setAttribute('facade', new T.Float32BufferAttribute(facade, 4))
  geo.setIndex(index)
  geo.computeVertexNormals()
  return geo
}
