import { blocksRay, ray } from './strike.ts'
import { effect, equip, ABILITY, FALLBACK, FIRE, JUMP, L, R, TAKE, type Match, type Player, type Zone } from './model.ts'
import type { Hit } from './combat.ts'
import { breakable } from './combat.ts'
import { stages, stops, type Block } from './maps.ts'
import { clamp, holds } from './shape.ts'
import { balance, BUBBLE, EMBER, FROST, HOLE, HOOK, ORB, OVER, PHANTOM, PRISM, SHIELD, SLAM, spell } from './balance.ts'
import { blastBodies, shove } from './rigid.ts'
import { ghost, open, seen, well } from './interact.ts'
import { BALL, RAIL, weapons } from './weapons.ts'
export { BUBBLE, EMBER, FROST, HOLE, HOOK, ORB, OVER, PHANTOM, PRISM, SHIELD, SLAM } from './balance.ts'

// The abilities, by number. Each courier brings one along and the lobby lets anyone choose another. All of them share
// one cooldown, counted from the moment they start. A press that cannot work costs nothing.
export const abilities = [
  { name: 'Aegis Shield', life: spell.shield.life, color: '#6fc8ff', tip: 'Takes half of every blow for 7 seconds. You hit 20% softer' },
  { name: 'Ricochet Orb', life: 0, color: '#8ff0ff', tip: 'Bounces up to three times, then explodes' },
  { name: 'Phantom Double', life: spell.phantom.life, color: '#c9b6ff', tip: 'Leave a double behind and vanish for 4 seconds' },
  { name: 'Singularity', life: 0, color: '#a77bff', tip: 'A black hole at the crosshair pulls everything in' },
  { name: 'Frost Construct', life: 0, color: '#a8ecff', tip: 'Aim down for a platform, sideways for a wall' },
  { name: 'Overcharge', life: spell.over.life, color: '#ff9a4d', tip: 'Much faster for 4 seconds, but hits hurt more' },
  { name: 'Prism Railgun', life: spell.prism.life, color: '#f0a8ff', tip: 'Three shots that bounce and pierce' },
  { name: 'Ember Dash', life: 0, color: '#ff8a4a', tip: 'Dash and leave burning embers behind you' },
  { name: 'Forge Slam', life: 0, color: '#ffc15d', tip: 'Leap, then crash down. Breaks crates' },
  { name: 'Slow Tide', life: 0, color: '#68d8d0', tip: 'A bubble that slows enemy shots' },
  { name: 'Grapple', life: 0, color: '#9fe08a', tip: 'Pull yourself to a platform or pickup' },
] as const
export const reach = {
  ember: 24,
  emberLife: 110,
  emberArm: 14,
  slam: 118,
  bubble: 104,
  bubbleLife: 300,
  slow: 0.28,
  hook: 360,
} as const

const zone = (s: Match, p: Player, x: number, y: number, life: number, fuse = 0): Zone => ({
  id: ++s.serial,
  owner: p.id,
  slot: p.slot,
  kind: p.kit,
  x: Math.round(x * 10) / 10,
  y: Math.round(y * 10) / 10,
  born: s.t,
  until: s.t + life,
  vx: 0,
  vy: 0,
  fuse,
  hp: p.kit === FROST ? spell.frost.hp : 0,
})
// Where the black hole opens: at the crosshair, or in front of whatever stands in between.
export function target(p: Player, angle: number, far = 260, blocks: Block[]) {
  const y = p.y - 24,
    want = clamp(far, 60, spell.hole.reach),
    { dist, index } = ray(blocks, p.x, y, angle, want, 10),
    d = index < 0 ? want : Math.max(20, dist - 8)
  return { x: clamp(p.x + Math.cos(angle) * d, 40, 1240), y: clamp(y + Math.sin(angle) * d, 120, 680) }
}
// Where ice may stand. Aiming down gives a platform, anything else a wall. Nothing comes back when there is no room.
export function site(s: Match, p: Player, angle: number, blocks: Block[]) {
  const f = spell.frost
  if (Math.sin(angle) > 0.62) {
    const grounded = p.ground >= 0
    return { mode: grounded ? 1 : 0, x: clamp(p.x, f.w / 2 + 2, 1278 - f.w / 2), y: grounded ? p.y : Math.min(700, p.y + 5), h: f.h }
  }
  const face = Math.cos(angle) < 0 ? -1 : 1
  // Down to the ground if it is close, so nobody slips under it.
  const under = ray(blocks, p.x + face * 44, p.y - 12, Math.PI / 2, 74),
    foot = p.ground >= 0 ? p.y : under.index >= 0 ? p.y - 12 + under.dist : p.y + 16
  for (let d = 42; d <= 106; d += 8) {
    const x = p.x + face * d
    if (x < 20 || x > 1260) break
    for (const h of [f.tall, 88, 64]) {
      const box: Block = { x: x - f.wall / 2, y: foot - h, w: f.wall, h: h - 1, kind: 'ice', dx: 0, dy: 0 }
      if (s.players.some((a) => a.hp && Math.abs(a.x - x) < f.wall / 2 + 17 && a.y > box.y - 2 && a.y - 46 < foot)) break
      if (s.monsters.some((a) => a.hp && Math.abs(a.x - x) < f.wall / 2 + 20 && a.y > box.y && a.y - 46 < foot)) break
      if (!blocks.some((b) => b.w && stops(b) && crosses(b, box))) return { mode: 2, x, y: foot, h }
    }
    // A wall stands in the way. Nothing may appear behind it.
    if (blocksRay(blocks, p.x, p.y - 22, face * (d + 8), 0)) break
  }
}
function crosses(b: Block, a: Block) {
  if (b.a === undefined) return b.x < a.x + a.w && b.x + b.w > a.x && b.y < a.y + a.h && b.y + b.h > a.y
  for (let i = 0; i <= 4; i++) for (const x of [a.x, a.x + a.w / 2, a.x + a.w]) if (holds(b, x, a.y + (a.h * i) / 4)) return true
  return false
}
// Runs before movement. The same code runs in the browser for the local player, so it only touches
// the fighter and that fighter's own things.
export function invoke(s: Match, p: Player, pressed: number, angle: number, bits: number, blocks: Block[], far?: number) {
  if (p.cool) p.cool--
  if (!s.rules.abilities) return
  if (p.spell) {
    p.spell--
    const early = p.kit === PHANTOM && p.spell < spell.phantom.life - 12 && pressed & (ABILITY | FIRE)
    // The railgun stays until the shot that is being charged has left.
    if (p.kit === PRISM && ((!p.spell && !p.wind) || p.gun !== RAIL || (!p.ammo && !p.wind))) finish(s, p)
    else if (p.kit === PRISM && !p.spell) p.spell = 1
    else if (!p.spell || early) finish(s, p)
    if (early) return
  }
  if (pressed & ABILITY && !p.stun && !p.cool && !p.cast && !p.spell) {
    if (!start(s, p, angle, bits, blocks, far)) return
    p.cool = spell.cool
    p.casts++
    effect(s, p, 'ability', p.kit, p.id, angle)
  }
  if (!p.cast) return
  p.cast--
  if (p.kit === EMBER && p.cast % 3 === 2) s.zones.push(zone(s, p, p.x, p.y, reach.emberLife))
  if (p.kit === SLAM) {
    p.dx *= 0.8
    if (p.cast > 84) p.dy = -6.4
    else if (p.cast > 78) p.dy = 0
    else p.dy = 15
  }
  if (p.kit === HOOK) {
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
// Says whether it worked.
function start(s: Match, p: Player, angle: number, bits: number, blocks: Block[], far?: number) {
  const face = Number(!!(bits & R)) - Number(!!(bits & L)) || Math.sign(Math.cos(angle)) || 1
  switch (p.kit) {
    case SHIELD:
      p.spell = spell.shield.life
      return true
    case OVER:
      p.spell = spell.over.life
      return true
    case PHANTOM:
      p.spell = spell.phantom.life
      p.wind = p.burst = p.active = p.queued = 0
      s.clones = s.clones.filter((c) => c.id !== p.id)
      s.clones.push({ ...p, spell: 0, cool: 0, struck: [], kept: [...p.kept], last: 0, buffer: 0 })
      return true
    case PRISM:
      if (p.active || p.burst) return false
      equip(p, RAIL, s.t)
      p.until = s.t + spell.prism.life + 60
      p.cd = 8
      p.spell = spell.prism.life
      return true
    case ORB: {
      const w = weapons[BALL],
        { dist } = ray(blocks, p.x, p.y - 24, angle, 24, w.r)
      if (s.bullets.length >= 110) return false
      s.bullets.push({
        id: ++s.serial,
        owner: p.id,
        gun: BALL,
        x: p.x + Math.cos(angle) * Math.max(0, dist - 1),
        y: p.y - 24 + Math.sin(angle) * Math.max(0, dist - 1),
        vx: Math.cos(angle) * spell.orb.speed,
        vy: Math.sin(angle) * spell.orb.speed,
        left: w.range,
        born: s.t,
        state: 0,
        last: -1,
      })
      return true
    }
    case HOLE: {
      const at = target(p, angle, far, blocks)
      s.zones = s.zones.filter((z) => z.owner !== p.id || z.kind !== HOLE)
      s.zones.push(zone(s, p, at.x, at.y, spell.hole.form + spell.hole.life))
      return true
    }
    case FROST: {
      const at = site(s, p, angle, blocks)
      if (!at) return false
      s.zones = s.zones.filter((z) => z.owner !== p.id || z.kind !== FROST)
      const z = zone(s, p, at.x, at.y, spell.frost.life, at.mode)
      z.vy = at.h
      s.zones.push(z)
      return true
    }
    case EMBER:
      p.cast = p.dash = 12
      p.rest = Math.max(p.rest, 24)
      p.dx = 16 * face
      return true
    case SLAM:
      p.cast = 100
      p.dash = p.wind = p.burst = 0
      return true
    case BUBBLE:
      s.zones.push(zone(s, p, p.x, p.y - 26, reach.bubbleLife))
      return true
    case HOOK: {
      const spot = anchor(s, p, angle, blocks)
      if (!spot.hit) return false
      p.hookX = Math.round(spot.x)
      p.hookY = Math.round(spot.y)
      p.cast = 34
      return true
    }
  }
  return false
}
// Ends whatever lasts on the fighter.
export function finish(s: Match, p: Player) {
  p.spell = 0
  if (p.kit === PRISM && p.gun === RAIL) equip(p, 0, s.t)
  if (p.kit === PHANTOM) {
    const c = s.clones.find((c) => c.id === p.id)
    if (c?.hp) effect(s, c, 'poof', 0, p.id)
    s.clones = s.clones.filter((c) => c.id !== p.id)
    effect(s, p, 'poof', 1, p.id)
  }
}
// What a hidden fighter may press. Attacks and pickups would give invisible, untouchable blows.
export const muted = (p: Player, bits: number) => (ghost(p) ? bits & ~(FIRE | TAKE | FALLBACK) : bits)
// Runs after movement, once the landing or the wall is known. Hits are left out in the browser.
export function land(s: Match, p: Player, fromX: number, fromY: number, blocks: Block[], hits?: Hit[]) {
  if (!p.cast) return
  if (p.kit === HOOK && Math.hypot(p.x - fromX, p.y - fromY) < 2) p.cast = 0
  if (p.kit !== SLAM || p.ground < 0 || p.cast > 78) return
  p.cast = 0
  p.land = 5
  p.cd = Math.max(p.cd, 16)
  effect(s, p, 'slam', reach.slam, p.id)
  if (!hits) return
  for (const a of [...seen(s), ...s.monsters]) {
    if (a === p || !a.hp || ('warn' in a && a.warn)) continue
    const dx = a.x - p.x,
      dy = a.y - p.y
    if (Math.abs(dx) > reach.slam || Math.abs(dy) > 34) continue
    if (blocksRay(blocks, p.x, p.y - 22, dx, dy)) continue
    hits.push({ target: a, source: p.id, amount: 30, kick: (Math.sign(dx) || 1) * 8, cause: 'Forge Slam', pop: 8 })
  }
  blocks.forEach((b, i) => {
    if ((b.kind !== 'crate' && b.kind !== 'frost' && b.kind !== 'ice') || !b.w || s.broken.includes(i)) return
    const gap = Math.max(0, Math.abs(b.x + b.w / 2 - p.x) - (b.kind === 'frost' ? b.w / 2 : 0))
    if (gap > reach.slam || p.y < b.y - 6 || p.y > b.y + b.h + 34) return
    // A tower loses what is under the blow. The rest is thrown about.
    breakable(s, b, i, b.free ? 45 : b.kind === 'crate' ? balance.crate : 60, -1, b.x + b.w / 2, b.y, 1.57, p.id)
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
      for (const a of [...seen(s), ...s.monsters]) {
        if (a.id === z.owner || !a.hp || burned.has(a.id) || ('warn' in a && a.warn)) continue
        if (Math.abs(a.x - z.x) > reach.ember + 10 || a.y < z.y - 34 || a.y > z.y + 30) continue
        burned.add(a.id)
        hits.push({ target: a, source: z.owner, amount: 8, kick: 0, cause: 'Embers' })
      }
    if (z.kind === HOLE) {
      if (open(z, s.t) && s.t % 3 === 0)
        for (const b of s.bodies) {
          const g = well(s, b.x, b.y)
          if (g.x || g.y) shove(s, b.i, b.x, b.y, g.x * 2, g.y * 2.6, z.owner)
        }
      if (s.t >= z.until) {
        collapse(s, z, hits)
        return false
      }
    }
    if (z.kind === FROST && (z.hp <= 0 || s.t >= z.until)) {
      effect(s, { x: z.x, y: z.fuse === 2 ? z.y - z.vy / 2 : z.y - (z.fuse ? spell.frost.rise : 0) }, 'melt', z.fuse, z.owner, 0, z.hp <= 0 ? 1 : 0)
      return false
    }
    return s.t < z.until
  })
}
function collapse(s: Match, z: Zone, hits: Hit[]) {
  effect(s, z, 'collapse', spell.hole.r, z.owner)
  blastBodies(s, z.x, z.y, 130, 6, z.owner)
  for (const a of [...seen(s), ...s.monsters]) {
    if (!a.hp || ('warn' in a && a.warn)) continue
    const dx = a.x - z.x,
      dy = a.y - 22 - z.y,
      d = Math.hypot(dx, dy)
    if (d < 88) hits.push({ target: a, source: z.owner, amount: spell.hole.crush, kick: (Math.sign(dx) || 1) * 7, pop: 6, cause: 'Singularity', angle: Math.atan2(dy, dx), fling: 8 })
  }
}
// Shots crossing somebody else's bubble slow down.
export const drag = (s: Match, x: number, y: number, owner: number) =>
  s.zones.some((z) => z.kind === BUBBLE && z.owner !== owner && Math.hypot(z.x - x, z.y - y) < reach.bubble)
    ? reach.slow
    : 1
// Ice slots sit at fixed indices, so a fighter's ground index stays valid when one appears or melts.
export function ice(list: Zone[], t: number): Block[] {
  const f = spell.frost
  return [0, 1, 2, 3, 4].map((slot) => {
    const z = list.find((z) => z.kind === FROST && z.slot === slot)
    if (!z || t < z.born || t >= z.until || z.hp <= 0) return { x: 0, y: -999, w: 0, h: f.h, kind: 'ice', dx: 0, dy: 0 }
    if (z.fuse === 2) return { x: z.x - f.wall / 2, y: z.y - z.vy, w: f.wall, h: z.vy - 1, kind: 'ice', dx: 0, dy: 0, firm: true }
    const u = z.fuse ? Math.min(1, (t - z.born) / 22) : 0
    return { x: z.x - f.w / 2, y: z.y - f.rise * u * (2 - u), w: f.w, h: f.h, kind: 'ice', dx: 0, dy: 0 }
  })
}
// A blow against ice somebody built. The index counts on from the blocks of the stage.
export function chipIce(s: Match, i: number, d: number, x: number, y: number, angle: number, by: number) {
  const slot = i - stages[s.map].blocks.length,
    z = s.zones.find((z) => z.kind === FROST && z.slot === slot)
  if (!z) return
  z.hp -= d
  effect(s, { x, y }, 'crack', i, by, angle, Math.min(99, d))
}
