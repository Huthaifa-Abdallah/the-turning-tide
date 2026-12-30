// Controlled tracking test. Infinite target HP lets us measure sustained contact for 10 seconds.
import { match, presets, fighter, equip, FIRE } from '../src/arena/model.ts'
import { begin } from '../src/arena/sim.ts'
import { weaponStep, projectiles } from '../src/arena/combat.ts'
import { weapons } from '../src/arena/weapons.ts'
import { move } from '../src/arena/move.ts'
function track(gun, distance, mode, seed) {
  const s = match(seed, presets.party)
  const [p, a] = (s.players = [fighter(1, 0, 'A', 1), fighter(2, 1, 'B', 2)])
  begin(s)
  const w = weapons[gun]
  equip(p, gun)
  let damage = 0,
    kill = 0,
    triggers = [],
    exposure = 0,
    origin = 0
  for (let t = 1; t <= 600; t++) {
    s.t = t
    p.x = 100
    p.y = 380
    p.dy = p.dx = p.dash = 0
    p.ground = -1
    a.x = 100 + distance
    a.y = 380 + (mode === 0 ? 0 : mode === 1 ? 55 * Math.sin(t * 0.083) : Math.sin(t * 0.18) * 85)
    const angle = Math.atan2(a.y - p.y, distance)
    move(p, { bits: FIRE, angle }, [], [])
    p.y = 380
    const hits = []
    const before = p.shots
    weaponStep(s, p, FIRE, [], hits)
    if (!p.gun && gun) break
    if (p.shots > before) triggers.push(t - 1)
    if (p.wind || p.active || p.reload) exposure++
    origin++
    projectiles(s, [], [], hits)
    for (const h of hits) damage += h.amount
    if (!kill && damage >= 150) kill = t
  }
  return {
    kill: kill ? ((kill - 1) / 60).toFixed(2) : '—',
    dps: (damage * 60) / origin,
    rate: (100 * p.hits) / p.shots,
    start: triggers[0],
    gap: w.capacity ? triggers[w.capacity] - triggers[w.capacity - 1] : 0,
    busy: (100 * exposure) / origin,
  }
}
console.log(
  'Name • wind/gap ticks • busy % • cells show kill seconds / DPS / hit % at 40, 250 and 700 px, each fixed, tracking and evasive',
)
for (const [i, w] of weapons.entries()) {
  const row = []
  for (const d of [40, 250, 700])
    for (const mode of [0, 1, 2]) {
      const samples = Array.from({ length: 8 }, (_, j) => track(i, d, mode, 73 + j * 1777))
      const avg = (k) => Math.round(samples.reduce((a, b) => a + b[k], 0) / samples.length)
      const a = samples[0]
      if (!row.length) row.push(w.name, a.start + '/' + (a.gap || '—'), avg('busy'))
      row.push(a.kill + '/' + avg('dps') + '/' + avg('rate'))
    }
  console.log(row.join(' | '))
}
