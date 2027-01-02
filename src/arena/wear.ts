import { HX, HY, AX, AY, BX, BY, builds, headTurn, matrix, place, type Body } from './rig.ts'
import { dab, dot, inside, limb, oval, pen, shape, slab, stroke } from './pen.ts'
import { champOf, outfitOf } from '../cast.ts'
import { suitOf, type Suit } from './suits.ts'

// What the eight champions wear, and their faces. Every mode draws them from here, so a champion looks the same on a
// menu, in a story and in a fight. They share one style: a round painted face, a thick ink line, brass fittings and a
// cloud swirl in the cloth. The silhouette says who it is and the colours say which outfit.
const WHITE = '#ffffff',
  NIGHT = '#171433',
  WINE = '#7a1f33'
export const wearing = (b: Body): Suit => suitOf(b.skin, b.dye)

// ------------------------------------------------------------------ Ornaments
// The swirl ends in a hook, like a cloud on a woodcut.
function swirl(x: number, y: number, r: number, col: string, width = 1.4, turn = 0, way = 1) {
  if (!inside()) return
  const c = pen.c
  c.beginPath()
  for (let i = 0; i <= 22; i++) {
    const u = i / 22,
      a = turn + way * u * 8.2,
      q = r * (1 - u * 0.86)
    const px = x + Math.cos(a) * q,
      py = y + Math.sin(a) * q
    i ? c.lineTo(px, py) : c.moveTo(px, py)
  }
  c.lineCap = 'round'
  c.strokeStyle = col
  c.lineWidth = width
  c.stroke()
}
function bead(x: number, y: number, r: number, s: Suit) {
  oval(x, y, r, r, s.trim)
  dot(x - r * 0.3, y - r * 0.3, r * 0.36, r * 0.36, '#fffbe6')
}
function tassel(x: number, y: number, long: number, s: Suit, lean: number, col = s.trim, dark = s.trimS) {
  const e = x + lean * long
  limb([x, y, x + lean * 2, y + 2], 1.2, s.trim)
  shape([x - 1.4 + lean * 2, y + 2, x + 1.4 + lean * 2, y + 2, e + 2.8, y + long, e - 2.8, y + long], col)
  stroke([x + lean * 2, y + 4, e, y + long - 0.8], 0.9, dark)
  bead(x + lean * 1.4, y + 1.4, 1.8, s)
}
function rope(p: number[], s: Suit) {
  stroke(p, 2.6, s.trim)
  if (!inside()) return
  for (let i = 0; i < p.length - 2; i += 2) {
    const dx = p[i + 2] - p[i],
      dy = p[i + 3] - p[i + 1],
      n = Math.max(1, Math.round(Math.hypot(dx, dy) / 2.6))
    for (let k = 0; k < n; k++) {
      const u = (k + 0.5) / n
      dot(p[i] + dx * u, p[i + 1] + dy * u, 0.55, 1.2, s.trimS, 0.6)
    }
  }
}
function star(x: number, y: number, r: number, fill: string, turn = 0, points = 5, deep = 0.48) {
  const p: number[] = []
  for (let i = 0; i < points * 2; i++) {
    const a = turn - Math.PI / 2 + (i * Math.PI) / points,
      q = i % 2 ? r * deep : r
    p.push(x + Math.cos(a) * q, y + Math.sin(a) * q)
  }
  shape(p, fill)
  return p
}
// A feather: a leaf with a stem and an eye near the tip.
function feather(x: number, y: number, long: number, wide: number, a: number, col: string, dark: string, eye: string) {
  const c = pen.c
  c.save()
  c.translate(x, y)
  c.rotate(a)
  shape([-1.4, 0, -wide * 0.8, -long * 0.45, -wide, -long * 0.74, 0, -long, wide, -long * 0.74, wide * 0.8, -long * 0.45, 1.4, 0], col)
  dab([-1.4, 0, -wide * 0.8, -long * 0.45, -wide, -long * 0.74, 0, -long, 0, 0], dark)
  stroke([0, -1, 0, -long * 0.6], 0.9, eye)
  dot(0, -long * 0.72, wide * 0.5, wide * 0.62, eye)
  dot(0, -long * 0.7, wide * 0.24, wide * 0.3, dark)
  c.restore()
}

// ------------------------------------------------------------------ Cloth that moves by itself
// Cloth points are kept in world space. Bring them back next to the figure that wears them.
function strand(b: Body, i: number) {
  const out: number[] = []
  for (const q of b.cloth[i].pts) out.push((q.x - b.x) * b.face, q.y - b.y)
  return out
}
// A ribbon that changes its width along its length, with a band of another colour at the end.
function ribbon(p: number[], from: number, to: number, fill: string, tip?: string, fold?: string) {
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
  if (fold) dab([...left, ...p.slice().reduce<number[]>((o, _, i, all) => (i % 2 ? o : [all[i], all[i + 1], ...o]), [])], fold)
  if (tip) {
    const k = left.length
    dab([left[k - 4], left[k - 3], left[k - 2], left[k - 1], right[0], right[1], right[2], right[3]], tip)
  }
}
function bushy(p: number[], s: Suit) {
  const n = p.length / 2,
    w = [6, 11, 14, 14, 10, 3]
  for (let i = 1; i < n; i++) limb([p[i * 2 - 2], p[i * 2 - 1], p[i * 2], p[i * 2 + 1]], w[i - 1], i >= n - 2 ? '#fff4e0' : s.base)
  if (!inside()) return
  limb([p[2], p[3] + 3, p[4], p[5] + 3.6, p[6], p[7] + 3.4], 3.6, s.shade)
  limb([p[2], p[3] - 2, p[4], p[5] - 3, p[6], p[7] - 3], 3, s.light)
  swirl(p[4], p[5], 3.6, s.motif, 1.1, 1)
  dot(p[n * 2 - 4], p[n * 2 - 3], 5.6, 5.6, '#fff4e0')
}
export function back(b: Body) {
  const s = wearing(b)
  switch (champOf(b.skin)) {
    case 0:
      bushy(strand(b, 0), s)
      ribbon(strand(b, 2), 7, 6, s.accS)
      ribbon(strand(b, 1), 8, 7, s.acc, s.trim, s.accL)
      break
    case 1: {
      const a = strand(b, 0),
        z = strand(b, 1),
        edge: number[] = []
      for (let i = z.length - 2; i >= 0; i -= 2) edge.push(z[i], z[i + 1])
      shape([...a, ...edge], s.shade)
      const n = a.length
      dab([a[n - 4], a[n - 3], a[n - 2], a[n - 1], z[n - 2], z[n - 1], z[n - 4], z[n - 3]], s.trim)
      stroke(a, 1.2, s.trim)
      break
    }
    case 2:
      ribbon(strand(b, 1), 8, 9, s.shade, s.trim)
      break
    case 3:
      ribbon(strand(b, 1), 10, 14, s.shade, s.accL)
      break
    case 4:
      ribbon(strand(b, 0), 10, 11, s.shade, s.trim)
      ribbon(strand(b, 1), 9, 10, s.base, s.trim, s.light)
      break
    case 5:
      ribbon(strand(b, 2), 11, 15, s.base, s.light)
      ribbon(strand(b, 1), 9, 4, s.accS)
      ribbon(strand(b, 0), 11, 4, s.acc, undefined, s.accL)
      break
    case 6:
      for (const i of [2, 1, 0]) {
        const p = strand(b, i),
          n = p.length
        ribbon(p, 3, i ? 8 : 10, i === 1 ? s.acc : s.base, undefined, i === 1 ? s.accL : s.light)
        oval(p[n - 2], p[n - 1], 5, 5, i === 1 ? s.accS : s.shade)
        dot(p[n - 2], p[n - 1], 3.2, 3.2, s.trim)
        dot(p[n - 2], p[n - 1], 1.5, 1.5, NIGHT)
      }
      break
    case 7: {
      const p = strand(b, 0),
        n = p.length
      ribbon(p, 11, 7, s.base, undefined, s.shade)
      dot(p[2], p[3], 3.4, 2.4, s.motif)
      // The coat ends in the fin of a fish.
      const x = p[n - 2],
        y = p[n - 1],
        a = Math.atan2(y - p[n - 3], x - p[n - 4]),
        at = (d: number, e: number) => [x + Math.cos(a + e) * d, y + Math.sin(a + e) * d]
      shape([...at(3, 2.4), ...at(15, 0.62), ...at(8, 0.05), ...at(14, -0.6), ...at(3, -2.4)], s.motif)
      stroke([x, y, ...at(11, 0.5)], 1, WHITE)
      stroke([x, y, ...at(10, -0.45)], 1, WHITE)
      break
    }
  }
}

// ------------------------------------------------------------------ Body
export function torso(b: Body) {
  const k = builds[b.skin],
    who = champOf(b.skin),
    s = wearing(b),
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
    const wide = who === 5 ? 4.5 : 3,
      x0 = Math.max(-19, rear - 4 - wide),
      x1 = Math.min(18, front + 5 + wide)
    shape([-7, -4, 7, -4, x1, floor, x0, floor], who === 5 ? s.light : s.base)
    dab([-7, -4, -1, -4, rear * 0.4, floor, x0, floor], who === 5 ? s.base : s.shade)
    dab([x0 + 1.2, floor - 5, x1 - 1, floor - 5, x1, floor, x0, floor], who === 5 ? s.base : s.acc)
    stroke([x0 + 1.2, floor - 5, x1 - 1, floor - 5], 1.4, s.trim)
    swirl(x1 * 0.42, floor - 9.5, 3, who === 5 ? s.base : s.motif, 1.3, 2.6)
    if (who === 5) for (let x = x0 + 2.5; x < x1 - 1; x += 5) dab([x, floor - 0.4, x + 2, floor - 4.4, x + 4, floor - 0.4], WHITE)
  }
  c.rotate(b.pose[2] + b.tilt.x)
  switch (who) {
    case 0:
      shape([-7.5, h, 7.5, h, 12, 4.6, 5, 6, 0, 4.6, -6, 6, -12.5, 4], s.base)
      dab([-7.5, h, -2.4, h, -5, 5.6, -6, 6, -12.5, 4], s.shade)
      stroke([-12, 3.4, -6, 5, 0, 3.6, 5, 5, 11.4, 3.8], 1.7, s.trim)
      swirl(4.6, -1.6, 3.5, s.motif, 1.5, 2.8)
      swirl(-6.6, 0, 2.6, s.motif, 1.1, 0, -1)
      break
    case 1:
      // Lamellar plates, laced with cord.
      shape([-11, h - 1, 11, h - 1, 10, 4.6, -10, 4.6], s.acc)
      dab([-9, h, 9, h, 8, -4, -8, -4], s.base)
      dab([-9, h, -4, h, -4, -4, -8, -4], s.shade)
      for (let i = 0; i < 3; i++) {
        dab([-10 + i * 7, -3.4, -4.4 + i * 7, -3.4, -4.6 + i * 7, 4, -10 + i * 7, 4], i ? s.base : s.shade)
        stroke([-9.6 + i * 7, -0.4, -5 + i * 7, -0.4], 1.1, s.trim)
      }
      stroke([-9, h + 1, 0, h + 5, 9, h + 1], 1.9, s.trim)
      dab([-2, h + 9, 1, h + 2.4, 4, h + 9, 1, h + 11], s.accL)
      dot(1, h + 8, 1.3, 1.7, '#fff3a6')
      rope([-9.6, -3.6, 9.6, -3.6], s)
      break
    case 2:
      shape([-7.5, h, 7.5, h, 10, 1, -10, 1], s.base)
      dab([-7.5, h, -2, h, -3.6, 1, -10, 1], s.shade)
      swirl(5.4, h + 7.6, 2.8, s.motif, 1.2, 2.4)
      rope([-8.8, -1.2, 8.8, -1.2], s)
      // A knot of cord in front.
      for (const [x, y, t] of [[-1.6, h + 4, -0.6], [3.8, h + 4, 0.6]] as const) if (inside()) { c.beginPath(); c.ellipse(x, y, 2.6, 1.7, t, 0, 7); c.strokeStyle = s.trim; c.lineWidth = 1.3; c.stroke() }
      dot(1.1, h + 4.4, 1.6, 1.6, s.trim)
      stroke([1, h + 5, -0.4, h + 10], 1.2, s.trim)
      stroke([1.3, h + 5, 2.8, h + 10], 1.2, s.trim)
      break
    case 3:
      shape([-8, h, 8, h, 13.4, 5.4, 8, 7.4, 3, 5.6, -2, 7.4, -8, 5.6, -13.4, 6], s.base)
      dab([-8, h, -2.4, h, -5, 6.4, -8, 5.6, -13.4, 6], s.shade)
      for (let i = 0; i < 5; i++) dot(-10.6 + i * 5.4, 5 + (i % 2), 2.9, 1.9, s.acc)
      swirl(6, -2, 3.7, s.motif, 1.6, 2.8)
      swirl(-7, 0, 2.5, s.motif, 1.1, 0, -1)
      break
    case 4:
      shape([-8.6, h, 8.6, h, 11, 3.6, -11, 3.6], s.base)
      dab([-8.6, h, -3, h, -5, 3.6, -11, 3.6], s.shade)
      dab([0.6, h, 6.6, h, 3.4, h + 8], WHITE)
      stroke([-10.4, 2.6, 10.4, 2.6], 1.5, s.trim)
      swirl(-5.6, -1.4, 2.5, s.motif, 1.1, 0, -1)
      // A belt across the chest, and an anchor on a medal.
      limb([-8, h + 2.4, 8.4, -0.2], 3, '#7a4a2a')
      stroke([-7, h + 2.2, 8, -0.8], 0.9, '#b87a48')
      oval(5.4, -1, 4, 4, s.trim)
      dot(5.4, -1, 2.9, 2.9, s.trimS)
      stroke([5.4, -3.2, 5.4, 1], 1, '#fff6d0')
      stroke([3.4, -0.4, 5.4, 2.2, 7.4, -0.4], 1, '#fff6d0', true)
      break
    case 5:
      shape([-7.5, h, 7.5, h, 8.4, 0, -8.4, 0], s.light)
      dab([-7.5, h, -2, h, -3, 0, -8.4, 0], s.base)
      rope([-7.6, -1.4, 7.6, -1.4], s)
      break
    case 6:
      shape([-6.6, h, 6.6, h, 7, 0, -7, 0], s.base)
      dab([-6.6, h, -2, h, -3, 0, -7, 0], s.shade)
      swirl(2.4, h + 5.4, 2.6, s.motif, 1.2, 2.4)
      // The skirt is a row of feathers.
      for (let i = 0; i < 5; i++) {
        const x = -10 + i * 4.9
        shape([x - 1.6, -1.6, x + 3.6, -1.6, x + 4.4, 5, x + 1.2, 9.4 - Math.abs(i - 2), x - 2, 5], i % 2 ? s.acc : s.base)
        dab([x - 1.4, -1, x + 0.9, -1, x + 1.1, 8 - Math.abs(i - 2), x - 1.8, 5], i % 2 ? s.accS : s.shade)
        dot(x + 1.3, 5, 1.1, 1.5, s.trim)
      }
      slab(-7.6, -3.4, 15.2, 3.8, 1.8, s.accS)
      dot(2.6, -1.5, 1.8, 1.8, s.trim)
      break
    case 7:
      shape([-8, h, 8, h, 12, 5, -12, 5], s.base)
      dab([-8, h, -2.4, h, -5, 5, -12, 5], s.shade)
      // Patches, as on the fish.
      dab([2, h, 8, h, 9.6, h + 7, 5, h + 9, 2, h + 5], s.motif, true)
      dab([-10, -3, -4, -4, -3, 2, -8, 5, -12, 4], s.motif, true)
      dot(4.4, 1.4, 2.4, 1.8, NIGHT + 'cc', 0.3)
      for (const [x, y] of [[-1, h + 8], [2, h + 9.6], [5.2, h + 12]] as const) stroke([x - 1.4, y, x, y + 1.6, x + 1.4, y], 0.8, s.shade, true)
      rope([-10.6, 0.4, 10.6, 0.4], s)
      // His gourd.
      oval(-7.6, 5.4, 3.2, 3.6, s.acc)
      oval(-7.6, 1, 2, 2.2, s.acc)
      dot(-8.4, 4.4, 1, 1.4, s.accL)
      break
  }
  // Collars sit over the chest and under the head.
  c.translate(0, h)
  if (who === 0) {
    slab(-10.4, -3.6, 20.8, 8.4, 4.2, s.acc)
    dab([-9.6, 1, 9.4, 1, 8, 4.4, -8, 4.4], s.accS)
    stroke([-7, -1.4, 0, 0.2, 7.4, -1.6], 1.3, s.accL)
    oval(4.4, 5, 3.3, 3.3, s.trim)
    dot(3.5, 4, 1, 1, '#fffbe6')
    stroke([2.6, 5.6, 6.2, 5.6], 0.9, s.trimS)
    dot(4.4, 6.9, 0.8, 0.8, NIGHT)
  }
  if (who === 1) {
    shape([-9, -3, 9, -3, 7, 3.4, 1, 1.6, -6, 3.4], s.shade)
    stroke([-8, 2, -5, 2.8, 1, 1, 6.4, 2.8, 8, 1.6], 1.2, s.trim)
  }
  if (who === 2) {
    slab(-10, -2.6, 20, 6.4, 3, s.acc)
    dab([-9, -1.6, 9, -1.6, 8, 0.2, -8, 0.2], s.accL)
  }
  if (who === 3) {
    slab(-10.4, -3, 20.8, 7, 3.4, s.shade)
    dab([-9.4, -2, 9.4, -2, 8, 0, -8, 0], s.light)
    for (const x of [-1.6, 7]) { if (inside()) { c.beginPath(); c.ellipse(x, 4, 2.7, 1.8, x < 0 ? 0.5 : -0.5, 0, 7); c.strokeStyle = s.trim; c.lineWidth = 1.5; c.stroke() } }
    oval(2.8, 4.4, 3.5, 3.5, '#8fdcff')
    dot(3, 5, 2.4, 2.2, '#3aa0e0')
    dot(1.8, 3.2, 1.1, 1.1, WHITE)
  }
  if (who === 4) {
    shape([-9.6, -3, 9.6, -3, 10.6, 2.6, 2, 4.6, -10.6, 3], s.light)
    dab([-10.6, 3, 2, 4.6, 10.6, 2.6, 10, 0.6, 2, 2.2, -10, 0.6], s.base)
    rope([-3, 3.4, 5, 3], s)
  }
  if (who === 5) {
    // A collar of fur, and the first snowflake.
    for (let i = 0; i < 5; i++) oval(-9 + i * 4.6, 0.8 + (i % 2), 3.6, 3.2, WHITE)
    dab([-10, 2.4, 9, 2.4, 6, 4.4, -7, 4.4], s.base)
    star(2.4, 4.4, 4.2, s.trim, 0, 6, 0.5)
    dot(2.4, 4.4, 1.9, 1.9, '#8fd0ff')
    dot(1.8, 3.8, 0.7, 0.7, WHITE)
  }
  if (who === 6) {
    shape([-9, -3, 9, -3, 9.4, 1.4, 5, 3.4, 1.6, 6.4, -2, 3.4, -9.4, 1.4], s.trim)
    dab([-8.6, 0, -2, 1.6, 1.6, 4.8, 5, 1.6, 9, 0, 9.2, 1.4, 5, 3.4, 1.6, 6.4, -2, 3.4, -9.4, 1.4], s.trimS)
    dot(1.6, 1.4, 1.7, 1.9, s.mark)
    dot(1.1, 0.8, 0.6, 0.6, WHITE)
  }
  if (who === 7) {
    slab(-9.8, -2.8, 19.6, 6.4, 3, s.motif)
    dab([-9, 1, 9, 1, 7.6, 3.2, -7.6, 3.2], '#00000033')
  }
  c.restore()
}

// ------------------------------------------------------------------ Faces
// How each champion looks when nothing is happening: wide, sharp, closed in a smile, or sleepy.
type Lids = 'round' | 'sharp' | 'smile' | 'calm' | 'sleepy'
function eyes(b: Body, x: number, y: number, gap: number, r: number, s: Suit, lids: Lids) {
  const m = b.mood,
    shut = b.blink < 0 && (m === 'open' || m === 'worried')
  for (const i of [0, 1]) {
    const px = x + i * gap,
      side = i ? 1 : -1,
      w = i ? r : r * 0.94,
      tall = r * 1.28
    if (m === 'hurt') stroke([px - 2.6 * -side, y - 2.8, px + 2.4 * -side, y, px - 2.6 * -side, y + 2.8], 2.1, NIGHT)
    else if (m === 'dizzy') {
      stroke([px - 2.6, y - 2.6, px + 2.6, y + 2.6], 2, NIGHT)
      stroke([px + 2.6, y - 2.6, px - 2.6, y + 2.6], 2, NIGHT)
    } else if (m === 'happy' || (m === 'open' && lids === 'smile')) {
      stroke([px - w - 0.8, y + 1.6, px, y - 4.8, px + w + 0.8, y + 1.6], 2.3, NIGHT, true)
      stroke([px + side * (w + 0.4), y + 0.8, px + side * (w + 2), y + 0.2], 1.4, NIGHT)
    } else if (m === 'open' && lids === 'calm') {
      stroke([px - w - 0.8, y - 1, px, y + 4.6, px + w + 0.8, y - 1], 2.1, NIGHT, true)
      stroke([px + side * w, y + 0.6, px + side * (w + 1.8), y + 1.4], 1.2, NIGHT)
    } else if (shut) stroke([px - w, y + 0.8, px, y + 2, px + w, y + 0.8], 2, NIGHT, true)
    else {
      const sharp = lids === 'sharp' || m === 'fierce'
      // The line round the eye, the white, the coloured ring with a darker top, the light in it.
      // No dark line below: a full ring would look like glasses.
      dot(px, y - 0.5, w + 0.5, tall + 0.1, NIGHT)
      dot(px, y + 0.9, w + 0.5, tall - 0.2, s.skinS)
      dot(px + 0.1, y + 0.5, w - 0.1, tall - 0.5, WHITE)
      dot(px + 0.4, y + 0.4, w * 0.84, tall * 0.84, s.iris)
      dot(px + 0.5, y - 0.1, w * 0.52, tall * 0.56, NIGHT)
      dot(px + 0.6, y + tall * 0.52, w * 0.44, tall * 0.2, '#ffffff8c')
      dot(px - w * 0.24, y - tall * 0.34, w * 0.32, tall * 0.24, WHITE)
      if (sharp) {
        // The lid cuts straight across, lower on the inside.
        const inner = y - tall * 0.18,
          outer = y - tall - 1.4,
          a = i ? inner : outer,
          z = i ? outer : inner
        dab([px - w - 1.8, a - 2, px + w + 1.8, z - 2, px + w + 1.8, z, px - w - 1.8, a], s.skin)
        stroke([px - w - (i ? 0.3 : 1.4), a, px + w + (i ? 1.4 : 0.3), z], 2.2, NIGHT)
      } else if (lids === 'sleepy' && m === 'open') {
        dab([px - w - 1.6, y - tall - 2, px + w + 1.6, y - tall - 2, px + w + 1.6, y - 1, px - w - 1.6, y - 1], s.skin)
        stroke([px - w - (i ? 0 : 1), y - 1, px + w + (i ? 1.2 : 0), y - 1.2], 1.9, NIGHT)
      } else {
        // The lash line is heavy on the outside and ends before the nose.
        stroke([px - side * (w - 0.3), y - tall * 0.72, px, y - tall * 1.34, px + side * (w + 0.6), y - tall * 0.3], 1.8, NIGHT, true)
        stroke([px + side * (w + 0.3), y - tall * 0.5, px + side * (w + 2), y - tall * 0.9], 1.3, NIGHT)
      }
      if (m === 'worried') stroke([px - 2.6, y - tall - 2.4 - side, px + 2.6, y - tall - 2.4 + side], 1.5, NIGHT)
    }
  }
}
function mouth(b: Body, x: number, y: number, calm: () => void) {
  if (b.mood === 'hurt' || b.mood === 'dizzy') {
    dot(x, y + 0.6, 2.5, 2.1, NIGHT)
    dot(x, y + 1.3, 1.5, 1, '#e0566a')
  } else if (b.mood === 'fierce') {
    dab([x - 3.8, y - 1.2, x + 3.8, y - 1.2, x + 2.8, y + 2.2, x - 2.8, y + 2.2], NIGHT)
    dab([x - 3.1, y - 0.6, x + 3.1, y - 0.6, x + 2.4, y + 1.5, x - 2.4, y + 1.5], WHITE)
    stroke([x - 2.6, y + 0.4, x + 2.6, y + 0.4], 0.6, NIGHT)
  } else if (b.mood === 'happy') grin(x, y)
  else calm()
}
function grin(x: number, y: number) {
  dab([x - 4.4, y - 1.8, x, y - 0.8, x + 4.4, y - 1.8, x + 2.6, y + 3, x, y + 4.2, x - 2.6, y + 3], NIGHT)
  dab([x - 3.4, y - 0.9, x, y - 0.1, x + 3.4, y - 0.9, x + 2, y + 2.5, x, y + 3.3, x - 2, y + 2.5], WINE)
  dot(x + 0.1, y + 2.3, 1.7, 0.9, '#ff7f88')
  dab([x + 1.4, y - 0.6, x + 3, y - 1, x + 2.3, y + 1.1], WHITE)
}
// The painted skin: a shadow where the hood falls on it, and a warm cheek.
function mask(x: number, y: number, rx: number, ry: number, s: Suit, blush = '#ff9d8a') {
  oval(x, y, rx, ry, s.skin)
  if (!inside()) return
  const c = pen.c
  c.save()
  c.beginPath()
  c.ellipse(x, y, rx, ry, 0, 0, 7)
  c.clip()
  dot(x - rx * 1.5, y + 1, rx * 0.86, ry * 1.1, s.skinS)
  dot(x, y - ry * 1.5, rx * 1.2, ry * 0.84, s.skinS)
  c.restore()
  dot(x - 7.4, y + 3.9, 2.3, 1.4, blush + '99')
  dot(x + 8, y + 3.9, 1.8, 1.3, blush + '99')
}
export function face(b: Body, sway: number) {
  const s = wearing(b),
    c = pen.c,
    fit = outfitOf(b.skin)
  switch (champOf(b.skin)) {
    case 0: {
      for (const [x, y, d] of [[9.6, -10, 0.36], [-9, -10, -0.3]] as const) {
        c.save()
        c.translate(x, y)
        c.rotate(d + sway)
        shape([-7.6, 5, -5.6, -9, -1.6, -18, 1.8, -18, 5.4, -9, 7.6, 5], s.base)
        dab([-7.6, 5, -5.6, -9, -1.6, -18, 0, -18, -3.4, -8, -4, 5], s.shade)
        dab([-4.4, 4, -3, -8, 0.2, -14, 3.4, -8, 5, 4], s.accS)
        dab([-3.6, 5, -3.6, -2, -1.8, -0.4, -0.6, -7.6, 1, -1.8, 3.4, -4.6, 4.4, 5], '#fff4e0')
        c.restore()
      }
      // The hood is cut wide at the sides, and a tassel hangs from each corner.
      shape([-21.5, 8.6, -17.5, -2, -11, -10.6, -2.6, -15, 5.4, -15, 13.4, -10.6, 19.4, -2, 23, 8.6, 16, 7.4, 11, 13, -6, 14, -14.6, 9], s.base)
      dab([-21.5, 8.6, -17.5, -2, -11, -10.6, -5, -13.8, -11, -3, -12.6, 8.6], s.shade)
      swirl(-4.4, -9, 4.4, s.motif, 1.9, 0.4)
      swirl(9.4, -8.6, 2.7, s.motif, 1.4, 2.8, -1)
      mask(4.8, 3.6, 11.9, 9.8, s)
      stroke([-15.4, 7.4, -7.6, -2.4, 1, -6.6, 8.6, -6.6, 16, -1.6, 20, 6.8], 2, s.light)
      dab([1.4, -5.8, 8.6, -5.8, 5, 0.2], s.mark)
      eyes(b, 0.4, 2.6, 9.2, 2.9, s, 'round')
      for (const x of [-4.6, -2.2]) stroke([x, 6.8, x + 1, 9.2], 1.3, s.mark)
      for (const x of [13, 15]) stroke([x, 6.6, x - 0.7, 8.8], 1.3, s.mark)
      mouth(b, 5.4, 8.2, () => grin(5.4, 8))
      tassel(-20, 8.4, 9, s, sway * 1.6 - 0.1)
      tassel(21.6, 8.4, 9, s, sway * 1.6 + 0.1)
      break
    }
    case 1: {
      // A flame stands on the helmet and leans with the wind.
      const f = sway * 14
      shape([-13, -11, -19 - f, -19, -14 - f, -18, -16 - f * 1.4, -28, -8 - f, -23, -5 - f * 1.6, -33, 0 - f, -24, 5 - f * 1.2, -29, 6, -16], s.accL)
      dab([-9, -13, -12 - f, -19, -7 - f, -18, -5 - f * 1.3, -26, 0 - f * 0.6, -18, 2, -14], '#ffc24a')
      for (const d of [-1, 1]) {
        // The neck guard: three laced plates on each side.
        const q = (x: number) => 1 + x * d
        shape([q(11), -7, q(20), -2, q(22), 9, q(18), 12.6, q(10), 9], s.base)
        dab([q(11), -7, q(20), -2, q(20.6), 1.6, q(11), -2], d < 0 ? s.shade : s.light)
        stroke([q(11), -1.6, q(20.8), 2.2], 1.3, s.trim)
        stroke([q(11), 3.6, q(21.4), 6.8], 1.3, s.trim)
        stroke([q(18), 12, q(21.6), 8.6, q(19.6), -1.8], 1.5, s.trim)
      }
      for (const d of [-1, 1]) {
        const q = (x: number) => 1 + x * d
        shape([q(6.6), -10, q(14), -7, q(21), -12.6, q(24), -21, q(22.6), -28.6, q(18.6), -20.6, q(13.4), -16, q(8), -16], s.trim)
        dab([q(14), -7, q(21), -12.6, q(24), -21, q(22.6), -28.6, q(21), -19, q(16.4), -12.6, q(9), -9], s.trimS)
        stroke([q(12), -15, q(13.6), -9.6], 1, s.trimS)
        stroke([q(16), -17.4, q(18.6), -12.6], 1, s.trimS)
      }
      slab(-13.6, -11, 29.2, 25, 9, s.acc)
      mask(4, 4.4, 12.4, 9.6, s, '#d9705a')
      shape([-15.6, -1.6, -14, -11.6, -6, -18.4, 1.4, -23.4, 9, -18.4, 16.6, -11.6, 18, -1.6, 11, -2.4, 4.6, 2.4, -2, -2.4], s.base)
      dab([-15.6, -1.6, -14, -11.6, -6, -18.4, 1.4, -23.4, 0, -10, -4, -3], s.shade)
      dab([1.4, -23.4, 9, -18.4, 16.6, -11.6, 17, -8, 8, -14, 2.6, -16], s.light)
      stroke([-15, -2.2, -2, -3, 4.6, 1.6, 11, -3, 17.4, -2.2], 2.1, s.trim)
      // The flame on the brow.
      dab([2, -17, 6.4, -12.4, 7.6, -8, 4.4, -4.4, 1, -7.4, 1.2, -10.6, 2.8, -9.4, 3.2, -12.6], s.trim)
      dab([3.8, -11, 5.6, -8.4, 4.2, -6, 2.8, -7.8], s.base)
      eyes(b, 0, 4.2, 10, 2.8, s, 'sharp')
      swirl(-4.6, 9.4, 2, s.mark, 1.3, 3.4, -1)
      swirl(13.8, 9.4, 1.9, s.mark, 1.3, 0)
      mouth(b, 5, 9.6, () => stroke([2, 11, 5, 7.6, 8, 11], 1.8, NIGHT, true))
      break
    }
    case 2: {
      shape([-15, 9, -14.4, -4, -6, -12, 10, -12, 17.6, -3, 17, 9, 8, 14.4, -7, 14.4], s.base, true)
      dab([-14.6, 8, -14, -4, -7, -11, -9, 0, -8, 13.6], s.shade, true)
      mask(4.4, 4, 11.8, 9.6, s)
      dab([1.4, -5.4, 7.6, -5.4, 4.6, 0], s.mark)
      eyes(b, 0.2, 3, 9, 2.8, s, 'smile')
      swirl(-4, 8, 2.4, s.mark, 1.3, 3.4, -1)
      swirl(13.4, 7.8, 2.1, s.mark, 1.3, 0)
      mouth(b, 5.2, 8.4, () => stroke([2.6, 8, 5.6, 11.4, 8.4, 7.6], 1.7, NIGHT, true))
      const [tx, ty] = tipOf(b),
        tilt = sway * 5
      // The crown follows its own tip. The brim is a wide bowl, so its inside shows.
      shape([-12, -8, -8.6, -20, tx * 0.55 - 3.4, ty * 0.6 - 7, tx, ty, tx * 0.45 + 7, ty * 0.55 - 7, 8, -21, 14, -9], s.acc)
      dab([-12, -8, -8.6, -20, tx * 0.55 - 3.4, ty * 0.6 - 7, tx * 0.5, ty * 0.6 - 4, -3, -19, -5, -8], s.accS)
      shape([-28, -3 + tilt, -21, -9.4 + tilt * 0.6, -10, -12.6, 8, -13.2, 21, -10.6 - tilt * 0.6, 30, -5.4 - tilt, 26, -1 - tilt, 13, -5.6, 2, -6.8, -10, -4.6, -22, 2.4 + tilt], s.acc)
      dab([-28, -3 + tilt, -14, -7.4, 2, -9.2, 15, -8, 30, -5.4 - tilt, 26, -1 - tilt, 13, -5.6, 2, -6.8, -10, -4.6, -22, 2.4 + tilt], s.accS)
      stroke([-27.4, -3 + tilt, -14, -7.4, 2, -9.2, 15, -8, 29.4, -5.2 - tilt], 1.6, s.trim)
      swirl(-17.6, -8 + tilt * 0.5, 2.2, s.accL, 1.2, 0)
      swirl(20, -8.6 - tilt * 0.5, 2.2, s.accL, 1.2, 3, -1)
      rope([-11.4, -12.6, 0, -14, 12.6, -13.2], s)
      // A bow of cord, and the star that fell for him alone. Other outfits found something else.
      const turn = Math.sin(b.t * 2) * 0.1
      tassel(-11.4, -11, 10, s, sway * 1.6 - 0.2)
      if (inside()) for (const d of [-0.8, 0.8]) { c.beginPath(); c.ellipse(-11.4 + d * 4, -13, 3.2, 1.9, d * 0.6, 0, 7); c.strokeStyle = s.trim; c.lineWidth = 1.5; c.stroke() }
      if (fit === 1) {
        oval(5, -18.4, 6.6, 6.6, s.trim)
        oval(7.8, -20, 5.2, 5.2, s.acc)
        dot(1.4, -17.6, 0.9, 1.6, WHITE)
      } else if (fit === 2) {
        for (let i = -1; i < 2; i++) feather(5, -12.6, 13 - Math.abs(i) * 2, 3.6, i * 0.62 + turn, i ? '#e0792e' : s.trim, i ? '#a8481c' : s.trimS, '#8f3a16')
      } else {
        const p = star(5, -18.6, 8.4, s.trim, 0.18 + turn)
        if (inside()) for (let i = 0; i < 10; i += 2) dab([5, -18.6, p[i], p[i + 1], p[(i + 2) % 20], p[(i + 3) % 20]], i % 4 ? s.trimS + 'aa' : '#fff3bb')
      }
      bead(tx, ty, 2.4, s)
      break
    }
    case 3: {
      const [tx, ty] = tipOf(b)
      shape([-10, -10, -6, -18, tx - 3.2, ty - 1, tx + 2, ty - 2, tx * 0.4 + 6, ty * 0.5 - 7, 10, -11], s.base)
      shape([-19, 11, -18.4, 0, -12.6, -9.6, -4, -15, 6, -15, 14.6, -9.6, 20, 0, 20.6, 11, 12, 13.6, -10, 14.4], s.base)
      dab([-19, 11, -18.4, 0, -12.6, -9.6, -6, -14, -11.6, -2, -11, 13.8], s.shade)
      swirl(-6, -9.6, 4, s.motif, 1.9, 0.4)
      dot(9.4, -10.8, 2.6, 1.8, '#ffffffd0', 0.5)
      mask(4.6, 3.6, 12.2, 10.2, s, '#ff8fa0')
      // Foam along the edge of the hood.
      stroke([-9.6, 9, -7.6, -1.4, -2, -6, 1.6, -4.4, 4.8, -7.4, 8, -4.4, 11.6, -6, 16.6, -1.4, 18, 9], 2.6, s.acc)
      dab([2, -4, 7.6, -4, 4.8, 0.4], s.mark)
      eyes(b, 0, 2.6, 9.8, 3.5, s, 'round')
      swirl(-4.4, 9, 2.1, s.mark, 1.3, 3.4, -1)
      swirl(14.2, 9, 2, s.mark, 1.3, 0)
      mouth(b, 5.2, 9.4, () => {
        dot(5.2, 9.4, 1.9, 2.3, NIGHT)
        dot(5.3, 10, 1.1, 1.3, '#e0566a')
      })
      oval(tx, ty, 3, 3, '#d8fbff')
      dot(tx - 0.8, ty - 0.8, 1, 1, WHITE)
      if (fit === 1) {
        // A lotus rests on the hood.
        for (let i = -2; i < 3; i++) feather(-10, -10, 15 - Math.abs(i) * 1.6, 3.6, i * 0.56 - 0.5, i % 2 ? '#fff2f7' : '#ffffff', '#ffc4d8', '#f6a8c4')
      }
      break
    }
    case 4: {
      // Fins for ears.
      for (const d of [-1, 1]) {
        const x = d < 0 ? -9 : 16,
          f = sway * 5
        shape([x, -3, x + d * 13, -9 + f, x + d * 10.4, -3 + f, x + d * 14, 1.4 + f, x + d * 9.6, 3.6, x + d * 11, 9 + f * 0.6, x, 8], s.light)
        stroke([x, 0, x + d * 10.6, -6 + f], 1, s.base)
        stroke([x, 2.6, x + d * 11, 1 + f], 1, s.base)
        stroke([x, 5, x + d * 8.6, 6.8], 1, s.base)
      }
      oval(1, 1.4, 15.4, 13.4, s.base)
      dab([-14, 2, -11, -7, -7, -2, -7.6, 8, -5, 13.4, -11.4, 9.4], s.shade, true)
      mask(4.6, 3.4, 11.9, 9.9, s, '#7aa3f0')
      dab([0, -6.6, 9.6, -6.6, 5, 0.2], s.mark)
      eyes(b, 0, 3, 9.6, 2.8, s, 'sharp')
      swirl(-4.4, 9, 2.1, s.mark, 1.3, 3.4, -1)
      mouth(b, 5.4, 9, () => {
        dab([0.6, 7.6, 5.4, 9, 10.6, 6.6, 9.4, 10.6, 5.6, 12, 2, 10.6], NIGHT)
        dab([1.8, 8.5, 5.4, 9.8, 9.6, 7.9, 8.7, 9.9, 5.5, 11, 2.7, 9.9], WHITE)
        stroke([5.4, 9.8, 5.4, 11], 0.6, NIGHT)
        stroke([7.8, 9, 7.6, 10.4], 0.6, NIGHT)
      })
      if (inside()) {
        // The eyeglass she does not need, on its chain.
        const ring = (r: number, w: number, col: string) => {
          c.beginPath()
          c.arc(10.2, 2.8, r, 0, 7)
          c.strokeStyle = col
          c.lineWidth = w
          c.stroke()
        }
        dot(10.2, 2.8, 5.4, 5.4, '#bfe8ff38')
        ring(5.9, 3, NIGHT)
        ring(5.9, 1.9, s.trim)
        stroke([7, 0, 9.4, -2], 1.3, WHITE)
        for (let i = 0; i < 5; i++) dot(14.6 + Math.sin(i * 0.9) * 1.6 + sway * i, 7.4 + i * 2, 0.9, 1.1, s.trim)
      }
      shape([-19, -6, -18, -15, -10, -22, 2, -24.4, 13, -21, 18.6, -12, 30, -12.6 - sway * 4, 28, -7 - sway * 3, 20, -3.8, 9, -6.4, -6, -5.4], s.acc)
      dab([-19, -6, -18, -15, -10, -22, -5, -23, -10, -13, -10, -6], s.accS)
      dab([6, -8, 18, -11, 30, -12.6 - sway * 4, 28, -7 - sway * 3, 20, -3.8, 9, -6.4], s.base)
      stroke([-17.6, -14.8, -10, -21.4, 2, -23.6, 12.6, -20.4, 17, -14], 1.5, s.trim)
      stroke([8, -6.6, 20, -4.6, 28, -7.4 - sway * 3, 29.4, -12 - sway * 4], 1.5, s.trim)
      rope([-18, -7.6, -5, -9, 8, -10, 17.6, -12.6], s)
      if (fit === 2) {
        // The ghost wears his bones.
        dot(1.6, -16, 4, 3.6, WHITE)
        dab([-0.8, -14, 4, -14, 3.4, -11.4, -0.2, -11.4], WHITE)
        dot(0.2, -16, 1.1, 1.3, NIGHT)
        dot(3.2, -16, 1.1, 1.3, NIGHT)
      } else if (inside()) {
        c.strokeStyle = s.trim
        c.lineWidth = 1.3
        for (let i = 0; i < 4; i++) {
          const a = (i * Math.PI) / 4 + 0.2
          stroke([1.6 - Math.cos(a) * 5.4, -16 - Math.sin(a) * 5.4, 1.6 + Math.cos(a) * 5.4, -16 + Math.sin(a) * 5.4], 1.2, s.trim)
        }
        c.beginPath()
        c.arc(1.6, -16, 3.7, 0, 7)
        c.lineWidth = 1.6
        c.stroke()
        dot(1.6, -16, 1.4, 1.4, s.trim)
      }
      tassel(-18, -6.6, 10, s, sway * 1.6 - 0.16, '#fff3e0', '#d9b48c')
      break
    }
    case 5: {
      // The crown is ice. Each point has a lit side and a dark one.
      const tint = s.base
      for (const [x, h, w, lean] of [[-13, 12, 4.4, -5], [15.4, 12, 4.4, 5], [-7, 20, 5, -3], [9.4, 20, 5, 3], [1.2, 28, 5.6, 0]] as const) {
        shape([x - w, -8, x - w * 0.9 + lean * 0.5, -8 - h * 0.55, x + lean, -9 - h, x + w * 0.9 + lean * 0.5, -8 - h * 0.55, x + w, -8], tint)
        dab([x - w, -8, x - w * 0.9 + lean * 0.5, -8 - h * 0.55, x + lean, -9 - h, x + lean * 0.4 - 0.6, -8], s.light)
        dab([x + w * 0.2, -8, x + lean * 0.7 + 1, -8 - h * 0.5, x + w * 0.9 + lean * 0.5, -8 - h * 0.55, x + w, -8], s.shade)
        stroke([x - w * 0.5, -10, x + lean * 0.8 - 1, -8 - h * 0.7], 0.8, WHITE)
      }
      shape([-18, 14, -17, -2, -11, -10, 1, -13, 13, -10, 18.4, -2, 19.6, 14, 13, 16.6, 11, 6, -7, 6, -10, 16.6], s.acc)
      dab([-18, 14, -17, -2, -11, -10, -5, -11.6, -11, -2, -12, 15.8], s.accS)
      stroke([-13.6, 12, -12.6, 0, -7, -8], 1.4, s.accL)
      stroke([16, 13, 15, 2, 11, -6], 1.4, s.accL)
      mask(4.2, 3.6, 11.6, 9.8, s, '#a9b8ff')
      dab([-9, 4, -6, -4, 1, -9.6, 4.4, -5.6, 8, -9.6, 14.4, -4, 16.6, 4, 12, -1, 4.4, -3.6, -3, -1], s.acc)
      eyes(b, 0, 3, 9, 2.8, s, 'calm')
      swirl(-4, 9, 2.1, s.mark, 1.4, 3.4, -1)
      swirl(13, 9, 2, s.mark, 1.4, 0)
      mouth(b, 4.8, 9.4, () => stroke([2.8, 9.2, 5, 11.4, 7.2, 9.2], 1.5, NIGHT, true))
      rope([-15.6, -4, -8, -10.4, 1, -12.4, 10.4, -10.4, 17, -4], s)
      shape([4, -3, 0.2, -9.4, 4, -17, 7.8, -9.4], '#9fd6ff')
      dab([4, -3, 0.2, -9.4, 4, -17], '#e4f6ff')
      dab([4, -3, 7.8, -9.4, 4, -9.4], '#4f97ea')
      for (const x of [-15.4, 17.4]) {
        const l = sway * 1.5
        bead(x, -2, 1.9, s)
        shape([x + l * 2 - 2, 2.4, x + l * 2 + 2, 2.4, x + l * 5 + 1.6, 9, x + l * 6, 12, x + l * 5 - 1.6, 9], '#bfe6ff')
        dab([x + l * 2 - 2, 2.4, x + l * 2, 2.4, x + l * 6, 12, x + l * 5 - 1.6, 9], WHITE)
      }
      break
    }
    case 6: {
      // Five plumes, the middle one tallest. They close a little when she runs.
      for (const [i, a, l] of [[0, -1.5, 17], [1, 0.62, 18], [2, -1.06, 23], [3, 0.14, 25], [4, -0.48, 29]] as const)
        feather(-2 + i * 0.6, -8, l, 4.6, a + sway * 1.3, i % 2 ? s.acc : s.base, i % 2 ? s.accS : s.shade, i % 2 ? s.trim : s.accL)
      oval(0.6, 1, 15.2, 13.8, s.base)
      dab([-14, 2, -11, -7, -6, -11, -8, 0, -7, 8, -4, 14, -10.6, 10], s.shade, true)
      swirl(-6.6, -6, 3.2, s.motif, 1.5, 0.4)
      mask(4.8, 3, 11.8, 10.2, s)
      // A tiara shaped like a beak, with a stone in it.
      shape([-7, -4, -3, -11, 4.8, -13.4, 12.6, -11, 16, -4, 9.4, -5.6, 5, 2, 0, -5.6], s.trim)
      dab([5, 2, 9.4, -5.6, 16, -4, 12.6, -11, 4.8, -13.4, 5, -6], s.trimS + '88')
      shape([4.8, -4, 2, -7.4, 4.8, -11, 7.6, -7.4], s.mark)
      dot(4, -8.2, 0.9, 0.9, WHITE)
      eyes(b, -0.2, 3, 9.8, 2.9, s, 'round')
      // Painted wings beside the eyes.
      for (const [x, d] of [[-4.8, -1], [14.6, 1]] as const) {
        dab([x, 1.4, x + d * 3.8, -1.8, x + d * 1, 3.6], s.mark)
        dab([x, 4, x + d * 3, 3, x + d * 0.4, 5.8], s.acc)
      }
      mouth(b, 5.2, 8.6, () => {
        stroke([2.4, 8.2, 5.2, 11.6, 8.4, 7.8], 1.7, NIGHT, true)
        dot(5.3, 10.2, 1.2, 0.8, s.mark)
      })
      feather(-9.6, 5, 12, 2.9, 3.14 + 0.3 - sway * 1.2, s.acc, s.accS, s.trim)
      bead(-9.6, 5, 1.9, s)
      break
    }
    case 7: {
      oval(0.8, 1.4, 15, 13, s.acc === '#e2b665' ? '#35566b' : s.accS)
      dab([-14, 4, -12, -5, -6, -8, -8, 2, -6, 12, -11, 9], '#00000030', true)
      mask(4.6, 3.8, 12, 9.8, s)
      // Barbels, like those of an old carp.
      for (const [x, d] of [[-3.4, -1], [13.4, 1]] as const) {
        limb([x, 9, x + d * 4, 10.4 + sway * 2, x + d * 7, 14.4 + sway * 5], 1.6, s.motif)
      }
      eyes(b, 0, 3.4, 9.6, 2.9, s, 'sleepy')
      for (const [x, y] of [[-4.4, 7], [-2.6, 8.6], [12, 8.6], [13.8, 7]] as const) stroke([x - 1.1, y, x, y + 1.5, x + 1.1, y], 1, s.mark, true)
      mouth(b, 5, 9.4, () => {
        stroke([1.8, 9.4, 4, 11.4, 5.2, 9.6], 1.5, NIGHT, true)
        stroke([5.2, 9.6, 6.6, 11.4, 8.6, 9.2], 1.5, NIGHT, true)
      })
      // The straw hat: one wide cone, plaited in rings, with a patch sewn over a hole.
      const t = sway * 5
      shape([-27, -0.6 + t, -15, -9.4, -4, -18, 3, -22.6, 9, -18, 20, -9.4, 31, -0.6 - t, 17, -2.4, 3, -3.4, -12, -2.4], s.acc)
      dab([-27, -0.6 + t, -15, -9.4, -4, -18, 3, -22.6, -2, -12, -6, -3], s.accS + 'aa')
      dab([-27, -0.6 + t, -12, -4, 3, -5, 17, -4, 31, -0.6 - t, 17, -2.4, 3, -3.4, -12, -2.4], s.accS)
      stroke([-15, -7.4, 3, -11, 21, -7.4], 1.1, s.accL, true)
      stroke([-9, -12.6, 3, -16, 15, -12.6], 1.1, s.accL, true)
      for (const [x, y, e, f] of [[3, -21, -12, -5], [3, -21, 2.6, -6], [3, -21, 17, -5]] as const) stroke([x, y, e, f], 0.9, s.accL)
      dab([9, -14, 15, -11.6, 14, -6.6, 8, -8], s.motif)
      stroke([9, -14, 15, -11.6, 14, -6.6, 8, -8, 9, -14], 0.8, WHITE)
      bead(3, -22.6, 2.2, s)
      // A float hangs from the brim, as if he had just put the rod away.
      const fx = 29 + sway * 9
      limb([30, -0.8 - t, fx, 7], 0.9, '#f6f0e0')
      oval(fx, 9.6, 2.8, 3.1, '#fff6ea')
      dab([fx - 2.8, 9.6, fx + 2.8, 9.6, fx + 1.8, 12, fx, 12.7, fx - 1.8, 12], '#e5322f')
      break
    }
  }
}
// The tips of hats and hoods are cloth in the world. This brings the last point into head space.
function tipOf(b: Body): [number, number] {
  const q = b.cloth[0].pts[b.cloth[0].pts.length - 1],
    [ox, oy] = place(b, 'head', 0, 0),
    m = matrix(b),
    r = headTurn(b) - b.spin
  const x = ((q.x - b.x) * b.face - ox) / (Math.abs(m.sx) < 0.3 ? 0.3 * Math.sign(m.sx || 1) : m.sx),
    y = (q.y - b.y - oy) / m.sy
  return [Math.cos(-r) * x - Math.sin(-r) * y, Math.sin(-r) * x + Math.cos(-r) * y]
}
