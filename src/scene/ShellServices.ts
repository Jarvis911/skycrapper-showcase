import { type Draw, pi } from './kit'
// Typical handover condition in the owner's photographs. The ceiling is
// left open to the slab, with foil-jacketed air runs on trapeze supports.
export function services(b: Draw) {
  const pipe = '#a31f17',
    steel = '#82878a'
  b.box(0, 4.04, 0, 50, 0.19, 40, '#aaa99f', 'stone')
  for (const side of [-1, 1]) {
    b.at(0, 0, 0, side === 1 ? 0 : pi, () => {
      b.box(0, 3.539, 19.85, 50, 0.792, 0.28, '#434745', 'metal')
      for (let j = 0; j <= 10; j++) {
        const x = j * 4.8 - 24
        b.box(x, 3.813, 10, 0.36, 0.34, 20, '#aaa9a4', 'stone')
        b.beam([x + 0.72, 3.273, 0], [x + 0.72, 3.273, 18.78], 0.038, pipe, 'matte')
        for (const z of [2, 7.65, 12.74, 17.52]) {
          b.cyl(x + 0.72, 3.101, z, 0.021, 0.36, pipe)
          b.cyl(x + 0.72, 2.932, z, 0.047, 0.022, '#733533', 'metal')
          b.cyl(x + 0.72, 3.61, z, 0.011, 0.69, steel)
          b.box(x + 0.72, 3.22, z, 0.139, 0.023, 0.066, steel, 'metal')
        }
        if (j % 2 === 0 && j > 0 && j < 10) {
          b.box(x, 3.368, 10, 0.932, 0.475, 16.78, '#c1c3c1', 'foil')
          for (let z = 2; z < 19; z += 1.84) b.box(x, 3.368, z, 0.955, 0.5, 0.055, '#989d9a', 'steel')
          b.box(x, 3.12, 17.54, 1.136, 0.351, 1.13, '#b4b9bc', 'foil')
          for (let k = 0; k < 5; k++)
            b.box(
              x,
              2.94 - 0.02 * k,
              17.54,
              1.085 - 0.164 * k,
              0.03,
              1.085 - 0.164 * k,
              k % 2 ? '#555d61' : '#d6dbdb',
            )
        }
      }
      for (const z of [9.6, 14.8]) {
        b.beam([-24.94, 3.034, z + 1.5], [24.94, 3.034, z + 1.5], 0.062, pipe, 'matte')
        b.beam([-24.94, 3.585, z - 1.67], [24.94, 3.585, z - 1.67], 0.041, steel)
        b.box(0, 3.187, z, 48.2, 0.478, 1.278, '#babec1', 'foil')
        for (let j = 0; j <= 24; j++) {
          const x = j * 2 - 24
          b.box(x, 3.187, z, 0.068, 0.498, 1.316, '#b5babb', 'steel')
          b.box(x, 2.909, z, 0.052, 0.047, 1.55, steel, 'metal')
          for (const s of [-1, 1]) b.cyl(x, 3.427, z + 0.704 * s, 0.01, 1.066, steel, 'metal')
          b.beam([x, 3.034, z + 1.5], [x + 0.136, 3.034, z + 1.5], 0.079, '#6c372e')
          if (j % 2 === 1) {
            b.box(x, 2.893, z - 1.4, 1.279, 0.107, 0.558, '#8b9292', 'metal')
            b.box(x, 2.834, z - 1.4, 1.216, 0.017, 0.506, 'white', 'lit#e4faff')
            for (const s of [-1, 1]) b.cyl(x + 0.539 * s, 3.4, z - 1.4, 0.009, 1.024, '#616666')
          }
        }
      }
      for (const s of [-1, 1]) {
        b.wall(s * 21.5, 1.985, 5.94, 0.723, 3.97, 0.892, '#efece1')
        b.box(s * 21.5, 0.061, 5.94, 0.736, 0.121, 0.907, '#8f9392')
        b.shade(s * 21.5, 0, 5.94, 3.7, 3.77)
        b.wall(s * 13.918, 1.969, 0, 1.226, 3.94, 10.33, '#eeece6')
        b.at(s * 13.93, 0, 5.51, 0, () => {
          b.cyl(0, 0.338, 0, 0.089, 0.589, '#b91d14', 'shiny')
          b.orb(0, 0.647, 0, 0.186, 0.098, 0.186, pipe)
          b.box(0, 0.715, 0, 0.171, 0.033, 0.035, '#362327', 'metal')
          b.beam([0, 0.702, 0], [0.131, 0.5, 0], 0.02, '#312824')
          b.beam([0.131, 0.5, 0], [0.122, 0.165, 0], 0.019, '#312824')
          b.box(0, 0.439, 0.087, 0.086, 0.135, 0.008, '#efeadc')
        })
      }
      b.box(0, 3.303, 1.3, 26.6, 1.287, 7.63, '#f1eee8')
    })
  }
}
