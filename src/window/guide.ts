// Time in seconds, world position, unwrapped yaw, elevation, portrait field of view.
// Interpolate the lens separately from translation. Limit tangents at extrema
// so no frame can overshoot the aisle or turn back during a pan.
type Pose = [number, number, number, number, number, number, number]
const keys: Pose[] = [
  [3.18, 0, 1.56, 2.883, 0, -0.119, 85],
  [4.72, -0.21, 1.34, 2.41, -0.18, -0.112, 79],
  [5.87, -0.44, 1.27, 2.11, -0.94, 0.01, 76],
  [6.73, -0.53, 1.24, 1.98, -1.05, 0.034, 74],
  [7.52, -0.58, 1.19, 1.93, -0.93, 0.02, 74],
  [9.35, -0.66, 1.1, 2.17, 0.21, -0.127, 77],
  [10.14, -0.52, 1.13, 2.37, 0.53, -0.11, 78],
  [11.56, -0.13, 1.33, 2.63, 1.1, 0.02, 79],
  [12.88, 0.36, 1.42, 2.74, 1.026, 0.014, 79],
  [14.12, 1.46, 1.5, 2.71, 1.207, -0.052, 81],
  [15.07, 2.49, 1.48, 2.35, 1.425, -0.081, 81],
  [16.49, 3.53, 1.48, 1.82, 1.04, -0.07, 80],
  [17.7, 4.91, 1.44, 1.65, 1.023, -0.096, 79],
  [19.17, 5.68, 1.32, 0.98, 1.109, -0.062, 77],
  [20.72, 5.95, 1.23, -0.17, 1.52, 0.009, 78],
  [21.66, 5.88, 1.26, -1.07, 1.987, 0.018, 79],
  [23.23, 5.99, 1.42, -1.91, 2.522, -0.035, 80],
  [24.03, 6.04, 1.48, -1.88, 2.684, -0.047, 80],
  [25.4, 5.96, 1.51, -0.68, 2.914, -0.042, 78],
  [26.9, 5.95, 1.55, 1.34, 3.12, -0.052, 74],
  [27.64, 6, 1.54, 2.19, Math.PI, -0.064, 72],
  [28.06, 6, 1.54, 2.46, Math.PI, -0.067, 71],
]
export const events = [
  { time: 6.48, id: 'tv', at: [-3.75, 1.51, 0] },
  { time: 11.46, id: 'lamp', at: [1.69, 1.56, 1.797] },
  { time: 12.86, id: 'lamp', at: [1.69, 1.56, 1.797] },
  { time: 14.87, id: 'door', at: [4.06, 1.32, 2.46] },
  { time: 23.96, id: 'blinds1', at: [8.17, 1.56, 3.2] },
]
export function guideAt(time: number) {
  let j = 1
  while (j < keys.length - 1 && keys[j][0] < time) j++
  const a = keys[j - 1],
    b = keys[j],
    h = b[0] - a[0]
  const t = Math.max(0, Math.min(1, (time - a[0]) / h))
  return a.slice(1).map((v, axis) => {
    const k = axis + 1
    function slope(index: number) {
      if (index === 0 || index === keys.length - 1) return 0
      const x = keys[index - 1],
        y = keys[index],
        z = keys[index + 1]
      const l = (y[k] - x[k]) / (y[0] - x[0]),
        r = (z[k] - y[k]) / (z[0] - y[0])
      return l * r <= 0 ? 0 : (2 * l * r) / (l + r)
    }
    return v + (b[k] - v) * t * t * (3 - 2 * t) + h * t * (1 - t) * ((1 - t) * slope(j - 1) - t * slope(j))
  })
}
