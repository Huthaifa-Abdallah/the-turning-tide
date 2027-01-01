import { acid, bass, choir, clap, crash, doum, fm, hat, hiss, horn, hz, kick, metal, pad, pluck, sine, snare, stab, swell, taiko, tek, tom, voice, type Desk, type Layer } from './synth.ts'
import type { Piece } from './tracks.ts'

// The notes of every arena piece, all written for this game. Layer 0 is the ground of a piece and plays alone while a
// round is announced. Layer 1 is the fight: drums, bass and the main tune. Layer 2 comes in step by step as fighters
// fall and is complete in overtime.
type At = (bar: number, beat?: number) => number
type Sheet = { bpm: number; bars: number; beats: number; write: (d: Desk, at: At, b: number) => void }
// A bar of hits: X loud, x normal, o soft, anything else silent. The bar is divided by the length of the text.
function beat(at: At, bar: number, beats: number, text: string, hit: (t: number, g: number, k: number) => void) {
  const row = text.replace(/ /g, '')
  for (let k = 0; k < row.length; k++) {
    const g = row[k] === 'X' ? 1 : row[k] === 'x' ? 0.72 : row[k] === 'o' ? 0.42 : 0
    if (g) hit(at(bar, (k * beats) / row.length), g, k)
  }
}
// A line of notes as steps of a scale. "-" holds the note before, "." rests, "#" after a number raises it a half tone.
function line(at: At, bar: number, step: number, text: string, play: (degree: number, t: number, beats: number, raised: number) => void) {
  const row = text.trim().split(/\s+/)
  for (let k = 0; k < row.length; k++) {
    if (row[k] === '.' || row[k] === '-' || row[k] === '|') continue
    let n = 1
    while (row[k + n] === '-') n++
    play(parseFloat(row[k]), at(bar, k * step), n * step, row[k].endsWith('#') ? 1 : 0)
  }
}
const scale =
  (root: number, steps: number[]) =>
  (k: number, raised = 0) =>
    root + steps[((k % steps.length) + steps.length) % steps.length] + 12 * Math.floor(k / steps.length) + raised
const DORIAN = [0, 2, 3, 5, 7, 9, 10],
  MINOR = [0, 2, 3, 5, 7, 8, 10],
  HARMONIC = [0, 2, 3, 5, 7, 8, 11],
  PHRYGIAN = [0, 1, 3, 5, 7, 8, 10],
  HIJAZ = [0, 1, 4, 5, 7, 8, 10],
  LYDIAN = [0, 2, 4, 6, 7, 9, 11],
  MIXED = [0, 2, 4, 5, 7, 9, 10],
  MAJOR = [0, 2, 4, 5, 7, 9, 11],
  // Maqam Rast. Its third and seventh lie a quarter tone below the major ones.
  RAST = [0, 2, 3.5, 5, 7, 9, 10.5]
const even = (n: number) => (n % 2 ? 0.35 : -0.35)

// 1. Sunken Courtyard. D Dorian. Running strings under a great bell, frame drums, and a horn call in the second half.
const courtyard: Sheet = {
  bpm: 132,
  bars: 16,
  beats: 4,
  write(d, at, b) {
    const n = scale(50, DORIAN),
      roots = [0, 0, 3, 3, -1, -1, 4, 4, 0, 2, 3, 6, -1, 3, 4, 4]
    const tunes = ['7 - 8 9 - 8 7 - 5 - - 4 5 - 7 -', '9 - 8 7 - 5 4 - 5 - - - . . 4 5', '7 - 9 10 - 9 7 - 8 - 7 5 - 4 3 -', '4 - 5 7 - 8 9 - 8 - - - - - . .']
    for (let bar = 0; bar < 16; bar++) {
      const r = roots[bar],
        up = bar > 7
      if (bar % 4 === 0) metal(d, 0, hz(n(r) - 12), at(bar), 0.3, 3.4, 0, 0.6)
      // The running figure changes its turn every other bar.
      line(at, bar, 0.25, bar % 2 ? '0 4 7 4 0 4 8 4 0 4 7 4 9 8 7 4' : '0 4 7 4 0 4 7 8 0 4 7 4 0 4 5 4', (k, t, l) => stab(d, 0, [n(r + k)], t, l * b * 0.8, k ? 0.05 : 0.085, 1900, k > 4 ? 0.3 : -0.3))
      beat(at, bar, 4, 'X..o..x...x.o.x.', (t, g) => tom(d, 0, t, g * 0.16, 130))
      bass(d, 1, n(r) - 12, at(bar), 0.5, 0.34, 330)
      for (const p of [1.5, 2.5, 3]) bass(d, 1, n(r) - 12, at(bar, p), 0.26, 0.27, 330)
      beat(at, bar, 4, bar % 4 === 3 ? 'X..x..X...X.xXxX' : 'X..x..X...X.x...', (t, g) => taiko(d, 1, t, g * 0.5, 60))
      beat(at, bar, 4, '....X.......X..o', (t, g) => snare(d, 1, t, g * 0.3))
      beat(at, bar, 4, 'x.o.x.o.x.o.x.oo', (t, g) => hat(d, 1, t, g * 0.075))
      line(at, bar, 0.25, tunes[bar % 4], (k, t, l) => {
        if (up) horn(d, 1, n(k), t, 0.35 + l * b, 0.085)
        else pluck(d, 1, n(k + 7), t, 0.24, 0.5 + l * b, 0.15, 0.6, 0.35)
      })
      if (bar % 2 === 0) choir(d, 2, [n(r), n(r + 4)], at(bar), 7.4 * b, 0.05)
      beat(at, bar, 4, 'x.xox.xox.xox.xo', (t, g, k) => tom(d, 2, t, g * 0.24, k % 8 < 4 ? 170 : 210))
      line(at, bar, 0.5, '7 9 11 9 7 9 12 11', (k, t, l) => stab(d, 2, [n(r + k)], t, l * b * 0.5, 0.07, 3000, even(k)))
    }
    for (const bar of [0, 8]) crash(d, 1, at(bar), 0.13)
    swell(d, 1, at(8), 2 * b, 0.16)
    swell(d, 1, at(16), 2 * b, 0.16)
  },
}
// 2. Brassworks. E minor. Steam and pistons, a walking bass, and brass that answers itself.
const brassworks: Sheet = {
  bpm: 138,
  bars: 16,
  beats: 4,
  write(d, at, b) {
    const n = scale(52, MINOR),
      roots = [0, 0, 5, 4, 0, 0, 3, 4, 2, 5, 0, 4, 2, 5, 3, 4]
    for (let bar = 0; bar < 16; bar++) {
      const r = roots[bar],
        up = bar > 7
      // Two pistons and a valve.
      beat(at, bar, 4, 'X...x...X...x...', (t, g, k) => metal(d, 0, k % 8 ? 520 : 390, t, g * 0.1, 0.16, -0.35, 0.3))
      beat(at, bar, 4, '..x...x...x...x.', (t, g) => hiss(d, 0, t, g * 0.1, 0.1, 'bandpass', 3300, 0.9, 0.4, 0.2))
      pad(d, 0, [n(r), n(r + 2), n(r + 4)], at(bar), 3.6 * b, 0.032, 800)
      line(at, bar, 0.5, ['0 2 4 5 7 5 4 2', '0 4 3 2 0 -1 -2 -3', '0 2 3 4 5 4 2 1', '0 4 7 4 6 5 4 2'][bar % 4], (k, t, l) => {
        bass(d, 0, n(r + k) - 24, t, l * b * 0.9, 0.15, 500)
        bass(d, 1, n(r + k) - 12, t, l * b * 0.9, 0.24, 700)
      })
      beat(at, bar, 4, 'X.....x.X.x.....', (t, g) => kick(d, 1, t, g * 0.62))
      beat(at, bar, 4, bar % 4 === 3 ? '....X..o.o..X.XX' : '....X..o.o..X...', (t, g) => snare(d, 1, t, g * 0.34, 2100))
      // Swung cymbal.
      for (let k = 0; k < 4; k++) for (const p of [0, 0.66]) hat(d, 1, at(bar, k + p), p ? 0.06 : 0.09, p ? 0.04 : 0.07, 0.3, 6400)
      // Brass: a call in the low voices, an answer in the high ones.
      if (bar % 2 === 0) line(at, bar, 0.5, up ? '. 7 . 7 8 7 . 4' : '7 . 7 . . 5 7 .', (k, t) => stab(d, 1, [n(k), n(k + 2), n(k + 4)], t, 0.16, 0.062, 3000, -0.2))
      else line(at, bar, 0.5, up ? '9 - 8 7 - 5 4 -' : '. . 9 8 - 7 . .', (k, t, l) => horn(d, 1, n(k), t, 0.3 + l * b * 0.7, 0.085))
      for (const p of [0, 1, 2, 3]) metal(d, 2, 820 + p * 60, at(bar, p + 0.5), 0.07, 0.12, 0.4, 0.3)
      beat(at, bar, 4, 'x.oxx.oxx.oxx.xx', (t, g, k) => tom(d, 2, t, g * 0.24, k < 8 ? 150 : 190))
      if (bar % 2) line(at, bar, 0.25, '7 . 8 . 9 . 11 . 12 . 11 . 9 . 8 .', (k, t) => stab(d, 2, [n(k + 7)], t, 0.1, 0.06, 3600, 0.3))
      else stab(d, 2, [n(r), n(r + 4), n(r + 7)], at(bar), 0.5, 0.07, 2600)
    }
    for (const bar of [0, 8]) crash(d, 1, at(bar), 0.12)
    for (const bar of [8, 16]) hiss(d, 0, at(bar, -2), 0.1, 1.1, 'highpass', 2600, 0.7, 0.2, 0.3, 0.3)
  },
}
// 3. Broken Aqueduct. G with a raised fourth. A harp that never stops, a flute above it, and galloping drums.
const aqueduct: Sheet = {
  bpm: 144,
  bars: 16,
  beats: 4,
  write(d, at, b) {
    const n = scale(55, LYDIAN),
      roots = [0, 0, 1, 1, 5, 5, 4, 4, 2, 2, 5, 5, 3, 3, 4, 4]
    const tunes = ['4 - - 5 7 - 8 -', '9 - 8 7 - 5 4 -', '5 - - 7 8 - 10 -', '9 - - - 8 - 7 -', '11 - 9 8 - 7 8 -', '9 - 7 5 - 4 5 -', '7 - 8 9 - 11 12 -', '11 - - - - - . .']
    for (let bar = 0; bar < 16; bar++) {
      const r = roots[bar]
      line(at, bar, 0.25, bar % 2 ? '0 2 4 7 9 7 4 2 0 2 4 7 11 9 7 4' : '0 4 7 9 11 9 7 4 0 4 7 9 14 11 9 7', (k, t) => pluck(d, 0, n(r + k), t, k ? 0.11 : 0.2, 0.55, even(k), 0.7, 0.3))
      pad(d, 0, [n(r), n(r + 4)], at(bar), 3.8 * b, 0.028, 900, 'triangle')
      // Long, short, short: the horse's step.
      beat(at, bar, 4, 'X.xxX.xxX.xxX.xx', (t, g, k) => tom(d, 1, t, g * (k % 4 ? 0.17 : 0.34), k % 8 < 4 ? 98 : 118))
      beat(at, bar, 4, 'X.......X.......', (t) => kick(d, 1, t, 0.55))
      beat(at, bar, 4, bar % 8 === 7 ? '....X...X.X.XXXX' : '....X.......X...', (t, g) => snare(d, 1, t, g * 0.28, 2300))
      beat(at, bar, 4, 'o.o.o.o.o.o.o.o.', (t, g) => hat(d, 1, t, g * 0.13, 0.05))
      for (const p of [0, 0.75, 1.5, 2, 2.75, 3.5]) bass(d, 1, n(r) - 24 + (p === 2.75 ? 7 : 0), at(bar, p), 0.24, 0.27, 420)
      if (bar > 1) line(at, bar, 0.5, tunes[(bar - (bar > 7 ? 4 : 0)) % 8], (k, t, l) => voice(d, bar > 7 ? 1 : 0, n(k + 7), t, l * b * 0.95, 0.1, 'flute', 0.1, 0.45))
      if (bar > 7) line(at, bar, 0.5, tunes[(bar - 4) % 8], (k, t, l) => voice(d, 1, n(k), t, l * b * 0.9, 0.055, 'string', -0.3))
      line(at, bar, 0.25, '0 0 7 0 0 7 0 0 7 0 0 7 0 7 9 7', (k, t) => stab(d, 2, [n(r + k)], t, 0.07, 0.06, 2800, 0.3))
      beat(at, bar, 4, 'x.ox.ox.x.ox.oxx', (t, g) => taiko(d, 2, t, g * 0.26, 74, -0.2))
    }
    for (const bar of [0, 8]) crash(d, 1, at(bar), 0.12)
    swell(d, 1, at(16), 2 * b, 0.14)
  },
}
// 4. Moonspire. F sharp minor. Four to the floor, glass bells, and chords that breathe with the kick.
const moonspire: Sheet = {
  bpm: 130,
  bars: 16,
  beats: 4,
  write(d, at, b) {
    const n = scale(54, MINOR),
      roots = [0, 0, 5, 5, 2, 2, 6, 6, 3, 3, 5, 5, 0, 0, 6, 4]
    for (let bar = 0; bar < 16; bar++) {
      const r = roots[bar],
        up = bar > 7
      for (let p = 0; p < 4; p++) stab(d, 0, [n(r), n(r + 2), n(r + 4), n(r + 7)], at(bar, p + 0.5), 0.2, 0.03, 1700 + 500 * (bar % 4), p % 2 ? 0.25 : -0.25, 0.4)
      line(at, bar, 0.25, '7 . 9 . 11 . 9 14 . 11 . 9 7 . 11 .', (k, t) => fm(d, 0, n(r + k) + 12, t, 0.5, 0.07, 3.5, 1.6, even(k), 0.5))
      for (const p of [0, 1, 2, 3]) kick(d, 1, at(bar, p), 0.72, 46)
      for (const p of [1, 3]) clap(d, 1, at(bar, p), 0.22)
      for (const p of [0.5, 1.5, 2.5, 3.5]) hat(d, 1, at(bar, p), 0.12, 0.07, 0.2, 6800)
      line(at, bar, 0.25, '. . 0 0 . . 0 7 . . 0 0 . 0 7 4', (k, t) => acid(d, 1, n(r + k) - 24, t, 0.16, 0.2, 700, 1.6))
      line(
        at,
        bar,
        0.5,
        up ? ['11 - 9 - 8 9 - 7', '- - 4 5 7 - 8 -', '9 - 8 - 7 8 - 5', '- - 7 8 9 - 11 -'][bar % 4] : ['7 - - 8 9 - 8 -', '7 - 5 - 4 - - -', '5 - - 7 8 - 9 -', '8 - - - 6 - 4 -'][bar % 4],
        (k, t, l) => voice(d, 1, n(k) + (up ? 12 : 0), t, l * b * 0.9, 0.075, 'synth', 0, 0.45),
      )
      for (let k = 0; k < 16; k++) fm(d, 2, n(r + [0, 2, 4, 7, 4, 2][k % 6]) + 24, at(bar, k / 4), 0.16, 0.035, 2, 1, k % 2 ? 0.6 : -0.6)
      beat(at, bar, 4, 'oooXoooXoooXooXo', (t, g) => hat(d, 2, t, g * 0.08, 0.025, -0.35, 8200))
      beat(at, bar, 4, bar % 2 ? '..x..x..x..x.xxx' : '..x..x..x..x..x.', (t, g) => snare(d, 2, t, g * 0.14, 3000, 0.06))
      acid(d, 2, n(r) - 12, at(bar, 3.75), 0.2, 0.14, 1600, 4)
    }
    for (const bar of [0, 8]) crash(d, 1, at(bar), 0.12)
    swell(d, 1, at(8), 4 * b, 0.16)
    swell(d, 1, at(16), 4 * b, 0.18)
  },
}
// 5. Rift Crossing. B Phrygian in seven: two, two and three. The ground never falls where it is expected.
const rift: Sheet = {
  bpm: 296,
  bars: 24,
  beats: 7,
  write(d, at, b) {
    const n = scale(47, PHRYGIAN),
      roots = [0, 0, 1, 0, 0, 0, 5, 6, 3, 3, 1, 0]
    for (let bar = 0; bar < 24; bar++) {
      const r = roots[bar % 12],
        up = bar > 11
      line(at, bar, 1, bar % 2 ? '0 7 1 7 0 4 3' : '0 7 0 7 0 3 1', (k, t) => stab(d, 0, [n(r + k) + 12], t, 0.11, k ? 0.055 : 0.09, 2100, even(k)))
      if (bar % 4 === 0) sine(d, 0, hz(n(r) - 12), at(bar), 0.16, 0.5, 26 * b, 0.2)
      beat(at, bar, 7, 'X...X..', (t, g) => kick(d, 1, t, g * 0.66))
      beat(at, bar, 7, bar % 4 === 3 ? '..X..XX' : '..X..x.', (t, g) => snare(d, 1, t, g * 0.3))
      beat(at, bar, 7, 'x.oxo.oxx.oxoo', (t, g) => hat(d, 1, t, g * 0.08))
      line(at, bar, 1, '0 . 0 . 0 0 1', (k, t) => bass(d, 1, n(r + k) - 12, t, 0.22, 0.3, 620))
      if (bar % 2 === 0)
        line(at, bar, 1, [up ? '11 - 10 - 8 - -  7 - 8 - 7 5 -' : '7 - 8 - 7 - 5  4 - 5 - 4 3 -', up ? '8 - 7 - 5 - 4  5 - - - 7 8 -' : '3 - 4 - 5 - 7  8 - 7 - 5 - -'][(bar / 2) % 2], (k, t, l) => voice(d, 1, n(k) + 12, t, l * b * 0.92, 0.09, up ? 'string' : 'synth', 0.1))
      beat(at, bar, 7, 'XoxoXxo', (t, g, k) => taiko(d, 2, t, g * 0.32, k > 3 ? 84 : 66))
      line(at, bar, 0.5, '14 12 11 12 14 12 11 12 14 15 14 12 11 10', (k, t) => stab(d, 2, [n(k)], t, 0.05, 0.05, 3600, 0.35))
      if (bar % 4 === 0) choir(d, 2, [n(r), n(r + 2), n(r + 4)], at(bar), 12 * b, 0.05)
    }
    for (const bar of [0, 12]) crash(d, 1, at(bar), 0.12)
    swell(d, 1, at(12), 7 * b, 0.16)
    swell(d, 1, at(24), 7 * b, 0.16)
  },
}
// 6. Collapsing Hall. C minor. A broken drum beat at full speed below slow cellos and an old organ.
const hall: Sheet = {
  bpm: 164,
  bars: 16,
  beats: 4,
  write(d, at, b) {
    const n = scale(48, HARMONIC),
      roots = [0, 0, 5, 5, 3, 3, 4, 4, 0, 0, 2, 2, 5, 3, 4, 4]
    for (let bar = 0; bar < 16; bar++) {
      const r = roots[bar],
        up = bar > 7
      for (const k of [0, 2, 4]) for (const [h, g] of [[1, 0.05], [2, 0.035], [3, 0.014]]) sine(d, 0, hz(n(r + k)) * h, at(bar), g, 0.03, 4.6 * b, 0.4, (k - 2) * 0.2)
      line(at, bar, 0.5, ['0 - 2 4 - 2 4 7', '- - 4 2 - 4 2 1', '0 - 2 4 - 5 4 2', '4 - - 2 - - 1 -'][bar % 4], (k, t, l) => voice(d, 0, n(r + k) - 12, t, l * b, 0.085, 'string', -0.25))
      beat(at, bar, 4, bar % 2 ? 'X.....X..X......' : 'X.........X.....', (t, g) => kick(d, 1, t, g * 0.7))
      beat(at, bar, 4, bar % 4 === 3 ? '....X..o.o..X.xX' : '....X..o.o..X..o', (t, g) => snare(d, 1, t, g * 0.38, 2000))
      beat(at, bar, 4, 'x.x.x.xox.x.x.xo', (t, g) => hat(d, 1, t, g * 0.095))
      for (const [p, k, l] of [[0, 0, 0.5], [1.5, 0, 0.3], [2.5, 7, 0.25], [3, 4, 0.3]]) bass(d, 1, n(r + k) - 24, at(bar, p), l, 0.34, 520)
      if (bar % 2 === 0) line(at, bar, 0.5, [up ? '11 - - 9 - - 8 - 7 - 8 9 - - - -' : '7 - - 8 9 - 7 - 8 - - 7 6 - - -', up ? '9 - - 11 - - 12 - 11 - 9 8 - 7 - -' : '9 - - 8 7 - 5 - 6 - 7 - 4 - - -'][(bar / 2) % 2], (k, t, l) => horn(d, 1, n(k) + (up ? 0 : 0), t, 0.3 + l * b, 0.09))
      line(at, bar, 0.25, '7 7 . 7 9 . 7 7 . 7 7 . 11 9 8 9', (k, t) => stab(d, 2, [n(r + k)], t, 0.06, 0.06, 3000, 0.3))
      beat(at, bar, 4, 'X..X..X.X..X.XXX', (t, g, k) => tom(d, 2, t, g * 0.26, 90 + (k % 5) * 22))
      // Stones fall: a low hit with a long tail.
      if (bar % 4 === 2) taiko(d, 1, at(bar, 2.5), 0.5, 44)
    }
    for (const bar of [0, 8]) crash(d, 1, at(bar), 0.13)
    swell(d, 1, at(16), 4 * b, 0.16)
  },
}
// 7. The Crumbling Bastion. D Hijaz. An oud, a maqsum beat and a reed pipe that take turns.
const bastion: Sheet = {
  bpm: 128,
  bars: 16,
  beats: 4,
  write(d, at, b) {
    const n = scale(50, HIJAZ),
      roots = [0, 0, 3, 0, 1, 1, -1, 0, 3, 3, 4, 4, 1, -1, 0, 0]
    const oud = ['7 - 8 9 - 8 7 - 9 10 9 8 7 - . 7', '8 7 6 7 - . 7 8 9 - 8 - 7 - - -', '10 - 11 12 - 11 10 - 9 10 11 10 9 8 7 -', '9 8 7 8 9 8 7 6 7 - - - . . 4 6'],
      pipe = ['11 - - 12 11 10 9 - 10 - 9 8 9 - - -', '9 - 10 - 11 - 10 9 8 - 9 8 7 - - -', '14 - - 13 12 - 11 - 12 11 10 9 10 - - -', '9 10 9 8 7 - 8 - 7 - - - - - . .']
    for (let bar = 0; bar < 16; bar++) {
      const r = roots[bar],
        up = bar > 7
      if (bar % 2 === 0) pad(d, 0, [n(r) - 12, n(r + 4) - 12], at(bar), 7.6 * b, 0.04, 560)
      line(at, bar, 0.25, oud[bar % 4], (k, t, l) => {
        pluck(d, 0, n(k), t, 0.26, 0.45 + l * b, -0.15)
        if (up) pluck(d, 1, n(k) - 12, t, 0.15, 0.4 + l * b, 0.25)
      })
      beat(at, bar, 4, '..o...o...o...oo', (t, g) => hat(d, 0, t, g * 0.1, 0.06, 0.3, 5600))
      // Doum tek, tek doum, tek.
      beat(at, bar, 4, 'X.......X.......', (t, g) => doum(d, 1, t, g * 0.62))
      beat(at, bar, 4, bar % 4 === 3 ? '..X...X.o.ooXoXX' : '..X...X.o.o.X.oo', (t, g) => tek(d, 1, t, g * 0.3))
      for (const p of [0, 1.5, 2, 3]) bass(d, 1, n(r) - 12, at(bar, p), p === 2 ? 0.42 : 0.28, 0.3, 320)
      if (up) line(at, bar, 0.25, pipe[bar % 4], (k, t, l) => voice(d, 1, n(k), t, l * b * 0.95, 0.06, 'reed', 0.2, 0.35))
      else line(at, bar, 0.5, '7 . 7 . 8 7 . 7', (k, t) => stab(d, 1, [n(k), n(k) - 12], t, 0.12, 0.055, 2200, 0.25))
      for (let k = 0; k < 16; k++) tek(d, 2, at(bar, k / 4), k % 4 ? 0.07 : 0.14, 0.4)
      beat(at, bar, 4, 'X..X..X.X.X..X.X', (t, g) => taiko(d, 2, t, g * 0.34, 72))
      line(at, bar, 0.25, '0 0 7 0 1 0 7 0 0 0 7 0 8 7 4 1', (k, t) => stab(d, 2, [n(r + k)], t, 0.06, 0.06, 2600, -0.3))
    }
    for (const bar of [0, 8]) crash(d, 1, at(bar), 0.1)
  },
}
// 8. The Crimson Abyss. A minor in twelve. Rolling cellos, chains and a plucked line, always in threes.
const abyss: Sheet = {
  bpm: 414,
  bars: 16,
  beats: 12,
  write(d, at, b) {
    const n = scale(45, HARMONIC),
      roots = [0, 0, 5, 5, 3, 3, 4, 4, 2, 2, 5, 3, 0, 5, 4, 4]
    for (let bar = 0; bar < 16; bar++) {
      const r = roots[bar],
        up = bar > 7
      line(at, bar, 1, bar % 2 ? '0 4 7 4 7 9 7 4 7 4 2 4' : '0 4 7 9 7 4 0 4 7 11 9 7', (k, t) => stab(d, 0, [n(r + k)], t, 0.13, k ? 0.055 : 0.1, 1500, even(k), 0.3))
      if (bar % 2 === 0) pad(d, 0, [n(r) + 12, n(r + 2) + 12], at(bar), 22 * b, 0.03, 620)
      for (const p of bar % 2 ? [4, 10] : [10]) metal(d, 0, 830 + (bar % 3) * 90, at(bar, p), 0.05, 0.4, 0.5, 0.5)
      beat(at, bar, 12, 'X.....x..X..', (t, g) => kick(d, 1, t, g * 0.66))
      beat(at, bar, 12, bar % 4 === 3 ? '...X....oXXX' : '...X....oX..', (t, g) => snare(d, 1, t, g * 0.32, 1700))
      beat(at, bar, 12, 'x.ox.ox.ox.o', (t, g) => hat(d, 1, t, g * 0.095, 0.05))
      for (const [p, k] of [[0, 0], [2, 0], [5, 4], [6, 0], [8, 0], [11, 1]]) bass(d, 1, n(r + k) - 12, at(bar, p), 0.22, 0.28, 420)
      line(at, bar, 1, up ? ['11 - - 9 - 11 12 - - 11 - -', '9 - - 8 - 7 8 - - - - -', '14 - - 12 - 11 9 - - 11 - -', '8 - 9 8 - 6 7 - - - - .'][bar % 4] : ['7 - - . 8 9 8 - - 7 - -', '6 - - 7 - - 4 - - - . .', '9 - - . 8 9 11 - - 9 - -', '8 - - 6 - - 7 - - - . .'][bar % 4], (k, t, l) => {
        if (up) voice(d, 1, n(k) + 12, t, l * b * 0.95, 0.085, 'string', 0.1, 0.4)
        else pluck(d, 1, n(k) + 12, t, 0.26, 0.5 + l * b, 0.18, 0.5, 0.4)
      })
      beat(at, bar, 12, 'XooXooXooXxx', (t, g, k) => taiko(d, 2, t, g * 0.34, 62 + (k % 3) * 8))
      line(at, bar, 1, '14 . 14 15 . 14 12 . 11 12 . 11', (k, t) => stab(d, 2, [n(k)], t, 0.08, 0.06, 3200, 0.35))
      for (const p of [0, 6]) horn(d, 2, n(r) + (p ? 7 : 0), at(bar, p), 0.5, 0.07)
    }
    for (const bar of [0, 8]) crash(d, 1, at(bar), 0.12)
    swell(d, 1, at(8), 12 * b, 0.15)
    swell(d, 1, at(16), 12 * b, 0.15)
  },
}
// 9. The Shattered Glacier. E Dorian. Glass notes that glitter over a light, quick beat.
const glacier: Sheet = {
  bpm: 136,
  bars: 16,
  beats: 4,
  write(d, at, b) {
    const n = scale(52, DORIAN),
      roots = [0, 0, 3, 3, 2, 6, 0, 4, 0, 5, 3, 3, 2, 2, 6, 4]
    const glass = (l: Layer, k: number, t: number, g: number, len: number, pan: number) => {
      sine(d, l, hz(k), t, g, 0.002, len, 0.5, pan)
      sine(d, l, hz(k) * 3.01, t, g * 0.3, 0.002, len * 0.35, 0.5, pan)
      sine(d, l, hz(k) * 5.43, t, g * 0.1, 0.001, len * 0.15, 0.4, pan)
    }
    for (let bar = 0; bar < 16; bar++) {
      const r = roots[bar],
        up = bar > 7
      pad(d, 0, [n(r + 2), n(r + 4), n(r + 7)], at(bar), 3.8 * b, 0.03, 1200, 'triangle')
      line(at, bar, 0.25, bar % 2 ? '7 11 14 11 9 11 16 11 7 11 14 11 18 16 14 11' : '7 9 11 14 11 9 7 9 11 14 16 14 11 9 11 14', (k, t) => glass(0, n(r + k), t, 0.075, 0.35, even(k)))
      beat(at, bar, 4, 'X..x..X...X.....', (t, g) => kick(d, 1, t, g * 0.62, 52))
      beat(at, bar, 4, bar % 4 === 3 ? '....X.....o.X.oX' : '....X.....o.X...', (t, g) => {
        snare(d, 1, t, g * 0.26, 2900, 0.1)
        metal(d, 1, 1900, t, g * 0.05, 0.1, 0.1, 0.3)
      })
      beat(at, bar, 4, 'x.xox.xox.xox.xo', (t, g) => hat(d, 1, t, g * 0.07, 0.025, 0.35, 8400))
      line(at, bar, 0.25, '0 . . 0 . . 7 . 0 . 0 . 4 . 6 .', (k, t) => bass(d, 1, n(r + k) - 24, t, 0.2, 0.32, 560))
      line(at, bar, 0.5, up ? ['7 - 8 9 - 11 - 9', '- - 8 7 - 5 7 -', '8 - 9 11 - 12 - 11', '- - 9 - 8 - 6 -'][bar % 4] : ['. . 11 - 9 - 7 -', '8 - 9 - - - . .', '. . 9 - 8 - 7 -', '6 - 8 - - - . .'][bar % 4], (k, t, l) => voice(d, 1, n(k) + 12, t, l * b * 0.92, up ? 0.075 : 0.06, up ? 'string' : 'flute', -0.1, 0.45))
      for (let k = 0; k < 16; k++) glass(2, n(r + [0, 2, 4, 2][(k * 3) % 4]) + 24, at(bar, k / 4), k % 4 ? 0.035 : 0.06, 0.14, k % 2 ? -0.6 : 0.6)
      line(at, bar, 0.25, '7 . 7 7 . 7 7 . 9 . 9 9 . 8 7 .', (k, t) => stab(d, 2, [n(r + k) + 0], t, 0.07, 0.06, 3400, 0.25))
      beat(at, bar, 4, 'x.x.x.x.x.x.xxxx', (t, g) => tom(d, 2, t, g * 0.24, 140))
    }
    for (const bar of [0, 8]) crash(d, 1, at(bar), 0.13, 2)
    swell(d, 1, at(16), 3 * b, 0.15)
  },
}
// 10. The Solar Executioner. C Phrygian. Pistons, low brass and a clock that never slows.
const executioner: Sheet = {
  bpm: 140,
  bars: 16,
  beats: 4,
  write(d, at, b) {
    const n = scale(36, PHRYGIAN),
      roots = [0, 0, 1, 0, 5, 6, 1, 0, 3, 3, 1, 1, 5, 6, 1, 0]
    for (let bar = 0; bar < 16; bar++) {
      const r = roots[bar],
        up = bar > 7
      for (let i = 0; i < 8; i++) metal(d, 0, i % 2 ? 1250 : 1680, at(bar, i / 2), i % 4 ? 0.035 : 0.065, 0.08, i % 2 ? 0.4 : -0.4, 0.25)
      pad(d, 0, [n(r) + 12, n(r + 4) + 12], at(bar), 3.7 * b, 0.034, 560)
      line(at, bar, 0.25, '0 0 7 0 0 1 0 7 0 0 4 0 7 0 1 0', (k, t) => {
        stab(d, 0, [n(r + k) + 12], t, 0.08, 0.05, 1500)
        bass(d, 1, n(r + k), t, 0.15, 0.2, 560)
      })
      for (const p of [0, 1, 2, 3]) kick(d, 1, at(bar, p), 0.72, 46)
      for (const p of [1, 3]) {
        snare(d, 1, at(bar, p), 0.3, 1800, 0.14)
        metal(d, 1, 410, at(bar, p), 0.13, 0.2, 0, 0.3)
      }
      beat(at, bar, 4, '..X...X...X...Xo', (t, g) => hat(d, 1, t, g * 0.1, 0.05))
      line(at, bar, 0.5, up ? ['14 - 15 14 - 11 - -', '12 - 11 8 - 7 - -', '14 - 15 17 - 15 14 -', '15 - 14 - - - 7 8'][bar % 4] : ['7 . . 8 7 . 4 .', '7 - - - . . . .', '7 . . 8 10 . 8 .', '8 - 7 - - - . .'][bar % 4], (k, t, l) => horn(d, 1, n(k) + 12, t, 0.25 + l * b * 0.8, 0.1))
      line(at, bar, 0.25, '14 . 14 . 15 . 14 . 14 . 14 . 18 . 15 .', (k, t) => stab(d, 2, [n(k) + 12], t, 0.08, 0.06, 3300, 0.3))
      beat(at, bar, 4, '..X...X...X..XXX', (t, g) => tom(d, 2, t, g * 0.3, 110))
      if (bar % 2 === 0) choir(d, 2, [n(r) + 12, n(r + 4) + 12], at(bar), 1.2, 0.07)
    }
    for (const bar of [0, 8]) crash(d, 1, at(bar), 0.13)
    for (const bar of [4, 8, 12, 16]) hiss(d, 0, at(bar, -1), 0.07, 0.6, 'highpass', 3000, 0.7, 0.3, 0.4, 0.05)
  },
}
// 11. Volcano Core. F minor. War drums first, then shouts, low brass and strings that saw at the beat.
const volcano: Sheet = {
  bpm: 146,
  bars: 16,
  beats: 4,
  write(d, at, b) {
    const n = scale(41, MINOR),
      roots = [0, 0, 0, 0, 5, 5, 6, 6, 3, 3, 5, 5, 1, 1, 4, 4]
    for (let bar = 0; bar < 16; bar++) {
      const r = roots[bar],
        up = bar > 7
      // Three drummers. Each has a figure of its own, and only together they make the beat.
      beat(at, bar, 4, bar % 2 ? 'X..X..X..X.X.X..' : 'X..X..X..X..X...', (t, g) => taiko(d, 0, t, g * 0.4, 56))
      beat(at, bar, 4, '..x..x..x..x..xx', (t, g) => tom(d, 0, t, g * 0.2, 150))
      if (bar % 2 === 0) sine(d, 0, hz(n(r) - 12), at(bar), 0.14, 0.2, 7 * b, 0.1)
      beat(at, bar, 4, 'X...X...X...X...', (t, g) => taiko(d, 1, t, g * 0.52, 46))
      beat(at, bar, 4, bar % 4 === 3 ? 'o.oXo.oXo.XXXXXX' : 'o.oXo.oXo.oXo.XX', (t, g, k) => tom(d, 1, t, g * 0.26, k % 4 === 3 ? 205 : 128))
      beat(at, bar, 4, '....X.......X...', (t, g) => hiss(d, 1, t, g * 0.28, 0.13, 'bandpass', 1300, 0.7, 0, 0.35))
      line(at, bar, 0.25, '0 0 0 2 0 0 3 0 0 0 4 0 3 2 1 2', (k, t) => stab(d, 1, [n(r + k), n(r + k) + 12], t, 0.085, k ? 0.055 : 0.085, 1900, 0, 0.18))
      for (const p of [0, 1.5, 3]) bass(d, 1, n(r) - 12, at(bar, p), 0.36, 0.28, 360)
      // Shouts on the off beat.
      if (bar % 2) for (const p of up ? [0, 0.75, 1.5, 3] : [0, 0.75]) choir(d, 1, [n(r + 4), n(r + 7)], at(bar, p), 0.13, 0.1)
      if (bar > 3) line(at, bar, 0.5, up ? ['11 - - 10 9 - 7 -', '9 - 8 - 7 - - -', '8 - - 9 11 - 9 -', '8 - 7 - 6# - 7 -'][bar % 4] : ['7 - - 8 7 - 4 -', '5 - - 4 - - . .', '6 - - 7 8 - 7 -', '6 - - - 4 - . .'][bar % 4], (k, t, l, x) => horn(d, 1, n(k, x), t, 0.3 + l * b * 0.8, 0.1))
      beat(at, bar, 4, 'XxoXxoXxoXxoXxXx', (t, g, k) => tom(d, 2, t, g * 0.26, 96 + (k % 3) * 34))
      line(at, bar, 0.25, '7 7 . 7 7 . 8 7 . 7 9 . 8 . 7 .', (k, t) => stab(d, 2, [n(r + k) + 12], t, 0.06, 0.065, 3200, 0.3))
      for (const p of [0, 2]) horn(d, 2, n(r + (p ? 4 : 0)), at(bar, p), 0.7, 0.085)
    }
    for (const bar of [0, 8]) crash(d, 1, at(bar), 0.15, 2)
    for (const bar of [4, 8, 12, 16]) swell(d, 1, at(bar), 2 * b, 0.13)
  },
}
// 12. Laser Trap. A minor at 160. A bass line that snaps, machine drums, and alarms in the distance.
const lasers: Sheet = {
  bpm: 160,
  bars: 16,
  beats: 4,
  write(d, at, b) {
    const n = scale(45, MINOR),
      roots = [0, 0, 0, 0, 5, 5, 3, 3, 0, 0, 2, 2, 5, 6, 4, 4]
    for (let bar = 0; bar < 16; bar++) {
      const r = roots[bar],
        up = bar > 7,
        open = 500 + 260 * (bar % 8)
      line(at, bar, 0.25, '0 0 7 0 0 5 0 7 0 0 7 0 3 0 2 7', (k, t, l) => acid(d, 0, n(r + k) - 12, t, 0.15, k ? 0.13 : 0.17, open, 4.5))
      beat(at, bar, 4, 'o.x.o.x.o.x.o.xo', (t, g) => metal(d, 0, 2300, t, g * 0.035, 0.03, 0.45, 0.1))
      beat(at, bar, 4, 'X...X...X...X...', (t) => kick(d, 1, t, 0.74, 48))
      beat(at, bar, 4, bar % 4 === 3 ? '....X.......X.XX' : '....X.......X...', (t, g) => {
        clap(d, 1, t, g * 0.24)
        snare(d, 1, t, g * 0.2, 2500, 0.08)
      })
      // The machine: short clicks that keep changing place.
      beat(at, bar, 4, ['x.ox.oxo.xo.xoxo', 'xo.xo.xox.xoxo.x'][bar % 2], (t, g, k) => hiss(d, 1, t, g * 0.13, 0.016, 'bandpass', k % 3 ? 5200 : 2900, 3, even(k)))
      beat(at, bar, 4, '..X...X...X...X.', (t, g) => hat(d, 1, t, g * 0.11, 0.06, 0.15))
      for (const p of [0.5, 1.5, 2.5, 3.5]) bass(d, 1, n(r) - 24, at(bar, p), 0.16, 0.34, 480)
      line(at, bar, 0.25, up ? ['14 . 14 . 16 . 14 . 12 . 14 . 11 . . .', '12 . 12 . 14 . 12 . 11 . 9 . 11 . . .', '16 . 16 . 18 . 16 . 14 . 16 . 18 . . .', '14 . 13 . 12 . 11 . 9 . 11 . 12 . 13 .'][bar % 4] : ['7 . . 7 . . 9 . . 7 . . 11 . 9 .', '7 . . 7 . . 9 . . 11 . . 12 . 11 .'][bar % 2], (k, t) => {
        voice(d, 1, n(k) + 12, t, 0.09, 0.085, 'synth', 0, 0.35)
        voice(d, 1, n(k) + 12, t + 0.75 * b, 0.07, 0.03, 'synth', 0.5, 0.35)
      })
      for (let k = 0; k < 16; k++) fm(d, 2, n(r + [0, 4, 7, 9, 11, 9, 7, 4][k % 8]) + 24, at(bar, k / 4), 0.09, 0.05, 1, 2.2, even(k), 0.2)
      beat(at, bar, 4, 'x.xxx.xxx.xxxxxx', (t, g) => snare(d, 2, t, g * 0.11, 3400, 0.04))
      if (bar % 2 === 0) for (const p of [0, 0.5]) voice(d, 2, n(r + 7) + 24 - p * 2, at(bar, p), 0.2, 0.035, 'reed', p ? 0.5 : -0.5, 0.5)
    }
    for (const bar of [0, 8]) crash(d, 1, at(bar), 0.12)
    swell(d, 1, at(8), 4 * b, 0.18)
    swell(d, 1, at(16), 4 * b, 0.18)
  },
}
// 13. Abyssal Gap. E flat minor. The strings climb by half tones for eight bars, fall back, and climb again.
const gap: Sheet = {
  bpm: 142,
  bars: 16,
  beats: 4,
  write(d, at, b) {
    const n = scale(51, HARMONIC),
      climb = [0, 0, 1, 1, 2, 3, 4, 6]
    for (let bar = 0; bar < 16; bar++) {
      const up = bar > 7,
        low = [0, 0, 0, 0, -4, -4, -5, -1][bar % 8],
        x = climb[bar % 8]
      // Trembling strings. Louder on the way up.
      for (let k = 0; k < 16; k++) stab(d, 0, [51 + x + (k % 2 ? 0 : 7)], at(bar, k / 4), 0.07, 0.035 + 0.004 * (bar % 8), 1500 + 200 * (bar % 8), k % 2 ? 0.4 : -0.4, 0.4)
      if (bar % 2 === 0) sine(d, 0, hz(39 + low), at(bar), 0.2, 0.1, 7 * b, 0.2)
      for (const p of [0, 2.5]) pluck(d, 0, 63 + x, at(bar, p), 0.2, 1.3, p ? 0.3 : -0.3, 0.4, 0.6)
      beat(at, bar, 4, bar % 2 ? 'X..X..X...X..X..' : 'X..X......X..X..', (t, g) => kick(d, 1, t, g * 0.68))
      beat(at, bar, 4, bar % 8 === 7 ? 'X.X.X.X.XXXXXXXX' : bar % 4 === 3 ? '....X..o.o..XoXX' : '....X..o.o..X...', (t, g, k) => snare(d, 1, t, g * (bar % 8 === 7 ? 0.14 + k * 0.012 : 0.32), 1900))
      beat(at, bar, 4, 'x.xxx.xxx.xxx.xx', (t, g) => hat(d, 1, t, g * 0.07))
      line(at, bar, 0.25, '0 . 0 0 . 0 . 0 0 . 0 0 . 0 7 .', (k, t) => bass(d, 1, 39 + low + (k ? 12 : 0), t, 0.17, 0.27, 520))
      line(at, bar, 0.5, up ? ['7 - 9 8 - 7 6 -', '7 - - - 4 - - -', '8 - 9 10 - 9 8 -', '9 - - - - - . .', '11 - 10 9 - 8 7 -', '9 - 8 7 - 6 - -', '11 - - 12 - 11 9 -', '13 - - - - - - -'][bar % 8] : ['. . 4 - 5 - 4 -', '3 - - - 2 - - -', '. . 4 - 5 - 7 -', '6 - - - - - . .', '. . 7 - 8 - 7 -', '5 - - - 4 - - -', '7 - - 8 - 9 - -', '11 - - - - - - -'][bar % 8], (k, t, l) => voice(d, 1, n(k) + (up ? 12 : 0), t, l * b * 0.97, 0.09, 'string', 0.05, 0.4))
      beat(at, bar, 4, 'X..X..X..X..X.X.', (t, g, k) => taiko(d, 2, t, g * 0.36, 58 + (k % 4) * 9))
      line(at, bar, 0.25, '0 1 0 7 0 1 0 8 0 1 0 7 0 1 9 8', (k, t) => stab(d, 2, [n(k) + 12 + (x > 2 ? 2 : 0)], t, 0.055, 0.055, 3400, even(k)))
      if (bar % 4 === 0) choir(d, 2, [51 + x, 54 + x, 58 + x], at(bar), 14 * b, 0.055)
    }
    for (const bar of [0, 8]) {
      crash(d, 1, at(bar), 0.15, 2)
      taiko(d, 1, at(bar), 0.6, 42)
    }
    swell(d, 0, at(8), 8 * b, 0.1)
    swell(d, 1, at(16), 6 * b, 0.18)
  },
}
// 14. The Hourglass. Rast on C, with its real quarter tones. A zither in quick runs, a ticking clock and a riqq.
const hourglass: Sheet = {
  bpm: 148,
  bars: 16,
  beats: 4,
  write(d, at, b) {
    const n = scale(48, RAST),
      roots = [0, 0, 3, 0, 4, 4, 3, 0, 0, 3, 4, 3, 1, 4, 0, 0]
    const runs = ['7 8 9 10 11 10 9 8 9 10 11 12 11 - 9 -', '10 9 8 7 8 9 8 7 9 - 8 - 7 - . .', '11 12 13 14 13 12 11 10 11 12 11 10 9 - 10 -', '9 10 9 8 7 8 7 6 7 - - - 4 5 6 7'],
      reply = ['14 - 13 12 13 - 11 - 12 - 11 10 11 - - -', '11 - 10 9 10 - 8 - 9 8 7 8 9 - - -', '14 - 15 14 13 12 11 12 13 - 12 - 11 - - -', '12 11 10 9 8 9 8 7 7 - - - - - . .']
    for (let bar = 0; bar < 16; bar++) {
      const r = roots[bar],
        up = bar > 7
      // Tick and tock, and a grain of sand between them.
      for (let k = 0; k < 8; k++) metal(d, 0, k % 2 ? 1320 : 1980, at(bar, k / 2), k % 2 ? 0.045 : 0.075, 0.05, k % 2 ? 0.45 : -0.45, 0.2)
      beat(at, bar, 4, '.o.o.o.o.o.o.o.o', (t, g) => hiss(d, 0, t, g * 0.07, 0.03, 'highpass', 6500, 0.7, 0, 0.1))
      line(at, bar, 0.25, runs[bar % 4], (k, t, l) => {
        pluck(d, 0, n(k) + 12, t, 0.2, 0.3 + l * b, 0.2, 0.85, 0.3)
        pluck(d, 1, n(k), t, 0.12, 0.3 + l * b, -0.25, 0.6, 0.2)
      })
      // Saidi: two deep beats in the middle of the bar.
      beat(at, bar, 4, 'X.....X.X.......', (t, g) => doum(d, 1, t, g * 0.66))
      beat(at, bar, 4, bar % 4 === 3 ? '..X.o...o.o.XoXX' : '..X.o...o.o.X.oo', (t, g) => tek(d, 1, t, g * 0.32))
      beat(at, bar, 4, 'x.xxx.xxx.xxx.xx', (t, g) => hiss(d, 1, t, g * 0.075, 0.045, 'highpass', 7600, 0.8, 0.3, 0.1))
      for (const [p, k] of [[0, 0], [1.5, 0], [2, 0], [3, 4]]) bass(d, 1, n(r + k) - 12, at(bar, p), 0.28, 0.32, 360)
      if (up) line(at, bar, 0.25, reply[bar % 4], (k, t, l) => voice(d, 1, n(k), t, l * b * 0.95, 0.075, bar % 8 > 3 ? 'reed' : 'flute', 0.05, 0.4))
      else line(at, bar, 0.5, '. 7 7 . 7 . 8 9', (k, t) => stab(d, 1, [n(r + k), n(r + k) - 12], t, 0.1, 0.05, 2300, 0.3))
      beat(at, bar, 4, 'X.xxX.xxX.xxXxxx', (t, g, k) => tek(d, 2, t, g * 0.17, k % 2 ? 0.5 : -0.5))
      beat(at, bar, 4, 'X..X..X.X..X..X.', (t, g) => taiko(d, 2, t, g * 0.36, 70))
      line(at, bar, 0.25, '7 7 8 7 9 7 8 7 11 7 9 7 8 7 6 7', (k, t) => stab(d, 2, [n(k) + 12], t, 0.05, 0.055, 3000, 0.25))
    }
    for (const bar of [0, 8]) crash(d, 1, at(bar), 0.1)
    metal(d, 0, hz(60), at(0), 0.16, 2.6, 0, 0.6)
    metal(d, 0, hz(67), at(8), 0.16, 2.6, 0, 0.6)
  },
}
// 15. Vertical Arena. Every four bars the whole piece steps up into a higher key. The climb ends where it began.
const tower: Sheet = {
  bpm: 152,
  bars: 16,
  beats: 4,
  write(d, at, b) {
    const keys = [47, 50, 53, 56],
      roots = [0, 4, 5, 3]
    for (let bar = 0; bar < 16; bar++) {
      const n = scale(keys[bar >> 2], MAJOR),
        r = roots[bar % 4],
        floor = bar >> 2
      line(at, bar, 0.25, '0 2 4 7 2 4 7 9 4 7 9 11 7 9 11 14', (k, t) => pluck(d, 0, n(r + k) + 12, t, 0.12 + k * 0.004, 0.35, k / 14 - 0.5, 0.8, 0.35))
      pad(d, 0, [n(r), n(r + 2), n(r + 4)], at(bar), 3.8 * b, 0.032, 900 + floor * 250)
      beat(at, bar, 4, 'X...X...X...X...', (t) => kick(d, 1, t, 0.64, 50))
      beat(at, bar, 4, bar % 4 === 3 ? '....X...X.X.XXXX' : '....X..o....X..o', (t, g, k) => snare(d, 1, t, g * (bar % 4 === 3 ? 0.17 + k * 0.01 : 0.28), 2200))
      // One more cymbal stroke on every floor.
      beat(at, bar, 4, ['x...x...x...x...', 'x.x.x.x.x.x.x.x.', 'x.xxx.xxx.xxx.xx', 'xxxxxxxxxxxxxxxx'][floor], (t, g) => hat(d, 1, t, g * 0.075))
      line(at, bar, 0.25, '0 . 0 . 7 0 . 0 0 . 0 . 7 . 4 .', (k, t) => bass(d, 1, n(r + k) - 24, t, 0.19, 0.28, 620))
      line(at, bar, 0.5, ['0 - 2 4 - 5 7 -', '8 - 7 - 6 - 4 -', '5 - 7 9 - 10 12 -', '11 - - 9 - 7 8 9'][bar % 4], (k, t, l) => {
        if (floor % 2) voice(d, 1, n(k) + 12, t, l * b * 0.93, 0.08, 'string', 0, 0.4)
        else horn(d, 1, n(k) + 12, t, 0.25 + l * b * 0.8, 0.085)
      })
      line(at, bar, 0.25, '7 9 11 14 9 11 14 16 7 9 11 14 11 14 16 18', (k, t) => fm(d, 2, n(r + k) + 12, t, 0.14, 0.05, 2, 1.4, even(k), 0.3))
      beat(at, bar, 4, 'X..X..X.X..X..XX', (t, g, k) => taiko(d, 2, t, g * 0.32, 64 + floor * 6 + (k % 4) * 5))
      stab(d, 2, [n(r) + 12, n(r + 2) + 12, n(r + 4) + 12], at(bar), 0.3, 0.06, 3000)
    }
    for (const bar of [0, 4, 8, 12]) {
      crash(d, 1, at(bar), 0.12)
      swell(d, 1, at(bar + 4), 2 * b, 0.13)
    }
  },
}
// The deciding round. D minor. Full drums, choir and strings from the first bar; nothing here is held back.
const showdown: Sheet = {
  bpm: 156,
  bars: 16,
  beats: 4,
  write(d, at, b) {
    const n = scale(50, HARMONIC),
      roots = [0, 0, 5, 5, 3, 3, 4, 4, 0, 2, 5, 3, 1, 1, 4, 4]
    for (let bar = 0; bar < 16; bar++) {
      const r = roots[bar],
        up = bar > 7
      line(at, bar, 0.25, '0 7 4 7 0 7 4 7 0 8 4 8 0 7 6 7', (k, t) => stab(d, 0, [n(r + k)], t, 0.09, k ? 0.055 : 0.09, 2100, even(k)))
      for (const p of [0, 2]) taiko(d, 0, at(bar, p), p ? 0.25 : 0.42, 48)
      if (bar % 2 === 0) choir(d, 0, [n(r), n(r + 2), n(r + 4)], at(bar), 7 * b, 0.055)
      beat(at, bar, 4, 'X..X..X.X..X..X.', (t, g) => kick(d, 1, t, g * 0.66))
      beat(at, bar, 4, bar % 4 === 3 ? '....X..x....XxXX' : '....X..o....X..o', (t, g) => snare(d, 1, t, g * 0.36, 1800, 0.15))
      beat(at, bar, 4, 'x.xxx.xxx.xxx.xx', (t, g) => hat(d, 1, t, g * 0.08))
      line(at, bar, 0.25, '0 0 . 0 0 . 0 . 0 0 . 0 7 . 6 .', (k, t) => bass(d, 1, n(r + k) - 24, t, 0.17, 0.28, 560))
      if (bar % 2 === 0)
        line(at, bar, 0.5, [up ? '14 - - 13 14 - 11 - 12 - - 11 9 - - -' : '7 - - 6 7 - 9 - 8 - - 7 4 - - -', up ? '16 - 14 13 14 - 15 - 13 - - - 11 - - -' : '9 - 8 7 8 - 10 - 9 - 8 - 6 - - -'][(bar / 2) % 2], (k, t, l) => {
          horn(d, 1, n(k), t, 0.3 + l * b * 0.9, 0.1)
          voice(d, 1, n(k) + 12, t, l * b * 0.95, 0.06, 'string', 0.3, 0.4)
        })
      beat(at, bar, 4, 'XxXxXxXxXxXxXXXX', (t, g, k) => tom(d, 2, t, g * 0.24, 100 + (k % 8) * 12))
      line(at, bar, 0.25, '14 . 13 14 . 13 14 . 16 . 14 13 . 11 13 .', (k, t) => stab(d, 2, [n(k), n(k) + 12], t, 0.06, 0.05, 3600, 0.3))
      for (const p of [0, 1.5, 3]) choir(d, 2, [n(r + 4), n(r + 7)], at(bar, p), 0.16, 0.09)
      if (bar % 4 === 0) metal(d, 2, hz(n(r)), at(bar), 0.16, 2, 0, 0.5)
    }
    for (const bar of [0, 4, 8, 12]) crash(d, 1, at(bar), 0.15, 1.8)
    swell(d, 1, at(8), 4 * b, 0.18)
    swell(d, 1, at(16), 4 * b, 0.18)
  },
}
// The results. D major: a fanfare that answers the showdown, then an easy march back to the lobby.
const triumph: Sheet = {
  bpm: 126,
  bars: 12,
  beats: 4,
  write(d, at, b) {
    const n = scale(50, MIXED),
      roots = [0, 3, 6, 0, 0, 3, 4, 0, 5, 3, 6, 4]
    for (let bar = 0; bar < 12; bar++) {
      const r = roots[bar],
        calm = bar > 3
      pad(d, 0, [n(r), n(r + 2), n(r + 4)], at(bar), 3.8 * b, 0.036, 1000)
      line(at, bar, 0.5, '0 4 7 4 9 7 4 7', (k, t) => pluck(d, 0, n(r + k) + 12, t, 0.17, 0.7, even(k), 0.6, 0.35))
      line(at, bar, 0.5, calm ? ['4 - 5 7 - 8 9 -', '8 - 7 5 - - . .', '7 - 8 9 - 11 9 -', '7 - - - - - . .'][bar % 4] : ['0 0 0 4 - - 7 -', '8 - - 7 5 - 7 -', '6 6 6 8 - - 9 -', '11 - - - - - . .'][bar], (k, t, l) => horn(d, 1, n(k) + 12, t, 0.25 + l * b, calm ? 0.06 : 0.11))
      beat(at, bar, 4, calm ? 'X.....x.X.......' : 'X..xX..xX..xX.xx', (t, g) => taiko(d, 1, t, g * (calm ? 0.32 : 0.46), 58))
      beat(at, bar, 4, '....X..o....X.oo', (t, g) => snare(d, 1, t, g * 0.22, 2200))
      bass(d, 1, n(r) - 12, at(bar), 0.7, 0.3, 360)
      bass(d, 1, n(r) - 12, at(bar, 2), 0.5, 0.24, 360)
      for (let k = 0; k < 8; k++) hat(d, 2, at(bar, k / 2), 0.07)
      fm(d, 2, n(r + 7) + 12, at(bar), 1.4, 0.08, 3.5, 1.2, 0.2, 0.5)
    }
    crash(d, 1, at(0), 0.18, 2.4)
    crash(d, 1, at(3), 0.12, 2)
  },
}
export const sheets: Record<Piece, Sheet> = { courtyard, brassworks, aqueduct, moonspire, rift, hall, bastion, abyss, glacier, executioner, volcano, lasers, gap, hourglass, tower, showdown, triumph }
