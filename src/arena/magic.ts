import { BUBBLE, EMBER, FROST, HOLE, HOOK, PRISM, spell } from './balance.ts'
import { charged, open, shielded } from './interact.ts'
import { box, disc, ring, shine, TAU } from './light.ts'
import type { Block } from './maps.ts'
import { colors, type Bullet, type Match, type Player, type Zone } from './model.ts'
import { clamp } from './move.ts'
import { INK, type Ctx } from './pen.ts'
import { reach, site, target } from './power.ts'
import { fine } from './quality.ts'
import { mirrors, ray } from './strike.ts'
import { BALL, BOW, grenade, LAUNCHER, MINI, RAIL, RPG, SNOW, weapons } from './weapons.ts'
import { suits } from './figure.ts'
import type { Show, Shown } from './show.ts'

// Abilities and what the new weapons fire. Sizes come from the same numbers as the rules, so the edge of a picture is
// the edge of the effect.
const cream = '#fff3d4'
function path(c: Ctx, col: string, w: number, ...p: number[]) {
  c.beginPath()
  c.moveTo(p[0], p[1])
  for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1])
  c.strokeStyle = col
  c.lineWidth = w
  c.stroke()
}
function hole(c: Ctx, z: Zone, s: Match, h: Show, t: number) {
  const age = s.t - z.born,
    { form, r, life } = spell.hole,
    u = clamp(age / form, 0, 1),
    left = z.until - s.t,
    owner = h.bodies.get(z.owner)
  c.save()
  if (age < form + 10 && owner) {
    // A stream from the hand that runs to the point and then lets go.
    const x = owner.x + owner.face * 14,
      y = owner.y - 26,
      a = clamp((age - form) / 10, 0, 1),
      n = 9
    c.lineCap = 'round'
    for (const [w, col] of [
      [7, '#5a2fc0'],
      [2.6, '#e6d4ff'],
    ] as const) {
      c.beginPath()
      for (let i = 0; i <= n; i++) {
        const k = a + ((u - a) * i) / n,
          off = Math.sin(k * 9 + t * 20) * 9 * Math.sin(k * Math.PI)
        const px = x + (z.x - x) * k,
          py = y + (z.y - y) * k + off
        if (i) c.lineTo(px, py)
        else c.moveTo(px, py)
      }
      c.globalAlpha = (w > 4 ? 0.5 : 1) * (1 - a)
      c.lineWidth = w
      c.strokeStyle = col
      c.stroke()
    }
    c.globalAlpha = 1
  }
  if (!open(z, s.t)) {
    ring(c, z.x, z.y, 8 + u * 16, '#a77bff', 3)
    disc(c, z.x, z.y, 4 + u * 12, '#12061f')
    c.restore()
    return
  }
  const near = Math.min(1, (age - form) / 12),
    closing = left < 40 ? left / 40 : 1,
    size = near * (0.55 + 0.45 * closing)
  // The reach: a faint broken line, and darker air towards the middle.
  c.globalAlpha = 0.5
  c.setLineDash([10, 12])
  c.lineDashOffset = -t * 30
  ring(c, z.x, z.y, r, '#a77bff', 2)
  c.setLineDash([])
  c.globalAlpha = 1
  for (const [k, a] of [
    [0.62, 0.13],
    [0.4, 0.17],
    [0.25, 0.26],
  ])
    disc(c, z.x, z.y, r * k * near, '#0c0418' + Math.round(a * 255).toString(16).padStart(2, '0'))
  shine(c, z.x, z.y, 130, '#8a5cff', 0.7)
  // Arms of the spiral, each bent further the closer it comes.
  const arms = fine().swirl > 30 ? 5 : fine().swirl > 15 ? 4 : 3
  c.lineCap = 'round'
  for (let k = 0; k < arms; k++) {
    c.beginPath()
    for (let i = 0; i <= 14; i++) {
      const q = i / 14,
        d = (22 + 92 * (1 - q)) * size,
        a = (k * TAU) / arms - t * 3.4 + q * 3.1
      if (i) c.lineTo(z.x + Math.cos(a) * d, z.y + Math.sin(a) * d * 0.82)
      else c.moveTo(z.x + Math.cos(a) * d, z.y + Math.sin(a) * d * 0.82)
    }
    c.globalAlpha = 0.5
    c.lineWidth = 4
    c.strokeStyle = k % 2 ? '#a77bff' : '#6fd0ff'
    c.stroke()
  }
  c.globalAlpha = 1
  // The core, with a bright rim that is thicker on one side.
  const core = 23 * size + Math.sin(t * 9) * 1.2
  disc(c, z.x, z.y, core + 5, '#d9c2ff')
  disc(c, z.x + 2, z.y + 1, core + 2, '#7a48e8')
  disc(c, z.x, z.y, core, '#07020f')
  ring(c, z.x, z.y, core + 9, '#a77bff', 2, t * 5, t * 5 + 2)
  ring(c, z.x, z.y, core + 13, colors[z.slot], 2, -t * 4, -t * 4 + 1.4)
  // How long it lasts.
  ring(c, z.x, z.y, core + 19, '#ffffff80', 2, -1.571, -1.571 + TAU * clamp(left / life, 0, 1))
  c.restore()
}
// Ice somebody built. It loses its shine, cracks, and shakes just before it goes.
export function iceBlock(c: Ctx, b: Block, z: Zone | undefined, s: Match, t: number) {
  const { w, h } = b,
    left = z ? z.until - s.t : 999,
    worn = z ? 1 - z.hp / spell.frost.hp : 0,
    old = clamp(1 - left / 75, 0, 1),
    crack = Math.max(worn, old)
  c.save()
  c.translate(b.x + (left < 24 && t ? Math.sin(s.t * 2.4) * 1.5 : 0), b.y)
  const slab = (x: number, y: number, a: number, e: number, col: string) => {
    c.fillStyle = col
    c.fillRect(x, y, a, e)
  }
  slab(-3, -3, w + 6, h + 6, INK)
  slab(0, 0, w, h, '#7cc9ee')
  if (w > h) {
    for (let k = 0; k * 20 < w - 8; k++) slab(6 + k * 20, h, 8, 6 + (k % 3) * 5, k % 2 ? '#8fdcff' : '#c4f1ff')
    slab(0, 0, w, 5, '#ffffff')
    slab(12, 9, 26, 3, '#d3f3ff')
    slab(70, 9, 34, 3, '#b9e9ff')
  } else {
    slab(0, 0, 5, h, '#c4f1ff')
    slab(w - 5, 0, 5, h, '#4f9cc8')
    slab(0, 0, w, 5, '#ffffff')
    for (let y = 18; y < h - 8; y += 26) slab(8, y, 7, 12, '#a5e1ff')
  }
  if (z) slab(0, w > h ? h - 3 : h - 4, w, 3, colors[z.slot])
  if (crack > 0.2) {
    c.beginPath()
    const n = Math.ceil(crack * 5)
    for (let k = 0; k < n; k++) {
      const long = Math.max(w, h),
        p = ((k * 0.37 + 0.18) % 1) * long
      let x = w > h ? p : w * 0.5,
        y = w > h ? 0 : p
      c.moveTo(x, y)
      for (let i = 0; i < 3; i++) {
        x += ((((k * 7 + i * 5) % 9) - 4) / 4) * (w > h ? 11 : 9)
        y += w > h ? h / 2.6 : 9
        c.lineTo(clamp(x, 0, w), clamp(y, 0, h))
      }
    }
    c.lineWidth = 3
    c.strokeStyle = '#1d4a68'
    c.stroke()
    c.lineWidth = 1
    c.strokeStyle = '#f4fdff'
    c.stroke()
  }
  c.restore()
}
export function zoneUnder(c: Ctx, z: Zone, s: Match, h: Show, t: number) {
  if (z.kind === HOLE) hole(c, z, s, h, t)
  if (z.kind !== BUBBLE) return
  const age = s.t - z.born,
    grow = Math.min(1, age / 12),
    r = reach.bubble * grow * (2 - grow)
  c.save()
  c.globalAlpha = Math.min(1, (z.until - s.t) / 20)
  disc(c, z.x, z.y, r, '#27c3e026')
  ring(c, z.x, z.y, r - 2 + Math.sin(t * 5) * 1.6, '#8ff6ff', 3)
  ring(c, z.x, z.y, r - 9, '#ffffff', 3, -2.5, -1.8)
  ring(c, z.x, z.y, r + 3, colors[z.slot] || cream, 2)
  for (let i = 0; i < 6; i++) {
    const u = (t * 0.32 + i / 6) % 1
    ring(c, z.x + Math.sin(i * 2.4 + t) * r * 0.6, z.y + r * 0.8 - u * r * 1.6, 2 + (i % 3) * 1.6, '#bdfaff', 1.4)
  }
  c.restore()
}
export function zoneOver(c: Ctx, z: Zone, s: Match, t: number) {
  if (z.kind !== EMBER) return
  const armed = s.t - z.born >= reach.emberArm,
    f = Math.min(1, (z.until - s.t) / 25)
  shine(c, z.x, z.y - 10, 52, '#ff7a2a', (armed ? 0.55 : 0.25) * f)
  for (let i = 0; i < 3; i++) {
    const h = (armed ? 23 : 9) * f * (0.7 + 0.3 * Math.sin(t * 13 + i * 2 + z.id)),
      x = z.x - 12 + i * 12
    c.beginPath()
    c.moveTo(x - 7, z.y)
    c.quadraticCurveTo(x - 6, z.y - h * 0.6, x + Math.sin(t * 9 + i) * 3, z.y - h)
    c.quadraticCurveTo(x + 6, z.y - h * 0.6, x + 7, z.y)
    c.closePath()
    c.fillStyle = i === 1 ? '#ffd45e' : '#ff7a2a'
    c.fill()
  }
  box(c, z.x - reach.ember, z.y - 2, reach.ember * 2, 3, colors[z.slot] || cream)
}
// Behind a fighter.
export function auraUnder(c: Ctx, { p }: Shown, t: number) {
  if (!charged(p)) return
  const last = p.spell < 50
  c.save()
  c.globalAlpha = last && Math.floor(p.spell / 6) % 2 ? 0.3 : 0.85
  shine(c, p.x, p.y - 26, 84, '#ff9a4d', 0.9)
  // Short bolts that jump to a new place a dozen times a second.
  const n = fine().swirl > 15 ? 4 : 2
  c.lineJoin = 'miter'
  for (let k = 0; k < n; k++) {
    const beat = Math.floor(t * 13 + k * 0.37),
      a = (beat * 2.399 + k * 1.57) % TAU,
      pts: number[] = []
    for (let i = 0; i < 4; i++) {
      const d = 15 + i * 9,
        off = (((beat * 31 + i * 17 + k * 7) % 11) - 5) * 1.5
      pts.push(p.x + Math.cos(a) * d - Math.sin(a) * off, p.y - 26 + Math.sin(a) * d * 1.15 + Math.cos(a) * off)
    }
    path(c, '#7a2f0c', 5, ...pts)
    path(c, k % 2 ? '#ffd45e' : '#fff6d8', 2, ...pts)
  }
  c.restore()
}
// In front of a fighter: the shield and the blows it caught.
export function auraOver(c: Ctx, h: Show, { p, b }: Shown, t: number) {
  if (shielded(p)) {
    const age = spell.shield.life - p.spell,
      grow = clamp(age / 9, 0, 1),
      end = p.spell < 75,
      blink = end && Math.floor(p.spell / (p.spell < 30 ? 5 : 9)) % 2,
      r = 42 * (0.6 + 0.4 * grow * (2 - grow)),
      y = p.y - 27,
      col = suits[p.skin].light
    c.save()
    c.globalAlpha = blink ? 0.3 : 1
    disc(c, p.x, y, r, '#3a8ee626')
    // A hexagon that turns inside a ring which runs out with the time.
    c.beginPath()
    for (let i = 0; i <= 6; i++) c.lineTo(p.x + Math.cos(t * 0.8 + i * 1.0472) * r * 0.97, y + Math.sin(t * 0.8 + i * 1.0472) * r * 0.97)
    c.strokeStyle = '#8fd6ff'
    c.lineWidth = 1.6
    c.stroke()
    ring(c, p.x, y, r + 2, INK, 5)
    ring(c, p.x, y, r + 2, '#6fc8ff', 2.6, -1.571, -1.571 + TAU * clamp(p.spell / spell.shield.life, 0, 1))
    ring(c, p.x, y, r - 5, col, 2, t * 2.2, t * 2.2 + 0.9)
    ring(c, p.x, y, r - 5, col, 2, t * 2.2 + 3.14, t * 2.2 + 4.04)
    c.restore()
  }
  for (const q of h.ripples) {
    if (q.id !== p.id) continue
    const u = q.age / 0.3
    c.save()
    c.globalAlpha = 1 - u
    for (let k = 0; k < 3; k++) ring(c, p.x, p.y - 27, 44 + k * 7 * u, k ? '#8fd6ff' : '#ffffff', 5 - k, q.angle - 0.7 + u * 0.3, q.angle + 0.7 - u * 0.3)
    c.restore()
  }
  void b
}
/** What the followed fighter sees before acting: where ice or a black hole will stand, and where the railgun points. */
export function previews(c: Ctx, s: Match, p: Player, blocks: Block[], far: number, t: number) {
  if (!p.hp || s.phase !== 'live') return
  if (p.gun === RAIL && p.kit === PRISM) {
    const on = p.wind ? 1 - p.wind / weapons[RAIL].wind : 0
    c.save()
    c.lineCap = 'round'
    mirrors(blocks, p.x, p.y - 22, p.angle, spell.prism.length, spell.prism.mirrors).forEach((leg, n) => {
      c.globalAlpha = (0.34 + on * 0.5) * 0.8 ** n
      c.setLineDash(on ? [] : [7, 9])
      const k = n ? 0 : Math.min(1, 34 / Math.hypot(leg.dx, leg.dy))
      path(c, INK, 4 + on * 2, leg.x + leg.dx * k, leg.y + leg.dy * k, leg.x + leg.dx, leg.y + leg.dy)
      path(c, on ? '#ffffff' : '#d9b8ff', 1.6 + on * 2, leg.x + leg.dx * k, leg.y + leg.dy * k, leg.x + leg.dx, leg.y + leg.dy)
      if (leg.index >= 0 && n < spell.prism.mirrors) disc(c, leg.x + leg.dx, leg.y + leg.dy, 3, '#f0a8ff')
    })
    c.restore()
    return
  }
  if (p.cool || p.cast || p.spell || p.stun) return
  if (p.kit === FROST) {
    const at = site(s, p, p.angle, blocks)
    c.save()
    c.globalAlpha = 0.5
    c.setLineDash([6, 6])
    c.lineDashOffset = -t * 20
    c.lineWidth = 2
    if (at) {
      const f = spell.frost,
        wall = at.mode === 2,
        w = wall ? f.wall : f.w,
        x = at.x - w / 2,
        y = wall ? at.y - at.h : at.y
      c.fillStyle = '#a8ecff22'
      c.fillRect(x, y, w, at.h)
      c.strokeStyle = '#a8ecff'
      c.strokeRect(x, y, w, at.h)
      if (at.mode === 1) path(c, '#a8ecff', 2, at.x - 7, y - 16, at.x, y - 24, at.x + 7, y - 16)
    }
    c.restore()
  } else if (p.kit === HOLE) {
    const at = target(p, p.angle, far, blocks)
    c.save()
    c.globalAlpha = 0.42
    c.setLineDash([5, 7])
    c.lineDashOffset = -t * 20
    ring(c, at.x, at.y, 17, '#c9a8ff', 2)
    c.setLineDash([])
    disc(c, at.x, at.y, 3, '#c9a8ff')
    c.restore()
  } else if (p.kit === HOOK) {
    const d = ray(blocks, p.x, p.y - 24, p.angle, reach.hook).dist
    if (d < reach.hook - 4) {
      c.save()
      c.globalAlpha = 0.6
      ring(c, p.x + Math.cos(p.angle) * d, p.y - 24 + Math.sin(p.angle) * d, 7, '#9fe08a', 2)
      c.restore()
    }
  }
}
export function beams(c: Ctx, h: Show) {
  c.save()
  c.lineCap = 'round'
  for (const v of h.beams) {
    const u = v.age / 0.34,
      f = (1 - u) ** 1.6,
      x = v.x + Math.cos(v.angle) * v.length,
      y = v.y + Math.sin(v.angle) * v.length
    c.globalAlpha = f * 0.55
    path(c, INK, 15 * f + 2, v.x, v.y, x, y)
    c.globalAlpha = f
    path(c, '#7a5cff', 11 * f + 1, v.x, v.y, x, y)
    path(c, '#f0a8ff', 6.5 * f + 0.8, v.x, v.y, x, y)
    path(c, '#ffffff', 3 * f, v.x, v.y, x, y)
  }
  c.restore()
}
const inner = ['', '#ff8a2c', '#ffb52e', '#5fdcff', '#8a4fd8']
export function blasts(c: Ctx, h: Show, flashes: boolean) {
  for (const v of h.blasts) {
    const t = v.age,
      col = inner[v.kind] || inner[1]
    c.save()
    if (t < 0.24) {
      const u = t / 0.24,
        r = v.r * (0.35 + 0.6 * (1 - (1 - u) ** 3))
      c.globalAlpha = (1 - u) * 0.62
      // A ball with a stepped edge, in three tones.
      for (const [k, tone] of [
        [1, col],
        [0.72, v.kind === 3 ? '#c8fbff' : '#ffd45e'],
        [0.4, '#ffffff'],
      ] as const) {
        c.beginPath()
        for (let i = 0; i < 16; i++) {
          const a = (i * TAU) / 16 + 0.1,
            d = r * k * (i % 2 ? 0.86 : 1)
          c.lineTo(v.x + Math.cos(a) * d, v.y + Math.sin(a) * d)
        }
        c.closePath()
        c.fillStyle = tone
        c.fill()
      }
    }
    if (t < 0.06 && flashes) {
      c.globalAlpha = 0.9
      disc(c, v.x, v.y, v.r * 0.45, '#ffffff')
    }
    // The wave stops at the exact edge of the damage.
    const u = Math.min(1, t / 0.3),
      r = v.r * (1 - (1 - u) ** 2)
    c.globalAlpha = (1 - u) * 0.95
    ring(c, v.x, v.y, r, INK, 9 * (1 - u) + 2)
    ring(c, v.x, v.y, r, '#fff3d4', 5 * (1 - u) + 1)
    c.restore()
  }
}
// Rounds of the new weapons. Returns false for everything the plain shot covers.
export function round(c: Ctx, b: Bullet, s: Match, h: Show, t: number) {
  if (b.thrown) return false
  const a = Math.atan2(b.vy, b.vx),
    trail = h.paths.get(b.id)
  if (b.gun === RPG) {
    c.save()
    c.translate(b.x, b.y)
    c.rotate(a)
    const f = 13 + Math.sin(t * 60) * 5
    shine(c, -14, 0, 40, '#ff9a4a', 0.8)
    for (const [n, w, col] of [
      [f + 9, 6, '#e0591c'],
      [f, 4, '#ffb347'],
      [f * 0.55, 2.2, '#fff6d8'],
    ] as const) {
      c.beginPath()
      c.moveTo(-10, -w)
      c.lineTo(-10 - n, 0)
      c.lineTo(-10, w)
      c.fillStyle = col
      c.fill()
    }
    box(c, -13, -7, 30, 14, INK)
    box(c, -11, -4.5, 20, 9, '#c9d3e6')
    box(c, -11, -4.5, 20, 3, '#ffffff')
    c.beginPath()
    c.moveTo(8, -6)
    c.lineTo(20, 0)
    c.lineTo(8, 6)
    c.fillStyle = '#ff6a45'
    c.fill()
    c.fillStyle = '#ff6a45'
    c.fillRect(-12, -9, 7, 4)
    c.fillRect(-12, 5, 7, 4)
    c.restore()
    return true
  }
  if (b.gun === BOW) {
    if (b.state && trail) serpentine(c, b, trail, s, t)
    else {
      c.save()
      c.translate(b.x, b.y)
      c.rotate(a)
      // An arrow that is already half alive.
      const wave = Math.sin(t * 30) * 3
      c.lineCap = 'round'
      path(c, INK, 7, -22, wave, -12, -wave, 0, 0)
      path(c, '#7be36b', 3.4, -22, wave, -12, -wave, 0, 0)
      c.beginPath()
      c.moveTo(-2, -5)
      c.lineTo(9, 0)
      c.lineTo(-2, 5)
      c.fillStyle = '#d8ff9a'
      c.fill()
      c.restore()
    }
    return true
  }
  if (b.gun === SNOW) {
    c.save()
    c.translate(b.x, b.y)
    c.rotate(t * 14 * (b.vx < 0 ? -1 : 1))
    disc(c, 0, 0, 9.5, INK)
    disc(c, 0, 0, 7.4, '#dff3ff')
    c.fillStyle = '#9fd4f2'
    c.fillRect(1, 1, 4, 4)
    c.fillRect(-5, -1, 3, 3)
    c.fillStyle = '#ffffff'
    c.fillRect(-3, -5, 5, 3)
    c.restore()
    return true
  }
  if (b.gun === LAUNCHER) {
    const left = clamp(grenade.fuse - (s.t - (b.born ?? s.t)), 0, grenade.fuse),
      u = left / grenade.fuse,
      // Blinks faster and faster.
      lit = Math.sin((1 - u) ** 2 * 60) > 0 || left < 8
    c.save()
    c.translate(b.x, b.y)
    if (lit) shine(c, 0, 0, 44, '#ff5a3c', 0.9 - u * 0.4)
    ring(c, 0, 0, 14, INK, 5)
    ring(c, 0, 0, 14, u < 0.35 ? '#ff5a3c' : '#ffe27a', 2.6, -1.571, -1.571 + TAU * u)
    c.rotate((b.x + b.y) * 0.06)
    disc(c, 0, 0, 9, INK)
    disc(c, 0, 0, 7, '#7d8f3a')
    c.fillStyle = '#c8e05a'
    c.fillRect(-5, -5, 7, 3)
    c.fillStyle = lit ? '#ff5a3c' : '#4a5524'
    c.fillRect(-2, -2, 5, 5)
    c.restore()
    return true
  }
  if (b.gun === BALL) {
    if (trail) {
      c.save()
      c.lineCap = 'round'
      for (let i = 1; i < trail.length; i++) {
        c.globalAlpha = (i / trail.length) * 0.75
        path(c, i % 2 ? '#8ff0ff' : '#3a9fd0', 2 + (i / trail.length) * 9, trail[i - 1].x, trail[i - 1].y, trail[i].x, trail[i].y)
      }
      c.restore()
    }
    shine(c, b.x, b.y, 70, '#8ff0ff', 0.9)
    const r = spell.orb.r
    disc(c, b.x, b.y, r + 3, INK)
    disc(c, b.x, b.y, r + 0.5, '#2f9fd8')
    disc(c, b.x - 2, b.y - 2, r * 0.66, '#8ff0ff')
    disc(c, b.x - 3, b.y - 3, r * 0.32, '#ffffff')
    // One dot for every bounce that is left.
    for (let i = 0; i < spell.orb.bounces - (b.state ?? 0); i++) {
      const q = t * 7 + (i * TAU) / spell.orb.bounces
      disc(c, b.x + Math.cos(q) * 18, b.y + Math.sin(q) * 18, 4, INK)
      disc(c, b.x + Math.cos(q) * 18, b.y + Math.sin(q) * 18, 2.5, '#ffffff')
    }
    return true
  }
  if (b.gun === MINI) {
    // Many at once: two strokes each and nothing else.
    const n = Math.hypot(b.vx, b.vy) || 1,
      dx = (b.vx / n) * 20,
      dy = (b.vy / n) * 20
    c.lineCap = 'butt'
    path(c, INK, 5, b.x - dx, b.y - dy, b.x, b.y)
    path(c, '#ffe27a', 2.4, b.x - dx, b.y - dy, b.x, b.y)
    return true
  }
  return false
}
// A snake made of the places its head has been.
function serpentine(c: Ctx, b: Bullet, trail: { x: number; y: number }[], s: Match, t: number) {
  const dir = b.vx < 0 ? -1 : 1,
    dying = clamp((b.left ?? 60) / 30, 0, 1)
  const pts: number[] = []
  let need = 0
  const long = 46
  for (let i = trail.length - 1; i > 0 && need < long; i--) {
    const q = trail[i],
      w = need / long
    pts.push(q.x, q.y - 4 - Math.abs(Math.sin(need * 0.19 - t * 15)) * 5 * (0.35 + w))
    need += Math.hypot(q.x - trail[i - 1].x, q.y - trail[i - 1].y)
  }
  // Right after landing there is no path yet.
  for (let k = pts.length / 2; k < 5; k++) pts.push(b.x - dir * k * 8, b.y - 4 - (k % 2) * 4)
  c.save()
  c.globalAlpha = 0.35 + 0.65 * dying
  c.lineCap = c.lineJoin = 'round'
  path(c, INK, 11, ...pts)
  path(c, '#3f9a45', 7, ...pts)
  path(c, '#a8f08a', 2.4, ...pts)
  const hx = b.x + dir * 5,
    hy = b.y - 8,
    snap = s.events.some((e) => e.type === 'bite' && e.value === 2 && Math.abs(e.x - b.x) < 40) ? 4 : 0
  c.translate(hx, hy)
  c.scale(dir, 1)
  box(c, -7, -7 - snap / 2, 19 + snap, 13 + snap, INK)
  box(c, -5, -5 - snap / 2, 14 + snap, 5, '#7be36b')
  box(c, -5, 1 + snap / 2, 13 + snap, 3, '#3f9a45')
  if (snap) box(c, 1, -1, 9, 3 + snap / 2, '#ff6a7e')
  box(c, 3, -4 - snap / 2, 4, 4, '#fff6a8')
  box(c, 5, -4 - snap / 2, 2, 4, INK)
  if (!snap && Math.floor(t * 4 + b.id) % 3 === 0) {
    box(c, 10, 0, 6, 1.6, '#ff6a7e')
    box(c, 15, -1.6, 3, 1.6, '#ff6a7e')
  }
  c.restore()
}
