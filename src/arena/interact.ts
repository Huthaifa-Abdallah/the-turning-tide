import { HOLE, OVER, PHANTOM, SHIELD, spell } from './balance.ts'
import type { Match, Player, Zone } from './model.ts'
import { minigun, MINI, weapons } from './weapons.ts'

// Every rule about what happens when two abilities, or an ability and a weapon, meet. Nothing else in the arena asks
// which ability a fighter has in order to change damage, speed or a shot. ARENA.md has the same rules as a table.
export const ghost = (p: Player) => p.kit === PHANTOM && p.spell > 0
export const shielded = (p: Player) => p.kit === SHIELD && p.spell > 0
export const charged = (p: Player) => p.kit === OVER && p.spell > 0
// A fall is a place, not a blow: nothing protects from it.
export function toll(p: Player, amount: number, cause: string) {
  if (cause === 'Fall') return amount
  if (ghost(p)) return 0
  if (charged(p)) amount *= spell.over.hurt
  if (shielded(p)) amount *= spell.shield.keep
  return Math.max(1, Math.round(amount))
}
// What a blow is worth when it leaves the attacker. It has to be the same against a double, or it would give it away.
export const force = (dealer: Player | undefined, amount: number) => (dealer && shielded(dealer) ? amount * spell.shield.deal : amount)
// How fast a fighter runs, compared with normal. Slows never add up, and nobody drops below 60%.
export function pace(p: Player) {
  let v = charged(p) ? spell.over.run : 1
  if (p.chill) v *= 1 - p.slow
  if (p.gun === MINI && p.heat > 2) v *= minigun.walk
  return v === 1 ? 1 : Math.max(0.6, v)
}
// How fast weapon timers run. The minigun is already at the limit of its barrels and gains less.
export const haste = (p: Player) => (charged(p) ? (p.gun === MINI ? 1.3 : weapons[p.gun].speed ? spell.over.fire : spell.over.melee) : 1)
export const hands = (p: Player) => (charged(p) ? spell.over.reload : 1)
export function chilled(p: Player, slow: number, ticks: number) {
  if (ghost(p)) return
  p.slow = Math.max(p.chill ? p.slow : 0, slow)
  p.chill = Math.max(p.chill, ticks)
}

// Black holes. The pull grows towards the middle, fades out smoothly at the edge and goes soft in the core, so a body
// settles there instead of shooting through. Several holes add up, but never beyond the pull of one at full strength.
export const open = (z: Zone, t: number) => z.kind === HOLE && t >= z.born + spell.hole.form && t < z.until
export function well(s: Match, x: number, y: number, t = s.t, id = 0) {
  let gx = 0,
    gy = 0,
    core = 0
  for (const z of s.zones) {
    if (!open(z, t)) continue
    const dx = z.x - x,
      dy = z.y - y,
      d = Math.hypot(dx, dy),
      u = 1 - d / spell.hole.r
    if (u <= 0) continue
    const grown = Math.min(1, (t - z.born - spell.hole.form) / 12),
      force = (0.3 + 0.7 * u) * Math.min(1, u * 6) * Math.min(1, d / 40) * grown * (id && z.owner === id ? spell.hole.self : 1)
    gx += (dx / (d || 1)) * force
    gy += (dy / (d || 1)) * force
    if (d < 52) core = Math.max(core, 1 - d / 52)
  }
  const n = Math.hypot(gx, gy)
  if (n > 1) {
    gx /= n
    gy /= n
  }
  return { x: gx, y: gy, core }
}
export function tug(s: Match, p: Player, t = s.t) {
  if (!s.zones.some((z) => z.kind === HOLE)) {
    p.tugX = p.tugY = 0
    return
  }
  const g = well(s, p.x, p.y - 22, t, p.id)
  p.tugX = g.x
  p.tugY = g.y
  if (g.core && !p.dash) {
    p.dx *= 1 - 0.25 * g.core
    p.dy *= 1 - 0.25 * g.core
  }
}
// What flies past a hole bends towards it. Plain shots that reach the core are gone, explosives go off there.
export const core = (s: Match, x: number, y: number) => s.zones.find((z) => open(z, s.t) && Math.hypot(z.x - x, z.y - y) < 17)
// The fighters everybody can see and hit: a clone stands in for whoever is hidden behind it.
export function seen(s: Match) {
  const list: Player[] = []
  for (const p of s.players) {
    if (!p.hp) continue
    if (!ghost(p)) list.push(p)
    else {
      const c = s.clones.find((c) => c.id === p.id)
      if (c?.hp) list.push(c)
    }
  }
  return list
}
// The match as one fighter may know it. A hidden opponent is replaced by the clone, or by nothing at all once the clone
// is gone. The server sends this, so a changed client cannot find out either.
// A screen that two people share has both of them as viewers: each has to see their own fighter.
export function disguise(s: Match, ...viewers: number[]): Match {
  const own = (id: number) => viewers.includes(id)
  if (!s.players.some((p) => !own(p.id) && p.hp && ghost(p))) return s
  return {
    ...s,
    players: s.players.map((p) => {
      if (own(p.id) || !p.hp || !ghost(p)) return p
      const c = s.clones.find((c) => c.id === p.id)
      return c?.hp ? { ...c, spell: 0, cool: 0, casts: 0 } : { ...p, x: c?.x ?? p.x, y: c?.y ?? p.y, dx: 0, dy: 0, tugX: 0, tugY: 0, angle: 0, ground: -1, last: 0, spell: 0, cool: 0, casts: 0, veil: 1 }
    }),
    clones: s.clones.filter((c) => own(c.id)),
    events: s.events.filter((e) => !(e.type === 'ability' && e.value === PHANTOM && !own(e.owner))),
  }
}
