import {fill,stroke} from '../i18n/canvas.ts'
import {displayName,literal,arabic} from '../i18n/index.ts'
import { pose as beast } from './creatures.ts'
import { scenery, terrain, momentArt, painted } from './scenery.ts'
import { cannon, shade } from './props.ts'
import { crosshair } from './crosshair.ts'
import { palette, themes, view as look } from './palette.ts'
import { hud, plate, tags, text } from './hud.ts'
import { gift, balance, FEATHER, SPARK, TONIC } from './balance.ts'
import { ray } from './strike.ts'
import { shock, trapBeat, warnings } from './encounters.ts'
import { colors, field, heart, match, overtime, radius, setup, type Match, type Player, type Monster, type Zone } from './model.ts'
import { stages, type Block } from './maps.ts'
import { weapons } from './weapons.ts'
import { clamp } from './move.ts'
import { drawFigure, hands } from './figure.ts'
import { arm, grips, icon } from './gear.ts'
import { FILL, INK, OUTLINE, pen, type Ctx } from './pen.ts'
import { reach, EMBER, ORB, BUBBLE, ICE, HOOK } from './power.ts'
import { advance, cardAt, toWorld, CASE, GLOW, PUFF, RING, SHARD, SPARK_LINE, STAR, type Fx, type Show, type Shown } from './show.ts'
import type { Body } from './rig.ts'
export { toWorld, type Fx }

const cream = palette.text,
  gold = palette.gold,
  red = palette.danger,
  TAU = Math.PI * 2
const box = (c: Ctx, x: number, y: number, w: number, h: number, color: string) => {
  c.fillStyle = color
  c.fillRect(x, y, w, h)
}
function ring(c: Ctx, x: number, y: number, r: number, color: string, width = 3, start = 0, end = TAU) {
  c.beginPath()
  c.arc(x, y, Math.max(0, r), start, end)
  c.strokeStyle = color
  c.lineWidth = width
  c.stroke()
}
function disc(c: Ctx, x: number, y: number, r: number, color: string) {
  c.beginPath()
  c.arc(x, y, Math.max(0, r), 0, TAU)
  c.fillStyle = color
  c.fill()
}
// Soft light, rendered once per colour and then stamped additively.
const halos = new Map<string, HTMLCanvasElement>()
function shine(c: Ctx, x: number, y: number, r: number, color: string, alpha: number) {
  let im = halos.get(color)
  if (!im) {
    im = document.createElement('canvas')
    im.width = im.height = 128
    const g = im.getContext('2d')!,
      v = g.createRadialGradient(64, 64, 0, 64, 64, 64)
    v.addColorStop(0, color)
    v.addColorStop(0.35, color + '66')
    v.addColorStop(1, color + '00')
    g.fillStyle = v
    g.fillRect(0, 0, 128, 128)
    halos.set(color, im)
  }
  // Light is a hint, not a subject: small, faint, and never enough to hide an outline.
  const was = c.globalAlpha
  r *= 0.72
  c.globalCompositeOperation = 'lighter'
  c.globalAlpha = was * clamp(alpha, 0, 1) * 0.4
  c.drawImage(im, x - r, y - r, r * 2, r * 2)
  c.globalAlpha = was
  c.globalCompositeOperation = 'source-over'
}
let edges: HTMLCanvasElement | undefined
function vignette(c: Ctx) {
  if (!edges) {
    edges = document.createElement('canvas')
    edges.width = 320
    edges.height = 180
    const g = edges.getContext('2d')!
    g.scale(1, 180 / 320)
    const v = g.createRadialGradient(160, 160, 95, 160, 160, 215)
    v.addColorStop(0, '#04081a00')
    v.addColorStop(1, '#04081ab8')
    g.fillStyle = v
    g.fillRect(0, 0, 320, 320)
  }
  c.drawImage(edges, 0, 0, 1280, 720)
}
// A weapon on its own, outlined like one in a hand.
function tool(c: Ctx, k: number, size = 1) {
  c.save()
  c.scale(size, size)
  c.translate(-grips[k].length / 2 + 4, 0)
  pen.c = c
  for (const mode of [OUTLINE, FILL]) {
    pen.mode = mode
    arm(k)
  }
  c.restore()
}
function crest(c: Ctx, x: number, y: number, size: number, t: number) {
  c.save()
  c.translate(x, y)
  c.scale(size, size)
  c.rotate(t)
  for (let i = 0; i < 12; i++) {
    c.rotate(TAU / 12)
    c.beginPath()
    c.moveTo(0, 0)
    c.lineTo(-13, -92)
    c.lineTo(13, -92)
    c.closePath()
    c.fillStyle = i % 2 ? '#ffda8326' : '#ffda8312'
    c.fill()
  }
  c.restore()
}
const progress = (p: Player) => (p.reload ? 1 - p.reload / weapons[p.gun].reload : 0)
function aura(c: Ctx, p: Player, t: number) {
  if (p.shield) {
    c.save()
    c.globalAlpha = 0.24
    disc(c, p.x, p.y - 28, 41, '#79fff9')
    c.globalAlpha = 0.95
    ring(c, p.x, p.y - 28, 41, '#b8fffb', 2.6)
    ring(c, p.x, p.y - 28, 35, '#ffffff', 2.4, -2.6 + Math.sin(t * 2) * 0.2, -1.7 + Math.sin(t * 2) * 0.2)
    c.restore()
  }
  if (p.bonus === FEATHER || p.flair > 10)
    for (const d of [-1, 1])
      for (let j = 0; j < 3; j++) {
        c.save()
        c.translate(p.x + d * 11, p.y - 32)
        c.scale(d, 1)
        c.rotate(-0.5 + j * 0.42 - Math.abs(Math.sin(t * 6)) * 0.3)
        c.beginPath()
        c.ellipse(17, 0, 17 - j * 2.5, 4.6, 0, 0, TAU)
        c.fillStyle = j ? '#cdb6f5' : '#f2e6ff'
        c.fill()
        c.lineWidth = 2
        c.strokeStyle = INK
        c.stroke()
        c.restore()
      }
  if (p.bonus === SPARK || (p.flair > 0 && p.flair <= 10))
    for (let j = 0; j < 4; j++) {
      const a = t * 9 + j * 1.571
      disc(c, p.x + Math.cos(a) * 25, p.y - 7 + Math.sin(a) * 6, 2.8, gold)
    }
}
function aimLine(c: Ctx, p: Player, blocks: Block[]) {
  if (!p.wind || (p.gun !== 3 && p.gun !== 7)) return
  const w = weapons[p.gun],
    len = ray(blocks, p.x, p.y - 22, p.angle, w.range).dist,
    u = 1 - p.wind / w.wind,
    locked = p.gun === 3 && p.wind <= 4
  c.save()
  c.translate(p.x, p.y - 22)
  c.rotate(p.angle)
  c.globalAlpha = locked ? 1 : 0.35 + u * 0.4
  const wide = locked ? 3.4 : 1 + u * 1.6
  box(c, 34, -wide / 2, Math.max(0, len - 34), wide, locked ? '#ff4a5e' : p.gun === 3 ? '#ff9aa0' : w.color)
  disc(c, len, 0, locked ? 6 : 3.5, locked ? '#ffffff' : '#ff9aa0')
  c.restore()
}
function rope(c: Ctx, p: Player, b: Body) {
  if (!p.cast || p.skin !== HOOK) return
  const [fx, fy] = hands(b, p.gun, b.gun.stretch, 0).farShoulder
  const x = b.x + (fx + 13) * b.face,
    y = b.y + fy - 8
  for (const [w, col] of [
    [6, INK],
    [2.6, '#ffe2a0'],
  ] as const) {
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(p.hookX, p.hookY)
    c.lineWidth = w
    c.strokeStyle = col
    c.lineCap = 'round'
    c.stroke()
  }
  disc(c, p.hookX, p.hookY, 7, INK)
  disc(c, p.hookX, p.hookY, 4.4, '#ffcf5a')
}
function monster(c: Ctx, m: Monster, t: number, blocks: Block[]) {
  c.save()
  c.translate(m.x, m.y - 22)
  if (m.warn) {
    const u = 1 - m.warn / 66
    shine(c, 0, 0, 90, '#ff7a4a', 0.4 + u * 0.4)
    disc(c, 0, 0, 34 * Math.min(1, u * 2), '#1a0f24e0')
    ring(c, 0, 0, 37, '#ff9146', 5)
    ring(c, 0, 0, 28, cream, 4, -1.571, -1.571 + TAU * u)
    text(c, 0, 11, '!', gold, 32)
    text(c, 0, -46, 'AMBUSH', cream, 16)
    c.restore()
    return
  }
  if (m.wind || m.attack) {
    const u = m.attack ? 1 : 1 - m.wind / warnings[m.kind]
    if (m.kind === 2) {
      const [left, right] = shock(m, blocks)
      box(c, -left, -8, left + right, 30, '#ff365030')
      box(c, -left * u, 14, (left + right) * u, 8, '#ff5f73')
      box(c, -left, 19, left + right, 3, red)
      text(c, 0, -76, '↑ JUMP', cream, 16)
    } else {
      c.save()
      c.rotate(m.angle)
      c.beginPath()
      c.roundRect(-20, -34, m.reach + 52, 68, 34)
      c.fillStyle = '#ff365022'
      c.fill()
      c.lineWidth = 2
      c.strokeStyle = red
      c.stroke()
      c.beginPath()
      c.roundRect(-20, -34, 40 + (m.reach + 12) * u, 68, 34)
      c.fillStyle = '#ff365038'
      c.fill()
      c.restore()
    }
  }
  beast(c, m, t)
  c.restore()
}
function zone(c: Ctx, z: Zone, s: Match, t: number) {
  const age = s.t - z.born,
    left = z.until - s.t,
    col = colors[z.slot] || cream
  if (z.kind === EMBER) {
    const armed = age >= reach.emberArm,
      f = Math.min(1, left / 25)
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
    box(c, z.x - reach.ember, z.y - 2, reach.ember * 2, 3, col)
  } else if (z.kind === ORB) {
    const pulse = 1 + Math.sin(t * 12) * 0.08,
      u = z.fuse ? 1 - z.fuse / reach.fuse : 0
    if (z.fuse) {
      // The exact area that is about to be hit.
      disc(c, z.x, z.y, reach.orb, '#ffcf4a2e')
      ring(c, z.x, z.y, reach.orb, '#ffe9a8', 3)
      ring(c, z.x, z.y, reach.orb * (1 - u), '#ffffff', 4)
    } else ring(c, z.x, z.y, reach.orb, '#ffcf4a40', 1.5)
    shine(c, z.x, z.y, 80, '#ffb52e', 0.85)
    for (let i = 0; i < 8; i++) {
      const a = t * 2.4 + (i * TAU) / 8
      c.save()
      c.translate(z.x, z.y)
      c.rotate(a)
      c.beginPath()
      c.moveTo(11, -4)
      c.lineTo(20 * pulse, 0)
      c.lineTo(11, 4)
      c.fillStyle = '#ffcf4a'
      c.fill()
      c.restore()
    }
    disc(c, z.x, z.y, 12.5 * pulse, INK)
    disc(c, z.x, z.y, 10 * pulse, '#ffc23d')
    disc(c, z.x - 2, z.y - 2, 5.4 * pulse, '#fff6d0')
    ring(c, z.x, z.y, 14.5 * pulse, col, 2)
  } else if (z.kind === BUBBLE) {
    const grow = Math.min(1, age / 12),
      r = reach.bubble * grow * (2 - grow),
      f = Math.min(1, left / 20)
    c.save()
    c.globalAlpha = f
    disc(c, z.x, z.y, r, '#27c3e026')
    ring(c, z.x, z.y, r - 2 + Math.sin(t * 5) * 1.6, '#8ff6ff', 3)
    ring(c, z.x, z.y, r - 9, '#ffffff', 3, -2.5, -1.8)
    ring(c, z.x, z.y, r + 3, col, 2)
    for (let i = 0; i < 6; i++) {
      const u = (t * 0.32 + i / 6) % 1
      ring(c, z.x + Math.sin(i * 2.4 + t) * r * 0.6, z.y + r * 0.8 - u * r * 1.6, 2 + (i % 3) * 1.6, '#bdfaff', 1.4)
    }
    c.restore()
  } else if (z.kind === ICE && left < 45 && left % 12 < 6) ring(c, z.x, z.y - reach.iceRise, 20, '#ffffff', 2)
}
function slashes(c: Ctx, h: Show) {
  for (const v of h.slashes) {
    const w = weapons[v.gun],
      f = 1 - v.age / 0.13
    c.save()
    c.translate(v.x, v.y)
    c.scale(v.face, 1)
    c.globalAlpha = f
    if (v.gun === 7) {
      c.rotate(v.to)
      for (const [y, len] of [
        [-9, 0.72],
        [9, 0.72],
        [0, 1],
      ]) {
        c.beginPath()
        c.moveTo(v.r * 0.25, y)
        c.lineTo(v.r * len, y * 0.3)
        c.lineWidth = y ? 3 : 6 * f
        c.lineCap = 'round'
        c.strokeStyle = y ? w.color : '#ffffff'
        c.stroke()
      }
    } else {
      // A crescent that is thick at the blade and thins out behind it.
      const back = Math.max(v.from, v.to - 1.9),
        n = 14
      for (const [out, deep, col] of [
        [1.05, 0.66, w.color],
        [1.01, 0.3, '#ffffff'],
      ] as const) {
        c.beginPath()
        for (let i = 0; i <= n; i++) {
          const a = back + ((v.to - back) * i) / n
          c.lineTo(Math.cos(a) * v.r * out, Math.sin(a) * v.r * out)
        }
        for (let i = n; i >= 0; i--) {
          const a = back + ((v.to - back) * i) / n,
            r = v.r * (out - deep * (i / n) ** 1.5 * f)
          c.lineTo(Math.cos(a) * r, Math.sin(a) * r)
        }
        c.closePath()
        c.globalAlpha = f * (col === '#ffffff' ? 0.9 : 0.62)
        c.fillStyle = col
        c.fill()
      }
    }
    c.restore()
  }
}
function bits(c: Ctx, h: Show) {
  c.lineCap = 'round'
  for (let i = 0; i < h.live; i++) {
    const q = h.bits[i],
      f = q.life / q.full
    c.fillStyle = c.strokeStyle = q.color
    c.globalAlpha = Math.min(1, f * 2)
    switch (q.kind) {
      case SPARK_LINE: {
        const d = Math.hypot(q.vx, q.vy) || 1,
          n = Math.min(34, d * 0.045)
        c.lineWidth = q.size * f + 0.6
        c.beginPath()
        c.moveTo(q.x, q.y)
        c.lineTo(q.x - (q.vx / d) * n, q.y - (q.vy / d) * n)
        c.stroke()
        break
      }
      case PUFF:
        c.globalAlpha = f * 0.3
        disc(c, q.x, q.y, q.size * (1.7 - f * 0.9), q.color)
        break
      case GLOW:
        disc(c, q.x, q.y, q.size * f, q.color)
        break
      case RING:
        ring(c, q.x, q.y, q.size * (1 - f * f), q.color, 1 + 8 * f * f)
        break
      case STAR: {
        const r = q.size * (0.6 + 0.4 * f)
        c.globalAlpha = 1
        c.beginPath()
        for (let k = 0; k < 8; k++) {
          const a = q.turn + (k * TAU) / 8,
            d = k % 2 ? r * 0.36 : k === 0 ? r * 1.5 : r * 0.85
          c.lineTo(q.x + Math.cos(a) * d, q.y + Math.sin(a) * d)
        }
        c.closePath()
        c.fill()
        disc(c, q.x, q.y, r * 0.42, '#ffffff')
        break
      }
      default: {
        const s = q.size,
          a = Math.cos(q.turn) * s,
          b = Math.sin(q.turn) * s,
          k = q.kind === CASE ? 0.45 : 0.8
        c.beginPath()
        c.moveTo(q.x + a, q.y + b)
        c.lineTo(q.x - b * k, q.y + a * k)
        c.lineTo(q.x - a, q.y - b)
        c.lineTo(q.x + b * k, q.y - a * k)
        c.closePath()
        c.fill()
      }
    }
  }
  c.globalAlpha = 1
}
function shot(c: Ctx, b: Match['bullets'][number], t: number, slow: boolean) {
  const w = weapons[b.gun],
    a = Math.atan2(b.vy, b.vx)
  c.save()
  c.translate(b.x, b.y)
  if (b.thrown) {
    c.rotate(t * 26 * (b.vx < 0 ? -1 : 1))
    tool(c, b.gun, b.gun === 7 ? 0.7 : 0.9)
    c.restore()
    return
  }
  c.rotate(a)
  const n = (b.gun === 3 ? 46 : b.gun === 2 ? 17 : 26) * (slow ? 0.55 : 1),
    r = b.gun === 3 ? 4.4 : b.gun === 2 ? 3.6 : 3.4
  c.lineCap = 'round'
  c.beginPath()
  c.moveTo(-n, 0)
  c.lineTo(0, 0)
  c.strokeStyle = INK
  c.lineWidth = r * 2 + 3.6
  c.stroke()
  c.beginPath()
  c.moveTo(-n, -0.7)
  c.lineTo(0, -r)
  c.arc(0, 0, r, -Math.PI / 2, Math.PI / 2)
  c.lineTo(-n, 0.7)
  c.closePath()
  c.fillStyle = w.color
  c.fill()
  disc(c, 0, 0, r * 0.56, '#ffffff')
  c.restore()
}
function pickups(c: Ctx, s: Match, t: number, view: number, prompt: string, second: string) {
  for (const a of s.items) {
    if (!a.gun || a.wait > balance.dropWarning) continue
    const col = a.gun < 0 ? gift(a.gun).color : weapons[a.gun].color,
      near = !a.wait && s.players.find((p) => (second || p.id === view) && p.hp && Math.hypot(p.x - a.x, p.y - a.y) < 49)
    const y = a.y - 34 + Math.sin(t * 3 + a.x) * 4
    c.beginPath()
    c.ellipse(a.x, a.y - 2, 25, 5, 0, 0, TAU)
    c.fillStyle = col
    c.fill()
    if (a.wait) shine(c, a.x, y, 56, col, 0.3)
    if (a.wait) {
      const u = 1 - a.wait / balance.dropWarning
      box(c, a.x - 13 * u, a.y - 150, 26 * u, 148, col + '3a')
      box(c, a.x - 1.5, a.y - 150, 3, 146, col)
      ring(c, a.x, y, 25, col, 3, -1.571, -1.571 + TAU * u)
      c.globalAlpha = 0.5
    }
    // The rim tells the kind apart without colour: weapons sit in a ring, gifts in a square.
    if (a.gun > 0) {
      disc(c, a.x, y, 24, '#0b1024e6')
      ring(c, a.x, y, 24, near ? '#ffffff' : col, near ? 3.4 : 2)
    } else {
      c.beginPath()
      c.roundRect(a.x - 22, y - 22, 44, 44, 9)
      c.fillStyle = '#0b1024e6'
      c.fill()
      c.lineWidth = near ? 3.4 : 2
      c.strokeStyle = near ? '#ffffff' : col
      c.stroke()
    }
    c.save()
    c.translate(a.x, y)
    if (a.gun > 0) {
      c.rotate(-0.42)
      tool(c, a.gun, Math.min(0.95, 40 / grips[a.gun].length))
    } else {
      pen.c = c
      for (const mode of [OUTLINE, FILL]) {
        pen.mode = mode
        icon(a.gun, col)
      }
    }
    c.restore()
    c.globalAlpha = 1
    if (a.wait && s.players.some((p) => p.hp && Math.hypot(p.x - a.x, p.y - a.y) < 90)) continue
    const useless = near && (a.gun === near.gun || a.gun === near.bonus || (a.gun === TONIC && near.hp === balance.hp)),
      name = a.gun === TONIC ? '+' + balance.tonic + ' HP' : a.gun < 0 ? gift(a.gun).name : weapons[a.gun].name
    if (!near) {
      c.globalAlpha = 0.86
      text(c, clamp(a.x, 50, 1230), y - 33, name, col, 13)
      c.globalAlpha = 1
      continue
    }
    const label = useless
      ? a.gun === TONIC
        ? 'Full health'
        : 'Already equipped'
      : (second && near.slot === 1 ? second : prompt) + '  ·  ' + (a.gun < TONIC && near.bonus ? 'Swap · ' : '') + name
    const x = clamp(a.x, 96, 1184),
      top = Math.max(76, y - 76)
    plate(c, x - 86, top - 16, 172, 23, col)
    text(c, x, top, label, col, 15, 'center', 162)
  }
}
function traps(c: Ctx, s: Match) {
  if (!s.rules.hazards) return
  stages[s.map].traps.forEach(([x, y], i) => {
    const beat = trapBeat(s.t, i),
      up = beat >= 252,
      warn = beat >= 198
    c.beginPath()
    c.roundRect(x - 36, y - 6, 72, 9, 4)
    c.fillStyle = warn ? red : INK
    c.fill()
    if (warn) {
      shine(c, x, y - 12, 74, '#ff3d5c', up ? 0.7 : 0.45)
      text(c, x, y - (up ? 72 : 22), '!', cream, 25)
    }
    const h = up ? 56 * Math.min(1, (beat - 251) / 3) : warn ? 9 : 4
    for (let k = -2; k <= 2; k++) {
      c.beginPath()
      c.moveTo(x + 14 * k - 7, y - 3)
      c.lineTo(x + 14 * k, y - 3 - h * (k % 2 ? 0.86 : 1))
      c.lineTo(x + 14 * k + 7, y - 3)
      c.closePath()
      c.fillStyle = up ? '#ffe3e0' : red
      c.fill()
      c.lineWidth = 2
      c.strokeStyle = INK
      c.stroke()
    }
  })
}
function fighters(c: Ctx, h: Show, shown: Shown[], view: number, blocks: Block[], t: number) {
  // The followed fighter is drawn last, so a pile-up never hides it.
  const order = [...shown].sort((a, b) => Number(a.p.id === view) - Number(b.p.id === view))
  for (const { p, b } of order) {
    aimLine(c, p, blocks)
    rope(c, p, b)
    aura(c, p, t)
    c.save()
    if (!p.online) c.globalAlpha = 0.55
    pen.halo = (p.id === view ? 2.4 : 3.6) * (look.outline / 100)
    drawFigure(c, b, { gun: p.gun, reload: progress(p) }, colors[p.slot], !h.calm)
    c.restore()
    if (p.cast && p.skin === 1) {
      const down = p.cast <= 78
      ring(c, p.x, p.y - 26, 32 + (down ? 6 : 0), '#ff8f6b', 3)
      if (down) shine(c, p.x, p.y - 26, 90, '#ff5f45', 0.7)
    }
    if (p.stun)
      for (let i = 0; i < 3; i++) {
        const a = t * 7 + (i * TAU) / 3
        disc(c, p.x + Math.cos(a) * 17, p.y - 76 + Math.sin(a) * 5, 3.2, gold)
      }
  }
  for (const q of h.corpses) {
    c.save()
    c.translate(q.x, q.y - 26)
    c.rotate(q.turn)
    c.translate(-q.x, 26 - q.y)
    c.globalAlpha = clamp((1.3 - q.age) / 0.25, 0, 1)
    q.b.x = q.x
    q.b.y = q.y
    drawFigure(c, q.b, { gun: 0, reload: 0, empty: true }, colors[q.slot], false)
    c.restore()
  }
  for (const q of h.loose) {
    c.save()
    c.globalAlpha = clamp((1.6 - q.age) / 0.3, 0, 1)
    c.translate(q.x, q.y - 6)
    c.rotate(q.turn)
    tool(c, q.gun, 0.9)
    c.restore()
  }
}
function banner(c: Ctx, value: string, sub: string, age: number, calm: boolean) {
  const u = calm ? 1 : Math.min(1, age / 130),
    f = clamp((950 - age) / 200, 0, 1)
  if (!f) return
  c.save()
  c.globalAlpha = f
  c.translate(640, 172)
  const z = calm ? 1 : 2.1 - 1.1 * (1 - (1 - u) ** 3)
  c.scale(z, z)
  c.rotate(-0.035)
  c.font = '700 76px "Outfit Variable",sans-serif'
  c.textAlign = 'center'
  c.lineJoin = 'round'
  c.lineWidth = 16
  c.strokeStyle = INK
  stroke(c,value, 0, 0)
  c.fillStyle = gold
  fill(c,value, 0, 0)
  if (sub) {
    c.font = '700 24px "Outfit Variable",sans-serif'
    c.lineWidth = 7
    stroke(c,sub, 0, 40)
    c.fillStyle = cream
    fill(c,sub, 0, 40)
  }
  c.restore()
}
function countdown(c: Ctx, s: Match, calm: boolean) {
  const n = Math.ceil(s.frames / 60),
    u = 1 - (s.frames % 60 || 60) / 60,
    tint = stages[s.map].tint
  plate(c, 440, 92, 400, 62, tint)
  text(c, 640, 117, stages[s.map].name.toUpperCase(), tint, 21, 'center', 380)
  text(c, 640, 142, s.leaders.length ? 'Tiebreak' : 'Round ' + s.round + ' of ' + s.rules.rounds + '  ·  Last player standing', cream, 16, 'center', 380)
  c.save()
  c.translate(890, 123)
  const z = calm ? 1 : 1 + 0.7 * Math.max(0, 1 - u * 5)
  c.scale(z, z)
  c.globalAlpha = calm ? 1 : clamp((1 - u) * 3, 0, 1)
  c.font = '700 74px "Outfit Variable",sans-serif'
  c.textAlign = 'center'
  c.lineJoin = 'round'
  c.lineWidth = 13
  c.strokeStyle = INK
  stroke(c,String(n), 0, 26)
  c.fillStyle = [gold, '#ff9d63', '#ff6d6d'][3 - n] || gold
  fill(c,String(n), 0, 26)
  c.restore()
}
function card(c: Ctx, s: Match, h: Show, shown: Shown[], calm: boolean) {
  const age = h.now - cardAt(h)
  if (age < 0) return
  const win = shown.find((v) => v.p.id === s.winner),
    u = calm ? 1 : 1 - (1 - Math.min(1, age / 260)) ** 3
  c.save()
  c.globalAlpha = u
  c.translate(0, (1 - u) * 60)
  if (win) {
    crest(c, 640, 286, 2.2, h.t * 0.5)
    c.save()
    c.translate(640, 322)
    c.scale(2.3, 2.3)
    c.translate(-win.b.x, -win.b.y)
    drawFigure(c, win.b, { gun: win.p.gun, reload: 0 }, colors[win.p.slot], false)
    c.restore()
  }
  const col = win ? colors[win.p.slot] : gold
  plate(c, 372, 334, 536, 132, col)
  text(c, 640, 383, win ? 'P' + (win.p.slot + 1) + '  ' + literal(displayName(win.p.name)) + (arabic ? ' حسم الجولة' : ' wins') : 'Draw  ·  No point', cream, 40, 'center', 500)
  // The last line of the feed already says who did it and with what.
  const [how] = (s.feed[0] || '').split('  ›  '),
    cause = how.split('  /  ').pop()
  text(c, 640, 413, win && h.finale && cause ? 'Finished with  ' + cause : s.phase === 'result' && !win ? 'Everyone fell' : 'Last one standing', col, 18, 'center', 500)
  const step = Math.min(96, 480 / s.players.length)
  s.players.forEach((p, i) => {
    const x = 640 + (i - (s.players.length - 1) / 2) * step
    text(c, x - 12, 448, 'P' + (p.slot + 1), colors[p.slot], 17)
    text(c, x + 16, 448, '✦ ' + p.wins, gold, 17)
  })
  c.restore()
}
export function paint(
  canvas: HTMLCanvasElement,
  s: Match,
  now: number,
  view: number,
  cross: number[] | null,
  fx: Fx[],
  motion: boolean,
  contrast: boolean,
  labels: boolean,
  prompt: string,
  secondPrompt = '',
  shake = false,
  reduced = false,
  keys: string[] = [],
) {
  const c = canvas.getContext('2d')!,
    calm = !motion || reduced,
    k = canvas.width / 1280,
    blocks = field(s),
    { h, shown } = advance(canvas, s, now, view, fx, blocks, calm, shake),
    t = calm ? 0 : h.t,
    cam = h.cam
  c.save()
  c.setTransform(k, 0, 0, k, 0, 0)
  scenery(c, s, calm ? 0 : h.drive, contrast, cam, calm ? 0 : h.energy)
  // Darkens the corners of the background only. Fighters keep their full colour everywhere.
  vignette(c)
  c.save()
  c.translate(640 + h.sx, 360 + h.sy)
  c.scale(cam.z, cam.z)
  c.translate(-cam.x, -cam.y)
  momentArt(c, s)
  for (const z of s.zones) if (z.kind === BUBBLE) zone(c, z, s, t)
  blocks.forEach((b, i) => terrain(c, b, i, s, h.scars))
  cannon(c, s, blocks, h.t, calm)
  shade(c, s, blocks)
  traps(c, s)
  for (const z of s.zones) if (z.kind !== BUBBLE) zone(c, z, s, t)
  pickups(c, s, t, view, prompt, secondPrompt)
  if (overtime(s) >= 0) {
    const r = radius(s),
      [hx, hy] = heart(s)
    c.beginPath()
    c.rect(-40, -40, 1360, 800)
    c.arc(hx, hy - 22, r, 0, TAU, true)
    c.fillStyle = '#c4123a42'
    c.fill('evenodd')
    ring(c, hx, hy - 22, r, INK, 8)
    ring(c, hx, hy - 22, r, red, 4)
  }
  for (const m of s.monsters) monster(c, m, t, blocks)
  slashes(c, h)
  fighters(c, h, shown, view, blocks, t)
  for (const b of s.bullets) shot(c, b, t, s.zones.some((z) => z.kind === BUBBLE && z.owner !== b.owner && Math.hypot(z.x - b.x, z.y - b.y) < reach.bubble))
  for (const e of fx) {
    const u = (now - e.at) / 500
    if (u < 0 || u > 1) continue
    if (e.type === 'trail') {
      c.save()
      c.translate(e.x, e.y)
      c.rotate(e.angle || 0)
      c.globalAlpha = (1 - u) ** 2
      const w = 7 * (1 - u) + 1
      box(c, 0, -w / 2, e.value, w, '#ff6199')
      box(c, 0, -w / 5, e.value, w / 2.5, '#ffffff')
      c.restore()
    } else if (e.type === 'precision' && view === e.owner && u < 0.55) {
      const d = 22 + (calm ? 0 : u * 22)
      c.globalAlpha = 1 - u
      for (let i = 0; i < 4; i++) ring(c, e.x, e.y - 24, d, '#ff6688', 4, 0.5 + i * 1.571, 1.07 + i * 1.571)
      c.globalAlpha = 1
    }
  }
  bits(c, h)
  if (look.flashes) for (const v of h.lights) shine(c, v.x, v.y, v.r, v.color, (v.life / v.full) * (calm ? 0.35 : 0.6))
  for (const v of h.numbers) {
    const pop = calm ? 1 : 1 + 0.55 * Math.max(0, 1 - v.age * 9),
      f = clamp((0.8 - v.age) * 4, 0, 1)
    c.globalAlpha = f
    c.font = '700 ' + Math.round(v.size * pop) + 'px "Outfit Variable",sans-serif'
    c.textAlign = 'center'
    c.lineJoin = 'round'
    c.lineWidth = 5.5
    c.strokeStyle = INK
    const y = v.y - (calm ? 0 : 34 * (1 - (1 - Math.min(1, v.age * 2.2)) ** 2))
    stroke(c,v.value, v.x, y)
    c.fillStyle = v.color
    fill(c,v.value, v.x, y)
  }
  c.globalAlpha = 1
  const film = !calm && !!h.finale && now < cardAt(h)
  if (!film && s.phase !== 'result') tags(c, { ...s, players: shown.map((v) => v.p) }, view, labels, !!secondPrompt, cross && toWorld(canvas, cross))
  c.restore()
  const me = s.players.find((p) => p.id === view)
  if (s.phase === 'live' && me?.hp && me.hp < 45 && !secondPrompt) {
    const a = look.flashes ? 0.2 + (calm ? 0 : 0.08 * Math.sin(now / 170)) : 0.12
    c.save()
    c.globalAlpha = a
    const g = c.createLinearGradient(0, 0, 1280, 0)
    g.addColorStop(0, '#ff2a4a')
    g.addColorStop(0.13, '#ff2a4a00')
    g.addColorStop(0.87, '#ff2a4a00')
    g.addColorStop(1, '#ff2a4a')
    c.fillStyle = g
    c.fillRect(0, 0, 1280, 720)
    c.restore()
  }
  if (film) {
    const u = Math.min(1, (now - h.finale!.at) / 160) * clamp((cardAt(h) - now) / 160, 0, 1)
    box(c, 0, 0, 1280, 56 * u, '#04081a')
    box(c, 0, 720 - 56 * u, 1280, 56 * u, '#04081a')
  } else hud(c, s, view, labels, !!secondPrompt, keys)
  if (overtime(s) >= -300 && s.phase === 'live') {
    plate(c, 466, 60, 348, 32, red)
    text(c, 640, 82, overtime(s) < 0 ? 'Tide closes in ' + Math.ceil(-overtime(s) / 60) : 'OVERTIME  ·  Stay inside the ring', cream, 18)
  }
  if (h.banner && s.phase === 'live') banner(c, h.banner.text, h.banner.sub, now - h.banner.at, calm)
  if (s.phase === 'countdown') countdown(c, s, calm)
  if (s.phase === 'result') card(c, s, h, shown, calm)
  if (cross && (s.phase === 'live' || s.phase === 'countdown')) {
    const [x, y] = cross,
      [wx, wy] = toWorld(canvas, cross),
      bounds = canvas.getBoundingClientRect(),
      unit = 1 / (Math.min(bounds.width / 1280, bounds.height / 720) || 1)
    // The stage itself knows what is bright. No pixel is ever read back.
    const bright = themes[s.map].air === 'snow' && blocks.some((b) => b.w && wx > b.x - 6 && wx < b.x + b.w + 6 && wy > b.y - 8 && wy < b.y + 14)
    crosshair(c, x, y, unit, undefined, me?.hp ? me : undefined, h.mark, now, bright)
  }
  c.restore()
}
// A small picture of a stage for the lobby. Null while its backdrop is still loading.
const pictures = new Map<number, HTMLCanvasElement>()
export function preview(map: number) {
  const old = pictures.get(map)
  if (old) return old
  const im = document.createElement('canvas')
  im.width = 320
  im.height = 180
  const c = im.getContext('2d')!,
    s = match()
  s.map = map
  s.t = map === 9 ? 330 : 40
  setup(s)
  c.scale(0.25, 0.25)
  scenery(c, s, 1.3, false)
  const blocks = field(s)
  blocks.forEach((b, i) => terrain(c, b, i, s))
  cannon(c, s, blocks, 1.3, true)
  if (!painted(map)) return null
  pictures.set(map, im)
  return im
}
