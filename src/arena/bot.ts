import { cast, clamp } from './shape.ts'
import { move } from './move.ts'
import { stages, stops, type Block } from './maps.ts'
import { contact, ray } from './strike.ts'
import { TONIC } from './balance.ts'
import { trapBeat } from './encounters.ts'
import { beam, LASER, shotOf } from './laser.ts'
import { weapons } from './weapons.ts'
import { BUBBLE, EMBER, HOOK, ICE, ORB, SLAM } from './power.ts'
import { ABILITY, DASH, DROP, FALLBACK, FIRE, JUMP, L, R, RELOAD, TAKE, field, fighter, heart, overtime, radius, type Intent, type Match, type Player } from './model.ts'

// Computer fighters. A bot hands the simulation the same buttons and aim angle a person does, and has the same health,
// speed and weapons. Difficulty only changes how late it sees things, how steady it aims and how often it reacts.
//
// It moves by trying: every few ticks it runs the real movement code ahead for a handful of short plans and keeps the
// one that ends closest to where it wants to be without falling, burning or being hit. That is why it needs no hand-made
// paths, and why it copes with crates that were pushed, platforms that tilt and ice that is gone.
export const levels = ['Easy', 'Normal', 'Hard', 'Expert', 'Training dummy'] as const
export const DUMMY = 5
const skills = [
  // lag: ticks between something happening and the bot knowing. error: radians. turn: radians a tick. duty: share of the
  // time it keeps the trigger down. dodge: how much an incoming shot counts when it plans. every: ticks between plans.
  { lag: 27, error: 0.15, turn: 0.075, duty: 0.4, dodge: 0, every: 26, ability: 0.15, start: 60 },
  { lag: 18, error: 0.085, turn: 0.13, duty: 0.6, dodge: 0.35, every: 18, ability: 0.4, start: 38 },
  { lag: 13, error: 0.045, turn: 0.22, duty: 0.82, dodge: 0.8, every: 13, ability: 0.75, start: 24 },
  { lag: 10, error: 0.022, turn: 0.34, duty: 0.95, dodge: 1.2, every: 10, ability: 1, start: 16 },
]
type Mark = { id: number; x: number; y: number; dx: number; dy: number; hp: number }
type Plan = { dir: number; trick: number; k: number; until: number }
type Mind = {
  epoch: number
  seed: number
  past: Mark[][]
  aim: number
  off: number
  offTo: number
  plan: Plan
  target: number
  goal: { x: number; y: number; air: boolean }
  think: number
  hold: number
  side: number
  sideFor: number
  far: number
  stuck: number
  roam: number
}
const minds = new WeakMap<Match, Map<number, Mind>>()
const roll = (m: Mind) => {
  m.seed = (Math.imul(m.seed, 1664525) + 1013904223) >>> 0
  return m.seed / 4294967296
}
function mindOf(s: Match, p: Player) {
  let all = minds.get(s)
  if (!all) minds.set(s, (all = new Map()))
  let m = all.get(p.id)
  if (!m || m.epoch !== s.epoch) {
    m = {
      epoch: s.epoch,
      seed: (Math.imul(p.id + 7, 2654435761) ^ Math.imul(s.epoch + 1, 40503) ^ s.seed) >>> 0,
      past: [],
      aim: p.angle,
      off: 0,
      offTo: 0,
      plan: { dir: 0, trick: 0, k: 0, until: 0 },
      target: 0,
      goal: { x: p.x, y: p.y, air: false },
      think: 0,
      hold: 0,
      side: p.id % 2 ? 1 : -1,
      sideFor: 0,
      far: Infinity,
      stuck: 0,
      roam: 0,
    }
    all.set(p.id, m)
  }
  return m
}
// What the buttons do on tick k of a plan.
function keys(dir: number, trick: number, k: number) {
  const turn = trick > 7 && trick < 11 && k > 28 + (trick - 8) * 8
  const side = turn && dir ? L + R - dir : dir
  switch (trick) {
    case 1:
      return side | (k < 22 ? JUMP : 0)
    case 2:
      return side | (k < 22 || (k > 24 && k < 50) ? JUMP : 0)
    case 3:
      return side | (k < 22 || (k > 24 && k < 50) ? JUMP : 0) | (k === 32 ? DASH : 0)
    case 4:
      return side | (k < 20 ? JUMP : 0) | (k === 9 ? DASH : 0)
    case 5:
      return side | (k < 2 ? DROP : 0)
    case 6:
      return side | (k === 0 ? DASH : 0)
    case 7:
      return side | (k > 7 && k < 34 ? JUMP : 0)
    case 8:
    case 9:
    case 10:
      return side | (k < 22 || (k > 26 && k < 52) ? JUMP : 0) | (k === 42 + (trick - 8) * 6 ? DASH : 0)
    case 11:
      return side | (k === 7 ? DASH : 0)
    case 12:
      return side | (k === 15 ? DASH : 0)
  }
  return side
}
const grounded = [0, 1, 2, 3, 4, 5, 6],
  flying = [0, 1, 6, 7, 4, 11, 12]
type Node = { l: number; r: number; y: number }
// The tops one can stand on. Loose crates are left out: they are steps on the way, never a place to be.
function ledges(blocks: Block[]): Node[] {
  const list: Node[] = []
  for (const b of blocks) if (b.w > 40 && b.kind !== 'crate') list.push({ l: b.x + 16, r: b.x + b.w - 16, y: b.y })
  return list
}
const under = (list: Node[], x: number, y: number) => {
  let best = -1
  list.forEach((n, i) => {
    if (x > n.l - 22 && x < n.r + 22 && n.y >= y - 12 && (best < 0 || n.y < list[best].y)) best = i
  })
  return best
}
// The next ledge on the shortest way there. Jumps are judged by reach only: the forward plan proves or rejects them.
function via(list: Node[], from: number, to: number) {
  const cost = list.map(() => Infinity),
    first = list.map(() => -1),
    done = new Set<number>()
  cost[from] = 0
  for (;;) {
    let i = -1
    cost.forEach((c, j) => {
      if (!done.has(j) && c < Infinity && (i < 0 || c < cost[i])) i = j
    })
    if (i < 0 || i === to) break
    done.add(i)
    const a = list[i]
    list.forEach((b, j) => {
      const gap = Math.max(0, b.l - a.r, a.l - b.r),
        up = a.y - b.y
      if (j === i || up > 255 || gap > (up > 120 ? 190 : 420)) return
      const c = cost[i] + gap + Math.abs(up) * 0.8 + 60
      if (c < cost[j]) {
        cost[j] = c
        first[j] = i === from ? j : first[i]
      }
    })
  }
  return first[to]
}
type Threat = { x: number; y: number; vx: number; vy: number; hurt: number }
type World = { s: Match; blocks: Block[]; threats: Threat[]; dodge: number; feet: number }
// Runs one plan ahead and says how good it is. Lower is better.
function foresee(w: World, p: Player, dir: number, trick: number, want: { x: number; y: number; air: boolean }, walk: number, from = 0) {
  const { s, blocks } = w,
    q: Player = { ...p, struck: [] },
    air = p.ground < 0 || trick > 0,
    end = air ? 84 : walk + 26
  let near = Infinity,
    bad = 0,
    ex = p.x,
    ey = p.y,
    landed = false,
    ticks = end
  for (let k = 0; k < end; k++) {
    // A walk is followed by letting go, which is what shows a slide off an icy edge.
    const bits = !air && k >= walk ? 0 : keys(dir, trick, k + from)
    move(q, { bits, angle: p.angle }, blocks, blocks)
    if (want.air || k <= walk) near = Math.min(near, Math.hypot(q.x - want.x, (q.y - want.y) * 1.3))
    if (q.y > 700) {
      bad += 3000 - k * 8
      break
    }
    if (w.dodge && k < 34)
      for (const b of w.threats) {
        const bx = b.x + b.vx * k,
          by = b.y + b.vy * k,
          l = b.vx * b.vx + b.vy * b.vy || 1,
          u = clamp(((q.x - bx) * b.vx + (q.y - 22 - by) * b.vy) / l, 0, 1)
        if (Math.abs(bx + b.vx * u - q.x) < 19 && Math.abs(by + b.vy * u - q.y + 22) < 27) bad += b.hurt * w.dodge
      }
    if (k % 4 === 0) bad += peril(s, q, k, blocks)
    if (!air && k === walk) {
      ex = q.x
      ey = q.y
    }
    if (air && k > 3 && q.ground >= 0) {
      landed = true
      ticks = k
      break
    }
  }
  if (air || ticks < walk) {
    ex = q.x
    ey = q.y
  }
  if (air && !landed && q.y < 700) bad += 60
  const away = want.air ? near + (landed || !air ? 0 : 900) : Math.hypot(ex - want.x, (ey - want.y) * 1.5)
  return { score: away + bad + ticks * 0.55 + (trick ? 9 : 0) + (trick === 3 || trick === 4 || trick === 6 ? 12 : 0), ticks }
}
// Danger that everybody can see coming: the cannon, spikes, embers and the closing ring.
function peril(s: Match, q: Player, k: number, blocks: Block[]) {
  let bad = 0
  if (s.map === LASER) {
    const now = shotOf(s).phase
    // Nobody can aim for a shot that has not been announced yet.
    if (now === 'charge' || now === 'warn' || now === 'fire') {
      const v = shotOf(s, s.t + k)
      const early = v.phase === 'warn' || v.phase === 'charge'
      if ((v.live || early) && contact({ ...beam(v.angle, blocks), r: 40 }, q)) bad += early ? 26 : 190
    }
  }
  if (overtime(s) > -240) {
    const [x, y] = heart(s),
      out = Math.hypot(q.x - x, q.y - y) - Math.max(40, radius(s) - k * 0.8) + 36
    if (out > 0) bad += 12 + out * 0.3
  }
  if (s.rules.hazards)
    stages[s.map].traps.forEach(([x, y], i) => {
      if (trapBeat(s.t + k, i) >= 246 && Math.abs(x - q.x) < 52 && q.y > y - 62 && q.y <= y + 8) bad += 70
    })
  for (const z of s.zones) {
    if (z.owner === q.id) continue
    if (z.kind === EMBER && Math.abs(z.x - q.x) < 40 && Math.abs(z.y - q.y) < 40) bad += 30
    if (z.kind === ORB && Math.hypot(z.x + z.vx * k - q.x, z.y + z.vy * k - q.y + 22) < 100) bad += 40
  }
  return bad
}
const range = [320, 260, 110, 620, 60, 380, 62, 110]
const worth = [0, 34, 44, 38, 26, 40, 22, 28]
function choose(s: Match, p: Player, m: Mind, marks: Mark[], blocks: Block[]) {
  const foe = marks.find((a) => a.id === m.target)
  let best = -Infinity,
    goal = { x: p.x, y: p.y, air: false }
  const consider = (value: number, x: number, y: number, air = false) => {
    if (value > best) {
      best = value
      goal = { x, y, air }
    }
  }
  if (overtime(s) > -200) {
    const [x, y] = heart(s)
    if (Math.hypot(p.x - x, p.y - y) > Math.max(60, radius(s) - 110)) consider(400, x, y)
  }
  const sky = stages[s.map].sky
  for (const a of s.items) {
    if (!a.gun || a.wait > 40 || a.gun === p.gun) continue
    const d = Math.hypot(a.x - p.x, (a.y - p.y) * 1.4)
    const rival = marks.some((v) => v.id > 0 && Math.hypot(v.x - a.x, v.y - a.y) < d * 0.6) ? 14 : 0
    const value = a.gun === TONIC ? (p.hp < 118 ? 120 - p.hp * 0.7 : -1) : a.gun < 0 ? (p.bonus ? -1 : 34) : p.gun ? (p.ammo || !weapons[p.gun].speed ? -1 : 30) : worth[a.gun] + 26
    if (value > 0) consider(value + 60 - d * 0.13 - rival, a.x, a.y, !!sky?.some(([x, y]) => Math.abs(x - a.x) < 3 && Math.abs(y - a.y) < 3))
  }
  if (foe) {
    const d = Math.hypot(foe.x - p.x, foe.y - p.y),
      like = range[p.gun],
      melee = !weapons[p.gun].speed,
      dir = foe.x < p.x ? -1 : 1
    if (melee) consider(48, foe.x - dir * 30, foe.y)
    else if (d > like * 1.25 || !clear(blocks, p, foe)) consider(44, foe.x - dir * like * 0.7, foe.y)
    else if (d < like * 0.5) consider(42, p.x - dir * 150, p.y)
    else consider(40, p.x + m.side * 95, p.y)
  }
  return goal
}
const clear = (blocks: Block[], p: Player, a: { x: number; y: number }) => {
  const x = p.x,
    y = p.y - 22
  return blocks.every((b) => !stops(b) || cast(b, b, x, y, a.x - x, a.y - 22 - y) === Infinity)
}
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
export function decide(s: Match, p: Player, blocks: Block[]): Intent {
  const m = mindOf(s, p)
  if (p.bot === DUMMY || !p.hp || p.stun) return { bits: 0, angle: p.angle }
  const skill = skills[clamp(p.bot, 1, 4) - 1]
  // Its eyes: where everybody was a moment ago.
  m.past.push([
    ...s.players.filter((a) => a.hp && a.id !== p.id).map((a) => ({ id: a.id, x: a.x, y: a.y, dx: a.dx, dy: a.ground >= 0 ? 0 : a.dy, hp: a.hp })),
    ...s.monsters.filter((a) => a.hp && !a.warn).map((a) => ({ id: a.id, x: a.x, y: a.y, dx: a.vx, dy: 0, hp: a.hp })),
  ])
  if (m.past.length > skill.lag) m.past.shift()
  const marks = m.past[0].filter((a) => s.players.some((b) => b.id === a.id && b.hp) || s.monsters.some((b) => b.id === a.id && b.hp))
  const w = weapons[p.gun]
  let bits = 0
  if (--m.sideFor <= 0) {
    m.side = roll(m) < 0.65 ? -m.side : m.side
    m.sideFor = 30 + roll(m) * 60
  }
  // Who to fight.
  if (s.t % 15 === p.id % 15 || !marks.some((a) => a.id === m.target)) {
    let best = Infinity
    m.target = 0
    for (const a of marks) {
      const d = Math.hypot(a.x - p.x, a.y - p.y) * (a.id < 0 ? 1.35 : 1) + (clear(blocks, p, a) ? 0 : 170) + a.hp * 0.5 - (a.id === p.attacker && p.credit ? 90 : 0)
      if (d < best) {
        best = d
        m.target = a.id
      }
    }
  }
  const foe = marks.find((a) => a.id === m.target)
  const threats: Threat[] = []
  if (skill.dodge)
    for (const b of s.bullets) {
      // A shot is only seen after it has flown for as long as the bot needs to notice it.
      if (b.owner === p.id || (weapons[b.gun].range - b.left) / (weapons[b.gun].speed || 15) < skill.lag * 0.6) continue
      if ((p.x - b.x) * b.vx + (p.y - 22 - b.y) * b.vy > 0) threats.push({ x: b.x, y: b.y, vx: b.vx, vy: b.vy, hurt: b.thrown ? 15 : weapons[b.gun].damage })
    }
  // Where to go and how.
  const floating = p.ground < 0
  if (--m.think <= 0 || m.plan.k >= m.plan.until || (threats.length && m.think > 5 && s.t % 5 === 0)) {
    m.think = floating ? Math.min(12, skill.every) : skill.every
    if (m.roam > 0) m.roam -= m.think
    else m.goal = choose(s, p, m, marks, blocks)
    const list = ledges(blocks),
      want = { ...m.goal }
    const from = under(list, p.x, p.y)
    let to = under(list, want.x, want.y)
    if (want.air || to < 0) {
      // Something in the open: stand on whatever is closest to it, then jump for it.
      to = -1
      let near = Infinity
      list.forEach((n, i) => {
        const d = Math.hypot(clamp(want.x, n.l, n.r) - want.x, Math.max(0, n.y - want.y) * 0.6 + Math.max(0, want.y - n.y) * 3)
        if (d < near) {
          near = d
          to = i
        }
      })
      if (!want.air && to >= 0) {
        want.x = clamp(want.x, list[to].l, list[to].r)
        want.y = list[to].y
      }
    }
    let far = Math.hypot(p.x - m.goal.x, p.y - m.goal.y)
    if (from >= 0 && to >= 0 && from !== to) {
      const next = via(list, from, to)
      if (next >= 0) {
        const n = list[next]
        want.air = false
        // Land a little inside the edge, or right below the goal when this is the last hop.
        want.x = next === to ? clamp(m.goal.x, n.l, n.r) : clamp(p.x, n.l + 14, Math.max(n.l + 14, n.r - 14))
        want.y = n.y
      }
    }
    const world: World = { s, blocks, threats, dodge: skill.dodge * 9, feet: p.y }
    const tricks = floating ? flying : want.air ? [...grounded, 8, 9, 10] : grounded
    const old = m.plan
    let best = Infinity
    for (const trick of tricks) {
      if (trick === 5 && (floating || !['ledge', 'lift', 'bridge', 'ice'].includes(blocks[p.ground]?.kind))) continue
      if ((trick === 3 || trick === 4 || trick === 6 || trick > 7) && p.rest > (trick === 11 ? 7 : trick === 12 ? 15 : 3)) continue
      if (floating && !p.air && (trick === 1 || trick === 7)) continue
      for (const dir of [L, R, 0]) {
        if (!dir && (trick === 3 || trick === 4 || trick === 6 || trick > 7)) continue
        // A slower mind does not see every option.
        if (trick && !floating && roll(m) < (4 - p.bot) * 0.07) continue
        const { score, ticks } = foresee(world, p, dir, trick, want, skill.every)
        if (score < best) {
          best = score
          m.plan = { dir, trick, k: 0, until: trick || floating ? Math.max(4, ticks) : skill.every }
        }
      }
    }
    // In the air every new idea has to beat simply finishing the jump.
    if (floating && old.k < old.until) {
      const { score, ticks } = foresee(world, p, old.dir, old.trick, want, skill.every, old.k)
      if (score < best + 24) m.plan = { ...old, until: old.k + Math.max(4, ticks) }
    }
    if (m.plan.trick || floating) m.think = 7
    // Going nowhere for a while: try some other place for a moment.
    m.stuck = far > 120 && far > m.far - 12 ? m.stuck + 1 : 0
    m.far = far
    if (m.stuck > 9 && list.length > 1) {
      const n = list[Math.floor(roll(m) * list.length)]
      m.goal = { x: n.l + (n.r - n.l) * roll(m), y: n.y, air: false }
      m.roam = 80
      m.stuck = 0
    }
  }
  const { plan } = m
  let held = keys(plan.dir, plan.trick, plan.k++)
  // A new jump needs a fresh press.
  if (plan.k === 1 && held & JUMP && p.last & JUMP) {
    held &= ~JUMP
    plan.k = 0
  }
  bits |= held
  // Aim and trigger.
  if (s.t % 22 === 0) m.offTo = (roll(m) + roll(m) + roll(m) - 1.5) * 1.6 * skill.error
  m.off += (m.offTo - m.off) * 0.12
  let wanted = m.aim,
    pull = false
  if (foe) {
    const d = Math.hypot(foe.x - p.x, foe.y - p.y),
      ahead = Math.min(26, (skill.lag * 0.8 + (w.speed ? d / w.speed : w.wind)) * (p.bot > 1 ? 1 : 0.4)),
      tx = foe.x + foe.dx * ahead,
      ty = foe.y + clamp(foe.dy * ahead * 0.6, -70, 70)
    wanted = Math.atan2(ty - p.y, tx - p.x) + m.off
    const gap = Math.abs(wrap(wanted - m.aim)),
      seen = clear(blocks, p, foe)
    // Wood and ice in the way are worth shooting at. Stone is not.
    const cover = seen || (d < 420 && breakableAhead(blocks, p, wanted, d))
    if (cover && gap < 0.07 + 20 / Math.max(40, d)) pull = w.speed ? d < w.range * 0.95 : d < w.range + 14
    if (!w.speed && !seen && !cover) pull = false
  } else if (s.monsters.length === 0) wanted = plan.dir === L ? Math.PI : plan.dir === R ? 0 : m.aim
  m.aim = wrap(m.aim + clamp(wrap(wanted - m.aim), -skill.turn, skill.turn))
  if (m.hold > 0) m.hold--
  else if (m.hold < 0) m.hold++
  if (!m.hold) m.hold = roll(m) < skill.duty ? 18 + Math.floor(roll(m) * 40) : -(12 + Math.floor(roll(m) * 34))
  if (pull && m.hold > 0 && s.t > skill.start) bits |= FIRE
  if (p.gun && !p.ammo && !p.reserve && w.speed && foe && Math.hypot(foe.x - p.x, foe.y - p.y) < 330 && s.t % 9 === 0) bits |= FALLBACK
  if (!pull && !p.reload && w.speed && p.ammo < w.capacity * 0.4 && s.t % 20 === 0) bits |= RELOAD
  // Hands.
  if (s.t % 3 === p.id % 3)
    for (const a of s.items) {
      if (!a.gun || a.wait || Math.hypot(a.x - p.x, a.y - p.y) > 47) continue
      if (a.gun === TONIC ? p.hp < 135 : a.gun < 0 ? !p.bonus : !p.gun || (!p.ammo && w.speed)) bits |= TAKE
    }
  if (s.rules.abilities && !p.cool && s.t % 10 === 0 && roll(m) < skill.ability && useful(s, p, foe, threats)) bits |= ABILITY
  if (s.rules.abilities && p.skin === ORB && foe && s.t % 2 === 0 && s.zones.some((z) => z.owner === p.id && z.kind === ORB && !z.fuse && Math.hypot(z.x + z.vx * 9 - foe.x, z.y + z.vy * 9 - foe.y + 22) < 84)) bits |= ABILITY
  return { bits, angle: m.aim }
}
function breakableAhead(blocks: Block[], p: Player, angle: number, d: number) {
  const hit = ray(blocks, p.x, p.y - 22, angle, d),
    kind = blocks[hit.index]?.kind
  return kind === 'crate' || kind === 'frost'
}
function useful(s: Match, p: Player, foe: Mark | undefined, threats: Threat[]) {
  if (!foe) return false
  const dx = Math.abs(foe.x - p.x),
    dy = foe.y - p.y,
    d = Math.hypot(dx, dy)
  switch (p.skin) {
    case EMBER:
      return d < 170 && Math.abs(dy) < 60 && p.ground >= 0
    case SLAM:
      return dx < 95 && dy > -30 && dy < 160 && p.y < 640
    case ORB:
      return d < 380 && !s.zones.some((z) => z.owner === p.id && z.kind === ORB)
    case BUBBLE:
      return threats.length > 0 || (p.hp < 70 && d < 420)
    case HOOK:
      return d > 330 && dy < -60
    case ICE:
      return threats.length > 0 && p.ground >= 0
  }
  return false
}
// Adds the bots' buttons to everybody else's. Call it right before the match takes a step.
export function control(s: Match, inputs: Map<number, Intent>) {
  if (s.phase !== 'live' || !s.players.some((p) => p.bot && p.hp)) return
  const blocks = field(s)
  for (const p of s.players) if (p.bot && p.hp) inputs.set(p.id, decide(s, p, blocks))
}
const names = ['Flint', 'Wren', 'Moss', 'Echo', 'Sable']
export function recruit(s: Match, id: number, level = 2) {
  const slot = [0, 1, 2, 3, 4].find((i) => !s.players.some((p) => p.slot === i))
  if (slot === undefined) return
  const used = s.players.map((p) => p.skin),
    skin = [2, 4, 1, 5, 3, 0].find((i) => !used.includes(i)) ?? slot
  const p = fighter(id, slot, names.find((n) => !s.players.some((a) => a.name === n)) ?? 'Flint', skin)
  p.bot = clamp(Math.round(level) || 2, 1, DUMMY)
  p.ready = true
  s.players.push(p)
  return p
}
