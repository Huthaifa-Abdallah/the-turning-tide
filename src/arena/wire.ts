import { fighter, type Match, type Player, type Monster, type Bullet, type Item, type Event, type Zone } from './model.ts'
function codec<T extends object>(keys: (keyof T)[]) {
  return {
    pack: (v: T) =>
      keys.map((k) => {
        const n = v[k]
        return typeof n === 'number' && !Number.isInteger(n) ? Math.round(n * 1000) / 1000 : n
      }),
    read: (values: T[keyof T][]) => {
      const v = {} as T
      for (let i = 0; i < keys.length; i++) v[keys[i]] = values[i]
      return v
    },
  }
}
// v3 snapshots are independent. Only drop a trailing run of default fields, never depend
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
const bullet = codec<Bullet>(['id', 'owner', 'gun', 'x', 'y', 'vx', 'vy', 'left', 'thrown'])
const area = codec<Zone>(['id', 'owner', 'slot', 'kind', 'x', 'y', 'born', 'until', 'vx', 'vy', 'fuse'])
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
const item = codec<Item>(['x', 'y', 'gun', 'wait'])
const event = codec<Event>(['id', 'x', 'y', 'type', 'value', 'owner', 'angle', 'target'])
export function pack(s: Match, acks: Record<number, number>) {
  const {
    seed,
    deck,
    bag,
    locks,
    nextMoment,
    nextSpawn,
    focus,
    dropCount,
    lastDrop,
    players,
    bullets,
    zones,
    monsters,
    items,
    events,
    ...meta
  } = s
  return {
    type: 'frame',
    acks,
    ...meta,
    players: players.map(encodeFighter),
    bullets: bullets.map(bullet.pack),
    zones: zones.map(area.pack),
    monsters: monsters.map(mob.pack),
    items: items.map(item.pack),
    events: events.slice(-10).map(event.pack),
  }
}
export function unpack(frame: ReturnType<typeof pack>): Match {
  const { acks, type, players, bullets, zones, monsters, items, events, ...meta } = frame
  return {
    ...meta,
    seed: 0,
    nextMoment: 0,
    nextSpawn: 0,
    focus: 0,
    dropCount: 0,
    lastDrop: 0,
    deck: [],
    bag: [],
    locks: [],
    players: players.map(decodeFighter),
    bullets: bullets.map(bullet.read),
    zones: zones.map(area.read),
    monsters: monsters.map(mob.read),
    items: items.map(item.read),
    events: events.map(event.read),
  }
}
