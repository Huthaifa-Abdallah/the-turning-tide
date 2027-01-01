import { balance, TONIC } from '../src/arena/balance.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import {
  match,
  fighter,
  field,
  equip,
  place,
  presets,
  FIRE,
  RELOAD,
  JUMP,
  L,
  R,
  TAKE,
  DASH,
  DROP,
  FALLBACK,
  type Match,
} from '../src/arena/model.ts'
import { begin, DRAWS, step } from '../src/arena/sim.ts'
import { arsenal, bursts, weapons } from '../src/arena/weapons.ts'
import { move } from '../src/arena/move.ts'
import { pickups, projectiles, weaponStep, type Hit } from '../src/arena/combat.ts'
import { encounters } from '../src/arena/encounters.ts'
import { stages } from '../src/arena/maps.ts'
import { pack, unpack } from '../src/arena/wire.ts'

// A floor, and a wall behind the target so that a grenade stays near it.
const ground = [
  { x: 0, y: 650, w: 1280, h: 70, kind: 'wall' as const, dx: 0, dy: 0 },
  { x: 150, y: 400, w: 30, h: 250, kind: 'wall' as const, dx: 0, dy: 0 },
]
test('Ideal point-blank time to defeat a stationary target stays above one second', (t) => {
  for (const [i, w] of weapons.slice(0, arsenal).entries()) {
    const s = game()
    const [a, b] = s.players
    equip(a, i)
    b.x = a.x + 36
    let ticks = 0
    while (b.hp > 0 && ticks < 360) {
      const hits: Hit[] = []
      s.t++
      weaponStep(s, a, FIRE, ground, hits)
      projectiles(s, ground, ground, hits)
      for (const hit of hits) if (hit.target === b) b.hp -= hit.amount
      ticks++
    }
    assert.ok(ticks > 60 && ticks < 360, w.name)
    t.diagnostic(w.name + ' · ' + ((ticks - 1) / 60).toFixed(2) + ' s')
  }
})
function game(n = 2, map = 0) {
  const s = match(5)
  s.rules.map = map
  for (let i = 0; i < n; i++) s.players.push(fighter(i + 1, i, 'Echo', 0))
  begin(s)
  return s
}
function advance(s: Match, n: number) {
  for (let i = 0; i < n; i++) step(s, new Map())
}
for (const n of [2, 3, 4, 5])
  test('Arena starts and scores with ' + n + ' players', () => {
    const s = game(n)
    assert.equal(new Set(s.players.map((p) => p.id)).size, n)
    advance(s, 180)
    assert.equal(s.phase, 'live')
    for (const p of s.players.slice(1)) p.y = 790
    step(s, new Map())
    assert.equal(s.winner, 1)
    assert.equal(s.players[0].wins, 1)
    assert.deepEqual(
      unpack(pack(s, {})).players.map((p) => p.hp),
      s.players.map((p) => p.hp),
    )
    advance(s, 210)
    assert.equal(s.round, 2)
  })
test('Simultaneous elimination scores no point, overtime forces an end', () => {
  const s = game()
  advance(s, 180)
  s.players.forEach((p) => {
    p.hp = weapons[0].damage
    p.y = 200
    p.x = p.id === 1 ? 500 : 540
  })
  step(
    s,
    new Map([
      [1, { bits: FIRE, angle: 0 }],
      [2, { bits: FIRE, angle: Math.PI }],
    ]),
  )
  assert.equal(s.phase, 'result')
  assert.equal(s.winner, 0)
  assert.ok(s.players.every((p) => p.kills === 1 && !p.wins))
  advance(s, 390)
  s.t = 5400
  for (let i = 0; i < 1160 && String(s.phase) === 'live'; i++) advance(s, 1)
  assert.equal(s.phase, 'result')
})
for (const n of [2, 3, 4])
  test('Only ' + n + ' tied leaders play extra rounds', () => {
    const s = game(5)
    s.round = 5
    s.phase = 'result'
    s.frames = 1
    s.players.slice(0, n).forEach((p) => (p.wins = 1))
    advance(s, 271)
    assert.equal(s.phase, 'live')
    assert.deepEqual(s.players.filter((p) => p.hp).map((p) => p.id), [1, 2, 3, 4].slice(0, n))
    s.players.slice(1).forEach((p) => (p.hp = 0))
    advance(s, 211)
    assert.equal(s.phase, 'final')
    assert.equal(s.winner, 1)
    // The title is not another round victory.
    assert.deepEqual([s.players[0].wins, s.players[0].crown], [1, 1])
  })
test('A deciding round is played again after a draw, and the match never ends without a champion', () => {
  const s = game()
  s.round = 8
  s.phase = 'result'
  s.frames = 1
  s.leaders = [1, 2]
  s.draws = DRAWS - 1
  const again = structuredClone(s)
  advance(again, 1)
  assert.equal(again.phase, 'countdown')
  s.draws = DRAWS
  const b = structuredClone(s)
  b.players[1].damage = 10
  advance(s, 1)
  advance(b, 1)
  assert.deepEqual([s.phase, s.winner, b.winner], ['final', 1, 2])
})
test('Double jump, air dash, cooldown and ledge drop', () => {
  const s = game(),
    p = s.players[0],
    b = field(s)
  const go = (bits: number) => move(p, { bits, angle: 0 }, b, b)
  go(JUMP)
  go(0)
  go(JUMP)
  assert.ok(!p.air && p.dy < -11)
  go(0)
  const dy = p.dy
  go(JUMP)
  assert.ok(p.dy > dy)
  go(DASH)
  assert.equal(p.rest, 60)
  go(0)
  go(DASH)
  assert.equal(p.rest, 58)
  place(p, 2, s, b)
  go(DROP)
  assert.ok(p.y > 336)
})
test('Pistol reload, cooldown and magazine', () => {
  const s = game(),
    p = s.players[0]
  const go = (bits: number) => weaponStep(s, p, bits, [], [])
  go(FIRE)
  for (let i = 0; i < 13; i++) go(FIRE)
  assert.equal(p.ammo, 13)
  go(FIRE)
  assert.equal(p.ammo, 12)
  for (let i = 0; i < 17; i++) go(0)
  go(RELOAD)
  assert.equal(p.reload, 36)
  for (let i = 0; i < 36; i++) go(0)
  assert.equal(p.ammo, 14)
})
test('Manual discard or exhausted reserves brings back pistol, swinging cannot cancel recovery', () => {
  const s = game()
  advance(s, 180)
  const a = s.players[0]
  equip(a, 4)
  step(s, new Map([[1, { bits: FALLBACK, angle: 0 }]]))
  assert.equal(a.gun, 0)
  assert.ok(a.cd > 0)
  equip(a, 3)
  a.ammo = a.reserve = a.cd = 0
  advance(s, 1)
  assert.equal(a.gun, 0)
  assert.equal(a.ammo, 14)
})
test('A complete match rotates through maps and awards the most rounds', () => {
  const s = game(3)
  s.rules.map = -1
  s.rules.rounds = 3
  for (let round = 1; round <= 3; round++) {
    assert.equal(s.map, round - 1)
    advance(s, 180)
    for (const p of s.players) if (p.id !== (round === 2 ? 2 : 1)) p.y = 790
    advance(s, 211)
  }
  assert.equal(s.phase, 'final')
  assert.equal(s.winner, 1)
  assert.deepEqual(
    s.players.map((p) => p.wins),
    [2, 1, 0],
  )
})
test('Lift support follows vertical movement and a melee swing cannot pierce cover', () => {
  const s = game(2, 1),
    a = s.players[0],
    b = field(s)
  const ground = b.findIndex((v) => v.kind === 'lift')
  Object.assign(a, { ground, x: b[ground].x + 50, y: b[ground].y })
  for (let i = 1; i <= 120; i++) {
    move(a, { bits: 0, angle: 0 }, field(s, i), field(s, i - 1))
    assert.equal(a.y, field(s, i)[ground].y)
  }
  const foe = s.players[1]
  foe.x = a.x + 64
  foe.y = a.y
  const hits: Hit[] = []
  equip(a, 4)
  for (let i = 0; i < 52; i++) weaponStep(s, a, FIRE, [{ ...b[0], x: a.x + 20, y: a.y - 50, w: 8 }], hits)
  assert.equal(hits.length, 0)
})
for (const [i, w] of weapons.slice(0, arsenal).entries())
  test(w.name + ' deals one attack with the listed damage', () => {
    const s = game(),
      [a, b] = s.players
    equip(a, i)
    b.x = a.x + 36
    const hits: Hit[] = []
    for (let t = 0; t < 130; t++) {
      s.t++
      weaponStep(s, a, a.shots < w.burst ? FIRE : 0, ground, hits)
      projectiles(s, ground, ground, hits)
    }
    const dealt = hits.filter((h) => h.target === b).reduce((n, h) => n + h.amount, 0)
    // An explosion gives its full damage only in its very middle, and a grenade rolls on before it goes off.
    if (w.mode === 'grenade') assert.ok(dealt > w.damage * 0.5 && dealt <= w.damage, String(dealt))
    else if (w.mode === 'rocket') assert.ok(dealt > w.damage * 0.9 && dealt <= w.damage && w.damage === bursts.rocket.core, String(dealt))
    // A snake that hit stays at the feet and bites again.
    else if (w.mode === 'snake') assert.ok(dealt >= w.damage && dealt % w.damage === 0)
    else assert.equal(dealt, w.damage * w.pellets * w.burst)
    assert.ok(w.damage * w.pellets * w.burst < balance.hp)
  })
test('Moving brass and thin cover stop a sniper round even inside the muzzle', () => {
  for (const vx of [0, -4]) {
    const s = game(),
      [a, b] = s.players
    b.x = a.x + 42
    const old = { x: a.x + 10, y: 600, w: 1, h: 55, kind: 'lift' as const, dx: 0, dy: 0 }
    s.bullets = [{ id: 3, owner: 1, x: a.x, y: 628, vx: 36, vy: 0, left: 1520, gun: 3 }]
    const hits: Hit[] = []
    projectiles(s, [{ ...old, x: old.x + vx }], [old], hits)
    assert.equal(hits.length + s.bullets.length, 0)
  }
})
test('A contested tonic has one owner, caps health and is gone', () => {
  const s = game()
  s.items = [{ id: 99, x: 640, y: 650, gun: TONIC, vx: 0, vy: 0, on: 0, born: 0, until: 900, goal: 650 }]
  for (const p of s.players) Object.assign(p, { x: 640, y: 650, hp: 139 })
  pickups(
    s,
    new Map([
      [1, TAKE],
      [2, TAKE],
    ]),
  )
  assert.deepEqual(
    s.players.map((p) => p.hp).sort((a, b) => a - b),
    [139, 150],
  )
  assert.equal(s.items.length, 0)
})
test('Portals warn first, lock targets, cap population and stop at overtime', () => {
  const s = game(5)
  s.rules = { ...presets.party }
  s.players[0].x = 314
  const b = field(s)
  s.t = s.nextSpawn
  encounters(s, b, [])
  assert.ok(s.monsters[0].warn > 59)
  for (let i = 0; i < 67; i++) encounters(s, b, [])
  const m = s.monsters[0],
    target = m.target
  assert.ok(target && m.lock > 0)
  encounters(s, b, [])
  assert.equal(m.target, target)
  for (let i = 0; i < 15; i++) {
    s.nextSpawn = 0
    encounters(s, b, [])
    assert.ok(s.monsters.length <= 2)
  }
  s.monsters = []
  s.t = 5400
  s.nextSpawn = 0
  encounters(s, b, [])
  assert.equal(s.monsters.length, 0)
})
// Replay actual controls from every spawn, searching over grounded landings.
// Every edge includes airtime, solid collision, double jumps, dash and lift phase.
for (const [map, stage] of stages.entries())
  test(stage.name + ' has routes to every pickup from all five starts', () => {
    const s = game(5, map),
      cache = Array.from({ length: 300 }, (_, t) => field(s, t))
    for (const start of s.players) {
      assert.ok(start.ground >= 0)
      assert.ok(stage.items.every(([x, y]) => Math.hypot(start.x - x, start.y - y) > 125))
      const tricks = stage.sky ? [0, 1, 2, 3, 4, 5, 6, 7, 8] : [0, 1, 2, 3, 4]
      const queue = [{ p: start, t: 0 }],
        seen = new Set<number>(),
        found = new Set<number>()
      for (let j = 0; j < queue.length && found.size < stage.items.length && j < 175; j++) {
        const from = queue[j]
        for (const dir of [L, R, 0])
          for (const jump of tricks) {
            const p = { ...from.p },
              airborne = new Set<number>()
            for (let t = 1; t <= 115; t++) {
              const time = from.t + t
              // From 5 on the fighter turns round in the air, to fetch something and come back.
              const turn = jump > 4 && t > 12 + jump * 5
              const bits =
                (turn && dir ? L + R - dir : dir) |
                (jump === 0
                  ? DROP
                  : (jump === 1 && t < 22) || (jump >= 2 && (t < 24 || (t > 25 && t < 54)))
                    ? JUMP
                    : 0) |
                ((jump === 3 && t === 31) || (jump === 4 && t === 9) || (jump > 5 && t === 14 + jump * 5) ? DASH : 0)
              move(p, { bits, angle: dir === L ? Math.PI : 0 }, cache[time % 300], cache[(time - 1) % 300])
              if (p.y > 750) break
              stage.sky?.forEach(([x, y]) => {
                const i = stage.items.findIndex(([a, b]) => a === x && b === y)
                if (Math.hypot(p.x - x, p.y - y) < 45) airborne.add(i)
              })
              if (p.ground < 0) continue
              // A pickup in the air only counts when the fighter also lands again.
              for (const i of airborne) found.add(i)
              stage.items.forEach(([x, y], i) => {
                if (Math.abs(p.x - x) < 38 && Math.abs(p.y - y) < 3) found.add(i)
              })
              const k = p.ground * 100 + Math.floor(p.x / 56)
              if (!seen.has(k)) {
                seen.add(k)
                queue.push({ p: { ...p }, t: time })
              }
            }
          }
      }
      assert.equal(found.size, stage.items.length, 'spawn ' + start.slot + ' reached ' + [...found])
    }
  })
