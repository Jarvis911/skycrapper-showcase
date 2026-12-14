import facades from '../scene/facade-photos.json'
import profile from '../scene/bridge-photo.json'
import photos from '../scene/photography.json'
export const frames = {
  tower: photos.tower,
  corner: photos.corner,
  elevation: photos.elevation,
  ...facades,
  profile,
}
export type Frame = keyof typeof frames
export const lensShift = (key: Frame) => {
  const shot = frames[key]
  return 'shift' in shot ? shot.shift : 0
}
export const horizontalScale = (key: Frame) => {
  const shot = frames[key]
  return 'stretch' in shot ? shot.stretch : 1
}
export const photoPublisher = (key: Frame) =>
  key === 'profile'
    ? 'Wikimedia Commons'
    : key === 'front' || key === 'diagonal'
      ? 'Maison Office'
      : 'The Hallmark'
export const frameFor = (key: string) => (Object.hasOwn(frames, key) ? (key as Frame) : null)
export function framing(key: Frame, width: number, height: number) {
  const photo = frames[key]
  const scale = Math.min(
    height / photo.height,
    width / (key === 'corner' ? 810 : key === 'front' || key === 'diagonal' ? 820 : 630),
  )
  const offset =
    width / height < 0.96 && key === 'tower'
      ? -101 * scale
      : width / height < 0.96 && key === 'profile'
        ? 185 * scale
        : width / height < 0.96 && (key === 'front' || key === 'diagonal')
          ? 90 * scale
          : 0
  return {
    scale,
    offset,
    left: width / 2 - offset - (photo.width * scale) / 2,
    top: (height - photo.height * scale) / 2,
  }
}

// Coordinates in the original calibration grid, before applying viewport crop.
export function projectPoint(key: Frame, [a, b, c]: number[]) {
  const {
    camera: [x, y, z, t, f, h],
    width,
  } = frames[key]
  const dx = a - x,
    dz = c - z
  const d = dx * Math.cos(t) + dz * Math.sin(t)
  const scale = f / d
  return [
    width / 2 + lensShift(key) + horizontalScale(key) * scale * (dz * Math.cos(t) - dx * Math.sin(t)),
    h + scale * (y - b),
  ]
}
