import type { Block } from './maps.ts'

// Geometry for blocks that can be turned. A block without an angle is a plain rectangle and takes the cheap path.
// Turned blocks rotate about their centre: x, y, w and h keep describing the rectangle before the turn.
export const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v))
export const turned = (b: Block) => b.a !== undefined
// Distance along a swept segment. A zero component never divides by zero.
export function trace(x: number, y: number, dx: number, dy: number, bx: number, by: number, w: number, h: number) {
  let a = 0,
    b = 1
  if (!dx) {
    if (x < bx || x > bx + w) return Infinity
  } else {
    const l = (bx - x) / dx,
      r = (bx + w - x) / dx
    a = Math.max(a, Math.min(l, r))
    b = Math.min(b, Math.max(l, r))
  }
  if (!dy) {
    if (y < by || y > by + h) return Infinity
  } else {
    const t = (by - y) / dy,
      u = (by + h - y) / dy
    a = Math.max(a, Math.min(t, u))
    b = Math.min(b, Math.max(t, u))
  }
  return a <= b ? a : Infinity
}
// From the arena into the block's own frame, where its top left corner is the origin.
export function inward(b: Block, x: number, y: number): [number, number] {
  const cx = x - b.x - b.w / 2,
    cy = y - b.y - b.h / 2,
    c = Math.cos(b.a || 0),
    s = Math.sin(b.a || 0)
  return [cx * c + cy * s + b.w / 2, cy * c - cx * s + b.h / 2]
}
export function outward(b: Block, x: number, y: number): [number, number] {
  const cx = x - b.w / 2,
    cy = y - b.h / 2,
    c = Math.cos(b.a || 0),
    s = Math.sin(b.a || 0)
  return [cx * c - cy * s + b.x + b.w / 2, cx * s + cy * c + b.y + b.h / 2]
}
// Where a point resting on the block at its old place is now.
export function carry(old: Block, b: Block, x: number, y: number): [number, number] {
  if (!turned(b)) return [x + b.x - old.x, y + b.y - old.y]
  const [u, v] = inward(old, x, y)
  return outward(b, u, v)
}
// How far along a segment it first meets the block, grown by r. The block may have moved from old to b meanwhile.
export function cast(b: Block, old: Block, x: number, y: number, dx: number, dy: number, r = 0) {
  if (!turned(b)) return trace(x, y, dx - b.x + old.x, dy - b.y + old.y, old.x - r, old.y - r, b.w + r * 2, b.h + r * 2)
  // Nothing outside the circle around the block can touch it.
  const cx = b.x + b.w / 2 - x,
    cy = b.y + b.h / 2 - y,
    far = Math.hypot(b.w, b.h) / 2 + r + 20
  if (Math.abs(cx) > far + Math.abs(dx) || Math.abs(cy) > far + Math.abs(dy)) return Infinity
  const [u, v] = inward(old, x, y),
    [m, n] = inward(b, x + dx, y + dy)
  return trace(u, v, m - u, n - v, -r, -r, b.w + r * 2, b.h + r * 2)
}
// The same question with the direction the surface faces. Shots that bounce need it. Nothing comes back for a start inside.
export function meet(b: Block, old: Block, x: number, y: number, dx: number, dy: number, r = 0) {
  const t = cast(b, old, x, y, dx, dy, r)
  if (t > 1) return
  const [u, v] = inward(old, x, y),
    [m, n] = inward(b, x + dx, y + dy),
    px = u + (m - u) * t,
    py = v + (n - v) * t
  // The nearest face at the place of contact. Corners go to the face the shot runs into harder.
  const gaps = [Math.abs(px + r), Math.abs(px - b.w - r), Math.abs(py + r), Math.abs(py - b.h - r)],
    into = [m - u, u - m, n - v, v - n]
  let k = -1
  for (let i = 0; i < 4; i++) if (into[i] > 0 && (k < 0 || gaps[i] < gaps[k] - 0.01 || (Math.abs(gaps[i] - gaps[k]) <= 0.01 && into[i] > into[k]))) k = i
  if (k < 0) return
  const nx = [-1, 1, 0, 0][k],
    ny = [0, 0, -1, 1][k],
    c = Math.cos(b.a || 0),
    s = Math.sin(b.a || 0)
  return { t, nx: nx * c - ny * s, ny: nx * s + ny * c }
}
export function holds(b: Block, x: number, y: number, r = 0) {
  if (!b.w) return false
  if (!turned(b)) return x >= b.x - r && x <= b.x + b.w + r && y >= b.y - r && y <= b.y + b.h + r
  const [u, v] = inward(b, x, y)
  return u >= -r && u <= b.w + r && v >= -r && v <= b.h + r
}
const pts = new Float64Array(8)
export function corners(b: Block, out: Float64Array | number[] = pts) {
  const c = Math.cos(b.a || 0),
    s = Math.sin(b.a || 0),
    hx = b.w / 2,
    hy = b.h / 2,
    x = b.x + hx,
    y = b.y + hy
  out[0] = x - hx * c + hy * s
  out[1] = y - hx * s - hy * c
  out[2] = x + hx * c + hy * s
  out[3] = y + hx * s - hy * c
  out[4] = x + hx * c - hy * s
  out[5] = y + hx * s + hy * c
  out[6] = x - hx * c - hy * s
  out[7] = y - hx * s + hy * c
  return out
}
// The lowest and highest value one coordinate takes while the other stays between l and r. k picks the free one.
function extent(b: Block, l: number, r: number, k: 0 | 1): [number, number] {
  const p = corners(b),
    o = 1 - k
  let min = Infinity,
    max = -Infinity
  for (let i = 0; i < 8; i += 2) {
    const j = (i + 2) % 8,
      u = p[i + o],
      v = p[j + o],
      a = p[i + k],
      e = p[j + k]
    if (u > l && u < r) {
      min = Math.min(min, a)
      max = Math.max(max, a)
    }
    for (const at of [l, r])
      if ((u <= at && v >= at) || (u >= at && v <= at)) {
        const q = u === v ? a : a + ((e - a) * (at - u)) / (v - u)
        min = Math.min(min, q)
        max = Math.max(max, q)
      }
  }
  return [min, max]
}
// Top and bottom of the block between two x values. Infinity when it is not there at all.
export function rise(b: Block, l: number, r: number): [number, number] {
  if (!b.w || r <= b.x - b.h || l >= b.x + b.w + b.h) return [Infinity, -Infinity]
  return extent(b, l, r, 1)
}
export function reachX(b: Block, t: number, d: number): [number, number] {
  return extent(b, t, d, 0)
}
// How many pixels of the span between l and r the block covers.
export function overlap(b: Block, l: number, r: number) {
  const p = corners(b)
  return Math.min(r, Math.max(p[0], p[2], p[4], p[6])) - Math.max(l, Math.min(p[0], p[2], p[4], p[6]))
}
// The slope of whichever face points up, however often a crate has been turned over.
export function slope(b: Block) {
  const a = b.a || 0,
    q = Math.PI / 2
  return b.kind === 'crate' ? a - Math.round(a / q) * q : a
}
// A plain rectangle that behaves like this block for something standing near x. Creatures and pickups use it.
export function flat(b: Block, x: number): Block {
  if (!turned(b) || !b.w) return b
  const p = corners(b),
    l = Math.min(p[0], p[2], p[4], p[6]),
    r = Math.max(p[0], p[2], p[4], p[6]),
    at = clamp(x, l + 1, r - 1),
    [t, d] = rise(b, at - 1, at + 1)
  return { ...b, a: undefined, x: l, w: r - l, y: t, h: Math.max(1, d - t) }
}
