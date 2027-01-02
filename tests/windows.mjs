// Opens every window on every kind of screen in both languages: nothing may leave the screen, no label may be cut, the
// way on must be in view, a window with choices must fill the screen, and no English may be left in Arabic.
// TEST_URL=... node tests/windows.mjs    SHOTS=dir also writes pictures    PART=1/2 runs a share
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright-core'
const root = process.env.TEST_URL || 'http://127.0.0.1:4173',
  out = process.env.SHOTS,
  errors = []
if (out) mkdirSync(out, { recursive: true })
const solo = ['arena', 'local', 'ar-solo'],
  practice = ['arena', 'local', 'ar-range', 'wait', 'tune'],
  windows = {
    home: [],
    settings: ['settings'],
    controls: ['settings', 'binds'],
    view: ['settings', 'arenaview'],
    help: ['help'],
    format: ['arena', 'local'],
    champion: solo,
    ability: [...solo, 'tab-ability'],
    map: [...solo, 'tab-map'],
    rules: [...solo, 'tab-rules'],
    guide: [...solo, 'tab-guide'],
    duel: ['arena', 'local', 'ar-create'],
    online: ['arena', 'host', 'ar-create', 'wait'],
    results: ['arena', 'host', 'ar-create', 'wait', 'ar-bot', 'ar-bot', 'ar-ready', 'finish'],
    weapon: practice,
    bots: [...practice, 'tab-range'],
    leave: [...practice, 'pr-ok', 'quit'],
    classic: ['arena', 'local', 'ar-classic'],
    adventure: ['coop', 'solo'],
    race: ['race', 'local'],
    join: ['coop', 'join'],
    room: ['coop', 'host', 'wait'],
    story: ['story', 'solo'],
    pair: ['story', 'local'],
    party: ['story', 'host', 'wait'],
  },
  small = ['home', 'leave']
// One page per window and group. It is then resized, which is also what turning a phone does.
const groups = [
  ['en', false, { laptop: [1280, 640], wide: [1920, 1080] }],
  ['ar', true, { tablet: [820, 1180], 'phone-ar': [360, 740], side: [844, 390] }],
  ['ar', false, { desktop: [1440, 900] }],
  ['en', true, { phone: [390, 844], 'side-small': [667, 375] }],
]
const br = await chromium.launch({ channel: 'chrome', headless: true })
async function visit([lang, touch, sizes]) {
  const list = Object.entries(sizes),
    [width, height] = list[0][1]
  const ctx = await br.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch, serviceWorkers: 'block' })
  await ctx.addInitScript((l) => {
    localStorage.setItem('tide-language', l)
    localStorage.setItem('tide-motion', 'false')
    // Once window.finish is set, the room's own frames arrive marked as a finished match.
    const read = Object.getOwnPropertyDescriptor(MessageEvent.prototype, 'data').get
    Object.defineProperty(MessageEvent.prototype, 'data', {
      get() {
        const raw = read.call(this)
        if (!window.finish || typeof raw !== 'string' || !raw.includes('"type":"frame"')) return raw
        const m = JSON.parse(raw)
        return JSON.stringify({ ...m, phase: 'final', winner: m.host })
      },
    })
  }, lang)
  for (const [what, steps] of Object.entries(windows)) {
    const p = await ctx.newPage()
    let at = `${lang} ${what}`
    p.setDefaultTimeout(20000)
    p.on('pageerror', (e) => errors.push(at + ': ' + e.message))
    try {
      await p.goto(root, { waitUntil: 'domcontentloaded' })
      await p.waitForSelector('#home .modes .em')
      for (const s of steps) {
        if (s === 'wait') await p.waitForSelector('#game:visible,.code')
        else if (s === 'finish') {
          // Readying or not makes the room send its next frame.
          await p.evaluate(() => (window.finish = true))
          await p.evaluate(() => document.getElementById('ar-ready')?.click())
          await p.waitForSelector('.ar-podium')
        }
        else {
          await p.waitForSelector('#' + s, { state: 'attached' })
          await p.evaluate((s) => document.getElementById(s).click(), s)
        }
      }
      for (const [name, [width, height]] of list) {
        at = `${name} ${lang} ${what}`
        await p.setViewportSize({ width, height })
        await p.waitForTimeout(250)
        const bad = await p.evaluate(
          ([ar, small]) => {
            const r = [],
              d = document.querySelector('dialog[open]'),
              root = d || document.body,
              body = root.querySelector('.w-body'),
              say = (e) => (e.id || e.textContent.trim() || e.className).slice(0, 30)
            if (document.documentElement.scrollWidth > innerWidth) r.push('the page scrolls sideways')
            if (body && body.scrollWidth > body.clientWidth + 1) r.push('the body scrolls sideways')
            if (!small && (d.clientWidth < innerWidth - 2 || d.clientHeight < innerHeight - 2)) r.push('does not fill the screen')
            for (const e of root.querySelectorAll('button,h2,h3,b,small,span,select,input,.w-foot,.w-top')) {
              const b = e.getBoundingClientRect()
              // The row of fighters is meant to be swiped on a small screen.
              if (!b.width || !e.checkVisibility() || e.closest('.spoken,.arabic-title,.ar-line ol,#home .modes')) continue
              if (b.left < -1 || b.right > innerWidth + 1) r.push('leaves the screen: ' + say(e))
              if (e.clientWidth && e.scrollWidth > e.clientWidth + 2 && !e.querySelector('.look') && !e.matches('select,input') && getComputedStyle(e).display !== 'inline') r.push('is cut: ' + say(e))
            }
            const go = root.querySelector('.w-foot .gold,.w-acts .gold,.w-join .gold')
            if (go) {
              const b = go.getBoundingClientRect()
              if (b.bottom > innerHeight || b.top < 0 || !go.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2))) r.push('the way on is out of reach')
            }
            if (ar) {
              const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
              while (w.nextNode()) {
                const t = w.currentNode.data.trim().replace(/\b(Esc|Tab|Flint|Wren|Moss|Echo|Sable)\b/g, '')
                if (/[a-z]{3}/i.test(t) && w.currentNode.parentElement.checkVisibility() && !w.currentNode.parentElement.closest('kbd,option,#wordmark,.code,#language')) r.push('English: ' + t)
              }
            }
            return [...new Set(r)]
          },
          [lang === 'ar', small.includes(what)],
        )
        errors.push(...bad.map((v) => at + ': ' + v))
        if (out) await p.screenshot({ path: `${out}/${name}-${what}.png` })
      }
    } catch (e) {
      errors.push(at + ': ' + e.message.split('\n')[0])
    }
    await p.close()
  }
  await ctx.close()
}
try {
  const [part, of] = (process.env.PART || '1/1').split('/').map(Number),
    jobs = groups.filter((_, i) => i % of === part - 1)
  // WORKERS=1 suits a computer that is short of memory.
  await Promise.all([0, 1].slice(0, Number(process.env.WORKERS) || 2).map(async () => {
    while (jobs.length) await visit(jobs.shift())
  }))
} finally {
  await br.close()
}
assert.deepEqual(errors, [])
console.log(`${Object.keys(windows).length} windows fit their screens`)
