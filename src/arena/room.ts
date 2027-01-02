import { WebSocket, WebSocketServer } from 'ws'
import { randomBytes, randomInt } from 'node:crypto'
import type { IncomingMessage } from 'node:http'
import type { Duplex } from 'node:stream'
import { profile } from '../maps.ts'
import { LOOKS, placeOf, sideOf } from '../cast.ts'
import { fighter, match, rules, type Match, type Intent } from './model.ts'
import { begin, finalists, reset, step } from './sim.ts'
import { ghost } from './interact.ts'
import { abilities } from './power.ts'
import { signature } from './balance.ts'
import { pack } from './wire.ts'
import { control, recruit, DUMMY } from './bot.ts'

const graceMs = 40000
type Frame = Intent & { n: number }
function seat(id: number) {
  return {
    id,
    token: randomBytes(24).toString('hex'),
    ws: null as WebSocket | null,
    until: 0,
    ack: 0,
    seq: 0,
    miss: 0,
    queue: [] as Frame[],
    last: null as Frame | null,
  }
}
type Seat = ReturnType<typeof seat>
type Room = { id: string; next: number; s: Match; seats: Seat[]; clock: number; expires: number }
const rooms = new Map<string, Room>(),
  cap = Number(process.env.MAX_ROOMS || 16)
const wss = new WebSocketServer({ noServer: true, maxPayload: 1024, perMessageDeflate: false })
export function arenaUpgrade(req: IncomingMessage, socket: Duplex, head: Buffer) {
  if (wss.clients.size >= cap * 5 + 12) {
    socket.destroy()
    return
  }
  wss.handleUpgrade(req, socket, head, (ws) => wss.emit('connection', ws, req))
}
function send(ws: WebSocket, data: unknown) {
  if (ws.readyState === 1) ws.send(JSON.stringify(data))
}
function fail(ws: WebSocket, reason: string) {
  send(ws, { type: 'error', reason })
  ws.close(1008)
}
function broadcast(r: Room) {
  const acks: Record<number, number> = {}
  for (const a of r.seats) acks[a.id] = a.ack
  // One copy for everybody, unless somebody is hidden. Then each seat gets its own.
  const secret = r.s.players.some((p) => p.hp && ghost(p)),
    msg = secret ? '' : JSON.stringify(pack(r.s, acks))
  for (const a of r.seats)
    if (a.ws?.readyState === 1 && a.ws.bufferedAmount < 32768) a.ws.send(msg || JSON.stringify(pack(r.s, acks, a.id)))
}
function clear(a: Seat) {
  a.queue.length = 0
  a.seq = a.ack = a.miss = 0
  a.last = null
}
function owner(r: Room) {
  if (!r.seats.some((a) => a.ws && a.id === r.s.host)) r.s.host = r.seats.find((a) => a.ws)?.id || 0
}
function remove(r: Room, a: Seat) {
  r.seats = r.seats.filter((q) => q !== a)
  r.s.players = r.s.players.filter((p) => p.id !== a.id)
  a.ws = null
  owner(r)
  if (!r.seats.length) {
    // Bots never keep an empty room running.
    r.s.players = []
    reset(r.s)
    r.expires = Date.now() + 60000
  }
  if (r.s.phase === 'lobby') unready(r.s)
}
const unready = (s: Match) => s.players.forEach((p) => (p.ready = !!p.bot))
const kitOf = (kit: unknown, skin: number) => (typeof kit === 'number' && Number.isInteger(kit) && kit >= 0 && kit < abilities.length ? kit : signature[skin])
const people = (s: Match) => s.players.filter((p) => !p.bot).length
wss.on('connection', (ws, req) => {
  req.socket.setNoDelay(true)
  let room: Room | undefined,
    me: Seat | undefined,
    start = Date.now(),
    count = 0,
    pong = start
  const beat = setInterval(() => {
    if (!room || Date.now() - pong > 12000) ws.terminate()
    else if (ws.readyState === 1) ws.ping()
  }, 5000)
  ws.on('pong', () => (pong = Date.now()))
  ws.on('error', () => ws.terminate())
  ws.on('close', () => {
    clearInterval(beat)
    if (!room || !me || me.ws !== ws) return
    me.ws = null
    clear(me)
    me.until = Date.now() + graceMs
    const p = room.s.players.find((p) => p.id === me!.id)!
    p.online = p.ready = false
    p.queued = 0
    p.away = graceMs / 1000
    owner(room)
    broadcast(room)
  })
  ws.on('message', (raw, binary) => {
    if (ws.readyState !== 1) return
    if (Date.now() - start >= 1000) {
      start = Date.now()
      count = 0
    }
    if (++count > 100 || binary) return fail(ws, 'Message limit reached.')
    let msg
    try {
      msg = JSON.parse(raw.toString())
    } catch {
      return fail(ws, 'Invalid message.')
    }
    if (!msg || typeof msg.type !== 'string') return fail(ws, 'Invalid message.')
    if (!room || !me) {
      if (msg.v !== 5) return fail(ws, 'Refresh to update your game.')
      if (msg.type === 'create') {
        if (rooms.size >= cap) return fail(ws, 'Arena is busy. Try again soon.')
        let id = randomBytes(4).toString('hex').toUpperCase()
        while (rooms.has(id)) id = randomBytes(4).toString('hex').toUpperCase()
        room = { id, s: match(randomInt(2 ** 32)), seats: [], clock: 0, next: 1, expires: 0 }
        rooms.set(id, room)
      } else room = rooms.get(msg.id)
      if (!room) return fail(ws, 'Room expired or code incorrect.')
      const s = room.s
      if (msg.type === 'resume') {
        me = room.seats.find((q) => q.token === msg.token && (q.ws || q.until > Date.now()))
        if (!me) {
          send(ws, { type: 'expired' })
          ws.close(1008)
          return
        }
        const old = me.ws
        me.ws = null
        old?.close(4001)
        clear(me)
        Object.assign(s.players.find((p) => p.id === me!.id)!, { online: true, away: 0, queued: 0 })
        me.until = 0
      } else if (msg.type === 'join' || msg.type === 'create') {
        // A person takes the place of a bot while the room is still being set up.
        const spare = s.players.filter((p) => p.bot).at(-1)
        if (s.players.length >= s.rules.limit && spare && s.phase === 'lobby') s.players = s.players.filter((p) => p !== spare)
        if (s.players.length >= s.rules.limit) {
          const held = room.seats.filter((a) => !a.ws)
          return fail(
            ws,
            held.length
              ? 'Room full. A seat is reserved for ' +
                  Math.ceil((Math.min(...held.map((a) => a.until)) - Date.now()) / 1000) +
                  's. Reconnect on the original device.'
              : 'Room full. All fighters are connected.',
          )
        }
        me = seat(room.next++)
        const slot = [0, 1, 2, 3, 4].find((i) => !s.players.some((p) => p.slot === i))!
        const skin = Number.isInteger(msg.skin) && msg.skin >= 0 && msg.skin < LOOKS ? msg.skin : slot
        const p = fighter(me.id, slot, profile(sideOf(skin), { name: msg.name, skin: placeOf(skin) }).name, skin)
        p.kit = kitOf(msg.kit, skin)
        s.players.push(p)
        room.seats.push(me)
      } else return fail(ws, 'Unknown request.')
      me.ws = ws
      owner(room)
      send(ws, { type: 'seat', id: room.id, player: me.id, token: me.token })
      broadcast(room)
      return
    }
    if (me.ws !== ws) return
    const r = room,
      a = me,
      s = r.s,
      host = s.host === a.id,
      p = s.players.find((p) => p.id === a.id)!
    if (msg.type === 'leave') {
      remove(r, a)
      ws.close()
      broadcast(r)
      return
    }
    if (msg.type === 'ping' && Number.isFinite(msg.at)) return send(ws, { type: 'pong', at: msg.at })
    if (msg.epoch !== s.epoch) return
    if (msg.type === 'input') {
      if (s.phase !== 'live' || !p.hp || !Array.isArray(msg.frames) || msg.frames.length > 6) return
      for (const f of msg.frames) {
        if (!Array.isArray(f)) continue
        const [n, bits, angle, far] = f
        if (
          !Number.isSafeInteger(n) ||
          n <= a.seq ||
          n > a.seq + 600 ||
          !Number.isInteger(bits) ||
          bits < 0 ||
          bits > 2047 ||
          !Number.isFinite(angle) ||
          Math.abs(angle) > 3.142
        )
          continue
        if (bits & 512) {
          a.queue.length = 0
          p.queued = 0
        }
        a.queue.push({ n, bits, angle, ...(Number.isFinite(far) && far >= 0 && far <= 2000 ? { far } : {}) })
        a.seq = n
      }
      // Keep short taps but discard redundant held samples when a network burst arrives.
      while (a.queue.length > 3) {
        const i = a.queue.findIndex((f, j) => j > 0 && f.bits === a.queue[j - 1].bits)
        a.queue.splice(i > 0 ? i - 1 : 0, 1)
      }
      return
    }
    if (msg.type === 'lobby' && host && (s.phase === 'final' || people(s) === 1)) {
      r.seats.forEach(clear)
      reset(s)
    } else if (
      msg.type === 'rematch' &&
      host &&
      s.phase === 'final' &&
      s.players.length >= 2 &&
      s.players.every((p) => p.online)
    ) {
      r.seats.forEach(clear)
      reset(s)
      begin(s)
    } else if (s.phase === 'lobby') {
      if (msg.type === 'rules' && host && msg.rules && typeof msg.rules === 'object') {
        s.rules = rules(msg.rules, s.players.length)
        unready(s)
        s.epoch++
      } else if (msg.type === 'hero' && Number.isInteger(msg.skin) && msg.skin >= 0 && msg.skin < LOOKS) {
        p.skin = msg.skin
        p.name = profile(sideOf(p.skin), { name: msg.name, skin: placeOf(p.skin) }).name
        p.kit = kitOf(msg.kit, p.skin)
        p.ready = false
      } else if (msg.type === 'bot' && host) {
        const bot = s.players.find((p) => p.bot && p.id === msg.id),
          level = Number.isInteger(msg.level) && msg.level >= 1 && msg.level <= DUMMY ? msg.level : 0
        if (msg.op === 'add' && s.players.length < s.rules.limit) recruit(s, r.next++, level || 2)
        else if (msg.op === 'drop' && bot) s.players = s.players.filter((p) => p !== bot)
        else if (msg.op === 'level' && bot && level) bot.bot = level
        else return
      } else if (msg.type === 'ready') p.ready = !p.ready
      else if (msg.type === 'start' && host && s.players.length >= 2 && s.players.every((p) => p.ready && p.online))
        begin(s)
      else return
    } else return

    broadcast(r)
  })
})
export function tickRooms() {
  const now = Date.now()
  for (const r of rooms.values()) {
    if (!r.seats.length) {
      if (now >= r.expires) rooms.delete(r.id)
      continue
    }
    let changed = false
    for (const a of r.seats)
      if (!a.ws) {
        const p = r.s.players.find((p) => p.id === a.id)!
        const left = Math.max(0, Math.ceil((a.until - now) / 1000))
        if (left !== p.away) {
          p.away = left
          changed = true
        }
        if (now >= a.until) {
          remove(r, a)
          changed = true
        }
      }
    if (changed) broadcast(r)
    const s = r.s
    if (s.phase === 'lobby' || s.phase === 'final') {
      continue
    }
    const epoch = s.epoch,
      inputs = new Map<number, Intent>()
    for (const a of r.seats) {
      const f = a.queue.shift()
      if (f) {
        a.last = f
        a.ack = f.n
        a.miss = 0
      }
      if (a.last && a.miss++ < 6) inputs.set(a.id, a.last)
    }
    // Active timers keep running. Delay the next round until a reserved seat returns or expires when nobody else is left
    // to play it. Bots do not count: they never play on without a person.
    // A finalist whose seat is still reserved is waited for as well: a short loss of connection never decides the title.
    const title = s.phase === 'result' && s.frames === 1 ? finalists(s) : []
    if (title.length > 1 && !title.some((p) => p.crown) && title.some((p) => !p.online)) continue
    if (
      s.phase === 'result' &&
      s.frames === 1 &&
      (s.players.filter((p) => p.online).length < 2 || !s.players.some((p) => p.online && !p.bot)) &&
      s.players.some((p) => !p.online)
    )
      continue
    control(s, inputs)
    step(s, inputs)
    if (epoch !== s.epoch) {
      r.seats.forEach(clear)
      broadcast(r)
    } else if (++r.clock % 2 === 0) broadcast(r)
  }
}
