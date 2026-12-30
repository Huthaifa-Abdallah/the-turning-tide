import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const root = process.env.TEST_URL || 'http://127.0.0.1:4173'
const br = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--disable-extensions', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'],
})
const errors = []
const shot = async (p, name) => {
  if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/' + name + '.png' })
}
async function open(url = root) {
  const p = await br.newPage({
    viewport: { width: 1280, height: 800 },
    serviceWorkers: 'block',
    reducedMotion: 'reduce',
  })
  p.setDefaultTimeout(12500)
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e.message)
  })
  await p.addInitScript(() => {
    localStorage.setItem('tide-contrast', 'true')
    localStorage.setItem('tide-reduced', 'true')
    window.sent = []
    window.WebSocket = class extends WebSocket {
      constructor(...a) {
        super(...a)
        this.addEventListener('message', (e) => {
          const msg = JSON.parse(e.data)
          if (msg.type === 'frame') window.frame = msg
          if (msg.type === 'seat') window.seat = msg.player
        })
      }
      send(data) {
        const msg = JSON.parse(data)
        if (msg.type === 'input') window.sent.push(...msg.frames)
        super.send(data)
      }
    }
  })
  await p.goto(url)
  return p
}
try {
  const a = await open()
  await a.click('#arena')
  await a.click('#host')
  await a.click('#ar-create')
  await a.click('#preset1')
  await a.waitForSelector('#ar-monsters:checked')
  await a.selectOption('#ar-map', '1')
  await a.waitForFunction(() => window.frame.rules.map === 1)
  await a.selectOption('#ar-rounds', '3')
  await a.waitForFunction(() => window.frame.rules.rounds === 3)
  const b = await open(a.url())
  await b.click('#ar-enter')
  await b.click('#skin2-0')
  await b.waitForFunction(() => window.frame.players[1][3] === 0)
  await a.waitForSelector('.ar-seat:nth-child(3)')
  await shot(a, 'lobby')
  await b.setViewportSize({ width: 390, height: 844 })
  assert.ok(
    await b.evaluate(
      () => document.querySelector('dialog').scrollWidth <= document.querySelector('dialog').clientWidth,
    ),
  )
  await shot(b, 'small')
  await b.setViewportSize({ width: 1000, height: 680 })
  await b.click('#ar-ready')
  await a.click('#ar-ready')
  await a.click('#ar-start')
  await Promise.all([a, b].map((p) => p.waitForFunction(() => window.frame.phase === 'live')))
  assert.ok(await a.evaluate(() => document.body.classList.contains('still')))
  assert.ok(await a.evaluate(() => document.body.classList.contains('clear')))
  const aim = async () => {
    const box = await a.locator('#game canvas').boundingBox()
    const scale = Math.min(box.width / 1280, box.height / 720)
    await a.mouse.move(box.x + box.width / 2 - 56 * scale, box.y + box.height / 2 - 232 * scale)
    await a.evaluate(() => (window.sent.length = 0))
    await a.mouse.down()
    await a.waitForFunction(() =>
      window.sent.some(([n, bits, angle]) => bits & 128 && Math.abs(angle + Math.PI / 4) < 0.01),
    )
    await a.mouse.up()
  }
  await aim()
  await a.setViewportSize({ width: 1080, height: 690 })
  await aim()
  await a.evaluate(() => (document.body.style.zoom = '125%'))
  await aim()
  await a.evaluate(() => (document.body.style.zoom = ''))
  await a.click('#screen')
  await a.waitForFunction(() => !!document.fullscreenElement)
  await aim()
  await shot(a, 'battle')
  await a.mouse.down()
  await a.keyboard.press('h')
  await a.waitForSelector('#ok')
  await a.evaluate(() => (window.sent.length = 0))
  await a.waitForFunction(() => window.sent.length >= 4)
  assert.ok(await a.evaluate(() => window.sent.every((f) => !(f[1] & 128))))
  await a.mouse.up()
  await a.click('#ok')
  await a.mouse.down()
  await a.evaluate(() => {
    window.dispatchEvent(new Event('blur'))
    window.sent = []
  })
  await a.waitForFunction(() => window.sent.length > 4)
  assert.ok(await a.evaluate(() => window.sent.every((f) => !(f[1] & 128))))
  await a.mouse.up()
  await a.keyboard.press('r')
  await a.waitForFunction(() => window.sent.some((f) => f[1] & 32))
  await a.keyboard.down('d')
  await b.waitForFunction(() => window.frame.players[0][11] > 140)
  await a.keyboard.up('d')
  await b.reload()
  await b.waitForFunction(() => window.seat === 2 && window.frame.phase === 'live')
  await b.evaluate(() => {
    const pad = {
      id: 'Virtual',
      connected: true,
      axes: [0, 0, -1, 0],
      buttons: Array.from({ length: 17 }, () => ({ pressed: false })),
    }
    navigator.getGamepads = () => [pad]
    window.pad = pad
  })
  await b.waitForTimeout(200)
  await b.evaluate(() => (window.pad.buttons[7].pressed = true))
  await b.waitForFunction(() =>
    window.sent.some(([n, bits, angle]) => bits & 128 && Math.abs(angle - Math.PI) < 0.01),
  )
  await b.evaluate(() => {
    window.pad.buttons[7].pressed = false
    window.pad.buttons[3].pressed = true
  })
  await b.waitForFunction(() => window.sent.some((f) => f[1] & 32))
  await b.evaluate(() => (window.pad.buttons[3].pressed = false))
  await shot(b, 'controller')
  console.log(
    'Online mouse, resize, fullscreen, reduced motion, shared skins, controller, menu release, remote movement and reconnect passed',
  )
  await a.click('#quit')
  await a.click('#exit')
  await b.waitForSelector('#ar-lobby')
  await b.click('#ar-lobby')
  await b.waitForSelector('#ar-map:enabled')
  await b.click('#ar-leave')
  await b.context().close()
  await a.click('#arena')
  await a.click('#local')
  await a.click('#ar-create')
  await a.evaluate(() => {
    const pad = {
      id: 'Virtual',
      connected: true,
      axes: [0, 0, -1, 0],
      buttons: Array.from({ length: 17 }, () => ({ pressed: false })),
    }
    navigator.getGamepads = () => [pad]
    window.pad = pad
  })
  await a.click('#ar-start')
  await a.waitForTimeout(3450)
  await a.keyboard.down('d')
  await a.evaluate(() => (window.pad.buttons[7].pressed = true))
  await a.mouse.move(475, 400)
  await a.mouse.down()
  await a.waitForTimeout(700)
  await a.mouse.up()
  await a.keyboard.up('d')
  await shot(a, 'local')
  await a.evaluate(() => (window.pad.buttons[7].pressed = false))
  await a.click('#quit')
  await a.click('#exit')
  await a.waitForSelector('#home:visible')
  assert.deepEqual(errors, [])
  console.log('Same-screen keyboard and controller play and exit passed')
} finally {
  await br.close()
}
