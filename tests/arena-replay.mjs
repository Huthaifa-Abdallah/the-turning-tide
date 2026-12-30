// Development-only. Run against the built server. No commands or debug handlers ship in the game.
import { build } from 'esbuild'
import { chromium } from 'playwright-core'
import { mkdirSync, writeFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const origin = process.env.TEST_URL || 'http://127.0.0.1:4173'
const target = process.env.SHOTS || '../../arena-review/after'
const out = resolve(target, '..')
mkdirSync(target, { recursive: true })
const names = ['Pickaxe', 'Spear', 'Sniper', 'Fang', 'Wisp', 'Golem']
const bundle = await build({
  stdin: {
    contents: ['model', 'sim', 'draw', 'strike', 'weapons']
      .map((n) => "export * from './src/arena/" + n + ".ts'")
      .join(';'),
    resolveDir: process.cwd(),
  },
  bundle: true,
  write: false,
  format: 'iife',
  globalName: 'game',
})
const practice = process.argv.includes('--practice')
const br = await chromium.launch({ channel: 'chrome', headless: !practice })
try {
  const p = await br.newPage({ viewport: { width: 1280, height: 720 } })
  const url = origin + '/arena-practice'
  await p.route(url, (r) =>
    r.fulfill({
      contentType: 'text/html',
      body: '<body style="margin:0;background:#09112a"><canvas width="1280" height="720"></canvas></body>',
    }),
  )
  await p.goto(url)
  await p.addScriptTag({ content: bundle.outputFiles[0].text })
  await p.evaluate(() => {
    const canvas = document.querySelector('canvas'),
      c = canvas.getContext('2d')
    window.replay = (index, tick, debug = false) => {
      const s = game.match(81, { ...game.presets.party, map: 0 })
      const [a, b] = (s.players = [game.fighter(1, 0, 'Cinder', 0), game.fighter(2, 1, 'Ripple', 3)])
      game.begin(s)
      s.phase = 'live'
      s.items = []
      for (const fighter of s.players) {
        fighter.y = 360
        fighter.ground = 6
      }
      a.x = 510
      b.x = [626, 665, 765, 620, 645, 595][index]
      const enemy = index >= 3
      if (enemy) {
        a.x = 90
        a.y = 650
        a.ground = 0
        s.monsters.push({
          id: -1,
          kind: index - 3,
          x: 510,
          y: index === 4 ? 260 : 360,
          vx: 0,
          vy: 0,
          hp: [46, 32, 86][index - 3],
          hurt: 0,
          target: 2,
          lock: 100,
          warn: 0,
          wind: 0,
          attack: 0,
          cd: 0,
          life: 600,
          angle: 0,
          reach: 0,
          strike: 0,
          start: 0,
        })
      } else game.equip(a, [6, 7, 3][index])
      let last = 0
      const fx = []
      for (let i = 0; i <= tick; i++) {
        game.step(s, new Map([[1, { bits: !enemy && !i ? game.FIRE : 0, angle: 0 }]]))
        for (const e of s.events)
          if (e.id > last) {
            last = e.id
            fx.push({ ...e, at: 4000 + (i * 1000) / 60 })
          }
      }
      game.paint(canvas, s, 4000 + (tick * 1000) / 60, enemy ? 2 : 1, null, fx, true, false, true, 'E')
      if (debug) {
        c.save()
        c.strokeStyle = '#ffff00'
        c.lineWidth = 2
        c.strokeRect(b.x - 16, b.y - 45, 32, 45)
        if (a.active) {
          const v = game.blade(a, game.weapons[a.gun].active - a.active, game.field(s))
          c.lineCap = 'round'
          c.strokeStyle = '#00ff8866'
          c.lineWidth = 2 * v.r
          c.beginPath()
          c.moveTo(v.x, v.y)
          c.lineTo(v.x + v.dx, v.y + v.dy)
          c.stroke()
        }
        c.restore()
      }
      return b.hp
    }
    window.replay(0, 3)
  })
  await p.waitForTimeout(500)
  const ticks = [
    [4, 10, 13, 20],
    [3, 8, 10, 14],
    [3, 7, 11, 15],
    [15, 28, 33, 40],
    [23, 38, 46, 56],
    [32, 44, 45, 53],
  ]
  for (const [i, name] of names.entries()) {
    const hp = await p.evaluate(
      ({ i, ticks }) => {
        const strip = document.createElement('canvas')
        strip.width = 1600
        strip.height = 272
        const c = strip.getContext('2d')
        const hp = ticks.map((tick, k) => {
          const hp = window.replay(i, tick)
          c.drawImage(document.querySelector('canvas'), 424, 152, 400, 240, 400 * k, 0, 400, 240)
          c.fillStyle = '#111934'
          c.fillRect(k * 400, 240, 400, 32)
          c.fillStyle = hp < 150 ? '#ff9576' : '#98fff3'
          c.font = 'bold 16px sans-serif'
          c.fillText('+' + tick + ' ticks     P2   ' + hp + ' HP', k * 400 + 16, 262)
          return hp
        })
        document.body.appendChild(strip)
        return hp
      },
      { i, ticks: ticks[i] },
    )
    console.log(name, hp)
    assert.ok(hp[0] === 150 && hp.at(-1) < 150)
    await p
      .locator('canvas')
      .last()
      .screenshot({ path: target + '/' + name + '.png' })
    await p.evaluate(() => document.body.lastChild.remove())
  }
  // Check active poses and hit frames when sampling the shared 60 Hz simulation on different displays.
  const timings = await p.evaluate(() => {
    return [60, 100, 144].map((hz) => [
      hz,
      ...[0, 1, 2].map((index) => {
        for (let i = 0; i < hz / 2; i++)
          if (window.replay(index, Math.floor((i * 60) / hz)) < 150) return Math.round((i * 1000) / hz)
        return Infinity
      }),
    ])
  })
  console.log('Sampled first hit (Hz, pick / spear / sniper ms)', timings)
  for (const row of timings) for (let j = 1; j < 4; j++) assert.ok(Math.abs(row[j] - timings[0][j]) < 11)
  await p.evaluate(() => window.replay(1, 10, true))
  await p.locator('canvas').screenshot({ path: target + '/overlay.png' })
  await p.evaluate(() => {
    const s = game.match(84, { ...game.presets.party, map: 3 })
    s.players = Array.from({ length: 5 }, (_, j) => game.fighter(j + 1, j, 'مغامرالأعماق', 0))
    game.begin(s)
    s.phase = 'live'
    s.players[0].hp = 0
    for (let j = 1; j < 5; j++) Object.assign(s.players[j], { x: 495 + j * 48, y: 490 })
    window.spectate = () =>
      game.paint(document.querySelector('canvas'), s, 2000, 3, null, [], false, true, true, 'X', '', false, true)
    window.spectate()
  })
  await p.waitForTimeout(420)
  await p.evaluate(() => window.spectate())
  await p.locator('canvas').screenshot({ path: target + '/spectator.png' })
  if (practice) {
    await p.evaluate((names) => {
      let index = 0,
        tick = 0,
        debug = true
      const render = () => {
        const hp = window.replay(index, tick, debug)
        document.title =
          names[index] + ' · tick ' + tick + ' · P2 ' + hp + ' HP · arrows to step · 1–6 scenario · D geometry'
      }
      window.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight') tick = Math.min(95, tick + 1)
        if (e.key === 'ArrowLeft') tick = Math.max(0, tick - 1)
        if (e.key === 'd') debug = !debug
        if (+e.key >= 1 && +e.key <= 6) {
          index = +e.key - 1
          tick = 0
        }
        render()
      })
      render()
    }, names)
    await p.waitForEvent('close', { timeout: 0 })
    process.exitCode = 0
  } else {
    const maps = [
      'Sunken Courtyard',
      'Brassworks',
      'Broken Aqueduct',
      'Moonspire',
      'Rift Crossing',
      'Collapsing Hall',
      'Five players',
      'Ultrawide',
      'Lobby',
    ]
    const folder = target.split(/[\\/]/).at(-1)
    const img = (path) => '<a href="' + path + '.png"><img src="' + path + '.png"></a>'
    const html =
      '<!doctype html><meta charset=utf-8><title>Arena review</title><style>body{margin:20px auto;background:#091227;color:#ffdd94;font:16px system-ui;max-width:1600px}img{display:block;width:100%}div{display:grid;grid-template-columns:1fr 1fr;gap:6px}h3{margin:12px 0 6px}</style><h1>The Turning Tide · Arena</h1>Before / after · Open a frame for its full size.' +
      maps
        .map((title, i) => {
          const n = i < 6 ? 'map' + i : ['five', 'wide', 'lobby'][i - 6]
          const before = existsSync(out + '/before/' + n + '.png') ? img('before/' + n) : ''
          return '<h3>' + title + '</h3><div>' + before + img(folder + '/' + n) + '</div>'
        })
        .join('') +
      [...names, 'overlay', 'spectator', 'late', ...Array.from({ length: 6 }, (_, i) => 'event' + i)]
        .filter((n) => existsSync(target + '/' + n + '.png'))
        .map((n) => '<h3>' + n + '</h3>' + img(folder + '/' + n))
        .join('')
    writeFileSync(out + '/index.html', html)
    await p.setViewportSize({ width: 960, height: 2000 })
    await p.goto(pathToFileURL(out + '/index.html').href)
    await p.screenshot({ path: out + '/maps.png' })
    console.log('Review', out)
  }
} finally {
  await br.close()
}
