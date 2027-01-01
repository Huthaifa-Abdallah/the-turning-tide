import { balance } from './balance.ts'
import { limit, type Match } from './model.ts'
import type { Block } from './maps.ts'
import { ray, contact } from './strike.ts'
import type { Hit } from './combat.ts'
import { seen } from './interact.ts'

// The Solar Executioner. The whole attack is a function of the clock, so every screen shows the same beam and a fighter
// can read it from the first glow. Nothing here is random after the round has started.
export const LASER = 9
export const gun = { x: 640, y: 236, r: 23, arm: 26 }
export const beat = { idle: 190, charge: 66, warn: 30, fire: 84, cool: 80 }
const calm = beat.idle + beat.charge + beat.warn + beat.fire + beat.cool,
  // Overtime cuts the pause between shots, never the warning.
  hurried = calm - 120
export type Shot = { phase: 'idle' | 'charge' | 'warn' | 'fire' | 'cool'; u: number; angle: number; from: number; to: number; live: boolean; n: number }
const names = ['Left cut', 'Right cut', 'Sweep right', 'Sweep left', 'Twin pulse'] as const
export const plan = (round: number, n: number) => {
  // A fixed shuffle: no two attacks in a row are the same, and both sides are aimed at equally often.
  const order = [0, 1, 2, 4, 1, 0, 3, 4]
  return order[(n + round * 3) % order.length]
}
export function shotAt(t: number, round: number, limit: number): Shot {
  const rush = limit * 60
  let n = Math.floor(t / calm),
    at = t - n * calm,
    idle = beat.idle
  const last = Math.ceil(rush / calm)
  if (n >= last) {
    const late = t - last * calm
    n = last + Math.floor(late / hurried)
    at = late - (n - last) * hurried
    idle -= 120
  }
  const kind = plan(round, n),
    [from, to] = [
      [0.3, 0.3],
      [-0.3, -0.3],
      [0.46, -0.46],
      [-0.46, 0.46],
      [0.2, -0.2],
    ][kind]
  const base = { n, from, to, live: false }
  if (at < idle) return { ...base, phase: 'idle', u: at / idle, angle: from * Math.max(0, (at - idle + 40) / 40) }
  at -= idle
  if (at < beat.charge) return { ...base, phase: 'charge', u: at / beat.charge, angle: from }
  at -= beat.charge
  if (at < beat.warn) return { ...base, phase: 'warn', u: at / beat.warn, angle: from }
  at -= beat.warn
  if (at < beat.fire) {
    const u = at / beat.fire
    if (kind === 4) return { ...base, phase: 'fire', u, angle: u < 0.4 ? from : to, live: u < 0.4 || u > 0.62 }
    // Sweeps wait a moment in place before they move, and never outrun a fighter.
    const v = Math.max(0, (u - 0.14) / 0.86)
    return { ...base, phase: 'fire', u, angle: from + (to - from) * v, live: true }
  }
  at -= beat.fire
  return { ...base, phase: 'cool', u: at / beat.cool, angle: to * (1 - at / beat.cool) }
}
export const shotOf = (s: Match, t = s.t) => shotAt(t, s.round, limit(s))
// Measured from straight down. Positive angles lean left, so 0.3 lands left of the middle.
export function beam(angle: number, blocks: Block[]) {
  const a = Math.PI / 2 + angle,
    x = gun.x + Math.cos(a) * gun.arm,
    y = gun.y + Math.sin(a) * gun.arm,
    { dist } = ray(blocks, x, y, a, 620)
  return { x, y, angle: a, dx: Math.cos(a) * dist, dy: Math.sin(a) * dist, dist, index: -1, r: gun.r }
}
export function scorch(s: Match, blocks: Block[], hits: Hit[]) {
  if (s.map !== LASER) return
  const v = shotOf(s)
  if (v.phase !== 'fire' || !v.live) return
  const path = beam(v.angle, blocks)
  for (const p of [...seen(s), ...s.monsters]) {
    // Each fighter keeps an own count, so damage is the same whichever tick the beam first touches them.
    if (!p.hp || !contact(path, p)) continue
    const key = p.id
    const last = s.burns[key] ?? -99
    if (s.t - last < 6) continue
    s.burns[key] = s.t
    hits.push({ target: p, source: 0, amount: Math.round(balance.hp * 0.2), kick: p.x < path.x + path.dx ? -3 : 3, cause: 'Solar beam', angle: path.angle })
  }
}
export { names as shotNames }
