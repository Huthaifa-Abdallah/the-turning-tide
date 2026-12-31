import { seedDrops } from './drops.ts'
import { lifted, timeline } from './moments.ts'
import { stages } from './maps.ts'
import {
  effect,
  FALLBACK,
  FIRE,
  JUMP,
  DASH,
  L,
  R,
  ABILITY,
  field,
  fighter,
  idle,
  overtime,
  place,
  random,
  setup,
  type Match,
  type Intent,
  type Player,
} from './model.ts'
import type { Block } from './maps.ts'
import { invoke, land, zones } from './power.ts'
import { move, type Touch } from './move.ts'
import { crush, physics, shove } from './rigid.ts'
import { scorch } from './laser.ts'
import { expire, hurl, hurt, pickups, projectiles, weaponStep, type Hit } from './combat.ts'
import { dangers, encounters } from './encounters.ts'

export function reset(s: Match) {
  s.epoch++
  s.phase = 'lobby'
  s.bodies = []
  s.broken = []
  s.wear = []
  s.winner = s.round = s.draws = s.t = 0
  s.leaders = []
  s.moment = null
  s.items = []
  s.monsters = []
  s.bullets = []
  s.zones = []
  s.events = []
  s.feed = []
  s.feedAt = []
  s.reason = ''
  s.players = s.players.map((p) => ({ ...fighter(p.id, p.slot, p.name, p.skin), bot: p.bot, ready: !!p.bot, online: p.online, away: p.away }))
}
export function begin(s: Match) {
  s.epoch++
  s.phase = 'countdown'
  s.frames = 180
  s.round++
  s.t = s.winner = s.focus = 0
  s.reason = ''
  s.bullets = []
  s.zones = []
  s.monsters = []
  s.events = []
  s.broken = []
  s.wear = []
  s.feed = []
  s.map = s.rules.map < 0 ? (s.map + 1) % stages.length : s.rules.map
  setup(s)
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
// Everything a fighter does from its own input before weapons resolve. The browser runs this too, for its own fighter.
export function act(s: Match, p: Player, input: Intent, blocks: Block[], old: Block[], hits?: Hit[]) {
  const cmd = p.stun ? { ...input, bits: input.bits & ~(FIRE | JUMP | DASH | L | R | ABILITY) } : input
  if (p.stun) p.stun--
  expire(p, s.t)
  if (cmd.bits & 512) p.queued = 0
  const pressed = cmd.bits & ~p.last
  if (p.gun && !p.active && !p.wind && !p.burst && pressed & FALLBACK) {
    p.angle = cmd.angle
    hurl(s, p)
  }
  invoke(s, p, pressed, cmd.angle, cmd.bits, blocks)
  const { x, y } = p
  if (lifted(s, p.x, p.y)) p.dy = Math.max(-9, Math.min(p.dy, 6) - 1.5)
  const touched: Touch[] = []
  move(p, cmd, blocks, old, touched)
  for (const v of touched) press(s, p, v)
  land(s, p, x, y, blocks, hits)
  return pressed
}
// Feet, shoulders and dashes push back on whatever is loose.
function press(s: Match, p: Player, v: Touch) {
  const crate = blocksKind(s, v.i) === 'crate'
  if (v.how === 'land') shove(s, v.i, v.x, v.y, v.vx * (crate ? 0.3 : 1), v.vy * (crate ? 0.16 : 1), p.id)
  else if (v.how === 'jump') shove(s, v.i, v.x, v.y, 0, v.vy * (crate ? 0.08 : 0.7), p.id)
  else if (v.how === 'dash') shove(s, v.i, v.x, v.y, v.vx * (crate ? 0.25 : 1), 0, p.id)
  else if (v.how === 'head') shove(s, v.i, v.x, v.y, 0, v.vy * 0.25, p.id)
  else if (crate) {
    const b = s.bodies.find((b) => b.i === v.i)
    // Walking pushes up to walking pace. A dash knocks the crate away.
    const want = Math.abs(v.vx) > 9 ? v.vx * 0.45 : Math.sign(v.vx) * 1.9
    if (b && (want - b.vx) * Math.sign(want) > 0) shove(s, v.i, v.x, b.y + 6, (want - b.vx) * (Math.abs(v.vx) > 9 ? 1 : 0.55), 0, p.id)
  }
}
const blocksKind = (s: Match, i: number) => stages[s.map].blocks[i]?.kind
export function step(s: Match, inputs: Map<number, Intent>) {
  if (s.phase === 'lobby' || s.phase === 'final') return
  if (s.phase === 'result') {
    // The round is over but the bodies are not: the last fighter still falls and the winner still lands.
    const was = field(s)
    physics(s, was)
    const still = field(s)
    for (const p of s.players) {
      if (p.dead) p.dead--
      if (!p.hp) continue
      if (p.hurt) p.hurt--
      if (p.flash) p.flash--
      if (p.active) p.active--
      if (p.y < 700) move(p, { bits: 0, angle: p.angle }, still, was)
    }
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
  physics(s, old)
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
    buttons.set(p.id, act(s, p, cmd, blocks, old, hits))
  }
  pickups(s, buttons, blocks)
  for (const p of s.players) if (p.hp) weaponStep(s, p, p.last, blocks, hits)
  projectiles(s, blocks, old, hits)
  if (s.zones.length) zones(s, blocks, hits)
  dangers(s, hits)
  crush(s, hits)
  scorch(s, blocks, hits)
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
