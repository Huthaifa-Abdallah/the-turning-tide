import { FILL, OUTLINE, dab, dot, inside, limb, oval, pen, shape, slab, stroke, type Ctx } from './pen.ts'

// Every picture the menus and the match use for an idea: abilities, modes, rules and settings. They are drawn with the same
// pen as the champions, so they have the same ink line, flat shading and brass. Each one fills about 44 by 44 around 0,0.
const INK = '#0b1024',
  GOLD = '#ffcf5a',
  BRASS = '#c07f2c',
  CREAM = '#fff3dd',
  WHITE = '#ffffff',
  STEEL = '#cfdcf2',
  IRON = '#7f92b8',
  NIGHT = '#232c4e',
  WOOD = '#a9642f',
  BARK = '#74401f'
function ring(x: number, y: number, r: number, width: number, col: string, from = 0, to = 7) {
  if (!inside()) return
  const c = pen.c
  c.beginPath()
  c.arc(x, y, r, from, to)
  c.strokeStyle = col
  c.lineWidth = width
  c.lineCap = 'round'
  c.stroke()
}
const radial = (n: number, far: number, near: number, turn = 0, x = 0, y = 0) => {
  const p: number[] = []
  for (let i = 0; i < n * 2; i++) {
    const a = turn - Math.PI / 2 + (i * Math.PI) / n,
      q = i % 2 ? near : far
    p.push(x + Math.cos(a) * q, y + Math.sin(a) * q)
  }
  return p
}
function curl(x: number, y: number, r: number, col: string, width: number, turn = 0, way = 1) {
  if (!inside()) return
  const c = pen.c
  c.beginPath()
  for (let i = 0; i <= 24; i++) {
    const u = i / 24,
      a = turn + way * u * 8,
      q = r * (1 - u * 0.88)
    c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q)
  }
  c.strokeStyle = col
  c.lineWidth = width
  c.lineCap = 'round'
  c.stroke()
}
const at = (x: number, y: number, turn: number, k: number, draw: () => void) => {
  const c = pen.c
  c.save()
  c.translate(x, y)
  c.rotate(turn)
  c.scale(k, k)
  draw()
  c.restore()
}
const flame = (x: number, y: number, k: number, outer = '#f0502e', mid = '#ffa12e', core = '#fff0a8') =>
  at(x, y, 0, k, () => {
    shape([0, 14, -9, 11, -11, 3, -8, -4, -6, 0, -4, -8, 1, -17, 3, -9, 7, -6, 8, -1, 11, 4, 9, 11], outer)
    dab([0, 13, -6, 10, -7, 4, -4, 1, -2, -6, 1, -9, 2, -2, 6, 3, 6, 10], mid)
    dab([0, 12, -3, 9, -3, 5, 0, 0, 3, 5, 3, 9], core)
  })
const drop = (x: number, y: number, k: number, base = '#1f9fd6', light = '#8fe6ff', dark = '#0f5f98') =>
  at(x, y, 0, k, () => {
    shape([0, -17, 5, -8, 10, 0, 10, 7, 5, 13, -5, 13, -10, 7, -10, 0, -5, -8], base)
    dab([0, -17, 5, -8, 10, 0, 10, 7, 5, 13, 0, 13, 4, 5, 2, -4], dark)
    dab([-3, -6, -7, 1, -6, 6, -3, 3], light)
    dot(-3, 8, 2, 1.2, WHITE)
  })
// A painted half-face: fire wears fox ears, water wears fins.
function mask(left: boolean, whole = false) {
  const d = left ? -1 : 1,
    s = left ? ['#f9802b', '#c04a1b', '#d5303c'] : ['#2f7fe0', '#1d4796', '#2b6fd8'],
    m = (...p: number[]) => p.map((v, i) => (i % 2 ? v : v * d)),
    i = whole ? -6 : 0
  if (left) {
    shape(m(3, -9, 9, -21, 16, -10, 17, 2, 8, 6), s[0])
    dab(m(8, -10, 10, -17, 13.6, -9), '#8d1832')
  } else {
    shape(m(8, -8, 21, -14, 17.5, -6, 22, -1, 17.5, 2, 19, 8, 8, 8), '#8fb8ff')
    stroke(m(12, -5, 18, -10), 1.2, s[0])
    stroke(m(12, 0, 19, -1.4), 1.2, s[0])
  }
  shape(m(i, -14, 9, -12, 15.5, -4, 15.5, 5, 9, 14, i, 18), s[left ? 0 : 0])
  dab(m(9, -12, 15.5, -4, 15.5, 5, 9, 14, 5, 15, 11, 5, 11, -4, 6, -12.6), s[1])
  dab(m(i, -6, 7, -6, 11.6, -1, 11, 6, 6, 12, i, 15), CREAM)
  dab(m(i, -14, 5, -13, 3, -5, i, -1), s[2])
  dab(m(2.4, -0.6, 10, -4.4, 10, 1.6, 6, 4, 3, 3), INK)
  dot(6.6 * d, 0.8, 1.9, 1.9, left ? GOLD : '#7fe9ff')
  dab(m(i, 8, 4, 7, 7.6, 4.6, 6, 9.4, i, 11), INK)
  dab(m(1.2, 8.4, 3.6, 7.6, 3.2, 10), WHITE)
}
const bot = (k = 1) =>
  at(0, 0, 0, k, () => {
    limb([0, -12, 0, -18], 2.4, STEEL)
    oval(0, -19, 3, 3, '#ff5a5a')
    slab(-19, -4, 6, 10, 2, IRON)
    slab(13, -4, 6, 10, 2, IRON)
    slab(-15, -12, 30, 26, 6, STEEL)
    dab([-15, 2, 15, 2, 15, 9, 10, 14, -10, 14, -15, 9], IRON)
    slab(-11, -6, 22, 10, 4, NIGHT)
    dot(-5, -1, 2.6, 2.6, '#7fffe0')
    dot(5, -1, 2.6, 2.6, '#7fffe0')
    for (const x of [-6, -2, 2, 6]) stroke([x, 8, x, 11], 1.6, NIGHT)
  })
const hourglass = (sand = '#ffd36a') => {
  shape([-10, -14, 10, -14, 9, -7, 2, 0, 9, 7, 10, 14, -10, 14, -9, 7, -2, 0, -9, -7], '#bfe8ff')
  dab([-7, -7, 7, -7, 1, 0, -1, 0], sand)
  dab([-8, 13, -6, 8, 0, 4, 6, 8, 8, 13], sand)
  stroke([0, 0, 0, 6], 1.2, sand)
  stroke([-7, -12, -6, -8], 1.6, WHITE)
  slab(-14, -19, 28, 6, 2.5, GOLD)
  slab(-14, 13, 28, 6, 2.5, GOLD)
  dab([-12, -15, 12, -15, 12, -13.4, -12, -13.4], BRASS)
  dab([-12, 16.6, 12, 16.6, 12, 18.6, -12, 18.6], BRASS)
}
const crown = () => {
  shape([-17, 11, -20, -9, -10, -1, 0, -17, 10, -1, 20, -9, 17, 11], GOLD)
  dab([0, -17, 10, -1, 20, -9, 17, 11, 4, 11, 6, 0], BRASS)
  slab(-18, 9, 36, 8, 2.5, GOLD)
  dab([-17, 14, 17, 14, 17, 16.4, -17, 16.4], BRASS)
  shape([0, -4, 4.4, 2, 0, 8, -4.4, 2], '#e0304a')
  dot(-1.2, 0.6, 1, 1.6, '#ffc2cc')
  for (const [x, y] of [[-20, -10], [0, -18], [20, -10]]) oval(x, y, 2.6, 2.6, CREAM)
}
const book = () => {
  shape([-21, -9, -10, -12, 0, -8, 10, -12, 21, -9, 21, 14, 10, 12, 0, 17, -10, 12, -21, 14], '#7a2440')
  shape([-18, -11, -9, -13, 0, -9, 0, 13, -9, 9, -18, 11], CREAM)
  shape([18, -11, 9, -13, 0, -9, 0, 13, 9, 9, 18, 11], '#ecd2aa')
}
const gear = (x: number, y: number, r: number, col: string, dark: string) => {
  shape(radial(9, r, r * 0.78, 0.2, x, y), col)
  ring(x, y, r * 0.6, r * 0.16, dark)
  oval(x, y, r * 0.3, r * 0.3, INK)
}
const key = (x: number, y: number, w: number, label: () => void) => {
  slab(x - w / 2, y - 8, w, 18, 4, IRON)
  dab([x - w / 2 + 1, y + 5, x + w / 2 - 1, y + 5, x + w / 2 - 1, y + 7, x + w / 2 - 3, y + 9.6, x - w / 2 + 3, y + 9.6, x - w / 2 + 1, y + 7], '#55658c')
  dab([x - w / 2 + 2, y - 7, x + w / 2 - 2, y - 7, x + w / 2 - 2, y + 4, x - w / 2 + 2, y + 4], CREAM)
  label()
}
const art = {
  // ------------------------------------------------ Abilities, in the order of power.ts
  shield() {
    shape([0, -20, 16, -15, 15, 2, 9, 13, 0, 20, -9, 13, -15, 2, -16, -15], GOLD)
    dab([0, -15.6, 12, -12, 11.4, 1, 7, 10, 0, 15.4, -7, 10, -11.4, 1, -12, -12], '#2f86e0')
    dab([0, -15.6, 12, -12, 11.4, 1, 7, 10, 0, 15.4], '#174f9e')
    dab([-9.6, -10, -3, -12, -4, 6, -8.6, 0], '#9fdcff')
    dab([0, -19, 16, -15, 15, 2, 9, 13, 0, 20, 0, 16, 7, 10.4, 11.6, 1, 12.2, -12], BRASS)
    oval(0, -1.6, 5.4, 5.4, CREAM)
    curl(0, -1.6, 3.9, '#2f86e0', 1.5, 0.6)
  },
  orb() {
    limb([-20, -13, -11, 13, -3, -2], 2.6, '#8ff0ff')
    limb([-16, 18, -6, 18], 3.4, IRON)
    limb([-20, -18, -14, -19], 3.4, IRON)
    oval(8, -3, 12.6, 12.6, '#1aa7c9')
    dot(10.4, -0.6, 9, 9, '#0e6a98')
    dot(6.6, -4.6, 8.4, 8.4, '#45d8ee')
    dab([8, -14, 11, -6, 19, -3, 11, 0, 8, 8, 5, 0, -3, -3, 5, -6], WHITE)
    dot(8, -3, 3.2, 3.2, '#fff6b8')
    for (const [x, y] of [[14, 15], [20, 11], [7, 17]]) oval(x, y, 1.7, 1.7, '#8ff0ff')
  },
  phantom() {
    // The one who is really there, and the one who is not.
    shape([2, -16, 12, -17, 19, -9, 19, 3, 21, 15, 15, 12, 12, 18, 8, 12, 2, 15], '#8a6ef0')
    dab([6, -10, 15, -10, 16, -3, 12, 2, 7, 1], '#c9b6ff')
    dot(9, -5, 1.6, 2.4, '#4a31a8')
    dot(14, -5, 1.6, 2.4, '#4a31a8')
    for (const y of [7, 11]) stroke([5, y, 16, y - 1], 1.3, '#c9b6ff')
    shape([-16, 13, -18, -3, -13, -14, -4, -18, 5, -13, 8, -2, 7, 13, 0, 18, -9, 18], '#5a3bc4')
    dab([-16, 13, -18, -3, -13, -14, -8, -16, -12, -4, -10, 17], '#37218c')
    dot(-3.6, 1, 8, 9.4, CREAM)
    dab([-7.6, -3.4, -2.6, -1, -4, 2.6, -8, 1.6], INK)
    dab([2.4, -3.4, -1.6, -1, -1, 2.6, 2.8, 1.6], INK)
    dab([-5.4, -8.4, -1.4, -8.4, -3.4, -4], '#8a6ef0')
    stroke([-5.4, 6, -3.4, 7.6, -1.4, 6], 1.3, INK)
  },
  hole() {
    shape(radial(12, 20.5, 16, 0.1), '#4a2aa6')
    for (let i = 0; i < 4; i++) curl(0, 0, 18, i % 2 ? '#e0a8ff' : '#8a5cf0', 2.3, (i * Math.PI) / 2)
    dot(0, 0, 9.6, 9.6, '#f3d8ff')
    dot(0, 0, 8, 8, '#0a0618')
    ring(0, 0, 9, 1.6, '#ffffff', 3.6, 5.2)
    for (const [x, y, t] of [[-17, -14, 0.5], [18, 12, 2], [14, -17, 1.1]]) at(x, y, t, 1, () => shape([-3.4, -2, 3, -2.4, 2.4, 2.6, -2, 2.4], '#b9a0e8'))
  },
  frost() {
    shape([-13, 8, -12, -7, -7, -15, -3, -6, -2, 8], '#7fc8f0')
    dab([-12, -7, -7, -15, -6.4, 8, -13, 8], '#e2f8ff')
    shape([4, 8, 4, -4, 10, -11, 14, -3, 14, 8], '#6fb8ea')
    dab([4, -4, 10, -11, 9, 8, 4, 8], '#d2f2ff')
    shape([-5, 8, -6, -9, 1, -21, 7, -9, 7, 8], '#8fd6f8')
    dab([-6, -9, 1, -21, 0.6, 8, -5, 8], '#f2fdff')
    dab([3.6, -8, 1, -21, 7, -9, 7, 8, 4, 8], '#4f9ee0')
    slab(-20, 6, 40, 12, 3, '#4b93d2')
    dab([-19, 7, 19, 7, 19, 10, 15, 12.6, 11, 10, 6, 13.4, 1, 10, -4, 12.6, -9, 10, -14, 13.4, -19, 10], WHITE)
    stroke([-7, 15, -1, 15], 1.2, '#a8dcff')
    stroke([6, 15.4, 12, 15.4], 1.2, '#a8dcff')
  },
  over() {
    shape(radial(8, 21, 13.6, 0.2), '#e23d2c')
    dab(radial(8, 15.6, 11, 0.2), '#ff8a2e')
    shape([5, -21, -11, 2.6, -2, 2.6, -6, 21, 12, -5, 3, -5], GOLD)
    dab([5, -21, 3, -5, 12, -5, -6, 21, 1.4, -1, -4, -1], '#f08a1e')
    dab([2.4, -14, -6.6, 0, -2.4, 0], '#fff7cf')
  },
  prism() {
    for (const [y, col] of [[-12, '#ff6fa8'], [-1, '#ffd84f'], [10, '#58e0d0']] as const) limb([3, 1, 21, y], 3.6, col)
    limb([-21, 7, -5, 1], 3.6, WHITE)
    shape([0, -18, 15, 13, -15, 13], '#b99cff')
    dab([0, -18, -15, 13, -2, 7], '#f1e6ff')
    dab([0, -18, 15, 13, -2, 7], '#8f6be8')
    dab([-15, 13, -2, 7, 15, 13], '#6a45c8')
    stroke([-2.6, -8, -8.4, 4.6], 1.7, WHITE)
  },
  ember() {
    // A boot with its heel on fire.
    shape([2, 12, -8, 15, -18, 11, -21, 3, -15, 4, -19, -5, -11, -2, -12, -13, -4, -6, -3, -17, 5, -7], '#f0502e')
    dab([0, 10, -8, 11, -14, 8, -9, 5, -12, -1, -6, 1, -6, -7, 0, -1], '#ffa12e')
    shape([-5, -11, 9, -13, 10, -1, 19, 3, 21, 11, -5, 12], '#8a3540')
    dab([-5, -11, 0, -12, 0, 11, -5, 12], '#5c1f30')
    shape([-6, -14, 10, -16, 11, -10, -6, -8], CREAM)
    slab(-7, 10, 29, 6, 2.4, INK)
    dab([-6, 11, 21, 11, 21, 13, -6, 13], GOLD)
    stroke([3, -4, 8, -4.6], 1.7, GOLD)
    stroke([3, 0.4, 9, -0.2], 1.7, GOLD)
  },
  slam() {
    shape([-20, 18, -14, 8, -19, 1, -8, 3, -3, -6, 3, 2, 14, -3, 12, 7, 20, 18], '#f0762e')
    dab([-13, 18, -9, 9, -10, 5, -3, 7, 0, 1, 4, 7, 9, 5, 9, 11, 13, 18], '#ffd36a')
    at(2, -4, 0.5, 1, () => {
      limb([0, -4, 0, -18], 4, WOOD)
      slab(-14, -6, 28, 15, 3, IRON)
      dab([-13, -5, 13, -5, 13, -1, -13, -1], STEEL)
      dab([-13, 5, 13, 5, 13, 8, -13, 8], '#53648c')
      slab(-4, -7.4, 8, 17.6, 1.5, GOLD)
    })
    limb([-20, 18.6, 20, 18.6], 3, '#53648c')
  },
  bubble() {
    oval(0, 0, 20, 20, '#2b9fae')
    dot(0, 0, 17.6, 17.6, '#8ff0e4')
    dab([-17, 4, -10, 0, -4, 5, 3, 0, 9, 5, 16.6, 1, 15.4, 9, 9, 15, 0, 17.6, -9, 15, -15.4, 9], '#1f8fa4')
    stroke([-15, 9, -9, 6, -3, 10, 4, 6, 10, 10, 14, 7.6], 1.4, '#c8fff6')
    // A shot, stuck in it.
    at(1, -5, -0.16, 1, () => {
      shape([-9, -3.6, 3, -3.6, 9, 0, 3, 3.6, -9, 3.6], GOLD)
      dab([-9, 0, 9, 0, 3, 3.6, -9, 3.6], BRASS)
    })
    stroke([-14, -6, -11, -6.4], 1.6, WHITE)
    ring(0, 0, 15.6, 2.2, WHITE, 3.9, 4.9)
    dot(9, -12, 1.8, 1.8, WHITE)
  },
  hook() {
    limb([-19, 15, -14, 7, -17, 0, -10, -2, -4, -9], 3, '#d9b070')
    for (const [x, y] of [[-16, 11], [-16, 3.4], [-13, -1]]) stroke([x - 1.2, y - 1, x + 1.2, y + 1], 1, WOOD)
    at(4, -4, 0.75, 1, () => {
      slab(-3, -13, 6, 20, 2, STEEL)
      dab([0, -12, 2.6, -12, 2.6, 6, 0, 6], IRON)
      for (const d of [-1, 1]) {
        shape([0, 4, d * 7, 5, d * 12, 0, d * 13, -8, d * 17, 2, d * 13, 11, d * 5, 14, 0, 13], STEEL)
        dab([0, 9, d * 6, 10, d * 12, 5, d * 15.6, 1, d * 13, 11, d * 5, 14, 0, 13], IRON)
      }
      oval(0, -14, 4.6, 4.6, GOLD)
      dot(0, -14, 2, 2, INK)
    })
  },
  // ------------------------------------------------ Modes
  // The Turning: fire and water going round each other.
  adventure() {
    oval(0, 0, 21, 21, GOLD)
    dot(0, 0, 18, 18, INK)
    if (inside()) {
      const c = pen.c,
        half = (col: string, deep: string, turn: number) => {
          c.save()
          c.rotate(turn)
          c.beginPath()
          c.arc(0, 0, 16.6, -Math.PI / 2, Math.PI / 2)
          c.arc(0, 8.3, 8.3, Math.PI / 2, -Math.PI / 2, true)
          c.arc(0, -8.3, 8.3, Math.PI / 2, -Math.PI / 2)
          c.closePath()
          c.fillStyle = col
          c.fill()
          c.beginPath()
          c.arc(0, 0, 16.6, -0.5, Math.PI / 2)
          c.arc(0, 2, 12, Math.PI / 2, -0.4, true)
          c.fillStyle = deep
          c.fill()
          c.restore()
        }
      half('#f4712a', '#b83a1c', 0.35)
      half('#23a6d8', '#0f5f98', 0.35 + Math.PI)
    }
    flame(3.4, -7.6, 0.42, '#fff0c8', '#ffd36a', '#f4712a')
    drop(-3.4, 7.8, 0.42, '#e6fbff', WHITE, '#9fe0f6')
  },
  race() {
    // Wings on a runner's shoe.
    for (const [x, y, t, l] of [[-9, -2, -1.25, 15], [-8, -5, -0.95, 18], [-5, -7, -0.6, 17]] as const)
      at(x, y, t, 1, () => {
        shape([-2, 2, -5, -l * 0.5, -2, -l, 3, -l * 0.6, 3, 2], CREAM)
        dab([1, 2, 1, -l * 0.7, 3, -l * 0.6, 3, 2], '#d9b48c')
      })
    shape([-8, -7, 4, -10, 7, -1, 16, 2, 21, 8, 20, 13, -12, 13, -12, 2], '#21a7c8')
    dab([-8, -7, -3, -8.2, -4, 12, -12, 13, -12, 2], '#0f6a96')
    dab([10, 0, 16, 2, 21, 8, 20, 10, 12, 8], CREAM)
    shape([-10, -9, 4, -12.6, 6, -7, -9, -3], GOLD)
    slab(-14, 11, 36, 7, 3, INK)
    dab([-12, 12, 21, 12, 21, 14.4, -12, 14.4], '#ff7a3c')
    stroke([-1, -1.6, 4, -3.4], 1.7, WHITE)
    stroke([0, 3, 7, 0.4], 1.7, WHITE)
    for (const [x, y, l] of [[-21, 17, 5], [-20, 7, 4]]) limb([x, y, x + l, y], 2, GOLD)
  },
  story() {
    book()
    // Mount Hollowhorn stands up out of the pages.
    shape([-15, 5, -9, -8, -6, -5, -4, -16, -8, -21, 0, -17, 8, -21, 4, -16, 6, -5, 9, -8, 15, 5, 0, 10], '#4a4f8c')
    dab([0, -17, 8, -21, 4, -16, 6, -5, 9, -8, 15, 5, 0, 10, 2, -3], '#2b2d5e')
    dab([-4, -16, 0, -17, 4, -16, 5, -9, 2, -11, 0, -7, -2, -10, -5, -8], WHITE)
    dab([-3, 1, 0, -2.4, 3, 1, 2, 4, -2, 4], GOLD)
    shape([11, 11, 16, 11.6, 16, 20, 13.5, 17.6, 11, 20], '#e0304a')
  },
  arena() {
    mask(true)
    mask(false)
    // The two halves meet on a split of gold.
    shape([1, -21, -3, -8, 2, -5, -2, 6, 1.6, 9, -1, 21, 5, 7, 1.4, 4, 5, -7, 0.6, -10, 4, -20], GOLD)
    dab([3, -18, 0.6, -10, 5, -7, 1.4, 4, 5, 7, 0.4, 17, 3, 8, 0, 5, 3.4, -6, -0.6, -9], BRASS)
  },
  // ------------------------------------------------ Ways to play
  bots: () => bot(),
  duel() {
    for (const [x, col, dark, mark] of [[-11, '#f9802b', '#b83a1c', '#d5303c'], [11, '#2f7fe0', '#1d4796', '#2b6fd8']] as const)
      at(x, 2, 0, 1, () => {
        shape([-10, 18, -9, 8, -4, 5, 4, 5, 9, 8, 10, 18], col)
        dab([-10, 18, -9, 8, -4, 5, -3, 18], dark)
        oval(0, -3, 9.6, 9.6, col)
        dot(-Math.sign(x), -1, 6.8, 6.6, CREAM)
        dab([-Math.sign(x) * 1 - 2, -7.4, -Math.sign(x) * 1 + 2, -7.4, -Math.sign(x), -3.6], mark)
        dot(-Math.sign(x) * 1 - 2.6, -0.6, 1.3, 1.9, INK)
        dot(-Math.sign(x) * 1 + 2.8, -0.6, 1.3, 1.9, INK)
      })
    shape([3, -21, -5, -8, 0, -8, -3, 2, 6, -11, 1, -11], GOLD)
  },
  online() {
    oval(0, 0, 19, 19, '#2184c0')
    dab([-15, -10, -7, -17, 2, -17, 4, -9, -2, -5, -4, 2, -11, 1, -17, -4], '#4fd08a')
    dab([5, 1, 14, -4, 18, 2, 14, 12, 6, 16, 4, 8], '#4fd08a')
    ring(0, 0, 17, 2, '#8fe0ff', 3.4, 4.8)
    limb([-14, 12, 0, -3, 15, -10], 2, GOLD)
    for (const [x, y, col] of [[-14, 12, '#ff8a4a'], [0, -3, CREAM], [15, -10, '#7fe9ff']] as const) oval(x, y, 4.2, 4.2, col)
  },
  range() {
    limb([-9, 12, -14, 20], 3.4, WOOD)
    limb([9, 12, 14, 20], 3.4, WOOD)
    oval(0, -1, 18, 18, CREAM)
    dot(0, -1, 14.4, 14.4, '#e0304a')
    dot(0, -1, 10, 10, CREAM)
    dot(0, -1, 5.8, 5.8, '#e0304a')
    limb([1, -2, 15, -14], 2.6, WOOD)
    shape([12, -15, 17, -20, 21, -19, 20, -15, 15, -11], '#58e0d0')
  },
  classic() {
    shape([-17, -18, 17, -18, 15, 3, 8, 12, 0, 20, -8, 12, -15, 3], BRASS)
    dab([-13, -14, 13, -14, 11.4, 2, 6, 9, 0, 15, -6, 9, -11.4, 2], '#3a2568')
    dab([0, -14, 13, -14, 11.4, 2, 6, 9, 0, 15], '#271748')
    shape(radial(5, 9.6, 4.4, 0, 0, -2), GOLD)
    dab([0, -11.6, 2.6, -5, 9, -5, 3.6, -1, 5.4, 6, 0, 2], BRASS)
  },
  party() {
    for (const [x, y, k, col, dark] of [[-12, 1, 0.8, '#b4243e', '#701329'], [12, 1, 0.8, '#3458cf', '#1f3187'], [0, -3, 1, '#ffb92e', '#cf7a1a']] as const)
      at(x, y, 0, k, () => {
        shape([-11, 20, -10, 8, -5, 4, 5, 4, 10, 8, 11, 20], col)
        dab([-11, 20, -10, 8, -5, 4, -3, 20], dark)
        oval(0, -4, 9.4, 9.4, col)
        dot(0.6, -2, 6.6, 6.4, CREAM)
        dot(-2, -2.4, 1.2, 1.8, INK)
        dot(3.4, -2.4, 1.2, 1.8, INK)
      })
  },
  solo() {
    shape([-15, 20, -13, 8, -6, 4, 6, 4, 13, 8, 15, 20], '#22b3bd')
    dab([-15, 20, -13, 8, -6, 4, -3, 20], '#0d7288')
    stroke([-6, 7, 0, 10, 6, 7], 2, GOLD)
    oval(0, -6, 12.6, 12.6, '#22b3bd')
    dab([-12, -5, -8, -15, -3, -18, -7, -5, -6, 4], '#0d7288')
    dot(1, -4, 8.8, 8.4, CREAM)
    dot(-2.4, -4.4, 1.5, 2.3, INK)
    dot(4.6, -4.4, 1.5, 2.3, INK)
    stroke([-0.6, 0.4, 1, 1.6, 2.8, 0.4], 1.3, INK)
  },
  // ------------------------------------------------ Rules
  rounds: () => crown(),
  time: () => hourglass(),
  fighters: () => art.duel(),
  map() {
    shape([-20, -12, -7, -17, 7, -12, 20, -17, 20, 12, 7, 17, -7, 12, -20, 17], '#f0d6a0')
    dab([-7, -17, 7, -12, 7, 17, -7, 12], '#d9b272')
    dab([-20, 4, -12, 1, -7, 4, -7, 12, -20, 17], '#58b88a')
    dab([20, -17, 20, -6, 13, -4, 7, -8, 7, -12], '#4aa7dc')
    for (const [x, y] of [[-14, -6], [-9, -2], [-3, 1], [3, 3]]) dot(x, y, 1.3, 1.3, '#8a4a2a')
    stroke([7, 3, 14, 10], 2.8, '#e0304a')
    stroke([14, 3, 7, 10], 2.8, '#e0304a')
  },
  powers: () => art.over(),
  monsters() {
    shape([-16, -6, -21, -19, -9, -14, 0, -17, 9, -14, 21, -19, 16, -6, 17, 7, 9, 16, -9, 16, -17, 7], '#3b3568')
    dab([0, -17, 9, -14, 21, -19, 16, -6, 17, 7, 9, 16, 0, 16, 8, 2], '#251f4a')
    dab([-13, -5, -3, -1, -4, 4, -11, 3], '#ffe04a')
    dab([13, -5, 3, -1, 4, 4, 11, 3], '#ffe04a')
    dot(-7, 1, 1.1, 2.4, INK)
    dot(7, 1, 1.1, 2.4, INK)
    shape([-11, 7, 11, 7, 8, 14, -8, 14], INK)
    for (const x of [-9, -4.5, 0, 4.5]) dab([x, 7.4, x + 4.4, 7.4, x + 2.2, 12], WHITE)
  },
  hazards() {
    shape([-20, 18, -11, 4, 11, 4, 20, 18], '#5a3a4a')
    dab([0, 4, 11, 4, 20, 18, 4, 18], '#3a2434')
    dab([-7, 4, 7, 4, 9, 11, 4, 9, 2, 15, -2, 9, -7, 12], '#ff7a2e')
    flame(0, -5, 0.95)
    for (const [x, y] of [[-15, -8], [15, -11], [12, 0]]) oval(x, y, 2.2, 2.2, '#ffa12e')
  },
  healing() {
    slab(-5, -20, 10, 8, 2, WOOD)
    shape([-5, -13, 5, -13, 5, -6, 14, 3, 15, 12, 9, 19, -9, 19, -15, 12, -14, 3, -5, -6], '#d8f6ff')
    dab([-12, 4, 12, 4, 13, 12, 8, 17, -8, 17, -13, 12], '#f0476a')
    dab([2, 4, 12, 4, 13, 12, 8, 17, 2, 17], '#b8264c')
    dab([0, 15, -5.6, 10, -5, 7, -2.4, 6.4, 0, 8.6, 2.4, 6.4, 5, 7, 5.6, 10], WHITE)
    stroke([-9, 1, -5, -3.6], 2, WHITE)
    slab(-7, -14, 14, 4, 1.6, GOLD)
  },
  boxes() {
    shape([-19, -4, -16, -14, 16, -14, 19, -4], '#8a5ae0')
    dab([-17, -7, -15, -13, 15, -13, 17, -7], '#b18cf6')
    slab(-19, -5, 38, 23, 2.5, '#5a34a8')
    dab([-18, 9, 18, 9, 18, 17, -18, 17], '#3c1f7c')
    for (const x of [-19, 12]) {
      slab(x, -5, 7, 23, 1.5, GOLD)
      dab([x + 4, -4, x + 6.4, -4, x + 6.4, 17, x + 4, 17], BRASS)
    }
    // The mark is a swirl with a dot, as on every box that falls.
    oval(0, 4, 7.4, 7.4, CREAM)
    stroke([-2.6, 2, -2, -0.4, 1, -1, 2.8, 1, 2, 3, 0, 4.4, 0, 6], 2.1, '#5a34a8')
    dot(0, 8.7, 1.3, 1.3, '#5a34a8')
  },
  bonuses() {
    at(0, 0, 0.6, 1, () => {
      shape([0, -22, 8, -12, 9, 0, 5, 10, 0, 14, -5, 10, -9, 0, -8, -12], '#58d6b0')
      dab([0, -22, 8, -12, 9, 0, 5, 10, 0, 14], '#2a9a86')
      limb([0, 20, 0, -12], 1.8, CREAM)
      for (const y of [-8, -2, 4]) {
        stroke([0, y + 3, -6, y - 1], 1.1, '#b8ffe6')
        stroke([0, y + 3, 6, y - 1], 1.1, '#8ff0d2')
      }
    })
    shape(radial(4, 7, 2.4, 0, 14, -13), '#ffe98a')
    shape(radial(4, 5, 1.8, 0, -15, 11), '#ffe98a')
  },
  moments() {
    // Something is about to happen: a bell with a crack of light.
    shape(radial(8, 21, 15.4, 0), '#e0304a')
    dab(radial(8, 16.6, 13, 0), '#ff6f5a')
    oval(0, 12, 4, 4, BRASS)
    shape([-12, 10, -9, 5, -8, -6, -3, -12, 3, -12, 8, -6, 9, 5, 12, 10], GOLD)
    dab([3, -12, 8, -6, 9, 5, 12, 10, 3, 10, 4, 0], BRASS)
    oval(0, -13, 2.8, 2.8, GOLD)
    stroke([-5, -5, -6, 4], 2, '#fff3c0')
  },
  // ------------------------------------------------ Settings
  sound() {
    limb([-15, -17, -7, -7], 3, WOOD)
    limb([15, -17, 7, -7], 3, WOOD)
    shape([-17, -4, 17, -4, 15, 14, 8, 19, -8, 19, -15, 14], '#c8323c')
    dab([3, -4, 17, -4, 15, 14, 8, 19, 3, 19], '#8c1c2c')
    for (const x of [-12, -4, 4]) stroke([x, 0, x + 4, 15, x + 8, 0], 1.7, GOLD)
    oval(0, -4, 17, 6, CREAM)
    dot(0, -3.6, 12, 3.6, '#ecd2aa')
  },
  display() {
    slab(-21, -16, 42, 29, 4, BRASS)
    slab(-17, -12.4, 34, 21.6, 2, '#1a2a5c')
    dot(8, -5, 4.6, 4.6, '#ffe9a8')
    dab([-16, 8.6, -16, 2, -9, -5, -3, 2, 2, -2, 10, 8.6], '#2f8fa8')
    dab([-4, 8.6, 4, 2, 16, 5, 16, 8.6], '#1f6a88')
    slab(-10, 15, 20, 5, 2, GOLD)
  },
  game() {
    shape([-13, -9, 13, -9, 20, 2, 21, 12, 15, 16, 8, 8, -8, 8, -15, 16, -21, 12, -20, 2], '#6a4bd0')
    dab([0, -9, 13, -9, 20, 2, 21, 12, 15, 16, 8, 8, 0, 8], '#4a2fa0')
    dab([-13, -5, -9.4, -5, -9.4, -1.6, -6, -1.6, -6, 2, -9.4, 2, -9.4, 5.4, -13, 5.4, -13, 2, -16.4, 2, -16.4, -1.6, -13, -1.6], CREAM)
    for (const [x, y, col] of [[11, -4, '#ffd36a'], [15, 0.4, '#ff6a6a'], [7, 0.4, '#58e0d0'], [11, 4.6, '#8ff07a']] as const) dot(x, y, 2.1, 2.1, col)
    slab(-3, -14, 6, 6, 2, GOLD)
  },
  view() {
    shape([-22, 0, -12, -11, 0, -14, 12, -11, 22, 0, 12, 11, 0, 14, -12, 11], CREAM)
    oval(0, 0, 10, 10, '#2f86e0')
    dot(0, 0, 5, 5, INK)
    dot(-3, -3.4, 2.2, 2.2, WHITE)
    for (const a of [0, 1.57, 3.14, 4.71]) stroke([Math.cos(a) * 6, Math.sin(a) * 6, Math.cos(a) * 13, Math.sin(a) * 13], 1.8, '#ff5a5a')
  },
  controls() {
    key(0, -9, 15, () => dab([0, -14, 4.6, -8, -4.6, -8], INK))
    key(-15.4, 9, 14, () => dab([-20, 7.4, -13, 3.4, -13, 11.4], INK))
    key(0, 9, 14, () => dab([0, 11.4, 4.4, 5, -4.4, 5], INK))
    key(15.4, 9, 14, () => dab([20, 7.4, 13, 3.4, 13, 11.4], INK))
  },
  language() {
    shape([-20, -17, 8, -17, 8, 3, -6, 3, -13, 10, -13, 3, -20, 3], '#ffb92e')
    dab([-20, -2, 8, -2, 8, 3, -6, 3, -13, 10, -13, 3, -20, 3], '#cf7a1a')
    stroke([-12, -2, -7, -13, -2, -2], 2.3, INK)
    stroke([-10, -5.4, -4, -5.4], 1.8, INK)
    shape([-6, -3, 20, -3, 20, 14, 14, 14, 14, 20, 8, 14, -6, 14], '#23a6d8')
    dab([-6, 10, 20, 10, 20, 14, 14, 14, 14, 20, 8, 14, -6, 14], '#0f6a96')
    if (inside()) {
      const c = pen.c
      c.beginPath()
      c.arc(8, 3, 5, 0.3, 2.9)
      c.strokeStyle = WHITE
      c.lineWidth = 2.3
      c.stroke()
      dot(8, 1, 1.4, 1.4, WHITE)
    }
  },
  help() {
    limb([0, -20, 0, -14], 2.4, BRASS)
    slab(-8, -16, 16, 5, 2, GOLD)
    shape([-11, -11, 11, -11, 14, 2, 10, 13, -10, 13, -14, 2], '#ffd88a')
    dab([0, -11, 11, -11, 14, 2, 10, 13, 0, 13], '#f0a640')
    flame(0, 2, 0.5)
    slab(-10, 12, 20, 6, 2, GOLD)
    dab([-9, 15.6, 9, 15.6, 9, 17.4, -9, 17.4], BRASS)
  },
  room() {
    // A gate with a light behind it.
    shape([-18, 19, -18, -4, -12, -15, 0, -20, 12, -15, 18, -4, 18, 19], IRON)
    dab([0, -20, 12, -15, 18, -4, 18, 19, 8, 19, 8, -2], '#55658c')
    shape([-10, 19, -10, -1, -6, -8, 0, -11, 6, -8, 10, -1, 10, 19], '#ffdf8a')
    dab([0, -11, 6, -8, 10, -1, 10, 19, 3, 19], '#ffb54a')
    dab([-3, 19, -3, 7, 0, 3.6, 3, 7, 3, 19], INK)
    oval(0, -15.4, 2.8, 2.8, GOLD)
  },
  join() {
    at(0, 0, -0.75, 1, () => {
      oval(-11, 0, 9.4, 9.4, GOLD)
      dot(-10, 1, 7.4, 7.4, BRASS)
      oval(-11, 0, 4, 4, INK)
      limb([-1, 0, 19, 0], 4.6, GOLD)
      limb([12, 1, 12, 8], 3.6, GOLD)
      limb([18, 1, 18, 9], 3.6, GOLD)
      stroke([0, 1.4, 18, 1.4], 1.4, BRASS)
      stroke([-17, -4, -13, -7], 1.8, '#fff6cf')
    })
  },
  leave() {
    slab(-17, -20, 24, 40, 2.5, WOOD)
    dab([-12, -16, 3, -16, 3, 16, -12, 16], '#2a1a3a')
    dab([-12, -16, -2, -11, -2, 20, -12, 16], '#c98a4a')
    dot(-4.4, 3, 1.5, 1.5, GOLD)
    shape([3, -3, 11, -3, 11, -9, 21, 1, 11, 11, 11, 5, 3, 5], '#58e0a0')
    dab([3, 1, 21, 1, 11, 11, 11, 5, 3, 5], '#2a9a6c')
  },
  shop() {
    shape([-9, -11, 9, -11, 17, 4, 15, 16, 7, 20, -7, 20, -15, 16, -17, 4], '#a8642f')
    dab([2, -11, 9, -11, 17, 4, 15, 16, 7, 20, 2, 20, 8, 6], BARK)
    shape([-10, -18, -3, -15, 0, -20, 4, -15, 10, -18, 8, -9, -8, -9], '#c98a4a')
    slab(-10, -12, 20, 4.6, 2, GOLD)
    oval(0, 5, 6.6, 6.6, GOLD)
    ring(0, 5, 4.6, 1.3, BRASS)
    dab([0, 1.4, 2.6, 5, 0, 8.6, -2.6, 5], BRASS)
  },
  gear: () => gear(0, 0, 20, STEEL, IRON),
  guide: () => {
    book()
    dab([-14, -6, -4, -3.4, -4, -1, -14, -3.6], '#c9a878')
    dab([-14, -1, -4, 1.6, -4, 4, -14, 1.4], '#c9a878')
    flame(9, 0, 0.5)
  },
  weapons() {
    at(0, 0, -0.78, 1, () => {
      limb([-19, 0, 8, 0], 3.4, WOOD)
      shape([6, -3, 9, -13, 20, -10, 22, 0, 20, 10, 9, 13, 6, 3], STEEL)
      dab([6, 0, 22, 0, 20, 10, 9, 13, 6, 3], IRON)
    })
    at(0, 0, -2.36, 1, () => {
      limb([-19, 0, 4, 0], 3.4, BARK)
      shape([2, -5, 22, 0, 2, 5], '#ffd36a')
      dab([2, 0, 22, 0, 2, 5], BRASS)
      slab(-1, -7, 4, 14, 1.5, GOLD)
    })
  },
}
export type Emblem = keyof typeof art
export const powers: Emblem[] = ['shield', 'orb', 'phantom', 'hole', 'frost', 'over', 'prism', 'ember', 'slam', 'bubble', 'hook']
export function drawEmblem(c: Ctx, name: Emblem) {
  const before = pen.c,
    mode = pen.mode
  pen.c = c
  c.save()
  // First one ink line round the whole picture, then the colours.
  try {
    pen.mode = OUTLINE
    art[name]()
    pen.mode = FILL
    art[name]()
  } finally {
    c.restore()
    pen.c = before
    pen.mode = mode
  }
}
const sheets = new Map<string, HTMLCanvasElement>()
function sheet(name: Emblem, size: number) {
  const id = name + size
  let im = sheets.get(id)
  if (!im) {
    im = document.createElement('canvas')
    im.width = im.height = size
    const c = im.getContext('2d')!
    c.translate(size / 2, size / 2)
    c.scale(size / 52, size / 52)
    drawEmblem(c, name)
    sheets.set(id, im)
  }
  return im
}
// On a canvas, size units wide around 0,0.
export const stampEmblem = (c: Ctx, name: Emblem, size: number) => c.drawImage(sheet(name, 128), -size / 2, -size / 2, size, size)
const urls = new Map<Emblem, string>()
// In a page. The picture is made once and then reused.
export function emblem(name: Emblem, cls = '') {
  let url = urls.get(name)
  if (!url) urls.set(name, (url = sheet(name, 160).toDataURL()))
  return '<img class="em' + (cls && ' ' + cls) + '" src="' + url + '" alt="" aria-hidden="true" draggable="false">'
}
