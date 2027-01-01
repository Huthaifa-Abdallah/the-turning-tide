import { platforms } from './moments.ts'
import { balance, signature } from './balance.ts'
import { stages, geometry, type Block } from './maps.ts'
import { ice } from './power.ts'
import { assemble, type Body } from './rigid.ts'
import { pools, RAIL, weapons } from './weapons.ts'
export const colors = ['#ff9963', '#58eaff', '#efacff', '#adff81', '#ffe083']
export const presets = {
  competitive: {
    party: false,
    abilities: true,
    boxes: true,
    bonuses: false,
    moments: false,
    limit: 5,
    rounds: 5,
    map: -1,
    seconds: 90,
    monsters: false,
    hazards: false,
    healing: true,
    pool: 'all' as keyof typeof pools,
  },
  party: {
    party: true,
    abilities: true,
    boxes: true,
    bonuses: true,
    moments: true,
    limit: 5,
    rounds: 5,
    map: -1,
    seconds: 90,
    monsters: true,
    hazards: true,
    healing: true,
    pool: 'all' as keyof typeof pools,
  },
}
export type Rules = typeof presets.competitive
export function rules(v: Partial<Rules>, count = 2): Rules {
  const pick = (n: unknown, choices: number[], d: number) => (typeof n === 'number' && choices.includes(n) ? n : d)
  return {
    party: v.party === true,
    abilities: v.abilities === true,
    boxes: v.boxes !== false,
    bonuses: v.bonuses === true,
    moments: v.moments === true,
    limit: Math.max(count, pick(v.limit, [2, 3, 4, 5], 5)),
    rounds: pick(v.rounds, [3, 5, 7, 9], 5),
    map: pick(
      v.map,
      stages.map((_, i) => i),
      -1,
    ),
    seconds: pick(v.seconds, [45, 60, 90, 120], 90),
    monsters: v.monsters === true,
    hazards: v.hazards === true,
    healing: v.healing !== false,
    pool: v.pool && Object.hasOwn(pools, v.pool) && typeof v.pool === 'string' ? v.pool : 'all',
  }
}
// far is how many pixels away the crosshair is. Only a placed ability needs it.
export type Intent = { bits: number; angle: number; far?: number }
export const L = 1,
  R = 2,
  JUMP = 4,
  TAKE = 8,
  DASH = 16,
  RELOAD = 32,
  DROP = 64,
  FIRE = 128,
  FALLBACK = 256,
  ABILITY = 1024
export const idle = { bits: 0, angle: 0 }
export function fighter(id: number, slot: number, name: string, skin: number) {
  return {
    id,
    slot,
    name,
    skin,
    bot: 0, // 0 is a person. 1 to 4 is how good the computer plays.
    kit: signature[skin] ?? 0, // The ability, see power.ts.
    online: true,
    ready: false,
    wins: 0,
    kills: 0,
    damage: 0,
    shots: 0,
    hits: 0,
    taken: 0,
    blocked: 0, // By the shield ability.
    boxes: 0,
    nature: 0, // Opponents the arena itself finished after a push or a shot of this fighter.
    casts: 0,
    crown: 0, // Won the deciding round.
    x: 0,
    y: 0,
    dx: 0,
    dy: 0,
    ground: -1,
    grace: 0,
    buffer: 0,
    air: true,
    fall: 0,
    dash: 0,
    rest: 0,
    land: 0,
    angle: 0,
    last: 0,
    hp: 0,
    hurt: 0,
    dead: 0,
    attacker: 0,
    credit: 0,
    gun: 0,
    ammo: weapons[0].capacity,
    reserve: -1,
    reload: 0,
    cd: 0,
    wind: 0,
    burst: 0,
    flash: 0,
    away: 0,
    until: 0,
    pistol: weapons[0].capacity,
    pistolReload: 0,
    heat: 0,
    queued: 0,
    active: 0,
    struck: [] as number[],
    bonus: 0,
    bonusUntil: 0,
    shield: 0,
    flair: 0,
    flinch: 0,
    stun: 0,
    cool: 0,
    cast: 0,
    hookX: 0,
    hookY: 0,
    spell: 0, // Ticks left of an ability that lasts.
    fling: 0, // Thrown up by a blast: gravity is light until this runs out.
    chill: 0, // Ticks of being slowed, and by how much.
    slow: 0,
    tugX: 0, // The pull of black holes this tick, 0 to 1.
    tugY: 0,
    kept: [] as number[], // The weapon put away while the railgun is out.
    veil: 0, // Hidden, and nobody knows where. Only ever set on what an opponent is told.
  }
}
export type Player = ReturnType<typeof fighter>
export type Bullet = {
  id: number
  owner: number
  gun: number
  x: number
  y: number
  vx: number
  vy: number
  left: number
  thrown?: number
  born?: number // Tick it was fired. Fuses count from here.
  state?: number // Snakes: 0 in the air, 1 on the ground. Grenades and orbs: bounces so far.
  wait?: number // A snake bites again from this tick on.
  last?: number // The surface touched last.
}
export type Zone = {
  id: number
  owner: number
  slot: number
  kind: number
  x: number
  y: number
  born: number
  until: number
  vx: number
  vy: number
  fuse: number
  hp: number // What is left of an ice construct.
}
export type Monster = {
  id: number
  kind: number
  x: number
  y: number
  vx: number
  vy: number
  hp: number
  hurt: number
  lock: number
  target: number
  warn: number
  wind: number
  attack: number
  cd: number
  life: number
  angle: number
  strike: number
  start: number
  reach: number
}
// Something that fell from the sky. on is the block it rests on, or -1 while it falls.
export type Item = { id: number; x: number; y: number; gun: number; vx: number; vy: number; on: number; born: number; until: number; goal: number; delivery?: boolean }
export type Phase = 'lobby' | 'countdown' | 'live' | 'result' | 'final'
export type Event = {
  id: number
  x: number
  y: number
  type:
    | 'impact'
    | 'hit'
    | 'heal'
    | 'item'
    | 'warning'
    | 'kill'
    | 'fire'
    | 'power'
    | 'danger'
    | 'falling'
    | 'precision'
    | 'trail'
    | 'parry'
    | 'throw'
    | 'ability'
    | 'slam'
    | 'blast'
    | 'crate'
    | 'thud'
    | 'crack'
    | 'shatter'
    | 'boom'
    | 'bounce'
    | 'poof'
    | 'collapse'
    | 'beam'
    | 'box'
    | 'bite'
    | 'absorb'
    | 'supply'
    | 'landed'
    | 'melt'
    | 'geyser'
    | 'lane'
    | 'chill'
  value: number
  owner: number
  angle: number
  target: number
  how?: number // For a hit or a defeat: see ends in combat.ts.
}
export function match(seed = 1, options: Rules = presets.competitive) {
  return {
    seed,
    nextDrop: 0,
    nextGift: 0,
    boxes: 0, // Mystery boxes sent this round.
    recent: [] as number[], // The last weapons that fell.
    moment: null as null | { start: number; side: number },
    nextMoment: 0,
    feedAt: [] as number[],
    rules: { ...options },
    players: [] as Player[],
    host: 1,
    epoch: 0,
    phase: 'lobby' as Phase,
    round: 0,
    frames: 0,
    t: 0,
    map: -1,
    winner: 0,
    leaders: [] as number[],
    draws: 0,
    reason: '',
    serial: 0,
    nextSpawn: 0,
    focus: 0,
    bullets: [] as Bullet[],
    zones: [] as Zone[],
    events: [] as Event[],
    clones: [] as Player[],
    monsters: [] as Monster[],
    items: [] as Item[],
    broken: [] as number[],
    wear: [] as number[],
    bodies: [] as Body[],
    burns: {} as Record<number, number>,
    feed: [] as string[],
  }
}
export type Match = ReturnType<typeof match>
export function random(s: Match) {
  s.seed = (Math.imul(s.seed, 1664525) + 1013904223) >>> 0
  return s.seed / 4294967296
}
export function effect(
  s: Match,
  at: { x: number; y: number },
  type: Event['type'],
  value = 0,
  owner = 0,
  angle = 0,
  target = 0,
  how = 0,
) {
  s.events.push({ id: ++s.serial, x: Math.round(at.x), y: Math.round(at.y), type, value, owner, angle, target, how })
  if (s.events.length > 40) s.events.shift()
}
export const field = (s: Match, t = s.t) => {
  const blocks = geometry(s.map, t, s.rules.hazards, s.broken)
  for (const b of s.bodies) {
    const p = blocks[b.i]
    if (p?.w) blocks[b.i] = { ...p, x: b.x - p.w / 2, y: b.y - p.h / 2, a: b.a }
  }
  if (s.rules.abilities) blocks.push(...ice(s.zones, t))
  return platforms(s, t, blocks)
}
// How long a round lasts before the ring closes. A deciding round is shorter, and shorter again after every draw.
export const limit = (s: Match) => (s.leaders.length ? Math.max(20, Math.min(60, s.rules.seconds) - s.draws * 15) : s.rules.seconds)
export const overtime = (s: Match) => s.t - limit(s) * 60
// Overtime closes on this point.
export const heart = (s: Match) => {
  const list = stages[s.map]?.heart
  return list ? list[s.round % list.length] : [640, 388]
}
export const setup = (s: Match) => {
  s.bodies = assemble(s.map)
  s.burns = {}
}
export const radius = (s: Match) => Math.max(0, 770 - overtime(s) * 0.78)
export function equip(p: Player, gun: number, t = 0) {
  if (p.gun === RAIL) {
    // Whatever was in hand before comes back with the time it had left. A find replaces it.
    const [g, ammo, reserve, reload, left] = p.kept
    p.kept = []
    p.wind = p.burst = p.heat = p.queued = 0
    if (!gun && g) {
      Object.assign(p, { gun: g, ammo, reserve, reload, until: t + left })
      return
    }
    if (!gun || gun === RAIL) {
      Object.assign(p, { gun: 0, ammo: p.pistol, reserve: -1, reload: p.pistolReload, until: 0 })
      return
    }
    p.gun = 0
    p.ammo = p.pistol
    p.reload = p.pistolReload
  } else if (gun === RAIL && p.gun) p.kept = [p.gun, p.ammo, p.reserve, p.reload, p.until - t]
  if (!p.gun) {
    p.pistol = p.ammo
    p.pistolReload = p.reload
  }
  const w = weapons[gun]
  Object.assign(p, {
    gun,
    ammo: gun ? w.capacity : p.pistol,
    reserve: w.reserve,
    reload: gun ? 0 : p.pistolReload,
    wind: 0,
    burst: 0,
    flash: 0,
    heat: 0,
    active: 0,
    queued: 0,
    struck: [],
    until: gun ? t + balance.power : 0,
  })
}
// Who stands where. The older stages turn their five places round by round. The newer ones have more places than
// fighters: each round begins with another one and adds whichever is farthest from those already taken.
export function lineup(s: Match, count: number) {
  const { starts, items } = stages[s.map],
    n = starts.length
  if (items.length) return Array.from({ length: count }, (_, i) => (count === 2 ? (((s.round - 1) % 2) + i) % 2 : (i + s.round - 1) % 5))
  const list = [(s.round - 1) % n]
  while (list.length < count) {
    let best = -1,
      at = 0
    for (let i = 0; i < n; i++) {
      if (list.includes(i)) continue
      const d = Math.min(...list.map((j) => Math.hypot(starts[i][0] - starts[j][0], (starts[i][1] - starts[j][1]) * 1.3)))
      if (d > best) {
        best = d
        at = i
      }
    }
    list.push(at)
  }
  // The places go round among the fighters too.
  return list.map((_, i) => list[(i + s.round) % list.length])
}
export function place(p: Player, index: number, s: Match, blocks: Block[]) {
  const [x, y] = stages[s.map].starts[index]
  const { id, slot, name, skin, bot, kit, wins, kills, damage, hits, shots, taken, blocked, boxes, nature, casts, crown, online, away } = p
  Object.assign(p, fighter(id, slot, name, skin), { bot, kit, wins, kills, damage, hits, shots, taken, blocked, boxes, nature, casts, crown, online, away })
  if (!online || (s.leaders.length && !s.leaders.includes(id))) return
  Object.assign(p, {
    x,
    y,
    hp: Number(balance.hp),
    angle: x > 640 ? Math.PI : 0,
    grace: 6,
    ground: blocks.findIndex((b) => b.w && b.y === y && x >= b.x && x <= b.x + b.w),
  })
}
