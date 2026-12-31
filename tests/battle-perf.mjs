import { useArabic } from './arabic-canvas.mjs'
import { build } from 'esbuild'
import { cpus } from 'node:os'
import { chromium } from 'playwright-core'
import { match, presets, fighter, FIRE } from '../src/arena/model.ts'
import { begin, step } from '../src/arena/sim.ts'
import { pack } from '../src/arena/wire.ts'
import { stages } from '../src/arena/maps.ts'
// MAP picks another stage. Its crates and platforms are then kept awake and its ice is cracked, the worst case.
const map = Number(process.env.MAP || 1)
const root = process.env.TEST_URL || 'http://127.0.0.1:4173'
function scene() {
  const s = match(71, { ...presets.party, map })
  s.players = Array.from({ length: 5 }, (_, i) => fighter(i + 1, i, 'Fighter ' + (i + 1), i))
  begin(s)
  s.phase = 'live'
  s.t = 960
  s.moment = { start: 876, side: 0 }
  for (const a of s.items) a.wait = 0
  s.monsters = [0, 1].map((i) => ({
    id: -1 - i,
    kind: i * 2,
    x: 523 + i * 343,
    y: 650,
    hp: 42,
    vx: 0,
    vy: 0,
    hurt: 0,
    lock: 10,
    target: 1,
    warn: 0,
    wind: 18,
    reach: 118,
    strike: 3 + i,
    start: 940,
    attack: 0,
    cd: 0,
    life: 650,
    angle: 0,
  }))
  s.bullets = Array.from({ length: 96 }, (_, i) => ({
    id: 10 + i,
    owner: (i % 5) + 1,
    gun: i % 4,
    x: 20 + ((i * 79) % 1240),
    y: 123 + ((i * 137) % 510),
    vx: i % 2 ? 18 : -18,
    vy: -1,
    left: 450,
  }))
  if (map > 5) {
    s.bodies.forEach((b, i) => Object.assign(b, { rest: 0, a: b.a + (i % 3) * 0.004 }))
    stages[map].blocks.forEach((b, i) => b.kind === 'frost' && (s.wear[i] = b.tough * 0.8))
  }
  return s
}
function report(times) {
  times.sort((a, b) => a - b)
  const q = (p) => +times[Math.floor(times.length * p)].toFixed(3)
  return {
    median: q(0.5),
    p95: q(0.95),
    p99: q(0.99),
    max: times.at(-1).toFixed(2),
    over25: times.filter((n) => n > 25).length,
  }
}
console.log(cpus()[0].model, process.version)
const work = [],
  moves = new Map([1, 2, 3, 4, 5].map((i) => [i, { angle: 0, bits: FIRE }]))
for (let i = 0; i < 1500; i++) {
  const s = scene(),
    t = performance.now()
  step(s, moves)
  if (i % 2 === 0) JSON.stringify(pack(s, {}))
  if (i > 199) work.push(performance.now() - t)
}
console.log(stages[map].name, '· Server ms at 96 projectiles with alternate snapshots', report(work))
const bundle = await build({
  stdin: {
    contents: "export {setLanguage} from './src/i18n/index.ts';export * from './src/arena/draw.ts'",
    resolveDir: process.cwd(),
  },
  bundle: true,
  format: 'iife',
  globalName: 'draw',
  write: false,
})
const br = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const page = await br.newPage({ viewport: { width: 1280, height: 720 }, serviceWorkers: 'block' })
  await page.route(root + '/benchmark', (r) =>
    r.fulfill({
      contentType: 'text/html',
      body: '<body style="margin:0"><canvas width="1280" height="720"></canvas></body>',
    }),
  )
  await page.goto(root + '/benchmark')
  await page.addScriptTag({ content: bundle.outputFiles[0].text })
  await useArabic(page, root, 'draw')
  const times = await page.evaluate(
    (s) =>
      new Promise((resolve) => {
        const canvas = document.querySelector('canvas'),
          durations = [],
          paint = [],
          fx = Array.from({ length: 40 }, (_, i) => ({
            type: 'impact',
            x: 72 + ((i * 107) % 1111),
            y: 222 + ((i * 33) % 390),
            at: 0,
          }))
        let prior = 0,
          count = 0
        function frame(now) {
          s.t = 960 + (count % 350)
          s.players.forEach((p, i) => {
            p.x += Math.sin(s.t * 0.05 + i)
            p.dx = 4
          })
          s.bullets.forEach((b) => (b.x = (1280 + b.x + b.vx) % 1280))
          fx.forEach((v, i) => (v.at = now - ((i * 43 + s.t * 16) % 490)))
          const start = performance.now()
          draw.paint(canvas, s, now, 1, [600, 355], fx, true, false, true, 'E')
          if (count++ > 60) {
            durations.push(now - prior)
            paint.push(performance.now() - start)
          }
          prior = now
          if (durations.length >= 300) resolve({ durations, paint })
          else requestAnimationFrame(frame)
        }
        requestAnimationFrame(frame)
      }),
    scene(),
  )
  console.log(
    'Chrome',
    br.version(),
    '1280x720, 300 frames, 5 players, 96 shots, 40 effects, 2 monsters, lifts, 4 drops, piston event',
  )
  console.log(
    'Frame ms',
    report(times.durations),
    'draw submission ms',
    report(times.paint),
    'FPS',
    (300000 / times.durations.reduce((a, b) => a + b)).toFixed(1),
  )
} finally {
  await br.close()
}
