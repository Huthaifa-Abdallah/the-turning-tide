import { balance, BOX, FEATHER, gift, GUARD, SPARK, special, supply, TONIC, weight } from './balance.ts'
import { effect, equip, field, random, TAKE, type Item, type Match } from './model.ts'
import { stages, type Block } from './maps.ts'
import { carry, clamp, rise, slope } from './shape.ts'
import { bursts, pools, RAIL } from './weapons.ts'
import { ghost, well } from './interact.ts'
import { explode } from './blast.ts'
import { geyser, grid, TOWER, VOLCANO } from './traps.ts'
import type { Hit } from './combat.ts'

// Weapons, tonics and mystery boxes fall from the sky. The match decides when, where and what from its own seed, so
// every screen sees the same thing and a browser cannot know more than it is told.
const TOP = 64
// The first surface below a point, or nothing when there is only the drop.
export function floorAt(blocks: Block[], x: number, from: number): { y: number; i: number } | undefined {
  let y = Infinity,
    i = -1
  blocks.forEach((b, k) => {
    if (!b.w || x < b.x - b.h || x > b.x + b.w + b.h) return
    const top = b.a === undefined ? (x > b.x + 4 && x < b.x + b.w - 4 ? b.y : Infinity) : rise(b, x - 3, x + 3)[0]
    if (top >= from && top < y) {
      y = top
      i = k
    }
  })
  return i < 0 ? undefined : { y, i }
}
// A random place above ground anybody can stand on. Over a gap now and then, where the stage is mostly gap.
export function spot(s: Match, blocks: Block[]) {
  const stage = stages[s.map],
    [l, r] = stage.wide ?? [60, 1220]
  let x = 640
  for (let n = 0; n < 40; n++) {
    x = Math.round(l + random(s) * (r - l))
    const hit = floorAt(blocks, x, TOP + 50)
    if (!hit) {
      // Worth a jump into the open: still within reach of a platform on one side.
      if (stage.open && n > 3 && random(s) < 0.35 && [-150, 150].some((d) => floorAt(blocks, x + d, TOP + 50))) return { x, y: 800 }
      continue
    }
    if (s.map === VOLCANO && hit.y > geyser.surface - 40) continue
    if (s.map === TOWER && hit.y > grid.y - 20) continue
    if (hit.y < TOP + 70 || hit.y > 700) continue
    if (stage.traps.some(([a, b]) => Math.abs(a - x) < 50 && Math.abs(b - hit.y) < 40)) continue
    if (n < 24 && s.items.some((i) => Math.abs(i.x - x) < 90)) continue
    return { x, y: hit.y }
  }
  const [a, b] = stage.starts[Math.floor(random(s) * stage.starts.length)]
  return { x: a, y: b }
}
// What falls next. Everything in the pool can come at any time. What came last is only less likely.
export function roll(s: Match) {
  const pool = pools[s.rules.pool]
  if (!pool.length) return 0
  const odds = pool.map((g) => weight[g] * (s.recent.includes(g) ? supply.repeat : 1))
  let n = random(s) * odds.reduce((a, b) => a + b, 0)
  const k = odds.findIndex((v) => (n -= v) < 0),
    gun = pool[k < 0 ? 0 : k]
  s.recent = [gun, ...s.recent].slice(0, 2)
  return gun
}
export function send(s: Match, gun: number, blocks: Block[], at?: { x: number; y: number }) {
  const { x, y } = at ?? spot(s, blocks)
  const own = s.items.filter((i) => !i.delivery)
  if (own.length >= supply.most) {
    // Never a box: there are only two of them.
    const old = own.find((i) => i.gun !== BOX)
    if (old) s.items.splice(s.items.indexOf(old), 1)
  }
  s.items.push({ id: ++s.serial, x, y: TOP, gun, vx: 0, vy: 1, on: -1, born: s.t, until: 0, goal: y })
  effect(s, { x, y: TOP }, 'supply', gun, 0, 0, Math.min(800, y))
}
export function seedDrops(s: Match) {
  s.items = []
  s.recent = []
  s.boxes = 0
  s.nextDrop = supply.first
  s.nextGift = supply.gifts[0] - 120 + Math.floor(random(s) * 240)
}
// The timetable. s.t counts from the moment the round goes live, never the countdown.
function timetable(s: Match, blocks: Block[]) {
  if (s.t === s.nextDrop) {
    const gun = roll(s),
      [a, b] = supply.gap
    s.nextDrop = s.t + a + Math.floor(random(s) * (b - a + 1))
    if (gun) send(s, gun, blocks)
  }
  if (s.rules.boxes && s.boxes < supply.boxes.length && s.t === supply.boxes[s.boxes]) {
    s.boxes++
    send(s, BOX, blocks)
  }
  if (s.t === s.nextGift) {
    const [a, b] = supply.gifts
    s.nextGift = s.t + a + Math.floor(random(s) * (b - a))
    const tonic = s.rules.healing && (!s.rules.bonuses || random(s) < 0.45)
    if (tonic) send(s, TONIC, blocks)
    else if (s.rules.bonuses) send(s, [GUARD, FEATHER, SPARK][Math.floor(random(s) * 3)], blocks)
  }
}
// Falls, lands, rides on what moves, rolls down what slopes, and falls again when its ground is gone.
function fall(s: Match, a: Item, blocks: Block[], old: Block[]) {
  if (a.delivery) return true
  const g = s.zones.length ? well(s, a.x, a.y - 14) : { x: 0, y: 0 }
  if (g.x || g.y) {
    a.on = -1
    a.vx = clamp(a.vx + g.x * 0.7, -7, 7)
    a.vy = clamp(a.vy + g.y * 1.1, -7, 7)
  }
  const b = blocks[a.on]
  if (a.on >= 0 && b?.w && old[a.on]?.w) {
    ;[a.x, a.y] = carry(old[a.on], b, a.x, a.y)
    const lean = b.a === undefined || b.free ? 0 : slope(b)
    if (Math.abs(lean) > 0.2) a.x += Math.sign(lean) * 1.5
    const top = b.a === undefined ? (a.x > b.x && a.x < b.x + b.w ? b.y : Infinity) : rise(b, a.x - 3, a.x + 3)[0]
    if (Math.abs(top - a.y) < 14) a.y = top
    else a.on = -1
  } else a.on = -1
  if (a.on < 0) {
    const from = a.y
    a.vy = Math.min(supply.fall, a.vy + 0.16)
    a.vx *= 0.96
    a.x = clamp(a.x + a.vx, 30, 1250)
    a.y += a.vy
    const hit = a.vy > 0 ? floorAt(blocks, a.x, from - 1) : undefined
    if (hit && hit.y <= a.y) {
      a.y = hit.y
      a.on = hit.i
      a.vx = a.vy = 0
      // Its time on the ground starts with the first landing.
      if (!a.until) a.until = s.t + supply.life
      effect(s, a, 'landed', a.gun)
    }
  }
  if (s.map === VOLCANO && a.y > geyser.surface && a.x > 318 && a.x < 962) return false
  if (s.map === TOWER && a.y > grid.y) return false
  return a.y < 770 && (!a.until || s.t < a.until)
}
function claim(s: Match, a: Item, buttons: Map<number, number>) {
  const reach = a.on < 0 && !a.delivery ? 58 : 49
  let best = Infinity,
    win
  for (let j = 0; j < s.players.length; j++) {
    const p = s.players[(s.t + s.round + j) % s.players.length]
    if (
      !p.hp ||
      ghost(p) ||
      !(buttons.get(p.id)! & TAKE) ||
      p.wind ||
      p.burst ||
      p.active ||
      (a.gun === TONIC && p.hp >= balance.hp) ||
      (a.gun !== BOX && (a.gun === p.bonus || a.gun === p.gun)) ||
      (a.gun > 0 && p.gun === RAIL)
    )
      continue
    const d = (p.x - a.x) ** 2 + (p.y - a.y) ** 2
    if (d <= reach ** 2 && d < best) {
      best = d
      win = p
    }
  }
  return win
}
type Taker = Match['players'][number]
function heal(s: Match, p: Taker, n: number) {
  const hp = Math.min(n, balance.hp - p.hp)
  p.hp += hp
  effect(s, p, 'heal', hp, p.id)
}
function take(s: Match, p: Taker, gun: number) {
  equip(p, gun, s.t)
  p.cd = Math.max(p.cd, 8)
}
// The content is drawn now, not when the box fell. Nobody can know it before, not even the match.
function unbox(s: Match, p: Taker, blocks: Block[], hits: Hit[]) {
  const r = supply.reward,
    pool = pools[s.rules.pool],
    guns = special.filter((g) => pool.includes(g) && g !== p.gun)
  let n = random(s) * (r.weapon + r.heal + r.trap)
  p.boxes++
  const kind = (n -= r.weapon) < 0 ? 0 : (n -= r.heal) < 0 ? 1 : 2
  if (kind === 2) {
    effect(s, p, 'box', 0, p.id)
    explode(s, p.x, p.y - 20, bursts.trap, 0, 'Mystery Box', 4, blocks, hits)
  } else if (kind === 1 || !guns.length || p.gun === RAIL) {
    effect(s, p, 'box', -1, p.id)
    heal(s, p, supply.heal)
  } else {
    const gun = guns[Math.floor(random(s) * guns.length)]
    effect(s, p, 'box', gun, p.id)
    take(s, p, gun)
  }
}
export function pickups(s: Match, buttons: Map<number, number>, blocks: Block[] = field(s), old = blocks, hits: Hit[] = []) {
  timetable(s, blocks)
  s.items = s.items.filter((a) => {
    if (!fall(s, a, blocks, old)) return false
    const p = claim(s, a, buttons)
    if (!p) return true
    buttons.delete(p.id)
    if (a.gun === BOX) unbox(s, p, blocks, hits)
    else if (a.gun === TONIC) heal(s, p, balance.tonic)
    else if (a.gun < 0) {
      p.bonus = a.gun
      p.shield = a.gun === GUARD ? balance.shield : 0
      p.bonusUntil = s.t + gift(a.gun).life
      effect(s, p, 'power', a.gun, p.id)
    } else {
      take(s, p, a.gun)
      effect(s, p, 'item', a.gun, p.id)
    }
    return false
  })
}
