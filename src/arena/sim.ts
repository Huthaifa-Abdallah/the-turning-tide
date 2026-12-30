import { seedDrops } from './drops.ts'
import { timeline } from './moments.ts'
import { stages } from './maps.ts'
import {
  effect,
  equip,
  FALLBACK,
  field,
  fighter,
  idle,
  overtime,
  place,
  random,
  type Match,
  type Intent,
} from './model.ts'
import { move } from './move.ts'
import { expire, hurt, pickups, projectiles, weaponStep, type Hit } from './combat.ts'
import { dangers, encounters } from './encounters.ts'

export function reset(s: Match) {
  s.epoch++
  s.phase = 'lobby'
  s.winner = s.round = s.draws = s.t = 0
  s.leaders = []
  s.moment = null
  s.items = []
  s.monsters = []
  s.bullets = []
  s.events = []
  s.feed = []
  s.feedAt = []
  s.reason = ''
  s.players = s.players.map((p) => ({ ...fighter(p.id, p.slot, p.name, p.skin), online: p.online, away: p.away }))
}
export function begin(s: Match) {
  s.epoch++
  s.phase = 'countdown'
  s.frames = 180
  s.round++
  s.t = s.winner = s.focus = 0
  s.reason = ''
  s.bullets = []
  s.monsters = []
  s.events = []
  s.broken = []
  s.wear = []
  s.feed = []
  s.map = s.rules.map < 0 ? (s.map + 1) % stages.length : s.rules.map
  s.moment = null
  s.nextMoment = 360 + Math.floor(random(s) * 210)
  s.feedAt = []
  const blocks = field(s)
  s.nextSpawn = 540 + Math.floor(random(s) * 330)
  let i = 0
  // Rotate the paired spawns together in duels.
  const count = s.players.filter((p) => p.online && (!s.leaders.length || s.leaders.includes(p.id))).length
  for (const p of s.players) {
    const index = count === 2 ? (((s.round - 1) % 2) + i) % 2 : (i + s.round - 1) % 5
    place(p, index, s, blocks)
    if (p.hp) i++
  }
  seedDrops(s)
}
function final(s: Match, id: number, reason: string) {
  s.winner = id
  s.reason = reason
  s.phase = 'final'
  s.epoch++
}
function advance(s: Match) {
  const candidates = s.players.filter((p) => p.online && (!s.leaders.length || s.leaders.includes(p.id)))
  if (candidates.length < 2) return final(s, candidates[0]?.id || 0, 'Forfeit')
  if (s.round >= s.rules.rounds) {
    const best = Math.max(...candidates.map((p) => p.wins))
    const tied = candidates.filter((p) => p.wins === best)
    if (tied.length === 1) return final(s, tied[0].id, 'Most rounds won')
    if (s.leaders.length && s.draws >= 3) {
      tied.sort((a, b) => b.damage - a.damage || b.kills - a.kills)
      const [a, b] = tied
      return a.damage === b.damage && a.kills === b.kills
        ? final(s, 0, 'Shared victory · identical scores')
        : final(s, a.id, 'Draw limit · damage, then eliminations')
    }
    if (!s.leaders.length) s.draws = 0
    s.leaders = tied.map((p) => p.id)
  }
  begin(s)
}
export function step(s: Match, inputs: Map<number, Intent>) {
  if (s.phase === 'lobby' || s.phase === 'final') return
  if (s.phase === 'result') {
    if (!--s.frames) advance(s)
    return
  }
  if (s.phase === 'countdown') {
    if (!--s.frames) {
      s.phase = 'live'
      s.epoch++
    }
    return
  }
  const old = field(s)
  s.t++
  timeline(s)
  const blocks = field(s),
    buttons = new Map<number, number>(),
    hits: Hit[] = []
  if (overtime(s) === -300 || overtime(s) === 0) effect(s, { x: 640, y: 350 }, 'warning')
  for (const p of s.players) {
    if (!p.hp) {
      if (p.dead) p.dead--
      continue
    }
    if (p.hurt) p.hurt--
    if (p.credit) p.credit--
    const cmd = inputs.get(p.id) ?? { ...idle, angle: p.angle }
    expire(p, s.t)
    if (cmd.bits & 512) p.queued = 0
    buttons.set(p.id, cmd.bits & ~p.last)
    if (p.gun && !p.active && !p.wind && !p.burst && buttons.get(p.id)! & FALLBACK) {
      equip(p, 0)
      p.cd = Math.max(p.cd, 10)
    }
    move(p, cmd, blocks, old)
  }
  pickups(s, buttons)
  for (const p of s.players) if (p.hp) weaponStep(s, p, p.last, blocks, hits)
  projectiles(s, blocks, old, hits)
  dangers(s, hits)
  encounters(s, blocks, hits)
  hurt(s, hits)
  s.monsters = s.monsters.filter((m) => m.life > 0 && m.hp > 0 && m.y < 765)
  const alive = s.players.filter((p) => p.hp)
  if (alive.length > 1) return
  const win = alive[0]
  if (win) {
    s.winner = win.id
    win.wins++
    s.draws = 0
  } else s.draws++
  s.phase = 'result'
  s.frames = 210
  s.epoch++
}
