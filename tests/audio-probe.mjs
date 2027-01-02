// Run against a built server with TEST_URL. Leave real time for Howler's 30s idle timer.
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'

const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 800 }, serviceWorkers: 'block' })
  const errors = []
  p.on('pageerror', e => errors.push(e.message))
  await p.addInitScript(() => {
    // Tap the music after its filter and gain, so gunfire can't mask a dropout.
    const connect = AudioNode.prototype.connect
    AudioNode.prototype.connect = function (dest, ...args) {
      if (this instanceof BiquadFilterNode && this.context instanceof AudioContext && dest instanceof GainNode) {
        const ctx = this.context, meter = ctx.createAnalyser()
        dest.connect(meter)
        const states = []
        ctx.addEventListener('statechange', () => states.push(ctx.state))
        window.scoreProbe = { ctx, meter, states }
      }
      return connect.call(this, dest, ...args)
    }
  })
  await p.goto(process.env.TEST_URL || 'http://127.0.0.1:4173')
  for (const selector of ['#arena', '#local', '#ar-solo', '#tab-map', '.ar-maps button[data-map="6"]', '#ar-start'])
    await p.click(selector)
  await p.waitForFunction(() => window.scoreProbe?.ctx.state === 'running')
  await p.waitForTimeout(4200)
  await p.keyboard.press('Escape')
  await p.click('#stay')
  const stats = await p.evaluate(async () => {
    const { ctx, meter, states } = window.scoreProbe
    const data = new Float32Array(meter.fftSize), frames = []
    let last, id, quiet = 0, longest = 0
    function frame(t) {
      if (last) frames.push(t - last)
      last = t
      id = requestAnimationFrame(frame)
    }
    id = requestAnimationFrame(frame)
    const start = ctx.currentTime, now = performance.now()
    while (performance.now() - now < 40000) {
      await new Promise(resolve => setTimeout(resolve, 200))
      meter.getFloatTimeDomainData(data)
      quiet = data.some(v => Math.abs(v) > 0.0001) ? 0 : quiet + 1
      longest = Math.max(longest, quiet)
    }
    cancelAnimationFrame(id)
    return { elapsed: ctx.currentTime - start, states, longest, fps: frames.length * 1000 / (performance.now() - now),
      p95: frames.sort((a,b) => a-b)[Math.floor(frames.length * 0.95)] }
  })
  console.log(stats)
  assert.deepEqual(stats.states, [])
  assert.ok(stats.elapsed > 38 && stats.longest < 5)
  // A separate browser suspension should recover without a click or track restart.
  await p.evaluate(() => window.scoreProbe.ctx.suspend())
  await p.waitForFunction(() => window.scoreProbe.ctx.state === 'running' && window.scoreProbe.states.includes('suspended'), null, { timeout: 3000 })
  await p.keyboard.press('Escape')
  await p.click('#exit')
  await p.evaluate(() => window.scoreProbe.ctx.suspend())
  await p.waitForTimeout(300)
  assert.equal(await p.evaluate(() => window.scoreProbe.ctx.state), 'suspended')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
