import { balance } from './balance.ts'
import { effect, type Match, type Player } from './model.ts'
import { solid, stages, type Block } from './maps.ts'
import { clamp } from './shape.ts'
import type { Hit } from './combat.ts'
import { seen } from './interact.ts'

// Crates that fall, turn, stack and topple, and platforms that hang from chains. One tick is the unit of time.
//
// The crates use sequential impulses with warm starting, the method Box2D is built on: every contact pushes a little,
// several times over, and remembers its push for the next tick. That memory is what lets a tower of eight stand still.
// It runs unchanged in the browser, so pushing a crate answers at once online. All state is plain numbers in the match.
export type Body = {
  i: number // The block of the stage this moves.
  x: number // Its centre.
  y: number
  a: number
  vx: number
  vy: number
  va: number
  rest: number // Ticks spent still. Asleep from SLEEP on.
  hot: number // Ticks until it may hurt someone again.
  by: number // Who last moved it, for the credit.
}
export const SLEEP = 40
const GRAVITY = 0.42,
  ROUNDS = 10,
  SLOP = 0.35,
  GRIP = 0.5
export const awake = (b: Body) => b.rest < SLEEP
const kindOf = (s: Match, b: Body) => stages[s.map].blocks[b.i].kind
export const hung = (s: Match, b: Body) => kindOf(s, b) === 'swing'
export function assemble(map: number): Body[] {
  const list: Body[] = []
  stages[map].blocks.forEach((b, i) => {
    if (b.free) list.push({ i, x: b.x + b.w / 2, y: b.y + b.h / 2, a: 0, vx: 0, vy: 0, va: 0, rest: b.kind === 'swing' ? 0 : SLEEP, hot: 0, by: 0 })
  })
  return list
}
export const bodyOf = (s: Match, i: number) => (stages[s.map]?.blocks[i]?.free ? s.bodies.find((b) => b.i === i) : undefined)
// Everything touching a woken crate wakes with it, so nothing keeps floating where its support used to be.
export function wake(s: Match, b: Body) {
  if (hung(s, b)) return
  const todo = [b],
    seen = new Set<Body>(todo)
  while (todo.length) {
    const a = todo.pop()!
    a.rest = 0
    for (const o of s.bodies) {
      if (seen.has(o) || Math.abs(o.x - a.x) > 74 || Math.abs(o.y - a.y) > 74) continue
      seen.add(o)
      todo.push(o)
    }
  }
}
// A blow at a point. Off-centre blows turn the crate. Hanging platforms swing and tilt instead.
export function shove(s: Match, i: number, x: number, y: number, ix: number, iy: number, by = 0) {
  const b = bodyOf(s, i)
  if (!b) return
  if (by) b.by = by
  if (hung(s, b)) {
    b.vx += ix * 0.035
    b.va += clamp((x - b.x) * iy * 0.000028, -0.006, 0.006)
    return
  }
  wake(s, b)
  const rx = clamp(x - b.x, -25, 25),
    ry = clamp(y - b.y, -25, 25)
  b.vx = clamp(b.vx + ix, -13, 13)
  b.vy = clamp(b.vy + iy, -13, 13)
  b.va = clamp(b.va + (rx * iy - ry * ix) / 620, -0.3, 0.3)
}
export function blastBodies(s: Match, x: number, y: number, r: number, power: number, by = 0) {
  for (const b of s.bodies) {
    const dx = b.x - x,
      dy = b.y - y,
      d = Math.hypot(dx, dy)
    if (d < r + 30) {
      const k = power * (1 - d / (r + 60))
      shove(s, b.i, x, y, (dx / (d || 1)) * k, (dy / (d || 1)) * k - k * 0.3, by)
    }
  }
}

type Box = { x: number; y: number; c: number; s: number; hx: number; hy: number; b: Body | null; key: number }
type Contact = { a: Box; o: Box; x: number; y: number; nx: number; ny: number; gap: number; key: number; pn: number; pt: number; mn: number; mt: number; bias: number }
// The remembered pushes, per match. A copy of a match simply starts without them.
const memory = new WeakMap<Match, Map<number, [number, number]>>()
const boxOf = (x: number, y: number, a: number, hx: number, hy: number, b: Body | null, key: number): Box => ({ x, y, c: Math.cos(a), s: Math.sin(a), hx, hy, b, key })
// Where two boxes touch: up to two points on the edge that sinks deepest.
function touching(a: Box, o: Box, out: Contact[]) {
  const dx = o.x - a.x,
    dy = o.y - a.y,
    ra = Math.hypot(a.hx, a.hy),
    ro = Math.hypot(o.hx, o.hy)
  if (a.b && o.b && dx * dx + dy * dy > (ra + ro) ** 2) return
  let best = -Infinity,
    axis = -1,
    flip = 1
  const c = Math.abs(a.c * o.c + a.s * o.s),
    k = Math.abs(a.c * o.s - a.s * o.c)
  for (let i = 0; i < 4; i++) {
    const q = i < 2 ? a : o,
      nx = i % 2 ? -q.s : q.c,
      ny = i % 2 ? q.c : q.s,
      d = dx * nx + dy * ny
    const mine = i % 2 ? q.hy : q.hx,
      other = i < 2 ? o : a,
      theirs = i % 2 ? other.hy * c + other.hx * k : other.hx * c + other.hy * k
    const gap = Math.abs(d) - mine - theirs
    if (gap > 0.6) return
    // A small preference for the first axes keeps the choice from flickering on a level stack.
    if (gap > best + (i ? 0.08 : 0)) {
      best = gap
      axis = i
      flip = d < 0 ? -1 : 1
    }
  }
  const q = axis < 2 ? a : o,
    p = axis < 2 ? o : a,
    dir = axis < 2 ? flip : -flip
  // The reference face looks along n, away from q. t runs along the face.
  const nx = (axis % 2 ? -q.s : q.c) * dir,
    ny = (axis % 2 ? q.c : q.s) * dir,
    hn = axis % 2 ? q.hy : q.hx,
    ht = axis % 2 ? q.hx : q.hy,
    tx = -ny,
    ty = nx
  // The edge of the other box that faces back the most.
  const u = nx * p.c + ny * p.s,
    v = -nx * p.s + ny * p.c
  let ax, ay, bx, by
  if (Math.abs(u) > Math.abs(v)) {
    const e = u > 0 ? -p.hx : p.hx
    ax = p.x + e * p.c + p.hy * p.s
    ay = p.y + e * p.s - p.hy * p.c
    bx = p.x + e * p.c - p.hy * p.s
    by = p.y + e * p.s + p.hy * p.c
  } else {
    const e = v > 0 ? -p.hy : p.hy
    ax = p.x - e * p.s - p.hx * p.c
    ay = p.y + e * p.c - p.hx * p.s
    bx = p.x - e * p.s + p.hx * p.c
    by = p.y + e * p.c + p.hx * p.s
  }
  let da = (ax - q.x) * tx + (ay - q.y) * ty,
    db = (bx - q.x) * tx + (by - q.y) * ty
  if (da > db) {
    ;[ax, ay, bx, by, da, db] = [bx, by, ax, ay, db, da]
  }
  if (db <= -ht || da >= ht) return
  const cut = (at: number) => {
    const f = (at - da) / (db - da || 1)
    return [ax + (bx - ax) * f, ay + (by - ay) * f]
  }
  const ends = [da < -ht ? cut(-ht) : [ax, ay], db > ht ? cut(ht) : [bx, by]]
  const sign = axis < 2 ? 1 : -1
  ends.forEach(([x, y], n) => {
    const gap = (x - q.x) * nx + (y - q.y) * ny - hn
    if (gap > 0.6) return
    out.push({ a, o, x, y, nx: nx * sign, ny: ny * sign, gap, key: (a.key * 64 + o.key) * 2 + n, pn: 0, pt: 0, mn: 0, mt: 0, bias: 0 })
  })
}
const MASS = 1,
  TURN = 1 / 417
// weight: fighters press on what they stand on.
export function physics(s: Match, blocks: Block[]) {
  if (!s.bodies.length) return
  const stage = stages[s.map]
  let moving = false
  for (const b of s.bodies) {
    if (b.hot) b.hot--
    if (stage.blocks[b.i].kind === 'swing') sway(s, b, stage.blocks[b.i])
    else moving ||= awake(b)
  }
  if (!moving) return
  const crates: Box[] = [],
    walls: Box[] = [],
    list: Contact[] = []
  for (const b of s.bodies) {
    const p = stage.blocks[b.i]
    if (p.kind === 'swing') continue
    if (awake(b)) {
      b.vy = Math.min(14, b.vy + GRAVITY)
      for (const a of s.players)
        if (a.hp && a.ground === b.i) {
          b.vy += 0.16
          b.va += clamp(a.x - b.x, -25, 25) * 0.00016
        }
    }
    crates.push(boxOf(b.x, b.y, b.a, p.w / 2, p.h / 2, b, b.i))
  }
  blocks.forEach((b, i) => {
    if (b.w && !stage.blocks[i]?.free && (b.kind !== 'ice' || b.firm)) walls.push(boxOf(b.x + b.w / 2, b.y + b.h / 2, b.a || 0, b.w / 2, b.h / 2, null, i))
  })
  for (let i = 0; i < crates.length; i++) {
    const a = crates[i],
      up = awake(a.b!)
    for (let j = i + 1; j < crates.length; j++) if (up || awake(crates[j].b!)) touching(a, crates[j], list)
    if (up)
      for (const w of walls)
        if (Math.abs(w.x - a.x) < w.hx + 40 && Math.abs(w.y - a.y) < w.hy + 40) touching(a, w, list)
  }
  // A moving crate that runs into a sleeping one wakes it. Otherwise the sleeper counts as part of the ground.
  for (const c of list) {
    const p = c.a.b!,
      q = c.o.b
    if (!q || awake(p) === awake(q)) continue
    const m = awake(p) ? p : q
    if (Math.abs(m.vx) + Math.abs(m.vy - GRAVITY) + Math.abs(m.va) * 25 > 0.7) wake(s, awake(p) ? q : p)
  }
  const was = memory.get(s),
    now = new Map<number, [number, number]>()
  const free = (b: Body | null) => (b && awake(b) ? 1 : 0)
  for (const c of list) {
    const p = free(c.a.b),
      q = free(c.o.b),
      ax = c.x - c.a.x,
      ay = c.y - c.a.y,
      ox = c.x - c.o.x,
      oy = c.y - c.o.y,
      an = ax * c.ny - ay * c.nx,
      on = ox * c.ny - oy * c.nx,
      at = ax * c.nx + ay * c.ny,
      ot = ox * c.nx + oy * c.ny
    c.mn = 1 / (p * (MASS + TURN * an * an) + q * (MASS + TURN * on * on) || 1)
    c.mt = 1 / (p * (MASS + TURN * at * at) + q * (MASS + TURN * ot * ot) || 1)
    c.bias = -0.2 * Math.min(0, c.gap + SLOP)
    const old = was?.get(c.key)
    if (old) {
      c.pn = old[0]
      c.pt = old[1]
      push(c, c.pn, c.pt)
    }
    // How hard they meet, before anything is solved.
    if (!old && (p || q)) {
      const hit = -speed(c, c.nx, c.ny)
      if (hit > 3.4) knock(s, c, hit)
    }
  }
  for (let n = 0; n < ROUNDS; n++)
    for (const c of list) {
      const before = c.pn
      c.pn = Math.max(0, c.pn + c.mn * (c.bias - speed(c, c.nx, c.ny)))
      push(c, c.pn - before, 0)
      const most = c.pn * GRIP,
        side = c.pt
      c.pt = clamp(c.pt - c.mt * speed(c, -c.ny, c.nx), -most, most)
      push(c, 0, c.pt - side)
    }
  for (const c of list) now.set(c.key, [c.pn, c.pt])
  memory.set(s, now)
  const touches = new Map<Body, boolean>()
  for (const c of list) {
    if (c.a.b) touches.set(c.a.b, true)
    if (c.o.b) touches.set(c.o.b, true)
  }
  let calm = true
  for (const b of s.bodies) {
    if (hung(s, b) || !awake(b)) continue
    b.vx = clamp(b.vx * 0.998, -14, 14)
    b.vy = clamp(b.vy, -14, 14)
    b.va = clamp(b.va * 0.992, -0.3, 0.3)
    b.x += b.vx
    b.y += b.vy
    b.a += b.va
    const still = Math.abs(b.vx) < 0.09 && Math.abs(b.vy) < 0.09 && Math.abs(b.va) < 0.0022 && touches.get(b)
    if (still) b.rest = Math.min(SLEEP - 1, b.rest + 1)
    else b.rest = 0
    if (b.rest < SLEEP - 1) calm = false
    if (b.x < -60 || b.x > 1340 || b.y > 800) lose(s, b)
  }
  // A pile falls asleep as a whole. One crate still rocking keeps its neighbours up.
  for (const b of s.bodies) {
    if (b.rest !== SLEEP - 1 || hung(s, b)) continue
    if (!calm && s.bodies.some((o) => o.rest < SLEEP - 1 && !hung(s, o) && Math.abs(o.x - b.x) < 64 && Math.abs(o.y - b.y) < 64)) continue
    b.rest = SLEEP
    b.vx = b.vy = b.va = 0
  }
}
function speed(c: Contact, nx: number, ny: number) {
  const a = c.a.b,
    o = c.o.b
  let v = 0
  if (o && awake(o)) v += (o.vx - o.va * (c.y - c.o.y)) * nx + (o.vy + o.va * (c.x - c.o.x)) * ny
  if (a && awake(a)) v -= (a.vx - a.va * (c.y - c.a.y)) * nx + (a.vy + a.va * (c.x - c.a.x)) * ny
  return v
}
function push(c: Contact, n: number, t: number) {
  const px = c.nx * n - c.ny * t,
    py = c.ny * n + c.nx * t,
    a = c.a.b,
    o = c.o.b
  if (a && awake(a)) {
    a.vx -= px
    a.vy -= py
    a.va -= TURN * ((c.x - c.a.x) * py - (c.y - c.a.y) * px)
  }
  if (o && awake(o)) {
    o.vx += px
    o.vy += py
    o.va += TURN * ((c.x - c.o.x) * py - (c.y - c.o.y) * px)
  }
}
// Hard landings are heard, raise dust and wear the wood.
function knock(s: Match, c: Contact, hit: number) {
  effect(s, c, 'thud', Math.round(hit))
  for (const b of [c.a.b, c.o.b]) {
    if (!b || !awake(b) || hit < 8) continue
    s.wear[b.i] = Math.min(balance.crate - 1, (s.wear[b.i] || 0) + Math.round((hit - 7) * 6))
  }
  // Credit follows the push through a chain of crates.
  const [p, q] = [c.a.b, c.o.b]
  if (p && q) {
    if (p.by && !q.by) q.by = p.by
    else if (q.by && !p.by) p.by = q.by
  }
}
export function lose(s: Match, b: Body) {
  if (!s.broken.includes(b.i)) s.broken.push(b.i)
  s.bodies = s.bodies.filter((o) => o !== b)
}
// A slab on three chains. It swings sideways like a pendulum and tilts under whoever stands off its middle.
// The chains run over wheels in the ceiling, so a tilt draws links up on one side and lets them down on the other.
export const CHAIN = 430
function sway(s: Match, b: Body, p: Block) {
  const x0 = p.x + p.w / 2,
    y0 = p.y + p.h / 2
  let turn = 0
  for (const a of s.players) if (a.hp && a.ground === b.i) turn += clamp((a.x - b.x) / (p.w / 2), -1, 1)
  if (s.moment && stages[s.map].wind) b.vx += gust(s, s.t) * 0.034
  b.vx = (b.vx - (GRAVITY / CHAIN) * (b.x - x0)) * 0.988
  b.vx = clamp(b.vx, -2.2, 2.2)
  b.x = clamp(b.x + b.vx, x0 - 46, x0 + 46)
  // Past eight degrees the chains pull back much harder.
  const over = Math.max(0, Math.abs(b.a) - 0.14) * Math.sign(b.a)
  b.va = (b.va + turn * 0.00042 - b.a * 0.0045 - over * 0.05 - b.vx * 0.00012) * 0.95
  b.va = clamp(b.va, -0.012, 0.012)
  b.a = clamp(b.a + b.va, -0.21, 0.21)
  const d = b.x - x0
  b.y = y0 - (CHAIN - Math.sqrt(CHAIN * CHAIN - d * d))
  b.vy = 0
}
// The wind in the Crimson Abyss: nothing while the warning shows, then one long breath.
export function gust(s: Match, t: number) {
  if (!s.moment) return 0
  const n = t - s.moment.start - balance.eventWarning
  if (n < 0 || n > 190) return 0
  return Math.sin((n / 190) * Math.PI) * (s.moment.side ? 1 : -1)
}
// A crate that comes down on somebody hurts by how fast they meet. Leaning on one never does.
export function crush(s: Match, hits: Hit[]) {
  for (const b of s.bodies) {
    if (b.hot || !awake(b) || Math.abs(b.vx) + Math.abs(b.vy) < 5 || hung(s, b)) continue
    for (const p of [...seen(s), ...s.monsters]) {
      if (!p.hp || ('warn' in p && p.warn)) continue
      const dx = p.x - b.x,
        dy = p.y - 22 - b.y
      if (Math.abs(dx) > 41 || Math.abs(dy) > 50) continue
      const vx = b.vx - ('dx' in p ? p.dx : p.vx),
        vy = b.vy - ('dy' in p ? p.dy : p.vy),
        d = Math.hypot(dx, dy) || 1,
        hit = (vx * dx + vy * dy) / d
      // The crate itself has to be moving at the fighter, not only the fighter at the crate.
      if (hit < 5.5 || (b.vx * dx + b.vy * dy) / d < 4) continue
      b.hot = 34
      hits.push({
        target: p,
        source: b.by === p.id ? 0 : b.by,
        amount: Math.min(45, Math.round((hit - 3) * 4.2)),
        kick: (Math.sign(dx) || 1) * Math.min(7, hit * 0.7),
        cause: 'Falling crate',
        angle: Math.atan2(vy, vx),
      })
      break
    }
  }
}
export const riding = (s: Match, p: Player) => bodyOf(s, p.ground)
// Every solid thing that is not a body, for callers that only need the ground.
export const fixed = (b: Block) => solid(b) && !b.free
