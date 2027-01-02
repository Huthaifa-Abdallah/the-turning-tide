import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const root = process.env.TEST_URL || 'http://127.0.0.1:4173'
const br = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--disable-extensions', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'],
})
const errors = []
async function open(scale = 1) {
  const p = await br.newPage({
    viewport: { width: Math.round(1280 / scale), height: Math.round(720 / scale) },
    deviceScaleFactor: scale,
    serviceWorkers: 'block',
  })
  p.setDefaultTimeout(10500)
  p.on('pageerror', (e) => errors.push(e.message))
  await p.goto(root)
  return p
}
async function shot(page, s) {
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(350)
  const fits = await page.evaluate(() => {
    const box = document.querySelector('dialog[open]') || document.documentElement
    return box.scrollWidth - box.clientWidth
  })
  assert.ok(fits < 4, s + ' fits')
  if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/' + s + '.png' })
}
try {
  for (const scale of [1.25, 1.5]) {
    const p = await open(scale)
    await p.click('#language')
    await shot(p, 'home-scale' + scale)
    await p.click('#solo')
    await shot(p, 'picker-scale' + scale)
    await p.close()
  }
  const a = await open(),
    b = await open()
  await a.click('#language')
  await a.click('#host')
  await a.waitForSelector('.code')
  const id = await a.innerText('.code')
  assert.match(id, /^[A-Z0-9]{10}$/)
  await a.click('#edit')
  await a.fill('#nickname0', 'نُور 7')
  await a.click('#saveHero')
  await b.goto(root + '/#' + id)
  await b.click('#enter')
  await b.waitForSelector('.o-seat:has-text("نُور 7")')
  await a.waitForSelector('#ready:enabled')
  await a.selectOption('#level', '2')
  await b.waitForSelector('text=Borrowed Weather')
  await shot(a, 'adventure-room')
  await a.click('#ready')
  await b.click('#ready')
  for (const p of [a, b]) await p.waitForSelector('#game:visible')
  assert.match(await a.innerText('#title'), /[\u0600-\u06ff]/)
  assert.equal(await b.innerText('#title'), 'Borrowed Weather')
  await a.click('#settings')
  await a.selectOption('#languageSelect', 'en')
  assert.equal(await a.innerText('#title'), 'Borrowed Weather')
  await a.selectOption('#languageSelect', 'ar')
  await a.click('#ok')
  assert.ok((await a.innerText('#keys')).includes('نُور 7'))
  await a.click('#quit')
  await a.click('#exit')
  await a.goto(root + '/?stage=1')
  await b.evaluate(() => sessionStorage.clear())
  await a.click('#story')
  await a.click('#host')
  const code = await a.innerText('.code')
  assert.match(code, /^[A-Z0-9]{8}$/)
  await b.goto(root + '/?stage=1#story-' + code)
  await b.waitForSelector('text=party of 2')
  await a.click('.qhero[data-h="1"]')
  await b.waitForSelector('.qhero[data-h="1"]:disabled')
  await b.click('.qhero[data-h="3"]')
  await a.waitForSelector('.qseats li:has-text("غيث")')
  await shot(a, 'story-room')
  await a.click('#qready')
  await b.click('#qready')
  await a.waitForSelector('#qgo:enabled')
  await a.click('#qgo')
  for (const p of [a, b]) await p.waitForSelector('#game:visible')
  assert.match(await a.innerText('#title'), /القرن الأجوف/)
  assert.match(await b.innerText('#title'), /Hollowhorn/)
  const x = await a.evaluate(() => window.questState().p[1].x)
  await b.keyboard.down('KeyD')
  await b.waitForTimeout(800)
  await b.keyboard.up('KeyD')
  await a.waitForFunction((x) => window.questState().p[1].x > x + 25, x)
  await shot(a, 'story-online')
  await b.close()
  await a.close()
  const offline = await br.newPage({ viewport: { width: 1024, height: 768 } })
  await offline.goto(root)
  await offline.click('#language')
  await offline.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 30000 })
  await offline.reload()
  await offline.waitForSelector('html[lang=ar]')
  await offline.context().setOffline(true)
  await offline.reload()
  await offline.waitForSelector('html[lang=ar]')
  await offline.click('#solo')
  await offline.click('#go')
  await offline.waitForSelector('#game:visible')
  assert.match(await offline.innerText('#title'), /أول شعاع/)
  assert.ok(
    await offline.evaluate(async () => {
      await document.fonts.ready
      return document.fonts.check('700 20px "Tide Arabic"')
    }),
  )
  await shot(offline, 'offline')
  assert.deepEqual(errors, [])
  console.log(
    'Scaled viewports, English and Arabic Adventure and Story, shared movement, offline reload and solo passed.',
  )
} finally {
  await br.close()
}
