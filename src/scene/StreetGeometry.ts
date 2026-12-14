import * as T from 'three'
import apron from './apron.json'
import mapped from './mapped.json'

// Keep the actual plan shape in one instanced extrusion per finish. One
// unit high, with the bottom at y=0. Draw scales the vertical dimension.
function slab(points: number[][]) {
  const shape = new T.Shape(points.map(([x, z]) => new T.Vector2(x, -z)))
  const geo = new T.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false })
  geo.clearGroups()
  return geo.rotateX(-Math.PI / 2)
}
const [a, d] = apron.steps.map(([x, z]) => [x + 0.773, z + 0.704])
const podium = mapped.shapes['1518796652'].ring
export const streetForms = {
  leftGarden: slab(apron.corners[0]),
  rightGarden: slab(apron.corners[1]),
  cornerPavers: slab([...apron.curb, [-38.3, -15.5], [-32, -24.1], [-30, -25], [-30, -31.04]]),
  // The return of the raised paving overlaps the ground-floor footprint.
  raisedPavers: slab([
    [-40.08, 16.61],
    [-40.08, -19.16],
    d,
    a,
    [-33.64, -25.32],
    [34.94, -25.32],
    [39.32, -19],
    ...podium.slice(5),
  ]),
  arcadeSoffit: slab(podium),
}
