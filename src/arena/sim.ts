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
  lineup,
  overtime,
  place,
  random,
  setup,
  type Match,
  type Intent,
  type Player,
} from './model.ts'
import type { Block } from './maps.ts'
import { finish, invoke, land, muted, zones } from './power.ts'
import { move, type Touch } from './move.ts'
import { crush, physics, shove } from './rigid.ts'
import { scorch } from './laser.ts'
import { expire, hurl, hurt, pickups, projectiles, weaponStep, type Hit } from './combat.ts'
import { traps } from './traps.ts'
import { ghost, tug } from './interact.ts'
import { RAIL } from './weapons.ts'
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
  s.clones = []
  s.events = []
  s.feed = []
  s.feedAt = []
  s.reason = ''
  s.players = s.players.map((p) => ({ ...fighter(p.id, p.slot, p.name, p.skin), bot: p.bot, kit: p.kit, ready: !!p.bot, online: p.online, away: p.away }))
}
export function begin(s: Match) {
  s.epoch++
  s.phase = 'countdown'
  // A deciding round has a longer introduction.
  s.frames = s.leaders.length ? 270 : 180
  s.round++
  s.t = s.winner = s.focus = 0
  s.reason = ''
  s.bullets = []
  s.zones = []
  s.clones = []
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
  const spots = lineup(s, s.players.filter((p) => p.online && (!s.leaders.length || s.leaders.includes(p.id))).length)
  for (const p of s.players) {
    place(p, spots[i] ?? 0, s, blocks)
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
// Who the title is between once the round that just ended counts. A fighter with a reserved seat still belongs to it,
// so a short loss of connection decides nothing: the room waits for the seat (see room.ts).
export function finalists(s: Match) {
  if (s.round < s.rules.rounds) return []
  const all = s.leaders.length ? s.players.filter((p) => s.leaders.includes(p.id)) : s.players,
    best = Math.max(...all.map((p) => p.wins))
  return all.filter((p) => p.wins === best)
}
// How often a deciding round may end without a survivor before the match is settled without one.
export const DRAWS = 6
function advance(s: Match) {
  if (s.players.filter((p) => p.online).length < 2) return final(s, s.players.find((p) => p.online)?.id || 0, 'Forfeit')
  if (s.round >= s.rules.rounds) {
    const tied = finalists(s)
    if (s.leaders.length) {
      const champion = tied.find((p) => p.crown)
      if (champion) return final(s, champion.id, 'Won the deciding round')
      if (tied.length === 1) return final(s, tied[0].id, 'The other finalists left')
      if (!tied.length) {
        // Every finalist has left for good. The best of the others take their place.
        s.leaders = []
        s.draws = 0
        return advance(s)
      }
      if (s.draws >= DRAWS) {
        const [a] = tied.sort((a, b) => b.damage - a.damage || b.kills - a.kills || a.taken - b.taken || a.slot - b.slot)
        a.crown = 1
        return final(s, a.id, 'Draw limit · damage, then eliminations')
      }
    } else {
      if (tied.length === 1) return final(s, tied[0].id, 'Most rounds won')
      s.draws = 0
    }
    s.leaders = tied.map((p) => p.id)
  }
  begin(s)
}
// Everything a fighter does from its own input before weapons resolve. The browser runs this too, for its own fighter.
export function act(s: Match, p: Player, input: Intent, blocks: Block[], old: Block[], hits?: Hit[]) {
  let cmd = p.stun ? { ...input, bits: input.bits & ~(FIRE | JUMP | DASH | L | R | ABILITY) } : input
  if (p.stun) p.stun--
  if (p.chill && !--p.chill) p.slow = 0
  expire(p, s.t)
  if (cmd.bits & 512) p.queued = 0
  const pressed = cmd.bits & ~p.last
  if (p.gun && p.gun !== RAIL && !ghost(p) && !p.active && !p.wind && !p.burst && pressed & FALLBACK) {
    p.angle = cmd.angle
    hurl(s, p)
  }
  invoke(s, p, pressed, cmd.angle, cmd.bits, blocks, input.far)
  if (ghost(p)) cmd = { ...cmd, bits: muted(p, cmd.bits) }
  tug(s, p)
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
// The double left behind: it falls, rides and is pushed like a fighter, and turns towards whoever is near.
function doubles(s: Match, blocks: Block[], old: Block[]) {
  for (const c of s.clones) {
    if (!c.hp) continue
    if (c.hurt) c.hurt--
    if (c.flash) c.flash--
    let angle = c.angle,
      near = 620
    for (const a of s.players) {
      const d = Math.hypot(a.x - c.x, a.y - c.y)
      if (a.id === c.id || !a.hp || ghost(a) || d >= near) continue
      near = d
      angle = Math.atan2(a.y - c.y, a.x - c.x)
    }
    const turn = Math.atan2(Math.sin(angle - c.angle), Math.cos(angle - c.angle))
    tug(s, c)
    // A small step now and then, never off an edge.
    const beat = (s.t + c.id * 37) % 96,
      b = blocks[c.ground],
      dir = beat < 9 ? -1 : beat > 47 && beat < 56 ? 1 : 0,
      room = b?.w && c.x + dir * 50 > b.x && c.x + dir * 50 < b.x + b.w
    move(c, { bits: dir && room ? (dir < 0 ? L : R) : 0, angle: c.angle + Math.max(-0.07, Math.min(0.07, turn)) + Math.sin(s.t * 0.13) * 0.006 }, blocks, old)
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
  if (s.clones.length) doubles(s, blocks, old)
  pickups(s, buttons, blocks, old, hits)
  for (const p of s.players) if (p.hp) weaponStep(s, p, p.last, blocks, hits)
  projectiles(s, blocks, old, hits)
  if (s.zones.length) zones(s, blocks, hits)
  dangers(s, hits)
  crush(s, hits)
  scorch(s, blocks, hits)
  traps(s, blocks, hits)
  encounters(s, blocks, hits)
  hurt(s, hits)
  s.monsters = s.monsters.filter((m) => m.life > 0 && m.hp > 0 && m.y < 765)
  const alive = s.players.filter((p) => p.hp)
  if (alive.length > 1) return
  const win = alive[0]
  if (win) {
    s.winner = win.id
    // The deciding round gives the title, not another round victory.
    if (s.leaders.length) win.crown = 1
    else win.wins++
    s.draws = 0
  } else s.draws++
  for (const p of alive) if (ghost(p)) finish(s, p)
  s.phase = 'result'
  s.frames = 210
  s.epoch++
}
