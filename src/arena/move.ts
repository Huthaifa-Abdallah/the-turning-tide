import { FEATHER, SPARK, balance } from './balance.ts'
import { solid, type Block } from './maps.ts'
import { L, R, JUMP, DASH, DROP, type Intent, type Player } from './model.ts'
export const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v))
export function move(p: Player, input: Intent, blocks: Block[], old: Block[]) {
  const { bits, angle } = input,
    pressed = bits & ~p.last
  p.last = bits
  if (!p.active && (!p.wind || (p.gun === 3 && p.wind > 4))) p.angle = angle
  if (p.flair) p.flair--
  const dir = Number(!!(bits & R)) - Number(!!(bits & L))
  if (p.rest) p.rest--
  if (p.land) p.land--
  if (p.fall) p.fall--
  if (p.buffer) p.buffer--
  if (pressed & JUMP) p.buffer = 7
  const base = blocks[p.ground]
  if (base?.w) {
    p.x += base.x - old[p.ground].x
    p.y += base.y - old[p.ground].y
    if (pressed & DROP && !solid(base)) {
      p.fall = 10
      p.ground = -1
      p.grace = 0
      p.y += 2
    }
  } else p.ground = -1
  if (p.ground >= 0) {
    p.grace = 6
    p.air = true
  } else if (p.grace) p.grace--
  if (p.buffer && (p.grace || p.air || p.bonus === FEATHER) && !p.dash) {
    if (!p.grace && !p.air) {
      p.bonus = p.bonusUntil = 0
      p.flair = 18
    } else if (!p.grace) p.air = false
    p.buffer = p.grace = p.land = 0
    p.ground = -1
    p.dy = -12.4
  }
  if (pressed & DASH && (!p.rest || (p.bonus === SPARK && p.rest <= 60 - balance.dashGap))) {
    if (p.rest) {
      p.bonus = p.bonusUntil = 0
      p.flair = 10
    }
    p.dash = 8
    p.rest = 60
    p.dx = 15 * (dir || Math.sign(Math.cos(angle)) || 1)
  }
  if (p.dash) {
    p.dash--
    p.dy = 0
  } else {
    const accel = p.ground >= 0 ? 1.55 : 0.83
    p.dx += clamp(dir * 5.2 - p.dx, -accel, accel)
    p.dy = Math.min(15, p.dy + (!(bits & JUMP) && p.dy < 0 ? 1.15 : 0.49))
  }
  const x = p.x
  const step = p.gun === 6 && p.wind === 1 && !p.dash ? Math.round(Math.cos(p.angle) * balance.pickStep) : 0
  p.x = clamp(x + p.dx + step, 15, 1265)
  for (const b of blocks) {
    if (!b.w || !solid(b) || p.y <= b.y || p.y - 43 >= b.y + b.h) continue
    const crossed = (x + 14 <= b.x && p.x + 14 > b.x) || (x - 14 >= b.x + b.w && p.x - 14 < b.x + b.w)
    // A foot that just misses the top of a solid edge is lifted onto it instead of stopping dead.
    if (crossed && p.y - b.y <= 6 && p.dy >= 0) {
      p.y = b.y
      continue
    }
    if (x + 14 <= b.x && p.x + 14 > b.x) {
      p.x = b.x - 14
      p.dx = p.dash = 0
    }
    if (x - 14 >= b.x + b.w && p.x - 14 < b.x + b.w) {
      p.x = b.x + b.w + 14
      p.dx = p.dash = 0
    }
  }
  const y = p.y,
    prev = p.ground
  p.y += p.dy
  p.ground = -1
  if (p.y < 114) {
    p.y = 114
    p.dy = 0
  }
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i]
    if (!b.w || p.x + 14 <= b.x || p.x - 14 >= b.x + b.w) continue
    if ((!p.fall || solid(b)) && y <= (prev === i ? b : old[i]).y + 0.001 && p.y >= b.y && p.dy >= 0) {
      if (p.dy > 5) p.land = 5
      p.y = b.y
      p.dy = 0
      p.ground = i
      p.air = true
      p.grace = 6
    } else if (solid(b) && y - 43 >= b.y + b.h && p.y - 43 < b.y + b.h) {
      // Clipping a corner by a few pixels slides past it rather than ending the jump.
      const left = p.x + 14 - b.x,
        right = b.x + b.w - (p.x - 14)
      const shift = left <= 6 ? -left : right <= 6 ? right : 0
      if (shift && !blocks.some((a) => a !== b && a.w && solid(a) && p.x + shift + 14 > a.x && p.x + shift - 14 < a.x + a.w && p.y > a.y && p.y - 43 < a.y + a.h)) {
        p.x += shift
        continue
      }
      p.y = b.y + b.h + 43
      p.dy = 0
    }
  }
}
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
