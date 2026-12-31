import {fill,stroke,measure} from '../i18n/canvas.ts'
import {displayName,literal} from '../i18n/index.ts'
import { balance, gift } from './balance.ts'
import { colors, type Player, type Match } from './model.ts'
import { weapons } from './weapons.ts'
import { clamp } from './move.ts'
import { abilities, ORB } from './power.ts'
import { suits } from './figure.ts'
import { view as look } from './palette.ts'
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
  fill(c,value, x, y, limit)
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
// A round button: it fills as the ability returns and lights up when it is ready.
function power(c: C, p: Player, s: Match, x: number, label: string) {
  if (!s.rules.abilities) return
  const a = abilities[p.skin],
    f = 1 - p.cool / a.cool,
    ready = !p.cool,
    col = suits[p.skin].light,
    armed = p.skin === ORB && s.zones.some((z) => z.owner === p.id && z.kind === ORB && !z.fuse)
  c.beginPath()
  c.arc(x, 680, 27, 0, 7)
  c.fillStyle = dark
  c.fill()
  c.beginPath()
  c.moveTo(x, 680)
  c.arc(x, 680, 23, -1.571, -1.571 + 6.283 * clamp(f, 0, 1))
  c.fillStyle = armed || ready ? suits[p.skin].base : '#33415f'
  c.fill()
  c.beginPath()
  c.arc(x, 680, 27, 0, 7)
  c.lineWidth = ready || armed ? 3 : 1.5
  c.strokeStyle = ready || armed ? col : '#52658c'
  c.stroke()
  text(c, x, 686, armed ? '✹' : ready ? label : String(Math.ceil(p.cool / 60)), ready || armed ? '#0b1024' : cream, label.length > 3 && ready && !armed ? 12 : 18, 'center', 40)
  const line = armed ? 'Press again' : a.name
  c.font = '700 12px "Outfit Variable",sans-serif'
  const w = Math.min(96, measure(c,line).width + 14)
  plate(c, x - w / 2, 636, w, 16, ready || armed ? col : '#52658c')
  text(c, x, 648, line, cream, 12, 'center', w - 8)
}
function meter(c: C, p: Player, s: Match, x: number, label: string) {
  power(c, p, s, x - 40, label)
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
export function hud(c: C, s: Match, view: number, labels: boolean, local: boolean, keys: string[]) {
  const crowded = s.players.length >= 4
  const bounds = c.canvas.getBoundingClientRect()
  const narrow = Math.min(bounds.width, (bounds.height * 16) / 9) < 960
  const width = crowded ? 204 : 211
  for (let i = 0; i < s.players.length; i++) {
    const p = s.players[i],
      x = 640 - (s.players.length * width) / 2 + i * width,
      col = colors[p.slot]
    plate(c, x + 3, 7, width - 6, 44, p.id === view ? cream : '#486083')
    text(c, x + 12, 26, prefix(p), col, 15, 'left')
    text(c, x + 57, 26, labels ? literal(displayName(p.name)) : '', cream, narrow ? 18 : 16, 'left', width - 110)
    text(c, x + width - 13, 26, '✦ ' + p.wins, gold, 15, 'right')
    bar(c, x + 13, 34, width - 70, 7, p.hp / balance.hp, col)
    if (p.shield) bar(c, x + 13, 42, width - 70, 3, p.shield / balance.shield, '#aeffff')
    text(c, x + width - 13, 44, p.online ? (p.hp ? String(p.hp) : 'OUT') : p.away + 's', cream, 14, 'right', 40)
    if (p.hp && !(local && p.bot) && (local || p.id === view)) meter(c, p, s, local ? 80 + 674 * p.slot : 417, keys[local ? p.slot : 0] || '')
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
// Above each fighter: a coloured marker shape. The full name joins it at the start of a round and near the cursor.
export function tags(c: C, s: Match, view: number, labels: boolean, local: boolean, cross: number[] | null) {
  const used: { x: number; y: number; w: number }[] = [],
    intro = s.phase === 'countdown' || s.t < 200
  for (const p of s.players) {
    if (!p.hp) continue
    const col = colors[p.slot],
      self = p.id === view || (local && !p.bot),
      near = !!cross && Math.hypot(cross[0] - p.x, cross[1] - p.y + 28) < 74
    const name = labels && (intro || near) ? literal(displayName(p.name)) : '',
      line = prefix(p) + (name ? '  ' + name : '')
    let y = Math.max(68, p.y - 92)
    const x = clamp(p.x, 20, 1260)
    if (look.bars && p.hp < balance.hp && !intro && !near) {
      // A short bar right above whoever is hurt. The dark frame keeps it readable on snow.
      c.fillStyle = '#0b1024'
      c.fillRect(x - 21, y - 21, 42, 8)
      c.fillStyle = '#47506b'
      c.fillRect(x - 19, y - 19, 38, 4)
      c.fillStyle = p.hp < 45 ? '#ff5472' : col
      c.fillRect(x - 19, y - 19, 38 * clamp(p.hp / balance.hp, 0, 1), 4)
    }
    if (!intro && !near) {
      c.font = '700 17px "Outfit Variable",sans-serif'
      c.textAlign = 'center'
      c.lineJoin = 'round'
      c.lineWidth = 5
      c.strokeStyle = '#0b1024'
      stroke(c,marks[p.slot], x, y + 6)
      c.fillStyle = self ? '#ffffff' : col
      fill(c,marks[p.slot], x, y + 6)
      if (self) {
        c.beginPath()
        c.moveTo(x - 6, y + 10)
        c.lineTo(x + 6, y + 10)
        c.lineTo(x, y + 17)
        c.closePath()
        c.lineWidth = 4
        c.stroke()
        c.fillStyle = col
        c.fill()
      }
      continue
    }
    c.font = '700 14px "Outfit Variable",sans-serif'
    const w = Math.min(150, Math.ceil(measure(c,line).width) + 16)
    while (used.some((v) => Math.abs(v.x - x) < (v.w + w) / 2 + 3 && Math.abs(v.y - y) < 21) && y > 60) y -= 21
    used.push({ x, y, w })
    const left = clamp(x - w / 2, 4, 1276 - w)
    plate(c, left, y - 10, w, 19, self ? cream : col)
    text(c, left + w / 2, y + 4, line, col, 14, 'center', w - 6)
  }
}
