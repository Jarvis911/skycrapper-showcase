import { banks, deskX } from './Seating'
import { StudioTeam } from './StudioTeam'
import { windowLounge, indoorPlant } from './WindowLounge'
import { services } from './ShellServices'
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
import { restroomWC, VanityMirrors } from './RestroomWC'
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
    b.shade(0, 0.001, 0.11, width * 0.95, 4.7)
    for (const side of [-1, 1]) {
      for (let j = 0; j < 16; j++)
        b.box(side * (width * 0.5 - 0.1 - j * 0.096), 1.33, -4.147, 0.063, 2.66, 0.099, '#b18a61', 'wood')
      b.box(side * (width * 0.5 - 1.66), 1.33, -4.145, 0.023, 2.66, 0.05, 'white', 'lit#ffdb93')
      b.cyl(side * (width * 0.5 - 0.78), 0.34, -2.7, 0.34, 0.68, '#897862', 'stone')
      tree(b, side * (width * 0.5 - 0.78), 0.68, -2.7, 1.89, true, true)
    }
    b.wall(0, 1.35, -4.31, width, 2.7, 0.21, j === 0 ? '#496066' : '#b4a691', 'wood')
    b.shape('bevel', [0, 0.77, 0.11], [width * 0.63, 0.084, 1.68], '#dfc4ad', 'wood', [0, 0, 0], true)
    for (let k = -2; k <= 2; k++) {
      for (const side of [-1, 1]) {
        b.box(k * 1.12, 0.82, side * 0.46, 0.21, 0.01, 0.29, '#f9efdc', 'matte', false, 0.06 * k)
        b.cyl(k * 1.12 + 0.28, 0.917, side * 0.46, 0.048, 0.206, '#889a96', 'glass')
        b.cyl(k * 1.12 + 0.28, 0.862, side * 0.46, 0.046, 0.103, '#b4c6c9', 'shiny')
      }
    }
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
      b.box(j, 0.452, 0.459, 0.987, 0.81, 0.024, '#c6a68d', 'wood')
      b.box(j, 1.72, 0.12, 0.997, 0.025, 0.09, 'white', 'lit#ffdfaa')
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
  b.box(0, 2.89, -5, 50, 0.06, 30, '#545351')
  b.box(-5, 2.89, 15, 40, 0.06, 10, '#545351')
  for (let x = -24; x < 25; x += 2)
    for (let z = -19; z < 20; z += 2) {
      if (x > 15 && z > 10) continue
      b.box(x, 2.81, z, 1.986, 0.12, 1.986, '#f0efeb')
      if ((x % 4 === 0 && z % 4 === 1) || (x % 4 !== 0 && z % 4 === -1)) {
        b.box(x, 2.742, z, 1.32, 0.017, 0.48, '#968e85', 'metal')
        b.box(x, 2.728, z, 1.265, 0.018, 0.432, 'white', 'lit#fff9ee')
      } else if (x % 6 === 0)
        for (let k = -1; k <= 1; k++) b.box(x, 2.738, z + k * 0.061, 1.43, 0.03, 0.035, '#69747b')
      else if (z % 5 === 0) {
        b.cyl(x, 2.725, z, 0.077, 0.061, 'white')
        b.cyl(x, 2.69, z, 0.025, 0.026, x % 4 ? '#bf4741' : steel)
      }
    }
}
export function OfficeFloorplate({
  layout,
  cut,
  occupants,
}: {
  layout: Layout
  cut: boolean
  occupants: boolean
}) {
  return (
    <>
      {!cut && <VanityMirrors />}
      {occupants && !cut && layout !== 'Bare Shell' && <StudioTeam layout={layout} />}
      <Model
        make={(b) => {
          b.box(0, -0.28, 0, 50, 0.45, 40, '#d4d4d4')
          for (let x = -22.5; x <= 23; x += 5)
            for (let z = -17.5; z < 20; z += 5)
              b.box(x, -0.035, z, 5, 0.07, 5, 'white', layout === 'Bare Shell' ? 'screed' : 'carpet')
          glazing(b, 50, 40, layout === 'Bare Shell' ? 3.88 : 2.75)
          if (layout === 'Bare Shell') {
            if (!cut) services(b)
            restroomWC(b)
            return
          }
          if (!cut) {
            ceiling(b)
            for (const side of [-1, 1])
              for (const z of [9.8, 15.1]) {
                const x = side * 7.4
                b.box(x, 2.315, z, 11.91, 0.08, 0.127, '#343637', 'metal')
                b.box(x, 2.269, z, 11.81, 0.019, 0.107, 'white', 'lit#ffedc7')
                for (const t of [-5.5, 0, 5.5]) b.cyl(x + t, 2.537, z, 0.009, 0.436, '#464e51')
              }
          }
          restroomWC(b)
        }}
        deps={[cut, layout]}
      />
      <group name="fitOut">
        {layout !== 'Bare Shell' && (
          <Model
            make={(b) => {
              meeting(b, -16, 16, 0)
              meeting(b, -2.5, 11, 1)
              meeting(b, 8.5, 11, 2)
              pantry(b)
              for (const s of [-1, 1]) {
                for (let j = 0; j < 10; j++) {
                  const x = s * (2.34 + j * 1.11)
                  b.wall(x, 0.311, 18.99, 1.104, 0.622, 0.485, '#887c6e', 'wood')
                  b.box(x, 0.649, 18.99, 1.108, 0.051, 0.514, '#eae2cd', 'marble')
                  for (const side of [-1, 1])
                    b.box(x + side * 0.275, 0.33, 18.74, 0.538, 0.552, 0.022, '#dbd6c9')
                  if (j % 3 === 0) {
                    b.cyl(x, 0.777, 18.99, 0.121, 0.22, '#8b6f4a', 'metal')
                    tree(b, x, 0.89, 18.99, 0.52, false, true)
                  } else
                    for (let i = 0; i < 3; i++)
                      b.box(
                        x,
                        0.705 + i * 0.054,
                        18.94,
                        0.31,
                        0.049,
                        0.24,
                        ['#7c533d', '#c8c0af', '#323e43'][i],
                        'matte',
                        false,
                        i * 0.15,
                      )
                }
              }
              for (let j = 0; j < 4; j++) phone(b, -23.8, 4 + j * 1.94)
              windowLounge(b, cut)
              // Fluted panels line the lift core. Leave the three openings clear.
              for (const s of [-1, 1]) {
                for (const j of [1, 2, 3]) {
                  const x = s * (1.33 + 2.66 * j)
                  for (let k = -8; k <= 8; k++) {
                    b.box(x + k * 0.155, 1.358, 8.267, 0.117, 2.676, 0.064, '#b1977f', 'wood')
                  }
                  b.box(x, 2.68, 8.307, 2.63, 0.022, 0.057, 'white', 'lit#ffe4c0')
                  b.box(x, 0.072, 8.304, 2.653, 0.139, 0.062, '#4c433c', 'metal')
                }
                for (const z of [9.8, ...(layout === 'Fitted Office' ? [15.1] : [])]) {
                  b.box(s * 1.052, 0.413, z, 0.311, 0.827, 1.698, '#d0cec1', 'stone', true)
                  b.box(s * 1.052, 0.842, z, 0.327, 0.032, 1.722, '#42382c', 'metal')
                  for (let i = -4; i <= 4; i++) {
                    for (let j = 0; j < 5; j++)
                      b.at(s * 1.052, 0.847, z + i * 0.173, j * 2.4 + i * 0.62, () => {
                        const h = 0.231 + 0.084 * Math.sin(i * 1.8 + j)
                        b.shape(
                          'blade',
                          [0, h * 0.391, 0.082],
                          [0.109, h, 0.086],
                          ['#30482b', '#89a444', '#426b2e'][(i + j + 6) % 3],
                          'botanical',
                          [0.633, 0, 0.269],
                        )
                      })
                  }
                }
              }
              if (!cut) {
                for (let k = 0; k < 11; k++)
                  b.box(-0.224, 2.631, 11.734 + k * 0.155, 26.97, 0.213, 0.058, '#c39468', 'wood')
                for (let k = 0; k < 10; k++)
                  b.box(k * 1.38 + 0.62, 2.721, 18.223, 0.024, 0.054, 2.946, '#7d7b71', 'metal')
              }
              for (const s of [-1, 1]) {
                if (s < 0) lounge(b, s * 19.49, 15.4)
                for (const j of [7, 17]) {
                  indoorPlant(b, s * 15, j, 2.23)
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
        )}
        {layout !== 'Bare Shell' &&
          banks.slice(0, layout === 'Fitted Office' ? 2 : 1).map(({ z, front, back }) => (
            <Model
              key={z}
              make={(b) => {
                for (const side of [-1, 1])
                  for (let i = 0; i < 7; i++)
                    for (const s of [-1, 1])
                      station(
                        b,
                        side * deskX(i),
                        z + s * 0.44,
                        s === 1 ? 0 : pi,
                        false,
                        (s === 1 ? front : back).includes(i),
                      )
              }}
            />
          ))}
      </group>
    </>
  )
}
