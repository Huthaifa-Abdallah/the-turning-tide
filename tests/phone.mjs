// Phones and tablets, played with real touch events and several fingers at once. Needs a built server: TEST_URL.
// SHOTS saves pictures. PART=fingers|layout runs one half, so the two can run side by side.
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { choose } from './lobby.mjs'
const root = process.env.TEST_URL || 'http://127.0.0.1:4173',
  out = process.env.SHOTS,
  part = process.env.PART
if (out) mkdirSync(out, { recursive: true })
const br = await chromium.launch({ channel: 'chrome', headless: true, args: ['--disable-background-timer-throttling', '--disable-renderer-backgrounding'] }),
  errors = []
const R = 2, L = 1, JUMP = 4, FIRE = 128, ABILITY = 1024

async function device(name, width, height, dpr, lang = 'en') {
  const ctx = await br.newContext({ viewport: { width, height }, deviceScaleFactor: dpr, hasTouch: true, isMobile: true, serviceWorkers: 'block' })
  await ctx.addInitScript((l) => {
    localStorage.setItem('tide-language', l)
    // Every command the page sends and every state it gets.
    window.sent = []
    window.WebSocket = class extends WebSocket {
      constructor(...a) {
        super(...a)
        this.addEventListener('message', (e) => {
          const m = JSON.parse(e.data)
          if (m.type === 'frame') window.frame = m
          if (m.type === 'seat') window.seat = m.player
        })
      }
      send(data) {
        const m = JSON.parse(data)
        if (m.type === 'input') window.sent.push(...(m.frames ?? m.batch ?? []))
        super.send(data)
      }
    }
  }, lang)
  const p = await ctx.newPage()
  p.setDefaultTimeout(15000)
  p.on('pageerror', (e) => errors.push(name + ': ' + e.message))
  const cdp = await ctx.newCDPSession(p),
    down = new Map()
  const touch = (type) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [...down].map(([id, [x, y]]) => ({ id, x, y })) })
  const hand = {
    async put(id, x, y) {
      down.set(id, [x, y])
      await touch('touchStart')
    },
    async slide(id, x, y, steps = 4) {
      const [a, b] = down.get(id)
      for (let i = 1; i <= steps; i++) {
        down.set(id, [a + ((x - a) * i) / steps, b + ((y - b) * i) / steps])
        await touch('touchMove')
      }
    },
    async lift(id) {
      // The point named here is the one that leaves. The others stay down.
      const [x, y] = down.get(id)
      down.delete(id)
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [{ id, x, y }] })
    },
  }
  const middle = async (sel) => {
    const b = await p.locator(sel).boundingBox()
    return [b.x + b.width / 2, b.y + b.height / 2]
  }
  const shot = (what) => out && p.screenshot({ path: `${out}/${name}-${what}.png` })
  return { p, ctx, hand, middle, shot }
}
const last = (p) => p.evaluate(() => window.sent.at(-1))
// Waits until a command that fits has been sent, and gives it back.
async function command(p, what, test) {
  await p.evaluate(() => (window.sent.length = 0))
  for (let i = 0; i < 60; i++) {
    const hit = (await p.evaluate(() => window.sent)).find(test)
    if (hit) return hit
    await p.waitForTimeout(50)
  }
  throw new Error(what + ' was never sent. Last: ' + JSON.stringify(await last(p)))
}

async function arena() {
  const { p, ctx, hand, middle, shot } = await device('arena-online', 844, 390, 2)
  await p.goto(root)
  await p.tap('#arena')
  await p.tap('#host')
  await p.tap('#ar-create')
  await p.waitForSelector('#ar-bot')
  await p.tap('#ar-bot')
  await p.selectOption('.ar-level', '5') // The dummy: it stands still, so the aim can be checked.
  await choose(p, 'map', 0)
  await p.waitForFunction(() => window.frame?.rules.map === 0)
  await p.tap('#ar-ready')
  await p.waitForSelector('#ar-start:enabled')
  await p.tap('#ar-start')
  await p.waitForSelector('#touch.aimed #aim')
  await p.waitForFunction(() => window.frame.phase === 'live')
  await p.waitForFunction(() => window.sent.length > 5)
  assert.ok(await p.evaluate(() => !!document.fullscreenElement), 'a phone plays without the browser bars')
  const idle = await last(p)
  assert.equal(idle[1] & ~512, 0, 'nothing is pressed without a finger')
  // Walk right and then left without lifting the thumb.
  const [sx, sy] = await middle('#stick .ring')
  await hand.put(1, sx, sy)
  await hand.slide(1, sx + 40, sy)
  await command(p, 'right', (f) => f[1] & R && !(f[1] & JUMP))
  await hand.slide(1, sx - 40, sy)
  await command(p, 'left', (f) => f[1] & L && !(f[1] & R))
  await hand.slide(1, sx + 60, sy)
  // A second finger aims straight up and fires while the first one walks, and a third one jumps.
  const [ax, ay] = await middle('#aim .ring')
  await hand.put(2, ax, ay)
  await hand.slide(2, ax, ay - 50)
  let f = await command(p, 'walk and fire up', (f) => f[1] & R && f[1] & FIRE)
  assert.ok(Math.abs(f[2] + Math.PI / 2) < 0.3, 'fires where the thumb points: ' + f[2])
  const [jx, jy] = await middle('#touch .k0')
  await hand.put(3, jx, jy)
  await command(p, 'three at once', (f) => f[1] & R && f[1] & FIRE && f[1] & JUMP)
  await shot('three-fingers')
  await hand.lift(3)
  await command(p, 'jump let go', (f) => f[1] & R && f[1] & FIRE && !(f[1] & JUMP))
  await hand.lift(2)
  await hand.lift(1)
  await command(p, 'all let go', (f) => !(f[1] & ~512))
  // Pushing the stick up jumps as well.
  await hand.put(1, sx, sy)
  await hand.slide(1, sx, sy - 45)
  await command(p, 'jump with the stick', (f) => f[1] & JUMP)
  await hand.lift(1)
  // A tap fires at the opponent without any aiming.
  await hand.put(2, ax, ay)
  f = await command(p, 'tap to fire', (f) => f[1] & FIRE)
  await hand.lift(2)
  const at = await p.evaluate(() => {
    const own = window.frame.players.find((v) => v[0] === window.seat),
      foe = window.frame.players.find((v) => v[0] !== window.seat)
    return { own, foe }
  })
  assert.ok(Number.isFinite(f[2]) && at.own && at.foe)
  // A dialog lets go of everything, and the menu button has every tool.
  await p.tap('#menu')
  await p.waitForSelector('body.dock')
  for (const id of ['quit', 'guide', 'settings', 'sound']) {
    const b = await p.locator('#' + id).boundingBox()
    assert.ok(b && b.width >= 44 && b.height >= 44 && b.x >= 0 && b.x + b.width <= 844, id + ' can be pressed')
  }
  assert.ok(await p.locator('#tune').isHidden() && (await p.locator('#reset').isHidden()), 'only what this mode has')
  await shot('menu')
  await p.tap('#guide')
  await p.waitForSelector('dialog[open] .rules-tip')
  assert.ok((await p.locator('dialog').innerText()).includes('Right thumb'), 'the help talks about thumbs')
  await shot('help')
  await p.tap('#ok')
  await p.tap('#menu')
  await p.tap('#quit')
  await p.tap('#exit')
  await p.waitForSelector('#home:visible')
  assert.ok(await p.locator('#touch').isHidden())
  // Somebody who left fullscreen on purpose is not put back into it.
  await p.evaluate(() => document.fullscreenElement && document.exitFullscreen())
  await p.waitForFunction(() => !document.fullscreenElement)
  await p.tap('#story')
  await p.tap('#solo')
  await p.tap('#qgo')
  await p.waitForSelector('#touch:not([hidden]) .thumb')
  await p.waitForTimeout(500)
  assert.equal(await p.evaluate(() => !!document.fullscreenElement), false, 'the choice of the player is kept')
  await ctx.close()
  console.log('Arena online: three fingers, aim, tap to fire, menu and help')
}
async function pull() {
  // The Singularity button: pulled to the upper right, it acts when it is let go.
  const { p, ctx, hand, middle, shot } = await device('ability', 844, 390, 2)
  await p.goto(root)
  await p.tap('#arena')
  await p.tap('#host')
  await p.tap('#ar-create')
  await p.waitForSelector('#ar-bot')
  await p.tap('#ar-bot')
  await p.selectOption('.ar-level', '5')
  await p.tap('#tab-ability')
  await p.evaluate(() => document.querySelector(`#kit${window.seat}-3`).click())
  await choose(p, 'map', 0)
  await p.waitForFunction(() => window.frame?.rules.map === 0)
  await p.tap('#ar-ready')
  await p.waitForSelector('#ar-start:enabled')
  await p.tap('#ar-start')
  await p.waitForFunction(() => window.frame.phase === 'live' && window.sent.length > 5)
  const [x, y] = await middle('#touch .k5')
  await hand.put(1, x, y)
  await hand.slide(1, x + 40, y - 40)
  await p.waitForTimeout(150)
  assert.equal((await p.evaluate(() => window.sent)).some((f) => f[1] & ABILITY), false, 'it waits while the thumb is down')
  await shot('pull')
  await p.evaluate(() => (window.sent.length = 0))
  await hand.lift(1)
  await p.waitForFunction((bit) => window.sent.some((f) => f[1] & bit), ABILITY)
  const f = (await p.evaluate(() => window.sent)).find((f) => f[1] & ABILITY)
  assert.ok(Math.abs(f[2] + Math.PI / 4) < 0.2, 'the direction of the pull: ' + f[2])
  await p.waitForSelector('#touch .k5.wait')
  await shot('cooldown')
  await ctx.close()
  console.log('Arena online: an ability is pulled, let go and comes back')
}
async function friends() {
  // Two people on one tablet: both runners leave their start at the same time.
  const { p, ctx, hand, middle, shot } = await device('race-two', 1180, 820, 1)
  await p.goto(root)
  await p.tap('#race')
  assert.match(await p.locator('#local').innerText(), /Same screen/)
  await p.tap('#local')
  await p.tap('#go')
  await p.waitForSelector('#touch.shared')
  assert.equal(await p.evaluate(() => !!document.fullscreenElement), false, 'a tablet keeps its window')
  await p.waitForTimeout(3600)
  const start = () =>
    p.evaluate(() => {
      const c = document.querySelector('#game canvas').getContext('2d')
      return [200, 560].map((y) => [...c.getImageData(20, y, 70, 100).data])
    })
  const before = await start()
  const [ax, ay] = await middle('#touch .s0 .a1'),
    [bx, by] = await middle('#touch .s1 .a0')
  await hand.put(1, ax, ay)
  await hand.put(2, bx, by)
  await p.waitForTimeout(250)
  assert.equal(await p.locator('#touch .thumb.down').count(), 2)
  await p.waitForTimeout(450)
  const after = await start()
  await shot('running')
  await hand.lift(1)
  await hand.lift(2)
  assert.equal(await p.locator('#touch .thumb.down').count(), 0)
  before.forEach((a, i) => {
    let moved = 0
    for (let k = 0; k < a.length; k += 4) if (Math.abs(a[k] - after[i][k]) + Math.abs(a[k + 1] - after[i][k + 1]) + Math.abs(a[k + 2] - after[i][k + 2]) > 60) moved++
    assert.ok(moved > 250, 'runner ' + (i + 1) + ' left the start: ' + moved)
  })
  await ctx.close()
  console.log('Race: two players on one tablet')
}

const screens = [
  ['phone', 844, 390, 2, 'en'], ['phone-bars', 740, 320, 2, 'ar'], ['phone-small', 568, 320, 2, 'en'], ['phone-tall', 390, 760, 2, 'ar'],
  ['tablet', 1180, 820, 1, 'en'], ['tablet-4-3', 1024, 768, 1, 'ar'], ['tablet-tall', 820, 1180, 1, 'en'],
]
const modes = {
  story: ['story', 'solo', 'qgo'], arena: ['arena', 'local', 'ar-solo', 'ar-start'], duel: ['arena', 'local', 'ar-create', 'ar-start'],
  practice: ['arena', 'local', 'ar-range'], coop: ['coop', 'solo', 'go'], race: ['race', 'local', 'go'],
}
async function layout([name, width, height, dpr, lang]) {
  const { p, ctx, shot } = await device(lang + '-' + name, width, height, dpr, lang)
  for (const [mode, steps] of Object.entries(modes)) {
    const at = name + ' ' + mode
    // A new visit every time: the buttons have to come up in whichever mode is opened first.
    await p.goto(root)
    for (const id of steps) {
      await p.tap('#' + id)
      if (id === 'ar-solo' || id === 'solo') await shot(mode + '-menu')
    }
    await p.waitForSelector('#touch:not([hidden]) .thumb')
    await p.waitForTimeout(mode === 'story' ? 900 : 300)
    const v = await p.evaluate(() => {
      document.querySelectorAll('#touch .off').forEach((b) => b.classList.remove('off'))
      const r = (e) => {
        const b = e.getBoundingClientRect()
        return { n: e.id || e.className, x: b.x, y: b.y, w: b.width, h: b.height }
      }
      return { round: [...document.querySelectorAll('#touch .thumb,#touch .ring,#menu')].map(r), stage: r(document.querySelector('.stage')), wide: document.documentElement.scrollWidth }
    })
    if (v.wide > width) errors.push(at + ': the page scrolls sideways')
    const look = v.stage.w / v.stage.h
    if (look < 1.45 || look > 2.32) errors.push(at + ': the picture is stretched, ' + look.toFixed(2))
    if (v.stage.x < -1 || v.stage.y < -1 || v.stage.x + v.stage.w > width + 1 || v.stage.y + v.stage.h > height + 1) errors.push(at + ': the picture leaves the screen')
    v.round.forEach((a, i) => {
      if (a.x < 0 || a.y < 0 || a.x + a.w > width || a.y + a.h > height) errors.push(`${at}: ${a.n} leaves the screen`)
      if (a.w < 34) errors.push(`${at}: ${a.n} is only ${a.w.toFixed(0)} px`)
      for (const b of v.round.slice(i + 1)) {
        const gap = Math.hypot(a.x + a.w / 2 - b.x - b.w / 2, a.y + a.h / 2 - b.y - b.h / 2) - (a.w + b.w) / 2
        if (gap < -4) errors.push(`${at}: ${a.n} covers ${b.n} by ${(-gap).toFixed(0)} px`)
      }
    })
    await shot(mode)
    if (mode === 'practice') {
      await p.tap('#menu')
      await p.tap('#tune')
      await p.waitForSelector('#pr-gun button')
      await shot('practice-settings')
      await p.tap('#pr-ok')
    }
  }
  await ctx.close()
  console.log(lang, name)
}
try {
  const jobs = []
  if (part !== 'layout') jobs.push(arena, pull, friends)
  if (part !== 'fingers') jobs.push(...screens.map((s) => () => layout(s)))
  // WORKERS=1 suits a computer that is short of memory.
  await Promise.all([0, 1].slice(0, Number(process.env.WORKERS) || 2).map(async () => {
    while (jobs.length) {
      const job = jobs.shift()
      await job().catch((e) => errors.push((job.name || 'layout') + ': ' + e.message.split('\n').slice(0, 4).join(' ')))
    }
  }))
} finally {
  await br.close()
}
assert.deepEqual(errors, [])
console.log('Phones and tablets passed')
