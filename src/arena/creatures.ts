import type { Monster } from './model.ts'
import { warnings } from './encounters.ts'
import { FILL, HALO, OUTLINE, SOLID, dab, dot, limb, oval, pen, shape, stroke, type Ctx } from './pen.ts'

// Fang, Wisp and Golem, drawn with the same pen as the couriers. Every attack reads as crouch, strike, recover, and the
// crouch follows the warning timer the match already uses.
const ivory = '#fff4ce',
  ink = '#10142c',
  danger = '#ff4a68'
const out = (u: number) => 1 - (1 - u) ** 3
function fang(m: Monster, t: number, u: number) {
  const run = m.wind || m.attack || m.cd > 64 ? 0 : Math.sin(m.x * 0.16),
    leap = m.attack ? 1 : 0,
    tired = m.cd > 64 ? 1 : 0,
    low = u * 7 + tired * 4,
    back = u * -9 + leap * 6
  const fur = '#3aa389',
    dim = '#226d68',
    lit = '#8ff0ae'
  // Tail, legs, body, head.
  limb([-17 + back, 2 + low, -29 + back, -4 + Math.sin(t * 7) * 3, -37 + back, -13 + Math.sin(t * 7 + 1) * 5 + tired * 12], 6, dim)
  const leg = (x: number, a: number, far: boolean) => {
    const fx = leap ? x + (x > 0 ? 17 : -17) : x + a * 9,
      fy = leap ? 13 : 21 - Math.max(0, a) * 5
    limb([x + back, 6 + low, x + back * 0.5 + a * 3, 14 + low * 0.4, fx, fy], 6, far ? dim : fur)
    shape([fx - 4, fy - 2, fx + 6, fy - 2, fx + 9, fy + 2, fx - 4, fy + 2], far ? dim : ivory)
  }
  leg(13, -run, true)
  leg(-13, run, true)
  shape([-21 + back, -5 + low, -8 + back, -12 + low, 12 + back, -10 + low, 17 + back, 5 + low, 6 + back, 12 + low, -16 + back, 10 + low], fur, true)
  for (let i = 0; i < 4; i++) shape([-16 + i * 7 + back, -7 + low, -15 + i * 7 + back - u * 3, -17 + low - u * 5, -9 + i * 7 + back, -8 + low], lit)
  dab([-14 + back, 5 + low, 8 + back, 7 + low, 4 + back, 11 + low, -13 + back, 9 + low], dim, true)
  leg(11, run, false)
  leg(-15, -run, false)
  const hx = 17 + back * 0.7 + leap * 6,
    hy = -7 + low * 1.1 + tired * 5,
    jaw = leap ? 11 : u * 8
  shape([hx - 4, hy + 4, hx + 16, hy + 4 + jaw * 0.5, hx + 14, hy + 9 + jaw, hx - 4, hy + 10 + jaw * 0.4], dim)
  shape([hx - 11, hy - 6, hx - 6, hy - 20, hx + 1, hy - 9], fur)
  shape([hx - 10, hy - 8, hx + 6, hy - 11, hx + 20, hy - 1, hx + 19, hy + 5, hx - 8, hy + 7], fur)
  dab([hx + 3, hy + 4, hx + 6, hy + 11, hx + 9, hy + 4, hx + 13, hy + 4, hx + 15.5, hy + 11, hx + 18, hy + 4], ivory)
  dab([hx + 1, hy - 6, hx + 10, hy - 4, hx + 2, hy], m.wind || m.attack ? danger : '#ffe27a')
  dot(hx + 18, hy, 2, 1.8, ink)
}
function wisp(m: Monster, t: number, u: number) {
  const dive = m.attack ? 1 : 0,
    tired = m.cd > 64 ? 1 : 0,
    flap = dive ? -1.05 : u ? 0.95 * u : Math.sin(t * (tired ? 9 : 17)) * 0.55
  const c = pen.c
  for (const d of [-1, 1]) {
    c.save()
    c.translate(d * 5, -3)
    c.scale(d, 1)
    c.rotate(-flap)
    shape([0, -3, 13, -21, 31, -20, 27, -5, 15, 3, 24, 12, 13, 17, 0, 6], '#8d4fd6', true)
    dab([5, -4, 15, -15, 25, -15, 21, -6, 11, 0], '#d79cff', true)
    dot(20, -11, 3, 3, ivory)
    c.restore()
  }
  limb([-3, -13, -8, -22, -13, -24], 2.6, '#8d4fd6')
  limb([3, -13, 8, -22, 13, -24], 2.6, '#8d4fd6')
  shape([-9, -10, 9, -10, 11, 2, 6, 15, 0, 22 + dive * 6, -6, 15, -11, 2], '#5a2f9c', true)
  // The lantern in its belly swells before a dive.
  oval(0, 4, 6.4 + u * 4, 7.6 + u * 4, m.wind || m.attack ? danger : '#ffc460')
  dot(0, 4, 3 + u * 2.6, 4 + u * 2.6, ivory)
  dot(-4.4, -7, 3, 3.6, ivory)
  dot(4.4, -7, 3, 3.6, ivory)
  dot(-3.6, -6.4, 1.6, 2.2, ink)
  dot(5.2, -6.4, 1.6, 2.2, ink)
}
function golem(m: Monster, t: number, u: number) {
  const slam = m.attack ? 1 : 0,
    tired = m.cd > 64 ? 1 : 0,
    walk = m.wind || slam || tired ? 0 : Math.sin(m.x * 0.12),
    y = -u * 5 + slam * 8 + tired * 6 - Math.abs(walk) * 2
  const rock = '#a4545a',
    dim = '#6c3345',
    hot = m.wind || slam ? danger : '#ffb04f'
  for (const d of [-1, 1]) {
    const lift = Math.max(0, walk * d) * 5
    shape([d * 12 - 8, 8 + y * 0.4, d * 12 + 8, 8 + y * 0.4, d * 13 + 10, 22 - lift, d * 13 - 10, 22 - lift], dim)
  }
  // Fists go up through the whole warning, then come down.
  const arm = (d: number) => {
    const fx = d * (30 - u * 12 - slam * 2),
      fy = slam ? 14 : tired ? 15 : 9 - u * 58 + walk * d * 4
    limb([d * 19, -10 + y, d * (31 - u * 6), (fy - 10 + y) / 2, fx, fy], 11, dim)
    shape([fx - 11, fy - 10, fx + 9, fy - 11, fx + 13, fy + 2, fx + 8, fy + 11, fx - 9, fy + 11, fx - 13, fy], rock)
    dab([fx - 7, fy - 7, fx + 6, fy - 8, fx + 4, fy - 4, fx - 7, fy - 3], '#d98379')
    dot(fx, fy + 3, 3, 3, hot)
  }
  arm(-1)
  shape([-23, -16 + y, -10, -25 + y, 12, -25 + y, 24, -15 + y, 20, 8 + y, 9, 15 + y, -10, 15 + y, -21, 8 + y], rock)
  dab([-19, -15 + y, -9, -22 + y, 11, -22 + y, 19, -15 + y, 5, -13 + y], '#d98379')
  dab([-21, 2 + y, -4, 9 + y, -8, 14 + y, -20, 8 + y], dim)
  stroke([-12, 3 + y, -4, -3 + y, 1, 6 + y, 9, -2 + y, 14, 4 + y], 2.2, hot)
  shape([-12, -28 + y, 13, -28 + y, 16, -13 + y, 9, -8 + y, -9, -8 + y, -14, -14 + y], dim)
  dab([-6, -20 + y, 0, -18 + y, 0, -14 + y, -6, -15 + y], hot)
  dab([12, -20 + y, 5, -18 + y, 5, -14 + y, 12, -15 + y], hot)
  shape([-12, -28 + y, -9, -37 + y, -4, -28 + y], rock)
  shape([4, -28 + y, 9, -38 + y, 13, -28 + y], rock)
  arm(1)
}
export function pose(c: Ctx, m: Monster, t: number) {
  const u = m.wind ? out(1 - m.wind / warnings[m.kind]) : 0,
    fly = m.kind === 1
  c.save()
  c.scale(Math.cos(m.angle) < 0 ? -1 : 1, 1)
  if (fly) {
    c.translate(0, Math.sin(t * 4) * 3)
    if (m.attack) c.rotate(Math.atan2(Math.sin(m.angle), Math.abs(Math.cos(m.angle))) - 0.9)
  }
  if (m.hurt > 4) {
    c.translate(-3, 0)
    c.rotate(-0.14)
    c.scale(1.08, 0.92)
  }
  pen.c = c
  const draw = () => [fang, wisp, golem][m.kind](m, t, u)
  pen.mode = HALO
  pen.color = m.wind || m.attack ? danger : ['#2c7d6c', '#7a45bd', '#9a5a45'][m.kind]
  draw()
  pen.mode = OUTLINE
  draw()
  pen.mode = FILL
  draw()
  if (m.hurt > 5) {
    pen.mode = SOLID
    pen.color = '#ffffff'
    draw()
  }
  pen.mode = FILL
  c.restore()
  const full = [46, 32, 86][m.kind]
  if (m.hp < full) {
    c.fillStyle = ink
    c.beginPath()
    c.roundRect(-22, -47, 44, 6, 3)
    c.fill()
    c.fillStyle = '#ffb27a'
    c.beginPath()
    c.roundRect(-21, -46, Math.max(4, (42 * m.hp) / full), 4, 2)
    c.fill()
  }
}
