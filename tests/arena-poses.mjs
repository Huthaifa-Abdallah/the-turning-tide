// Development-only. Draws every courier in every pose, larger than in play, to check the figures by eye.
// SHOTS=<folder> node tests/arena-poses.mjs
import { build } from 'esbuild'
import { chromium } from 'playwright-core'
import { mkdirSync } from 'node:fs'
const out = process.env.SHOTS || '../poses'
mkdirSync(out, { recursive: true })
const bundle = await build({
  stdin: {
    contents: ['model', 'rig', 'figure', 'weapons', 'strike', 'gear']
      .map((n) => "export * from './src/arena/" + n + ".ts'")
      .join(';'),
    resolveDir: process.cwd(),
  },
  bundle: true,
  write: false,
  format: 'iife',
  globalName: 'game',
})
const br = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const p = await br.newPage({ viewport: { width: 1600, height: 1000 } })
  p.on('pageerror', (e) => console.error(e.message))
  await p.setContent('<body style="margin:0"><canvas></canvas></body>')
  await p.addScriptTag({ content: bundle.outputFiles[0].text })
  await p.evaluate(() => {
    const names = ['Cinder', 'Vulcan', 'Sol', 'Ripple', 'Marina', 'Glacier', 'Pyra', 'Koi']
    // Each frame is reached by playing up to it, so blends, springs and cloth are the real ones.
    window.play = (skin, gun, frames, script) => {
      const f = game.fighter(1, skin, names[skin % 8], skin)
      f.x = 400
      f.y = 300
      f.ground = 0
      f.hp = 150
      if (gun) game.equip(f, gun)
      const b = game.body(f)
      for (let i = 0; i <= frames; i++) {
        f.dx = 0
        script(f, i)
        f.x += f.dx
        game.animate(b, f, 1 / 60, { blocks: [], won: !!f.won, limp: !!f.limp })
      }
      return [b, f]
    }
    window.names = names
    window.sheet = (rows, cols, cell, zoom, get, label) => {
      const canvas = document.querySelector('canvas'),
        c = canvas.getContext('2d')
      canvas.width = cols * cell
      canvas.height = rows * cell
      c.fillStyle = '#31446f'
      c.fillRect(0, 0, canvas.width, canvas.height)
      for (let r = 0; r < rows; r++)
        for (let k = 0; k < cols; k++) {
          const [b, f] = get(r, k)
          c.save()
          c.beginPath()
          c.rect(k * cell, r * cell, cell, cell)
          c.clip()
          c.translate(k * cell + cell / 2, r * cell + cell * 0.8)
          c.scale(zoom, zoom)
          c.fillStyle = '#1b2745'
          if (!f.high) c.fillRect(-99, 4, 200, 60)
          c.translate(-f.x, -f.y)
          const w = game.weapons[f.gun]
          game.drawFigure(c, b, { gun: f.gun, reload: f.reload ? 1 - f.reload / w.reload : 0 }, game.colors[r % 5])
          c.restore()
          c.fillStyle = '#fff'
          c.font = '12px sans-serif'
          c.fillText(label(r, k), k * cell + 5, r * cell + 14)
        }
    }
    window.poses = [
      ['idle', 40, () => {}],
      ['run A', 40, (f) => (f.dx = 5.2)],
      ['run B', 44, (f) => (f.dx = 5.2)],
      ['back', 40, (f) => (f.dx = -4.6)],
      ['stop', 34, (f, i) => (f.dx = i < 28 ? 5.2 : 0)],
      ['rise', 30, (f, i) => { f.high = true; f.ground = i < 24 ? 0 : -1; f.dy = i < 24 ? 0 : -11; f.dx = 4 }],
      ['fall', 40, (f, i) => { f.high = true; f.ground = i < 20 ? 0 : -1; f.dy = i < 20 ? 0 : 9; f.dx = 3 }],
      ['land', 32, (f, i) => { f.ground = i < 30 ? -1 : 0; f.dy = i < 30 ? 11 : 0 }],
      ['dash', 34, (f, i) => { f.dash = i > 29 ? 5 : 0; f.dx = i > 29 ? 15 : 0 }],
      ['hurt', 33, (f, i) => { f.hurt = i > 29 ? 9 : 0; f.flinch = -4 }],
      ['win', 48, (f, i) => { f.won = true }],
      ['aim up', 40, (f) => { f.angle = -1.2 }],
    ]
  })
  const shot = (name) => p.locator('canvas').screenshot({ path: out + '/' + name + '.png' })
  await p.evaluate(() => sheet(8, 12, 170, 1.75, (r, k) => play(r, [0, 2, 0, 1, 5, 3, 4, 7][r], poses[k][1], poses[k][2]), (r, k) => poses[k][0]))
  await shot('poses')
  // Every outfit, large enough to judge the faces.
  await p.evaluate(() => sheet(4, 8, 300, 3.6, (r, k) => play(k + r * 8, [0, 4, 5, 1][r], 40, () => {}), (r, k) => names[k] + ' ' + r))
  await shot('outfits')
  await p.evaluate(() =>
    sheet(8, 8, 200, 1.75, (r, k) => play(r, k, 40, (f) => { f.dx = 0 }), (r, k) => game.weapons[k].name),
  )
  await shot('weapons')
  const swing = (gun, name) =>
    p.evaluate((gun) => {
      const w = game.weapons[gun],
        at = [w.wind - 1, w.wind + 1, w.wind + 3, w.wind + 5, w.wind + w.active - 1, w.wind + w.active + 5]
      sheet(8, 6, 240, 1.5, (r, k) =>
        play(r, gun, 20 + at[k], (f, i) => {
          const u = i - 20
          f.wind = u >= 0 && u < w.wind ? w.wind - u : 0
          f.active = u >= w.wind && u < w.wind + w.active ? w.active - (u - w.wind) : 0
        }), (r, k) => 'tick ' + at[k])
    }, gun).then(() => shot(name))
  await swing(4, 'axe')
  await swing(7, 'spear')
  // The feet of a running courier must not slide: print how far a planted foot drifts in the world.
  console.log(
    await p.evaluate(() =>
      [0, 1, 2, 3, 4, 5, 6, 7].map((skin) => {
        let worst = 0,
          last = null
        const f = game.fighter(1, 0, '', skin)
        f.x = 100
        f.y = 300
        f.ground = 0
        const b = game.body(f)
        for (let i = 0; i < 160; i++) {
          f.dx = 5.2
          f.x += 5.2
          game.animate(b, f, 1 / 60, { blocks: [], won: false })
          const foot = b.pose[4] === 0 ? f.x + b.pose[3] : null
          if (i > 30 && foot !== null && last !== null) worst = Math.max(worst, Math.abs(foot - last))
          last = foot
        }
        return names(skin) + ' ' + worst.toFixed(2) + ' px'
        function names(s) {
          return ['Cinder', 'Vulcan', 'Sol', 'Ripple', 'Marina', 'Glacier', 'Pyra', 'Koi'][s]
        }
      }),
    ),
  )
} finally {
  await br.close()
}
