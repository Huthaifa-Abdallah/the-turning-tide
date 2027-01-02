import { HX, HY, AX, AY, AR, BX, BY, BR, FX, FY, builds, headTurn, joint, matrix, place, type Body, type Mood } from './rig.ts'
import { arm, grips } from './gear.ts'
import { FILL, HALO, OUTLINE, SOLID, dab, dot, inside, limb, oval, pen, shape, slab, stroke, type Ctx } from './pen.ts'

// Draws the six couriers from a pose. Proportions, clothes and faces live here. Timing lives in rig.ts.
const WHITE = '#ffffff',
  CREAM = '#fff1d6',
  NIGHT = '#141a33',
  GOLD = '#ffcf5a',
  BLUSH = '#ff9d8a'
type Suit = { base: string; shade: string; light: string; boot: string; sleeve: string; hand: string; skin: string }
export const suits: Suit[] = [
  { base: '#ff8a34', shade: '#d25a20', light: '#ffc074', boot: '#5a2c3a', sleeve: '#f47c2b', hand: '#5a2c3a', skin: CREAM },
  { base: '#c22a45', shade: '#86172f', light: '#f3657a', boot: '#3a1a2c', sleeve: '#8f1c36', hand: '#e9b55a', skin: '#f7e8d8' },
  { base: '#ffc23d', shade: '#dd8d20', light: '#ffe695', boot: '#6b3d1d', sleeve: '#ffc23d', hand: CREAM, skin: CREAM },
  { base: '#2fc3d3', shade: '#168aa6', light: '#a5f3f4', boot: '#134a68', sleeve: '#2fc3d3', hand: CREAM, skin: CREAM },
  { base: '#4467e0', shade: '#2a3f9c', light: '#95b0ff', boot: '#4b2e22', sleeve: '#4467e0', hand: '#f3f6ff', skin: CREAM },
  { base: '#9fe6e2', shade: '#5fb4c4', light: '#f0fffd', boot: '#5b92b8', sleeve: '#cdeef4', hand: '#ffffff', skin: '#fffaf2' },
]
// Cloth points are kept in world space. Bring them back next to the figure that wears them.
function strand(b: Body, i: number) {
  const out: number[] = []
  for (const q of b.cloth[i].pts) out.push((q.x - b.x) * b.face, q.y - b.y)
  return out
}
// A ribbon that narrows along its length.
function ribbon(p: number[], from: number, to: number, fill: string, tip?: string) {
  const n = p.length / 2,
    left: number[] = [],
    right: number[] = []
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - 1) * 2,
      z = Math.min(n - 1, i + 1) * 2
    const dx = p[z] - p[a],
      dy = p[z + 1] - p[a + 1],
      d = Math.hypot(dx, dy) || 1,
      w = (from + ((to - from) * i) / (n - 1)) / 2
    left.push(p[i * 2] - (dy / d) * w, p[i * 2 + 1] + (dx / d) * w)
    right.unshift(p[i * 2] + (dy / d) * w, p[i * 2 + 1] - (dx / d) * w)
  }
  shape([...left, ...right], fill)
  if (tip) {
    const k = left.length
    dab([left[k - 4], left[k - 3], left[k - 2], left[k - 1], right[0], right[1], right[2], right[3]], tip)
  }
}
function bushy(p: number[], fill: string, light: string, tip: string) {
  // A fox tail is thick in the middle.
  const n = p.length / 2,
    w = [6, 10, 13, 13, 9, 3]
  for (let i = 1; i < n; i++) limb([p[i * 2 - 2], p[i * 2 - 1], p[i * 2], p[i * 2 + 1]], w[i - 1], i >= n - 2 ? tip : fill)
  if (inside()) {
    limb([p[2], p[3] - 2, p[4], p[5] - 2.5, p[6], p[7] - 2.5], 3.4, light)
    dot(p[n * 2 - 4], p[n * 2 - 3], 5.4, 5.4, tip)
  }
}
function back(b: Body) {
  const s = suits[b.skin]
  switch (b.skin) {
    case 0:
      bushy(strand(b, 0), s.base, s.light, '#fff4e0')
      ribbon(strand(b, 2), 6, 4, '#8f1c36')
      ribbon(strand(b, 1), 7, 5, '#e23b55', '#ff7f8e')
      break
    case 1: {
      const a = strand(b, 0),
        z = strand(b, 1),
        edge: number[] = []
      for (let i = z.length - 2; i >= 0; i -= 2) edge.push(z[i], z[i + 1])
      shape([...a, ...edge], '#4c1836')
      const n = a.length
      dab([a[n - 4], a[n - 3], a[n - 2], a[n - 1], z[n - 2], z[n - 1], z[n - 4], z[n - 3]], '#7b2a4e')
      break
    }
    case 2:
      ribbon(strand(b, 1), 6, 4, '#7c4bc9')
      break
    case 3:
      ribbon(strand(b, 1), 9, 11, s.shade, s.light)
      break
    case 4:
      ribbon(strand(b, 0), 9, 10, s.shade, GOLD)
      ribbon(strand(b, 1), 8, 9, s.base, GOLD)
      break
    case 5:
      ribbon(strand(b, 2), 10, 13, '#c9f4f2', '#7fc4e6')
      ribbon(strand(b, 1), 8, 3, '#d8f6ff')
      ribbon(strand(b, 0), 10, 3, '#f7ffff')
      break
  }
}
function leg(b: Body, x: number, i: number, far: boolean) {
  const o = b.pose,
    k = builds[b.skin],
    s = suits[b.skin],
    fx = o[i],
    fy = o[i + 1],
    turn = o[i + 2],
    c = pen.c
  const hipX = o[HX] + x,
    hipY = o[HY],
    ax = fx - Math.sin(turn) * 3,
    ay = fy - 4 * Math.cos(turn)
  const half = (k.leg + 1.5) / 2,
    [kx, ky] = joint(hipX, hipY, ax, ay, half, half, -1)
  const cloth = far ? s.shade : b.skin === 4 ? '#e8eeff' : s.boot
  limb([hipX, hipY, kx, ky, ax, ay], 6.4, cloth)
  c.save()
  c.translate(ax, ay)
  c.rotate(turn)
  shape([-4.5, -3.5, 3, -3.5, 8, 0.4, 8, 4, -4.5, 4], far ? '#241a34' : s.boot, false)
  if (!far) dab([-4, -3, 2, -3, 3, -1.4, -4, -1.4], [GOLD, GOLD, '#9b5f31', '#a5f3f4', '#8a5a3c', '#d4f7ff'][b.skin])
  c.restore()
}
function torso(b: Body) {
  const k = builds[b.skin],
    s = suits[b.skin],
    h = -k.chest,
    c = pen.c,
    o = b.pose
  c.save()
  c.translate(o[HX], o[HY])
  // A robe hangs from the hip down to wherever the feet are.
  if (k.robe) {
    const front = Math.max(o[AX], o[BX]) - o[HX],
      rear = Math.min(o[AX], o[BX]) - o[HX],
      floor = Math.max(o[AY], o[BY]) - o[HY] - 2.4
    const wide = b.skin === 5 ? 3.5 : 2
    shape([-7, -4, 7, -4, Math.min(17, front + 5 + wide), floor, Math.max(-18, rear - 4 - wide), floor], b.skin === 5 ? s.light : s.base)
    dab([-7, -4, -1, -4, rear * 0.4, floor, Math.max(-18, rear - 4 - wide), floor], b.skin === 5 ? '#c4ece9' : s.shade)
    const hem = [Math.max(-18, rear - 4 - wide), floor, Math.min(17, front + 5 + wide), floor]
    stroke([hem[0] + 1, floor - 1.6, hem[2] - 1, floor - 1.6], 2.6, b.skin === 5 ? '#7fc4e6' : '#fff0b4')
  }
  c.rotate(b.pose[2] + b.tilt.x)
  switch (b.skin) {
    case 0:
      shape([-7, h, 7, h, 10.5, 4, -10.5, 4], s.base)
      dab([-7, h, -2, h, -4, 4, -10.5, 4], s.shade)
      dab([-10.3, 1.4, 10.3, 1.4, 10.5, 4, -10.5, 4], s.light)
      stroke([-7, h + 4, 7, -1], 2.4, '#7a3f22')
      dot(4.5, -2, 3, 3, '#fff3a6')
      dot(4.5, -2, 1.5, 1.5, WHITE)
      break
    case 1:
      shape([-10, h - 1, 10, h - 1, 9.5, 4, -9.5, 4], s.base)
      dab([-10, h - 1, -4, h - 1, -4, 4, -9.5, 4], s.shade)
      dab([-9.5, 0.8, 9.5, 0.8, 9.5, 4, -9.5, 4], '#4c1836')
      dab([-1, h + 2, 5, h + 2, 2, -2], GOLD)
      dot(2, h + 4, 1.7, 1.7, '#fff7c4')
      dot(1, 2.4, 2.2, 1.9, GOLD)
      break
    case 2:
      shape([-7, h, 7, h, 8, 0, -8, 0], s.base)
      dab([-7, h, -2, h, -3, 0, -8, 0], s.shade)
      stroke([-7.5, -1.4, 7.5, -1.4], 3, '#7c4bc9')
      dot(3, -1.4, 2.4, 2.4, GOLD)
      break
    case 3:
      shape([-7.5, h, 7.5, h, 12, 5.5, -12, 5.5], s.base)
      dab([-7.5, h, -2, h, -4, 5.5, -12, 5.5], s.shade)
      for (let i = 0; i < 4; i++) dot(-8.6 + i * 5.8, 5, 2.9, 2.2, '#e4fffd')
      dot(1, h + 4, 2.7, 3.2, '#eaffff')
      break
    case 4:
      shape([-8, h, 8, h, 9.5, 3, -9.5, 3], s.base)
      dab([-8, h, -3, h, -4, 3, -9.5, 3], s.shade)
      dab([1, h, 6, h, 3, h + 8], WHITE)
      stroke([-7.5, h + 2, 8, 0], 2.5, '#6d4229')
      for (let i = 0; i < 3; i++) dot(6, h + 4 + i * 4, 1.1, 1.1, GOLD)
      dot(2, -1, 2, 2, GOLD)
      break
    case 5:
      shape([-7, h, 7, h, 7.5, -1, -7.5, -1], s.light)
      dab([-7, h, -2, h, -3, -1, -7.5, -1], '#c4ece9')
      dab([1, h + 3, 4, h + 6.5, 1, h + 10, -2, h + 6.5], '#5aa8ff')
      break
  }
  // Collars sit over the chest and under the head.
  c.translate(0, h)
  if (b.skin === 0) {
    slab(-9, -3, 18, 7, 3.5, '#e23b55')
    dab([-8, -2, 8, -2, 7, 0, -8, 0], '#ff7f8e')
  }
  if (b.skin === 2) slab(-9, -2, 18, 5, 2.5, '#7c4bc9')
  if (b.skin === 3) slab(-9, -2, 18, 5, 2.5, s.shade)
  if (b.skin === 5) slab(-10, -3, 20, 7, 3.5, s.base)
  c.restore()
}
function eyes(b: Body, x: number, y: number, gap: number, rx: number, ry: number, iris: string) {
  const m: Mood = b.mood
  const shut = b.blink < 0 && (m === 'open' || m === 'worried')
  for (const i of [0, 1]) {
    const px = x + i * gap,
      r = i ? rx : rx * 0.92
    if (m === 'hurt') {
      const d = i ? -1 : 1
      stroke([px - 2.4 * d, y - 2.6, px + 2.2 * d, y, px - 2.4 * d, y + 2.6], 2, NIGHT)
    } else if (m === 'dizzy') {
      stroke([px - 2.4, y - 2.4, px + 2.4, y + 2.4], 1.9, NIGHT)
      stroke([px + 2.4, y - 2.4, px - 2.4, y + 2.4], 1.9, NIGHT)
    } else if (m === 'happy') stroke([px - 2.7, y + 1.2, px, y - 3.4, px + 2.7, y + 1.2], 2.1, NIGHT, true)
    else if (shut) stroke([px - 2.5, y + 0.6, px + 2.5, y + 0.6], 1.9, NIGHT)
    else {
      dot(px, y, r, ry, NIGHT)
      dot(px + 0.3, y + ry * 0.38, r * 0.66, ry * 0.5, iris)
      dot(px - r * 0.3, y - ry * 0.4, r * 0.42, ry * 0.32, WHITE)
      if (m === 'fierce') {
        const d = i ? 1 : -1
        stroke([px - 3.2, y - ry - 0.9 + (d > 0 ? 1.8 : -0.8), px + 3, y - ry - 0.9 + (d > 0 ? -0.8 : 1.8)], 2.1, NIGHT)
      }
      if (m === 'worried') {
        const d = i ? 1 : -1
        stroke([px - 2.4, y - ry - 2 - d, px + 2.4, y - ry - 2 + d], 1.5, NIGHT)
      }
    }
  }
}
function mouth(b: Body, x: number, y: number, calm: () => void) {
  if (b.mood === 'hurt' || b.mood === 'dizzy') dot(x, y + 0.6, 2.3, 2, '#7c2436')
  else if (b.mood === 'fierce') {
    dab([x - 3.2, y - 0.8, x + 3.2, y - 0.8, x + 2.4, y + 1.8, x - 2.4, y + 1.8], '#7c2436')
    dab([x - 2.8, y - 0.8, x + 2.8, y - 0.8, x + 2.6, y + 0.3, x - 2.6, y + 0.3], WHITE)
  } else if (b.mood === 'happy') {
    dab([x - 3.6, y - 1.4, x + 3.6, y - 1.4, x, y + 5.4], '#7c2436', true)
    dot(x, y + 1.2, 1.6, 0.9, '#ff8b93')
  } else calm()
}
function star(x: number, y: number, r: number, fill: string, turn = 0) {
  const p: number[] = []
  for (let i = 0; i < 10; i++) {
    const a = turn - Math.PI / 2 + (i * Math.PI) / 5,
      q = i % 2 ? r * 0.48 : r
    p.push(x + Math.cos(a) * q, y + Math.sin(a) * q)
  }
  shape(p, fill)
}
// Cache rigid parts in their own coordinate system. Transforms, cloth,
// expressions and weapon animation still follow the current pose.
const parts = new Map<string, HTMLCanvasElement>()
function part(id: string, x: number, y: number, w: number, h: number, draw: () => void) {
  const c = pen.c, mode = pen.mode
  const key = mode === HALO ? id + ':' + pen.color + ':' + pen.halo : id
  let im = parts.get(key)
  if (!im) {
    im = document.createElement('canvas')
    im.width = w * 2
    im.height = h * 2
    const g = im.getContext('2d')!
    g.setTransform(2, 0, 0, 2, -2*x, -2*y)
    g.lineCap = 'round'
    g.lineJoin = 'round'
    pen.c = g
    try {
      if (mode === FILL) {
        pen.mode = OUTLINE
        draw()
        pen.mode = FILL
      }
      draw()
    } finally {
      pen.c = c
      pen.mode = mode
    }
    if (parts.size >= 128) parts.delete(parts.keys().next().value!)
    parts.set(key, im)
  }
  c.drawImage(im, x, y, w, h)
}
function head(b: Body) {
  const c = pen.c,
    k = builds[b.skin],
    sway = Math.max(-0.5, Math.min(0.5, -b.nod.x * 1.4 - b.squash.x * 1.6 - b.pose[2] * 0.25))
  c.save()
  c.translate(b.pose[HX], b.pose[HY])
  c.rotate(b.pose[2] + b.tilt.x)
  c.translate(b.pose[9], -k.chest - k.head + 3 + b.pose[10])
  c.rotate(headTurn(b) - (b.pose[2] + b.tilt.x))
  // Sol and Ripple have cloth-driven hats. Their tips must never be baked in.
  if (b.skin === 2 || b.skin === 3 || pen.mode === SOLID) {
    if (pen.mode === FILL) {
      pen.mode = OUTLINE
      face(b, sway)
      pen.mode = FILL
    }
    face(b, sway)
  } else {
    const pose = b.skin === 0 || b.skin === 4 ? Math.round(sway * 16) : 0
    const expression = pen.mode === FILL ? b.mood + Math.sign(b.blink) : ''
    part('face'+b.skin+':'+pose+':'+expression, -34, -43, 68, 66, () => face(b, pose / 16))
  }
  c.restore()
}
function face(b: Body, sway: number) {
  const s = suits[b.skin], c = pen.c
  switch (b.skin) {
    case 0: {
      for (const [x, y, d] of [
        [8, -9, 0.32],
        [-8, -9, -0.24],
      ]) {
        c.save()
        c.translate(x, y)
        c.rotate(d + sway)
        shape([-6.5, 4, -2.5, -16, 1.5, -17, 7, 4], s.base)
        dab([-3, 3, -1, -11, 3.6, 3], '#ffe0bd')
        dab([-3.4, -12, -2.5, -16, 1.5, -17, 2.8, -12], '#7a2d34')
        c.restore()
      }
      oval(0, 0, 15.5, 14, s.base)
      dab([-15.4, 0, -13, -8, -7, -13, -10, -4, -9, 6, -4, 13.4, -12, 9], s.shade, true)
      dot(-3, -9.6, 7, 2.2, s.light, -0.12)
      oval(4.5, 2.6, 11.2, 9.6, s.skin)
      dab([3, -7, 6.5, -13.5, 9.6, -6.6], '#ffe9c9')
      eyes(b, 0.8, 1.6, 8.6, 2.2, 3.5, '#d9702a')
      dot(-3, 6, 2.2, 1.4, BLUSH)
      dot(13, 6, 1.7, 1.3, BLUSH)
      dot(6.4, 4.6, 1.3, 1, '#5a2c3a')
      mouth(b, 6.2, 7.4, () => {
        stroke([2.8, 6.6, 6.2, 10, 9.6, 6.6], 1.6, '#7a2d34', true)
        dab([8, 7.4, 9.6, 7, 8.8, 9.6], WHITE)
      })
      break
    }
    case 1: {
      shape([-9, -8, -19, -13, -21, -25, -14, -20, -4, -14], GOLD)
      shape([8, -10, 17, -15, 21, -27, 22, -13, 13, -5], GOLD)
      dab([-19, -14, -21, -25, -17, -18], '#c9832c')
      dab([19, -17, 21, -27, 22, -13], '#c9832c')
      slab(-15, -14, 31, 28, 9, s.base)
      dab([-15, -8, -11, -13, -6, -14, -9, 0, -7, 14, -13, 12], s.shade)
      dot(-1, -10.8, 7, 2, s.light)
      shape([-1, -13, 3, -23, 7, -13], GOLD)
      slab(-6, -4, 22, 15.4, 5, s.skin)
      dab([-7, -7, 17, -7, 17, -2.6, 5, 0.4, -7, -2.6], '#6b1229')
      stroke([-6, -6.4, 16, -6.4], 1.8, GOLD)
      if (b.mood === 'open' || b.mood === 'fierce' || b.mood === 'worried') {
        const wide = b.mood === 'fierce' ? 1.25 : 1
        for (const x of [0, 10]) {
          dab([x - 3, 0.4, x + 3, x ? -0.6 : 2, x + 2.4, 4 * wide, x - 2.4, 4 * wide], NIGHT)
          if (b.blink > 0 || wide > 1) dot(x + 0.2, 2.5, 1.9, 1.5 * wide, '#ffc93a')
        }
      } else eyes(b, 0, 2.6, 10, 2, 3, '#ffc93a')
      mouth(b, 5.4, 7.6, () => stroke([2, 8.6, 5.4, 6.6, 8.8, 8.6], 1.7, '#6a2330', true))
      dab([-6, 4, -3.6, 5, -6, 8], s.base)
      dab([16, 4, 13.6, 5, 16, 8], s.base)
      break
    }
    case 2: {
      oval(0, 1, 14.4, 13.4, s.base)
      dab([-14, 1, -12, -6, -8, -8, -9, 2, -5, 12, -11, 9], s.shade, true)
      oval(4, 3.6, 10.8, 9.2, s.skin)
      if (b.mood === 'open' && b.blink > 0) {
        for (const x of [0.4, 8.8]) stroke([x - 3, 3.4, x, -1.6, x + 3, 3.4], 2.2, NIGHT, true)
      } else eyes(b, 0.4, 2.4, 8.4, 2.1, 3.2, '#c47a1c')
      dot(-3.2, 6.6, 2.3, 1.4, BLUSH)
      dot(12.4, 6.6, 1.8, 1.3, BLUSH)
      mouth(b, 5.4, 7.6, () => stroke([2.6, 7.6, 6.4, 10, 9, 6.4], 1.7, '#8a3f3a', true))
      // The hat is drawn in head space, its tip follows the cloth.
      const [tx, ty] = tipOf(b)
      shape([-11, -8, -7, -20, tx * 0.55 - 2.5, ty * 0.6 - 6, tx, ty, tx * 0.45 + 6, ty * 0.55 - 6, 6, -21, 12, -9], '#7c4bc9')
      dab([-11, -8, -7, -20, tx * 0.55 - 2.5, ty * 0.6 - 6, tx * 0.5, ty * 0.6 - 4, -3, -19, -5, -8], '#5631a0')
      shape([-25, -4.4 + sway * 5, -12, -10, 12, -11, 26, -7 - sway * 5, 25, -3.4 - sway * 5, 12, -5, -11, -4, -24, -0.6 + sway * 5], '#8d5cdc')
      dab([-24, -1.4 + sway * 5, -11, -4.8, 12, -5.8, 25, -4.2 - sway * 5, 12, -5, -11, -4], '#4d2b91')
      stroke([-11, -11.4, 12, -12.2], 3, GOLD)
      star(4.6, -16.6, 5.6, GOLD, Math.sin(b.t * 2) * 0.16)
      dot(tx, ty, 2.4, 2.4, GOLD)
      break
    }
    case 3: {
      const [tx, ty] = tipOf(b)
      shape([-8, -10, -5, -17, tx - 2.6, ty - 1, tx + 1.6, ty - 1.6, tx * 0.4 + 5, ty * 0.5 - 6, 8, -11], s.base)
      oval(0, 0, 16, 14.4, s.base)
      dab([-15.8, 1, -14, -8, -8, -13, -11, -3, -9, 7, -5, 13.4, -13, 9], s.shade, true)
      dot(-2, -10, 7.6, 2.3, s.light, -0.1)
      dot(-10.4, -5, 1.6, 2.5, '#eaffff', 0.5)
      oval(4, 2.8, 11.6, 10, s.skin)
      const wide = b.mood === 'open' ? 1.14 : 1
      eyes(b, 0.2, 1.8, 9.4, 3 * wide, 4 * wide, '#16b6d0')
      dot(-3.8, 7.2, 2.3, 1.5, '#ff9fa6')
      dot(13.2, 7.2, 1.8, 1.4, '#ff9fa6')
      mouth(b, 5.4, 8.2, () => dot(5.4, 8.4, 1.4, 1.6, '#a04a5a'))
      break
    }
    case 4: {
      shape([-11, -3, -23, -9 + sway * 6, -20, -1, -24, 6 + sway * 4, -11, 7], s.light)
      stroke([-13, 0, -20, -5 + sway * 5], 1.4, s.base)
      stroke([-13, 4, -20, 4 + sway * 4], 1.4, s.base)
      oval(0, 0, 15, 13.8, s.shade)
      oval(4, 2.4, 11.2, 9.8, s.skin)
      dab([-7, -3, -5, -8, 6, -8.4, 14.6, -4, 9, -4.4, 4, -1.4, 0, -4.4], '#2a3f9c')
      eyes(b, 0.2, 2, 9, 2.2, 3.4, '#4a90ff')
      dot(-3.4, 6.6, 1.6, 1, '#7aa3f0')
      mouth(b, 5.6, 7.6, () => {
        stroke([1.8, 7.4, 6.6, 10.6, 10.4, 5.8], 1.7, '#7a2a3a', true)
        dab([8, 7.7, 9.8, 6.6, 9.3, 9], WHITE)
      })
      if (inside()) {
        c.beginPath()
        c.arc(9.4, 2, 5.4, 0, Math.PI * 2)
        c.strokeStyle = GOLD
        c.lineWidth = 1.8
        c.stroke()
        stroke([6.6, -0.6, 9, -2.6], 1.3, '#ffffffcc')
      }
      shape([-16, -8, -13, -17, -3, -20.5, 8, -19, 15, -9.5, 26, -15 - sway * 3, 20, -6.4, 0, -6.6, -19, -5.4, -26, -13 + sway * 3], '#1f2c6c')
      dab([-13, -17, -3, -20.5, -6, -8, -15, -8], '#152050')
      stroke([-25, -12 + sway * 3, -18, -7, 0, -7.6, 19, -7.6, 25, -14 - sway * 3], 2.4, GOLD)
      dot(3, -13.4, 3.6, 3.6, GOLD)
      dot(3, -13.4, 1.7, 1.7, '#1f2c6c')
      break
    }
    case 5: {
      for (const [x, h, w, col] of [
        [-11, 11, 4, '#79b9ef'],
        [11, 12, 4, '#79b9ef'],
        [-6, 18, 4.6, '#b9e4ff'],
        [7, 18, 4.6, '#b9e4ff'],
        [0.6, 26, 5, '#dcf4ff'],
      ] as const) {
        shape([x - w, -9, x + (x > 0.7 ? 1.6 : x < 0 ? -1.6 : 0), -9 - h, x + w, -9], col)
        dab([x - w + 2, -9, x + (x > 0.7 ? 1.6 : x < 0 ? -1.6 : 0), -9 - h, x, -9], '#ffffffb0')
      }
      oval(0, 0, 14.6, 13.6, s.light)
      dab([-14.4, 1, -13, -7, -8, -12, -10, -3, -8, 7, -5, 12.6, -12, 9], '#bfe9ea', true)
      oval(4, 2.6, 10.8, 9.6, s.skin)
      if (b.mood === 'open' && b.blink > 0) {
        for (const x of [0.2, 9]) stroke([x - 3, 1.4, x, 6, x + 3, 1.4], 2, NIGHT, true)
      } else eyes(b, 0.2, 2.2, 8.8, 2, 3.2, '#5aa8ff')
      dab([-4, 5, -2.6, 7, -4, 9, -5.4, 7], '#5aa8ff')
      dab([13, 5, 14.2, 7, 13, 9, 11.8, 7], '#5aa8ff')
      mouth(b, 5, 8.4, () => stroke([3, 8, 5, 9.4, 7, 8], 1.4, '#8d5560', true))
      slab(-13.6, -11.4, 27.6, 4.6, 2.2, '#eefaff')
      dab([-1.8, -9.2, 0.8, -12.6, 3.4, -9.2, 0.8, -5.8], '#5aa8ff')
      break
    }
  }
}
// The hat and hood tips are cloth in the world. This brings the last point into head space.
function tipOf(b: Body): [number, number] {
  const q = b.cloth[0].pts[b.cloth[0].pts.length - 1],
    [ox, oy] = place(b, 'head', 0, 0),
    m = matrix(b),
    r = headTurn(b) - b.spin
  const x = ((q.x - b.x) * b.face - ox) / (Math.abs(m.sx) < 0.3 ? 0.3 * Math.sign(m.sx || 1) : m.sx),
    y = (q.y - b.y - oy) / m.sy
  return [Math.cos(-r) * x - Math.sin(-r) * y, Math.sin(-r) * x + Math.cos(-r) * y]
}
function sleeve(b: Body, from: [number, number], to: [number, number], far: boolean) {
  const s = suits[b.skin],
    [ex, ey] = joint(from[0], from[1], to[0], to[1], 8.6, 8.6, 1)
  limb([from[0], from[1], ex, ey], b.skin === 1 ? 7.4 : 6.4, far ? s.shade : s.sleeve)
  limb([ex, ey, to[0], to[1]], 5.6, far ? s.shade : s.sleeve)
}
const fist = (b: Body, at: [number, number]) => oval(at[0], at[1], 3.9, 3.7, suits[b.skin].hand)
// Everything about one frame that the arms and the weapon need.
export function hands(b: Body, gun: number, stretch: number, reload: number) {
  const g = b.gun,
    tool = grips[gun],
    a = g.a - b.kick.x * (heavy.includes(gun) ? 0.028 : 0.018),
    c = Math.cos(a),
    s = Math.sin(a),
    x = g.x - c * b.kick.x,
    y = g.y - s * b.kick.x
  const at = (p: readonly number[], k = 1): [number, number] => [x + c * p[0] * k - s * p[1], y + s * p[0] * k + c * p[1]]
  const nearShoulder = place(b, 'neck', -4.5, 3.2),
    farShoulder = place(b, 'neck', 5, 2.6)
  let far: [number, number]
  if (b.gesture > 0) {
    const u = Math.sin(Math.min(1, b.gesture / 0.26) * Math.PI * 0.5)
    far = [farShoulder[0] + 15 * u, farShoulder[1] - 9 * u]
  } else if (tool.far) {
    far = at(tool.far, stretch)
    if (reload > 0) {
      const u = Math.abs(Math.sin(reload * Math.PI * 2)),
        hip = place(b, 'hip', -4, 0)
      far = [far[0] + (hip[0] - far[0]) * u, far[1] + (hip[1] - far[1]) * u]
    }
  } else if (reload > 0.12 && reload < 0.88) far = at([4, 9])
  else far = [farShoulder[0] + b.pose[FX], farShoulder[1] + b.pose[FY]]
  return { x, y, a, near: at(tool.near, stretch), far, nearShoulder, farShoulder, loose: !tool.far, muzzle: at([tool.muzzle, -2]) }
}
const heavy = [2, 3, 8, 11, 13]
export type Look = { gun: number; reload: number; empty?: boolean }
export const muzzle = (b: Body, gun: number): [number, number] => {
  const m = hands(b, gun, 1, 0).muzzle
  return [b.x + b.ox + m[0] * b.face, b.y + b.oy + m[1]]
}
function figure(b: Body, look: Look) {
  const c = pen.c,
    m = matrix(b),
    h = hands(b, look.gun, b.gun.stretch, look.reload),
    split = pen.mode === FILL
  // One group is outlined and filled before the next, so an arm stays readable in front of the chest.
  const group = (draw: () => void) => {
    if (split) {
      pen.mode = OUTLINE
      draw()
      pen.mode = FILL
    }
    draw()
  }
  const inner = (draw: () => void) => {
    c.save()
    c.scale(m.sx || 0.01, m.sy)
    if (b.spin) {
      c.translate(0, -26)
      c.rotate(-b.spin)
      c.translate(0, 26)
    }
    draw()
    c.restore()
  }
  const held = () => {
    c.save()
    c.translate(h.x, h.y)
    c.rotate(h.a)
    const draw = () => arm(look.gun, b.gun.stretch, b.gun.u)
    if (pen.mode === SOLID || [4,6,7,12].includes(look.gun)) group(draw)
    else part('gun'+look.gun, -40, -36, 112, 72, draw)
    c.restore()
  }
  const high = b.gun.a < -0.95 && !b.gun.swinging
  group(() => back(b))
  group(() => {
    sleeve(b, h.farShoulder, h.far, true)
    if (h.loose || b.gesture > 0) fist(b, h.far)
  })
  if (high && !look.empty) held()
  group(() => inner(() => leg(b, 3, BX, true)))
  group(() => inner(() => leg(b, -2, AX, false)))
  group(() => inner(() => torso(b)))
  inner(() => head(b))
  if (!high && !look.empty) held()
  group(() => {
    if (!h.loose && b.gesture <= 0) fist(b, h.far)
    sleeve(b, h.nearShoulder, h.near, false)
    if (b.skin === 1) {
      oval(h.nearShoulder[0] - 0.5, h.nearShoulder[1] - 1, 7, 6, suits[1].base)
      stroke([h.nearShoulder[0] - 6, h.nearShoulder[1] + 2.6, h.nearShoulder[0] + 5, h.nearShoulder[1] + 2.6], 2, GOLD)
    }
    fist(b, h.near)
  })
}
// Solid silhouettes are drawn here first, then faded as one piece so overlapping parts do not show through.
let stamp: HTMLCanvasElement | undefined
const REACH = 110,
  FINE = 2
function ghost(c: Ctx, b: Body, look: Look, color: string, at: { x: number; y: number }[], alpha: (i: number) => number) {
  if (!stamp) {
    stamp = document.createElement('canvas')
    stamp.width = stamp.height = REACH * 2 * FINE
  }
  const g = stamp.getContext('2d')!
  g.setTransform(1, 0, 0, 1, 0, 0)
  g.clearRect(0, 0, stamp.width, stamp.height)
  g.setTransform(FINE * b.face, 0, 0, FINE, REACH * FINE, REACH * 1.35 * FINE)
  pen.c = g
  pen.mode = SOLID
  pen.color = color
  figure(b, look)
  pen.c = c
  const base = c.globalAlpha
  at.forEach((q, i) => {
    c.globalAlpha = base * alpha(i)
    c.drawImage(stamp!, q.x - REACH, q.y - REACH * 1.35, REACH * 2, REACH * 2)
  })
  c.globalAlpha = base
}
export function drawFigure(c: Ctx, b: Body, look: Look, color: string, echoes = true) {
  pen.c = c
  c.save()
  if (echoes && b.trail.length > 1) ghost(c, b, look, color, b.trail.slice(0, -1), (i) => 0.12 + i * 0.09)
  const shake = b.jolt > 0 ? Math.sin(b.jolt * 190) * 2.6 * Math.min(1, b.jolt * 14) : 0
  c.translate(b.x + b.ox + shake, b.y + b.oy)
  c.scale(b.face, 1)
  pen.mode = HALO
  pen.color = color
  figure(b, look)
  pen.mode = FILL
  figure(b, look)
  const wash = Math.max(b.flash, b.tint * 0.4)
  c.restore()
  if (wash > 0.02)
    ghost(c, b, look, b.flash > b.tint * 0.4 ? '#ffffff' : '#ff4660', [{ x: b.x + b.ox + shake, y: b.y + b.oy }], () => Math.min(1, wash))
  pen.mode = FILL
}
