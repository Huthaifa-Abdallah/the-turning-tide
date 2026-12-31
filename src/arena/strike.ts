import { stops, type Block } from './maps.ts'
import { trace, clamp } from './move.ts'
import type { Player, Monster } from './model.ts'
import { weapons } from './weapons.ts'

export function ray(blocks: Block[], x: number, y: number, a: number, length: number, r = 0) {
  const dx = Math.cos(a) * length,
    dy = Math.sin(a) * length
  let dist = length,
    index = -1
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i]
    if (!stops(b)) continue
    const t = trace(x, y, dx, dy, b.x - r, b.y - r, b.w + r * 2, b.h + r * 2)
    if (t <= 1 && t * length < dist) {
      index = i
      dist = t * length
    }
  }
  return { dist, index }
}
// True when stone, brass, a crate or ice stands between a point and that point plus (dx, dy).
export const blocksRay = (blocks: Block[], x: number, y: number, dx: number, dy: number) =>
  blocks.some((b) => stops(b) && trace(x, y, dx, dy, b.x, b.y, b.w, b.h) !== Infinity)
export function blade(p: Player, frame: number, blocks: Block[]) {
  const w = weapons[p.gun],
    u = clamp(frame / (w.active - 1), 0, 1),
    sign = Math.cos(p.angle) < 0 ? -1 : 1
  const angle = p.angle + (p.gun === 7 ? 0 : sign * (u * 2 - 1) * w.spread)
  const reach = p.gun === 7 ? w.range * (0.36 + 0.64 * Math.min(1, u * 1.5)) : w.range
  const x = p.x,
    y = p.y - 22
  const { dist, index } = ray(blocks, x, y, angle, reach)
  return { x, y, angle, dist, index, dx: Math.cos(angle) * dist, dy: Math.sin(angle) * dist, r: p.gun === 7 ? 6 : 11 }
}
// Capsule vs hurtbox. Test the shaft, straight edges and four rounded corners.
export function contact(b: ReturnType<typeof blade>, p: Player | Monster) {
  const w = 'kind' in p && p.kind === 2 ? 24 : 16,
    left = p.x - w,
    top = p.y - 45
  const { x, y, dx, dy, r } = b
  if (
    trace(x, y, dx, dy, left - r, top, 2 * w + 2 * r, 45) <= 1 ||
    trace(x, y, dx, dy, left, top - r, 2 * w, 45 + 2 * r) <= 1
  )
    return true
  for (const cx of [left, left + 2 * w])
    for (const cy of [top, p.y]) {
      const t = clamp(((cx - x) * dx + (cy - y) * dy) / (dx * dx + dy * dy || 1), 0, 1)
      if ((x + t * dx - cx) ** 2 + (y + t * dy - cy) ** 2 <= r * r) return true
    }
  return false
}
