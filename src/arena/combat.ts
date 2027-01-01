import { balance, chip, punch, spell } from './balance.ts'
import { blastBodies, bodyOf, lose, shove, wake } from './rigid.ts'
import { blade, contact, mirrors } from './strike.ts'
export { pickups } from './drops.ts'
import { effect, equip, FIRE, random, RELOAD, type Match, type Monster, type Player } from './model.ts'
import { stages, stops, type Block } from './maps.ts'
import { BALL, BOW, bursts, grenade, minigun, MINI, push, RAIL, serpent, snowball, toss, weapons } from './weapons.ts'
import { chipIce, drag, finish } from './power.ts'
import { chilled, core, force, hands, haste, seen, shielded, toll, well } from './interact.ts'
import { explode } from './blast.ts'
import { cast, clamp, meet, rise, trace } from './shape.ts'

type Target = Player | Monster
export type Hit = {
  target: Target
  source: number
  amount: number
  kick: number
  cause: string
  angle?: number
  pop?: number
  stun?: number
  fling?: number // Ticks of being thrown: air control is weak and gravity light.
  slow?: number // Share of the speed taken away, for chill ticks.
  chill?: number
  how?: number // See ends.
}
// How somebody went down. The screen shows a different end for each.
export const ends = { plain: 0, pierce: 1, blast: 2, blade: 3, frost: 4, energy: 5, abyss: 6, fire: 7 } as const
const endOf = (cause: string) => causes[cause] ?? ends.plain
const causes: Record<string, number> = {
  Sniper: 1,
  RPG: 2,
  'Grenade Launcher': 2,
  'Ricochet Orb': 2,
  'Mystery Box': 2,
  'Falling crate': 2,
  'Forge Slam': 2,
  'Heavy axe': 3,
  Pickaxe: 3,
  Spear: 3,
  Blades: 3,
  'Snowball Gun': 4,
  'Prism Railgun': 5,
  'Solar beam': 5,
  'Execution laser': 5,
  'Floor laser': 5,
  Singularity: 5,
  Tide: 5,
  Fall: 6,
  Geyser: 7,
  Lava: 7,
  Embers: 7,
}
// What belongs to the stage and not to a weapon.
const wild = new Set(['Fall', 'Lava', 'Geyser', 'Floor laser', 'Execution laser', 'Solar beam', 'Falling crate', 'Blades', 'Tide'])
export function hurt(s: Match, hits: Hit[]) {
  for (let { target: p, source, amount, kick, cause, angle, pop, stun, fling, slow, chill } of hits) {
    const way = angle ?? (kick < 0 ? Math.PI : 0),
      most = fling ? 15 : 11
    if (!p.hp) continue
    const dealer = s.players.find((a) => a.id === source)
    if (dealer !== p) amount = Math.max(1, Math.round(force(dealer, amount)))
    if ('slot' in p && s.clones.includes(p)) {
      // A double looks hurt like anybody else, and falls apart when it would have died.
      const damage = Math.min(p.hp, Math.round(amount))
      p.hp -= damage
      p.hurt = 9
      p.dx = clamp(p.dx + kick, -most, most)
      if (kick) p.dy = Math.min(p.dy, pop ? -pop : -2)
      effect(s, p, 'hit', damage, source, way, p.id)
      if (!p.hp) effect(s, p, 'poof', 2, p.id)
      continue
    }
    if ('slot' in p) {
      const less = toll(p, amount, cause)
      if (!less) continue
      if (shielded(p) && cause !== 'Fall') {
        p.blocked += Math.max(0, Math.min(p.hp, amount) - less)
        effect(s, p, 'absorb', less, p.id, way, p.id)
      }
      amount = less
    }
    if ('slot' in p && p.shield && cause !== 'Fall' && cause !== 'Tide') {
      const n = Math.min(amount, p.shield)
      p.shield -= n
      if (!p.shield) p.bonus = p.bonusUntil = 0
      effect(s, p, 'impact', 0, p.id, way, p.id)
      if (n === amount) continue
      amount -= n
    }
    const damage = Math.min(p.hp, amount)
    p.hp -= damage
    p.hurt = 9
    effect(s, p, 'hit', damage, source, way, p.id, endOf(cause))
    if (cause === weapons[3].name) effect(s, p, 'precision', damage, source)
    if ('slot' in p) {
      p.flinch = Math.sign(kick)
      p.taken += damage
      if (slow && chill) {
        chilled(p, slow, chill)
        effect(s, p, 'chill', chill, source, way, p.id)
      }
    }
    if (!('slot' in p)) {
      if (!p.hp) effect(s, p, 'kill', -1 - p.kind, source, way, p.id, endOf(cause))
      continue
    }
    if (dealer && dealer !== p) {
      dealer.damage += damage
      p.attacker = dealer.id
      p.credit = 240
    }
    if (kick) {
      p.dash = 0
      p.dx = clamp(p.dx + kick, -most, most)
      p.dy = Math.min(p.dy, pop ? -pop : -2)
      if (fling) {
        p.fling = Math.max(p.fling, fling)
        p.ground = -1
        p.grace = 0
        p.air = true
      }
    }
    if (stun) {
      p.stun = stun
      p.wind = p.burst = 0
    }
    if (!p.hp) {
      const killer = p.credit ? s.players.find((a) => a.id === p.attacker) : undefined
      if (killer) {
        killer.kills++
        if (wild.has(cause)) killer.nature++
      }
      p.dead = 32
      effect(s, p, 'kill', p.skin, p.id, way, killer?.id ?? 0, endOf(cause))
      // What lasts on the body ends with it. Ice, black holes and shots already out stay.
      if (p.spell) finish(s, p)
      p.cast = p.stun = p.chill = p.fling = 0
      equip(p, 0)
      p.bonus = p.shield = p.bonusUntil = p.until = 0
      s.feedAt.unshift(s.t)
      s.feedAt.length = Math.min(3, s.feedAt.length)
      s.feed.unshift((killer ? 'P' + (killer.slot + 1) + '  /  ' : '') + cause + '  ›  P' + (p.slot + 1))
      s.feed.length = Math.min(3, s.feed.length)
    }
  }
}
export const lasts = (b: Block) => b.tough ?? balance.crate
// A blow against scenery: it pushes what is loose and wears what can break.
export function breakable(s: Match, b: Block, i: number, d: number, gun = -1, x = b.x + b.w / 2, y = b.y + b.h / 2, angle = 0, by = 0) {
  if (b.kind === 'ice') return chipIce(s, i, gun >= 0 ? chip[gun] : d, x, y, angle, by)
  if (b.free && gun >= 0) shove(s, i, x, y, Math.cos(angle) * punch[gun], Math.sin(angle) * punch[gun], by)
  if ((b.kind !== 'crate' && b.kind !== 'frost') || s.broken.includes(i)) return
  const frost = b.kind === 'frost'
  s.wear[i] = (s.wear[i] || 0) + (frost && gun >= 0 ? chip[gun] : d)
  if (s.wear[i] >= lasts(b)) smash(s, b, i, angle, by)
  else if (frost) effect(s, { x, y }, 'crack', i, by, angle, Math.min(99, frost && gun >= 0 ? chip[gun] : d))
}
export function smash(s: Match, b: Block, i: number, angle = 0, by = 0) {
  if (s.broken.includes(i)) return
  const at = { x: b.x + b.w / 2, y: b.y + b.h / 2 },
    body = bodyOf(s, i)
  if (body) {
    wake(s, body)
    lose(s, body)
    blastBodies(s, at.x, at.y, 40, 1.6, by)
  } else s.broken.push(i)
  effect(s, at, b.kind === 'frost' ? 'shatter' : 'crate', i, by, angle)
  // What hung on it goes with it.
  stages[s.map].blocks.forEach((o, j) => {
    if (o.hold === i) smash(s, o, j, angle, by)
  })
}
export function sight(blocks: Block[], x: number, y: number, dx: number, dy: number) {
  return blocks.every((b) => !stops(b) || cast(b, b, x, y, dx, dy) === Infinity)
}
function swing(s: Match, p: Player, blocks: Block[], hits: Hit[]) {
  const w = weapons[p.gun],
    frame = w.active - p.active
  // Sample the swept blade between poses. One player, creature or crate can only be struck once.
  for (let j = frame && p.gun !== 7 ? 1 : 3; j <= 3; j++) {
    const path = blade(p, frame - 1 + j / 3, blocks)
    const key = 100000000 + path.index
    if (path.index >= 0 && !p.struck.includes(key)) {
      p.struck.push(key)
      const b = blocks[path.index]
      breakable(s, b, path.index, p.gun === 6 ? (b.free ? balance.crumble : balance.crate) : w.damage, p.gun, path.x + path.dx, path.y + path.dy, path.angle, p.id)
      effect(s, { x: path.x + path.dx, y: path.y + path.dy }, 'impact', 0, p.id, path.angle)
    }
    function test(a: Target) {
      if (a.id === p.id || !a.hp || ('warn' in a && a.warn) || p.struck.includes(a.id) || !contact(path, a)) return
      const dx = a.x - p.x,
        dy = a.y - p.y
      if (!sight(blocks, path.x, path.y, dx, dy)) return
      if (!p.struck.some((v) => v < 100000000)) p.hits++
      p.struck.push(a.id)
      hits.push({
        target: a,
        source: p.id,
        amount: w.damage,
        angle: path.angle,
        kick: Math.sign(dx) * (w.kick + (p.gun === 7 && Math.hypot(dx, dy) > 125 ? 3 : 0)),
        cause: w.name,
      })
    }
    seen(s).forEach(test)
    s.monsters.forEach(test)
    for (const b of s.bullets) if (b.gun === BOW && b.state && b.owner !== p.id && contact(path, { ...p, x: b.x, y: b.y + 6 })) b.left = 0
  }
}
function fire(s: Match, p: Player, blocks: Block[], hits: Hit[]) {
  const w = weapons[p.gun]
  p.flash = w.speed ? 5 : 10
  effect(s, p, 'fire', p.gun, p.id, p.angle)
  p.shots += w.pellets
  if (!w.speed) {
    p.active = w.active
    p.struck = []
    swing(s, p, blocks, hits)
    return
  }
  p.ammo--
  // The push happens before the next move, on the server and in the shooter's own prediction.
  const force = push[p.gun] * (p.gun === MINI && p.ground < 0 ? minigun.lift : 1)
  p.dx = clamp(p.dx - Math.cos(p.angle) * force, -11, 11)
  const lift = Math.sin(p.angle) * force
  if (p.ground < 0) p.dy = clamp(p.dy - lift, -12.4, 15)
  else shove(s, p.ground, p.x, p.y, -Math.cos(p.angle) * push[p.gun] * 0.6, 0)
  if (!p.ammo && p.reserve) p.reload = w.reload
  if (w.mode === 'beam') return beam(s, p, blocks, hits)
  if (w.mode === 'snake') {
    const own = s.bullets.filter((b) => b.gun === BOW && b.owner === p.id && !b.thrown)
    if (own.length >= serpent.most) s.bullets.splice(s.bullets.indexOf(own[0]), 1)
  }
  for (let n = 0; n < w.pellets && s.bullets.length < 96; n++) {
    const a =
      p.angle +
      w.spread *
        (p.gun === 1 ? 0.28 + (0.72 * p.heat) / 40 : 1) *
        (w.pellets > 1 ? (2 * n) / (w.pellets - 1) - 1 : w.spread ? random(s) * 2 - 1 : 0)
    // Sweep the first step all the way from the hand through the muzzle.
    s.bullets.push({
      id: ++s.serial,
      owner: p.id,
      gun: p.gun,
      x: p.x,
      y: p.y - 22,
      vx: Math.cos(a) * w.speed,
      vy: Math.sin(a) * w.speed,
      left: w.range,
      ...(w.mode === 'shot' ? {} : { born: s.t, state: 0, last: -1 }),
    })
  }
}
// The railgun: one straight line at once, thrown back by up to four surfaces and through everybody on the way.
// Each opponent is hit once per shot, however often the line crosses them.
function beam(s: Match, p: Player, blocks: Block[], hits: Hit[]) {
  const w = weapons[p.gun],
    struck = new Set<number>()
  mirrors(blocks, p.x, p.y - 22, p.angle, spell.prism.length, spell.prism.mirrors).forEach((leg, n) => {
    const length = Math.hypot(leg.dx, leg.dy)
    effect(s, leg, 'beam', Math.round(length), p.id, leg.angle, n)
    for (const a of [...seen(s), ...s.monsters]) {
      if (a.id === p.id || !a.hp || struck.has(a.id) || ('warn' in a && a.warn) || !contact({ ...leg, r: spell.prism.r }, a)) continue
      struck.add(a.id)
      hits.push({ target: a, source: p.id, amount: w.damage, kick: Math.sign(leg.dx) * w.kick, angle: leg.angle, cause: w.name })
    }
    for (const b of s.bullets) if (b.gun === BOW && b.state && b.owner !== p.id && trace(leg.x, leg.y, leg.dx, leg.dy, b.x - 16, b.y - 16, 32, 16) <= 1) b.left = 0
    // Ice is a mirror too, but it does not survive the shot.
    if (leg.index >= 0) breakable(s, blocks[leg.index], leg.index, w.damage, p.gun, leg.x + leg.dx, leg.y + leg.dy, leg.angle, p.id)
  })
  if (struck.size) p.hits++
}
export function expire(p: Player, t: number) {
  if (p.bonus && p.bonusUntil <= t) p.shield = p.bonus = p.bonusUntil = 0
  if (p.gun && t >= p.until && !p.active && !p.burst && p.gun !== RAIL && !(p.gun === 3 && p.wind > 0 && p.wind <= 4)) {
    equip(p, 0)
  }
}
export function weaponStep(s: Match, p: Player, bits: number, blocks: Block[], hits: Hit[]) {
  if (p.flash) p.flash--
  const quick = haste(p)
  if (p.cd > 0) p.cd -= quick
  if (p.heat) p.heat--
  if (p.queued) p.queued--
  if (bits & FIRE && Math.max(p.cd, p.reload) <= balance.tap) p.queued = balance.tap + 1
  // The barrels turn for a quarter of a second before the first round leaves.
  if (p.gun === MINI && bits & FIRE && p.ammo) p.heat = Math.min(minigun.full, p.heat + 2)
  if (p.active) {
    if (--p.active) swing(s, p, blocks, hits)
    else expire(p, s.t)
    return
  }
  if (p.wind) {
    p.wind = Math.max(0, p.wind - quick)
    if (!p.wind) {
      fire(s, p, blocks, hits)
      expire(p, s.t)
    }
    return
  }
  if (p.burst) {
    p.burst = Math.max(0, p.burst - quick)
    if (!p.burst) {
      fire(s, p, blocks, hits)
      if (p.ammo && p.ammo % 3 === 1) p.burst = 4
      expire(p, s.t)
    }
    return
  }
  const w = weapons[p.gun]
  if (p.gun === RAIL && !p.ammo) return
  if (w.speed && !p.ammo && !p.reserve) {
    // Keep holding fire and the empty gun itself becomes the last shot.
    if (!(bits & FIRE)) equip(p, 0)
    else if (p.cd <= 0) hurl(s, p)
    return
  }
  if (p.reload) {
    p.reload = Math.max(0, p.reload - hands(p))
    if (p.reload) return
    const n = Math.min(w.capacity - p.ammo, p.reserve < 0 ? w.capacity : p.reserve)
    p.ammo += n
    if (p.reserve > 0) p.reserve -= n
  } else if (w.speed && p.reserve && p.ammo < w.capacity && (bits & RELOAD || !p.ammo)) {
    p.reload = w.reload
    return
  }
  if (p.cd > 0 || (!(bits & FIRE) && !p.queued)) return
  if (p.gun === MINI && p.heat < minigun.spin) return
  // What is left over from a faster timer counts for the next shot, so the rate is exact.
  p.cd = w.interval + Math.max(-1, Math.min(0, p.cd))
  p.queued = 0
  if (w.wind) {
    p.wind = w.wind
    effect(s, p, 'warning', p.gun, p.id)
    return
  }
  fire(s, p, blocks, hits)
  if (p.gun === 1) p.heat = Math.min(40, p.heat + 10)
  if (w.burst > 1 && p.ammo) p.burst = 4
}
// Throws the held weapon. It stings, staggers, and is gone.
export function hurl(s: Match, p: Player) {
  effect(s, p, 'throw', p.gun, p.id, p.angle)
  s.bullets.push({
    id: ++s.serial,
    owner: p.id,
    gun: p.gun,
    x: p.x,
    y: p.y - 22,
    vx: Math.cos(p.angle) * toss.speed,
    vy: Math.sin(p.angle) * toss.speed - 1.5,
    left: toss.range,
    thrown: 1,
  })
  equip(p, 0)
  p.cd = Math.max(p.cd, 10)
}
// A swing that has only just begun turns shots around. The first half of the arc counts.
export const parrying = (p: Player) => {
  const w = weapons[p.gun]
  return p.hp > 0 && !w.speed && p.active > w.active / 2
}
function parry(p: Player, x: number, y: number, dx: number, dy: number) {
  const r = 62,
    fx = x - p.x,
    fy = y - p.y + 24,
    a = dx * dx + dy * dy || 1,
    b = fx * dx + fy * dy,
    k = b * b - a * (fx * fx + fy * fy - r * r)
  if (k < 0) return Infinity
  const t = Math.max(0, (-b - Math.sqrt(k)) / a)
  if (t > 1 || (-b + Math.sqrt(k)) / a < 0) return Infinity
  // Only what comes from the side being swung at.
  const face = Math.atan2(fy + t * dy, fx + t * dx) - p.angle
  return Math.cos(face) > 0.35 ? t : Infinity
}
type Shot = Match['bullets'][number]
// Everything in flight, one tick. The first thing a path meets decides, whatever the speed.
export function projectiles(s: Match, blocks: Block[], old: Block[], hits: Hit[]) {
  const foes: Target[] = [...seen(s), ...s.monsters.filter((m) => m.hp && !m.warn)],
    guards = s.players.filter(parrying),
    snakes = s.bullets.filter((b) => b.gun === BOW && b.state),
    holes = s.zones.some((z) => z.kind === 3)
  const list = s.bullets,
    kept: Shot[] = []
  // Explosions look at the list too, so it is only replaced at the end.
  for (const b of list) {
    const w = weapons[b.gun],
      mode = b.thrown ? 'shot' : w.mode
    if (holes && !(mode === 'snake' && b.state)) bend(s, b, mode)
    let stays: boolean
    if (mode === 'snake' && b.state) stays = crawl(s, b, foes, blocks, hits)
    else if (mode === 'grenade' || mode === 'orb') stays = bounce(s, b, foes, guards, blocks, old, hits)
    else stays = fly(s, b, mode, foes, guards, snakes, blocks, old, hits)
    if (stays) kept.push(b)
  }
  s.bullets = kept.filter((b) => b.left > 0)
}
// The pull of a black hole on whatever flies. Shots turn but never get faster, so they curl into the middle.
function bend(s: Match, b: Shot, mode: string) {
  const g = well(s, b.x, b.y)
  if (!g.x && !g.y) return
  const was = Math.hypot(b.vx, b.vy),
    k = mode === 'grenade' || mode === 'orb' ? 1.5 : 2.6
  b.vx += g.x * k
  b.vy += g.y * k
  const now = Math.hypot(b.vx, b.vy) || 1,
    most = Math.max(mode === 'grenade' ? 9 : 0, was)
  if (now > most) {
    b.vx *= most / now
    b.vy *= most / now
  }
  // Grenades gather in the middle and wait there for their fuse.
  if (mode === 'grenade' && g.core) {
    b.vx *= 1 - 0.35 * g.core
    b.vy *= 1 - 0.35 * g.core
  }
}
const burstOf = (gun: number) => (gun === BALL ? { r: spell.orb.blast, core: spell.orb.core, edge: spell.orb.edge, kick: spell.orb.kick, pop: 9, self: 0.5 } : gun === 8 ? bursts.rocket : bursts.grenade)
const lookOf = (gun: number) => (gun === BALL ? 3 : gun === 8 ? 1 : 2)
function burst(s: Match, b: Shot, blocks: Block[], hits: Hit[]) {
  const sp = Math.hypot(b.vx, b.vy) || 1,
    before = hits.length
  // A little back along the path, so the middle is never inside a wall.
  explode(s, b.x - (b.vx / sp) * 3, b.y - (b.vy / sp) * 3, burstOf(b.gun), b.owner, weapons[b.gun].name, lookOf(b.gun), blocks, hits)
  const p = s.players.find((a) => a.id === b.owner)
  if (p && b.gun !== BALL && hits.slice(before).some((h) => h.target.id !== b.owner)) p.hits++
  return false
}
function turned(s: Match, b: Shot, guard: Player, speed: number) {
  b.owner = guard.id
  b.vx = Math.cos(guard.angle) * speed
  b.vy = Math.sin(guard.angle) * speed
  effect(s, b, 'parry', b.gun, guard.id, guard.angle, guard.id)
}
function fly(s: Match, b: Shot, mode: string, foes: Target[], guards: Player[], snakes: Shot[], blocks: Block[], old: Block[], hits: Hit[]) {
  const w = weapons[b.gun],
    speed = Math.hypot(b.vx, b.vy) || 1,
    slow = drag(s, b.x, b.y, b.owner),
    step = Math.min(b.left, speed * slow + (!b.thrown && b.left === w.range ? 31 : 0)),
    dx = (b.vx * step) / speed,
    dy = (b.vy * step) / speed
  let first = Infinity,
    index = -1,
    target: Target | undefined,
    snake: Shot | undefined
  for (let i = 0; i < blocks.length; i++) {
    if (!stops(blocks[i])) continue
    const t = cast(blocks[i], old[i], b.x, b.y, dx, dy)
    if (t < first) {
      index = i
      first = t
    }
  }
  for (const p of foes) {
    if (!p.hp || p.id === b.owner) continue
    const width = 'kind' in p && p.kind === 2 ? 24 : 16
    const t = trace(b.x, b.y, dx, dy, p.x - width, p.y - 45, width * 2, 45)
    if (t < first) {
      target = p
      first = t
    }
  }
  for (const c of snakes) {
    if (c.owner === b.owner || c === b || c.left <= 0) continue
    const t = trace(b.x, b.y, dx, dy, c.x - 15, c.y - 15, 30, 15)
    if (t < first) {
      snake = c
      target = undefined
      first = t
    }
  }
  let guard: Player | undefined
  for (const p of guards) {
    if (p.id === b.owner) continue
    const t = parry(p, b.x, b.y, dx, dy)
    if (t <= 1 && t <= first) {
      first = t
      guard = p
    }
  }
  const u = Math.min(first, 1),
    way = Math.atan2(dy, dx)
  if (!guard && b.gun === 3 && !b.thrown) effect(s, b, 'trail', Math.round(step * u), b.owner, way)
  b.x += dx * u
  b.y += dy * u
  if (guard) {
    b.left = (b.thrown ? toss.range : w.range) * 0.8
    turned(s, b, guard, speed)
    return true
  }
  b.left -= step
  if (first <= 1 && mode === 'rocket') return burst(s, b, blocks, hits)
  if (snake) {
    snake.left = 0
    effect(s, snake, 'bite', 1, b.owner)
    return false
  }
  if (target) {
    const p = s.players.find((a) => a.id === b.owner)
    if (p && !b.thrown) p.hits++
    if (b.thrown)
      hits.push({ target, source: b.owner, amount: toss.damage, kick: toss.kick * Math.sign(dx), cause: 'Thrown ' + w.name, angle: way, stun: toss.stun })
    else
      hits.push({
        target,
        source: b.owner,
        angle: way,
        amount: b.gun === 2 ? Math.round(w.damage * clamp(1.45 - (w.range - b.left) / w.range, 0.5, 1)) : w.damage,
        kick: w.kick * Math.sign(dx),
        cause: w.name,
        ...(mode === 'snow' ? { slow: snowball.slow, chill: snowball.chill } : mode === 'snake' ? { slow: serpent.slow, chill: serpent.chill } : {}),
      })
    if (mode !== 'snake') return false
    // The arrow bites and drops to the floor as a snake.
    return grow(s, b, Math.sign(dx) || 1, s.t + 45)
  }
  if (index >= 0) {
    if (mode === 'snake') {
      b.x -= (dx / (step || 1)) * 2
      b.y -= (dy / (step || 1)) * 2
      return grow(s, b, Math.sign(dx) || 1, 0)
    }
    effect(s, b, 'impact', 0, b.owner, way)
    breakable(s, blocks[index], index, b.thrown ? toss.damage : w.damage, b.gun, b.x, b.y, way, b.owner)
    return false
  }
  const eaten = s.zones.length ? core(s, b.x, b.y) : undefined
  if (eaten || b.left <= 0) {
    if (mode === 'rocket') return burst(s, b, blocks, hits)
    if (mode === 'snake' && !eaten) return grow(s, b, Math.sign(dx) || 1, 0)
    if (eaten) effect(s, b, 'impact', 0, b.owner, way)
    return false
  }
  if (b.x < 0 || b.x > 1280 || b.y < -40 || b.y > 720) {
    if (mode === 'rocket' && b.y <= 720) return burst(s, b, blocks, hits)
    return false
  }
  if (b.thrown) b.vy += toss.drop
  else if (w.drop) b.vy += w.drop
  return b.thrown || w.drop ? true : b.y >= 0
}
// From now on the arrow is a snake. left counts ticks.
function grow(s: Match, b: Shot, dir: number, wait: number) {
  b.state = 1
  b.vx = dir * serpent.speed
  b.vy = 0
  b.wait = wait
  b.left = serpent.life
  b.born = s.t
  effect(s, b, 'bite', 0, b.owner)
  return true
}
function crawl(s: Match, b: Shot, foes: Target[], blocks: Block[], hits: Hit[]) {
  if (--b.left <= 0 || b.y > 745) {
    effect(s, b, 'bite', 1, b.owner)
    return false
  }
  const g = well(s, b.x, b.y)
  if (Math.hypot(g.x, g.y) > 0.3) {
    b.x += g.x * 5
    b.y += g.y * 5
    b.vy = 0
    return true
  }
  // It looks around five times a second, and only along its own floor.
  if ((s.t + b.id) % 12 === 0) {
    let near: number = serpent.sense
    for (const p of foes) {
      const d = Math.abs(p.x - b.x)
      if (p.id === b.owner || Math.abs(p.y - b.y) > 60 || d >= near || d < 20) continue
      near = d
      b.vx = Math.sign(p.x - b.x) * serpent.speed
    }
  }
  const dir = Math.sign(b.vx) || 1,
    x = b.x + (b.vy ? 0 : b.vx)
  let top = Infinity,
    wall = x < 14 || x > 1266
  const reach = b.vy + 11
  for (const a of blocks) {
    if (!a.w || x + 4 < a.x - a.h || x - 4 > a.x + a.w + a.h) continue
    const [t, d] = a.a === undefined ? (x + 4 > a.x && x - 4 < a.x + a.w ? [a.y, a.y + a.h] : [Infinity, -Infinity]) : rise(a, x - 4, x + 4)
    if (t >= b.y - 11 && t <= b.y + reach) top = Math.min(top, t)
    else if (stops(a) && t < b.y - 11 && d > b.y - 12) wall = true
  }
  if (wall && !b.vy) b.vx = -dir * serpent.speed
  else if (top < Infinity) {
    b.x = x
    b.y = top
    b.vy = 0
  } else {
    b.x = b.vy ? b.x : x
    b.vy = Math.min(13, b.vy + 0.6)
    b.y += b.vy
  }
  if (s.t >= (b.wait ?? 0))
    for (const p of foes) {
      if (p.id === b.owner || !p.hp || Math.abs(p.x - b.x) > 27 || p.y < b.y - 11 || p.y - 45 > b.y) continue
      b.wait = s.t + 45
      const a = s.players.find((v) => v.id === b.owner)
      if (a) a.hits++
      effect(s, b, 'bite', 2, b.owner, dir < 0 ? Math.PI : 0)
      hits.push({ target: p, source: b.owner, amount: weapons[BOW].damage, kick: dir * 3, cause: weapons[BOW].name, slow: serpent.slow, chill: serpent.chill })
      break
    }
  return true
}
// Grenades and orbs: the rest of a step goes on after every bounce, up to four times a tick.
function bounce(s: Match, b: Shot, foes: Target[], guards: Player[], blocks: Block[], old: Block[], hits: Hit[]) {
  const w = weapons[b.gun],
    orb = w.mode === 'orb'
  if (s.t - b.born! >= (orb ? spell.orb.life : grenade.fuse)) return burst(s, b, blocks, hits)
  let rest = orb ? drag(s, b.x, b.y, b.owner) : 1
  for (let n = 0; n < 4 && rest > 0.01; n++) {
    const dx = b.vx * rest,
      dy = b.vy * rest
    let t = 1.0001,
      nx = 0,
      ny = 0,
      index = -1
    for (let i = 0; i < blocks.length; i++) {
      const a = blocks[i]
      if (!a.w || (!stops(a) && (orb || b.vy <= 0))) continue
      const m = meet(a, n ? a : old[i].w ? old[i] : a, b.x, b.y, dx, dy, w.r)
      if (!m || m.t >= t || (!stops(a) && (m.ny > -0.7 || b.y + w.r > a.y + 6))) continue
      t = m.t
      nx = m.nx
      ny = m.ny
      index = i
    }
    for (const [u, ex, ey] of [
      [dx < 0 ? (w.r - b.x) / dx : dx > 0 ? (1280 - w.r - b.x) / dx : Infinity, -Math.sign(dx), 0],
      [dy < 0 ? (72 + w.r - b.y) / dy : Infinity, 0, 1],
    ])
      if (u >= 0 && u < t) {
        t = u
        nx = ex
        ny = ey
        index = -2
      }
    for (const p of guards) {
      if (p.id === b.owner) continue
      const u = parry(p, b.x, b.y, dx, dy)
      if (u <= 1 && u <= t) {
        b.x += dx * u
        b.y += dy * u
        turned(s, b, p, Math.max(11, Math.hypot(b.vx, b.vy)))
        return true
      }
    }
    if (orb)
      for (const p of foes) {
        if (p.id === b.owner || !p.hp) continue
        const u = trace(b.x, b.y, dx, dy, p.x - 16 - w.r, p.y - 45 - w.r, 32 + w.r * 2, 45 + w.r * 2)
        if (u > 1 || u > t) continue
        b.x += dx * u
        b.y += dy * u
        return burst(s, b, blocks, hits)
      }
    const u = Math.min(1, t)
    b.x += dx * u
    b.y += dy * u
    if (t > 1) break
    b.x += nx * 0.4
    b.y += ny * 0.4
    rest *= 1 - u
    // Against the surface as it moves, so a lift throws a grenade up.
    const a = index >= 0 ? blocks[index] : undefined,
      o = index >= 0 ? old[index] : undefined,
      mx = a && o?.w ? clamp(a.x - o.x, -8, 8) : 0,
      my = a && o?.w ? clamp(a.y - o.y, -8, 8) : 0,
      into = (b.vx - mx) * nx + (b.vy - my) * ny
    if (into >= 0) continue
    const bouncy = orb ? 1 : into > -1.4 ? 0 : grenade.bounce
    b.vx -= (1 + bouncy) * into * nx
    b.vy -= (1 + bouncy) * into * ny
    if (!orb) {
      // Only the part along the surface is slowed.
      const along = -b.vx * ny + b.vy * nx,
        cut = along * (1 - (into > -1.4 ? 0.96 : grenade.slide))
      b.vx += cut * ny
      b.vy -= cut * nx
    }
    if (into < -1.4) effect(s, b, 'bounce', Math.round(-into), b.owner, Math.atan2(ny, nx), b.gun)
    if (a) {
      if (a.free && index >= 0) shove(s, index, b.x, b.y, b.vx * 0.08, b.vy * 0.08, b.owner)
      if (orb) breakable(s, a, index, 20, -1, b.x, b.y, Math.atan2(-ny, -nx), b.owner)
    }
    if (orb && (b.state = (b.state ?? 0) + 1) > spell.orb.bounces) return burst(s, b, blocks, hits)
  }
  if (!orb) b.vy = Math.min(16, b.vy + w.drop)
  if (b.y > 740) return orb ? burst(s, b, blocks, hits) : false
  if (orb && s.zones.length && core(s, b.x, b.y)) return burst(s, b, blocks, hits)
  return true
}
