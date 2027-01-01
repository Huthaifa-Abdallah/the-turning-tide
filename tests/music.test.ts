import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { render } from '../src/compose.ts'
import { string } from '../src/synth.ts'
import { pieces, RATE } from '../src/tracks.ts'

const db = (v: Float32Array) => 20 * Math.log10(Math.sqrt(v.reduce((a, x) => a + x * x, 0) / v.length))
for (const name of pieces)
  test(name + ' loops cleanly, never clips and keeps every layer audible', () => {
    const at = performance.now(),
      v = render(name),
      ms = performance.now() - at,
      n = v[0].length,
      sum = v[0].map((x, i) => x + v[2][i] + v[4][i])
    let peak = 0,
      step = 0
    for (let i = 0; i < n; i++) {
      peak = Math.max(peak, Math.abs(sum[i]))
      if (i) step = Math.max(step, Math.abs(sum[i] - sum[i - 1]))
    }
    const bars = Array.from({ length: 16 }, (_, k) => db(sum.subarray(Math.floor((k * n) / 16), Math.floor(((k + 1) * n) / 16))))
    const layers = [0, 2, 4].map((k) => db(v[k]))
    console.log(name, Math.round(ms) + ' ms', (n / RATE).toFixed(1) + ' s', 'layers', layers.map((x) => x.toFixed(1)).join(' '), 'peak', peak.toFixed(2))
    assert.ok(v.every((c) => c.every(Number.isFinite)))
    assert.ok(peak > 0.5 && peak <= 0.93)
    assert.ok(Math.abs(sum[0] - sum[n - 1]) <= step, 'click at the loop point')
    assert.ok(Math.max(...bars) - Math.min(...bars) < 9, 'a hole in the music')
    assert.ok(layers.every((x) => x > -42 && x < -8), 'a silent or crushing layer')
    if (process.env.WAV) {
      // A listening copy: the last layer joins in the second half.
      const out = Buffer.alloc(44 + n * 4)
      out.write('RIFF', 0)
      out.writeUInt32LE(36 + n * 4, 4)
      out.write('WAVEfmt ', 8)
      out.writeUInt32LE(16, 16)
      out.writeUInt16LE(1, 20)
      out.writeUInt16LE(2, 22)
      out.writeUInt32LE(RATE, 24)
      out.writeUInt32LE(RATE * 4, 28)
      out.writeUInt16LE(4, 32)
      out.writeUInt16LE(16, 34)
      out.write('data', 36)
      out.writeUInt32LE(n * 4, 40)
      for (let i = 0; i < n; i++) for (const s of [0, 1]) out.writeInt16LE(Math.round(32767 * Math.max(-1, Math.min(1, v[s][i] + v[2 + s][i] + (i > n / 2 ? v[4 + s][i] : 0)))), 44 + i * 4 + s * 2)
      mkdirSync(process.env.WAV, { recursive: true })
      writeFileSync(process.env.WAV + '/' + name + '.wav', out)
    }
  })
test('Plucked strings are in tune within five cents', () => {
  for (const note of [38, 50, 62, 70, 76]) {
    const v = string(note, 0.55),
      want = RATE / (440 * 2 ** ((note - 69) / 12)),
      from = 6000,
      // The best shift near many periods gives the pitch far more finely than one period would. With 30 at most, the
      // search below stays inside half a period and cannot lock on to a neighbour.
      many = Math.min(30, Math.floor(4000 / want))
    let best = 0,
      at = 0
    const score = (lag: number) => {
      let s = 0
      for (let i = 0; i < 8000; i++) s += v[from + i] * v[from + i + lag]
      return s
    }
    for (let lag = Math.floor(want * many * 0.985); lag < want * many * 1.015; lag++) {
      const s = score(lag)
      if (s > best) [best, at] = [s, lag]
    }
    const [a, b, c] = [score(at - 1), best, score(at + 1)],
      period = (at + (a - c) / (2 * (a - 2 * b + c))) / many,
      cents = 1200 * Math.log2(want / period)
    assert.ok(Math.abs(cents) < 5, note + ' is off by ' + cents.toFixed(1) + ' cents')
  }
})
