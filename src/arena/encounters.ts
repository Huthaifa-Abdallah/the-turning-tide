import { balance } from './balance.ts'
import { age } from './moments.ts'
import { ray } from './strike.ts'
import { effect, heart, overtime, radius, random, type Match, type Monster } from './model.ts'
import { solid, stages, type Block } from './maps.ts'
import { clamp, flat } from './shape.ts'
import { sight, type Hit } from './combat.ts'
import { seen } from './interact.ts'
export const monsterNames = ['Fang', 'Wisp', 'Golem']
export const trapBeat = (t: number, i: number) => (t + i * 135) % 270
export function dangers(s: Match, hits: Hit[]) {
  const [hx, hy] = heart(s),
    brink = stages[s.map].brink ?? 757
  // In a deciding round the tide never takes everybody at once: whoever has the most health left stays.
  const alive = s.players.filter((p) => p.hp).sort((a, b) => b.hp - a.hp),
    spared = s.leaders.length && alive.length > 1 && alive[0].hp > alive[1].hp ? alive[0] : undefined
  for (const c of s.clones)
    if (c.hp && c.y > brink) {
      c.hp = 0
      effect(s, c, 'poof', 2, c.id)
    }
  for (const p of s.players) {
    if (!p.hp) continue
    if (p.y > brink) hits.push({ target: p, amount: p.hp, source: 0, kick: 0, cause: 'Fall' })
    if (overtime(s) > 0 && s.t % 10 === 0 && (radius(s) === 0 || Math.hypot(p.x - hx, p.y - hy) > radius(s)) && !(p === spared && p.hp <= balance.tideDamage))
      hits.push({ target: p, amount: balance.tideDamage, source: 0, kick: 0, cause: 'Tide' })
    if (s.rules.hazards)
      stages[s.map].traps.forEach(([x, y], i) => {
        const beat = trapBeat(s.t, i)
        if (beat === 198 && p === s.players.find((a) => a.hp)) effect(s, { x, y }, 'warning')
        if (beat >= 252 && beat % 9 === 0 && Math.abs(x - p.x) < 44 && p.y > y - 58 && p.y <= y + 8)
          hits.push({ target: p, source: 0, amount: 16, kick: p.x < x ? -6 : 6, cause: 'Blades' })
      })
  }
}
function spawn(s: Match) {
  const kinds = stages[s.map].beasts ?? [0, 1, 2],
    kind = kinds[Math.floor(random(s) * kinds.length)]
  const doors = stages[s.map].starts.filter(
    ([x, y]) =>
      s.players.every((p) => !p.hp || Math.hypot(x - p.x, y - p.y) > 192) &&
      s.monsters.every((m) => Math.hypot(x - m.x, y - m.y) > 150),
  )
  if (!doors.length) {
    s.nextSpawn = s.t + 90
    return
  }
  const [x, y] = doors[Math.floor(random(s) * doors.length)]
  s.monsters.push({
    id: -++s.serial,
    x,
    y,
    kind,
    hp: [46, 32, 86][kind],
    hurt: 0,
    vx: 0,
    vy: 0,
    target: 0,
    lock: 0,
    warn: 66,
    start: 0,
    strike: 0,
    reach: 0,
    wind: 0,
    attack: 0,
    cd: 0,
    life: 1080,
    angle: 0,
  })
  s.nextSpawn = s.t + 420 + Math.floor(random(s) * 250)
  effect(s, { x, y }, 'warning')
}
function choose(s: Match, m: Monster, blocks: Block[]) {
  const all = seen(s),
    last = all.find((p) => p.id === m.target && p.hp)
  if (last && m.lock > 0) {
    m.lock--
    return last
  }
  let best = Infinity,
    target
  for (const p of all) {
    if (!p.hp) continue
    const dx = p.x - m.x,
      dy = p.y - m.y
    const cost =
      Math.hypot(dx, dy) +
      (m.kind === 1 ? 0 : Math.abs(dy) * 0.7) +
      (s.focus === p.id ? 165 : 0) +
      (sight(blocks, m.x, m.y - 22, dx, dy) ? 0 : 260)
    if (cost < best) {
      best = cost
      target = p
    }
  }
  if (target) {
    s.focus = m.target = target.id
    m.lock = 123
  }
  return target
}
// Ground-relative shock front ends at the first solid obstruction on each side.
export function shock(m: Monster, blocks: Block[]) {
  return [ray(blocks, m.x, m.y - 22, Math.PI, 118).dist, ray(blocks, m.x, m.y - 22, 0, 118).dist]
}
export function encounters(s: Match, blocks: Block[], hits: Hit[]) {
  if (!s.rules.monsters) return
  if (overtime(s) < -66 && s.t >= s.nextSpawn && s.monsters.length < 2) spawn(s)
  for (const m of s.monsters) {
    if (m.warn) {
      m.warn--
      continue
    }
    if (m.hurt) m.hurt--
    if (m.cd) m.cd--
    m.life--
    const p = (m.wind || m.attack ? seen(s).find((a) => a.id === m.target) : undefined) ?? choose(s, m, blocks)
    if (!p) continue
    const dx = p.x - m.x,
      dy = p.y - m.y,
      d = Math.hypot(dx, dy),
      fly = m.kind === 1,
      heavy = m.kind === 2
    if (m.wind) {
      if (--m.wind) continue
      m.attack = heavy ? 1 : Math.max(1, Math.ceil(m.reach / 11))
    }
    if (m.attack) {
      const reach = heavy ? 118 : Math.min(11, m.reach)
      const distance = heavy ? 0 : ray(blocks, m.x, m.y - 22, m.angle, reach, 15).dist
      m.x += Math.cos(m.angle) * distance
      m.y += Math.sin(m.angle) * distance
      m.reach -= distance
      const [left, right] = heavy ? shock(m, blocks) : [0, 0]
      let hit = false
      for (const a of seen(s)) {
        const x = a.x - m.x,
          y = a.y - m.y
        if (
          !a.hp ||
          !(heavy ? x >= -left && x <= right && Math.abs(y) < 30 : Math.hypot(x, y) <= 36) ||
          !sight(blocks, m.x, m.y - 22, x, y)
        )
          continue
        hits.push({
          target: a,
          amount: heavy ? 33 : fly ? 19 : 24,
          kick: x < 0 ? -7 : 7,
          source: 0,
          cause: monsterNames[m.kind],
        })
        hit = true
      }
      if (heavy) effect(s, { x: m.x + (right - left) / 2, y: m.y }, 'impact', (right + left) / 2)
      if (!--m.attack || hit || distance < reach) {
        m.attack = 0
        m.cd = 90
        m.vy = m.vx = 0
      }
      continue
    }
    if (m.cd > 64 || m.hurt > 5) continue
    m.angle = fly ? Math.atan2(dy, dx) : dx < 0 ? Math.PI : 0
    const clear = !s.moment || (age(s) > 30 && !(s.map === 1 && age(s) > 110 && age(s) < 210))
    if (
      !m.cd &&
      clear &&
      d < (fly ? 264 : heavy ? 109 : 149) &&
      (fly || (Math.abs(dy) < 30 && m.vy === 0)) &&
      sight(blocks, m.x, m.y - 22, dx, dy)
    ) {
      m.wind = warnings[m.kind]
      m.start = s.t
      m.strike = ++s.serial
      const length = fly ? Math.min(264, d + 20) : 165
      m.reach = heavy ? 118 : ray(blocks, m.x, m.y - 22, m.angle, length, 15).dist
      m.reach = heavy ? 118 : Math.min(m.reach, traceEdge(m))
      effect(s, m, 'danger', m.kind)
      continue
    }
    const speed = heavy ? 1.35 : 2.6
    m.vx = fly ? Math.cos(m.angle) * speed : Math.sign(dx) * speed
    if (fly) m.vy = clamp((dy + Math.sin(s.t * 0.08) * 32 - 80) * 0.05, -3, 3)
    else m.vy = Math.min(14, m.vy + 0.5)
    const y = m.y
    m.x = clamp(m.x + m.vx, 17, 1263)
    const ground = blocks.map((b) => flat(b, m.x))
    for (const b of ground) {
      if (!b.w || !solid(b) || m.x + 16 <= b.x || m.x - 16 >= b.x + b.w || y <= b.y || y - 42 >= b.y + b.h) continue
      m.x = m.vx > 0 ? b.x - 16 : b.x + b.w + 16
      if (!m.attack) m.vy = fly ? -3 : -11
    }
    m.y = Math.max(112, m.y + m.vy)
    for (const b of ground) {
      if (!b.w || m.x + 16 <= b.x || m.x - 16 >= b.x + b.w) continue
      if (y <= b.y && m.y >= b.y && (solid(b) || (!fly && dy < 60))) {
        m.y = b.y
        m.vy = !fly && !m.attack && dy < -55 ? -13 : 0
      } else if (solid(b) && y - 42 >= b.y + b.h && m.y - 42 < b.y + b.h) {
        m.y = b.y + b.h + 42
        m.vy = 0
      }
    }
  }
}
export const warnings = [27, 35, 45]
function traceEdge(m: Monster) {
  const x = Math.cos(m.angle),
    y = Math.sin(m.angle)
  return Math.max(
    0,
    Math.min(
      x < 0 ? (17 - m.x) / x : (1263 - m.x) / (x || 1e-6),
      y < 0 ? (112 - m.y) / y : (675 - m.y) / (y || 1e-6),
    ),
  )
}
