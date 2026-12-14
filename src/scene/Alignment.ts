import site from './mapped.json'
const side = (...ids: number[]) =>
  ids.flatMap((id) => site.lines.find((line) => line.id === id)!.path).sort((a, b) => a[0] - b[0])
const north = side(732231389, 321564423)
const south = side(886167519, 1531738346, 321564421)
function interpolate(path: number[][], x: number) {
  const i = path.findIndex(([u]) => u >= x)
  if (i < 0) return path[path.length - 1][1]
  if (i === 0) return path[0][1]
  const [u, v] = path[i - 1],
    [r, s] = path[i]
  return v + ((s - v) * (x - u)) / (r - u)
}
export const bridgeLine = (x: number) => (interpolate(north, x) + interpolate(south, x)) / 2
// Average the carriageway starts, then measure along the horizontal centreline.
export const start = (132.9 + 133.43) / 2
export const sections = [-424, -101, -49, 52, start, 299, 638, 662, 687, 709, 731, 751, 773]
let remaining = 885.7
for (let i = sections.indexOf(start) + 1; i < sections.length; i++) {
  const a = sections[i - 1],
    b = sections[i]
  remaining -= Math.hypot(b - a, bridgeLine(b) - bridgeLine(a))
}
export const end = 773 + remaining / Math.hypot(1, (bridgeLine(1100) - bridgeLine(773)) / 327)
sections.push(end)
// Vertical clearance and transitions are schematic.
export const riseAt = (x: number) =>
  Math.min(1, Math.max(0, Math.min((x - start) / (299 - start), (end - x) / (end - 715)))) * 12.35
