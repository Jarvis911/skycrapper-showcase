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
        b.wall(0, 1.3, 9, 8, 2.6, 0.25, '#b59774', 'wood')
        b.wall(0, 0.51, 11.5, 8, 1.02, 1.01, '#766345', 'wood')
        b.box(0, 1.08, 11.5, 8.2, 0.12, 1.14, 'white', 'marble')
        b.box(0, 3.32, 10.26, 9, 0.16, 3.93, '#625341', 'wood')
        for (const x of [-3.87, 3.87]) b.cyl(x, 1.64, 11.63, 0.091, 3.27, '#927957', 'metal')
        b.sign('SKY TERRACE CAFÉ', 0, 2.83, 12, 5.24, 0.77)
        espresso(b, -1.7, 1.15, 11.6)
        for (let j = -3; j <= 3; j++) {
          b.cyl(j, 1.24, 11.5, 0.068, 0.18, 'white')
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
