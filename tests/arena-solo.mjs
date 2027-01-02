// The parts of the arena a person clicks: solo play with bots, map tiles, the Arena view page, both languages.
// Needs a built server: TEST_URL. SHOTS saves pictures.
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { choose } from './lobby.mjs'
const root = process.env.TEST_URL || 'http://127.0.0.1:4173'
const br = await chromium.launch({ channel: 'chrome', headless: true, args: ['--autoplay-policy=no-user-gesture-required'] })
const errors = []
if (process.env.SHOTS) mkdirSync(process.env.SHOTS, { recursive: true })
async function open(lang) {
  const p = await br.newPage({ viewport: { width: 1280, height: 800 }, serviceWorkers: 'block' })
  p.setDefaultTimeout(9000)
  p.on('response', (r) => r.status() > 399 && errors.push(r.status() + ' ' + r.url()))
  p.on('pageerror', (e) => errors.push(lang + ': ' + (e.stack || e.message)))
  await p.addInitScript((l) => {
    if (!sessionStorage.seen) localStorage.setItem('tide-language', l)
    sessionStorage.seen = 1
    // Counts the long loops of a stage's own music as they start.
    window.loops = []
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...a) {
      if (this.loop && this.buffer.duration > 20 && this.buffer.duration < 60) window.loops.push(this.buffer.duration)
      return start.apply(this, a)
    }
  }, lang)
  await p.goto(root)
  return p
}
const shot = (p, name) => process.env.SHOTS && p.screenshot({ path: process.env.SHOTS + '/' + name + '.png' })
async function run(lang) {
  const p = await open(lang)
  const latin = () => p.evaluate(() => document.querySelector('#panel').innerText.split('\n').filter((s) => /[a-z]{2}/i.test(s)))
  // Settings first: choices must survive a reload.
  await p.click('#settings')
  await p.click('#arenaview')
  await p.click('#ao-look2')
  await p.click('#ao-color4')
  await p.locator('#ao-gap').fill('11')
  await p.uncheck('#ao-flashes')
  await p.check('#ao-vision')
  await shot(p, lang + '-view')
  if (lang === 'ar') assert.deepEqual(await latin(), [])
  await p.click('#ao-done')
  await p.reload()
  await p.click('#settings')
  await p.click('#arenaview')
  assert.equal(await p.locator('#ao-color4').getAttribute('aria-pressed'), 'true')
  assert.equal(await p.locator('#ao-gap').inputValue(), '11')
  assert.equal(await p.locator('#ao-flashes').isChecked(), false)
  await p.click('#ao-reset')
  assert.equal(await p.locator('#ao-flashes').isChecked(), true)
  await p.click('#ao-done')
  await p.click('#ok')
  // Alone against bots.
  await p.click('#arena')
  await p.click('#local')
  await shot(p, lang + '-choose')
  if (lang === 'ar') assert.deepEqual(await latin(), [])
  await p.click('#ar-solo')
  await p.waitForSelector('.c-cards')
  while (await p.locator('#ar-bot').count()) await p.click('#ar-bot')
  assert.equal(await p.locator('.ar-level').count(), 4)
  await p.locator('.ar-drop').last().click()
  await p.locator('.ar-level').first().selectOption('5')
  await p.click('#skin1-7')
  await p.click('#wear1-2')
  assert.equal(await p.locator('#wear1-2').getAttribute('aria-pressed'), 'true')
  await choose(p, 'map', 6)
  // Every tile gets its picture, one per frame.
  await p.waitForFunction(() => [...document.querySelectorAll('.ar-maps canvas')].every((c) => c.getContext('2d').getImageData(80, 45, 1, 1).data[3]))
  await shot(p, lang + '-lobby')
  if (lang === 'ar') assert.deepEqual((await latin()).filter((s) => !/Flint|Wren|Moss|Echo|Sable/.test(s)), [])
  await p.click('#ar-start')
  await p.mouse.move(900, 380)
  await p.waitForTimeout(3600)
  const read = () => p.evaluate(() => document.querySelector('#chapter')?.textContent + ' | ' + document.querySelector('#stat')?.textContent)
  const before = await read()
  await p.keyboard.down('KeyD')
  await p.mouse.down()
  await p.waitForTimeout(700)
  await p.keyboard.press('Space')
  await p.waitForTimeout(400)
  await shot(p, lang + '-fight')
  await p.waitForTimeout(1200)
  await p.keyboard.up('KeyD')
  await p.mouse.up()
  assert.notEqual(await read(), before, 'the clock runs')
  await p.waitForFunction(() => window.loops.length > 2 && new Set(window.loops.slice(-3)).size === 1)
  // The crosshair keeps its size and its place on screens of any size.
  for (const [w, h] of [[900, 560], [1920, 1080]]) {
    await p.setViewportSize({ width: w, height: h })
    await p.waitForTimeout(300)
    await p.mouse.move(w * 0.5, h * 0.45)
    await p.waitForTimeout(200)
    await shot(p, lang + '-' + w)
  }
  await p.close()
}
try {
  const done = await Promise.allSettled([run('en'), run('ar')])
  for (const d of done) if (d.status === 'rejected') errors.push(d.reason.stack)
} finally {
  await br.close()
}
assert.deepEqual(errors, [])
console.log('Solo play, bots, map tiles and Arena view work in English and Arabic')
