import type { Block } from './maps.ts'
import { stages } from './maps.ts'
import type { Match } from './model.ts'
import { lasts } from './combat.ts'
import { CHAIN } from './rigid.ts'
import { beam, gun, LASER, shotOf } from './laser.ts'
import { themes } from './palette.ts'
import { chain } from './vistas.ts'
type C = CanvasRenderingContext2D
const ink = '#0b1024',
  TAU = Math.PI * 2
// Things with many small parts are drawn once at double size and then only copied and turned.
const stamps = new Map<string, HTMLCanvasElement>()
const FINE = 2
function stamp(key: string, w: number, h: number, pad: number, draw: (c: C) => void) {
  let im = stamps.get(key)
  if (!im) {
    im = document.createElement('canvas')
    im.width = (w + pad * 2) * FINE
    im.height = (h + pad * 2) * FINE
    const c = im.getContext('2d')!
    c.scale(FINE, FINE)
    c.translate(pad, pad)
    draw(c)
    stamps.set(key, im)
  }
  return im
}
const dice = (seed: number) => () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return seed / 4294967296
}
function box(c: C, x: number, y: number, w: number, h: number, r: number, col: string) {
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  c.fillStyle = col
  c.fill()
}
const woods = [
  ['#8a5a34', '#6d4427', '#a8743f', '#c69155'],
  ['#7d5233', '#623d26', '#9a693c', '#b98450'],
  ['#93653a', '#74492a', '#b07d47', '#cf9c60'],
]
function wood(c: C, w: number, h: number, kind: number, worn: number) {
  const [plank, seam, beam, light] = woods[kind]
  box(c, -2.5, -2.5, w + 5, h + 5, 4, ink)
  box(c, 0, 0, w, h, 2, plank)
  const r = dice(kind * 91 + 7)
  // Planks with a little grain.
  c.fillStyle = seam
  for (let y = h / 4; y < h - 4; y += h / 4) c.fillRect(6, y - 1, w - 12, 2)
  c.globalAlpha = 0.45
  for (let i = 0; i < 11; i++) c.fillRect(8 + r() * (w - 26), 7 + r() * (h - 14), 5 + r() * 9, 1)
  c.globalAlpha = 1
  // Crossed beams.
  for (const [ax, ay, bx, by] of [
    [8, h - 8, w - 8, 8],
    [8, 8, w - 8, h - 8],
  ])
    for (const [wide, col] of [
      [10, seam],
      [7, beam],
    ] as const) {
      c.lineWidth = wide
      c.strokeStyle = col
      c.lineCap = 'butt'
      c.beginPath()
      c.moveTo(ax, ay)
      c.lineTo(bx, by)
      c.stroke()
    }
  // Frame.
  for (const [x, y, a, b] of [
    [0, 0, w, 8],
    [0, h - 8, w, 8],
    [0, 0, 8, h],
    [w - 8, 0, 8, h],
  ]) {
    box(c, x, y, a, b, 1.5, beam)
    c.lineWidth = 1
    c.strokeStyle = seam
    c.strokeRect(x + 0.5, y + 0.5, a - 1, b - 1)
  }
  c.fillStyle = light
  c.fillRect(1, 0, w - 2, 2.4)
  c.fillStyle = '#e3d3ab'
  for (const [x, y] of [
    [4, 4],
    [w - 4, 4],
    [4, h - 4],
    [w - 4, h - 4],
    [w / 2, h / 2],
  ]) {
    c.beginPath()
    c.arc(x, y, 1.6, 0, TAU)
    c.fill()
  }
  if (!worn) return
  // Three stages: a split, a deep split with a missing corner, almost gone.
  const cracks = dice(kind * 17 + 3)
  for (let i = 0; i < worn * 3; i++) {
    let x = w * (0.2 + cracks() * 0.6),
      y = cracks() > 0.5 ? 2 : h - 2
    const down = y < h / 2 ? 1 : -1
    c.beginPath()
    c.moveTo(x, y)
    for (let k = 0; k < 3 + worn; k++) {
      x += (cracks() - 0.5) * 16
      y += down * (4 + cracks() * 8)
      c.lineTo(x, y)
    }
    c.lineWidth = 1.4 + worn * 0.5
    c.strokeStyle = '#2b1810'
    c.stroke()
  }
  if (worn > 1) {
    c.fillStyle = '#2b1810'
    c.beginPath()
    c.moveTo(w - 2, 2)
    c.lineTo(w - 15, 2)
    c.lineTo(w - 9, 9)
    c.lineTo(w - 2, 13)
    c.fill()
  }
  if (worn > 2) {
    c.beginPath()
    c.moveTo(9, h * 0.52)
    c.lineTo(24, h * 0.45)
    c.lineTo(30, h * 0.62)
    c.lineTo(14, h * 0.7)
    c.fillStyle = '#2b1810'
    c.fill()
  }
}
export function crate(c: C, b: Block, i: number, s: Match) {
  const part = (s.wear[i] || 0) / lasts(b),
    worn = part <= 0.12 ? 0 : part < 0.45 ? 1 : part < 0.75 ? 2 : 3,
    kind = (i * 7) % 3
  const im = stamp('crate' + kind + worn + b.w + b.h, b.w, b.h, 3, (g) => wood(g, b.w, b.h, kind, worn))
  c.save()
  c.translate(b.x + b.w / 2, b.y + b.h / 2)
  if (b.a) c.rotate(b.a)
  c.drawImage(im, -b.w / 2 - 3, -b.h / 2 - 3, b.w + 6, b.h + 6)
  c.restore()
}
function crystal(c: C, w: number, h: number, seed: number) {
  const r = dice(seed * 131 + 5)
  box(c, -3, -3, w + 6, h + 6, 6, ink)
  c.save()
  c.beginPath()
  c.roundRect(0, 0, w, h, 4)
  c.clip()
  const g = c.createLinearGradient(0, 0, w * 0.4, h)
  g.addColorStop(0, '#5fa3ae')
  g.addColorStop(0.5, '#438593')
  g.addColorStop(1, '#2f6677')
  c.fillStyle = g
  c.fillRect(0, 0, w, h)
  // Flat inner planes, one a little lighter than the next.
  for (let i = 0; i < 5; i++) {
    const x = r() * w,
      y = r() * h,
      k = 24 + r() * 46
    c.beginPath()
    c.moveTo(x, y - k)
    c.lineTo(x + k * 0.6, y + k * 0.2)
    c.lineTo(x - k * 0.3, y + k * 0.8)
    c.closePath()
    c.fillStyle = i % 2 ? '#8cc4c91c' : '#1f506226'
    c.fill()
  }
  // Old fractures deep inside.
  c.lineWidth = 1
  c.strokeStyle = '#a9d8da3a'
  for (let i = 0; i < 6; i++) {
    let x = r() * w,
      y = r() * h
    c.beginPath()
    c.moveTo(x, y)
    for (let k = 0; k < 3; k++) c.lineTo((x += (r() - 0.5) * 38), (y += (r() - 0.3) * 30))
    c.stroke()
  }
  c.fillStyle = '#d6edef2e'
  c.fillRect(3, 8, 3, h - 16)
  c.restore()
  // A thick cap of snow with an uneven lower edge.
  const cap = Math.min(15, h * 0.34)
  c.beginPath()
  c.moveTo(-5, 2)
  c.quadraticCurveTo(-6, -5, 4, -5)
  c.lineTo(w - 4, -5)
  c.quadraticCurveTo(w + 6, -5, w + 5, 2)
  for (let x = w; x > 0; x -= 14) c.quadraticCurveTo(x - 3, cap * (0.55 + r() * 0.7), x - 14, cap * (0.25 + r() * 0.3))
  c.closePath()
  c.fillStyle = '#e8f0f7'
  c.fill()
  c.fillStyle = '#b9cbdd'
  c.fillRect(2, cap * 0.2, w - 4, 1.4)
}
export type Scar = { x: number; y: number; r: number; turn: number; kind: number }
export function frost(c: C, b: Block, i: number, s: Match, scars: Scar[] = []) {
  const im = stamp('frost' + i + b.w + 'x' + b.h, b.w, b.h, 8, (g) => crystal(g, b.w, b.h, i))
  const part = (s.wear[i] || 0) / lasts(b)
  // Almost gone: it shivers and sheds.
  const shake = part > 0.75 && s.t % 40 < 8 ? (s.t % 4 < 2 ? 1 : -1) : 0
  c.save()
  c.translate(b.x + shake, b.y)
  c.drawImage(im, -8, -8, b.w + 16, b.h + 16)
  if (part > 0) {
    c.beginPath()
    c.rect(0, 0, b.w, b.h)
    c.clip()
    c.lineCap = 'round'
    // Where it was really hit. Each weapon leaves its own mark: wide for shot, long for a sniper round, a star for steel.
    for (const [col, more] of [
      ['#1c4250', 1.6],
      ['#f1fbfc', 0],
    ] as const) {
      const q = dice(i * 53 + 9)
      c.beginPath()
      for (const v of scars) {
        const arms = v.kind === 3 || v.kind === 7 ? 2 : v.kind === 4 || v.kind === 6 ? 7 : 4
        for (let k = 0; k < arms; k++) {
          let a = v.turn + (arms === 2 ? k * Math.PI : (k / arms) * TAU) + (q() - 0.5) * 0.5,
            x = v.x,
            y = v.y
          c.moveTo(x, y)
          for (let n = 0; n < 3; n++) {
            a += (q() - 0.5) * 0.8
            x += Math.cos(a) * v.r * 0.4
            y += Math.sin(a) * v.r * 0.4
            c.lineTo(x, y)
          }
        }
      }
      // The block as a whole gives way in stages.
      const stage = part > 0.75 ? 3 : part > 0.45 ? 2 : part > 0.2 ? 1 : 0
      for (let k = 0; k < stage * 2; k++) {
        const x = b.w * (0.15 + ((k * 0.37) % 0.7)),
          y = b.h * (0.2 + ((k * 0.53) % 0.65))
        const v = dice(k * 71 + i)
        let a = v() * TAU,
          px = x,
          py = y
        c.moveTo(px, py)
        for (let n = 0; n < 4; n++) {
          a += (v() - 0.5) * 1.1
          px += Math.cos(a) * 13 * stage * 0.6
          py += Math.sin(a) * 13 * stage * 0.6
          c.lineTo(px, py)
        }
      }
      c.lineWidth = 1.5 + more
      c.strokeStyle = col
      c.stroke()
    }
  }
  c.restore()
}
function slate(c: C, w: number, h: number, seed: number) {
  const r = dice(seed)
  box(c, -3, -3, w + 6, h + 6, 5, ink)
  box(c, 0, 0, w, h, 3, '#3b4250')
  c.fillStyle = '#2a303c'
  for (let y = 15; y < h; y += 15) c.fillRect(0, y, w, 1.6)
  for (let y = 0, k = 0; y < h; y += 15, k++) for (let x = (k % 2) * 24 + 26; x < w; x += 48) c.fillRect(x, y, 1.6, 15)
  // Worn carving along the middle.
  c.strokeStyle = '#566073'
  c.lineWidth = 1.4
  for (let x = 34; x < w - 20; x += 58) {
    c.beginPath()
    c.arc(x, h * 0.56, 7, 0.4, 5.4)
    c.stroke()
  }
  c.fillStyle = '#262b36'
  for (let i = 0; i < 9; i++) c.fillRect(r() * w, r() * h, 3 + r() * 8, 2)
  // Dark crimson grass. Its top is the line to stand on.
  c.fillStyle = '#5a1f2d'
  c.fillRect(0, -1, w, 6)
  for (let x = 0; x < w; x += 5) {
    const t = 4 + r() * 8
    c.beginPath()
    c.moveTo(x, 4)
    c.lineTo(x + 2 + (r() - 0.5) * 5, -t * 0.7)
    c.lineTo(x + 5, 4)
    c.closePath()
    c.fillStyle = r() > 0.6 ? '#a63d50' : '#7a2a3b'
    c.fill()
    if (r() > 0.55) {
      c.beginPath()
      c.moveTo(x, 4)
      c.lineTo(x + 2, 8 + t)
      c.lineTo(x + 5, 4)
      c.fillStyle = '#5a1f2d'
      c.fill()
    }
  }
  c.fillStyle = '#c25365'
  c.fillRect(0, -1, w, 1.6)
}
function crown(c: C) {
  // A red tree, drawn around its foot at 0,0.
  c.lineCap = 'round'
  c.lineJoin = 'round'
  for (const [more, col] of [
    [4, ink],
    [0, '#332a30'],
  ] as const) {
    c.strokeStyle = col
    for (const [wide, ...p] of [
      [15, 0, 4, -4, -38, 6, -78],
      [10, 6, -78, 0, -104, 14, -132],
      [8, 4, -70, -26, -92, -46, -104],
      [7, 6, -84, 34, -100, 54, -120],
      [5, 10, -116, -12, -136, -22, -150],
    ]) {
      c.lineWidth = wide + more
      c.beginPath()
      c.moveTo(p[0], p[1])
      c.quadraticCurveTo(p[2], p[3], p[4], p[5])
      c.stroke()
    }
  }
  const r = dice(4)
  const puffs = [
    [-52, -112, 28],
    [-22, -148, 32],
    [18, -154, 34],
    [56, -128, 29],
    [2, -124, 28],
    [34, -104, 20],
    [-34, -96, 18],
  ]
  for (const [more, col] of [
    [3, ink],
    [0, '#5c1f2d'],
  ] as const)
    for (const [x, y, s] of puffs) {
      c.beginPath()
      c.arc(x, y, s + more, 0, TAU)
      c.fillStyle = col
      c.fill()
    }
  for (let i = 0; i < 190; i++) {
    const [x, y, s] = puffs[Math.floor(r() * puffs.length)],
      a = r() * TAU,
      d = Math.sqrt(r()) * s
    c.beginPath()
    c.ellipse(x + Math.cos(a) * d, y + Math.sin(a) * d, 4.6, 2.5, r() * 3, 0, TAU)
    c.fillStyle = ['#7f2a3a', '#9c3547', '#6a2333', '#b24a59'][Math.floor(r() * (Math.sin(a) < 0 ? 4 : 3))]
    c.fill()
  }
}
export function hanging(c: C, b: Block, i: number, s: Match) {
  const p = stages[s.map].blocks[i],
    x = b.x + b.w / 2,
    y = b.y + b.h / 2,
    cos = Math.cos(b.a || 0),
    sin = Math.sin(b.a || 0),
    home = p.x + p.w / 2
  // Three chains from fixed wheels in the ceiling to three rings on the slab.
  for (const k of [-0.4, 0, 0.4]) {
    const ax = x + k * b.w * cos + (b.h / 2) * sin,
      ay = y + k * b.w * sin - (b.h / 2) * cos
    chain(c, ax, ay - 3, home + k * b.w, y - CHAIN - 70, 13)
  }
  c.save()
  c.translate(x, y)
  c.rotate(b.a || 0)
  if (i === 1) {
    const tree = stamp('tree', 220, 230, 0, (g) => {
      g.translate(110, 205)
      crown(g)
    })
    c.drawImage(tree, b.w * 0.27 - 110, -b.h / 2 - 205, 220, 230)
  }
  const slab = stamp('slate' + i + b.w, b.w, b.h, 14, (g) => slate(g, b.w, b.h, i * 97 + 3))
  c.drawImage(slab, -b.w / 2 - 14, -b.h / 2 - 14, b.w + 28, b.h + 28)
  for (const k of [-0.4, 0, 0.4]) {
    c.beginPath()
    c.arc(k * b.w, -b.h / 2 - 3, 6, 0, TAU)
    c.lineWidth = 4
    c.strokeStyle = '#20242e'
    c.stroke()
    c.lineWidth = 1.4
    c.strokeStyle = '#7b859a'
    c.stroke()
  }
  c.restore()
}
// The five newest stages are built from squares of four.
function pixels(g: C, w: number, h: number, map: number, r: () => number, deep: string) {
  const q = (x: number, y: number, a: number, b: number, col: string) => {
    g.fillStyle = col
    g.fillRect(Math.round(x / 4) * 4, Math.round(y / 4) * 4, a, b)
  }
  const light = ['#4a3238', '#31405f', '#52468a', '#64503f', '#2c4f7d'][map - 10]
  if (map === 11 || map === 14) {
    // Plates with rivets.
    for (let y = 24; y < h; y += 48) q(0, y, w, 4, deep)
    for (let x = 48; x < w; x += 64) {
      q(x, 0, 4, h, deep)
      for (let y = 12; y < h; y += 48) {
        q(x - 8, y, 4, 4, light)
        q(x + 8, y, 4, 4, light)
      }
    }
    if (map === 14 && h > 200) for (let y = 40; y < h; y += 96) q(w / 2 - 20, y, 40, 4, '#3a78b0')
  } else if (map === 12) {
    // Cut crystal: lighter steps from one corner.
    for (let k = 0; k * 12 < w; k++) q(k * 12, 8 + ((k * 20) % Math.max(8, h - 8)), 8, 4, light)
    for (let k = 0; k < w / 24; k++) q(r() * w, r() * h, 4, 12, deep)
  } else {
    for (let y = 20, k = 0; y < h; y += 24, k++) {
      q(0, y, w, 4, deep)
      for (let x = (k % 2) * 28 + 24; x < w; x += 56) q(x, y - 20, 4, 20, deep)
    }
    for (let k = 0; k < (w * h) / 1900; k++) q(r() * w, r() * h, 4 + r() * 8, 4, r() > 0.5 ? light : deep)
    if (map === 10)
      // Molten veins, dim enough to stay behind the edge.
      for (let n = 0; n < w / 90; n++) {
        let x = r() * w,
          y = 12 + r() * h * 0.3
        for (let k = 0; k < 7 && y < h; k++) {
          q(x, y, 4, 8, k % 3 ? '#8a3a1e' : '#b8501f')
          x += r() > 0.5 ? 4 : -4
          y += 8
        }
      }
    if (map === 13) for (let x = 20; x < w; x += 84) q(x, h > 30 ? 12 : 8, 12, 4, '#8f6a3c')
  }
}
// The floor of the glacier, and the stone and steel of the other new stages.
export function ground(c: C, b: Block, i: number, s: Match) {
  const { w, h } = b,
    look = themes[s.map],
    map = s.map
  const im = stamp('ground' + map + i + w + h, w, h, 10, (g) => {
    const r = dice(i * 41 + map)
    box(g, -3, -3, w + 6, h + 6, 5, ink)
    box(g, 0, 0, w, h, 3, look.tone)
    g.save()
    g.beginPath()
    g.rect(0, 0, w, h)
    g.clip()
    if (map > 9) pixels(g, w, h, map, r, look.deep)
    else if (map === 8) {
      const v = g.createLinearGradient(0, 0, 0, h)
      v.addColorStop(0, '#4c8b98')
      v.addColorStop(1, '#234d60')
      g.fillStyle = v
      g.fillRect(0, 0, w, h)
      g.strokeStyle = '#a9d8da33'
      g.lineWidth = 1.2
      for (let k = 0; k < w / 40; k++) {
        let x = r() * w,
          y = 8 + r() * h
        g.beginPath()
        g.moveTo(x, y)
        for (let n = 0; n < 3; n++) g.lineTo((x += (r() - 0.5) * 60), (y += (r() - 0.4) * 26))
        g.stroke()
      }
    } else if (map === 9) {
      g.fillStyle = look.deep
      for (let x = 40; x < w; x += 80) g.fillRect(x, 0, 2, h)
      for (let y = 30; y < h; y += 34) g.fillRect(0, y, w, 2)
      g.fillStyle = '#323b50'
      for (let x = 8; x < w; x += 40) for (let y = 12; y < h; y += 34) g.fillRect(x, y, 3, 3)
    } else {
      g.fillStyle = look.deep
      for (let y = 20, k = 0; y < h; y += 22, k++) {
        g.fillRect(0, y, w, 1.8)
        for (let x = (k % 2) * 26 + 20; x < w; x += 52) g.fillRect(x, y - 20, 1.8, 20)
      }
      g.globalAlpha = 0.35
      for (let k = 0; k < w / 16; k++) g.fillRect(r() * w, r() * h, 4 + r() * 12, 2)
      g.globalAlpha = 1
    }
    const fade = g.createLinearGradient(0, 0, 0, Math.max(60, h))
    fade.addColorStop(0, '#00000000')
    fade.addColorStop(1, '#0000006e')
    g.fillStyle = fade
    g.fillRect(0, 0, w, h)
    g.restore()
    // Aqua lets shots through, here as everywhere. The two roofs of the Hourglass have their edge below.
    const roof = map === 13 && (i === 3 || i === 4)
    g.fillStyle = map > 9 && b.kind === 'ledge' ? '#7fd6e2' : look.edge
    g.fillRect(0, roof ? h - 4 : 0, w, map === 9 ? 3.4 : 4)
    if (map > 9) {
      g.globalAlpha = 0.3
      g.fillRect(0, roof ? h - 8 : 4, w, 4)
      g.globalAlpha = 1
    }
    if (map === 8) {
      // Snow in patches. Bare ice between them shines a little.
      g.fillStyle = '#e8f0f7'
      for (let x = -4; x < w; x += 34 + r() * 60) {
        const n = 40 + r() * 80
        g.beginPath()
        g.ellipse(x + n / 2, 2, n / 2, 6, 0, 0, TAU)
        g.fill()
      }
    } else if (map === 6 && h > 40) {
      // Sand piled against the stone and running over its edge.
      g.fillStyle = '#b39657'
      for (const [x, n] of [
        [w * 0.02, w * 0.3],
        [w * 0.62, w * 0.36],
      ]) {
        g.beginPath()
        g.moveTo(x - 6, 5)
        g.quadraticCurveTo(x + n * 0.45, -8, x + n, 5)
        g.closePath()
        g.fill()
      }
      for (let k = 0; k < 7; k++) {
        const x = r() * w
        g.beginPath()
        g.moveTo(x - 7, 3)
        g.lineTo(x, 12 + r() * 22)
        g.lineTo(x + 7, 3)
        g.fill()
      }
    }
  })
  c.save()
  c.translate(b.x + w / 2, b.y + h / 2)
  if (b.a) c.rotate(b.a)
  c.drawImage(im, -w / 2 - 10, -h / 2 - 10, w + 20, h + 20)
  c.restore()
}
// Reflections of whoever stands on bare ice: one soft dark shape, no copy of the figure.
export function shade(c: C, s: Match, blocks: Block[]) {
  for (const p of s.players) {
    if (!p.hp || p.ground < 0 || !blocks[p.ground]?.slick) continue
    c.beginPath()
    c.ellipse(p.x, p.y + 5, 17, 4, 0, 0, TAU)
    c.fillStyle = '#12304066'
    c.fill()
  }
}
// The cannon under the tilted block, its warning and its beam.
export function cannon(c: C, s: Match, blocks: Block[], t: number, calm: boolean) {
  if (s.map !== LASER) return
  const v = shotOf(s),
    b = blocks[6],
    hot = v.phase === 'charge' ? v.u : v.phase === 'warn' || v.phase === 'fire' ? 1 : v.phase === 'cool' ? 1 - v.u : 0
  c.save()
  // Struts to the block above.
  for (const d of [-1, 1]) {
    c.beginPath()
    c.moveTo(gun.x + d * 46, b.y + b.h / 2 + 12 + d * 2)
    c.lineTo(gun.x + d * 15, gun.y - 4)
    c.lineWidth = 13
    c.strokeStyle = ink
    c.stroke()
    c.lineWidth = 7
    c.strokeStyle = '#3a4258'
    c.stroke()
  }
  c.translate(gun.x, gun.y)
  c.rotate(v.angle)
  // Barrel, pointing down.
  const kick = v.phase === 'fire' && !calm ? Math.sin(s.t * 1.9) * 1.2 : 0
  c.translate(0, -kick)
  box(c, -25, -8, 50, 42, 6, ink)
  box(c, -22, -5, 44, 36, 4, '#2a3145')
  box(c, -19, 26, 38, 14, 3, ink)
  box(c, -16, 27, 32, 10, 2, '#9c7238')
  for (let k = 0; k < 3; k++) {
    box(c, -22, 1 + k * 8, 44, 4.4, 1, '#141a28')
    // Coils light up one after the other while it charges.
    const on = Math.max(0, Math.min(1, hot * 3 - k))
    c.globalAlpha = 0.2 + on * 0.8
    box(c, -20, 2 + k * 8, 40, 2.4, 1, on ? '#ffb347' : '#6b4a24')
    c.globalAlpha = 1
  }
  c.beginPath()
  c.arc(0, -2, 15, 0, TAU)
  c.fillStyle = ink
  c.fill()
  c.beginPath()
  c.arc(0, -2, 11.5, 0, TAU)
  c.fillStyle = '#b98a4a'
  c.fill()
  c.save()
  c.rotate(v.phase === 'charge' && !calm ? v.u * v.u * 16 : 0)
  c.fillStyle = '#5b4222'
  for (let k = 0; k < 6; k++) {
    c.rotate(TAU / 6)
    c.fillRect(-1.6, -9, 3.2, 6)
  }
  c.restore()
  c.beginPath()
  c.arc(0, -2, 4.5 + hot * 2, 0, TAU)
  c.fillStyle = hot > 0.05 ? '#ffe9a8' : '#4a3318'
  c.fill()
  c.restore()
  if (v.phase === 'idle') return
  const path = beam(v.angle, blocks),
    end = path.dist
  c.save()
  c.translate(path.x, path.y)
  c.rotate(path.angle)
  if (v.phase === 'charge') {
    // Light drawn in from around the muzzle.
    if (!calm)
      for (let k = 0; k < 9; k++) {
        const u = (v.u * 2.4 + k * 0.37) % 1,
          a = k * 2.4,
          d = 58 * (1 - u)
        c.globalAlpha = u
        c.fillStyle = '#ffc766'
        c.fillRect(Math.cos(a) * d + 8, Math.sin(a) * d, 3, 3)
      }
    c.globalAlpha = 0.25 + v.u * 0.3
    c.setLineDash([10, 9])
    c.lineDashOffset = calm ? 0 : -t * 60
    c.beginPath()
    c.moveTo(12, 0)
    c.lineTo(end, 0)
    c.lineWidth = 2
    c.strokeStyle = '#ffb347'
    c.stroke()
    c.setLineDash([])
  }
  if (v.phase === 'charge' || v.phase === 'warn') {
    const on = v.phase === 'warn'
    // The exact width that is about to burn.
    c.globalAlpha = on ? 0.3 : 0.08 + v.u * 0.08
    c.fillStyle = '#ff7a3c'
    c.fillRect(6, -gun.r, end, gun.r * 2)
    c.globalAlpha = on ? 0.95 : 0.4
    c.fillStyle = '#ff9a5a'
    c.fillRect(6, -gun.r - 1, end, 2)
    c.fillRect(6, gun.r - 1, end, 2)
    if (on) {
      c.fillStyle = '#fff1c4'
      c.fillRect(6, -1.5, end, 3)
    }
    if (v.from !== v.to) {
      // A moving beam also shows where it will end.
      const last = beam(v.to, blocks)
      c.rotate(v.to - v.from)
      c.globalAlpha = on ? 0.6 : 0.3
      c.setLineDash([14, 10])
      c.beginPath()
      c.moveTo(12, 0)
      c.lineTo(last.dist, 0)
      c.lineWidth = 2.4
      c.strokeStyle = '#ff9a5a'
      c.stroke()
      c.setLineDash([])
    }
  }
  if (v.phase === 'fire' && v.live) {
    const w = calm ? 1 : 0.94 + Math.sin(s.t * 1.7) * 0.06
    c.globalAlpha = 1
    c.fillStyle = '#c9581f'
    c.fillRect(0, -gun.r * w, end + 4, gun.r * 2 * w)
    c.fillStyle = '#f7a233'
    c.fillRect(0, -gun.r * 0.72 * w, end + 4, gun.r * 1.44 * w)
    c.fillStyle = '#fff3c8'
    c.fillRect(0, -gun.r * 0.36, end + 4, gun.r * 0.72)
    if (!calm) {
      c.globalAlpha = 0.55
      c.fillStyle = '#ffffff'
      for (let k = 0; k < 7; k++) c.fillRect((s.t * 31 + k * 97) % Math.max(1, end), -9 + ((k * 7) % 18), 34, 1.6)
    }
  }
  if (v.phase === 'fire' && !v.live) {
    c.globalAlpha = 0.95
    c.fillStyle = '#ff9a5a'
    c.fillRect(6, -gun.r - 1, end, 2)
    c.fillRect(6, gun.r - 1, end, 2)
  }
  c.restore()
  // Where it lands, and the heat it leaves behind.
  if (v.phase === 'fire' || v.phase === 'cool') {
    const x = path.x + path.dx,
      y = path.y + path.dy,
      left = v.phase === 'fire' ? 1 : 1 - v.u
    c.save()
    c.globalAlpha = left * 0.8
    c.beginPath()
    c.ellipse(x, y + 1, 34, 5, 0, 0, TAU)
    c.fillStyle = '#e5762a'
    c.fill()
    c.beginPath()
    c.ellipse(x, y + 1, 18, 3, 0, 0, TAU)
    c.fillStyle = '#ffe2a0'
    c.fill()
    if (v.phase === 'cool' && !calm)
      for (let k = 0; k < 5; k++) {
        const u = (v.u * 1.6 + k * 0.23) % 1
        c.globalAlpha = (1 - u) * 0.22 * left
        c.beginPath()
        c.arc(gun.x + (k - 2) * 12, gun.y + 34 - u * 60, 5 + u * 13, 0, TAU)
        c.fillStyle = '#c3cad8'
        c.fill()
      }
    c.restore()
  }
}
