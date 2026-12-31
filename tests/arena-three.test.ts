import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DASH, FIRE, JUMP, L, R, colors, field, fighter, match, presets, type Match } from '../src/arena/model.ts'
import { begin, step } from '../src/arena/sim.ts'
import { stages } from '../src/arena/maps.ts'
import { awake, gust, shove } from '../src/arena/rigid.ts'
import { beam, beat, gun, shotAt, shotOf } from '../src/arena/laser.ts'
import { control, DUMMY, levels, recruit } from '../src/arena/bot.ts'
import { balance, chip } from '../src/arena/balance.ts'
import { breakable, lasts, smash } from '../src/arena/combat.ts'
import { predict, rehearse } from '../src/arena/predict.ts'
import { pack, unpack } from '../src/arena/wire.ts'
import { themes } from '../src/arena/palette.ts'
import { contact } from '../src/arena/strike.ts'

const BASTION = 6,
  ABYSS = 7,
  GLACIER = 8,
  SOLAR = 9
function scene(map: number, n = 2, more = {}) {
  const s = match(7, { ...presets.competitive, map, ...more })
  s.players = Array.from({ length: n }, (_, i) => fighter(i + 1, i, 'P' + (i + 1), i))
  begin(s)
  s.phase = 'live'
  return s
}
type Keys = (id: number, s: Match) => { bits: number; angle: number } | undefined
function run(s: Match, n: number, keys: Keys = () => undefined) {
  for (let i = 0; i < n; i++) step(s, new Map(s.players.map((p) => [p.id, keys(p.id, s) ?? { bits: 0, angle: 0 }])))
}
const immortal = (s: Match) => s.players.forEach((p) => (p.hp = 1e6))
const tower = (s: Match, x: number) => s.bodies.filter((b) => Math.abs(b.x - x) < 26).sort((a, b) => a.y - b.y)

test('Towers of crates stand still by themselves and go to sleep', () => {
  const s = scene(BASTION)
  immortal(s)
  const from = s.bodies.map((b) => ({ ...b }))
  for (const b of s.bodies) b.rest = 0
  run(s, 300)
  assert.ok(!s.bodies.some(awake))
  s.bodies.forEach((b, i) => {
    assert.ok(Math.hypot(b.x - from[i].x, b.y - from[i].y) < 3)
    assert.ok(Math.abs(b.a) < 0.02)
  })
})
test('A crate shot out of the bottom brings the ones above it down, and they come to rest', () => {
  const s = scene(BASTION)
  immortal(s)
  s.players.forEach((p) => Object.assign(p, { x: 1200, y: 628 }))
  const pile = tower(s, 480),
    base = pile.at(-1)!,
    top = pile[0],
    was = top.y
  smash(s, field(s)[base.i], base.i)
  assert.ok(!s.bodies.includes(base) && s.broken.includes(base.i))
  run(s, 600)
  assert.ok(top.y > was + 40, 'the tower came down')
  assert.ok(!s.bodies.some(awake), 'nothing jitters on')
  for (const a of s.bodies)
    for (const b of s.bodies) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > 46, 'crates do not sink into each other')
})
test('Weapons push crates by their weight, and a wild blow never throws one through the floor', () => {
  const push = (weapon: number) => {
    const s = scene(BASTION),
      top = tower(s, 480)[0]
    breakable(s, field(s)[top.i], top.i, 1, weapon, top.x - 25, top.y, 0, 1)
    return top.vx
  }
  assert.ok(push(3) > push(0) * 3, 'a sniper round hits harder than a pistol')
  assert.ok(push(4) > push(1) * 5, 'an axe hits harder than an SMG')
  const s = scene(BASTION)
  immortal(s)
  for (const b of s.bodies) shove(s, b.i, b.x + 20, b.y - 20, 900, 900)
  for (let i = 0; i < 400; i++) {
    run(s, 1)
    for (const b of s.bodies) assert.ok(Number.isFinite(b.x + b.y + b.a) && Math.hypot(b.vx, b.vy) < 30)
    // Over stone, a crate stays above it.
    for (const b of s.bodies) if (b.x > 60 && b.x < 260) assert.ok(b.y < 622)
  }
})
test('Falling crates hurt by speed. Leaning on them, or a small drop, does not', () => {
  const drop = (height: number) => {
    const s = scene(BASTION),
      [p, other] = s.players,
      b = s.bodies[0]
    s.bodies = [b]
    Object.assign(p, { x: 660, y: 316, ground: 0 })
    Object.assign(other, { x: 1200, y: 628 })
    const shelf = stages[BASTION].blocks.findIndex((v) => v.kind !== 'crate' && 640 >= v.x && 640 <= v.x + v.w && v.y < 400)
    const y = stages[BASTION].blocks[shelf].y
    Object.assign(p, { x: 640, y, ground: shelf })
    Object.assign(b, { x: 640, y: y - 44 - 25 - height, vx: 0, vy: 0, rest: 0 })
    run(s, 90)
    return balance.hp - p.hp
  }
  assert.equal(drop(6), 0)
  assert.ok(drop(170) > 8)
  assert.ok(drop(170) <= 45)
  const s = scene(BASTION)
  s.players[1].hp = 1e6
  run(s, 240, (id) => ({ bits: id === 1 ? R : 0, angle: 0 }))
  assert.equal(s.players[0].hp, balance.hp)
})
test('Hanging platforms tilt under weight, stay inside twelve degrees and level out again', () => {
  const s = scene(ABYSS)
  immortal(s)
  const [p, q] = s.players,
    [left] = s.bodies,
    slab = stages[ABYSS].blocks[0]
  Object.assign(q, { x: s.bodies[1].x, y: 470, ground: 1 })
  let most = 0
  run(s, 400, (id) => {
    most = Math.max(most, Math.abs(left.a))
    return { bits: id === 1 && p.x < slab.x + slab.w - 26 ? R : 0, angle: 0 }
  })
  assert.ok(left.a > 0.05 && most < 0.21)
  assert.equal(p.ground, 0, 'nobody slides off a tilted platform')
  p.x = left.x
  run(s, 500)
  assert.ok(Math.abs(left.a) < 0.02)
})
test('The gale waits for its warning and both platforms answer it', () => {
  const s = scene(ABYSS, 2, { moments: true })
  immortal(s)
  s.moment = { start: s.t, side: 1 } as Match['moment']
  assert.equal(gust(s, s.t + balance.eventWarning - 1), 0)
  assert.ok(gust(s, s.t + balance.eventWarning + 90) > 0.9)
  const x = s.bodies.map((b) => b.x)
  run(s, balance.eventWarning + 100)
  s.bodies.forEach((b, i) => assert.ok(b.x > x[i] + 4))
})
test('Ice cracks in stages, remembers where it was hit, and returns next round', () => {
  const s = scene(GLACIER),
    blocks = field(s),
    i = blocks.findIndex((b) => b.kind === 'frost' && !stages[GLACIER].blocks.some((o) => o.hold === blocks.indexOf(b)))
  let hits = 0
  while (!s.broken.includes(i) && hits < 200) {
    breakable(s, blocks[i], i, 1, 0, blocks[i].x + 12, blocks[i].y + 9, 0.4, 1)
    hits++
  }
  assert.equal(hits, Math.ceil(lasts(blocks[i]) / chip[0]))
  const cracks = s.events.filter((e) => e.type === 'crack')
  assert.ok(cracks.length && cracks.every((e) => e.value === i && e.x === blocks[i].x + 12 && e.y === blocks[i].y + 9))
  assert.equal(s.events.at(-1)!.type, 'shatter')
  begin(s)
  assert.deepEqual(s.broken, [])
})
test('Breaking a wall takes the ledge it holds, and the floor of the glacier always stays', () => {
  const s = scene(GLACIER),
    all = stages[GLACIER].blocks,
    ledge = all.findIndex((b) => b.hold !== undefined)
  smash(s, all[all[ledge].hold!], all[ledge].hold!)
  assert.ok(s.broken.includes(ledge))
  all.forEach((b, i) => b.kind === 'frost' && smash(s, b, i))
  assert.ok(field(s).some((b) => b.w > 1000), 'there is still ground to fight on')
})
test('Ice is slippery but answers at once', () => {
  const s = scene(GLACIER),
    p = s.players[0]
  immortal(s)
  Object.assign(p, { x: 260, y: 645 })
  run(s, 60)
  run(s, 1, () => ({ bits: R, angle: 0 }))
  assert.ok(p.dx > 0.1)
  run(s, 40, () => ({ bits: R, angle: 0 }))
  const x = p.x
  run(s, 60)
  assert.ok(p.x - x > 45 && p.x - x < 140, 'slides ' + (p.x - x))
})
test('The solar cannon keeps its promised rhythm and warns exactly where it burns', () => {
  const s = scene(SOLAR)
  for (let round = 1; round < 6; round++) {
    let phase = '',
      since = 0
    const seen: [string, number, number][] = []
    for (let t = 0; t < 7000; t++) {
      const v = shotAt(t, round, 90)
      if (v.phase !== phase) {
        if (phase) seen.push([phase, (t - since) / 60, t])
        phase = v.phase
        since = t
      }
    }
    const span = { idle: [2.5, 4], charge: [0.8, 1.3], warn: [0.3, 0.6], fire: [1, 2], cool: [1, 2] } as Record<string, number[]>
    for (const [name, sec, t] of seen) {
      // Overtime may shorten the pause and nothing else.
      if (name === 'idle' && t > 5400) assert.ok(sec > 1)
      else assert.ok(sec >= span[name][0] && sec <= span[name][1], name + ' lasts ' + sec)
    }
  }
  // The first burning tick uses the same line as the last warning tick.
  const start = beat.idle + beat.charge + beat.warn,
    a = beam(shotAt(start - 1, 1, 90).angle, field(s)),
    b = beam(shotAt(start, 1, 90).angle, field(s))
  assert.ok(shotAt(start, 1, 90).live && Math.abs(a.angle - b.angle) < 1e-9)
})
test('The beam burns everybody it visibly touches, nobody else, and needs about half a second', () => {
  const s = scene(SOLAR),
    [p, q] = s.players
  run(s, beat.idle + beat.charge + beat.warn - 1, () => undefined)
  const path = beam(shotOf(s).angle, field(s))
  let ticks = 0
  while (p.hp && ticks < 200) {
    const now = beam(shotOf(s).angle, field(s))
    // One stands in the light. The other stands just outside its edge.
    Object.assign(p, { x: now.x + now.dx, y: 645, dx: 0, dy: 0 })
    Object.assign(q, { x: now.x + now.dx + 62, y: 645, dx: 0, dy: 0 })
    run(s, 1)
    if (p.hp < balance.hp) ticks++
  }
  assert.ok(ticks >= 18 && ticks <= 36, ticks + ' ticks')
  assert.equal(q.hp, balance.hp)
  assert.ok(contact(path, { ...p, x: path.x + path.dx + gun.r, y: 645 } as typeof p), 'the edge of the beam counts')
})
test('Bots of every level play all ten maps to the end without errors', () => {
  for (let map = 0; map < stages.length; map++) {
    const s = match(30 + map, { ...presets.competitive, map, rounds: 3, seconds: 45 })
    for (let i = 0; i < 4; i++) recruit(s, i + 1, i + 1)
    begin(s)
    let t = 0
    while (s.round === 1 && s.phase !== 'result' && t++ < 6000) {
      const keys = new Map()
      control(s, keys)
      step(s, keys)
      for (const p of s.players) assert.ok(Number.isFinite(p.x + p.y))
    }
    assert.ok(t < 6000, stages[map].name + ' never ends')
    assert.ok(s.players.some((p) => p.damage > 0), stages[map].name + ' had no fight')
  }
})
test('A stronger bot beats a weaker one, and the dummy never attacks', () => {
  let strong = 0
  for (let k = 0; k < 10; k++) {
    const s = match(70 + k, { ...presets.competitive, map: [0, 6, 8][k % 3] })
    recruit(s, 1, k % 2 ? 4 : 1)
    recruit(s, 2, k % 2 ? 1 : 4)
    begin(s)
    for (let t = 0; t < 7000 && s.phase !== 'result'; t++) {
      const keys = new Map()
      control(s, keys)
      step(s, keys)
    }
    if (s.winner === (k % 2 ? 1 : 2)) strong++
  }
  assert.ok(strong >= 8, strong + ' of 10')
  const s = match(5, { ...presets.competitive, map: 0 })
  recruit(s, 1, DUMMY)
  recruit(s, 2, DUMMY)
  begin(s)
  for (let t = 0; t < 600; t++) {
    const keys = new Map()
    control(s, keys)
    for (const v of keys.values()) assert.equal(v.bits & FIRE, 0)
    step(s, keys)
  }
  assert.equal(levels.length, DUMMY)
})
test('A moved crate survives the trip to the browser, and sleeping towers cost nothing', () => {
  const s = scene(BASTION)
  assert.equal(pack(s, {}).bodies.length, 0)
  const top = tower(s, 480)[0],
    base = tower(s, 800).at(-1)!
  shove(s, top.i, top.x - 25, top.y - 8, 6, -1, 1)
  smash(s, field(s)[base.i], base.i)
  run(s, 9)
  const there = unpack(JSON.parse(JSON.stringify(pack(s, {}))))
  assert.equal(there.bodies.length, s.bodies.length)
  for (const b of s.bodies) {
    const o = there.bodies.find((v) => v.i === b.i)!
    assert.ok(Math.abs(o.x - b.x) < 0.01 && Math.abs(o.y - b.y) < 0.01 && Math.abs(o.a - b.a) < 0.001)
  }
})
test('The browser predicts the ground under its own fighter: swinging slabs, ice and crates', () => {
  for (const map of [BASTION, ABYSS, GLACIER]) {
    const s = scene(map),
      me = { ...s.players[0] },
      world = rehearse(s, me)
    for (let t = 0; t < 90; t++) {
      const cmd = { bits: (t < 40 ? R : L) | (t % 45 > 30 ? JUMP : 0) | (t === 60 ? DASH : 0), angle: 0 }
      predict(me, cmd, world, s.t)
      run(s, 1, (id) => (id === 1 ? cmd : undefined))
      assert.ok(Math.hypot(me.x - s.players[0].x, me.y - s.players[0].y) < 1, stages[map].name + ' drifts at ' + t)
    }
  }
})
test('Every stage has a theme, its own edge colour stands out, and fighter colours keep apart for colour-blind players', () => {
  assert.equal(themes.length, stages.length)
  const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255),
    lin = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4),
    light = (h: string) => rgb(h).map(lin).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0),
    ratio = (a: string, b: string) => (Math.max(light(a), light(b)) + 0.05) / (Math.min(light(a), light(b)) + 0.05)
  for (const v of themes) assert.ok(ratio(v.edge, v.deep) > 2.4, v.edge + ' on ' + v.deep + ' ' + ratio(v.edge, v.deep).toFixed(2))
  for (const c of colors) assert.ok(ratio(c, '#0b1024') > 7)
})
