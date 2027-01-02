import { stroke as strokeText, fill as fillText, measure } from '../i18n/canvas.ts'
import { displayName, literal } from '../i18n/index.ts'
import { balance } from './balance.ts'
import { ghost, shielded } from './interact.ts'
import { colors, type Match, type Player } from './model.ts'
import { clamp } from './move.ts'
import { view as look } from './palette.ts'
import { abilities } from './power.ts'
import type { Show } from './show.ts'
type C = CanvasRenderingContext2D
// The health bar above every fighter. The bright part is always the real health. What was just lost stays behind it
// for a moment and then runs out, so one look says how much is left and how hard the last blow was.
const INK = '#0b1024',
  W = 62,
  H = 8
export const marks = ['◆', '●', '▲', '■', '★']
export type Gauge = { hp: number; trail: number; wait: number; heal: number; big: number; cool: number; ready: number; x: number; y: number; gone: number; slot: number }
const usual = ['#ff3f5e', '#ffa02e', '#c3e245', '#3ddc84'],
  safe = ['#ff5a3c', '#ffb02e', '#f4ec6a', '#4fc3ff']
// By share of full health: danger, low, worn, healthy.
export const tone = (f: number) => (look.vision ? safe : usual)[f > 0.755 ? 3 : f > 0.505 ? 2 : f > 0.255 ? 1 : 0]
export function track(h: Show, p: Player, dt: number) {
  let g = h.gauges.get(p.id)
  if (!g) {
    if (!p.hp) return
    h.gauges.set(p.id, (g = { hp: p.hp, trail: p.hp, wait: 0, heal: 0, big: 0, cool: p.cool, ready: -9999, x: p.x, y: p.y, gone: 0, slot: p.slot }))
  }
  if (p.hp < g.hp) {
    // A run of blows keeps one growing trail.
    g.trail = Math.max(g.trail, g.hp)
    g.wait = 0.26
    g.big = Math.max(g.big, clamp((g.hp - p.hp - 14) / 46, 0, 1))
  } else if (p.hp > g.hp) g.heal = 1
  g.hp = p.hp
  if (g.wait > 0) g.wait -= dt
  else g.trail = Math.max(g.hp, g.trail - dt * (70 + (g.trail - g.hp) * 3))
  g.heal = Math.max(0, g.heal - dt * 1.9)
  g.big = Math.max(0, g.big - dt * 3)
  if (g.cool && !p.cool && p.hp) g.ready = h.now
  g.cool = p.cool
  if (p.hp && !p.veil) {
    g.x = p.x
    g.y = p.y
    g.gone = 0.34
  } else g.gone = Math.max(0, g.gone - dt)
}
function gauge(c: C, x: number, y: number, g: Gauge, p: Player | undefined, mine: boolean, now: number, calm: boolean) {
  const f = g.hp / balance.hp,
    left = Math.round(x - W / 2),
    top = Math.round(y - H / 2),
    low = g.hp > 0 && f <= 0.25,
    guarded = !!p && shielded(p)
  // Border, background, then what is left of the blow, then the health itself.
  c.fillStyle = mine ? '#ffffff' : INK
  c.fillRect(left - 3, top - 3, W + 6, H + 6)
  c.fillStyle = INK
  c.fillRect(left - 1.5, top - 1.5, W + 3, H + 3)
  c.fillStyle = '#2b3048'
  c.fillRect(left, top, W, H)
  const at = (v: number) => (W * clamp(v, 0, balance.hp)) / balance.hp
  if (g.trail > g.hp) {
    c.fillStyle = g.big > 0.3 ? '#ffffff' : '#ffd9c2'
    c.fillRect(left + at(g.hp), top, at(g.trail) - at(g.hp), H)
  }
  c.fillStyle = tone(f)
  c.fillRect(left, top, at(g.hp), H)
  c.fillStyle = '#ffffff4d'
  c.fillRect(left, top, at(g.hp), 2.5)
  if (g.heal) {
    c.globalAlpha *= g.heal * 0.75
    c.fillStyle = '#d9ffee'
    c.fillRect(left, top, at(g.hp), H)
    c.fillStyle = '#63ffd2'
    c.fillRect(left + W + 6, y - 5 - (1 - g.heal) * 8, 3, 9)
    c.fillRect(left + W + 3, y - 2 - (1 - g.heal) * 8, 9, 3)
    c.globalAlpha /= g.heal * 0.75
  }
  // One notch for every 25 health. They count without colour.
  c.fillStyle = INK + 'b0'
  for (let v = 25; v < balance.hp; v += 25) c.fillRect(Math.round(left + at(v)) - 0.5, top, 1, H)
  if (g.big) {
    c.strokeStyle = '#ffffff'
    c.globalAlpha *= g.big
    c.lineWidth = 2
    c.strokeRect(left - 4, top - 4, W + 8, H + 8)
    c.globalAlpha /= g.big
  } else if (low) {
    c.strokeStyle = '#ff3f5e'
    c.lineWidth = 1.6
    const a = calm || !look.flashes ? 0.8 : 0.45 + 0.4 * Math.sin(now / 190)
    c.globalAlpha *= a
    c.strokeRect(left - 3.5, top - 3.5, W + 7, H + 7)
    c.globalAlpha /= a
  }
  if (!p) return
  // Protection is never green: a blue frame for the shield ability, a cyan strip for a Tideguard.
  if (guarded) {
    c.strokeStyle = '#6fc8ff'
    c.lineWidth = 2.4
    c.strokeRect(left - 3, top - 3, W + 6, H + 6)
  }
  if (p.shield) {
    c.fillStyle = INK
    c.fillRect(left - 1.5, top - 7.5, W + 3, 5)
    c.fillStyle = '#9ff4ff'
    c.fillRect(left, top - 6, (W * p.shield) / balance.shield, 2.5)
  }
  if (p.spell) {
    const a = abilities[p.kit]
    c.fillStyle = INK
    c.fillRect(left - 1.5, top + H + 2.5, W + 3, 5)
    c.fillStyle = a.color
    c.fillRect(left, top + H + 3.5, W * clamp(p.spell / (a.life || 1), 0, 1), 2.6)
  }
  if (p.chill) {
    // Three short strokes: a snow crystal.
    c.strokeStyle = INK
    for (const [w, col] of [
      [4.4, INK],
      [1.8, p.slow >= 0.3 ? '#dff6ff' : '#b9ff9a'],
    ] as const) {
      c.strokeStyle = col
      c.lineWidth = w
      c.beginPath()
      for (let i = 0; i < 3; i++) {
        const q = (i * Math.PI) / 3 + 0.52
        c.moveTo(left + W + 10 - Math.cos(q) * 5, y - Math.sin(q) * 5)
        c.lineTo(left + W + 10 + Math.cos(q) * 5, y + Math.sin(q) * 5)
      }
      c.stroke()
    }
  }
}
// Most bars spend several seconds unchanged. Reuse the complete label only
// while idle. Animated damage, shields, low-health pulses etc. stay live.
const labelsBySlot = new Map<number, { key: string; image: HTMLCanvasElement }>()
function indicator(c: C, x: number, y: number, g: Gauge, p: Player, mine: boolean, now: number, calm: boolean) {
  const col = colors[p.slot]
  const draw = (ctx: C, x: number, y: number) => {
    if (look.bars) gauge(ctx, x, y, g, p, mine, now, calm)
    ctx.textAlign = 'center'
    ctx.lineJoin = 'round'
    ctx.strokeStyle = INK
    ctx.font = look.bars ? '700 14px "Outfit Variable",sans-serif' : '700 17px "Outfit Variable",sans-serif'
    ctx.lineWidth = 4.5
    const sx = look.bars ? x - W / 2 - 11 : x, sy = y + (look.bars ? 5 : 4)
    strokeText(ctx, marks[p.slot], sx, sy)
    ctx.fillStyle = col
    fillText(ctx, marks[p.slot], sx, sy)
    if (look.bars && look.values) {
      ctx.font = '700 13px "Outfit Variable",sans-serif'
      ctx.lineWidth = 4
      strokeText(ctx, String(p.hp), x, y - 9)
      ctx.fillStyle = '#ffffff'
      fillText(ctx, String(p.hp), x, y - 9)
    }
  }
  if (g.big || g.heal || g.trail > g.hp || g.hp <= balance.hp / 4 || p.chill || p.spell || p.shield || shielded(p))
    return draw(c, x, y)
  const key = [p.hp, mine, col, look.vision, look.bars, look.values, document.fonts.status].join(':')
  let cached = labelsBySlot.get(p.slot)
  if (!cached || cached.key !== key) {
    const image = cached?.image ?? document.createElement('canvas')
    if (!cached) {
      image.width = 200
      image.height = 80
    }
    const ctx = image.getContext('2d')!
    ctx.setTransform(2, 0, 0, 2, 0, 0)
    ctx.clearRect(0, 0, 100, 40)
    draw(ctx, 58, 25)
    cached = { key, image }
    labelsBySlot.set(p.slot, cached)
  }
  c.drawImage(cached.image, x - 58, y - 25, 100, 40)
}
export function bars(c: C, h: Show, s: Match, players: Player[], view: number, labels: boolean, local: boolean, cross: number[] | null, calm: boolean) {
  const { cam } = h,
    l = cam.x - 640 / cam.z,
    t = cam.y - 360 / cam.z,
    r = cam.x + 640 / cam.z,
    intro = s.phase === 'countdown' || s.t < 200,
    used: { x: number; y: number; w: number; h: number }[] = []
  // Whoever is watched keeps the natural place. Everybody else makes room, nearest first.
  const me = players.find((p) => p.id === view),
    order = [...players].sort((a, b) => Number(b.id === view) - Number(a.id === view) || (me ? Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y) : a.slot - b.slot))
  c.save()
  for (const p of order) {
    const g = h.gauges.get(p.id)
    if (!g || p.veil) continue
    if (!p.hp) {
      // The last of the bar runs out where the fighter was.
      if (!look.bars || !g.gone) continue
      c.globalAlpha = g.gone / 0.34
      gauge(c, clamp(g.x, l + 46, r - 46), Math.max(t + 76, Math.min(700, g.y - 82)), g, undefined, false, h.now, calm)
      c.globalAlpha = 1
      continue
    }
    const col = colors[p.slot],
      mine = p.id === view || (local && !p.bot),
      near = !!cross && Math.hypot(cross[0] - p.x, cross[1] - p.y + 28) < 74,
      close = players.some((a) => a !== p && a.hp && !a.veil && Math.hypot(a.x - p.x, a.y - p.y) < 90),
      name = labels && (intro || (near && !close)) ? literal(displayName(p.name)) : '',
      tall = look.bars ? (name ? 34 : 20) : 22
    const x = clamp(p.x, l + 50, r - 46),
      home = Math.max(t + 76, p.y - 80)
    let y = home
    for (let i = 0; i < 6 && used.some((v) => Math.abs(v.x - x) < (v.w + W + 18) / 2 && Math.abs(v.y - y) < (v.h + tall) / 2); i++) y -= 11
    if (y < t + 64) y = home
    used.push({ x, y: y - (name ? 8 : 0), w: W + 18, h: tall })
    if (ghost(p)) c.globalAlpha = 0.6
    if (home - y > 16) {
      c.strokeStyle = col
      c.lineWidth = 1.5
      c.globalAlpha *= 0.7
      c.beginPath()
      c.moveTo(x, y + 8)
      c.lineTo(p.x, home + 8)
      c.stroke()
      c.globalAlpha /= 0.7
    }
    c.textAlign = 'center'
    c.lineJoin = 'round'
    c.strokeStyle = INK
    indicator(c, x, y, g, p, mine, h.now, calm)
    if (mine) {
      // Nobody else has this arrow.
      const q = y + (p.spell ? 14 : 10)
      c.beginPath()
      c.moveTo(x - 7, q)
      c.lineTo(x + 7, q)
      c.lineTo(x, q + 8)
      c.closePath()
      c.lineWidth = 4
      c.strokeStyle = INK
      c.stroke()
      c.fillStyle = '#ffffff'
      c.fill()
    }
    if (name) {
      c.font = '700 13px "Outfit Variable",sans-serif'
      const w = Math.min(130, measure(c, name).width + 12),
        q = y - (look.values && look.bars ? 24 : 12)
      c.fillStyle = '#0b1024cc'
      c.fillRect(x - w / 2, q - 12, w, 16)
      c.fillStyle = mine ? '#ffffff' : col
      fillText(c, name, x, q + 1, w - 6)
    }
    c.globalAlpha = 1
  }
  c.restore()
}
