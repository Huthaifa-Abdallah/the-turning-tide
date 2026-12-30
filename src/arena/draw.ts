import { pose } from './creatures.ts'
import { scenery, terrain, momentArt } from './scenery.ts'
import { hud, plate, text } from './hud.ts'
import { gift, balance, GUARD, FEATHER, SPARK, TONIC } from './balance.ts'
import { blade, ray } from './strike.ts'
import { shock, warnings } from './encounters.ts'
import { hero } from '../heroes.ts'
import { colors, field, overtime, radius, type Match, type Player, type Monster, type Event } from './model.ts'
import { stages, type Block } from './maps.ts'
import { weapons } from './weapons.ts'
import { trapBeat } from './encounters.ts'
import { clamp } from './move.ts'

type Ctx = CanvasRenderingContext2D
const dark = '#080f22',
  cream = '#fff3d4',
  gold = '#ffda83',
  red = '#ff5472',
  mint = '#63ffd2',
  blue = '#72faff'
const box = (c: Ctx, x: number, y: number, w: number, h: number, color: string) => {
  c.fillStyle = color
  c.fillRect(Math.round(x), Math.round(y), w, h)
}
function ring(c: Ctx, x: number, y: number, r: number, color: string, width = 3, start = 0, end = Math.PI * 2) {
  c.beginPath()
  c.arc(x, y, r, start, end)
  c.strokeStyle = color
  c.lineWidth = width
  c.stroke()
}
// Weapons use the same local coordinate system for HUD, pickups and hands.
function crest(c: Ctx, x: number, y: number, size: number, t: number) {
  c.save()
  c.translate(x, y)
  c.scale(size, size)
  c.rotate(t)
  for (const col of [gold, blue]) {
    ring(c, 0, 0, 40, col, 4, 0.08, 2.94)
    ring(c, 0, 0, 47, col, 2, 0.25, 1.98)
    for (let j = 0; j < 5; j++) {
      const a = j * 0.43 + 0.5
      box(c, 52 * Math.cos(a) - 2, 52 * Math.sin(a) - 2, 4, 4, col)
    }
    c.rotate(Math.PI)
  }
  c.restore()
}
function weapon(c: Ctx, k: number) {
  const w = weapons[k],
    color = w.color
  if (w.speed) {
    const length = [24, 30, 34, 44, 0, 36][k]
    box(c, 5, -5, length, 11, dark)
    box(c, 11, 4, 7, 10, '#ac6839')
    box(c, 6, -4, length - 6, 6, color)
    box(c, 6, -4, length - 7, 2, cream)
    if (k === 3) {
      box(c, -9, -6, 17, 15, '#7b303a')
      box(c, 40, -3, 15, 6, cream)
      box(c, 52, -6, 5, 12, dark)
    }
    if (k === 3 || k === 5) {
      box(c, 13, -10, 15, 5, dark)
      box(c, 22, -10, 6, 4, color)
    }
    if (k === 1 || k === 5) box(c, 21, 4, 6, 10, color)
    if (k === 2) box(c, 19, 3, 17, 4, gold)
    box(c, length, -5, 4, 10, '#8295bf')
  } else {
    const end = k === 7 ? 68 : 42
    box(c, -4, -3, end + 5, 6, dark)
    box(c, -3, -2, end + 3, 4, '#d88142')
    if (k === 7) {
      for (let i = 0; i < 6; i++) box(c, end + i * 3, i - 6, 4, 12 - i * 2, i < 3 ? color : cream)
    } else {
      for (let i = 0; i < 6; i++) box(c, end - 7 + i * 3, -12 - i, 4, 24 + i * 2, i === 5 ? cream : color)
      if (k === 6) {
        box(c, end - 7, -10, 12, 21, dark)
        box(c, end + 3, -14, 6, 29, cream)
      }
      box(c, end - 7, -4, 12, 8, gold)
    }
  }
}
const sprites = new Map<string, HTMLCanvasElement>()
function courier(c: Ctx, p: Player, time: number, motion: boolean, blocks: Block[]) {
  const air = p.ground < 0,
    run = Math.abs(p.dx) > 0.2
  const pose = air ? (p.dy < 0 ? 'up' : 'down') : run ? 'run' : 'idle'
  const frame = Math.floor((time * (run ? 21 : 4) * 12) / (Math.PI * 2)) % 12
  const key = p.skin + pose + frame + !!p.dash
  let sprite = sprites.get(key)
  if (!sprite) {
    sprite = document.createElement('canvas')
    sprite.width = 164
    sprite.height = 112
    const ctx = sprite.getContext('2d')!,
      side = +(p.skin >= 3)
    ctx.translate(82, 92)
    hero(ctx, side, p.skin % 3, side, (frame * Math.PI * 2) / 12 / (run ? 21 : 4), {
      ground: !air,
      v: air ? (p.dy < 0 ? -10 : 10) : 0,
      dx: run ? 5 : 0,
      dash: p.dash,
    })
    sprites.set(key, sprite)
  }
  c.save()
  c.translate(p.x, p.y)
  if (motion && p.dash)
    for (let j = 3; j >= 1; j--) {
      c.globalAlpha = 0.09 * (4 - j)
      c.drawImage(sprite, -82 - Math.sign(p.dx) * j * 17, -92)
    }
  c.globalAlpha = 1
  if (p.shield) ring(c, 0, -26, 35, '#79fff9', 2)
  if (p.flair > 10 || p.bonus === FEATHER)
    for (const d of [-1, 1])
      for (let j = 0; j < 6; j++) box(c, d * (16 + j * 4) - 2, -24 - j * (p.flair ? 5 : 2), 5, 20 - j * 3, '#eddaff')
  if (p.bonus === SPARK || (p.flair > 0 && p.flair <= 10) || (motion && p.land))
    for (const d of [-1, 1])
      for (let j = 0; j < 5; j++)
        box(c, d * (10 + j * 5), -4 - (j % 2) * 5, 5, 3, p.bonus === SPARK || p.flair ? gold : '#a8b8cd')

  if (!p.hp) {
    c.globalAlpha = p.dead / 32
    c.translate(0, p.dead - 32)
    c.rotate((32 - p.dead) * 0.04)
  }
  c.save()
  c.scale(Math.cos(p.angle) < 0 ? -1 : 1, 1)
  if (motion) {
    c.rotate(
      p.hurt ? p.flinch * Math.sign(Math.cos(p.angle)) * 0.2 : p.wind ? -0.22 : p.active ? 0.27 : p.flash ? -0.1 : 0,
    )
    c.scale(p.land ? 1.12 : 1, p.land ? 0.82 : 1)
  }
  c.drawImage(sprite, -82, -92)
  c.restore()
  if (!p.hp) {
    c.restore()
    return
  }
  c.translate(0, -22)
  const w = weapons[p.gun],
    flip = Math.cos(p.angle) < 0 ? -1 : 1
  if (p.hurt > 4) ring(c, 0, 0, 30, red, 3)
  if (!w.speed && (p.wind || p.active || p.flash)) {
    const frame = p.active ? w.active - p.active : p.wind ? 0 : w.active - 1
    const b = blade(p, p.wind && p.gun === 7 ? w.active - 1 : frame, blocks)
    if (p.active && p.gun !== 7) {
      for (let j = 1; j <= Math.min(frame, 5); j++) {
        const trail = blade(p, frame - j, blocks)
        c.strokeStyle = w.color + '88'
        c.lineWidth = 4
        c.beginPath()
        c.moveTo(trail.dx * 0.63, trail.dy * 0.63)
        c.lineTo(trail.dx, trail.dy)
        c.stroke()
      }
    }
    const pull = p.wind / w.wind
    c.rotate(b.angle + (p.wind && p.gun !== 7 ? flip * (0.72 * pull - 0.36) : 0))
    const reach = p.wind
      ? Math.min(b.dist, p.gun === 7 ? 31 + 24 * pull : 75 - 22 * pull)
      : p.active
        ? b.dist
        : Math.min(b.dist, 44)
    if (p.wind && p.gun === 7) {
      box(c, 0, -1, b.dist, 2, w.color + '80')
      box(c, b.dist - 2, -4, 3, 8, w.color)
    }
    c.scale(1, flip)
    if (reach > 12) {
      box(c, -9, -4, reach, 8, dark)
      box(c, -8, -2, reach - 2, 4, '#f3a551')
      box(c, 5, -5, 10, 10, cream)
      box(c, Math.min(28, reach - 12), -5, 9, 10, cream)
      if (p.gun === 7) {
        for (let j = 0; j < 7; j++) box(c, reach - 21 + 3 * j, -7 + j, 3, 14 - 2 * j, j > 4 ? cream : w.color)
      } else {
        for (let j = -5; j <= 5; j++) {
          const k = Math.abs(j)
          box(c, reach - 10 - k * k * 0.48, j * 4, 10 - k, 4, k === 5 ? cream : w.color)
          if (p.gun === 4) box(c, reach - 20, j * 3, 13, 4, w.color)
        }
      }
      if (p.active) {
        box(c, reach - 7, -2, 10, 4, cream)
        box(c, reach - 3, -6, 3, 12, cream)
      }
    }
  } else {
    c.rotate(p.angle)
    if (p.wind) {
      const len = ray(blocks, p.x, p.y - 22, p.angle, w.range).dist
      box(c, 0, -1, len, 2, p.wind <= 4 ? '#ff6262' : '#ffbc9266')
      box(c, len - 2, -4, 3, 8, cream)
    }
    if (w.speed && p.cd && !p.flash && p.gun === 3) {
      const r = p.cd / w.interval
      c.rotate(-flip * r * 0.19)
      c.translate(-r * 9, 0)
    }
    if (w.speed && p.flash) {
      const length = p.gun === 3 ? 53 : p.gun === 1 ? 34 : p.gun === 0 ? 27 : 38
      box(c, length, -3, p.gun === 2 ? 19 : 10, 6, cream)
      if (p.gun === 2) for (let j = -2; j <= 2; j++) box(c, length + 8, j * 4, 14 - 3 * Math.abs(j), 3, gold)
      c.translate(-p.flash * (p.gun === 2 ? 1.6 : 0.7), 0)
    }
    c.scale(1, flip)
    weapon(c, p.gun)
  }
  c.restore()
}
function monster(c: Ctx, m: Monster, t: number, blocks: Block[]) {
  c.save()
  c.translate(m.x, m.y - 22)
  if (m.warn) {
    ring(c, 0, 0, 37, '#ff9146', 5)
    ring(c, 0, 0, 28, cream, 4, 0, 6.28 * (1 - m.warn / 66))
    text(c, 0, 11, '!', gold, 32)
    text(c, 0, -44, 'AMBUSH', cream, 16)
    c.restore()
    return
  }
  const heavy = m.kind === 2
  if (m.wind || m.attack) {
    const charge = 1 - m.wind / warnings[m.kind]
    if (heavy) {
      const [left, right] = shock(m, blocks)
      box(c, -left, -8, left + right, 30, '#ff365026')
      box(c, -left, 18, left + right, 4, red)
      box(c, -left * charge, 15, (left + right) * charge, 6, cream)
      for (const dir of [-1, 1])
        for (let i = 10; i < (dir < 0 ? left : right) * charge; i += 13) {
          box(c, i * dir, 9 - (i % 5), 4, 9, gold)
          box(c, (i + 4) * dir, 5 - (i % 5), 4, 5, cream)
        }
      text(c, 0, -53, '↑ JUMP', cream, 15)
    } else {
      c.save()
      c.rotate(m.angle)
      box(c, 0, -36, m.reach, 72, '#ff365029')
      box(c, 0, -2, m.reach, 4, red)
      box(c, 0, -1, m.reach * charge, 2, cream)
      ring(c, m.reach, 0, 36, red, 2, -Math.PI / 2, Math.PI / 2)
      ring(c, 0, 0, 36, m.attack ? cream : red, 2, Math.PI / 2, 1.5 * Math.PI)
      ring(c, m.reach, 0, 12, red, 2)
      c.restore()
    }
  }
  pose(c, m, t)
  c.restore()
}
export type Fx = Event & { at: number }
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
) {
  const c = canvas.getContext('2d')!,
    map = stages[s.map],
    time = motion && !reduced ? now / 1000 : 0,
    tint = map.tint
  c.save()
  c.setTransform(1, 0, 0, 1, 0, 0)
  c.imageSmoothingEnabled = false
  scenery(c, s, time, contrast)
  const blocks = field(s)
  c.save()
  if (shake && motion) {
    const hurt = s.players.find((p) => p.id === view)?.hurt || 0
    c.translate(Math.round(Math.sin(now * 0.065) * hurt * 0.28), Math.round(Math.cos(now * 0.11) * hurt * 0.2))
  }
  momentArt(c, s)
  blocks.forEach((b, i) => terrain(c, b, i, s))
  if (s.rules.hazards)
    map.traps.forEach(([x, y], i) => {
      const beat = trapBeat(s.t, i)
      box(c, x - 34, y - 5, 68, 8, beat >= 198 ? red : dark)
      if (beat >= 198) text(c, x, y - 14, '!', cream, 25)
      for (let k = -2; k <= 2; k++)
        for (let j = 0; j < 5; j++)
          box(
            c,
            x + 13 * k - 5 + j,
            y - (j + 1) * (beat >= 252 ? 12 : 2),
            11 - j * 2,
            beat >= 252 ? 12 : 2,
            j === 4 ? cream : red,
          )
    })
  for (const a of s.items) {
    if (!a.gun || a.wait > balance.dropWarning) continue
    const col = a.gun < 0 ? gift(a.gun).color : weapons[a.gun].color
    box(c, a.x - 27, a.y - 6, 54, 6, col)
    if (a.wait) {
      box(c, a.x - 12, a.y - 100, 24, 98, col + '34')
      box(c, a.x - 2, a.y - 116, 4, 108, col)
      ring(c, a.x, a.y - 37, 24, col, 3, -1.57, 4.72 - (a.wait / balance.dropWarning) * 6.28)
      c.globalAlpha = 0.52
    }
    const y = a.y - 35 + Math.sin(time * 3) * 4
    plate(c, a.x - 24, y - 21, 48, 40, col)
    if (a.gun === GUARD) {
      for (let j = 0; j < 12; j++) box(c, a.x - 12 + j, y - 11 + 2 * j, 24 - j * 2, 3, col)
      box(c, a.x - 2, y - 9, 4, 12, cream)
    } else if (a.gun === FEATHER) {
      for (let j = 0; j < 10; j++) box(c, a.x - 12 + j * 2, y + 8 - 2 * j, 4 + Math.min(j, 9 - j) * 2, 4, col)
    } else if (a.gun === SPARK) {
      for (let j = 0; j < 14; j++) box(c, a.x + 3 - j + (j >= 7 ? 6 : 0), y - 14 + 2 * j, 7, 3, col)
    } else if (a.gun < 0) {
      box(c, a.x - 4, y - 14, 8, 26, col)
      box(c, a.x - 13, y - 5, 26, 8, col)
    } else {
      c.save()
      c.translate(a.x - 17, y + 3)
      c.rotate(-0.3)
      c.scale(a.gun === 7 ? 0.42 : 0.74, 0.74)
      weapon(c, a.gun)
      c.restore()
    }
    c.globalAlpha = 1
    const near =
      !a.wait &&
      s.players.find((p) => (secondPrompt || p.id === view) && p.hp && Math.hypot(p.x - a.x, p.y - a.y) < 49)
    const invalid =
      near && (a.gun === near.gun || a.gun === near.bonus || (a.gun === TONIC && near.hp === balance.hp))
    const label = invalid
      ? a.gun === TONIC
        ? 'Full health'
        : 'Already equipped'
      : (near ? (secondPrompt && near.slot === 1 ? secondPrompt : prompt) + '  ·  ' : '') +
        (near && a.gun < TONIC && near.bonus ? 'Swap · ' : '') +
        (a.gun === TONIC ? '+' + balance.tonic + ' HP' : a.gun < 0 ? gift(a.gun).name : weapons[a.gun].name) +
        (near && a.gun !== TONIC ? ' ' + (a.gun < 0 ? gift(a.gun).life : balance.power) / 60 + 's' : '')
    const overlap = s.players.some((p) => p.hp && Math.abs(a.x - p.x) < 94 && Math.abs(p.y - a.y) < 99)
    if (overlap && !near) continue
    const offset = near ? 57 : 0
    const width = near ? 178 : Math.max(76, Math.min(130, label.length * 9 + 20))
    const cx = clamp(a.x, width / 2 + 3, 1277 - width / 2)
    const labelY = Math.max(75, y - 33 - offset)
    if (
      !near &&
      s.players.some((p) => p.hp && Math.abs(cx - p.x) < width / 2 + 20 && labelY >= p.y - 92 && labelY <= p.y + 10)
    )
      continue
    plate(c, cx - width / 2, labelY - 16, width, 22, '#2d3b56')
    text(c, cx, labelY, label, col, 14, 'center', width - 8)
  }
  if (overtime(s) >= 0) {
    const r = radius(s)
    c.beginPath()
    c.rect(0, 0, 1280, 720)
    c.arc(640, 366, r, 0, Math.PI * 2, true)
    c.fillStyle = '#ff134854'
    c.fill('evenodd')
    ring(c, 640, 366, r, red, 5)
  }
  for (const m of s.monsters) monster(c, m, time, blocks)
  for (const p of s.players) {
    if (!p.hp && !p.dead) continue
    courier(c, p, time, motion && !reduced, blocks)
  }
  for (const b of s.bullets) {
    c.save()
    c.translate(b.x, b.y)
    c.rotate(Math.atan2(b.vy, b.vx))
    box(c, -20, -4, 21, 8, dark)
    box(c, -18, -3, 19, 6, weapons[b.gun].color)
    box(c, -10, -1, 12, 3, cream)
    c.restore()
  }
  for (const e of fx) {
    const t = (now - e.at) / 500,
      v = e.type
    if (t > 1) continue
    c.globalAlpha = Math.min(1, 2 - 2 * t)
    if (v === 'impact' && e.value && t < 0.21) box(c, e.x - e.value, e.y - 7, 2 * e.value, 6, cream)
    if (v === 'precision' && view === e.owner && t < 0.55) {
      for (const x of [-1, 1])
        for (const y of [-1, 1])
          for (let j = 0; j < 4; j++) {
            const d = 20 + 3 * j + (motion && !reduced ? t * 16 : 0)
            box(c, e.x + d * x - 2, e.y - 24 + d * y, 4, 4, j < 2 ? cream : '#ff6688')
          }
    } else if (v === 'trail') {
      c.save()
      c.translate(e.x, e.y)
      c.rotate(e.angle)
      c.globalAlpha *= 1 - t
      box(c, 0, -2, e.value, 4, '#ff6199')
      box(c, 0, -1, e.value, 2, cream)
      c.restore()
    } else if (v === 'fire' && motion && !reduced) {
      if (e.value === 0 || e.value === 1 || e.value === 5)
        box(c, e.x - Math.cos(e.angle) * t * 42, e.y - 24 - Math.sin(t * 3.14) * 28, 6, 3, gold)
      if (e.value === 2)
        for (let j = -2; j <= 2; j++)
          box(
            c,
            e.x + Math.cos(e.angle + j * 0.12) * 55,
            e.y - 24 + Math.sin(e.angle + j * 0.12) * 55 - t * 25,
            9,
            9,
            '#ced4e86a',
          )
    } else if (v === 'hit' || v === 'heal' || v === 'item' || v === 'power') {
      if (v !== 'hit' && motion && !reduced)
        ring(c, e.x, e.y - 25, 18 + 30 * t, v === 'power' ? gift(e.value).color : mint, 2)
      const y = Math.max(71, e.y - 107 - (motion && !reduced ? t * 31 : 0))
      const label =
        v === 'power'
          ? gift(e.value).name
          : v === 'item'
            ? weapons[e.value].name
            : (v === 'heal' ? '+' : '−') + e.value
      text(c, clamp(e.x + 17, 51, 1229), y + 2, label, dark, 21)
      text(c, clamp(e.x + 17, 51, 1229), y, label, v === 'hit' ? '#ffb6ab' : mint, 20)
    } else if (motion && !reduced && (v === 'kill' || v === 'impact')) {
      if (v === 'kill') ring(c, e.x, e.y - 22, 12 + 40 * t, e.value < 0 ? red : e.value < 3 ? '#ff964d' : blue, 4)
      for (let j = 0; j < 8; j++)
        box(
          c,
          e.x + Math.cos(j * 2.4) * t * 39,
          e.y + Math.sin(j * 2.4) * t * 40 - 16,
          4,
          5,
          j % 2 ? cream : v === 'kill' && e.value >= 3 ? blue : gold,
        )
    }
  }
  c.restore()
  hud(c, s, view, labels, !!secondPrompt, cross)
  if (overtime(s) >= -300 && s.phase === 'live') {
    plate(c, 476, 82, 328, 34, red)
    text(
      c,
      640,
      105,
      overtime(s) < 0 ? 'Tide closes in ' + Math.ceil(-overtime(s) / 60) : 'OVERTIME  ·  Stay inside the ring',
      cream,
      18,
    )
  }
  if (s.phase === 'countdown' || s.phase === 'result') {
    const win = s.players.find((p) => p.id === s.winner)
    const title =
      s.phase === 'result'
        ? win
          ? 'P' + (win.slot + 1) + '  ' + win.name + ' wins'
          : 'Draw  ·  No point'
        : (s.leaders.length ? 'Tiebreak' : 'Round ' + s.round) + '    /    ' + Math.ceil(s.frames / 60)
    plate(c, 382, 282, 516, 135, gold)
    if (win) {
      c.save()
      c.translate(640, 264)
      crest(c, 0, -24, 1 + Math.sin(time * 6) * 0.06, time * 0.75)
      const side = +(win.skin >= 3)
      hero(c, side, win.skin % 3, side, time, { glory: 1, lean: -0.1 })
      c.restore()
    }
    text(c, 640, 319, s.phase === 'result' ? 'ROUND COMPLETE' : map.name.toUpperCase(), tint, 19)
    text(c, 640, 365, title, cream, 36, 'center', 484)
    text(
      c,
      640,
      397,
      s.phase === 'result'
        ? s.players.map((p) => 'P' + (p.slot + 1) + '  ◆ ' + p.wins).join('     ')
        : 'LAST PLAYER STANDING',
      gold,
      17,
    )
  }
  if (cross && s.phase === 'live') {
    const [x, y] = cross
    ring(c, x, y, 11, dark, 5)
    ring(c, x, y, 11, cream, 2)
    box(c, x - 2, y - 2, 4, 4, red)
    for (const a of [-1, 1]) {
      box(c, x + 15 * a - 3, y - 1, 6, 2, cream)
      box(c, x - 1, y + 15 * a - 3, 2, 6, cream)
    }
  }
  c.restore()
}
