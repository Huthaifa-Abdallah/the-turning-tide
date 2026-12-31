import assert from 'node:assert/strict'
import { WebSocket } from 'ws'
import { setTimeout as sleep } from 'node:timers/promises'
import { unpack } from '../src/arena/wire.ts'
const origin = process.env.TEST_URL || 'http://127.0.0.1:4173'
const all = []
async function until(check, why, ms = 11000) {
  const end = Date.now() + ms
  while (!check()) {
    if (Date.now() > end) throw Error(why)
    await sleep(12)
  }
}
async function connect(type, fields = {}) {
  const ws = new WebSocket(origin.replace(/^http/, 'ws') + '/arena', { origin })
  const p = {
    ws,
    send(type, values = {}) {
      ws.send(JSON.stringify({ type, v: 3, epoch: p.s?.epoch, ...values }))
    },
    times: [],
    airborne: new Set(),
    acks: {},
    bytes: [],
  }
  all.push(p)
  ws.on('error', (e) => (p.error = e.message))
  ws.on('open', () => p.send(type, fields))
  ws.on('message', (data) => {
    const m = JSON.parse(data)
    if (m.type === 'seat') p.seat = m
    if (m.type === 'pong') p.rtt = performance.now() - m.at
    if (m.type === 'error') p.error = m.reason
    if (m.type === 'frame') {
      p.s = unpack(m)
      p.acks = m.acks
      if (m.phase === 'live') {
        // Count jumps when they occur. Fighters on upper ledges can land before the input sequence ends.
        if (p.s.players.length === 5) {
          for (const v of p.s.players) if (v.shots && v.dy < 0) p.airborne.add(v.id)
        }
        p.times.push(performance.now())
        p.bytes.push(data.length)
      }
    }
  })
  await until(() => p.error || p.s, 'handshake')
  return p
}
try {
  const a = await connect('create'),
    id = a.seat.id
  const b = await connect('join', { id })
  await until(() => a.s.players.length === 2, 'pair')
  b.send('rules', { rules: { rounds: 9 } })
  a.send('rules', { rules: { map: 1, rounds: 3, limit: 5, monsters: true } })
  await until(() => b.s.rules.map === 1, 'rules')
  assert.equal(b.s.rules.rounds, 3)
  const c = await connect('join', { id }),
    d = await connect('join', { id })
  const players = [a, b, c, d]
  for (const p of players) p.send('ready')
  await until(() => a.s.players.length === 4 && a.s.players.every((v) => v.ready), '4 ready')
  a.send('start')
  await until(() => a.s.phase === 'countdown', 'countdown')
  const old = a.s.epoch
  await until(() => a.s.phase === 'live', 'live')
  const e = await connect('join', { id })
  assert.equal(e.s.players[4].hp, 0)
  const extra = await connect('join', { id })
  assert.match(extra.error, /full/i)
  const send = (p, n, bits, epoch = p.s.epoch) =>
    p.send('input', { frames: [[n, bits, 0]], epoch, hp: 5000, damage: 999, wins: 12 })
  send(a, 1, 2, old)
  send(a, 2, 2048)
  send(a, 3, 2 ** 16)
  send(e, 1, 2)
  a.send('rules', { rules: { map: 4 } })
  await sleep(140)
  assert.equal(a.s.rules.map, 1)
  assert.equal(a.acks[1], 0)
  assert.equal(e.acks[5], 0)
  assert.equal(a.s.players[0].hp, 150)
  assert.equal(a.s.players[0].wins, 0)
  const replacement = await connect('resume', { id, token: b.seat.token })
  await until(() => b.ws.readyState === 3, 'old socket closed')
  assert.equal(replacement.seat.player, b.seat.player)
  send(replacement, 1, 1)
  await until(() => a.acks[2] === 1, 'new seat in control')
  // Simulate ordered 35–65 ms upstream delay with jitter, measure full send-to-ack.
  const samples = [],
    clock = performance.now()
  let last = 0
  for (let n = 1; n <= 60; n++) {
    const planned = clock + (n * 1000) / 60
    const due = Math.max(last + 1, planned + 50 + 15 * Math.sin(n * 0.81))
    last = due
    await sleep(Math.max(0, due - performance.now()))
    send(a, n, 2)
    samples.push(until(() => a.acks[1] >= n, 'ack ' + n).then(() => performance.now() - planned))
  }
  const elapsed = (await Promise.all(samples)).sort((a, b) => a - b)
  assert.ok(a.s.players[0].x > 140)
  const hz = ((a.times.length - 1) * 1000) / (a.times.at(-1) - a.times[0])
  console.log(
    '4 players + late spectator, current snapshot Hz',
    hz.toFixed(1),
    'mean bytes',
    Math.round(a.bytes.reduce((n, b) => n + b, 0) / a.bytes.length),
    'delayed input to ack ms median / p95',
    Math.round(elapsed[30]),
    Math.round(elapsed[56]),
  )
  const rtts = []
  for (let i = 0; i < 20; i++) {
    a.rtt = null
    a.send('ping', { at: performance.now() })
    await until(() => a.rtt !== null, 'echo')
    rtts.push(a.rtt)
  }
  rtts.sort((a, b) => a - b)
  console.log('Local WebSocket ping/pong ms median / p95', rtts[10].toFixed(2), rtts[18].toFixed(2))
  a.ws.terminate()
  await until(() => c.s.host === 2, 'host transfer')
  const host = await connect('resume', { id, token: a.seat.token })
  assert.equal(host.seat.player, 1)
  assert.equal(host.s.host, 2)
  await until(() => host.s.monsters.length > 0, 'announced portal', 16500)
  assert.ok(host.s.monsters[0].warn > 0)
  for (const p of [host, c, d]) p.send('leave')
  await until(() => e.s.phase === 'countdown' && e.s.round === 2, 'late player enters next round')
  assert.equal(e.s.players.find((v) => v.id === 5).hp, 150)
  e.send('leave')
  await until(() => replacement.s.phase === 'final', 'forfeit')
  assert.equal(replacement.s.winner, 2)
  const f = await connect('join', { id })
  const newcomers = []
  for (let i = 0; i < 3; i++) newcomers.push(await connect('join', { id }))
  replacement.send('rematch')
  await until(() => f.s.phase === 'countdown', 'rematch')
  assert.ok(f.s.players.every((v) => v.wins === 0 && v.hp === 150))
  const five = [replacement, f, ...newcomers]
  await until(() => five.every((p) => p.s.phase === 'live' && p.s.players.length === 5), 'five live players')
  for (const p of five) p.airborne.clear()
  for (let n = 1; n <= 32; n++) {
    for (const p of five) send(p, n, 128 | 4 | 2)
    await sleep(17)
  }
  for (const p of five) {
    assert.deepEqual(
      [...p.airborne].sort(),
      p.s.players.map((v) => v.id).sort(),
      'all five jumps and shots on each client',
    )
    assert.ok(
      p.s.players.every((v) => v.shots >= 2),
      'all five continue firing',
    )
  }
  console.log('All five clients saw all five players jump and fire')
  console.log('Stale inputs, bounds, reconnect, host transfer, late spawn, forfeit and rematch passed')
} finally {
  for (const p of all) p.ws.close()
}
