import * as T from 'three'
import site from './mapped.json'
import profiles from './metropole-profiles.json'
import measurements from './roof-observations.json'

export type Way = keyof typeof site.shapes
export const hall = '1518796651',
  base = '1518796652',
  mett = '1518796654'
export const hallTop = 120
// Height for rendering storeys only. The METT leasing sheet lists 23
// above-ground levels. Do not use the conflicting OSM value of 30.
// In the 985x589 reference (banner-10-scaled.jpg), the two boulevard
// fronts share a ground line near y=477. Compare their roof lines at
// y=225 and y=164. This is a proportional estimate, not a survey.
export const mettTop = Math.round((hallTop * (477 - 225)) / (477 - 164))
// The evidence map keeps the original OSM outline. The roof, glass and
// raycast shell share the observed setback on the side facing R12.
export const ring = (id: Way) => id === '1347034688' ? profiles.north.glass.outline : site.shapes[id].ring
// Use only the specific observed wings. The other two Galleria roofs
// have no independent height check at the calibrated camera positions.
export const mapHeight = (id: Way) => {
  if (Object.hasOwn(measurements, id)) return measurements[id as keyof typeof measurements].height
  return Math.ceil(site.shapes[id].levels * 3.66)
}
export function perimeter(id: Way) {
  return wallSegments(ring(id))
}
export function wallSegments(outline: number[][]) {
  const p = outline.map(([x, z]) => new T.Vector2(x, z))
  if (!T.ShapeUtils.isClockWise(p)) p.reverse()
  return p.map((v, i) => {
    const next = p[(i + 1) % p.length],
      dx = next.x - v.x,
      dz = next.y - v.y
    const span = v.distanceTo(next)
    return {
      x: (v.x + next.x) / 2,
      z: (v.y + next.y) / 2,
      a: Math.atan2(-dz, dx),
      span,
      n: Math.max(1, Math.round(span / 1.51)),
      fins: Math.abs(dx) > Math.abs(dz),
    }
  })
}
export function cap(id: Way) {
  return new T.Shape(ring(id).map(([x, z]) => new T.Vector2(x, -z)))
}
export const shopPoint = site.GS25.find(([id]) => id === 10780370874)!
export const shopFront = 65.05,
  shopZ = -2.22,
  shopX = shopFront + 17.6
