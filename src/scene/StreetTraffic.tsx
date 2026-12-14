import * as T from 'three'
import { Model, pi, type Draw } from './kit'
import { bridgeLine, riseAt } from './Alignment'
import observed from './street-observations.json'

// The two public photographs indicate the positions and broad vehicle
// classes. The generic meshes are not identifications of makes or riders.
const rubber = '#151c20',
  alloy = '#aeafb0'
function sedan(b: Draw, col: string, parked: boolean) {
  b.shade(0, 0.012, 0, 2.84, 5.35)
  b.shape('body', [0, 0.584, 0], [1.8, 0.674, 4.47], col, 'shiny', [0, 0, 0], parked)
  b.shape('cabin', [0, 1.145, -0.185], [1.752, 0.616, 2.993], '#233341', 'shiny')
  b.shape('body', [0, 1.442, -0.392], [1.385, 0.073, 1.53], col, 'shiny')
  b.box(0, 0.539, 2.224, 0.83, 0.231, 0.026, '#1b2324')
  b.box(0, 0.386, 2.205, 1.25, 0.063, 0.055, '#30363a')
  for (const s of [-1, 1]) {
    b.box(0, 0.529, s * 2.241, 0.41, 0.111, 0.037, '#e5e3d8')
    b.box(s * 0.79, 0.864, -0.24, 0.046, 0.061, 2.63, alloy)
    b.box(s * 0.774, 1.14, -0.234, 0.103, 0.55, 0.11, '#171f25')
    b.beam([s * 0.807, 0.924, 1.17], [s * 0.629, 1.443, 0.279], 0.039, col, 'shiny')
    b.beam([s * 0.795, 0.94, -1.603], [s * 0.584, 1.427, -0.961], 0.092, col, 'shiny')
    b.shape('bead', [s * 0.881, 1.039, 0.756], [0.285, 0.12, 0.172], col, 'shiny')
    b.shape('box', [s * 0.597, 0.689, 2.128], [0.516, 0.133, 0.121], '#ecf3ee', 'matte', [
      0,
      s * 0.28,
      -s * 0.126,
    ])
    b.box(s * 0.583, 0.726, -2.197, 0.451, 0.17, 0.07, '#af261d', 'shiny', false, -s * 0.131)
    for (const t of [-1, 1]) {
      b.box(s * 0.859, 0.773, t * 0.573 - 0.475, 0.048, 0.036, 0.181, alloy)
      b.shape('tube', [s * 0.83, 0.33, t * 1.373], [0.664, 0.207, 0.664], rubber, 'matte', [0, 0, pi / 2])
      b.shape('tube', [s * 0.94, 0.33, t * 1.373], [0.424, 0.02, 0.424], alloy, 'matte', [0, 0, pi / 2])
      b.shape('pin', [s * 0.954, 0.33, t * 1.373], [0.18, 0.013, 0.18], '#495459', 'matte', [0, 0, pi / 2])
    }
  }
}

export function parkedCar(b: Draw, x: number, y: number, z: number, a: number, i: number) {
  const col = ['#ddddde', '#384858', '#a92d2b', '#c7c4bb', '#24272b', '#548598', '#ecede9'][i % 7]
  b.at(x, y, z, a, () => sedan(b, col, true))
}

function scooter(b: Draw, light: boolean) {
  const jacket = light ? '#b3b5af' : '#33414a'
  b.shade(0, 0.009, 0, 1.01, 2.19)
  for (const s of [-1, 1]) {
    b.shape('tube', [0, 0.267, 0.61 * s], [0.526, 0.122, 0.526], rubber, 'matte', [0, 0, pi / 2])
    b.shape('tube', [0, 0.267, 0.61 * s], [0.332, 0.149, 0.332], '#767e81', 'matte', [0, 0, pi / 2])
    b.beam([s * 0.089, 0.267, 0.61], [s * 0.089, 0.896, 0.386], 0.024, alloy, 'matte')
  }
  b.shape('fairing', [0, 0.524, -0.138], [0.504, 0.441, 1.423], '#2f3f46', 'shiny')
  b.shape('bead', [0, 0.722, -0.188], [0.468, 0.177, 1.017], '#20252a')
  b.shape(
    'fairing',
    [0, 0.768, 0.527],
    [0.48, 0.568, 0.334],
    light ? '#dbdfd2' : '#484952',
    'shiny',
    [-0.302, 0, 0],
  )
  b.box(0, 0.61, -0.797, 0.22, 0.106, 0.057, '#b3261a')
  b.box(0, 0.987, 0.501, 0.257, 0.128, 0.117, '#e4e2d4')
  b.box(0, 1.023, 0.396, 0.671, 0.05, 0.061, rubber)
  b.shape('bead', [0, 1.076, -0.035], [0.435, 0.69, 0.335], jacket, 'matte', [0.183, 0, 0])
  b.shape('bead', [0, 1.45, 0.061], [0.268, 0.309, 0.26], '#765043')
  b.shape('bead', [0, 1.536, 0.04], [0.311, 0.274, 0.338], light ? '#25282d' : '#dad7c6', 'shiny')
  b.shape('bead', [0, 1.481, 0.16], [0.289, 0.117, 0.147], '#142b39', 'shiny')
  for (const s of [-1, 1]) {
    b.beam([s * 0.165, 1.27, -0.023], [s * 0.229, 1.052, 0.146], 0.061, jacket, 'matte')
    b.beam([s * 0.229, 1.052, 0.146], [s * 0.269, 1.033, 0.395], 0.046, jacket, 'matte')
    b.beam([s * 0.139, 0.802, -0.129], [s * 0.254, 0.625, 0.215], 0.098, '#232c36', 'matte')
    b.beam([s * 0.254, 0.625, 0.215], [s * 0.194, 0.33, 0.041], 0.072, '#222932', 'matte')
    b.box(s * 0.205, 0.294, 0.119, 0.129, 0.082, 0.24, '#333432')
  }
}
function streetUsers(b: Draw, evening: boolean) {
  for (const car of observed.stationary) {
    if ((car.view === 'tower') !== evening) continue
    b.at(car.x, 0.079, car.z, car.heading + pi / 2, () => sedan(b, car.color, false))
  }
  if (evening) return
  for (const { x, lane, kind, uv } of observed.day) {
    const a = Math.atan2(2, bridgeLine(x + 1) - bridgeLine(x - 1)) + (lane > 0 ? 0 : pi)
    b.at(x, riseAt(x) + 0.057, bridgeLine(x) + lane, a, () => {
      // Match the local gradient so both wheels remain on the deck.
      const slope = Math.atan2(riseAt(x + 1) - riseAt(x - 1), 2)
      b.transform.multiply(new T.Matrix4().makeRotationX(-Math.sign(lane) * slope))
      if (kind === 'car') sedan(b, '#bdc4c1', false)
      else scooter(b, [396, 329, 230, 252].includes(uv[0]))
    })
  }
}

export function StreetTraffic({ evening }: { evening: boolean }) {
  return <Model make={(b) => streetUsers(b, evening)} deps={[evening]} />
}
