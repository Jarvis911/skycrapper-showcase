export type Mode = 'City Orbit' | 'Cutaway' | 'Walkthrough'
export const layouts = ['Bare Shell', 'Fitted Office', 'Co-working'] as const
export type Layout = (typeof layouts)[number]
export const floors = Array.from({ length: 32 }, (_, i) => (i < 29 ? 29 - i : 28 - i))
export function spec(f: number) {
  const office = f >= 6
  return {
    office,
    title:
      f < 0
        ? 'Basement parking'
        : f === 1
          ? 'Grand lobby'
          : f === 5
            ? 'Sky terrace'
            : f <= 4
              ? 'Retail gallery'
              : 'Office floor',
  }
}
export const level = (f: number) => (f < 0 ? 'B' + -f : String(f).padStart(2, '0'))
export const height = (f: number) =>
  f < 0 ? f * 4 : f === 1 ? 0 : f <= 5 ? 7 + (f - 2) * 4.6 : 20.8 + (f - 5) * 4.2
export const actions = new EventTarget()
export const act = (name: string, data?: unknown) =>
  actions.dispatchEvent(new CustomEvent(name, { detail: data }))
export const viewpoints = {
  tower: 'The Hallmark',
  corner: 'Trần Bạch Đằng',
  elevation: 'R12 frontage',
  front: 'Twin façades',
  diagonal: 'Podium gardens',
  profile: 'Ba Son · 2022',
  bridge: 'Bridge approach',
  aerial: 'Thủ Thiêm aerial',
  river: 'The Metropole',
  skyline: 'District 1',
  east: 'Landmark 81',
} as const
// Local DateTimeOriginal from the three publisher JPEGs. Keep seconds
// to preserve the measured sun position when switching cameras.
export const photoHours = {
  tower: 18 + 15 / 60 + 46 / 3600,
  corner: 7 + 42 / 60 + 26 / 3600,
  elevation: 7 + 46 / 60 + 12 / 3600,
}
export function viewTime(view: keyof typeof viewpoints) {
  if (view === 'tower' || view === 'corner' || view === 'elevation') return photoHours[view]
  return view === 'profile' || view === 'front' || view === 'diagonal' ? 11.25 : photoHours.tower
}
export type View = {
  compare: boolean
  marina2024: boolean
  viewpoint: keyof typeof viewpoints
  mode: Mode
  floor: number
  layout: Layout
  time: number
  measure: boolean
  occupants: boolean
  labels: boolean
  panel: boolean
  serial: number
}
export const defaultView: View = {
  compare: false,
  marina2024: false,
  viewpoint: 'tower',
  mode: 'City Orbit',
  floor: 18,
  layout: 'Fitted Office',
  time: photoHours.tower,
  measure: false,
  occupants: false,
  labels: false,
  panel: false,
  serial: 0,
}
export type Patch = (changes: Partial<View>) => void
export const destinations = [
  'Main entrance',
  'Reception',
  'Elevators',
  'GS25',
  'GS25 aisles',
  'Hot food counter',
  'Ba Son Bridge',
  'Sky Terrace Café',
  'Workstations',
  'Window lounge',
  'Boardroom',
  'Phone booths',
  'Pantry',
  'Restrooms',
  'EV charging',
]
export const liftX = (i: number) => ((i % 10) - 4.5) * 2.66
export const zone = (i: number) =>
  i < 8 ? 'Low zone' : i < 16 ? 'High zone' : i < 19 ? 'Basement' : 'Service'
export const serves = (i: number, f: number) =>
  f === 1 || i === 19 || (i < 8 ? f > 1 && f <= 16 : i < 16 ? f >= 17 && f <= 28 : f < 0)
