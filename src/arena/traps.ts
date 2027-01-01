import { balance } from './balance.ts'
import { effect, type Match } from './model.ts'
import type { Hit } from './combat.ts'
import type { Block } from './maps.ts'
import { seen } from './interact.ts'
import { stops } from './maps.ts'
import { cast } from './shape.ts'
import { chipIce } from './power.ts'

// What the new stages do on their own. Like the cannon of the Executioner, each is a function of the round clock: every
// screen shows the same warning, a fighter who joins late sees the same lane, and nothing has to be sent.
export const VOLCANO = 10,
  LASERS = 11,
  ABYSS = 12,
  HOURGLASS = 13,
  TOWER = 14
const second = 60

// Volcano Core. A column of lava every six seconds, always after one second of warning.
export const geyser = { every: 6 * second, warn: second, fire: 50, half: 58, vents: [640, 446, 834], top: 120, surface: 688, damage: 60, pop: 17 }
// Laser Trap. One lane every five seconds, always after one second of warning.
export const lane = { every: 5 * second, warn: second, fire: 26, r: 11, heights: [588, 486, 378, 222], x0: 40, x1: 1240 }
// The bottom of the Vertical Arena. It never rests and never moves.
export const grid = { y: 694, r: 9, damage: 60, pop: 15, x0: 250, x1: 1030 }

export type Trap = { phase: 'rest' | 'warn' | 'fire'; u: number; n: number; x: number; y: number; dir: 1 | -1 }
// A fixed shuffle for every round. Nothing comes twice in a row and every place has the same share.
const orders = [
  [0, 1, 2, 1, 0, 2],
  [0, 2, 1, 0, 1, 2],
  [0, 1, 2, 0, 2, 1],
]
const lanes = [
  [0, 2, 1, 3, 2, 0, 1, 2],
  [2, 0, 3, 1, 0, 2, 1, 0],
  [1, 2, 0, 2, 3, 0, 2, 1],
]
export function trapAt(map: number, t: number, round: number): Trap | undefined {
  const k = map === VOLCANO ? geyser : map === LASERS ? lane : undefined
  if (!k) return
  // Blow number n starts at n * every, and its warning one second earlier. The first one is number 1.
  const n = Math.floor((t + k.warn) / k.every),
    at = t - n * k.every
  let phase: Trap['phase'] = 'rest',
    u = 0
  if (n > 0 && at < 0) {
    phase = 'warn'
    u = 1 + at / k.warn
  } else if (n > 0 && at < k.fire) {
    phase = 'fire'
    u = at / k.fire
  }
  if (k === geyser) {
    const order = orders[round % 3]
    return { phase, u, n, x: geyser.vents[order[(n + order.length - 1) % order.length]], y: geyser.surface, dir: 1 }
  }
  const order = lanes[round % 3],
    dir = (n + Math.floor((n - 1) / lanes[0].length) + round) % 2 ? 1 : -1
  return { phase, u, n, x: dir > 0 ? lane.x0 : lane.x1, y: lane.heights[order[(n + order.length - 1) % order.length]], dir }
}
export const trapOf = (s: Match, t = s.t) => trapAt(s.map, t, s.round)
// How far the lane reaches: masonry and ice stop it.
export function laneEnd(v: Trap, blocks: Block[]) {
  const full = lane.x1 - lane.x0
  let best = 1,
    index = -1
  blocks.forEach((b, i) => {
    if (!stops(b) || (b.x <= lane.x0 && b.x + b.w <= lane.x0) || b.x >= lane.x1) return
    const t = cast(b, b, v.x, v.y, full * v.dir, 0)
    if (t < best) {
      best = t
      index = i
    }
  })
  return { x: v.x + full * v.dir * best, index }
}
// How tall the lava stands, from nothing to the top and back. Hit area and picture both use it.
export const column = (u: number) => geyser.surface - (geyser.surface - geyser.top) * Math.min(1, u * 7, (1 - u) * 5)
export function traps(s: Match, blocks: Block[], hits: Hit[]) {
  if (s.map < VOLCANO) return
  const v = trapOf(s)
  const once = (id: number, wait: number) => {
    if (s.t - (s.burns[id] ?? -999) < wait) return false
    s.burns[id] = s.t
    return true
  }
  if (v && s.t > 0 && (s.t + (s.map === VOLCANO ? geyser.warn : lane.warn)) % (s.map === VOLCANO ? geyser.every : lane.every) === 0)
    effect(s, v, 'danger', s.map === VOLCANO ? 11 : 12, 0, v.dir < 0 ? Math.PI : 0)
  if (v?.phase === 'fire' && v.u === 0) effect(s, v, s.map === VOLCANO ? 'geyser' : 'lane', v.n, 0, v.dir < 0 ? Math.PI : 0)
  const bodies = [...seen(s), ...s.monsters.filter((m) => !m.warn)]
  if (s.map === VOLCANO) {
    for (const p of bodies) {
      if (!p.hp) continue
      if (v?.phase === 'fire' && Math.abs(p.x - v.x) < geyser.half + 12 && p.y > column(v.u) && once(p.id, geyser.fire))
        hits.push({ target: p, source: 0, amount: geyser.damage, kick: (p.x < v.x ? -1 : 1) * 3, pop: geyser.pop, cause: 'Geyser', angle: -Math.PI / 2, fling: 26 })
      // The pool throws out whoever falls in, once for every fall.
      else if (p.y > geyser.surface - 4 && p.x > 318 && p.x < 962 && once(p.id, 24))
        hits.push({ target: p, source: 0, amount: 45, kick: (p.x < 640 ? -1 : 1) * 4, pop: 16, cause: 'Lava', angle: -Math.PI / 2, fling: 18 })
    }
  } else if (s.map === LASERS && v?.phase === 'fire') {
    const end = laneEnd(v, blocks),
      l = Math.min(v.x, end.x),
      r = Math.max(v.x, end.x)
    for (const p of bodies)
      if (p.hp && p.x + 13 > l && p.x - 13 < r && p.y > v.y - lane.r && p.y - 43 < v.y + lane.r && once(p.id, lane.fire + 4))
        // As much as a fighter has. Half of it behind a shield.
        hits.push({ target: p, source: 0, amount: balance.hp, kick: v.dir * 9, cause: 'Execution laser', angle: v.dir < 0 ? Math.PI : 0 })
    if (end.index >= 0 && blocks[end.index].kind === 'ice' && s.t % 6 === 0) chipIce(s, end.index, 16, end.x, v.y, v.dir < 0 ? Math.PI : 0, 0)
  } else if (s.map === TOWER)
    for (const p of bodies)
      if (p.hp && p.y > grid.y - grid.r && once(p.id, 30))
        hits.push({ target: p, source: 0, amount: grid.damage, kick: (p.x < 640 ? 1 : -1) * 3, pop: grid.pop, cause: 'Floor laser', angle: -Math.PI / 2, fling: 20 })
}
// Is this spot dangerous on tick t? The bots and the map check ask; margin widens the answer.
export function risky(map: number, round: number, t: number, x: number, y: number, blocks: Block[], margin = 0) {
  if (map === TOWER) return y > grid.y - grid.r - margin ? 2 : 0
  if (map === VOLCANO && y > geyser.surface - 6 - margin && x > 318 && x < 962) return 2
  const v = trapAt(map, t, round)
  if (!v || v.phase === 'rest') return 0
  const near =
    map === VOLCANO
      ? Math.abs(x - v.x) < geyser.half + 14 + margin
      : y > v.y - lane.r - margin && y - 45 < v.y + lane.r + margin && (laneEnd(v, blocks).x - x) * v.dir > -14
  return near ? (v.phase === 'fire' ? 2 : 1) : 0
}
