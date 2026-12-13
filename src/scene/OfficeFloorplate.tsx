import type { Layout } from '../model'
import { type Draw, Model, pi } from './kit'
import {
  chair,
  espresso,
  faucet,
  lounge,
  microwave,
  planter,
  sofa,
  station,
  stool,
  tree,
} from './FurnitureLibrary'
import { glazing } from './LobbyAndElevators'
import { restroomWC } from './RestroomWC'
const dark = '#23313d',
  steel = '#9ca8b1'
function meeting(b: Draw, x: number, width: number, j: number) {
  b.at(x, 0, -15.2, 0, () => {
    const half = width / 2
    for (const s of [-1, 1]) {
      b.wall(s * half, 1.36, 0, 0.09, 2.72, 9, '#add7e5', 'glass')
      b.wall(s * (half / 2 + 0.44), 1.36, 4.52, half - 0.88, 2.72, 0.075, '#b8d2dd', 'glass')
      b.box(s * (half / 2 + 0.44), 1.31, 4.52, half - 0.88, 0.38, 0.08, 'white', 'frost')
      b.box(s * 0.9, 1.36, 4.53, 0.037, 2.72, 0.12, dark)
    }
    b.wall(0, 1.35, -4.31, width, 2.7, 0.21, j === 0 ? '#496066' : '#b4a691', 'wood')
    b.wall(0, 0.77, 0.11, width * 0.63, 0.084, 1.68, 'white', 'wood')
    for (const s of [-1, 1]) {
      b.box(s * width * 0.23, 0.38, 0.12, 0.22, 0.75, 1.07, dark)
      b.box(s * 1.14, 0.82, 0, 0.41, 0.024, 0.17, steel, 'metal')
      const n = Math.floor(width * 0.48)
      for (let k = 0; k < n; k++)
        chair(b, (k - (n - 1) * 0.5) * 1.16, 0.11 + 1.39 * s, s === 1 ? pi : 0, true)
    }
    b.box(0, 1.49, -4.13, 1.93, 1.12, 0.09, dark)
    b.sign('H A L L M A R K', 0, 1.49, -4.07, 1.87, 1.06, '#213a49', 'white')
    b.box(0, 2.13, -4.05, 0.52, 0.065, 0.069, dark)
    b.orb(0, 2.13, -4, 0.068, 0.064, 0.036, '#7c98ab')
    b.box(-2.82, 1.34, -4.12, 2.09, 1.25, 0.08, 'white', 'shiny')
    b.sign(j === 0 ? 'BOARDROOM' : 'MEETING 0' + j, 2.06, 1.34, 4.57, 1.7, 0.28)
  })
}
function phone(b: Draw, x: number, z: number) {
  b.at(x, 0, z, pi / 2, () => {
    for (const s of [-1, 1]) b.wall(s * 0.777, 1.16, 0, 0.11, 2.32, 1.45, '#38616a')
    b.wall(0, 1.16, -0.68, 1.57, 2.32, 0.091, '#769296')
    b.box(0, 2.31, 0, 1.57, 0.07, 1.44, '#31565f')
    b.at(-0.74, 0, 0.69, -1.15, () => {
      b.wall(0.72, 1.14, 0, 1.44, 2.28, 0.05, '#afd3df', 'glass')
      b.cyl(1.23, 1, 0.05, 0.023, 0.37, steel, 'metal')
    })
    b.box(0, 1.08, -0.43, 1.37, 0.067, 0.42, '#d3b48b', 'wood')
    stool(b, 0.21, 0.23)
    b.shape('ring', [0, 2.02, -0.597], [0.36, 0.36, 0.34], dark, 'metal')
    for (let i = 0; i < 4; i++)
      b.shape('box', [0, 2.02, -0.6], [0.32, 0.03, 0.02], dark, 'matte', [0, 0, (i * pi) / 4])
  })
}
function pantry(b: Draw) {
  b.at(-24, 0, -3, pi / 2, () => {
    b.wall(0, 0.48, 0, 8, 0.96, 0.9, '#d8bc95', 'wood')
    b.box(0, 0.99, 0, 8.15, 0.09, 0.96, 'white', 'marble')
    for (let j = -3; j <= 3; j++) {
      b.wall(j, 2.12, -0.1, 0.974, 0.78, 0.58, '#e8e6da')
      b.box(j, 0.83, 0.465, 0.41, 0.025, 0.045, steel, 'metal')
      b.box(j, 1.79, 0.21, 0.48, 0.023, 0.031, steel, 'metal')
    }
    b.box(-1, 1.045, 0.03, 0.94, 0.026, 0.56, steel, 'metal')
    b.box(-1, 1.062, 0.03, 0.79, 0.021, 0.49, '#516773', 'metal')
    faucet(b, -1, 1.04, -0.26)
    espresso(b, 1, 1.03, 0)
    microwave(b, 2.42, 1.03, 0)
    b.wall(-4.71, 1.12, 0, 1.23, 2.24, 1, steel, 'metal')
    b.box(-4.34, 1.39, 0.51, 0.041, 0.91, 0.099, dark)
    b.wall(4.56, 0.62, 0, 0.61, 1.24, 0.72, 'white')
    b.cyl(4.56, 1.52, 0, 0.24, 0.52, '#81b2cb', 'shiny')
    b.wall(0, 0.51, 3, 6, 1.02, 1.04, '#62797d')
    b.box(0, 1.03, 3, 6.1, 0.12, 1.22, 'white', 'marble')
    for (let j = -2; j <= 2; j++) stool(b, j, 4.01)
  })
}
function ceiling(b: Draw) {
  for (let x = -24; x < 25; x += 2)
    for (let z = -19; z < 20; z += 2) {
      b.box(x, 2.81, z, 1.994, 0.12, 1.994, '#e4e6e6')
      if ((x % 4 === 0 && z % 4 === 1) || (x % 4 !== 0 && z % 4 === -1))
        b.box(x, 2.739, z, 1.26, 0.024, 0.44, 'white', 'lit#fff9ee')
      else if (x % 6 === 0)
        for (let k = -1; k <= 1; k++) b.box(x, 2.738, z + k * 0.061, 1.43, 0.03, 0.035, '#69747b')
      else if (z % 5 === 0) {
        b.cyl(x, 2.725, z, 0.077, 0.061, 'white')
        b.cyl(x, 2.69, z, 0.025, 0.026, x % 4 ? '#bf4741' : steel)
      }
    }
}
export function OfficeFloorplate({ layout, cut }: { layout: Layout; cut: boolean }) {
  return (
    <>
      <Model
        make={(b) => {
          b.box(0, -0.28, 0, 50, 0.45, 40, '#d4d4d4')
          for (let x = -22.5; x <= 23; x += 5)
            for (let z = -17.5; z < 20; z += 5)
              b.box(x, -0.035, z, 5, 0.07, 5, 'white', layout === 'Bare Shell' ? 'stone' : 'carpet')
          glazing(b, 50, 40, 2.75)
          if (!cut) ceiling(b)
          restroomWC(b)
          if (layout === 'Bare Shell') return
          meeting(b, -16, 16, 0)
          meeting(b, -2.5, 11, 1)
          meeting(b, 8.5, 11, 2)
          pantry(b)
          for (let j = 0; j < 4; j++) phone(b, -23.8, 4 + j * 1.94)
          for (const s of [-1, 1]) {
            lounge(b, s * 19.49, 15.4)
            for (const j of [7, 17]) {
              b.cyl(s * 15, 0.37, j, 0.38, 0.75, '#d2d0c5', 'stone', true)
              tree(b, s * 15, 0.75, j, 1.74)
            }
            planter(b, s * 14.8, 0, 11.93, 1.08, 4)
          }
          if (layout === 'Co-working') {
            for (const s of [-1, 1])
              for (let j = 0; j < 3; j++) {
                const x = s * (3 + j * 4.4)
                b.cyl(x, 0.4, 15.3, 0.13, 0.8, dark)
                b.cyl(x, 0.82, 15.3, 1.21, 0.081, 'white', 'wood', true)
                for (let k = 0; k < 5; k++) b.at(x, 0, 15.3, k * pi * 0.4, () => chair(b, 0, 1.47, pi))
              }
            sofa(b, 20, 6)
          } else
            for (let i = 0; i < 3; i++)
              for (const s of [-1, 1]) station(b, 18 + i * 1.78, 7 + s * 0.444, s === 1 ? 0 : pi)
        }}
        deps={[cut, layout]}
      />
      {layout !== 'Bare Shell' &&
        [9.8, ...(layout === 'Fitted Office' ? [15.1] : [])].map((z) => (
          <Model
            key={z}
            make={(b) => {
              for (const side of [-1, 1])
                for (let i = 0; i < 7; i++)
                  for (const s of [-1, 1])
                    station(b, side * (2.11 + 1.74 * i), z + s * 0.44, s === 1 ? 0 : pi)
            }}
          />
        ))}
    </>
  )
}
