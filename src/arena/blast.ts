import { breakable, type Hit } from './combat.ts'
import { seen } from './interact.ts'
import { effect, type Match, type Player, type Monster } from './model.ts'
import type { Block } from './maps.ts'
import { blastBodies } from './rigid.ts'
import { cast, clamp } from './shape.ts'
import { blocksRay } from './strike.ts'

export type Burst = { r: number; core: number; edge: number; kick: number; pop: number; self: number }
// Full damage in the middle, then a smooth fall to the edge. u is the distance as a share of the radius.
export const falloff = (b: { core: number; edge: number }, u: number) => (u >= 1 ? 0 : b.edge + (b.core - b.edge) * (1 - Math.max(0, u)) ** 1.4)
// From a point to the nearest part of a body.
const near = (p: Player | Monster, x: number, y: number) => Math.hypot(Math.max(0, Math.abs(p.x - x) - 14), Math.max(0, p.y - 44 - y, y - p.y))
// Cover counts when it hides the head, the middle and the feet.
const hidden = (blocks: Block[], p: Player | Monster, x: number, y: number) => [40, 22, 4].every((h) => blocksRay(blocks, x, y, p.x - x, p.y - h - y))
/** An explosion. look picks the picture: 1 rocket, 2 grenade, 3 orb, 4 mystery box. */
export function explode(s: Match, x: number, y: number, b: Burst, owner: number, cause: string, look: number, blocks: Block[], hits: Hit[]) {
  effect(s, { x, y }, 'boom', b.r, owner, 0, look)
  for (const a of [...seen(s), ...s.monsters]) {
    if (!a.hp || ('warn' in a && a.warn)) continue
    const d = near(a, x, y),
      u = d / b.r
    if (u >= 1 || hidden(blocks, a, x, y)) continue
    const mine = a.id === owner,
      way = Math.atan2(a.y - 24 - y, a.x - x),
      power = 1 - u * 0.55
    hits.push({
      target: a,
      source: owner,
      amount: Math.round(falloff(b, u) * (mine ? b.self : 1)),
      kick: (Math.abs(a.x - x) < 3 ? 0.01 : Math.cos(way)) * b.kick * power,
      pop: b.pop * power * clamp(0.75 - Math.sin(way) * 0.45, 0.4, 1.15),
      cause,
      angle: way,
      fling: Math.round(20 * power),
    })
  }
  // Scenery last: a wall that breaks now has still covered whoever stood behind it.
  blocks.forEach((a, i) => {
    if (!a.w || !(a.free || a.kind === 'frost' || a.kind === 'crate' || a.kind === 'ice')) return
    if (cast(a, a, x, y, 0.01, 0.01, b.r * 0.6) === Infinity) return
    breakable(s, a, i, Math.round(b.core * 0.9), -1, x, y, Math.atan2(a.y + a.h / 2 - y, a.x + a.w / 2 - x), owner)
  })
  blastBodies(s, x, y, b.r, 9, owner)
  s.bullets.forEach((v) => {
    // Snakes do not survive it.
    if (v.state !== undefined && v.gun === 9 && Math.hypot(v.x - x, v.y - y) < b.r * 0.7) v.left = 0
  })
}
