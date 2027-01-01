// The far views of the five newest stages. Each is drawn once in large square pixels on a small canvas, then enlarged
// without smoothing. Everything stays dark and low in contrast: the bright edges belong to what can be stood on.
type C = CanvasRenderingContext2D
export const W = 320,
  H = 180
const dice = (seed: number) => () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return seed / 4294967296
}
const px = (c: C, x: number, y: number, w: number, h: number, col: string) => {
  c.fillStyle = col
  c.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)))
}
// Flat bands with a checkered row between them, the way few colours make a gradient.
function bands(c: C, cols: string[], from = 0, to = H) {
  const h = (to - from) / cols.length
  cols.forEach((col, i) => {
    const y = Math.round(from + i * h)
    px(c, 0, y, W, h + 1, col)
    if (!i) return
    for (let x = 0; x < W; x += 2) {
      px(c, x, y - 1, 1, 1, col)
      px(c, x + 1, y - 3, 1, 1, x % 4 ? col : cols[i - 1])
    }
  })
}
// A stepped skyline from left to right.
function skyline(c: C, col: string, y: number, tall: number, seed: number, step: number, x0 = 0, x1 = W) {
  const r = dice(seed)
  let h = r() * tall
  for (let x = x0; x < x1; x += step) {
    h = Math.max(0, Math.min(tall, h + (r() - 0.5) * tall * 0.55))
    px(c, x, y - h, step, H, col)
  }
}
function cone(c: C, x: number, y: number, w: number, h: number, top: number, col: string, rim: string) {
  for (let k = 0; k <= h; k++) {
    const half = top + ((w - top) * (k / h) ** 1.35) / 1
    px(c, x - half, y - h + k, half * 2, 1, col)
    px(c, x - half, y - h + k, 2, 1, rim)
  }
}
function volcano(c: C) {
  bands(c, ['#120a12', '#190c14', '#220f16', '#2e1218', '#3d161a', '#4c1b1a'])
  const r = dice(7)
  for (let i = 0; i < 34; i++) px(c, r() * W, r() * 70, 1, 1, '#5c3236')
  cone(c, 62, 150, 74, 70, 9, '#24101a', '#3a1a20')
  cone(c, 250, 152, 92, 88, 11, '#200e17', '#37181e')
  cone(c, 160, 156, 60, 46, 8, '#2b131b', '#431d20')
  // Glowing mouths and one slow vein down each side.
  for (const [x, y, n] of [
    [62, 80, 9],
    [250, 64, 11],
  ]) {
    px(c, x - n + 2, y, n * 2 - 4, 2, '#8f3a1c')
    px(c, x - n + 4, y, n * 2 - 8, 1, '#c8581f')
    let a = x + 2
    for (let k = 2; k < 40; k++) {
      if (k % 4 === 0) a += r() > 0.5 ? 1 : -1
      px(c, a, y + k, 1, 1, k % 5 ? '#6f2c1a' : '#8f3a1c')
    }
  }
  for (let i = 0; i < 9; i++) px(c, 48 + i * 2 - (i % 3) * 5, 74 - i * 6, 10 + i * 2, 4, i % 2 ? '#1d1016' : '#221219')
  skyline(c, '#1a0c13', 158, 16, 31, 5)
  skyline(c, '#130910', 172, 12, 57, 7)
  for (let i = 0; i < 40; i++) px(c, r() * W, 150 + r() * 28, 2, 1, '#2d141a')
}
function factory(c: C) {
  bands(c, ['#070b16', '#090e1b', '#0c1222', '#0f1729', '#121b30'])
  const r = dice(11)
  // Far halls with a few lit windows.
  for (let i = 0; i < 9; i++) {
    const x = 18 + i * 33,
      h = 50 + r() * 62,
      w = 20 + r() * 14
    px(c, x, 150 - h, w, h + 30, '#0d1424')
    px(c, x, 150 - h, w, 1, '#1b2740')
    px(c, x + w - 1, 150 - h, 1, h, '#0a101d')
    for (let y = 150 - h + 6; y < 146; y += 9) for (let k = 4; k < w - 4; k += 6) if (r() > 0.72) px(c, x + k, y, 2, 3, r() > 0.6 ? '#5a3026' : '#1d2f4a')
  }
  // Conduits.
  for (const [x, y, h] of [
    [44, 18, 120],
    [276, 18, 120],
    [118, 18, 38],
    [202, 18, 38],
  ]) {
    px(c, x, y, 4, h, '#18233a')
    px(c, x, y, 1, h, '#2b3d5e')
    for (let k = 8; k < h; k += 16) px(c, x - 1, y + k, 6, 3, '#22314d')
  }
  px(c, 44, 56, 236, 3, '#18233a')
  px(c, 44, 56, 236, 1, '#2b3d5e')
  for (let x = 60; x < 270; x += 24) px(c, x, 54, 3, 7, '#22314d')
  px(c, 0, 128, W, 2, '#121b2e')
  for (let x = 4; x < W; x += 12) px(c, x, 130, 6, 1, '#1a2640')
}
function gap(c: C) {
  bands(c, ['#090a1e', '#0d0d28', '#131133', '#1a153f', '#231a4b', '#2b1f55', '#32245c'])
  const r = dice(23)
  for (let i = 0; i < 60; i++) px(c, r() * W, r() * 120, 1, 1, r() > 0.8 ? '#8f83c9' : '#453c79')
  // Islands far away, sharper the nearer they are.
  for (let i = 0; i < 9; i++) {
    const x = r() * W,
      y = 30 + r() * 100,
      w = 8 + r() * 22,
      near = i > 5
    for (let k = 0; k < w * 0.6; k++) px(c, x - w / 2 + k * 0.8, y + k, w - k * 1.6, 1, near ? '#1c1740' : '#1a1540')
    px(c, x - w / 2, y, w, 1, near ? '#4a3f86' : '#2f2763')
    if (near) {
      px(c, x - 2, y - 9, 5, 9, '#1c1740')
      px(c, x - 2, y - 9, 5, 1, '#4a3f86')
      px(c, x, y - 6, 1, 2, '#8d78d8')
    }
  }
  // Fog that thickens towards the bottom.
  for (let i = 0; i < 26; i++) {
    const y = 128 + i * 2
    for (let k = 0; k < 7; k++) px(c, r() * W - 20, y, 20 + r() * 70, 1, i > 15 ? '#3f3070' : '#372a66')
  }
}
function glass(c: C) {
  bands(c, ['#150e20', '#1b1226', '#23172b', '#2c1d2f', '#362431', '#402b31'])
  const r = dice(37)
  // A colonnade, and the great wheel behind it.
  for (let k = 0; k < 40; k++) {
    const a = (k * Math.PI) / 20
    px(c, 160 + Math.cos(a) * 62, 90 + Math.sin(a) * 62, 3, 3, '#3d2a30')
    if (k % 5 === 0) for (let n = 10; n < 60; n += 2) px(c, 160 + Math.cos(a) * n, 90 + Math.sin(a) * n, 1, 1, '#35252e')
  }
  for (let k = 0; k < 24; k++) {
    const a = (k * Math.PI) / 12
    px(c, 160 + Math.cos(a) * 44, 90 + Math.sin(a) * 44, 2, 2, '#4a332f')
  }
  for (const x of [22, 58, 94, 222, 258, 294]) {
    px(c, x - 6, 40, 12, 110, '#1f1524')
    px(c, x - 6, 40, 2, 110, '#3a2830')
    px(c, x + 1, 44, 1, 104, '#17101c')
    px(c, x - 9, 36, 18, 5, '#2a1c2a')
    px(c, x - 9, 36, 18, 1, '#5a3e35')
    px(c, x - 9, 148, 18, 4, '#2a1c2a')
  }
  px(c, 0, 30, W, 6, '#1d1322')
  px(c, 0, 30, W, 1, '#4b3432')
  for (let x = 6; x < W; x += 14) px(c, x, 32, 6, 2, '#33222b')
  for (let i = 0; i < 50; i++) px(c, r() * W, 150 + r() * 30, 3 + r() * 6, 1, '#4a342f')
}
function spire(c: C) {
  bands(c, ['#060b18', '#08101f', '#0a1527', '#0c1a30', '#0e2039', '#102642'])
  const r = dice(53)
  for (let i = 0; i < 46; i++) px(c, r() * W, r() * H, 1, 1, '#1c3659')
  // A shaft seen from inside: ribs that come closer together in the middle.
  for (const [x, w] of [
    [72, 9],
    [104, 6],
    [130, 4],
    [186, 4],
    [210, 6],
    [239, 9],
  ]) {
    px(c, x, 0, w, H, '#0c172b')
    px(c, x, 0, 1, H, '#1d3a60')
    for (let y = (x * 7) % 20; y < H; y += 20) {
      px(c, x, y, w, 2, '#16294a')
      if (r() > 0.55) px(c, x + 1, y + 6, 1, 5, '#2f74b5')
    }
  }
  for (let y = 12; y < H; y += 26) {
    px(c, 72, y, 176, 1, '#122440')
    px(c, 72, y + 2, 176, 1, '#0a1424')
  }
  px(c, 150, 0, 20, H, '#0b1a30')
  px(c, 154, 0, 1, H, '#1f4a7a')
  px(c, 165, 0, 1, H, '#1f4a7a')
  for (let y = 4; y < H; y += 12) px(c, 155, y, 10, 1, '#173457')
}
let small: HTMLCanvasElement | undefined
export function backdrop(c: C, map: number) {
  small ??= document.createElement('canvas')
  small.width = W
  small.height = H
  const g = small.getContext('2d')!
  ;[volcano, factory, gap, glass, spire][map - 10](g)
  c.save()
  c.imageSmoothingEnabled = false
  c.drawImage(small, 0, 0, 1280, 720)
  c.restore()
}
const loop = (v: number, n: number) => ((v % n) + n) % n
// The little that moves far behind the fight.
export function stir(c: C, map: number, t: number, amount: number) {
  const q = (x: number, y: number, w: number, h: number, col: string, a = 1) => {
    c.globalAlpha = a
    c.fillStyle = col
    // Snapped to the same grid as the picture.
    c.fillRect(Math.round(x / 4) * 4, Math.round(y / 4) * 4, w, h)
  }
  c.save()
  if (map === 10) {
    const beat = 0.5 + 0.5 * Math.sin(t * 1.1)
    q(212, 316, 72, 8, '#e0691f', 0.25 + 0.3 * beat)
    q(960, 252, 88, 8, '#e0691f', 0.55 - 0.3 * beat)
    for (let i = 0; i < 26 * amount; i++) {
      const u = loop(t * (0.05 + (i % 5) * 0.012) + i * 0.137, 1)
      q(loop(i * 173 + Math.sin(t * 0.7 + i) * 26, 1280), 690 - u * 620, 4, 4, i % 3 ? '#d9632a' : '#ffb054', (1 - u) * 0.6)
    }
  } else if (map === 11) {
    // Pistons, and parcels on a belt.
    for (const [x, k] of [
      [480, 0],
      [780, 1.7],
    ]) {
      const y = 232 + Math.round(Math.max(0, Math.sin(t * 1.4 + k)) * 12) * 4
      q(x, 232, 20, y - 216, '#1a2740')
      q(x - 12, y, 44, 20, '#26375a')
      q(x - 12, y, 44, 4, '#3b5480')
    }
    for (let i = 0; i < 7; i++) q(loop(i * 200 + t * 26, 1400) - 60, 492, 28, 20, '#1b2943')
    for (let i = 0; i < 6; i++) q(184 + (i % 2) * 920, 96 + i * 66, 8, 8, '#ff6a45', 0.25 + 0.35 * Number(loop(t * 0.8 + i * 0.3, 1) < 0.5))
  } else if (map === 12) {
    for (let i = 0; i < 5; i++) {
      const x = loop(i * 330 + t * (9 + i * 3) * (i % 2 ? 1 : -1), 1700) - 210
      q(x, 592 + (i % 3) * 36, 360, 12, '#6a54a8', 0.14)
      q(x + 48, 604 + (i % 3) * 36, 240, 8, '#6a54a8', 0.14)
    }
    for (let i = 0; i < 24 * amount; i++) q(loop(i * 211 + Math.sin(t * 0.4 + i) * 30, 1280), loop(i * 97 - t * 9, 700), 4, 4, '#b59cff', 0.18 + 0.2 * Math.sin(t * 1.3 + i * 2))
  } else if (map === 13) {
    c.translate(642, 362)
    for (let k = 0; k < 12; k++) {
      const a = t * 0.09 + (k * Math.PI) / 6
      q(Math.cos(a) * 206 - 6, Math.sin(a) * 206 - 6, 12, 12, '#6a4a35', 0.7)
    }
    c.translate(-642, -362)
    for (let i = 0; i < 30 * amount; i++) {
      const u = loop(t * (0.1 + (i % 4) * 0.02) + i * 0.21, 1)
      q(loop(i * 157, 1280), u * 720, 4, 8, '#c9954e', 0.25 * (1 - Math.abs(u * 2 - 1)))
    }
  } else if (map === 14) {
    for (let i = 0; i < 34 * amount; i++) {
      const u = loop(t * (0.06 + (i % 5) * 0.02) + i * 0.173, 1)
      q(loop(i * 131, 760) + 260, 720 - u * 720, 4, 8 + (i % 3) * 4, '#58b4ff', 0.34 * Math.sin(u * Math.PI))
    }
    const lift = loop(t * 0.05, 1)
    q(608, 740 - lift * 820, 64, 28, '#1b3a61')
    q(608, 740 - lift * 820, 64, 4, '#3f7fb8')
  }
  c.restore()
}
