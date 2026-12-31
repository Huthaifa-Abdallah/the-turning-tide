// Measures how the Arena answers the jump key. Run against another checkout with SRC=../other/src/arena.
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
const src = resolve(process.env.SRC || 'src/arena')
const load = (f) => import(pathToFileURL(resolve(src, f)).href)
const { fighter, JUMP, DASH, R, L } = await load('model.ts')
const { move } = await load('move.ts')
const floor = { x: 0, y: 650, w: 1280, h: 70, kind: 'wall', dx: 0, dy: 0 }
const ms = (n) => (n === null ? 'lost' : Math.round((n * 1000) / 60) + ' ms')
function play(at, blocks, bits, ticks = 200) {
  const p = Object.assign(fighter(1, 0, 'a', 0), { x: 500, y: 650, ground: 0, grace: 6, hp: 150 }, at)
  const log = []
  for (let t = 0; t < ticks; t++) {
    const was = p.dy
    move(p, { bits: bits(t, p), angle: 0 }, blocks, blocks)
    log.push({ x: p.x, y: p.y, dx: p.dx, dy: p.dy, ground: p.ground, jumped: p.dy < -10 && was > -10 })
  }
  return log
}
const flat = [floor]
const single = play({}, flat, (t) => (t < 40 ? JUMP : 0))
const land = single.findIndex((v, i) => i > 3 && v.ground >= 0)
console.log('press to lift on the ground', ms(play({}, flat, (t) => (t === 0 ? JUMP : 0)).findIndex((v) => v.jumped)))
console.log('full jump: height', Math.round(650 - Math.min(...single.map((v) => v.y))), 'px, back on the ground after', ms(land))
const tap = play({}, flat, (t) => (t < 2 ? JUMP : 0))
console.log('short tap: height', Math.round(650 - Math.min(...tap.map((v) => v.y))), 'px, back after', ms(tap.findIndex((v, i) => i > 3 && v.ground >= 0)))
// Both jumps are used. The next press comes this many ticks before the feet touch down.
const twice = (press) => play({}, flat, (t) => ((t < 12 || (t >= 20 && t < 40) || (press && t >= press && t < press + 4)) ? JUMP : 0), 260)
const down = twice(0).findIndex((v, i) => i > 25 && v.ground >= 0)
let early = 0
for (let k = 1; k < 20; k++) if (twice(down - k).some((v, i) => i > 30 && v.jumped)) early = k
console.log('earliest remembered press before landing', ms(early))
// A press while a dash is still running.
const dash = (k) => {
  const log = play({}, flat, (t) => (t < 1 ? DASH | R : R) | (t >= k && t < k + 3 ? JUMP : 0), 60)
  const i = log.findIndex((v) => v.jumped)
  return i < 0 ? null : i - k
}
console.log('jump pressed 1, 3, 5, 7 ticks into a dash lifts after', [1, 3, 5, 7].map((k) => ms(dash(k))).join(', '))
const turn = play({ dx: 5.2 }, flat, () => L, 40)
console.log('full turn on the ground', ms(turn.findIndex((v) => v.dx <= -5.1)))
const air = play({ dx: 5.2, y: 300, ground: -1 }, flat, () => L, 40)
console.log('full turn in the air', ms(air.findIndex((v) => v.dx <= -5.1)))
let hops = 0
const repeat = play({}, flat, (t, p) => (p.ground >= 0 || (p.dy > 0 && p.y > 600) ? (t % 2 ? JUMP : 0) : p.dy < 0 ? JUMP : 0), 600)
for (const v of repeat) hops += v.jumped
console.log('jumps in ten seconds of mashing', hops)
