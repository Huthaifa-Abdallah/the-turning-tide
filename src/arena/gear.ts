import { shape, slab, limb, dab, dot, stroke, INK } from './pen.ts'
import { weapons } from './weapons.ts'

// Grip points and sizes, shared by the hands that hold a weapon and the drawing of it. x runs along the barrel or shaft
// from the trigger hand. hold is how far that hand is carried from the body.
export const grips = [
  { length: 19, muzzle: 21, hold: 13, near: [0, 1], far: null },
  { length: 26, muzzle: 28, hold: 9, near: [0, 1], far: [12, 3] },
  { length: 32, muzzle: 34, hold: 7, near: [-1, 1], far: [16, 3] },
  { length: 47, muzzle: 50, hold: 4, near: [0, 2], far: [18, 3] },
  { length: 56, muzzle: 50, hold: 9, near: [6, 0], far: [21, 0] },
  { length: 35, muzzle: 38, hold: 7, near: [0, 1], far: [16, 3] },
  { length: 54, muzzle: 48, hold: 9, near: [6, 0], far: [20, 0] },
  { length: 92, muzzle: 90, hold: 6, near: [26, 0], far: [44, 0] },
] as const
const steel = '#c9d6ee',
  shade = '#7286ae',
  dark = '#2b3656',
  wood = '#b9723f',
  pale = '#fff6dd'
export function arm(gun: number, stretch = 1) {
  const col = weapons[gun].color,
    n = grips[gun].length
  switch (gun) {
    case 0:
      shape([-3, -2, 5, -2, 4, 8, -2, 8], wood)
      slab(-4, -6, 24, 8, 2.5, dark)
      dab([-3, -5, 19, -5, 19, -2.4, -3, -2.4], col)
      dot(20, -2, 1.6, 2.4, INK)
      break
    case 1:
      shape([9, 1, 15, 1, 16, 13, 11, 13], shade)
      shape([-3, 0, 4, 0, 2, 8, -4, 8], dark)
      slab(-9, -7, 31, 10, 3, dark)
      slab(20, -5, 8, 5, 1.5, shade)
      dab([-7, -6, 21, -6, 21, -2.6, -7, -2.6], col)
      dot(3, 0.6, 1.3, 1.3, col)
      break
    case 2:
      shape([-14, -3, -2, -5, 0, 4, -14, 8], wood)
      slab(-3, -7, 17, 11, 3, dark)
      slab(10, -7, 24, 5, 2, shade)
      slab(10, -2.6, 23, 5, 2, shade)
      slab(13, 0, 13, 6, 2.5, wood)
      dab([-1, -6, 33, -6, 33, -4.2, -1, -4.2], col)
      dab([31, -7, 34, -7, 34, 2.4, 31, 2.4], pale)
      break
    case 3:
      shape([-17, -4, -2, -5, 0, 4, -8, 5, -17, 9], '#7d3350')
      slab(-3, -6, 24, 10, 3, dark)
      slab(19, -4, 30, 4.6, 1.5, shade)
      slab(0, -13, 17, 6, 3, dark)
      dab([-2, -5, 19, -5, 19, -2.2, -2, -2.2], col)
      dot(16.5, -10, 1.7, 2.4, '#ffd3df')
      slab(46, -6, 5, 8.6, 1.5, col)
      break
    case 5:
      shape([-15, -4, -2, -5, 0, 4, -13, 6], dark)
      shape([8, 1, 14, 1, 17, 11, 12, 12], col)
      slab(-3, -7, 27, 10, 3, dark)
      slab(22, -5, 15, 5.4, 2, shade)
      slab(3, -11, 11, 4.5, 2, shade)
      dab([-1, -6, 23, -6, 23, -3, -1, -3], col)
      for (let i = 0; i < 3; i++) dot(6 + i * 5, 0.4, 1.2, 1.2, pale)
      break
    case 4: {
      const e = n * stretch
      limb([0, 0, e - 3, 0], 5, wood)
      stroke([1, -1.2, e - 6, -1.2], 1.4, '#e4a26a')
      // Double bit.
      shape([e - 15, -4, e - 19, -23, e - 8, -27, e + 5, -21, e + 7, -12, e - 3, -4], steel)
      shape([e - 13, 4, e - 15, 15, e - 7, 18, e + 2, 14, e + 3, 8, e - 4, 4], shade)
      dab([e - 17, -20, e - 8, -27, e + 5, -21, e + 7, -12, e + 2, -15, e - 7, -21], pale)
      dab([e - 13, -5, e - 14, -12, e - 5, -11, e - 5, -5], col)
      slab(e - 16, -5, 14, 10, 2.5, dark)
      dot(e - 9, 0, 2.4, 2.4, col)
      break
    }
    case 6: {
      const e = n * stretch
      limb([0, 0, e - 3, 0], 4.6, wood)
      stroke([1, -1.2, e - 6, -1.2], 1.3, '#e4a26a')
      shape([e - 9, -5, e - 5, -18, e - 14, -27, e + 1, -20, e + 4, 0, e + 1, 20, e - 14, 27, e - 5, 18, e - 9, 5], steel)
      dab([e - 6, -5, e - 2.5, -17, e - 14, -27, e + 1, -20, e + 4, 0, e + 1, -1], col)
      slab(e - 12, -5.5, 13, 11, 3, dark)
      dot(e - 5.5, 0, 2.2, 2.2, col)
      break
    }
    case 7: {
      const e = n * stretch
      limb([0, 0, e - 18, 0], 4.2, wood)
      stroke([1, -1.1, e - 20, -1.1], 1.2, '#e4a26a')
      shape([e - 24, 0, e - 17, -8, e + 2, 0, e - 17, 8], steel)
      dab([e - 23, 0, e - 17, -8, e + 2, 0], pale)
      slab(e - 29, -4.5, 7, 9, 2.5, dark)
      shape([e - 28, 3, e - 24, 3, e - 27, 14, e - 34, 10], col)
      break
    }
  }
}
export function icon(kind: number, col: string) {
  // The four pickups that are not weapons, centred on 0,0.
  if (kind === -1) {
    shape([-4, -12, 4, -12, 4, -4, 12, -4, 12, 4, 4, 4, 4, 12, -4, 12, -4, 4, -12, 4, -12, -4, -4, -4], col)
    dab([-2, -10, 2, -10, 2, -2, -2, -2], '#ffffffa0')
  } else if (kind === -2) {
    shape([0, -14, 13, -9, 12, 3, 0, 15, -12, 3, -13, -9], col)
    dab([0, -10, 0, 10, -8.5, 1, -9, -6], '#ffffff80')
  } else if (kind === -3) {
    shape([-12, 13, -8, 0, 2, -12, 14, -15, 12, -3, 2, 7], col, true)
    stroke([-13, 14, 9, -11], 1.8, '#ffffffb0')
  } else {
    shape([4, -16, -10, 3, -2, 3, -5, 16, 11, -4, 2, -4], col)
    dab([2, -11, -6, 1, 0, 1], '#ffffff90')
  }
}
