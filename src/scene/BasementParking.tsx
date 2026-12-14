import { parkedCar } from './StreetTraffic'
import { Model, pi } from './kit'
import { level } from '../model'
export function BasementParking({ floor, cut }: { floor: number; cut: boolean }) {
  return (
    <Model
      deps={[floor, cut]}
      make={(b) => {
        b.box(0, -0.2, 0, 64, 0.4, 52, '#a3a3a1')
        for (const s of [-1, 1]) {
          b.wall(s * 32, 1.92, 0, 0.22, 3.84, 52, '#acb2b2')
          b.wall(0, 1.92, s * 26, 64, 3.84, 0.22, '#a4acae')
          b.at(0, 0, 0, s === 1 ? 0 : pi, () => {
            for (let j = -10; j <= 10; j++) {
              const x = j * 2.9
              b.box(x - 1.44, 0.011, -22.76, 0.061, 0.02, 5.86, '#f4f1d9')
              b.box(x, 0.011, -19.87, 2.84, 0.02, 0.062, 'white')
              if (j % 3 !== 0) parkedCar(b, x, 0.035, -22.6, 0, j + 11)
              if (j < -4) {
                for (const t of [-1, 1])
                  b.wall(x + t * 1.3, 1.72, -22.6, 0.11, 3.44, 0.38, '#455864', 'metal')
                b.box(x, 1.78, -22.6, 2.79, 0.132, 4.94, '#7c9199', 'metal')
                if (j % 2 === 0) parkedCar(b, x, 1.86, -22.57, 0, j + 13)
              }
            }
            for (let x = -28; x <= 28; x += 8) {
              b.wall(x, 1.88, -13, 0.77, 3.76, 0.74, '#929b9e')
              for (let j = 0; j < 8; j++)
                b.box(x, 0.31 + j * 0.136, -13, 0.789, 0.136, 0.768, j % 2 ? '#232826' : '#ffbf25')
              b.sign(
                level(floor) + ' ' + (s === 1 ? 'A' : 'B'),
                x,
                2.12,
                -12.61,
                0.74,
                0.54,
                '#16394c',
                'white',
              )
              if (!cut) b.box(x, 3.43, -13, 4, 0.072, 0.24, 'white', 'lit#c9edff')
            }
            for (let x = -10; x <= 10; x += 2.95) parkedCar(b, x, 0, -10.25, pi, Math.abs(Math.round(x)))
            for (let i = -4; i <= 4; i++) {
              b.at(-24.2, 0, i * 3.43, pi / 2, () => {
                b.wall(0, 0.71, 0, 0.51, 1.42, 0.46, '#e2e3e3')
                b.box(0, 1.2, 0.24, 0.4, 0.32, 0.044, '#1b383d')
                b.sign('EV', 0, 1.2, 0.27, 0.32, 0.25, '#19303a', '#77f9be')
                b.box(0, 1.45, 0, 0.51, 0.05, 0.44, 'white', 'lit#4af2b7')
                for (let j = 0; j < 4; j++)
                  b.shape('ring', [0.23, 0.69, 0.27 + j * 0.036], [0.42, 0.85, 0.44], '#252834')
                b.box(0, 0.016, 3.25, 2.66, 0.027, 5, '#40846f')
                if (i % 3 === 0) parkedCar(b, 0, 0.032, 3.25, 0, i + 9)
              })
            }
            if (!cut) {
              b.box(0, 3.96, 0, 64, 0.15, 52, '#727879')
              for (let i = 0; i < 4; i++) {
                b.box(0, 3.41, -7 - i * 5.5, 64, 0.41, 0.81, '#778182', 'metal')
                for (let j = 0; j < 4; j++)
                  b.box(0, 3.59, -6 - i * 5.5 + j * 0.126, 64, 0.13, 0.111, j % 2 ? '#9d4237' : '#727b88')
              }
            }
          })
        }
      }}
    />
  )
}
