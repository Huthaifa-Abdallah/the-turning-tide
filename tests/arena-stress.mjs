// The heaviest moments the arena can produce, measured. First the server's work in Node, then real frames in Chrome.
//   node --expose-gc --experimental-strip-types tests/arena-stress.mjs
// SCENES=mini,holes  picks scenes. PART=server or browser runs one half. ROOT=../other measures another checkout:
// "fight" uses nothing but what every version has, so two versions can be compared with it.
// SOAK=10 plays that many minutes of matches in one go and watches the memory.
import { PerformanceObserver } from 'node:perf_hooks'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const root = resolve(process.env.ROOT || '.'),
  from = (p) => import(pathToFileURL(root + '/src/arena/' + p).href)
const A = { model: await from('model.ts'), sim: await from('sim.ts'), bot: await from('bot.ts'), rigid: await from('rigid.ts') }
const { pack } = await from('wire.ts')
// Runs in Node and, as text, in the page. hold is called before every tick.
const scenes = {
  fight: { map: 1, text: 'five expert bots, Brassworks' },
  towers: { map: 6, text: 'the same on the Crumbling Bastion' },
  glacier: { map: 8, text: 'the same on the Shattered Glacier' },
  cannon: { map: 9, text: 'the same on the Solar Executioner' },
  mini: { map: 10, gun: 12, kit: 5, text: 'five Miniguns, all with Overcharge' },
  holes: { map: 1, gun: 11, kit: 3, text: 'five overlapping black holes full of grenades' },
  grenades: { map: 11, gun: 11, kit: 1, text: 'five Grenade Launchers and orbs in the Laser Trap' },
  crates: { map: 6, gun: 8, kit: 1, text: 'five RPGs at the towers of the Bastion' },
  ice: { map: 8, gun: 8, kit: 4, text: 'RPGs, breaking ice and five ice walls on the Glacier' },
  lanes: { map: 11, gun: 9, kit: 4, text: 'snakes, ice walls and the beam of the Laser Trap' },
}
function build(A, v) {
  const s = A.model.match(71, { ...A.model.presets.party, map: v.map })
  for (let i = 0; i < 5; i++) A.bot.recruit(s, i + 1, 4)
  if (v.kit !== undefined) s.players.forEach((p) => (p.kit = v.kit))
  A.sim.begin(s)
  s.phase = 'live'
  s.t = 400
  return s
}
function hold(A, s, v) {
  // Nobody falls and nothing runs out, so the scene stays at its heaviest.
  if (s.phase !== 'live') {
    A.sim.begin(s)
    s.phase = 'live'
  }
  if (s.t > 4800) s.t = 400
  for (const p of s.players) {
    if (!p.hp) A.model.place(p, p.slot, s, A.model.field(s))
    p.hp = 150
    if (v.gun === undefined) continue
    if (p.gun !== v.gun) A.model.equip(p, v.gun, s.t)
    p.until = s.t + 700
    p.ammo = Math.max(p.ammo, 2)
    p.reserve = Math.max(p.reserve, 3)
    if (v.kit !== 5 || !p.spell) p.cool = Math.min(p.cool, 240)
  }
}
function press(A, s, v) {
  const inputs = new Map()
  A.bot.control(s, inputs)
  if (v.gun !== undefined)
    for (const p of s.players) {
      const c = inputs.get(p.id)
      if (c) inputs.set(p.id, { ...c, far: 260, bits: c.bits | A.model.FIRE | (s.t % 90 === p.slot * 4 ? A.model.ABILITY : 0) })
    }
  return inputs
}
const q = (list, p) => +list[Math.min(list.length - 1, Math.floor(list.length * p))].toFixed(3)
const line = (list) => {
  list.sort((a, b) => a - b)
  return [q(list, 0.5), q(list, 0.95), q(list, 0.99), q(list, 1)].join(' / ')
}
const mb = (n) => (n / 1048576).toFixed(1)
const names = (process.env.SCENES || Object.keys(scenes).join()).split(',')
if (process.env.PART !== 'browser') {
  let paused = 0,
    pauses = 0
  new PerformanceObserver((l) => l.getEntries().forEach((e) => ((paused += e.duration), pauses++))).observe({ entryTypes: ['gc'] })
  console.log('SERVER  ms per tick: median / p95 / p99 / worst.  A tick may take 16.7.')
  for (const name of names) {
    const v = scenes[name],
      s = build(A, v),
      ai = [], sim = [], phys = [], send = [], bytes = []
    for (let i = 0; i < 1500; i++) {
      hold(A, s, v)
      const a = performance.now(),
        inputs = press(A, s, v),
        b = performance.now()
      A.sim.step(s, inputs)
      const c = performance.now()
      if (i < 200) continue
      ai.push(b - a)
      sim.push(c - b)
      if (i % 2 === 0) {
        const d = performance.now(),
          text = JSON.stringify(pack(s, { 1: i }))
        send.push(performance.now() - d)
        bytes.push(text.length)
      }
      if (i % 5 === 0 && s.bodies.length) {
        const w = { ...s, bodies: s.bodies.map((b) => ({ ...b })), broken: [...s.broken], wear: [...s.wear], events: [], zones: [] },
          f = A.model.field(w),
          e = performance.now()
        A.rigid.physics(w, f)
        phys.push(performance.now() - e)
      }
    }
    const mean = bytes.reduce((a, b) => a + b, 0) / bytes.length
    console.log(`${name.padEnd(9)} ${v.text}
          bots ${line(ai)} · simulation ${line(sim)}${phys.length ? ' · of it crates and platforms ' + line(phys) : ''}
          snapshot ${line(send)} ms, ${Math.round(mean)} bytes on average, ${Math.max(...bytes)} at most = ${((mean * 30) / 1024).toFixed(0)} KB/s per player`)
  }
  if (process.env.SOAK) {
    const minutes = Number(process.env.SOAK),
      heap = []
    pauses = paused = 0
    const at = performance.now()
    let s = build(A, { map: -1 })
    for (let t = 0; t < minutes * 3600; t++) {
      if (s.phase === 'final') {
        A.sim.reset(s)
        A.sim.begin(s)
      }
      const inputs = new Map()
      A.bot.control(s, inputs)
      A.sim.step(s, inputs)
      if (t % 2 === 0) JSON.stringify(pack(s, {}))
      if (t % 3600 === 3599) {
        globalThis.gc?.()
        heap.push(mb(process.memoryUsage().heapUsed))
      }
    }
    await new Promise((r) => setTimeout(r, 50))
    console.log(`SOAK  ${minutes} minutes of matches on all maps in ${((performance.now() - at) / 1000).toFixed(0)} s. Heap after each minute, MB: ${heap.join(' ')}\n      ${pauses} collections, ${paused.toFixed(0)} ms in all`)
  }
}
if (process.env.PART !== 'server') {
  const { chromium } = await import('playwright-core'),
    { build: bundle } = await import('esbuild')
  const { outputFiles } = await bundle({
    stdin: {
      contents: `export * as sim from './src/arena/sim.ts';export * as model from './src/arena/model.ts';export * as bot from './src/arena/bot.ts';export * as draw from './src/arena/draw.ts'`,
      resolveDir: root,
      loader: 'ts',
    },
    bundle: true, write: false, format: 'iife', globalName: 'A', loader: { '.css': 'empty' },
  })
  const br = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-precise-memory-info', '--js-flags=--expose-gc'] })
  try {
    console.log('\nBROWSER  1280x720, Chrome ' + br.version() + ', simulation and bots in the same page. ms: median / p95 / p99 / worst')
    for (const name of names) {
      const page = await br.newPage({ viewport: { width: 1280, height: 720 } }),
        errors = []
      page.on('pageerror', (e) => errors.push(e.message))
      await page.setContent('<body style="margin:0;background:#000"><canvas width=1280 height=720></canvas>')
      await page.addScriptTag({ content: outputFiles[0].text })
      await page.addScriptTag({ content: [build, hold, press].map(String).join('\n') })
      const r = await page.evaluate(
        (v) =>
          new Promise((done) => {
            const s = build(A, v),
              canvas = document.querySelector('canvas'),
              frames = [], paint = [], sim = [], seen = []
            let last = 0, prior = 0, n = 0, left = 0, most = 0, heap = 0
            const frame = (now) => {
              const a = performance.now()
              left = Math.min(50, left + (prior ? now - prior : 0))
              for (; left >= 1000 / 60; left -= 1000 / 60) {
                hold(A, s, v)
                A.sim.step(s, press(A, s, v))
                for (const e of s.events) if (e.id > last) { last = e.id; seen.push({ ...e, at: now }) }
              }
              while (seen.length && now - seen[0].at > 500) seen.shift()
              most = Math.max(most, s.bullets.length)
              const b = performance.now()
              A.draw.paint(canvas, s, now, 1, [820, 330], seen, true, false, true, 'E', '', true, false, ['RMB'])
              const c = performance.now()
              if (n === 60) { globalThis.gc?.(); heap = performance.memory.usedJSHeapSize }
              if (n++ > 60) { frames.push(now - prior); paint.push(c - b); sim.push(b - a) }
              prior = now
              if (frames.length < 420) return requestAnimationFrame(frame)
              globalThis.gc?.()
              done({ frames, paint, sim, most, heap, end: performance.memory.usedJSHeapSize })
            }
            requestAnimationFrame(frame)
          }),
        scenes[name],
      )
      const fps = (1000 * r.frames.length) / r.frames.reduce((a, b) => a + b, 0),
        slow = r.frames.filter((f) => f > 25).length
      console.log(`${name.padEnd(9)} ${fps.toFixed(1)} fps · frame ${line(r.frames)} · drawing ${line(r.paint)} · simulation and bots ${line(r.sim)}
          ${slow} of ${r.frames.length} frames over 25 ms · up to ${r.most} projectiles · heap ${mb(r.heap)} → ${mb(r.end)} MB${errors.length ? ' · ERRORS ' + errors.join('; ') : ''}`)
      await page.close()
      if (errors.length) process.exitCode = 1
    }
  } finally {
    await br.close()
  }
}
