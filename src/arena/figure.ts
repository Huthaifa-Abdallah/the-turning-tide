import { HX, HY, AX, BX, FX, FY, builds, headTurn, joint, matrix, place, type Body } from './rig.ts'
import { arm, grips } from './gear.ts'
import { FILL, HALO, OUTLINE, SOLID, dab, limb, oval, pen, shape, stroke, type Ctx } from './pen.ts'
import { champOf } from '../cast.ts'
import { back, face, torso, wearing } from './wear.ts'
export { suits } from './suits.ts'

// Puts the couriers together from a pose. Clothes and faces live in wear.ts, colours in suits.ts and timing in rig.ts.
function leg(b: Body, x: number, i: number, far: boolean) {
  const o = b.pose,
    k = builds[b.skin],
    s = wearing(b),
    who = champOf(b.skin),
    fx = o[i],
    fy = o[i + 1],
    turn = o[i + 2],
    c = pen.c
  const hipX = o[HX] + x,
    hipY = o[HY],
    ax = fx - Math.sin(turn) * 3,
    ay = fy - 4 * Math.cos(turn)
  const half = (k.leg + 1.5) / 2,
    [kx, ky] = joint(hipX, hipY, ax, ay, half, half, -1)
  const cloth = far ? s.shade : who === 4 ? '#e8eeff' : s.boot
  limb([hipX, hipY, kx, ky, ax, ay], 6.4, cloth)
  c.save()
  c.translate(ax, ay)
  c.rotate(turn)
  shape([-4.5, -3.5, 3, -3.5, 8, 0.4, 8, 4, -4.5, 4], far ? '#241a34' : s.boot, false)
  if (!far) dab([-4, -3, 2, -3, 3, -1.4, -4, -1.4], s.trim)
  c.restore()
}
// Cache rigid parts in their own coordinate system. Transforms, cloth,
// expressions and weapon animation still follow the current pose.
const parts = new Map<string, HTMLCanvasElement>()
const fine = (c: Ctx) => {
  const m = c.getTransform()
  return Math.hypot(m.a, m.b) > 2.9
}
function part(id: string, x: number, y: number, w: number, h: number, draw: () => void) {
  const c = pen.c, mode = pen.mode
  const key = mode === HALO ? id + ':' + pen.color + ':' + pen.halo : id
  let im = parts.get(key)
  if (!im) {
    im = document.createElement('canvas')
    im.width = w * 2
    im.height = h * 2
    const g = im.getContext('2d')!
    g.setTransform(2, 0, 0, 2, -2*x, -2*y)
    g.lineCap = 'round'
    g.lineJoin = 'round'
    pen.c = g
    try {
      if (mode === FILL) {
        pen.mode = OUTLINE
        draw()
        pen.mode = FILL
      }
      draw()
    } finally {
      pen.c = c
      pen.mode = mode
    }
    if (parts.size >= 220) parts.delete(parts.keys().next().value!)
    parts.set(key, im)
  }
  c.drawImage(im, x, y, w, h)
}
function head(b: Body) {
  const c = pen.c,
    k = builds[b.skin],
    sway = Math.max(-0.5, Math.min(0.5, -b.nod.x * 1.4 - b.squash.x * 1.6 - b.pose[2] * 0.25))
  c.save()
  c.translate(b.pose[HX], b.pose[HY])
  c.rotate(b.pose[2] + b.tilt.x)
  c.translate(b.pose[9], -k.chest - k.head + 3 + b.pose[10])
  c.rotate(headTurn(b) - (b.pose[2] + b.tilt.x))
  // Sol and Ripple have cloth-driven hats. Their tips must never be baked in.
  // Large pictures of a courier are drawn in full, because a cached part would be blurred.
  const who = champOf(b.skin)
  if (who === 2 || who === 3 || pen.mode === SOLID || fine(c)) {
    if (pen.mode === FILL) {
      pen.mode = OUTLINE
      face(b, sway)
      pen.mode = FILL
    }
    face(b, sway)
  } else {
    const pose = Math.round(sway * 12)
    const expression = pen.mode === FILL ? b.mood + Math.sign(b.blink) : ''
    part('face' + b.skin + ':' + (b.dye ?? 0) + ':' + pose + ':' + expression, -40, -46, 80, 72, () => face(b, pose / 12))
  }
  c.restore()
}
function sleeve(b: Body, from: [number, number], to: [number, number], far: boolean) {
  const s = wearing(b),
    [ex, ey] = joint(from[0], from[1], to[0], to[1], 8.6, 8.6, 1)
  limb([from[0], from[1], ex, ey], champOf(b.skin) === 1 ? 7.4 : 6.4, far ? s.shade : s.sleeve)
  limb([ex, ey, to[0], to[1]], 5.6, far ? s.shade : s.sleeve)
  // A cuff.
  const dx = to[0] - ex,
    dy = to[1] - ey,
    d = Math.hypot(dx, dy) || 1,
    x = to[0] - (dx / d) * 3.4,
    y = to[1] - (dy / d) * 3.4
  stroke([x - (dy / d) * 2.5, y + (dx / d) * 2.5, x + (dy / d) * 2.5, y - (dx / d) * 2.5], 1.6, s.trim)
}
const fist = (b: Body, at: [number, number]) => oval(at[0], at[1], 3.9, 3.7, wearing(b).hand)
// Everything about one frame that the arms and the weapon need.
export function hands(b: Body, gun: number, stretch: number, reload: number) {
  const g = b.gun,
    tool = grips[gun],
    a = g.a - b.kick.x * (heavy.includes(gun) ? 0.028 : 0.018),
    c = Math.cos(a),
    s = Math.sin(a),
    x = g.x - c * b.kick.x,
    y = g.y - s * b.kick.x
  const at = (p: readonly number[], k = 1): [number, number] => [x + c * p[0] * k - s * p[1], y + s * p[0] * k + c * p[1]]
  const nearShoulder = place(b, 'neck', -4.5, 3.2),
    farShoulder = place(b, 'neck', 5, 2.6)
  let far: [number, number]
  if (b.gesture > 0) {
    const u = Math.sin(Math.min(1, b.gesture / 0.26) * Math.PI * 0.5)
    far = [farShoulder[0] + 15 * u, farShoulder[1] - 9 * u]
  } else if (tool.far) {
    far = at(tool.far, stretch)
    if (reload > 0) {
      const u = Math.abs(Math.sin(reload * Math.PI * 2)),
        hip = place(b, 'hip', -4, 0)
      far = [far[0] + (hip[0] - far[0]) * u, far[1] + (hip[1] - far[1]) * u]
    }
  } else if (reload > 0.12 && reload < 0.88) far = at([4, 9])
  else far = [farShoulder[0] + b.pose[FX], farShoulder[1] + b.pose[FY]]
  return { x, y, a, near: at(tool.near, stretch), far, nearShoulder, farShoulder, loose: !tool.far, muzzle: at([tool.muzzle, -2]) }
}
const heavy = [2, 3, 8, 11, 13]
export type Look = { gun: number; reload: number; empty?: boolean }
export const muzzle = (b: Body, gun: number): [number, number] => {
  const m = hands(b, gun, 1, 0).muzzle
  return [b.x + b.ox + m[0] * b.face, b.y + b.oy + m[1]]
}
function figure(b: Body, look: Look, tool?: () => void) {
  const c = pen.c,
    m = matrix(b),
    h = hands(b, look.gun, b.gun.stretch, look.reload),
    split = pen.mode === FILL
  // One group is outlined and filled before the next, so an arm stays readable in front of the chest.
  const group = (draw: () => void) => {
    if (split) {
      pen.mode = OUTLINE
      draw()
      pen.mode = FILL
    }
    draw()
  }
  const inner = (draw: () => void) => {
    c.save()
    c.scale(m.sx || 0.01, m.sy)
    if (b.spin) {
      c.translate(0, -26)
      c.rotate(-b.spin)
      c.translate(0, 26)
    }
    draw()
    c.restore()
  }
  const held = () => {
    c.save()
    c.translate(h.x, h.y)
    c.rotate(h.a)
    const draw = () => arm(look.gun, b.gun.stretch, b.gun.u)
    if (pen.mode === SOLID || [4,6,7,12].includes(look.gun)) group(draw)
    else if (fine(c)) group(draw)
    else part('gun'+look.gun, -40, -36, 112, 72, draw)
    c.restore()
  }
  const high = b.gun.a < -0.95 && !b.gun.swinging
  group(() => back(b))
  group(() => {
    sleeve(b, h.farShoulder, h.far, true)
    if (h.loose || b.gesture > 0) fist(b, h.far)
  })
  if (high && !look.empty) held()
  group(() => inner(() => leg(b, 3, BX, true)))
  group(() => inner(() => leg(b, -2, AX, false)))
  group(() => inner(() => torso(b)))
  inner(() => head(b))
  if (!high && !look.empty) held()
  if (tool && split) tool()
  group(() => {
    if (!h.loose && b.gesture <= 0 && !look.empty) fist(b, h.far)
    sleeve(b, h.nearShoulder, h.near, false)
    if (champOf(b.skin) === 1) {
      const [x, y] = h.nearShoulder,
        s = wearing(b)
      shape([x - 8, y + 4, x - 7, y - 4, x - 1, y - 7.4, x + 6, y - 4, x + 7, y + 4], s.base)
      dab([x - 8, y + 4, x - 7, y - 4, x - 3, y - 6.4, x - 3, y + 4], s.shade)
      stroke([x - 6.6, y - 1, x + 5.8, y - 1], 1.2, s.trim)
      stroke([x - 7.4, y + 3.2, x + 6.4, y + 3.2], 1.8, s.trim)
    }
    fist(b, h.near)
  })
}
// Solid silhouettes are drawn here first, then faded as one piece so overlapping parts do not show through.
let stamp: HTMLCanvasElement | undefined
const REACH = 110,
  FINE = 2
function ghost(c: Ctx, b: Body, look: Look, color: string, at: { x: number; y: number }[], alpha: (i: number) => number) {
  if (!stamp) {
    stamp = document.createElement('canvas')
    stamp.width = stamp.height = REACH * 2 * FINE
  }
  const g = stamp.getContext('2d')!
  g.setTransform(1, 0, 0, 1, 0, 0)
  g.clearRect(0, 0, stamp.width, stamp.height)
  g.setTransform(FINE * b.face, 0, 0, FINE, REACH * FINE, REACH * 1.35 * FINE)
  pen.c = g
  pen.mode = SOLID
  pen.color = color
  figure(b, look)
  pen.c = c
  const base = c.globalAlpha
  at.forEach((q, i) => {
    c.globalAlpha = base * alpha(i)
    c.drawImage(stamp!, q.x - REACH, q.y - REACH * 1.35, REACH * 2, REACH * 2)
  })
  c.globalAlpha = base
}
// A courier without a weapon or a player's colour. tool draws whatever the near hand holds.
export function drawStill(c: Ctx, b: Body, tool?: () => void) {
  pen.c = c
  pen.mode = FILL
  c.lineCap = c.lineJoin = 'round'
  figure(b, { gun: 0, reload: 0, empty: true }, tool)
}
export function drawFigure(c: Ctx, b: Body, look: Look, color: string, echoes = true) {
  pen.c = c
  c.save()
  if (echoes && b.trail.length > 1) ghost(c, b, look, color, b.trail.slice(0, -1), (i) => 0.12 + i * 0.09)
  const shake = b.jolt > 0 ? Math.sin(b.jolt * 190) * 2.6 * Math.min(1, b.jolt * 14) : 0
  c.translate(b.x + b.ox + shake, b.y + b.oy)
  c.scale(b.face, 1)
  pen.mode = HALO
  pen.color = color
  figure(b, look)
  pen.mode = FILL
  figure(b, look)
  const wash = Math.max(b.flash, b.tint * 0.4)
  c.restore()
  if (wash > 0.02)
    ghost(c, b, look, b.flash > b.tint * 0.4 ? '#ffffff' : '#ff4660', [{ x: b.x + b.ox + shake, y: b.y + b.oy }], () => Math.min(1, wash))
  pen.mode = FILL
}
