// Stages single moments of the arena in Chrome and saves them four to a sheet: abilities, weapons, supplies, hazards,
// defeats and the deciding round. SHOTS is the output folder, ONLY=hole,rocket limits the scenes, LANG=ar is Arabic.
import { chromium } from 'playwright-core'
import { build } from 'esbuild'
import { createServer } from 'node:http'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { extname, join } from 'node:path'
import assert from 'node:assert/strict'
const out = process.env.SHOTS || '../review/studio'
mkdirSync(out, { recursive: true })
const { outputFiles } = await build({
  stdin: {
    contents: `export * as sim from './src/arena/sim.ts';export * as model from './src/arena/model.ts';export * as draw from './src/arena/draw.ts';export * as drops from './src/arena/drops.ts';export * as interact from './src/arena/interact.ts';export * as i18n from './src/i18n/index.ts'`,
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
// at: the ticks that are kept. who: [x, y, kit, gun, aim] for every fighter. keys: what a fighter holds from tick to tick.
const FIRE = 128,
  ABILITY = 1024,
  TAKE = 8
const P = Math.PI
const scenes = {
  shield: { map: 10, who: [[560, 500, 0, 0, 0], [760, 500, 2, 1, P], [200, 400, 3, 0, 0]], keys: [[0, 2, 3, ABILITY], [1, 14, 60, FIRE]], at: [30, 48] },
  orb: { map: 14, who: [[300, 340, 1, 0, 0.5], [900, 470, 2, 0, P]], keys: [[0, 2, 3, ABILITY]], at: [14, 52] },
  phantom: { map: 12, who: [[640, 435, 2, 0, 0], [430, 300, 4, 0, 0]], keys: [[0, 2, 3, ABILITY], [0, 6, 30, 2]], at: [10, 34], views: [1, 2] },
  hole: { map: 13, who: [[400, 650, 3, 0, -0.2], [700, 650, 1, 0, P], [640, 520, 2, 0, P], [520, 650, 2, 0, 0]], keys: [[0, 2, 3, ABILITY]], far: 260, at: [14, 60] },
  collapse: { map: 13, who: [[400, 650, 3, 0, -0.2], [640, 520, 2, 0, P]], keys: [[0, 2, 3, ABILITY]], far: 260, at: [270, 306] },
  frost: { map: 12, who: [[640, 435, 4, 0, 0], [430, 300, 4, 0, 1.2]], keys: [[0, 4, 5, ABILITY], [1, 4, 5, ABILITY]], at: [3, 40] },
  melt: { map: 12, who: [[640, 435, 4, 0, 0], [430, 300, 4, 0, 1.2]], keys: [[0, 4, 5, ABILITY], [1, 4, 5, ABILITY]], at: [285, 307] },
  over: { map: 11, who: [[450, 400, 5, 1, 0], [780, 400, 0, 0, P]], keys: [[0, 2, 3, ABILITY], [0, 20, 60, FIRE | 2]], at: [18, 44] },
  prism: { map: 13, who: [[330, 650, 6, 0, -0.62], [900, 650, 2, 0, P]], keys: [[0, 2, 3, ABILITY], [0, 20, 23, FIRE]], at: [26, 37] },
  rocket: { map: 10, who: [[200, 400, 0, 8, 0.02], [960, 400, 1, 0, P]], keys: [[0, 2, 3, FIRE]], at: [22, 55] },
  snakes: { map: 11, who: [[460, 400, 0, 9, -0.25], [800, 400, 1, 0, P]], keys: [[0, 2, 80, FIRE]], at: [18, 74] },
  snow: { map: 10, who: [[200, 400, 0, 10, 0], [390, 400, 1, 0, P], [600, 500, 1, 0, P]], keys: [[0, 2, 60, FIRE]], at: [14, 26] },
  grenade: { map: 11, who: [[460, 400, 0, 11, -0.5], [800, 400, 1, 0, P]], keys: [[0, 2, 3, FIRE], [0, 36, 37, FIRE]], at: [60, 97] },
  mini: { map: 10, who: [[200, 400, 0, 12, 0.03], [960, 400, 1, 12, 3.1]], keys: [[0, 2, 90, FIRE], [1, 2, 90, FIRE]], at: [30, 70] },
  drops: { map: 11, who: [[640, 400, 0, 0, 0], [1000, 250, 1, 0, P]], drop: [[8, 480, 400], [-5, 640, 244], [12, 800, 400], [10, 980, 250]], at: [26, 60] },
  box: { map: 10, who: [[510, 500, 0, 0, 0], [250, 400, 1, 0, 0]], drop: [[-5, 510, 500]], keys: [[0, 118, 121, TAKE]], at: [112, 128] },
  geyser: { map: 10, who: [[560, 500, 0, 0, 0], [250, 400, 1, 0, 0]], from: 300, at: [20, 78] },
  lane: { map: 11, who: [[460, 400, 0, 0, 0], [800, 400, 1, 0, P]], from: 250, at: [20, 62] },
  blasted: { map: 10, who: [[200, 400, 0, 8, 0], [360, 400, 1, 0, P], [600, 500, 1, 0, 0]], hp: [150, 20, 150], keys: [[0, 2, 3, FIRE]], at: [16, 28] },
  sliced: { map: 11, who: [[600, 400, 0, 4, 0], [670, 400, 3, 0, P], [1000, 250, 1, 0, 0]], hp: [150, 20, 150], keys: [[0, 2, 3, FIRE]], at: [22, 30] },
  frozen: { map: 11, who: [[600, 400, 0, 10, 0], [700, 400, 2, 0, P], [1000, 250, 1, 0, 0]], hp: [150, 10, 150], keys: [[0, 2, 3, FIRE]], at: [11, 20] },
  burnt: { map: 11, who: [[460, 400, 6, 0, 0], [700, 400, 1, 0, P], [1000, 250, 1, 0, 0]], hp: [150, 20, 150], keys: [[0, 2, 3, ABILITY], [0, 20, 23, FIRE]], at: [37, 46] },
  final: { map: 12, who: [[640, 435, 0, 0, 0], [430, 300, 3, 0, 0], [860, 300, 1, 0, 0]], leaders: [1, 2], wins: [2, 2, 1], intro: true, at: [40, 150] },
  title: { map: 12, who: [[600, 435, 0, 0, 0], [680, 435, 3, 0, 0], [860, 300, 1, 0, 0]], leaders: [1, 2], wins: [2, 2, 1], hp: [150, 11, 0], keys: [[0, 2, 30, FIRE]], aim: 1, at: [12, 150] },
}
const names = Object.keys(scenes).filter((k) => !process.env.ONLY || process.env.ONLY.split(',').includes(k))
const br = await chromium.launch({ channel: 'chrome', headless: true })
const errors = []
try {
  const page = await br.newPage({ viewport: { width: 1280, height: 720 } })
  page.on('pageerror', (e) => errors.push(e.stack || e.message))
  await page.goto('http://127.0.0.1:' + server.address().port)
  await page.addScriptTag({ content: outputFiles[0].text })
  const pictures = []
  for (const name of names) {
    const list = await page.evaluate(
      async ({ v, lang }) => {
        const { sim, model, draw, drops, interact, i18n } = A
        i18n.setLanguage(lang)
        const s = model.match(7, { ...model.presets.competitive, map: v.map, seconds: 90, boxes: false })
        const heroes = ['Cinder', 'Ripple', 'Vulcan', 'Marina', 'Sol']
        s.players = v.who.map((w, i) => Object.assign(model.fighter(i + 1, i, heroes[i], [0, 3, 1, 4, 2][i]), { kit: w[2], wins: v.wins?.[i] ?? 0 }))
        if (v.leaders) s.leaders = v.leaders
        for (let i = 0; i < 60 && !draw.preview(v.map); i++) await new Promise((r) => setTimeout(r, 50))
        sim.begin(s)
        if (v.leaders) s.round = 6
        const canvas = document.querySelector('canvas'),
          out = []
        let now = performance.now(),
          last = 0
        const seen = []
        const paint = (view) => {
          const shown = interact.disguise(s, view),
            p = s.players[view - 1],
            far = v.far ?? 240
          draw.paint(canvas, shown, now, view, [Math.max(20, Math.min(1260, p.x + Math.cos(v.who[view - 1][4]) * far)), Math.max(20, Math.min(700, p.y - 22 + Math.sin(v.who[view - 1][4]) * far))], seen, true, false, true, 'E', '', false, false, ['RMB'])
        }
        const keep = async (view) => {
          paint(view)
          const im = document.createElement('canvas')
          im.width = 800
          im.height = 450
          im.getContext('2d').drawImage(canvas, 0, 0, 800, 450)
          out.push(im.toDataURL('image/png'))
        }
        let n = 0
        if (v.intro) {
          while (s.phase === 'countdown' && n < 280) {
            n++
            now += 1000 / 60
            sim.step(s, new Map())
            if (v.at.includes(n)) await keep(1)
            else paint(1)
          }
          return out
        }
        s.phase = 'live'
        s.t = v.from ?? 0
        s.nextDrop = s.nextGift = 1e9
        s.players.forEach((p, i) => {
          const [x, y, , gun, aim] = v.who[i]
          Object.assign(p, { x, y, hp: v.hp?.[i] ?? 150, angle: aim, dx: 0, dy: 0, ground: -1 })
          if (v.hp?.[i] === 0) p.hp = 0
          if (gun) model.equip(p, gun, s.t)
        })
        for (const [gun, x, y] of v.drop ?? []) drops.send(s, gun, model.field(s), { x, y })
        const end = Math.max(...v.at)
        for (n = 1; n <= end; n++) {
          const m = new Map()
          s.players.forEach((p, i) => {
            let bits = 0
            for (const [who, a, b, k] of v.keys ?? []) if (who === i && n >= a && n < b) bits |= k
            const aim = v.aim && i === 0 ? Math.atan2(s.players[1].y - p.y, s.players[1].x - p.x) : v.who[i][4]
            m.set(p.id, { bits, angle: aim, far: v.far ?? 240 })
          })
          sim.step(s, m)
          now += 1000 / 60
          for (const e of s.events)
            if (e.id > last) {
              last = e.id
              seen.push({ ...e, at: now })
            }
          while (seen.length && now - seen[0].at > 500) seen.shift()
          if (v.views && v.at.includes(n)) {
            await keep(v.views[v.at.indexOf(n)])
          } else if (v.at.includes(n)) await keep(1)
          else paint(1)
        }
        return out
      },
      { v: scenes[name], lang: process.env.LANG_UI || 'en' },
    )
    list.forEach((data, i) => pictures.push({ name: name + ' ' + scenes[name].at[i], data }))
  }
  // Four pictures to a sheet.
  for (let i = 0; i < pictures.length; i += 4) {
    const data = await page.evaluate(async (list) => {
      const c = document.createElement('canvas')
      c.width = 1600
      c.height = 900
      const x = c.getContext('2d')
      for (const [k, v] of list.entries()) {
        const im = new Image()
        im.src = v.data
        await im.decode()
        x.drawImage(im, (k % 2) * 800, (k >> 1) * 450)
        x.fillStyle = '#000c'
        x.fillRect((k % 2) * 800 + 4, (k >> 1) * 450 + 428, 120, 20)
        x.fillStyle = '#fff'
        x.font = '14px sans-serif'
        x.fillText(v.name, (k % 2) * 800 + 10, (k >> 1) * 450 + 443)
      }
      return c.toDataURL('image/png')
    }, pictures.slice(i, i + 4))
    writeFileSync(`${out}/sheet${String(i / 4 + 1).padStart(2, '0')}.png`, Buffer.from(data.split(',')[1], 'base64'))
  }
} finally {
  await br.close()
  server.close()
}
assert.deepEqual(errors, [])
console.log('Staged', names.length, 'scenes')
