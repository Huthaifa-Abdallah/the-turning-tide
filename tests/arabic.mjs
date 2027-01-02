import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const root = process.env.TEST_URL || 'http://127.0.0.1:4173'
const br = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--disable-extensions', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'],
})
const errors = [],
  leaks = new Set()
async function open(url = root) {
  const p = await br.newPage({ viewport: { width: 1280, height: 720 }, serviceWorkers: 'block' })
  p.setDefaultTimeout(10000)
  p.on('pageerror', (e) => {
    console.log(e.message)
    errors.push(e.message)
  })
  await p.addInitScript(() => {
    window.labels = new Set()
    const draw = CanvasRenderingContext2D.prototype.fillText
    CanvasRenderingContext2D.prototype.fillText = function (s, ...args) {
      if (document.documentElement.lang === 'ar' && /[A-Za-z]{3,}/.test(s)) window.labels.add(s)
      return draw.call(this, s, ...args)
    }
  })
  await p.goto(url)
  return p
}
async function check(p, name, shot = true) {
  await p.evaluate(() => document.fonts.ready)
  await p.waitForTimeout(['settings', 'chronicle', 'help'].includes(name) ? 880 : 300)
  const results = await p.evaluate(() => {
    const d = document.querySelector('dialog[open]') || document.body
    const english = [...window.labels]
    window.labels.clear()
    const overflow = []
    for (const el of [d, ...d.querySelectorAll('*')]) {
      if (!el.getClientRects().length || el.closest('kbd,[translate=no],.code,svg:not(.qmap),.fps')) continue
      for (const node of el.childNodes) if (node.nodeType === 3) english.push(node.data)
      for (const k of ['aria-label', 'title', 'placeholder', 'alt'])
        if (el.hasAttribute(k)) english.push(el.getAttribute(k))
      if (el.clientWidth && el.scrollWidth > el.clientWidth + 3 && el.tagName !== 'INPUT')
        overflow.push((el.id || el.className || el.tagName) + '+' + (el.scrollWidth - el.clientWidth))
    }
    return {
      english: [...new Set(english.filter((s) => /[A-Za-z]{3,}/.test(s)))],
      overflow: [...new Set(overflow)],
      scroll: d.scrollWidth - d.clientWidth,
    }
  })
  const newLeaks = results.english.filter((s) => !leaks.has(s))
  for (const s of newLeaks) leaks.add(s)
  if (newLeaks.length || results.overflow.length)
    console.log(
      name,
      newLeaks.map((s) => s.slice(0, 115)),
      results.overflow.slice(0, 6),
    )
  if (shot && process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/' + name + '.png' })
  if (results.scroll > 3) errors.push(name + ' horizontal overflow ' + results.scroll)
}
try {
  const a = await open()
  const click = (s) => a.click('#' + s)
  assert.equal(await a.getAttribute('html', 'lang'), 'en')
  if (process.env.SHOTS) {
    await a.waitForTimeout(800)
    await a.screenshot({ path: process.env.SHOTS + '/english-home.png' })
  }
  await click('language')
  await a.waitForSelector('html[dir=rtl]')
  assert.match(await a.title(), /ميثاق الرماد/)
  await a.reload()
  await a.waitForSelector('html[dir=rtl]')
  assert.match(await a.getAttribute('link[rel=manifest]', 'href'), /ar.webmanifest/)
  await check(a, 'home')
  console.log(
    'Initial load',
    await a.evaluate(() => ({
      time: Math.round(performance.getEntriesByType('navigation')[0].loadEventEnd),
      heap: performance.memory?.usedJSHeapSize,
      fonts: [...document.fonts].filter((f) => f.family.includes('Tide')).map((f) => [f.family, f.status]),
    })),
  )
  for (const [width, height] of [
    [1920, 1080],
    [1600, 900],
    [1366, 768],
    [1024, 768],
    [2560, 1080],
    [390, 844],
    [320, 640],
    [844, 390],
  ]) {
    await a.setViewportSize({ width, height })
    await check(a, 'home-' + width)
  }
  await a.setViewportSize({ width: 1280, height: 720 })
  await click('settings')
  await check(a, 'settings')
  assert.ok(
    await a.evaluate(() => document.getElementById('ok').getBoundingClientRect().bottom <= innerHeight),
    'the Done button fits on a 720p display',
  )
  await a.selectOption('#languageSelect', 'en')
  assert.equal(await a.innerText('#coop'), 'Adventure')
  await a.selectOption('#languageSelect', 'ar')
  await click('binds')
  await check(a, 'controls')
  await a.reload()
  await click('help')
  await a.evaluate(() => (document.querySelector('dialog').scrollTop = 0))
  await check(a, 'help')
  await click('ok')
  await click('chronicle')
  for (let i = 0; i < 4; i++) await a.keyboard.press('ArrowLeft')
  await check(a, 'chronicle')
  await click('rclose')
  await a.locator('#cast button').first().click()
  await check(a, 'card')
  await click('rclose')
  for (let i = 1; i < 8; i++) {
    await a.locator('#cast button').nth(i).click()
    await check(a, 'card-' + i, false)
    await click('tale')
    await check(a, 'tale-' + i, false)
    await a.keyboard.press('Escape')
    await click('rclose')
  }
  await click('solo')
  await check(a, 'picker')
  await a.fill('#nickname0', 'Gold')
  await a.fill('#nickname1', 'سيف 7')
  await a.setViewportSize({ width: 390, height: 844 })
  await check(a, 'picker-mobile')
  await a.setViewportSize({ width: 1280, height: 720 })
  await click('go')
  await a.waitForSelector('#game:visible')
  await check(a, 'adv')
  await click('settings')
  await a.selectOption('#languageSelect', 'en')
  assert.equal(await a.isVisible('#game'), true)
  await a.selectOption('#languageSelect', 'ar')
  await click('ok')
  assert.equal(await a.evaluate(() => localStorage.getItem('tide-name0')), 'Gold')
  await click('quit')
  await click('exit')
  await click('race')
  await click('local')
  await check(a, 'race')
  await click('cancel')
  await click('story')
  await click('solo')
  await check(a, 'story')
  await click('qgo')
  await a.waitForTimeout(1400)
  await check(a, 'quest')
  await a.waitForTimeout(2700)
  await check(a, 'talk')
  await a.goto(root + '?stage=8')
  await click('story')
  await click('solo')
  await click('qgo')
  await a.keyboard.down('KeyD')
  await a.waitForTimeout(2500)
  await a.keyboard.up('KeyD')
  await a.keyboard.press('KeyS')
  await a.waitForSelector('#qback')
  await check(a, 'shop')
  for (const ware of await a.locator('.goods .ware').all()) {
    await ware.click()
    await check(a, 'ware', false)
  }
  await a.setViewportSize({ width: 390, height: 844 })
  await check(a, 'shop-mobile')
  await a.setViewportSize({ width: 1280, height: 720 })
  await a.goto(root)
  await a.goto(root + '?stage=3')
  await click('story')
  await click('local')
  await click('qgo')
  await a.waitForTimeout(400)
  await a.evaluate(() => {
    const s = window.questState()
    s.p[1].dead = 1
    s.slain = 7
    s.got = 11
    s.stage = 1
  })
  await a.waitForSelector('#qnext', { timeout: 25000 })
  await check(a, 'camp')
  assert.ok(
    await a.evaluate(() => document.getElementById('qnext').getBoundingClientRect().bottom <= innerHeight),
    'continue is visible on the camp map at 720p',
  )
  await click('qnext')
  await a.waitForFunction(() => window.questState().lv === 3 && window.questState().stage === 0)
  await a.evaluate(() => {
    const s = window.questState()
    s.lv = 7
    s.stage = 3
  })
  await a.waitForSelector('#qhome', { timeout: 30000 })
  await check(a, 'ending')
  await click('qhome')
  await a.goto(root)
  await click('arena')
  await click('host')
  await check(a, 'format')
  await click('ar-create')
  await check(a, 'lobby')
  for (const tab of ['ability', 'map', 'rules']) {
    await click('tab-' + tab)
    await check(a, 'lobby-' + tab)
  }
  await click('tab-guide')
  await check(a, 'rules')
  const guest = await open(a.url())
  await guest.click('#ar-enter')
  await guest.waitForSelector('#ar-ready')
  await guest.click('#ar-ready')
  await click('ar-ready')
  await a.waitForSelector('#ar-start:enabled')
  await click('ar-start')
  await a.waitForSelector('#game:visible')
  await guest.waitForSelector('#game:visible')
  await check(a, 'countdown')
  await a.waitForTimeout(3100)
  await check(a, 'arena')
  assert.equal(await guest.getAttribute('html', 'lang'), 'en')
  await click('settings')
  await a.selectOption('#languageSelect', 'en')
  await click('ok')
  await a.waitForSelector('#game:visible')
  await click('settings')
  await a.selectOption('#languageSelect', 'ar')
  await click('ok')
  await check(a, 'switched')
  await click('screen')
  await a.waitForFunction(() => !!document.fullscreenElement)
  await check(a, 'full')
  const unexpected = [...leaks].filter((s) =>
    /[A-Za-z]{3,}/.test(s.replace(/Esc|Tab|Shift|Space|Backspace|Gold|FPS|Enter|CapsLock/g, '')),
  )
  assert.deepEqual(unexpected, [], 'Untranslated labels')
  console.log('Checked language persistence, views, gameplay, shop, mixed online room and fullscreen', errors)
  assert.deepEqual(errors, [])
} finally {
  await br.close()
}
