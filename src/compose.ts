import { hall, loudness, dice, type Desk, type Layer } from './synth.ts'
import { sheets } from './pieces.ts'
import { RATE, type Piece } from './tracks.ts'

const LOUD = -15.5, // What every piece is brought to, with the fight layer on.
  TOP = 0.9 // No sample goes above this with all three layers on.
// Six channels: left and right of the base, of the fight, and of the last two fighters.
export function render(name: Piece) {
  const sheet = sheets[name],
    b = 60 / sheet.bpm,
    n = Math.round(sheet.bars * sheet.beats * b * RATE),
    many = (k: number) => Array.from({ length: k }, () => new Float32Array(n)),
    d: Desk = { n, dry: many(6), send: many(3), noise: new Float32Array(RATE * 2), strings: new Map() },
    r = dice(99)
  for (let i = 0; i < d.noise.length; i++) d.noise[i] = r() * 2 - 1
  sheet.write(d, (bar, x = 0) => (bar * sheet.beats + x) * b, b)
  for (const l of [0, 1, 2] as Layer[]) hall(d, l)
  master(d.dry)
  return d.dry
}
// One loudness for all pieces, then a limiter that looks five milliseconds ahead. It works on the sum and turns all three
// layers down together, so their balance stays as written and no mix of them can clip.
function master(v: Float32Array[]) {
  // The ground has to carry the countdown alone and the last layer has to be noticed: each is brought close to the fight.
  const main = loudness(v[2], v[3])
  for (const [l, below] of [[0, 7], [2, 4.5]]) {
    const k = 10 ** (Math.max(-3, Math.min(10, main - below - loudness(v[l * 2], v[l * 2 + 1]))) / 20)
    for (const c of [v[l * 2], v[l * 2 + 1]]) for (let i = 0; i < c.length; i++) c[i] *= k
  }
  const n = v[0].length,
    sum = [0, 1].map((s) => v[s].map((x, i) => x + v[2 + s][i])),
    gain = 10 ** ((LOUD - loudness(sum[0], sum[1])) / 20),
    look = Math.round(RATE * 0.005),
    need = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    let p = 0
    for (const s of [0, 1]) p = Math.max(p, Math.abs(v[s][i] + v[2 + s][i] + v[4 + s][i]), Math.abs(v[s][i] + v[2 + s][i]), Math.abs(v[s][i]))
    need[i] = Math.min(1, TOP / (p * gain || 1))
  }
  // Smallest value in the next five milliseconds, then a smooth way down and a slower one back. Two rounds close the loop.
  const hold = new Float32Array(n),
    queue: number[] = []
  for (let i = n + look - 1; i >= 0; i--) {
    const x = need[i % n]
    while (queue.length && need[queue[queue.length - 1] % n] >= x) queue.pop()
    queue.push(i)
    if (queue[0] > i + look) queue.shift()
    if (i < n) hold[i] = need[queue[0] % n]
  }
  const out = new Float32Array(n)
  let g = 1
  for (let i = -Math.min(n, RATE); i < n; i++) {
    const want = hold[(i + n) % n]
    g = want < g ? Math.max(want, g - (1 - want) / look - 1e-4) : g + (want - g) * 0.00045
    if (i >= 0) out[i] = Math.min(g, need[i])
  }
  for (const c of v) for (let i = 0; i < n; i++) c[i] *= gain * out[i]
}
