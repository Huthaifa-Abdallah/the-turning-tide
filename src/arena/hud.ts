import {fill,measure} from '../i18n/canvas.ts'
import {arabic,displayName,literal} from '../i18n/index.ts'
import { balance, gift } from './balance.ts'
import { colors, type Player, type Match } from './model.ts'
import { weapons } from './weapons.ts'
import { clamp } from './move.ts'
import { abilities } from './power.ts'
import { spell } from './balance.ts'
import { sign } from './gear.ts'
import { marks, tone } from './bars.ts'
import { MINI, RAIL } from './weapons.ts'
import type { Show } from './show.ts'
type C = CanvasRenderingContext2D
const cream = '#fff4d9',
  gold = '#ffda83',
  dark = '#050d20f0'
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
function bar(c: C, x: number, y: number, w: number, h: number, f: number, col: string, back = true) {
  c.fillStyle = '#293450'
  if (back) c.fillRect(x, y, w, h)
  c.fillStyle = col
  c.fillRect(x, y, w * clamp(f, 0, 1), h)
}
function prefix(p: Player) {
  return marks[p.slot] + ' P' + (p.slot + 1)
}
// The ability, left of the weapon. The disc fills like a clock while it returns, with the seconds on top. While an
// effect lasts, a bright ring runs out around it. Ready is a lit disc, the key to press and one short pulse.
const DIAL = 31
function power(c: C, h: Show | undefined, p: Player, s: Match, x: number, label: string) {
  if (!s.rules.abilities) return
  const a = abilities[p.kit],
    y = 672,
    ready = !p.cool,
    lasting = p.spell > 0 && a.life > 0
  c.beginPath()
  c.arc(x, y, DIAL, 0, 7)
  c.fillStyle = dark
  c.fill()
  c.beginPath()
  c.arc(x, y, DIAL - 4, 0, 7)
  c.fillStyle = ready ? a.color + '38' : '#1a2440'
  c.fill()
  if (!ready) {
    c.beginPath()
    c.moveTo(x, y)
    c.arc(x, y, DIAL - 4, -1.571, -1.571 + 6.283 * clamp(1 - p.cool / spell.cool, 0, 1))
    c.fillStyle = a.color + '4d'
    c.fill()
  }
  c.save()
  c.translate(x, y)
  c.globalAlpha *= ready || lasting ? 1 : 0.38
  c.scale(1.18, 1.18)
  sign(c, p.kit, ready || lasting ? a.color : '#b3c4df')
  c.restore()
  c.beginPath()
  c.arc(x, y, DIAL, 0, 7)
  c.lineWidth = ready ? 3 : 1.5
  c.strokeStyle = ready ? a.color : '#52658c'
  c.stroke()
  if (lasting) {
    c.beginPath()
    c.arc(x, y, DIAL + 4, -1.571, -1.571 + 6.283 * clamp(p.spell / a.life, 0, 1))
    c.lineWidth = 4
    c.strokeStyle = '#ffffff'
    c.stroke()
  }
  const back = h ? (h.now - (h.gauges.get(p.id)?.ready ?? -9999)) / 520 : 2
  if (back >= 0 && back < 1) {
    c.save()
    c.globalAlpha *= 1 - back
    c.beginPath()
    c.arc(x, y, DIAL + 20 * back, 0, 7)
    c.lineWidth = 5 * (1 - back) + 1
    c.strokeStyle = a.color
    c.stroke()
    c.restore()
  }
  if (!ready) {
    const left = lasting ? p.spell : p.cool,
      n = left > 590 ? String(Math.ceil(left / 60)) : (left / 60).toFixed(1)
    c.fillStyle = '#050d20b8'
    c.beginPath()
    c.roundRect(x - 19, y - 11, 38, 22, 6)
    c.fill()
    text(c, x, y + 7, n, lasting ? '#ffffff' : cream, 19, 'center', 38)
  } else {
    c.font = '700 12px "Outfit Variable",sans-serif'
    const w = Math.max(18, measure(c, label).width + 10)
    c.fillStyle = a.color
    c.beginPath()
    c.roundRect(x - w / 2, y + 21, w, 16, 4)
    c.fill()
    text(c, x, y + 33, label, '#0b1024', 12)
  }
  c.font = '700 12px "Outfit Variable",sans-serif'
  const w = Math.min(112, measure(c, a.name).width + 14)
  plate(c, x - w / 2, y - DIAL - 21, w, 16, ready || lasting ? a.color : '#52658c')
  text(c, x, y - DIAL - 9, a.name, cream, 12, 'center', w - 8)
}
export function crown(c: C, x: number, y: number, k: number) {
  c.save()
  c.translate(x, y)
  c.scale(k, k)
  c.beginPath()
  c.moveTo(-15, 9)
  c.lineTo(-18, -7)
  c.lineTo(-8, 0)
  c.lineTo(0, -13)
  c.lineTo(8, 0)
  c.lineTo(18, -7)
  c.lineTo(15, 9)
  c.closePath()
  c.lineJoin = 'round'
  c.lineWidth = 5
  c.strokeStyle = '#0b1024'
  c.stroke()
  c.fillStyle = '#ffcf5a'
  c.fill()
  c.fillStyle = '#fff3d4'
  c.fillRect(-13, 4, 26, 2.4)
  c.restore()
}
function meter(c: C, h: Show | undefined, p: Player, s: Match, x: number, label: string) {
  // On a touch screen the button itself shows the ability and its cooldown.
  if (label) power(c, h, p, s, x - 44, label)
  const w = weapons[p.gun],
    col = colors[p.slot],
    time = Math.max(0, (p.until - s.t) / 60)
  plate(c, x, 659, 446, 52, col)
  text(c, x + 14, 682, prefix(p), col, 16, 'left')
  text(c, x + 64, 682, w.name, w.color, 18, 'left', 118)
  text(
    c,
    x + 215,
    682,
    w.speed ? p.ammo + (w.reserve ? ' / ' + (p.reserve < 0 ? '∞' : p.reserve) : '') : p.cd ? 'Recovery' : 'Ready',
    cream,
    15,
  )
  bar(c, x + 322, p.bonus ? 663 : 693, 107, 5, 1 - p.rest / 60, '#78fbd3')
  text(c, x + 375, 682, p.rest ? 'Dash ' + (p.rest / 60).toFixed(1) : 'Dash ready', cream, 14)
  // How close the barrels are to full speed.
  if (p.gun === MINI) bar(c, x + 176, 687, 62, 3, p.heat / 30, '#ffd24a')
  if (p.reload) {
    c.beginPath()
    c.arc(x + 279, 678, 10, -1.57, 4.713 - (p.reload / w.reload) * 6.283)
    c.strokeStyle = gold
    c.lineWidth = 3
    c.stroke()
    text(c, x + 279, 682, 'R', gold, 11)
  }
  if (p.gun === RAIL) text(c, x + 14, 702, 'Until your shots or the time run out', w.color, 13, 'left', 210)
  else if (p.gun) {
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
// Keep one nameplate per seat. Health and the trailing damage animation
// are drawn live on top, without shaping every name on every frame.
const plates = new Map<number, { key: string; image: HTMLCanvasElement }>()
function nameplate(c: C, p: Player, x: number, width: number, rim: string, narrow: boolean, labels: boolean, out: boolean) {
  const name = labels ? p.name : '', col = colors[p.slot]
  const status = p.online ? (p.hp ? String(p.hp) : out ? 'WATCHING' : 'OUT') : p.away + 's'
  const key = [arabic, document.fonts.status, width, rim, narrow, col, p.wins, status, name].join('|')
  let entry = plates.get(p.slot)
  if (!entry || entry.key !== key) {
    const image = entry?.image ?? document.createElement('canvas')
    if (image.width !== width * 2) {
      image.width = width * 2
      image.height = 100
    }
    const g = image.getContext('2d')!
    g.setTransform(2, 0, 0, 2, 0, -8)
    g.clearRect(0, 4, width, 50)
    plate(g, 3, 7, width - 6, 44, rim)
    text(g, 12, 26, prefix(p), col, 15, 'left')
    text(g, 57, 26, labels ? literal(displayName(name)) : '', cream, narrow ? 18 : 16, 'left', width - 110)
    text(g, width - 13, 26, '✦ ' + p.wins, gold, 15, 'right')
    text(g, width - 13, 44, status, cream, 14, 'right', 46)
    entry = { key, image }
    plates.set(p.slot, entry)
  }
  c.drawImage(entry.image, x, 4, width, 50)
}
export function hud(c: C, h: Show, s: Match, view: number, labels: boolean, local: boolean, keys: string[]) {
  const crowded = s.players.length >= 4
  const bounds = c.canvas.getBoundingClientRect()
  const narrow = Math.min(bounds.width, (bounds.height * 16) / 9) < 960
  const width = crowded ? 204 : 211
  for (let i = 0; i < s.players.length; i++) {
    const p = s.players[i],
      x = 640 - (s.players.length * width) / 2 + i * width
    const out = s.leaders.length > 0 && !s.leaders.includes(p.id)
    c.globalAlpha = out ? 0.55 : 1
    nameplate(c, p, x, width, p.id === view ? cream : s.leaders.length && !out ? gold : '#486083', narrow, labels, out)
    const g = h.gauges.get(p.id)
    bar(c, x + 13, 34, width - 70, 7, (g?.trail ?? p.hp) / balance.hp, '#ffe3d2')
    bar(c, x + 13, 34, width - 70, 7, p.hp / balance.hp, tone(p.hp / balance.hp), false)
    if (p.shield) bar(c, x + 13, 42, width - 70, 3, p.shield / balance.shield, '#aeffff')
    c.globalAlpha = 1
    if (p.hp && !(local && p.bot) && (local || p.id === view)) {
      const left = local ? 80 + 674 * p.slot : 417
      // Somebody stands or falls behind the panel: let them be seen.
      const covered = s.players.some((v) => v.hp && !v.veil && v.x > left - 90 && v.x < left + 456 && v.y > 628 && v.y < 760)
      c.globalAlpha = covered ? 0.42 : 1
      meter(c, h, p, s, local ? 80 + 674 * p.slot : 417, keys[local ? p.slot : 0] || '')
      c.globalAlpha = 1
    }
  }
  if (s.leaders.length && s.phase === 'live') {
    plate(c, 566, 55, 148, 21, gold)
    crown(c, 584, 66, 0.5)
    text(c, 650, 71, 'TITLE ROUND', gold, 14, 'center', 118)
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
