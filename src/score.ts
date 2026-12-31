import { Howler } from 'howler'
import { RATE, type Piece } from './compose.ts'

// Plays a composed piece as three loops in step: a calm base, the fight itself, and a layer for the last two fighters
// and overtime. The samples are computed in a worker, so the game keeps its frame rate and nothing is downloaded.
const render = (name: Piece) =>
  new Promise<AudioBuffer[]>((done, fail) => {
    const w = new Worker(new URL('./compose.worker.ts', import.meta.url), { type: 'module' })
    w.onerror = () => {
      w.terminate()
      fail(new Error('music'))
    }
    w.onmessage = (e: MessageEvent<Float32Array<ArrayBuffer>[]>) => {
      w.terminate()
      done(
        [0, 1, 2].map((l) => {
          const b = new AudioBuffer({ length: e.data[0].length, sampleRate: RATE, numberOfChannels: 2 })
          b.copyToChannel(e.data[l * 2], 0)
          b.copyToChannel(e.data[l * 2 + 1], 1)
          return b
        }),
      )
    }
    w.postMessage(name)
  })
// Only the last piece is kept: each takes about 30 MB once it is decoded.
let kept: { name: Piece; loops: Promise<AudioBuffer[]> } | null = null
const loops = (name: Piece) => {
  if (kept?.name !== name) kept = { name, loops: render(name) }
  return kept.loops
}
// Behaves like the part of a Howl that audio.ts uses, plus heat for the layers.
export class Score {
  private out: GainNode | null = null
  private gains: GainNode[] = []
  private sources: AudioBufferSourceNode[] = []
  private loud = 0
  private speed = 1
  private warmth = 0
  private timer = 0
  private turn = 0
  constructor(readonly name: Piece) {}
  volume(): number
  volume(v: number): void
  volume(v?: number) {
    if (v === undefined) return this.loud
    this.loud = v
    if (this.out) this.out.gain.setTargetAtTime(v, Howler.ctx.currentTime, 0.02)
  }
  rate(v: number) {
    this.speed = v
    for (const s of this.sources) s.playbackRate.value = v
  }
  // -1 waiting, 0 fighting, 1 the last two, 2 overtime.
  heat(v: number) {
    this.warmth = v
    const want = [1, v < 0 ? 0 : 1, v > 1 ? 1 : v > 0 ? 0.6 : 0]
    this.gains.forEach((g, i) => g.gain.setTargetAtTime(want[i], Howler.ctx.currentTime, 0.45))
  }
  play() {
    const turn = ++this.turn
    void loops(this.name)
      .then((list) => {
        const ctx = Howler.ctx
        if (turn !== this.turn || !ctx) return
        this.out = ctx.createGain()
        this.out.gain.value = this.loud
        this.out.connect(Howler.masterGain)
        const start = ctx.currentTime + 0.05
        this.gains = list.map(() => {
          const g = ctx.createGain()
          g.gain.value = 0
          g.connect(this.out!)
          return g
        })
        this.sources = list.map((b, i) => {
          const s = ctx.createBufferSource()
          s.buffer = b
          s.loop = true
          s.playbackRate.value = this.speed
          s.connect(this.gains[i])
          s.start(start)
          return s
        })
        this.gains[0].gain.value = 1
        this.heat(this.warmth)
      })
      .catch(() => {
        // No music is better than a broken match. The next call tries again.
        if (kept?.name === this.name) kept = null
      })
  }
  stop() {
    this.turn++
    clearTimeout(this.timer)
    for (const s of this.sources) s.stop()
    this.out?.disconnect()
    this.sources = []
    this.gains = []
    this.out = null
  }
  off() {
    clearTimeout(this.timer)
  }
  fade(_from: number, to: number, ms: number, done?: () => void) {
    clearTimeout(this.timer)
    this.loud = to
    if (this.out) {
      const g = this.out.gain,
        now = Howler.ctx.currentTime
      g.cancelScheduledValues(now)
      g.setValueAtTime(g.value, now)
      g.linearRampToValueAtTime(to, now + ms / 1000)
    }
    if (done) this.timer = window.setTimeout(done, ms)
  }
}
