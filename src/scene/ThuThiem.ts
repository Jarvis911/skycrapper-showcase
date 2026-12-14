import { type Draw } from './kit'
import { mapHeight, perimeter, type Way } from './Footprints'
import { ring } from './Footprints'

// Base and tower polygons are separate OSM ways. The same rings are used
// for the roof caps in Environment, the map and the perimeter panels.
export const volumes: [Way, number][] = [
  ['1082491359', 0],
  ['1347034687', 19],
  ['1347034688', 19],
  ['1518796655', 0],
  ['1518796656', 19],
  ['1518796657', 0],
  ['1518796658', 0],
  ['1159237476', 0],
  ['1159237477', 0],
  ['1159237478', 0],
  ['1159237479', 15],
  ['1159237480', 15],
  ['1159237481', 15],
]
export function riverfront(b: Draw, night: boolean, shop: boolean) {
  const ivory = '#d4c6b0',
    bronze = '#9d8365'
  for (const [id, base] of volumes) {
    const top = mapHeight(id),
      h = top - base
    const opera = id === '1347034687' || id === '1347034688'
    const galleria = id.startsWith('11592')
    const levels = base === 0 ? (galleria ? 4 : 5) : galleria ? 8 : 19
    const key = 'skyline' + (night ? 'night' : '') + (!base ? 2 : galleria ? 0 : opera ? 1 : 3)
    const trim = galleria ? '#a16a50' : opera ? bronze : ivory
    for (const w of perimeter(id)) {
      const { span, x, z, a } = w
      b.at(x, 0, z, a, () => {
        const entrance = shop && id === '1159237477' && x < 66 && span > 26
        const start = entrance ? 5.7 : base
        b.box(0, (start + top) / 2, -0.06, span, top - start, 0.12, '#ced5d5', key, !base && !entrance)
        // Align each residential slab to the indents of the footprint.
        for (let i = 0; i <= levels; i++) {
          const y = base + (h * i) / levels
          if (y < start) continue
          b.box(0, y, 0, span, 0.217, base ? 0.51 : 0.63, trim)
          if (!base && night) b.box(0, y - 0.132, 0.226, span, 0.046, 0.062, ivory, 'lit#ffd79b')
          if (base && i < levels && span > 5) {
            b.box(0, y + 0.64, 0.214, span - 0.05, 0.914, 0.054, '#324351', 'shiny')
            b.box(0, y + 1.133, 0.248, span, 0.056, 0.077, ivory)
          }
        }
        const count = Math.max(1, Math.round(span / (base ? 6.5 : 4.2)))
        for (let j = 0; j < count; j++) {
          const u = span * (j / count - 0.5)
          b.box(u, (top + start) / 2, 0.11, base ? 0.39 : 0.27, top - start, 0.47, trim)
        }
        if (opera && span > 20 && span < 28) {
          // The sweeping paired end screens are traced against the public
          // approach photograph. Mirror the two wings across the courtyard.
          const sign = (id === '1347034687' ? -1 : 1) * (x > 100 ? 1 : -1)
          const profile = [
            [0, 0.02],
            [0.17, 0.126],
            [0.25, 0.138],
            [0.36, 0.091],
            [0.69, -0.095],
            [0.81, -0.131],
            [1, -0.136],
          ]
          for (let j = 0; j < 6; j++) {
            for (let i = 1; i < profile.length; i++) {
              const [y1, x1] = profile[i - 1],
                [y2, x2] = profile[i]
              const run = (x2 - x1) * span * sign,
                rise = (y2 - y1) * h
              b.shape(
                'box',
                [(j - 2.5) * 0.79 + (sign * span * (x1 + x2)) / 2, base + ((y1 + y2) * h) / 2, 0.54],
                [0.61, Math.hypot(run, rise) + 0.12, 1.19],
                ivory,
                'matte',
                [0, 0, -Math.atan2(run, rise)],
              )
            }
          }
        }
      })
    }
  }
  // No height on the exhibition hall. Its outline is rendered at grade.
  const outline = ring('732223036')
  for (let i = 0; i < outline.length; i++) {
    const [x, z] = outline[i],
      [u, v] = outline[(i + 1) % outline.length]
    b.box(
      (x + u) / 2,
      0.01,
      (z + v) / 2,
      Math.hypot(x - u, z - v),
      0.03,
      0.36,
      '#aaa594',
      'matte',
      false,
      Math.atan2(z - v, u - x),
    )
  }
}
