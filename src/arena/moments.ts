import { pools } from './weapons.ts'
import { balance, SPARK, TONIC } from './balance.ts'
import { roll } from './drops.ts'
import { stages, type Block } from './maps.ts'
import { bodyOf } from './rigid.ts'
import { effect, overtime, random, type Match } from './model.ts'

export const titles = ['Bell tide', 'Piston shift', 'Spillway', 'Prism ascent', 'Sky delivery', 'Falling stone', 'Crate drop', 'Rising gale', 'Deep freeze', 'Steam lift']
// Where new crates come down in the Bastion, and where the vents of the Executioner blow.
export const chutes = [110, 320, 640, 960, 1170]
export const vents = [318, 962]
export const lifted = (s: Match, x: number, y: number, t = s.t) => {
  if (s.map !== 9 || !s.moment) return false
  const n = age(s, t)
  return n >= 0 && n < 220 && y > 300 && vents.some((v) => Math.abs(v - x) < 34)
}
export const age = (s: Match, t = s.t) => (s.moment ? t - s.moment.start - balance.eventWarning : -10000)
export function platforms(s: Match, t: number, base: Block[]) {
  const n = age(s, t)
  if (!s.moment || n >= balance.eventLife) return base
  const lift = Math.min(1, Math.max(0, n / 40), Math.max(0, (balance.eventLife - n) / 40))
  const side = s.moment.side
  const add = (x: number, y: number, w: number, h: number, kind: Block['kind'], visible = true) => {
    base.push({ x, y, w: visible && n >= 0 ? w : 0, h, kind, dx: 0, dy: 0 })
  }
  switch (s.map) {
    case 0:
      for (const x of [126, 1034]) add(x, 648 - lift * 123, 120, 18, 'ledge')
      break
    case 1:
      for (let i = 0; i < 2; i++) add(i ? 790 : 456, 548, 34, 102, 'wall', (n < 180 ? side : 1 - side) === i)
      break
    case 2:
      add(355, 626, 570, 17, 'ledge')
      break
    case 3:
      add(572, 419 - lift * 123, 136, 19, 'lift')
      break
    case 5:
      add(side ? 987 : 243, 584, 50, 66, 'wall')
      break
  }
  return base
}
// Three crates that were lost come back from the sky.
function crates(s: Match) {
  const gone = s.broken.filter((i) => stages[s.map].blocks[i].free).slice(0, 3)
  gone.forEach((i, k) => {
    const x = chutes[(s.round + k * 2 + s.moment!.side) % chutes.length]
    s.broken = s.broken.filter((j) => j !== i)
    s.wear[i] = 0
    if (!bodyOf(s, i)) s.bodies.push({ i, x, y: 40 - k * 60, a: 0, vx: 0, vy: 2, va: 0.02 * (k - 1), rest: 0, hot: 0, by: 0 })
  })
}
// The cold closes the wounds: broken cover grows back where nobody stands.
function freeze(s: Match) {
  for (const i of [9, 10, 11]) if (s.broken.includes(i) && !occupied(s, stages[s.map].blocks[i])) s.broken = s.broken.filter((j) => j !== i)
  s.wear = s.wear.map((v) => Math.round((v || 0) / 2))
}
export function occupied(s: Match, b: Block) {
  return [...s.players, ...s.monsters].some(
    (p) => p.hp && p.x + 26 > b.x && p.x - 26 < b.x + b.w && p.y > b.y && p.y - 55 < b.y + b.h,
  )
}
export function timeline(s: Match) {
  if (!s.rules.moments || s.map > 9) return
  if (!s.moment && s.t >= s.nextMoment && overtime(s) < -balance.eventWarning - balance.eventLife) {
    if (s.monsters.some((m) => m.attack || m.wind)) {
      s.nextMoment += 90
      return
    }
    s.moment = { start: s.t, side: random(s) < 0.5 ? 0 : 1 }
    if (s.map === 4) {
      if (!s.rules.bonuses && !s.rules.healing && !pools[s.rules.pool].length) {
        s.moment = null
        s.nextMoment = s.t + 600
        return
      }
      if (s.items.some((a) => a.gun && a.y === 430 && a.x === (s.moment!.side ? 1202 : 78)))
        s.moment.side = 1 - s.moment.side
    }
    effect(s, { x: 640, y: 180 }, 'falling')
  }
  const n = age(s)
  if (!s.moment) return
  const side = s.moment.side
  if (n === 0 && s.map === 6) crates(s)
  if (n === 0 && s.map === 8) freeze(s)
  if (n === 0 || (s.map === 1 && n === 180)) {
    if (s.map === 4) {
      const x = side ? 1202 : 78,
        y = 430
      const gun = roll(s) || (s.rules.bonuses ? SPARK : TONIC)
      if (
        ![...s.players, ...s.monsters].some((p) => p.hp && Math.hypot(p.x - x, p.y - y) < 76) &&
        !s.items.some((a) => a.gun && Math.hypot(a.x - x, a.y - y) < 100)
      ) {
        s.items.push({ id: ++s.serial, x, y, gun, vx: 0, vy: 0, on: -1, born: s.t, until: 0, goal: y, delivery: true })
      }
    }
    if (
      platforms(s, s.t, []).some(
        (b) =>
          b.kind === 'wall' &&
          b.w &&
          (occupied(s, b) ||
            s.items.some((a) => a.gun && Math.abs(a.x - b.x - b.w / 2) < 54 && a.y > b.y && a.y <= b.y + b.h)),
      )
    ) {
      s.moment = null
      s.nextMoment = s.t + 270
      return
    }
  }
  if (n >= balance.eventLife) {
    s.items = s.items.filter((i) => !i.delivery)
    s.moment = null
    s.nextMoment = s.t + 540 + Math.floor(random(s) * 300)
  }
}
