import { ends } from './combat.ts'
import { HOLE, HOOK, FROST, PHANTOM, TONIC } from './balance.ts'
import { stages } from './maps.ts'
import type { Match } from './model.ts'
import { clamp } from './move.ts'
import { suits, muzzle } from './figure.ts'
import { recoil, type Body } from './rig.ts'
import { view as look } from './palette.ts'
import { density, fine } from './quality.ts'
import { call } from './calls.ts'
import { ghost } from './interact.ts'
import { BOW, LAUNCHER, MINI, RAIL, RPG, SNOW, weapons } from './weapons.ts'
import { bit, CASE, DROPLET, dust, glow, GLOW, IMPLODE, jolt, PIXEL, pick, PUFF, push, RING, SHARD, SPARK_LINE, STAR, TAIL, type Bit, type Corpse, type Fx, type Show } from './show.ts'

// What every event of a match looks like. Nothing in here can change the match. Lengths follow one plan: a flash under
// 80 ms, the main burst under 300, shockwaves under 350, secondary pieces under 700 and the last fragments under 900.
const { pierce: PIERCE, blast: BLAST, blade: BLADE, frost: FROZEN, energy: ENERGY, abyss: FELL, fire: BURNT } = ends
type Recipe = Partial<Bit> & { kind: number; life: number }
// A fan of bits thrown along an angle. Speeds are in pixels per second.
export function spray(h: Show, n: number, x: number, y: number, angle: number, wide: number, speed: number, v: Recipe) {
  n = Math.round(n * density())
  for (let i = 0; i < n; i++) {
    const a = angle + pick(-wide, wide),
      k = speed * pick(0.35, 1)
    bit(h, { ...v, x, y, vx: Math.cos(a) * k, vy: Math.sin(a) * k, life: v.life * pick(0.6, 1), size: (v.size ?? 3) * pick(0.65, 1.15), turn: pick(0, 6), spin: v.spin ? pick(-v.spin, v.spin) : 0 })
  }
}
const ICY = ['#dff6ff', '#8fdcff', '#5fb4e0'],
  HOT = ['#fff0b4', '#ffb347', '#e0591c'],
  PRISM = ['#ffffff', '#e6c8ff', '#8f7fff']
const plain = { base: '#ffb27a', light: '#fff1cf', shade: '#a8644a' }
// The colours of one fighter, or neutral ones when the player switched that off.
const paint = (skin: number) => (look.tinted ? (suits[skin] ?? plain) : plain)

/** The end of a fighter: their colours, thrown the way the last blow went. */
export function burst(h: Show, q: Corpse) {
  const { base, light, shade } = paint(q.b.skin),
    x = q.x,
    y = q.y - 24,
    a = q.angle,
    how = q.how
  if (!look.deaths) {
    bit(h, { kind: RING, x, y, life: 0.26, size: 46, color: light })
    spray(h, 7, x, y, a, 0.8, 380, { kind: SHARD, life: 0.5, size: 4, spin: 12, fall: 700, drag: 1.2, color: base })
    return
  }
  if (how === FELL) {
    // Pulled down and closed over. Nothing flies up but a thin column that marks the place.
    const top = Math.min(y, 704)
    bit(h, { kind: IMPLODE, x, y: top, life: 0.32, size: 74, color: base })
    bit(h, { kind: IMPLODE, x, y: top, life: 0.46, size: 44, color: light })
    for (let i = 0; i < 14 * density(); i++) bit(h, { kind: PIXEL, x: x + pick(-26, 26), y: top - pick(0, 64), vx: 0, vy: pick(60, 190), life: pick(0.3, 0.7), size: pick(3, 6), drag: 0.4, color: [base, light, shade][i % 3] })
    for (let i = 0; i < 6 * density(); i++) bit(h, { kind: SPARK_LINE, x: x + pick(-9, 9), y: top, vy: -pick(260, 520), life: pick(0.2, 0.4), size: 2.4, drag: 3, color: light })
    glow(h, x, top, 130, base, 0.3)
    return
  }
  const sharp = how === PIERCE,
    wild = how === BLAST,
    frozen = how === FROZEN,
    melts = how === ENERGY,
    cut = how === BLADE,
    wide = sharp ? 0.3 : wild || frozen ? Math.PI : cut ? 0.75 : 0.95,
    fast = sharp ? 980 : wild ? 620 : cut ? 680 : 560
  // Flash.
  bit(h, { kind: STAR, x, y, life: 0.07, size: wild ? 62 : 46, turn: a, color: light })
  glow(h, x, y, wild ? 320 : 220, base, 0.24)
  // Shockwaves.
  bit(h, { kind: RING, x, y, life: 0.3, size: wild ? 150 : sharp ? 66 : 96, color: light })
  if (fine().rings) bit(h, { kind: RING, x, y, life: 0.35, size: wild ? 104 : sharp ? 42 : 64, color: base })
  // Main burst: squares in the fighter's colours.
  if (melts) {
    // Energy takes the body apart where it stands.
    for (let i = 0; i < 44 * density(); i++) {
      const u = Math.random()
      bit(h, { kind: PIXEL, x: x + pick(-15, 15), y: q.y - u * 56, vx: Math.cos(a) * 60 + pick(-22, 22), vy: -pick(20, 150), life: 0.24 + u * 0.55, size: pick(3, 6.5), drag: 0.9, color: [base, light, PRISM[i % 3]][i % 3] })
    }
  } else spray(h, wild ? 34 : 24, x, y, a, wide, fast * 0.62, { kind: PIXEL, life: 0.32, size: 7, drag: 3.4, color: base })
  if (!melts) spray(h, 12, x, y, a, wide * 0.8, fast * 0.8, { kind: PIXEL, life: 0.28, size: 5, drag: 3, color: light })
  // Secondary: fast pieces with a tail.
  const ice = frozen ? ICY : [base, light, shade]
  spray(h, sharp ? 15 : 11, x, y, a, wide * (sharp ? 0.7 : 1), fast, { kind: TAIL, life: 0.55, size: 4, drag: 2.2, fall: frozen ? 500 : 260, color: ice[0] })
  spray(h, 8, x, y, a, wide, fast * 0.7, { kind: SPARK_LINE, life: 0.4, size: 3, drag: 4, color: '#fff6dc' })
  // Fragments that fall and lie still for a moment.
  spray(h, frozen ? 22 : 13, x, y, a, Math.min(Math.PI, wide * 1.3), frozen ? 380 : 430, { kind: SHARD, life: 0.9, size: frozen ? 8 : 5.5, spin: 13, fall: 820, drag: 0.9, color: ice[1] })
  spray(h, frozen ? 14 : 8, x, y, a, Math.min(Math.PI, wide * 1.3), 340, { kind: SHARD, life: 0.85, size: 5, spin: 13, fall: 820, drag: 0.9, color: ice[2] })
  // Embers.
  spray(h, 9, x, y - 6, -Math.PI / 2, 1.3, 130, { kind: GLOW, life: 0.7, size: 3.6, fall: -120, drag: 1.6, color: how === BURNT ? HOT[1] : light })
  if (cut) {
    // Two bright halves of the cut, across the blow.
    for (const d of [-1, 1]) bit(h, { kind: TAIL, x, y, vx: Math.cos(a + d * 1.57) * 420, vy: Math.sin(a + d * 1.57) * 420, life: 0.24, size: 6, drag: 5, color: '#ffffff' })
  }
  if (how === BURNT || wild) spray(h, 9, x, y, a, wide, 300, { kind: GLOW, life: 0.5, size: 7, drag: 3, color: HOT[1] })
}
// A blow that landed, by what delivered it.
function strike(h: Show, x: number, y: number, a: number, gun: number, how: number, heavy: number, skin: number) {
  const own = paint(skin),
    spark = (n: number, wide: number, speed: number, color: string, size = 2.4) => spray(h, n, x, y, a, wide, speed, { kind: SPARK_LINE, life: 0.24, size, drag: 5, color })
  bit(h, { kind: STAR, x: x - Math.cos(a) * 8, y, life: 0.07, size: 13 + heavy * 22, turn: a, color: '#ffffff' })
  // What the fighter is made of: drops of their own colour, thrown onwards.
  spray(h, 3 + Math.round(heavy * 11), x, y, a, 0.5, 190 + heavy * 330, { kind: DROPLET, life: 0.5, size: 3 + heavy * 1.6, fall: 900, drag: 0.9, color: own.base })
  if (how === FROZEN || gun === SNOW) {
    spray(h, 9, x, y, a + Math.PI, 1.5, 210, { kind: PUFF, life: 0.4, size: 7, drag: 4, color: '#e6f6ff' })
    spray(h, 7, x, y, a, 1.4, 260, { kind: SHARD, life: 0.5, size: 3.6, spin: 12, fall: 620, drag: 1.4, color: ICY[1] })
  } else if (gun === BOW) spark(5, 0.8, 300, '#b9ff9a')
  else if (gun === RAIL) {
    spark(9, 0.25, 700, PRISM[1], 3)
    spray(h, 8, x, y, a, 1, 260, { kind: PIXEL, life: 0.35, size: 4, drag: 3, color: PRISM[2] })
  } else if (how === BLADE) {
    spark(7, 0.5, 420, '#ffffff', 3)
    spray(h, 5, x, y, a, 0.9, 260, { kind: PIXEL, life: 0.35, size: 5, drag: 3, color: own.light })
  } else if (how === BURNT) spray(h, 8, x, y, -Math.PI / 2, 1, 220, { kind: GLOW, life: 0.45, size: 5, fall: -80, drag: 2, color: HOT[1] })
  else if (how === PIERCE) {
    spark(12, 0.16, 980, '#ffd3df', 3.2)
    bit(h, { kind: RING, x, y, life: 0.2, size: 52, color: '#ff9ab0' })
  } else if (gun === MINI || gun === 1) spark(3, 0.5, 300, '#fff0b4', 1.9)
  else spark(3 + Math.round(heavy * 8), 0.55, 260 + heavy * 420, '#fff6dc', 2.4 + heavy)
  if (heavy > 0.55) {
    bit(h, { kind: RING, x, y, life: 0.22, size: 46 + heavy * 20, color: '#fff1cf' })
    glow(h, x, y, 130, '#ffd9a0', 0.13)
  }
}
const fires = ['', '#ff9a4a', '#ffd45e', '#8ff0ff', '#b98aff']
function explosion(h: Show, x: number, y: number, r: number, kind: number) {
  const col = fires[kind] || fires[1]
  h.blasts.push({ x, y, r, kind, age: 0 })
  glow(h, x, y, r * 2.2, col, 0.26)
  if (h.calm) return
  const hot = kind === 3 ? ['#ffffff', '#8ff0ff', '#3a9fd0'] : kind === 4 ? ['#fff3d4', '#d3a8ff', '#6b41a6'] : HOT
  spray(h, 16, x, y, 0, Math.PI, r * 5.2, { kind: TAIL, life: 0.5, size: 4.4, drag: 3.4, fall: 300, color: hot[1] })
  spray(h, 16, x, y, 0, Math.PI, r * 3, { kind: PIXEL, life: 0.42, size: 8, drag: 4, color: hot[1] })
  spray(h, 10, x, y, 0, Math.PI, r * 2.4, { kind: GLOW, life: 0.5, size: 8, drag: 4, color: hot[0] })
  spray(h, kind === 2 ? 16 : 9, x, y, -Math.PI / 2, 2, r * 3.4, { kind: SHARD, life: 0.85, size: kind === 2 ? 7.5 : 5, spin: 14, fall: 950, drag: 0.7, color: kind === 2 ? '#a8b84a' : hot[2] })
  // Smoke stays thin and short, so it never hides who is behind it.
  if (kind < 3) spray(h, 7, x, y, -Math.PI / 2, 2.4, r * 1.1, { kind: PUFF, life: 0.7, size: 15, drag: 3, fall: -60, color: '#8c93a8' })
}
// The shot the player just asked for, shown before the server confirms it.
export function shoot(h: Show, p: { x: number; y: number }, b: Body | undefined, gun: number, angle: number) {
  const w = weapons[gun]
  if (b) recoil(b, gun)
  if (!w?.speed || h.calm) return
  const dir = Math.cos(angle) < 0 ? -1 : 1,
    [x, y] = b ? muzzle(b, gun) : [p.x + Math.cos(angle) * 30, p.y - 22 + Math.sin(angle) * 30]
  const big = [12, 10, 23, 25, 0, 12, 0, 0, 26, 0, 9, 18, 13, 22][gun] ?? 0
  if (big && (gun !== MINI || Math.random() < 0.6)) {
    bit(h, { kind: STAR, x: x + Math.cos(angle) * 5, y: y + Math.sin(angle) * 5, life: 0.055, size: big * pick(0.8, 1.1), turn: angle, color: w.color })
    glow(h, x, y, big * 5, w.color, 0.09)
  }
  if (gun === SNOW) spray(h, 6, x, y, angle, 0.5, 170, { kind: PUFF, life: 0.35, size: 6, drag: 4, color: '#e6f6ff' })
  else if (gun === BOW) spray(h, 4, x, y, angle, 0.5, 200, { kind: PIXEL, life: 0.3, size: 4, drag: 4, color: '#a8e88a' })
  else if (gun === RAIL) {
    spray(h, 10, x, y, angle, 0.35, 520, { kind: SPARK_LINE, life: 0.24, size: 3, drag: 5, color: PRISM[1] })
    bit(h, { kind: RING, x, y, life: 0.2, size: 34, color: PRISM[2] })
  } else spray(h, gun === 2 ? 9 : gun === 3 || gun === RPG ? 6 : gun === MINI ? 1 : 3, x, y, angle, gun === 2 ? 0.4 : 0.22, 430, { kind: SPARK_LINE, life: 0.16, size: 2, drag: 7, color: '#ffe9ad' })
  if (gun === 2 || gun === 3 || gun === LAUNCHER) spray(h, 5, x, y, angle, 0.5, 120, { kind: PUFF, life: 0.5, size: 8, drag: 4, color: '#c9d4ec' })
  // A rocket blows out at the back.
  if (gun === RPG) spray(h, 9, p.x - Math.cos(angle) * 26, p.y - 28 - Math.sin(angle) * 26, angle + Math.PI, 0.4, 330, { kind: PUFF, life: 0.45, size: 10, drag: 4, color: '#d9cfc4' })
  if ([0, 1, 2, 5, MINI].includes(gun) && (gun !== MINI || Math.random() < 0.5 * density()))
    bit(h, { kind: CASE, x: x - Math.cos(angle) * 22, y: y - 5, vx: -dir * pick(60, 130), vy: pick(-250, -170), life: 0.7, size: gun === 2 ? 4 : 2.6, spin: 16, fall: 900, drag: 0.4, color: gun === 2 ? '#ff7d63' : '#ffcf5a' })
}
const note = (h: Show, x: number, y: number, value: string, color: string, size: number) => h.numbers.push({ x, y: Math.max(96, y), vx: 0, value, color, size, age: 0, sum: 0, who: 0 })
export function happen(h: Show, e: Fx, s: Match, view: number) {
  const v = e.type,
    calm = h.calm,
    angle = e.angle || 0,
    n = e.value || 0,
    how = e.how ?? 0,
    me = s.players.find((a) => a.id === view),
    // While the followed fighter is hidden, what hits them hits the double.
    decoy = e.target === view && !!me && ghost(me),
    target = h.bodies.get(decoy ? -view : e.target),
    source = h.bodies.get(e.owner),
    who = (id: number) => s.players.find((a) => a.id === id)
  call(h, e, s, view)
  switch (v) {
    case 'fire': {
      const p = who(e.owner)
      if (p) shoot(h, p, source, n, angle)
      if (e.owner === view) push(h, angle + Math.PI, [0, 0, 5, 6, 0, 0, 0, 0, 8, 0, 0, 4, 0.9, 6][n] ?? 0)
      return
    }
    case 'crack': {
      const b = h.blocks[n]
      if (b?.w && b.kind === 'frost') {
        const list = h.scars.get(n) ?? []
        list.push({ x: clamp(e.x - b.x, 3, b.w - 3), y: clamp(e.y - b.y, 3, b.h - 3), r: 9 + Math.min(34, e.target * 0.36), turn: angle, kind: who(e.owner)?.gun ?? 0 })
        if (list.length > 9) list.shift()
        h.scars.set(n, list)
      }
      if (!calm) spray(h, 3 + Math.min(9, e.target / 9), e.x, e.y, angle + Math.PI, 0.8, 240, { kind: SHARD, life: 0.5, size: 3.2, spin: 12, fall: 700, drag: 1, color: Math.random() > 0.5 ? '#8fd0d6' : '#e8f2f7' })
      return
    }
    case 'shatter': {
      const b = stages[s.map].blocks[n]
      h.scars.delete(n)
      jolt(h, 0.45)
      if (calm || !b) return
      // Shards come from the whole block and carry the direction of the last blow.
      const blow = e.owner ? Math.cos(angle) * 190 : 0
      for (let k = 0; k < 26 * density(); k++)
        bit(h, { kind: SHARD, x: b.x + Math.random() * b.w, y: b.y + Math.random() * b.h, vx: pick(-150, 150) + blow, vy: pick(-260, 60), life: pick(0.6, 0.9), size: pick(4, 11), spin: pick(-9, 9), turn: pick(0, 6), fall: 860, drag: 0.5, color: ['#4f97a4', '#7fc0c8', '#dcecf2'][k % 3] })
      for (let k = 0; k < 9 * density(); k++) bit(h, { kind: PUFF, x: b.x + Math.random() * b.w, y: b.y + 4, vx: pick(-70, 70), vy: pick(-60, 10), life: pick(0.5, 0.9), size: pick(8, 15), drag: 2, color: '#e3eef6' })
      return
    }
    case 'melt': {
      const wall = n === 2,
        w = wall ? 24 : 132,
        tall = wall ? 104 : 16
      if (!calm)
        for (let k = 0; k < 20 * density(); k++)
          bit(h, { kind: SHARD, x: e.x + pick(-w / 2, w / 2), y: e.y + (wall ? pick(-tall / 2, tall / 2) : pick(0, tall)), vx: pick(-130, 130), vy: pick(-190, 30), life: pick(0.45, 0.85), size: pick(4, 9), spin: pick(-9, 9), turn: pick(0, 6), fall: 860, drag: 0.6, color: ICY[k % 3] })
      if (e.target) jolt(h, 0.12)
      return
    }
    case 'thud':
      if (n > 4) dust(h, e.x, e.y, Math.min(7, n / 2), 12)
      if (n > 9) jolt(h, 0.12)
      return
    case 'hit': {
      const heavy = clamp(n / 42, 0.12, 1),
        mine = e.target === view && !decoy,
        ours = e.owner === view && !mine
      if (ours) h.mark = { at: h.now, kill: false, power: clamp(n / 50, 0, 1), ward: h.ward.id === e.target && h.now - h.ward.at < 40 }
      if (target) {
        target.flash = 1
        target.tint = 1
        if (!calm) {
          target.jolt = 0.05 + heavy * 0.1
          // 20 to 60 ms, and only for blows that deserve it. The match itself never waits.
          if (n > 13) target.hold = Math.max(target.hold, 0.02 + heavy * 0.04)
          // Only a blade stays in the target. A shooter is never frozen by a distant hit.
          if (source && how === BLADE && Math.hypot(source.x - e.x, source.y - e.y) < 190) source.hold = Math.max(source.hold, 0.02 + heavy * 0.04)
        }
      }
      if (!calm) strike(h, e.x, e.y - 24, angle, who(e.owner)?.gun ?? 0, how, heavy, target?.skin ?? -1)
      if (mine) {
        // Blows in quick succession add up to one feeling instead of starting it again every time.
        const p = h.pain,
          fresh = h.now - p.at > 260
        p.sum = fresh ? n : p.sum + n
        p.at = h.now
        p.angle = angle
        p.power = Math.max(fresh ? 0 : p.power, clamp(0.16 + p.sum / 62, 0, 1))
        push(h, angle, fresh ? 3 + heavy * 9 : 1.5 + heavy * 3)
        jolt(h, fresh ? 0.1 + heavy * 0.42 : 0.03 + heavy * 0.2)
        if (e.owner && e.owner !== view) {
          const old = h.arrows.find((q) => Math.abs(Math.atan2(Math.sin(q.angle - angle), Math.cos(q.angle - angle))) < 0.5)
          if (old) Object.assign(old, { at: h.now, angle, power: p.power })
          else h.arrows.push({ at: h.now, angle, power: p.power })
          if (h.arrows.length > 3) h.arrows.shift()
        }
      } else jolt(h, (ours ? 0.12 : 0.05) + heavy * (ours ? 0.34 : 0.16))
      h.energy = Math.min(1, h.energy + heavy * 0.35)
      if (!look.numbers || e.y > 720) return
      // One number per fighter that keeps counting while the blows keep coming.
      const open = h.numbers.find((q) => q.who === e.target && q.age < 0.34)
      if (open) {
        open.sum += n
        open.value = String(open.sum)
        open.age = Math.min(open.age, 0.06)
        open.size = Math.min(31, 17 + (open.sum / 42) * 13)
        open.color = mine ? '#ff9c94' : open.sum >= 25 ? '#ffd45e' : '#fff6e6'
        return
      }
      h.numbers.push({ x: clamp(e.x + pick(-6, 6), 50, 1230), y: Math.max(96, e.y - 97), vx: Math.cos(angle) * 34, value: String(n), color: mine ? '#ff9c94' : n >= 25 ? '#ffd45e' : '#fff6e6', size: 17 + heavy * 13, age: 0, sum: n, who: e.target })
      return
    }
    case 'absorb': {
      // Blocked, not missed: blue, with its own mark and ring.
      if (e.angle !== undefined) h.ripples.push({ id: e.target, angle: angle + Math.PI, age: 0 })
      if (h.ripples.length > 12) h.ripples.shift()
      h.ward = { at: h.now, id: e.target }
      if (!calm) spray(h, 6, e.x - Math.cos(angle) * 30, e.y - 26, angle + Math.PI, 0.9, 260, { kind: PIXEL, life: 0.32, size: 4, drag: 3, color: '#9fdcff' })
      if (look.numbers && n > 4) note(h, e.x + 26, e.y - 62, '◈ ' + n, '#8fd6ff', 15)
      return
    }
    case 'chill':
      if (!calm) spray(h, 7, e.x, e.y - 20, -Math.PI / 2, 2, 130, { kind: PIXEL, life: 0.6, size: 4, fall: 120, drag: 2, color: n > 90 ? '#dff6ff' : '#b9ff9a' })
      return
    case 'impact':
      if (n) {
        jolt(h, 0.4)
        dust(h, e.x, e.y, Math.min(16, n / 7), n)
      } else if (!calm) {
        const gun = who(e.owner)?.gun ?? 0
        if (gun === SNOW) {
          spray(h, 7, e.x, e.y, angle + Math.PI, 1.2, 190, { kind: PUFF, life: 0.4, size: 7, drag: 4, color: '#eef9ff' })
          spray(h, 5, e.x, e.y, angle + Math.PI, 1.1, 220, { kind: PIXEL, life: 0.45, size: 4, fall: 600, drag: 1.4, color: '#bfe8ff' })
        } else if (gun !== MINI || Math.random() < 0.5) {
          spray(h, 4, e.x, e.y, angle + Math.PI, 0.9, 260, { kind: SPARK_LINE, life: 0.2, size: 2, drag: 5, color: '#ffe2a0' })
          spray(h, 2, e.x, e.y, angle + Math.PI, 0.7, 60, { kind: PUFF, life: 0.4, size: 5, drag: 3, color: '#93a5c8' })
        }
      }
      if (target) bit(h, { kind: RING, x: e.x, y: e.y - 26, life: 0.24, size: 40, color: '#8ffcff' })
      return
    case 'kill': {
      h.energy = 1
      if (n < 0) {
        jolt(h, 0.3)
        if (e.owner === view) h.mark = { at: h.now, kill: true, power: 1 }
        if (calm) return
        spray(h, 14, e.x, e.y - 24, angle, 3, 560, { kind: SHARD, life: 0.8, size: 5, spin: 14, fall: 700, drag: 1.1, color: '#ffb27a' })
        bit(h, { kind: RING, x: e.x, y: e.y - 24, life: 0.34, size: 90, color: '#fff6dc' })
        return
      }
      const body = h.bodies.get(e.owner),
        last = s.phase === 'result' && s.players.filter((a) => a.hp).length < 2
      if (e.target === view && e.owner !== view) h.mark = { at: h.now, kill: true, power: 1 }
      jolt(h, how === FELL ? 0.3 : 0.7)
      push(h, angle, how === FELL ? 0 : 7)
      if (body) {
        h.bodies.delete(e.owner)
        body.flash = 1
        body.hold = 0
        body.trail.length = 0
        h.corpses.push({ b: body, x: body.x, y: body.y, vx: Math.cos(angle) * 420, vy: -300 + Math.sin(angle) * 160, turn: 0, spin: (Math.cos(angle) < 0 ? -1 : 1) * 7.5, age: 0, slot: who(e.owner)?.slot ?? 0, how, angle, fuse: calm || !look.deaths ? -1 : how === FELL ? 0 : 0.05 })
        if (how !== FELL) h.loose.push({ gun: body.held, x: body.x, y: body.y - 24, vx: Math.cos(angle) * 170, vy: -430, turn: 0, spin: 15, age: 0 })
        if (calm || !look.deaths) bit(h, { kind: RING, x: e.x, y: Math.min(700, e.y - 24), life: 0.3, size: 60, color: paint(n).light })
      }
      if (last) h.finale = { at: h.now, x: e.x, y: Math.min(690, e.y - 24), victim: e.owner }
      return
    }
    case 'heal':
    case 'item':
    case 'power': {
      const color = v === 'heal' ? '#63ffd2' : v === 'item' ? weapons[n].color : '#ffe27a'
      bit(h, { kind: RING, x: e.x, y: e.y - 26, life: 0.34, size: 46, color })
      glow(h, e.x, e.y - 26, 120, color, 0.25)
      if (!calm) spray(h, 9, e.x, e.y - 14, -Math.PI / 2, 0.9, 190, { kind: GLOW, life: 0.6, size: 3.4, fall: -60, drag: 2.4, color })
      const b = source ?? [...h.bodies.values()].find((a) => Math.hypot(a.x - e.x, a.y - e.y) < 60)
      if (b) b.gesture = 0.26
      if (v === 'heal') note(h, e.x, e.y - 90, '+' + n, '#7dffd8', 20)
      return
    }
    case 'parry':
      jolt(h, 0.35)
      bit(h, { kind: RING, x: e.x, y: e.y, life: 0.26, size: 62, color: '#ffffff' })
      bit(h, { kind: STAR, x: e.x, y: e.y, life: 0.08, size: 44, turn: angle, color: '#aef6ff' })
      glow(h, e.x, e.y, 190, '#aef6ff', 0.2)
      if (!calm) spray(h, 14, e.x, e.y, angle, 0.8, 620, { kind: SPARK_LINE, life: 0.32, size: 2.8, drag: 5, color: '#d8fbff' })
      if (source) source.hold = Math.max(source.hold, calm ? 0 : 0.055)
      note(h, e.x, e.y - 40, 'PARRY', '#aef6ff', 22)
      return
    case 'throw':
      if (source) source.gesture = 0.26
      return
    case 'ability': {
      const color = suits[source?.skin ?? 0]?.light ?? '#fff'
      bit(h, { kind: n === HOLE ? IMPLODE : RING, x: e.x, y: e.y - 26, life: 0.3, size: 58, color })
      glow(h, e.x, e.y - 26, 105, color, 0.16)
      if (!calm) spray(h, 10, e.x, e.y - 20, angle + Math.PI, 0.8, 260, { kind: PIXEL, life: 0.45, size: 5, drag: 3, color })
      if (n === PHANTOM) scatter(h, e.x, e.y, source?.skin ?? 0, 1)
      if (n === FROST && !calm) spray(h, 12, e.x, e.y - 10, angle, 0.9, 260, { kind: SHARD, life: 0.5, size: 4, spin: 10, fall: 500, drag: 2, color: ICY[1] })
      if (source && n !== HOOK) source.gesture = 0.26
      return
    }
    case 'poof':
      // 0: the double fades out. 1: the real one is back. 2: the double was destroyed.
      scatter(h, e.x, e.y, source?.skin ?? who(e.owner)?.skin ?? 0, n === 1 ? -1 : 1)
      bit(h, { kind: n === 1 ? IMPLODE : RING, x: e.x, y: e.y - 26, life: 0.28, size: n === 2 ? 70 : 52, color: '#c9b6ff' })
      if (n === 2) note(h, e.x, e.y - 60, 'DECOY', '#c9b6ff', 17)
      return
    case 'slam': {
      jolt(h, 0.55)
      push(h, Math.PI / 2, 5)
      h.energy = 1
      bit(h, { kind: RING, x: e.x, y: e.y - 8, life: 0.34, size: n, color: '#ff8f6b' })
      bit(h, { kind: RING, x: e.x, y: e.y - 8, life: 0.2, size: n * 0.7, color: '#ffffff' })
      glow(h, e.x, e.y - 10, 220, '#ff8f6b', 0.2)
      dust(h, e.x, e.y, 16, n)
      return
    }
    case 'boom': {
      explosion(h, e.x, e.y, n, e.target)
      h.energy = 1
      const d = me?.hp ? Math.hypot(me.x - e.x, me.y - 22 - e.y) : 500,
        close = clamp(1 - d / (n * 3.2), 0.25, 1)
      jolt(h, 0.65 * close)
      if (me?.hp) push(h, Math.atan2(me.y - e.y, me.x - e.x), 9 * close)
      return
    }
    case 'collapse':
      bit(h, { kind: IMPLODE, x: e.x, y: e.y, life: 0.16, size: n, color: '#a77bff' })
      bit(h, { kind: RING, x: e.x, y: e.y, life: 0.35, size: 104, color: '#e6d4ff' })
      bit(h, { kind: RING, x: e.x, y: e.y, life: 0.26, size: 70, color: '#ffffff' })
      bit(h, { kind: STAR, x: e.x, y: e.y, life: 0.08, size: 50, turn: 0.4, color: '#ffffff' })
      glow(h, e.x, e.y, 260, '#a77bff', 0.24)
      jolt(h, 0.4)
      if (!calm) spray(h, 26, e.x, e.y, 0, Math.PI, 520, { kind: TAIL, life: 0.5, size: 4, drag: 4, color: '#b99aff' })
      return
    case 'beam':
      h.beams.push({ x: e.x, y: e.y, angle, length: n, leg: e.target, age: 0 })
      if (h.beams.length > 24) h.beams.shift()
      if (!calm) {
        const x = e.x + Math.cos(angle) * n,
          y = e.y + Math.sin(angle) * n
        spray(h, 8, x, y, angle + Math.PI, 1.1, 420, { kind: SPARK_LINE, life: 0.3, size: 2.6, drag: 4, color: PRISM[1] })
        glow(h, x, y, 90, '#c9a8ff', 0.16)
      }
      return
    case 'bounce':
      if (calm) return
      spray(h, e.target === 14 ? 9 : 4, e.x, e.y, angle, 1.1, 260, { kind: SPARK_LINE, life: 0.25, size: 2.3, drag: 4, color: e.target === 14 ? '#c8fbff' : '#ffe2a0' })
      if (e.target === 14) bit(h, { kind: RING, x: e.x, y: e.y, life: 0.2, size: 28, color: '#8ff0ff' })
      return
    case 'bite':
      if (calm) return
      spray(h, n === 2 ? 9 : 7, e.x, e.y - 6, n === 2 ? angle : -Math.PI / 2, 1.4, n === 2 ? 260 : 150, { kind: PIXEL, life: 0.4, size: 4.5, fall: 300, drag: 2, color: n === 2 ? '#d8ff9a' : '#7be36b' })
      return
    case 'supply':
      bit(h, { kind: RING, x: e.x, y: e.y, life: 0.3, size: 40, color: n > 0 ? weapons[n].color : n === TONIC ? '#65ffd1' : '#c9a8ff' })
      return
    case 'landed': {
      const color = n > 0 ? weapons[n].color : n === TONIC ? '#65ffd1' : '#c9a8ff'
      bit(h, { kind: RING, x: e.x, y: e.y - 4, life: 0.26, size: 34, color })
      dust(h, e.x, e.y, 7, 18)
      jolt(h, n < -4 ? 0.14 : 0.05)
      return
    }
    case 'box':
      h.openings.push({ x: e.x, y: e.y - 34, age: 0, value: n })
      if (!calm) spray(h, 16, e.x, e.y - 34, -Math.PI / 2, 1.5, 420, { kind: PIXEL, life: 0.6, size: 6, fall: 500, drag: 2, color: n > 0 ? '#ffcf5a' : n < 0 ? '#65ffd1' : '#ff6a7e' })
      glow(h, e.x, e.y - 34, 190, n > 0 ? '#ffcf5a' : n < 0 ? '#65ffd1' : '#ff6a7e', 0.3)
      note(h, e.x, e.y - 104, n > 0 ? weapons[n].name : n < 0 ? 'Healing' : 'Trap!', n > 0 ? weapons[n].color : n < 0 ? '#7dffd8' : '#ff8f9c', 19)
      return
    case 'geyser':
      jolt(h, 0.4)
      if (!calm) spray(h, 22, e.x, e.y, -Math.PI / 2, 0.6, 760, { kind: TAIL, life: 0.8, size: 5, fall: 900, drag: 0.7, color: '#ffb24a' })
      return
    case 'lane':
      jolt(h, 0.35)
      if (!calm) spray(h, 10, e.x, e.y, angle, 0.7, 520, { kind: SPARK_LINE, life: 0.3, size: 3, drag: 4, color: '#ffb27a' })
      return
  }
}
// The pieces of somebody who vanishes, or who comes together again.
function scatter(h: Show, x: number, y: number, skin: number, way: 1 | -1) {
  if (h.calm) return
  const c = paint(skin)
  for (let i = 0; i < 24 * density(); i++) {
    const a = pick(0, 6.28),
      k = pick(40, 150),
      life = pick(0.25, 0.5),
      ox = pick(-13, 13),
      oy = -pick(2, 54)
    if (way > 0) bit(h, { kind: PIXEL, x: x + ox, y: y + oy, vx: Math.cos(a) * k, vy: Math.sin(a) * k - 30, life, size: pick(3, 6), drag: 1.8, color: [c.base, c.light, '#c9b6ff'][i % 3] })
    else bit(h, { kind: PIXEL, x: x + ox + Math.cos(a) * k * 0.5, y: y + oy + Math.sin(a) * k * 0.5, vx: (-Math.cos(a) * k * 0.5) / life, vy: (-Math.sin(a) * k * 0.5) / life, life, size: pick(3, 6), drag: 0, color: [c.base, c.light, '#c9b6ff'][i % 3] })
  }
}
