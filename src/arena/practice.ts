import { balance, BOX } from './balance.ts'
import { send } from './drops.ts'
import { equip, field, place, type Match, type Player } from './model.ts'
import { spot } from './drops.ts'
import { RAIL, weapons } from './weapons.ts'

// The practice range. It wraps the ordinary match from outside: the rules, the server and the wire format do not know
// it, so nothing in here can ever reach an online match. Only a local game started as practice calls it.
export type Bench = { gun: number; endless: boolean; quick: boolean; shapes: boolean }
export const bench = (): Bench => ({ gun: 0, endless: true, quick: true, shapes: false })
export const practiceRules = { rounds: 9, seconds: 90, pool: 'all', monsters: false, moments: false, healing: true, bonuses: true, boxes: true, hazards: true, abilities: true, party: false } as const
const BACK = 75 // Ticks until somebody who fell stands again.
/** What the last shots did: the last blow, everything in the last three seconds, and the sum. */
export type Tally = { last: number; recent: { t: number; n: number }[]; sum: number; seen: number }
export const tally = (): Tally => ({ last: 0, recent: [], sum: 0, seen: 0 })
export const rate = (v: Tally) => Math.round(v.recent.reduce((a, b) => a + b.n, 0) / 3)
export function assist(s: Match, me: number, b: Bench, waits: Map<number, number>, v: Tally, epoch: number) {
  for (const e of s.events) {
    if (e.id <= v.seen) continue
    v.seen = e.id
    if (e.type !== 'hit' || e.owner !== me || e.target === me) continue
    v.last = e.value
    v.sum += e.value
    v.recent.push({ t: s.t, n: e.value })
  }
  v.recent = v.recent.filter((r) => s.t - r.t < 180)
  // No round ever ends here.
  if (s.phase === 'result') Object.assign(s, { phase: 'live', epoch, winner: 0, draws: 0, frames: 0 })
  // Overtime never begins, and the mystery boxes start over. Cooldowns and hazards count on, so the clock itself runs.
  s.rules.seconds = 1e6
  if (!s.players.some((p) => p.hp)) s.bullets = []
  for (const p of s.players) {
    if (!p.hp) {
      const left = (waits.get(p.id) ?? BACK) - 1
      waits.set(p.id, left)
      if (left > 0) continue
      waits.delete(p.id)
      revive(s, p)
    }
    // A dummy recovers when it is left alone.
    if (p.id !== me && !p.hurt && s.t % 180 === 0) p.hp = balance.hp
  }
  const p = s.players.find((p) => p.id === me)!
  if (!p.hp) return
  if (b.gun && p.gun !== b.gun && p.gun !== RAIL) equip(p, b.gun, s.t)
  if (p.gun && p.gun !== RAIL) p.until = s.t + balance.power
  if (b.endless && weapons[p.gun].speed && p.gun !== RAIL && !p.wind && !p.burst) {
    p.ammo = Math.max(p.ammo, Math.min(weapons[p.gun].capacity, p.ammo + 1))
    p.reload = 0
    if (p.reserve >= 0) p.reserve = weapons[p.gun].reserve
  }
  if (b.quick && !p.spell && !p.cast) p.cool = 0
}
function revive(s: Match, p: Player) {
  const blocks = field(s),
    { wins } = p
  // Somewhere the ground still is: pieces of the stage may have fallen by now.
  place(p, (p.slot + s.t) % 5, s, blocks)
  const at = spot(s, blocks)
  if (!p.hp) return
  if (!blocks.some((b) => b.w && Math.abs(b.y - p.y) < 3 && p.x >= b.x && p.x <= b.x + b.w)) Object.assign(p, { x: at.x, y: Math.min(at.y, 560) - 2, ground: -1 })
  p.wins = wins
}
export const supplyNow = (s: Match, what: number) => send(s, what, field(s))
export const MYSTERY = BOX
