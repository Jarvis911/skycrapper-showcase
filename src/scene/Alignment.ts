export const bridgeZ = -44
export const riseAt = (x: number) =>
  Math.min(1, Math.max(0, Math.min((x - 12) / 287, (1000 - x) / 285))) * 12.35
export const boulevardX = (z: number) => -66.5 - 0.00083 * (z + 33) ** 2
export const d6X = (z: number) => 51.5 - 0.059 * z - 0.0003 * z * z
