import { balance, chip, punch } from './balance.ts'
import { blastBodies, bodyOf, lose, shove, wake } from './rigid.ts'
import { blade, contact } from './strike.ts'
export { pickups } from './drops.ts'
import { effect, equip, FIRE, random, RELOAD, type Match, type Monster, type Player } from './model.ts'
import { stages, stops, type Block } from './maps.ts'
import { push, toss, weapons } from './weapons.ts'
import { drag } from './power.ts'
import { cast, clamp, trace } from './shape.ts'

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
}
export function hurt(s: Match, hits: Hit[]) {
  for (let { target: p, source, amount, kick, cause, angle, pop, stun } of hits) {
    const way = angle ?? (kick < 0 ? Math.PI : 0)
    if (!p.hp) continue
    if ('slot' in p && p.shield && cause !== 'Fall' && cause !== 'Tide') {
      const n = Math.min(amount, p.shield)
      p.shield -= n
      if (!p.shield) p.bonus = p.bonusUntil = 0
      effect(s, p, 'impact', 0, p.id, way, p.id)
      if (n === amount) continue
      amount -= n
    }
    const dealer = s.players.find((a) => a.id === source),
      damage = Math.min(p.hp, amount)
    p.hp -= damage
    p.hurt = 9
    effect(s, p, 'hit', damage, source, way, p.id)
    if (cause === weapons[3].name) effect(s, p, 'precision', damage, source)
    if ('slot' in p) p.flinch = Math.sign(kick)
    if (!('slot' in p)) {
      if (!p.hp) effect(s, p, 'kill', -1 - p.kind, source, way, p.id)
      continue
    }
    if (dealer) {
      dealer.damage += damage
      p.attacker = dealer.id
      p.credit = 240
    }
    if (kick) {
      p.dash = 0
      p.dx = clamp(p.dx + kick, -11, 11)
      p.dy = Math.min(p.dy, pop ? -pop : -2)
    }
    if (stun) {
      p.stun = stun
      p.wind = p.burst = 0
    }
    if (!p.hp) {
      const killer = p.credit ? s.players.find((a) => a.id === p.attacker) : undefined
      if (killer) killer.kills++
      p.dead = 32
      effect(s, p, 'kill', p.skin, p.id, way, p.id)
      p.cast = p.stun = 0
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
      if (a === p || !a.hp || ('warn' in a && a.warn) || p.struck.includes(a.id) || !contact(path, a)) return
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
    s.players.forEach(test)
    s.monsters.forEach(test)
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
  p.dx = clamp(p.dx - Math.cos(p.angle) * push[p.gun], -11, 11)
  const lift = Math.sin(p.angle) * push[p.gun]
  if (p.ground < 0) p.dy = clamp(p.dy - lift, -12.4, 15)
  else shove(s, p.ground, p.x, p.y, -Math.cos(p.angle) * push[p.gun] * 0.6, 0)
  if (!p.ammo && p.reserve) p.reload = w.reload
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
    })
  }
}
export function expire(p: Player, t: number) {
  if (p.bonus && p.bonusUntil <= t) p.shield = p.bonus = p.bonusUntil = 0
  if (p.gun && t >= p.until && !p.active && !p.burst && !(p.gun === 3 && p.wind > 0 && p.wind <= 4)) {
    equip(p, 0)
  }
}
export function weaponStep(s: Match, p: Player, bits: number, blocks: Block[], hits: Hit[]) {
  if (p.flash) p.flash--
  if (p.cd > 0) p.cd--
  if (p.heat) p.heat--
  if (p.queued) p.queued--
  if (bits & FIRE && Math.max(p.cd, p.reload) <= balance.tap) p.queued = balance.tap + 1
  if (p.active) {
    if (--p.active) swing(s, p, blocks, hits)
    else expire(p, s.t)
    return
  }
  if (p.wind) {
    if (!--p.wind) {
      fire(s, p, blocks, hits)
      expire(p, s.t)
    }
    return
  }
  if (p.burst) {
    if (!--p.burst) {
      fire(s, p, blocks, hits)
      if (p.ammo && p.ammo % 3 === 1) p.burst = 4
      expire(p, s.t)
    }
    return
  }
  const w = weapons[p.gun]
  if (w.speed && !p.ammo && !p.reserve) {
    // Keep holding fire and the empty gun itself becomes the last shot.
    if (!(bits & FIRE)) equip(p, 0)
    else if (p.cd <= 0) hurl(s, p)
    return
  }
  if (p.reload) {
    if (--p.reload) return
    const n = Math.min(w.capacity - p.ammo, p.reserve < 0 ? w.capacity : p.reserve)
    p.ammo += n
    if (p.reserve > 0) p.reserve -= n
  } else if (w.speed && p.reserve && p.ammo < w.capacity && (bits & RELOAD || !p.ammo)) {
    p.reload = w.reload
    return
  }
  if (p.cd > 0 || (!(bits & FIRE) && !p.queued)) return
  p.cd = w.interval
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
export function projectiles(s: Match, blocks: Block[], old: Block[], hits: Hit[]) {
  let kept = 0
  for (const b of s.bullets) {
    const w = weapons[b.gun],
      speed = b.thrown ? Math.hypot(b.vx, b.vy) || 1 : w.speed,
      slow = drag(s, b.x, b.y, b.owner),
      step = Math.min(b.left, speed * slow + (!b.thrown && b.left === w.range ? 31 : 0))
    const dx = (b.vx * step) / speed,
      dy = (b.vy * step) / speed
    let first = Infinity,
      index = -1,
      target: Target | undefined
    for (let i = 0; i < blocks.length; i++) {
      const a = blocks[i],
        o = old[i]
      if (!stops(a)) continue
      const t = cast(a, o, b.x, b.y, dx, dy)
      if (t < first) {
        index = i
        first = t
      }
    }
    function test(p: Target) {
      if (!p.hp || ('warn' in p && p.warn) || p.id === b.owner) return
      const width = 'kind' in p && p.kind === 2 ? 24 : 16
      const t = trace(b.x, b.y, dx, dy, p.x - width, p.y - 45, width * 2, 45)
      if (t < first) {
        target = p
        first = t
      }
    }
    s.players.forEach(test)
    s.monsters.forEach(test)
    let guard: Player | undefined
    for (const p of s.players) {
      if (p.id === b.owner || !parrying(p)) continue
      const t = parry(p, b.x, b.y, dx, dy)
      if (t <= 1 && t <= first) {
        first = t
        guard = p
      }
    }
    if (guard) {
      b.x += dx * first
      b.y += dy * first
      b.owner = guard.id
      b.vx = Math.cos(guard.angle) * speed
      b.vy = Math.sin(guard.angle) * speed
      b.left = (b.thrown ? toss.range : w.range) * 0.8
      effect(s, b, 'parry', b.gun, guard.id, guard.angle, guard.id)
      s.bullets[kept++] = b
      continue
    }
    if (b.gun === 3 && !b.thrown) effect(s, b, 'trail', Math.round(step * Math.min(first, 1)), b.owner, Math.atan2(dy, dx))
    b.x += dx * Math.min(first, 1)
    b.y += dy * Math.min(first, 1)
    b.left -= step
    if (target) {
      const p = s.players.find((a) => a.id === b.owner)
      if (p && !b.thrown) p.hits++
      if (b.thrown)
        hits.push({
          target,
          source: b.owner,
          amount: toss.damage,
          kick: toss.kick * Math.sign(dx),
          cause: 'Thrown ' + w.name,
          angle: Math.atan2(dy, dx),
          stun: toss.stun,
        })
      else hits.push({
        target,
        source: b.owner,
        angle: Math.atan2(dy, dx),
        amount: b.gun === 2 ? Math.round(w.damage * clamp(1.45 - (w.range - b.left) / w.range, 0.5, 1)) : w.damage,
        kick: w.kick * Math.sign(dx),
        cause: w.name,
      })
    } else if (index >= 0) {
      effect(s, b, 'impact', 0, b.owner, Math.atan2(dy, dx))
      breakable(s, blocks[index], index, b.thrown ? toss.damage : w.damage, b.gun, b.x, b.y, Math.atan2(dy, dx), b.owner)
    } else if (b.left > 0 && b.x >= 0 && b.x <= 1280 && b.y >= 0 && b.y <= 720) {
      if (b.thrown) b.vy += toss.drop
      s.bullets[kept++] = b
    }
  }
  s.bullets.length = kept
}
