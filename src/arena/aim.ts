import { aim, fingers } from '../input.ts'
import { balance, BOX, FROST, HOLE, HOOK, ORB, spell, TONIC } from './balance.ts'
import { sight } from './combat.ts'
import { seen } from './interact.ts'
import { ABILITY, field, L, R, TAKE, type Match, type Player } from './model.ts'
import { RAIL, weapons } from './weapons.ts'

// Playing the arena with thumbs. A mouse points at a pixel and a thumb cannot, so the game helps with the aim: it points
// at the nearest opponent in sight until the right thumb pulls in a direction, and then it only corrects a small miss.
// All of this happens before the command is sent. The rules and the server know nothing about it, and it only uses
// opponents that the player can see.
// Abilities that need a direction. Their button can be pulled to aim, and acts when it is let go.
export const aimed = (kit: number) => kit === ORB || kit === HOLE || kit === FROST || kit === HOOK
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
type Foe = { id: number; x: number; y: number; dx: number; dy: number }

// Where to point so that the shot and the target arrive together. What falls on its way is aimed higher.
export function lead(p: Player, foe: Foe) {
  const w = weapons[p.gun],
    far = Math.hypot(foe.x - p.x, foe.y - p.y),
    flight = Math.min(26, w.speed ? far / w.speed : w.wind),
    y = foe.y + Math.max(-70, Math.min(70, foe.dy * flight * 0.6)) - 0.5 * w.drop * flight * flight
  return Math.atan2(y - p.y, foe.x + foe.dx * flight - p.x)
}
export function foes(s: Match, p: Player): Foe[] {
  return [
    ...seen(s).filter((v) => v.id !== p.id && !v.veil),
    ...s.monsters.filter((m) => m.hp > 0).map((m) => ({ id: m.id, x: m.x, y: m.y, dx: 0, dy: 0 })),
  ]
}
// The nearest opponent, with a clear line first. The last one keeps a small advantage, so the aim does not jump about.
export function nearest(s: Match, p: Player, last = 0) {
  const blocks = field(s, s.t)
  let best: Foe | undefined,
    score = Infinity
  for (const foe of foes(s, p)) {
    const v =
      Math.hypot(foe.x - p.x, foe.y - p.y) * (foe.id < 0 ? 1.35 : 1) +
      (sight(blocks, p.x, p.y - 22, foe.x - p.x, foe.y - p.y) ? 0 : 260) -
      (foe.id === last ? 70 : 0)
    if (v < score) {
      score = v
      best = foe
    }
  }
  return best
}
// A thumb misses by a few degrees. A pull that is this close to an opponent in the open goes to them.
export const MAGNET = 0.15
export function correct(s: Match, p: Player, angle: number) {
  const blocks = field(s, s.t)
  let best: { angle: number; foe: Foe } | undefined,
    gap = MAGNET
  for (const foe of foes(s, p)) {
    const to = lead(p, foe),
      off = Math.abs(wrap(to - angle))
    if (off < gap && sight(blocks, p.x, p.y - 22, foe.x - p.x, foe.y - p.y)) {
      gap = off
      best = { angle: to, foe }
    }
  }
  return best
}
// What lies within reach. Empty hands take it at once. Giving something up for it is the player's decision.
export function within(s: Match, p: Player) {
  let ask = false
  for (const a of s.items) {
    if (Math.hypot(a.x - p.x, a.y - p.y) > 47) continue
    if (a.gun === p.gun || a.gun === p.bonus || (a.gun > 0 && p.gun === RAIL) || (a.gun === TONIC && p.hp >= balance.hp)) continue
    const spent = weapons[p.gun].speed > 0 && !p.ammo && !p.reserve
    if (a.gun === BOX ? false : a.gun === TONIC ? p.hp <= balance.hp - 25 : a.gun < 0 ? !p.bonus : !p.gun || spent) return { take: true, ask: false }
    ask = true
  }
  return { take: false, ask }
}

// One player's thumbs as a command. squash is how much wider than high a pixel of the arena is on this screen.
export type Spot = { id: number; x: number; y: number } | null
const lasts = [0, 0]
export function read(s: Match, p: Player, seat: number, squash: number) {
  let bits = fingers(seat),
    spot: Spot = null,
    angle: number,
    far = 300
  const power = !!(bits & ABILITY),
    pull = seat ? null : power ? aim.cast : aim.drag,
    stick = !seat && aim.on && Math.hypot(aim.x, aim.y) > 0.3 ? [aim.x, aim.y] : null,
    way = pull && (pull[0] || pull[1]) ? pull : stick
  if (way) {
    angle = Math.atan2(way[1] * squash, way[0])
    far = (pull ? spell.hole.reach : 430) * Math.min(1, Math.hypot(...way))
    // Ice, a rope and a black hole go to a place, not to an opponent.
    const help = pull ? undefined : correct(s, p, angle)
    if (help) {
      angle = help.angle
      far = Math.hypot(help.foe.x - p.x, help.foe.y - p.y)
      spot = { id: help.foe.id, x: help.foe.x, y: help.foe.y - 22 }
    } else spot = { id: p.id, x: Math.cos(angle) * 210, y: Math.sin(angle) * 210 - 22 }
  } else {
    const foe = nearest(s, p, lasts[seat]),
      side = bits & L ? -1 : bits & R ? 1 : Math.cos(p.angle) < 0 ? -1 : 1
    lasts[seat] = foe?.id ?? 0
    if (foe) {
      angle = lead(p, foe)
      far = Math.hypot(foe.x - p.x, foe.y - p.y)
      spot = { id: foe.id, x: foe.x, y: foe.y - 22 }
    } else angle = side < 0 ? Math.PI : 0
    if (power && p.kit === HOOK) angle = side < 0 ? -2.2 : -0.94
    // Falling: a step under the feet. Otherwise a wall towards the opponent.
    if (power && p.kit === FROST) angle = p.ground < 0 && p.dy > 2 ? Math.PI / 2 : Math.cos(angle) < 0 ? Math.PI : 0
  }
  if (within(s, p).take) bits |= TAKE
  return { bits, angle, far, spot }
}
