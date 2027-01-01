import type { Match } from './model.ts'
import { stages, type Block } from './maps.ts'
import { ABYSS, column, geyser, grid, lane, laneEnd, LASERS, TOWER, trapAt, trapOf, VOLCANO } from './traps.ts'
import { view } from './palette.ts'
type C = CanvasRenderingContext2D
// The pictures of what traps.ts does. Every width and height comes from the same numbers as the hit areas.
const ink = '#0b1024'
const box = (c: C, x: number, y: number, w: number, h: number, col: string, a = 1) => {
  c.globalAlpha = a
  c.fillStyle = col
  c.fillRect(x, y, w, h)
}
const snap = (v: number) => Math.round(v / 4) * 4
// Behind the platforms: the pool, the column, the wall guns and the abyss.
export function perilsBack(c: C, s: Match, t: number, blocks: Block[]) {
  if (s.map < VOLCANO) return
  c.save()
  if (s.map === VOLCANO) lava(c, s, t)
  if (s.map === LASERS) guns(c, s)
  if (s.map === ABYSS) brink(c, t)
  void blocks
  c.restore()
}
// In front of them: what is deadly right now has to be seen.
export function perilsFront(c: C, s: Match, t: number, blocks: Block[]) {
  if (s.map < VOLCANO) return
  c.save()
  if (s.map === LASERS) beam(c, s, t, blocks)
  if (s.map === TOWER) line(c, t)
  if (s.map === VOLCANO) burst(c, s, t)
  c.restore()
}
const left = 300,
  right = 980
function lava(c: C, s: Match, t: number) {
  const v = trapOf(s)!,
    top = geyser.surface,
    hot = v.phase === 'warn' ? v.u : v.phase === 'fire' ? 1 : 0
  box(c, left, top + 4, right - left, 40, '#7a2412')
  box(c, left, top + 16, right - left, 24, '#a83a14')
  // The surface moves in steps, slowly.
  for (let x = left; x < right; x += 20) {
    const y = top + snap(Math.sin(x * 0.03 + t * 1.3) * 5)
    box(c, x, y, 20, 8, '#ff9a3c')
    box(c, x, y + 8, 20, 12, '#e0591c')
  }
  for (let i = 0; i < 9; i++) {
    const u = (t * 0.35 + i * 0.37) % 1
    box(c, snap(left + 30 + ((i * 197) % (right - left - 60))), top + 20 - snap(u * 12), 8, 4, '#ffd27a', 1 - u)
  }
  if (!hot) return
  // Brighter and brighter over exactly the width that will erupt.
  box(c, v.x - geyser.half, top - 4, geyser.half * 2, 28, '#ffd76a', 0.35 + hot * 0.6)
  if (v.phase !== 'warn') return
  for (let i = 0; i < 4 + hot * 10; i++) {
    const u = (v.u * 5 + i * 0.29) % 1,
      x = v.x - geyser.half + 8 + ((i * 53) % (geyser.half * 2 - 16))
    box(c, snap(x), top - snap(u * (14 + hot * 34)), 8 - 4 * Math.round(u), 8 - 4 * Math.round(u), i % 3 ? '#ffb24a' : '#fff0b0', 1 - u * 0.7)
  }
}
function burst(c: C, s: Match, t: number) {
  const v = trapOf(s)!,
    l = v.x - geyser.half,
    w = geyser.half * 2
  if (v.phase === 'warn') {
    // Both edges of the column, all the way up, and a fill that rises with the time that is left.
    const h = geyser.surface - geyser.top,
      on = view.flashes ? 0.55 + 0.45 * Math.sin(v.u * v.u * 40) : 0.9
    for (let y = geyser.top; y < geyser.surface - 8; y += 24) {
      box(c, l - 2, y, 4, 12, '#ff8a3c', on)
      box(c, l + w - 2, y, 4, 12, '#ff8a3c', on)
    }
    box(c, l, geyser.surface - h * v.u, w, h * v.u, '#ff7a2a', 0.13)
    box(c, l, geyser.surface - 34, w, 6, ink, 0.8)
    box(c, l, geyser.surface - 34, w * v.u, 6, '#ffd76a')
    return
  }
  if (v.phase !== 'fire') return
  const y = column(v.u),
    h = geyser.surface - y
  if (h < 4) return
  box(c, l - 4, y, w + 8, h, ink, 0.55)
  box(c, l, y, w, h, '#d9481a', 0.93)
  box(c, l + 12, y, w - 24, h, '#ff8a2c', 0.95)
  box(c, l + 34, y, w - 68, h, '#ffd76a', 0.95)
  for (let i = 0; i < 16; i++) {
    const u = (t * 2.6 + i * 0.191) % 1
    box(c, snap(l + 4 + ((i * 41) % (w - 16))), y + h * (1 - u), 8, 20, i % 2 ? '#fff0b0' : '#ffb24a', 0.8)
  }
  // A blunt head of thrown lava.
  for (let i = 0; i < 7; i++) box(c, l - 8 + i * 19, y - 8 - snap(6 + 8 * Math.sin(t * 21 + i * 2)), 16, 16, i % 2 ? '#ff8a2c' : '#ffb24a')
}
function guns(c: C, s: Match) {
  const v = trapAt(s.map, s.t, s.round)!
  for (const y of lane.heights)
    for (const d of [1, -1]) {
      const live = v.phase !== 'rest' && v.y === y && v.dir === d,
        x = d > 0 ? lane.x0 : lane.x1,
        q = (a: number, b: number, w: number, h: number, col: string, al = 1) => box(c, d > 0 ? x + a : x - a - w, y + b, w, h, col, al)
      q(-28, -18, 30, 36, ink)
      q(-24, -14, 24, 28, '#2a3550')
      q(-24, -14, 24, 4, '#4a5d86')
      q(0, -8, 12, 16, ink)
      q(0, -5, 10, 10, live ? '#ff6a45' : '#3a4767')
      // Cools down slowly after a shot.
      const age = s.t - v.n * lane.every - lane.fire
      const warm = v.phase === 'rest' && v.y === y && v.dir === d && v.n > 0 && age > 0 && age < 70 ? 1 - age / 70 : 0
      if (warm) q(0, -5, 10, 10, '#ff6a45', warm)
      q(-16, -4, 8, 8, live ? '#ffd27a' : '#59698f')
    }
}
function beam(c: C, s: Match, t: number, blocks: Block[]) {
  const v = trapOf(s)!
  if (v.phase === 'rest') return
  const end = laneEnd(v, blocks),
    l = Math.min(v.x, end.x),
    w = Math.abs(end.x - v.x)
  if (v.phase === 'warn') {
    const on = view.flashes ? 0.5 + 0.5 * Number(Math.floor(v.u * v.u * 16) % 2 === 0) : 0.9
    box(c, l, v.y - 1.5, w, 3, '#ff5a3c', on)
    // The full height of what is coming, faint, and a bar at the gun that runs out.
    box(c, l, v.y - lane.r, w, lane.r * 2, '#ff5a3c', 0.1 + v.u * 0.1)
    const x = v.dir > 0 ? lane.x0 + 16 : lane.x1 - 76
    box(c, x - 2, v.y - 28, 64, 9, ink, 0.85)
    box(c, x, v.y - 26, 60 * (1 - v.u), 5, '#ffb347')
    // Arrows run the way the shot will go.
    for (let k = 0; k < 5; k++) {
      const u = (k / 5 + v.u * 1.5) % 1,
        ax = v.x + v.dir * w * u
      c.globalAlpha = 0.9 * Math.sin(u * Math.PI)
      c.fillStyle = '#ffb347'
      c.beginPath()
      c.moveTo(ax + v.dir * 9, v.y)
      c.lineTo(ax - v.dir * 6, v.y - 7)
      c.lineTo(ax - v.dir * 6, v.y + 7)
      c.fill()
    }
    return
  }
  const f = Math.min(1, (1 - v.u) * 3),
    r = lane.r * (0.55 + 0.45 * f)
  box(c, l, v.y - r - 3, w, r * 2 + 6, ink, 0.5 * f)
  box(c, l, v.y - r, w, r * 2, '#ff4a2c', 0.95 * f)
  box(c, l, v.y - r * 0.55, w, r * 1.1, '#ffb27a', f)
  box(c, l, v.y - r * 0.22, w, r * 0.44, '#ffffff', f)
  for (let k = 0; k < 9; k++) box(c, snap(end.x - v.dir * ((k * 7 + t * 200) % 26)) - 3, v.y - 20 + ((k * 13) % 40), 6, 4, '#ffd27a', f)
}
function line(c: C, t: number) {
  const { x0, x1, y, r } = grid
  // Hatching starts where the danger starts.
  box(c, x0, y - r, x1 - x0, 720 - y + r, '#ff3d5c', 0.1)
  c.globalAlpha = 0.35
  c.fillStyle = '#ff3d5c'
  for (let x = x0; x < x1; x += 32) {
    c.beginPath()
    c.moveTo(x, 720)
    c.lineTo(x + 12, 720)
    c.lineTo(x + 28, y + r)
    c.lineTo(x + 16, y + r)
    c.fill()
  }
  const beat = 0.5 + 0.5 * Math.sin(t * 5)
  box(c, x0, y - r, x1 - x0, r * 2, '#ff3d5c', 0.24)
  box(c, x0, y - 3, x1 - x0, 6, '#ff3d5c')
  box(c, x0, y - 1, x1 - x0, 2, '#ffffff', 0.7 + 0.3 * beat)
  for (const x of [x0, x1 - 14]) {
    box(c, x, y - 14, 14, 28, ink)
    box(c, x + 3, y - 10, 8, 20, '#ff6a7e')
  }
}
function brink(c: C, t: number) {
  const y = stages[ABYSS].brink ?? 712
  // A dark mouth that closes over whatever falls, and a broken line exactly where a fall ends.
  for (let k = 0; k < 8; k++) box(c, 0, y - 64 + k * 9, 1280, 720 - y + 64 - k * 9, '#0a0618', 0.1)
  for (let x = -((t * 14) % 40); x < 1280; x += 40) box(c, snap(x), y - 2, 20, 4, '#c05cff', 0.75)
  for (let i = 0; i < 20; i++) {
    const u = (t * 0.22 + i * 0.137) % 1
    box(c, snap((i * 227) % 1280), y - 46 + snap(u * 44), 4, 8, '#c05cff', 0.45 * (1 - u))
  }
}
