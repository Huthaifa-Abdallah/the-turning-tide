// The four stages that draw their own world. Each far view is painted once at full size and then only copied, so a
// detailed backdrop costs one drawImage a frame. What moves (dust, leaves, snow, gears, sparks) is drawn on top, small.
import { backdrop, stir } from './backdrops.ts'
type C = CanvasRenderingContext2D
const TAU = Math.PI * 2
const dice = (seed: number) => () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return seed / 4294967296
}
function sheet(c: C, ...stops: [number, string][]) {
  const g = c.createLinearGradient(0, 0, 0, 720)
  for (const [at, col] of stops) g.addColorStop(at, col)
  c.fillStyle = g
  c.fillRect(0, 0, 1280, 720)
}
function poly(c: C, col: string, ...p: number[]) {
  c.fillStyle = col
  c.beginPath()
  c.moveTo(p[0], p[1])
  for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1])
  c.closePath()
  c.fill()
}
function haze(c: C, y: number, h: number, col: string, most: number) {
  const hex = (v: number) => Math.round(v * 255).toString(16).padStart(2, '0')
  const g = c.createLinearGradient(0, y, 0, y + h)
  g.addColorStop(0, col + '00')
  g.addColorStop(0.5, col + hex(most))
  g.addColorStop(1, col + '00')
  c.fillStyle = g
  c.fillRect(0, y, 1280, h)
}
// A rolling line of hills or dunes.
function ridge(c: C, col: string, y: number, tall: number, seed: number, step = 40, sharp = false) {
  const r = dice(seed)
  c.fillStyle = col
  c.beginPath()
  c.moveTo(0, 720)
  let last = y - r() * tall
  c.lineTo(0, last)
  for (let x = step; x <= 1280 + step; x += step) {
    const next = y - r() * tall
    if (sharp) c.lineTo(x, next)
    else c.quadraticCurveTo(x - step, last, x - step / 2, (last + next) / 2)
    last = next
  }
  c.lineTo(1280, 720)
  c.closePath()
  c.fill()
}
function tower(c: C, x: number, y: number, w: number, h: number, col: string, dark: string, seed: number) {
  const r = dice(seed)
  c.fillStyle = col
  c.fillRect(x, y - h, w, h + 8)
  // A broken crown: some teeth are gone.
  const n = Math.max(3, Math.round(w / 15)),
    k = w / n
  for (let i = 0; i < n; i++) if (r() > 0.28) c.fillRect(x + i * k, y - h - 11, k * 0.62, 12)
  c.fillStyle = dark
  c.fillRect(x + w * 0.74, y - h, w * 0.26, h + 8)
  for (let i = 0; i < h / 62; i++) if (r() > 0.35) {
    const wx = x + w * (0.22 + r() * 0.3),
      wy = y - h + 26 + i * 58
    c.beginPath()
    c.roundRect(wx, wy, 7, 19, [4, 4, 0, 0])
    c.fill()
  }
}
function bastion(c: C) {
  sheet(c, [0, '#14140f'], [0.35, '#28261a'], [0.68, '#494229'], [0.82, '#3b3521'], [1, '#17150d'])
  // A pale sun behind the dust, never brighter than a fighter.
  const g = c.createRadialGradient(890, 270, 20, 890, 270, 300)
  g.addColorStop(0, '#8d7c4b66')
  g.addColorStop(1, '#8d7c4b00')
  c.fillStyle = g
  c.fillRect(560, 0, 720, 640)
  c.beginPath()
  c.arc(890, 270, 38, 0, TAU)
  c.fillStyle = '#7f7148'
  c.fill()
  ridge(c, '#393420', 505, 60, 11, 150)
  // The far fortress.
  for (const [x, w, h, s] of [
    [120, 58, 190, 3],
    [300, 42, 250, 4],
    [560, 66, 214, 5],
    [735, 40, 160, 6],
    [980, 62, 236, 7],
    [1130, 46, 176, 8],
  ])
    tower(c, x, 560, w, h, '#302c1c', '#292517', s)
  c.fillStyle = '#302c1c'
  for (const [x, w, y] of [
    [178, 122, 470],
    [342, 218, 452],
    [626, 109, 478],
    [775, 205, 446],
    [1042, 88, 470],
  ]) {
    c.fillRect(x, y, w, 100)
    for (let i = 0; i < w / 20; i++) if ((i * 7 + x) % 5) c.fillRect(x + i * 20, y - 9, 12, 10)
  }
  haze(c, 420, 190, '#7a6c43', 0.34)
  ridge(c, '#2b2718', 596, 46, 23, 190)
  // Near walls and one broken arch at each side, darker still.
  for (const d of [0, 1]) {
    c.save()
    if (d) {
      c.translate(1280, 0)
      c.scale(-1, 1)
    }
    tower(c, -26, 720, 104, 520, '#1d1a10', '#17140c', 31 + d)
    c.lineWidth = 40
    c.strokeStyle = '#1d1a10'
    c.beginPath()
    c.arc(58, 330, 118, -1.2, 0.25 - d * 0.35)
    c.stroke()
    c.fillStyle = '#5d2f22'
    // A torn banner.
    c.beginPath()
    c.moveTo(88, 238)
    c.lineTo(124, 238)
    c.lineTo(122, 352)
    c.lineTo(112, 336)
    c.lineTo(103, 358)
    c.lineTo(90, 330)
    c.closePath()
    c.fill()
    c.fillStyle = '#84643a'
    c.fillRect(101, 262, 9, 34)
    c.restore()
  }
  ridge(c, '#1b1810', 706, 40, 41, 160)
}
function chainLink(c: C, x: number, y: number, w: number, h: number, face: boolean, col: string, rim: string) {
  c.lineWidth = face ? w * 0.36 : w * 0.42
  c.strokeStyle = col
  c.beginPath()
  if (face) c.ellipse(x, y, w / 2, h / 2, 0, 0, TAU)
  else {
    c.moveTo(x, y - h * 0.42)
    c.lineTo(x, y + h * 0.42)
  }
  c.stroke()
  c.lineWidth = Math.max(1, w * 0.1)
  c.strokeStyle = rim
  c.beginPath()
  if (face) c.ellipse(x - w * 0.06, y, w * 0.56, h * 0.53, 0, 2.2, 4.2)
  else {
    c.moveTo(x - w * 0.15, y - h * 0.36)
    c.lineTo(x - w * 0.15, y + h * 0.36)
  }
  c.stroke()
}
// Links keep their length: a longer way up only shows more of them.
export function chain(c: C, x: number, y: number, tx: number, ty: number, w = 13, col = '#20242e', rim = '#596274') {
  const dx = tx - x,
    dy = ty - y,
    d = Math.hypot(dx, dy),
    step = w * 1.28
  c.save()
  c.translate(x, y)
  c.rotate(Math.atan2(dy, dx) + Math.PI / 2)
  c.lineCap = 'round'
  for (let i = 0; i * step < d; i++) chainLink(c, 0, -i * step - step / 2, w, w * 1.7, i % 2 === 0, col, rim)
  c.restore()
}
function abyss(c: C) {
  sheet(c, [0, '#0c0f16'], [0.4, '#1b212c'], [0.72, '#262d3a'], [1, '#0a0c12'])
  const g = c.createRadialGradient(640, 250, 10, 640, 250, 380)
  g.addColorStop(0, '#6a4050')
  g.addColorStop(0.25, '#4a354455')
  g.addColorStop(1, '#4a354400')
  c.fillStyle = g
  c.fillRect(260, 0, 760, 640)
  c.beginPath()
  c.arc(640, 236, 46, 0, TAU)
  c.fillStyle = '#7c4653'
  c.fill()
  c.beginPath()
  c.arc(655, 226, 42, 0, TAU)
  c.fillStyle = '#5c3a47'
  c.fill()
  // Layer on layer of standing stone, each closer one darker.
  const r = dice(77)
  for (const [col, base, wide, count, fog] of [
    ['#2a313e', 0.62, 46, 15, 0.3],
    ['#1f2530', 0.75, 70, 10, 0.26],
    ['#151a23', 0.9, 104, 6, 0.16],
  ] as const) {
    c.fillStyle = col
    for (let i = 0; i < count; i++) {
      const x = ((i + r() * 0.7) / count) * 1340 - 40,
        w = wide * (0.6 + r() * 0.8),
        top = 720 * base * (0.32 + r() * 0.5)
      // Keep the middle open: the drop should be felt.
      if (wide > 60 && Math.abs(x + w / 2 - 640) < 190) continue
      c.beginPath()
      c.moveTo(x, 720)
      c.lineTo(x + w * 0.08, top + 16)
      c.lineTo(x + w * 0.32, top)
      c.lineTo(x + w * 0.62, top + 7)
      c.lineTo(x + w * 0.94, top + 22)
      c.lineTo(x + w, 720)
      c.fill()
    }
    haze(c, 720 * base - 210, 330, '#4b5668', fog)
  }
  c.globalAlpha = 0.5
  for (const [x, w, y] of [
    [478, 17, 330],
    [566, 11, 260],
    [742, 13, 300],
    [826, 19, 380],
  ])
    chain(c, x, y, x + 6, -30, w, '#141821', '#2c3442')
  c.globalAlpha = 1
  haze(c, 520, 260, '#56404f', 0.32)
  const deep = c.createLinearGradient(0, 560, 0, 720)
  deep.addColorStop(0, '#07080d00')
  deep.addColorStop(1, '#07080df0')
  c.fillStyle = deep
  c.fillRect(0, 560, 1280, 160)
}
function peaks(c: C, col: string, snow: string, y: number, tall: number, seed: number, step: number) {
  const r = dice(seed)
  for (let x = -step; x < 1280 + step; x += step * (0.6 + r() * 0.5)) {
    const h = tall * (0.45 + r() * 0.55),
      w = step * (0.9 + r() * 0.5),
      top = y - h,
      lean = (r() - 0.5) * w * 0.3
    poly(c, col, x - w, y, x + lean, top, x + w, y)
    // Snow lies on the lit side and breaks up on the way down.
    poly(c, snow, x + lean, top, x + lean + w * 0.24, top + h * 0.25, x + lean + w * 0.13, top + h * 0.22, x + lean + w * 0.08, top + h * 0.36, x + lean - w * 0.03, top + h * 0.2, x + lean - w * 0.13, top + h * 0.26)
  }
}
function glacier(c: C) {
  sheet(c, [0, '#070b1c'], [0.45, '#111a35'], [0.78, '#1d2c4a'], [1, '#0c1428'])
  const r = dice(5)
  for (let i = 0; i < 150; i++) {
    c.globalAlpha = 0.15 + r() * 0.5
    c.fillStyle = '#cfdcf2'
    const s = r() > 0.92 ? 2 : 1.2
    c.fillRect(r() * 1280, r() * 330, s, s)
  }
  c.globalAlpha = 1
  const g = c.createRadialGradient(300, 150, 24, 300, 150, 210)
  g.addColorStop(0, '#93a7c866')
  g.addColorStop(1, '#93a7c800')
  c.fillStyle = g
  c.fillRect(60, 0, 480, 400)
  c.beginPath()
  c.arc(300, 150, 34, 0, TAU)
  c.fillStyle = '#a9b8d2'
  c.fill()
  for (const [x, y, s] of [
    [290, 140, 7],
    [312, 160, 5],
    [306, 136, 3],
  ]) {
    c.beginPath()
    c.arc(x, y, s, 0, TAU)
    c.fillStyle = '#95a5c2'
    c.fill()
  }
  peaks(c, '#1b2844', '#3a4a69', 560, 300, 9, 170)
  haze(c, 400, 190, '#4d6285', 0.3)
  peaks(c, '#141f38', '#2b3a57', 640, 260, 21, 230)
  haze(c, 510, 180, '#4d6285', 0.26)
  ridge(c, '#0f1930', 690, 50, 33, 120)
  // Black firs on the last slope.
  for (let i = 0; i < 34; i++) {
    const x = i * 39 + r() * 24,
      h = 28 + r() * 46,
      y = 676 + r() * 16
    if (Math.abs(x - 640) < 130) continue
    for (let k = 0; k < 3; k++) poly(c, '#0a1226', x - h * (0.12 + k * 0.08), y - h * (0.7 - k * 0.26), x, y - h * (1 - k * 0.22), x + h * (0.12 + k * 0.08), y - h * (0.7 - k * 0.26))
    c.fillStyle = '#0a1226'
    c.fillRect(x - 1.5, y - 12, 3, 14)
  }
}
export function cog(c: C, x: number, y: number, r: number, turn: number, col: string, rim: string, teeth = 14) {
  c.save()
  c.translate(x, y)
  c.rotate(turn)
  c.beginPath()
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * TAU,
      k = TAU / teeth
    c.lineTo(Math.cos(a) * r, Math.sin(a) * r)
    c.lineTo(Math.cos(a + k * 0.12) * r * 1.13, Math.sin(a + k * 0.12) * r * 1.13)
    c.lineTo(Math.cos(a + k * 0.42) * r * 1.13, Math.sin(a + k * 0.42) * r * 1.13)
    c.lineTo(Math.cos(a + k * 0.54) * r, Math.sin(a + k * 0.54) * r)
  }
  c.closePath()
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU + 0.3
    c.moveTo(Math.cos(a) * r * 0.53 + r * 0.2, Math.sin(a) * r * 0.53)
    c.arc(Math.cos(a) * r * 0.53, Math.sin(a) * r * 0.53, r * 0.2, 0, TAU, true)
  }
  c.fillStyle = col
  c.fill('evenodd')
  c.lineWidth = 2
  c.strokeStyle = rim
  c.beginPath()
  c.arc(0, 0, r * 0.86, 0, TAU)
  c.stroke()
  c.beginPath()
  c.arc(0, 0, r * 0.2, 0, TAU)
  c.fillStyle = rim
  c.fill()
  c.restore()
}
function executioner(c: C) {
  sheet(c, [0, '#07090f'], [0.5, '#111723'], [1, '#090b12'])
  const r = dice(19)
  // Plated wall.
  for (let y = 0; y < 720; y += 90)
    for (let x = (y / 90) % 2 ? -70 : 0; x < 1280; x += 140) {
      c.fillStyle = r() > 0.5 ? '#141b28' : '#111724'
      c.fillRect(x + 2, y + 2, 136, 86)
      c.fillStyle = '#1c2434'
      for (const [a, b] of [
        [9, 9],
        [129, 9],
        [9, 79],
        [129, 79],
      ])
        c.fillRect(x + a, y + b, 3, 3)
    }
  const well = c.createRadialGradient(640, 330, 60, 640, 330, 470)
  well.addColorStop(0, '#2a2622b0')
  well.addColorStop(1, '#0a0d1400')
  c.fillStyle = well
  c.fillRect(120, 0, 1040, 720)
  // A great dead sun on the wall: what the machine was built for.
  c.strokeStyle = '#2f2b28'
  c.lineWidth = 12
  c.beginPath()
  c.arc(640, 330, 208, 0, TAU)
  c.stroke()
  c.lineWidth = 3
  c.beginPath()
  c.arc(640, 330, 184, 0, TAU)
  c.stroke()
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * TAU,
      l = i % 2 ? 34 : 58
    poly(c, '#2a2725', 640 + Math.cos(a - 0.05) * 218, 330 + Math.sin(a - 0.05) * 218, 640 + Math.cos(a) * (218 + l), 330 + Math.sin(a) * (218 + l), 640 + Math.cos(a + 0.05) * 218, 330 + Math.sin(a + 0.05) * 218)
  }
  // Pillars, beams and the conduits that feed the cannon.
  for (const x of [70, 246, 1000, 1176]) {
    c.fillStyle = '#0c1019'
    c.fillRect(x, 0, 40, 720)
    c.fillStyle = '#1a2130'
    c.fillRect(x + 4, 0, 5, 720)
    for (let y = 40; y < 720; y += 120) {
      c.fillStyle = '#3f3426'
      c.fillRect(x - 5, y, 50, 9)
    }
  }
  c.fillStyle = '#0c1019'
  c.fillRect(0, 96, 1280, 26)
  c.fillStyle = '#1a2130'
  c.fillRect(0, 98, 1280, 4)
  c.lineJoin = 'round'
  for (const [wide, col] of [
    [11, '#080a10'],
    [6, '#2c2a2e'],
    [2, '#7a4a22'],
  ] as const) {
    c.lineWidth = wide
    c.strokeStyle = col
    for (const d of [-1, 1]) {
      c.beginPath()
      c.moveTo(640 + d * 640, 420)
      c.lineTo(640 + d * 470, 420)
      c.lineTo(640 + d * 470, 200)
      c.lineTo(640 + d * 300, 200)
      c.lineTo(640 + d * 300, 142)
      c.lineTo(640 + d * 110, 142)
      c.stroke()
    }
  }
}
export function vista(c: C, map: number) {
  if (map > 9) return backdrop(c, map)
  ;[bastion, abyss, glacier, executioner][map - 6](c)
}
type Flake = { x: number; y: number; z: number; w: number }
const flakes: Flake[] = Array.from({ length: 130 }, (_, i) => {
  const r = dice(i * 977 + 13)
  r()
  return { x: r() * 1360, y: r() * 760, z: r(), w: r() * TAU }
})
const loop = (v: number, n: number) => ((v % n) + n) % n
// How much of the weather is shown follows the particle setting. front: the few pieces that pass before the fight.
export function weather(c: C, map: number, t: number, amount: number, wind = 0, front = false) {
  if (!t || !amount || map > 9) return
  const from = front ? 0 : 14,
    to = front ? 14 : flakes.length
  c.save()
  for (let i = from; i < Math.min(to, from + (to - from) * amount); i++) {
    const f = flakes[i],
      z = front ? 1.2 : 0.35 + f.z * 0.65
    if (map === 6) {
      const x = loop(f.x * 1.6 + t * (26 + 60 * z), 1360) - 40,
        y = f.y + Math.sin(t * 0.6 + f.w) * 14
      c.globalAlpha = 0.1 + 0.2 * f.z
      c.fillStyle = '#cdb988'
      c.fillRect(x, y, 5 + 9 * z, 1.2 + z * 0.6)
    } else if (map === 7) {
      if (i % 3) continue
      const x = loop(f.x - t * (14 + 26 * z) + wind * 90, 1360) - 40,
        y = loop(f.y + t * (20 + 26 * z), 760) - 20,
        a = t * (1 + f.z) + f.w
      c.globalAlpha = front ? 0.75 : 0.35 + 0.3 * f.z
      c.fillStyle = i % 2 ? '#8e2f3f' : '#6e2434'
      c.beginPath()
      c.ellipse(x + Math.sin(a) * 16, y, 4.4 * z, 2.3 * z * Math.abs(Math.cos(a * 1.3)) + 0.5, a, 0, TAU)
      c.fill()
    } else if (map === 8) {
      const x = loop(f.x - t * 16 * z + Math.sin(t * 0.7 + f.w) * 18, 1340) - 30,
        y = loop(f.y + t * (22 + 46 * z), 750) - 15
      c.globalAlpha = 0.2 + 0.4 * f.z
      c.fillStyle = '#dbe6f4'
      const s = 1 + 1.7 * z
      c.beginPath()
      c.arc(x, y, s, 0, TAU)
      c.fill()
    } else if (map === 9) {
      if (i % 4) continue
      const life = loop(t * 0.35 + f.z, 1),
        x = [246, 1000, 1176, 110][i % 4] + 20 + Math.sin(f.w) * 60 * life
      c.globalAlpha = (1 - life) * 0.55
      c.fillStyle = '#d98a3c'
      c.fillRect(x, loop(f.y, 620) + life * life * 130, 2, 2 + life * 4)
    }
  }
  c.restore()
}
// Large slow things behind the stage.
export function machinery(c: C, map: number, t: number, wind: number, amount = 1) {
  if (map > 9) return stir(c, map, t, amount)
  if (map === 9) {
    cog(c, 158, 250, 92, t * 0.12, '#1c2231', '#3d3529')
    cog(c, 268, 356, 44, -t * 0.25 + 0.2, '#191f2d', '#352f27', 10)
    cog(c, 1122, 236, 104, -t * 0.1, '#1c2231', '#3d3529', 16)
    cog(c, 1000, 352, 50, t * 0.21, '#191f2d', '#352f27', 10)
    for (const [x, k] of [
      [360, 0],
      [920, 2],
    ]) {
      const y = 34 + Math.sin(t * 0.9 + k) * 16
      c.fillStyle = '#0c1019'
      c.fillRect(x, 0, 24, 118 + y)
      c.fillStyle = '#2a3040'
      c.fillRect(x + 4, 0, 4, 118 + y)
      c.fillStyle = '#4a3c29'
      c.fillRect(x - 8, 112 + y, 40, 12)
    }
  } else if (map === 8 || map === 7) {
    // Two slow banks of mist.
    c.save()
    c.globalAlpha = map === 8 ? 0.13 : 0.16
    c.fillStyle = map === 8 ? '#a9bfd8' : '#59657a'
    for (let i = 0; i < 6; i++) {
      const x = loop(i * 260 + t * (8 + i * 2) * (i % 2 ? 1 : -1) + wind * 60, 1700) - 210
      c.beginPath()
      c.ellipse(x, 596 + (i % 3) * 34, 210, 24, 0, 0, TAU)
      c.fill()
    }
    c.restore()
  }
}
