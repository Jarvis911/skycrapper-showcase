import { Vector3, MathUtils } from 'three'
import type { View } from '../model'

// Solar coordinates and equation of time, following NOAA's solar
// calculator spreadsheet (Meeus). East longitude and UTC offset are
// positive. The geometric disc centre excludes atmospheric refraction
// and local horizon obstructions.
// https://gml.noaa.gov/grad/solcalc/calcdetails.html
const origin = { latitude: 10.777996, longitude: 106.713826, zone: 7 }
// Shared by the façade, room lighting and water.
export const solarUniform = { value: new Vector3(0, 1, 0) }
const rad = MathUtils.degToRad,
  lat = rad(origin.latitude)
const jan20 = Date.UTC(2024, 0, 20),
  jan23 = Date.UTC(2024, 0, 23),
  apr15 = Date.UTC(2022, 3, 15)
export function siteSun(hour: number, view: View['viewpoint']) {
  // Only the month was published for the bridge. The middle of that
  // month is a reference for lighting. Undated views use 23 January.
  const date = view === 'profile' ? apr15 : view === 'corner' || view === 'elevation' ? jan20 : jan23
  const { cos, sin } = Math
  const t = (date / 86400000 + (hour - origin.zone) / 24 + 2440587.5 - 2451545) / 36525
  const mean = rad((280.46646 + 36000.76983 * t + 0.0003032 * t * t) % 360)
  const anomaly = rad(357.52911 + 35999.05029 * t - 0.0001537 * t * t)
  const e = 0.016708634 - t * (0.000042037 + 0.0000001267 * t)
  const centre =
    (1.914602 - t * (0.004817 + 0.000014 * t)) * sin(anomaly) +
    (0.019993 - 0.000101 * t) * sin(2 * anomaly) +
    0.000289 * sin(3 * anomaly)
  const omega = rad(125.04 - 1934.136 * t)
  const lambda = mean + rad(centre - 0.00569 - 0.00478 * sin(omega))
  const obliquity = rad(
    23 + (26 + (21.448 - t * (46.815 + t * (0.00059 - t * 0.001813))) / 60) / 60 + 0.00256 * cos(omega),
  )
  const declination = Math.asin(sin(obliquity) * sin(lambda))
  const y = Math.tan(obliquity / 2) ** 2
  const correction =
    y * sin(2 * mean) -
    2 * e * sin(anomaly) +
    4 * e * y * sin(anomaly) * cos(2 * mean) -
    0.5 * y * y * sin(4 * mean) -
    1.25 * e * e * sin(2 * anomaly)
  const angle = rad((hour - origin.zone - 12) * 15 + origin.longitude) + correction
  const east = -cos(declination) * sin(angle)
  const north = cos(lat) * sin(declination) - sin(lat) * cos(declination) * cos(angle)
  const up = sin(lat) * sin(declination) + cos(lat) * cos(declination) * cos(angle)
  // Same orthogonal basis as scripts/site_frame.py
  return new Vector3(-0.873 * east + 0.488 * north, up, 0.488 * east + 0.873 * north).normalize()
}
// Keep the calculated solar direction separate from the smooth lighting
// response. A hazy early morning has softer shadows than the noon view.
export function nightAmount(hour: number) {
  return MathUtils.smoothstep(hour, 17.65, 18.95) + 0.32 * (1 - MathUtils.smoothstep(hour, 6, 6.58))
}
export function directLight(sun: Vector3, hour: number) {
  const light = sun.clone()
  if (light.y < 0.025) light.setY(0.025).normalize()
  const intensity =
    (1.48 + 0.7 * MathUtils.smoothstep(sun.y, 0.12, 0.7)) * MathUtils.smoothstep(sun.y, -0.04, 0.1) + 0.095
  const color = hour > 15.4 ? '#ffd09c' : hour < 9 ? '#ffeccc' : '#fff6e5'
  return { light, intensity, color }
}
