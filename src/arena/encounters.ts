import { effect, overtime, radius, random, type Match, type Monster } from './model.ts'
import { solid, stages, type Block } from './maps.ts'
import { clamp } from './move.ts'
import { sight, type Hit } from './combat.ts'
export const monsterNames = ['Fang', 'Wisp', 'Golem']
export const trapBeat = (t: number, i: number) => (t + i * 135) % 270
export function dangers(s: Match, hits: Hit[]) {
  for (const p of s.players) {
    if (!p.hp) continue
    if (p.y > 757) hits.push({ target: p, amount: 100, source: 0, kick: 0, cause: 'Fall' })
    if (overtime(s) > 0 && s.t % 10 === 0 && (radius(s) === 0 || Math.hypot(p.x - 640, p.y - 388) > radius(s)))
      hits.push({ target: p, amount: 8, source: 0, kick: 0, cause: 'Tide' })
    if (s.rules.hazards)
      stages[s.map].traps.forEach(([x, y], i) => {
        const beat = trapBeat(s.t, i)
        if (beat === 198 && p === s.players.find((a) => a.hp)) effect(s, { x, y }, 'warning')
        if (beat >= 252 && beat % 9 === 0 && Math.abs(x - p.x) < 44 && p.y > y - 58 && p.y <= y + 8)
          hits.push({ target: p, source: 0, amount: 12, kick: p.x < x ? -6 : 6, cause: 'Blades' })
      })
  }
}
function spawn(s: Match) {
  const kind = Math.floor(random(s) * 3)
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
  const last = s.players.find((p) => p.id === m.target && p.hp)
  if (last && m.lock > 0) {
    m.lock--
    return last
  }
  let best = Infinity,
    target
  for (const p of s.players) {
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
    const p = choose(s, m, blocks)
    if (!p) continue
    const dx = p.x - m.x,
      dy = p.y - m.y,
      d = Math.hypot(dx, dy),
      fly = m.kind === 1,
      heavy = m.kind === 2
    if (m.wind) {
      if (!--m.wind) m.attack = heavy ? 1 : fly ? 24 : 15
      else continue
    }
    if (!m.attack) {
      m.angle = Math.atan2(dy, dx)
      if (!m.cd && d < (fly ? 264 : heavy ? 109 : 149) && sight(blocks, m.x, m.y - 22, dx, dy)) {
        m.wind = heavy ? 44 : fly ? 33 : 23
        effect(s, m, 'warning')
        continue
      }
    }
    const speed = m.attack ? (heavy ? 0 : 11) : heavy ? 1.35 : 2.6
    m.vx = fly ? Math.cos(m.angle) * speed : Math.sign(m.attack ? Math.cos(m.angle) : dx) * speed
    if (fly) m.vy = m.attack ? Math.sin(m.angle) * speed : clamp((dy + Math.sin(s.t * 0.08) * 32 - 80) * 0.05, -3, 3)
    else m.vy = Math.min(14, m.vy + 0.5)
    const y = m.y
    m.x = clamp(m.x + m.vx, 17, 1263)
    for (const b of blocks) {
      if (!b.w || !solid(b) || m.x + 16 <= b.x || m.x - 16 >= b.x + b.w || y <= b.y || y - 42 >= b.y + b.h) continue
      m.x = m.vx > 0 ? b.x - 16 : b.x + b.w + 16
      if (!m.attack) m.vy = fly ? -3 : -11
    }
    m.y = Math.max(112, m.y + m.vy)
    for (const b of blocks) {
      if (!b.w || m.x + 16 <= b.x || m.x - 16 >= b.x + b.w) continue
      if (y <= b.y && m.y >= b.y && (solid(b) || (!fly && dy < 60))) {
        m.y = b.y
        m.vy = !fly && !m.attack && dy < -55 ? -13 : 0
      } else if (solid(b) && y - 42 >= b.y + b.h && m.y - 42 < b.y + b.h) {
        m.y = b.y + b.h + 42
        m.vy = 0
      }
    }
    if (m.attack) {
      let hit = false
      for (const a of s.players) {
        if (
          a.hp &&
          Math.hypot(a.x - m.x, a.y - m.y) < (heavy ? 118 : 40) &&
          sight(blocks, m.x, m.y - 22, a.x - m.x, a.y - m.y)
        ) {
          hits.push({
            target: a,
            amount: heavy ? 26 : fly ? 14 : 18,
            kick: a.x < m.x ? -7 : 7,
            source: 0,
            cause: monsterNames[m.kind],
          })
          hit = true
        }
      }
      if (!--m.attack || hit) {
        m.attack = 0
        m.cd = 90
        m.vy = 0
        if (heavy) effect(s, m, 'impact', 118)
      }
    }
  }
}
