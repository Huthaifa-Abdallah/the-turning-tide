export type Point = [number, number]
export type Block = {
  x: number
  y: number
  w: number
  h: number
  kind: 'ledge' | 'wall' | 'crate' | 'lift' | 'bridge' | 'ice'
  dx: number
  dy: number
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
export type Stage = {
  name: string
  art: number
  tint: string
  starts: Point[]
  items: Point[]
  traps: Point[]
  blocks: Block[]
}
// All coordinates refer to feet. Cyan ledges allow shots and upward jumps.
// Brass lifts carry riders and stop bullets. Masonry and wooden crates are solid.
export const stages: Stage[] = [
  {
    name: 'Sunken Courtyard',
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
export const phaseOf = (t: number, i: number) => (t + i * 127) % 660
export function geometry(map: number, t: number, hazards: boolean, broken: number[]) {
  return stages[map].blocks.map((b, i) => {
    if (broken.includes(i) || (b.kind === 'bridge' && hazards && phaseOf(t, i) >= 500)) return { ...b, w: 0 }
    if (b.kind !== 'lift') return b
    const wave = Math.sin((t * Math.PI) / 150)
    return { ...b, x: b.x + b.dx * wave, y: b.y + b.dy * wave }
  })
}
export const solid = (b: Block) => b.kind === 'wall' || b.kind === 'crate'
export const stops = (b: Block) => b.w > 0 && (solid(b) || b.kind === 'lift' || b.kind === 'ice')
