export type Point = [number, number]
export type Block = {
  x: number
  y: number
  w: number
  h: number
  kind: 'ledge' | 'wall' | 'crate' | 'lift' | 'bridge' | 'ice' | 'swing' | 'frost'
  dx: number
  dy: number
  a?: number // A turn around its own centre. Present on everything that is not level all the time.
  free?: boolean // Moved by rigid.ts. The stage only says where it starts.
  slick?: boolean // Ice underfoot.
  tough?: number // Damage it takes before it breaks.
  hold?: number // The block it hangs on. It goes when that one goes.
  firm?: boolean // Ice that stands as a wall and cannot be walked through.
}
const ledge = (x: number, y: number, w: number, kind: Block['kind'] = 'ledge', h = 16, dx = 0, dy = 0): Block => ({
  x,
  y,
  w,
  h,
  kind,
  dx,
  dy,
})
const wall = (x: number, y: number, w: number, h: number) => ledge(x, y, w, 'wall', h)
const crate = (x: number, y: number) => ledge(x, y - 54, 46, 'crate', 54)
const lift = (x: number, y: number, w: number, dx: number, dy: number) => ledge(x, y, w, 'lift', 20, dx, dy)
const floor = wall(0, 650, 1280, 70)
// Loose crates, 50 to a side, stacked from the ground up.
const tower = (x: number, y: number, n: number): Block[] =>
  Array.from({ length: n }, (_, i) => ({ ...ledge(x - 25, y - 50 * (i + 1), 50, 'crate', 50), free: true, a: 0, tough: 110 }))
const swing = (x: number, y: number, w: number): Block => ({ ...ledge(x, y, w, 'swing', 44), free: true, a: 0 })
const frost = (x: number, y: number, w: number, h: number, tough: number, hold?: number): Block => ({
  ...ledge(x, y, w, 'frost', h),
  tough,
  slick: true,
  ...(hold === undefined ? {} : { hold }),
})
export type Stage = {
  name: string
  art: number
  tint: string
  starts: Point[]
  items: Point[]
  traps: Point[]
  blocks: Block[]
  sky?: Point[] // Weapon spots in open air.
  beasts?: number[] // Which creatures can live here. All of them when missing.
  heart?: Point[] // Where the last circle of overtime closes, by round. The middle when missing.
  wind?: boolean
  wide?: Point // Where supplies may fall, from left to right.
  open?: boolean // Mostly air: a few supplies fall past the platforms.
  brink?: number // Feet below this height are lost. The screen shows the line.
  about: string
}
// All coordinates refer to feet. Cyan ledges allow shots and upward jumps.
// Brass lifts carry riders and stop bullets. Masonry and wooden crates are solid.
export const stages: Stage[] = [
  {
    name: 'Sunken Courtyard',
    about: 'A ruined garden under a great bell.',
    art: 0,
    tint: '#65eed5',
    starts: [
      [90, 650],
      [1190, 650],
      [174, 336],
      [1106, 336],
      [640, 214],
    ],
    items: [
      [510, 360],
      [770, 360],
      [365, 650],
      [915, 650],
      [374, 470],
      [906, 470],
      [640, 534],
    ],
    traps: [
      [278, 650],
      [1002, 650],
    ],
    blocks: [
      floor,
      ledge(65, 336, 240),
      ledge(975, 336, 240),
      ledge(235, 470, 220),
      ledge(825, 470, 220),
      wall(570, 534, 140, 116),
      ledge(482, 360, 316),
      ledge(525, 214, 230),
      crate(455, 650),
      crate(779, 650),
    ],
  },
  {
    name: 'Brassworks',
    about: 'Moving lifts between furnace wheels.',
    art: 1,
    tint: '#ffc469',
    starts: [
      [84, 650],
      [1196, 650],
      [320, 250],
      [960, 250],
      [640, 432],
    ],
    items: [
      [355, 650],
      [925, 650],
      [80, 324],
      [1200, 324],
      [150, 486],
      [1130, 486],
      [640, 270],
    ],
    traps: [
      [535, 650],
      [745, 650],
    ],
    blocks: [
      floor,
      ledge(26, 486, 220),
      ledge(1034, 486, 220),
      ledge(208, 250, 220),
      ledge(852, 250, 220),
      lift(310, 447, 144, 0, 112),
      lift(826, 447, 144, 0, -112),
      ledge(523, 432, 234),
      ledge(568, 270, 144),
      wall(618, 530, 44, 120),
      ledge(20, 324, 120),
      ledge(1140, 324, 120),
      crate(228, 650),
      crate(1006, 650),
    ],
  },
  {
    name: 'Broken Aqueduct',
    about: 'A gap in the floor and high arches.',
    art: 2,
    tint: '#8ad7ff',
    starts: [
      [90, 650],
      [1190, 650],
      [138, 294],
      [1142, 294],
      [640, 386],
    ],
    items: [
      [350, 478],
      [930, 478],
      [640, 208],
      [404, 320],
      [876, 320],
      [640, 566],
    ],
    traps: [
      [298, 650],
      [982, 650],
    ],
    blocks: [
      wall(0, 650, 368, 70),
      wall(912, 650, 368, 70),
      ledge(490, 566, 300),
      ledge(265, 478, 198),
      ledge(817, 478, 198),
      ledge(50, 294, 164),
      ledge(1066, 294, 164),
      ledge(324, 320, 160),
      ledge(796, 320, 160),
      ledge(548, 386, 184),
      ledge(514, 208, 252),
      crate(205, 650),
      crate(1029, 650),
    ],
  },
  {
    name: 'Moonspire',
    about: 'Close ledges around a turning prism.',
    art: 3,
    tint: '#daacff',
    starts: [
      [92, 650],
      [1188, 650],
      [248, 372],
      [1032, 372],
      [640, 198],
    ],
    items: [
      [110, 510],
      [1170, 510],
      [385, 205],
      [895, 205],
      [464, 328],
      [816, 328],
      [640, 490],
    ],
    traps: [
      [370, 650],
      [910, 650],
    ],
    blocks: [
      floor,
      ledge(28, 510, 162),
      ledge(1090, 510, 162),
      ledge(148, 372, 166),
      ledge(966, 372, 166),
      ledge(314, 205, 144),
      ledge(822, 205, 144),
      ledge(570, 198, 140),
      ledge(384, 328, 160),
      ledge(736, 328, 160),
      wall(440, 510, 48, 140),
      wall(792, 510, 48, 140),
      ledge(532, 490, 216),
      crate(618, 650),
    ],
  },
  {
    name: 'Rift Crossing',
    about: 'Lifts carry you over the split floor.',
    art: 4,
    tint: '#ff91bb',
    starts: [
      [100, 650],
      [1180, 650],
      [190, 274],
      [1090, 274],
      [640, 440],
    ],
    items: [
      [261, 650],
      [1019, 650],
      [78, 430],
      [1202, 430],
      [348, 496],
      [932, 496],
      [640, 238],
    ],
    traps: [
      [185, 650],
      [1095, 650],
    ],
    blocks: [
      wall(0, 650, 450, 70),
      wall(830, 650, 450, 70),
      ledge(240, 496, 200),
      ledge(840, 496, 200),
      ledge(80, 274, 220),
      ledge(980, 274, 220),
      ledge(552, 440, 176),
      ledge(560, 238, 160),
      lift(358, 370, 126, 52, 0),
      lift(796, 370, 126, -52, 0),
      lift(546, 594, 188, 95, 0),
      ledge(16, 430, 124),
      ledge(1140, 430, 124),
      crate(320, 650),
      crate(914, 650),
    ],
  },
  {
    name: 'Collapsing Hall',
    about: 'Bridges that give way beneath you.',
    art: 5,
    tint: '#fba97e',
    starts: [
      [98, 650],
      [1182, 650],
      [234, 252],
      [1046, 252],
      [640, 348],
    ],
    items: [
      [144, 492],
      [1136, 492],
      [334, 650],
      [946, 650],
      [340, 438],
      [940, 438],
      [640, 540],
    ],
    traps: [
      [210, 650],
      [1070, 650],
    ],
    blocks: [
      wall(0, 650, 500, 70),
      wall(780, 650, 500, 70),
      ledge(500, 650, 280, 'bridge'),
      ledge(74, 492, 140),
      ledge(1066, 492, 140),
      ledge(250, 438, 180),
      ledge(850, 438, 180),
      ledge(134, 252, 200),
      ledge(946, 252, 200),
      ledge(530, 348, 220),
      ledge(526, 540, 228),
      ledge(390, 214, 170, 'bridge'),
      ledge(720, 214, 170, 'bridge'),
      crate(391, 650),
      crate(843, 650),
    ],
  },
]
stages.push(
  {
    name: 'The Crumbling Bastion',
    about: 'Four towers of loose crates. Push them, shoot them, bring them down.',
    art: 6,
    tint: '#d9b36a',
    starts: [
      [75, 630],
      [1205, 630],
      [400, 630],
      [880, 630],
      [640, 330],
    ],
    items: [
      [262, 630],
      [1018, 630],
      [570, 630],
      [710, 630],
      [320, 430],
      [960, 430],
    ],
    traps: [],
    blocks: [
      wall(35, 630, 250, 90),
      wall(355, 630, 250, 90),
      wall(675, 630, 250, 90),
      wall(995, 630, 250, 90),
      ledge(272, 430, 96),
      ledge(912, 430, 96),
      ledge(585, 330, 110),
      ...tower(195, 630, 4),
      ...tower(480, 630, 7),
      ...tower(800, 630, 6),
      ...tower(1085, 630, 5),
    ],
  },
  {
    name: 'The Crimson Abyss',
    about: 'Two platforms on chains and nothing between them. They swing under your weight.',
    art: 7,
    tint: '#d8506a',
    starts: [
      [100, 470],
      [1180, 470],
      [380, 470],
      [900, 470],
      [240, 470],
    ],
    items: [
      [245, 336],
      [1035, 336],
      [410, 330],
      [870, 330],
      [548, 420],
      [732, 420],
      [640, 372],
    ],
    sky: [
      [245, 336],
      [1035, 336],
      [410, 330],
      [870, 330],
      [548, 420],
      [732, 420],
      [640, 372],
    ],
    traps: [],
    beasts: [1],
    heart: [
      [245, 430],
      [1035, 430],
    ],
    wind: true,
    blocks: [swing(70, 470, 350), swing(860, 470, 350)],
  },
  {
    name: 'The Shattered Glacier',
    about: 'Slippery ground and ice that cracks. The cover does not last.',
    art: 8,
    tint: '#8fd6dc',
    starts: [
      [130, 650],
      [1150, 650],
      [138, 404],
      [1142, 404],
      [640, 530],
    ],
    items: [
      [290, 650],
      [990, 650],
      [510, 300],
      [770, 300],
      [410, 650],
      [870, 650],
      [530, 650],
      [750, 650],
    ],
    traps: [],
    blocks: [
      { ...wall(64, 650, 1152, 70), slick: true },
      frost(8, 190, 56, 180, 210),
      frost(8, 370, 56, 180, 210),
      frost(8, 550, 56, 170, 230),
      frost(1216, 190, 56, 180, 210),
      frost(1216, 370, 56, 180, 210),
      frost(1216, 550, 56, 170, 230),
      frost(64, 404, 148, 24, 120, 2),
      frost(1068, 404, 148, 24, 120, 5),
      frost(600, 530, 80, 120, 150),
      frost(456, 300, 108, 54, 75),
      frost(716, 300, 108, 54, 75),
    ],
  },
  {
    name: 'The Solar Executioner',
    about: 'An ancient cannon charges, warns and fires. Watch the line on the floor.',
    art: 9,
    tint: '#f0a23c',
    starts: [
      [90, 650],
      [1190, 650],
      [418, 452],
      [862, 452],
      [242, 544],
    ],
    items: [
      [380, 650],
      [900, 650],
      [520, 650],
      [760, 650],
      [1038, 544],
      [640, 500],
    ],
    sky: [[640, 500]],
    traps: [],
    blocks: [
      wall(0, 650, 600, 70),
      wall(680, 650, 600, 70),
      wall(214, 544, 56, 106),
      wall(1010, 544, 56, 106),
      ledge(356, 452, 124),
      ledge(800, 452, 124),
      { ...wall(500, 164, 280, 34), a: 0.055 },
    ],
  },
)
// Arena 4.0. What these stages do by themselves is in traps.ts.
const slab = (x: number, y: number, w: number, h = 34) => wall(x, y, w, h)
// A thick tilted wall whose upper or lower face runs exactly from one point to another. The left point comes first.
function ramp([x0, y0]: Point, [x1, y1]: Point, h: number, under = false): Block {
  const w = Math.hypot(x1 - x0, y1 - y0),
    a = Math.atan2(y1 - y0, x1 - x0),
    side = under ? -1 : 1,
    cx = (x0 + x1) / 2 - Math.sin(a) * (h / 2) * side,
    cy = (y0 + y1) / 2 + Math.cos(a) * (h / 2) * side
  return { ...wall(cx - w / 2, cy - h / 2, w, h), a }
}
stages.push(
  {
    name: 'Volcano Core',
    about: 'Lava bursts up every six seconds. Watch for the glow.',
    art: 10,
    tint: '#ff8a3c',
    starts: [
      [220, 410],
      [1060, 410],
      [545, 506],
      [735, 506],
      [110, 620],
      [1170, 620],
      [320, 410],
      [960, 410],
    ],
    items: [],
    traps: [],
    beasts: [1],
    heart: [[640, 470]],
    wide: [50, 1230],
    blocks: [
      slab(120, 410, 290, 44),
      slab(870, 410, 290, 44),
      { ...ledge(480, 506, 320), h: 30 },
      wall(0, 620, 300, 100),
      wall(980, 620, 300, 100),
      ledge(560, 292, 160),
    ],
  },
  {
    name: 'Laser Trap',
    about: 'Two floors and a deadly beam every five seconds.',
    art: 11,
    tint: '#ff5a3c',
    starts: [
      [120, 610],
      [1160, 610],
      [130, 400],
      [1150, 400],
      [560, 610],
      [720, 610],
      [640, 400],
    ],
    items: [],
    traps: [],
    beasts: [0, 1],
    heart: [[640, 560]],
    wide: [60, 1220],
    blocks: [
      wall(0, 72, 40, 648),
      wall(1240, 72, 40, 648),
      wall(40, 610, 290, 110),
      wall(430, 610, 420, 110),
      wall(950, 610, 290, 110),
      slab(40, 400, 190, 24),
      slab(370, 400, 540, 24),
      slab(1050, 400, 190, 24),
      ledge(236, 250, 130),
      ledge(914, 250, 130),
      ledge(575, 244, 130),
      ledge(250, 508, 110),
      ledge(920, 508, 110),
    ],
  },
  {
    name: 'Abyssal Gap',
    about: 'Five small platforms and nothing below them.',
    art: 12,
    tint: '#9a7bff',
    starts: [
      [230, 520],
      [1050, 520],
      [640, 440],
      [420, 300],
      [860, 300],
    ],
    items: [],
    traps: [],
    beasts: [1],
    heart: [[640, 420]],
    wide: [150, 1130],
    open: true,
    brink: 712,
    blocks: [slab(165, 520, 130, 52), slab(985, 520, 130, 52), slab(572, 440, 136, 52), slab(360, 300, 120, 46), slab(800, 300, 120, 46)],
  },
  {
    name: 'The Hourglass',
    about: 'Everything slides to the narrow middle.',
    art: 13,
    tint: '#e0a94a',
    starts: [
      [150, 650],
      [1130, 650],
      [212, 200],
      [1068, 200],
      [640, 252],
      [420, 650],
      [860, 650],
    ],
    items: [],
    traps: [],
    beasts: [1, 2],
    heart: [[640, 500]],
    wide: [150, 1130],
    blocks: [
      wall(0, 650, 1280, 70),
      ramp([-40, 186], [526, 410], 74),
      ramp([754, 410], [1320, 186], 74),
      ramp([-40, 648], [526, 440], 74, true),
      ramp([754, 440], [1320, 648], 74, true),
      wall(0, 330, 290, 166),
      wall(990, 330, 290, 166),
      wall(440, 412, 90, 28),
      wall(750, 412, 90, 28),
      ledge(560, 252, 160),
      ledge(154, 200, 116),
      ledge(1010, 200, 116),
      ledge(575, 528, 130),
    ],
  },
  {
    name: 'Vertical Arena',
    about: 'Four floors in a zigzag above a burning line.',
    art: 14,
    tint: '#4aa8ff',
    starts: [
      [330, 600],
      [950, 214],
      [950, 472],
      [330, 344],
      [700, 600],
      [560, 214],
      [600, 472],
      [700, 344],
    ],
    items: [],
    traps: [],
    beasts: [1],
    heart: [[640, 408]],
    wide: [270, 1010],
    blocks: [
      wall(0, 72, 250, 648),
      wall(1030, 72, 250, 648),
      slab(250, 600, 600, 24),
      slab(430, 472, 600, 24),
      slab(250, 344, 600, 24),
      slab(430, 214, 600, 24),
    ],
  },
)
export const phaseOf = (t: number, i: number) => (t + i * 127) % 660
export function geometry(map: number, t: number, hazards: boolean, broken: number[]) {
  return stages[map].blocks.map((b, i) => {
    if (broken.includes(i) || (b.kind === 'bridge' && hazards && phaseOf(t, i) >= 500)) return { ...b, w: 0 }
    if (b.kind !== 'lift') return b
    const wave = Math.sin((t * Math.PI) / 150)
    return { ...b, x: b.x + b.dx * wave, y: b.y + b.dy * wave }
  })
}
export const solid = (b: Block) => b.firm === true || b.kind === 'wall' || b.kind === 'crate' || b.kind === 'frost' || b.kind === 'swing'
// Where a weapon may wait: on a surface that stays, or at a marked spot in the air.
export function perch(map: number, blocks: Block[], x: number, y: number) {
  if (stages[map].sky?.some(([a, b]) => a === x && b === y)) return true
  return stages[map].blocks.some((p, i) => {
    const b = blocks[i]
    if (!b?.w || p.y !== y || x <= p.x + 14 || x >= p.x + p.w - 14) return false
    return p.kind === 'swing' || (!p.free && p.a === undefined && !['lift', 'bridge', 'crate'].includes(p.kind))
  })
}
export const stops = (b: Block) => b.w > 0 && (solid(b) || b.kind === 'lift' || b.kind === 'ice')
