// Plays bots on every map inside Chrome, draws real frames and saves pictures. Fails on any page error.
// SHOTS: output folder. MAPS=6,7 limits the maps. AT=300,900 picks the ticks. BOTS sets how many fight.
import { chromium } from 'playwright-core'
import { build } from 'esbuild'
import { createServer } from 'node:http'
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { extname, join } from 'node:path'
import assert from 'node:assert/strict'
const out = process.env.SHOTS || '../review/maps'
mkdirSync(out, { recursive: true })
const maps = (process.env.MAPS || '0,1,2,3,4,5,6,7,8,9,10,11,12,13,14').split(',').map(Number),
  at = (process.env.AT || '330,700').split(',').map(Number)
const { outputFiles } = await build({
  stdin: {
    contents: `export * as sim from './src/arena/sim.ts';export * as model from './src/arena/model.ts';export * as bot from './src/arena/bot.ts';export * as draw from './src/arena/draw.ts';export * as palette from './src/arena/palette.ts';export * as i18n from './src/i18n/index.ts'`,
    resolveDir: process.cwd(),
    loader: 'ts',
  },
  bundle: true,
  write: false,
  format: 'iife',
  globalName: 'A',
  loader: { '.css': 'empty' },
})
const types = { '.png': 'image/png', '.js': 'text/javascript' }
const server = createServer((req, res) => {
  const file = join('public', req.url)
  if (req.url !== '/' && existsSync(file)) {
    res.setHeader('content-type', types[extname(file)] || 'application/octet-stream')
    return res.end(readFileSync(file))
  }
  res.setHeader('content-type', 'text/html')
  res.end('<!doctype html><body style="margin:0;background:#000"><canvas width=1280 height=720 style="width:1280px;height:720px"></canvas>')
})
await new Promise((r) => server.listen(0, '127.0.0.1', r))
const br = await chromium.launch({ channel: 'chrome', headless: true })
const errors = []
try {
  await Promise.all(
    [0, 1].map(async (half) => {
      const page = await br.newPage({ viewport: { width: 1280, height: 720 } })
      page.on('pageerror', (e) => errors.push(e.stack || e.message))
      await page.goto('http://127.0.0.1:' + server.address().port)
      // VISION=protanopia, deuteranopia, tritanopia or achromatopsia shows what a colour-blind player sees.
      if (process.env.VISION) await (await page.context().newCDPSession(page)).send('Emulation.setEmulatedVisionDeficiency', { type: process.env.VISION })
      await page.addScriptTag({ content: outputFiles[0].text })
      for (const map of maps.filter((_, i) => i % 2 === half))
        for (const stop of at) {
          await page.evaluate(
            async ({ map, stop, bots, party, vision }) => {
              const { sim, model, bot, draw, palette } = A
              if (vision) {
                palette.view.vision = true
                palette.dress()
              }
              const s = model.match(40 + map + stop, { ...model.presets[party ? 'party' : 'competitive'], map, seconds: 90 })
              for (let i = 0; i < bots; i++) bot.recruit(s, i + 1, 3)
              const canvas = document.querySelector('canvas')
              // Backdrops that are files need a moment.
              sim.begin(s)
              for (let i = 0; i < 60 && !draw.preview(map); i++) await new Promise((r) => setTimeout(r, 50))
              let now = performance.now(),
                last = 0
              const seen = []
              for (let i = 0; i < 9000 && (s.t < stop || s.phase !== 'live'); i++) {
                const m = new Map()
                bot.control(s, m)
                sim.step(s, m)
                now += 1000 / 60
                for (const e of s.events) if (e.id > last) {
                  last = e.id
                  seen.push({ ...e, at: now })
                }
                while (seen.length && now - seen[0].at > 500) seen.shift()
                if (stop - s.t < 50 || s.t < 3) draw.paint(canvas, s, now, 1, [820, 330], seen, true, false, true, 'E', '', false, false, ['RMB'])
              }
              const m = s.players.find((p) => p.hp)
              return m?.id
            },
            { map, stop, bots: Number(process.env.BOTS || 4), party: !!process.env.PARTY, vision: !!process.env.VISION },
          )
          await page.screenshot({ path: `${out}/map${map}-${stop}.png` })
        }
    }),
  )
} finally {
  await br.close()
  server.close()
}
assert.deepEqual(errors, [])
console.log('Drew', maps.length, 'maps at ticks', at.join(', '))
