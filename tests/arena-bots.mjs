// Two people and three bots in one online room, on the stage with the most physics. In process, on real sockets.
import { createServer } from 'node:http'
import { once } from 'node:events'
import { setTimeout as delay } from 'node:timers/promises'
import assert from 'node:assert/strict'
import WebSocket from 'ws'
import { arenaUpgrade, tickRooms } from '../src/arena/room.ts'
import { unpack } from '../src/arena/wire.ts'
import { FIRE, JUMP, L, R } from '../src/arena/model.ts'
const server = createServer()
server.on('upgrade', arenaUpgrade)
server.listen(0, '127.0.0.1')
await once(server, 'listening')
// The real server calls this on its own clock.
let due = performance.now()
setInterval(() => {
  while (due < performance.now()) {
    tickRooms()
    due += 1000 / 60
  }
}, 4)
const all = []
async function until(fn, msg, ms = 6000) {
  const end = Date.now() + ms
  while (!fn()) {
    if (Date.now() > end) throw Error(msg)
    await delay(5)
  }
}
async function connect(id) {
  const ws = new WebSocket('ws://127.0.0.1:' + server.address().port + '/arena')
  const c = { ws, frames: new Map(), bytes: [], send: (type, f = {}) => ws.send(JSON.stringify({ type, v: 5, epoch: c.s?.epoch, ...f })) }
  all.push(c)
  ws.on('message', (buf) => {
    const m = JSON.parse(buf)
    if (m.type === 'seat') c.seat = m
    else if (m.type === 'frame') {
      c.s = unpack(m)
      if (c.s.phase === 'live') {
        c.bytes.push(buf.length)
        c.frames.set(c.s.round * 1e5 + c.s.t, m)
      }
    } else c.reason = m.reason || m.type
  })
  await once(ws, 'open')
  c.send(id ? 'join' : 'create', { id })
  await until(() => c.s || c.reason, 'handshake')
  return c
}
try {
  const a = await connect(),
    count = () => a.s.players.length
  a.send('rules', { rules: { map: 6, limit: 5, seconds: 45, rounds: 3 } })
  await until(() => a.s.rules.map === 6 && a.s.rules.limit === 5, 'rules')
  for (let i = 1; i < 5; i++) {
    a.send('bot', { op: 'add', level: i })
    await until(() => count() === i + 1, 'bot ' + i)
  }
  // Full, nonsense and foreign requests change nothing.
  a.send('bot', { op: 'add', level: 2 })
  a.send('bot', { op: 'level', id: a.seat.player, level: 4 })
  a.send('bot', { op: 'drop', id: a.seat.player })
  a.send('bot', { op: 'level', id: a.s.players[1].id, level: 99 })
  await delay(80)
  assert.deepEqual(a.s.players.map((p) => p.bot), [0, 1, 2, 3, 4])
  a.send('bot', { op: 'level', id: a.s.players[1].id, level: 3 })
  await until(() => a.s.players[1].bot === 3, 'level')
  // A second person takes the seat of the last bot.
  const b = await connect(a.seat.id)
  await until(() => count() === 5 && a.s.players.filter((p) => !p.bot).length === 2, 'a person replaces a bot')
  b.send('bot', { op: 'drop', id: a.s.players[1].id })
  await delay(60)
  assert.equal(count(), 5, 'only the host manages bots')
  a.send('ready')
  b.send('ready')
  await until(() => a.s.players.every((p) => p.ready), 'ready')
  a.send('start')
  await until(() => a.s.phase === 'live' && b.s.phase === 'live', 'live')
  let n = 0
  const from = Date.now(),
    moved = new Set()
  while (Date.now() - from < 9000) {
    n++
    for (const [c, side] of [[a, R], [b, L]]) c.send('input', { frames: [[n, FIRE | (n % 70 < 25 ? side : 0) | (n % 50 < 8 ? JUMP : 0), side === R ? 0 : Math.PI]] })
    for (const p of a.s.players) if (p.bot && Math.abs(p.dx) > 1) moved.add(p.id)
    await delay(16)
  }
  assert.equal(moved.size, 3, 'every bot plays')
  // Both screens were told the same thing on every shared tick, crates included.
  let same = 0,
    bodies = 0
  for (const [t, m] of a.frames) {
    const o = b.frames.get(t)
    if (!o) continue
    assert.deepEqual(o.bodies, m.bodies)
    assert.deepEqual(o.broken, m.broken)
    same++
    bodies += m.bodies.length
  }
  assert.ok(same > 100 && bodies > 0)
  const size = a.bytes.sort((x, y) => x - y)
  console.log('Shared ticks', same, '· snapshot bytes median / p95 / max', size[size.length >> 1], size[Math.floor(size.length * 0.95)], size.at(-1))
  // When the people leave, bots do not keep the room.
  a.send('leave')
  b.send('leave')
  await Promise.all([once(a.ws, 'close'), once(b.ws, 'close')])
  console.log('Online bots: add, level, limits, replacement by a person, play and clean-up passed')
} finally {
  for (const c of all) c.ws.terminate()
  server.close()
}
process.exit(0)
