// Four original pieces, one for each stage that has its own, written as notes and turned into samples here.
// Every sound is computed only for as long as it rings, and written past the end of the loop back onto its start, so
// what still sounds after the last bar is heard in the first one. Plain numbers in and out: no browser is needed.
export type Piece = 'bastion' | 'abyss' | 'glacier' | 'executioner'
export const pieces: readonly Piece[] = ['bastion', 'abyss', 'glacier', 'executioner']
export const RATE = 32000
const TAU = Math.PI * 2
type Layer = 0 | 1 | 2
type Desk = { n: number; dry: Float32Array[]; send: Float32Array[]; noise: Float32Array; strings: Map<number, Float32Array> }
const hz = (n: number) => 440 * 2 ** ((n - 69) / 12)
const dice = (seed: number) => () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return seed / 4294967296
}
// Adds one sound to a layer. next gives the raw sample, i counted from the start of the sound.
function put(d: Desk, l: Layer, at: number, peak: number, attack: number, length: number, room: number, pan: number, next: (i: number) => number) {
  const from = Math.round(at * RATE) % d.n,
    rise = Math.max(1, Math.round(attack * RATE)),
    count = rise + Math.round(length * RATE),
    fall = Math.exp(Math.log(0.001) / (length * RATE)),
    left = d.dry[l * 2],
    right = d.dry[l * 2 + 1],
    send = d.send[l],
    a = ((pan + 1) * Math.PI) / 4,
    gl = Math.cos(a),
    gr = Math.sin(a)
  let g = 0
  for (let i = 0, k = from; i < count; i++) {
    g = i < rise ? (peak * (i + 1)) / rise : g * fall
    const v = next(i) * g
    left[k] += v * gl
    right[k] += v * gr
    send[k] += v * room
    if (++k === d.n) k = 0
  }
}
function sine(d: Desk, l: Layer, f: number, at: number, peak: number, attack: number, length: number, room: number, pan = 0) {
  const w = (TAU * f) / RATE
  put(d, l, at, peak, attack, length, room, pan, (i) => Math.sin(w * i))
}
// A saw with its corner rounded (polyBLEP), so high notes do not whistle.
function saw(f: number, phase = 0) {
  const w = f / RATE
  let p = phase
  return () => {
    p += w
    if (p >= 1) p -= 1
    let v = 2 * p - 1
    if (p < w) {
      const t = p / w
      v -= t + t - t * t - 1
    } else if (p > 1 - w) {
      const t = (p - 1) / w
      v -= t * t + t + t + 1
    }
    return v
  }
}
// A two-pole filter (state variable). Gives the low, band and high part.
function filter(kind: 'low' | 'band' | 'high', q = 0.7) {
  let a = 0,
    b = 0,
    was = -1,
    g = 0,
    h = 0
  const k = 1 / q
  return (x: number, f: number) => {
    if (f !== was) {
      was = f
      g = Math.tan(Math.PI * Math.min(0.45, f / RATE))
      h = 1 / (1 + g * (g + k))
    }
    const v3 = x - b,
      v1 = h * (a + g * v3),
      v2 = b + g * v1
    a = 2 * v1 - a
    b = 2 * v2 - b
    return kind === 'low' ? v2 : kind === 'band' ? v1 * k : x - k * v1 - v2
  }
}
// A plucked string: a burst of noise circling in a short delay, losing its top each time round (Karplus and Strong).
export function string(note: number, soft: number) {
  const n = Math.round(RATE * 1.9),
    // The softening below delays the wave by 0.38 of a sample. Taken off here, or high notes would be flat.
    period = RATE / hz(note) - 0.38,
    size = Math.floor(period),
    part = period - size,
    r = dice(note * 71),
    v = new Float32Array(n)
  let low = 0,
    mean = 0
  for (let i = 0; i <= size; i++) {
    low += (r() * 2 - 1 - low) * soft
    v[i] = low
    mean += low / (size + 1)
  }
  for (let i = 0; i <= size; i++) v[i] -= mean
  // The part of the period that is not a whole sample is read between two samples, which keeps the string in tune.
  const back = (i: number) => (i >= 0 ? v[i] : 0)
  for (let i = size + 1; i < n; i++) {
    const a = v[i - size] * (1 - part) + v[i - size - 1] * part,
      z = v[i - size - 1] * (1 - part) + back(i - size - 2) * part
    v[i] = (a * 0.62 + z * 0.38) * 0.9965
  }
  let top = 0
  for (const x of v) top = Math.max(top, Math.abs(x))
  for (let i = 0; i < n; i++) v[i] /= top || 1
  return v
}
function pluck(d: Desk, l: Layer, note: number, at: number, gain: number, length = 1.2, pan = 0, soft = 0.55, room = 0.25) {
  const key = note * 1000 + soft * 100
  let v = d.strings.get(key)
  if (!v) d.strings.set(key, (v = string(note, soft)))
  const s = v
  put(d, l, at, gain, 0.002, Math.min(1.85, length), room, pan, (i) => s[i])
}
function hiss(d: Desk, l: Layer, at: number, gain: number, length: number, type: 'bandpass' | 'highpass', f: number, q = 1, pan = 0, room = 0.12, attack = 0.001) {
  const k = filter(type === 'bandpass' ? 'band' : 'high', q),
    from = Math.floor(((at * 0.37) % 1) * RATE),
    size = d.noise.length
  put(d, l, at, gain, attack, length, room, pan, (i) => k(d.noise[(from + i) % size], f))
}
function thud(d: Desk, l: Layer, at: number, gain: number, from: number, to: number, length: number) {
  const step = (to / from) ** (1 / (length * 0.3 * RATE))
  let f = from,
    p = 0
  put(d, l, at, gain, 0.002, length, 0.06, 0, () => {
    if (f > to) f *= step
    return Math.sin((p += (TAU * f) / RATE))
  })
}
// Struck metal: partials that are not whole multiples.
function metal(d: Desk, l: Layer, f: number, at: number, gain: number, length: number, pan = 0, room = 0.4) {
  ;[1, 2.76, 5.4, 8.93].forEach((k, i) => {
    if (f * k < RATE * 0.45) sine(d, l, f * k, at, gain / (1 + i * 1.4), 0.002, length / (1 + i * 0.8), room, pan)
  })
}
function pad(d: Desk, l: Layer, notes: number[], at: number, length: number, gain: number, bright: number, type: 'sawtooth' | 'triangle' = 'sawtooth') {
  const whole = length + 0.9,
    left = d.dry[l * 2],
    right = d.dry[l * 2 + 1],
    send = d.send[l],
    from = Math.round(at * RATE)
  notes.forEach((n, j) =>
    [-7, 6].forEach((c, side) => {
      const f = hz(n) * 2 ** (c / 1200),
        tone = saw(f, (j * 0.31 + side * 0.17) % 1),
        k = filter('low', 0.6),
        round = filter('low', 0.6)
      for (let i = 0; i < whole * RATE; i++) {
        const t = i / RATE,
          e = Math.min(1, t / (length * 0.3), Math.max(0, (whole - t) / (whole - length * 0.75))),
          raw = tone(),
          v = (type === 'sawtooth' ? k(raw, bright) : round(k(raw, bright * 0.7), bright)) * gain * e,
          at = (from + i) % d.n
        left[at] += v * (side ? 0.5 : 0.9)
        right[at] += v * (side ? 0.9 : 0.5)
        send[at] += v * 0.35
      }
    }),
  )
}
function bass(d: Desk, l: Layer, note: number, at: number, length: number, gain: number, bright = 420) {
  const tone = saw(hz(note)),
    k = filter('low', 0.8),
    w = (TAU * hz(note)) / RATE
  put(d, l, at, gain, 0.006, length, 0, 0, (i) => k(tone(), bright * (1 + 1.2 * Math.exp(-i / 1300))) + Math.sin(w * i))
}
function horn(d: Desk, l: Layer, note: number, at: number, length: number, gain: number) {
  const tones = [-8, 0, 7].map((c) => saw(hz(note) * 2 ** (c / 1200), (c + 8) / 16)),
    k = filter('low', 0.8)
  let f = 0
  put(d, l, at, gain, 0.03, length, 0.3, 0, (i) => {
    // The filter opens with the breath and closes again. It is moved every 16 samples, which is enough.
    if (i % 16 === 0) f = i < 2880 ? 300 + (1200 * i) / 2880 : Math.max(700, 1500 - (800 * (i - 2880)) / (length * RATE))
    return k(tones[0]() + tones[1]() + tones[2](), f)
  })
}
// A small hall: four feedback delays that feed each other, run twice round the loop so the start already carries the end.
function hall(d: Desk, l: Layer) {
  const size = [1433, 1801, 2137, 2521],
    line = size.map((n) => new Float32Array(n)),
    dull = [0, 0, 0, 0],
    at = [0, 0, 0, 0],
    send = d.send[l],
    left = d.dry[l * 2],
    right = d.dry[l * 2 + 1]
  const warm = Math.min(d.n, RATE * 3)
  for (let i = -warm; i < d.n; i++) {
    const x = send[i < 0 ? i + d.n : i],
      o = line.map(read)
    const half = (o[0] + o[1] + o[2] + o[3]) / 2
    for (let k = 0; k < 4; k++) {
      dull[k] += ((o[k] - half) * 0.82 - dull[k]) * 0.55
      line[k][at[k]] = x + dull[k]
      if (++at[k] === size[k]) at[k] = 0
    }
    if (i < 0) continue
    left[i] += (o[0] + o[2]) * 0.42
    right[i] += (o[1] + o[3]) * 0.42
  }
  function read(v: Float32Array, k: number) {
    return v[at[k]]
  }
}
type Sheet = { bpm: number; bars: number; beats: number; write: (d: Desk, beat: (bar: number, b: number) => number, b: number) => void }
// Sand and Timber. D Hijaz, a maqsum drum pattern, and an oud line that answers itself.
const bastion: Sheet = {
  bpm: 104,
  bars: 16,
  beats: 4,
  write(d, at, b) {
    const roots = [38, 38, 43, 38, 39, 39, 36, 38, 38, 38, 43, 43, 39, 36, 38, 38]
    const lines: [number, number, number][][] = [
      [[0, 62, 1], [1, 63, 0.5], [1.5, 66, 0.5], [2, 67, 1], [3, 66, 0.5], [3.5, 63, 0.5]],
      [[0, 62, 1.5], [1.5, 60, 0.5], [2, 62, 2]],
      [[0, 67, 1], [1, 69, 0.5], [1.5, 70, 0.5], [2, 69, 1], [3, 67, 1]],
      [[0, 66, 0.5], [0.5, 67, 0.5], [1, 66, 0.5], [1.5, 63, 0.5], [2, 62, 2]],
      [[0, 63, 1], [1, 66, 1], [2, 67, 0.5], [2.5, 66, 0.5], [3, 63, 1]],
      [[0, 70, 1], [1, 69, 0.5], [1.5, 67, 0.5], [2, 66, 1], [3, 67, 1]],
      [[0, 67, 0.5], [0.5, 66, 0.5], [1, 63, 1], [2, 60, 1], [3, 63, 1]],
      [[0, 62, 3]],
    ]
    const r = dice(3)
    for (let bar = 0; bar < 16; bar++) {
      const root = roots[bar],
        line = lines[bar % 8]
      if (bar % 2 === 0) pad(d, 0, [root + 12, root + 19], at(bar, 0), 8 * b, 0.05, 620)
      if (bar % 4 === 0) hiss(d, 0, at(bar, 0), 0.02, 3.4, 'bandpass', 700, 0.7, 0, 0.3, 2)
      // The first half is one string. In the second a lower one joins it.
      for (const [p, n, len] of line) {
        pluck(d, 0, n, at(bar, p), 0.3, 0.7 + len * b, -0.15)
        if (bar > 7) pluck(d, 1, n - 12, at(bar, p), 0.2, 0.5 + len * b, 0.2)
        // Quick repeats on the long notes, as an oud player would.
        if (len >= 2) for (let k = 2; k < len * 4; k++) pluck(d, 1, n, at(bar, p + k / 4), 0.075 + 0.02 * (k % 2), 0.3, -0.25)
      }
      // Doum tek, tek doum, tek.
      for (const [p, low] of [[0, 1], [0.5, 0], [1.5, 0], [2, 1], [3, 0]]) {
        if (low) thud(d, 1, at(bar, p), 0.62, 120, 62, 0.34)
        else {
          hiss(d, 1, at(bar, p), 0.26, 0.07, 'bandpass', 2300, 1.1, 0.12)
          thud(d, 1, at(bar, p), 0.12, 420, 300, 0.07)
        }
      }
      for (const p of [0, 1.5, 2, 3]) bass(d, 1, root, at(bar, p), p === 2 ? 0.5 : 0.32, 0.26, 260)
      for (let k = 0; k < 16; k++) hiss(d, 2, at(bar, k / 4), (k % 4 === 0 ? 0.09 : 0.045) + r() * 0.015, 0.045, 'highpass', 6200, 0.8, 0.3, 0.05)
      for (const p of [0, 0.75, 1.5, 2, 2.75, 3.5]) thud(d, 2, at(bar, p), 0.3, 190, 96, 0.2)
      for (let k = 0; k < 8; k++) pluck(d, 2, root + [12, 24, 19, 24, 13, 24, 19, 25][k] + 12, at(bar, k / 2), 0.1, 0.25, k % 2 ? 0.4 : -0.4, 0.8)
    }
  },
}
// Leaves over the Drop. Slow, wide, in A: low bells, chain hits and a lonely plucked line in six.
const abyss: Sheet = {
  bpm: 138,
  bars: 16,
  beats: 6,
  write(d, at, b) {
    const chords = [[45, 52, 57], [45, 52, 57], [41, 48, 57], [41, 48, 57], [43, 50, 58], [43, 50, 55], [40, 47, 56], [40, 47, 56]],
      lead: [number, number][][] = [
        [[0, 76], [2, 72], [3, 71]],
        [[0, 69]],
        [[0, 72], [2, 69], [3, 68]],
        [[0, 69], [4, 71]],
        [[0, 74], [2, 70], [3, 69]],
        [[0, 67], [3, 70]],
        [[0, 71], [2, 68], [3, 71]],
        [[0, 76], [3, 74], [4, 71]],
      ]
    for (let bar = 0; bar < 16; bar++) {
      const c = chords[bar % 8],
        up = bar > 7
      pad(d, 0, c, at(bar, 0), 6 * b, 0.045, up ? 760 : 560)
      if (bar % 4 === 0) metal(d, 0, hz(c[0]), at(bar, 0), 0.24, 3.6, -0.1, 0.6)
      for (const [p, n] of lead[bar % 8]) {
        pluck(d, 0, n, at(bar, p), 0.26, 1.7, 0.18, 0.42, 0.5)
        if (up) pluck(d, 1, n - 12, at(bar, p + 0.5), 0.13, 1.2, -0.3, 0.4, 0.5)
      }
      // A rolling figure under it keeps the fight moving.
      ;[0, 1, 2, 1, 2, 1].forEach((k, i) => pluck(d, 1, c[k] + 12, at(bar, i), i % 3 ? 0.13 : 0.2, 0.5, i % 2 ? 0.3 : -0.3, 0.5, 0.2))
      thud(d, 1, at(bar, 0), 0.7, 105, 44, 0.5)
      thud(d, 1, at(bar, bar % 2 ? 2.5 : 5), 0.34, 105, 50, 0.3)
      hiss(d, 1, at(bar, 3), 0.24, 0.16, 'bandpass', 1500, 0.8, 0, 0.4)
      bass(d, 1, c[0] - 12, at(bar, 0), 1.1, 0.34, 210)
      bass(d, 1, c[0] - 12, at(bar, 4), 0.4, 0.22, 210)
      // Chains.
      for (const p of bar % 2 ? [1.5, 4.5] : [4.5]) metal(d, 1, 830 + (bar % 3) * 90, at(bar, p), 0.045, 0.5, 0.5, 0.5)
      for (let i = 0; i < 12; i++) hiss(d, 2, at(bar, i / 2), i % 3 ? 0.05 : 0.1, 0.05, 'highpass', 5400, 0.7, -0.3, 0.1)
      for (const p of [0, 1.5, 3, 4, 5]) thud(d, 2, at(bar, p), 0.32, 160, 82, 0.2)
      for (let i = 0; i < 6; i++) bass(d, 2, c[0], at(bar, i), 0.2, 0.16, 520)
    }
  },
}
// Thin Ice. Glass notes in E Dorian over a clean, light beat.
const glacier: Sheet = {
  bpm: 116,
  bars: 16,
  beats: 4,
  write(d, at, b) {
    const chords = [[40, 55, 59, 66], [40, 55, 59, 66], [45, 57, 61, 64], [45, 57, 61, 64], [43, 55, 59, 62], [38, 54, 57, 62], [40, 55, 59, 64], [35, 54, 59, 62]],
      lead: [number, number][][] = [[[0, 78], [1.5, 76], [2.5, 71]], [[0, 74], [2, 76]], [[0, 73], [1.5, 76], [3, 78]], [[0, 76]], [[0, 74], [1.5, 71], [2.5, 67]], [[0, 69], [2, 74]], [[0, 71], [1.5, 74], [3, 76]], [[0, 78], [2, 74]]]
    const glass = (l: Layer, n: number, t: number, g: number, len: number, pan: number) => {
      sine(d, l, hz(n), t, g, 0.003, len, 0.5, pan)
      sine(d, l, hz(n) * 3.01, t, g * 0.28, 0.002, len * 0.4, 0.5, pan)
    }
    for (let bar = 0; bar < 16; bar++) {
      const c = chords[bar % 8]
      pad(d, 0, c.slice(1), at(bar, 0), 4 * b, 0.05, 950, 'triangle')
      for (let i = 0; i < 8; i++) glass(0, c[1 + ([0, 1, 2, 1, 0, 2, 1, 2][i] % 3)] + 12 + (i === 5 ? 12 : 0), at(bar, i / 2), i % 4 ? 0.075 : 0.12, 0.7, i % 2 ? 0.4 : -0.4)
      for (const [p, n] of lead[bar % 8]) if (bar > 3) glass(bar > 11 ? 1 : 0, n + (bar > 11 ? 12 : 0), at(bar, p), 0.15, 1.5, 0.1)
      for (const p of [0, 1.75, 2.5]) thud(d, 1, at(bar, p), p ? 0.4 : 0.62, 140, 50, 0.24)
      for (const p of [1, 3]) {
        hiss(d, 1, at(bar, p), 0.26, 0.11, 'highpass', 2600, 0.7, 0, 0.35)
        metal(d, 1, 1900, at(bar, p), 0.05, 0.12, 0.1, 0.3)
      }
      for (const [p, n] of [[0, 0], [0.75, 0], [1.5, 12], [2.5, 0], [3.25, 7]]) bass(d, 1, c[0] + n, at(bar, p), 0.34, 0.25, 330)
      for (let i = 0; i < 8; i++) hiss(d, 1, at(bar, i / 2 + 0.25), 0.04, 0.03, 'highpass', 8000, 0.7, 0.35, 0.05)
      for (let i = 0; i < 16; i++) glass(2, c[1 + ((i * 5) % 3)] + 24, at(bar, i / 4), i % 4 ? 0.035 : 0.07, 0.2, i % 2 ? -0.6 : 0.6)
      for (const p of [0, 1, 2, 3]) thud(d, 2, at(bar, p), 0.34, 130, 52, 0.2)
      for (let i = 0; i < 16; i++) hiss(d, 2, at(bar, i / 4), i % 4 === 2 ? 0.075 : 0.035, 0.04, 'highpass', 7000, 0.7, -0.25, 0.05)
    }
  },
}
// The Engine Wakes. C minor with a flat second, pistons, brass and a clock that never slows.
const executioner: Sheet = {
  bpm: 128,
  bars: 16,
  beats: 4,
  write(d, at, b) {
    const roots = [36, 36, 37, 36, 32, 34, 37, 36]
    for (let bar = 0; bar < 16; bar++) {
      const root = roots[bar % 8]
      if (bar % 2 === 0) pad(d, 0, [root + 12, root + 19, root + 24], at(bar, 0), 8 * b, 0.035, 480)
      // The mechanism: two clicks, high and low.
      for (let i = 0; i < 8; i++) metal(d, 0, i % 2 ? 1250 : 1680, at(bar, i / 2), i % 4 ? 0.03 : 0.055, 0.09, i % 2 ? 0.4 : -0.4, 0.25)
      if (bar % 4 === 3) hiss(d, 0, at(bar, 2), 0.05, 0.9, 'highpass', 3000, 0.7, 0.3, 0.4, 0.05)
      if (bar % 4 === 0) metal(d, 0, hz(root + 12), at(bar, 0), 0.2, 2.6, 0, 0.5)
      for (let i = 0; i < 16; i++) {
        const n = [0, 0, 12, 0, 0, 1, 0, 12, 0, 0, 7, 0, 12, 0, 1, 0][i]
        bass(d, 1, root + n, at(bar, i / 4), 0.13, i % 4 ? 0.17 : 0.25, 460)
      }
      for (const p of [0, 1, 2, 3]) thud(d, 1, at(bar, p), 0.66, 150, 46, 0.24)
      for (const p of [1, 3]) {
        hiss(d, 1, at(bar, p), 0.28, 0.14, 'bandpass', 1900, 0.7, 0, 0.3)
        metal(d, 1, 410, at(bar, p), 0.1, 0.22, 0, 0.3)
      }
      if (bar % 8 > 3) for (const [p, n, len] of [[0, 24, 0.5], [1.5, 25, 0.3], [2, 24, 0.7], [3.5, 19, 0.3]]) horn(d, 1, root + n, at(bar, p), len, 0.1)
      for (let i = 0; i < 8; i++) hiss(d, 2, at(bar, i / 2 + 0.25), 0.1, 0.05, 'highpass', 6800, 0.7, 0.2, 0.08)
      for (const [p, n] of [[0, 36], [0.75, 37], [1.5, 36], [2.25, 43], [3, 41], [3.5, 37]]) horn(d, 2, root + n, at(bar, p), 0.26, 0.075)
      for (const p of [0.5, 1.5, 2.5, 3.25, 3.5, 3.75]) thud(d, 2, at(bar, p), 0.26, 210, 110, 0.13)
    }
  },
}
const sheets: Record<Piece, Sheet> = { bastion, abyss, glacier, executioner }
// Six channels: left and right of the base, of the fight, and of the last two fighters.
export function render(name: Piece) {
  const sheet = sheets[name],
    b = 60 / sheet.bpm,
    n = Math.round(sheet.bars * sheet.beats * b * RATE),
    many = (k: number) => Array.from({ length: k }, () => new Float32Array(n)),
    d: Desk = { n, dry: many(6), send: many(3), noise: new Float32Array(RATE * 2), strings: new Map() },
    r = dice(99)
  for (let i = 0; i < d.noise.length; i++) d.noise[i] = r() * 2 - 1
  sheet.write(d, (bar, x) => (bar * sheet.beats + x) * b, b)
  for (const l of [0, 1, 2] as const) hall(d, l)
  // The layers are levelled as one, so their balance stays as written.
  let top = 0
  for (const s of [0, 1]) for (let i = 0; i < n; i++) top = Math.max(top, Math.abs(d.dry[s][i] + d.dry[2 + s][i] + d.dry[4 + s][i]))
  for (const v of d.dry) for (let i = 0; i < n; i++) v[i] *= 0.92 / top
  return d.dry
}
