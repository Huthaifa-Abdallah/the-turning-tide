import { putText } from '../i18n/dom.ts'
import { gift } from './balance.ts'
import { duck, ready, sfx, tension, type Song } from '../audio.ts'
import { shotOf, LASER } from './laser.ts'
import { view as look } from './palette.ts'
import { profile } from '../maps.ts'
import { placeOf, sideOf } from '../cast.ts'
import { fighter, limit, match, overtime, type Event, type Match, type Intent, type Player } from './model.ts'
import { begin, step, reset } from './sim.ts'
import { predict, rehearse } from './predict.ts'
import { FROST, HOLE } from './balance.ts'
import { disguise } from './interact.ts'
import { assist, bench, practiceRules, tally, rate } from './practice.ts'
import { AUTO, measure, resetAuto } from './quality.ts'
import { stages } from './maps.ts'
import { arsenal, BALL, weapons } from './weapons.ts'
import { unpack } from './wire.ts'
import { paint, toWorld, type Fx } from './draw.ts'
import { controls } from './controls.ts'
import { control, recruit } from './bot.ts'
import type { Body } from './rigid.ts'
import { scores } from '../tracks.ts'
import { lobby, results, guide, range, el, key, type UI } from './lobby.ts'
import { overlay, undress } from './thumbs.ts'
import { toScreen } from './show.ts'
import { using } from '../input.ts'
import { peek } from '../ui/touch.ts'
import { back as leaving, choice, frame as layout, joining, notice } from '../ui/window.ts'
import { look as portrait } from '../ui/looks.ts'

type Command = Intent & { n: number }
const playing = (s: Match) => s.phase !== 'lobby' && s.phase !== 'final'
const live = (p: Player) => p.hp > 0
const get = (s: Match, id: number) => s.players.find((p) => p.id === id)
// What the local fighter does can be shown before the server confirms it. The confirmation is then skipped once.
const own = new Set<Event['type']>(['fire', 'warning', 'throw', 'ability', 'slam', 'beam'])
// A predicted beam can end a pixel away from the real one, so it is known by its leg instead of its length.
const name = (e: Event) => e.type + (e.type === 'beam' ? '/' + e.target : e.value)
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

// How tense a round is: -1 before it, 0 normal, up to 1 for the last two, 2 in overtime. Every elimination in between adds
// a little, so a round of five builds up in steps.
export function warmth(s: Match) {
  if (s.phase !== 'live') return -1
  if (overtime(s) >= 0) return 2
  const all = s.leaders.length || s.players.length,
    left = s.players.filter((p) => p.hp).length
  if (left <= 2) return all > 2 ? 1 : 0.4
  return Math.min(0.8, ((all - left) / Math.max(1, all - 2)) * 0.9)
}
export function setupArena(ui: UI) {
  let active = false,
    local = false,
    solo = false, // Local play with one person. The rest are bots.
    training = false, // The practice range. Always local.
    bank = bench(),
    waits = new Map<number, number>(),
    sums = tally(),
    back = 0, // The own ability's cooldown a moment ago.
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
    slow = 0,
    stable = 0
  let reconcileAck: number | undefined
  const outgoing: number[][] = []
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
    document.body.classList.remove('battling', 'ranging')
    undress()
    ui.home(reason)
  }
  const exit = () => leave()
  ui.leave = exit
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
      p.kit = data.kit
      p.name = profile(sideOf(p.skin), { name: data.name, skin: placeOf(p.skin) }).name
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
      reconcileAck = undefined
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
      if (s.phase === 'live') {
        sfx('bell')
        // What can come after this round: another stage, the deciding round, or the results.
        if (s.round >= s.rules.rounds) ready(s.leaders.length ? 'triumph' : 'showdown')
        else if (s.rules.map < 0) ready(scores[(s.map + 1) % stages.length])
      }
      if (s.phase === 'result' && s.round >= s.rules.rounds) ready('triumph')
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
        undress()
        document.body.classList.toggle('ranging', training)
        onStage = true
      }
      el('title').textContent = stages[s.map].name
      el('chapter').textContent = training
        ? 'ARENA  /  PRACTICE'
        : s.leaders.length
        ? 'ARENA  /  TITLE ROUND'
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
        return v > 10 ? sfx(v > 11 ? 'lock' : 'rumble', 1, 0.7) : sfx((['snarl', 'dive', 'rumble'] as const)[v])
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
        return sfx((['ward', 'orb', 'vanish', 'gate', 'freeze', 'surge', 'prismup', 'dash', 'thrust', 'ward', 'hook'] as const)[v])
      case 'slam':
      case 'blast':
        sfx('blast', 0.75)
        sfx('thump')
        return duck(240)
      case 'boom':
        sfx('boom', 1.25 - v / 420)
        return duck(260)
      case 'bounce':
        return e.target === BALL ? sfx('bounce') : sfx('clink', 1.1 - Math.min(0.3, v / 40), Math.min(1, 0.3 + v / 14))
      case 'beam':
        return e.target ? sfx('ping', 1 + e.target * 0.12, 0.8) : undefined
      case 'poof':
        return sfx('poof', v === 1 ? 1.25 : 1)
      case 'collapse':
        sfx('collapse')
        return sfx('thump', 0.8)
      case 'box':
        return v ? sfx('unbox', v < 0 ? 1.2 : 1) : undefined
      case 'bite':
        return sfx(v === 2 ? 'bite' : 'hiss', 1, v === 2 ? 1 : 0.6)
      case 'absorb':
        return sfx('deflect')
      case 'supply':
        return sfx(v === -5 ? 'mystery' : 'supply')
      case 'landed':
        return sfx('landed', v === -5 ? 0.8 : 1)
      case 'melt':
        return sfx(e.target ? 'shatter' : 'ice', 1.1, 0.7)
      case 'geyser':
        sfx('erupt')
        return duck(200)
      case 'lane':
        return sfx('zap')
      case 'chill':
        return e.target === me ? sfx('ice', 0.8, 0.6) : undefined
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
        const k = foretold.findIndex((f) => f.type === name(e))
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
    // Keep every event and interpolation sample. If packets arrive in a burst,
    // replay unacknowledged movement only against the newest snapshot this frame.
    reconcileAck = msg.acks[me] ?? 0
  }
  function reconcile(s: Match, ack: number) {
    const p = get(s, me)
    if (!p?.hp || s.phase !== 'live') {
      prediction = undefined
      pending = []
      return
    }
    pending = pending.filter((f) => f.n > ack)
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
      if (socket === ws) send(type, { id: code, token, v: 5 })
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
          notice('join', 'Seat expired', '<p>Rejoin this room as a new fighter. A match in progress lets you watch until the next round.</p>', '<button id="ar-back" class="action">Back</button><button class="action gold" id="ar-fresh">Join ' + code + '</button>'),
          'win small',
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
        notice('online', 'Reconnecting…', '<p>Room ' + code + ' · Your seat is held for 40 seconds after the server detects a disconnect.</p>', '<button id="ar-stop" class="action">Back</button><button id="ar-retry" class="action gold">Reconnect now</button>'),
        'win small',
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
    training = kind === 'practice'
    solo ||= training
    local = kind === 'local' || solo
    bank = bench()
    waits.clear()
    sums = tally()
    back = 0
    resetAuto()
    slow = stable = sized = 0
    ceiling = 1.75
    reconcileAck = undefined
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
      if (training) {
        current.rules = { ...current.rules, ...practiceRules, map: 0 }
        recruit(current, 2, 5)
        begin(current)
        current.frames = 1
      } else if (solo) recruit(current, 2, 2)
      else current.players.push(fighter(2, 1, 'Ripple', 3))
      display()
    } else {
      ui.modal(
        'arena-connect',
        notice('online', 'Connecting…', '<p>Opening your private room.</p>', '<button id="ar-cancel" class="action">Cancel</button>'),
        'win small',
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
        joining({
          title: 'Join your friends',
          art: 'arena',
          back: 'ar-cancel',
          form: 'ar-form',
          field: '<input class="field" id="ar-code" aria-label="Room code" placeholder="Room code" required maxlength="10" autocomplete="off">',
          go: '<button class="action gold" id="ar-enter">Join arena</button>',
          note: 'Eight characters for Last Player Standing. Classic codes have ten.',
          who: [0, 3],
        }),
        'win',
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
    const here = kind === 'local'
    ui.modal(
      'arena-choose',
      layout({
        title: 'Choose a format',
        art: 'arena',
        sub: here ? 'Same screen' : 'Online',
        back: leaving('ar-cancel'),
        body: `<div class="f-page"><button class="f-main" id="ar-create"><i>${portrait(1)}${portrait(0, 'mid')}${portrait(3, 'mid')}${portrait(5)}</i><span><b>Last player standing</b><small>${here ? (using[0] === 'touch' ? 'Two players · Each one has a side of the screen' : 'Two players · One mouse plus a keyboard or pad') : '2–5 players · Private room'}</small></span></button>
 <div class="f-more">${here ? choice('ar-solo', 'Play alone with bots', 'One to four computer fighters · Four skill levels and a training dummy', 'bots') + choice('ar-range', 'Practice range', 'Any weapon, any ability, any map · No rounds and no cooldowns', 'range') : ''}${choice('ar-classic', 'Classic arena · 2 players', 'Laser Duel · Crown Control · Shard Rush', 'classic')}</div>
 <ul class="f-facts"><li><b>${arsenal - 1}</b> weapons</li><li><b>${stages.length}</b> battlegrounds</li><li><b>11</b> abilities</li><li><b>8</b> champions</li><li><b>32</b> outfits</li></ul></div>`,
      }),
      'win',
    )
    el('ar-create').onclick = () => start(kind)
    if (kind === 'local') {
      el('ar-solo').onclick = () => start('solo')
      el('ar-range').onclick = () => start('practice')
    }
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
      layout({
        title: 'Field guide',
        art: 'guide',
        sub: (using[0] === 'touch' ? 'Tap the picture to follow another survivor.' : 'Tab, click or RB to follow a survivor.') + ' Online matches continue during menus.',
        body: guide(local && !solo),
        foot: '<button id="ok" class="action gold">Got it</button>',
      }),
      'win',
    )
    el('ok').onclick = ui.close
  }
  // What the practice range offers. Changing the map or a fighter starts the range again, the rest applies at once.
  function setup() {
    if (!active || !training) return
    input.clear()
    range(ui, current, me, bank, (again: boolean) => {
      if (!again) return
      const t = bank
      reset(current)
      begin(current)
      current.frames = 1
      waits.clear()
      sums = tally()
      bank = t
      serial = current.serial
    })
  }
  function quit() {
    input.clear()
    ui.modal(
      'quit',
      notice('leave', 'Leave Arena?', '<p>Your seat will be released.</p>', '<button id="exit" class="action">Leave game</button><button id="stay" class="action gold">Keep playing</button>'),
      'win small',
    )
    el('exit').onclick = exit
    el('stay').onclick = ui.close
  }
  function sample(now: number) {
    const s = current
    if (training && (el('panel') as HTMLDialogElement).open) return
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
      if (training && s.phase !== 'countdown') assist(s, me, bank, waits, sums, before)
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
        foretold.push({ type: name(e), until: now + 700 })
        show(e, now, 0)
      }
      world.events.length = 0
      outgoing.push([cmd.n, cmd.bits, cmd.angle, cmd.far])
    }
    input.consume()
  }
  function frame(now: number, delta: number) {
    if (!active || !playing(current)) return
    const began = performance.now()
    if (!local && reconcileAck !== undefined) {
      reconcile(current, reconcileAck)
      reconcileAck = undefined
    }
    if ((el('panel') as HTMLDialogElement).open) input.clear()
    if (!local && now - pingAt > 1500) {
      send('ping', { at: now })
      pingAt = now
    }
    // Sustained pressure can come from rasterization even when JS is cheap.
    // Keep logical coordinates and simulation ticks independent of pixel density.
    if (delta > 0 && delta < 250) {
      slow = Math.max(0, Math.min(900, slow + (delta > 21 ? delta : -delta * 0.7)))
      stable = delta < 18 ? stable + delta : Math.max(0, stable - delta * 8)
    }
    if (now - sized > 700) {
      sized = now
      const floor = look.quality === AUTO || look.quality === 0 ? 0.75 : 1
      if (slow > 320) {
        const actual = Math.min(ceiling, ui.canvas.width / 1280)
        ceiling = Math.max(floor, actual - (actual > 1 ? 0.375 : 0.125))
        stable = slow = 0
      } else if (stable > 8000 && ceiling < 1.75) {
        ceiling += 0.125
        stable = 0
      }
      ceiling = Math.max(floor, ceiling)
      const box = ui.canvas.getBoundingClientRect(),
        wide = Math.min(box.width, (box.height * 16) / 9) * (devicePixelRatio || 1),
        k = Math.min(ceiling, Math.max(1, Math.round((wide / 1280) * 8) / 8))
      if (ui.canvas.width !== 1280 * k) {
        ui.canvas.width = 1280 * k
        ui.canvas.height = 720 * k
      }
    }
    // With nobody left to wait for, the bots finish their round quickly.
    const idle = solo && current.phase === 'live' && !get(current, me)?.hp
    acc = Math.min(100, acc + delta * (idle ? 2.5 : 1))
    while (acc >= dt && playing(current)) {
      sample(now)
      acc -= dt
    }
    // At most six 60 Hz steps fit the 100 ms catch-up cap.
    if (outgoing.length) {
      send('input', { frames: outgoing })
      outgoing.length = 0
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
    const mine = (p: { id: number }) => p.id === me
    let shown: Match = {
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
          ? world.zones.filter((z) => (z.kind === FROST || z.kind === HOLE) && z.owner === me && !to.zones.some((v) => v.kind === z.kind && v.owner === me))
          : []),
      ],
      // The own double stands there from the press on.
      clones: [
        ...to.clones.map((c) => blend(c, from.clones)),
        ...(world && prediction?.spell ? world.clones.filter((c) => mine(c) && !to.clones.some(mine)) : []),
      ],
    }
    // The server leaves hidden fighters out. A local game has to do that itself.
    if (local) shown = disguise(shown, ...s.players.filter((p) => !p.bot).map((p) => p.id))
    const self = prediction ?? get(s, me)
    if (self) {
      if (back && !self.cool && self.hp && look.ready && s.phase === 'live' && !(local && !solo)) sfx('ready')
      back = self.cool
    }
    if (!get(s, view)?.hp) view = s.players.find(live)?.id || me
    const shared = local && !solo,
      watching = !get(s, me)?.hp && !shared
    const touching = using[0] === 'touch'
    overlay(s, watching || s.phase === 'result' ? [] : shared ? s.players.filter((p) => !p.bot) : self ? [self] : [])
    const next = watching
      ? 'Watching P' + ((get(s, view)?.slot ?? 0) + 1) + (touching ? '  ·  Tap to switch' : '  ·  Tab to switch')
      : touching
        ? ''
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
    const message = training && !touching
      ? 'P  Practice settings    ·    ' + next
      : away
      ? 'P' + (away.slot + 1) + ' reconnecting · ' + away.away + 's left'
      : watching
        ? next + (solo ? ' · Fast forward' : ' · Play next eligible round')
        : padMode && !shared
          ? 'Right stick  Aim   ·   RT  Fire   ·   X  Collect   ·   Y  Reload   ·   RB  Ability   ·   LT  Throw'
          : next
    const hints = el('keys')
    hints.classList.toggle('arena-notice', !!message && (!!away || !!watching || training))
    putText(hints, message)
    const left = Math.ceil(Math.abs(limit(s) - s.t / 60))
    const label = training
      ? 'Last hit ' + sums.last + '   ·   Per second ' + rate(sums) + '   ·   Total ' + sums.sum
      : (overtime(s) > 0 ? 'OT  ' : '') +
      Math.floor(left / 60) +
      ':' +
      String(left % 60).padStart(2, '0') +
      (local ? '' : '   ·   ' + latency + ' ms')
    putText(el('stat'), label)
    fx = fx.filter((e) => now - e.at < 500)
    for (const cue of cues) if (cue.at <= now) cue.play()
    cues = cues.filter((cue) => cue.at > now)
    if (s.phase === 'live' || s.phase === 'countdown') {
      const heat = warmth(s)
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
      if (heat >= 1 && s.phase === 'live' && now > beat) {
        beat = now + (heat > 1.5 ? 620 : 960)
        sfx('beat')
      }
    }
    // A thumb hides what it points at, so the reticle sits on the opponent the aim has chosen, or some way along the pull.
    const spot = touching && !shared && s.phase === 'live' ? input.spot() : null,
      held = spot && shown.players.find((p) => p.id === spot.id),
      reticle = !spot ? null : toScreen(ui.canvas, !held ? [spot.x, spot.y] : held.id === me ? [held.x + spot.x, held.y + spot.y] : [held.x, held.y - 22])
    paint(
      ui.canvas,
      shown,
      now,
      view,
      watching ? null : (input.cursor() ?? reticle),
      fx,
      ui.prefs.motion,
      ui.prefs.contrast,
      ui.prefs.labels,
      touching ? 'Collect' : !shared && padMode ? 'X' : key(0, 'attack'),
      shared ? (touching ? 'Collect' : padMode ? 'X' : key(1, 'act')) : '',
      ui.prefs.shake,
      ui.prefs.reduced,
      touching ? ['', ''] : shared ? [padMode ? 'C' : 'RMB', padMode ? 'RB' : 'I'] : [padMode ? 'RB' : 'RMB'],
      training && bank.shapes,
    )
    if (touching) peek(ui.canvas, shown.players.filter((p) => p.hp && !p.veil).map((p) => toScreen(ui.canvas, [p.x, p.y - 24])))
    measure(delta, performance.now() - began)
  }
  // The lobby keeps the common track. The piece of a stage takes over when its round is announced, and stays from round
  // to round when the stage does.
  const tune = (): Song => (active && current.phase !== 'lobby' && current.phase !== 'final' ? (current.leaders.length ? 'showdown' : scores[current.map] ?? 'race') : active && current.phase === 'final' ? 'triumph' : 'race')
  window.addEventListener('keydown', (e) => {
    if (e.code !== 'KeyP' || e.repeat || !training || !active || (el('panel') as HTMLDialogElement).open) return
    e.preventDefault()
    setup()
  })
  return { tune, open, frame, resume, quit, help, exit, setup, active: () => active, clear: input.clear }
}
