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
          for (let k = 0; k < 9; k++) {
            b.shape('bevel', [x, 3.381, 2.48 + k * 1.84], [1.15, 0.538, 1.87], '#c8cdcb', 'foil')
            b.box(x, 3.108, 2.48 + k * 1.84, 0.053, 0.018, 1.84, '#838784', 'steel')
          }
          for (let z = 2; z < 19; z += 1.84) b.box(x, 3.368, z, 1.18, 0.591, 0.055, '#989d9a', 'steel')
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
      for (const z of [9.6, 14.29]) {
        b.beam([-24.94, 3.034, z + 1.5], [24.94, 3.034, z + 1.5], 0.062, pipe, 'matte')
        b.beam([-24.94, 3.585, z - 1.67], [24.94, 3.585, z - 1.67], 0.041, steel)
        // Each lap of the vapour barrier has its own creases and folded seams.
        for (let j = 0; j < 24; j++) {
          const x = 2 * j - 23
          b.shape(
            'bevel',
            [x, 3.201, z],
            [2.033, 0.552, 1.729],
            j % 3 === 1 ? '#c3cbcb' : '#d6d8d6',
            'foil',
            [0, (j % 2) * pi, 0],
          )
          for (const s of [-1, 1]) {
            b.box(x, 2.924, z + s * 0.743, 2, 0.016, 0.034, '#9da6a3', 'steel')
            b.box(x, 3.301, z + s * 0.862, 2, 0.056, 0.014, '#999d9f', 'steel')
          }
          if (j % 3 === 1) {
            b.box(x, 2.917, z, 0.836, 0.043, 0.65, '#283338', 'metal')
            for (let i = -6; i <= 6; i++)
              b.box(x, 2.885, z + 0.048 * i, 0.819, 0.043, 0.018, '#bfc6c7', 'steel')
          }
        }
        // Parallel cable basket and insulated water lines above the light rafts.
        for (let k = 0; k < 4; k++)
          b.beam(
            [-24.88, 3.48, z - 1.16 - k * 0.107],
            [24.88, 3.48, z - 1.16 - k * 0.107],
            0.047,
            k === 3 ? '#366975' : steel,
            'steel',
          )
        for (const s of [-1, 1]) b.box(0, 3.39, z - 1.335 + s * 0.235, 49.62, 0.144, 0.023, steel, 'steel')
        for (let k = -24; k < 25; k += 0.38) b.box(k, 3.321, z - 1.335, 0.026, 0.025, 0.462, steel, 'metal')
        for (let j = 0; j <= 24; j++) {
          const x = j * 2 - 24
          b.box(x, 3.198, z, 0.068, 0.594, 1.769, '#b5babb', 'steel')
          b.box(x, 2.909, z, 0.052, 0.047, 1.99, steel, 'metal')
          for (const s of [-1, 1]) b.cyl(x, 3.427, z + 0.948 * s, 0.01, 1.066, steel, 'metal')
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
        b.at(s * 10.83, 0, 8.564, 0, () => {
          b.cyl(0, 0.338, 0, 0.089, 0.589, '#b91d14', 'shiny')
          b.orb(0, 0.647, 0, 0.186, 0.098, 0.186, pipe)
          b.box(0, 0.715, 0, 0.171, 0.033, 0.035, '#362327', 'metal')
          b.beam([0, 0.702, 0], [0.131, 0.5, 0], 0.02, '#312824')
          b.beam([0.131, 0.5, 0], [0.122, 0.165, 0], 0.019, '#312824')
          b.box(0, 0.439, 0.087, 0.086, 0.135, 0.008, '#efeadc')
        })
      }
      // Service doors and illuminated escape markers along the core.
      for (const x of [-9.22, 9.22]) {
        b.box(x, 1.186, 8.257, 1.906, 2.372, 0.087, '#a7adaa', 'metal')
        for (const s of [-1, 1]) {
          b.box(x + s * 0.449, 1.153, 8.31, 0.881, 2.306, 0.037, '#e5e7df')
          b.box(x + s * 0.061, 1.054, 8.343, 0.068, 0.192, 0.028, '#848888', 'steel')
          b.beam([x + s * 0.062, 1.07, 8.394], [x + s * 0.203, 1.07, 8.394], 0.021, '#848884', 'metal')
          for (const y of [0.33, 1.1, 2.06]) b.cyl(x + s * 0.885, y, 8.344, 0.014, 0.082, steel, 'metal')
        }
        b.sign('EXIT', x, 2.524, 8.303, 0.44, 0.178, '#177b5b', '#fffdf3')
        b.shade(x, 0, 8.31, 3.4, 1.28)
      }
      for (const x of [-11.15, 0.42, 11.15]) {
        b.wall(x, 1.951, 19.21, 0.814, 3.91, 1.31, '#eff1eb')
        b.box(x, 0.054, 19.21, 0.826, 0.108, 1.325, '#98a4a3', 'steel')
        b.shade(x, 0.001, 19.21, 2.89, 3.64)
      }
      b.box(0, 3.303, 1.3, 26.6, 1.287, 7.63, '#f1eee8')
    })
  }
}
