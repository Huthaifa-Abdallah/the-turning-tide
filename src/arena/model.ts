import { platforms } from './moments.ts'
import { balance } from './balance.ts'
import { stages, geometry, type Block } from './maps.ts'
import { ice } from './power.ts'
import { assemble, type Body } from './rigid.ts'
import { pools, weapons } from './weapons.ts'
export const colors = ['#ff9963', '#58eaff', '#efacff', '#adff81', '#ffe083']
export const presets = {
  competitive: {
    party: false,
    abilities: false,
    bonuses: false,
    moments: false,
    limit: 5,
    rounds: 5,
    map: -1,
    seconds: 90,
    monsters: false,
    hazards: false,
    healing: true,
    pool: 'standard' as keyof typeof pools,
  },
  party: {
    party: true,
    abilities: true,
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
    pool: v.pool && Object.hasOwn(pools, v.pool) && typeof v.pool === 'string' ? v.pool : 'standard',
  }
}
export type Intent = { bits: number; angle: number }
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
    online: true,
    ready: false,
    wins: 0,
    kills: 0,
    damage: 0,
    shots: 0,
    hits: 0,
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
export type Item = { x: number; y: number; gun: number; wait: number; delivery?: boolean; born?: number; spot?: number }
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
  value: number
  owner: number
  angle: number
  target: number
}
export function match(seed = 1, options: Rules = presets.competitive) {
  return {
    seed,
    deck: [] as number[],
    bag: [] as number[],
    lastDrop: 0,
    dropCount: 0,
    locks: [] as number[],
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
) {
  s.events.push({ id: ++s.serial, x: Math.round(at.x), y: Math.round(at.y), type, value, owner, angle, target })
  if (s.events.length > 24) s.events.shift()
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
export const overtime = (s: Match) => s.t - s.rules.seconds * 60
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
export function place(p: Player, index: number, s: Match, blocks: Block[]) {
  const [x, y] = stages[s.map].starts[index]
  const { id, slot, name, skin, bot, wins, kills, damage, hits, shots, online, away } = p
  Object.assign(p, fighter(id, slot, name, skin), { bot, wins, kills, damage, hits, shots, online, away })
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
