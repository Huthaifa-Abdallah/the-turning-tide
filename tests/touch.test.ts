// Thumbs: what the stick means, where the arena aims for a thumb, and what it picks up by itself.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { aim, fingers, other, release, spent, touch } from '../src/input.ts'
import { steer } from '../src/ui/touch.ts'
import { correct, lead, MAGNET, nearest, read, within } from '../src/arena/aim.ts'
import { BOX, FROST, HOOK, PHANTOM, SHIELD, TONIC } from '../src/arena/balance.ts'
import { ABILITY, DROP, fighter, FIRE, JUMP, L, match, presets, R, TAKE, type Match } from '../src/arena/model.ts'
import { stages } from '../src/arena/maps.ts'
import { begin, step } from '../src/arena/sim.ts'
import { LAUNCHER, RPG } from '../src/arena/weapons.ts'

// The open floor of Brassworks. Fighters stand 200 apart.
function scene(kits = [SHIELD, SHIELD]) {
  const s = match(11, { ...presets.competitive, map: 0, boxes: false, healing: false, pool: 'pistols' })
  s.players = kits.map((kit, i) => Object.assign(fighter(i + 1, i, 'P' + (i + 1), i), { kit }))
  begin(s)
  s.phase = 'live'
  s.broken = stages[0].blocks.flatMap((b, i) => (i ? [i] : []))
  s.players.forEach((p, i) => Object.assign(p, { x: 400 + i * 200, y: 650, ground: 0, angle: 0 }))
  s.items = []
  return s
}
const item = (s: Match, gun: number) => s.items.push({ id: 900 + s.items.length, gun, x: s.players[0].x + 10, y: 650, on: 0, until: 9e9 } as Match['items'][number])
const near = (a: number, b: number, d = 0.02) => assert.ok(Math.abs(a - b) < d, a + ' is not close to ' + b)

test('the stick walks after a small push, and jumps or drops only after a clear one', () => {
  const kit = { up: JUMP, down: DROP }
  assert.equal(steer(kit, 0.2, 0.1), 0)
  assert.equal(steer(kit, 0.4, 0), R)
  assert.equal(steer(kit, -0.4, 0), L)
  // Walking with a slanted thumb neither jumps nor falls through the floor.
  assert.equal(steer(kit, 0.9, -0.4), R)
  assert.equal(steer(kit, 0.9, 0.44), R)
  assert.equal(steer(kit, 0, -1), JUMP)
  assert.equal(steer(kit, 0.7, -0.7), R | JUMP)
  assert.equal(steer(kit, 0, 1), DROP)
  // Modes that do not ask for it have no jump on the stick.
  assert.equal(steer({}, 0, -1), 0)
})
test('a press shorter than one step still counts, once', () => {
  release()
  touch.tap |= FIRE
  assert.equal(fingers(), FIRE)
  assert.equal(fingers(1), 0)
  other.mask |= JUMP
  spent()
  assert.equal(fingers(), 0)
  assert.equal(fingers(1), JUMP)
  release()
  assert.equal(fingers(1), 0)
})
test('without a pull the aim goes to the nearest opponent in sight', () => {
  const s = scene([SHIELD, SHIELD, SHIELD]),
    [p, a, b] = s.players
  assert.equal(nearest(s, p)!.id, a.id)
  a.x = 900
  assert.equal(nearest(s, p)!.id, b.id)
  b.hp = 0
  const t = read(s, p, 0, 1)
  near(t.angle, 0)
  assert.equal(t.spot!.id, a.id)
  a.x = 100
  near(Math.abs(read(s, p, 0, 1).angle), Math.PI)
})
test('a hidden fighter is never pointed at, only the double', () => {
  const s = scene([SHIELD, PHANTOM]),
    [p, foe] = s.players
  step(s, new Map([[2, { bits: ABILITY, angle: 0 }]]))
  assert.ok(foe.spell > 0)
  foe.x = 900
  const at = nearest(s, p)
  assert.ok(at && Math.abs(at.x - 600) < 20, 'the double is the target')
  s.clones = []
  assert.equal(nearest(s, p), undefined)
})
test('a pull decides the direction, and a small miss is corrected', () => {
  const s = scene(),
    p = s.players[0]
  release()
  aim.on = true
  Object.assign(aim, { x: 1, y: 0.08 })
  let t = read(s, p, 0, 1)
  near(t.angle, 0, 0.001)
  assert.equal(t.spot!.id, 2)
  Object.assign(aim, { x: 0.7, y: -0.7 })
  t = read(s, p, 0, 1)
  near(t.angle, -Math.PI / 4)
  assert.equal(t.spot!.id, p.id)
  assert.equal(correct(s, p, MAGNET + 0.02), undefined)
  // On a picture that is wider than it should be, the shot still goes where the thumb points on the screen.
  Object.assign(aim, { x: 0.5, y: -0.5 })
  near(read(s, p, 0, 1.2).angle, Math.atan2(-1.2, 1))
  release()
})
test('moving opponents are led, and what falls is aimed higher', () => {
  const s = scene(),
    [p, foe] = s.players
  foe.dy = -6
  assert.ok(lead(p, foe) < 0)
  foe.dy = 0
  p.gun = RPG
  near(lead(p, foe), 0)
  p.gun = LAUNCHER
  assert.ok(lead(p, foe) < -0.05)
})
test('an ability goes where its button was pulled, and has a sensible direction when it was only tapped', () => {
  const s = scene([HOOK, SHIELD]),
    p = s.players[0]
  release()
  touch.tap = ABILITY
  aim.cast = [0, -1]
  near(read(s, p, 0, 1).angle, -Math.PI / 2)
  aim.cast = [0, 0]
  const up = read(s, p, 0, 1).angle
  assert.ok(up < -0.7 && up > -1.3, 'the rope goes up and ahead')
  p.kit = FROST
  near(read(s, p, 0, 1).angle, 0, 0.001)
  Object.assign(p, { ground: -1, dy: 8 })
  near(read(s, p, 0, 1).angle, Math.PI / 2)
  release()
})
test('empty hands collect by themselves, and nothing is given up without a press', () => {
  const s = scene(),
    p = s.players[0]
  assert.deepEqual(within(s, p), { take: false, ask: false })
  item(s, RPG)
  assert.deepEqual(within(s, p), { take: true, ask: false })
  assert.ok(read(s, p, 0, 1).bits & TAKE)
  Object.assign(p, { gun: 2, ammo: 3 })
  assert.deepEqual(within(s, p), { take: false, ask: true })
  Object.assign(p, { ammo: 0, reserve: 0 })
  assert.equal(within(s, p).take, true)
  // A box can explode, so it always waits for the button.
  s.items = []
  p.gun = 0
  item(s, BOX)
  assert.deepEqual(within(s, p), { take: false, ask: true })
  s.items = []
  item(s, TONIC)
  assert.deepEqual(within(s, p), { take: false, ask: false })
  p.hp = 140
  assert.deepEqual(within(s, p), { take: false, ask: true })
  p.hp = 90
  assert.equal(within(s, p).take, true)
})
