import * as T from 'three'
import bands from './window-bands.json'

// Small categorical table. Rows run from the bottom to the top of
// each photographed wall. No texture or source pixels are stored.
const entries = Object.entries(bands)
const width = Math.max(...entries.map(([, q]) => q.levels[0].length))
const height = entries.reduce((n, [, q]) => n + q.levels.length, 0) + 1
const bytes = new Uint8Array(width * height)
const windows = new Map<string, T.Vector4>()
let row = 1
for (const [key, q] of entries) {
  const columns = q.levels[0].length
  windows.set(key, new T.Vector4(columns, q.levels.length, row, height))
  for (const group of q.levels) {
    for (let c = 0; c < columns; c++) bytes[row * width + c] = '-012345678abcde'.indexOf(group[c])
    row++
  }
}
export const windowBands = new T.DataTexture(bytes, width, height, T.RedFormat)
windowBands.magFilter = windowBands.minFilter = T.NearestFilter
windowBands.needsUpdate = true
const unknown = new T.Vector4(1, 1, 0, height)
export const bandRange = (key?: string, section?: 'upper' | 'arcade') => {
  const full = windows.get(key ?? '')
  if (!full) return unknown
  if (!section) return full
  // One row belongs to the recessed store windows. The remaining three
  // rows sit on the full-width plane above the soffit.
  return new T.Vector4(
    full.x,
    section === 'upper' ? full.y - 1 : 1,
    full.z + (section === 'upper' ? 1 : 0),
    height,
  )
}
export const bandWidth = width
