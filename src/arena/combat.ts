import { effect, equip, FIRE, prize, random, RELOAD, TAKE, type Match, type Monster, type Player } from './model.ts'
import { stops, type Block } from './maps.ts'
import { weapons } from './weapons.ts'
import { clamp, trace } from './move.ts'

type Target = Player | Monster
export type Hit = { target: Target; source: number; amount: number; kick: number; cause: string }
export function hurt(s: Match, hits: Hit[]) {
  for (const { target: p, source, amount, kick, cause } of hits) {
    if (!p.hp) continue
    const dealer = s.players.find((a) => a.id === source),
      damage = Math.min(p.hp, amount)
    p.hp -= damage
    p.hurt = 9
    effect(s, p, 'hit', damage)
    if (!('slot' in p)) {
      if (!p.hp) effect(s, p, 'kill')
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
      effect(s, p, 'kill')
      s.feed.unshift((killer ? 'P' + (killer.slot + 1) + '  /  ' : '') + cause + '  ›  P' + (p.slot + 1))
      s.feed.length = Math.min(3, s.feed.length)
    }
  }
}
export function pickups(s: Match, buttons: Map<number, number>) {
  for (const [i, item] of s.items.entries()) {
    if (item.wait) {
      if (!--item.wait && item.gun >= 0) item.gun = prize(s, i)
      continue
    }
    let best = Infinity,
      win: Player | undefined
    // Nearest center, then rotating priority for exact ties.
    for (let j = 0; j < s.players.length; j++) {
      const p = s.players[(s.t + s.round + j) % s.players.length]
      if (!p.hp || !(buttons.get(p.id)! & TAKE) || p.wind || (item.gun < 0 && p.hp >= 100)) continue
      const d = (p.x - item.x) ** 2 + (p.y - item.y) ** 2
      if (d <= 49 ** 2 && d < best) {
        best = d
        win = p
      }
    }
    if (!win) continue
    if (item.gun < 0) {
      const hp = Math.min(25, 100 - win.hp)
      win.hp += hp
      effect(s, win, 'heal', hp)
    } else {
      equip(win, item.gun)
      win.cd = Math.max(win.cd, 10)
      effect(s, win, 'item', item.gun)
    }
    item.wait = (item.gun < 0 ? 990 : 660) + (s.rules.party ? Math.floor(random(s) * 241) : 0)
  }
}
function breakable(s: Match, b: Block, i: number, d: number) {
  if (b.kind === 'crate' && !s.broken.includes(i)) {
    s.wear[i] = (s.wear[i] || 0) + d
    if (s.wear[i] >= 70) s.broken.push(i)
  }
}
export function sight(blocks: Block[], x: number, y: number, dx: number, dy: number) {
  return blocks.every((b) => !stops(b) || trace(x, y, dx, dy, b.x, b.y, b.w, b.h) === Infinity)
}
function swing(s: Match, p: Player, blocks: Block[], hits: Hit[]) {
  const w = weapons[p.gun]
  const within = (dx: number, dy: number) => {
    const d = Math.hypot(dx, dy)
    return d <= w.range && (d < 16 || dx * Math.cos(p.angle) + dy * Math.sin(p.angle) >= d * Math.cos(w.spread))
  }
  let contact = false
  function check(a: Target) {
    if (!a.hp || p === a || ('warn' in a && a.warn)) return
    const dx = a.x - p.x,
      dy = a.y - p.y
    if (within(dx, dy) && sight(blocks, p.x, p.y - 22, dx, dy)) {
      hits.push({ target: a, source: p.id, amount: w.damage, kick: Math.sign(dx) * w.kick, cause: w.name })
      contact = true
    }
  }
  s.players.forEach(check)
  s.monsters.forEach(check)
  blocks.forEach((b, i) => {
    if (b.w && b.kind === 'crate' && within(b.x + b.w / 2 - p.x, b.y + 22 - p.y + 22)) breakable(s, b, i, w.damage)
  })
  if (contact) p.hits++
}
function fire(s: Match, p: Player, blocks: Block[], hits: Hit[]) {
  const w = weapons[p.gun]
  p.flash = w.speed ? 5 : 10
  effect(s, p, 'fire', p.gun, p.id)
  p.shots += w.pellets
  if (!w.speed) {
    swing(s, p, blocks, hits)
    return
  }
  p.ammo--
  for (let n = 0; n < w.pellets && s.bullets.length < 96; n++) {
    const a = p.angle + w.spread * (w.pellets > 1 ? (2 * n) / (w.pellets - 1) - 1 : w.spread ? random(s) * 2 - 1 : 0)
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
function reload(p: Player) {
  const w = weapons[p.gun]
  if (!p.reserve) {
    if (!p.ammo && w.speed) equip(p, 0)
    return
  }
  if (p.ammo < w.capacity) p.reload = w.reload
}
export function weaponStep(s: Match, p: Player, bits: number, blocks: Block[], hits: Hit[]) {
  if (p.flash) p.flash--
  if (p.cd > 0) p.cd--
  else if (!(bits & FIRE)) p.cd = 0
  if (p.wind) {
    if (!--p.wind) fire(s, p, blocks, hits)
    return
  }
  if (p.burst) {
    if (!--p.burst) {
      fire(s, p, blocks, hits)
      if (p.ammo && p.ammo % 3 === 1) p.burst = 4
    }
    return
  }
  if (p.reload) {
    if (!--p.reload) {
      const n = Math.min(weapons[p.gun].capacity - p.ammo, p.reserve < 0 ? 100 : p.reserve)
      p.ammo += n
      if (p.reserve > 0) p.reserve -= n
    }
    return
  }
  const w = weapons[p.gun]
  if ((bits & RELOAD || !p.ammo) && w.speed && p.ammo < w.capacity && p.cd <= 0) {
    reload(p)
    return
  }
  if (!(bits & FIRE) || p.cd > 0) return
  p.cd = Math.max(-0.9, p.cd) + w.interval
  if (w.wind) {
    p.wind = w.wind
    effect(s, p, 'warning')
    return
  }
  fire(s, p, blocks, hits)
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
    b.x += dx * Math.min(first, 1)
    b.y += dy * Math.min(first, 1)
    b.left -= step
    if (target) {
      const p = s.players.find((a) => a.id === b.owner)
      if (p) p.hits++
      hits.push({ target, source: b.owner, amount: w.damage, kick: w.kick * Math.sign(dx), cause: w.name })
    } else if (index >= 0) {
      effect(s, b, 'impact')
      breakable(s, blocks[index], index, w.damage)
    } else if (b.left > 0 && b.x >= 0 && b.x <= 1280 && b.y >= 0 && b.y <= 720) s.bullets[kept++] = b
  }
  s.bullets.length = kept
}
