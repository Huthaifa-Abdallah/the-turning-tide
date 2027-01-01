import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  ABILITY,
  DASH,
  FALLBACK,
  FIRE,
  JUMP,
  L,
  R,
  equip,
  field,
  fighter,
  match,
  presets,
  rules,
  type Match,
} from '../src/arena/model.ts'
import { begin, step } from '../src/arena/sim.ts'
import { predict, rehearse } from '../src/arena/predict.ts'
import { move } from '../src/arena/move.ts'
import { pack, unpack } from '../src/arena/wire.ts'
import { abilities, BUBBLE, EMBER, FROST, HOLE, HOOK, OVER, reach, SHIELD, SLAM } from '../src/arena/power.ts'
import { spell } from '../src/arena/balance.ts'
import { arsenal, weapons } from '../src/arena/weapons.ts'
import type { Block } from '../src/arena/maps.ts'

// An empty floor: no creatures, traps, drops or events, two fighters who can see each other.
function scene(kits = [OVER, SHIELD], abilitiesOn = true) {
  const s = match(7, {
    ...presets.party,
    map: 0,
    abilities: abilitiesOn,
    monsters: false,
    hazards: false,
    healing: false,
    bonuses: false,
    moments: false,
    pool: 'pistols',
  })
  s.players = kits.map((kit, i) => Object.assign(fighter(i + 1, i, 'P' + (i + 1), i), { kit }))
  begin(s)
  s.phase = 'live'
  s.items = []
  s.players.forEach((p, i) => Object.assign(p, { x: 850 + i * 100, y: 650, ground: 0 }))
  return s
}
const run = (s: Match, ticks: number, bits: Record<number, number | ((t: number) => number)>, angle: Record<number, number> = {}) => {
  for (let t = 0; t < ticks; t++)
    step(s, new Map(s.players.map((p) => {
      const b = bits[p.id] ?? 0
      return [p.id, { bits: typeof b === 'function' ? b(t) : b, angle: angle[p.id] ?? 0 }]
    })))
}
const tap = (bit: number) => (t: number) => (t === 0 ? bit : 0)

test('The last fighter still falls after the round is decided', () => {
  const s = scene()
  s.players[1].hp = 1
  equip(s.players[0], 4)
  s.players[0].until = 1e6
  run(s, 30, { 1: FIRE })
  assert.equal(s.phase, 'result')
  const left = s.players[1].dead
  assert.ok(left < 32)
  run(s, left, {})
  assert.equal(s.players[1].dead, 0)
})
test('A shotgun aimed at the floor stretches a jump but never lifts a standing fighter', () => {
  const height = (bits: (t: number) => number) => {
    const s = scene()
    equip(s.players[0], 2)
    s.players[0].until = 1e6
    s.players[0].cd = 0
    let top = 650
    for (let t = 0; t < 50; t++) {
      step(s, new Map([[1, { bits: bits(t), angle: Math.PI / 2 }]]))
      top = Math.min(top, s.players[0].y)
    }
    return top
  }
  const plain = height((t) => (t < 30 ? JUMP : 0)),
    boosted = height((t) => (t < 30 ? JUMP : 0) | (t === 20 ? FIRE : 0))
  assert.ok(boosted < plain - 25, plain + ' ' + boosted)
  assert.equal(height((t) => (t === 0 ? FIRE : 0)), 650)
})
test('A fresh swing sends a shot back to the shooter. A late or missing one does not', () => {
  const s = scene()
  const [a, b] = s.players
  equip(b, 6)
  Object.assign(b, { until: 1e6, active: 10, angle: Math.PI, x: 1050 })
  a.x = 850
  s.bullets.push({ id: 900, owner: 1, gun: 0, x: 1000, y: 628, vx: 18, vy: 0, left: 400 })
  run(s, 1, {}, { 2: Math.PI })
  assert.equal(b.hp, 150)
  assert.equal(s.bullets[0].owner, 2)
  assert.ok(s.bullets[0].vx < 0)
  assert.ok(s.events.some((e) => e.type === 'parry' && e.owner === 2))
  run(s, 14, {}, { 2: Math.PI })
  assert.equal(a.hp, 150 - weapons[0].damage)
  // From behind, the same swing does nothing.
  const t = scene()
  Object.assign(t.players[1], { x: 1050 })
  equip(t.players[1], 6)
  Object.assign(t.players[1], { until: 1e6, active: 10, angle: 0 })
  t.bullets.push({ id: 900, owner: 1, gun: 0, x: 1000, y: 628, vx: 18, vy: 0, left: 400 })
  run(t, 4, {}, { 2: 0 })
  assert.equal(t.players[1].hp, 150 - weapons[0].damage)
})
test('A discarded weapon flies, stings and staggers, and only once', () => {
  const s = scene()
  const [a, b] = s.players
  equip(a, 5)
  a.until = 1e6
  run(s, 1, { 1: FALLBACK })
  assert.equal(a.gun, 0)
  assert.equal(s.bullets.filter((v) => v.thrown).length, 1)
  run(s, 12, { 1: FALLBACK })
  assert.equal(b.hp, 135)
  assert.equal(s.bullets.length, 0)
  // A staggered fighter cannot act.
  assert.ok(b.stun > 0)
  const shots = b.shots
  run(s, 2, { 2: FIRE }, { 2: Math.PI })
  assert.equal(b.shots, shots)
})
test('Corners within six pixels are forgiven and seven are not', () => {
  const lid: Block = { x: 200, y: 100, w: 100, h: 20, kind: 'wall', dx: 0, dy: 0 }
  const jump = (overlap: number) => {
    const p = fighter(1, 0, 'a', 0)
    Object.assign(p, { x: 200 - 14 + overlap, y: 170, dy: -12, ground: -1, air: false })
    move(p, { bits: JUMP, angle: 0 }, [lid], [lid])
    return p
  }
  assert.ok(jump(6).dy < -8)
  assert.equal(jump(6).x, 186)
  assert.ok(jump(7).dy >= 0)
})
test('Every ability works once, then waits exactly fifteen seconds. The host can switch them off', () => {
  assert.equal(rules({ ...presets.competitive }).abilities, true)
  assert.equal(rules({ ...presets.party }).abilities, true)
  for (let kit = 0; kit < abilities.length; kit++) {
    const s = scene([kit, OVER]),
      up = kit === HOOK ? -Math.PI / 2 : 0,
      used = () => s.players[0].casts
    run(s, 1, { 1: ABILITY }, { 1: up })
    assert.ok(s.events.some((e) => e.type === 'ability' && e.value === kit && e.owner === 1), abilities[kit].name)
    assert.equal(s.players[0].cool, 900)
    // Pressed again on every other tick: nothing happens before the 900th.
    for (let t = 1; t < 900; t++) {
      Object.assign(s.players[0], { hp: 150, x: 850, y: 650 })
      Object.assign(s.players[1], { hp: 150, x: 200, y: 650 })
      run(s, 1, { 1: t % 2 ? 0 : ABILITY }, { 1: up })
      assert.equal(used(), 1, abilities[kit].name + ' after ' + t)
    }
    Object.assign(s.players[0], { hp: 150, x: 850, y: 650, ground: 0, last: 0 })
    run(s, 1, { 1: ABILITY }, { 1: up })
    assert.equal(used(), 2, abilities[kit].name)
    const off = scene([kit, OVER], false)
    run(off, 3, { 1: tap(ABILITY) })
    assert.equal(off.players[0].cool + off.zones.length + off.events.length, 0)
  }
})
test('Embers burn others, not their owner, and give time to step away', () => {
  const s = scene([EMBER, SHIELD])
  s.players[1].x = 940
  s.players[1].hp = 150
  const hp = () => s.players[1].hp
  run(s, reach.emberArm - 1, { 1: tap(ABILITY) })
  assert.equal(hp(), 150)
  run(s, 60, {})
  assert.ok(hp() < 150)
  assert.equal(s.players[0].hp, 150)
  run(s, 130, {})
  assert.equal(s.zones.length, 0)
})
test('A slam breaks crates and hits grounded fighters only', () => {
  const s = scene([SLAM, OVER])
  Object.assign(s.players[0], { x: 850 })
  Object.assign(s.players[1], { x: 900 })
  const crate = field(s).findIndex((b) => b.kind === 'crate' && Math.abs(b.x + b.w / 2 - 802) < 40)
  run(s, 60, { 1: tap(ABILITY) })
  assert.ok(s.broken.includes(crate))
  assert.equal(s.players[1].hp, 120)
  const high = scene([SLAM, OVER])
  run(high, 60, { 1: tap(ABILITY), 2: (t) => (t > 8 && t < 40 ? JUMP : 0) })
  assert.equal(high.players[1].hp, 150)
})
test('A bubble slows other fighters shots and leaves its owner alone', () => {
  const travel = (owner: number) => {
    const s = scene([BUBBLE, OVER])
    run(s, 1, { 1: ABILITY })
    s.players[1].x = 100
    s.bullets = [{ id: 1, owner, gun: 0, x: 860, y: 600, vx: 18, vy: 0, left: 300 }]
    step(s, new Map())
    return s.bullets[0].x - 860
  }
  assert.ok(travel(2) < 6)
  assert.equal(travel(1), 18)
})
test('A grapple needs something to hold and can be left with a jump', () => {
  const s = scene([HOOK, OVER])
  run(s, 12, { 1: tap(ABILITY) }, { 1: -Math.PI / 2 })
  assert.ok(s.players[0].y < 560)
  const miss = scene([HOOK, OVER])
  Object.assign(miss.players[0], { x: 640, y: 530 })
  run(miss, 1, { 1: ABILITY }, { 1: -0.5 })
  assert.equal(miss.players[0].cast, 0)
  assert.equal(miss.players[0].cool, 0)
})
test('Ice lifts its owner, blocks shots, and melts without moving other platforms', () => {
  const s = scene([FROST, OVER]),
    down = { 1: Math.PI / 2 },
    before = field(s).map((b) => b.kind)
  run(s, 40, { 1: tap(ABILITY) }, down)
  assert.equal(s.players[0].y, 650 - spell.frost.rise)
  assert.deepEqual(field(s).map((b) => b.kind), before)
  s.bullets = [{ id: 1, owner: 2, gun: 0, x: 930, y: 650 - spell.frost.rise + 7, vx: -18, vy: 0, left: 300 }]
  run(s, 3, {})
  assert.equal(s.bullets.length, 0)
  run(s, spell.frost.life - 43, {})
  assert.equal(s.zones.length, 1)
  run(s, 1, {})
  run(s, 30, {})
  assert.equal(s.zones.length, 0)
  assert.equal(s.players[0].y, 650)
})
test('Abilities and thrown weapons survive the trip to other browsers', () => {
  const s = scene([HOLE, OVER])
  equip(s.players[1], 4)
  s.players[1].until = 1e6
  run(s, 3, { 1: ABILITY, 2: tap(FALLBACK) }, { 2: -1 })
  const t = unpack(JSON.parse(JSON.stringify(pack(s, {}))))
  assert.deepEqual(t.zones.map((z) => [z.kind, z.owner, Math.round(z.x), z.until]), s.zones.map((z) => [z.kind, z.owner, Math.round(z.x), z.until]))
  assert.deepEqual(t.players.map((p) => [p.cool, p.cast, p.stun]), s.players.map((p) => [p.cool, p.cast, p.stun]))
  assert.equal(t.bullets.find((b) => b.thrown)?.gun, 4)
})
test('The browser and the server agree on every ability and weapon, tick by tick', () => {
  let compared = 0
  for (let kit = 0; kit < abilities.length; kit++)
    for (let gun = 0; gun < arsenal; gun++) {
      const s = scene([kit, OVER])
      s.players[1].x = 100
      s.players[1].hp = 150
      if (gun) equip(s.players[0], gun)
      s.players[0].until = 1e6
      s.players[0].cd = 0
      const start = structuredClone(s),
        me = start.players[0],
        world = rehearse(start, me)
      let seed = kit * 31 + gun + 1,
        bits = 0
      for (let t = 0; t < 240; t++) {
        seed = (seed * 16807) % 2147483647
        if (t % 7 === 0) bits = [L, R, R | JUMP, L | FIRE, FIRE, R | DASH, ABILITY, JUMP | FIRE, ABILITY | R, FALLBACK][seed % 10]
        const cmd = { bits, angle: ((seed % 628) - 314) / 100 }
        step(s, new Map([[1, cmd]]))
        predict(me, cmd, world, t)
        s.players[0].hp = 150
        const pick = (p: typeof me) => [p.x, p.y, p.dx, p.dy, p.gun, p.ammo, p.cool, p.cast, p.active, p.wind, p.reload, p.cd, p.spell]
        // Being thrown by one's own explosion is decided by the server.
        if (s.events.some((e) => e.type === 'boom')) break
        // So is a crate broken by a shot in flight.
        if (s.broken.length !== world.broken.length) break
        // And so is ice that a shot has broken.
        if (world.zones.some((z) => z.kind === FROST && t < z.until && !s.zones.some((v) => v.kind === FROST))) break
        compared++
        assert.deepEqual(pick(me), pick(s.players[0]), `${abilities[kit].name} with ${weapons[gun].name}, tick ${t}`)
      }
    }
  assert.ok(compared > 7000, 'compared ' + compared)
})
