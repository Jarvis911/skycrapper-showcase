import { type Draw } from './kit'
import { type Way, perimeter } from './Footprints'
import profiles from './metropole-profiles.json'

type Wall = ReturnType<typeof perimeter>[number]
const dark = '#253238'
const lamp = 'lit#ffcf91'

// Parameters of the stepped screen are in the local frame of its wall.
// The two hands are separate observations. The back ends hidden in both
// pictures retain the short glass façade without an inferred screen.
function endWall(b: Draw, id: Way, w: Wall, y: number, h: number, night: boolean) {
  const { span } = w
  const mark = id === '1347034688' ? profiles.north : profiles.south
  const pos = (u: number) => (u - 0.5) * span
  const edge = (t: number) => {
    const k = mark.edge.findIndex(([v]) => v >= t)
    if (k === -1) return pos(mark.edge.at(-1)![1])
    if (k === 0) return pos(mark.edge[0][1])
    const [y0, x0] = mark.edge[k - 1],
      [y1, x1] = mark.edge[k]
    return pos(x0 + ((x1 - x0) * (t - y0)) / (y1 - y0))
  }
  const [fixed, rib, reveal] = mark.fixed.map(pos)
  const glass = night ? '#263046' : '#416885'
  const concrete = night ? '#5b5353' : '#b6b3ae'
  b.box(0, y + h / 2, 0, span, h, 0.18, glass, 'shiny')
  const joints = Math.round(span / 2.54)
  for (let i = 0; i <= joints; i++) b.box(pos(i / joints), y + h / 2, 0.112, 0.083, h, 0.108, dark, 'metal')
  for (const t of profiles.opera.slabs) {
    b.box(0, y + h * t, 0.094, span, 0.174, 0.156, dark)
    b.box(0, y + h * t - 0.23, 0.092, span, 0.33, 0.114, night ? '#1c263c' : '#305168')
  }
  if (w.x < 100) {
    b.box(
      (rib + reveal) * 0.5,
      y + 0.5 * h,
      0.291,
      Math.abs(reveal - rib),
      h,
      0.58,
      night ? '#77665a' : '#d3cec1',
    )
    b.box((rib + fixed) * 0.5, y + 0.5 * h, 0.087, Math.abs(rib - fixed), h, 0.21, dark)
    b.box(reveal, y + 0.5 * h, 0.215, 0.22, h, 0.55, night ? '#514342' : '#777e81', 'metal')
    const floors = [0, ...profiles.opera.slabs, 1]
    for (let i = 0; i < floors.length - 1; i++) {
      const bottom = floors[i],
        top = floors[i + 1]
      const x = edge((bottom + top) * 0.5)
      const width = Math.abs(fixed - x)
      const mid = (fixed + x) * 0.5
      b.box(mid, y + h * (top + bottom) * 0.5, 0.242, width, h * (top - bottom) - 0.058, 0.45, concrete)
      b.box(mid, y + h * bottom, 0.225, width, 0.062, 0.34, night ? '#322f31' : '#736f6c')
      b.box(
        x,
        y + h * (top + bottom) * 0.5,
        0.47,
        0.159,
        h * (top - bottom),
        0.35,
        night ? '#443939' : '#929088',
      )
    }
  }
  b.box(0, y + h - 0.214, 0.242, span, 0.4, 0.68, night ? '#352e33' : '#657178', 'metal')
  if (night) b.box(0, y + h - 0.213, 0.606, span, 0.123, 0.105, 'white', lamp)
}

// Visible projecting balconies with a recessed dark glass rail and metal lip.
// Bay widths and elevations come from independent oblique and frontal views.
function balconies(
  b: Draw,
  x: number,
  width: number,
  y: number,
  h: number,
  levels: number[],
  metal: string,
  night: boolean,
  deep: number,
  linear: boolean,
) {
  for (const t of levels) {
    const base = y + h * t
    b.box(x, base, deep * 0.48, width, 0.24, deep, metal)
    b.box(
      x,
      base + 0.625,
      deep - 0.106,
      width - 0.123,
      0.965,
      0.069,
      night ? '#182329' : '#344856',
      'shiny',
    )
    b.box(x, base + 0.248, deep, width, 0.236, 0.112, metal, 'metal')
    b.box(x, base + 1.142, deep - 0.071, width, 0.074, 0.124, night ? '#725947' : '#b8b5aa', 'metal')
    for (const s of [-1, 1])
      b.box(x + s * (width - 0.109) * 0.5, base + 0.651, deep * 0.49, 0.093, 1.06, deep - 0.12, dark)
    if (night && linear) b.box(x, base - 0.089, deep + 0.062, width, 0.074, 0.113, 'white', lamp)
  }
}

function opera(b: Draw, id: Way, w: Wall, y: number, h: number, night: boolean) {
  const { span, z } = w
  if (span < 30) {
    endWall(b, id, w, y, h, night)
    return
  }
  const metal = night ? '#68503e' : '#b69478'
  const mirror = Math.cos(w.a) < 0 ? -1 : 1
  const bays = profiles.opera.bays
  const bands = profiles.opera.slabs
  b.box(
    0,
    y + 0.5 * h,
    -0.131,
    span,
    h,
    0.25,
    night ? '#958886' : '#bdcbd1',
    'skyline' + (night ? 'night' : '') + '1',
  )
  // Two vertical glass slots interrupt the residential elevation. The
  // off-axis photograph reveals the broad centre recess between stacks.
  for (let i = 0; i < bays.length; i++) {
    const [a, c] = bays[i]
    const centre = mirror * span * ((a + c) * 0.5 - 0.5)
    const width = span * (c - a)
    balconies(b, centre, width, y, h, bands, metal, night, 1.47, z > -100)
    for (const s of [-1, 1]) {
      b.box(centre + (width * 0.5 + 0.137) * s, y + h * 0.5, 0.445, 0.338, h, 0.91, dark, 'metal')
      b.box(centre + (width * 0.5 + 0.137) * s, y + h * 0.5, 0.933, 0.135, h, 0.069, metal, 'metal')
    }
  }
  const slot = mirror * ((bays[1][1] + bays[2][0]) * 0.5 - 0.5) * span
  const sw = span * (bays[2][0] - bays[1][1]) - 0.96
  b.box(slot, y + h * 0.5, 0.142, sw, h, 0.254, night ? '#2a3143' : '#365973', 'shiny')
  for (const t of bands) b.box(slot, y + h * t, 0.28, sw, 0.184, 0.085, dark)
  for (let i = -2; i <= 2; i++) b.box(slot + (i * sw) / 5, y + h * 0.5, 0.289, 0.114, h, 0.101, dark)
  b.box(0, y + h - 0.48, 0.49, span, 0.96, 1.93, night ? '#353039' : '#556574', 'metal')
  b.box(0, y + h - 1.287, 0.93, span, 0.113, 0.32, metal, 'metal')
  if (night) b.box(0, y + h - 0.087, 1.471, span, 0.089, 0.119, 'white', lamp)
}

function crest(b: Draw, w: Wall, y: number, h: number, night: boolean) {
  const { span, x, z } = w
  const storeys = profiles.crest.slabs
  const frame = night ? '#715748' : '#d3cfc3'
  const strip = night ? '#534945' : '#919493'
  const glass = night ? '#1d242f' : '#415460'
  const high = y + h
  const fill = (p: number, q: number, color: string, depth: number) =>
    b.box(span * ((p + q) * 0.5 - 0.5), y + h * 0.5, depth / 2, span * (q - p), h, depth, color)
  b.box(
    0,
    y + h * 0.5,
    -0.065,
    span,
    h,
    0.125,
    night ? '#a6978b' : '#b0bdc6',
    'skyline' + (night ? 'night' : '') + '3',
  )
  if (span < 2.3) {
    fill(0, 1, strip, 0.21)
    return
  }
  const projecting = x < -38 && z < 106
  if (projecting) {
    fill(0, 1, glass, 0.053)
    const posts = profiles.crest.end
    const width = (span * (posts[3] - posts[2])) / (1 - posts[2])
    const center = (width - span) * 0.5 + span * 0.087
    balconies(b, center, width, y, h, storeys, frame, night, 1.28, false)
    for (const s of [-1, 1]) {
      b.box(center + s * width * 0.5, y + h * 0.5, 0.58, 0.49, h, 1.28, frame)
    }
    fill(0.788, 0.971, strip, 0.394)
    fill(0.96, 1, frame, 0.75)
  } else if (x < -34 && z < 100) {
    const [i, j, k] = profiles.crest.end
    fill(0, i / k, frame, 0.48)
    fill(i / k, j / k, glass, 0.06)
    fill(j / k, 1, strip, 0.409)
    fill(0.895, 1, frame, 0.77)
    b.box(0, high - 3.02, 0.428, span, 5.88, 0.92, glass)
  } else if (span > 12) {
    const n = Math.max(1, Math.round(span / 11.7))
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n
      balconies(b, span * (u - 0.5), span / n - 0.51, y, h, storeys, frame, night, 1.02, false)
      fill(i / n, i / n + 0.425 / span, i % 2 === 0 ? frame : strip, 0.873)
    }
    fill(1 - 0.435 / span, 1, frame, 0.873)
  } else {
    fill(0, 0.21, strip, 0.435)
    fill(0.83, 1, frame, 0.376)
    for (const t of storeys) b.box(0, y + h * t, 0.18, span, 0.195, 0.38, frame)
  }
  b.box(0, high - 0.375, 0.45, span, 0.74, 1.075, frame)
  b.box(0, y + 0.295, 0.51, span, 0.59, 1.09, frame)
  if (night) {
    for (const side of [-1, 1])
      b.box(side * (span / 2 - 0.11), y + h * 0.5, 0.73, 0.097, h, 0.14, 'white', 'lit#e7ac78')
    for (const sy of [high - 0.26, y + 0.45]) b.box(0, sy, 1.028, span, 0.117, 0.16, 'white', 'lit#ffcc9d')
  }
}

export function residentialWall(b: Draw, id: Way, w: Wall, base: number, h: number, night: boolean) {
  if (id === '1518796656') crest(b, w, base, h, night)
  else opera(b, id, w, base, h, night)
}
