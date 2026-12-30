import { gift } from './balance.ts'
import { sfx } from '../audio.ts'
import { profile } from '../maps.ts'
import { fighter, match, field, FIRE, type Match, type Intent, type Player } from './model.ts'
import { begin, step, reset } from './sim.ts'
import { move } from './move.ts'
import { stages } from './maps.ts'
import { weapons } from './weapons.ts'
import { unpack } from './wire.ts'
import { paint, type Fx } from './draw.ts'
import { controls } from './controls.ts'
import { lobby, results, guide, el, key, type UI } from './lobby.ts'

type Command = Intent & { n: number }
const playing = (s: Match) => s.phase !== 'lobby' && s.phase !== 'final'
const live = (p: Player) => p.hp > 0
const get = (s: Match, id: number) => s.players.find((p) => p.id === id)
// Advance a confirmed wind-up once per predicted input, including replay after reconciliation.
function predict(p: Player, cmd: Intent, s: Match, t: number) {
  move(p, cmd, field(s, t + 1), field(s, t))
  if (p.active) p.active--
  else if (p.wind && !--p.wind) p.active = weapons[p.gun].active
}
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
    me = 1,
    code = '',
    token = '',
    retry = 0,
    ws: WebSocket | null = null
  let current = match(),
    previous = current,
    seq = 0,
    pending: Command[] = [],
    prediction: Player | undefined
  let fx: Fx[] = [],
    serial = 0,
    acc = 0,
    view = 0,
    latency = 0,
    pingAt = 0,
    slow = 0
  let ghosts: { x: number; y: number; angle: number; until: number }[] = [],
    shotAt = 0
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
      if (local || get(current, me)?.hp) return
      const alive = current.players.filter(live)
      if (alive.length) view = alive[(alive.findIndex((p) => p.id === view) + 1) % alive.length].id
    },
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
      ghosts = []
      shotAt = 0
      history.length = 0
      adjustX = adjustY = 0
      if (s.phase === 'final') sfx('win')
      if (s.phase === 'live') sfx('bell')
    }
    if (s.phase === 'lobby') {
      lobby(ui, s, me, code, command, exit)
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
        'url(/' + ['temple', 'realms', 'realms', 'eclipse', 'eclipse', 'temple'][s.map] + '.png)',
      )
      el('title').textContent = stages[s.map].name
      el('chapter').textContent = s.leaders.length
        ? 'ARENA  /  TIEBREAK'
        : 'ARENA  /  ROUND ' + s.round + ' OF ' + s.rules.rounds
    }
  }
  function feedback(s: Match, now: number) {
    const sounded = new Set<string>()
    for (const e of s.events) {
      if (e.id <= serial) continue
      serial = e.id
      const sound =
        e.type === 'precision'
          ? e.owner === me
            ? 'coin'
            : null
          : e.type === 'power'
            ? gift(e.value).sound
            : e.type === 'danger'
              ? (['snarl', 'dive', 'rumble'] as const)[e.value]
              : e.type === 'falling'
                ? 'bell'
                : e.type === 'trail'
                  ? null
                  : e.type === 'fire'
                    ? weapons[e.value].sound
                    : e.type === 'impact'
                      ? 'clank'
                      : e.type === 'warning'
                        ? 'alert'
                        : e.type === 'item' || e.type === 'heal'
                          ? 'coin'
                          : e.type
      if (sound && !sounded.has(sound)) {
        sfx(sound)
        sounded.add(sound)
      }
      if (e.type === 'fire' && e.owner === me) ghosts.shift()
      const cluster =
        e.type === 'hit' &&
        fx.find(
          (v) => v.type === 'hit' && v.owner === e.owner && now - v.at < 100 && Math.hypot(v.x - e.x, v.y - e.y) < 27,
        )
      if (cluster) cluster.value += e.value
      else if (e.type !== 'warning' && e.type !== 'danger' && e.type !== 'falling') fx.push({ ...e, at: now })
    }
    if (fx.length > 40) fx.splice(0, fx.length - 40)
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
    const next = { ...p }
    let t = s.t
    for (const cmd of pending) {
      predict(next, cmd, s, t++)
    }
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
      if (socket === ws) send(type, { id: code, token, v: 2 })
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
    local = kind === 'local'
    current = match(crypto.getRandomValues(new Uint32Array(1))[0])
    previous = current
    acc = serial = latency = retry = 0
    displayed = ''
    onStage = false
    me = 1
    code = id
    token = ticket
    if (local) {
      current.players = [fighter(1, 0, 'Cinder', 0), fighter(2, 1, 'Ripple', 3)]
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
      `<small>ARENA &nbsp; / &nbsp; ${kind === 'local' ? 'SAME SCREEN' : 'ONLINE'}</small><h2>Choose a format</h2><button class="action gold" id="ar-create">Last player standing</button><p>${kind === 'local' ? 'Two players · One mouse plus a keyboard or pad' : '2–5 players · Private room'}<br>Eight weapons, six maps and optional monsters.</p><button class="action" id="ar-classic">Classic arena · 2 players</button><p>Laser Duel · Crown Control · Shard Rush</p><button id="ar-cancel">Back</button>`,
    )
    el('ar-create').onclick = () => start(kind)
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
        guide(local) +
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
      if (s.phase === 'live') for (const p of s.players) if (p.hp) moves.set(p.id, input.read(s, p, true))
      const before = s.epoch
      previous = {
        ...s,
        players: s.players.map((p) => ({ ...p })),
        bullets: s.bullets.map((b) => ({ ...b })),
        monsters: s.monsters.map((m) => ({ ...m })),
      }
      step(s, moves)
      if (s.epoch !== before) {
        previous = s
        display()
      }
      feedback(s, now)
    } else if (s.phase === 'live' && prediction && ws?.readyState === 1) {
      const cmd = { ...input.read(s, prediction, false), n: ++seq }
      const t = s.t + pending.length
      pending.push(cmd)
      if (pending.length > 48) pending.shift()
      lastX = prediction.x
      lastY = prediction.y
      predict(prediction, cmd, s, t)
      const w = weapons[prediction.gun]
      if (
        cmd.bits & FIRE &&
        w.speed &&
        !w.wind &&
        prediction.ammo &&
        !prediction.reload &&
        prediction.cd <= pending.length &&
        now >= shotAt
      ) {
        ghosts.push({ x: prediction.x, y: prediction.y - 22, angle: cmd.angle, until: now + 120 })
        shotAt = now + w.interval * dt
      }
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
    slow = delta > 24 ? Math.min(40, slow + 3) : Math.max(0, slow - 1)
    acc = Math.min(100, acc + delta)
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
      return { ...a, x: b.x + (a.x - b.x) * fraction, y: b.y + (a.y - b.y) * fraction }
    }
    const ease = Math.exp(-delta / 32)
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
      monsters: to.monsters.map((m) => blend(m, from.monsters)),
      bullets: to.bullets.map((b) => blend(b, from.bullets)),
    }
    if (!get(s, view)?.hp) view = s.players.find(live)?.id || me
    const watching = !get(s, me)?.hp && !local
    const next = watching
      ? 'Watching P' + ((get(s, view)?.slot ?? 0) + 1) + '  ·  Tab to switch'
      : local
        ? 'P1 Mouse + keys   /   P2 Arrows + ↓ or controller'
        : 'Mouse   Aim & fire    ·    ' +
          key(0, 'jump') +
          '   Jump ×2    ·    ' +
          key(0, 'roll') +
          '   Dash    ·    ' +
          key(0, 'attack') +
          '   Collect    ·    R   Reload'
    const padMode = input.controllerActive()
    const away = s.players.find((p) => !p.online)
    const message = away
      ? 'P' + (away.slot + 1) + ' reconnecting · ' + away.away + 's left'
      : watching
        ? next + ' · Play next eligible round'
        : padMode && !local
          ? 'Right stick  Aim   ·   RT  Fire   ·   X  Collect   ·   Y  Reload   ·   LT  Discard'
          : next
    if (el('keys').textContent !== message) el('keys').textContent = message
    const left = Math.ceil(Math.abs(s.rules.seconds - s.t / 60))
    const label =
      (s.t > s.rules.seconds * 60 ? 'OT  ' : '') +
      Math.floor(left / 60) +
      ':' +
      String(left % 60).padStart(2, '0') +
      (local ? '' : '   ·   ' + latency + ' ms')
    if (el('stat').textContent !== label) el('stat').textContent = label
    fx = fx.filter((e) => now - e.at < 500)
    paint(
      ui.canvas,
      shown,
      now,
      view,
      watching ? null : input.cursor(),
      fx,
      ui.prefs.motion && slow < 25,
      ui.prefs.contrast,
      ui.prefs.labels,
      !local && padMode ? 'X' : key(0, 'attack'),
      local ? (padMode ? 'X' : key(1, 'act')) : '',
      ui.prefs.shake,
      ui.prefs.reduced,
    )
    ghosts = ghosts.filter((g) => now < g.until)
    for (const g of ghosts) {
      const c = ui.canvas.getContext('2d')!
      c.save()
      c.translate(g.x, g.y)
      c.rotate(g.angle)
      c.fillStyle = '#fff4a8'
      c.fillRect(25, -3, 13, 6)
      c.restore()
    }
  }
  return { open, frame, resume, quit, help, exit, active: () => active, clear: input.clear }
}
