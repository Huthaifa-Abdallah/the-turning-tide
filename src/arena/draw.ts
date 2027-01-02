import {fill,stroke} from '../i18n/canvas.ts'
import {displayName,literal,arabic} from '../i18n/index.ts'
import { pose as beast } from './creatures.ts'
import { scenery, terrain, momentArt, painted } from './scenery.ts'
import { cannon, shade } from './props.ts'
import { crosshair } from './crosshair.ts'
import { palette, themes, view as look } from './palette.ts'
import { crown, hud, plate, text } from './hud.ts'
import { bars } from './bars.ts'
import { box, disc, ring, shine, TAU, tool } from './light.ts'
import { auraOver, auraUnder, beams, blasts, previews, round, zoneOver, zoneUnder } from './magic.ts'
import { perilsBack, perilsFront } from './perils.ts'
import { ghost, seen } from './interact.ts'
import { fine, level } from './quality.ts'
import { BOX, gift, balance, FEATHER, HOOK, SLAM, SPARK, TONIC, weight } from './balance.ts'
import { ray } from './strike.ts'
import { shock, trapBeat, warnings } from './encounters.ts'
import { colors, field, heart, match, overtime, radius, setup, type Match, type Player, type Monster } from './model.ts'
import { stages, type Block } from './maps.ts'
import { weapons } from './weapons.ts'
import { clamp } from './move.ts'
import { drawFigure, hands } from './figure.ts'
import { chest, grips, icon } from './gear.ts'
import { FILL, INK, OUTLINE, pen, type Ctx } from './pen.ts'
import { reach, BUBBLE } from './power.ts'
import { advance, cardAt, toWorld, CASE, DROPLET, GLOW, IMPLODE, PIXEL, PUFF, RING, SPARK_LINE, STAR, TAIL, type Fx, type Show, type Shown } from './show.ts'
import { body, type Body } from './rig.ts'
export { toWorld, type Fx }

const cream = palette.text,
  gold = palette.gold,
  red = palette.danger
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
// Only decorative scenery is time-sliced. Hazard tells, the camera transform
// for the arena, fighters and the reticle still update on every presentation.
const backdrops = new WeakMap<HTMLCanvasElement, {
  c: Ctx; map: number; at: number; contrast: boolean; moving: boolean; loaded: boolean
}>()
function backdrop(c: Ctx, s: Match, h: Show, contrast: boolean, calm: boolean) {
  const detail = level(), t = calm ? 0 : h.drive, energy = calm ? 0 : h.energy
  if (detail >= 2) {
    scenery(c, s, t, contrast, h.cam, energy)
    vignette(c)
    return
  }
  let layer = backdrops.get(c.canvas)
  const width = detail === 0 ? 640 : 960
  if (!layer || layer.c.canvas.width !== width) {
    const im = document.createElement('canvas')
    im.width = width
    im.height = width * 9 / 16
    const g = im.getContext('2d', {alpha:false})!
    g.scale(width / 1280, width / 1280)
    layer = {c:g, map:-1, at:0, contrast, moving:!calm, loaded:false}
    backdrops.set(c.canvas, layer)
  }
  if (layer.map !== s.map || layer.contrast !== contrast || layer.moving !== !calm ||
      !layer.loaded || h.now < layer.at || h.now - layer.at >= (detail ? 32 : 48)) {
    scenery(layer.c, s, t, contrast, h.cam, energy)
    vignette(layer.c)
    layer.map = s.map
    layer.contrast = contrast
    layer.moving = !calm
    layer.at = h.now
    layer.loaded = painted(s.map)
  }
  c.drawImage(layer.c.canvas, 0, 0, 1280, 720)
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
  if (!p.cast || p.kit !== HOOK) return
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
      case IMPLODE:
        ring(c, q.x, q.y, q.size * f * f, q.color, 2 + 6 * (1 - f))
        break
      case PIXEL: {
        const s = q.size * (0.45 + 0.55 * f)
        c.fillRect(Math.round(q.x - s / 2), Math.round(q.y - s / 2), s, s)
        break
      }
      case DROPLET: {
        const d = Math.hypot(q.vx, q.vy) || 1,
          n = Math.min(3.2, 1 + d * 0.005) * q.size
        c.lineWidth = q.size * (0.5 + 0.5 * f)
        c.beginPath()
        c.moveTo(q.x, q.y)
        c.lineTo(q.x - (q.vx / d) * n, q.y - (q.vy / d) * n)
        c.stroke()
        break
      }
      case TAIL: {
        const d = Math.hypot(q.vx, q.vy) || 1,
          n = Math.min(40, d * 0.06)
        c.globalAlpha = Math.min(1, f * 2) * 0.45
        c.lineWidth = q.size * 0.8
        c.beginPath()
        c.moveTo(q.x, q.y)
        c.lineTo(q.x - (q.vx / d) * n, q.y - (q.vy / d) * n)
        c.stroke()
        c.globalAlpha = Math.min(1, f * 2)
        const s = q.size * (0.6 + 0.4 * f)
        c.fillRect(q.x - s / 2, q.y - s / 2, s, s)
        break
      }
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
function shot(c: Ctx, b: Match['bullets'][number], s: Match, h: Show, t: number, slow: boolean) {
  if (round(c, b, s, h, t)) return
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
// How rare a weapon is, as one to three pips: readable without its colour.
const rarity = (gun: number) => (gun < 1 ? 0 : weight[gun] <= 6 ? 3 : weight[gun] <= 8 ? 2 : 1)
const crate = (c: Ctx, t: number, open = 0) => chest(c, t, open)
function pickups(c: Ctx, s: Match, t: number, view: number, prompt: string, second: string) {
  for (const a of s.items) {
    const secret = a.gun === BOX,
      col = secret ? '#c9a8ff' : a.gun < 0 ? gift(a.gun).color : weapons[a.gun].color,
      falling = a.on < 0 && !a.delivery,
      near = s.players.find((p) => (second || p.id === view) && p.hp && !ghost(p) && Math.hypot(p.x - a.x, p.y - a.y) < (falling ? 58 : 49)),
      left = a.until ? a.until - s.t : 999,
      y = falling ? a.y - 22 : a.y - 34 + Math.sin(t * 3 + a.x) * 4
    // The last three seconds blink.
    if (left < 180 && Math.floor(s.t / 8) % 2) c.globalAlpha = 0.45
    if (falling) {
      // A thin trail above, and on the ground the place where it will land.
      for (let k = 0; k < 6; k++) box(c, a.x - 7 + k, y - 30 - k * 15, 14 - k * 2, 12, col + ['a0', '80', '62', '46', '2c', '18'][k])
      if (a.goal < 740 && a.vy > 0) {
        const d = clamp((a.goal - a.y) / 420, 0, 1)
        c.beginPath()
        c.ellipse(a.x, a.goal - 2, 17 + d * 26, 3.5 + d * 4, 0, 0, TAU)
        c.lineWidth = 2
        c.strokeStyle = col
        c.stroke()
        c.beginPath()
        for (const k of [0, 1]) {
          c.moveTo(a.x - 8, a.goal - 20 - k * 9)
          c.lineTo(a.x, a.goal - 13 - k * 9)
          c.lineTo(a.x + 8, a.goal - 20 - k * 9)
        }
        c.stroke()
      }
    } else {
      c.beginPath()
      c.ellipse(a.x, a.y - 2, 25, 5, 0, 0, TAU)
      c.fillStyle = col
      c.fill()
    }
    shine(c, a.x, y, 58, col, 0.28)
    c.save()
    c.translate(a.x, y)
    if (secret) {
      if (falling) c.rotate(Math.sin(t * 5 + a.id) * 0.22)
      c.scale(0.96, 0.96)
      crate(c, t)
      if (near) {
        c.strokeStyle = '#ffffff'
        c.lineWidth = 3
        c.strokeRect(-25, -25, 50, 50)
      }
    } else if (a.gun > 0) {
      // The rim tells the kind apart without colour: weapons sit in a ring, gifts in a square.
      disc(c, 0, 0, 24, '#0b1024e6')
      ring(c, 0, 0, 24, near ? '#ffffff' : col, near ? 3.4 : 2)
      const n = rarity(a.gun)
      for (let k = 0; k < n; k++) {
        box(c, (k - (n - 1) / 2) * 9 - 4, 19, 8, 8, INK)
        box(c, (k - (n - 1) / 2) * 9 - 2.5, 20.5, 5, 5, n > 2 ? gold : n > 1 ? '#8fd6ff' : '#dfe6f4')
      }
      // In the air it turns over as it comes down.
      c.scale(falling ? Math.cos(t * 4.5 + a.id) || 0.01 : 1, 1)
      c.rotate(-0.42)
      tool(c, a.gun, Math.min(0.95, 40 / grips[a.gun].length))
    } else {
      c.beginPath()
      c.roundRect(-22, -22, 44, 44, 9)
      c.fillStyle = '#0b1024e6'
      c.fill()
      c.lineWidth = near ? 3.4 : 2
      c.strokeStyle = near ? '#ffffff' : col
      c.stroke()
      pen.c = c
      for (const mode of [OUTLINE, FILL]) {
        pen.mode = mode
        icon(a.gun, col)
      }
    }
    c.restore()
    c.globalAlpha = 1
    const useless = near && !secret && (a.gun === near.gun || a.gun === near.bonus || (a.gun === TONIC && near.hp === balance.hp)),
      name = secret ? 'Mystery Box' : a.gun === TONIC ? '+' + balance.tonic + ' HP' : a.gun < 0 ? gift(a.gun).name : weapons[a.gun].name
    if (!near) {
      if (falling) continue
      c.globalAlpha = 0.86
      text(c, clamp(a.x, 50, 1230), y - 33, name, col, 13)
      c.globalAlpha = 1
      continue
    }
    const label = useless
      ? a.gun === TONIC
        ? 'Full health'
        : 'Already equipped'
      : (second && near.slot === 1 ? second : prompt) + '  ·  ' + (a.gun < TONIC && a.gun !== BOX && near.bonus ? 'Swap · ' : '') + name
    const x = clamp(a.x, 96, 1184),
      top = Math.max(76, y - 76)
    plate(c, x - 86, top - 16, 172, 23, col)
    text(c, x, top, label, col, 15, 'center', 162)
  }
}
function openings(c: Ctx, h: Show, t: number) {
  for (const v of h.openings) {
    const u = v.age / 0.55,
      col = v.value > 0 ? gold : v.value < 0 ? '#65ffd1' : '#ff6a7e'
    c.save()
    c.translate(v.x, v.y)
    c.globalAlpha = 1 - u * u
    // The lid flies up, light comes out, then what was inside.
    for (let i = 0; i < 8; i++) {
      c.rotate(TAU / 8)
      c.beginPath()
      c.moveTo(0, 0)
      c.lineTo(-7, -30 - 70 * u)
      c.lineTo(7, -30 - 70 * u)
      c.fillStyle = col + '66'
      c.fill()
    }
    c.scale(1 + u * 0.5, 1 + u * 0.5)
    if (u < 0.5) crate(c, t, u * 2)
    else if (v.value > 0) tool(c, v.value, 0.9)
    c.restore()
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
function fighters(c: Ctx, h: Show, shown: Shown[], doubles: Shown[], view: number, blocks: Block[], t: number) {
  const echoes = !h.calm && fine().echoes
  for (const { p, b } of doubles) {
    // Only its owner sees this one as a double. Everybody else is sent an ordinary fighter.
    pen.halo = 3.6 * (look.outline / 100)
    drawFigure(c, b, { gun: p.gun, reload: progress(p) }, colors[p.slot], false)
    text(c, p.x, p.y - 74, 'DECOY', '#c9b6ff', 12)
  }
  // The followed fighter is drawn last, so a pile-up never hides it.
  const order = [...shown].sort((a, b) => Number(a.p.id === view) - Number(b.p.id === view))
  for (const shownOne of order) {
    const { p, b } = shownOne,
      hidden = ghost(p)
    if (hidden) {
      // A private outline: enough to steer by, clearly not solid.
      c.save()
      c.globalAlpha = 0.32 + 0.08 * Math.sin(t * 6)
      pen.halo = 2.4
      drawFigure(c, b, { gun: p.gun, reload: 0 }, '#c9b6ff', false)
      c.globalAlpha = 0.9
      ring(c, p.x, p.y - 27, 38, '#c9b6ff', 2, -1.571, -1.571 + TAU * clamp(p.spell / 240, 0, 1))
      c.restore()
      continue
    }
    auraUnder(c, shownOne, t)
    aimLine(c, p, blocks)
    rope(c, p, b)
    aura(c, p, t)
    c.save()
    if (!p.online) c.globalAlpha = 0.55
    pen.halo = (p.id === view ? 2.4 : 3.6) * (look.outline / 100)
    drawFigure(c, b, { gun: p.gun, reload: progress(p) }, colors[p.slot], echoes)
    c.restore()
    auraOver(c, h, shownOne, t)
    if (p.cast && p.kit === SLAM) {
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
    if (q.fuse >= 0) {
      // The frame before the burst: still standing, all white.
      drawFigure(c, q.b, { gun: 0, reload: 0, empty: true }, '#ffffff', false)
      continue
    }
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
  if (s.leaders.length && showdown(c, s, calm)) return
  plate(c, 440, 92, 400, 62, tint)
  text(c, 640, 117, stages[s.map].name.toUpperCase(), tint, 21, 'center', 380)
  text(c, 640, 142, s.leaders.length ? 'The winner takes the title' : 'Round ' + s.round + ' of ' + s.rules.rounds + '  ·  Last player standing', cream, 16, 'center', 380)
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
// Before a deciding round: who is still in it, and what is at stake. The last three seconds are the usual countdown.
export const showdownTitle = (s: Match) => (s.draws > 1 ? 'ONE LAST BATTLE' : s.draws ? 'THE DECIDING ROUND' : s.leaders.length === 2 ? 'CHAMPIONSHIP DUEL' : 'FINAL SHOWDOWN')
function showdown(c: Ctx, s: Match, calm: boolean) {
  const left = s.frames - 180
  if (left <= 0) return false
  const age = 90 - left,
    u = calm ? 1 : 1 - (1 - Math.min(1, age / 14)) ** 3,
    f = calm ? 1 : Math.min(1, left / 10),
    list = s.players.filter((p) => s.leaders.includes(p.id)),
    w = Math.min(230, 980 / list.length)
  c.save()
  c.globalAlpha = f
  box(c, 0, 214, 1280, 292 * u, '#070b1ce6')
  box(c, 0, 214, 1280, 3, gold)
  box(c, 0, 211 + 292 * u, 1280, 3, gold)
  crown(c, 640, 250, 1.5)
  c.font = '700 46px "Outfit Variable",sans-serif'
  c.textAlign = 'center'
  c.lineJoin = 'round'
  c.lineWidth = 10
  c.strokeStyle = INK
  stroke(c, showdownTitle(s), 640, 306)
  c.fillStyle = gold
  fill(c, showdownTitle(s), 640, 306)
  list.forEach((p, i) => {
    const x = 640 + (i - (list.length - 1) / 2) * w,
      from = calm ? 0 : (1 - u) * (x < 640 ? -500 : 500),
      b = portraits.get(p.skin) ?? body({ id: 90 + p.skin, skin: p.skin, x: 0, y: 0, angle: 0 })
    portraits.set(p.skin, b)
    c.save()
    c.translate(x + from, 400)
    disc(c, 0, -8, 47, colors[p.slot] + '30')
    ring(c, 0, -8, 47, colors[p.slot], 3)
    c.save()
    c.beginPath()
    c.arc(0, -8, 46, 0, TAU)
    c.clip()
    c.scale(x > 640 ? -1.5 : 1.5, 1.5)
    c.translate(0, 27)
    drawFigure(c, b, { gun: 0, reload: 0, empty: true }, colors[p.slot], false)
    c.restore()
    c.restore()
    text(c, x + from, 466, 'P' + (p.slot + 1) + '  ' + literal(displayName(p.name)), colors[p.slot], 19, 'center', w - 14)
    text(c, x + from, 489, '✦ ' + p.wins, gold, 17)
    if (i) text(c, x - w / 2, 404, 'VS', cream, 24)
  })
  c.restore()
  return true
}
const portraits = new Map<number, Body>()
function card(c: Ctx, s: Match, h: Show, shown: Shown[], calm: boolean) {
  const age = h.now - cardAt(h)
  if (age < 0) return
  const win = shown.find((v) => v.p.id === s.winner),
    title = !!win?.p.crown,
    u = calm ? 1 : 1 - (1 - Math.min(1, age / 260)) ** 3
  c.save()
  c.globalAlpha = u
  c.translate(0, (1 - u) * 60)
  if (win) {
    crest(c, 640, 286, title ? 3.4 : 2.2, h.t * (title ? 0.9 : 0.5))
    if (title) crown(c, 640, 168 + (calm ? 0 : Math.sin(h.t * 3) * 4), 2.6)
    c.save()
    c.translate(640, 322)
    c.scale(2.3, 2.3)
    c.translate(-win.b.x, -win.b.y)
    drawFigure(c, win.b, { gun: win.p.gun, reload: 0 }, colors[win.p.slot], false)
    c.restore()
  }
  const col = title ? gold : win ? colors[win.p.slot] : gold
  plate(c, 372, 334, 536, 132, col)
  text(c, 640, 383, win ? 'P' + (win.p.slot + 1) + '  ' + literal(displayName(win.p.name)) + (title ? (arabic ? ' بطل المواجهة' : ' is champion') : arabic ? ' حسم الجولة' : ' wins') : s.leaders.length ? 'Draw  ·  Once more' : 'Draw  ·  No point', cream, 40, 'center', 500)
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
// The warm edge of a blow, heavier on the side it came from, and an arc around the fighter that points there.
function wounds(c: Ctx, h: Show, me: Player | undefined, calm: boolean) {
  const q = h.pain,
    u = (h.now - q.at) / (260 + q.power * 260)
  if (look.vignette && u >= 0 && u < 1) {
    const a = (1 - u) * q.power * (look.flashes ? 0.62 : 0.34),
      from = q.angle + Math.PI,
      side = Math.cos(from),
      up = Math.sin(from)
    c.save()
    for (const [x0, y0, x1, y1, k] of [
      [0, 0, 190, 0, 0.55 - side * 0.45],
      [1280, 0, 1090, 0, 0.55 + side * 0.45],
      [0, 0, 0, 130, 0.5 - up * 0.45],
      [0, 720, 0, 590, 0.5 + up * 0.45],
    ]) {
      const g = c.createLinearGradient(x0, y0, x1, y1)
      g.addColorStop(0, '#ff4a2c')
      g.addColorStop(1, '#ff4a2c00')
      c.globalAlpha = a * k
      c.fillStyle = g
      c.fillRect(0, 0, 1280, 720)
    }
    c.restore()
  }
  if (!me?.hp) return
  h.arrows = h.arrows.filter((v) => h.now - v.at < 620)
  const { cam } = h,
    x = 640 + h.sx + (me.x - cam.x) * cam.z,
    y = 360 + h.sy + (me.y - 26 - cam.y) * cam.z
  for (const v of h.arrows) {
    const f = 1 - (h.now - v.at) / 620,
      a = v.angle + Math.PI,
      r = 58 + (calm ? 0 : (1 - f) * 5)
    c.save()
    c.globalAlpha = f
    ring(c, x, y, r, INK, 9, a - 0.42, a + 0.42)
    ring(c, x, y, r, '#ff6a45', 3 + v.power * 3, a - 0.38, a + 0.38)
    c.translate(x + Math.cos(a) * (r + 9), y + Math.sin(a) * (r + 9))
    c.rotate(a)
    c.beginPath()
    c.moveTo(7, 0)
    c.lineTo(-4, -7)
    c.lineTo(-4, 7)
    c.fillStyle = '#ff6a45'
    c.fill()
    c.restore()
  }
}
function callout(c: Ctx, h: Show, calm: boolean) {
  const v = h.call!,
    age = h.now - v.at,
    f = clamp((1500 - age) / 250, 0, 1)
  if (!f) return
  const u = calm ? 1 : 1 - (1 - Math.min(1, age / 160)) ** 3
  c.save()
  c.globalAlpha = f * u
  // Under the big line when one is up.
  c.translate(640, h.banner && h.now - h.banner.at < 1400 ? 254 : 122)
  c.scale(1.5 - 0.5 * u, 1.5 - 0.5 * u)
  c.font = '700 27px "Outfit Variable",sans-serif'
  c.textAlign = 'center'
  c.lineJoin = 'round'
  c.lineWidth = 8
  c.strokeStyle = INK
  stroke(c, v.text, 0, 0)
  c.fillStyle = v.color
  fill(c, v.text, 0, 0)
  c.restore()
}
// Practice only: the shapes the rules really use.
function outlines(c: Ctx, s: Match, blocks: Block[]) {
  c.save()
  c.lineWidth = 1.5
  c.strokeStyle = '#7dffb0'
  for (const p of seen(s)) c.strokeRect(p.x - 16, p.y - 45, 32, 45)
  c.strokeStyle = '#ff7adf'
  for (const b of s.bullets) ring(c, b.x, b.y, Math.max(3, weapons[b.gun].r), '#ff7adf', 1.5)
  c.strokeStyle = '#ffffff66'
  for (const b of blocks) {
    if (!b.w) continue
    c.save()
    c.translate(b.x + b.w / 2, b.y + b.h / 2)
    c.rotate(b.a ?? 0)
    c.strokeRect(-b.w / 2, -b.h / 2, b.w, b.h)
    c.restore()
  }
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
  hitboxes = false,
) {
  const c = canvas.getContext('2d')!,
    calm = !motion || reduced,
    k = canvas.width / 1280,
    blocks = field(s),
    { h, shown, doubles } = advance(canvas, s, now, view, fx, blocks, calm, shake),
    t = calm ? 0 : h.t,
    cam = h.cam
  c.save()
  c.setTransform(k, 0, 0, k, 0, 0)
  backdrop(c, s, h, contrast, calm)
  c.save()
  c.translate(640 + h.sx, 360 + h.sy)
  c.scale(cam.z, cam.z)
  c.translate(-cam.x, -cam.y)
  momentArt(c, s)
  perilsBack(c, s, t, blocks)
  for (const z of s.zones) zoneUnder(c, z, s, h, t)
  blocks.forEach((b, i) => terrain(c, b, i, s, h.scars, t))
  cannon(c, s, blocks, h.t, calm)
  shade(c, s, blocks)
  traps(c, s)
  for (const z of s.zones) zoneOver(c, z, s, t)
  perilsFront(c, s, t, blocks)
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
  const me = s.players.find((p) => p.id === view),
    point = cross && toWorld(canvas, cross)
  if (me && !secondPrompt && !calm) previews(c, s, shown.find((v) => v.p === me || v.p.id === view)?.p ?? me, blocks, point ? Math.hypot(point[0] - me.x, point[1] - me.y + 24) : 260, t)
  slashes(c, h)
  fighters(c, h, shown, doubles, view, blocks, t)
  beams(c, h)
  for (const b of s.bullets) shot(c, b, s, h, t, s.zones.some((z) => z.kind === BUBBLE && z.owner !== b.owner && Math.hypot(z.x - b.x, z.y - b.y) < reach.bubble))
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
  blasts(c, h, look.flashes)
  openings(c, h, t)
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
  if (hitboxes) outlines(c, s, blocks)
  if (!film && s.phase !== 'result') bars(c, h, s, s.players.map((p) => shown.find((v) => v.p.id === p.id)?.p ?? p), view, labels, !!secondPrompt, point, calm)
  c.restore()
  if (!secondPrompt && s.phase === 'live') wounds(c, h, me, calm)
  if (s.phase === 'live' && me?.hp && me.hp < 38 && !secondPrompt) {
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
  if (!film) hud(c, h, s, view, labels, !!secondPrompt, keys)
  if (overtime(s) >= -300 && s.phase === 'live') {
    const y = s.leaders.length ? 82 : 60
    plate(c, 466, y, 348, 32, red)
    text(c, 640, y + 22, overtime(s) < 0 ? 'Tide closes in ' + Math.ceil(-overtime(s) / 60) : 'OVERTIME  ·  Stay inside the ring', cream, 18)
  }
  if (h.call && s.phase === 'live' && !film) callout(c, h, calm)
  if (h.banner && s.phase === 'live') banner(c, h.banner.text, h.banner.sub, now - h.banner.at, calm)
  if (s.phase === 'countdown') countdown(c, s, calm)
  if (s.phase === 'result') card(c, s, h, shown, calm)
  if (cross && (s.phase === 'live' || s.phase === 'countdown')) {
    const [x, y] = cross,
      [wx, wy] = toWorld(canvas, cross),
      bounds = canvas.getBoundingClientRect(),
      unit = 1280 / (bounds.width || 1280)
    // The stage itself knows what is bright. No pixel is ever read back.
    const bright = themes[s.map].air === 'snow' && blocks.some((b) => b.w && wx > b.x - 6 && wx < b.x + b.w + 6 && wy > b.y - 8 && wy < b.y + 14)
    // Undo the viewport stretch for the reticle, keeping its center on the pointer.
    c.save()
    c.translate(x, y)
    c.scale(1, 720 / (bounds.height || 720) / unit)
    crosshair(c, 0, 0, unit, undefined, me?.hp ? me : undefined, h.mark, now, bright)
    c.restore()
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
  s.t = map === 9 ? 330 : map === 10 ? 372 : map === 11 ? 306 : 40
  setup(s)
  c.scale(0.25, 0.25)
  scenery(c, s, 1.3, false)
  const blocks = field(s)
  s.round = 1
  perilsBack(c, s, 1.3, blocks)
  blocks.forEach((b, i) => terrain(c, b, i, s))
  perilsFront(c, s, 1.3, blocks)
  cannon(c, s, blocks, 1.3, true)
  if (!painted(map)) return null
  pictures.set(map, im)
  return im
}
