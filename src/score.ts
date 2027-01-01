import { Howler } from 'howler'
import { RATE, type Piece } from './tracks.ts'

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
// The last three are kept, because each takes about 20 MB once it is decoded: the one that plays, the one prepared for
// the next round, and the one before.
const KEEP = 3
let kept: { name: Piece; loops: Promise<AudioBuffer[]> }[] = []
function loops(name: Piece) {
  let one = kept.find((k) => k.name === name)
  if (!one) {
    one = { name, loops: render(name) }
    one.loops.catch(() => (kept = kept.filter((k) => k !== one)))
  }
  kept = [one, ...kept.filter((k) => k !== one)].slice(0, KEEP)
  return one.loops
}
/** Has a piece ready before it is needed, so a new stage starts with its music and not two seconds later. */
export const prepare = (name: Piece) => void loops(name).catch(() => {})
// How loud the three layers are. The last one grows with every fighter who falls.
export const layers = (heat: number) => [1, heat < 0 ? 0 : 1, Math.max(0, Math.min(1, heat))]
// Behaves like the part of a Howl that audio.ts uses, plus heat for the layers.
export class Score {
  private out: GainNode | null = null
  private gains: GainNode[] = []
  private sources: AudioBufferSourceNode[] = []
  private door: BiquadFilterNode | null = null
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
  // -1 waiting, 0 fighting, rising to 1 for the last two, 2 overtime. While a round is announced only the ground plays,
  // muffled, and it opens slowly. The drums are there on the first tick of the fight.
  heat(v: number) {
    const was = this.warmth
    this.warmth = v
    if (!this.door) return
    const now = Howler.ctx.currentTime,
      start = was < 0 && v >= 0,
      f = this.door.frequency
    layers(v).forEach((g, i) => this.gains[i].gain.setTargetAtTime(g, now, start ? 0.04 : 0.45))
    f.cancelScheduledValues(now)
    f.setValueAtTime(Math.max(300, f.value), now)
    if (v < 0) {
      f.exponentialRampToValueAtTime(900, now + 0.5)
      f.exponentialRampToValueAtTime(5200, now + 3.4)
    } else f.exponentialRampToValueAtTime(15500, now + (start ? 0.06 : 0.4))
    // Overtime runs a little faster.
    for (const s of this.sources) s.playbackRate.setTargetAtTime(this.speed * (v > 1 ? 1.045 : 1), now, 0.6)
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
        this.door = ctx.createBiquadFilter()
        this.door.type = 'lowpass'
        this.door.Q.value = 0.5
        this.door.frequency.value = this.warmth < 0 ? 900 : 15500
        this.door.connect(this.out)
        const start = ctx.currentTime + 0.05
        this.gains = list.map(() => {
          const g = ctx.createGain()
          g.gain.value = 0
          g.connect(this.door!)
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
      // No music is better than a broken match. The next call tries again.
      .catch(() => {})
  }
  stop() {
    this.turn++
    clearTimeout(this.timer)
    for (const s of this.sources) s.stop()
    this.out?.disconnect()
    this.door = null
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
