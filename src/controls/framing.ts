import photos from '../scene/photography.json'
export const frames = { tower: photos.tower, corner: photos.corner, elevation: photos.elevation }
export type Frame = keyof typeof frames
export const frameFor = (key: string) => (Object.hasOwn(frames, key) ? (key as Frame) : null)
export function framing(key: Frame, width: number, height: number) {
  const photo = frames[key]
  const scale = Math.min(height / photo.height, width / (key === 'corner' ? 810 : 630))
  const offset = width / height < 0.96 && key === 'tower' ? -101 * scale : 0
  return {
    scale,
    offset,
    left: width / 2 - offset - (photo.width * scale) / 2,
    top: (height - photo.height * scale) / 2,
  }
}
