import {fill} from '../i18n/canvas.ts'
import { stages, phaseOf, type Block } from './maps.ts'
import { type Match } from './model.ts'
import { age, titles } from './moments.ts'
import { balance, FROST } from './balance.ts'
import { iceBlock } from './magic.ts'
import { themes, view } from './palette.ts'
import { density } from './quality.ts'
import { machinery, vista, weather } from './vistas.ts'
import { crate, frost, ground, hanging, type Scar } from './props.ts'
import { gust } from './rigid.ts'
import { chutes, vents } from './moments.ts'
type C = CanvasRenderingContext2D
const ink = '#0b1024',
  brass = '#af653c',
  sun = '#ffe2a0',
  blue = '#64ede9'
const layer = () => {
  const v = document.createElement('canvas')
  v.width = 640
  v.height = 360
  return v
}
const sky = layer(),
  mid = layer(),
  front = layer(),
  art = new Map<string, HTMLImageElement>()
let drawn = -1,
  drawnAt = -1
let last = ''
function rect(c: C, x: number, y: number, w: number, h: number, col: string) {
  c.fillStyle = col
  c.fillRect(Math.round(x), Math.round(y), w, h)
}
function halo(c: C, x: number, y: number, r: number, col: string) {
  const g = c.createRadialGradient(x, y, 0, x, y, r)
  // Backdrop lights stay dim: the brightest thing on screen is never behind the fight.
  g.addColorStop(0, col.slice(0, 7) + Math.round((parseInt(col.slice(7) || 'ff', 16) || 0) * 0.45).toString(16).padStart(2, '0'))
  g.addColorStop(1, col.slice(0, 7) + '00')
  c.fillStyle = g
  c.fillRect(x - r, y - r, r * 2, r * 2)
}
function polygon(c: C, col: string, ...p: number[]) {
  c.fillStyle = col
  c.beginPath()
  c.moveTo(p[0], p[1])
  for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1])
  c.closePath()
  c.fill()
}
function ring(c: C, x: number, y: number, r: number, w: number, col: string) {
  c.strokeStyle = col
  c.lineWidth = w
  c.beginPath()
  c.arc(x, y, r, 0, 6.284)
  c.stroke()
}
function gear(c: C, x: number, y: number, r: number, t: number) {
  c.save()
  c.translate(x, y)
  c.rotate(t)
  ring(c, 0, 0, r, 9, '#44243a')
  ring(c, 0, 0, r - 5, 2, brass)
  for (let j = 0; j < 24; j++) {
    c.rotate(Math.PI / 12)
    rect(c, -4, r, 8, 9, '#4a2735')
    rect(c, -3, r + 7, 6, 2, brass)
    if (!(j % 3)) {
      rect(c, -3, 0, 6, r, '#4b2437')
      rect(c, -2, 0, 1, r, '#a1593a')
    }
  }
  ring(c, 0, 0, 11, 7, brass)
  ring(c, 0, 0, 6, 2, sun)
  c.restore()
}
function lantern(c: C, x: number, y: number, col: string) {
  rect(c, x, 0, 1, y, ink)
  halo(c, x, y, 28, col + '79')
  rect(c, x - 4, y - 6, 9, 15, ink)
  rect(c, x - 3, y - 4, 7, 9, col)
  rect(c, x - 1, y - 4, 3, 7, sun)
  rect(c, x - 6, y - 6, 13, 2, brass)
  rect(c, x - 5, y + 6, 11, 1, brass)
}
function landmark(c: C, a: number, t: number) {
  const b = (x: number, y: number, w: number, h: number, col: string) => rect(c, x, y, w, h, col)
  if (a === 0) {
    c.save()
    c.translate(320, 43)
    c.rotate(Math.sin(t * 0.8) * 0.045)
    b(-4, -60, 8, 123, ink)
    ring(c, 0, 50, 13, 6, '#896549')
    halo(c, 0, 104, 100, '#21ecbe88')
    for (let j = 0; j < 68; j++) {
      const w = Math.round(36 - Math.pow(Math.max(0, 14 - j), 1.34) + Math.pow(j / 68, 4) * 15)
      b(-w, 59 + j, w * 2, 1, '#092732')
      b(-w + 3, 59 + j, w * 2 - 6, 1, j % 42 < 4 ? '#e0ae63' : '#735638')
      b(-w + 9, 59 + j, w * 0.28, 1, '#bc9156')
      b(8, 59 + j, w - 15, 1, '#26444a')
    }
    for (let d of [-1, 1])
      for (let j = 0; j < 5; j++) {
        b((27 + j * 3) * d, 68 + j * 6, 5, 6, '#265b51')
        b((29 + j * 3) * d, 72 + j * 6, 3, 3, '#52b194')
        b((4 + j * 7) * d, 112 + (j % 2) * 3, 3, 6, '#e5b666')
      }
    b(-53, 124, 106, 5, '#c29a58')
    b(-50, 130, 100, 3, ink)
    ring(c, 0, 95, 14, 2, sun)
    ring(c, 0, 95, 8, 2, blue)
    for (let j = 0; j < 5; j++) b(-45 + j * 18, 125, 6, 3, blue)
    b(-6, 132, 12, 10, brass)
    b(-4, 135, 6, 5, sun)
    c.restore()
    for (let j = 0; j < 19; j++)
      b(261 + Math.sin(j + t * 2) * 7 + j * 2, 195 + j * 3, 104 - j * 4, 1, j % 3 ? '#67f8da66' : '#ffbb6066')
  } else if (a === 1) {
    for (const sign of [-1, 1]) {
      gear(c, 320 + sign * 202, 155, 61, sign * t * 0.19)
      gear(c, 320 + sign * 128, 95, 24, -sign * t * 0.46)
      const h = Math.round(29 * Math.sin(t * 2 + sign))
      b(320 + sign * 82, 0, 12, 140 + h, '#6b3531')
      b(322 + sign * 82, 0, 3, 140 + h, '#ef9755')
      b(311 + sign * 82, 130 + h, 30, 20, '#4f2434')
      b(311 + sign * 82, 143 + h, 30, 4, '#ef9755')
      for (let j = 0; j < 5; j++) b(312 + sign * 82 + j * 6, 131 + h, 2, 8, '#b65e41')
    }
    halo(c, 320, 162, 125, '#ff6c1acc')
    ring(c, 320, 161, 48, 10, '#52243a')
    ring(c, 320, 161, 40, 4, '#ffa450')
    for (let i = 0; i < 15; i++) {
      const h = Math.sqrt(36 ** 2 - ((i - 7) * 5) ** 2)
      b(283 + i * 5, 161 - h, 4, 2 * h, i % 2 ? '#fb682c' : '#8c3926')
      b(283 + i * 5, 161 - h + 8, 3, Math.max(0, 2 * h - 17 + 6 * Math.sin(t * 4 + i)), sun)
    }
  } else if (a === 2) {
    for (let j = 0; j < 5; j++) {
      const x = j * 158 + 28
      c.beginPath()
      c.arc(x, 220, 65, Math.PI, 6.284)
      c.strokeStyle = '#143954'
      c.lineWidth = 18
      c.stroke()
      b(x + 62, 200, 34, 102, '#103550')
      b(x + 62, 200, 6, 102, '#27526d')
      b(x + 53, 203, 52, 5, '#35718a')
      for (let i = 0; i < 17; i++) {
        const a = Math.PI + (i * Math.PI) / 16
        c.save()
        c.translate(x + Math.cos(a) * 65, 220 + Math.sin(a) * 65)
        c.rotate(a)
        b(-8, -6, 16, 11, i % 3 ? '#234a65' : '#315677')
        b(6, -6, 2, 11, '#62a5b8')
        b(-7, -5, 2, 9, '#102445')
        c.restore()
      }
      for (let j = 0; j < 9; j++) {
        b(x + 62, 211 + j * 10, 34, 1, '#0d2038')
        b(x + 68 + (j % 2) * 14, 212 + j * 10, 2, 9, '#0d2038')
      }
      for (let j = 0; j < 6; j++) b(x + 61 + 5 * j, 205, 3, (j * 17) % 42, '#385c60')
    }
    for (let j = 0; j < 38; j++) {
      const x = 280 + j * 2
      b(x, 137 + Math.abs(j - 18) * 0.35, 2, 140, j % 3 ? '#2aabc489' : '#88eafb7a')
      b(x, 147 + ((j * 31 + t * 60) % 102), 2, 16, '#99f6ff89')
    }
    for (let j = 0; j < 7; j++) halo(c, 270 + 15 * j, 276, 40, '#a7faff54')
    for (const x of [95, 465]) {
      const y = 269 + Math.sin(t + x) * 2
      polygon(c, ink, x, y, x + 55, y, x + 47, y + 9, x + 11, y + 9)
      b(x + 22, y - 38, 2, 40, ink)
      polygon(c, '#e8b273', x + 25, y - 38, x + 48, y - 7, x + 25, y - 10)
      b(x + 3, y, 50, 2, '#ae6a4b')
      b(x + 23, y - 40, 13, 4, '#ed8058')
      polygon(c, '#9ad6da', x + 19, y - 29, x + 19, y - 9, x + 2, y - 6)
      for (let j = 0; j < 4; j++) {
        b(x + 14 + j * 9, y + 4, 3, 2, sun)
        b(x - 6 + j * 6, y + 13 + j * 3, 60 - 5 * j, 1, '#8ce5ff6b')
      }
      halo(c, x + 14, y, 14, '#ffa8448a')
    }
  } else if (a === 3) {
    c.save()
    c.translate(320, 163)
    halo(c, 0, 0, 125, '#8a77ff99')
    for (let j = 0; j < 3; j++) {
      c.save()
      c.rotate(t * 0.15 + j * 1.04)
      c.scale(1, 0.42)
      ring(c, 0, 0, 109, 2, '#e1a96f')
      ring(c, 0, 0, 102, 1, '#efc68f')
      c.restore()
    }
    for (let j = 0; j < 12; j++) {
      const a = j * 0.524 + t * 0.15
      b(116 * Math.cos(a) - 2, 116 * Math.sin(a) - 2, 4, 4, sun)
    }
    ring(c, 0, 0, 116, 1, '#e4a56d')
    ring(c, 0, 0, 25, 5, '#deb57a')
    halo(c, 0, 0, 40, '#99dfff')
    polygon(c, '#84caff', 0, -32, 15, 0, 0, 32, -15, 0)
    polygon(c, '#ffffff', 0, -32, 0, 15, -15, 0)
    c.restore()
  } else if (a === 4) {
    for (const d of [-1, 1]) {
      const x = 320 + d * (157 + Math.sin(t) * 6),
        y = 182 + Math.sin(t + d) * 5
      polygon(
        c,
        '#211639',
        x - 79,
        y,
        x + 71,
        y - 6,
        x + 37,
        y + 54,
        x + 12,
        y + 39,
        x,
        y + 83,
        x - 19,
        y + 25,
        x - 39,
        y + 42,
      )
      for (let j = 0; j < 12; j++) {
        const xx = x - 63 + j * 10
        const h = Math.round(15 + Math.sin(j * 2 + 1.2) * 8 + 12 * Math.sin(j * 0.24))
        polygon(c, j % 2 ? '#472657' : '#31184c', xx, y, xx + 18, y, xx + 2, y + h)
        b(xx + 2, y + 4, 2, h * 0.48, d < 0 ? '#3767a1' : '#ae5286')
      }
      for (let j = 0; j < 9; j++) {
        const h = 12 + ((j * 41) % 60)
        b(x - 60 + j * 14, y - h, 10, h, '#2c204a')
        const xx = x - 60 + j * 14
        polygon(c, '#412958', xx - 3, y - h, xx + 5, y - h - 13, xx + 13, y - h)
        b(xx + 4, y - h - 18, 2, 9, d < 0 ? '#81deff' : '#ff7aba')
        b(xx, y - h, 10, 2, '#77527d')
        for (let k = 0; k < h / 11 - 1; k++) b(xx + 3, y - h + 5 + 11 * k, 3, 5, d < 0 ? '#90e8ff' : '#fc9acd')
        b(xx, y - h + 4, 2, h - 4, '#524467')
        b(x - 70 + j * 15, y, 15, 5 + (j % 3) * 2, '#63507c')
        b(x - 59 + j * 15, y + 6, 2, (j * 19) % 43, d > 0 ? '#ff76ae' : '#48d8ff')
      }
      for (let j = 0; j < 13; j++) b(x + 80 * d + 13 * Math.sin(j + t), y + Math.sin(j) * 60, 4, 6, '#ffbafa')
    }
    for (let j = 0; j < 50; j++) {
      const x = 320 + Math.sin(j / 5) * 16 + Math.cos(j * 2) * 6
      const prev = 320 + Math.sin((j - 1) / 5) * 16 + Math.cos((j - 1) * 2) * 6
      b(Math.min(prev, x), 6 * j, Math.abs(x - prev) + 2, 2, '#d13b8a')
      b(x, 6 * j, 2, 6, '#fc91cc')
      if (j % 3 === 0) halo(c, x, j * 6, 32, '#ff169945')
    }
  } else {
    c.save()
    c.translate(320, 22)
    c.rotate(Math.sin(t * 0.9) * 0.09)
    b(-2, -30, 4, 141, brass)
    for (const d of [-1, 1])
      for (let j = 0; j < 12; j++) {
        const y = 109 - j * j * 0.31
        b(j * 6 * d - 4, y, 9, 4, '#b8834f')
        if (j % 3 === 2) {
          b(j * 6 * d - 2, y - 16, 4, 16, '#f0b06f')
          halo(c, j * 6 * d, y - 19, 28, '#ff95289b')
          b(j * 6 * d - 1, y - 22, 3, 6, sun)
        }
      }
    polygon(c, sun, 0, 107, 8, 118, 0, 137, -8, 118)
    c.restore()
  }
}
function cache(s: Match, contrast: boolean) {
  const a = s.map,
    file = themes[a].file
  if (!file) {
    // Painted here, once, at full size.
    if (last === 'own' + a) return
    last = 'own' + a
    drawn = -1
    sky.width = 1280
    sky.height = 720
    vista(sky.getContext('2d')!, a)
    return
  }
  let im = art.get(file)
  if (!im) {
    im = new Image()
    im.src = '/' + file + '.png'
    art.set(file, im)
  }
  const key = a + ':' + im.naturalWidth + ':' + contrast
  if (key === last) return
  last = key
  sky.width = 640
  sky.height = 360
  let c = sky.getContext('2d')!
  drawn = -1
  c.save()
  rect(c, 0, 0, 640, 360, ink)
  if (im.naturalWidth) {
    const h = im.naturalHeight / (file === 'realms' ? 2 : 1)
    if (a >= 4) {
      c.translate(640, 0)
      c.scale(-1, 1)
    }
    c.drawImage(im, 0, a === 2 ? h : 0, im.naturalWidth, h, 0, 0, 640, 360)
  }
  c.restore()
  const tint = stages[a].tint
  const g = c.createLinearGradient(0, 0, 0, 360)
  g.addColorStop(0, '#02051dda')
  g.addColorStop(0.43, themes[a].mid)
  g.addColorStop(1, '#070b20cd')
  c.fillStyle = g
  c.fillRect(0, 0, 640, 360)
  c = front.getContext('2d')!
  c.clearRect(0, 0, 640, 360)
  for (const d of [-1, 1]) {
    c.save()
    if (d === 1) {
      c.translate(640, 0)
      c.scale(-1, 1)
    }
    if (a === 5) {
      c.save()
      // The old carnival wheels are bright by nature. Held back, they stay behind the fighters.
      c.globalAlpha = 0.34
      c.translate(181, 0)
      for (let i = 0; i < 32; i++) {
        c.rotate(Math.PI / 16)
        if (i % 7 === 0) continue
        polygon(c, ['#c64a78', '#583387', '#e79c54', '#318aab'][i % 4], 4, 42, 23, 133, -1, 133)
        polygon(c, '#ffc179', 2, 50, 6, 64, 2, 93, -2, 64)
      }
      ring(c, 0, 0, 139, 6, '#76404b')
      ring(c, 0, 0, 127, 2, sun)
      c.restore()
    }
    for (let j = 0; j < 9; j++) {
      const h = 30 + ((j * 41) % 70)
      rect(c, j * 11, 0, 2, h, '#0d1a33')
      if (a === 0)
        for (let n = 0; n < 9; n++) {
          rect(c, j * 11 + (n % 2) * 4 - 3, h - n * 7, 5, 6, n % 3 ? '#136463' : '#298579')
          rect(c, j * 11 + (n % 2) * 4 - 3, h - n * 7, 4, 1, tint)
        }
    }
    for (const x of [6, 21]) {
      rect(c, x, 0, 8, 340, ink)
      rect(c, x + 1, 0, 2, 340, '#385070')
      for (let y = 12; y < 338; y += 39) rect(c, x, y, 7, 2, '#56708e')
    }
    for (const y of [54, 214, 298]) {
      rect(c, 0, y, 34, 7, ink)
      rect(c, 0, y, 34, 1, tint)
    }
    for (let x = 0; x < 4; x++) rect(c, 24 + x * 6, 0, 7, 42 - x * 7, ink)
    lantern(c, 52, 104, tint)
    lantern(c, 120, 54, sun)
    c.restore()
  }
}
export const painted = (map: number) => !themes[map].file || !!art.get(themes[map].file)?.naturalWidth
export type View = { x: number; y: number; z: number }
// Far things move less than near things. Each layer covers the screen for every camera the arena allows.
function place(c: C, im: HTMLCanvasElement, v: View, near: number) {
  const z = 1 + (v.z - 1) * near,
    x = 640 + (640 - v.x) * near * v.z,
    y = 360 + (360 - v.y) * near * v.z
  c.drawImage(im, x - 640 * z, y - 360 * z, 1280 * z, 720 * z)
}
export function scenery(c: C, s: Match, t: number, contrast: boolean, v: View = { x: 640, y: 360, z: 1 }, energy = 0) {
  cache(s, contrast)
  const own = !themes[s.map].file
  if (own) {
    const wind = s.map === 7 ? gust(s, s.t) : 0
    c.save()
    c.imageSmoothingEnabled = true
    place(c, sky, v, 0.2)
    machinery(c, s.map, t, wind, density())
    if (contrast) {
      c.fillStyle = '#050a1f8c'
      c.fillRect(0, 0, 1280, 720)
    }
    weather(c, s.map, t, Math.min(1, density()), wind)
    c.restore()
    return
  }
  // The landmark is repainted at half rate on its own small canvas. Drawn soft, it stays behind the fight.
  if (drawn !== s.map || Math.abs(t - drawnAt) > 0.03) {
    drawn = s.map
    drawnAt = t
    const m = mid.getContext('2d')!
    m.clearRect(0, 0, 640, 360)
    landmark(m, s.map, t)
    if (energy > 0.03 && view.flashes) {
      const { spot: [x, y, r], glow } = themes[s.map]
      m.globalCompositeOperation = 'lighter'
      m.globalAlpha = energy * 0.35
      halo(m, x, y, r, glow + 'b0')
      m.globalAlpha = 1
      m.globalCompositeOperation = 'source-over'
    }
  }
  c.save()
  c.imageSmoothingEnabled = true
  place(c, sky, v, 0.15)
  place(c, mid, v, 0.4)
  c.fillStyle = contrast ? '#050a1fd0' : themes[s.map].veil
  c.fillRect(0, 0, 1280, 720)
  place(c, front, v, 0.75)
  if (t) {
    const tint = stages[s.map].tint
    for (let i = 0; i < 24 * Math.min(1.5, density()); i++) {
      const x = (i * 146 + Math.sin(i + t) * 12 + 20) % 1280,
        y = 648 - ((i * 58 + t * 16) % 616)
      rect(c, x, y, 2 + (i % 2), 2 + (i % 2), i % 2 ? tint + '40' : sun + '44')
    }
  }
  c.restore()
}
// Classic platforms translate but only change paint when a bridge warns.
// Retain just the active map so visits to other arenas don't grow the cache.
const platforms = new Map<string, HTMLCanvasElement>()
let platformMap = -1
export function terrain(c: C, b: Block, i: number, s: Match, scars?: Map<number, Scar[]>, t = 0) {
  if (!b.w) return
  if (b.kind === 'crate') return crate(c, b, i, s)
  if (b.kind === 'frost') return frost(c, b, i, s, scars?.get(i))
  if (b.kind === 'swing') return hanging(c, b, i, s)
  if (b.kind === 'ice') return iceBlock(c, b, s.zones.find((z) => z.kind === FROST && z.slot === i - stages[s.map].blocks.length), s, t)
  if (s.map > 5) return ground(c, b, i, s)
  if (platformMap !== s.map) {
    platforms.clear()
    platformMap = s.map
  }
  const warn = b.kind === 'bridge' && s.rules.hazards && phaseOf(s.t, i) >= 422
  const key = [b.kind, b.w, b.h, Number(warn)].join(':')
  let im = platforms.get(key)
  if (!im) {
    im = document.createElement('canvas')
    im.width = Math.ceil(b.w + 8) * 2
    im.height = Math.ceil(b.h + 8) * 2
    const g = im.getContext('2d')!
    g.scale(2, 2)
    g.translate(4, 4)
    paintPlatform(g, b, s, warn)
    platforms.set(key, im)
  }
  c.drawImage(im, b.x - 4, b.y - 4, im.width / 2, im.height / 2)
}
function paintPlatform(c: C, b: Block, s: Match, warn: boolean) {
  const { w, h, kind } = b,
    theme = stages[s.map].tint
  c.save()
  const slab = (x: number, y: number, w: number, h: number, r: number | number[], col: string) => {
    c.beginPath()
    c.roundRect(x, y, w, h, r)
    c.fillStyle = col
    c.fill()
  }
  {
    const { tone, deep } = themes[s.map],
      stone = kind === 'wall',
      edge = warn ? '#ff5675' : kind === 'lift' ? sun : stone ? themes[s.map].edge : '#7fd6e2'
    if (stone) {
      slab(-3, -3, w + 6, h + 6, 5, ink)
      slab(0, 0, w, h, 3, tone)
      c.beginPath()
      c.rect(0, 0, w, h)
      c.clip()
      c.fillStyle = deep
      for (let y = 16, k = 0; y < h; y += 26, k++) {
        c.fillRect(0, y, w, 2)
        for (let x = k % 2 ? 26 : 58; x < w; x += 64) c.fillRect(x, y - 24, 2, 24)
      }
      const g = c.createLinearGradient(0, 0, 0, Math.min(h, 140))
      g.addColorStop(0, theme + '26')
      g.addColorStop(1, theme + '00')
      c.fillStyle = g
      c.fillRect(0, 0, w, Math.min(h, 140))
      c.fillStyle = edge
      c.fillRect(0, 0, w, 4)
    } else {
      slab(-3, -3, w + 6, h + 6, [6, 6, 10, 10], ink)
      slab(0, 0, w, h, [4, 4, 8, 8], tone)
      slab(6, h - 5, w - 12, 3, 2, deep)
      slab(0, 0, w, 5, [4, 4, 1, 1], edge)
      if (kind === 'lift') {
        slab(0, h - 4, w, 4, [1, 1, 6, 6], '#c98a4d')
        for (let x = 14; x < w - 14; x += 24) slab(x, 8, 12, 3, 1.5, '#c98a4d')
      } else for (let x = 16; x < w - 20; x += 44) slab(x, 9, 18, 2.4, 1.2, edge + '3d')
    }
  }
  c.restore()
}
export function momentArt(c: C, s: Match) {
  if (!s.moment) return
  const n = age(s),
    side = s.moment.side
  if (s.map > 5) {
    c.save()
    c.textAlign = 'center'
    c.font = '700 15px "Outfit Variable",sans-serif'
    if (n < 0 || (s.map === 7 && n < 190)) {
      c.fillStyle = sun
      fill(c, titles[s.map].toUpperCase(), 640, 75)
    }
    const f = Math.min(1, 1 + n / balance.eventWarning)
    if (s.map === 6 && n < 0)
      // The same three places the crates will fall on.
      for (let k = 0; k < 3; k++) {
        const x = chutes[(s.round + k * 2 + side) % chutes.length]
        rect(c, x - 27, 118, 54, 5, ink)
        rect(c, x - 27, 118, 54 * f, 3, '#ffb347')
        polygon(c, '#ffb347', x - 9, 132, x + 9, 132, x, 146)
      }
    if (s.map === 7 && n < 190) {
      // Arrows show which way it will blow, before it does.
      const d = side ? 1 : -1
      for (let k = 0; k < 3; k++) {
        const x = 640 + d * (k * 26 - 26)
        c.globalAlpha = n < 0 ? 0.35 + 0.65 * Number(Math.floor((n + 100) / 9) % 3 === k) : 0.9
        polygon(c, '#ffb347', x - d * 8, 90, x + d * 8, 99, x - d * 8, 108)
      }
      c.globalAlpha = 1
      if (n >= 0)
        for (let k = 0; k < 9; k++) {
          const x = (((k * 211 + n * 17 * d) % 1400) + 1400) % 1400 - 60
          rect(c, x, 180 + k * 52, 90, 2, '#c9d2e033')
        }
    }
    if (s.map === 9 && n < 220)
      for (const x of vents) {
        rect(c, x - 34, 644, 68, 6, ink)
        rect(c, x - 34, 644, 68 * f, 4, '#ffb347')
        if (n >= 0)
          for (let k = 0; k < 9; k++) {
            const u = (n * 0.02 + k / 9) % 1
            c.globalAlpha = (1 - u) * 0.28
            c.beginPath()
            c.arc(x + Math.sin(k * 4 + n * 0.1) * 9, 640 - u * 330, 9 + u * 15, 0, 7)
            c.fillStyle = '#c3cad8'
            c.fill()
          }
        c.globalAlpha = 1
      }
    c.restore()
    return
  }
  if (n < 0 || (s.map === 1 && n > 100 && n < 180)) {
    const f = n < 0 ? 1 + n / balance.eventWarning : (n - 100) / 80
    const areas = [
      [
        [126, 525, 120],
        [1034, 525, 120],
      ],
      [[(n < 0 ? side : 1 - side) ? 790 : 456, 548, 34]],
      [[355, 626, 570]],
      [[572, 296, 136]],
      [[side ? 1202 : 78, 422, 38]],
      [[side ? 987 : 243, 584, 50]],
    ][s.map]
    c.save()
    c.font = 'bold 15px sans-serif'
    c.textAlign = 'center'
    c.fillStyle = sun
    fill(c,titles[s.map].toUpperCase(), 640, 75)
    for (const [x, y, w] of areas) {
      const left = s.map === 4 ? x - 19 : x
      rect(c, left, y, w, 6, '#170e29')
      rect(c, left, y, w * f, 4, sun)
      rect(c, left, y, w, 55, '#ffcb5c2b')
      if (s.map >= 4) {
        const h = y - 400 * (1 - f)
        rect(c, left, h, w, 30, ink)
        rect(c, left + 3, h + 3, w - 6, 24, '#a36546')
        rect(c, left, h + 6, w, 4, sun)
        rect(c, left, h + 19, w, 3, sun)
      }
    }
    c.restore()
  } else if (s.map === 5) {
    const x = side ? 987 : 243
    for (let j = 0; j < Math.floor(n / 38); j++) rect(c, x + 20 + 4 * (j % 3), 585 + j * 6, 6, 7, ink)
  }
}
