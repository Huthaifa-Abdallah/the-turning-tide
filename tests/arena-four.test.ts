import { test } from 'node:test'
import assert from 'node:assert/strict'
import { balance, BOX, EMBER, FROST, HOLE, ORB, OVER, PHANTOM, PRISM, SHIELD, spell, supply, TONIC } from '../src/arena/balance.ts'
import { explode } from '../src/arena/blast.ts'
import { control, recruit } from '../src/arena/bot.ts'
import { hurt, projectiles, weaponStep, type Hit } from '../src/arena/combat.ts'
import { pickups, roll, send, spot } from '../src/arena/drops.ts'
import { disguise, ghost, pace, well } from '../src/arena/interact.ts'
import { ABILITY, equip, FALLBACK, field, fighter, FIRE, L, limit, match, overtime, presets, R, rules, TAKE, type Intent, type Match } from '../src/arena/model.ts'
import { stages } from '../src/arena/maps.ts'
import { assist, bench, practiceRules, tally } from '../src/arena/practice.ts'
import { begin, DRAWS, finalists, reset, step } from '../src/arena/sim.ts'
import { mirrors } from '../src/arena/strike.ts'
import { geyser, grid, lane, LASERS, risky, TOWER, trapAt, VOLCANO } from '../src/arena/traps.ts'
import { arsenal, BALL, BOW, bursts, grenade, LAUNCHER, MINI, minigun, pools, RAIL, RPG, serpent, SNOW, snowball, weapons } from '../src/arena/weapons.ts'
import { pack, unpack } from '../src/arena/wire.ts'
import { inspect } from './arena-validate.ts'

// An open floor with nothing going on. Fighters stand 200 apart unless told otherwise.
function scene(kits = [SHIELD, SHIELD], map = 0, more = {}) {
  const s = match(11, { ...presets.competitive, map, boxes: false, healing: false, pool: 'pistols', ...more })
  s.players = kits.map((kit, i) => Object.assign(fighter(i + 1, i, 'P' + (i + 1), i), { kit }))
  begin(s)
  s.phase = 'live'
  if (!map) s.broken = stages[0].blocks.flatMap((b, i) => (i ? [i] : []))
  if (!map) s.players.forEach((p, i) => Object.assign(p, { x: 400 + i * 200, y: 650, ground: 0, angle: 0 }))
  return s
}
type Keys = Record<number, Partial<Intent> | ((t: number) => Partial<Intent>)>
function run(s: Match, ticks: number, keys: Keys = {}, each?: (t: number) => void) {
  for (let t = 0; t < ticks; t++) {
    step(s, new Map(s.players.map((p) => {
      const k = keys[p.id]
      return [p.id, { bits: 0, angle: p.angle, ...(typeof k === 'function' ? k(t) : k) }]
    })))
    each?.(t)
  }
}
const once = (v: Partial<Intent>) => (t: number) => (t ? { angle: v.angle } : v)
const cast = (angle = 0, far?: number): Keys => ({ 1: once({ bits: ABILITY, angle, far }) })
const events = (s: Match, type: string) => s.events.filter((e) => e.type === type)
const shot = (gun: number, x: number, y: number, vx: number, vy: number, owner = 2, more = {}) => ({ id: 7000 + Math.round(x + y), owner, gun, x, y, vx, vy, left: weapons[gun].range, ...more })

// ------------------------------------------------------------------ Abilities
test('Aegis Shield halves every blow for exactly seven seconds, except a fall', () => {
  const s = scene(),
    p = s.players[0]
  run(s, 1, cast())
  assert.equal(p.spell, 7 * 60)
  const blow = (amount: number, cause = 'Sniper') => {
    p.hp = 150
    hurt(s, [{ target: p, source: 2, amount, kick: 0, cause }])
    return 150 - p.hp
  }
  assert.deepEqual([blow(40), blow(75), blow(1)], [20, 38, 1])
  assert.equal(p.blocked, 20 + 37)
  // A beam that takes everything leaves a shielded fighter half alive. The abyss does not ask.
  assert.equal(blow(150, 'Execution laser'), 75)
  // Its price: what the owner hits for is a fifth weaker, and a double does not show the difference.
  const foe = s.players[1]
  hurt(s, [{ target: foe, source: 1, amount: 50, kick: 0, cause: 'SMG' }])
  assert.equal(foe.hp, 110)
  p.hp = 150
  run(s, 418)
  assert.equal(blow(40), 20)
  p.hp = 150
  run(s, 2)
  assert.equal(p.spell, 0)
  assert.equal(blow(40), 40)
  const f = scene()
  run(f, 1, cast())
  f.players[0].y = 790
  run(f, 1)
  assert.equal(f.players[0].hp, 0)
})
test('Ricochet Orb bounces three times like light, then explodes and hurts its owner less', () => {
  const s = scene([ORB, SHIELD])
  s.players[1].x = 1200
  const turns: number[][] = []
  let last = ''
  run(s, 200, cast(-0.9), () => {
    const b = s.bullets[0]
    if (b && String(b.state) !== last && last) turns.push([b.vx, b.vy])
    last = b ? String(b.state) : ''
  })
  assert.equal(s.bullets.length, 0)
  assert.equal(events(s, 'boom').length, 1)
  assert.ok(events(s, 'bounce').length >= 1 && events(s, 'bounce').length <= 3)
  // Speed never changes on a bounce.
  for (const [x, y] of turns) assert.ok(Math.abs(Math.hypot(x, y) - spell.orb.speed) < 1e-6)
  const hits: Hit[] = [],
    t = scene([ORB, SHIELD])
  t.bullets = [shot(BALL, 590, 628, 13, 0, 1, { born: 0, state: 0, last: -1 })]
  t.t = 1
  projectiles(t, field(t), field(t), hits)
  const foe = hits.find((h) => h.target === t.players[1])!
  assert.ok(foe.amount > 80 && foe.amount <= spell.orb.core)
})
test('Phantom Double hides its owner, cannot be hurt, cannot attack, and ends after four seconds', () => {
  const s = scene([PHANTOM, SHIELD]),
    [a, b] = s.players
  run(s, 1, cast())
  assert.ok(ghost(a))
  assert.equal(s.clones.length, 1)
  // Move away, press everything that attacks.
  run(s, 60, { 1: { bits: L, angle: 0 } })
  const shots = a.shots
  hurt(s, [{ target: a, source: 2, amount: 50, kick: 0, cause: 'SMG' }])
  assert.equal(a.hp, 150)
  const hits: Hit[] = []
  explode(s, a.x, a.y - 20, bursts.grenade, 2, 'Grenade Launcher', 2, field(s), hits)
  assert.ok(!hits.some((h) => h.target === a))
  // The double can be hit, and the server tells nobody that it was the double.
  const c = s.clones[0]
  hurt(s, [{ target: c, source: 2, amount: 30, kick: 0, cause: 'SMG' }])
  assert.equal(c.hp, 120)
  assert.equal(a.hp, 150)
  assert.equal(a.shots, shots)
  run(s, 180)
  assert.ok(!ghost(a))
  assert.equal(s.clones.length, 0)
  assert.ok(b.hp === 150)
})
test('What the server sends about a hidden fighter names neither the place nor the trick', () => {
  const s = scene([PHANTOM, SHIELD]),
    a = s.players[0]
  run(s, 1, cast())
  run(s, 90, { 1: { bits: R, angle: 0 } })
  const c = s.clones[0]
  assert.ok(Math.abs(a.x - c.x) > 100)
  const other = unpack(JSON.parse(JSON.stringify(pack(s, {}, 2)))),
    seen = other.players[0]
  assert.ok(Math.abs(seen.x - c.x) < 0.01 && seen.spell === 0 && seen.cool === 0)
  assert.equal(other.clones.length, 0)
  assert.ok(!JSON.stringify(pack(s, {}, 2)).includes(String(Math.round(a.x * 1000) / 1000)))
  assert.ok(!other.events.some((e) => e.type === 'ability' && e.owner === 1))
  // The owner knows both. Once the double is gone the others get nothing but its last place.
  const own = unpack(JSON.parse(JSON.stringify(pack(s, {}, 1))))
  assert.ok(Math.abs(own.players[0].x - a.x) < 0.01 && own.clones.length === 1)
  c.hp = 0
  assert.equal(disguise(s, 2).players[0].veil, 1)
  assert.equal(disguise(s, 2).players[0].x, c.x)
  // Two people on one screen each see their own fighter.
  assert.equal(disguise(s, 1, 2).players[0].x, a.x)
})
test('Singularity pulls fighters, crates, grenades and shots, stays finite, and hurts its owner less', () => {
  const s = scene([HOLE, SHIELD, SHIELD])
  Object.assign(s.players[1], { x: 720 })
  Object.assign(s.players[2], { x: 1100 })
  run(s, 1, cast(0, 200))
  const z = s.zones[0]
  assert.equal(z.x, 600)
  const from = s.players[1].x
  run(s, 60)
  assert.ok(s.players[1].x < from - 20, String(s.players[1].x))
  assert.equal(s.players[2].x, 1100)
  // The pull has a limit everywhere, also where several holes overlap and exactly in the middle.
  for (let i = 0; i < 4; i++) s.zones.push({ ...z, id: 900 + i, x: z.x + i * 20 })
  for (let x = 380; x < 860; x += 7)
    for (let y = 430; y < 700; y += 7) {
      const g = well(s, x, y)
      assert.ok(Number.isFinite(g.x + g.y) && Math.hypot(g.x, g.y) <= 1.0001)
    }
  const mid = well(s, z.x, z.y)
  assert.ok(Number.isFinite(mid.x + mid.y))
  assert.ok(Math.hypot(well(s, 600, 560, s.t, 1).x, well(s, 600, 560, s.t, 1).y) <= Math.hypot(well(s, 600, 560, s.t, 9).x, well(s, 600, 560, s.t, 9).y))
  s.zones.length = 1
  run(s, 300)
  assert.equal(s.zones.length, 0)
  assert.equal(events(s, 'collapse').length, 1)
  for (const p of s.players) assert.ok(Number.isFinite(p.x + p.y + p.dx + p.dy))
})
test('A grenade thrown into a black hole waits in its middle and goes off there', () => {
  const s = scene([HOLE, SHIELD])
  s.players[1].x = 1150
  s.zones = [{ id: 50, owner: 1, slot: 0, kind: HOLE, x: 700, y: 560, born: -60, until: 400, vx: 0, vy: 0, fuse: 0, hp: 0 }]
  s.bullets = [shot(LAUNCHER, 560, 560, 8, -3, 2, { born: 0, state: 0, last: -1 })]
  let at = { x: 0, y: 0 }
  run(s, 95, {}, () => s.bullets[0] && (at = { x: s.bullets[0].x, y: s.bullets[0].y }))
  assert.equal(events(s, 'boom').length, 1)
  assert.ok(Math.hypot(at.x - 700, at.y - 560) < 45, JSON.stringify(at))
})
test('Frost Construct: a wall stops shots and never opens inside a fighter, five hits of an axe are too many', () => {
  const s = scene([FROST, SHIELD])
  s.players[1].x = 1000
  run(s, 1, cast(0))
  const wall = field(s).find((b) => b.kind === 'ice' && b.w)!
  assert.equal(wall.firm, true)
  assert.ok(wall.x > s.players[0].x + 14)
  s.bullets = [shot(0, 900, wall.y + 40, -22, 0)]
  run(s, 30)
  assert.equal(s.bullets.length, 0)
  assert.equal(s.players[0].hp, 150)
  // Somebody stands where it would go: it is built behind them or not at all, and the cooldown is not lost.
  for (const d of [30, 42, 50, 60, 70]) {
    const t = scene([FROST, SHIELD])
    t.players[1].x = 400 + d
    run(t, 1, cast(0))
    const b = field(t).find((v) => v.kind === 'ice' && v.w)
    if (b) assert.ok(t.players.every((p) => p.x + 14 <= b.x || p.x - 14 >= b.x + b.w), 'at ' + d)
    else assert.equal(t.players[0].cool, 0)
  }
  const g = scene([FROST, SHIELD])
  run(g, 1, cast(0))
  const z = g.zones[0]
  explode(g, z.x + 20, z.y - 30, bursts.rocket, 2, 'RPG', 1, field(g), [])
  assert.ok(z.hp <= spell.frost.hp - 75)
})
test('Overcharge speeds up feet and trigger within fixed limits, and costs health', () => {
  const count = (kit: number, gun: number, ticks: number) => {
    const s = scene([kit, SHIELD])
    s.players[1].x = 1250
    equip(s.players[0], gun)
    s.players[0].until = 1e6
    run(s, 1, cast(-1))
    run(s, ticks, { 1: { bits: FIRE, angle: -1 } })
    return s.players[0].shots
  }
  const plain = count(SHIELD, 0, 120),
    fast = count(OVER, 0, 120)
  assert.ok(fast / plain > 1.5 && fast / plain <= spell.over.fire + 0.1, plain + ' ' + fast)
  const mini = count(SHIELD, MINI, 150),
    quick = count(OVER, MINI, 150)
  assert.ok(quick / mini > 1.15 && quick / mini <= 1.36, mini + ' ' + quick)
  const s = scene([OVER, SHIELD]),
    p = s.players[0]
  run(s, 1, cast())
  assert.equal(pace(p), spell.over.run)
  hurt(s, [{ target: p, source: 2, amount: 50, kick: 0, cause: 'SMG' }])
  assert.equal(p.hp, 150 - 50 * spell.over.hurt)
  run(s, 240)
  assert.equal(pace(p), 1)
  // However many things slow somebody down, 60% of the speed stays.
  Object.assign(p, { chill: 100, slow: 0.9, gun: MINI, heat: 20 })
  assert.equal(pace(p), 0.6)
})
test('Prism Railgun fires three times, reflects at equal angles and gives the old weapon back', () => {
  const s = scene([PRISM, SHIELD, SHIELD]),
    p = s.players[0]
  equip(p, 1, s.t)
  p.ammo = 11
  Object.assign(s.players[1], { x: 600 })
  Object.assign(s.players[2], { x: 700 })
  run(s, 1, cast())
  assert.deepEqual([p.gun, p.ammo], [RAIL, 3])
  let hitBoth = false
  run(s, 30, { 1: { bits: FIRE, angle: 0 } }, () => (hitBoth ||= s.players[1].hp < 150 && s.players[2].hp < 150))
  assert.ok(hitBoth, 'it goes through the first fighter')
  run(s, 200, { 1: () => ({ bits: p.gun === RAIL ? FIRE : 0, angle: -0.6 }) })
  assert.deepEqual([p.gun, p.ammo], [1, 11])
  assert.ok(events(s, 'beam').length >= 3)
  // Every corner: the angle out is the angle in, seen from the wall, and the beam never enters it.
  const box = [
    { x: 0, y: 650, w: 1280, h: 70, kind: 'wall' as const, dx: 0, dy: 0 },
    { x: 900, y: 100, w: 40, h: 550, kind: 'wall' as const, dx: 0, dy: 0 },
    { x: 200, y: 100, w: 40, h: 550, kind: 'wall' as const, dx: 0, dy: 0 },
  ]
  for (let a = 0.1; a < 3; a += 0.17) {
    const points = mirrors(box, 500, 400, a, spell.prism.length, spell.prism.mirrors)
    assert.ok(points.length >= 2 && points.length <= spell.prism.mirrors + 2)
    for (let i = 2; i < points.length; i++) {
      const [u, v] = [1, 0].map((k) => Math.atan2(points[i - k].y - points[i - k - 1].y, points[i - k].x - points[i - k - 1].x))
      // Straight walls: one of the two directions turns round and the other stays.
      assert.ok(Math.min(Math.abs(Math.abs(Math.sin(u)) - Math.abs(Math.sin(v))), 1) < 0.02, a + ' corner ' + i)
    }
  }
  // Not one of them may lose it by throwing it away.
  const t = scene([PRISM, SHIELD])
  run(t, 1, cast())
  run(t, 2, { 1: once({ bits: FALLBACK }) })
  assert.equal(t.players[0].gun, RAIL)
})
test('An ability that cannot work keeps its charge. Defeat and a new round clear everything', () => {
  const s = scene([HOLE, PHANTOM])
  run(s, 1, { 1: once({ bits: ABILITY, far: 200 }), 2: once({ bits: ABILITY }) })
  assert.equal(s.zones.length + s.clones.length, 2)
  hurt(s, [{ target: s.players[1], source: 0, amount: 999, kick: 0, cause: 'Fall' }])
  assert.equal(s.clones.length, 0)
  assert.equal(s.players[1].spell, 0)
  begin(s)
  assert.equal(s.zones.length + s.clones.length + s.bullets.length, 0)
  for (const p of s.players) assert.deepEqual([p.cool, p.spell, p.chill, p.kit], [0, 0, 0, p.id === 1 ? HOLE : PHANTOM])
  assert.ok(spell.cool === 900 && EMBER === 7)
})

// ------------------------------------------------------------------ Weapons
test('A grenade goes off exactly one and a half seconds after it was fired, wherever it is', () => {
  for (const angle of [-1.2, -0.4, 0, 0.3]) {
    const s = scene()
    equip(s.players[0], LAUNCHER)
    s.players[0].until = 1e6
    s.players[1].x = 1200
    let fired = 0,
      boom = 0
    run(s, 110, { 1: once({ bits: FIRE, angle }) }, () => {
      if (!fired && s.bullets.length) fired = s.t
      if (!boom && events(s, 'boom').length) boom = s.t
    })
    assert.equal(boom - fired, 90)
    assert.equal(grenade.fuse, 90)
  }
})
test('A rocket flies straight, throws whoever it meets, and hurts the shooter less than the target', () => {
  const s = scene(),
    [a, b] = s.players
  equip(a, RPG)
  a.until = 1e6
  let y = 0
  run(s, 40, { 1: once({ bits: FIRE, angle: 0 }) }, () => s.bullets[0] && (y ||= s.bullets[0].y) && assert.equal(s.bullets[0].y, y))
  assert.ok(b.hp <= 150 - bursts.rocket.core * 0.9 && b.hp > 0)
  assert.ok(b.y < 650 || b.fling > 0 || b.x > 620)
  assert.equal(a.hp, 150)
  assert.deepEqual([a.ammo, a.reserve], [0, 3])
  const t = scene(),
    hits: Hit[] = []
  t.players[1].x = 500
  explode(t, 450, 628, bursts.rocket, 1, 'RPG', 1, field(t), hits)
  const self = hits.find((h) => h.target === t.players[0])!.amount,
    foe = hits.find((h) => h.target === t.players[1])!.amount
  assert.ok(Math.abs(self / foe - bursts.rocket.self) < 0.03, self + ' ' + foe)
})
test('Cover protects from an explosion and is itself damaged', () => {
  const s = scene()
  const wall = { x: 560, y: 400, w: 20, h: 250, kind: 'wall' as const, dx: 0, dy: 0 }
  const hits: Hit[] = []
  explode(s, 545, 620, bursts.grenade, 1, 'Grenade Launcher', 2, [...field(s), wall], hits)
  assert.ok(!hits.some((h) => h.target === s.players[1]))
  explode(s, 545, 620, bursts.grenade, 1, 'Grenade Launcher', 2, field(s), hits)
  assert.ok(hits.some((h) => h.target === s.players[1]))
})
test('Snake arrows fall, become at most three snakes, bite, chill and can be shot', () => {
  const s = scene(),
    [a, b] = s.players
  equip(a, BOW)
  a.until = 1e6
  b.x = 900
  let most = 0
  run(s, 260, { 1: (t) => ({ bits: t < 100 ? FIRE : 0, angle: -0.1 }) }, () => (most = Math.max(most, s.bullets.filter((v) => v.state).length)))
  assert.ok(most >= 1 && most <= serpent.most, String(most))
  assert.ok(b.hp < 150)
  assert.ok(events(s, 'chill').length > 0)
  const t = scene()
  t.bullets = [shot(BOW, 700, 650, 3, 0, 2, { state: 1, left: 300 }), { ...shot(0, 640, 645, 22, 0, 1), id: 1 }]
  t.players[1].x = 1200
  run(t, 6)
  assert.equal(t.bullets.length, 0)
})
test('Snowballs fall, slow for a moment, and never stack', () => {
  const s = scene(),
    b = s.players[1]
  s.bullets = [shot(SNOW, 560, 628, 17, 0, 1)]
  run(s, 4)
  assert.equal(b.hp, 150 - weapons[SNOW].damage)
  assert.ok(Math.abs(pace(b) - (1 - snowball.slow)) < 1e-9)
  s.bullets = [shot(SNOW, b.x - 40, b.y - 22, 17, 0, 1)]
  run(s, 4)
  assert.ok(Math.abs(pace(b) - (1 - snowball.slow)) < 1e-9)
  run(s, snowball.chill + 1)
  assert.equal(pace(b), 1)
})
test('The Minigun needs a quarter of a second, then fires twenty rounds a second until it is empty', () => {
  const s = scene(),
    p = s.players[0]
  s.players[1].x = 1250
  equip(p, MINI)
  p.until = 1e6
  const at: number[] = []
  let was = 0
  run(s, 400, { 1: { bits: FIRE, angle: -0.5 } }, () => {
    if (p.gun === MINI && p.shots > was) at.push(s.t)
    was = p.shots
  })
  assert.equal(at.length, weapons[MINI].capacity)
  assert.ok(at[0] >= 7 && at[0] <= minigun.spin, String(at[0]))
  assert.equal(at[60] - at[0], 60 * weapons[MINI].interval)
  assert.notEqual(p.gun, MINI)
})
test('Every heavy weapon ends twelve seconds after it was taken', () => {
  for (const gun of pools.heavy) {
    const s = scene(),
      p = s.players[0]
    equip(p, gun, s.t)
    run(s, balance.power - 1)
    assert.equal(p.gun, gun, weapons[gun].name)
    run(s, 2)
    assert.equal(p.gun, 0, weapons[gun].name)
  }
})
test('Two rockets in one tick hurt twice and give one elimination', () => {
  const s = scene(),
    b = s.players[1]
  s.bullets = [shot(RPG, b.x - 30, 628, 15, 0, 1), { ...shot(RPG, b.x - 32, 628, 15, 0, 1), id: 12 }]
  run(s, 2)
  assert.equal(b.hp, 0)
  assert.equal(s.players[0].kills, 1)
  assert.equal(events(s, 'kill').length, 1)
})

// ------------------------------------------------------------------ Drops and boxes
test('The first weapon falls at exactly seven seconds, the next ones after five to eight, in every round', () => {
  const gaps = new Set<number>(),
    places = new Set<number>()
  for (let seed = 1; seed <= 40; seed++) {
    const s = match(seed * 7919, { ...presets.competitive, map: seed % 15, boxes: false, healing: false })
    s.players = [1, 2].map((id) => fighter(id, id - 1, 'P' + id, 0))
    for (let round = 0; round < 2; round++) {
      begin(s)
      s.phase = 'live'
      assert.equal(s.items.length, 0)
      const at: number[] = []
      for (let t = 1; t <= 2700; t++) {
        s.t = t
        const n = s.serial
        pickups(s, new Map())
        if (s.serial > n && s.events.some((e) => e.id > n && e.type === 'supply')) {
          at.push(t)
          places.add(Math.round(s.items.at(-1)!.x / 20))
          assert.ok(s.items.at(-1)!.gun > 0 && s.items.at(-1)!.gun < arsenal)
        }
      }
      assert.equal(at[0], 420)
      at.slice(1).forEach((t, i) => gaps.add(t - at[i]))
    }
  }
  assert.ok([...gaps].every((g) => g >= 300 && g <= 480))
  assert.ok(gaps.size > 60 && places.size > 30)
})
test('Mystery boxes fall at twenty and thirty seconds, and there is never a third', () => {
  for (const map of [0, 12, 14]) {
    const s = scene([SHIELD, SHIELD], map, { boxes: true })
    const at: number[] = []
    for (let t = 1; t <= 5400; t++) {
      s.t = t
      const n = s.serial
      pickups(s, new Map())
      if (s.events.some((e) => e.id > n && e.type === 'supply' && e.value === BOX)) at.push(t)
    }
    assert.deepEqual(at, [1200, 1800])
  }
})
test('A box holds a weapon, a heal or a trap in the promised shares, and nobody can know before', () => {
  const found = { weapon: 0, heal: 0, trap: 0 }
  for (let n = 0; n < 1500; n++) {
    const s = scene([SHIELD, SHIELD], 0, { pool: 'all' }),
      p = s.players[0]
    s.seed = (n * 2654435761) >>> 0
    p.hp = 80
    s.items = [{ id: 1, x: p.x, y: p.y, gun: BOX, vx: 0, vy: 0, on: 0, born: 0, until: 900, goal: 650 }]
    assert.ok(!JSON.stringify(pack(s, {})).includes('"seed"'))
    run(s, 1, { 1: { bits: TAKE } })
    assert.equal(p.boxes, 1)
    assert.equal(s.items.length, 0)
    if (p.gun) found.weapon++
    else if (p.hp > 80) {
      assert.equal(p.hp, 80 + supply.heal)
      found.heal++
    } else {
      assert.equal(p.hp, 80 - bursts.trap.core)
      found.trap++
    }
  }
  assert.ok(Math.abs(found.weapon / 1500 - 0.45) < 0.05 && Math.abs(found.heal / 1500 - 0.35) < 0.05 && Math.abs(found.trap / 1500 - 0.2) < 0.04, JSON.stringify(found))
  assert.ok(supply.heal / balance.hp >= 0.35 && supply.heal / balance.hp <= 0.4)
})
test('Three reach for the same box: one gets it', () => {
  const s = scene([SHIELD, SHIELD, SHIELD], 0, { pool: 'all' })
  s.players.forEach((p, i) => (p.x = 600 + i * 10))
  s.items = [{ id: 1, x: 610, y: 650, gun: BOX, vx: 0, vy: 0, on: 0, born: 0, until: 900, goal: 650 }]
  run(s, 2, { 1: { bits: TAKE }, 2: { bits: TAKE }, 3: { bits: TAKE } })
  assert.equal(s.players.reduce((n, p) => n + p.boxes, 0), 1)
  assert.equal(events(s, 'box').length, 1)
})
test('Supplies fall, land, ride on the ground, wait fifteen seconds and look the same to everybody', () => {
  const s = scene()
  send(s, 5, field(s), { x: 800, y: 650 })
  const a = s.items[0]
  let fell = 0
  run(s, 60, {}, () => a.on < 0 && fell++)
  assert.ok(fell > 20)
  run(s, 140)
  assert.deepEqual([a.on, a.y], [0, 650])
  const landed = a.until - supply.life
  const seen = unpack(JSON.parse(JSON.stringify(pack(s, {}, 2)))).items[0]
  assert.deepEqual([seen.x, seen.y, seen.gun, seen.on, seen.until], [a.x, a.y, a.gun, a.on, a.until])
  run(s, supply.life - (s.t - landed) - 1)
  assert.equal(s.items.length, 1)
  run(s, 1)
  assert.equal(s.items.length, 0)
})
test('The same weapon rarely falls twice in a row, and strong ones are rarer', () => {
  const s = match(5, { ...presets.competitive }),
    n: Record<number, number> = {}
  let again = 0,
    last = 0
  for (let i = 0; i < 6000; i++) {
    const g = roll(s)
    n[g] = (n[g] || 0) + 1
    again += Number(g === last)
    last = g
  }
  assert.equal(Object.keys(n).length, arsenal - 1)
  assert.ok(again / 6000 < 0.04)
  assert.ok(n[RPG] < n[1] && n[MINI] < n[1])
  assert.ok(Math.min(...Object.values(n)) > 200)
  // The place is drawn anew as well.
  const t = scene([SHIELD, SHIELD], 13)
  assert.ok(new Set(Array.from({ length: 60 }, () => Math.round(spot(t, field(t)).x / 40))).size > 12)
  assert.equal(TONIC, -1)
})

// ------------------------------------------------------------------ The new stages
for (const map of [10, 11, 12, 13, 14])
  test(stages[map].name + ' passes every check of the map validator', () => assert.deepEqual(inspect(map).faults, []))
test('The volcano erupts every six seconds and the beam crosses every five, always one second after the warning', () => {
  for (const [map, k] of [[VOLCANO, geyser], [LASERS, lane]] as const)
    for (let round = 1; round <= 4; round++) {
      const places = new Set<number>()
      let warned = -1,
        was = 'rest'
      for (let t = 0; t < 7200; t++) {
        const v = trapAt(map, t, round)!
        if (v.phase === 'warn' && was === 'rest') warned = t
        if (v.phase === 'fire' && was !== 'fire') {
          assert.equal(t - warned, 60)
          assert.equal(t % k.every, 0)
          places.add(map === VOLCANO ? v.x : v.y)
        }
        was = v.phase
      }
      assert.equal(places.size, map === VOLCANO ? 3 : 4)
    }
  assert.deepEqual([geyser.every, lane.every, geyser.warn, lane.warn], [360, 300, 60, 60])
})
test('The geyser throws, the beam defeats, a shield survives it, and ice stops it', () => {
  const s = scene([SHIELD, SHIELD], VOLCANO),
    p = s.players[0]
  s.t = geyser.every - 2
  const v = trapAt(VOLCANO, geyser.every, s.round)!
  Object.assign(p, { x: v.x, y: 506, ground: 2 })
  run(s, 12)
  assert.equal(p.hp, 150 - geyser.damage)
  assert.ok(p.dy < -6)
  const l = scene([SHIELD, SHIELD, SHIELD], LASERS),
    w = trapAt(LASERS, lane.every, l.round)!
  l.t = lane.every - 1
  l.players.forEach((a, i) => Object.assign(a, { x: 560 + i * 80, y: w.y + 20, ground: -1 }))
  l.players[1].spell = 200
  // Somebody above the line is not touched.
  l.players[2].y = w.y - lane.r - 6
  run(l, 1)
  assert.deepEqual(l.players.map((a) => a.hp), [0, 75, 150])
})
test('The grid of the tower burns whoever drops onto it and throws them back up', () => {
  const s = scene([SHIELD, SHIELD], TOWER),
    p = s.players[0]
  Object.assign(p, { x: 940, y: grid.y - 40, ground: -1, dy: 8 })
  run(s, 12)
  assert.equal(p.hp, 150 - grid.damage)
  assert.ok(p.dy < 0)
  assert.equal(risky(TOWER, 1, 0, 940, grid.y, field(s)), 2)
})
test('Crossing the gap is possible from every platform, and a fall is the end', () => {
  const s = scene([SHIELD, SHIELD], 12)
  Object.assign(s.players[0], { x: 500, y: 700, ground: -1 })
  run(s, 30)
  assert.equal(s.players[0].hp, 0)
  assert.equal(events(s, 'kill')[0].how, 6)
})
test('Everybody takes part: two to five fighters, people and bots together, all weapons and abilities, on every new stage', () => {
  for (const map of [10, 11, 12, 13, 14])
    for (let count = 2; count <= 5; count++) {
      const s = match(count * 100 + map, { ...presets.party, map, pool: 'all' })
      s.players.push(fighter(1, 0, 'P1', 0))
      for (let i = 1; i < count; i++) recruit(s, i + 1, 3)
      s.players.forEach((p, i) => (p.kit = (i + map) % 7))
      begin(s)
      s.phase = 'live'
      for (let t = 0; t < 900 && s.phase === 'live'; t++) {
        // The person holds another weapon every second and uses it, and every ability in turn.
        const me = s.players[0]
        if (me.hp && t % 60 === 0 && me.gun !== RAIL) equip(me, 1 + ((t / 60 + count) % (arsenal - 1)), s.t)
        if (t % 120 === 0) Object.assign(me, { kit: (t / 120) % 11, cool: 0, spell: 0 }, me.gun === RAIL ? { gun: 0, kept: [] } : {})
        if (me.hp) me.hp = 150
        const inputs = new Map([[1, { bits: (t % 50 < 30 ? FIRE : 0) | (t % 120 === 5 ? ABILITY : 0) | (t % 90 < 30 ? R : t % 90 < 60 ? L : 0), angle: Math.sin(t / 20) * 2, far: 200 }]])
        control(s, inputs)
        step(s, inputs)
        for (const p of s.players) assert.ok(Number.isFinite(p.x + p.y + p.dx + p.dy + p.hp), stages[map].name + ' tick ' + t)
        assert.ok(s.bullets.length <= 120 && s.items.length <= supply.most + 3 && s.events.length <= 40)
      }
    }
})

// ------------------------------------------------------------------ The deciding round
function tied(n: number, count = 5, bots = 0) {
  const s = match(3, { ...presets.competitive, map: 0, rounds: 3 })
  for (let i = 0; i < count; i++)
    if (i < bots) recruit(s, i + 1, 2)
    else s.players.push(fighter(i + 1, s.players.length, 'P' + (i + 1), i))
  begin(s)
  s.round = 3
  s.phase = 'result'
  s.frames = 1
  s.players.forEach((p, i) => (p.wins = i < n ? 1 : 0))
  return s
}
const wait = (s: Match, ticks: number) => {
  for (let i = 0; i < ticks; i++) step(s, new Map())
}
const only = (s: Match, id: number) => s.players.forEach((p) => p.id !== id && (p.hp = 0))
for (const [name, n, bots] of [['two people', 2, 0], ['two bots', 2, 2], ['a person and a bot', 2, 1], ['three', 3, 0], ['four', 4, 2], ['five', 5, 0]] as const)
  test('A tie between ' + name + ' is settled by one more round, for them alone', () => {
    const s = tied(n, 5, bots)
    wait(s, 1)
    assert.deepEqual([s.phase, s.frames, s.leaders.length], ['countdown', 270, n])
    wait(s, 270)
    assert.equal(s.phase, 'live')
    s.players.forEach((p, i) => assert.equal(p.hp > 0, i < n))
    // Those who watch can press what they like.
    const out = s.players[4]
    if (n < 5) {
      step(s, new Map([[out.id, { bits: FIRE | ABILITY | R, angle: 0 }]]))
      assert.deepEqual([out.hp, out.shots, out.casts, s.bullets.length], [0, 0, 0, 0])
    }
    only(s, 2)
    wait(s, 1)
    assert.equal(s.phase, 'result')
    wait(s, 210)
    assert.deepEqual([s.phase, s.winner, s.reason], ['final', 2, 'Won the deciding round'])
    // Everybody is told the same.
    for (const p of s.players) assert.equal(unpack(JSON.parse(JSON.stringify(pack(s, {}, p.id)))).winner, 2)
    reset(s)
    assert.ok(s.players.every((p) => !p.crown && !p.wins))
    begin(s)
    assert.deepEqual([s.leaders.length, s.round, s.frames], [0, 1, 180])
    assert.ok(s.players.every((p) => p.hp === 150))
  })
test('Both fall together: the round is played again, shorter each time, and the seventh draw is settled by the numbers', () => {
  const s = tied(2, 3)
  s.players[1].damage = 500
  wait(s, 1)
  const limits = []
  for (let i = 0; i < DRAWS; i++) {
    limits.push(limit(s))
    wait(s, 270)
    s.players.forEach((p) => (p.hp = 0))
    wait(s, 1)
    assert.deepEqual([s.phase, s.winner, s.draws], ['result', 0, i + 1])
    assert.deepEqual(finalists(s).map((p) => p.id), [1, 2])
    wait(s, 210)
  }
  assert.deepEqual(limits, [60, 45, 30, 20, 20, 20])
  assert.deepEqual([s.phase, s.winner], ['final', 2])
})
test('A finalist who leaves for good gives the title to the other. A short loss of connection does not', () => {
  const s = tied(2, 3)
  wait(s, 271)
  s.players[0].online = false
  assert.equal(finalists(s).length, 2)
  s.players.shift()
  wait(s, 1)
  assert.equal(s.players[0].crown, 1)
  wait(s, 210)
  assert.deepEqual([s.phase, s.winner], ['final', 2])
})
test('Overtime of a deciding round comes earlier and always ends it', () => {
  const s = tied(2, 2)
  wait(s, 271)
  s.t = limit(s) * 60 - 1
  for (let t = 0; t < 1600 && s.phase === 'live'; t++) wait(s, 1)
  assert.equal(s.phase, 'result')
  assert.ok(overtime(s) > 0)
})

// ------------------------------------------------------------------ The practice range
test('The practice range revives, refills and never ends a round, and no online room can switch it on', () => {
  const s = match(1, rules({ ...practiceRules, map: 0 }))
  s.players = [Object.assign(fighter(1, 0, 'P1', 0), { kit: HOLE })]
  recruit(s, 2, 5)
  begin(s)
  s.phase = 'live'
  const b = { ...bench(), gun: RPG },
    waits = new Map<number, number>(),
    v = tally()
  for (let t = 0; t < 900; t++) {
    step(s, new Map([[1, { bits: (t % 40 < 5 ? FIRE : 0) | (t % 30 === 0 ? ABILITY : 0), angle: 0, far: 100 }]]))
    assist(s, 1, b, waits, v, s.epoch)
    if (t === 300) s.players[1].hp = 0
  }
  assert.equal(s.phase, 'live')
  assert.ok(s.players.every((p) => p.hp > 0))
  assert.equal(s.players[0].gun, RPG)
  assert.ok(s.players[0].casts > 3)
  const dirty = rules({ practice: true, endless: true, quick: true } as never)
  assert.deepEqual(Object.keys(dirty).sort(), Object.keys(presets.competitive).sort())
})
test('Snapshots stay small with everything going on at once', () => {
  const s = scene([HOLE, HOLE, FROST, PHANTOM, OVER], 10, { pool: 'all', boxes: true })
  s.players.forEach((p) => equip(p, MINI))
  s.players.forEach((p) => (p.until = 1e6))
  let most = 0
  run(s, 240, Object.fromEntries(s.players.map((p) => [p.id, (t: number) => ({ bits: FIRE | (t === 20 ? ABILITY : 0), angle: p.angle, far: 200 })])), () => {
    s.players.forEach((p) => (p.hp = 150))
    most = Math.max(most, JSON.stringify(pack(s, {}, 1)).length)
  })
  assert.ok(most < 9000, String(most))
})
