import { colors } from './model.ts'

// Every colour the Arena uses to say something lives here, by meaning. Nothing in the background may be brighter or
// more saturated than what stands in front of it, and one colour never means two things.
export const palette = {
  ink: '#0b1024',
  text: '#fff3d4',
  gold: '#ffda83',
  danger: '#ff5472', // Will hurt.
  caution: '#ffb347', // Is about to.
  heal: '#63ffd2',
  power: '#ffe27a',
  dust: '#b9c6e2',
} as const
export type Theme = {
  file: string // Painted backdrop. Empty when the stage draws its own.
  veil: string // Laid over the backdrop to push it back.
  tone: string
  deep: string
  edge: string // The line a fighter can stand on.
  dust: string
  glow: string
  spot: [number, number, number]
  mid: string
  air: 'motes' | 'sand' | 'leaves' | 'snow' | 'sparks' | 'embers' | 'dust' | 'rise'
}
const painted = (file: string, tone: string, deep: string, edge: string, glow: string, spot: [number, number, number], mid: string): Theme => ({
  file,
  veil: '#0a1430a8',
  tone,
  deep,
  edge,
  dust: '#aab6d0',
  glow,
  spot,
  mid,
  air: 'motes',
})
export const themes: Theme[] = [
  painted('temple', '#1d3348', '#16283a', '#dfe7f5', '#2affc8', [320, 130, 150], '#06374666'),
  painted('realms', '#37283b', '#2a1e30', '#f0dcd2', '#ff7a2a', [320, 161, 170], '#531d3450'),
  painted('realms', '#1b3454', '#142843', '#dfe7f5', '#7ff2ff', [318, 210, 160], '#12427055'),
  painted('eclipse', '#2e2849', '#221e3a', '#e4dff5', '#a99bff', [320, 163, 170], '#43217563'),
  painted('eclipse', '#2b2145', '#201936', '#efdff0', '#ff5ab4', [320, 190, 190], '#42073777'),
  painted('temple', '#3a2939', '#2c1f2e', '#f2e2d4', '#ffb04a', [320, 130, 170], '#49132d88'),
  { file: '', veil: '', tone: '#5b5233', deep: '#433b25', edge: '#d8bd77', dust: '#cdb37a', glow: '#d9b36a', spot: [0, 0, 0], mid: '', air: 'sand' },
  { file: '', veil: '', tone: '#3b4250', deep: '#2a303c', edge: '#b9485a', dust: '#8b93a6', glow: '#d8506a', spot: [0, 0, 0], mid: '', air: 'leaves' },
  { file: '', veil: '', tone: '#3f7f8f', deep: '#2b5c6e', edge: '#eef6fb', dust: '#e3eef6', glow: '#8fd6dc', spot: [0, 0, 0], mid: '', air: 'snow' },
  { file: '', veil: '', tone: '#1b2233', deep: '#121826', edge: '#b98a4a', dust: '#9aa3b5', glow: '#f0a23c', spot: [0, 0, 0], mid: '', air: 'sparks' },
  { file: '', veil: '', tone: '#39262b', deep: '#26181d', edge: '#f2a66b', dust: '#c49a8a', glow: '#ff7a2a', spot: [0, 0, 0], mid: '', air: 'embers' },
  { file: '', veil: '', tone: '#232c42', deep: '#171e30', edge: '#86b4d8', dust: '#8fa0bd', glow: '#ff5a3c', spot: [0, 0, 0], mid: '', air: 'dust' },
  { file: '', veil: '', tone: '#3b3265', deep: '#272148', edge: '#cdb8ff', dust: '#b0a4d6', glow: '#9a7bff', spot: [0, 0, 0], mid: '', air: 'dust' },
  { file: '', veil: '', tone: '#4a3a33', deep: '#32261f', edge: '#edc372', dust: '#d8b47a', glow: '#e0a94a', spot: [0, 0, 0], mid: '', air: 'dust' },
  { file: '', veil: '', tone: '#20385a', deep: '#14253f', edge: '#8fd0ff', dust: '#a3bcd9', glow: '#4aa8ff', spot: [0, 0, 0], mid: '', air: 'rise' },
]
// Fighters. The second set keeps apart for red-, green- and blue-blind players. Shapes above each fighter repeat it.
const usual = [...colors],
  safe = ['#ffa62b', '#4db8ff', '#f6f1ff', '#12d6a3', '#f7ea48']
export const aimColors = ['#fff3d4', '#6dfcff', '#8dff7a', '#ffe14d', '#ff8ad8', '#ff6a5e'] as const

export const looks = ['Precision', 'Classic', 'Tactical', 'Minimal', 'High Contrast'] as const
export type Aim = { look: number; size: number; gap: number; color: number; line: number; dot: boolean; hits: boolean; adapt: boolean; alpha: number }
export const aims: Omit<Aim, 'look'>[] = [
  { size: 13, gap: 6, color: 0, line: 2, dot: true, hits: true, adapt: true, alpha: 100 },
  { size: 15, gap: 11, color: 0, line: 2, dot: true, hits: true, adapt: false, alpha: 100 },
  { size: 19, gap: 8, color: 2, line: 2, dot: false, hits: true, adapt: true, alpha: 100 },
  { size: 5, gap: 0, color: 0, line: 2, dot: true, hits: false, adapt: false, alpha: 90 },
  { size: 18, gap: 6, color: 3, line: 4, dot: true, hits: true, adapt: true, alpha: 100 },
]
export type View = {
  quality: number // Low to Ultra, or 4 for automatic. See quality.ts.
  particles: number
  outline: number
  flashes: boolean
  vision: boolean
  bars: boolean
  values: boolean // Health as a number next to the bar.
  vignette: boolean // Warm screen edge when hit.
  numbers: boolean // Damage numbers.
  tinted: boolean // Impacts and defeats in the colours of the fighter.
  deaths: boolean // The large effect of a defeat.
  ready: boolean // A short sound when the ability is back.
}
export const standard: View = { quality: 4, particles: 80, outline: 100, flashes: true, vision: false, bars: true, values: false, vignette: true, numbers: true, tinted: true, deaths: true, ready: true }
export const switches = ['flashes', 'vision', 'bars', 'values', 'vignette', 'numbers', 'tinted', 'deaths', 'ready'] as const
export const aim: Aim = { look: 0, ...aims[0] }
export const view: View = { ...standard }
const KEY = 'tide-arena-view'
export function dress() {
  ;(view.vision ? safe : usual).forEach((v, i) => (colors[i] = v))
}
const within = (v: unknown, min: number, max: number, d: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : d)
export function load() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '{}')
    const a = v.aim || {},
      b = v.view || {}
    aim.look = within(a.look, -1, looks.length - 1, 0)
    aim.size = within(a.size, 3, 40, aim.size)
    aim.gap = within(a.gap, 0, 24, aim.gap)
    aim.color = Math.round(within(a.color, 0, aimColors.length - 1, aim.color))
    aim.line = within(a.line, 1, 6, aim.line)
    aim.alpha = within(a.alpha, 30, 100, aim.alpha)
    for (const k of ['dot', 'hits', 'adapt'] as const) if (typeof a[k] === 'boolean') aim[k] = a[k]
    view.particles = within(b.particles, 0, 100, view.particles)
    view.outline = within(b.outline, 0, 200, view.outline)
    view.quality = Math.round(within(b.quality, 0, 4, view.quality))
    for (const k of switches) if (typeof b[k] === 'boolean') view[k] = b[k]
  } catch {}
  dress()
}
export function keep() {
  dress()
  try {
    localStorage.setItem(KEY, JSON.stringify({ aim, view }))
  } catch {}
}
