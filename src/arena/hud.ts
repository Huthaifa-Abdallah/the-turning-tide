import { balance, gift } from './balance.ts'
import { colors, type Player, type Match } from './model.ts'
import { weapons } from './weapons.ts'
import { clamp } from './move.ts'
type C = CanvasRenderingContext2D
const cream = '#fff4d9',
  gold = '#ffda83',
  dark = '#050d20f0',
  marks = ['◆', '●', '▲', '■', '★']
export function plate(c: C, x: number, y: number, w: number, h: number, color: string) {
  c.beginPath()
  c.roundRect(x, y, w, h, 6)
  c.fillStyle = dark
  c.fill()
  c.lineWidth = 1.25
  c.strokeStyle = color
  c.stroke()
}
export function text(
  c: C,
  x: number,
  y: number,
  value: string,
  color = cream,
  size = 16,
  align: CanvasTextAlign = 'center',
  limit = 1100,
) {
  c.fillStyle = color
  c.textAlign = align
  c.font = '700 ' + size + 'px "Outfit Variable",sans-serif'
  c.fillText(value, x, y, limit)
}
function bar(c: C, x: number, y: number, w: number, h: number, f: number, col: string) {
  c.fillStyle = '#293450'
  c.fillRect(x, y, w, h)
  c.fillStyle = col
  c.fillRect(x, y, w * clamp(f, 0, 1), h)
}
function prefix(p: Player) {
  return marks[p.slot] + ' P' + (p.slot + 1)
}
function meter(c: C, p: Player, s: Match, x: number) {
  const w = weapons[p.gun],
    col = colors[p.slot],
    time = Math.max(0, (p.until - s.t) / 60)
  plate(c, x, 659, 446, 52, col)
  text(c, x + 14, 682, prefix(p), col, 16, 'left')
  text(c, x + 64, 682, w.name, w.color, 18, 'left')
  text(
    c,
    x + 215,
    682,
    w.speed ? p.ammo + ' / ' + (p.reserve < 0 ? '∞' : p.reserve) : p.cd ? 'Recovery' : 'Ready',
    cream,
    15,
  )
  bar(c, x + 322, p.bonus ? 663 : 693, 107, 5, 1 - p.rest / 60, '#78fbd3')
  text(c, x + 375, 682, p.rest ? 'Dash ' + (p.rest / 60).toFixed(1) : 'Dash ready', cream, 14)
  if (p.reload) {
    c.beginPath()
    c.arc(x + 279, 678, 10, -1.57, 4.713 - (p.reload / w.reload) * 6.283)
    c.strokeStyle = gold
    c.lineWidth = 3
    c.stroke()
    text(c, x + 279, 682, 'R', gold, 11)
  }
  if (p.gun) {
    const tone = time <= 3 ? '#ff9873' : w.color
    bar(c, x + 14, 694, 149, 4, (time * 60) / balance.power, tone)
    text(c, x + 175, 702, time.toFixed(1) + ' s', tone, 14, 'left')
  } else text(c, x + 14, 701, p.reload ? 'Reloading' : 'Sidearm  ·  unlimited reserve', '#b3c4df', 13, 'left')
  if (p.bonus) {
    const b = gift(p.bonus)
    plate(c, x + 245, 685, 190, 23, b.color)
    text(
      c,
      x + 340,
      702,
      ['', '✚', '◈', '◒', 'ϟ'][-p.bonus] +
        ' ' +
        b.name +
        (p.shield ? ' +' + p.shield : '') +
        '   ' +
        Math.max(0, (p.bonusUntil - s.t) / 60).toFixed(1) +
        's',
      b.color,
      14,
      'center',
      185,
    )
  }
}
export function hud(c: C, s: Match, view: number, labels: boolean, local: boolean, cross: number[] | null) {
  const crowded = s.players.length >= 4
  const bounds = c.canvas.getBoundingClientRect()
  const narrow = Math.min(bounds.width, (bounds.height * 16) / 9) < 960
  const width = crowded ? 204 : 211
  const used: { x: number; y: number; w: number }[] = []
  for (let i = 0; i < s.players.length; i++) {
    const p = s.players[i],
      x = 640 - (s.players.length * width) / 2 + i * width,
      col = colors[p.slot]
    plate(c, x + 3, 7, width - 6, 44, p.id === view ? cream : '#486083')
    text(c, x + 12, 26, prefix(p), col, 15, 'left')
    text(c, x + 57, 26, labels ? p.name : '', cream, narrow ? 18 : 16, 'left', width - 110)
    text(c, x + width - 13, 26, '✦ ' + p.wins, gold, 15, 'right')
    bar(c, x + 13, 34, width - 70, 7, p.hp / balance.hp, col)
    if (p.shield) bar(c, x + 13, 42, width - 70, 3, p.shield / balance.shield, '#aeffff')
    text(c, x + width - 13, 44, p.online ? (p.hp ? String(p.hp) : 'OUT') : p.away + 's', cream, 14, 'right', 40)
    if (p.hp && (local || p.id === view)) meter(c, p, s, local ? 80 + 674 * p.slot : 417)
  }
  for (const p of s.players) {
    if (!p.hp) continue
    const col = colors[p.slot],
      self = p.id === view || local
    const near = s.players.some((a) => a !== p && a.hp && Math.abs(a.x - p.x) < 135 && Math.abs(a.y - p.y) < 85)
    const name =
      labels && !near
        ? Array.from(p.name)
            .slice(0, crowded ? 7 : 12)
            .join('')
        : ''
    const line = prefix(p) + (name ? '  ' + name : '')
    const size = narrow ? 16 : 14
    c.font = '700 ' + size + 'px "Outfit Variable",sans-serif'
    const w = Math.min(138, Math.ceil(c.measureText(line).width) + 14)
    let x = clamp(p.x, 4 + w / 2, 1276 - w / 2),
      y = p.y - 82
    const blocked = () =>
      y < 64 ||
      used.some((v) => Math.abs(v.x - x) < (v.w + w) / 2 + 3 && Math.abs(v.y - y) < 21) ||
      s.players.some((a) => a.hp && Math.abs(a.x - x) < w / 2 + 18 && y > a.y - 72 && y < a.y + 10) ||
      (cross && Math.abs(x - cross[0]) < w / 2 + 18 && Math.abs(y - cross[1]) < 27)
    if (blocked()) {
      y = p.y + 17
      if (blocked() || y > 646) {
        y = Math.max(70, p.y - 82)
        for (let j = 0; blocked() && j < 10; j++)
          x = clamp(p.x + (j % 2 ? 1 : -1) * (44 + Math.floor(j / 2) * w), w / 2 + 3, 1277 - w / 2)
      }
    }
    used.push({ x, y, w })
    plate(c, x - w / 2, y - 10, w, 18, self ? cream : col)
    text(c, x, y + 4, line, col, size, 'center', w - 6)
    if (self && p.y > 126) {
      c.fillStyle = cream
      c.beginPath()
      c.moveTo(p.x - 6, p.y - 70)
      c.lineTo(p.x + 6, p.y - 70)
      c.lineTo(p.x, p.y - 64)
      c.fill()
    }
  }
  for (let i = 0; i < s.feed.length; i++) {
    const a = clamp((245 - (s.t - s.feedAt[i])) / 50, 0, 1)
    if (!a) continue
    c.globalAlpha = a
    plate(c, 1017, 69 + 26 * i, 249, 22, '#485572')
    text(c, 1141, 85 + 26 * i, s.feed[i], cream, 14)
  }
  c.globalAlpha = 1
}
