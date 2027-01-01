import { aim, aimColors, palette, type Aim } from './palette.ts'
import { weapons } from './weapons.ts'
import type { Player } from './model.ts'
type C = CanvasRenderingContext2D
// Drawn last, above every effect, and always the same size on the screen: unit is how many canvas units one screen
// pixel covers. Every stroke gets a dark line under a bright one, so it reads on snow and in the dark alike.
export type Mark = { at: number; kill: boolean; power?: number; ward?: boolean }
export function crosshair(c: C, x: number, y: number, unit: number, a: Aim = aim, p?: Player, mark?: Mark | null, now = 0, bright = false) {
  const light = a.adapt && bright ? palette.ink : aimColors[a.color],
    dark = a.adapt && bright ? '#ffffff' : palette.ink,
    w = p && weapons[p.gun],
    // The gap opens with the spread the weapon really has right now.
    loose = w && w.speed && w.spread ? (p.gun === 1 ? 2 + p.heat * 0.22 : 5) : 0,
    gap = a.gap + (a.look === 3 ? 0 : loose),
    lines: number[][] = []
  c.save()
  c.translate(x, y)
  c.scale(unit, unit)
  c.globalAlpha = a.alpha / 100
  c.lineCap = 'butt'
  const cross = a.look !== 3
  if (cross)
    for (const [dx, dy] of [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ]) {
      // The tactical sight leaves the top open, so it never covers a head.
      if (a.look === 2 && dy < 0) continue
      lines.push([dx * gap, dy * gap, dx * (gap + a.size * 0.62), dy * (gap + a.size * 0.62), dx, dy])
    }
  const ring = a.look === 1
  for (const [col, wide, more] of [
    [dark, a.line * 2 + 2, 1.4],
    [light, 2.2, 0],
  ] as const) {
    c.strokeStyle = col
    c.lineWidth = wide
    c.beginPath()
    for (const [ax, ay, bx, by, dx, dy] of lines) {
      c.moveTo(ax - dx * more, ay - dy * more)
      c.lineTo(bx + dx * more, by + dy * more)
    }
    c.stroke()
    if (ring) {
      c.beginPath()
      c.arc(0, 0, gap, 0, 7)
      c.stroke()
    }
  }
  if (a.dot || a.look === 3) {
    const r = a.look === 3 ? Math.max(2, a.size * 0.5) : 1.8
    for (const [col, more] of [
      [dark, a.line * 0.8],
      [light, 0],
    ] as const) {
      c.beginPath()
      c.arc(0, 0, r + more, 0, 7)
      c.fillStyle = col
      c.fill()
    }
  }
  if (p && w) {
    // A reload fills a ring. A slow weapon shows how long until it can strike again.
    const wait = p.reload ? p.reload / w.reload : w.interval > 24 && p.cd > 0 ? p.cd / w.interval : 0
    if (wait > 0) {
      const r = gap + a.size * 0.62 + 6
      for (const [col, wide] of [
        [dark, 5],
        [p.reload ? palette.gold : light, 2.4],
      ] as const) {
        c.beginPath()
        c.arc(0, 0, r, -1.571, -1.571 + 6.283 * (1 - Math.min(1, wait)))
        c.strokeStyle = col
        c.lineWidth = wide
        c.stroke()
      }
    }
  }
  if (mark && a.hits) {
    const u = (now - mark.at) / (mark.kill ? 420 : 200 + (mark.power ?? 0) * 110)
    if (u >= 0 && u < 1) {
      const d = 7 + (mark.kill ? 5 * u : 0),
        long = 7 + (mark.power ?? 0) * 4
      c.globalAlpha *= 1 - u * u
      for (const [col, wide] of [
        [dark, 5.5],
        [mark.kill ? palette.danger : mark.ward ? '#6fc8ff' : '#ffffff', mark.kill ? 3.4 : 2.6],
      ] as const) {
        c.beginPath()
        for (const [dx, dy] of [
          [1, 1],
          [-1, 1],
          [-1, -1],
          [1, -1],
        ]) {
          c.moveTo(dx * d, dy * d)
          c.lineTo(dx * (d + long), dy * (d + long))
        }
        // Caught by a shield: a closed square instead of a cross alone.
        if (mark.ward) c.rect(-d - 1, -d - 1, d * 2 + 2, d * 2 + 2)
        c.strokeStyle = col
        c.lineWidth = wide
        c.stroke()
      }
    }
  }
  c.restore()
}
