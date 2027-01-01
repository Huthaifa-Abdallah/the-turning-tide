import { assemble, SLEEP, type Body } from './rigid.ts'
import { fighter, type Match, type Player, type Monster, type Bullet, type Item, type Event, type Zone } from './model.ts'
import { disguise } from './interact.ts'
// fine is how many steps one unit has. Shots and effects need less than fighters, whose movement is replayed.
function codec<T extends object>(keys: (keyof T)[], fine = 1000, trim = keys.length) {
  return {
    pack: (v: T) => {
      const list = keys.map((k) => {
        const n = v[k]
        return typeof n === 'number' && !Number.isInteger(n) ? Math.round(n * fine) / fine : n
      })
      while (list.length > trim && !list[list.length - 1]) list.pop()
      return list
    },
    read: (values: T[keyof T][]) => {
      const v = {} as T
      for (let i = 0; i < keys.length; i++) v[keys[i]] = values[i] ?? ((i < trim ? values[i] : 0) as T[keyof T])
      return v
    },
  }
}
// v5 snapshots are independent. Only drop a trailing run of default fields, never depend
// on receiving the previous frame. A missed packet cannot extend an expired effect.
const defaults = fighter(0, 0, '', 0)
const keys = Object.keys(defaults) as (keyof Player)[]
const schema = codec<Player>(keys)
const idle = schema.pack(defaults)
function encodeFighter(p: Player) {
  const values = schema.pack(p)
  let end = values.length
  while (end > 11) {
    const value = values[end - 1]
    if (value !== idle[end - 1] && !(Array.isArray(value) && value.length === 0)) break
    end--
  }
  values.length = end
  return values
}
function decodeFighter(values: ReturnType<typeof encodeFighter>) {
  const expanded = values.slice()
  for (let i = values.length; i < keys.length; i++) expanded.push(Array.isArray(idle[i]) ? [] : idle[i])
  return schema.read(expanded)
}
const bullet = codec<Bullet>(['id', 'owner', 'gun', 'x', 'y', 'vx', 'vy', 'left', 'thrown', 'born', 'state'], 100, 8)
const area = codec<Zone>(['id', 'owner', 'slot', 'kind', 'x', 'y', 'born', 'until', 'vx', 'vy', 'fuse', 'hp'], 10, 8)
const mob = codec<Monster>([
  'id',
  'kind',
  'x',
  'y',
  'vx',
  'vy',
  'hp',
  'hurt',
  'target',
  'lock',
  'warn',
  'wind',
  'attack',
  'cd',
  'life',
  'angle',
  'strike',
  'start',
  'reach',
])
const item = codec<Item>(['id', 'x', 'y', 'gun', 'vx', 'vy', 'on', 'born', 'until', 'goal', 'delivery'], 10, 10)
const event = codec<Event>(['id', 'x', 'y', 'type', 'value', 'owner', 'angle', 'target', 'how'], 100, 5)
// A crate that never moved costs nothing, a sleeping one only its place. Receivers rebuild the rest from the stage.
const near = (v: number, k: number) => Math.round(v * k) / k
function encodeBodies(s: Match) {
  if (s.map < 0 || !s.bodies.length) return []
  const start = new Map(assemble(s.map).map((b) => [b.i, b]))
  const list: number[][] = []
  for (const b of s.bodies) {
    const o = start.get(b.i)!,
      place = [b.i, near(b.x, 100), near(b.y, 100), near(b.a, 10000)]
    if (b.rest < SLEEP) list.push([...place, near(b.vx, 1000), near(b.vy, 1000), near(b.va, 100000), b.rest])
    else if (b.x !== o.x || b.y !== o.y || b.a !== o.a) list.push(place)
  }
  return list
}
function decodeBodies(map: number, broken: number[], list: number[][]): Body[] {
  if (map < 0) return []
  const moved = new Map(list.map((v) => [v[0], v]))
  return assemble(map)
    .filter((b) => !broken.includes(b.i))
    .map((b) => {
      const v = moved.get(b.i)
      if (!v) return b
      const [, x, y, a, vx = 0, vy = 0, va = 0, rest = SLEEP] = v
      return { ...b, x, y, a, vx, vy, va, rest }
    })
}
// viewer is who it is for. Only the server passes it: a hidden opponent is left out of that fighter's copy.
export function pack(match: Match, acks: Record<number, number>, viewer = 0) {
  const s = viewer ? disguise(match, viewer) : match
  const {
    seed,
    nextDrop,
    nextGift,
    boxes,
    recent,
    nextMoment,
    nextSpawn,
    focus,
    players,
    clones,
    bullets,
    zones,
    monsters,
    items,
    events,
    bodies,
    burns,
    ...meta
  } = s
  return {
    type: 'frame',
    acks,
    ...meta,
    players: players.map(encodeFighter),
    clones: clones.map(encodeFighter),
    bullets: bullets.map(bullet.pack),
    zones: zones.map(area.pack),
    monsters: monsters.map(mob.pack),
    items: items.map(item.pack),
    events: events.slice(-14).map(event.pack),
    bodies: s.phase === 'lobby' ? [] : encodeBodies(s),
  }
}
export function unpack(frame: ReturnType<typeof pack>): Match {
  const { acks, type, players, clones, bullets, zones, monsters, items, events, bodies, ...meta } = frame
  return {
    ...meta,
    seed: 0,
    nextMoment: 0,
    nextSpawn: 0,
    focus: 0,
    nextDrop: 0,
    nextGift: 0,
    boxes: 0,
    recent: [],
    players: players.map(decodeFighter),
    clones: clones.map(decodeFighter),
    bullets: bullets.map(bullet.read),
    zones: zones.map(area.read),
    monsters: monsters.map(mob.read),
    items: items.map(item.read),
    events: events.map(event.read),
    bodies: frame.phase === 'lobby' ? [] : decodeBodies(frame.map, frame.broken, bodies),
    burns: {},
  }
}
