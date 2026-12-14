import { residentialWall } from './Metropole'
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
    const galleria = id.startsWith('11592')
    // Opera and Crest each have four commercial levels beneath the
    // roof amenity level. Their residential bays have measured profiles.
    const levels = base === 0 ? 4 : galleria ? 8 : 19
    const key = 'skyline' + (night ? 'night' : '') + (!base ? (galleria ? 2 : 4) : 0)
    const trim = galleria ? '#a16a50' : bronze
    for (const w of perimeter(id)) {
      const { span, x, z, a } = w
      b.at(x, 0, z, a, () => {
        if (base && !galleria) {
          residentialWall(b, id, w, base, h, night)
          return
        }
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
        // The Galleria has solid ivory end walls, recessed burgundy
        // balconies and deep red shop frames in the street panorama.
        if (galleria && base && span > 7) {
          for (const s of [-1, 1]) {
            const w = Math.min(3.26, span * 0.205)
            b.box((s * (span - w)) / 2, base + h / 2, 0.39, w, h, 0.81, '#dbcfb9', 'stone')
            b.box(s * (span * 0.5 - w), base + h * 0.5, 0.86, 0.26, h, 0.15, '#863e34')
          }
          for (let i = 0; i < levels; i++) {
            const y = base + (h * i) / levels
            b.box(0, y + 0.12, 0.51, span, 0.24, 1.11, '#ac9d8a')
            for (const s of [-1, 1])
              b.box(s * span * 0.24, y + 0.65, 0.88, span * 0.118, 1.12, 0.36, '#69362c')
          }
        }
        if (!base && span > 3) {
          const office = id === '1518796657' || id === '1518796658'
          const frame = office ? '#393f40' : galleria ? '#773f31' : '#9f835f'
          for (let i = 0; i <= levels; i++) {
            const y = (h * i) / levels
            if (y < start) continue
            b.box(0, y, 0.39, span, office ? 0.13 : 0.46, 0.69, frame, 'metal')
          }
          if (office || galleria) {
            const n = Math.ceil(span / (office ? 1.42 : 3.5))
            for (let j = 0; j < n; j++)
              b.box(
                (j / n - 0.5) * span,
                (top + start) / 2,
                0.5,
                office ? 0.15 : 0.28,
                top - start,
                0.68,
                frame,
                'metal',
              )
          }
          b.box(0, top - 0.27, 0.41, span, 0.57, 0.89, office ? '#958e7f' : frame)
          if (night) b.box(0, top - 0.6, 0.83, span, 0.064, 0.07, 'white', 'lit#ffcf87')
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
