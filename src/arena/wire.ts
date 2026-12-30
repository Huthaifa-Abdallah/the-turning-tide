import { fighter, type Match, type Player, type Monster, type Bullet, type Item, type Event } from './model.ts'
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
const player = codec<Player>(Object.keys(fighter(0, 0, '', 0)) as (keyof Player)[])
const bullet = codec<Bullet>(['id', 'owner', 'gun', 'x', 'y', 'vx', 'vy', 'left'])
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
const event = codec<Event>(['id', 'x', 'y', 'type', 'value', 'owner', 'angle'])
export function pack(s: Match, acks: Record<number, number>) {
  const { seed, deck, bag, locks, players, bullets, monsters, items, events, ...meta } = s
  return {
    type: 'frame',
    acks,
    ...meta,
    players: players.map(player.pack),
    bullets: bullets.map(bullet.pack),
    monsters: monsters.map(mob.pack),
    items: items.map(item.pack),
    events: events.slice(-10).map(event.pack),
  }
}
export function unpack(frame: ReturnType<typeof pack>): Match {
  const { acks, type, players, bullets, monsters, items, events, ...meta } = frame
  return {
    ...meta,
    seed: 0,
    deck: [],
    bag: [],
    locks: [],
    players: players.map(player.read),
    bullets: bullets.map(bullet.read),
    monsters: monsters.map(mob.read),
    items: items.map(item.read),
    events: events.map(event.read),
  }
}
