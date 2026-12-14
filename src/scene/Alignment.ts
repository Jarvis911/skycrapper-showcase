import poles from './bridge-lamps.json'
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
const midpoint = (x: number) => (interpolate(north, x) + interpolate(south, x)) / 2
// Average the carriageway starts, then measure along the horizontal centreline.
export const start = (132.9 + 133.43) / 2
// The mapped poles give the boulevard median even where motor-vehicle
// centre lines shift toward the turning pockets.
const approach = [[-101, midpoint(-101)], ...poles.median, [start, midpoint(start)]]
export const bridgeLine = (x: number) => (x > -101 && x < start ? interpolate(approach, x) : midpoint(x))
export const sections = [-424, -101, -49, 52, start, 299, 638, 662, 687, 709, 731, 751, 773]
let remaining = 885.7
for (let i = sections.indexOf(start) + 1; i < sections.length; i++) {
  const a = sections[i - 1],
    b = sections[i]
  remaining -= Math.hypot(b - a, bridgeLine(b) - bridgeLine(a))
}
export const end = 773 + remaining / Math.hypot(1, (bridgeLine(1100) - bridgeLine(773)) / 327)
sections.push(end)
// Deck profile estimated from the side photograph. Blend the approaches
// into the level deck. Published length is measured in plan, not on grade.
export function grade(t: number) {
  const x = Math.max(0, Math.min(1, t))
  const e = 0.18
  if (x < e) return (x * x) / (2 * e * (1 - e))
  if (x > 1 - e) return 1 - (1 - x) ** 2 / (2 * e * (1 - e))
  return (x - e / 2) / (1 - e)
}
export const riseAt = (x: number) =>
  grade(Math.min((x - start) / (331 - start), (end - x) / (end - 715))) * 12.35
export const mainPier = 351
export const westPier = mainPier + 200
export const merge = 638.11
export const widthAt = (x: number) => 26.3 - 8.8 * Math.max(0, Math.min(1, (x - merge + 22) / 60))
