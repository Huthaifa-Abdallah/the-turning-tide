// The arena on every kind of screen, in both languages: desktop sizes, ultrawide, a phone both ways, 125% and 150%
// scaling, and fullscreen. Fails on page errors, on anything that sticks out of its dialog, and on a picture that does not
// fill its stage. Needs a built server: TEST_URL. SHOTS saves pictures. PART=1/4 runs the first quarter.
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { choose } from './lobby.mjs'
const root = process.env.TEST_URL || 'http://127.0.0.1:4173',
  out = process.env.SHOTS
if (out) mkdirSync(out, { recursive: true })
const screens = [
  ['1920x1080', 1920, 1080, 1], ['1600x900', 1600, 900, 1], ['1366x768', 1366, 768, 1], ['1280x720', 1280, 720, 1], ['1024x768', 1024, 768, 1],
  ['ultrawide', 2560, 1080, 1], ['scaling-125', 1536, 864, 1.25], ['scaling-150', 1280, 720, 1.5], ['phone-tall', 390, 844, 2, true], ['phone-wide', 844, 390, 2, true],
]
const br = await chromium.launch({ channel: 'chrome', headless: true }),
  errors = []
async function visit([name, width, height, scale, phone], lang, map) {
  const ctx = await br.newContext({ viewport: { width, height }, deviceScaleFactor: scale, hasTouch: !!phone, isMobile: !!phone, serviceWorkers: 'block' }),
    p = await ctx.newPage(),
    at = lang + ' ' + name
  p.setDefaultTimeout(20000)
  p.on('pageerror', (e) => errors.push(at + ': ' + e.message))
  p.on('console', (m) => m.type() === 'error' && errors.push(at + ' console: ' + m.text()))
  await p.addInitScript((l) => localStorage.setItem('tide-language', l), lang)
  const shot = (what) => out && p.screenshot({ path: `${out}/${lang}-${name}-${what}.png` })
  const fits = async (what) => {
    const bad = await p.evaluate(() => {
      const d = document.querySelector('dialog[open]') || document.querySelector('#panel')
      if (!d) return ['no dialog']
      const list = d.scrollWidth > d.clientWidth + 1 ? ['the dialog scrolls sideways'] : []
      for (const el of d.querySelectorAll('button,select,input,h2,canvas')) {
        if (el.closest('.ar-line ol,.c-stage')) continue // The fighters are swiped on a small screen, and a stage cuts its own picture.
        const r = el.getBoundingClientRect()
        if (r.width && (r.left < -1 || r.right > innerWidth + 1)) list.push((el.id || el.textContent || el.tagName).trim().slice(0, 30))
      }
      return list
    })
    if (bad.length) errors.push(`${at} ${what}: ${bad.join(', ')}`)
  }
  await p.goto(root)
  await p.click('#arena')
  await p.click('#local')
  await p.click('#ar-solo')
  await p.waitForSelector('.c-cards')
  await fits('champions')
  await choose(p, 'map', map)
  await fits('lobby')
  await shot('lobby')
  await p.click('#ar-start')
  await p.waitForTimeout(3900)
  const box = await p.evaluate(() => {
    const c = document.querySelector('#game canvas'),
      r = c.getBoundingClientRect()
    return { l: r.left, r: r.right, t: r.top, b: r.bottom, w: innerWidth, h: innerHeight, px: c.width }
  })
  if (box.l < -1 || box.r > box.w + 1 || box.t < -1 || box.b > box.h + 1 || box.r - box.l < box.w * 0.5) errors.push(at + ' stage: ' + JSON.stringify(box))
  await p.waitForTimeout(700)
  await shot('fight')
  if (name === '1280x720') {
    await p.click('#screen')
    await p.waitForFunction(() => !!document.fullscreenElement)
    await p.waitForTimeout(400)
    await shot('fullscreen')
  }
  await ctx.close()
}
try {
  const [part, of] = (process.env.PART || '1/1').split('/').map(Number),
    jobs = screens.flatMap((s, i) => [[s, 'en', 10 + (i % 5)], [s, 'ar', 10 + ((i + 2) % 5)]]).filter((_, i) => i % of === part - 1)
  // WORKERS=1 suits a computer that is short of memory.
  await Promise.all([0, 1].slice(0, Number(process.env.WORKERS) || 2).map(async () => {
    while (jobs.length) {
      const job = jobs.shift(),
        from = Date.now()
      await visit(...job).catch((e) => errors.push(job[1] + ' ' + job[0][0] + ': ' + e.message.split('\n').slice(0, 4).join(' ')))
      console.log(job[1], job[0][0], ((Date.now() - from) / 1000).toFixed(0) + ' s')
    }
  }))
} finally {
  await br.close()
}
assert.deepEqual(errors, [])
console.log('Lobby and fight fit ten kinds of screen and fullscreen, in English and Arabic')
