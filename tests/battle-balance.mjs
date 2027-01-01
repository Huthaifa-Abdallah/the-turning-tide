// The weapon table: every weapon against a target that cannot die, on a flat floor, by the rules the game really uses.
// Two targets: one that stands still, and one that jumps all the time while the shooter aims where it is now.
// JSON=1 prints the numbers for other scripts.
import { match, presets, fighter, equip, FIRE } from '../src/arena/model.ts'
import { begin, step } from '../src/arena/sim.ts'
import { weapons, LAUNCHER, RPG } from '../src/arena/weapons.ts'
import { balance, chip, punch } from '../src/arena/balance.ts'
const FLOOR = 650,
  LEFT = 130,
  MAP = 13, // The Hourglass has a clear floor from wall to wall.
  TIME = 720 // One pickup lasts this long.
// The low arc that reaches a point, for what falls on its way.
function aim(w, dx, dy) {
  if (!w.drop) return Math.atan2(dy, dx)
  const v = w.speed * w.speed,
    g = w.drop,
    root = v * v - g * (g * dx * dx - 2 * dy * v)
  return root < 0 ? -Math.PI / 4 : Math.atan2(-(v - Math.sqrt(root)), g * dx)
}
// A grenade goes off when its fuse ends, so the throw that leaves it beside the target is looked for first.
const throws = new Map()
function lob(distance) {
  if (!throws.has(distance)) {
    let best = [0, 0]
    for (let a = -1.5; a < 0.4; a += 0.05) {
      const { damage } = track(LAUNCHER, distance, false, 73, a)
      if (damage > best[1]) best = [a, damage]
    }
    throws.set(distance, best[0])
  }
  return throws.get(distance)
}
function track(gun, distance, jumping, seed, fixed) {
  const s = match(seed, { ...presets.competitive, map: MAP, healing: false, boxes: false, abilities: false, pool: 'pistols' }),
    w = weapons[gun],
    [p, a] = (s.players = [fighter(1, 0, 'A', 1), fighter(2, 1, 'B', 2)])
  begin(s)
  s.phase = 'live'
  s.t = 0
  if (gun) equip(p, gun)
  let damage = 0,
    kill = 0,
    used = 0
  const dealt = []
  for (let t = 1; t <= TIME; t++) {
    Object.assign(p, { x: LEFT, y: FLOOR, dx: 0, dy: 0, hp: 150 })
    Object.assign(a, { x: LEFT + distance, y: FLOOR - (jumping ? 62 * Math.abs(Math.sin(t * 0.075)) : 0), dx: 0, dy: 0, hp: 9000, slow: 0 })
    if (gun && p.gun !== gun) break
    // Rockets go for the floor under a target that jumps.
    const angle = fixed ?? aim(w, a.x - p.x, gun === RPG && jumping ? 18 : a.y - p.y)
    step(s, new Map([[1, { bits: FIRE, angle }], [2, { bits: 0, angle: Math.PI }]]))
    const now = 9000 - a.hp
    damage += now
    dealt.push(now)
    if (now) used = t
    if (!kill && damage >= balance.hp) kill = t
  }
  let burst = 0
  for (let i = 0; i < dealt.length; i++) burst = Math.max(burst, dealt.slice(i, i + 60).reduce((x, y) => x + y, 0))
  return { kill: kill / 60, damage, dps: used ? (damage * 60) / Math.max(60, used) : 0, burst, rate: p.shots ? (100 * p.hits) / p.shots : 0 }
}
const mean = (gun, d, jumping, k) => {
  const list = Array.from({ length: 6 }, (_, j) => track(gun, d, jumping, 73 + j * 1777, gun === LAUNCHER ? lob(d) : undefined)[k])
  if (k === 'kill' && list.some((v) => !v)) return 0
  return list.reduce((a, b) => a + b, 0) / list.length
}
const table = weapons.slice(0, 14).map((w, i) => {
  const near = w.speed ? 120 : Math.min(70, w.range - 20)
  return {
    name: w.name,
    damage: w.damage * 1 + (w.pellets > 1 ? ` x${w.pellets}` : '') + (w.burst > 1 ? ` x${w.burst}` : ''),
    perMinute: Math.round(3600 / (w.interval + w.wind)),
    dps: Math.round(mean(i, i === LAUNCHER ? 760 : near, false, 'dps')),
    burst: Math.round(mean(i, i === LAUNCHER ? 760 : near, false, 'burst')),
    near: mean(i, near, false, 'kill'),
    mid: w.speed ? mean(i, 320, false, 'kill') : 0,
    far: w.speed ? mean(i, 760, false, 'kill') : 0,
    moving: w.speed ? Math.round(mean(i, 320, true, 'rate')) : Math.round(mean(i, near, true, 'rate')),
    range: w.range,
    speed: w.speed,
    magazine: w.capacity,
    reload: w.reload / 60,
    kick: w.kick,
    chip: chip[i],
    punch: punch[i],
  }
})
if (process.env.JSON) console.log(JSON.stringify(table))
else {
  const time = (v) => (v ? v.toFixed(2) : '-')
  console.log('name | damage | per min | dps | best second | kill s at 120 / 320 / 760 px | hit % jumping | reach | speed | magazine | reload s | knockback | ice | push')
  for (const r of table)
    console.log([r.name, r.damage, r.perMinute, r.dps, r.burst, [r.near, r.mid, r.far].map(time).join(' / '), r.moving, r.range, r.speed || '-', r.magazine || '-', r.reload ? r.reload.toFixed(2) : '-', r.kick, r.chip, r.punch].join(' | '))
}
