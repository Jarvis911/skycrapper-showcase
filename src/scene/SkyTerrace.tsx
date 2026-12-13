import { espresso, lounge, planter, stool, tree } from './FurnitureLibrary'
import { sides } from './HallmarkExterior'
import { Model, pi, random } from './kit'
export function SkyTerrace() {
  return (
    <Model
      make={(b) => {
        const r = random(773)
        b.box(0, -0.32, 0, 64, 0.57, 52, '#a49b8c')
        for (let x = -30; x < 32; x += 4)
          for (let z = -24; z < 26; z += 4)
            b.box(
              x,
              -0.05,
              z,
              4,
              0.1,
              4,
              'white',
              Math.abs(x) === 14 || Math.abs(z) === 8 ? 'stone' : 'wood',
            )
        sides(
          64,
          52,
          (span) => {
            b.wall(0, 0.62, 0, span, 1.24, 0.06, '#b5ced7', 'glass')
            b.box(0, 1.24, 0, span, 0.046, 0.08, '#b5baba', 'metal')
            for (let x = -span / 2 + 4; x < span / 2; x += 8) {
              planter(b, x, 0, -2.4, 6, 2)
              tree(b, x, 0.64, -2.4, 2.3 + r() * 3.7, true, x % 3 === 0)
              b.cyl(x, 0.73, -1.55, 0.12, 0.08, 'white', 'lit#ffde9e')
              for (let i = 0; i < 27; i++) {
                const tx = x + (r() - 0.5) * 5.45
                b.beam(
                  [tx, 0.66, -2],
                  [tx + r() * 0.32, 0.92 + r() * 0.78, -1.5],
                  0.023,
                  '#95aa58',
                  'matte',
                )
              }
            }
          },
          b,
        )
        for (const x of [-21, 21])
          for (const z of [-15, 0, 15]) {
            lounge(b, x, z)
            b.cyl(x + 1.74, 1.6, z - 2, 0.052, 3.2, '#66635c', 'metal')
            b.shape('cone', [x + 1.74, 3.22, z - 2], [5.43, 0.71, 5.43], '#fff4ce')
            for (let j = 0; j < 8; j++)
              b.at(x + 1.74, 0, z - 2, (j * pi) / 4, () =>
                b.beam([0, 3.45, 0], [0, 2.88, 2.64], 0.028, '#c6b393'),
              )
          }
        b.wall(0, 1.59, 9, 8, 3.18, 0.25, '#35544a')
        b.shade(0, 0.001, 11.1, 14.36, 6.8)
        for (let i = -38; i <= 38; i++)
          b.box(i * 0.104, 0.543, 12.027, 0.063, 0.936, 0.06, '#dab991', 'wood')
        b.box(0, 1.01, 12.047, 7.97, 0.022, 0.02, 'white', 'lit#ffcb7d')
        b.box(0, 0.096, 12.05, 7.97, 0.087, 0.023, '#b79456', 'metal')
        for (const side of [-1, 1]) {
          for (const y of [1.12, 1.78, 2.44]) {
            b.box(2.56 * side, y, 9.38, 2.52, 0.066, 0.49, '#c2a271', 'wood')
            b.box(2.56 * side, y - 0.033, 9.59, 2.42, 0.023, 0.02, 'white', 'lit#ffd791')
            for (let i = 0; i < 11; i++) {
              const x = side * (1.49 + i * 0.207)
              b.cyl(
                x,
                y + 0.186,
                9.37,
                0.079,
                0.3,
                ['#89513b', '#466759', '#debe99'][Math.floor(i / 3) % 3],
                'shiny',
              )
              b.cyl(x, y + 0.36, 9.37, 0.067, 0.05, '#b79968', 'metal')
              b.cyl(x, y + 0.18, 9.37, 0.081, 0.117, '#f9e7ba')
            }
          }
          for (const x of [1.22, 2.89]) {
            b.cyl(x * side, 2.814, 11.48, 0.009, 0.92, '#78593e', 'metal')
            b.shape('cone', [x * side, 2.368, 11.48], [0.37, 0.23, 0.37], '#b58f62', 'metal')
            b.orb(x * side, 2.244, 11.48, 0.16, 0.16, 0.16, 'white', 'lit#ffd591')
          }
        }
        b.box(0, 1.96, 9.211, 2.43, 1.56, 0.06, '#bc9766', 'metal')
        b.box(0, 1.96, 9.25, 2.364, 1.49, 0.04, '#192c28')
        ;['Cà phê sữa đá', 'Coconut coffee', 'Peach iced tea'].forEach((v, i) =>
          b.sign(v, 0, 2.31 - i * 0.35, 9.29, 1.73, 0.25, '#192c28', '#f5ebd7'),
        )
        for (let i = 0; i < 19; i++)
          b.box((i - 9) * 0.45, 3.176, 10.26, 0.063, 0.12, 3.85, '#c39f72', 'wood')
        b.wall(0, 0.51, 11.5, 8, 1.02, 1.01, '#766345', 'wood')
        b.box(0, 1.08, 11.5, 8.2, 0.12, 1.14, 'white', 'marble')
        b.box(0, 3.32, 10.26, 9, 0.16, 3.93, '#625341', 'wood')
        for (const x of [-3.87, 3.87]) b.cyl(x, 1.64, 11.63, 0.091, 3.27, '#927957', 'metal')
        b.box(0, 2.993, 12.178, 5.31, 0.591, 0.095, '#be9c65', 'metal')
        b.sign('SKY TERRACE CAFÉ', 0, 2.993, 12.232, 5.24, 0.54, '#1a3833', '#ffedc6')
        espresso(b, -1.7, 1.15, 11.6)
        for (let j = -3; j <= 3; j++) {
          if (j === -2 || j === 0 || j === 2) {
            b.cyl(j, 1.24, 11.5, 0.068, 0.18, 'white')
            b.cyl(j, 1.329, 11.5, 0.059, 0.006, '#563021')
            b.cyl(j, 1.15, 11.5, 0.106, 0.015, 'white', 'shiny')
          } else {
            b.cyl(j, 1.261, 11.47, 0.124, 0.242, '#d3bea1', 'stone')
            tree(b, j, 1.38, 11.47, 0.44, false, true)
          }
          if (j !== 0) stool(b, j, 12.65)
        }
        for (let x = -9; x <= 9; x += 6) {
          b.cyl(x, 0.44, -14, 0.16, 0.88, '#5b4e45')
          b.cyl(x, 0.91, -14, 1.26, 0.09, 'white', 'wood', true)
          for (let i = 0; i < 6; i++) b.at(x, 0, -14, (i * pi) / 3, () => stool(b, 0, 1.56))
        }
      }}
    />
  )
}
