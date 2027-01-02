import type { Player } from './model.ts'
import type { Block } from './maps.ts'
import { weapons } from './weapons.ts'
import { blade } from './strike.ts'
import { grips } from './gear.ts'
import { HOOK, SLAM } from './balance.ts'
import { charged } from './interact.ts'
import { MINI } from './weapons.ts'
import { champOf, OUTFITS } from '../cast.ts'

// The jointed couriers, without any drawing. Everything here is worked out in the browser from the player state that is
// already on the wire, so nothing in this file can change a match. Coordinates have the feet at 0,0 and face +x.
export type Build = {
  leg: number
  chest: number
  head: number
  stride: number
  lift: number
  bounce: number
  lean: number
  // How far a landing or a jump deforms the body, and how quickly it springs back.
  soft: number
  spring: number
  robe: boolean
  float: number
}
const build = (v: Partial<Build>): Build => ({
  leg: 14,
  chest: 13,
  head: 14.5,
  stride: 74,
  lift: 9,
  bounce: 2.2,
  lean: 0.2,
  soft: 1,
  spring: 520,
  robe: false,
  float: 0,
  ...v,
})
const everyone: Build[] = [
  // Cinder is quick and springy.
  build({ stride: 68, lift: 10, bounce: 3, lean: 0.26, soft: 1.15 }),
  // Vulcan is heavy. Short steps, little lift, deep landings.
  build({ leg: 13, chest: 14, stride: 62, lift: 6, bounce: 1.4, lean: 0.12, soft: 0.7, spring: 380 }),
  // Sol drifts in a robe.
  build({ leg: 12, stride: 78, lift: 5, bounce: 2.6, lean: 0.14, robe: true, float: 1.4 }),
  // Ripple is soft.
  build({ leg: 12, head: 15, stride: 64, lift: 8, bounce: 3.4, lean: 0.16, soft: 1.55, spring: 330 }),
  // Marina strides.
  build({ leg: 15, stride: 84, lift: 10, bounce: 1.8, lean: 0.17, soft: 0.85, spring: 640 }),
  // Glacier glides.
  build({ leg: 13, stride: 96, lift: 3, bounce: 0.5, lean: 0.1, soft: 0.6, robe: true, float: 1 }),
  // Pyra leaps from step to step.
  build({ leg: 15, chest: 12, stride: 82, lift: 12, bounce: 3.2, lean: 0.22, soft: 1.2, spring: 560 }),
  // Koi never hurries.
  build({ leg: 13, stride: 70, lift: 7, bounce: 2, lean: 0.1, soft: 1.25, spring: 360 }),
]
// By look, so an outfit never changes how somebody moves.
export const builds: Build[] = Array.from({ length: everyone.length * OUTFITS }, (_, i) => everyone[champOf(i)])
export const HX = 0,
  HY = 1,
  LEAN = 2,
  AX = 3,
  AY = 4,
  AR = 5,
  BX = 6,
  BY = 7,
  BR = 8,
  NX = 9,
  NY = 10,
  NR = 11,
  FX = 12,
  FY = 13
const size = 14
type Spring = { x: number; v: number }
type Point = { x: number; y: number; vx: number; vy: number }
type Cloth = { at: 'hip' | 'neck' | 'head'; x: number; y: number; seg: number; dir: number; curl: number; stiff: number; fall: number; pts: Point[] }
export type Mood = 'open' | 'fierce' | 'hurt' | 'happy' | 'worried' | 'dizzy'
export type State = 'idle' | 'start' | 'run' | 'back' | 'stop' | 'rise' | 'apex' | 'fall' | 'land' | 'dash' | 'hurt' | 'slam' | 'hook' | 'win' | 'flail'
export type Body = {
  id: number
  skin: number
  dye?: number // 1 or 2 while somebody carries the other element: see suitOf.
  x: number
  y: number
  face: number
  turn: number
  pose: Float64Array
  from: Float64Array
  goal: Float64Array
  mix: number
  mixFor: number
  state: State
  since: number
  phase: number
  squash: Spring
  tilt: Spring
  nod: Spring
  kick: Spring
  spin: number
  flash: number
  tint: number
  gun: { x: number; y: number; a: number; stretch: number; u: number; swinging: boolean }
  clock: number
  held: number
  dx?: number // Speed and dash seen last frame, for dust and the dash cue.
  rested?: boolean
  gesture: number
  hold: number
  jolt: number
  ox: number
  oy: number
  blink: number
  mood: Mood
  t: number
  dy: number
  hit: number
  air: boolean
  speed: number
  cloth: Cloth[]
  trail: { x: number; y: number }[]
}
const cloth = (at: Cloth['at'], x: number, y: number, n: number, seg: number, dir: number, curl: number, stiff: number, fall: number): Cloth => ({
  at,
  x,
  y,
  seg,
  dir,
  curl,
  stiff,
  fall,
  pts: Array.from({ length: n }, () => ({ x: 0, y: 0, vx: 0, vy: 0 })),
})
// dir is where the cloth points at rest, 0 forward and PI/2 down. curl turns it further at every joint.
const wardrobe = (skin: number): Cloth[] =>
  [
    () => [
      cloth('hip', -7, -3, 6, 5.6, Math.PI * 0.94, 0.34, 210, 30),
      cloth('neck', -5, 1, 5, 5.2, Math.PI * 0.68, 0.05, 40, 330),
      cloth('neck', -4, 3, 4, 4.6, Math.PI * 0.62, 0.02, 40, 330),
    ],
    () => [cloth('neck', -8, 0, 5, 7.2, Math.PI * 0.6, -0.03, 46, 420), cloth('neck', 3, 1, 5, 6.8, Math.PI * 0.55, 0, 60, 420)],
    () => [cloth('head', -4, -19, 5, 6, Math.PI * 1.36, -0.34, 150, 60), cloth('hip', -6, -2, 4, 5, Math.PI * 0.62, 0, 40, 300)],
    () => [cloth('head', -1, -13, 5, 4.6, Math.PI * 1.45, -0.42, 190, 40), cloth('neck', -5, 2, 3, 5, Math.PI * 0.66, 0, 50, 280)],
    () => [cloth('hip', -5, -4, 4, 6.4, Math.PI * 0.66, 0, 60, 360), cloth('hip', -1, -3, 4, 5.8, Math.PI * 0.6, 0, 60, 360), cloth('head', -14, -8, 3, 4.4, Math.PI * 0.55, 0, 30, 380)],
    () => [cloth('head', -11, 0, 6, 5.6, Math.PI * 0.6, -0.02, 44, 260), cloth('head', -8, 5, 5, 5.2, Math.PI * 0.56, -0.02, 44, 260), cloth('neck', -4, 2, 5, 6, Math.PI * 0.68, 0, 26, 160)],
    () => [cloth('hip', -5, -2, 6, 5.4, Math.PI * 0.8, 0.06, 60, 200), cloth('hip', -5, -1, 5, 5.2, Math.PI * 0.68, 0.06, 60, 230), cloth('hip', -4, 0, 5, 4.6, Math.PI * 0.94, 0.04, 60, 170)],
    () => [cloth('hip', -6, -4, 4, 5.4, Math.PI * 0.76, 0.1, 80, 260)],
  ][champOf(skin)]()
const spring = (): Spring => ({ x: 0, v: 0 })
export function body(p: Pick<Player, 'id' | 'skin' | 'x' | 'y' | 'angle'>): Body {
  const b: Body = {
    id: p.id,
    skin: p.skin,
    x: p.x,
    y: p.y,
    face: Math.cos(p.angle) < 0 ? -1 : 1,
    turn: 1,
    pose: new Float64Array(size),
    from: new Float64Array(size),
    goal: new Float64Array(size),
    mix: 1,
    mixFor: 0.08,
    state: 'idle',
    since: 0,
    phase: 0,
    squash: spring(),
    tilt: spring(),
    nod: spring(),
    kick: spring(),
    spin: 0,
    flash: 0,
    tint: 0,
    gun: { x: 8, y: -22, a: 0, stretch: 1, u: 0, swinging: false },
    clock: 0,
    held: 0,
    gesture: 0,
    hold: 0,
    jolt: 0,
    ox: 0,
    oy: 0,
    blink: 1 + ((p.id * 0.73) % 2),
    mood: 'open',
    t: p.id * 1.7,
    dy: 0,
    hit: 0,
    air: true,
    speed: 0,
    cloth: wardrobe(p.skin),
    trail: [],
  }
  target(b, 'idle', b.goal, { v: 0, back: false })
  b.pose.set(b.goal)
  settle(b)
  return b
}
// Two bones from a to b. Returns the middle joint. bend picks the side it folds to.
export function joint(ax: number, ay: number, bx: number, by: number, l1: number, l2: number, bend: number): [number, number] {
  const dx = bx - ax,
    dy = by - ay,
    d = Math.max(0.01, Math.hypot(dx, dy)),
    reach = Math.min(d, l1 + l2 - 0.01)
  const k = (l1 * l1 - l2 * l2 + reach * reach) / (2 * reach),
    h = Math.sqrt(Math.max(0, l1 * l1 - k * k)) * bend,
    // Past full reach the limb stretches evenly instead of letting go of the weapon.
    f = d > l1 + l2 ? (d * l1) / (l1 + l2) / d : k / d
  return [ax + dx * f - (dy / d) * h, ay + dy * f + (dx / d) * h]
}
const wave = (t: number) => Math.sin(t * Math.PI * 2)
// One foot through a run. It stays planted for the first part, moving back exactly as fast as the body moves forward.
function step(phase: number, stride: number, lift: number): [number, number, number] {
  const u = ((phase % 1) + 1) % 1,
    plant = 0.34,
    half = (stride * plant) / 2
  if (u < plant) return [half - (u / plant) * half * 2, 0, 0]
  const k = (u - plant) / (1 - plant),
    e = k * k * (3 - 2 * k)
  return [-half + e * half * 2, -Math.sin(k * Math.PI) * lift, k < 0.6 ? 0.75 * Math.sin((k / 0.6) * Math.PI) : -0.35 * Math.sin(((k - 0.6) / 0.4) * Math.PI)]
}
type How = { v: number; back: boolean; away?: number; up?: number }
function target(b: Body, state: State, o: Float64Array, how: How) {
  const k = builds[b.skin],
    t = b.t,
    hip = -k.leg - 0.5
  const set = (...v: number[]) => o.set(v)
  // hip x y lean, front foot x y turn, rear foot x y turn, head x y turn, free hand x y
  switch (state) {
    case 'idle': {
      const breath = Math.sin(t * 2.6),
        glance = Math.sin(t * 0.55) > 0.72 ? 1 : 0
      set(0, hip + 0.6 + breath * 0.55 - k.float * (0.6 + 0.6 * Math.sin(t * 2)), 0.03, 5.5, 0, 0, -5, 0, 0, glance * -1.2, breath * 0.7, glance * -0.12, -1, 11 + breath * 0.6)
      break
    }
    case 'start':
      set(2, hip + 3.4, 0.4, 10, -3, -0.3, -11, -1, 0.7, 2, 1.5, -0.1, -9, 3)
      break
    case 'run':
    case 'back': {
      const back = state === 'back',
        s = k.stride * (back ? 0.8 : 1),
        [ax, ay, ar] = step(b.phase, s, k.lift * (back ? 0.7 : 1)),
        [bx, by, br] = step(b.phase + 0.5, s, k.lift * (back ? 0.7 : 1)),
        beat = Math.abs(wave(b.phase + 0.09))
      set(0, hip + 1.6 - beat * k.bounce - k.float, back ? -0.13 : k.lean + 0.03 * beat, ax + 1, ay, ar, bx - 1, by, br, back ? -1 : 1.4, -beat * 0.9 + 0.6, back ? 0.1 : -0.1, -wave(b.phase) * 9, 7 - beat * 2)
      break
    }
    case 'stop':
      set(-3, hip + 3.6, -0.24, 13, 0, -0.42, -5, 0, 0.25, -1.5, 1, 0.16, 8, 2)
      break
    case 'rise':
      set(0, hip - 2, 0.1, 7, -9, 0.25, -7, 2, 0.95, 0.5, -1.4, -0.12, -8, -6)
      break
    case 'apex':
      set(0, hip - 1, 0.05, 7, -9, 0.1, -5, -5, 0.6, 0, -0.4, 0, -10, -3)
      break
    case 'fall':
      set(0, hip - 0.5, -0.05, 7, -3 + Math.sin(t * 19) * 1.2, -0.25, -8, -5 - Math.sin(t * 19) * 1.2, 0.5, -0.5, 0.8, 0.14, -9, -9)
      break
    case 'land':
      set(0, hip + 6.4, 0.16, 9, 0, 0, -8.5, 0, 0, 0.5, 3, 0.1, -10, 4)
      break
    case 'dash':
      set(4, hip + 3, how.back ? -0.62 : 0.72, how.back ? 12 : -9, -5, how.back ? -0.4 : 1.1, how.back ? 17 : -17, -9, how.back ? -0.3 : 1.35, 2, 1, how.back ? 0.4 : -0.45, -13, 2)
      break
    case 'hurt': {
      const a = how.away || 1
      set(a * 3, hip + 2.4, a * 0.42, 8, how.up ? -4 : 0, -0.2, -7, how.up ? -6 : 0, 0.3, a * 2.5, 1, a * 0.36, a * -6, -6)
      break
    }
    case 'slam':
      if (how.up) set(0, hip - 3, -0.2, 6, -12, 0.2, -4, -12, 0.5, -1, -1, -0.2, -7, -17)
      else set(0, hip - 3, 0.12, 3.5, 3, 0.2, -3, 1, 0.2, 1, 2.4, 0.2, -8, -15)
      break
    case 'hook':
      set(0, hip, how.back ? -0.5 : 0.5, -7, -1, 0.9, -12, -4, 1.15, 1, 0, -0.3, 13, -8)
      break
    case 'win': {
      const hop = Math.max(0, Math.sin(t * 7.5))
      set(0, hip + 2 - hop * 9, -0.06, 6, -hop * 6, 0, -6, -hop * 7, 0.2, 0, -hop * 1.5, -0.1 + Math.sin(t * 3.7) * 0.1, -9, -13 - hop * 3)
      break
    }
    case 'flail':
      set(0, hip, Math.sin(t * 13) * 0.2, 9 + Math.sin(t * 17) * 4, -5, -0.4, -9 + Math.cos(t * 15) * 4, -4, 0.6, 0, 0, Math.sin(t * 11) * 0.4, -10, -10 + Math.sin(t * 21) * 5)
      break
  }
}
const quick: Partial<Record<State, number>> = { hurt: 0.02, dash: 0.03, land: 0.035, slam: 0.05, start: 0.04, stop: 0.05 }
function enter(b: Body, state: State) {
  if (b.state === state) return
  b.from.set(b.pose)
  b.state = state
  b.since = 0
  b.mix = 0
  b.mixFor = quick[state] ?? 0.085
}
const damp = (s: Spring, k: number, c: number, h: number) => {
  s.v += (-k * s.x - c * s.v) * h
  s.x += s.v * h
}
export type Scene = { blocks: Block[]; won: boolean; limp?: boolean }
export function animate(b: Body, p: Player, dt: number, scene: Scene) {
  if (b.skin !== p.skin || Math.hypot(p.x - b.x, p.y - b.y) > 130) {
    const fresh = body(p)
    Object.assign(b, fresh)
  }
  if (b.jolt > 0) b.jolt = Math.max(0, b.jolt - dt)
  b.flash = Math.max(0, b.flash - dt * 13)
  b.tint = Math.max(0, b.tint - dt * 4.5)
  // Hit stop. The figure keeps its pose while the match itself goes on.
  if (b.hold > 0) {
    b.hold -= dt
    const dx = p.x - b.x,
      dy = p.y - b.y
    b.x = p.x
    b.y = p.y
    for (const s of b.cloth)
      for (const q of s.pts) {
        q.x += dx
        q.y += dy
      }
    return
  }
  const k = builds[b.skin],
    face = Math.cos(p.angle) < 0 ? -1 : 1,
    air = p.ground < 0,
    vx = p.dx * face
  b.t += dt
  b.held = p.gun
  if (face !== b.face) {
    b.face = face
    b.turn = -b.turn
    // Keep the cloth where it is in the world. Only the figure under it turns.
  }
  b.turn = Math.min(1, b.turn + dt * 17)
  const moved = p.x - b.x
  b.x = p.x
  b.y = p.y
  b.speed = Math.abs(p.dx)
  b.phase += (moved * face) / (k.stride * (vx < 0 ? 0.8 : 1))

  if (p.hurt > b.hit) {
    const away = Math.sign(p.flinch || -face) * face
    b.tilt.v += away * 7
    b.nod.v += away * 11
    b.squash.v -= 4.5 * k.soft
  }
  b.hit = p.hurt
  if (!air && b.air) b.squash.v -= Math.min(1, Math.max(0.2, b.dy / 13)) * 9 * k.soft
  if (air && p.dy < -9 && b.dy > p.dy + 3) {
    b.squash.v += 6.5 * k.soft
    // The second jump is a somersault.
    if (b.air && !p.air) b.spin = Math.PI * 2 * (vx < -1 ? -1 : 1)
  }
  if (b.spin) {
    const left = Math.abs(b.spin) - dt * Math.PI * 2 * 3.1
    b.spin = left > 0 && air ? Math.sign(b.spin) * left : 0
  }
  const landed = !air && b.air && b.dy > 4
  b.air = air
  b.dy = p.dy

  let next: State
  const moving = Math.abs(p.dx) > 0.7
  if (scene.limp) next = 'flail'
  else if (scene.won && !air) next = 'win'
  else if (p.hurt > 2 || p.stun) next = 'hurt'
  else if (p.cast && p.kit === SLAM) next = 'slam'
  else if (p.cast && p.kit === HOOK) next = 'hook'
  else if (p.dash) next = 'dash'
  else if (air) next = p.dy < -3.2 ? 'rise' : p.dy < 3.2 ? 'apex' : 'fall'
  else if (landed) next = 'land'
  else if (b.state === 'land' && b.since < (moving ? 0.05 : 0.13)) next = 'land'
  else if (moving) {
    const forward = vx > 0
    if (forward && (b.state === 'idle' || (b.state === 'start' && b.since < 0.075))) next = 'start'
    else next = forward ? 'run' : 'back'
  } else if (b.state === 'run' || b.state === 'dash' || (b.state === 'stop' && b.since < 0.13)) next = 'stop'
  else next = 'idle'
  enter(b, next)
  b.since += dt
  target(b, next, b.goal, { v: vx, back: p.dash ? vx < 0 : p.hookX < p.x !== face < 0, away: Math.sign(p.flinch || -face) * face, up: next === 'slam' ? Number(p.cast > 78) : Number(air) })
  b.mix = Math.min(1, b.mix + dt / b.mixFor)
  const m = b.mix * b.mix * (3 - 2 * b.mix)
  for (let i = 0; i < size; i++) b.pose[i] = b.from[i] + (b.goal[i] - b.from[i]) * m
  // A planted foot never sinks into the floor.
  if (!air)
    for (const i of [AY, BY]) {
      const over = Math.max(0, Math.sin(b.pose[i + 1])) * 6
      b.pose[i] = Math.min(-over, b.pose[i])
    }

  aim(b, p, dt, scene)

  // Springs and cloth run at their own fixed rate so they look the same on every display.
  const n = Math.max(1, Math.min(8, Math.round(dt * 120))),
    h = dt / n
  for (let i = 0; i < n; i++) {
    damp(b.squash, k.spring, 24, h)
    damp(b.tilt, 260, 20, h)
    damp(b.nod, 300, 17, h)
    damp(b.kick, 700, 38, h)
  }
  b.squash.x = Math.max(-0.38, Math.min(0.34, b.squash.x))
  drape(b, dt)
  const ease = Math.exp(-dt / 0.045)
  b.ox *= ease
  b.oy *= ease
  b.gesture = Math.max(0, b.gesture - dt)
  b.blink -= dt
  if (b.blink < -0.11) b.blink = 1.4 + ((b.t * 7.3) % 2.6)
  b.mood = scene.limp ? 'dizzy' : p.stun ? 'dizzy' : p.hurt ? 'hurt' : scene.won ? 'happy' : p.wind || p.active || p.flash || b.gun.swinging || p.cast ? 'fierce' : p.hp < 45 ? 'worried' : 'open'
  if (p.dash || p.cast || charged(p)) {
    b.trail.push({ x: b.x, y: b.y })
    if (b.trail.length > (charged(p) ? 7 : 5)) b.trail.shift()
  } else if (b.trail.length) b.trail.shift()
}
// Weapon kick, called once for every shot.
export function recoil(b: Body, gun: number) {
  b.kick.v += [170, 120, 360, 400, 0, 180, 0, 0, 430, 150, 190, 330, 70, 420][gun] ?? 0
  b.tilt.v -= [0.9, 0.5, 3.6, 4, 0, 1.1, 0, 0, 4.4, 0.8, 1, 3.2, 0.22, 4.2][gun] ?? 0
}
const out = (u: number) => 1 - (1 - u) ** 3
function aim(b: Body, p: Player, dt: number, scene: Scene) {
  const w = weapons[p.gun],
    g = b.gun,
    tool = grips[p.gun],
    a = Math.atan2(Math.sin(p.angle), Math.abs(Math.cos(p.angle)))
  // A gun raised overhead moves in front of the face and the head leans out of its way.
  const up = Math.max(0, -Math.sin(a)) ** 2
  let x: number,
    y: number,
    angle: number,
    stretch = 1,
    rate = 0
  g.swinging = false
  if (scene.won || scene.limp) {
    angle = scene.limp ? 0.6 + Math.sin(b.t * 9) * 0.5 : -1.15 + Math.sin(b.t * 7.5) * 0.12
    x = 9
    y = b.pose[HY] - (scene.limp ? 6 : 17)
    rate = 0.05
  } else if (w.speed) {
    const reload = p.reload ? Math.sin(Math.min(1, (1 - p.reload / w.reload) * 1.02) * Math.PI) : 0
    angle = a + reload * 0.5
    x = 3 + Math.cos(a) * tool.hold + up * 10
    y = -23 + Math.sin(a) * tool.hold + (b.pose[HY] + builds[b.skin].leg) * 0.5 + reload * 3
    rate = 0.012
    // The barrels turn with the heat and run out slowly.
    g.u = p.gun === MINI ? (g.u + dt * Math.min(1, p.heat / 15) * 21) % 3 : 0
  } else {
    const spear = p.gun === 7,
      rest = spear ? a * 0.7 - 0.12 : a * 0.4 - 1.02
    if (p.active) {
      const frame = w.active - p.active
      b.clock = Math.max(frame, Math.min(frame + 0.95, b.clock + dt * 60))
      const u = Math.min(w.active - 1, b.clock),
        path = blade(p, u, scene.blocks)
      g.u = u / (w.active - 1)
      g.swinging = true
      angle = spear ? a : a + (g.u * 2 - 1) * w.spread
      const from = spear ? 4 : 10
      stretch = Math.max(0.55, Math.min(1.6, (path.dist - from) / tool.length))
      if (spear) stretch = Math.max(0.6, Math.min(1.25, stretch))
      const o = spear ? path.dist - tool.length * stretch : from
      x = Math.cos(angle) * o
      y = -22 + Math.sin(angle) * o
    } else if (p.wind) {
      const u = out(1 - p.wind / w.wind)
      b.clock = 0
      angle = spear ? a : rest + (a - w.spread - 0.42 - rest) * u
      const o = spear ? -6 - 20 * u : 9 - 3 * u
      x = Math.cos(angle) * o + (spear ? 0 : 9 * u)
      y = -22 + Math.sin(angle) * o
      rate = 0.012
    } else {
      angle = rest
      x = spear ? -14 : 7
      y = -19 + (b.pose[HY] + builds[b.skin].leg) * 0.6
      rate = 0.075
    }
  }
  const m = rate ? 1 - Math.exp(-dt / rate) : 1
  g.a += (angle - g.a) * m
  g.x += (x - g.x) * m
  g.y += (y - g.y) * m
  g.stretch += (stretch - g.stretch) * (g.swinging ? 1 : 1 - Math.exp(-dt / 0.03))
  const o = b.pose
  o[NX] -= up * 5
  o[NR] += Math.max(-0.42, Math.min(0.36, a * 0.3))
  if (!w.speed && p.wind) o[LEAN] -= 0.26 * out(1 - p.wind / w.wind)
  if (g.swinging) {
    o[LEAN] += 0.36 * Math.sin(g.u * Math.PI * 0.75)
    o[HX] += 5 * g.u
    o[NR] += 0.16
  }
}
export const matrix = (b: Body) => {
  const k = builds[b.skin],
    s = b.squash.x
  return { sx: (1 - s * 0.75) * b.turn, sy: 1 + s, lean: b.pose[LEAN] + b.tilt.x, chest: k.chest, head: k.head }
}
// Where a point fixed to the hip, neck or head sits, before the facing flip.
export function place(b: Body, at: Cloth['at'], x: number, y: number): [number, number] {
  const m = matrix(b),
    c = Math.cos(m.lean),
    s = Math.sin(m.lean)
  let px = b.pose[HX],
    py = b.pose[HY]
  if (at === 'hip') {
    px += c * x - s * y
    py += s * x + c * y
  } else {
    px += s * m.chest
    py -= c * m.chest
    if (at === 'neck') {
      px += c * x - s * y
      py += s * x + c * y
    } else {
      const hx = b.pose[NX],
        hy = -m.head + 3 + b.pose[NY],
        r = headTurn(b)
      px += c * hx - s * hy
      py += s * hx + c * hy
      px += Math.cos(r) * x - Math.sin(r) * y
      py += Math.sin(r) * x + Math.cos(r) * y
    }
  }
  if (b.spin) {
    const q = -b.spin,
      dx = px,
      dy = py + 26
    px = Math.cos(q) * dx - Math.sin(q) * dy
    py = -26 + Math.sin(q) * dx + Math.cos(q) * dy
  }
  return [px * m.sx, py * m.sy]
}
export const headTurn = (b: Body) => (b.pose[LEAN] + b.tilt.x) * 0.45 + b.pose[NR] + b.nod.x
function settle(b: Body) {
  for (const s of b.cloth) {
    const [x, y] = place(b, s.at, s.x, s.y)
    let px = b.x + x * b.face,
      py = b.y + y
    s.pts.forEach((q, i) => {
      if (i) {
        const a = s.dir + s.curl * i
        px += Math.cos(a) * s.seg * b.face
        py += Math.sin(a) * s.seg
      }
      Object.assign(q, { x: px, y: py, vx: 0, vy: 0 })
    })
  }
}
// A figure without a history, for pictures and for the modes that only know where somebody stands. Everything follows from
// the time and the motion, so the same call always gives the same figure.
export type Stance = { state: State; t: number; flow?: number; lift?: number; hand?: [number, number]; mood?: Mood; lean?: number }
export function stand(b: Body, v: Stance) {
  const { t, flow = 0, lift = 0 } = v
  b.t = t
  b.state = v.state
  b.phase = t * 3.3
  b.mood = v.mood ?? 'open'
  b.blink = (t + b.id * 0.7) % 3.3 > 3.18 ? -0.05 : 1
  b.tilt.x = v.lean ?? 0
  target(b, v.state, b.pose, { v: 0, back: false, up: 1 })
  const swing = v.state === 'run' ? Math.sin(b.phase * Math.PI * 2) : 0
  const hang = place(b, 'neck', -4.5, 3.2)
  b.gun.x = v.hand ? v.hand[0] : hang[0] - 2 + swing * 9
  b.gun.y = v.hand ? v.hand[1] : hang[1] + (v.state === 'rise' || v.state === 'fall' ? 3 : 11) - Math.abs(swing) * 3
  b.gun.a = 0
  for (const s of b.cloth) {
    const [x, y] = place(b, s.at, s.x, s.y)
    let px = b.x + x * b.face,
      py = b.y + y
    s.pts.forEach((q, i) => {
      if (i) {
        // Running air pushes the cloth back, falling air pushes it up.
        const a = s.dir + s.curl * i + Math.sin(t * (flow ? 11 : 2.6) - i * 0.9 + s.x) * (0.1 + flow * 0.12),
          ax = Math.cos(a) - flow * 1.5,
          ay = Math.sin(a) - lift * 1.6,
          d = Math.hypot(ax, ay) || 1
        px += (ax / d) * s.seg * b.face
        py += (ay / d) * s.seg
      }
      Object.assign(q, { x: px, y: py, vx: 0, vy: 0 })
    })
  }
}
function drape(b: Body, dt: number) {
  const n = Math.max(1, Math.min(8, Math.round(dt * 120))),
    h = dt / n
  for (const s of b.cloth) {
    const [x, y] = place(b, s.at, s.x, s.y),
      ax = b.x + x * b.face,
      ay = b.y + y,
      first = s.pts[0],
      sx = first.x,
      sy = first.y
    for (let i = 1; i <= n; i++) {
      first.x = sx + ((ax - sx) * i) / n
      first.y = sy + ((ay - sy) * i) / n
      for (let j = 1; j < s.pts.length; j++) {
        const q = s.pts[j],
          r = s.pts[j - 1],
          a = s.dir + s.curl * j + (b.pose[LEAN] + b.tilt.x) * 0.5
        const tx = r.x + Math.cos(a) * s.seg * b.face,
          ty = r.y + Math.sin(a) * s.seg
        q.vx += ((tx - q.x) * s.stiff + Math.sin(b.t * 3.1 + j * 0.8) * 22) * h
        q.vy += ((ty - q.y) * s.stiff + s.fall) * h
        const drag = Math.exp(-7.5 * h)
        q.vx *= drag
        q.vy *= drag
        const ox = q.x,
          oy = q.y
        q.x += q.vx * h
        q.y += q.vy * h
        if (!b.air && q.y > b.y + 1) q.y = b.y + 1
        const dx = q.x - r.x,
          dy = q.y - r.y,
          d = Math.hypot(dx, dy) || 1
        q.x = r.x + (dx / d) * s.seg
        q.y = r.y + (dy / d) * s.seg
        q.vx = Math.max(-900, Math.min(900, (q.x - ox) / h))
        q.vy = Math.max(-900, Math.min(900, (q.y - oy) / h))
      }
    }
  }
}
