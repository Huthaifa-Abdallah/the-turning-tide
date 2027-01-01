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
  { length: 60, muzzle: 46, hold: 2, near: [-2, 4], far: [14, 4] },
  { length: 34, muzzle: 24, hold: 13, near: [-8, 0], far: [8, 0] },
  { length: 38, muzzle: 38, hold: 7, near: [0, 2], far: [16, 4] },
  { length: 42, muzzle: 40, hold: 6, near: [-1, 2], far: [17, 5] },
  { length: 54, muzzle: 52, hold: 3, near: [-4, 4], far: [13, -9] },
  { length: 58, muzzle: 60, hold: 4, near: [0, 2], far: [19, 4] },
  { length: 20, muzzle: 24, hold: 10, near: [0, 0], far: null },
] as const
const steel = '#c9d6ee',
  shade = '#7286ae',
  dark = '#2b3656',
  wood = '#b9723f',
  pale = '#fff6dd'
// turn is how far the barrels of a minigun have spun.
export function arm(gun: number, stretch = 1, turn = 0) {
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
    case 8:
      // A tube over the shoulder. The round sits in front until it is fired.
      slab(-22, -11, 50, 11, 3, dark)
      shape([-30, -13, -20, -11, -20, 0, -30, 2], shade)
      dab([-20, -10, 27, -10, 27, -7, -20, -7], col)
      slab(26, -13, 6, 15, 2, shade)
      shape([31, -11, 40, -11, 47, -5.5, 40, 0, 31, 0], col)
      dab([33, -9, 40, -9, 45, -5.5, 33, -5.5], pale)
      shape([-3, 0, 3, 0, 2, 9, -4, 9], wood)
      slab(4, -18, 10, 7, 2, shade)
      dot(9, -14.5, 2, 2, pale)
      break
    case 9: {
      // Two snakes for limbs. The arrow lies on the string.
      limb([8, -24, 14, -15, 16, -6, 12, 0, 16, 6, 14, 15, 8, 24], 4.6, '#4f9a4a')
      stroke([9, -21, 14, -13, 15.5, -6], 1.4, '#c8f0a0')
      stroke([15.5, 6, 14, 13, 9, 21], 1.4, '#c8f0a0')
      stroke([8, -24, -7, 0], 1.2, pale)
      stroke([-7, 0, 8, 24], 1.2, pale)
      shape([5, -27, 11, -26, 10, -21, 5, -22], col)
      shape([5, 27, 11, 26, 10, 21, 5, 22], col)
      limb([-8, 0, 21, 0], 2.2, wood)
      shape([20, -4, 29, 0, 20, 4], col)
      break
    }
    case 10:
      // A wide barrel and a round hopper full of snow.
      shape([-3, 0, 4, 0, 2, 9, -4, 9], dark)
      slab(-8, -7, 24, 11, 4, '#5d86a8')
      slab(14, -9, 22, 13, 4, '#86b4cf')
      slab(33, -10, 5, 15, 2, pale)
      dab([-6, -6, 14, -6, 14, -3, -6, -3], col)
      shape([-4, -8, -6, -16, 1, -21, 10, -21, 15, -16, 12, -8], '#bfe2f2', true)
      dot(3, -15, 4, 3, '#ffffff')
      dot(9, -13, 2.6, 2.2, '#ffffff')
      break
    case 11:
      // A drum between two short pieces.
      shape([-16, -4, -2, -6, 0, 3, -14, 7], wood)
      shape([-2, 1, 4, 1, 2, 10, -4, 10], dark)
      slab(-3, -7, 12, 9, 3, dark)
      shape([6, -11, 18, -11, 21, -2, 18, 7, 6, 7, 3, -2], shade)
      for (let i = 0; i < 3; i++) dot(9 + i * 3.6, -7 + i * 4.6, 2, 2, INK)
      slab(19, -7, 20, 9, 2.5, dark)
      slab(36, -8.5, 5, 12, 2, col)
      dab([20, -6, 35, -6, 35, -3.6, 20, -3.6], col)
      break
    case 12: {
      // Six barrels. Three of them face you at any moment.
      shape([-16, -9, 4, -11, 6, 7, -12, 7], dark)
      dab([-13, -7, 3, -9, 3, -5.5, -13, -3.5], col)
      slab(4, -11, 9, 18, 2.5, shade)
      for (let i = 0; i < 3; i++) {
        const y = -7 + ((i + ((turn % 1) + 1)) % 3) * 5.2
        slab(12, y - 1.7, 38, 3.6, 1.2, i === 1 ? steel : shade)
      }
      slab(27, -10.5, 4, 17, 1.5, dark)
      slab(46, -10.5, 6, 17, 2, dark)
      slab(6, -17, 15, 4, 2, wood)
      shape([-9, 7, -3, 7, -5, 15, -11, 15], wood)
      // Belt.
      for (let i = 0; i < 4; i++) dot(-2 + i * 2.2, 8 + i * 2.4, 1.7, 2.6, col)
      break
    }
    case 13:
      // Two rails with a prism between them.
      shape([-16, -5, -2, -6, 0, 4, -14, 7], '#4a3d72')
      shape([-3, 2, 3, 2, 2, 10, -4, 10], dark)
      slab(-3, -8, 20, 12, 3, '#372c5c')
      slab(14, -9, 44, 4, 1.5, '#8f7fd0')
      slab(14, 1, 44, 4, 1.5, '#8f7fd0')
      shape([16, -3, 24, -8.5, 32, -3, 24, 3], col)
      dab([18, -3, 24, -7, 24, -3], '#ffffff')
      dab([34, -3.4, 54, -3.4, 54, -1.4, 34, -1.4], col)
      slab(54, -10, 5, 16, 1.5, '#cdbcff')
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
  // The pickups that are not weapons, centred on 0,0.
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
type C = CanvasRenderingContext2D
// One sign for every ability, about 28 wide around 0,0, in a single colour. Used in the HUD and in the lobby.
export function sign(c: C, kit: number, col: string) {
  const line = (w: number, ...p: number[]) => {
      c.beginPath()
      c.moveTo(p[0], p[1])
      for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1])
      c.lineWidth = w
      c.stroke()
    },
    fill = (...p: number[]) => {
      c.beginPath()
      c.moveTo(p[0], p[1])
      for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1])
      c.closePath()
      c.fill()
    },
    round = (x: number, y: number, r: number, w = 0, from = 0, to = 6.3) => {
      c.beginPath()
      c.arc(x, y, r, from, to)
      if (w) {
        c.lineWidth = w
        c.stroke()
      } else c.fill()
    }
  c.save()
  c.fillStyle = c.strokeStyle = col
  c.lineCap = c.lineJoin = 'round'
  switch (kit) {
    case 0:
      line(2.8, 0, -13, 11, -9, 10, 2, 0, 13, -10, 2, -11, -9, 0, -13)
      fill(0, -8, 0, 8, -6, 1, -6.5, -6)
      break
    case 1:
      line(2.2, -13, -8, -6, 9, 2, -4)
      round(6, -6, 6)
      line(2, 11, 4, 13, 7)
      line(2, 3, 5, 3, 9)
      break
    case 2:
      c.globalAlpha *= 0.45
      round(5, -6, 5)
      fill(-2, 12, 0, 1, 5, -1, 10, 1, 12, 12)
      c.globalAlpha /= 0.45
      round(-4, -6, 5)
      fill(-11, 12, -9, 1, -4, -1, 1, 1, 3, 12)
      break
    case 3:
      round(0, 0, 4)
      round(0, 0, 9, 2.6, 0.2, 2.6)
      round(0, 0, 9, 2.6, 3.34, 5.7)
      round(0, 0, 13, 1.8, 1.4, 3.6)
      round(0, 0, 13, 1.8, 4.5, 6.7)
      break
    case 4:
      for (let i = 0; i < 3; i++) {
        c.save()
        c.rotate((i * Math.PI) / 3)
        line(2.4, 0, -13, 0, 13)
        line(2, -4, -11, 0, -7.5, 4, -11)
        line(2, -4, 11, 0, 7.5, 4, 11)
        c.restore()
      }
      break
    case 5:
      fill(3, -14, -9, 2, -1, 2, -4, 14, 9, -3, 1, -3)
      break
    case 6:
      line(2.6, 0, -10, 9, 7, -9, 7, 0, -10)
      line(2, -15, 2, -5, 0)
      line(2, 5, -1, 15, -6)
      line(2, 6, 1, 15, 1)
      line(2, 7, 3, 14, 8)
      break
    case 7:
      c.beginPath()
      c.moveTo(0, -14)
      c.quadraticCurveTo(11, -2, 8, 6)
      c.quadraticCurveTo(5, 13, 0, 13)
      c.quadraticCurveTo(-8, 13, -8, 5)
      c.quadraticCurveTo(-8, 0, -4, -4)
      c.quadraticCurveTo(-1, -7, 0, -14)
      c.fill()
      break
    case 8:
      fill(-5, -13, 5, -13, 5, -2, 11, -2, 0, 8, -11, -2, -5, -2)
      line(2.8, -13, 12, 13, 12)
      break
    case 9:
      round(0, 0, 12, 2.4)
      line(2.4, 0, -6, 0, 0, 5, 3)
      break
    case 10:
      line(2.4, -12, -12, 0, 0)
      round(3, 5, 7, 3, -1.9, 2.6)
      fill(-7, 7, 0, 5, -3, 12)
      break
  }
  c.restore()
}
// The box: a plank chest with brass corners and a mark nobody can miss. open runs from 0 to 1.
export function chest(c: C, t: number, open = 0) {
  c.save()
  const r = (x: number, y: number, w: number, h: number, col: string) => {
    c.fillStyle = col
    c.fillRect(x, y, w, h)
  }
  r(-21, -21, 42, 42, INK)
  r(-18, -18, 36, 36, '#4b2a78')
  r(-18, -18, 36, 5, '#6b41a6')
  r(-18, 12, 36, 6, '#35205a')
  for (const [x, y] of [
    [-18, -18],
    [10, -18],
    [-18, 10],
    [10, 10],
  ])
    r(x, y, 8, 8, '#ffcf5a')
  // The border runs round the box.
  c.strokeStyle = '#ffe9a8'
  c.lineWidth = 2
  c.setLineDash([8, 6])
  c.lineDashOffset = -t * 26
  c.strokeRect(-20, -20, 40, 40)
  c.setLineDash([])
  // A question mark out of squares.
  for (const [x, y, w, h] of [
    [-6, -12, 12, 4],
    [-10, -9, 5, 5],
    [5, -9, 5, 7],
    [1, -3, 6, 4],
    [-3, 0, 5, 5],
    [-3, 8, 5, 5],
  ]) {
    r(x - 1.5, y - 1.5, w + 3, h + 3, INK)
  }
  for (const [x, y, w, h] of [
    [-6, -12, 12, 4],
    [-10, -9, 5, 5],
    [5, -9, 5, 7],
    [1, -3, 6, 4],
    [-3, 0, 5, 5],
    [-3, 8, 5, 5],
  ])
    r(x, y, w, h, '#fff3d4')
  if (open) r(-18, -18 - open * 22, 36, 6, '#ffcf5a')
  c.restore()
}
