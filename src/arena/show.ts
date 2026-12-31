import { weapons } from './weapons.ts'
import { reach, HOOK } from './power.ts'
import { solid, stages, type Block } from './maps.ts'
import { colors, type Event, type Match, type Player } from './model.ts'
import { animate, body, recoil, type Body } from './rig.ts'
import { muzzle, suits } from './figure.ts'
import { clamp } from './move.ts'
import { blade } from './strike.ts'
import { themes, view as look } from './palette.ts'
import type { Scar } from './props.ts'
import { shotOf, LASER, beam } from './laser.ts'

// What the audience sees and the match never hears about: bodies between frames, sparks, light, camera and the last
// blow of a round. One Show belongs to one canvas. Nothing here writes to a Match or uses its random numbers.
export type Fx = Event & { at: number }
export type Bit = {
  kind: number
  x: number
  y: number
  vx: number
  vy: number
  life: number
  full: number
  size: number
  spin: number
  turn: number
  fall: number
  drag: number
  color: string
}
export const SPARK_LINE = 0,
  PUFF = 1,
  SHARD = 2,
  GLOW = 3,
  RING = 4,
  CASE = 5,
  STAR = 6
export type Light = { x: number; y: number; r: number; life: number; full: number; color: string }
export type Corpse = { b: Body; x: number; y: number; vx: number; vy: number; turn: number; spin: number; age: number; slot: number }
export type Loose = { gun: number; x: number; y: number; vx: number; vy: number; turn: number; spin: number; age: number }
export type Number_ = { x: number; y: number; vx: number; value: string; color: string; size: number; age: number }
export type Slash = { b: Body; gun: number; from: number; to: number; r: number; age: number; face: number; x: number; y: number }
export type Finale = { at: number; x: number; y: number; victim: number }
const LIMIT = 400
export type Show = {
  now: number
  t: number
  dt: number
  bodies: Map<number, Body>
  bits: Bit[]
  live: number
  lights: Light[]
  corpses: Corpse[]
  loose: Loose[]
  numbers: Number_[]
  slashes: Slash[]
  seen: WeakSet<object>
  trauma: number
  sx: number
  sy: number
  cam: { x: number; y: number; z: number }
  finale: Finale | null
  resultAt: number
  epoch: number
  phase: string
  energy: number
  drive: number
  alive: number
  banner: { text: string; sub: string; at: number } | null
  rest: number
  calm: boolean
  scars: Map<number, Scar[]> // Where the ice was hit, in the frame of each block.
  mark: { at: number; kill: boolean } | null // The last hit of the followed fighter, for the crosshair.
  dust: string
  blocks: Block[]
}
const make = (now: number): Show => ({
  now,
  t: 0,
  dt: 0,
  bodies: new Map(),
  bits: Array.from({ length: LIMIT }, () => ({
    kind: 0,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    life: 0,
    full: 1,
    size: 1,
    spin: 0,
    turn: 0,
    fall: 0,
    drag: 0,
    color: '#fff',
  })),
  live: 0,
  lights: [],
  corpses: [],
  loose: [],
  numbers: [],
  slashes: [],
  seen: new WeakSet(),
  trauma: 0,
  sx: 0,
  sy: 0,
  cam: { x: 640, y: 360, z: 1 },
  finale: null,
  resultAt: 0,
  epoch: -1,
  phase: '',
  energy: 0,
  drive: 0,
  alive: 0,
  banner: null,
  rest: 0,
  calm: false,
  scars: new Map(),
  mark: null,
  dust: '#b9c6e2',
  blocks: [],
})
const shows = new WeakMap<object, Show>()
export const showOf = (canvas: object) => shows.get(canvas)
const pick = (a: number, b: number) => a + Math.random() * (b - a)
export function bit(h: Show, v: Partial<Bit> & { kind: number; x: number; y: number; life: number }) {
  if (h.live >= LIMIT) return
  const q = h.bits[h.live++]
  q.kind = v.kind
  q.x = v.x
  q.y = v.y
  q.vx = v.vx ?? 0
  q.vy = v.vy ?? 0
  q.life = q.full = v.life
  q.size = v.size ?? 3
  q.spin = v.spin ?? 0
  q.turn = v.turn ?? 0
  q.fall = v.fall ?? 0
  q.drag = v.drag ?? 2
  q.color = v.color ?? '#fff3d4'
}
// A fan of bits thrown along an angle. Speeds are in pixels per second.
function spray(h: Show, n: number, x: number, y: number, angle: number, wide: number, speed: number, v: Partial<Bit> & { kind: number; life: number }) {
  n = Math.round(n * (look.particles / 100) * 0.8)
  for (let i = 0; i < n; i++) {
    const a = angle + pick(-wide, wide),
      k = speed * pick(0.35, 1)
    bit(h, { ...v, x, y, vx: Math.cos(a) * k, vy: Math.sin(a) * k, life: v.life * pick(0.6, 1), size: (v.size ?? 3) * pick(0.65, 1.15), turn: pick(0, 6), spin: v.spin ? pick(-v.spin, v.spin) : 0 })
  }
}
export function glow(h: Show, x: number, y: number, r: number, color: string, life = 0.16) {
  if (h.lights.length < 10 && look.flashes) h.lights.push({ x, y, r: r * 0.7, life, full: life, color })
}
const jolt = (h: Show, amount: number) => (h.trauma = Math.min(1, h.trauma + amount))
export const pose = (h: Show, p: Player) => {
  let b = h.bodies.get(p.id)
  if (!b) {
    h.bodies.set(p.id, (b = body(p)))
    b.air = p.ground < 0
    b.hit = p.hurt
    // Settle into the state the fighter is already in, so a first frame is never a neutral pose.
    for (let i = 0; i < 6; i++) animate(b, p, 1 / 60, { blocks: [], won: false })
    if (p.active) b.clock = weapons[p.gun].active - p.active
  }
  return b
}
// The shot the player just asked for, shown before the server confirms it.
export function shoot(h: Show, p: { x: number; y: number }, b: Body | undefined, gun: number, angle: number) {
  const w = weapons[gun]
  if (b) recoil(b, gun)
  if (!w.speed || h.calm) return
  const dir = Math.cos(angle) < 0 ? -1 : 1,
    [x, y] = b ? muzzle(b, gun) : [p.x + Math.cos(angle) * 30, p.y - 22 + Math.sin(angle) * 30]
  const big = [12, 10, 23, 25, 0, 12][gun]
  bit(h, { kind: STAR, x: x + Math.cos(angle) * 5, y: y + Math.sin(angle) * 5, life: 0.055, size: big, turn: angle, color: w.color })
  glow(h, x, y, big * 5, w.color, 0.09)
  spray(h, gun === 2 ? 9 : gun === 3 ? 6 : 3, x, y, angle, gun === 2 ? 0.4 : 0.22, 430, { kind: SPARK_LINE, life: 0.16, size: 2, drag: 7, color: '#ffe9ad' })
  if (gun === 2 || gun === 3) spray(h, 5, x, y, angle, 0.5, 120, { kind: PUFF, life: 0.5, size: 8, drag: 4, color: '#c9d4ec' })
  if (gun !== 3) bit(h, { kind: CASE, x: x - Math.cos(angle) * 22, y: y - 5, vx: -dir * pick(60, 130), vy: pick(-250, -170), life: 0.7, size: gun === 2 ? 4 : 2.6, spin: 16, fall: 900, drag: 0.4, color: gun === 2 ? '#ff7d63' : '#ffcf5a' })
}
export function happen(h: Show, e: Fx, s: Match, view: number) {
  const v = e.type,
    calm = h.calm,
    angle = e.angle || 0,
    n = e.value || 0
  const target = h.bodies.get(e.target),
    source = h.bodies.get(e.owner)
  if (v === 'fire') {
    const p = s.players.find((a) => a.id === e.owner)
    if (p) shoot(h, p, source, n, angle)
    if (e.owner === view && [2, 3].includes(n)) jolt(h, 0.3)
  }
  if (v === 'crack') {
    const b = h.blocks[n]
    if (b?.w) {
      const list = h.scars.get(n) ?? []
      list.push({ x: clamp(e.x - b.x, 3, b.w - 3), y: clamp(e.y - b.y, 3, b.h - 3), r: 9 + Math.min(34, e.target * 0.36), turn: angle, kind: s.players.find((a) => a.id === e.owner)?.gun ?? 0 })
      if (list.length > 9) list.shift()
      h.scars.set(n, list)
    }
    if (!calm) spray(h, 3 + Math.min(9, e.target / 9), e.x, e.y, angle + Math.PI, 0.8, 240, { kind: SHARD, life: 0.5, size: 3.2, spin: 12, fall: 700, drag: 1, color: Math.random() > 0.5 ? '#8fd0d6' : '#e8f2f7' })
  }
  if (v === 'shatter') {
    const b = stages[s.map].blocks[n]
    h.scars.delete(n)
    jolt(h, 0.45)
    if (!calm && b) {
      // Shards come from the whole block and carry the direction of the last blow.
      const push = e.owner ? Math.cos(angle) * 190 : 0
      for (let k = 0; k < 26 * (look.particles / 100); k++)
        bit(h, { kind: SHARD, x: b.x + Math.random() * b.w, y: b.y + Math.random() * b.h, vx: pick(-150, 150) + push, vy: pick(-260, 60), life: pick(0.7, 1.3), size: pick(4, 11), spin: pick(-9, 9), turn: pick(0, 6), fall: 860, drag: 0.5, color: ['#4f97a4', '#7fc0c8', '#dcecf2'][k % 3] })
      for (let k = 0; k < 9 * (look.particles / 100); k++) bit(h, { kind: PUFF, x: b.x + Math.random() * b.w, y: b.y + 4, vx: pick(-70, 70), vy: pick(-60, 10), life: pick(0.5, 0.9), size: pick(8, 15), drag: 2, color: '#e3eef6' })
    }
  }
  if (v === 'thud') {
    if (n > 4) dust(h, e.x, e.y, Math.min(7, n / 2), 12)
    if (n > 9) jolt(h, 0.12)
  }
  if (v === 'hit') {
    if (e.owner === view && e.target !== view) h.mark = { at: h.now, kill: false }
    const heavy = clamp(n / 42, 0.12, 1),
      mine = e.owner === view || e.target === view
    if (target) {
      const p = s.players.find((a) => a.id === e.target)
      target.flash = 1
      target.tint = 1
      if (!calm) {
        target.jolt = 0.05 + heavy * 0.1
        target.hold = Math.max(target.hold, n <= 13 ? 0.014 : 0.03 + heavy * 0.06)
        // Only a blade stays in the target. A shooter is never frozen by a distant hit.
        if (source && p && weapons[s.players.find((a) => a.id === e.owner)?.gun ?? 0].speed === 0 && Math.hypot(source.x - e.x, source.y - e.y) < 190) source.hold = Math.max(source.hold, 0.03 + heavy * 0.05)
      }
    }
    const color = target ? suits[target.skin].light : '#ffd9a0'
    if (!calm) {
      spray(h, 3 + Math.round(heavy * 9), e.x, e.y - 24, angle, 0.55, 260 + heavy * 420, { kind: SPARK_LINE, life: 0.26, size: 2.4 + heavy, drag: 5, color: '#fff6dc' })
      spray(h, 2 + Math.round(heavy * 6), e.x, e.y - 24, angle, 0.9, 150 + heavy * 220, { kind: SHARD, life: 0.5, size: 3.4, spin: 12, fall: 620, drag: 1.2, color })
      bit(h, { kind: STAR, x: e.x - Math.cos(angle) * 8, y: e.y - 25, life: 0.07, size: 14 + heavy * 22, turn: angle, color: '#ffffff' })
      if (heavy > 0.55) {
        bit(h, { kind: RING, x: e.x, y: e.y - 24, life: 0.22, size: 46 + heavy * 20, color: '#fff1cf' })
        glow(h, e.x, e.y - 24, 130, '#ffd9a0', 0.13)
      }
    }
    jolt(h, (mine ? 0.2 : 0.07) + heavy * (mine ? 0.5 : 0.2))
    h.energy = Math.min(1, h.energy + heavy * 0.35)
    if (e.y < 700) h.numbers.push({ x: clamp(e.x + pick(-6, 6), 50, 1230), y: Math.max(96, e.y - 78), vx: Math.cos(angle) * 34, value: String(n), color: n >= 25 ? '#ffd45e' : e.target === view ? '#ff9c94' : '#fff6e6', size: 17 + heavy * 13, age: 0 })
  }
  if (v === 'impact') {
    if (n) {
      jolt(h, 0.4)
      dust(h, e.x, e.y, Math.min(16, n / 7), n)
    } else if (!calm) {
      spray(h, 4, e.x, e.y, angle + Math.PI, 0.9, 260, { kind: SPARK_LINE, life: 0.2, size: 2, drag: 5, color: '#ffe2a0' })
      spray(h, 2, e.x, e.y, angle + Math.PI, 0.7, 60, { kind: PUFF, life: 0.4, size: 5, drag: 3, color: '#93a5c8' })
    }
    if (target) bit(h, { kind: RING, x: e.x, y: e.y - 26, life: 0.24, size: 40, color: '#8ffcff' })
  }
  if (v === 'kill') {
    const beast = n < 0,
      fallen = s.players.find((a) => a.id === e.target)
    if (fallen && e.target !== view && fallen.attacker === view) h.mark = { at: h.now, kill: true }
    jolt(h, beast ? 0.35 : 0.75)
    h.energy = 1
    const color = beast ? '#ffb27a' : suits[n]?.base || '#ffd9a0'
    if (!calm) {
      spray(h, beast ? 12 : 22, e.x, e.y - 24, angle, beast ? 3 : 0.95, 620, { kind: SHARD, life: 0.9, size: 5, spin: 14, fall: 700, drag: 1.1, color })
      spray(h, 10, e.x, e.y - 24, angle, 0.7, 760, { kind: SPARK_LINE, life: 0.34, size: 3.4, drag: 4, color: '#fff6dc' })
      bit(h, { kind: RING, x: e.x, y: e.y - 24, life: 0.36, size: 110, color: '#fff6dc' })
      bit(h, { kind: RING, x: e.x, y: e.y - 24, life: 0.5, size: 70, color })
      glow(h, e.x, e.y - 24, 260, color, 0.3)
    }
    if (target && !beast) {
      h.bodies.delete(e.target)
      target.flash = 1
      target.hold = 0
      target.trail.length = 0
      const p = s.players.find((a) => a.id === e.target)
      h.corpses.push({ b: target, x: target.x, y: target.y, vx: Math.cos(angle) * 420, vy: -300 + Math.sin(angle) * 160, turn: 0, spin: (Math.cos(angle) < 0 ? -1 : 1) * 7.5, age: 0, slot: p?.slot ?? 0 })
      h.loose.push({ gun: target.held, x: target.x, y: target.y - 24, vx: Math.cos(angle) * 170, vy: -430, turn: 0, spin: 15, age: 0 })
      if (s.phase === 'result' && s.players.filter((a) => a.hp).length < 2) h.finale = { at: h.now, x: e.x, y: e.y - 24, victim: e.target }
    }
  }
  if (v === 'heal' || v === 'item' || v === 'power') {
    const color = v === 'heal' ? '#63ffd2' : v === 'item' ? weapons[n].color : '#ffe27a'
    bit(h, { kind: RING, x: e.x, y: e.y - 26, life: 0.34, size: 46, color })
    glow(h, e.x, e.y - 26, 120, color, 0.25)
    if (!calm) spray(h, 9, e.x, e.y - 14, -Math.PI / 2, 0.9, 190, { kind: GLOW, life: 0.6, size: 3.4, fall: -60, drag: 2.4, color })
    const b = source ?? [...h.bodies.values()].find((a) => Math.hypot(a.x - e.x, a.y - e.y) < 60)
    if (b) b.gesture = 0.26
    if (v === 'heal') h.numbers.push({ x: e.x, y: Math.max(96, e.y - 84), vx: 0, value: '+' + n, color: '#7dffd8', size: 20, age: 0 })
  }
  if (v === 'parry') {
    jolt(h, 0.45)
    bit(h, { kind: RING, x: e.x, y: e.y, life: 0.26, size: 62, color: '#ffffff' })
    bit(h, { kind: STAR, x: e.x, y: e.y, life: 0.12, size: 44, turn: angle, color: '#aef6ff' })
    glow(h, e.x, e.y, 190, '#aef6ff', 0.2)
    if (!calm) spray(h, 14, e.x, e.y, angle, 0.8, 620, { kind: SPARK_LINE, life: 0.32, size: 2.8, drag: 5, color: '#d8fbff' })
    if (source) source.hold = Math.max(source.hold, calm ? 0 : 0.07)
    h.numbers.push({ x: e.x, y: Math.max(96, e.y - 40), vx: 0, value: 'PARRY', color: '#aef6ff', size: 22, age: 0 })
  }
  if (v === 'throw' && source) source.gesture = 0.26
  if (v === 'ability') {
    const color = suits[n]?.light || '#fff'
    bit(h, { kind: RING, x: e.x, y: e.y - 26, life: 0.3, size: 58, color })
    glow(h, e.x, e.y - 26, 105, color, 0.16)
    if (!calm) spray(h, 10, e.x, e.y - 20, angle + Math.PI, 0.8, 260, { kind: GLOW, life: 0.45, size: 4, drag: 3, color })
    if (source && n !== HOOK) source.gesture = 0.26
  }
  if (v === 'slam' || v === 'blast') {
    const color = v === 'slam' ? '#ff8f6b' : '#ffd45e'
    jolt(h, 0.6)
    h.energy = 1
    bit(h, { kind: RING, x: e.x, y: e.y - (v === 'slam' ? 8 : 0), life: 0.34, size: n || reach.orb, color })
    bit(h, { kind: RING, x: e.x, y: e.y - (v === 'slam' ? 8 : 0), life: 0.2, size: (n || 90) * 0.7, color: '#ffffff' })
    glow(h, e.x, e.y - 10, 220, color, 0.2)
    if (v === 'slam') dust(h, e.x, e.y, 16, n)
    else if (!calm) {
      spray(h, 20, e.x, e.y, 0, Math.PI, 520, { kind: SPARK_LINE, life: 0.4, size: 3.4, drag: 4, color: '#fff0b4' })
      spray(h, 12, e.x, e.y, 0, Math.PI, 210, { kind: GLOW, life: 0.6, size: 7, drag: 3, color })
    }
  }
  if (v === 'crate') {
    jolt(h, 0.25)
    if (!calm) {
      const way = e.owner ? angle : -Math.PI / 2
      spray(h, 10, e.x, e.y, way, 1.3, 430, { kind: SHARD, life: 0.95, size: 8, spin: 11, fall: 900, drag: 0.7, color: '#a8743f' })
      spray(h, 8, e.x, e.y, -Math.PI / 2, 1.7, 330, { kind: SHARD, life: 0.8, size: 5, spin: 15, fall: 900, drag: 0.8, color: '#d8ab6c' })
    }
    dust(h, e.x, e.y + 20, 8, 30)
  }
}
export function dust(h: Show, x: number, y: number, n: number, wide = 14) {
  if (h.calm) return
  n *= look.particles / 100
  for (let i = 0; i < n; i++) {
    const d = pick(-1, 1)
    bit(h, { kind: PUFF, x: x + d * wide * 0.5, y: y - 2, vx: d * (40 + wide * 1.4), vy: pick(-60, -10), life: pick(0.3, 0.55), size: pick(3, 7), drag: 4, color: h.dust })
  }
}
// Time runs normally except around the last blow of a round.
function pace(h: Show, s: Match) {
  if (!h.finale || h.calm || s.phase !== 'result') return 1
  const t = h.now - h.finale.at
  return t < 120 ? 0 : t < 1120 ? 0.3 : t < 1400 ? 0.3 + ((t - 1120) / 280) * 0.7 : 1
}
export const cardAt = (h: Show) => (h.finale && !h.calm ? h.finale.at + 1300 : h.resultAt + 350)
export type Shown = { p: Player; b: Body }
export function advance(canvas: object, s: Match, now: number, view: number, fx: Fx[], blocks: Block[], calm: boolean, shake: boolean) {
  let h = shows.get(canvas)
  if (!h || now < h.now || now - h.now > 1500) shows.set(canvas, (h = make(now)))
  const real = clamp((now - h.now) / 1000, 0, 0.05)
  h.now = now
  h.calm = calm
  h.blocks = blocks
  h.dust = themes[s.map]?.dust ?? '#b9c6e2'
  for (const i of h.scars.keys()) if (!s.wear[i]) h.scars.delete(i)
  if (h.epoch !== s.epoch || h.phase !== s.phase) {
    const fresh = s.phase === 'countdown'
    h.epoch = s.epoch
    h.phase = s.phase
    if (s.phase === 'result') h.resultAt = now
    else h.finale = null
    if (fresh) {
      h.bodies.clear()
      h.corpses.length = h.loose.length = h.numbers.length = h.slashes.length = h.lights.length = h.live = 0
      h.banner = null
      h.scars.clear()
      h.mark = null
      h.alive = 0
      h.trauma = 0
      h.cam = { x: 640, y: 360, z: 1 }
    }
    if (s.phase === 'live' && s.t < 90) h.banner = { text: 'FIGHT', sub: '', at: now }
  }
  // Bodies first, so an effect that starts this frame can find the one it belongs to.
  for (const p of s.players) if (p.hp) pose(h, p)
  for (const e of fx) {
    if (h.seen.has(e) || e.at > now) continue
    h.seen.add(e)
    if (now - e.at < 400) happen(h, e, s, view)
  }
  const alive = s.players.filter((p) => p.hp).length
  if (s.phase === 'live' && alive === 2 && h.alive > 2) h.banner = { text: 'LAST TWO', sub: 'One more to go', at: now }
  h.alive = alive
  const dt = real * pace(h, s)
  h.dt = dt
  h.t += dt
  h.energy *= Math.exp(-dt * 1.5)
  if (!calm) h.drive += dt * (1 + h.energy * 5)
  const shown: Shown[] = []
  for (const p of s.players) {
    if (!p.hp) {
      h.bodies.delete(p.id)
      continue
    }
    const b = pose(h, p)
    let q = p
    if (h.finale && !calm) {
      // The server has already moved on. Let the survivor catch up at the pace of the shot.
      const m = 1 - Math.exp(-dt * 14)
      q = { ...p, x: b.x + (p.x - b.x) * m, y: b.y + (p.y - b.y) * m }
    } else if (s.phase === 'countdown' && !calm) {
      const u = clamp((180 - s.frames - 14 - p.slot * 9) / 26, 0, 1)
      if (u < 1) q = { ...p, y: p.y - (1 - u * u) * 210, ground: -1, dy: 4 + u * 9 }
      if (u > 0 && u < 0.2 && b.squash.x === 0) glow(h, p.x, p.y - 26, 150, colors[p.slot], 0.4)
    }
    const falling = b.air,
      speed = b.dy,
      heading = b.dx ?? 0,
      resting = b.rested,
      dashing = b.trail.length
    animate(b, q, dt, { blocks, won: s.phase === 'result' && p.id === s.winner && now > cardAt(h) - 250 })
    if (dt && falling && !b.air && speed > 5) {
      dust(h, q.x, q.y, 3 + Math.min(6, speed * 0.5), 14)
      if (speed > 12 && p.id === view) jolt(h, 0.12)
    }
    if (dt && !falling && b.air && q.dy < -8) dust(h, q.x, q.y, 4, 10)
    // The second jump kicks off a small flat ring, so it is never mistaken for the first.
    if (dt && falling && b.air && speed > -8 && q.dy < -11) bit(h, { kind: RING, x: q.x, y: q.y, life: 0.2, size: 20, color: h.dust })
    const floor = blocks[p.ground]
    if (dt && !calm && !b.air && floor) {
      // Turning hard, or sliding on ice.
      if (heading * p.dx < 0 && Math.abs(heading) > 2) dust(h, q.x + Math.sign(heading) * 9, q.y, 3, 5)
      if (floor.slick && Math.abs(p.dx) > 1.6 && Math.random() < dt * 22) bit(h, { kind: SHARD, x: q.x - Math.sign(p.dx) * 9, y: q.y - 1, vx: -p.dx * 14, vy: pick(-60, -15), life: 0.28, size: 2, fall: 500, spin: 8, color: '#e8f2f7' })
    }
    b.dx = p.dx
    b.rested = !p.rest
    if (dt && b.rested && resting === false && p.id === view) bit(h, { kind: RING, x: q.x, y: q.y - 4, life: 0.18, size: 15, color: '#78fbd3' })
    if (dt && p.dash && !dashing) dust(h, q.x - Math.sign(p.dx) * 8, q.y, 5, 8)
    if (dt && !calm && !b.air && b.speed > 4 && Math.random() < dt * 7) dust(h, q.x - Math.sign(p.dx) * 8, q.y, 1, 4)
    if (b.gun.swinging && !calm) sweep(h, b, p, blocks)
    shown.push({ p: q, b })
  }
  for (const id of h.bodies.keys()) if (!s.players.some((p) => p.id === id)) h.bodies.delete(id)
  if (s.map === LASER && dt && !calm) burn(h, s, blocks, dt)
  physics(h, dt, blocks)
  // Light fades in real time, so slow motion never leaves a fighter washed out.
  h.lights = h.lights.filter((v) => (v.life -= real) > 0)
  h.trauma = Math.max(0, h.trauma - real * 2.3)
  const k = shake && !calm ? h.trauma * h.trauma * 10 : 0
  h.sx = k * Math.sin(now * 0.071) * Math.cos(now * 0.023)
  h.sy = k * Math.sin(now * 0.083 + 2) * Math.cos(now * 0.031)
  frame(h, s, real, calm)
  return { h, shown }
}
// Sparks where the solar beam strikes.
function burn(h: Show, s: Match, blocks: Block[], dt: number) {
  const v = shotOf(s)
  if (v.phase !== 'fire' || !v.live) return
  const path = beam(v.angle, blocks),
    n = dt * 70 * (look.particles / 100)
  for (let k = 0; k < n; k++) if (Math.random() < n - k) bit(h, { kind: SPARK_LINE, x: path.x + path.dx + pick(-14, 14), y: path.y + path.dy - 2, vx: pick(-260, 260), vy: pick(-320, -60), life: 0.35, size: 2.2, fall: 700, drag: 1.5, color: '#ffc46a' })
}
function sweep(h: Show, b: Body, p: Player, blocks: Block[]) {
  const last = h.slashes.find((v) => v.b === b && v.age < 0.03),
    path = blade(p, Math.min(weapons[p.gun].active - 1, b.clock), blocks)
  if (last) {
    last.to = b.gun.a
    last.r = path.dist
    last.x = b.x
    last.y = b.y - 22
    last.age = 0
  } else h.slashes.push({ b, gun: p.gun, from: b.gun.a - 0.7, to: b.gun.a, r: path.dist, age: 0, face: b.face, x: b.x, y: b.y - 22 })
}
function physics(h: Show, dt: number, blocks: Block[]) {
  const floor = (x: number, y: number, by: number) => blocks.find((b) => b.w && x > b.x && x < b.x + b.w && y <= b.y + 2 && by >= b.y)
  for (let i = 0; i < h.live; i++) {
    const q = h.bits[i]
    q.life -= dt
    if (q.life <= 0) {
      // Swap with the last live one so the pool never allocates.
      const last = h.bits[--h.live]
      h.bits[h.live] = q
      h.bits[i--] = last
      continue
    }
    const drag = Math.exp(-q.drag * dt)
    q.vx *= drag
    q.vy = q.vy * drag + q.fall * dt
    const y = q.y
    q.x += q.vx * dt
    q.y += q.vy * dt
    q.turn += q.spin * dt
    if (q.fall > 0 && q.vy > 0) {
      const b = floor(q.x, y, q.y)
      if (b) {
        q.y = b.y
        q.vy *= -0.4
        q.vx *= 0.6
        q.spin *= 0.5
      }
    }
  }
  h.numbers = h.numbers.filter((v) => {
    v.age += dt
    v.x += v.vx * dt
    return v.age < 0.8
  })
  h.slashes = h.slashes.filter((v) => (v.age += dt) < 0.13)
  for (const q of [...h.corpses, ...h.loose]) {
    q.age += dt
    q.vy += 1250 * dt
    const y = q.y
    q.x += q.vx * dt
    q.y += q.vy * dt
    q.turn += q.spin * dt
    for (const b of blocks) {
      if (!b.w || !solid(b) || q.y - 6 <= b.y || q.y - 40 >= b.y + b.h || q.x + 12 <= b.x || q.x - 12 >= b.x + b.w || y <= b.y + 2) continue
      q.x = q.vx > 0 ? b.x - 12 : b.x + b.w + 12
      q.vx *= -0.45
    }
    const b = q.vy > 0 && floor(q.x, y, q.y)
    if (b) {
      q.y = b.y
      if (q.vy > 160) dust(h, q.x, q.y, 4, 16)
      q.vy *= -0.38
      q.vx *= 0.62
      q.spin *= 0.55
    }
  }
  for (const q of h.corpses) {
    const still = { ...BLANK, id: q.b.id, skin: q.b.skin, x: q.x, y: q.y, dy: 6, angle: q.b.face < 0 ? Math.PI : 0 }
    animate(q.b, still as Player, dt, { blocks, won: false, limp: true })
    if (q.age > 1.15 && !h.calm) spray(h, 4, q.x, q.y - 24, -1.57, 1.4, 120, { kind: GLOW, life: 0.6, size: 4, fall: -90, drag: 2, color: suits[q.b.skin].light })
  }
  h.corpses = h.corpses.filter((q) => q.age < 1.3)
  h.loose = h.loose.filter((q) => q.age < 1.6)
}
const BLANK = { hp: 0, hurt: 0, flinch: 0, stun: 0, cast: 0, dash: 0, ground: -1, air: false, dx: 0, gun: 0, wind: 0, active: 0, flash: 0, reload: 0, hookX: 0 }
// Closes in a little when everyone is close together. Fighters, pickups and marked danger always stay in the frame.
function frame(h: Show, s: Match, dt: number, calm: boolean) {
  const cam = h.cam
  let x = 640,
    y = 360,
    z = 1,
    rate = 2.2
  if (!calm && h.finale && h.now - h.finale.at < 2000) {
    const win = s.players.find((p) => p.id === s.winner && p.hp)
    const far = win ? Math.hypot(win.x - h.finale.x, win.y - h.finale.y) : 0
    z = far > 640 ? 1.12 : far > 380 ? 1.25 : 1.42
    x = win ? (win.x + h.finale.x) / 2 : h.finale.x
    y = win ? (win.y - 24 + h.finale.y) / 2 : h.finale.y
    rate = 9
  } else if (!calm && s.phase === 'live' && s.map !== 7 && !s.moment && s.t > 60 && s.t < s.rules.seconds * 60 - 300) {
    let l = 1280,
      r = 0,
      t = 720,
      b = 0
    const keep = (px: number, py: number, w: number, up = 130, down = 90) => {
      l = Math.min(l, px - w)
      r = Math.max(r, px + w)
      t = Math.min(t, py - up)
      b = Math.max(b, py + down)
    }
    for (const p of s.players) if (p.hp) keep(p.x, p.y, 190)
    for (const m of s.monsters) keep(m.x, m.y, 190)
    for (const a of s.items) if (a.gun && a.wait <= 90) keep(a.x, a.y, 70)
    for (const a of s.zones) keep(a.x, a.y, 120)
    for (const a of s.bullets) keep(a.x, a.y, 20, 20, 20)
    z = clamp(Math.min(1280 / Math.max(1, r - l), 720 / Math.max(1, b - t)), 1, 1.12)
    x = (l + r) / 2
    y = (t + b) / 2
    // Anything that would be cut off wins over the slow drift.
    if (z < cam.z) rate = 7
  }
  const m = calm ? 1 : 1 - Math.exp(-dt * rate)
  cam.z += (z - cam.z) * m
  cam.x += (x - cam.x) * m
  cam.y += (y - cam.y) * m
  const w = 640 / cam.z,
    v = 360 / cam.z
  cam.x = clamp(cam.x, w, 1280 - w)
  cam.y = clamp(cam.y, v, 720 - v)
}
// From a point on the 1280 by 720 screen to the place in the arena under it.
export function toWorld(canvas: object, at: number[]) {
  const h = shows.get(canvas)
  if (!h) return at
  return [h.cam.x + (at[0] - 640) / h.cam.z, h.cam.y + (at[1] - 360) / h.cam.z]
}
