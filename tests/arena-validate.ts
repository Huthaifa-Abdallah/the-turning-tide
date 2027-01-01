// Checks a stage with the game's own movement, hazard, drop and bot code. Nothing here is drawn or guessed.
//   node --experimental-strip-types tests/arena-validate.ts 10 11      (without numbers: the five newest stages)
// arena-four.test.ts runs the same check, so a stage that breaks a rule fails the test suite.
import { fileURLToPath } from 'node:url'
import { control, recruit } from '../src/arena/bot.ts'
import { spot } from '../src/arena/drops.ts'
import { DASH, DROP, field, fighter, heart, JUMP, L, lineup, match, place, presets, R, rules, type Match, type Player } from '../src/arena/model.ts'
import { stages, stops, type Block } from '../src/arena/maps.ts'
import { move } from '../src/arena/move.ts'
import { site, target } from '../src/arena/power.ts'
import { holds } from '../src/arena/shape.ts'
import { begin, step } from '../src/arena/sim.ts'
import { geyser, grid, lane, LASERS, risky, TOWER, trapAt, VOLCANO } from '../src/arena/traps.ts'

const quiet = { ...presets.competitive, monsters: false, hazards: false, healing: false, bonuses: false, boxes: false, moments: false, pool: 'pistols' as const }
function world(map: number, count: number, round = 1) {
  const s = match(97 + map * 7 + round, rules({ ...quiet, map }))
  s.players = Array.from({ length: count }, (_, i) => fighter(i + 1, i, 'P' + (i + 1), i))
  s.round = round - 1
  begin(s)
  return s
}
// Is any part of a standing body inside something solid?
const inside = (blocks: Block[], x: number, y: number) =>
  blocks.some((b) => b.w && stops(b) && [-13, 0, 13].some((dx) => [3, 14, 25, 36, 44].some((h) => holds(b, x + dx, y - h))))
// One way of moving: a direction, when to jump, whether to jump again, when to dash, and when to turn round.
type Plan = { dir: number; jump: number; twice: boolean; dash: number; drop: boolean; turn: number }
const plans: Plan[] = []
for (const dir of [L, R, 0])
  for (const [jump, twice, dash, drop, turn] of [
    [-1, false, -1, false, 999], [-1, false, -1, true, 999], [0, false, -1, false, 999], [0, true, -1, false, 999],
    [0, true, 31, false, 999], [0, true, 46, false, 999], [0, true, -1, false, 34], [22, true, -1, false, 999], [44, true, -1, false, 999],
  ] as const)
    plans.push({ dir, jump, twice, dash, drop, turn })
function press(a: Plan, t: number) {
  const dir = a.dir && t > a.turn ? L + R - a.dir : a.dir,
    u = t - a.jump,
    up = a.jump >= 0 && ((u >= 0 && u < 23) || (a.twice && u > 24 && u < 52))
  return dir | (up ? JUMP : 0) | (t === a.dash ? DASH : 0) | (a.drop ? DROP : 0)
}
const angleOf = (bits: number) => (bits & L ? Math.PI : 0)
type Node = { p: Player; next: Set<string> }
const keyOf = (p: Player) => p.ground + ':' + Math.floor(p.x / 36)
// Every place a fighter can stand on, and from where it can be reached.
function explore(s: Match, blocks: Block[]) {
  const nodes = new Map<string, Node>(),
    air = new Set<string>(),
    queue: string[] = []
  const add = (p: Player) => {
    const k = keyOf(p)
    if (!nodes.has(k)) {
      nodes.set(k, { p: { ...p }, next: new Set() })
      queue.push(k)
    }
    return k
  }
  const starts = stages[s.map].starts.map((_, i) => {
    const p = fighter(1, 0, 'P1', 0)
    place(p, i, s, blocks)
    return add(p)
  })
  for (const k of queue) {
    const from = nodes.get(k)!
    for (const plan of plans) {
      const p = { ...from.p },
        cells: string[] = []
      for (let t = 0; t < 120; t++) {
        const bits = press(plan, t)
        move(p, { bits, angle: angleOf(bits) }, blocks, blocks)
        if (p.y > 745 || risky(s.map, 1, 0, p.x, p.y, blocks) === 2) break
        if (p.ground < 0) cells.push(Math.round(p.x / 24) + ':' + Math.round(p.y / 24))
        else {
          from.next.add(add(p))
          // Air only counts when the fighter also lands again.
          for (const c of cells.splice(0)) air.add(c)
        }
      }
    }
  }
  const from = (k: string) => {
    const seen = new Set([k])
    for (const v of seen) for (const n of nodes.get(v)!.next) seen.add(n)
    return seen
  }
  return { nodes, air, reach: starts.map(from) }
}
export function inspect(map: number) {
  const stage = stages[map],
    faults: string[] = [],
    fault = (v: string) => faults.length < 40 && faults.push(v)
  // Spawns, for every number of fighters and every round.
  let close = Infinity,
    spawns = 0
  for (let count = 2; count <= 5; count++)
    for (let round = 1; round <= stage.starts.length * 3; round++) {
      const s = world(map, count, round),
        blocks = field(s)
      if (new Set(lineup(s, count)).size !== count) fault(`${count} fighters, round ${round}: two share a place`)
      for (const p of s.players) {
        spawns++
        const at = `${count} fighters, round ${round}, P${p.slot + 1} at ${p.x},${p.y}`
        if (inside(blocks, p.x, p.y)) fault(at + ': inside something solid')
        if (p.ground < 0) fault(at + ': nothing under the feet')
        for (const q of s.players) if (q !== p) close = Math.min(close, Math.hypot(p.x - q.x, p.y - q.y))
        // Nothing may hit before somebody had two seconds to look around.
        for (let t = 0; t <= 120; t++) if (risky(map, round, t, p.x, p.y, blocks) === 2) fault(at + ': a hazard after ' + t + ' ticks')
      }
      if (round <= stage.starts.length) {
        s.phase = 'live'
        const was = s.players.map((p) => [p.x, p.y])
        for (let t = 0; t < 120; t++) step(s, new Map())
        s.players.forEach((p, i) => {
          if (p.hp !== 150 || Math.hypot(p.x - was[i][0], p.y - was[i][1]) > 3) fault(`${count} fighters, round ${round}: P${i + 1} does not stand still and unhurt`)
        })
      }
    }
  if (close < 90) fault('spawns only ' + close.toFixed(0) + ' px apart')

  const s = world(map, 2),
    blocks = field(s),
    { nodes, air, reach } = explore(s, blocks)
  // Every surface somebody could stand on, from every start.
  const grounds = new Map<number, number>()
  blocks.forEach((b, i) => {
    if (!b.w || b.a !== undefined) return
    for (let x = b.x + 20; x <= b.x + b.w - 20; x += 24)
      if (b.y > 130 && b.y < (map === VOLCANO ? geyser.surface : map === TOWER ? grid.y : 700) && !inside(blocks, x, b.y - 1)) grounds.set(i, (grounds.get(i) || 0) + 1)
  })
  reach.forEach((seen, n) => {
    for (const i of grounds.keys()) if (![...seen].some((k) => k.startsWith(i + ':'))) fault(`start ${n} cannot reach surface ${i} at ${blocks[i].x},${blocks[i].y}`)
  })
  const stand = (x: number, y: number, seen: Set<string>) => [...seen].some((k) => Math.hypot(nodes.get(k)!.p.x - x, nodes.get(k)!.p.y - y) < 49)
  // Weapons and boxes use the same function for their place.
  const drop = world(map, 5)
  let drops = 0,
    open = 0
  const columns = new Set<number>()
  for (let n = 0; n < 400; n++) {
    const at = spot(drop, blocks)
    drops++
    columns.add(Math.floor(at.x / 60))
    if (at.y >= 800) {
      open++
      const col = Math.round(at.x / 24)
      if (![...Array(24).keys()].some((r) => [-1, 0, 1].some((d) => air.has(col + d + ':' + (r + 5))))) fault(`a drop over the gap at ${at.x} cannot be caught`)
    } else if (!reach.every((seen) => stand(at.x, at.y, seen))) fault(`a drop at ${at.x},${at.y} is out of reach`)
  }
  // Hazards: from every place in the danger zone, at the start of the warning, some way of moving has to work.
  let threatened = 0,
    lost = 0
  const clock = map === VOLCANO ? geyser : map === LASERS ? lane : undefined
  if (clock)
    for (const round of [1, 2, 3])
      for (let n = 1; n <= 8; n++) {
        const t0 = n * clock.every - clock.warn
        for (const { p: at } of nodes.values()) {
          if (!Array.from({ length: 6 }, (_, i) => t0 + clock.warn + i * 4).some((t) => risky(map, round, t, at.x, at.y, blocks) === 2)) continue
          threatened++
          const safe = plans.some((plan) => {
            const p = { ...at }
            // A human answers after about a third of a second.
            for (let t = 0; t < clock.warn + clock.fire; t++) {
              const bits = t < 18 ? 0 : press(plan, t - 18)
              move(p, { bits, angle: angleOf(bits) }, blocks, blocks)
              if (p.y > 745 || risky(map, round, t0 + t, p.x, p.y, blocks) === 2) return false
            }
            return true
          })
          if (!safe) {
            lost++
            fault(`blow ${n} of round ${round} (${trapAt(map, t0 + clock.warn, round)!.x},${trapAt(map, t0 + clock.warn, round)!.y}) cannot be escaped from ${at.x.toFixed(0)},${at.y.toFixed(0)}`)
          }
        }
      }
  // After a hard blow towards either side: is there a way back to solid ground?
  let knocked = 0,
    back = 0
  for (const { p: at } of nodes.values())
    for (const way of [-1, 1]) {
      knocked++
      back += Number(
        plans.some((plan) => {
          const p = { ...at, dx: way * 11, dy: -6, ground: -1, grace: 0, air: true, stun: 0 }
          for (let t = 0; t < 130; t++) {
            const bits = t < 14 ? 0 : press({ ...plan, jump: plan.jump < 0 ? plan.jump : plan.jump + 1 }, t - 14)
            move(p, { bits, angle: angleOf(bits) }, blocks, blocks)
            if (p.y > 745) return false
            if (p.ground >= 0 && t > 14) return risky(map, 1, 0, p.x, p.y, blocks) < 2
          }
          return false
        }),
      )
    }
  // Abilities that need room: ice below and beside, a black hole anywhere.
  let asked = 0,
    placed = 0
  for (const { p } of nodes.values())
    for (const angle of [Math.PI / 2, 0, Math.PI]) {
      asked++
      s.players[0] = { ...p, id: 1, hp: 150 }
      const at = site(s, s.players[0], angle, blocks)
      if (!at) continue
      placed++
      if (at.mode === 2 && inside(blocks, at.x, at.y - 1) && blocks.some((b) => b.w && stops(b) && holds(b, at.x, at.y - at.h / 2))) fault(`ice inside a wall at ${at.x},${at.y}`)
      const hole = target(s.players[0], angle, 300, blocks)
      if (blocks.some((b) => b.w && stops(b) && holds(b, hole.x, hole.y))) fault(`a black hole inside a wall at ${hole.x.toFixed(0)},${hole.y.toFixed(0)}`)
    }
  // Overtime closes here: somebody has to be able to stand in the last ring.
  for (let round = 1; round <= 3; round++) {
    const [x, y] = heart(Object.assign(world(map, 2), { round }))
    if (![...nodes.values()].some(({ p }) => Math.hypot(p.x - x, p.y - 22 - y) < 130)) fault(`nowhere to stand near the last ring at ${x},${y}`)
  }
  // Bots: a weapon lies somewhere, and a bot with a pistol should go and take it.
  let sent = 0,
    fetched = 0
  const missed: string[] = []
  const falls = world(map, 5, 2),
    picks = Array.from({ length: 30 }, () => spot(falls, blocks)).filter((a) => a.y < 800).slice(0, 14)
  for (const [i, at] of picks.entries()) {
    const g = match(31 + i, rules({ ...quiet, map }))
    recruit(g, 1, 4)
    recruit(g, 2, 5)
    g.round = i % stage.starts.length
    begin(g)
    g.phase = 'live'
    const b = g.players[0]
    if (Math.hypot(b.x - at.x, b.y - at.y) < 120) continue
    sent++
    g.items = [{ id: 9000, x: at.x, y: at.y, gun: 5, vx: 0, vy: 0, on: blocks.findIndex((b) => b.w && Math.abs(b.y - at.y) < 1 && at.x >= b.x && at.x <= b.x + b.w), born: 0, until: 1e6, goal: at.y }]
    for (let t = 0; t < 1200 && b.gun !== 5; t++) {
      const inputs = new Map()
      control(g, inputs)
      step(g, inputs)
      // The dummy never falls: this is about finding the way, not about winning first.
      g.players[1].hp = 150
      if (!b.hp) break
    }
    if (b.gun === 5) fetched++
    else missed.push(`${at.x.toFixed(0)},${at.y.toFixed(0)} (${b.hp ? 'bot at ' + b.x.toFixed(0) + ',' + b.y.toFixed(0) : 'fell'})`)
  }
  if (sent && fetched / sent < 0.75) fault(`bots fetched only ${fetched} of ${sent} weapons: ${missed.join(', ')}`)
  return {
    missed,
    name: stage.name, faults, spawns, close: Math.round(close), places: nodes.size, surfaces: grounds.size, drops, open, columns: columns.size,
    threatened, lost, recovery: back / knocked, ice: placed / asked, sent, fetched,
  }
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const maps = process.argv.slice(2).map(Number)
  for (const map of maps.length ? maps : [10, 11, 12, 13, 14]) {
    const at = performance.now(),
      r = inspect(map)
    console.log(`${r.faults.length ? 'FAULTS' : 'ok'}  ${r.name}  (${((performance.now() - at) / 1000).toFixed(1)} s)
  ${r.spawns} spawns checked, closest pair ${r.close} px · ${r.places} places on ${r.surfaces} surfaces, all from every start
  ${r.drops} drops over ${r.columns} columns, ${r.open} over a gap · hazard: ${r.threatened - r.lost} of ${r.threatened} places can be left in time
  back on the ground after a hard blow ${(r.recovery * 100).toFixed(0)}% · room for ice ${(r.ice * 100).toFixed(0)}% · bots fetched ${r.fetched} of ${r.sent} weapons${r.missed.length ? ' · missed ' + r.missed.join(', ') : ''}`)
    for (const f of r.faults) console.log('   - ' + f)
  }
}
