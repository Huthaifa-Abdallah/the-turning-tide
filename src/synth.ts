import { RATE } from './tracks.ts'

// The instruments. Every sound is computed only for as long as it rings, and written past the end of the loop back onto
// its start, so what still sounds after the last bar is heard in the first one. Plain numbers in and out: no browser.
const TAU = Math.PI * 2
export type Layer = 0 | 1 | 2
export type Desk = { n: number; dry: Float32Array[]; send: Float32Array[]; noise: Float32Array; strings: Map<number, Float32Array> }
export const hz = (n: number) => 440 * 2 ** ((n - 69) / 12)
export const dice = (seed: number) => () => {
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
export function sine(d: Desk, l: Layer, f: number, at: number, peak: number, attack: number, length: number, room: number, pan = 0) {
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
export function pluck(d: Desk, l: Layer, note: number, at: number, gain: number, length = 1.2, pan = 0, soft = 0.55, room = 0.25) {
  const key = note * 1000 + soft * 100
  let v = d.strings.get(key)
  if (!v) d.strings.set(key, (v = string(note, soft)))
  const s = v
  put(d, l, at, gain, 0.002, Math.min(1.85, length), room, pan, (i) => s[i])
}
export function hiss(d: Desk, l: Layer, at: number, gain: number, length: number, type: 'bandpass' | 'highpass', f: number, q = 1, pan = 0, room = 0.12, attack = 0.001) {
  const k = filter(type === 'bandpass' ? 'band' : 'high', q),
    from = Math.floor(((at * 0.37) % 1) * RATE),
    size = d.noise.length
  put(d, l, at, gain, attack, length, room, pan, (i) => k(d.noise[(from + i) % size], f))
}
export function thud(d: Desk, l: Layer, at: number, gain: number, from: number, to: number, length: number) {
  const step = (to / from) ** (1 / (length * 0.3 * RATE))
  let f = from,
    p = 0
  put(d, l, at, gain, 0.002, length, 0.06, 0, () => {
    if (f > to) f *= step
    return Math.sin((p += (TAU * f) / RATE))
  })
}
// Struck metal: partials that are not whole multiples.
export function metal(d: Desk, l: Layer, f: number, at: number, gain: number, length: number, pan = 0, room = 0.4) {
  ;[1, 2.76, 5.4, 8.93].forEach((k, i) => {
    if (f * k < RATE * 0.45) sine(d, l, f * k, at, gain / (1 + i * 1.4), 0.002, length / (1 + i * 0.8), room, pan)
  })
}
export function pad(d: Desk, l: Layer, notes: number[], at: number, length: number, gain: number, bright: number, type: 'sawtooth' | 'triangle' = 'sawtooth') {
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
export function bass(d: Desk, l: Layer, note: number, at: number, length: number, gain: number, bright = 420) {
  const tone = saw(hz(note)),
    k = filter('low', 0.8),
    w = (TAU * hz(note)) / RATE
  put(d, l, at, gain, 0.006, length, 0, 0, (i) => k(tone(), bright * (1 + 1.2 * Math.exp(-i / 1300))) + Math.sin(w * i))
}
export function horn(d: Desk, l: Layer, note: number, at: number, length: number, gain: number) {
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
export function hall(d: Desk, l: Layer) {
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
// Short bowed notes from a section of strings: three players a little apart, a fast attack and a dry end.
export function stab(d: Desk, l: Layer, notes: number[], at: number, length: number, gain: number, bright = 2200, pan = 0, room = 0.22) {
  for (const n of notes) {
    const tones = [-9, 1, 8].map((c, k) => saw(hz(n) * 2 ** (c / 1200), (k * 0.37 + n * 0.13) % 1)),
      k = filter('low', 0.9),
      body = filter('high', 0.6)
    let f = 0
    put(d, l, at, gain, 0.008, length * 1.5, room, pan, (i) => {
      if (i % 16 === 0) f = bright * (0.45 + 0.55 * Math.exp(-i / (RATE * 0.09)))
      return body(k(tones[0]() + tones[1]() + tones[2](), f), 130)
    })
  }
}
// A held melody voice. shape: a saw for strings, a pulse for a reed, and a sine with breath for a flute.
export function voice(d: Desk, l: Layer, note: number, at: number, length: number, gain: number, shape: 'string' | 'reed' | 'flute' | 'synth', pan = 0, room = 0.3) {
  const f = hz(note),
    k = filter('low', shape === 'reed' ? 1.3 : 0.8),
    high = filter('high', 0.7),
    top = shape === 'reed' ? 2700 : shape === 'string' ? 2300 : 3400,
    hold = Math.max(0.05, length)
  let p = 0,
    q = 0.3,
    slow = 0
  const count = Math.round((hold + 0.12) * RATE),
    from = Math.round(at * RATE) % d.n,
    a = ((pan + 1) * Math.PI) / 4,
    gl = Math.cos(a),
    gr = Math.sin(a),
    rise = (shape === 'flute' ? 0.035 : shape === 'string' ? 0.03 : 0.012) * RATE,
    step = 1 / RATE
  const soft = (p: number, w: number) => {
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
  for (let i = 0, at = from; i < count; i++) {
    const t = i * step
    if (i % 32 === 0) slow = 1 + Math.sin(TAU * 5.4 * t) * 0.0055 * Math.min(1, t * 3.5)
    const w = (f * slow) / RATE
    p += w
    if (p >= 1) p -= 1
    q += w * 1.006
    if (q >= 1) q -= 1
    let v: number
    if (shape === 'flute') v = Math.sin(TAU * p) + 0.22 * Math.sin(TAU * 2 * p) + 0.05 * Math.sin(TAU * 3 * p) + high(d.noise[i % d.noise.length], 2400) * 0.06
    else if (shape === 'reed') v = high(k(soft(p, w) - soft((p + 0.27) % 1, w), top), 260) * 1.1
    else if (shape === 'synth') v = k(soft(p, w) * 0.6 + soft(q, w * 1.006) * 0.6, top * (0.5 + 0.5 * Math.exp(-t * 5)))
    else v = k(soft(p, w) * 0.7 + soft(q, w * 1.006) * 0.7, top)
    const e = Math.min(1, i / rise, Math.max(0, (count - i) / (0.1 * RATE))) * (0.72 + 0.28 * Math.exp(-t * 4))
    v *= e * gain
    d.dry[l * 2][at] += v * gl
    d.dry[l * 2 + 1][at] += v * gr
    d.send[l][at] += v * room
    if (++at === d.n) at = 0
  }
}
// Two sines, one bending the other: bells, electric keys and hard digital plucks.
export function fm(d: Desk, l: Layer, note: number, at: number, length: number, gain: number, ratio: number, index: number, pan = 0, room = 0.3) {
  const w = (TAU * hz(note)) / RATE,
    drop = Math.exp(-5 / (length * RATE))
  let m = index
  put(d, l, at, gain, 0.002, length, room, pan, (i) => Math.sin(w * i + (m *= drop) * Math.sin(w * ratio * i)))
}
// A bass whose filter snaps shut on every note.
export function acid(d: Desk, l: Layer, note: number, at: number, length: number, gain: number, open: number, q = 5) {
  const tone = saw(hz(note)),
    k = filter('low', q),
    w = (TAU * hz(note)) / RATE
  let f = 0
  put(d, l, at, gain, 0.003, length, 0.03, 0, (i) => {
    if (i % 8 === 0) f = 150 + open * Math.exp(-i / (RATE * 0.055))
    return Math.tanh(k(tone(), f) * 1.3) + 0.55 * Math.sin(w * i)
  })
}
// A chorus of low voices on one vowel, for short shouts and long notes.
export function choir(d: Desk, l: Layer, notes: number[], at: number, length: number, gain: number, room = 0.5) {
  for (const [j, n] of notes.entries()) {
    const tones = [-11, 3, 12].map((c, k) => saw(hz(n) * 2 ** (c / 1200), (k * 0.29 + j * 0.41) % 1)),
      a = filter('band', 5),
      b = filter('band', 7),
      c = filter('low', 0.7)
    put(d, l, at, gain, 0.035, length * 1.6, room, j % 2 ? 0.3 : -0.3, () => {
      const v = tones[0]() + tones[1]() + tones[2]()
      return a(v, 640) + b(v, 1090) * 0.7 + c(v, 320) * 0.35
    })
  }
}
// Drums. A big one is a falling tone with the click of the skin; the small ones are mostly noise.
export const kick = (d: Desk, l: Layer, at: number, g: number, deep = 48) => {
  thud(d, l, at, g, 165, deep, 0.2)
  hiss(d, l, at, g * 0.16, 0.012, 'highpass', 2600)
}
export const taiko = (d: Desk, l: Layer, at: number, g: number, low = 58, pan = 0) => {
  thud(d, l, at, g, low * 2.1, low, 0.5)
  hiss(d, l, at, g * 0.3, 0.05, 'bandpass', 900, 0.8, pan, 0.4)
}
export const tom = (d: Desk, l: Layer, at: number, g: number, f: number) => {
  thud(d, l, at, g, f * 1.7, f, 0.2)
  hiss(d, l, at, g * 0.18, 0.02, 'bandpass', 1700, 0.9, 0, 0.2)
}
export const snare = (d: Desk, l: Layer, at: number, g: number, tone = 1900, tail = 0.13) => {
  hiss(d, l, at, g, tail, 'bandpass', tone, 0.6, 0, 0.25)
  thud(d, l, at, g * 0.6, 290, 185, 0.09)
}
export const clap = (d: Desk, l: Layer, at: number, g: number) => {
  for (const [k, t] of [0, 0.011, 0.023].entries()) hiss(d, l, at + t, g * (k > 1 ? 1 : 0.6), k > 1 ? 0.13 : 0.015, 'bandpass', 1350, 1, 0.05, 0.35)
}
export const hat = (d: Desk, l: Layer, at: number, g: number, tail = 0.035, pan = 0.25, f = 7200) => hiss(d, l, at, g, tail, 'highpass', f, 0.8, pan, 0.05)
// The open middle and the rim of an Arabic hand drum.
export const doum = (d: Desk, l: Layer, at: number, g: number) => thud(d, l, at, g, 128, 64, 0.34)
export const tek = (d: Desk, l: Layer, at: number, g: number, pan = 0.12) => {
  hiss(d, l, at, g, 0.055, 'bandpass', 2500, 1.2, pan, 0.18)
  thud(d, l, at, g * 0.45, 430, 310, 0.06)
}
// A cymbal that is struck, or one that swells up to a point.
export const crash = (d: Desk, l: Layer, at: number, g: number, length = 1.5) => hiss(d, l, at, g, length, 'highpass', 4200, 0.6, 0.15, 0.4)
export function swell(d: Desk, l: Layer, to: number, length: number, g: number) {
  const k = filter('band', 0.8),
    n = Math.round(length * RATE),
    from = (Math.round((to - length) * RATE) + d.n * 2) % d.n
  for (let i = 0, at = from; i < n; i++) {
    const u = i / n,
      v = k(d.noise[i % d.noise.length], 500 + 4200 * u * u) * g * u * u
    d.dry[l * 2][at] += v * 0.7
    d.dry[l * 2 + 1][at] += v * 0.7
    d.send[l][at] += v * 0.3
    if (++at === d.n) at = 0
  }
}
// How loud something seems: the middle and the top of the range count more than the lowest notes.
export function loudness(left: Float32Array, right: Float32Array) {
  let sum = 0
  const block = Math.round(RATE * 0.4),
    parts: number[] = []
  const shelf = [0, 0]
  for (let i = 0, n = 0; i < left.length; i++) {
    for (const [s, v] of [left, right].entries()) {
      const x = v[i]
      shelf[s] += (x - shelf[s]) * 0.0745 // About 380 Hz.
      const w = x * 1.32 - shelf[s] * 0.72
      sum += w * w
    }
    if (++n === block) {
      parts.push(sum / block)
      sum = n = 0
    }
  }
  const mean = parts.reduce((a, b) => a + b, 0) / (parts.length || 1)
  return 10 * Math.log10(mean || 1e-9) - 0.7
}
