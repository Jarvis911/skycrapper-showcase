import * as T from 'three'

// Convert midtones measured in sRGB to scene-linear estimates at unit
// exposure. The two colour matrices and rational curve follow Three.js.
// This is a display match, not a physical luminance measurement.
const first = new T.Matrix3().set(
  .59719, .35458, .04823,
  .076, .90834, .01566,
  .0284, .13383, .83777,
).invert()
const last = new T.Matrix3().set(
  1.60475, -.53108, -.07367,
  -.10208, 1.10813, -.00605,
  -.00327, -.07276, 1.07602,
).invert()
export function observedLight([r, g, b]: number[]) {
  const value = new T.Color().setRGB(r / 255, g / 255, b / 255, T.SRGBColorSpace).applyMatrix3(last)
  function decode(v: number) {
    v = T.MathUtils.clamp(v, 0, .96)
    const a = 1 - .983729 * v, k = .0245786 - .432951 * v, d = -.000090537 - .238081 * v
    return (Math.sqrt(k * k - 4 * a * d) - k) * .3 / a
  }
  return new T.Color().setRGB(decode(value.r), decode(value.g), decode(value.b)).applyMatrix3(first)
}
