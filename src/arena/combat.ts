import { balance } from './balance.ts'
import { blade, contact } from './strike.ts'
export { pickups } from './drops.ts'
import { effect, equip, FIRE, random, RELOAD, type Match, type Monster, type Player } from './model.ts'
import { stops, type Block } from './maps.ts'
import { weapons } from './weapons.ts'
import { clamp, trace } from './move.ts'

type Target = Player | Monster
export type Hit = { target: Target; source: number; amount: number; kick: number; cause: string }
export function hurt(s: Match, hits: Hit[]) {
  for (let { target: p, source, amount, kick, cause } of hits) {
    if (!p.hp) continue
    if ('slot' in p && p.shield && cause !== 'Fall' && cause !== 'Tide') {
      const n = Math.min(amount, p.shield)
      p.shield -= n
      if (!p.shield) p.bonus = p.bonusUntil = 0
      effect(s, p, 'impact', 0, p.id)
      if (n === amount) continue
      amount -= n
    }
    const dealer = s.players.find((a) => a.id === source),
      damage = Math.min(p.hp, amount)
    p.hp -= damage
    p.hurt = 9
    effect(s, p, 'hit', damage, source)
    if (cause === weapons[3].name) effect(s, p, 'precision', damage, source)
    if ('slot' in p) p.flinch = Math.sign(kick)
    if (!('slot' in p)) {
      if (!p.hp) effect(s, p, 'kill', -1 - p.kind)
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
      p.dy = Math.min(p.dy, -2)
    }
    if (!p.hp) {
      const killer = p.credit ? s.players.find((a) => a.id === p.attacker) : undefined
      if (killer) killer.kills++
      p.dead = 32
      effect(s, p, 'kill', p.skin, p.id)
      equip(p, 0)
      p.bonus = p.shield = p.bonusUntil = p.until = 0
      s.feedAt.unshift(s.t)
      s.feedAt.length = Math.min(3, s.feedAt.length)
      s.feed.unshift((killer ? 'P' + (killer.slot + 1) + '  /  ' : '') + cause + '  ›  P' + (p.slot + 1))
      s.feed.length = Math.min(3, s.feed.length)
    }
  }
}
function breakable(s: Match, b: Block, i: number, d: number) {
  if (b.kind === 'crate' && !s.broken.includes(i)) {
    s.wear[i] = (s.wear[i] || 0) + d
    if (s.wear[i] >= balance.crate) s.broken.push(i)
  }
}
export function sight(blocks: Block[], x: number, y: number, dx: number, dy: number) {
  return blocks.every((b) => !stops(b) || trace(x, y, dx, dy, b.x, b.y, b.w, b.h) === Infinity)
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
      breakable(s, blocks[path.index], path.index, p.gun === 6 ? balance.crate : w.damage)
      effect(s, { x: path.x + path.dx, y: path.y + path.dy }, 'impact')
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
    equip(p, 0)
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
    effect(s, p, 'warning')
    return
  }
  fire(s, p, blocks, hits)
  if (p.gun === 1) p.heat = Math.min(40, p.heat + 10)
  if (w.burst > 1 && p.ammo) p.burst = 4
}
export function projectiles(s: Match, blocks: Block[], old: Block[], hits: Hit[]) {
  let kept = 0
  for (const b of s.bullets) {
    const w = weapons[b.gun],
      step = Math.min(b.left, w.speed + (b.left === w.range ? 31 : 0))
    const dx = (b.vx * step) / w.speed,
      dy = (b.vy * step) / w.speed
    let first = Infinity,
      index = -1,
      target: Target | undefined
    for (let i = 0; i < blocks.length; i++) {
      const a = blocks[i],
        o = old[i]
      if (!stops(a)) continue
      const t = trace(b.x, b.y, dx - a.x + o.x, dy - a.y + o.y, o.x, o.y, a.w, a.h)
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
    if (b.gun === 3) effect(s, b, 'trail', Math.round(step * Math.min(first, 1)), b.owner, Math.atan2(dy, dx))
    b.x += dx * Math.min(first, 1)
    b.y += dy * Math.min(first, 1)
    b.left -= step
    if (target) {
      const p = s.players.find((a) => a.id === b.owner)
      if (p) p.hits++
      hits.push({
        target,
        source: b.owner,
        amount: b.gun === 2 ? Math.round(w.damage * clamp(1.45 - (w.range - b.left) / w.range, 0.5, 1)) : w.damage,
        kick: w.kick * Math.sign(dx),
        cause: w.name,
      })
    } else if (index >= 0) {
      effect(s, b, 'impact')
      breakable(s, blocks[index], index, w.damage)
    } else if (b.left > 0 && b.x >= 0 && b.x <= 1280 && b.y >= 0 && b.y <= 720) s.bullets[kept++] = b
  }
  s.bullets.length = kept
}
