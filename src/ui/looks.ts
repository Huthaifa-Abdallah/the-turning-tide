import { placeOf, sideOf } from '../cast.ts'
import { hero, type Pose } from '../heroes.ts'
import { arm, grips } from '../arena/gear.ts'
import { FILL, OUTLINE, pen } from '../arena/pen.ts'

// The living pictures inside the windows. A canvas with data-look shows one champion in one outfit, a canvas with
// data-arms shows weapons. Only the chosen one and the one under the pointer move, the others are drawn once.
export const look = (code: number, cls = '') => `<canvas class="look ${cls}" data-look="${code}" aria-hidden="true"></canvas>`
export const arms = (guns: number[]) => `<canvas class="arms" data-arms="${guns.join()}" width="300" height="112" aria-hidden="true"></canvas>`
const done = new WeakMap<HTMLCanvasElement, string>()
// How a champion holds themselves for a moment after being chosen.
let chosen = { code: -1, at: -1e9 }
export const greet = (code: number, now = performance.now()) => (chosen = { code, at: now })

function size(v: HTMLCanvasElement) {
  const k = Math.min(2, devicePixelRatio || 1),
    w = Math.round(v.clientWidth * k),
    h = Math.round(v.clientHeight * k)
  if (!w || !h) return false
  if (v.width !== w || v.height !== h) {
    v.width = w
    v.height = h
  }
  return true
}
function figure(v: HTMLCanvasElement, now: number, moving: boolean) {
  const c = v.getContext('2d')!,
    code = Number(v.dataset.look),
    side = sideOf(code),
    full = v.classList.contains('full'),
    // A whole figure with its hat is about 92 high. A card shows head and shoulders.
    k = full ? Math.min(v.height / 100, v.width / 84) : Math.min(v.height / 62, v.width / 74),
    f = (now - chosen.at) / 520,
    hop = full && moving && chosen.code === code && f < 1,
    up = hop ? Math.sin(f * Math.PI) : 0
  c.setTransform(1, 0, 0, 1, 0, 0)
  c.clearRect(0, 0, v.width, v.height)
  c.setTransform(side ? -k : k, 0, 0, k, v.width / 2, full ? v.height - 10 * k - up * 13 * k : v.height + 15 * k)
  const pose: Pose = hop ? { ground: false, v: (f - 0.5) * -12, mood: 'happy' } : { mood: full ? 'happy' : undefined }
  hero(c, side, placeOf(code) + 4 * Math.floor(code / 8), side, moving ? now / 1000 + code : 1.3, pose)
}
function weapons(v: HTMLCanvasElement) {
  const c = v.getContext('2d')!,
    guns = v.dataset.arms!.split(',').map(Number),
    shown = guns.slice(0, 4)
  c.setTransform(1, 0, 0, 1, 0, 0)
  c.clearRect(0, 0, v.width, v.height)
  c.lineCap = c.lineJoin = 'round'
  pen.c = c
  shown.forEach((g, i) => {
    const k = (shown.length > 1 ? 1.5 : 2.3) * (g === 7 ? 0.8 : 1)
    for (const mode of [OUTLINE, FILL]) {
      pen.mode = mode
      c.setTransform(k, 0, 0, k, (v.width * (i + 0.5)) / shown.length, v.height / 2)
      c.rotate(shown.length > 1 ? -0.95 : -0.3)
      c.translate(-grips[g].length * (g === 7 ? 0.5 : 0.38), 0)
      arm(g)
    }
  })
  pen.mode = FILL
}
export function paintLooks(root: HTMLElement, now: number, motion: boolean) {
  for (const v of root.querySelectorAll<HTMLCanvasElement>('canvas.arms'))
    if (!done.has(v)) {
      weapons(v)
      done.set(v, '')
    }
  for (const v of root.querySelectorAll<HTMLCanvasElement>('canvas.look')) {
    const moving = motion && (v.classList.contains('full') || !!v.closest('button:is(:hover,:focus-visible,[aria-pressed=true]),label:is(:hover,:has(:checked))')),
      id = v.dataset.look + '/' + v.clientWidth + '/' + v.clientHeight
    if (!moving && done.get(v) === id) continue
    if (!size(v)) continue
    figure(v, now, motion)
    done.set(v, id)
  }
}
