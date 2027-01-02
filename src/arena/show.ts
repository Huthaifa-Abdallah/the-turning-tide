import { BOW, MINI, RPG, SNOW, weapons } from './weapons.ts'
import { solid, stages, type Block } from './maps.ts'
import { colors, limit, type Event, type Match, type Player } from './model.ts'
import { animate, body, type Body } from './rig.ts'
import { suits } from './figure.ts'
import { burst, happen, spray } from './impact.ts'
import { say, type Call } from './calls.ts'
import { density, fine } from './quality.ts'
import { charged, ghost, open } from './interact.ts'
import { HOLE, spell } from './balance.ts'
import { track, type Gauge } from './bars.ts'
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
  STAR = 6,
  PIXEL = 7, // A square.
  DROPLET = 8, // Stretched along its flight.
  TAIL = 9, // A bright head with a fading streak.
  IMPLODE = 10 // A ring that closes.
export type Light = { x: number; y: number; r: number; life: number; full: number; color: string }
export type Corpse = { b: Body; x: number; y: number; vx: number; vy: number; turn: number; spin: number; age: number; slot: number; how: number; angle: number; fuse: number }
export type Loose = { gun: number; x: number; y: number; vx: number; vy: number; turn: number; spin: number; age: number }
export type Number_ = { x: number; y: number; vx: number; value: string; color: string; size: number; age: number; sum: number; who: number }
export type Blast = { x: number; y: number; r: number; kind: number; age: number }
export type Beam = { x: number; y: number; angle: number; length: number; leg: number; age: number }
export type Arrow = { at: number; angle: number; power: number }
export type Slash = { b: Body; gun: number; from: number; to: number; r: number; age: number; face: number; x: number; y: number }
export type Finale = { at: number; x: number; y: number; victim: number }
const LIMIT = 700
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
  blasts: Blast[]
  beams: Beam[]
  ripples: { id: number; angle: number; age: number }[] // Blows caught by the shield ability.
  openings: { x: number; y: number; age: number; value: number }[] // Mystery boxes coming apart.
  paths: Map<number, { x: number; y: number }[]> // Where rounds with a tail have been.
  crawling: Set<number>
  arrows: Arrow[] // Where the followed fighter was hit from.
  pain: { at: number; sum: number; angle: number; power: number }
  ward: { at: number; id: number } // Whose shield caught a blow last.
  gauges: Map<number, Gauge>
  call: Call | null
  tally: Map<number, { n: number; at: number }>
  fallen: number
  bank: { owner: number; at: number; turned: boolean }
  trap: number
  deep: Set<number> // Who is falling below the last platform.
  kx: number // The camera is thrown this way by a blow, and springs back.
  ky: number
  vx: number
  vy: number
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
  mark: { at: number; kill: boolean; power?: number; ward?: boolean } | null // The last hit of the followed fighter, for the crosshair.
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
  blasts: [],
  beams: [],
  ripples: [],
  openings: [],
  paths: new Map(),
  crawling: new Set(),
  arrows: [],
  pain: { at: -9999, sum: 0, angle: 0, power: 0 },
  ward: { at: -9999, id: 0 },
  gauges: new Map(),
  call: null,
  tally: new Map(),
  fallen: 0,
  bank: { owner: 0, at: -9999, turned: false },
  trap: -9999,
  deep: new Set(),
  kx: 0,
  ky: 0,
  vx: 0,
  vy: 0,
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
export const pick = (a: number, b: number) => a + Math.random() * (b - a)
export function bit(h: Show, v: Partial<Bit> & { kind: number; x: number; y: number; life: number }) {
  if (h.live >= Math.min(LIMIT, fine().most)) return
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
export function glow(h: Show, x: number, y: number, r: number, color: string, life = 0.16) {
  if (h.lights.length < fine().lights && look.flashes) h.lights.push({ x, y, r: r * 0.7, life, full: life, color })
}
export const jolt = (h: Show, amount: number) => (h.trauma = Math.min(1, h.trauma + amount))
// A blow throws the picture a few pixels in its own direction.
export function push(h: Show, angle: number, amount: number) {
  h.vx = clamp(h.vx + Math.cos(angle) * amount * 34, -420, 420)
  h.vy = clamp(h.vy + Math.sin(angle) * amount * 34, -420, 420)
}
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
export function dust(h: Show, x: number, y: number, n: number, wide = 14) {
  if (h.calm) return
  n *= density()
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
      h.corpses.length = h.loose.length = h.numbers.length = h.slashes.length = h.lights.length = h.blasts.length = h.beams.length = h.ripples.length = h.openings.length = h.arrows.length = h.live = 0
      h.gauges.clear()
      h.paths.clear()
      h.tally.clear()
      h.deep.clear()
      h.call = null
      h.fallen = 0
      h.pain.at = -9999
      h.kx = h.ky = h.vx = h.vy = 0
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
  for (const p of s.players) if (p.hp && !p.veil) pose(h, p)
  for (const e of fx) {
    if (h.seen.has(e) || e.at > now) continue
    h.seen.add(e)
    if (now - e.at < 400) happen(h, e, s, view)
  }
  const alive = s.players.filter((p) => p.hp).length
  if (s.phase === 'live' && alive === 2 && h.alive > 2) h.banner = { text: 'LAST TWO', sub: 'One more to go', at: now }
  for (const p of s.players) track(h, p, real)
  h.alive = alive
  const dt = real * pace(h, s)
  h.dt = dt
  h.t += dt
  h.energy *= Math.exp(-dt * 1.5)
  if (!calm) h.drive += dt * (1 + h.energy * 5)
  const shown: Shown[] = []
  for (const p of s.players) {
    if (!p.hp || p.veil) {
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
    signs(h, q, b, dt, p.id === view)
    // Back on a platform after falling below the last one.
    if (stages[s.map]?.open) {
      if (!p.hp || p.y < 600) {
        if (h.deep.delete(p.id) && p.ground >= 0 && p.id === view && s.phase === 'live') say(h, 'SAVED', '#7dffd8', 1)
      } else if (p.dy > 0 && p.ground < 0) h.deep.add(p.id)
    }
  }
  // The double a hidden fighter left behind has a body of its own under the negative number.
  const doubles: Shown[] = []
  for (const c of s.clones) {
    if (!c.hp) continue
    let b = h.bodies.get(-c.id)
    if (!b) h.bodies.set(-c.id, (b = body(c)))
    animate(b, c, dt, { blocks, won: false })
    doubles.push({ p: c, b })
  }
  for (const id of h.bodies.keys()) if (!(id < 0 ? s.clones : s.players).some((p) => p.id === Math.abs(id) && (id > 0 || p.hp))) h.bodies.delete(id)
  if (dt && !calm) for (const z of s.zones) if (z.kind === HOLE && open(z, s.t)) inhale(h, z.x, z.y, dt)
  if (s.map === LASER && dt && !calm) burn(h, s, blocks, dt)
  if (dt) follow(h, s, calm)
  physics(h, dt, blocks)
  // Light fades in real time, so slow motion never leaves a fighter washed out.
  h.lights = h.lights.filter((v) => (v.life -= real) > 0)
  h.trauma = Math.max(0, h.trauma - real * 2.3)
  const k = shake && !calm ? h.trauma * h.trauma * 9 : 0
  for (let i = 0, n = 4, d = real / n; i < n; i++) {
    h.vx += (-620 * h.kx - 34 * h.vx) * d
    h.vy += (-620 * h.ky - 34 * h.vy) * d
    h.kx = clamp(h.kx + h.vx * d, -9, 9)
    h.ky = clamp(h.ky + h.vy * d, -9, 9)
  }
  const kick = shake && !calm ? 1 : 0
  h.sx = k * Math.sin(now * 0.071) * Math.cos(now * 0.023) + h.kx * kick
  h.sy = k * Math.sin(now * 0.083 + 2) * Math.cos(now * 0.031) + h.ky * kick
  frame(h, s, real, calm)
  return { h, shown, doubles }
}
// What lasts on a fighter and throws something off: frost, and the sparks of Overcharge.
function signs(h: Show, p: Player, b: Body, dt: number, mine: boolean) {
  if (h.calm || !dt || (ghost(p) && !mine)) return
  const often = (n: number) => Math.random() < dt * n * density()
  if (p.chill && often(16)) bit(h, { kind: PIXEL, x: p.x + pick(-14, 14), y: p.y - pick(4, 46), vy: pick(10, 46), life: 0.5, size: pick(2, 4), drag: 1, color: p.slow >= 0.3 ? '#dff6ff' : '#b9ff9a' })
  if (charged(p)) {
    if (often(26)) bit(h, { kind: PIXEL, x: p.x + pick(-13, 13), y: p.y - pick(0, 50), vx: -p.dx * 12, vy: -pick(20, 110), life: 0.35, size: pick(2, 5), drag: 1.5, color: Math.random() > 0.4 ? '#ff9a4d' : '#fff0b4' })
    if (Math.abs(p.dx) > 3 && often(18)) bit(h, { kind: SPARK_LINE, x: p.x - Math.sign(p.dx) * 12, y: p.y - 2, vx: -p.dx * 34, vy: pick(-90, -10), life: 0.24, size: 2.2, fall: 300, drag: 3, color: '#ffd45e' })
  }
  void b
}
// Remembers the last places of snakes and orbs, and lets rockets and snowballs leave a little behind.
function follow(h: Show, s: Match, calm: boolean) {
  for (const id of h.paths.keys())
    if (!s.bullets.some((b) => b.id === id)) {
      h.paths.delete(id)
      h.crawling.delete(id)
    }
  for (const b of s.bullets) {
    if (b.thrown || b.gun < RPG || b.gun === MINI) continue
    let list = h.paths.get(b.id)
    // A snake starts with a body of its own where the arrow came down.
    if (!list || (b.gun === BOW && b.state === 1 && !h.crawling.has(b.id))) h.paths.set(b.id, (list = []))
    if (b.state && b.gun === BOW) h.crawling.add(b.id)
    const last = list[list.length - 1]
    if (!last || Math.hypot(last.x - b.x, last.y - b.y) > 1.5) list.push({ x: b.x, y: b.y })
    if (list.length > 26) list.shift()
    if (calm) continue
    const a = Math.atan2(b.vy, b.vx)
    if (b.gun === RPG && Math.random() < 0.5 * density()) bit(h, { kind: PUFF, x: b.x - Math.cos(a) * 20, y: b.y - Math.sin(a) * 20, vx: pick(-14, 14), vy: pick(-22, 4), life: 0.32, size: 6, drag: 2, color: '#b9bccb' })
    if (b.gun === SNOW && Math.random() < 0.4 * density()) bit(h, { kind: PIXEL, x: b.x + pick(-4, 4), y: b.y + pick(-4, 4), vy: 20, life: 0.3, size: 3, color: '#dff3ff' })
  }
}
// Everything around a black hole drifts inward on a spiral.
function inhale(h: Show, x: number, y: number, dt: number) {
  const n = dt * fine().swirl * 1.6 * (look.particles / 80)
  for (let i = 0; i < n; i++) {
    if (Math.random() > n - i) continue
    const a = pick(0, 6.283),
      r = pick(0.55, 1) * spell.hole.r,
      life = pick(0.55, 0.9),
      v = r / life
    bit(h, { kind: TAIL, x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, vx: -Math.cos(a) * v - Math.sin(a) * v * 0.75, vy: -Math.sin(a) * v + Math.cos(a) * v * 0.75, life, size: pick(2, 3.4), drag: 0.35, color: Math.random() > 0.5 ? '#a77bff' : '#6fd0ff' })
  }
}
// Sparks where the solar beam strikes.
function burn(h: Show, s: Match, blocks: Block[], dt: number) {
  const v = shotOf(s)
  if (v.phase !== 'fire' || !v.live) return
  const path = beam(v.angle, blocks),
    n = dt * 70 * density()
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
  h.blasts = h.blasts.filter((v) => (v.age += dt) < 0.36)
  h.beams = h.beams.filter((v) => (v.age += dt) < 0.34)
  h.ripples = h.ripples.filter((v) => (v.age += dt) < 0.3)
  h.openings = h.openings.filter((v) => (v.age += dt) < 0.55)
  for (const q of [...h.corpses, ...h.loose]) {
    q.age += dt
    if ('fuse' in q && q.fuse >= 0) continue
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
  // White for a moment, then gone in their own colours.
  h.corpses = h.corpses.filter((q) => {
    if (q.fuse < 0) return q.age < 1.3
    q.b.flash = 1
    if (q.age < q.fuse) return true
    burst(h, q)
    return false
  })
  for (const q of h.corpses) {
    if (q.fuse >= 0) continue
    const still = { ...BLANK, id: q.b.id, skin: q.b.skin, x: q.x, y: q.y, dy: 6, angle: q.b.face < 0 ? Math.PI : 0 }
    animate(q.b, still as Player, dt, { blocks, won: false, limp: true })
    if (q.age > 1.15 && !h.calm) spray(h, 4, q.x, q.y - 24, -1.57, 1.4, 120, { kind: GLOW, life: 0.6, size: 4, fall: -90, drag: 2, color: suits[q.b.skin].light })
  }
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
  } else if (!calm && s.phase === 'live' && s.map !== 7 && s.map < 10 && !s.moment && s.t > 60 && s.t < limit(s) * 60 - 300) {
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
    for (const p of s.players) if (p.hp && !p.veil) keep(p.x, p.y, 190)
    for (const m of s.monsters) keep(m.x, m.y, 190)
    for (const a of s.items) keep(a.x, Math.max(a.y, 200), 70)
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
export function toScreen(canvas: object, at: number[]) {
  const h = shows.get(canvas)
  return h ? [640 + (at[0] - h.cam.x) * h.cam.z, 360 + (at[1] - h.cam.y) * h.cam.z] : at
}
// From a point on the 1280 by 720 screen to the place in the arena under it.
export function toWorld(canvas: object, at: number[]) {
  const h = shows.get(canvas)
  if (!h) return at
  return [h.cam.x + (at[0] - 640) / h.cam.z, h.cam.y + (at[1] - 360) / h.cam.z]
}
