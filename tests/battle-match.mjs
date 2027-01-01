import assert from 'node:assert/strict'
import { WebSocket } from 'ws'
import { setTimeout as sleep } from 'node:timers/promises'
import { unpack } from '../src/arena/wire.ts'
const origin = process.env.TEST_URL || 'http://127.0.0.1:4173',
  players = []
async function until(ok, why, limit = 15000) {
  const end = Date.now() + limit
  while (!ok()) {
    if (Date.now() > end) throw Error(why)
    await sleep(22)
  }
}
async function connect(id = '', token = '') {
  const ws = new WebSocket(origin.replace(/^http/, 'ws') + '/arena', { origin })
  const peer = {
    ws,
    send(type, msg = {}) {
      ws.send(JSON.stringify({ type, v: 5, epoch: peer.s?.epoch, ...msg }))
    },
  }
  let n = 0,
    epoch = -1
  players.push(peer)
  ws.on('open', () => peer.send(token ? 'resume' : id ? 'join' : 'create', { id, token }))
  ws.on('message', (buf) => {
    const m = JSON.parse(buf)
    if (m.type === 'seat') peer.seat = m
    if (m.type === 'expired') peer.expired = true
    if (m.type === 'error') peer.error = m.reason
    if (m.type !== 'frame') return
    const s = (peer.s = unpack(m))
    if (!peer.bot || s.phase !== 'live') return
    if (s.epoch !== epoch) {
      n = 0
      epoch = s.epoch
    }
    const p = s.players.find((v) => v.id === peer.seat.player)
    if (!p.hp) return
    const foe = s.players
      .filter((v) => v.hp && v.id !== p.id)
      .sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0]
    if (!foe) return
    // Fighters other than P1 attempt to cross the broken aqueduct, contesting the lower gap.
    const target = p.id === 1 ? 110 : 425
    const delta = target - p.x
    const bits =
      (Math.abs(delta) < 8 ? 0 : delta > 0 ? 2 : 1) |
      128 |
      (n % 60 < 4 ? 64 : 0) |
      (n % 90 < 18 && Math.abs(delta) > 145 ? 4 : 0) |
      (n % 70 === 0 ? 8 : 0)
    const a = Math.atan2(foe.y - p.y, foe.x - p.x)
    peer.send('input', {
      frames: [
        [++n, bits, a],
        [++n, bits, a],
      ],
    })
  })
  await until(() => peer.s || peer.expired || peer.error, 'join')
  return peer
}
try {
  const host = await connect(),
    id = host.seat.id
  host.send('rules', { rules: { limit: 5, rounds: 3, seconds: 45, map: 2, pool: 'all', healing: true } })
  await until(() => host.s.rules.map === 2, 'configure')
  const invalid = await connect(id, 'expired')
  assert.ok(invalid.expired)
  for (let i = 0; i < 4; i++) await connect(id)
  let group = players.filter((a) => a.s)
  for (const p of group) p.send('ready')
  await until(() => host.s.players.every((p) => p.ready), 'ready')
  host.send('start')
  await until(() => group.every((p) => p.s.phase === 'countdown'), 'countdown')
  const [, b, c] = group
  b.ws.terminate()
  c.ws.terminate()
  await until(() => host.s.players.filter((p) => p.away > 0).length === 2, 'simultaneous disconnect')
  const [r1, r2] = await Promise.all([b, c].map((p) => connect(id, p.seat.token)))
  group = [host, r1, r2, group[3], group[4]]
  assert.equal(r1.seat.player, 2)
  assert.equal(r2.seat.player, 3)
  for (const p of group) p.bot = true
  for (let i = 1; i <= 3; i++) {
    await until(() => group.every((p) => p.s.round === i && p.s.phase === 'result'), 'round ' + i, 79000)
    const scores = host.s.players.map((v) => v.wins)
    console.log('Round', i, 'ticks', host.s.t, 'winner', host.s.winner, 'scores', scores)
    for (const p of group)
      assert.deepEqual(
        p.s.players.map((v) => v.wins),
        scores,
      )
  }
  await until(() => group.every((p) => p.s.phase === 'final'), 'finish including possible tiebreak', 250000)
  assert.ok(group.every((p) => p.s.winner === host.s.winner))
  host.send('rematch')
  await until(() => group.every((p) => p.s.phase === 'countdown' && p.s.round === 1), 'rematch')
  assert.ok(group.every((p) => p.s.players.length === 5 && p.s.players.every((v) => v.wins === 0 && v.hp === 150)))
  console.log('All five connections agreed on results, rematch and reset.')
} finally {
  for (const p of players) p.ws.close()
}
