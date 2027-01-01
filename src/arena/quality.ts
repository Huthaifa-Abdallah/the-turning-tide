import { view } from './palette.ts'

// How much decoration is drawn. None of it changes the match, the hit areas or any warning.
export const qualities = ['Low', 'Medium', 'High', 'Ultra', 'Automatic'] as const
export const AUTO = 4
type Step = { bits: number; most: number; lights: number; echoes: boolean; rings: boolean; swirl: number }
export const steps: Step[] = [
  { bits: 0.3, most: 160, lights: 0, echoes: false, rings: false, swirl: 10 },
  { bits: 0.65, most: 300, lights: 6, echoes: true, rings: true, swirl: 20 },
  { bits: 1, most: 480, lights: 12, echoes: true, rings: true, swirl: 34 },
  { bits: 1.5, most: 700, lights: 18, echoes: true, rings: true, swirl: 52 },
]
// Automatic starts at High and follows the frame time. It goes down after a second of slow frames and up only after ten
// seconds of fast ones. Every time it has to take an increase back, the next one waits twice as long, so a computer at
// the limit settles instead of switching back and forth.
const auto = { level: 2, slow: 0, fast: 0, wait: 10, raised: false }
export const resetAuto = () => Object.assign(auto, { level: 2, slow: 0, fast: 0, wait: 10, raised: false })
export function measure(ms: number, work = 0) {
  if (view.quality !== AUTO || !(ms > 0) || ms > 250) return
  const dt = ms / 1000
  // A long frame counts, and so does one that only just fitted.
  const late = ms > 21 || work > 12
  if (late) {
    auto.slow = Math.min(2, auto.slow + dt)
    auto.fast = Math.max(0, auto.fast - dt * 4)
  } else {
    auto.slow = Math.max(0, auto.slow - dt * 0.5)
    auto.fast += dt
  }
  if (auto.slow > 1 && auto.level > 0) {
    auto.level--
    if (auto.raised) auto.wait = Math.min(160, auto.wait * 2)
    auto.raised = false
    auto.slow = auto.fast = 0
  } else if (auto.fast > auto.wait && auto.level < 3) {
    auto.level++
    auto.raised = true
    auto.slow = auto.fast = 0
  }
}
export const level = () => (view.quality === AUTO ? auto.level : view.quality)
export const fine = () => steps[level()] ?? steps[2]
// Particles to draw for every one in the recipe: the chosen density times what the quality level allows.
export const density = () => (view.particles / 80) * fine().bits
