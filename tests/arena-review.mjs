import { useArabic } from './arabic-canvas.mjs'
import { chromium } from 'playwright-core'
import { WebSocket } from 'ws'
import { build } from 'esbuild'
import { mkdirSync } from 'node:fs'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { setTimeout as wait } from 'node:timers/promises'
import assert from 'node:assert/strict'
const baseline = process.argv.includes('before'),
  out = process.env.SHOTS || '../../arena-review/' + (baseline ? 'before' : 'after')
mkdirSync(out, { recursive: true })
const server = spawn(process.execPath, ['server.mjs'], { env: { ...process.env, PORT: '4377', HOST: '127.0.0.1' } })
const root = 'http://127.0.0.1:4377'
// Wait until the server answers instead of racing its start.
for (let i = 0; i < 100 && !(await fetch(root).catch(() => null)); i++) await new Promise((r) => setTimeout(r, 50))
const br = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--disable-background-timer-throttling', '--disable-renderer-backgrounding'],
})
const errors = []
async function browser(url = root) {
  const ctx = await br.newContext({ viewport: { width: 1280, height: 840 }, serviceWorkers: 'block' })
  if (process.env.TEST_LANGUAGE === 'ar') await ctx.addInitScript(() => localStorage.setItem('tide-language', 'ar'))
  const page = await ctx.newPage()
  page.setDefaultTimeout(15000)
  page.on('pageerror', (e) => {
    console.error(e)
    errors.push(e.message)
  })
  await page.goto(url)
  return page
}
const shot = (page, name) => page.screenshot({ path: out + '/' + name + '.png' })
try {
  const a = await browser()
  await a.click('#arena')
  await a.click('#host')
  await a.click('#ar-create')
  await a.selectOption('#ar-limit', '2')
  await a.waitForSelector('#ar-limit option[value="2"][selected]', { state: 'attached' })
  const url = a.url(),
    id = url.split('-').at(-1)
  const join = async (page) => {
    await page.goto(url)
    await page.click('#ar-enter')
    await page.waitForSelector('#ar-ready')
  }
  let b = await browser()
  await join(b)
  await b.click('#ar-leave')
  await b.waitForSelector('#home:visible')
  await join(b)
  const returning = b.context()
  await b.close()
  b = baseline ? await browser() : await returning.newPage()
  await b.goto(url)
  await b.click('#ar-enter')
  if (baseline) {
    await b.waitForSelector('#toast:visible')
    console.log('fresh tab', await b.innerText('#toast'))
    await shot(b, 'reserved')
  } else {
    await b.waitForSelector('#ar-ready')
    for (let i = 0; i < 3; i++) {
      const person = i === 1 ? a : b
      await person.click('#ar-leave')
      await person.waitForSelector('#home:visible')
      await join(person)
      assert.equal(person.url(), url)
    }
    console.log('Same code after close, fresh tab and three leave/rejoin cycles including host')
  }
  await b.close()
  await a.close()
  const p = await browser()
  await p.click('#arena')
  await p.click('#host')
  await p.click('#ar-create')
  await p.waitForSelector('#ar-copy')
  await p.click('#preset1')
  await p.waitForSelector('#ar-monsters:checked')
  await p.selectOption('#ar-map', '1')
  await p.waitForSelector('#ar-map option[value="1"][selected]', { state: 'attached' })
  const peers = []
  for (let j = 0; j < 4; j++) {
    const ws = new WebSocket(root.replace('http', 'ws') + '/arena', { origin: root })
    peers.push(ws)
    await once(ws, 'open')
    let n = 0,
      epoch = -1
    ws.on('message', (buf) => {
      const m = JSON.parse(buf)
      if (m.type === 'seat') ws.pid = m.player
      if (m.type !== 'frame') return
      if (epoch !== m.epoch) {
        epoch = m.epoch
        n = 0
      }
      if (m.phase === 'lobby' && !ws.ready) {
        ws.ready = true
        ws.send(JSON.stringify({ type: 'ready', epoch }))
      }
      if (m.phase === 'live' && m.players.find((x) => x[0] === ws.pid)?.[5] !== undefined) {
        ws.event ||= !!m.moment
        ws.monster ||= !!m.monsters.length
        const bits = 128 | ((m.t + j * 17) % 80 < 25 ? 4 : 0) | ((m.t + j * 17) % 80 < 40 ? 1 : 2)
        ws.send(
          JSON.stringify({
            type: 'input',
            epoch,
            frames: [
              [++n, bits, -1.55],
              [++n, bits, -1.55],
            ],
          }),
        )
      }
    })
    ws.send(
      JSON.stringify({
        type: 'join',
        id: p.url().split('-').at(-1),
        v: baseline ? 1 : 3,
        name: ['مغامرالأعماق', 'MarinerPrime', 'MarinerPrime', 'Cinder'][j],
        skin: j % 2,
      }),
    )
    await wait(140)
  }
  await p.click('#ar-ready')
  await p.waitForSelector('#ar-start:enabled')
  await shot(p, 'lobby')
  await p.click('#ar-start')
  await wait(4700)
  await shot(p, 'five')
  const sample = () =>
    p.evaluate(
      () =>
        new Promise((resolve) => {
          let prev = 0,
            ms = []
          function frame(t) {
            if (prev) ms.push(t - prev)
            prev = t
            if (ms.length >= 400) resolve(ms.sort((a, b) => a - b))
            else requestAnimationFrame(frame)
          }
          requestAnimationFrame(frame)
        }),
    )
  const log = (times) =>
    console.log(
      'full client ms median,p95,p99,max,over25',
      times[200],
      times[380],
      times[396],
      times.at(-1),
      times.filter((t) => t > 25).length,
    )
  log(await sample())
  if (!baseline) {
    await wait(3300)
    log(await sample())
    await shot(p, 'late')
    console.log(
      'Party clock / RTT',
      await p.innerText('#stat'),
      'Map event',
      peers[0].event,
      'Creature',
      peers[0].monster,
    )
  }
  await p.setViewportSize({ width: 1920, height: 810 })
  await wait(400)
  await shot(p, 'wide')
  await p.close()
  peers.forEach((w) => w.close())
  const art = await browser()
  await art.route(root + '/preview', (r) =>
    r.fulfill({
      contentType: 'text/html',
      body: '<body style="margin:0"><canvas width="1280" height="720"></canvas></body>',
    }),
  )
  await art.goto(root + '/preview')
  const bundle = await build({
    stdin: {
      contents:
        "export {setLanguage} from './src/i18n/index.ts';export * from './src/arena/draw.ts';export * from './src/arena/model.ts';export * from './src/arena/sim.ts'",
      resolveDir: process.cwd(),
    },
    bundle: true,
    write: false,
    format: 'iife',
    globalName: 'game',
  })
  await art.addScriptTag({ content: bundle.outputFiles[0].text })
  await useArabic(art, root, 'game')
  for (let i = 0; i < 6; i++) {
    await art.evaluate((i) => {
      const s = game.match(71, { ...game.presets.party, map: i })
      s.players = Array.from({ length: i === 0 ? 2 : 5 }, (_, j) =>
        game.fighter(j + 1, j, ['Cinder', 'Ripple', 'قائدالبحار', 'Vulcan', 'Sol'][j], j),
      )
      game.begin(s)
      s.phase = 'live'
      for (let n = 0; n < 200; n++) game.step(s, new Map())
      window.eventFrame = () => {
        s.items = []
        s.nextMoment = s.t + 1
        for (let n = 0; n < 121; n++) game.step(s, new Map())
        window.render()
      }
      window.render = () =>
        game.paint(document.querySelector('canvas'), s, 4000, 1, [825, 360], [], true, false, true, 'E')
      window.render()
    }, i)
    await art.evaluate(() => Promise.all([...document.images].map((im) => im.decode())))
    await wait(300)
    await art.evaluate(() => window.render())
    await art.locator('canvas').screenshot({ path: out + '/map' + i + '.png' })
    if (!baseline) {
      await art.evaluate(() => window.eventFrame())
      await art.locator('canvas').screenshot({ path: out + '/event' + i + '.png' })
    }
  }
  assert.deepEqual(errors, [])
} finally {
  server.kill()
  await br.close()
}
