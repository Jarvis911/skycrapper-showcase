// Chair assignment in the illustrative fit-out. Desk numbers start at the
// centre aisle. The same assignments position the chairs, laptops and people.
export const counterSeats = [-2, 1, 3]
export const banks = [
  { z: 9.8, front: [1, 3, 6], back: [2, 5] },
  { z: 15.1, front: [1, 4], back: [0, 2, 5] },
]
export const deskX = (i: number) => 2.11 + 1.74 * i
export const chairOffset = 0.82
