export type Mode = 'City Orbit' | 'Cutaway' | 'Walkthrough'
export const layouts = ['Bare Shell', 'Fitted Office', 'Co-working'] as const
export type Layout = (typeof layouts)[number]
export const floors = Array.from({ length: 33 }, (_, i) => (i < 30 ? 30 - i : 29 - i))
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
    area: office ? [1800, 1850, 1920, 2050, 2100, 1980, 1860][f % 7] : 0,
    rent: office ? 39 + Math.floor(f / 3) : 0,
    available: office && ![7, 10, 13, 16, 19, 21, 24, 27, 29].includes(f),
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
  bridge: 'Bridge approach',
  aerial: 'Thủ Thiêm aerial',
  river: 'The Metropole',
  skyline: 'District 1',
  east: 'Landmark 81',
} as const
export type View = {
  viewpoint: keyof typeof viewpoints
  mode: Mode
  floor: number
  layout: Layout
  time: number
  measure: boolean
  labels: boolean
  panel: boolean
  serial: number
}
export const defaultView: View = {
  viewpoint: 'tower',
  mode: 'City Orbit',
  floor: 18,
  layout: 'Fitted Office',
  time: 18.58,
  measure: false,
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
  f === 1 || i === 19 || (i < 8 ? f > 1 && f <= 15 : i < 16 ? f >= 16 && f <= 28 : f < 0)
