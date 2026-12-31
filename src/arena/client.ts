import { putText } from '../i18n/dom.ts'
import { gift } from './balance.ts'
import { duck, sfx, tension, type Song } from '../audio.ts'
import { shotOf, LASER } from './laser.ts'
import { themes } from './palette.ts'
import { profile } from '../maps.ts'
import { fighter, match, overtime, type Event, type Match, type Intent, type Player } from './model.ts'
import { begin, step, reset } from './sim.ts'
import { predict, rehearse } from './predict.ts'
import { ICE } from './power.ts'
import { stages } from './maps.ts'
import { weapons } from './weapons.ts'
import { unpack } from './wire.ts'
import { paint, toWorld, type Fx } from './draw.ts'
import { controls } from './controls.ts'
import { control, recruit } from './bot.ts'
import type { Body } from './rigid.ts'
import { lobby, results, guide, el, key, type UI } from './lobby.ts'

type Command = Intent & { n: number }
const playing = (s: Match) => s.phase !== 'lobby' && s.phase !== 'final'
const live = (p: Player) => p.hp > 0
const get = (s: Match, id: number) => s.players.find((p) => p.id === id)
// What the local fighter does can be shown before the server confirms it. The confirmation is then skipped once.
const own = new Set<Event['type']>(['fire', 'warning', 'throw', 'ability', 'slam'])
const storage = 'tide-arena'
function ticket(id: string) {
  try {
    return localStorage.getItem(storage + '-' + id) || ''
  } catch {
    return ''
  }
}
function remember(id: string, token: string) {
  try {
    if (token) localStorage.setItem(storage + '-' + id, token)
    else localStorage.removeItem(storage + '-' + id)
    localStorage.setItem(storage + '-last', id)
  } catch {}
}
const dt = 1000 / 60
function save(value: string) {
  try {
    if (value) sessionStorage.setItem(storage, value)
    else sessionStorage.removeItem(storage)
  } catch {}
}

export function setupArena(ui: UI) {
  let active = false,
    local = false,
    solo = false, // Local play with one person. The rest are bots.
    lastBodies: Body[] = [],
    drift = new Map<number, number[]>(),
    me = 1,
    code = '',
    token = '',
    retry = 0,
    ws: WebSocket | null = null
  let current = match(),
    previous = current,
    seq = 0,
    pending: Command[] = [],
    prediction: Player | undefined,
    world: Match | undefined
  let fx: Fx[] = [],
    serial = 0,
    acc = 0,
    view = 0,
    latency = 0,
    pingAt = 0,
    slow = 0
  let foretold: { type: string; until: number }[] = [],
    cues: { at: number; play: () => void }[] = [],
    beat = 0,
    firing = '',
    sized = 0,
    ceiling = 1.75
  let displayed = '',
    onStage = false
  let lastX = 0,
    lastY = 0,
    adjustX = 0,
    adjustY = 0
  const history: { s: Match; at: number }[] = []
  const input = controls(
    ui.canvas,
    () => active && playing(current),
    () => {
      if ((local && !solo) || get(current, me)?.hp) return
      const alive = current.players.filter(live)
      if (alive.length) view = alive[(alive.findIndex((p) => p.id === view) + 1) % alive.length].id
    },
    (at) => toWorld(ui.canvas, at),
  )
  const send = (type: string, data: object = {}) => {
    if (ws?.readyState === 1) ws.send(JSON.stringify({ type, epoch: current.epoch, ...data }))
  }
  function leave(reason = '') {
    if (!active) return
    active = false
    onStage = false
    if (!local && !reason && token && ticket(code) === token) remember(code, '')
    save('')
    send('leave')
    ws?.close()
    ws = null
    token = code = ''
    input.clear()
    tension(0)
    ui.music()
    // The other modes share this canvas at its original size.
    ui.canvas.width = 1280
    ui.canvas.height = 720
    document.body.classList.remove('battling')
    ui.home(reason)
  }
  const exit = () => leave()
  function command(type: string, data: any = {}) {
    if (!local) {
      send(type, data)
      return
    }
    const s = current
    if (type === 'rules') s.rules = data.rules
    if (type === 'hero') {
      const p = get(s, data.id)!
      p.skin = data.skin
      p.name = profile(+(p.skin >= 3), { name: data.name, skin: p.skin % 3 }).name
    }
    if (type === 'bot') {
      if (data.op === 'add' && s.players.length < 5) recruit(s, Math.max(...s.players.map((p) => p.id)) + 1, data.level)
      if (data.op === 'drop') s.players = s.players.filter((p) => p.id !== data.id || !p.bot)
      if (data.op === 'level') get(s, data.id)!.bot = data.level
    }
    if (type === 'lobby' || type === 'rematch') reset(s)
    if (type === 'start' || type === 'rematch') begin(s)
    display()
  }
  function display() {
    const s = current,
      identity = s.epoch + '-' + s.phase
    if (displayed !== identity) {
      displayed = identity
      input.clear()
      pending = []
      prediction = undefined
      seq = 0
      view = me
      fx = []
      foretold = []
      cues = []
      history.length = 0
      adjustX = adjustY = 0
      if (s.phase !== 'live') tension(-1)
      ui.music()
      firing = ''
      if (s.phase === 'final') sfx('win')
      if (s.phase === 'live') sfx('bell')
    }
    if (s.phase === 'lobby') {
      lobby(ui, s, me, code, command, exit, solo)
      onStage = false
    } else if (s.phase === 'final') {
      results(ui, s, me, command, exit)
      onStage = false
    } else {
      if (!onStage) {
        ui.close()
        ui.show()
        onStage = true
      }
      ui.canvas.parentElement!.style.setProperty(
        '--arena-art',
        // Stages that paint their own world have no picture file. The border takes their stone colour instead.
        themes[s.map].file ? 'url(/' + themes[s.map].file + '.png)' : `linear-gradient(${themes[s.map].deep}, ${themes[s.map].deep})`,
      )
      el('title').textContent = stages[s.map].name
      el('chapter').textContent = s.leaders.length
        ? 'ARENA  /  TIEBREAK'
        : 'ARENA  /  ROUND ' + s.round + ' OF ' + s.rules.rounds
    }
  }
  // Louder and lower with the size of the blow.
  function strike(damage: number) {
    const heavy = Math.min(1, damage / 40)
    sfx('hit', 1.25 - heavy * 0.45, 0.7 + heavy * 0.5)
    if (damage < 25) return
    sfx('heavy', 1, 0.8)
    sfx('thump')
    duck()
  }
  function sound(e: Event) {
    const v = e.value
    switch (e.type) {
      case 'fire':
        if (!weapons[v].speed) sfx('whoosh', v === 7 ? 1.3 : 0.9)
        return sfx(weapons[v].sound)
      case 'hit':
        return strike(v)
      case 'kill':
        sfx('kill')
        sfx('thump', 0.8)
        if (current.phase === 'result') {
          duck(1100)
          sfx('fall', 0.8, 0.7)
        }
        return
      case 'precision':
        return e.owner === me ? sfx('weak') : undefined
      case 'power':
        return sfx(gift(v).sound)
      case 'danger':
        return sfx((['snarl', 'dive', 'rumble'] as const)[v])
      case 'falling':
        return sfx('bell')
      case 'impact':
        return sfx('clank', 1, e.owner ? 0.45 : 1)
      case 'warning':
        return sfx('alert', 1, e.owner ? 0.5 : 1)
      case 'item':
      case 'heal':
        return sfx('coin')
      case 'parry':
        sfx('parry')
        return sfx('clank', 1.3, 0.6)
      case 'throw':
        return sfx('whoosh', 0.8, 1.2)
      case 'ability':
        return sfx((['dash', 'thrust', 'cast', 'ward', 'hook', 'gate'] as const)[v])
      case 'slam':
      case 'blast':
        sfx('blast', 0.75)
        sfx('thump')
        return duck(240)
      case 'crate':
        sfx('wood')
        return sfx('heavy', 1.4, 0.4)
      case 'crack':
        return sfx('ice', 1.15 - Math.min(0.4, e.target / 120), 0.75)
      case 'shatter':
        sfx('shatter')
        return sfx('thump', 1.2, 0.5)
      case 'thud':
        return v > 3 ? sfx('wood', 0.62 - Math.min(0.2, v / 60), Math.min(0.8, v / 14)) : undefined
    }
  }
  // Everything online except the local fighter is drawn 50 ms in the past. Its effects wait for its picture.
  function show(e: Event, now: number, delay: number, loud = true) {
    const at = now + delay
    if (loud) {
      if (delay) cues.push({ at, play: () => sound(e) })
      else sound(e)
    }
    const cluster =
      e.type === 'hit' &&
      fx.find((v) => v.type === 'hit' && v.target === e.target && v.owner === e.owner && at - v.at < 5 && at >= v.at)
    if (cluster) {
      cluster.value += e.value
      return
    }
    if (e.type !== 'warning' && e.type !== 'danger' && e.type !== 'falling') fx.push({ ...e, at })
  }
  function feedback(s: Match, now: number) {
    const sounded = new Set<string>(),
      hits = new Map<string, Event>()
    foretold = foretold.filter((f) => f.until > now)
    for (const e of s.events) {
      if (e.id <= serial) continue
      serial = e.id
      if (!local && e.owner === me && own.has(e.type)) {
        const k = foretold.findIndex((f) => f.type === e.type + e.value)
        if (k >= 0) {
          foretold.splice(k, 1)
          continue
        }
      }
      // Pellets that land together count, sound and shake as one blow.
      if (e.type === 'hit') {
        const key = e.owner + '-' + e.target,
          one = hits.get(key)
        if (one) one.value += e.value
        else hits.set(key, { ...e })
        continue
      }
      const key = e.type + e.value
      show(e, now, local || e.target === me ? 0 : 50, !sounded.has(key))
      sounded.add(key)
    }
    for (const e of hits.values()) show(e, now, local || e.target === me ? 0 : 50)
    if (fx.length > 60) fx.splice(0, fx.length - 60)
  }
  function accept(msg: Parameters<typeof unpack>[0]) {
    const now = performance.now(),
      s = unpack(msg)
    if (s.epoch < current.epoch || (s.epoch === current.epoch && s.t < current.t)) return
    const transition = current.epoch !== s.epoch
    previous = transition ? s : current
    current = s
    if (!onStage && s.phase === 'live') serial = s.serial
    if (transition || !playing(s) || !onStage) display()
    history.push({ s, at: now })
    if (history.length > 8) history.shift()
    feedback(s, now)
    const p = get(s, me)
    if (!p?.hp || s.phase !== 'live') {
      prediction = undefined
      pending = []
      return
    }
    pending = pending.filter((f) => f.n > msg.acks[me])
    const next = { ...p, struck: [...p.struck] }
    const shownBodies = world?.bodies ?? []
    world = rehearse(s, next)
    let t = s.t
    for (const cmd of pending) predict(next, cmd, world, t++)
    // Crates that end up somewhere else than expected glide there.
    for (const b of world.bodies) {
      const o = shownBodies.find((v) => v.i === b.i),
        d = drift.get(b.i)
      if (o && Math.hypot(o.x - b.x, o.y - b.y) > 0.01 && Math.hypot(o.x - b.x, o.y - b.y) < 70)
        drift.set(b.i, [(d?.[0] || 0) + o.x - b.x, (d?.[1] || 0) + o.y - b.y, (d?.[2] || 0) + o.a - b.a])
      else if (!o) drift.delete(b.i)
    }
    lastBodies = world.bodies.map((b) => ({ ...b }))
    world.events.length = 0
    // Reconcile gameplay immediately. Ease small visual corrections over a few frames.
    if (prediction && Math.hypot(prediction.x - next.x, prediction.y - next.y) < 40) {
      adjustX += prediction.x - next.x
      adjustY += prediction.y - next.y
    } else {
      lastX = next.x
      lastY = next.y
      adjustX = adjustY = 0
    }
    prediction = next
  }
  function connect(type: string) {
    const socket = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/arena')
    ws = socket
    socket.onopen = () => {
      if (socket === ws) send(type, { id: code, token, v: 4 })
    }
    socket.onmessage = (e) => {
      if (socket !== ws) return
      const msg = JSON.parse(e.data)
      if (msg.type === 'expired') {
        ws = null
        socket.close()
        remember(code, '')
        save('')
        token = ''
        ui.modal(
          'arena-connect',
          '<h2>Seat expired</h2><p>Rejoin this room as a new fighter. A match in progress lets you watch until the next round.</p><button class="action gold" id="ar-fresh">Join ' +
            code +
            '</button><button id="ar-back">Back</button>',
        )
        el('ar-fresh').onclick = () => connect('join')
        el('ar-back').onclick = exit
        return
      }
      if (msg.type === 'error') return leave(msg.reason)
      if (msg.type === 'seat') {
        me = msg.player
        token = msg.token
        code = msg.id
        retry = 0
        remember(code, token)
        save(JSON.stringify({ code, token }))
        window.history.replaceState(null, '', location.pathname + '#arena-' + code)
        displayed = ''
        onStage = false
        pending = []
        seq = 0
      } else if (msg.type === 'frame') accept(msg)
      else if (msg.type === 'pong') latency = Math.round(performance.now() - msg.at)
    }
    socket.onclose = (e) => {
      if (ws !== socket) return
      ws = null
      if (!token || e.code === 4001 || ++retry > 31)
        return leave(e.code === 4001 ? 'This seat moved to another tab.' : 'Connection lost. Rejoin with your code.')
      input.clear()
      ui.modal(
        'arena-connect',
        '<h2>Reconnecting…</h2><p>Room ' +
          code +
          ' · Your seat is held for 40 seconds after the server detects a disconnect.</p><button id="ar-retry" class="action gold">Reconnect now</button><button id="ar-stop">Back</button>',
      )
      el('ar-retry').onclick = () => {
        if (!ws) connect('resume')
      }
      el('ar-stop').onclick = () => leave('Connection closed. You can rejoin from Arena.')
      const saved = token
      setTimeout(
        () => {
          if (active && !local && !ws && token === saved) connect('resume')
        },
        Math.min(1500, 250 * retry),
      )
    }
  }
  function start(kind: string, id = '', ticket = '') {
    active = true
    solo = kind === 'solo'
    local = kind === 'local' || solo
    drift.clear()
    lastBodies = []
    current = match(crypto.getRandomValues(new Uint32Array(1))[0])
    previous = current
    acc = serial = latency = retry = 0
    displayed = ''
    onStage = false
    me = 1
    code = id
    token = ticket
    if (local) {
      current.players = [fighter(1, 0, 'Cinder', 0)]
      if (solo) recruit(current, 2, 2)
      else current.players.push(fighter(2, 1, 'Ripple', 3))
      display()
    } else {
      ui.modal(
        'arena-connect',
        '<small>ARENA</small><h2>Connecting…</h2><button id="ar-cancel" class="action">Cancel</button>',
      )
      el('ar-cancel').onclick = exit
      connect(kind)
    }
  }
  function open(kind: string, id = '') {
    if (active) return
    if (kind === 'join') {
      ui.modal(
        'arena-join',
        `<small>ARENA &nbsp; / &nbsp; ONLINE</small><h2>Join your friends</h2><form id="ar-form"><input class="field" id="ar-code" aria-label="Room code" placeholder="Room code" required maxlength="10"><button class="action gold" id="ar-enter">Join arena</button></form><p>Eight characters for Last Player Standing. Classic codes have ten.</p><button id="ar-cancel">Back</button>`,
      )
      const field = el('ar-code') as HTMLInputElement
      try {
        field.value = id || localStorage.getItem(storage + '-last') || ''
      } catch {
        field.value = id
      }
      field.oninput = () => {
        el('ar-enter').textContent = ticket(field.value.trim().toUpperCase()) ? 'Reconnect' : 'Join arena'
      }
      field.dispatchEvent(new Event('input'))
      field.focus()
      el('ar-form').onsubmit = (e) => {
        e.preventDefault()
        const code = field.value.trim().toUpperCase()
        if (code.length === 10) return ui.classic(code)
        if (!/^[A-F0-9]{8}$/.test(code)) return ui.toast('Check your room code.')
        const t = ticket(code)
        start(t ? 'resume' : 'join', code, t)
      }
      el('ar-cancel').onclick = () => ui.home()
      return
    }
    ui.modal(
      'arena-choose',
      `<small>ARENA &nbsp; / &nbsp; ${kind === 'local' ? 'SAME SCREEN' : 'ONLINE'}</small><h2>Choose a format</h2><button class="action gold" id="ar-create">Last player standing</button><p>${kind === 'local' ? 'Two players · One mouse plus a keyboard or pad' : '2–5 players · Private room'}<br>Eight weapons, ten maps, bots and optional monsters.</p>${kind === 'local' ? '<button class="action gold" id="ar-solo">Play alone with bots</button><p>One to four computer fighters · Four skill levels and a training dummy</p>' : ''}<button class="action" id="ar-classic">Classic arena · 2 players</button><p>Laser Duel · Crown Control · Shard Rush</p><button id="ar-cancel">Back</button>`,
    )
    el('ar-create').onclick = () => start(kind)
    if (kind === 'local') el('ar-solo').onclick = () => start('solo')
    el('ar-classic').onclick = () => ui.classic(kind)
    el('ar-cancel').onclick = () => ui.home()
  }
  function resume() {
    try {
      const v = JSON.parse(sessionStorage.getItem(storage) || 'null')
      if (v?.token && location.hash === '#arena-' + v.code) {
        start('resume', v.code, v.token)
        return true
      }
    } catch {}
    return false
  }
  function help() {
    input.clear()
    ui.modal(
      'help',
      '<small>ARENA</small><h2>Controls</h2>' +
        guide(local && !solo) +
        '<p>Tab, click or RB to follow a survivor. Online matches continue during menus.</p><button id="ok" class="action gold">Got it</button>',
    )
    el('ok').onclick = ui.close
  }
  function quit() {
    input.clear()
    ui.modal(
      'quit',
      '<h2>Leave Arena?</h2><p>Your seat will be released.</p><button id="stay" class="action gold">Keep playing</button><button id="exit" class="action">Leave game</button>',
    )
    el('exit').onclick = exit
    el('stay').onclick = ui.close
  }
  function sample(now: number) {
    const s = current
    if (local) {
      const moves = new Map<number, Intent>()
      if (s.phase === 'live') for (const p of s.players) if (p.hp && !p.bot) moves.set(p.id, input.read(s, p, !solo))
      control(s, moves)
      const before = s.epoch
      previous = {
        ...s,
        players: s.players.map((p) => ({ ...p })),
        bullets: s.bullets.map((b) => ({ ...b })),
        monsters: s.monsters.map((m) => ({ ...m })),
        bodies: s.bodies.map((b) => ({ ...b })),
      }
      step(s, moves)
      if (s.epoch !== before) {
        previous = s
        display()
      }
      feedback(s, now)
    } else if (s.phase === 'live' && prediction && world && ws?.readyState === 1) {
      const cmd = { ...input.read(s, prediction, false), n: ++seq }
      const t = s.t + pending.length
      pending.push(cmd)
      if (pending.length > 48) pending.shift()
      lastX = prediction.x
      lastY = prediction.y
      lastBodies = world.bodies.map((b) => ({ ...b }))
      predict(prediction, cmd, world, t)
      for (const e of world.events) {
        if (!own.has(e.type)) continue
        foretold.push({ type: e.type + e.value, until: now + 700 })
        show(e, now, 0)
      }
      world.events.length = 0
      send('input', { frames: [[cmd.n, cmd.bits, cmd.angle]] })
    }
    input.consume()
  }
  function frame(now: number, delta: number) {
    if (!active || !playing(current)) return
    if ((el('panel') as HTMLDialogElement).open) input.clear()
    if (!local && now - pingAt > 1500) {
      send('ping', { at: now })
      pingAt = now
    }
    // Match the screen's own pixels. If the computer cannot keep up, settle on fewer for the rest of the visit.
    if (now - sized > 700) {
      sized = now
      if (slow > 18 && ceiling > 1) ceiling = Math.max(1, ceiling - 0.375)
      const box = ui.canvas.getBoundingClientRect(),
        wide = Math.min(box.width, (box.height * 16) / 9) * (devicePixelRatio || 1),
        k = Math.min(ceiling, Math.max(1, Math.round((wide / 1280) * 8) / 8))
      if (ui.canvas.width !== 1280 * k) {
        ui.canvas.width = 1280 * k
        ui.canvas.height = 720 * k
      }
    }
    slow = delta > 24 ? Math.min(40, slow + 3) : Math.max(0, slow - 1)
    // With nobody left to wait for, the bots finish their round quickly.
    const idle = solo && current.phase === 'live' && !get(current, me)?.hp
    acc = Math.min(100, acc + delta * (idle ? 2.5 : 1))
    while (acc >= dt && playing(current)) {
      sample(now)
      acc -= dt
    }
    const s = current
    if (!playing(s)) return
    let from = previous,
      to = s,
      fraction = acc / dt
    if (!local) {
      const time = now - 50
      const right = history.findIndex((f) => f.at >= time)
      if (right > 0) {
        const a = history[right - 1],
          b = history[right]
        from = a.s
        to = b.s
        fraction = (time - a.at) / Math.max(1, b.at - a.at)
      } else if (right === 0) from = to = history[0].s
      else from = to = s
    }
    function blend<T extends { x: number; y: number; id: number }>(a: T, prior: T[]) {
      const b = prior.find((v) => v.id === a.id)
      if (!b || b === a || Math.abs(a.x - b.x) > 100 || Math.abs(a.y - b.y) > 100) return a
      const mid = { ...a, x: b.x + (a.x - b.x) * fraction, y: b.y + (a.y - b.y) * fraction }
      // Aim turns the short way round.
      if ('angle' in a && 'angle' in b && 'angle' in mid) {
        const from = b.angle as number,
          turn = (a.angle as number) - from
        mid.angle = from + Math.atan2(Math.sin(turn), Math.cos(turn)) * fraction
      }
      return mid
    }
    function glide(a: Body[], prior: Body[], f: number) {
      return a.map((b, k) => {
        const o = prior[k]?.i === b.i ? prior[k] : prior.find((v) => v.i === b.i),
          d = drift.get(b.i) ?? [0, 0, 0]
        if (!o || Math.abs(o.x - b.x) > 60 || Math.abs(o.y - b.y) > 60) return b
        return { ...b, x: o.x + (b.x - o.x) * f + d[0], y: o.y + (b.y - o.y) * f + d[1], a: o.a + (b.a - o.a) * f + d[2] }
      })
    }
    const ease = Math.exp(-delta / 32)
    for (const [i, d] of drift) {
      for (let k = 0; k < 3; k++) d[k] *= ease
      if (Math.abs(d[0]) + Math.abs(d[1]) + Math.abs(d[2]) * 20 < 0.05) drift.delete(i)
    }
    adjustX *= ease
    adjustY *= ease
    const shown = {
      ...s,
      players: s.players.map((p) => {
        if (p.id === me && prediction) {
          const t = acc / dt
          return {
            ...prediction,
            x: prediction.x + (lastX - prediction.x) * (1 - t) + adjustX,
            y: prediction.y + (lastY - prediction.y) * (1 - t) + adjustY,
          }
        }
        const remote = get(to, p.id)
        return remote?.hp && p.hp ? blend(remote, from.players) : p
      }),
      // The ground has to match the local fighter exactly, so it comes from the same prediction.
      bodies: world && prediction && !local ? glide(world.bodies, lastBodies, acc / dt) : glide(to.bodies, from.bodies, fraction),
      monsters: to.monsters.map((m) => blend(m, from.monsters)),
      bullets: to.bullets.map((b) => blend(b, from.bullets)),
      zones: [
        ...to.zones.map((z) => blend(z, from.zones)),
        ...(world && prediction
          ? world.zones.filter((z) => z.kind === ICE && !to.zones.some((v) => v.kind === ICE && v.owner === z.owner))
          : []),
      ],
    }
    if (!get(s, view)?.hp) view = s.players.find(live)?.id || me
    const shared = local && !solo,
      watching = !get(s, me)?.hp && !shared
    const next = watching
      ? 'Watching P' + ((get(s, view)?.slot ?? 0) + 1) + '  ·  Tab to switch'
      : shared
        ? 'P1 Mouse + keys · Right click ability   /   P2 Arrows + ↓ · I ability, or controller'
        : 'Mouse   Aim & fire    ·    ' +
          key(0, 'jump') +
          '   Jump ×2    ·    ' +
          key(0, 'roll') +
          '   Dash' +
          (s.rules.abilities ? '    ·    Right click   Ability' : '') +
          '    ·    ' +
          key(0, 'attack') +
          '   Collect    ·    R   Reload'
    const padMode = input.controllerActive()
    const away = s.players.find((p) => !p.online)
    const message = away
      ? 'P' + (away.slot + 1) + ' reconnecting · ' + away.away + 's left'
      : watching
        ? next + (solo ? ' · Fast forward' : ' · Play next eligible round')
        : padMode && !shared
          ? 'Right stick  Aim   ·   RT  Fire   ·   X  Collect   ·   Y  Reload   ·   RB  Ability   ·   LT  Throw'
          : next
    putText(el('keys'), message)
    const left = Math.ceil(Math.abs(s.rules.seconds - s.t / 60))
    const label =
      (s.t > s.rules.seconds * 60 ? 'OT  ' : '') +
      Math.floor(left / 60) +
      ':' +
      String(left % 60).padStart(2, '0') +
      (local ? '' : '   ·   ' + latency + ' ms')
    putText(el('stat'), label)
    fx = fx.filter((e) => now - e.at < 500)
    for (const cue of cues) if (cue.at <= now) cue.play()
    cues = cues.filter((cue) => cue.at > now)
    if (s.phase === 'live') {
      const heat = overtime(s) >= 0 ? 2 : s.players.length > 2 && s.players.filter(live).length === 2 ? 1 : 0
      tension(heat)
      // The cannon follows the clock and sends no events, so its sounds do too.
      if (s.map === LASER) {
        const v = shotOf(s),
          now = v.phase + (v.phase === 'fire' ? v.live : '')
        if (now !== firing) {
          firing = now
          if (v.phase === 'charge') sfx('charge')
          if (v.phase === 'warn') sfx('lock')
          if (v.live) sfx('beam')
          if (v.phase === 'cool') sfx('steam')
        }
      }
      if (heat && now > beat) {
        beat = now + (heat > 1 ? 620 : 960)
        sfx('beat')
      }
    }
    paint(
      ui.canvas,
      shown,
      now,
      view,
      watching ? null : input.cursor(),
      fx,
      ui.prefs.motion && (slow < 25 || ceiling > 1),
      ui.prefs.contrast,
      ui.prefs.labels,
      !shared && padMode ? 'X' : key(0, 'attack'),
      shared ? (padMode ? 'X' : key(1, 'act')) : '',
      ui.prefs.shake,
      ui.prefs.reduced,
      shared ? [padMode ? 'C' : 'RMB', padMode ? 'RB' : 'I'] : [padMode ? 'RB' : 'RMB'],
    )
  }
  // The lobby keeps the common track. A stage with its own piece takes over when its round is announced.
  const tune = (): Song => (active && current.phase !== 'lobby' ? (([, , , , , , 'bastion', 'abyss', 'glacier', 'executioner'] as const)[current.map] ?? 'race') : 'race')
  return { tune, open, frame, resume, quit, help, exit, active: () => active, clear: input.clear }
}
