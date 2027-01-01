// Plays whole matches between bots as fast as the computer allows and reports what happened. No browser, no server.
// MAPS=10,11  MATCHES=100  ROUNDS=3  FIGHTERS=5  LEVEL=3  KITS=0,1,2 (who brings which ability)  SECONDS=90  JSON=1
import { abilities } from '../src/arena/power.ts'
import { control, recruit } from '../src/arena/bot.ts'
import { match, presets, rules } from '../src/arena/model.ts'
import { begin, step } from '../src/arena/sim.ts'
import { stages } from '../src/arena/maps.ts'
import { weapons } from '../src/arena/weapons.ts'

const num = (k, d) => Number(process.env[k] || d),
  maps = (process.env.MAPS || '10,11,12,13,14').split(',').map(Number),
  matches = num('MATCHES', 20),
  fighters = num('FIGHTERS', 5),
  level = num('LEVEL', 3),
  kits = process.env.KITS?.split(',').map(Number)
const env = new Set(['Fall', 'Tide', 'Blades', 'Solar beam', 'Geyser', 'Lava', 'Execution laser', 'Floor laser', 'Mystery Box', 'Fang', 'Wisp', 'Golem'])
const pct = (a, b) => (b ? Math.round((a / b) * 100) + '%' : '-')
const all = {}
for (const map of maps) {
  const at = performance.now()
  const r = { rounds: 0, ticks: [], causes: {}, taken: {}, boxes: { weapon: 0, heal: 0, trap: 0 }, draws: 0, decided: 0, ties: 0, tide: 0, stuck: 0, watched: 0, start: {}, starts: {}, kit: {}, kitOf: {}, casts: 0, drops: 0, got: 0, bots: 0, ai: 0, sim: 0, steps: 0, first: 0 }
  for (let m = 0; m < matches; m++) {
    const s = match(7919 * (m + 1) + map, rules({ ...presets[process.env.PRESET || 'competitive'], map, rounds: num('ROUNDS', 3), seconds: num('SECONDS', 90) }))
    for (let i = 0; i < fighters; i++) {
      const p = recruit(s, i + 1, level)
      p.kit = kits ? kits[(i + m) % kits.length] : (i + m) % 7
    }
    begin(s)
    let seen = 0,
      was = {},
      from = {},
      tied = false
    while (s.phase !== 'final') {
      const inputs = new Map(),
        t0 = performance.now()
      control(s, inputs)
      const t1 = performance.now(),
        phase = s.phase,
        feed = s.feed[0],
        size = s.feed.length,
        draws = s.draws,
        first = s.feedAt[0]
      step(s, inputs)
      r.ai += t1 - t0
      r.sim += performance.now() - t1
      r.steps++
      if (phase === 'countdown' && s.phase === 'live') {
        from = Object.fromEntries(s.players.filter((p) => p.hp).map((p) => [p.id, stages[map].starts.findIndex(([x, y]) => x === p.x && y === p.y)]))
        for (const p of s.players) if (p.hp) r.kitOf[p.kit] = (r.kitOf[p.kit] || 0) + 1
        for (const v of Object.values(from)) r.starts[v] = (r.starts[v] || 0) + 1
        was = {}
      }
      if (s.phase === 'live' || phase === 'live') {
        if (s.feedAt[0] !== first || s.feed.length !== size || s.feed[0] !== feed)
          for (let i = 0; i < 3 && s.feedAt[i] === s.t; i++) {
            const cause = s.feed[i].split('/').at(-1).split('›')[0].trim()
            r.causes[cause] = (r.causes[cause] || 0) + 1
            if (s.feed[i].startsWith('P')) r.credit = (r.credit || 0) + 1
          }
        for (const e of s.events) {
          if (e.id <= seen) continue
          seen = e.id
          if (e.type === 'item') r.taken[weapons[e.value].name] = (r.taken[weapons[e.value].name] || 0) + 1
          if (e.type === 'item') r.got++
          if (e.type === 'supply') r.drops++
          if (e.type === 'box') r.boxes[e.value > 0 ? 'weapon' : e.value ? 'heal' : 'trap']++
        }
        if (s.t % 300 === 0)
          for (const p of s.players) {
            if (!p.hp) continue
            r.watched++
            if (was[p.id] && Math.hypot(p.x - was[p.id][0], p.y - was[p.id][1]) < 12 && !p.hurt) r.stuck++
            was[p.id] = [p.x, p.y]
          }
      }
      if (phase === 'live' && s.phase === 'result') {
        r.rounds++
        r.ticks.push(s.t)
        if (s.t > s.rules.seconds * 60) r.tide++
        if (!s.winner) r.draws++
        else {
          const p = s.players.find((p) => p.id === s.winner)
          r.start[from[p.id]] = (r.start[from[p.id]] || 0) + 1
          r.kit[p.kit] = (r.kit[p.kit] || 0) + 1
        }
      }
      if (s.leaders.length && !tied) {
        tied = true
        r.ties++
      }
      if (s.leaders.length && s.draws > draws) r.decided++
    }
    for (const p of s.players) {
      r.casts += p.casts
    }
    if (!s.winner) throw Error('a match without a champion')
  }
  r.ticks.sort((a, b) => a - b)
  const total = Object.values(r.causes).reduce((a, b) => a + b, 0),
    outside = Object.entries(r.causes).reduce((a, [k, n]) => a + (env.has(k) ? n : 0), 0),
    sec = (q) => (r.ticks[Math.floor((r.ticks.length - 1) * q)] / 60).toFixed(0)
  all[stages[map].name] = r
  console.log('\n' + stages[map].name + ' · ' + matches + ' matches, ' + r.rounds + ' rounds in ' + ((performance.now() - at) / 1000).toFixed(1) + ' s')
  console.log('  round length s: median', sec(0.5), 'p10', sec(0.1), 'p90', sec(0.9), ' overtime', pct(r.tide, r.rounds), ' drawn rounds', pct(r.draws, r.rounds), ' tie-breakers', pct(r.ties, matches), ' replays', r.decided)
  console.log('  defeats by the arena', pct(outside, total), ' standing still 5 s', pct(r.stuck, r.watched), ' weapons fallen/taken', r.drops + '/' + r.got, ' boxes', JSON.stringify(r.boxes), ' abilities per round', (r.casts / r.rounds).toFixed(1))
  console.log('  causes', Object.entries(r.causes).sort((a, b) => b[1] - a[1]).map(([k, n]) => k + ' ' + pct(n, total)).join(', '))
  console.log('  wins by start', Object.keys(r.starts).sort((a, b) => a - b).map((k) => k + ':' + pct(r.start[k] || 0, r.starts[k])).join(' '))
  console.log('  rounds won by ability', Object.keys(r.kitOf).map((k) => abilities[k].name + ' ' + pct(r.kit[k] || 0, r.kitOf[k])).join(', '))
  console.log('  ms per tick: bots', (r.ai / r.steps).toFixed(3), 'simulation', (r.sim / r.steps).toFixed(3))
}
if (process.env.JSON) console.log(JSON.stringify(all))
