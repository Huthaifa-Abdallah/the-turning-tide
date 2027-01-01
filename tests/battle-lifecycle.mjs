// Exercise production sockets and simulation without waiting a full minute for an empty room.
// Advance only this isolated server's ticks and wall clock. No debug hooks in the published game.
import { createServer } from 'node:http'
import { WebSocket } from 'ws'
import { once } from 'node:events'
import { setTimeout as delay, setImmediate as flush } from 'node:timers/promises'
import assert from 'node:assert/strict'
import { arenaUpgrade, tickRooms } from '../src/arena/room.ts'
import { unpack } from '../src/arena/wire.ts'
import { field, FIRE, ABILITY, DASH } from '../src/arena/model.ts'
import { decide } from '../src/arena/bot.ts'
import { weapons } from '../src/arena/weapons.ts'
import { balance } from '../src/arena/balance.ts'
const server = createServer(),
  clients = []
server.on('upgrade', arenaUpgrade)
server.listen(0, '127.0.0.1')
await once(server, 'listening')
let elapsed = 0
const clock = Date.now
Date.now = () => clock() + elapsed
async function until(fn, msg) {
  for (let n = 0; n < 500; n++) {
    if (fn()) return
    await delay(4)
  }
  throw Error(msg)
}
// still: the match goes on but the clock on the wall does not, or the heartbeat would find everybody silent for too long.
async function tick(n, still = false) {
  for (let i = 0; i < n; i++) {
    if (!still) elapsed += 1000 / 60
    tickRooms()
    if (i % 8 === 0) await flush()
  }
  await delay(still ? 2 : 8)
}
async function connect(id, token, v = 5) {
  const ws = new WebSocket('ws://127.0.0.1:' + server.address().port + '/arena')
  const c = { ws, send: (type, fields = {}) => ws.send(JSON.stringify({ type, v, epoch: c.s?.epoch, ...fields })) }
  clients.push(c)
  ws.on('message', (buf) => {
    const m = JSON.parse(buf)
    if (m.type === 'seat') c.seat = m
    else if (m.type === 'frame') {
      c.s = unpack(m)
      c.acks = m.acks
    } else c.reason = m.reason || m.type
  })
  await once(ws, 'open')
  c.send(token ? 'resume' : id ? 'join' : 'create', { id, token })
  await until(() => c.reason || c.s, 'handshake')
  return c
}
try {
  const stale = await connect(null, null, 1)
  assert.match(stale.reason, /refresh/i)
  const a = await connect(),
    id = a.seat.id
  a.send('rules', { rules: { map: 1, limit: 3, seconds: 45, rounds: 3, healing: false, boxes: false, pool: 'all' } })
  await until(() => a.s.rules.map === 1, 'map')
  const b = await connect(id),
    c = await connect(id)
  for (const peer of [a, b, c]) peer.send('ready')
  await until(() => a.s.players.length === 3 && a.s.players.every((v) => v.ready), 'ready')
  a.send('start')
  await until(() => c.s.phase === 'countdown', 'countdown')
  await tick(180)
  assert.equal(a.s.phase, 'live')
  let n = 0
  async function send(peer, bits, count, angle = -1.5) {
    while (count) {
      const k = Math.min(2, count)
      peer.send('input', { frames: Array.from({ length: k }, () => [++n, bits, angle]) })
      await delay(3)
      await tick(k, true)
      count -= k
    }
  }
  // Nothing falls in the first seven seconds. Then this client walks to whatever comes down, with the bots' sense of
  // direction and nothing but what its own snapshots say.
  const world = {}
  let first = 0
  for (let t = 0; t < 2400 && !a.s.players[0].gun; t += 2) {
    Object.assign(world, a.s)
    const p = world.players[0]
    p.bot = 4
    first ||= world.items.length ? world.t : 0
    const { bits } = decide(world, p, field(world))
    await send(a, bits & ~(FIRE | ABILITY | DASH), 2)
  }
  assert.ok(first >= 420 && first <= 424, 'first drop seen at ' + first)
  assert.ok(a.s.players[0].gun > 0)
  const end = a.s.players[0].until
  assert.ok(end - a.s.t <= balance.power && end - a.s.t >= balance.power - 4)
  await send(a, 0, 8)
  await send(a, FIRE, 2)
  // Let go, and give a burst or a reload time to end, before counting.
  await send(a, 0, 110)
  const ammo = a.s.players[0].ammo
  a.ws.terminate()
  await until(() => b.s.host === 2, 'host handover')
  const full = await connect(id)
  assert.match(full.reason, /reserved/i)
  await tick(end - b.s.t - 4, true)
  const replacement = await connect(id, a.seat.token)
  assert.equal(replacement.s.players[0].until, end)
  assert.equal(replacement.s.players[0].ammo, ammo)
  assert.equal(replacement.s.host, 2)
  assert.equal(replacement.acks[1], 0)
  await tick(6)
  for (const peer of [replacement, b, c]) {
    assert.equal(peer.s.players[0].gun, 0)
    assert.equal(peer.s.players[0].ammo, weapons[0].capacity)
  }
  console.log('Three live clients agreed on pickup, expiry and preserved pistol after a late resume')
  await tick(2706 - replacement.s.t, true)
  await until(() => c.s.t >= 2700 && c.s.phase === 'live', 'overtime, seen at ' + c.s.t + ' ' + c.s.phase)
  c.ws.terminate()
  await until(() => b.s.players[2].away > 0, 'overtime disconnect')
  const again = await connect(id, c.seat.token)
  assert.equal(again.seat.player, 3)
  assert.equal(again.s.t, b.s.t)
  for (let i = 0; i < 60 && b.s.phase === 'live'; i++) await tick(20)
  await until(() => b.s.phase === 'result', 'result')
  again.send('leave')
  await until(() => b.s.players.length === 2, 'result departure')
  replacement.ws.terminate()
  await until(() => b.s.players[0].away > 0, 'duel transport loss')
  await tick(230)
  assert.equal(b.s.phase, 'result')
  assert.ok(b.s.players[0].away >= 35)
  elapsed += 41000
  await tick(2)
  assert.equal(b.s.phase, 'final')
  assert.equal(b.s.players.length, 1)
  const expired = await connect(id, a.seat.token)
  assert.equal(expired.reason, 'expired')
  const fresh = await connect(id)
  assert.notEqual(fresh.seat.player, 1)
  b.send('lobby')
  await until(() => fresh.s.phase === 'lobby', 'lobby')
  assert.equal(fresh.s.rules.map, 1)
  assert.equal(fresh.s.host, 2)
  assert.ok(fresh.s.players.every((p) => !p.ready))
  b.send('leave')
  fresh.send('leave')
  await Promise.all([once(b.ws, 'close'), once(fresh.ws, 'close')])
  await tick(1)
  const reopened = await connect(id)
  assert.equal(reopened.s.host, reopened.seat.player)
  reopened.send('leave')
  await once(reopened.ws, 'close')
  elapsed += 61000
  await tick(2)
  const gone = await connect(id)
  assert.match(gone.reason, /expired/i)
  console.log('Overtime, results, bounded grace, expired ticket, fresh join and empty room cleanup passed')
} finally {
  Date.now = clock
  for (const c of clients) c.ws.terminate()
  server.close()
}
