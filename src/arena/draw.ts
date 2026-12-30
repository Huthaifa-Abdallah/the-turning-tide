import { hero } from '../heroes.ts'
import { colors, field, overtime, radius, type Match, type Player, type Monster, type Event } from './model.ts'
import { phaseOf, stages, type Block } from './maps.ts'
import { weapons } from './weapons.ts'
import { trapBeat } from './encounters.ts'
import { clamp } from './move.ts'

type Ctx = CanvasRenderingContext2D
const dark = '#080f22',
  cream = '#fff3d4',
  gold = '#ffda83',
  red = '#ff5472',
  mint = '#63ffd2'
const box = (c: Ctx, x: number, y: number, w: number, h: number, color: string) => {
  c.fillStyle = color
  c.fillRect(Math.round(x), Math.round(y), w, h)
}
function text(
  c: Ctx,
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
function plate(c: Ctx, x: number, y: number, w: number, h: number, color: string) {
  c.beginPath()
  c.roundRect(x, y, w, h, 8)
  c.fillStyle = '#060f24ef'
  c.fill()
  c.lineWidth = 1.5
  c.strokeStyle = color
  c.stroke()
}
function ring(c: Ctx, x: number, y: number, r: number, color: string, width = 3, start = 0, end = Math.PI * 2) {
  c.beginPath()
  c.arc(x, y, r, start, end)
  c.strokeStyle = color
  c.lineWidth = width
  c.stroke()
}
const sky = document.createElement('canvas'),
  art = new Map<string, HTMLImageElement>()
sky.width = 1280
sky.height = 720
let last = ''
function backdrop(s: Match, contrast: boolean) {
  const stage = stages[s.map],
    a = stage.art,
    file = ['temple', 'realms', 'realms', 'eclipse', 'eclipse', 'temple'][a]
  let im = art.get(file)
  if (!im) {
    im = new Image()
    im.src = '/' + file + '.png'
    art.set(file, im)
  }
  const key = a + ':' + im.naturalWidth + ':' + contrast
  if (last === key) return
  last = key
  const c = sky.getContext('2d')!
  c.save()
  box(c, 0, 0, 1280, 720, dark)
  if (a >= 4) {
    c.translate(1280, 0)
    c.scale(-1, 1)
  }
  if (im.naturalWidth) {
    const h = im.naturalHeight / (file === 'realms' ? 2 : 1)
    c.drawImage(im, 0, a === 2 ? h : 0, im.naturalWidth, h, 0, 0, 1280, 720)
  }
  box(c, 0, 0, 1280, 720, ['#00274055', '#490f2466', '#05123055', '#26104455', '#4c062860', '#3e102582'][a])
  const gradient = c.createLinearGradient(0, 0, 0, 720)
  gradient.addColorStop(0, '#030921ef')
  gradient.addColorStop(0.35, '#08133136')
  gradient.addColorStop(1, '#0508219c')
  c.fillStyle = gradient
  c.fillRect(0, 0, 1280, 720)
  if (contrast) box(c, 0, 0, 1280, 720, '#02071599')
  c.restore()
}
function terrain(c: Ctx, b: Block, i: number, s: Match, tint: string) {
  if (!b.w) return
  const { x, y, w, h, kind } = b
  box(c, x - 2, y - 2, w + 4, h + 4, '#040816')
  if (kind === 'crate') {
    box(c, x, y, w, h, '#83482c')
    for (let j = 3; j < w; j += 11) box(c, x + j, y, 7, h, '#b66833')
    for (const dy of [2, 43]) {
      box(c, x, y + dy, w, 8, '#52352a')
      box(c, x, y + dy, w, 3, gold)
    }
    for (let j = 0; j < 8; j++) {
      box(c, x + 4 + j * 5, y + 10 + j * 4, 6, 5, gold)
      box(c, x + 4 + j * 5, y + 38 - j * 4, 6, 5, gold)
    }
    if (s.wear[i]) box(c, x, y + 24, (w * s.wear[i]) / 70, 5, dark)
    return
  }
  const warn = kind === 'bridge' && s.rules.hazards && phaseOf(s.t, i) >= 422
  const edge = warn ? red : kind === 'lift' ? gold : kind === 'wall' ? tint : '#8df6ff'
  box(c, x, y, w, h, '#172241')
  if (kind === 'wall') {
    for (let j = 6; j < h; j += 19)
      for (let k = 0; k < w; k += 46) {
        const width = Math.min(43, w - k),
          height = Math.min(16, h - j)
        box(c, x + k, y + j, width, height, '#28385a')
        box(c, x + k, y + j, width, 3, '#415379')
        box(c, x + k + 5, y + j + 4, Math.min(11, width), 2, '#364669')
      }
  } else {
    for (let j = 8; j < w - 10; j += 24) {
      box(c, x + j, y + 6, 13, 7, '#324660')
      box(c, x + j, y + 6, 5, 6, edge)
    }
    if (kind === 'lift') box(c, x, y + h - 3, w, 3, edge)
  }
  box(c, x, y, w, 4, edge)
  box(c, x, y + 4, w, 3, edge + '66')
  if (warn) text(c, x + w / 2, y - 8, '!  BREAKING', red, 14)
}
// Weapons use the same local coordinate system for HUD, pickups and hands.
function weapon(c: Ctx, k: number) {
  const w = weapons[k],
    color = w.color
  if (w.speed) {
    const length = [24, 30, 34, 44, 0, 36][k]
    box(c, 5, -5, length, 11, dark)
    box(c, 11, 4, 7, 10, '#ac6839')
    box(c, 6, -4, length - 6, 6, color)
    box(c, 6, -4, length - 7, 2, cream)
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
function courier(c: Ctx, p: Player, time: number, motion: boolean) {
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
  if (!p.hp) {
    c.globalAlpha = p.dead / 32
    c.translate(0, p.dead - 32)
    c.rotate((32 - p.dead) * 0.04)
  }
  c.save()
  c.scale(Math.cos(p.angle) < 0 ? -1 : 1, 1)
  if (motion) {
    c.rotate(p.hurt ? -0.18 : p.wind ? 0.13 : p.flash ? -0.09 : 0)
    c.scale(p.land ? 1.12 : 1, p.land ? 0.82 : 1)
  }
  c.drawImage(sprite, -82, -92)
  c.restore()
  if (!p.hp) {
    c.restore()
    return
  }
  c.translate(0, -22)
  c.rotate(p.angle)
  const w = weapons[p.gun]
  if (p.hurt > 4) ring(c, 0, 0, 30, red, 3)
  if (!w.speed && (p.wind || p.flash)) {
    ring(c, 0, 0, w.range, p.wind ? gold : cream, p.wind ? 3 : 6, -w.spread, w.spread)
    c.rotate(p.wind ? -w.spread * (1 - p.wind / w.wind) : w.spread * (1 - p.flash / 5))
  } else if (p.wind) box(c, 10, -1, 270, 2, red)
  if (p.flash && w.speed) {
    box(c, p.gun === 3 ? 49 : 34, -3, 13, 6, cream)
    c.translate(-3, 0)
  }
  if (Math.cos(p.angle) < 0) c.scale(1, -1)
  weapon(c, p.gun)
  c.restore()
}
function monster(c: Ctx, m: Monster, t: number) {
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
  const heavy = m.kind === 2,
    fly = m.kind === 1
  if (m.wind) {
    if (heavy) ring(c, 0, 0, 118, red, 5)
    else {
      c.save()
      c.rotate(m.angle)
      box(c, 0, -5, fly ? 264 : 165, 10, '#ff496760')
      box(c, 0, -1, fly ? 264 : 165, 2, red)
      c.restore()
    }
  }
  const color = m.hurt ? cream : m.wind ? red : fly ? '#e5acff' : heavy ? '#ff9963' : '#9df984'
  const beat = Math.sin(t * (fly ? 19 : heavy ? 6 : 14))
  c.save()
  c.scale(Math.cos(m.angle) < 0 ? -1 : 1, m.wind ? 0.8 : 1)
  c.translate(0, fly ? beat * 4 : m.attack ? -4 : Math.abs(beat) * -3)
  if (m.attack) c.rotate(0.22)
  for (const dir of [-1, 1]) {
    if (fly)
      for (let k = 0; k < 5; k++)
        box(c, dir * (14 + k * 5) - 3, -10 + beat * k * 5, 6, 24 - k * 4, k === 4 ? cream : color)
    else {
      box(c, dir * 10 - 5 + beat * dir * 5, 11, 10, 10, dark)
      box(c, dir * 10 - 5 + beat * dir * 5, 17, 10, 4, color)
      if (heavy) {
        box(c, dir * 23 - 9, -12, 18, 22, dark)
        box(c, dir * 23 - 7, -11, 14, 15, color)
      }
    }
    box(c, dir * 13 - 3, -24, 6, 15, color)
  }
  const w = heavy ? 23 : 16
  box(c, -w, -16, w * 2, 33, dark)
  box(c, -w + 3, -14, w * 2 - 6, 26, heavy ? '#833f47' : fly ? '#803cb3' : '#33786a')
  box(c, -w + 1, -15, w * 2 - 2, 6, color)
  box(c, -10, -7, 24, 12, dark)
  for (const x of [-5, 7]) {
    box(c, x, -5, 6, m.wind ? 8 : 4, cream)
    box(c, x, 5, 4, 6, cream)
  }
  c.restore()
  box(c, -20, -34, 40, 4, dark)
  box(c, -20, -34, (40 * m.hp) / [46, 32, 86][m.kind], 4, color)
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
) {
  const c = canvas.getContext('2d')!,
    map = stages[s.map],
    time = motion ? now / 1000 : 0,
    tint = map.tint
  c.save()
  c.setTransform(1, 0, 0, 1, 0, 0)
  c.imageSmoothingEnabled = false
  backdrop(s, contrast)
  c.drawImage(sky, 0, 0)
  c.save()
  if (shake && motion) {
    const hurt = s.players.find((p) => p.id === view)?.hurt || 0
    c.translate(Math.round(Math.sin(now * 0.065) * hurt * 0.28), Math.round(Math.cos(now * 0.11) * hurt * 0.2))
  }
  if (motion)
    for (let k = 0; k < 34; k++)
      box(c, (k * 79 + time * 9) % 1280, 710 - ((k * 47 + time * 16) % 660), 3, 3, tint + 'aa')
  field(s).forEach((b, i) => terrain(c, b, i, s, tint))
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
    const col = a.gun < 0 ? mint : weapons[a.gun].color
    box(c, a.x - 27, a.y - 6, 54, 6, col)
    if (a.wait) {
      text(c, a.x, a.y - 10, Math.ceil(a.wait / 60) + 's', cream, 14)
      continue
    }
    const y = a.y - 35 + Math.sin(time * 3) * 4
    plate(c, a.x - 24, y - 21, 48, 40, col)
    if (a.gun < 0) {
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
    const near = s.players.find(
      (p) => (secondPrompt || p.id === view) && p.hp && Math.hypot(p.x - a.x, p.y - a.y) < 49,
    )
    const label =
      (near ? (secondPrompt && near.slot === 1 ? secondPrompt : prompt) + '  ·  ' : '') +
      (a.gun < 0 ? '+25 HP' : weapons[a.gun].name)
    const offset = near ? 50 : 0
    plate(c, a.x - 65, y - 49 - offset, 130, 22, '#2d3b56')
    text(c, a.x, y - 33 - offset, label, col, 14, 'center', 125)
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
  for (const m of s.monsters) monster(c, m, time)
  for (const p of s.players) {
    if (!p.hp && !p.dead) continue
    courier(c, p, time, motion)
    if (!p.hp) continue
    const col = colors[p.slot],
      x = clamp(p.x, 55, 1225),
      y = Math.max(92, p.y - 73)
    plate(c, x - 53, y - 15, 106, 23, p.id === view ? cream : col)
    text(c, x, y + 1, 'P' + (p.slot + 1) + (labels ? '  ' + p.name : ''), col, 14, 'center', 99)
    box(c, x - 45, y + 5, (90 * p.hp) / 100, 3, col)
    if (p.id === view) box(c, p.x - 9, p.y + 2, 18, 3, cream)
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
    if (v === 'hit' || v === 'heal' || v === 'item') {
      const y = e.y - 90 - (motion ? t * 40 : 0)
      const label = v === 'item' ? weapons[e.value].name : (v === 'heal' ? '+' : '−') + e.value
      text(c, e.x + 17, y + 2, label, dark, 21)
      text(c, e.x + 17, y, label, v === 'hit' ? '#ffb6ab' : mint, 20)
    } else if (motion && v !== 'warning' && v !== 'fire') {
      if (e.value) ring(c, e.x, e.y - 22, e.value, red, 4)
      for (let j = 0; j < 8; j++)
        box(c, e.x + Math.cos(j * 2.4) * t * 39, e.y + Math.sin(j * 2.4) * t * 40 - 16, 4, 5, j % 2 ? cream : gold)
    }
  }
  c.restore()
  const cell = Math.min(246, 1250 / s.players.length)
  s.players.forEach((p, i) => {
    const x = 640 - (s.players.length * cell) / 2 + i * cell,
      col = colors[p.slot]
    plate(c, x + 3, 9, cell - 6, 60, p.id === view ? cream : '#465677')
    text(c, x + 15, 32, 'P' + (p.slot + 1) + '   ' + p.name, col, 18, 'left', cell - 82)
    text(c, x + cell - 16, 32, '◆ ' + p.wins, gold, 17, 'right')
    box(c, x + 16, 45, cell - 81, 10, '#27304a')
    box(c, x + 16, 45, ((cell - 81) * p.hp) / 100, 10, col)
    text(c, x + cell - 16, 56, p.online ? (p.hp ? String(p.hp) : 'OUT') : 'AWAY', cream, 15, 'right', 46)
  })
  for (const p of s.players) {
    if (!p.hp || (!secondPrompt && p.id !== view)) continue
    c.save()
    if (secondPrompt) c.translate(p.slot ? 300 : -300, 0)
    const w = weapons[p.gun]
    plate(c, 394, 658, 492, 53, colors[p.slot])
    text(c, 413, 691, w.name, w.color, 19, 'left')
    text(
      c,
      640,
      691,
      p.reload
        ? 'Reloading…'
        : w.speed
          ? p.ammo + ' / ' + (p.reserve < 0 ? '∞' : p.reserve)
          : p.cd > 0
            ? 'Recovery'
            : 'Ready',
      cream,
      18,
    )
    text(c, 799, 681, 'DASH', mint, 14)
    box(c, 744, 689, 110, 5, '#465172')
    box(c, 744, 689, 110 * (1 - p.rest / 60), 5, mint)
    c.restore()
  }
  s.feed.forEach((line, i) => {
    plate(c, 1024, 81 + 29 * i, 242, 25, '#343d59')
    text(c, 1145, 99 + 29 * i, line, cream, 15)
  })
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
    text(c, 640, 319, s.phase === 'result' ? 'ROUND COMPLETE' : map.name.toUpperCase(), tint, 19)
    text(c, 640, 365, title, cream, 36)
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
