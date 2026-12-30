import { stages, geometry, type Block } from './maps.ts'
import { pools, weapons } from './weapons.ts'
export const colors = ['#ff9963', '#58eaff', '#efacff', '#adff81', '#ffe083']
export const presets = {
  competitive: {
    party: false,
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
  FALLBACK = 256
export const idle = { bits: 0, angle: 0 }
export function fighter(id: number, slot: number, name: string, skin: number) {
  return {
    id,
    slot,
    name,
    skin,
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
    ammo: 12,
    reserve: -1,
    reload: 0,
    cd: 0,
    wind: 0,
    burst: 0,
    flash: 0,away:0,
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
}
export type Item = { x: number; y: number; gun: number; wait: number }
export type Phase = 'lobby' | 'countdown' | 'live' | 'result' | 'final'
export type Event = {
  id: number
  x: number
  y: number
  type: 'impact' | 'hit' | 'heal' | 'item' | 'warning' | 'kill' | 'fire'
  value: number
  owner: number
}
export function match(seed = 1, options: Rules = presets.competitive) {
  return {
    seed,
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
    events: [] as Event[],
    monsters: [] as Monster[],
    items: [] as Item[],
    broken: [] as number[],
    wear: [] as number[],
    feed: [] as string[],
  }
}
export type Match = ReturnType<typeof match>
export function random(s: Match) {
  s.seed = (Math.imul(s.seed, 1664525) + 1013904223) >>> 0
  return s.seed / 4294967296
}
export function effect(s: Match, at: { x: number; y: number }, type: Event['type'], value = 0, owner = 0) {
  s.events.push({ id: ++s.serial, x: Math.round(at.x), y: Math.round(at.y), type, value, owner })
  if (s.events.length > 24) s.events.shift()
}
export const field = (s: Match, t = s.t) => geometry(s.map, t, s.rules.hazards, s.broken)
export const overtime = (s: Match) => s.t - s.rules.seconds * 60
export const radius = (s: Match) => Math.max(0, 770 - overtime(s) * 0.78)
export function equip(p: Player, gun: number) {
  const w = weapons[gun]
  Object.assign(p, { gun, ammo: w.capacity, reserve: w.reserve, reload: 0, wind: 0, burst: 0, flash: 0 })
}
export function prize(s: Match, index: number) {
  const pool = pools[s.rules.pool]
  return pool.length
    ? pool[(s.rules.party ? Math.floor(random(s) * pool.length) : s.round + index - 1) % pool.length]
    : -1
}
export function place(p: Player, index: number, s: Match, blocks: Block[]) {
  const [x, y] = stages[s.map].starts[index]
  const { id, slot, name, skin, wins, kills, damage, hits, shots, online } = p
  Object.assign(p, fighter(id, slot, name, skin), { wins, kills, damage, hits, shots, online })
  if (!online || (s.leaders.length && !s.leaders.includes(id))) return
  Object.assign(p, {
    x,
    y,
    hp: 100,
    angle: x > 640 ? Math.PI : 0,
    grace: 6,
    ground: blocks.findIndex((b) => b.y === y && x >= b.x && x <= b.x + b.w),
  })
}
