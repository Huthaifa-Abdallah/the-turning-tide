import { FEATHER, SPARK, balance } from './balance.ts'
import { solid, type Block } from './maps.ts'
import { L, R, JUMP, DASH, DROP, type Intent, type Player } from './model.ts'
import { carry, clamp, inward, overlap, reachX, rise, slope } from './shape.ts'
import { haste, pace } from './interact.ts'
export { clamp, trace } from './shape.ts'
// Something a fighter did to a block this tick: landed on it, pushed off it, or leaned into it.
export type Touch = { i: number; x: number; y: number; vx: number; vy: number; how: 'land' | 'jump' | 'lean' | 'dash' | 'head' }
// Movement timing, in ticks of a sixtieth of a second.
export const feel = {
  buffer: 9, // A jump pressed this long before landing still counts.
  grace: 7, // And this long after leaving an edge.
  run: 5.2,
  jump: 12.4,
  rise: 0.49,
  fall: 0.7, // Coming down is quicker than going up, so jumps follow each other faster at the same height.
  cut: 1.15,
  hang: 0.34, // Near the top, with jump held.
} as const
export function move(p: Player, input: Intent, blocks: Block[], old: Block[], touched?: Touch[]) {
  const { bits, angle } = input,
    pressed = bits & ~p.last
  p.last = bits
  if (!p.active && (!p.wind || ((p.gun === 3 || p.gun === 13) && p.wind > 4))) p.angle = angle
  if (p.flair) p.flair--
  const dir = Number(!!(bits & R)) - Number(!!(bits & L))
  if (p.rest) p.rest--
  if (p.land) p.land--
  if (p.fall) p.fall--
  if (p.fling) p.fling--
  if (p.buffer) p.buffer--
  if (pressed & JUMP) p.buffer = feel.buffer
  const base = blocks[p.ground]
  let glide = 0,
    slick = false,
    vx = 0,
    vy = 0
  if (base?.w) {
    const x = p.x,
      y = p.y
    ;[p.x, p.y] = carry(old[p.ground], base, x, y)
    if (p.y < y && base.kind === 'ice' && !free(p, p.x, p.y, blocks, base)) {
      // Ice that rises against a ceiling goes on without its rider.
      p.y = y
      p.ground = -1
      p.fall = 24
    }
    vx = base.a === undefined ? 0 : clamp(p.x - x, -5, 5)
    vy = base.a === undefined ? 0 : clamp(p.y - y, -3, 0)
    const lean = slope(base)
    if (Math.abs(lean) > 0.1 && base.kind !== 'swing') glide = Math.sin(lean) * 13
    slick = !!base.slick
    // Not where stone begins right under the ledge: two pixels down would already be inside it.
    if (pressed & DROP && !solid(base) && free(p, p.x, p.y + 2, blocks)) {
      p.fall = 10
      p.ground = -1
      p.grace = 0
      p.y += 2
    }
  } else p.ground = -1
  if (p.ground >= 0) {
    p.grace = feel.grace
    p.air = true
  } else if (p.grace) p.grace--
  // A jump ends a dash instead of waiting for it, and keeps most of its speed.
  if (p.buffer && (p.grace || p.air || p.bonus === FEATHER) && (!p.dash || !p.cast)) {
    if (!p.grace && !p.air) {
      p.bonus = p.bonusUntil = 0
      p.flair = 18
    } else if (!p.grace) p.air = false
    if (p.ground >= 0) {
      touched?.push({ i: p.ground, x: p.x, y: p.y, vx: 0, vy: feel.jump, how: 'jump' })
      p.dx += vx
    }
    if (p.dash) p.dx = clamp(p.dx, -10.5, 10.5)
    p.buffer = p.grace = p.land = p.dash = 0
    p.ground = -1
    p.dy = vy - feel.jump
  }
  if (pressed & DASH && (!p.rest || (p.bonus === SPARK && p.rest <= 60 - balance.dashGap))) {
    if (p.rest) {
      p.bonus = p.bonusUntil = 0
      p.flair = 10
    }
    p.dash = 8
    p.rest = 60
    p.dx = 15 * (dir || Math.sign(Math.cos(angle)) || 1)
    if (p.ground >= 0) touched?.push({ i: p.ground, x: p.x, y: p.y, vx: -Math.sign(p.dx) * 6, vy: 0, how: 'dash' })
  }
  if (p.dash) {
    p.dash--
    p.dy = 0
  } else {
    const quick = pace(p),
      want = dir * feel.run * quick + glide + p.tugX * 7.6,
      turning = dir && p.dx * dir < 0
    let accel
    if (p.fling && p.ground < 0) accel = 0.16
    else if (p.ground >= 0) accel = slick ? (turning ? 0.42 : dir ? 0.5 : 0.14) : turning ? 2.3 : 1.55
    // Speed from a dash, a blast or a recoil fades slowly in the air while the fighter keeps going the same way.
    else accel = turning ? 1.25 : Math.abs(p.dx) > feel.run * quick && dir * p.dx >= 0 ? 0.3 : 0.83
    p.dx += clamp(want - p.dx, -accel, accel)
    const held = bits & JUMP
    p.dy = Math.min(
      bits & DROP && p.dy > 0 && !p.fall ? 18 : 15,
      p.dy +
        (p.dy < -1.6
          ? held
            ? feel.rise
            : feel.cut
          : p.dy < 1.6 && held
            ? feel.hang
            : p.dy < 0
              ? feel.cut
              : bits & DROP && !p.fall
                ? 1.05
                : feel.fall) *
          (p.fling ? 0.72 : 1) +
        p.tugY * 1.2,
    )
    if (p.tugY && p.dy < -12.4) p.dy = -12.4
  }
  const x = p.x
  const step = p.gun === 6 && p.wind > 0 && p.wind <= haste(p) && !p.dash ? Math.round(Math.cos(p.angle) * balance.pickStep) : 0
  p.x = clamp(x + p.dx + step, 15, 1265)
  let turnedOnes = false
  for (const b of blocks) {
    if (b.a !== undefined) {
      turnedOnes ||= b.w > 0
      continue
    }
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
    prev = p.ground,
    drop = p.dy
  p.y += p.dy
  p.ground = -1
  if (p.y < 114) {
    p.y = 114
    p.dy = 0
  }
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i]
    if (!b.w || b.a !== undefined || p.x + 14 <= b.x || p.x - 14 >= b.x + b.w) continue
    if ((!p.fall || solid(b)) && y <= (prev === i ? b : old[i]).y + 0.001 && p.y >= b.y && p.dy >= 0) {
      if (p.dy > 5) p.land = p.dy > 13 ? 8 : 5
      p.y = b.y
      p.dy = 0
      p.ground = i
      p.air = true
      p.grace = feel.grace
    } else if (solid(b) && y - 43 >= b.y + b.h && p.y - 43 < b.y + b.h) {
      // Clipping a corner by a few pixels slides past it rather than ending the jump.
      const left = p.x + 14 - b.x,
        right = b.x + b.w - (p.x - 14)
      const shift = left <= 6 ? -left : right <= 6 ? right : 0
      if (shift && free(p, p.x + shift, p.y, blocks, b)) {
        p.x += shift
        continue
      }
      p.y = b.y + b.h + 43
      p.dy = 0
    }
  }
  for (const b of blocks) if (b.firm && b.w) squeeze(p, b, blocks)
  if (!turnedOnes) return
  lean(p, blocks, old, x, y, prev, drop, touched)
  for (let i = 0; i < blocks.length; i++) if (steep(blocks[i])) incline(p, blocks, i, x, y, prev, drop)
}
// Ice that went up in the same tick somebody ran there moves them out to the nearer side.
function squeeze(p: Player, b: Block, blocks: Block[]) {
  const left = p.x + 14 - b.x,
    right = b.x + b.w - (p.x - 14)
  if (left <= 0 || right <= 0 || p.y <= b.y || p.y - 43 >= b.y + b.h) return
  for (const d of left < right ? [-left, right] : [right, -left]) {
    const x = p.x + clamp(d, -8, 8)
    if (x < 15 || x > 1265 || !free(p, x, p.y, blocks, b)) continue
    p.x = x
    if (p.dx * d < 0) p.dx = p.dash = 0
    return
  }
}
// Masonry that leans. It never moves, so which side of it a fighter is on can only change by going round it. Knowing
// the side makes the answer exact at any speed: a dash into the corner under it cannot press anybody through.
const steep = (b: Block) => b.kind === 'wall' && b.w > 0 && b.a !== undefined && Math.abs(b.a) > 0.15
function incline(p: Player, blocks: Block[], i: number, x: number, y: number, prev: number, drop: number) {
  const b = blocks[i],
    above = inward(b, x, y - 21)[1] < b.h / 2
  if (above) {
    const [top] = rise(b, p.x - 11, p.x + 11)
    // Walking down keeps the feet on it.
    if (top === Infinity || p.y < top - (prev === i && p.dy >= 0 ? 10 : 0) || (p.ground >= 0 && p.y <= top)) return
    if (drop > 5) p.land = drop > 13 ? 8 : 5
    p.y = top
    if (p.dy < 0) return
    p.dy = 0
    p.ground = i
    p.air = true
    p.grace = feel.grace
    return
  }
  const [, bottom] = rise(b, p.x - 13, p.x + 13)
  if (bottom === -Infinity || p.y - 43 >= bottom) return
  if (p.dy < 0) p.dy = 0
  if (p.ground < 0 && free(p, p.x, bottom + 43, blocks)) {
    p.y = bottom + 43
    return
  }
  // No room to go down: back out of the corner, to where the ceiling is high enough.
  const side = b.a! > 0 ? -1 : 1
  p.x = clamp(p.x + ((bottom + 43 - p.y) / Math.abs(Math.tan(b.a!))) * side, 15, 1265)
  if (p.dx * side < 0) p.dx = p.dash = 0
}
// Nothing solid and unturned where the fighter would stand.
const free = (p: Player, x: number, y: number, blocks: Block[], except?: Block) =>
  !blocks.some(
    (a) => a !== except && a.w && a.a === undefined && solid(a) && x + 14 > a.x && x - 14 < a.x + a.w && y > a.y && y - 43 < a.y + a.h,
  )
// Room to stand. The seam between two stacked crates is not a step: the upper one covers as much of it as the lower.
function open(p: Player, i: number, top: number, blocks: Block[]) {
  const wide = overlap(blocks[i], p.x - 11, p.x + 11)
  return !blocks.some((b, j) => {
    if (j === i || b.a === undefined || !b.w) return false
    const [t, d] = rise(b, p.x - 11, p.x + 11)
    return t < top - 9 && d > top - 40 && overlap(b, p.x - 11, p.x + 11) >= wide - 1.5
  })
}
// Crates and tilting platforms. Their top is wherever it is under the feet, and an overlap is worked out over a few
// ticks instead of at once, so a crate landing on somebody moves them aside and never traps them.
function lean(p: Player, blocks: Block[], old: Block[], x: number, y: number, prev: number, drop: number, touched?: Touch[]) {
  let best = Infinity,
    on = -1
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i]
    if (b.a === undefined || !b.w || p.dy < 0 || steep(b)) continue
    const [top] = rise(b, p.x - 11, p.x + 11)
    if (top === Infinity) continue
    const [was] = prev === i ? [Infinity] : rise(old[i], x - 11, x + 11),
      above = was === Infinity ? y <= top + 9 : y <= was + 9,
      // Walking down a slope keeps the feet on it. Up to nine pixels are climbed without a jump.
      down = prev === i ? 9 : 0
    if (above && p.y >= top - down && p.y - top < 24 && top < best && free(p, p.x, top, blocks) && (prev === i || open(p, i, top, blocks))) {
      best = top
      on = i
    }
  }
  if (on >= 0 && (p.ground < 0 || best < p.y)) {
    if (drop > 5) p.land = drop > 13 ? 8 : 5
    if (prev !== on && drop > 1) touched?.push({ i: on, x: p.x, y: best, vx: p.dx * 0.25, vy: drop, how: 'land' })
    p.y = best
    p.dy = 0
    p.ground = on
    p.air = true
    p.grace = feel.grace
  }
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i]
    if (b.a === undefined || !b.w || i === p.ground || steep(b)) continue
    const [top, bottom] = rise(b, p.x - 13, p.x + 13)
    if (top >= p.y - 1 || bottom <= p.y - 43) continue
    const [, low] = rise(old[i], x - 13, x + 13)
    // Only a real overlap stops the jump. A graze of up to six pixels is pushed aside below.
    if (p.dy < 0 && (low === -Infinity || y - 43 >= low - 5) && overlap(b, p.x - 13, p.x + 13) > 6) {
      if (!free(p, p.x, bottom + 43, blocks)) continue
      p.y = bottom + 43
      touched?.push({ i, x: p.x, y: bottom, vx: 0, vy: p.dy, how: 'head' })
      p.dy = 0
      continue
    }
    const [l, r] = reachX(b, p.y - 42, p.y - 2)
    if (l === Infinity) continue
    const left = p.x + 13 - l,
      right = r - (p.x - 13)
    if (left <= 0 || right <= 0) continue
    const side = left < right ? -1 : 1,
      shift = Math.min(Math.min(left, right), 7) * side
    // Leaning into a crate moves it at walking pace. A hanging platform is far too heavy.
    if (p.dx * side < 0) {
      touched?.push({ i, x: side < 0 ? l : r, y: p.y - 18, vx: p.dx, vy: 0, how: 'lean' })
      p.dx = b.kind === 'crate' ? clamp(p.dx, -1.9, 1.9) : 0
      p.dash = 0
    }
    const nx = clamp(p.x + shift, 15, 1265)
    if (free(p, nx, p.y, blocks)) p.x = nx
  }
}
