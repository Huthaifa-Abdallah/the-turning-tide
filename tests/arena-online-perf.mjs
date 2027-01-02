// Run with TEST_URL pointing at a local production build. One foreground Chrome client plus active WebSocket peers.
// CASES=players:map,...   SOFTWARE=1 disables GPU acceleration. DELAY adds milliseconds
// to incoming game messages after kickoff. CPU is Chrome's CPU slowdown factor.
import { chromium } from 'playwright-core'
import WebSocket from 'ws'
import assert from 'node:assert/strict'
const root = process.env.TEST_URL || 'http://127.0.0.1:4173'
const br = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: process.env.SOFTWARE ? ['--disable-gpu'] : [],
})
const width = Number(process.env.WIDTH || 1920),
  height = Math.round((width * 9) / 16)
async function run(count, map) {
  const p = await br.newPage({ viewport: { width, height }, serviceWorkers: 'block' })
  const peers = [],
    errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.setDefaultTimeout(15000)
  await p.addInitScript(
    (delay) => {
      localStorage.setItem(
        'tide-arena-view',
        JSON.stringify({ view: { quality: 4, particles: 100, values: true, vision: true } }),
      )
      localStorage.setItem('tide-stats', 'true')
      localStorage.setItem('tide-language', 'ar')
      window.arrivals = []
      window.WebSocket = class extends WebSocket {
        set onmessage(handler) {
          super.onmessage =
            delay && handler ? (e) => setTimeout(() => handler.call(this, e), window.testing ? delay : 0) : handler
        }
        constructor(...a) {
          super(...a)
          this.addEventListener('message', (e) => {
            const m = JSON.parse(e.data)
            if (m.type === 'frame') {
              window.snap = m
              if (m.phase === 'live') arrivals.push(performance.now())
            }
          })
        }
      }
    },
    Number(process.env.DELAY || 0),
  )
  try {
    await p.goto(root)
    for (const b of ['arena', 'host', 'ar-create', 'preset1']) await p.click('#' + b)
    await p.waitForSelector('#ar-monsters:checked')
    await p.selectOption('#ar-map', String(map))
    await p.waitForFunction((n) => window.snap?.rules.map === n, map)
    const id = p.url().split('#arena-')[1]
    for (let i = 1; i < count; i++) {
      const ws = new WebSocket(root.replace('http', 'ws') + '/arena', { origin: root })
      peers.push(ws)
      const send = (type, data) => ws.send(JSON.stringify({ v: 5, type, ...data }))
      ws.on('open', () => send('join', { id }))
      ws.on('message', (data) => {
        const m = JSON.parse(data)
        if (m.type === 'frame' && !ws.prepared) {
          ws.prepared = true
          send('ready', { epoch: m.epoch })
        }
        if (m.type !== 'frame' || m.phase !== 'live') return
        if (ws.epoch !== m.epoch) {
          ws.epoch = m.epoch
          ws.n = 0
        }
        send('input', {
          epoch: m.epoch,
          frames: [0, 1].map(() => [
            ++ws.n,
            128 | (ws.n % 60 === 1 ? 4 : 0) | (ws.n % 130 === 2 ? 1024 : 0),
            -1.57 + Math.sin(i + ws.n / 60) * 0.9,
            300,
          ]),
        })
      })
    }
    await p.waitForFunction((n) => snap.players.length === n, count)
    const rules = await p.evaluate(() => snap.rules)
    for (const k of ['party', 'abilities', 'boxes', 'bonuses', 'moments', 'monsters', 'hazards', 'healing'])
      assert.ok(rules[k], k)
    await p.waitForTimeout(400)
    await p.click('#ar-ready')
    await p.click('#ar-start')
    await p.waitForFunction(() => snap.phase === 'live')
    await p.mouse.move(width * 0.53, height * 0.18)
    await p.mouse.down()
    await p.evaluate(() => (window.testing = true))
    const cdp = await p.context().newCDPSession(p)
    const cpu = Number(process.env.CPU || 1)
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu })
    await p.waitForTimeout(1800)
    await cdp.send('Performance.enable')
    const metrics = async () =>
      Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]))
    const a = await metrics()
    const stats = await p.evaluate(
      (ms) =>
        new Promise((resolve) => {
          const frames = [],
            start = performance.now()
          let last,
            live = 0
          arrivals.length = 0
          function loop(t) {
            if (last) frames.push(t - last)
            if (snap.phase === 'live') live++
            last = t
            if (performance.now() - start < ms) return requestAnimationFrame(loop)
            const elapsed = frames.reduce((a, b) => a + b, 0) / 1000
            frames.sort((a, b) => a - b)
            const q = (n) => +frames[Math.floor(frames.length * n)].toFixed(1)
            resolve({
              fps: +(frames.length / elapsed).toFixed(1),
              p95: q(0.95),
              p99: q(0.99),
              over25: frames.filter((x) => x > 25).length,
              live,
              frames: frames.length,
              snapshots: arrivals.length,
              pixels: document.querySelector('#game canvas').width,
            })
          }
          requestAnimationFrame(loop)
        }),
      Number(process.env.MS || 10000),
    )
    const b = await metrics()
    for (const k of ['TaskDuration', 'ScriptDuration', 'LayoutDuration', 'RecalcStyleDuration'])
      stats[k] = +(((b[k] - a[k]) * 1000) / stats.frames).toFixed(3)
    console.log(
      JSON.stringify({
        count,
        map,
        width,
        cpu,
        software: !!process.env.SOFTWARE,
        delay: Number(process.env.DELAY || 0),
        ...stats,
      }),
    )
    assert.ok(stats.snapshots > 0 && stats.live > stats.frames * 0.9, 'Expected a live online round')
    if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/online-' + count + '-' + map + '.png' })
    assert.deepEqual(errors, [])
  } finally {
    for (const ws of peers) ws.terminate()
    await p.close()
  }
}
try {
  for (const pair of (process.env.CASES || '2:1,5:1,5:6').split(',')) await run(...pair.split(':').map(Number))
} finally {
  await br.close()
}
