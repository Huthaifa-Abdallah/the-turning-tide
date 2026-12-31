import test from 'node:test'
import assert from 'node:assert/strict'
import {
  match,
  fighter,
  field,
  equip,
  presets,
  FIRE,
  RELOAD,
  TAKE,
  FALLBACK,
  DASH,
  JUMP,
  type Monster,
} from '../src/arena/model.ts'
import { begin, step, reset } from '../src/arena/sim.ts'
import { move } from '../src/arena/move.ts'
import { weapons } from '../src/arena/weapons.ts'
import { balance, TONIC, GUARD, FEATHER, SPARK } from '../src/arena/balance.ts'
import { expire, hurt, pickups, projectiles, weaponStep, type Hit } from '../src/arena/combat.ts'
import { blade, contact } from '../src/arena/strike.ts'
import { encounters, warnings } from '../src/arena/encounters.ts'
import { stages, type Block } from '../src/arena/maps.ts'
import { safe } from '../src/arena/drops.ts'
import { timeline } from '../src/arena/moments.ts'
import { pack, unpack } from '../src/arena/wire.ts'

function scene(map = 0, n = 2, seed = 51) {
  const s = match(seed, { ...presets.party, map, abilities: false })
  s.players = Array.from({ length: n }, (_, j) => fighter(j + 1, j, 'Echo', 0))
  begin(s)
  s.phase = 'live'
  return s
}
const wall: Block = { x: 140, y: 150, w: 1, h: 150, dx: 0, dy: 0, kind: 'wall' }
for (const [gun, w] of weapons.entries())
  test(w.name + ' actual trigger, cadence, rays and reload gap', () => {
    const s = scene(),
      p = s.players[0],
      shots: number[] = [],
      hits: Hit[] = []
    equip(p, gun)
    for (let t = 0; t < 500; t++) {
      s.t = t
      const prev = p.shots
      weaponStep(s, p, FIRE, [], hits)
      if (p.shots === prev) continue
      shots.push(t)
      if (w.speed) {
        assert.equal(s.bullets.length, w.pellets)
        if (w.pellets > 1) {
          assert.ok(s.bullets[0].vy < 0)
          assert.equal(s.bullets[0].vy, -s.bullets.at(-1)!.vy)
        }
        if (shots.length === w.capacity) {
          assert.equal(p.ammo, 0)
          assert.equal(p.reload, w.reload)
        }
        s.bullets = []
      }
      if (shots.length >= Math.max(3, w.capacity + 1)) break
    }
    assert.equal(shots[0], w.wind)
    assert.equal(shots[w.burst] - shots[0], w.interval)
    if (w.burst === 3) assert.deepEqual(shots.slice(0, 3), [0, 4, 8])
    if (w.speed) assert.equal(shots[w.capacity] - shots[w.capacity - 1], Math.max(w.interval, w.reload + w.wind))
    assert.ok(w.damage * w.burst * w.pellets < balance.hp)
  })
test('tap buffer survives recovery, menu cancellation clears it, reload overlaps recoil', () => {
  const s = scene(),
    p = s.players[0]
  p.cd = 6
  const tick = (bits: number) => step(s, new Map([[1, { bits, angle: 0 }]]))
  tick(FIRE)
  tick(512)
  for (let i = 0; i < 5; i++) tick(0)
  assert.equal(p.shots, 0)
  p.cd = 4
  tick(FIRE)
  tick(0)
  tick(0)
  tick(0)
  assert.equal(p.shots, 1)
  tick(RELOAD)
  assert.equal(p.reload, weapons[0].reload)
  assert.ok(p.cd > 0)
})
test('stowed pistol, cooldown and same-tick expiry/claim, no free refill or stacked timer', () => {
  const s = scene(),
    p = s.players[0]
  p.ammo = 0
  p.reload = 19
  p.cd = 45
  equip(p, 1)
  equip(p, 6, 3)
  const end = p.until
  expire(p, end - 1)
  assert.equal(p.gun, 6)
  s.t = end - 1
  s.items = [{ x: p.x, y: p.y, gun: 3, wait: 0 }]
  step(s, new Map([[1, { bits: TAKE | FIRE, angle: 0 }]]))
  assert.equal(p.gun, 3)
  assert.equal(p.until, end + balance.power)
  assert.equal(p.cd, 44)
  assert.equal(p.shots, 0)
  step(s, new Map([[1, { bits: FALLBACK | DASH | FIRE, angle: 0 }]]))
  assert.deepEqual([p.gun, p.ammo, p.reload, p.cd], [0, 0, 18, 43])
  for (let i = 0; i < 18; i++) step(s, new Map())
  assert.equal(p.ammo, weapons[0].capacity)
})
test('commitment at expiry preserves only the final projectile and cancels uncommitted swings', () => {
  for (const gun of [3, 6, 7]) {
    const s = scene(),
      p = s.players[0]
    equip(p, gun)
    p.wind = 5
    expire(p, p.until)
    assert.equal(p.gun, 0)
  }
  const s = scene(),
    p = s.players[0]
  equip(p, 3)
  p.wind = 4
  s.t = p.until - 1
  p.angle = 0
  for (let i = 0; i < 4; i++) {
    expire(p, ++s.t)
    weaponStep(s, p, 0, [], [])
  }
  assert.equal(p.gun, 0)
  assert.equal(s.bullets[0].gun, 3)
  projectiles(s, [{ ...wall, y: 580 }], [{ ...wall, y: 580 }], [])
  assert.equal(s.bullets.length, 0)
  equip(p, 7)
  p.active = 3
  const end = p.until
  expire(p, end - 1)
  expire(p, end)
  assert.equal(p.active, 3)
  for (let i = 0; i < 3; i++) {
    s.t = end + i
    weaponStep(s, p, FIRE, [], [])
  }
  assert.equal(p.gun, 0)
  assert.equal(p.shots, 1)
})
test('sniper follows early aim only and a strike steps into cover without crossing it', () => {
  const p = scene().players[0]
  equip(p, 3)
  p.wind = 5
  move(p, { bits: 0, angle: 1 }, [], [])
  p.wind = 4
  move(p, { bits: 0, angle: -1 }, [], [])
  assert.equal(p.angle, 1)
  equip(p, 6)
  p.x = 120
  p.y = 210
  p.wind = 1
  p.angle = 0
  move(p, { bits: 0, angle: 0 }, [wall], [wall])
  assert.equal(p.x, 126)
})
test('every direction, exact spear end, tip knockback, exposed multi-target once and crate occlusion', () => {
  for (const gun of [4, 6, 7])
    for (let i = 0; i < 8; i++) {
      const s = scene(0, 3),
        [p, a, b] = s.players
      equip(p, gun)
      p.x = 100
      p.y = 240
      p.angle = (i * Math.PI) / 4
      for (const q of [a, b]) {
        q.x = 100 + Math.cos(p.angle) * 80
        q.y = 240 + Math.sin(p.angle) * 80
      }
      const hits: Hit[] = []
      for (let t = 0; t < 26; t++) weaponStep(s, p, t ? 0 : FIRE, [], hits)
      assert.equal(hits.length, 2)
      assert.equal(new Set(hits.map((h) => h.target.id)).size, 2)
    }
  const s = scene(),
    [p, a] = s.players
  equip(p, 7)
  p.angle = 0
  p.x = 100
  p.y = a.y = 240
  const v = blade(p, 5, [])
  a.x = 287
  assert.ok(contact(v, a))
  a.x += 0.01
  assert.ok(!contact(v, a))
  const hits: Hit[] = []
  a.x = 255
  for (let i = 0; i < 16; i++) weaponStep(s, p, FIRE, [], hits)
  assert.equal(hits[0].kick, weapons[7].kick + 3)
  p.cd = 0
  equip(p, 6)
  a.x = 170
  for (let i = 0; i < 21; i++) weaponStep(s, p, FIRE, [{ ...wall, kind: 'crate' }], hits)
  assert.equal(hits.length, 1)
  assert.deepEqual(s.broken, [0])
})
test('bonus replacement, overflow, expiration, one extra jump and limited dash', () => {
  const s = scene(),
    p = s.players[0]
  function claim(gun: number) {
    s.items = [{ x: p.x, y: p.y, gun, wait: 0 }]
    pickups(s, new Map([[1, TAKE]]))
  }
  claim(GUARD)
  const hit = (cause: string, amount: number) => hurt(s, [{ target: p, source: 2, kick: 0, cause, amount }])
  hit('SMG', 33)
  assert.equal(p.hp, 142)
  assert.equal(p.shield, 0)
  claim(TONIC)
  assert.equal(p.hp, 150)
  claim(GUARD)
  claim(FEATHER)
  assert.equal(p.shield, 0)
  p.grace = 0
  p.air = false
  p.ground = -1
  move(p, { bits: JUMP, angle: 0 }, [], [])
  assert.ok(p.dy < 0 && !p.bonus)
  p.dy = 0
  move(p, { bits: 0, angle: 0 }, [], [])
  move(p, { bits: JUMP, angle: 0 }, [], [])
  assert.ok(p.dy > 0)
  claim(SPARK)
  p.rest = 50
  move(p, { bits: DASH, angle: 0 }, [], [])
  assert.equal(p.dash, 0)
  move(p, { bits: 0, angle: 0 }, [], [])
  p.rest = 45
  move(p, { bits: DASH, angle: 0 }, [], [])
  assert.ok(p.dash && !p.bonus)
  claim(GUARD)
  hit('Tide', 10)
  assert.equal(p.hp, 140)
  expire(p, p.bonusUntil - 1)
  assert.equal(p.shield, 25)
  expire(p, p.bonusUntil)
  assert.equal(p.shield, 0)
  claim(GUARD)
  equip(p, 3)
  p.queued = 5
  hit('Fall', 140)
  assert.deepEqual([p.hp, p.bonus, p.gun, p.queued], [0, 0, 0, 0])
})
test('one press and one winner, seeded reproducibility and legal anchor diversity', () => {
  const s = scene(),
    [a, b] = s.players
  b.x = a.x
  b.y = a.y
  s.items = [1, 2].map((gun) => ({ gun, x: a.x, y: a.y, wait: 0 }))
  pickups(s, new Map([[a.id, TAKE]]))
  assert.equal(a.gun, 1)
  assert.equal(s.items[1].gun, 2)
  const winners = []
  for (let t = 0; t < 2; t++) {
    s.t = t
    equip(a, 0)
    equip(b, 0)
    s.items = [{ gun: 7, x: a.x, y: a.y, wait: 0 }]
    pickups(
      s,
      new Map([
        [1, TAKE],
        [2, TAKE],
      ]),
    )
    winners.push(a.gun ? 1 : 2)
  }
  assert.notEqual(winners[0], winners[1])
  for (let map = 0; map < 6; map++) {
    const seen = new Set()
    for (let seed = 0; seed < 60; seed++) {
      const x = scene(map, 5, seed * 7751)
      assert.deepEqual(x.items, scene(map, 5, seed * 7751).items)
      assert.equal(x.items.length, 4)
      for (const item of x.items)
        if (item.gun) {
          assert.ok(safe(x, item.x, item.y, item))
          seen.add(item.x + ',' + item.y)
        }
    }
    assert.ok(seen.size >= 5, stages[map].name + ' ' + seen.size)
  }
})
for (let kind = 0; kind < 3; kind++)
  test('creature ' + kind + ' exact warning, evade, collision and recovery', () => {
    for (const dodge of [false, true]) {
      const s = scene(),
        p = s.players[0]
      p.x = 190
      p.y = 240
      const m: Monster = {
        id: -1,
        kind,
        x: 100,
        y: 240,
        vx: 0,
        vy: 0,
        hp: 40,
        hurt: 0,
        target: 1,
        lock: 100,
        warn: 0,
        wind: 0,
        attack: 0,
        cd: 0,
        life: 500,
        angle: 0,
        reach: 0,
        strike: 0,
        start: 0,
      }
      s.monsters = [m]
      const hits: Hit[] = []
      for (let t = 0; t < 100; t++) {
        s.t = t
        if (t === 1 && dodge) p.y -= 72
        encounters(s, [], hits)
        if (t < warnings[kind]) {
          assert.equal(hits.length, 0)
          assert.equal(m.angle, 0)
          assert.equal(m.wind, warnings[kind] - t)
        }
      }
      assert.equal(hits.length, dodge ? 0 : 1)
      assert.ok(m.cd > 0)
      assert.ok(m.strike > 0)
    }
  })
for (let map = 0; map < 6; map++)
  test(stages[map].name + ' event, replicated geometry, safety, cleanup', () => {
    const s = scene(map)
    s.items = []
    s.nextMoment = 2
    s.t = 2
    timeline(s)
    assert.ok(s.moment)
    const n = stages[map].blocks.length
    assert.ok(
      field(s)
        .slice(n)
        .every((b) => !b.w),
    )
    s.t += balance.eventWarning
    timeline(s)
    const blocks = field(s)
    if (map === 4) assert.ok(s.items.length === 1)
    else assert.ok(blocks.slice(n).some((b) => b.w))
    assert.deepEqual(field(unpack(pack(s, {}))), blocks)
    if ([0, 2, 3].includes(map)) {
      const p = s.players[0],
        a = blocks[n]
      p.x = a.x + a.w / 2
      p.y = a.y
      p.ground = n
      step(s, new Map())
      assert.equal(p.y, field(s)[n].y)
    } else if (map !== 4) {
      const b = blocks.slice(n).find((v) => v.w)!,
        p = s.players[0]
      p.x = b.x - 15
      p.y = b.y + 50
      p.ground = -1
      move(p, { bits: DASH, angle: 0 }, blocks, blocks)
      assert.equal(p.x, b.x - 14)
      const t = scene(map)
      t.moment = { ...s.moment! }
      t.t = 2 + balance.eventWarning
      t.players[0].x = b.x + 5
      t.players[0].y = b.y + 45
      timeline(t)
      assert.equal(t.moment, null)
    }
    s.t = 2 + balance.eventLife + balance.eventWarning
    timeline(s)
    assert.equal(s.moment, null)
    assert.equal(field(s).length, n)
    assert.equal(s.items.length, 0)
    s.nextMoment = 0
    s.t = s.rules.seconds * 60
    timeline(s)
    assert.equal(s.moment, null)
    reset(s)
    assert.equal(s.moment, null)
  })

test('compact snapshots independently restore default, active, and expired weapon states', () => {
  const s = scene(1, 5)
  const p = s.players[0]
  const snapshot = () => unpack(JSON.parse(JSON.stringify(pack(s, {}))))
  const base = snapshot()
  assert.deepEqual(base.players[0], p)
  base.players[0].struck.push(12)
  assert.deepEqual(base.players[1].struck, [])
  equip(p, 7, 125)
  Object.assign(p, { bonus: GUARD, bonusUntil: 481, shield: 25, struck: [-3, 2], active: 4 })
  assert.deepEqual(snapshot().players[0], p)
  p.active = 0
  expire(p, p.until)
  assert.deepEqual(snapshot().players[0], p)
  assert.equal(snapshot().players[0].until, 0)
})
