import { weaponStep } from './combat.ts'
import { field, type Intent, type Match, type Player } from './model.ts'
import { physics } from './rigid.ts'
import { act } from './sim.ts'
import { FROST, HOLE } from './balance.ts'

// A private copy of the arena for the local fighter. It runs the server's own movement, ability and weapon code, so a
// press shows at once. Hits, health and pickups are never decided here.
export function rehearse(s: Match, me: Player): Match {
  return {
    ...s,
    players: s.players.map((p) => (p.id === me.id ? me : p)),
    zones: s.zones.filter((z) => z.owner === me.id || z.kind === HOLE || z.kind === FROST).map((z) => ({ ...z })),
    bullets: [],
    clones: s.clones.map((c) => ({ ...c })),
    events: [],
    broken: [...s.broken],
    wear: [...s.wear],
    // Crates and hanging platforms are stepped here too, so the ground under the local fighter never lags behind them.
    bodies: s.bodies.map((b) => ({ ...b })),
    burns: {},
  }
}
export function predict(p: Player, cmd: Intent, world: Match, t: number) {
  const old = field(world, t)
  world.t = t + 1
  world.bullets.length = 0
  physics(world, old)
  const blocks = field(world, t + 1)
  act(world, p, cmd, blocks, old, [])
  weaponStep(world, p, p.last, blocks, [])
}
