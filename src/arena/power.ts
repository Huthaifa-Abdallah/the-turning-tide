import { blocksRay } from './strike.ts'
import { effect, ABILITY, JUMP, L, R, type Match, type Player, type Zone } from './model.ts'
import type { Hit } from './combat.ts'
import { stops, type Block } from './maps.ts'
import { cast, holds } from './shape.ts'
import { breakable } from './combat.ts'
import { balance } from './balance.ts'
import { blastBodies } from './rigid.ts'

// One ability per courier, in the same order as the skins. Every one is announced before it can hurt.
export const EMBER = 0,
  SLAM = 1,
  ORB = 2,
  BUBBLE = 3,
  HOOK = 4,
  ICE = 5
export const abilities = [
  { name: 'Ember Dash', cool: 420, tip: 'Dash and leave burning embers behind you' },
  { name: 'Forge Slam', cool: 480, tip: 'Leap, then crash down. Breaks crates' },
  { name: 'Sunburst', cool: 480, tip: 'Send out a small sun. Press again to set it off' },
  { name: 'Slow Tide', cool: 600, tip: 'A bubble that slows enemy shots' },
  { name: 'Grapple', cool: 300, tip: 'Pull yourself to a platform or pickup' },
  { name: 'Ice Step', cool: 480, tip: 'Raise an ice platform that blocks shots' },
] as const
export const reach = {
  ember: 24,
  emberLife: 110,
  emberArm: 14,
  slam: 118,
  orb: 92,
  orbLife: 105,
  fuse: 11,
  bubble: 104,
  bubbleLife: 210,
  slow: 0.28,
  hook: 360,
  ice: 122,
  iceRise: 92,
  iceLife: 270,
} as const

const zone = (s: Match, p: Player, x: number, y: number, life: number): Zone => ({
  id: ++s.serial,
  owner: p.id,
  slot: p.slot,
  kind: p.skin,
  x,
  y,
  born: s.t,
  until: s.t + life,
  vx: 0,
  vy: 0,
  fuse: 0,
})
// Runs before movement. The same code runs in the browser for the local player, so it only touches
// the fighter and that fighter's own zones.
export function invoke(s: Match, p: Player, pressed: number, angle: number, bits: number, blocks: Block[]) {
  if (p.cool) p.cool--
  if (!s.rules.abilities) return
  const press = pressed & ABILITY && !p.stun
  if (press && p.skin === ORB) {
    const orb = s.zones.find((z) => z.owner === p.id && z.kind === ORB && !z.fuse)
    if (orb) {
      orb.fuse = reach.fuse
      return
    }
  }
  if (press && !p.cool && !p.cast) {
    p.cool = abilities[p.skin].cool
    const face = Number(!!(bits & R)) - Number(!!(bits & L)) || Math.sign(Math.cos(angle)) || 1
    switch (p.skin) {
      case EMBER:
        p.cast = p.dash = 12
        p.rest = Math.max(p.rest, 24)
        p.dx = 16 * face
        break
      case SLAM:
        p.cast = 100
        p.dash = p.wind = p.burst = 0
        break
      case ORB: {
        const z = zone(s, p, p.x + Math.cos(angle) * 26, p.y - 24 + Math.sin(angle) * 26, reach.orbLife)
        z.vx = Math.cos(angle) * 5.4
        z.vy = Math.sin(angle) * 5.4
        s.zones.push(z)
        break
      }
      case BUBBLE:
        s.zones.push(zone(s, p, p.x, p.y - 26, reach.bubbleLife))
        break
      case HOOK: {
        const spot = anchor(s, p, angle, blocks)
        p.hookX = Math.round(spot.x)
        p.hookY = Math.round(spot.y)
        if (spot.hit) p.cast = 34
        else p.cool = 40
        break
      }
      case ICE: {
        const grounded = p.ground >= 0
        s.zones = s.zones.filter((z) => z.owner !== p.id || z.kind !== ICE)
        const z = zone(s, p, Math.max(66, Math.min(1214, p.x)), grounded ? p.y : p.y + 5, reach.iceLife)
        z.fuse = grounded ? 1 : 0
        s.zones.push(z)
        break
      }
    }
    effect(s, p, 'ability', p.skin, p.id, angle)
  }
  if (!p.cast) return
  p.cast--
  if (p.skin === EMBER && p.cast % 3 === 2) s.zones.push(zone(s, p, p.x, p.y, reach.emberLife))
  if (p.skin === SLAM) {
    p.dx *= 0.8
    if (p.cast > 84) p.dy = -6.4
    else if (p.cast > 78) p.dy = 0
    else p.dy = 15
  }
  if (p.skin === HOOK) {
    const dx = p.hookX - p.x,
      dy = p.hookY - (p.y - 24),
      d = Math.hypot(dx, dy)
    if (d < 24 || pressed & JUMP) {
      p.cast = 0
      p.dy = -8
      p.air = true
    } else {
      p.dash = 0
      p.dx = (dx / d) * 15
      p.dy = (dy / d) * 15
      p.ground = -1
      p.grace = 0
      if (dy > 0) p.fall = 2
    }
  }
}
// Runs after movement, once the landing or the wall is known. Hits are left out in the browser.
export function land(s: Match, p: Player, fromX: number, fromY: number, blocks: Block[], hits?: Hit[]) {
  if (!p.cast) return
  if (p.skin === HOOK && Math.hypot(p.x - fromX, p.y - fromY) < 2) p.cast = 0
  if (p.skin !== SLAM || p.ground < 0 || p.cast > 78) return
  p.cast = 0
  p.land = 5
  p.cd = Math.max(p.cd, 16)
  effect(s, p, 'slam', reach.slam, p.id)
  if (!hits) return
  for (const a of [...s.players, ...s.monsters]) {
    if (a === p || !a.hp || ('warn' in a && a.warn)) continue
    const dx = a.x - p.x,
      dy = a.y - p.y
    if (Math.abs(dx) > reach.slam || Math.abs(dy) > 34) continue
    if (blocksRay(blocks, p.x, p.y - 22, dx, dy)) continue
    hits.push({ target: a, source: p.id, amount: 30, kick: (Math.sign(dx) || 1) * 8, cause: 'Forge Slam', pop: 8 })
  }
  blocks.forEach((b, i) => {
    if ((b.kind !== 'crate' && b.kind !== 'frost') || !b.w || s.broken.includes(i)) return
    const gap = Math.max(0, Math.abs(b.x + b.w / 2 - p.x) - (b.kind === 'frost' ? b.w / 2 : 0))
    if (gap > reach.slam || p.y < b.y - 6 || p.y > b.y + b.h + 34) return
    // A tower loses what is under the blow. The rest is thrown about.
    breakable(s, b, i, b.free ? 45 : b.kind === 'frost' ? 60 : balance.crate, -1, b.x + b.w / 2, b.y, 1.57, p.id)
  })
  blastBodies(s, p.x, p.y, reach.slam, 7, p.id)
}
function anchor(s: Match, p: Player, angle: number, blocks: Block[]) {
  const x = p.x,
    y = p.y - 24,
    cx = Math.cos(angle),
    cy = Math.sin(angle)
  let far: number = reach.hook,
    hit = false
  // Step along the rope so ledges, which let shots through, still catch it.
  for (let d = 30; d < far; d += 4) {
    const px = x + cx * d,
      py = y + cy * d
    if (px < 14 || px > 1266 || py < 90) {
      far = d
      hit = true
      break
    }
    if (blocks.some((b) => holds(b, px, py))) {
      far = d
      hit = true
      break
    }
  }
  let best = { x: x + cx * far, y: y + cy * far, hit }
  let near = far
  for (const a of s.items) {
    if (!a.gun || a.wait) continue
    const along = (a.x - x) * cx + (a.y - 24 - y) * cy,
      off = Math.abs((a.x - x) * cy - (a.y - 24 - y) * cx)
    if (along > 40 && along < near && off < 40) {
      near = along
      best = { x: a.x, y: a.y - 26, hit: true }
    }
  }
  return best
}
// The server owns what zones do to other players.
export function zones(s: Match, blocks: Block[], hits: Hit[]) {
  const burned = new Set<number>()
  s.zones = s.zones.filter((z) => {
    const age = s.t - z.born
    if (z.kind === EMBER && age >= reach.emberArm && (s.t + z.owner) % 15 === 0)
      for (const a of [...s.players, ...s.monsters]) {
        if (a.id === z.owner || !a.hp || burned.has(a.id) || ('warn' in a && a.warn)) continue
        if (Math.abs(a.x - z.x) > reach.ember + 10 || a.y < z.y - 34 || a.y > z.y + 30) continue
        burned.add(a.id)
        hits.push({ target: a, source: z.owner, amount: 8, kick: 0, cause: 'Embers' })
      }
    if (z.kind === ORB) {
      const px = z.x + z.vx,
        py = z.y + z.vy
      if (blocks.some((b) => stops(b) && holds(b, px, py, 8)))
        z.vx = z.vy = 0
      else if (!z.fuse) {
        z.x = Math.max(12, Math.min(1268, px))
        z.y = Math.max(70, Math.min(700, py))
      }
      if (!z.fuse && s.t >= z.until - reach.fuse) z.fuse = reach.fuse
      if (z.fuse && !--z.fuse) {
        burst(s, z, blocks, hits)
        return false
      }
      return true
    }
    return s.t < z.until
  })
}
function burst(s: Match, z: Zone, blocks: Block[], hits: Hit[]) {
  effect(s, z, 'blast', reach.orb, z.owner)
  blastBodies(s, z.x, z.y, reach.orb, 8, z.owner)
  blocks.forEach((b, i) => {
    if ((b.free || b.kind === 'frost') && b.w && cast(b, b, z.x, z.y, 0.01, 0.01, reach.orb * 0.6) !== Infinity) breakable(s, b, i, 34, -1, z.x, z.y, 0, z.owner)
  })
  for (const a of [...s.players, ...s.monsters]) {
    if (!a.hp || ('warn' in a && a.warn)) continue
    const dx = a.x - z.x,
      dy = a.y - 24 - z.y
    if (Math.hypot(dx, dy) > reach.orb + 12 || blocksRay(blocks, z.x, z.y, dx, dy)) continue
    // The owner rides the blast without being hurt by it.
    if (a.id === z.owner && 'slot' in a) {
      a.dx = Math.max(-11, Math.min(11, a.dx + Math.sign(dx) * 6))
      a.dy = -12
      a.ground = -1
      continue
    }
    hits.push({
      target: a,
      source: z.owner,
      amount: 34,
      kick: (Math.sign(dx) || 1) * 8,
      cause: 'Sunburst',
      pop: 6,
      angle: Math.atan2(dy, dx),
    })
  }
}
// Shots crossing somebody else's bubble slow down.
export const drag = (s: Match, x: number, y: number, owner: number) =>
  s.zones.some((z) => z.kind === BUBBLE && z.owner !== owner && Math.hypot(z.x - x, z.y - y) < reach.bubble)
    ? reach.slow
    : 1
// Ice slots sit at fixed indices, so a fighter's ground index stays valid when one appears or melts.
export function ice(list: Zone[], t: number): Block[] {
  return [0, 1, 2, 3, 4].map((slot) => {
    const z = list.find((z) => z.kind === ICE && z.slot === slot)
    if (!z || t < z.born || t >= z.until) return { x: 0, y: -999, w: 0, h: 14, kind: 'ice', dx: 0, dy: 0 }
    const u = z.fuse ? Math.min(1, (t - z.born) / 22) : 0
    return {
      x: z.x - reach.ice / 2,
      y: z.y - reach.iceRise * u * (2 - u),
      w: reach.ice,
      h: 14,
      kind: 'ice',
      dx: 0,
      dy: 0,
    }
  })
}
