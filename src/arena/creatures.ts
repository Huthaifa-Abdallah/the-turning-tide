import type { Monster } from './model.ts'
type C = CanvasRenderingContext2D
const ink = '#090d22',
  ivory = '#fff4ce',
  gold = '#ffc460'
function r(c: C, x: number, y: number, w: number, h: number, col: string) {
  c.fillStyle = col
  c.fillRect(Math.round(x), Math.round(y), w, h)
}
// Small authored masks for the jaw, lantern moth and basalt sentinel.
// Appendages animate relative to the shared attack pivot.
const shapes = [
  [
    '..#...#......',
    '..#+##+#.....',
    '..#%++%##....',
    '.#%++++++#...',
    '#+%%%#######.',
    '#%++#@#+%++##',
    '.#++##%++#%##',
    '..#%++###@@#.',
    '...###@###@#.',
    '......@.###..',
  ],
  [
    '.....@.....',
    '....@+@....',
    '...#%+%#...',
    '..#%+++%#..',
    '.#%+###++#.',
    '#%+#@+@#+%#',
    '.#%+#@#+%#.',
    '..#%+++%#..',
    '...#%+%#...',
    '....#+#....',
    '.....@.....',
  ],
  [
    '..#..###..#..',
    '.#%##+++##%#.',
    '.#++%%%%%++#.',
    '..#%#####%#..',
    '..##@+++@##..',
    '.#+%#####%+#.',
    '.#%++%#%++%#.',
    '#++%##+##%++#',
    '#%%##+@+##%%#',
    '.#%%##+##%%#.',
    '..#%%###%%#..',
    '...#######...',
  ],
]
const masks = new Map<number, HTMLCanvasElement>()
function mask(kind: number, state: number) {
  const key = kind * 3 + state
  let surface = masks.get(key)
  if (surface) return surface
  const rows = shapes[kind],
    size = kind === 2 ? 4 : 3
  surface = document.createElement('canvas')
  surface.width = rows[0].length * size
  surface.height = rows.length * size
  const ctx = surface.getContext('2d')!
  const palette: Record<string, string> = {
    '#': ink,
    '%': ['#227269', '#843cc6', '#84434d'][kind],
    '+': state === 1 ? '#ff5770' : state === 2 ? ivory : ['#92f69b', '#e592ff', '#ef8a49'][kind],
    '@': ivory,
  }
  rows.forEach((line, y) =>
    [...line].forEach((v, x) => {
      if (v !== '.') r(ctx, x * size, y * size, size, size, palette[v])
    }),
  )
  masks.set(key, surface)
  return surface
}
export function pose(c: C, m: Monster, t: number) {
  const fly = m.kind === 1,
    heavy = m.kind === 2,
    rest = m.cd > 64
  const pulse = Math.sin(t * (fly ? 20 : heavy ? 8 : 16)),
    wind = m.wind > 0
  const edge = m.hurt ? ivory : wind ? '#ff5770' : fly ? '#d9a9ff' : heavy ? '#f09150' : '#b6fc80'
  c.save()
  c.scale(Math.cos(m.angle) < 0 ? -1 : 1, 1)
  if (m.hurt > 5) c.rotate(-0.16)
  if (rest) {
    c.translate(-3, 6)
    c.rotate(-0.1)
    c.scale(1, 0.72)
  }
  if (m.attack) c.rotate(fly ? Math.sin(m.angle) * 0.85 : 0.16)
  if (fly) {
    c.translate(0, Math.round(pulse * 3))
    for (const d of [-1, 1]) {
      c.save()
      c.scale(d, 1)
      c.translate(9, 0)
      c.rotate(wind ? 1.08 : rest ? 0.6 : pulse * 0.36)
      for (let i = 0; i < 7; i++) {
        const y = -8 - i * 3
        r(c, i * 4, y, 5, 25 - i * 3, ink)
        r(c, i * 4, y + 2, 4, 20 - i * 3, edge)
        r(c, i * 4, y + 7, 4, Math.max(1, 10 - i), i === 3 ? ivory : '#8338c0')
        if (i < 5) r(c, i * 4, 10 + i * 2, 5, 9 - 2 * i, edge)
      }
      c.restore()
      for (let i = 0; i < 4; i++) r(c, 4 * d + i * 3 * d, -13 - 3 * i, 3, 4, gold)
    }
    r(c, -2, 13, 4, 10, gold)
    r(c, -3, 21, 6, 5, ivory)
  } else if (heavy) {
    for (const d of [-1, 1]) {
      const arm = wind ? -24 - Math.round(12 * (1 - m.wind / 45)) : rest ? 2 : -10
      r(c, d * 13 - 8, 11, 16, 11, ink)
      r(c, d * 13 - 6, 16, 12, 4, edge)
      r(c, 24 * d - 11, arm, 22, 28, ink)
      r(c, 24 * d - 8, arm + 3, 16, 19, '#883745')
      r(c, 24 * d - 8, arm + 3, 16, 5, edge)
      r(c, 24 * d - 8, arm + 19, 16, 4, gold)
      for (let i = 0; i < 3; i++) r(c, 24 * d - 7 + i * 5, arm + 12, 4, 5, edge)
    }
    c.translate(0, wind ? -5 : Math.round(pulse * 2))
  } else {
    if (wind) c.translate(-4, 5)
    if (m.attack) c.translate(3, -4)
    for (let j = 0; j < 7; j++) {
      const y = 2 - j * 2 + Math.sin(t * 9 + j * 0.4) * 4
      r(c, -22 - j * 3, y, 6, 10, ink)
      r(c, -21 - j * 3, y + 1, 4, 6, edge)
    }
    r(c, -24, -6, 31, 20, ink)
    r(c, -22, -4, 24, 13, '#247768')
    for (let i = 0; i < 4; i++) r(c, -21 + i * 5, -8 + i, 3, 8, edge)
    for (const d of [-1, 1]) {
      const x = d * 14 - 6 + (m.attack ? 6 * d : pulse * 4 * d)
      r(c, x, 9, 9, 12, ink)
      r(c, x + 1, 13, 7, 4, '#347769')
      r(c, x + 3, 17, 9, 4, ivory)
      if (wind || rest) for (let i = 0; i < 3; i++) r(c, x - 6 * i, 16 - i * 3, 4, 3, gold)
    }
    c.translate(9, wind ? 0 : -4)
  }
  const frame = mask(m.kind, m.hurt ? 2 : wind ? 1 : 0)
  c.drawImage(frame, -Math.floor(frame.width / 2), -Math.floor(frame.height / 2))
  c.restore()
  r(c, -20, -39, 40, 4, ink)
  r(c, -20, -39, Math.round((40 * m.hp) / [46, 32, 86][m.kind]), 4, edge)
}
