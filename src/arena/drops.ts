import { balance, TONIC, GUARD, FEATHER, SPARK, gift } from './balance.ts'
import { effect, equip, field, random, TAKE, type Match, type Item } from './model.ts'
import { perch, stages } from './maps.ts'
import { carry, flat } from './shape.ts'
import { pools } from './weapons.ts'
import type { Block } from './maps.ts'

function draw(s: Match, bag: number[], choices: number[]) {
  if (!bag.length) {
    bag.push(...choices)
    if (s.rules.party)
      for (let i = bag.length - 1; i > 0; i--) {
        const j = Math.floor(random(s) * (i + 1))
        ;[bag[i], bag[j]] = [bag[j], bag[i]]
      }
  }
  return bag.shift()!
}
function contents(s: Match) {
  const w = pools[s.rules.pool],
    live = s.items.filter((i) => i.wait <= balance.dropWarning)
  const needWeapon = w.length && !live.some((a) => a.gun > 0)
  const health = !needWeapon && s.rules.healing && !live.some((a) => a.gun === TONIC)
  const boost = !needWeapon && s.rules.bonuses && !live.some((a) => a.gun < TONIC)
  const n = s.dropCount++
  if (boost && (!w.length || n % 4 === 2))
    return [GUARD, FEATHER, SPARK][s.rules.party ? Math.floor(random(s) * 3) : Math.floor(n / 4) % 3]
  if (health && (!w.length || n % 4 === 1)) return TONIC
  if (!w.length) return 0
  let k = draw(s, s.deck, w)
  if (k === s.lastDrop && s.deck.length) {
    s.deck.push(k)
    k = s.deck.shift()!
  }
  s.lastDrop = k
  return k
}
export function safe(s: Match, x: number, y: number, except?: Item) {
  const blocks = field(s)
  return (
    !(s.map === 4 && s.moment && x === (s.moment.side ? 1202 : 78) && y === 430) &&
    perch(s.map, blocks, x, y) &&
    !blocks.some((a) => {
      if (!a.w || a.kind === 'swing') return false
      const b = flat(a, x)
      return x > b.x - 22 && x < b.x + b.w + 22 && b.y < y && b.y + b.h > y - 62
    }) &&
    !(s.rules.hazards && stages[s.map].traps.some(([tx, ty]) => Math.abs(tx - x) < 54 && Math.abs(ty - y) < 65)) &&
    !s.players.some((p) => p.hp && Math.hypot(x - p.x, y - p.y) < 76) &&
    !s.monsters.some((m) => Math.hypot(x - m.x, y - m.y) < 74) &&
    !s.items.some((i) => i !== except && i.gun && Math.hypot(i.x - x, i.y - y) < 130)
  )
}
function preview(s: Match, a: Item) {
  const spots = stages[s.map].items
  for (let i = 0; i < spots.length; i++) {
    const k = draw(
        s,
        s.bag,
        spots.map((_, j) => (j + s.round - 1) % spots.length),
      ),
      [x, y] = spots[k]
    if (s.locks[k] > s.t || !safe(s, x, y, a)) continue
    const gun = a.gun || contents(s)
    if (!gun) break
    Object.assign(a, { x, y, gun, spot: k, born: s.t, wait: balance.dropWarning })
    s.locks[k] = s.t + balance.dropLock
    return
  }
  a.wait = balance.dropWarning + 30
}
export function seedDrops(s: Match) {
  s.items = []
  s.bag = []
  s.deck = []
  s.locks = []
  s.dropCount = s.lastDrop = 0
  const count = s.players.filter((p) => p.hp).length
  const limit = pools[s.rules.pool].length ? Math.min(4, count) : Number(s.rules.healing) + Number(s.rules.bonuses)
  for (let i = 0; i < limit; i++) {
    const a = { x: 0, y: 0, gun: 0, wait: 0 }
    s.items.push(a)
    preview(s, a)
  }
}
// Pads ride on hanging platforms, and a pad whose ground has broken away is given up.
function follow(s: Match, item: Item, blocks: Block[]) {
  if (item.spot === undefined || item.delivery) return true
  const stage = stages[s.map],
    [x, y] = stage.items[item.spot]
  if (stage.sky?.some(([a, b]) => a === x && b === y)) return true
  const i = stage.blocks.findIndex((b) => b.kind === 'swing' && b.y === y && x > b.x && x < b.x + b.w)
  if (i >= 0) [item.x, item.y] = carry(stage.blocks[i], blocks[i], x, y)
  return i >= 0 || !stage.blocks.some((b) => b.kind === 'frost') || perch(s.map, blocks, x, y)
}
export function pickups(s: Match, buttons: Map<number, number>, blocks: Block[] = field(s)) {
  for (const item of s.items) {
    if (item.delivery && !item.gun) continue
    if (!item.delivery && item.gun && item.born !== undefined && s.t - item.born >= balance.dropLife) {
      item.gun = 0
      item.wait = balance.dropWarning + 1
    }
    if (item.gun && !follow(s, item, blocks)) {
      item.gun = 0
      item.wait = balance.dropWarning + 40
    }
    if (item.wait) {
      if (--item.wait === balance.dropWarning) preview(s, item)
      else if (!item.wait && item.spot !== undefined && !safe(s, ...stages[s.map].items[item.spot], item)) preview(s, item)
      continue
    }
    if (!item.gun) continue
    let best = Infinity,
      win
    for (let j = 0; j < s.players.length; j++) {
      const p = s.players[(s.t + s.round + j) % s.players.length]
      if (
        !p.hp ||
        !(buttons.get(p.id)! & TAKE) ||
        p.wind ||
        p.burst ||
        p.active ||
        (item.gun === TONIC && p.hp >= balance.hp) ||
        item.gun === p.bonus ||
        item.gun === p.gun
      )
        continue
      const d = (p.x - item.x) ** 2 + (p.y - item.y) ** 2
      if (d <= 49 ** 2 && d < best) {
        best = d
        win = p
      }
    }
    if (!win) continue
    buttons.delete(win.id)
    if (item.gun === TONIC) {
      const hp = Math.min(balance.tonic, balance.hp - win.hp)
      win.hp += hp
      effect(s, win, 'heal', hp)
    } else if (item.gun < 0) {
      win.bonus = item.gun
      win.shield = item.gun === GUARD ? balance.shield : 0
      win.bonusUntil = s.t + gift(item.gun).life
      effect(s, win, 'power', item.gun)
    } else {
      equip(win, item.gun, s.t)
      win.cd = Math.max(win.cd, 8)
      effect(s, win, 'item', item.gun)
    }
    item.wait = (item.gun === TONIC ? 660 : 360) + (s.rules.party ? Math.floor(random(s) * 150) : 0)
    item.gun = 0
  }
}
