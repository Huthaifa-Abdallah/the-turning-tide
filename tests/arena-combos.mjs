// The pairs that could be too strong together, each measured with the real rules against one or more targets.
import { match, presets, fighter, equip, FIRE, ABILITY } from '../src/arena/model.ts'
import { begin, step } from '../src/arena/sim.ts'
import { chilled, pace } from '../src/arena/interact.ts'
import { HOLE, FROST, OVER, PRISM, SHIELD, PHANTOM } from '../src/arena/balance.ts'
import { weapons, RPG, LAUNCHER, MINI, serpent, snowball } from '../src/arena/weapons.ts'
function stage(map, ...who) {
  const s = match(7, { ...presets.competitive, map, healing: false, boxes: false, pool: 'pistols' })
  s.players = who.map(([x, y, kit, gun], i) => Object.assign(fighter(i + 1, i, 'P' + i, i % 6), { kit, want: [x, y], gift: gun }))
  begin(s)
  s.phase = 'live'
  s.t = 0
  for (const p of s.players) {
    Object.assign(p, { x: p.want[0], y: p.want[1], dx: 0, dy: 0 })
    if (p.gift) equip(p, p.gift)
  }
  return s
}
const go = (s, keys) => step(s, new Map(s.players.map((p, i) => [p.id, { bits: 0, angle: i ? Math.PI : 0, ...keys[i] }])))
function mini(kit, far) {
  const s = stage(13, [130, 650, kit, MINI], [130 + far, 650, PHANTOM, 0]),
    [p, a] = s.players
  a.hp = 9000
  let kill = 0
  for (let t = 1; t <= 300 && p.gun === MINI; t++) {
    Object.assign(a, { x: 130 + far, y: 650, dx: 0 })
    p.x = 130
    go(s, [{ bits: (t < 4 && kit === OVER ? ABILITY : 0) | (t > 4 ? FIRE : 0) }])
    if (!kill && 9000 - a.hp >= 150) kill = (t - 4) / 60
  }
  return { kill: kill.toFixed(2), magazine: 9000 - a.hp }
}
for (const far of [120, 320]) console.log('Minigun', far, 'px: alone', mini(SHIELD, far), 'with Overcharge', mini(OVER, far))
// Three targets, a rocket into the middle of them, with and without a Singularity that gathers them first.
function rocket(hole) {
  const s = stage(13, [300, 650, hole ? HOLE : SHIELD, RPG], [560, 650, PHANTOM, 0], [700, 650, PHANTOM, 0], [840, 650, PHANTOM, 0])
  for (let t = 1; t <= 130; t++) go(s, [{ bits: (hole && t < 4 ? ABILITY : 0) | (t === 70 ? FIRE : 0), angle: hole && t < 20 ? -0.05 : 0 }])
  return s.players.slice(1).map((p) => 150 - p.hp)
}
console.log('One rocket, three targets: damage alone', rocket(false), 'with Singularity', rocket(true))
// A grenade on the far side of a wall of ice.
function grenade(ice) {
  const s = stage(13, [300, 650, ice ? FROST : SHIELD, 0], [700, 650, PHANTOM, LAUNCHER]),
    wall = () => s.zones.find((z) => z.kind === FROST)?.hp
  for (let t = 1; t <= 4; t++) go(s, [{ bits: ABILITY }])
  for (let t = 5; t < 30; t++) go(s, [{}])
  const before = wall()
  s.bullets.push({ id: 9999, owner: 2, gun: LAUNCHER, x: 372, y: 640, vx: 0, vy: 0, left: 2000, born: s.t - 86, state: 0, last: -1 })
  for (let t = 0; t < 40; t++) go(s, [{}])
  return { damage: 150 - s.players[0].hp, wall: [before, wall() ?? 0] }
}
console.log('Grenade 72 px away: open', grenade(false), 'behind Frost Construct', grenade(true))
const p = fighter(1, 0, 'a', 1),
  after = (...list) => {
    Object.assign(p, { slow: 0, chill: 0 })
    for (const [slow, ticks] of list) chilled(p, slow, ticks)
    return { speed: Math.round(pace(p) * 100) + '%', ticks: p.chill }
  },
  snake = [serpent.slow, serpent.chill],
  snow = [snowball.slow, snowball.chill]
console.log('Slowed by a snake', after(snake), 'by snow', after(snow), 'by both', after(snow, snake, snow, snake))
// A beam in every direction from every start: how many of four opponents it touches.
function beams(map) {
  let shots = 0,
    any = 0,
    most = 0
  for (let k = 0; k < 48; k++) {
    const s = match(k + 1, { ...presets.competitive, map, healing: false, boxes: false, pool: 'pistols' })
    s.players = [0, 1, 2, 3, 4].map((i) => Object.assign(fighter(i + 1, i, 'P' + i, i % 6), { kit: PRISM }))
    begin(s)
    s.phase = 'live'
    s.t = 0
    equip(s.players[0], 13)
    for (let t = 0; t < 30; t++) go(s, [{ bits: t < 4 ? FIRE : 0, angle: (k / 48) * Math.PI * 2 }])
    const n = s.players.slice(1).filter((p) => p.hp < 150).length
    shots++
    if (n) any++
    most = Math.max(most, n)
  }
  return Math.round((any / shots) * 100) + '% of blind shots touch somebody, at most ' + most
}
for (const m of [13, 1, 12]) console.log('Prism Railgun on map', m, beams(m))
